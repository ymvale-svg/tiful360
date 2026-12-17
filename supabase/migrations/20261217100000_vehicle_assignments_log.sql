-- Vehicle assignment log: which car was with which employee, from date to date.
-- Spec: docs/specs/vehicle-assignments-log.md. A bridge until the v2 fleet module (vehicle_assignment);
-- the fields match v2 one-to-one so the history migrates as is.
--
-- Why: consolidated toll / parking invoices (Pango, Road 6, Carmel Tunnels) are split per employee in
-- Mesimon, which asks here "who held car X on day D" (open-api resource vehicle_assignments).
--
-- One row = one car with one employee, start_date..end_date, both days inclusive (end_date NULL = still).
--   • A change of assets.current_owner_id on a car closes the open row ON the handover day and opens a new
--     one from that day, so on the handover day both hold it: an invoice line of that day without a time is
--     ambiguous, and Mesimon asks (as in the v2 rule). Overlap beyond that shared day is refused.
--   • Adding a private car (employee_vehicles) opens a "private" row; deleting it closes the row.
--   • Rows are never deleted: a wrong row is voided (status = 'void').
--   • license_plate is the plate on the day, digits only; it stays when the car or private car is deleted.

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- The log's days are Israeli days (a handover at 01:00 belongs to that Israeli day, not to UTC's yesterday).
CREATE OR REPLACE FUNCTION public.israel_today()
RETURNS date
LANGUAGE sql
STABLE
AS $$ SELECT (now() AT TIME ZONE 'Asia/Jerusalem')::date $$;

CREATE OR REPLACE FUNCTION public.plate_digits(_plate text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE WHEN length(d) IN (7, 8) THEN d END
  FROM (SELECT regexp_replace(COALESCE(_plate, ''), '\D', '', 'g') AS d) x;
$$;

CREATE TABLE IF NOT EXISTS public.vehicle_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  asset_id uuid REFERENCES public.assets(id) ON DELETE SET NULL,
  employee_vehicle_id uuid REFERENCES public.employee_vehicles(id) ON DELETE SET NULL,
  license_plate text NOT NULL CHECK (license_plate ~ '^\d{7,8}$'),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'permanent' CHECK (kind IN ('permanent', 'temporary', 'replacement', 'private')),
  start_date date NOT NULL,
  end_date date,
  start_unknown boolean NOT NULL DEFAULT false,
  handover_form_id uuid,
  return_form_id uuid,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('handover', 'manual', 'import', 'backfill', 'api')),
  notes text CHECK (notes IS NULL OR length(notes) <= 500),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'void')),
  created_by uuid,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vehicle_assignments_dates CHECK (end_date IS NULL OR end_date >= start_date),
  -- A company car or a private car, never both (after a deletion both may be empty: the plate remains).
  CONSTRAINT vehicle_assignments_one_vehicle CHECK (asset_id IS NULL OR employee_vehicle_id IS NULL),
  -- Backstop for the trigger check below: no overlap beyond a shared handover day.
  CONSTRAINT vehicle_assignments_no_overlap EXCLUDE USING gist (
    license_plate WITH =,
    daterange(start_date, end_date, '[)') WITH &&
  ) WHERE (status = 'active')
);
CREATE INDEX IF NOT EXISTS vehicle_assignments_plate_idx ON public.vehicle_assignments (license_plate, start_date);
CREATE INDEX IF NOT EXISTS vehicle_assignments_employee_idx ON public.vehicle_assignments (employee_id);
CREATE INDEX IF NOT EXISTS vehicle_assignments_asset_idx ON public.vehicle_assignments (asset_id) WHERE asset_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS vehicle_assignments_updated_idx ON public.vehicle_assignments (company_id, updated_at);

-- Fleet managers (admin, super_admin, operations, finance, payroll) of the company.
CREATE OR REPLACE FUNCTION public.vehicle_log_manager(_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _company_id IN (SELECT public.user_company_ids(auth.uid()))
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin')
         OR public.has_role(auth.uid(), 'operations') OR public.has_role(auth.uid(), 'finance')
         OR public.has_role(auth.uid(), 'payroll'));
$$;

-- ---------------------------------------------------------------------------------------
-- Before write: company from the car (never from the caller), the plate normalized, the employee of the
-- same company, the creator stamped, and an overlap refused with a Hebrew message naming who holds the car.
-- Messages meant for the user carry HINT 'tiful360:user' so open-api may pass them on.
CREATE OR REPLACE FUNCTION public.vehicle_assignment_check()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _plate text;
  _clash record;
