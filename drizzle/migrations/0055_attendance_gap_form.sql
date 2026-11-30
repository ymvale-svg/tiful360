-- Attendance gap form: the employee answers each missing day from the email link with hours,
-- or with an absence (sick with a sick note, vacation, …). Answers are correction requests that
-- always wait for payroll; on approval an absence is recorded as an approved leave for that day.

ALTER TABLE public.attendance_corrections
  ADD COLUMN IF NOT EXISTS absence_type public.leave_request_type;

-- Shared core of set_attendance_day_leave and of approving an absence answer. No auth check:
-- callable only from the SECURITY DEFINER functions below (EXECUTE revoked from everyone).
-- An approved leave that spans the day is split around it; a replaced one-day leave is cancelled.
CREATE OR REPLACE FUNCTION public.apply_attendance_day_leave(
  _employee_id uuid, _day date, _type public.leave_request_type, _attachment text, _actor uuid, _reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_company uuid;
  l public.leave_requests;
BEGIN
  SELECT company_id INTO v_company FROM public.employees WHERE id = _employee_id;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Employee not found'; END IF;

  FOR l IN
    SELECT * FROM public.leave_requests
    WHERE employee_id = _employee_id AND status = 'approved'
      AND start_date <= _day AND COALESCE(end_date, 'infinity'::date) >= _day
    FOR UPDATE
  LOOP
    IF l.start_date < _day THEN
      UPDATE public.leave_requests SET end_date = _day - 1, total_days = NULL WHERE id = l.id;
      IF l.end_date IS NULL OR l.end_date > _day THEN
        INSERT INTO public.leave_requests (company_id, employee_id, request_type, start_date, end_date, status,
          reason, manager_id, reviewed_by, reviewed_at, attachment_url, signed_pdf_url)
        VALUES (l.company_id, l.employee_id, l.request_type, _day + 1, l.end_date, 'approved',
          l.reason, l.manager_id, l.reviewed_by, l.reviewed_at, l.attachment_url, l.signed_pdf_url);
      END IF;
    ELSIF l.end_date IS NULL OR l.end_date > _day THEN
      UPDATE public.leave_requests SET start_date = _day + 1, total_days = NULL WHERE id = l.id;
    ELSE
      UPDATE public.leave_requests
      SET status = 'cancelled', reviewed_by = _actor, reviewed_at = now(),
          manager_note = concat_ws(' · ', manager_note, 'הוחלף בדוח הנוכחות החודשי')
      WHERE id = l.id;
    END IF;
  END LOOP;

  IF _type IS NOT NULL THEN
    INSERT INTO public.leave_requests (company_id, employee_id, request_type, start_date, end_date, total_days,
      status, reason, reviewed_by, reviewed_at, attachment_url)
    VALUES (v_company, _employee_id, _type, _day, _day, 1,
      'approved', _reason, _actor, now(), _attachment);
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.apply_attendance_day_leave(uuid, date, public.leave_request_type, text, uuid, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_attendance_day_leave(_employee_id uuid, _day date, _type public.leave_request_type)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_company uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501'; END IF;

  SELECT company_id INTO v_company FROM public.employees WHERE id = _employee_id;
  IF v_company IS NULL THEN RAISE EXCEPTION 'Employee not found'; END IF;

  IF NOT (
    public.is_super_admin(v_uid)
    OR ((public.has_role(v_uid, 'admin'::app_role) OR public.is_payroll(v_uid))
        AND v_company IN (SELECT public.user_company_ids(v_uid)))
  ) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  PERFORM public.apply_attendance_day_leave(_employee_id, _day, _type, NULL, v_uid, 'עודכן ידנית בדוח הנוכחות החודשי');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_attendance_day_leave(uuid, date, public.leave_request_type) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_attendance_day_leave(uuid, date, public.leave_request_type) TO authenticated, service_role;

-- Gap-form answers always wait for payroll, even where the company auto-approves corrections,
-- and only payroll / admins may insert an absence answer already approved.
CREATE OR REPLACE FUNCTION public.attendance_correction_before_insert_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auto boolean;
  v_uid uuid := auth.uid();
BEGIN
  IF (NEW.absence_type IS NOT NULL OR NEW.initiated_by = 'gap_form') AND NEW.status <> 'pending'
     AND NOT (v_uid IS NULL OR public.is_super_admin(v_uid)
              OR ((public.is_payroll(v_uid) OR public.has_role(v_uid, 'admin'::app_role))
                  AND NEW.company_id IN (SELECT public.user_company_ids(v_uid)))) THEN
    NEW.status := 'pending';
    NEW.reviewed_at := NULL;
    NEW.reviewed_by := NULL;
  END IF;
  IF NEW.status = 'pending' AND NEW.initiated_by IS DISTINCT FROM 'gap_form' AND NEW.absence_type IS NULL THEN
    SELECT attendance_corrections_auto_approve INTO v_auto
    FROM public.companies WHERE id = NEW.company_id;
    IF COALESCE(v_auto, false) THEN
      NEW.status := 'approved';
      NEW.reviewed_at := now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Approving an absence answer records the leave (with the sick note) instead of punches.
CREATE OR REPLACE FUNCTION public.apply_attendance_correction(_correction_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c public.attendance_corrections;
  v_emp_code text;
  v_day_start timestamptz;
  v_day_end timestamptz;
  v_punch_in timestamptz;
  v_punch_out timestamptz;
BEGIN
  SELECT * INTO c FROM public.attendance_corrections WHERE id = _correction_id;
  IF c.id IS NULL THEN RAISE EXCEPTION 'Correction not found'; END IF;
  IF c.status <> 'approved' THEN RETURN; END IF;
  IF c.applied_at IS NOT NULL THEN RETURN; END IF;

  IF c.absence_type IS NOT NULL THEN
    PERFORM public.apply_attendance_day_leave(c.employee_id, c.correction_date, c.absence_type,
      c.attachment_url, c.reviewed_by, COALESCE(NULLIF(c.reason, ''), 'דווח בטופס השלמת חוסרים'));
    UPDATE public.attendance_corrections SET applied_at = now() WHERE id = _correction_id;
    RETURN;
  END IF;

  SELECT COALESCE(employee_code, id::text) INTO v_emp_code
  FROM public.employees WHERE id = c.employee_id;

  v_day_start := (c.correction_date::timestamp AT TIME ZONE 'Asia/Jerusalem');
  v_day_end := v_day_start + interval '1 day';

  IF c.requested_check_in IS NOT NULL THEN
    DELETE FROM public.attendance_punches
    WHERE employee_id = c.employee_id
      AND company_id = c.company_id
      AND direction = 'in'
      AND punch_at >= v_day_start AND punch_at < v_day_end
      AND COALESCE(source,'') <> 'portal_remote';

    v_punch_in := ((c.correction_date::text || ' ' || c.requested_check_in::text)::timestamp AT TIME ZONE 'Asia/Jerusalem');

    INSERT INTO public.attendance_punches
      (company_id, employee_id, employee_code_raw, punch_at, direction, source, status, raw_payload)
    VALUES
      (c.company_id, c.employee_id, v_emp_code, v_punch_in, 'in', 'correction', 'approved',
       jsonb_build_object('correction_id', c.id, 'applied_at', now()))
    ON CONFLICT DO NOTHING;
  END IF;

  IF c.requested_check_out IS NOT NULL THEN
    DELETE FROM public.attendance_punches
    WHERE employee_id = c.employee_id
      AND company_id = c.company_id
      AND direction = 'out'
      AND punch_at >= v_day_start AND punch_at < v_day_end
      AND COALESCE(source,'') <> 'portal_remote';

    v_punch_out := ((c.correction_date::text || ' ' || c.requested_check_out::text)::timestamp AT TIME ZONE 'Asia/Jerusalem');

    INSERT INTO public.attendance_punches
      (company_id, employee_id, employee_code_raw, punch_at, direction, source, status, raw_payload)
    VALUES
      (c.company_id, c.employee_id, v_emp_code, v_punch_out, 'out', 'correction', 'approved',
       jsonb_build_object('correction_id', c.id, 'applied_at', now()))
    ON CONFLICT DO NOTHING;
  END IF;

  UPDATE public.attendance_corrections
  SET applied_at = now()
  WHERE id = _correction_id;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_attendance_correction(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.apply_attendance_correction(uuid) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_attendance_correction(uuid) TO service_role;
