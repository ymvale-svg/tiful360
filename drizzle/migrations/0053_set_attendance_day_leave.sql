-- Sets one day's absence type from the monthly attendance report (vacation / sick / reserve / …),
-- or removes it (_type NULL). Atomic: an approved leave that spans the day is split around it
-- (the original row keeps the part before the day — or after it when it starts on the day — and the
-- other part is a copy), so neighbouring days keep their absence. A one-day leave being replaced is
-- cancelled, not deleted, so the record remains for audit.
CREATE OR REPLACE FUNCTION public.set_attendance_day_leave(_employee_id uuid, _day date, _type public.leave_request_type)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_company uuid;
  l public.leave_requests;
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

  FOR l IN
    SELECT * FROM public.leave_requests
    WHERE employee_id = _employee_id AND status = 'approved'
      AND start_date <= _day AND COALESCE(end_date, 'infinity'::date) >= _day
    FOR UPDATE
  LOOP
    IF l.start_date < _day THEN
      -- keep the part before the day on the original row
      UPDATE public.leave_requests SET end_date = _day - 1, total_days = NULL WHERE id = l.id;
      IF l.end_date IS NULL OR l.end_date > _day THEN
        INSERT INTO public.leave_requests (company_id, employee_id, request_type, start_date, end_date, status,
          reason, manager_id, reviewed_by, reviewed_at, attachment_url, signed_pdf_url)
        VALUES (l.company_id, l.employee_id, l.request_type, _day + 1, l.end_date, 'approved',
          l.reason, l.manager_id, l.reviewed_by, l.reviewed_at, l.attachment_url, l.signed_pdf_url);
      END IF;
    ELSIF l.end_date IS NULL OR l.end_date > _day THEN
      -- starts on the day: keep the part after it
      UPDATE public.leave_requests SET start_date = _day + 1, total_days = NULL WHERE id = l.id;
    ELSE
      UPDATE public.leave_requests
      SET status = 'cancelled', reviewed_by = v_uid, reviewed_at = now(),
          manager_note = concat_ws(' · ', manager_note, 'הוחלף בדוח הנוכחות החודשי')
      WHERE id = l.id;
    END IF;
  END LOOP;

  IF _type IS NOT NULL THEN
    INSERT INTO public.leave_requests (company_id, employee_id, request_type, start_date, end_date, total_days,
      status, reason, reviewed_by, reviewed_at)
    VALUES (v_company, _employee_id, _type, _day, _day, 1,
      'approved', 'עודכן ידנית בדוח הנוכחות החודשי', v_uid, now());
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_attendance_day_leave(uuid, date, public.leave_request_type) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_attendance_day_leave(uuid, date, public.leave_request_type) TO authenticated, service_role;
