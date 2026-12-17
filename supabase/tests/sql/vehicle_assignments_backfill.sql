\set ON_ERROR_STOP 1
-- applies: 20261217100000_vehicle_assignments_log.sql
-- Backfill: a car held today starts at its last signed protocol, else the leasing delivery, else today
-- (start_unknown); private cars from their creation; a plate typed on two held cars is left for a person.
INSERT INTO companies(id,name) VALUES ('00000000-0000-0000-0000-0000000000c1','A');
INSERT INTO employees(id,company_id,full_name) VALUES ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000c1','אבי'),
  ('00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000c1','בני');
INSERT INTO assets(id, company_id, asset_name, license_plate, current_owner_id) VALUES
  ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000c1','עם פרוטוקול','1111111','00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-00000000aa02','00000000-0000-0000-0000-0000000000c1','מליסינג','2222222','00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-00000000aa03','00000000-0000-0000-0000-0000000000c1','בלי כלום','33-333-33','00000000-0000-0000-0000-0000000000e2'),
  ('00000000-0000-0000-0000-00000000aa04','00000000-0000-0000-0000-0000000000c1','כפול א','4444444','00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-00000000aa05','00000000-0000-0000-0000-0000000000c1','כפול ב','44-444-44','00000000-0000-0000-0000-0000000000e2');
INSERT INTO asset_handover_forms(asset_id, company_id, employee_id, direction, signed_at) VALUES
  ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000e1','handover','2025-03-04 10:00+02'),
  ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000e2','handover','2026-01-01 10:00+02');
INSERT INTO vehicle_requests(company_id, employee_id, asset_id, delivered_at, status) VALUES
  ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-00000000aa02','2024-07-15 12:00+03','delivered');
INSERT INTO employee_vehicles(company_id, employee_id, license_plate, created_at) VALUES
  ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000e2','5555555','2025-09-01 08:00+03');
\i supabase/migrations/20261217100000_vehicle_assignments_log.sql
CREATE OR REPLACE FUNCTION pg_temp.check(_ok boolean, _what text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF _ok IS NOT TRUE THEN RAISE EXCEPTION 'FAIL: %', _what; END IF; END $$;
SELECT pg_temp.check((SELECT start_date = '2025-03-04' AND NOT start_unknown AND handover_form_id IS NOT NULL FROM vehicle_assignments WHERE license_plate = '1111111'), 'from the protocol to that employee');
SELECT pg_temp.check((SELECT start_date = '2024-07-15' AND NOT start_unknown FROM vehicle_assignments WHERE license_plate = '2222222'), 'from the leasing delivery');
SELECT pg_temp.check((SELECT start_date = israel_today() AND start_unknown FROM vehicle_assignments WHERE license_plate = '3333333'), 'unknown start');
SELECT pg_temp.check((SELECT count(*) FROM vehicle_assignments WHERE license_plate = '4444444') = 0, 'duplicate plate left for a person');
SELECT pg_temp.check((SELECT kind = 'private' AND start_date = '2025-09-01' AND start_unknown AND source = 'backfill' FROM vehicle_assignments WHERE license_plate = '5555555'), 'private from creation');
SELECT pg_temp.check((SELECT count(*) FROM activity_log) = 0, 'backfill is not logged row by row');
SELECT 'vehicle log backfill: all assertions passed' AS result;