BEGIN
  IF NEW.asset_id IS NOT NULL THEN
    SELECT company_id, COALESCE(NEW.license_plate, license_plate) INTO NEW.company_id, _plate FROM public.assets WHERE id = NEW.asset_id;
    IF NOT FOUND THEN RAISE EXCEPTION USING MESSAGE = 'הרכב לא נמצא', HINT = 'tiful360:user'; END IF;
  ELSIF NEW.employee_vehicle_id IS NOT NULL THEN
    SELECT company_id, COALESCE(NEW.license_plate, license_plate) INTO NEW.company_id, _plate FROM public.employee_vehicles WHERE id = NEW.employee_vehicle_id;
    IF NOT FOUND THEN RAISE EXCEPTION USING MESSAGE = 'הרכב הפרטי לא נמצא', HINT = 'tiful360:user'; END IF;
    NEW.kind := 'private';
  ELSIF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION USING MESSAGE = 'צריך לבחור רכב (רכב של החברה או רכב פרטי של העובד)', HINT = 'tiful360:user';
  ELSE
    -- the car was deleted after the row was written: the row keeps its company and plate
    NEW.company_id := OLD.company_id;
    _plate := NEW.license_plate;
  END IF;

  -- Permission first, before any message that names an employee: only a fleet manager of the car's company
  -- (or the triggers below, acting for a handover). RLS checks the same after this trigger; this keeps the
  -- overlap message from reaching someone of another company.
  IF auth.uid() IS NOT NULL AND COALESCE(current_setting('tiful360.vehicle_log_system', true), '') <> 'on'
     AND NOT public.vehicle_log_manager(NEW.company_id) THEN
    RAISE EXCEPTION USING MESSAGE = 'אין הרשאה לשנות את יומן הרכבים של החברה הזאת', HINT = 'tiful360:user', ERRCODE = '42501';
  END IF;

  NEW.license_plate := public.plate_digits(_plate);
  IF NEW.license_plate IS NULL THEN
    RAISE EXCEPTION USING MESSAGE = 'לרכב אין מספר רישוי תקין (7 או 8 ספרות)', HINT = 'tiful360:user';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.employees WHERE id = NEW.employee_id AND company_id = NEW.company_id) THEN
    RAISE EXCEPTION USING MESSAGE = 'העובד שייך לחברה אחרת', HINT = 'tiful360:user';
  END IF;
  IF NEW.end_date IS NOT NULL AND NEW.end_date < NEW.start_date THEN
    RAISE EXCEPTION USING MESSAGE = 'תאריך הסיום לפני תאריך ההתחלה', HINT = 'tiful360:user';
  END IF;

  IF NEW.status = 'active' THEN
    SELECT va.start_date, va.end_date, e.full_name INTO _clash
    FROM public.vehicle_assignments va JOIN public.employees e ON e.id = va.employee_id
    WHERE va.license_plate = NEW.license_plate AND va.status = 'active' AND va.id <> NEW.id
      AND va.start_date < COALESCE(NEW.end_date, 'infinity'::date)
      AND NEW.start_date < COALESCE(va.end_date, 'infinity'::date)
    ORDER BY va.start_date
    LIMIT 1;
    IF FOUND THEN
      RAISE EXCEPTION USING HINT = 'tiful360:user', MESSAGE = format('הרכב %s אצל %s מ-%s%s. אפשר לסיים קודם את השיוך הקיים',
        CASE WHEN length(NEW.license_plate) = 7
          THEN substr(NEW.license_plate, 1, 2) || '-' || substr(NEW.license_plate, 3, 3) || '-' || substr(NEW.license_plate, 6, 2)
          ELSE substr(NEW.license_plate, 1, 3) || '-' || substr(NEW.license_plate, 4, 2) || '-' || substr(NEW.license_plate, 6, 3) END,
        _clash.full_name, to_char(_clash.start_date, 'DD.MM.YYYY'),
        CASE WHEN _clash.end_date IS NULL THEN ' ועד היום' ELSE ' עד ' || to_char(_clash.end_date, 'DD.MM.YYYY') END);
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.created_by := auth.uid();
    NEW.created_by_name := COALESCE(NEW.created_by_name,
      (SELECT display_name FROM public.profiles WHERE user_id = auth.uid()), CASE WHEN auth.uid() IS NULL THEN 'מערכת' ELSE 'משתמש מזוהה' END);
    -- only the triggers below (and the backfill, with no user) write handover / backfill rows; a person or a
    -- key writes manual / import / api. The triggers mark themselves for the length of their own insert.
    IF auth.uid() IS NOT NULL AND NEW.source IN ('handover', 'backfill')
       AND COALESCE(current_setting('tiful360.vehicle_log_system', true), '') <> 'on' THEN
      NEW.source := 'manual';
    END IF;
  ELSE
    NEW.created_by := OLD.created_by;
    NEW.created_by_name := OLD.created_by_name;
    NEW.source := OLD.source;
    NEW.created_at := OLD.created_at;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS vehicle_assignments_check ON public.vehicle_assignments;
