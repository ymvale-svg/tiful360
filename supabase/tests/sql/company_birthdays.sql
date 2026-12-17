\set ON_ERROR_STOP 1
-- get_company_birthdays: עובד/ת עם העדפה עברית בלי תאריך עברי מופיע/ה לפי התאריך הלועזי,
-- ובלי לשנות את בדיקת החברה, את סינון העובדים הפעילים ואת ההרשאות.
-- The columns and type come from 20260604081349 (not in the stub schema); the function is the
-- migration under test.
CREATE TYPE public.birthday_calendar_pref AS ENUM ('gregorian','hebrew');
ALTER TABLE public.employees
  ADD COLUMN birth_date date,
  ADD COLUMN birthday_calendar_preference public.birthday_calendar_pref NOT NULL DEFAULT 'gregorian',
  ADD COLUMN hebrew_birth_day smallint, ADD COLUMN hebrew_birth_month smallint, ADD COLUMN hebrew_birth_year smallint;
\i supabase/migrations/20261217090000_birthdays_hebrew_without_date_gregorian_fallback.sql

-- a1 user of A · a2 user of B · a9 super admin (no company access row)
INSERT INTO companies(id,name) VALUES ('00000000-0000-0000-0000-0000000000c1','A'),('00000000-0000-0000-0000-0000000000c2','B');
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a9','super_admin');
INSERT INTO user_company_access VALUES ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000c2');
INSERT INTO employees(id,company_id,full_name,status,birth_date,birthday_calendar_preference,hebrew_birth_day,hebrew_birth_month,hebrew_birth_year) VALUES
  ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000c1','greg','active','1990-11-05','gregorian',NULL,NULL,NULL),
  ('00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000c1','heb','active',NULL,'hebrew',3,2,5750),
  ('00000000-0000-0000-0000-0000000000e3','00000000-0000-0000-0000-0000000000c1','heb-no-date','active','1985-11-20','hebrew',NULL,NULL,NULL),
  ('00000000-0000-0000-0000-0000000000e4','00000000-0000-0000-0000-0000000000c1','heb-month-only','active','1987-11-21','hebrew',NULL,2,NULL),
  ('00000000-0000-0000-0000-0000000000e5','00000000-0000-0000-0000-0000000000c1','heb-nothing','active',NULL,'hebrew',NULL,NULL,NULL),
  ('00000000-0000-0000-0000-0000000000e6','00000000-0000-0000-0000-0000000000c1','greg-nothing','active',NULL,'gregorian',NULL,NULL,NULL),
  ('00000000-0000-0000-0000-0000000000e7','00000000-0000-0000-0000-0000000000c1','left','inactive','1980-11-01','hebrew',NULL,NULL,NULL),
  ('00000000-0000-0000-0000-0000000000e8','00000000-0000-0000-0000-0000000000c2','other company','active','1981-11-02','hebrew',NULL,NULL,NULL);
CREATE OR REPLACE FUNCTION pg_temp.check(_ok boolean, _what text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF _ok IS NOT TRUE THEN RAISE EXCEPTION 'FAIL: %', _what; END IF; END $$;
GRANT EXECUTE ON FUNCTION pg_temp.check(boolean, text) TO authenticated;
CREATE TEMP VIEW expected_a(full_name) AS VALUES ('greg'),('heb'),('heb-no-date'),('heb-month-only');
GRANT SELECT ON expected_a TO authenticated;

-- The function itself is unchanged apart from the body
SELECT pg_temp.check((SELECT prosecdef FROM pg_proc WHERE oid = 'public.get_company_birthdays(uuid)'::regprocedure), 'still SECURITY DEFINER');
SELECT pg_temp.check((SELECT proconfig = ARRAY['search_path=public'] FROM pg_proc WHERE oid = 'public.get_company_birthdays(uuid)'::regprocedure), 'search_path is public');
SELECT pg_temp.check(NOT has_function_privilege('anon','public.get_company_birthdays(uuid)','EXECUTE'), 'anon cannot call it');
SELECT pg_temp.check(has_function_privilege('authenticated','public.get_company_birthdays(uuid)','EXECUTE'), 'authenticated can call it');

SET ROLE authenticated;
SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);
SELECT pg_temp.check(
  (SELECT array_agg(full_name ORDER BY full_name) FROM public.get_company_birthdays('00000000-0000-0000-0000-0000000000c1'))
  = (SELECT array_agg(full_name ORDER BY full_name) FROM expected_a),
  'company A: gregorian, hebrew with a date, and hebrew without a Hebrew date but with a birth date (fallback)');
SELECT pg_temp.check(
  (SELECT birth_date FROM public.get_company_birthdays('00000000-0000-0000-0000-0000000000c1') WHERE full_name = 'heb-no-date') = '1985-11-20',
  'the fallback row carries its Gregorian birth date');
SELECT pg_temp.check(
  NOT EXISTS (SELECT 1 FROM public.get_company_birthdays('00000000-0000-0000-0000-0000000000c2')),
  'a user of A sees nothing of B');

SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a2',false);
SELECT pg_temp.check(
  NOT EXISTS (SELECT 1 FROM public.get_company_birthdays('00000000-0000-0000-0000-0000000000c1')),
  'a user of B sees nothing of A');

SELECT set_config('test.uid','00000000-0000-0000-0000-0000000000a9',false);
SELECT pg_temp.check(
  (SELECT count(*) FROM public.get_company_birthdays('00000000-0000-0000-0000-0000000000c1')) = 4,
  'super admin sees company A');

SELECT set_config('test.uid','',false);
SELECT pg_temp.check(
  NOT EXISTS (SELECT 1 FROM public.get_company_birthdays('00000000-0000-0000-0000-0000000000c1')),
  'no signed-in user, no rows');
RESET ROLE;

SELECT 'birthdays: all assertions passed';
