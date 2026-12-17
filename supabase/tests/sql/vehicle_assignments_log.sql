\set ON_ERROR_STOP 1
-- Vehicle log (docs/specs/vehicle-assignments-log.md): handover trigger, overlap, company from the car,
-- no delete, private cars, protocols, permissions.
-- a1 operations of A · a3 HR of A (not a fleet manager) · a2 operations of B · u5 is employee e2 of A
INSERT INTO companies(id,name) VALUES ('00000000-0000-0000-0000-0000000000c1','A'),('00000000-0000-0000-0000-0000000000c2','B');
INSERT INTO profiles VALUES ('00000000-0000-0000-0000-0000000000a1','רכזת רכב');
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a1','operations'),('00000000-0000-0000-0000-0000000000a3','hr'),
  ('00000000-0000-0000-0000-0000000000a2','operations'),('00000000-0000-0000-0000-0000000000a5','employee');
INSERT INTO user_company_access VALUES ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-0000000000c1'),('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000c2'),
  ('00000000-0000-0000-0000-0000000000a5','00000000-0000-0000-0000-0000000000c1');
INSERT INTO employees(id,company_id,full_name,status,linked_user_id) VALUES
  ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000c1','אבי כהן','active',NULL),
  ('00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000c1','בני לוי','active','00000000-0000-0000-0000-0000000000a5'),
  ('00000000-0000-0000-0000-0000000000e3','00000000-0000-0000-0000-0000000000c2','של B','active',NULL);