CREATE TRIGGER vehicle_assignments_check BEFORE INSERT OR UPDATE ON public.vehicle_assignments
FOR EACH ROW EXECUTE FUNCTION public.vehicle_assignment_check();

-- Every change is logged (who, what was) — rows are never deleted.
CREATE OR REPLACE FUNCTION public.vehicle_assignment_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.activity_log (employee_id, company_id, action, details, entity_type, entity_id, performed_by)
  VALUES (NEW.employee_id, NEW.company_id,
    CASE WHEN TG_OP = 'INSERT' THEN 'שיוך רכב' WHEN NEW.status = 'void' AND OLD.status <> 'void' THEN 'ביטול שיוך רכב' ELSE 'עדכון שיוך רכב' END,
    format('רכב %s · %s · %s עד %s · %s%s', NEW.license_plate, NEW.kind, NEW.start_date, COALESCE(NEW.end_date::text, 'היום'), NEW.source,
      CASE WHEN TG_OP = 'UPDATE' THEN format(' (היה: %s עד %s, %s)', OLD.start_date, COALESCE(OLD.end_date::text, 'היום'), OLD.status) ELSE '' END),
    'vehicle_assignment', NEW.id, auth.uid());
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS vehicle_assignments_audit ON public.vehicle_assignments;
CREATE TRIGGER vehicle_assignments_audit AFTER INSERT OR UPDATE ON public.vehicle_assignments
FOR EACH ROW EXECUTE FUNCTION public.vehicle_assignment_audit();

CREATE OR REPLACE FUNCTION public.vehicle_assignments_no_delete()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- the company itself going away cascades; a single row is voided, never deleted
  IF NOT EXISTS (SELECT 1 FROM public.companies WHERE id = OLD.company_id) THEN RETURN OLD; END IF;
  RAISE EXCEPTION USING MESSAGE = 'שיוך רכב לא נמחק — מבטלים אותו (status = void)', HINT = 'tiful360:user';
END;
$$;
DROP TRIGGER IF EXISTS vehicle_assignments_no_delete ON public.vehicle_assignments;
CREATE TRIGGER vehicle_assignments_no_delete BEFORE DELETE ON public.vehicle_assignments
FOR EACH ROW EXECUTE FUNCTION public.vehicle_assignments_no_delete();

-- ---------------------------------------------------------------------------------------
-- Handover / return / owner change on a car, from any screen or the API: close the open row on that day,
-- open the new holder's row from that day.
CREATE OR REPLACE FUNCTION public.vehicle_assignment_from_asset()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _plate text := public.plate_digits(NEW.license_plate);
BEGIN
  IF _plate IS NULL THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' AND NEW.current_owner_id IS NOT DISTINCT FROM OLD.current_owner_id THEN RETURN NULL; END IF;
  -- acting for the handover: whoever hands the car over (an IT manager too) may close and open the rows
  PERFORM set_config('tiful360.vehicle_log_system', 'on', true);
  UPDATE public.vehicle_assignments
     SET end_date = GREATEST(start_date, public.israel_today())
   WHERE asset_id = NEW.id AND status = 'active' AND end_date IS NULL;
  IF NEW.current_owner_id IS NOT NULL THEN
    -- The handover itself never fails because of the log: a clash (say, a temporary car typed in for the
    -- same days) is left for a person, with a note in the activity log.
    BEGIN
      INSERT INTO public.vehicle_assignments (asset_id, license_plate, employee_id, kind, start_date, source)
      VALUES (NEW.id, _plate, NEW.current_owner_id, 'permanent', public.israel_today(), 'handover');
    EXCEPTION WHEN others THEN
      INSERT INTO public.activity_log (employee_id, company_id, action, details, entity_type, entity_id, performed_by)
      VALUES (NEW.current_owner_id, NEW.company_id, 'יומן רכבים — לא נרשם', SQLERRM, 'asset', NEW.id, auth.uid());
    END;
  END IF;
  PERFORM set_config('tiful360.vehicle_log_system', '', true);
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS assets_vehicle_assignment ON public.assets;
CREATE TRIGGER assets_vehicle_assignment AFTER INSERT OR UPDATE OF current_owner_id ON public.assets
FOR EACH ROW EXECUTE FUNCTION public.vehicle_assignment_from_asset();

