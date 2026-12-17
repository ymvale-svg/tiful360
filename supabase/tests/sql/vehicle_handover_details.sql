\set ON_ERROR_STOP 1
-- Handover details (kind + real date) from the handover screens: set_vehicle_handover_details moves the
-- previous holder's end and the new holder's start together; returns; limits; permissions.
-- a1 IT manager of A (hands assets over, not a fleet manager) · a3 HR of A · a2 operations of B
INSERT INTO companies(id,name) VALUES ('00000000-0000-0000-0000-0000000000c1','A'),('00000000-0000-0000-0000-0000000000c2','B');
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a1','it_manager'),('00000000-0000-0000-0000-0000000000a3','hr'),('00000000-0000-0000-0000-0000000000a2','operations');
INSERT INTO user_company_access VALUES ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-0000000000c1'),('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000c2');
INSERT INTO employees(id,company_id,full_name) VALUES ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000c1','אבי'),
  ('00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000c1','בני');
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

-- e1 has had the car since 60 days ago (typed in); today it is handed to e2 (the trigger writes today)
INSERT INTO assets(id, company_id, asset_name, license_plate) VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000c1','קורולה','1234567');
UPDATE assets SET current_owner_id = '00000000-0000-0000-0000-0000000000e1';
SELECT set_config('test.uid','',false);
UPDATE vehicle_assignments SET start_date = israel_today() - 60;
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);
UPDATE assets SET current_owner_id = '00000000-0000-0000-0000-0000000000e2';
SET ROLE authenticated;

-- 1. The handover really happened 5 days ago, a temporary car: both rows move, still one shared day
SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today() - 5, 'temporary');
RESET ROLE;
SELECT pg_temp.check((SELECT end_date FROM vehicle_assignments WHERE employee_id = '00000000-0000-0000-0000-0000000000e1') = israel_today() - 5, 'previous holder ends on the real day');
SELECT pg_temp.check((SELECT start_date = israel_today() - 5 AND kind = 'temporary' AND end_date IS NULL FROM vehicle_assignments WHERE employee_id = '00000000-0000-0000-0000-0000000000e2'), 'new holder from the real day, kind set');
SET ROLE authenticated;

-- 2. Corrected forward again (2 days ago): order of updates keeps it valid
SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today() - 2, NULL);
RESET ROLE;
SELECT pg_temp.check((SELECT end_date FROM vehicle_assignments WHERE employee_id = '00000000-0000-0000-0000-0000000000e1') = israel_today() - 2
  AND (SELECT start_date FROM vehicle_assignments WHERE employee_id = '00000000-0000-0000-0000-0000000000e2') = israel_today() - 2, 'moved forward together');
SET ROLE authenticated;

-- 3. Limits: not in the future, not more than 90 days back, not before the previous holder got it
SELECT pg_temp.expect_error($$SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today() + 1, NULL)$$, '%בעתיד%');
SELECT pg_temp.expect_error($$SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today() - 91, NULL)$$, '%90 יום%');
SELECT pg_temp.expect_error($$SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today() - 61, NULL)$$, 'הרכב נמסר לעובד הקודם רק ב-%');
SELECT pg_temp.expect_error($$SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today(), 'private')$$, 'סוג השיוך לא מוכר');

-- 4. Return: the row that ended today gets the real return day
RESET ROLE;
UPDATE assets SET current_owner_id = NULL;
SET ROLE authenticated;
SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today() - 1, NULL);
RESET ROLE;
SELECT pg_temp.check((SELECT end_date FROM vehicle_assignments WHERE employee_id = '00000000-0000-0000-0000-0000000000e2') = israel_today() - 1, 'return day');
SET ROLE authenticated;
SELECT pg_temp.expect_error($$SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today() - 10, NULL)$$, 'הרכב נמסר לעובד רק ב-%');

-- 5. Permissions: HR of A and operations of B may not
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a3',false);
SELECT pg_temp.expect_error($$SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today(), NULL)$$, 'אין הרשאה%');
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a2',false);
SELECT pg_temp.expect_error($$SELECT public.set_vehicle_handover_details('00000000-0000-0000-0000-00000000aa01', israel_today(), NULL)$$, 'אין הרשאה%');
-- the system flag does not linger after a call: the IT manager still cannot write the log directly
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);
SELECT pg_temp.expect_error($$INSERT INTO vehicle_assignments(asset_id, employee_id, start_date, end_date)
  VALUES ('00000000-0000-0000-0000-00000000aa01','00000000-0000-0000-0000-0000000000e1', israel_today() - 200, israel_today() - 190)$$, 'אין הרשאה%');
RESET ROLE;
SELECT 'vehicle handover details: all assertions passed' AS result;
