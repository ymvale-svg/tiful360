# Page override — תפעול 360 v2: interaction components

> Extends `../MASTER.md` for the v2 rebuild (PRD: issue #75). MASTER still wins on colour, type, spacing and anti-patterns.
> Prototype: the clickable demo built in the v2 spec session. Every rule below was implemented and checked there.

## Components ported from 21st.dev

| Need | 21st.dev source | How it behaves |
|------|-----------------|----------------|
| Search + actions from anywhere | `@my/command-palette` | Ctrl/⌘+K and the header button. Groups: screens, actions, employees, vehicles, assets, tickets. Fuzzy match, ↑/↓/Enter/Esc, springy highlight row, empty state with suggestions. 16px input on touch. |
| Tabs, segmented controls, mode switch, phone bottom bar | `@educalvolpz/animated-tabs` (segment + underline variants) | One sliding indicator per tab list; arrow keys + Home/End; indicator disabled under reduced motion. |
| KPI numbers | `@ikascom/animated-number` | Rolls to the new value (600ms, ease-out cubic); green when up, red when down; `tabular-nums`. |
| Reversible actions | sonner-style toast | "בטל" button for 6s; used for deleting a punch, removing a photo, removing an alert recipient. Irreversible actions still use `useConfirm()`. |

## Motion
- 150–250ms colour/opacity; press `scale(.98)`; dialogs and drawers animate **only when they open**, never on re-render.
- Springs only for position (tab indicator, palette highlight): `cubic-bezier(.34,1.32,.5,1)`.
- `prefers-reduced-motion`: no transforms, instant indicator.

## Responsive
- Below 640px every data table becomes labelled cards (`td::before { content: attr(data-label) }`), no horizontal scroll at 375px.
- Asset lists: card grid with product photo (2 columns on phones), table view keeps a 40×30 thumbnail; choice remembered per viewer.
- A "responsive preview" (phone 390 / tablet 768 / desktop 1280) renders the same app and data in a frame — keep it in the staging build for reviewers.

## Icons
- Line SVG icons per item type (laptop, monitor, printer, AC, drill, ruler, ladder, generator, phone, chair, projector, kit). No emoji as UI icons (emoji only inside WhatsApp text).

## Permissions surface
- Each module registers its capabilities (`registerModule(id, name, caps, views)`). The groups matrix is generated from the registry, grouped by module; capabilities nobody has decided on are flagged "חדש · בחרו למי לתת" and are granted to no one until decided.
- Navigation and direct routes are filtered by the same registry ("אין הרשאה" screen).
- A test asserts every capability used in code is registered and every registered capability appears in the matrix.

## Every list: table or tiles
- Every data table has a "☰ טבלה / ▦ אריחים" switch above it; the choice is remembered per viewer and per list.
- Tiles reuse the same rows and the same click target, with a 16:9 picture on top: vehicle photo (the front photo of the FIRST handover; a photo taken from the vehicle card overrides it; else an illustration), product photo, fine document, first ticket photo, or an employee avatar (initials on a hue derived from the employee).
- Vehicles get a "צלם רכב" capture in the vehicle header, like assets.
- Plates and codes (`.mono`) never wrap.

## Back to the parent screen
- Every sub-screen starts with one back control: a 44px pill with the parent's nav icon and name ("→ ביטוחים"), a tinted arrow chip that nudges on hover, `aria-label="חזרה ל…"`.
- Keyboard: Alt+→ (or Alt+←) goes back from any sub-screen when no dialog is open.