-- The signed protocol is attached to the row it belongs to.
CREATE OR REPLACE FUNCTION public.vehicle_assignment_link_form()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM set_config('tiful360.vehicle_log_system', 'on', true);
  IF NEW.direction = 'return' THEN
    UPDATE public.vehicle_assignments SET return_form_id = NEW.id
     WHERE id = (SELECT id FROM public.vehicle_assignments
                  WHERE asset_id = NEW.asset_id AND employee_id = NEW.employee_id AND status = 'active' AND return_form_id IS NULL
                  ORDER BY start_date DESC LIMIT 1);
  ELSE
    UPDATE public.vehicle_assignments SET handover_form_id = NEW.id
     WHERE id = (SELECT id FROM public.vehicle_assignments
                  WHERE asset_id = NEW.asset_id AND employee_id = NEW.employee_id AND status = 'active' AND handover_form_id IS NULL
                  ORDER BY start_date DESC LIMIT 1);
  END IF;
  PERFORM set_config('tiful360.vehicle_log_system', '', true);
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS asset_handover_forms_vehicle_assignment ON public.asset_handover_forms;
CREATE TRIGGER asset_handover_forms_vehicle_assignment AFTER INSERT ON public.asset_handover_forms
FOR EACH ROW EXECUTE FUNCTION public.vehicle_assignment_link_form();

-- A private car: open on add, close on delete (before the link is cleared).
CREATE OR REPLACE FUNCTION public.vehicle_assignment_from_private()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM set_config('tiful360.vehicle_log_system', 'on', true);
  IF TG_OP = 'DELETE' THEN
    UPDATE public.vehicle_assignments SET end_date = GREATEST(start_date, public.israel_today())
     WHERE employee_vehicle_id = OLD.id AND status = 'active' AND end_date IS NULL;
    PERFORM set_config('tiful360.vehicle_log_system', '', true);
    RETURN OLD;
  END IF;
  IF public.plate_digits(NEW.license_plate) IS NOT NULL THEN
    BEGIN
      INSERT INTO public.vehicle_assignments (employee_vehicle_id, license_plate, employee_id, kind, start_date, source)
      VALUES (NEW.id, NEW.license_plate, NEW.employee_id, 'private', public.israel_today(), 'handover');
    EXCEPTION WHEN others THEN
      INSERT INTO public.activity_log (employee_id, company_id, action, details, entity_type, entity_id, performed_by)
      VALUES (NEW.employee_id, NEW.company_id, 'יומן רכבים — לא נרשם', SQLERRM, 'employee_vehicle', NEW.id, auth.uid());
    END;
  END IF;
  PERFORM set_config('tiful360.vehicle_log_system', '', true);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS employee_vehicles_assignment_add ON public.employee_vehicles;
CREATE TRIGGER employee_vehicles_assignment_add AFTER INSERT ON public.employee_vehicles
FOR EACH ROW EXECUTE FUNCTION public.vehicle_assignment_from_private();
DROP TRIGGER IF EXISTS employee_vehicles_assignment_close ON public.employee_vehicles;
CREATE TRIGGER employee_vehicles_assignment_close BEFORE DELETE ON public.employee_vehicles
FOR EACH ROW EXECUTE FUNCTION public.vehicle_assignment_from_private();

