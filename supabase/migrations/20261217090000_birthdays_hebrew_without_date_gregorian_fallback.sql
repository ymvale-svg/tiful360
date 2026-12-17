-- ימי הולדת החודש: עובד/ת שבחר/ה "יום הולדת עברי" אבל התאריך העברי לא נשמר לא הופיע/ה ברשימה,
-- גם כשתאריך הלידה הלועזי ממולא (עובד/ת דיווח/ה ב-12.11.2026; אושר על ידי הבעלים ב-17.12.2026).
-- מעכשיו: העדפה עברית בלי תאריך עברי → נופלים לתאריך הלועזי. הצד של המסך
-- (processBirthdaysForCurrentMonth ב-src/lib/hebrewBirthday.ts) כבר עושה את זה כשהשורה מגיעה.
--
-- SECURITY DEFINER: אותה חתימה, אותו search_path, אותם סינונים (חברה, עובד פעיל, בדיקת הגישה לחברה)
-- ואותן הרשאות כמו ב-20261108000000_lock_down_definer_rpcs.sql. השינוי היחיד — תנאי הנפילה בסוף.
CREATE OR REPLACE FUNCTION public.get_company_birthdays(_company_id uuid)
RETURNS TABLE(
  id uuid,
  full_name text,
  birth_date date,
  birthday_calendar_preference public.birthday_calendar_pref,
  hebrew_birth_day smallint,
  hebrew_birth_month smallint,
  hebrew_birth_year smallint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT e.id, e.full_name, e.birth_date,
         e.birthday_calendar_preference,
         e.hebrew_birth_day, e.hebrew_birth_month, e.hebrew_birth_year
  FROM public.employees e
  WHERE e.company_id = _company_id
    AND e.status = 'active'
    AND (
      public.is_super_admin(auth.uid())
      OR e.company_id IN (SELECT public.user_company_ids(auth.uid()))
    )
    AND (
      (e.birthday_calendar_preference = 'gregorian' AND e.birth_date IS NOT NULL)
      OR (e.birthday_calendar_preference = 'hebrew'
          AND e.hebrew_birth_day IS NOT NULL
          AND e.hebrew_birth_month IS NOT NULL)
      -- נפילה לתאריך הלועזי: העדפה עברית, אבל התאריך העברי חסר
      OR (e.birthday_calendar_preference = 'hebrew'
          AND (e.hebrew_birth_day IS NULL OR e.hebrew_birth_month IS NULL)
          AND e.birth_date IS NOT NULL)
    )
$function$;

REVOKE EXECUTE ON FUNCTION public.get_company_birthdays(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_company_birthdays(uuid) TO authenticated, service_role;
