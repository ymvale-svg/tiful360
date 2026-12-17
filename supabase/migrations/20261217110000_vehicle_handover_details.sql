-- Vehicle handover details (docs/specs/vehicle-assignments-log.md §3.2): the handover screens ask, for a car,
-- the kind (permanent / temporary / replacement) and the date of the handover or return (default today; an
-- handover recorded late gets its real date). The asset trigger has already written the log rows for today;
-- this function moves them to the given date, atomically: the previous holder's end and the new holder's start
-- stay on one shared day, so the log never gets a gap or an overlap.
--
-- Who: whoever may hand assets over in that company (asset staff and fleet managers). Up to 90 days back,
-- never in the future. Messages in Hebrew with HINT 'tiful360:user'.

CREATE OR REPLACE FUNCTION public.set_vehicle_handover_details(_asset_id uuid, _date date, _kind text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _asset record;
  _cur record;
  _prev record;
  _today date := public.israel_today();
BEGIN
  SELECT id, company_id, current_owner_id INTO _asset FROM public.assets WHERE id = _asset_id;
  IF NOT FOUND THEN RAISE EXCEPTION USING MESSAGE = 'הרכב לא נמצא', HINT = 'tiful360:user'; END IF;
  IF NOT (_asset.company_id IN (SELECT public.user_company_ids(auth.uid()))
          AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin')
               OR public.has_role(auth.uid(), 'operations') OR public.has_role(auth.uid(), 'finance')
               OR public.has_role(auth.uid(), 'it_manager') OR public.has_role(auth.uid(), 'legal')
               OR public.has_role(auth.uid(), 'payroll'))) THEN
    RAISE EXCEPTION USING MESSAGE = 'אין הרשאה לעדכן את מסירת הרכב', HINT = 'tiful360:user', ERRCODE = '42501';
  END IF;
  IF _date IS NULL OR _date > _today THEN
    RAISE EXCEPTION USING MESSAGE = 'תאריך המסירה לא יכול להיות בעתיד', HINT = 'tiful360:user';
  END IF;
  IF _date < _today - 90 THEN
    RAISE EXCEPTION USING MESSAGE = 'אפשר לרשום מסירה עד 90 יום אחורה. מסירה ישנה יותר — בלשונית "יומן רכבים"', HINT = 'tiful360:user';
  END IF;
  IF _kind IS NOT NULL AND _kind NOT IN ('permanent', 'temporary', 'replacement') THEN
    RAISE EXCEPTION USING MESSAGE = 'סוג השיוך לא מוכר', HINT = 'tiful360:user';
  END IF;

  PERFORM set_config('tiful360.vehicle_log_system', 'on', true);

  IF _asset.current_owner_id IS NOT NULL THEN
    -- handover: the open row of the new holder, and the row it closed (ending on its first day)
    SELECT * INTO _cur FROM public.vehicle_assignments
     WHERE asset_id = _asset_id AND employee_id = _asset.current_owner_id AND status = 'active' AND end_date IS NULL
     ORDER BY start_date DESC LIMIT 1;
    IF NOT FOUND THEN
      PERFORM set_config('tiful360.vehicle_log_system', '', true);
      RAISE EXCEPTION USING MESSAGE = 'אין ביומן שיוך פתוח לרכב הזה (אולי אין לו מספר רישוי תקין)', HINT = 'tiful360:user';
    END IF;
    SELECT * INTO _prev FROM public.vehicle_assignments
     WHERE asset_id = _asset_id AND status = 'active' AND id <> _cur.id AND end_date = _cur.start_date
     ORDER BY start_date DESC LIMIT 1;
    IF _prev.id IS NOT NULL AND _date < _prev.start_date THEN
      PERFORM set_config('tiful360.vehicle_log_system', '', true);
      RAISE EXCEPTION USING HINT = 'tiful360:user', MESSAGE = format('הרכב נמסר לעובד הקודם רק ב-%s — תאריך המסירה לא יכול להיות לפני כן',
        to_char(_prev.start_date, 'DD.MM.YYYY'));
    END IF;
    IF _date < _cur.start_date THEN
      IF _prev.id IS NOT NULL THEN UPDATE public.vehicle_assignments SET end_date = _date WHERE id = _prev.id; END IF;
      UPDATE public.vehicle_assignments SET start_date = _date, start_unknown = false WHERE id = _cur.id;
    ELSIF _date > _cur.start_date THEN
      UPDATE public.vehicle_assignments SET start_date = _date, start_unknown = false WHERE id = _cur.id;
      IF _prev.id IS NOT NULL THEN UPDATE public.vehicle_assignments SET end_date = _date WHERE id = _prev.id; END IF;
    END IF;
    IF _kind IS NOT NULL AND _cur.kind <> 'private' THEN
      UPDATE public.vehicle_assignments SET kind = _kind WHERE id = _cur.id;
    END IF;
  ELSE
    -- return: the row that ended today
    SELECT * INTO _cur FROM public.vehicle_assignments
     WHERE asset_id = _asset_id AND status = 'active' AND end_date IS NOT NULL AND end_date >= _today - 1
     ORDER BY end_date DESC, updated_at DESC LIMIT 1;
    IF NOT FOUND THEN
      PERFORM set_config('tiful360.vehicle_log_system', '', true);
      RAISE EXCEPTION USING MESSAGE = 'אין ביומן שיוך שהסתיים עכשיו לרכב הזה', HINT = 'tiful360:user';
    END IF;
    IF _date < _cur.start_date THEN
      PERFORM set_config('tiful360.vehicle_log_system', '', true);
      RAISE EXCEPTION USING HINT = 'tiful360:user', MESSAGE = format('הרכב נמסר לעובד רק ב-%s — תאריך ההחזרה לא יכול להיות לפני כן',
        to_char(_cur.start_date, 'DD.MM.YYYY'));
    END IF;
    UPDATE public.vehicle_assignments SET end_date = _date WHERE id = _cur.id;
  END IF;

  PERFORM set_config('tiful360.vehicle_log_system', '', true);
  RETURN _cur.id;
END;
$$;

REVOKE ALL ON FUNCTION public.set_vehicle_handover_details(uuid, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_vehicle_handover_details(uuid, date, text) TO authenticated;