-- ---------------------------------------------------------------------------------------
-- Permissions: like employee_vehicles. Fleet managers (admin, super_admin, operations, finance, payroll) of
-- the company read and write; an employee reads only their own rows. No DELETE (void instead).
GRANT SELECT, INSERT, UPDATE ON public.vehicle_assignments TO authenticated;
GRANT ALL ON public.vehicle_assignments TO service_role;
ALTER TABLE public.vehicle_assignments ENABLE ROW LEVEL SECURITY;


DROP POLICY IF EXISTS "Vehicle managers view the vehicle log" ON public.vehicle_assignments;
CREATE POLICY "Vehicle managers view the vehicle log" ON public.vehicle_assignments FOR SELECT TO authenticated
USING (public.vehicle_log_manager(company_id));
DROP POLICY IF EXISTS "Employees view their own vehicle log" ON public.vehicle_assignments;
CREATE POLICY "Employees view their own vehicle log" ON public.vehicle_assignments FOR SELECT TO authenticated
USING (public.is_my_employee_record(employee_id, auth.uid()));
DROP POLICY IF EXISTS "Vehicle managers add to the vehicle log" ON public.vehicle_assignments;
CREATE POLICY "Vehicle managers add to the vehicle log" ON public.vehicle_assignments FOR INSERT TO authenticated
WITH CHECK (public.vehicle_log_manager(company_id));
DROP POLICY IF EXISTS "Vehicle managers update the vehicle log" ON public.vehicle_assignments;
CREATE POLICY "Vehicle managers update the vehicle log" ON public.vehicle_assignments FOR UPDATE TO authenticated
USING (public.vehicle_log_manager(company_id)) WITH CHECK (public.vehicle_log_manager(company_id));

-- ---------------------------------------------------------------------------------------
-- Backfill, once: every car held today gets an open row from the last signed handover protocol to that
-- employee, else the leasing delivery date, else today (start_unknown). Every private car from its creation
-- date (start_unknown: added to the system then, held maybe longer). Older history is typed in or imported.
ALTER TABLE public.vehicle_assignments DISABLE TRIGGER vehicle_assignments_audit;
INSERT INTO public.vehicle_assignments (asset_id, license_plate, employee_id, kind, start_date, start_unknown, handover_form_id, source)
SELECT a.id, public.plate_digits(a.license_plate), a.current_owner_id, 'permanent',
       COALESCE(f.signed_at::date, r.delivered_at::date, public.israel_today()),
       f.signed_at IS NULL AND r.delivered_at IS NULL, f.id, 'backfill'
FROM public.assets a
JOIN public.employees e ON e.id = a.current_owner_id AND e.company_id = a.company_id
LEFT JOIN LATERAL (
  SELECT hf.id, hf.signed_at FROM public.asset_handover_forms hf
  WHERE hf.asset_id = a.id AND hf.employee_id = a.current_owner_id AND hf.direction <> 'return' AND hf.signed_at IS NOT NULL
  ORDER BY hf.signed_at DESC LIMIT 1
) f ON true
LEFT JOIN LATERAL (
  SELECT vr.delivered_at FROM public.vehicle_requests vr
  WHERE vr.asset_id = a.id AND vr.employee_id = a.current_owner_id AND vr.delivered_at IS NOT NULL
  ORDER BY vr.delivered_at DESC LIMIT 1
) r ON true
WHERE public.plate_digits(a.license_plate) IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.vehicle_assignments x WHERE x.asset_id = a.id AND x.status = 'active' AND x.end_date IS NULL)
  -- one car per plate: a plate typed twice by mistake is left for a person to fix
  AND (SELECT count(*) FROM public.assets a2 WHERE public.plate_digits(a2.license_plate) = public.plate_digits(a.license_plate) AND a2.current_owner_id IS NOT NULL) = 1;

INSERT INTO public.vehicle_assignments (employee_vehicle_id, license_plate, employee_id, kind, start_date, start_unknown, source)
SELECT ev.id, public.plate_digits(ev.license_plate), ev.employee_id, 'private', ev.created_at::date, true, 'backfill'
FROM public.employee_vehicles ev
WHERE public.plate_digits(ev.license_plate) IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.vehicle_assignments x WHERE x.employee_vehicle_id = ev.id)
  AND NOT EXISTS (SELECT 1 FROM public.vehicle_assignments x WHERE x.license_plate = public.plate_digits(ev.license_plate) AND x.status = 'active');
ALTER TABLE public.vehicle_assignments ENABLE TRIGGER vehicle_assignments_audit;
