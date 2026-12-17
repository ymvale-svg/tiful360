# אפיון: יומן תחלופת רכבים (17.12.26)

סטטוס: אפיון לאישור · אין עדיין קוד.
מקור: שיחה עם הנהלת החשבונות במשימון, 17.12.26. הצד של משימון: `תוכנית — יומן תחלופת רכבים ופיצול חשבוניות רכב (17.12.26).md`
בריפו `ymvale-svg/mesimon`.

## 0. למה

חשבוניות פנגו, כביש 6 / חוצה צפון ומנהרות הכרמל מגיעות כריכוז לכל הרכבים (בערך 20 בחודש). הנהלת החשבונות רושמת את ההוצאה
**לכל עובד לפי הרכב שלו**, ולשם כך צריך לדעת **איזה רכב היה אצל מי ובאיזה תאריך**: רכב קבוע, זמני וחלופי. היום מחפשים את זה
בתיקים האישיים בשכר, ולכן החשבוניות האלה לא מטופלות.

משימון יפצל את החשבונית (מספר רישוי + תאריך ← עובד ← סכום לפני מע"מ). **היומן עצמו יהיה כאן**, כי כאן מוסרים ומחזירים
רכבים, וכאן כבר יש את הרכבים, העובדים והמנויים.

## 1. מה קיים היום (נבדק בקוד, קומיט `3e5f91d`)

| מה | איפה | מה חסר ליומן |
|---|---|---|
| רכבי החברה הם נכסים (`assets`) עם `license_plate`, `manufacturer_model`, `vehicle_type`, `current_km`, `license_expiry`, ומחזיק נוכחי `current_owner_id` | `assets`, `asset_groups.is_vehicle_related`, `vehicleLinkedGroups.ts`, `resolveVehiclePlate` | **רק המחזיק הנוכחי.** כשהרכב עובר, הקודם נדרס |
| מסירה / החזרה: פרוטוקול חתום עם ק"מ | `asset_handover_forms` (`direction`, `employee_id`, `odometer_km`, `signed_at`), `HandoverFlow.tsx`, `MultiHandoverFlow.tsx` | קטגוריה עם `skip_handover_form` עוברת בלי פרוטוקול. גם שינוי מחזיק ב-`EditAssetDialog` אפשרי |
| יומן פעולות | `activity_log` ("הזנת ציוד לעובד: …") | טקסט חופשי, לא מובנה |
| רכבים פרטיים של עובדים | `employee_vehicles` (עובד + מספר רישוי) | בלי תאריכים |
| מנויי רכב לפי ספק (כביש 6, נתיבי איילון, פנגו, סלופארק, מנהרות הכרמל) | `vehicle_subscriptions` | — |
| ליסינג: בקשה ← הצעות ← הוזמן ← נמסר (`delivered_at`, `asset_id`) | `vehicle_requests`, `vehicle_quotes` | — |
| הלשוניות "רכב ומנויים" ו"ליסינג ורמות רכב" במסך המשאבים | `HUB_TABS.assets` ב-`src/lib/screenAccess.ts` | — |
| API חיצוני (`open-api`): `assets`, `employee_vehicles`, `vehicle_subscriptions`, `employees` | `supabase/functions/open-api`, `_shared/openApiResources.ts` | אין משאב ליומן |

## 2. הטבלה: `vehicle_assignments`

שורה = רכב אחד אצל עובד אחד, מתאריך עד תאריך.

| שדה | סוג | מה |
|---|---|---|
| `id` | uuid | |
| `company_id` | uuid, חובה | נקבע ב-trigger מהרכב (כמו ב-`category_fields` וב-`vehicle_quotes`), לא מהלקוח |
| `asset_id` | uuid → `assets` | רכב של החברה |
| `employee_vehicle_id` | uuid → `employee_vehicles` | רכב פרטי. **בדיוק אחד** משני השדות (כמו ב-`vehicle_subscriptions_one_vehicle`) |
| `license_plate` | text, חובה | מספר הרישוי **ביום השיוך**, מנורמל: ספרות בלבד (7 או 8). לנכס אפשר לשנות מספר, והחשבונית הישנה צריכה את הישן |
| `employee_id` | uuid → `employees`, חובה | מאותה חברה (בדיקה ב-trigger, כמו `vehicle_request_check`) |
| `kind` | text | `permanent` קבוע · `temporary` זמני · `replacement` חלופי (מוסך, תאריך) · `private` רכב פרטי |
| `start_date` | date, חובה | |
| `end_date` | date | ריק = עד היום. `end_date >= start_date` |
| `start_unknown` | boolean | מהשלמה ראשונית בלי תאריך ידוע (סעיף 4), לסימון במסך |
| `handover_form_id`, `return_form_id` | uuid → `asset_handover_forms` | הפרוטוקולים, אם היו |
| `source` | text | `handover` · `manual` · `import` · `backfill` · `mesimon` |
| `notes` | text | |
| `status` | text | `active` · `void` (נרשם בטעות; לא נספר ביומן ולא בחפיפה) |
| `created_by`, `created_by_name`, `created_at`, `updated_at` | | `updated_at` — גם לסנכרון של משימון |

כללים:
- **אין חפיפה על אותו רכב:** exclusion constraint על `(COALESCE(asset_id, employee_vehicle_id), daterange(start_date, end_date, '[]'))`
  `WHERE status = 'active'` (צריך `btree_gist`). שני עובדים באותו רכב באותו יום — נדחה, עם הודעה בעברית מי מחזיק בו באותם ימים.
- **עובד יכול להחזיק שני רכבים באותו זמן** (קבוע שבמוסך + חלופי). אין אילוץ על העובד.
- **התאריכים כוללים את שני הקצוות.** שיוך חדש לרכב סוגר את השיוך הפתוח הקודם **ביום שלפני** `start_date`.
- **לא מוחקים.** תיקון = עדכון, ונרשם ב-`activity_log` עם מי ומה היה (כמו שאר הפעולות, עם המבצע המאומת ושם בזמן הפעולה).
  ביטול שיוך שנרשם בטעות — `status = 'void'`, לא DELETE.

## 3. איך היא מתמלאת

1. **מסירה / החזרה / שינוי מחזיק — אוטומטית, ב-trigger על `assets`:** כשמשתנה `current_owner_id` של נכס שהוא רכב (`license_plate`
   לא ריק, או קבוצה עם `is_vehicle_related`):
   - היה מחזיק ← השורה הפתוחה שלו נסגרת (`end_date` = היום שלפני המסירה החדשה, או היום בהחזרה);
   - יש מחזיק חדש ← שורה חדשה מהיום, `kind = permanent`, `source = handover`.

   ב-trigger ולא במסכים, כי יש לפחות שלוש דרכים לשנות מחזיק (`HandoverFlow`, `MultiHandoverFlow`, `EditAssetDialog`) ועוד ה-API, ואף
   אחת לא תפספס. אחרי שהפרוטוקול נשמר — `handover_form_id` / `return_form_id` מתעדכנים.
2. **בזרימת המסירה (UI):** כשהנכס הוא רכב — שני שדות נוספים: **סוג** (קבוע / זמני / חלופי, ברירת מחדל קבוע) ו**תאריך המסירה**
   (ברירת מחדל היום; מסירה שנרשמת באיחור — תאריך אחר). הם מתקנים את השורה שה-trigger פתח.
3. **רכב פרטי:** הוספת `employee_vehicles` ← שורה `private` מהיום (או מתאריך שמקלידים). מחיקה ← סגירה.
4. **הקלדה:** בלשונית "יומן רכבים" (סעיף 5): רכב ← עובד ← מתאריך ← עד תאריך ← סוג. גם לרכב חלופי מחברת הליסינג שאינו נכס במערכת:
   נפתח נכס בקטגוריית הרכבים בסטטוס `inactive` (רק מספר ודגם), כדי שלא תהיה רשימה שנייה של רכבים.
5. **ייבוא אקסל להיסטוריה:** דוח "רכב צמוד" מהשכר לפי חודשים, או דוח של חברת הליסינג. דרך המתאם המשותף לגיליונות (כלל ב-`AGENTS.md`).
   תצוגה מקדימה: רכב לא מוכר, עובד לא מוכר, חפיפה, תאריך לא מובן — לפני השמירה. `source = import`.
6. **רישיון רכב:** תפעול 360 כבר קורא מסמכים ב-AI (`extract-insurance-policy`, `leasing-quotes`). רישיון שמועלה לנכס ממלא מספר, דגם
   ותוקף. **ברישיון אין שם נהג**, ולכן הוא לא יוצר שיוך לבד.
7. **ממשימון:** מספר רישוי בחשבונית שאין לו שיוך בתאריך ← "שייך" במשימון ← `create` ב-`open-api` (`source = mesimon`).

## 4. השלמה ראשונית (מיגרציה חד-פעמית)

לכל רכב שיש לו היום `current_owner_id`: שורה פתוחה, מ-`signed_at` של פרוטוקול המסירה החתום האחרון לאותו עובד ולאותו נכס; אין
פרוטוקול — מ-`delivered_at` של בקשת הליסינג; גם זה אין — `start_date` = היום, `start_unknown = true`. לכל `employee_vehicles` —
שורה `private` מ-`created_at`, `start_unknown = true`. `source = backfill`. ההשלמה לאחור — בהקלדה או מהאקסל.

## 5. המסך: לשונית "יומן רכבים"

- לשונית חדשה ב-`HUB_TABS.assets`, אחרי "רכב ומנויים": `{ key: "vehicle_log", label: "יומן רכבים", roles: ["admin", "super_admin",
  "operations", "finance", "payroll"] }` (כמו "רכב ומנויים"). הרשימות — רק ב-`screenAccess.ts`.
- **לפי רכב:** מספר, דגם, מי עכשיו, מאז, ולחיצה ← ציר הזמן של הרכב. **לפי עובד:** הרכבים והתקופות. סינון: חברה, "בלי תאריך התחלה
  ידוע", "רכבים בלי מחזיק", "מנוי פעיל בלי מחזיק".
- **פעולות:** הוספה, סיום, תיקון, ייבוא. לפי `design-system/tiful360/MASTER.md` והרכיבים המשותפים (`useConfirm`, `undoToast`, `FormField`,
  `useDirtyGuard`, `StateView`, `FileDrop`).
- **בכרטיס העובד** (`EmployeeVehiclesTab`): מתחת לרכבים — "היסטוריה" עם התקופות.
- **בכרטיס הנכס** (`AssetDetailView` / `VehicleDetailsPanel`): ציר הזמן של הרכב.

## 6. הרשאות

- RLS כמו ב-`employee_vehicles`: מנהלי הרכבים (admin / super_admin / operations / finance / payroll, דרך העזרים של `user_roles` שנגזרים
  מקבוצות ההרשאות) רואים ועורכים בחברות שלהם; **עובד רואה רק את השורות שלו** (`is_my_employee_record`).
- זה מידע אישי על תנאי העסקה. לא נכנס ל-MCP של האפליקציה (שהוא לקריאה בלבד ולא חושף שכר) אלא אם יוחלט אחרת.
- `company_id` — מ-trigger בלבד, כמו בשאר הטבלאות.

## 7. משאב ב-`open-api` (בשביל משימון)

ב-`_shared/openApiResources.ts`:

```ts
vehicle_assignments: {
  table: "vehicle_assignments",
  label: "יומן רכבים",
  company: "company_id",
  actions: ["list", "get", "create", "update", "capabilities"],   // בלי delete
  order: "start_date",
  search: ["license_plate", "notes"],
  filters: ["id", "asset_id", "employee_vehicle_id", "employee_id", "license_plate", "kind", "start_date", "end_date", "source", "updated_at"],
  writable: ["asset_id", "employee_vehicle_id", "employee_id", "license_plate", "kind", "start_date", "end_date", "notes"],
  payroll: true,   // מידע אישי על תנאי עובד — רק מפתח עם scope שכר
},
```

- `create` מבחוץ נרשם עם `source = mesimon` (קבוע בצד השרת, לא מהקורא).
- חפיפה ← שגיאה בעברית ("הרכב 12-345-67 אצל … מ-… עד …"), לא הטקסט של מסד הנתונים (כמו `DbError`).
- משימון משתמש במפתח נפרד מזה של `it-api`, עם `read` + `write` (ליומן בלבד, אם יוחלט) + `payroll`, רק בחברות של משימון
  (כמו `MESIMON_COMPANY_IDS`). ההחלטה אם `payroll: true` או scope חדש `vehicles` — שאלה 3.

## 8. בדיקות

- **מסד נתונים** (`supabase/tests`): ה-trigger (מסירה, החזרה, העברה בין עובדים, שינוי מחזיק בעריכה, נכס שאינו רכב — בלי שורה);
  חסימת חפיפה; סגירת הקודם ביום שלפני; `company_id` מ-trigger; עובד מחברה אחרת נדחה; RLS (עובד רואה רק את שלו, מנהל רכבים — את
  החברה שלו, חברה אחרת — כלום).
- **ההשלמה הראשונית:** פרוטוקול חתום / בקשת ליסינג / בלי תאריך.
- **`open-api`:** `list` לפי `updated_at`; `create` עם חפיפה ← שגיאה בעברית; מפתח בלי `payroll` ← נדחה; `source` לא נקבע ע"י הקורא.
- **מסך** (vitest): ציר זמן, הוספה עם חפיפה ← הודעה, ייבוא עם שורות בעייתיות.

## 9. שלבים

1. הטבלה, האילוצים, ה-trigger, ה-RLS וההשלמה הראשונית.
2. הלשונית "יומן רכבים", וההיסטוריה בכרטיס העובד ובכרטיס הנכס. סוג ותאריך בזרימת המסירה.
3. המשאב ב-`open-api` ומפתח למשימון.
4. ייבוא אקסל, וקריאת רישיון רכב.

## 10. שאלות פתוחות

1. **כל רכב עובר היום בפרוטוקול מסירה?** יש קטגוריות רכב עם `skip_handover_form`, או רכבים שמוחלפים בלי לעדכן כאן?
2. **רכב חלופי / זמני** מחברת הליסינג או מהמוסך — נרשם היום כנכס? אם לא — מי ירשום אותו (התפעול? הנהג?), והאם נכס `inactive`
   מתאים, או שעדיף שורה ביומן עם מספר רישוי בלבד, בלי נכס?
3. **הרשאת ה-API:** `payroll` scope למשאב (כמו שכר), או scope חדש `vehicles`?
4. **מי מעדכן** את היומן ביום-יום: התפעול לבד, או גם השכר והכספים?
5. **מאיזה תאריך** צריך היסטוריה (חשבוניות פתוחות מתחילת 2026?), ומאיזה מקור — דוח השכר או דוח הליסינג?