CREATE OR REPLACE FUNCTION pg_temp.expect_error(_sql text, _like text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE _sql;
  RAISE EXCEPTION 'FAIL: expected error like % for %', _like, _sql;
EXCEPTION WHEN others THEN
  IF SQLERRM LIKE 'FAIL:%' THEN RAISE; END IF;
  IF SQLERRM NOT LIKE _like THEN RAISE EXCEPTION 'FAIL: got "%" expected like "%"', SQLERRM, _like; END IF;
END $$;
CREATE OR REPLACE FUNCTION pg_temp.check(_ok boolean, _what text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF _ok IS NOT TRUE THEN RAISE EXCEPTION 'FAIL: %', _what; END IF; END $$;
GRANT EXECUTE ON FUNCTION pg_temp.expect_error(text, text), pg_temp.check(boolean, text) TO authenticated;
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);

-- 1. Handover: a car (with a plate) gets an owner → an open row from today, the plate in digits
INSERT INTO assets(id, company_id, asset_name, license_plate, current_owner_id) VALUES
  ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000c1','קורולה','12-345-67','00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-00000000aa02','00000000-0000-0000-0000-0000000000c1','מחשב נייד',NULL,'00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-00000000aa03','00000000-0000-0000-0000-0000000000c1','איוניק','765-43-210',NULL);
SELECT pg_temp.check((SELECT count(*) FROM vehicle_assignments) = 1, 'only the car gets a row, not the laptop');
SELECT pg_temp.check((SELECT license_plate = '1234567' AND kind = 'permanent' AND source = 'handover' AND start_date = israel_today() AND end_date IS NULL
  AND company_id = '00000000-0000-0000-0000-0000000000c1' FROM vehicle_assignments), 'handover row');

-- 2. Moved to another employee: the old row ends on the handover day, the new one starts that day
UPDATE assets SET current_owner_id = '00000000-0000-0000-0000-0000000000e2' WHERE id = '00000000-0000-0000-0000-00000000aa01';
SELECT pg_temp.check((SELECT end_date FROM vehicle_assignments WHERE employee_id = '00000000-0000-0000-0000-0000000000e1') = israel_today(), 'previous closed on the day');
SELECT pg_temp.check((SELECT start_date = israel_today() AND end_date IS NULL FROM vehicle_assignments WHERE employee_id = '00000000-0000-0000-0000-0000000000e2'), 'new holder from the day');
-- an unrelated update does not touch the log
UPDATE assets SET asset_name = 'קורולה 2024' WHERE id = '00000000-0000-0000-0000-00000000aa01';
SELECT pg_temp.check((SELECT count(*) FROM vehicle_assignments) = 2, 'no row on unrelated update');

-- 3. The protocol is attached to the row it belongs to
INSERT INTO asset_handover_forms(id, asset_id, company_id, employee_id, direction, signed_at) VALUES
  ('00000000-0000-0000-0000-00000000ff01','00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000e2','handover', now());
SELECT pg_temp.check((SELECT handover_form_id FROM vehicle_assignments WHERE employee_id = '00000000-0000-0000-0000-0000000000e2') = '00000000-0000-0000-0000-00000000ff01', 'protocol linked');

-- 4. Typed in by a fleet manager: company and plate from the car, creator stamped, source cannot be forged
SET ROLE authenticated;
INSERT INTO vehicle_assignments(id, company_id, asset_id, employee_id, kind, start_date, end_date, source, created_by_name) VALUES
  ('00000000-0000-0000-0000-00000000bb01','00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e1',
   'temporary', israel_today() - 30, israel_today() - 1, 'backfill', NULL);
SELECT pg_temp.check((SELECT company_id = '00000000-0000-0000-0000-0000000000c1' AND license_plate = '1234567' AND source = 'manual' AND created_by_name = 'רכזת רכב'
  FROM vehicle_assignments WHERE id = '00000000-0000-0000-0000-00000000bb01'), 'company/plate from the car, source not forged');

-- 5. Overlap is refused in Hebrew, naming who holds the car; touching on a single day is fine
SELECT pg_temp.expect_error($$INSERT INTO vehicle_assignments(asset_id, employee_id, start_date, end_date)
  VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e2', israel_today() - 10, israel_today() - 5)$$, 'הרכב 12-345-67 אצל אבי כהן מ-%');
INSERT INTO vehicle_assignments(asset_id, employee_id, kind, start_date, end_date)
  VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e2','replacement', israel_today() - 40, israel_today() - 30);
SELECT pg_temp.expect_error($$INSERT INTO vehicle_assignments(asset_id, employee_id, start_date)
  VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e3', israel_today() - 100)$$, 'העובד שייך לחברה אחרת');
SELECT pg_temp.expect_error($$INSERT INTO vehicle_assignments(employee_id, start_date)
  VALUES ('00000000-0000-0000-0000-0000000000e1', israel_today())$$, 'צריך לבחור רכב%');

-- 6. Never deleted: voided; a void row does not block
SELECT pg_temp.expect_error($$DELETE FROM vehicle_assignments WHERE id = '00000000-0000-0000-0000-00000000bb01'$$, 'permission denied%');
RESET ROLE;
-- not even the service role / a definer function deletes a single row
SELECT pg_temp.expect_error($$DELETE FROM vehicle_assignments WHERE id = '00000000-0000-0000-0000-00000000bb01'$$, 'שיוך רכב לא נמחק%');
SET ROLE authenticated;
UPDATE vehicle_assignments SET status = 'void', created_by_name = 'אחר' WHERE id = '00000000-0000-0000-0000-00000000bb01';
SELECT pg_temp.check((SELECT status = 'void' AND created_by_name = 'רכזת רכב' FROM vehicle_assignments WHERE id = '00000000-0000-0000-0000-00000000bb01'), 'voided; creator kept');
INSERT INTO vehicle_assignments(asset_id, employee_id, kind, start_date, end_date)
  VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e2','temporary', israel_today() - 20, israel_today() - 15);
RESET ROLE;
SELECT pg_temp.check((SELECT count(*) FROM activity_log WHERE entity_type = 'vehicle_assignment') >= 5, 'every change logged');

-- 7. A handover never fails because of the log: a clash leaves a note instead
INSERT INTO vehicle_assignments(asset_id, employee_id, kind, start_date)
  VALUES ('00000000-0000-0000-0000-00000000aa03','00000000-0000-0000-0000-0000000000e2','temporary', israel_today() + 10);
UPDATE assets SET current_owner_id = '00000000-0000-0000-0000-0000000000e1' WHERE id = '00000000-0000-0000-0000-00000000aa03';
SELECT pg_temp.check((SELECT current_owner_id FROM assets WHERE id = '00000000-0000-0000-0000-00000000aa03') = '00000000-0000-0000-0000-0000000000e1', 'handover went through');
SELECT pg_temp.check(EXISTS (SELECT 1 FROM activity_log WHERE action = 'יומן רכבים — לא נרשם' AND details LIKE 'הרכב 765-43-210 אצל בני לוי%'), 'clash noted');

-- 7b. A handover by someone who is not a fleet manager (an IT manager) still updates the log, and the
--     flag does not linger: right after, that person cannot write to the log directly
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a6','it_manager');
INSERT INTO user_company_access VALUES ('00000000-0000-0000-0000-0000000000a6','00000000-0000-0000-0000-0000000000c1');
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a6',false);
UPDATE assets SET current_owner_id = '00000000-0000-0000-0000-0000000000e1' WHERE id = '00000000-0000-0000-0000-00000000aa01';
SELECT pg_temp.check((SELECT employee_id = '00000000-0000-0000-0000-0000000000e1' AND source = 'handover' FROM vehicle_assignments
  WHERE asset_id = '00000000-0000-0000-0000-00000000aa01' AND end_date IS NULL AND status = 'active'), 'handover by IT logged');
SELECT pg_temp.expect_error($$INSERT INTO vehicle_assignments(asset_id, employee_id, start_date, end_date)
  VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e2', israel_today() - 300, israel_today() - 290)$$, 'אין הרשאה%');
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);

-- 8. Private car: opened on add, closed on delete, the plate stays
INSERT INTO employee_vehicles(id, company_id, employee_id, license_plate) VALUES
  ('00000000-0000-0000-0000-00000000ee01','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000e1','55-555-55');
SELECT pg_temp.check((SELECT kind = 'private' AND license_plate = '5555555' AND end_date IS NULL FROM vehicle_assignments WHERE employee_vehicle_id = '00000000-0000-0000-0000-00000000ee01'), 'private opened');
DELETE FROM employee_vehicles WHERE id = '00000000-0000-0000-0000-00000000ee01';
SELECT pg_temp.check((SELECT end_date = israel_today() AND employee_vehicle_id IS NULL FROM vehicle_assignments WHERE license_plate = '5555555'), 'private closed, plate kept');

-- 9. Permissions: HR of A and operations of B see nothing; an employee sees only their own rows
SET ROLE authenticated;
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a3',false);
SELECT pg_temp.check((SELECT count(*) FROM vehicle_assignments) = 0, 'hr is not a fleet manager');
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a2',false);
SELECT pg_temp.check((SELECT count(*) FROM vehicle_assignments) = 0, 'tenant isolation');
SELECT pg_temp.expect_error($$INSERT INTO vehicle_assignments(asset_id, employee_id, start_date)
  VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e1', israel_today() - 200)$$, 'אין הרשאה%');
-- and the overlap message (with a name) never reaches another company
SELECT pg_temp.expect_error($$INSERT INTO vehicle_assignments(asset_id, employee_id, start_date)
  VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e1', israel_today() - 12)$$, 'אין הרשאה%');
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a5',false);
SELECT pg_temp.check((SELECT count(*) > 0 AND bool_and(employee_id = '00000000-0000-0000-0000-0000000000e2') FROM vehicle_assignments), 'employee sees own rows only');
UPDATE vehicle_assignments SET end_date = israel_today() - 16 WHERE kind = 'temporary';
SELECT pg_temp.check((SELECT end_date FROM vehicle_assignments WHERE kind = 'temporary' AND asset_id = '00000000-0000-0000-0000-00000000aa01' AND status = 'active') = israel_today() - 15, 'employee cannot edit');
RESET ROLE;
SELECT 'vehicle log: all assertions passed' AS result;
