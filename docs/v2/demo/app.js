/* Tiful360 v2 — clickable prototype. One shared demo state drives all four surfaces. */
(function () {
  "use strict";
  const KEY = "t360demo-v5";

  /* ---------- state ---------- */
  function fresh() {
    const s = window.SEED();
    s.activity = [
      { at: "20.11 09:12", text: `שמעון דהן החזיר מד לייזר LS-0021 למחסן א'` },
      { at: "20.11 08:55", text: `קריאה FX-1189 נפתחה מהבוט: חסר כיסא בחדר 108` },
      { at: "20.11 07:00", text: `שגרת "ימי עבודה" הדליקה 3 אזורי תאורה` },
    ];
    s.rules = [
      { cat: "IT", team: "IT", sla: 24 }, { cat: `מיזוג`, team: `קבלן מיזוג`, sla: 6 }, { cat: `חשמל`, team: `תפעול`, sla: 8 },
      { cat: `ריהוט`, team: `תפעול`, sla: 24 }, { cat: `ניקיון`, team: `תפעול`, sla: 4 }, { cat: `מפתחות וגישה`, team: `תפעול`, sla: 24 }, { cat: `אחר`, team: `תפעול`, sla: 48 },
    ];
    s.teams = [`תפעול`, "IT", `קבלן מיזוג`, `ספק מדפסות`];
    s.pm = [
      { id: "pm1", name: `בדיקת מטפים`, every: `חצי שנה`, next: "2026-11-30", team: `תפעול`, cat: `אחר` },
      { id: "pm2", name: `ניקוי מסנני מזגנים`, every: `רבעון`, next: "2026-12-01", team: `תפעול`, cat: `מיזוג` },
      { id: "pm3", name: `טיפול שנתי למזגנים`, every: `שנה`, next: "2027-03-01", team: `קבלן מיזוג`, cat: `מיזוג` },
    ];
    s.cases = { onboarding: ["e11"], leaving: ["e12"] };
    s.offChecks = { e12: { forms: false } };
    s.audit = [
      { at: "18.11 10:40", text: `עידו רז ביצע: ויפלנס › פרויקטים (כתיבה) לתמר אלון · AR-0147` },
      { at: "18.11 09:12", text: `עידו רז ביצע: פריוריטי › הנדסה (כתיבה) לתמר אלון · AR-0147` },
      { at: "17.11 16:30", text: `אורי גל אישר כבעל מערכת · AR-0147` },
      { at: "17.11 14:02", text: `אבי מזרחי אישר כמנהל (וואטסאפ) · AR-0147` },
      { at: "17.11 11:20", text: `נועה פרץ הגישה וחתמה · AR-0147` },
    ];
    s.apiKeys = [{ name: `משימון — סגירת קריאות`, scope: `סגירת קריאה בלבד`, created: "12.11", last: `היום 09:26` }];
    s.renewed = {};
    s.botState = {};
    s.labelsPrinted = 0;
    s.docs = seedDocs();
    return s;
  }
  function seedDocs() { return [{ id: "DOC-1", kind: "חשבונית", name: "חשבונית 88213 · אלקטרה מחשבים", date: "2025-03-04", expiry: null, refs: [{ t: "asset", id: "IT-00318" }, { t: "asset", id: "IT-00322" }, { t: "asset", id: "IT-00401" }] }, { id: "DOC-2", kind: "רישיון רכב", name: "רישיון רכב 33-221-10", date: "2025-12-05", expiry: "2026-12-05", refs: [{ t: "veh", id: "33-221-10" }] }]; }
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); if (o && o.v === 5 && o.rules) { if (!o.docs) o.docs = seedDocs(); if (!o.accidents) o.accidents = window.SEED().accidents; (o.leases || []).forEach((l) => { if (l.stage === 2 && !l.chosen) l.stage = 1; }); return o; } } } catch (e) { /* storage blocked */ }
    return null;
  }
  let S = load() || fresh();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  const U = {
    mode: "console", view: "today", param: null, tab: null, f: {}, modal: null, drawer: null, navOpen: false,
    fTab: "scan", fFlow: null, scanned: null, cart: { emp: "", items: [] }, ret: null, ho: null, fTicket: null,
    pTab: "home", pFlow: null, pTicket: null, nt: null, botUser: "e4", typing: false, signed: {}, tour: false,
    q: "", assetView: (() => { try { return localStorage.getItem("t360-assetView") || "grid"; } catch (e) { return "grid"; } })(), assetSt: "all", fixTeam: "all", loanTab: "open", camGroup: "all", floor: 2, locSel: "L1", search: "",
  };

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const E = (id) => S.employees.find((e) => e.id === id);
  const en = (id) => (E(id) ? E(id).name : "—");
  const LOC = (id) => S.locations.find((l) => l.id === id);
  const AS = (id) => S.assets.find((a) => a.id === id);
  const VE = (p) => S.vehicles.find((v) => v.plate === p);
  const APP = (id) => S.apps.find((a) => a.id === id);
  const POL = (id) => S.policies.find((p) => p.id === id);
  const TK = (id) => S.tickets.find((t) => t.id === id);
  const RQ = (id) => S.requests.find((r) => r.id === id);
  const INT = (id) => S.integrations.find((i) => i.id === id);
  function locPath(id) { const out = []; let l = LOC(id); while (l) { out.unshift(l.name); l = LOC(l.parent); } return out.join(" › ") || "—"; }
  function locShort(id) { const l = LOC(id); return l ? l.name : "—"; }
  function descendants(id) { const out = [id]; S.locations.filter((l) => l.parent === id).forEach((c) => out.push(...descendants(c.id))); return out; }
  const TODAY = new Date(2026, 10, 20);
  function pd(s) { if (!s) return null; const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); }
  function iso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  function fd(s) { const d = pd(s); if (!d) return "—"; const dd = String(d.getDate()).padStart(2, "0"), mm = String(d.getMonth() + 1).padStart(2, "0"); return d.getFullYear() === 2026 ? `${dd}.${mm}` : `${dd}.${mm}.${String(d.getFullYear()).slice(2)}`; }
  function days(s) { return Math.round((pd(s) - TODAY) / 864e5); }
  function addDays(s, n) { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); }
  function now() { const r = new Date(); return new Date(2026, 10, 20, r.getHours(), r.getMinutes()); }
  function hm(d) { d = d || now(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }
  function stamp() { return `20.11 ${hm()}`; }
  function isoLocal(d) { return `${iso(d)}T${hm(d)}`; }
  function dt(s) { const [a, b] = s.split("T"); const d = pd(a); const [h, m] = (b || "00:00").split(":").map(Number); d.setHours(h, m); return d; }
  const money = (n) => "₪" + Number(n).toLocaleString("he-IL");
  function chip(t, c) { return `<span class="chip c-${c || "mute"}">${esc(t)}</span>`; }
  function daysChip(n) {
    if (n < 0) return chip(`באיחור ${-n} ימים`, "bad");
    if (n === 0) return chip(`היום`, "bad");
    if (n <= 7) return chip(`בעוד ${n} ימים`, "warn");
    if (n <= 30) return chip(`בעוד ${n} ימים`, "info");
    return chip(`בעוד ${n} ימים`, "mute");
  }
  function act(text) { S.activity.unshift({ at: stamp(), text }); S.activity = S.activity.slice(0, 40); }
  function audit(text) { S.audit.unshift({ at: stamp(), text }); }
  function next(p) { S.seq[p] = (S.seq[p] || 0) + 1; const n = S.seq[p]; return p === "FX" ? `FX-${n}` : `${p}-${String(n).padStart(4, "0")}`; }
  function pushChat(emp, text, buttons) { (S.chats[emp] = S.chats[emp] || []).push({ from: "bot", text, buttons: buttons || [] }); }
  function toast(text, kind, undo) {
    const box = document.getElementById("toasts"); if (!box) return;
    const el = document.createElement("div"); el.className = "toast " + (kind || ""); el.setAttribute("role", kind === "bad" ? "alert" : "status");
    const sp = document.createElement("span"); sp.textContent = text; el.appendChild(sp);
    if (undo) { const b = document.createElement("button"); b.className = "undo"; b.textContent = "בטל"; b.onclick = () => { undo(); el.remove(); }; el.appendChild(b); }
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, undo ? 6000 : 3200);
  }
  const ME = () => S.me.console;

  const AST = { in_use: [`בשימוש`, "ok"], stock: [`במלאי`, "info"], loan: [`בהשאלה`, "warn"], repair: [`בתיקון`, "bad"], lost: [`אבד`, "mute"] };
  const TST = { new: [`חדשה`, "info"], progress: [`בטיפול`, "warn"], vendor: [`ממתין לגורם חוץ`, "mute"], done: [`נסגרה`, "ok"] };
  const REQ_ST = { request: "נשלח", manager: "ממתין למנהל", owner: "ממתין למנהל מערכות מידע", exec: "אושר · בביצוע", verify: "בוצע · בדוק/י שהגישה עובדת", done: "בוצע ✓", rejected: "נדחה" };
  const STAGES = [["request", `בקשה`], ["manager", `אישור מנהל`], ["owner", `אישור מנהל מערכות מידע`], ["exec", `ביצוע`], ["verify", `אימות`], ["done", `פרוטוקול`]];
  const STAGE_CHIP = { manager: [`ממתין למנהל`, "warn"], owner: [`ממתין למנהל מערכות מידע`, "warn"], exec: [`בביצוע`, "info"], verify: [`ממתין לאימות`, "info"], done: [`הושלם`, "ok"], rejected: [`נדחה`, "bad"] };
  const CATS = ["IT", `מיזוג`, `חשמל`, `ריהוט`, `ניקיון`, `מפתחות וגישה`, `אחר`];
  const LEVEL_ABBR = { "צפייה": "צ", "כתיבה": "כ", "מנהל": "מ" };

  function ast(a) { return chip(AST[a.status][0], AST[a.status][1]); }
  function tst(t) { return chip(TST[t.status][0], TST[t.status][1]); }
  function breached(t) { return t.status !== "done" && dt(t.due) < now(); }
  function slaText(t) {
    if (t.status === "done") return `נסגרה`;
    const m = Math.round((dt(t.due) - now()) / 6e4);
    if (m < 0) { const h = Math.round(-m / 60); return h >= 1 ? `חורג ב-${h} ש'` : `חורג ב-${-m} דק'`; }
    const h = Math.floor(m / 60);
    return h >= 24 ? `יעד ${fd(t.due)}` : h >= 1 ? `נותרו ${h} ש'` : `נותרו ${m} דק'`;
  }
  function overdue(l) { return l.status === "open" && days(l.due) < 0; }
  function openLoans() { return S.loans.filter((l) => l.status === "open"); }
  function loanOf(assetId) { return S.loans.find((l) => l.status === "open" && l.items.includes(assetId) && !l.returned.includes(assetId)); }

  /* pool vehicles: trips with GPS at check-in / check-out */
  const PL = (id) => S.places.find((p) => p.id === id);
  const openTrip = (plate) => S.trips.find((t) => t.plate === plate && !t.end);
  const myTrip = (emp) => S.trips.find((t) => t.emp === emp && !t.end);
  const tHM = (s) => s.slice(11, 16);
  const tWhen = (s) => (s.slice(0, 10) === iso(TODAY) ? `היום ${tHM(s)}` : `${fd(s)} ${tHM(s)}`);
  function tripHours(t) { const e = t.end ? dt(t.end.at) : now(); return Math.max(0, (e - dt(t.start.at)) / 36e5); }
  function durText(h) { const m = Math.round(h * 60); return m < 60 ? `${m} דק'` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")} ש'`; }
  const staleTrip = (t) => !t.end && tripHours(t) > 10;
  function fakeFix(placeId) { const p = PL(placeId) || S.places[0]; const j = () => (Math.random() - 0.5) * 0.0002; return { place: p.id, lat: +(p.lat + j()).toFixed(5), lng: +(p.lng + j()).toFixed(5), acc: 4 + Math.round(Math.random() * 8) }; }
  const mapsUrl = (x) => `https://www.google.com/maps?q=${x.lat},${x.lng}`;
  function posText(x) { return `${esc(PL(x.place) ? PL(x.place).name : "—")}${x.acc ? ` <span class="sub mono">±${x.acc} מ'</span>` : ""}`; }
  function poolState(v) { const t = openTrip(v.plate); return t ? chip(`בשימוש · ${en(t.emp)} מ-${tWhen(t.start.at)}`, staleTrip(t) ? "bad" : "warn") : chip(`פנוי · ${PL(v.lastPos.place).name}`, "ok"); }
  function startTrip(plate, emp, pos, km) {
    const v = VE(plate); const t = { id: next("TR"), plate, emp, start: { at: isoLocal(now()), ...pos, km }, end: null };
    S.trips.unshift(t); v.status = "inuse"; act(`${en(emp)} נכנס/ה לרכב ${plate} · ${PL(pos.place).name}`); return t;
  }
  function endTrip(t, pos, km, by) {
    const v = VE(t.plate); t.end = { at: isoLocal(now()), ...pos, km }; if (by) t.end.by = by;
    v.km = Math.max(v.km, km); v.lastPos = { ...pos, at: t.end.at }; v.status = "pool"; afterKm(v);
    act(`${en(t.emp)} יצא/ה מרכב ${t.plate} · ${PL(pos.place).name} · ${km - t.start.km} ק"מ`);
  }
  function tripPanel(who) {
    const T = U.trip && U.trip.who === who ? U.trip : null; const mine = myTrip(who);
    const pools = S.vehicles.filter((v) => v.pool);
    if (T && T.step === "pick") return `<div class="tile hl"><b>על איזה רכב נכנסת?</b><span class="sub">סרקו את המדבקה שעל לוח המחוונים, או בחרו:</span>${pools.map((v) => { const o = openTrip(v.plate); return `<button class="pick" data-a="trip-pick" data-v="${v.plate}" ${o ? "disabled" : ""}><span><b>${v.plate}</b> · ${esc(v.model)}</span><span class="sub">${o ? `בשימוש ע"י ${esc(en(o.emp))} מ-${tWhen(o.start.at)}` : `פנוי · חונה ב${esc(PL(v.lastPos.place).name)}`}</span></button>`; }).join("")}${btn(`ביטול`, "trip-cancel", "", "ghost")}</div>`;
    if (T && (T.step === "locating" || T.step === "endlocating")) return `<div class="tile hl"><div class="loading"><span class="spin"></span> מאתר מיקום GPS…</div></div>`;
    if (T && T.step === "confirm") { const v = VE(T.plate); return `<div class="tile hl"><b>${v.plate} · ${esc(v.model)}</b><div class="gps">${icon("pin")}<span>${posText(T.pos)}</span><span class="sub">${hm()}</span></div>${odoBlock(T, "tr-km")}<div class="acts col">${btn(`התחל נסיעה`, "trip-go", "", "pri big", U.f["tr-km"] ? "" : "disabled")}${btn(`ביטול`, "trip-cancel", "", "ghost")}</div><span class="sub">המיקום נשמר רק בכניסה וביציאה מהרכב, לא לאורך הנסיעה.</span></div>`; }
    if (T && T.step === "end") { const t = mine; const v = VE(t.plate); return `<div class="tile hl"><b>סיום נסיעה · ${v.plate}</b><div class="gps">${icon("pin")}<span>${posText(T.pos)}</span><span class="sub">${hm()}</span></div><label class="fld sim"><span>(בהדמיה) איפה אתה עכשיו?</span><select id="tr-place" data-a2="tr-place">${S.places.map((p) => `<option value="${p.id}" ${p.id === T.pos.place ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>${odoBlock(T, "tr-km2")}<div class="acts col">${btn(`סיים נסיעה ושחרר את הרכב`, "trip-finish", "", "ok big", U.f["tr-km2"] ? "" : "disabled")}${btn(`חזרה`, "trip-cancel", "", "ghost")}</div></div>`; }
    if (mine) { const v = VE(mine.plate); return `<div class="tile hl"><span class="sub">רכב מאגר</span><b>אתה ברכב ${v.plate} · ${esc(v.model)}</b><span class="sub">מ-${tWhen(mine.start.at)} · יצאת מ${esc(PL(mine.start.place).name)} · ${durText(tripHours(mine))}</span>${btn(`יצאתי מהרכב`, "trip-end", who, "big")}</div>`; }
    return `<div class="tile"><div class="row"><div class="grow"><b>רכב מאגר</b><div class="sub">${pools.filter((v) => !openTrip(v.plate)).length} מתוך ${pools.length} פנויים</div></div>${btn(`נכנסתי לרכב`, "trip-start", who, "pri")}</div></div>`;
  }
  function tripsTable(list, withVeh) {
    return `<div class="tbl"><table><thead><tr><th>מס'</th>${withVeh ? "<th>רכב</th>" : ""}<th>עובד</th><th>כניסה</th><th>מאיפה</th><th>יציאה</th><th>לאן</th><th>ק"מ</th><th>משך</th><th></th></tr></thead><tbody>${list.map((t) => `<tr class="${!t.end ? (staleTrip(t) ? "rbad" : "ropen") : ""}"><td class="mono">${t.id}</td>${withVeh ? `<td><button class="lnk mono" data-a="open-veh" data-v="${t.plate}">${t.plate}</button></td>` : ""}<td>${esc(en(t.emp))}</td><td class="mono">${tWhen(t.start.at)}</td><td><a href="${mapsUrl(t.start)}" target="_blank" rel="noopener">${esc(PL(t.start.place).name)}</a></td><td class="mono">${t.end ? tWhen(t.end.at) : "—"}</td><td>${t.end ? `<a href="${mapsUrl(t.end)}" target="_blank" rel="noopener">${esc(PL(t.end.place).name)}</a>${t.end.by ? ` <span class="sub">(נסגר ע"י ${esc(en(t.end.by))})</span>` : ""}` : staleTrip(t) ? chip(`פתוחה ${durText(tripHours(t))}`, "bad") : chip(`בנסיעה`, "warn")}</td><td class="num">${t.end ? (t.end.km - t.start.km).toLocaleString("he-IL") : "—"}</td><td class="num">${durText(tripHours(t))}</td><td>${!t.end ? btn(`סגור ידנית`, "modal", "tripclose:" + t.id, "sm ghost") : ""}</td></tr>`).join("") || `<tr><td colspan="10">${empty(`אין נסיעות.`)}</td></tr>`}</tbody></table></div>`;
  }

  function obligations() {
    const o = [];
    S.vehicles.forEach((v) => o.push({ key: "veh:" + v.plate, title: `טסט ${v.plate} · ${v.model}`, due: v.test, owner: v.driver ? en(v.driver) : `מאגר`, kind: `רכב`, go: ["fleet", v.plate] }));
    S.policies.forEach((p) => o.push({ key: "pol:" + p.id, title: `ביטוח: ${p.name}`, due: p.to, owner: en("e1"), kind: `ביטוח`, go: ["insurance", p.id] }));
    S.assets.filter((a) => a.warranty && days(a.warranty) > -45 && days(a.warranty) <= 120).forEach((a) => o.push({ key: "ast:" + a.id, title: `אחריות: ${a.name} (${a.id})`, due: a.warranty, owner: a.holder ? en(a.holder) : "—", kind: `אחריות`, go: ["assets", a.id] }));
    (S.rentals || []).forEach((r) => rentKeyDates(r).forEach((x) => o.push({ key: `rent:${r.id}:${x.k}`, title: x.title, due: x.due, owner: en("e1"), kind: x.kind, go: ["rentals", r.id] })));
    (S.fines || []).filter((f) => fineOpen(f)).forEach((f) => o.push({ key: "fine:" + f.id, title: `דוח תנועה ${f.id} · ${f.plate} · ${f.emp ? en(f.emp) + " · " + f.status : "לא שויך"}`, due: fineDue(f), owner: en("e1"), kind: "דוח תנועה", go: ["fleet", null, "fines"] }));
    if (S.services) S.vehicles.forEach((v) => { const x = svc(v); o.push({ key: "svc:" + v.plate, title: `${x.name} ${x.nextKm.toLocaleString("he-IL")} · ${v.plate} · ${v.model}`, due: x.eta, owner: v.driver ? en(v.driver) : "מאגר", kind: "טיפול", go: ["fleet", v.plate] }); });
    (S.accessKeeps || []).filter((k) => !k.done).forEach((k) => o.push({ key: "keep:" + k.id, title: `הרשאה שנשארה אחרי עזיבה · ${en(k.emp)} · ${APP(k.app).name} › ${k.mod} — ${k.why}`, due: k.until, owner: en(S.itManager), kind: "חריג עזיבה", go: ["people", k.emp] }));
    S.manualObligations.forEach((m) => o.push({ key: "man:" + m.id, title: m.title, due: m.due, owner: en(m.owner), kind: m.kind }));
    o.forEach((x) => (x.days = days(x.due)));
    return o.sort((a, b) => a.days - b.days);
  }
  function renewObligation(key, date) {
    const [k, id] = key.split(":");
    if (k === "veh") VE(id).test = date;
    if (k === "pol") { const p = POL(id); p.from = addDays(p.to, 1); p.to = date; }
    if (k === "ast") AS(id).warranty = date;
    if (k === "keep") S.accessKeeps.find((x) => x.id === id).until = date;
    if (k === "man") S.manualObligations.find((m) => m.id === id).due = date;
    if (k === "rent") { const [, rid, f] = key.split(":"); const r = RC(rid); if (f === "to") r.to = date; else if (f === "gu") r.guarantee.until = date; else if (f === "ti") r.tenantIns.until = date; else if (f.startsWith("opt")) r.options[+f.slice(3)].notice = date; }
  }

  function ruleFor(cat) { return S.rules.find((r) => r.cat === cat) || S.rules[S.rules.length - 1]; }
  function createTicket(o) {
    const rule = ruleFor(o.cat);
    const id = next("FX"); const c = now(); const due = new Date(c.getTime() + rule.sla * 36e5);
    const t = { id, title: o.title, cat: o.cat, loc: o.loc || null, asset: o.asset || null, status: "new", team: o.team || rule.team, assignee: null, by: o.by, source: o.source, created: isoLocal(c), due: isoLocal(due),
      photos: o.photos || [], events: [{ at: stamp(), text: `נפתחה ע"י ${en(o.by)} · ${o.source}${(o.photos || []).length ? ` · ${o.photos.length} תמונות` : ""}` }, { at: stamp(), text: `נותבה ל${o.team || rule.team} לפי כלל "${o.cat}" · יעד ${rule.sla} ש'` }] };
    S.tickets.unshift(t); act(`קריאה ${id} נפתחה: ${o.title}`);
    return t;
  }
  function closeTicket(t, note, who) {
    t.status = "done"; t.events.push({ at: stamp(), text: `נסגרה ע"י ${en(who)}${note ? " · " + note : ""}` });
    act(`${en(who)} סגר את ${t.id}`);
    if (S.chats[t.by] || t.by === "e4") pushChat(t.by, `הקריאה ${t.id} נסגרה ✅\n*${t.title}*${note ? "\n" + note : ""}\nאיך היה הטיפול?`, ["👍", "👎"]);
  }

  /* access */
  function pkgFor(title) { if (/קניי/.test(title)) return S.packages[0]; if (/מהנדס/.test(title)) return S.packages[1]; if (/חשב/.test(title)) return S.packages[2]; return null; }
  function isException(g) { const p = pkgFor(E(g.emp).title); if (!p) return false; return !p.lines.some((l) => l[0] === g.app && l[1] === g.mod); }
  function reqDone(r) { return r.lines.filter((l) => l.status === "done").length; }
  function stageIndex(r) { return STAGES.findIndex((s) => s[0] === r.stage); }
  function afterOwner(r) {
    r.stage = "exec";
    const future = days(r.start) > 0;
    r.lines.forEach((l) => { if (l.status === "pending" && APP(l.app).auto && future && r.type !== `ניתוק`) { l.status = "scheduled"; l.at = `${fd(r.start)} 08:00`; } });
  }
  function approve(r, level, via, who) {
    if (level === "manager") { r.approvals.manager = { by: who, at: stamp(), via }; r.stage = "owner"; audit(`${en(who)} אישר כמנהל (${via}) · ${r.id}`); }
    else { itApprove(r, who, via); }
    if (level === "manager") { sendToIT(r); act(`בקשת הרשאה ${r.id} אושרה ע"י המנהל · נשלחה לאישור ${en(S.itManager)}`); }
  }
  function execLine(r, i, user, who) {
    const l = r.lines[i]; l.status = "done"; l.user = user || l.user || (E(r.emp).name.split(" ")[0] + ".").toUpperCase(); l.at = stamp(); l.by = who;
    audit(`${who === "auto" ? `ביצוע אוטומטי` : en(who) + " ביצע"}: ${APP(l.app).name} › ${l.mod} (${l.level}) ${r.type === `ניתוק` ? `— נותק מ` : `ל`}${en(r.emp)} · ${r.id}`);
    if (r.lines.every((x) => x.status === "done")) { if (r.type === `ניתוק`) { finishRequest(r); snapVersion(r, "ניתוק בוצע · סופי"); } else { r.stage = "verify"; snapVersion(r, "בוצע · ממתין לאימות"); act(`כל השורות ב-${r.id} בוצעו — ממתין לאימות`); } }
  }
  function finishRequest(r) {
    r.stage = "done"; r.doneAt = stamp();
    r.lines.forEach((l) => {
      S.grants = S.grants.filter((g) => !(g.emp === r.emp && g.app === l.app && g.mod === l.mod));
      if (r.type !== `ניתוק`) S.grants.push({ id: "G" + Date.now() + Math.random(), emp: r.emp, app: l.app, mod: l.mod, level: l.level, since: iso(TODAY) });
    });
    audit(`${r.id} הושלם · פרוטוקול ${r.type === `ניתוק` ? `ניתוק` : `ביצוע`} נשמר בתיק של ${en(r.emp)}`); if (r.type !== `ניתוק`) snapVersion(r, "סופי · העובד אימת");
    act(`פרוטוקול ${r.id} נוצר ונשמר בתיק העובד`);
  }
  function newRequest(o) {
    const r = { id: next("AR"), emp: o.emp, type: o.type, by: o.by, start: o.start, reason: o.reason, stage: o.skipManager ? "owner" : "manager", created: iso(TODAY), approvals: {},
      lines: o.lines.map((l) => ({ app: l[0], mod: l[1], level: l[2], status: "pending", user: "", at: "", by: "" })) };
    S.requests.unshift(r);
    audit(`${en(o.by)} הגיש וחתם · ${r.id}`); if (o.sig) r.sigReq = { img: o.sig }; snapVersion(r, "בקשה · נחתמה ע\"י המבקש");
    const mgr = E(o.emp).manager; if (o.skipManager) { sendToIT(r); return r; }
    if (mgr && !o.silent) pushChat(mgr, `בקשת הרשאה ${r.id} ממתינה לאישורך 🔐\n*${en(o.emp)}* · ${r.lines.map((l) => `${APP(l.app).name} › ${l.mod} · ${l.level}`).join("\n")}\nנימוק: ${o.reason || "—"}\nביקש/ה: ${en(o.by)}`, [`מאשר ✅`, `לא ❌`, `פרטים`]);
    return r;
  }

  /* ---------- small renderers ---------- */
  function nwPlate(h) { return String(h).replace(/(^|[^\w-])(\d{2,3}-\d{2,3}-\d{2,3})(?![\w-])/g, '$1<span class="nw">$2</span>'); }
  function remTxt(n) { return n < 0 ? `חריגה של ${(-n).toLocaleString("he-IL")}` : `נשארו ${n.toLocaleString("he-IL")}`; }
  function head(title, sub, actions) { return `<div class="vhead"><div class="vt"><h1>${nwPlate(title)}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}</div><div class="vact">${actions || ""}</div></div>`; }
  function tabs(list, cur, a) { return `<div class="tabs" role="tablist">${list.map(([k, l, n]) => `<button class="tab${k === cur ? " on" : ""}" role="tab" aria-selected="${k === cur}" data-a="${a || "tab"}" data-v="${k}">${l}${n != null ? ` <span class="cnt">${n}</span>` : ""}</button>`).join("")}</div>`; }
  function btn(label, a, v, cls, extra) { return `<button type="button" class="btn ${cls || ""}" data-a="${a}" data-v="${esc(v == null ? "" : v)}" ${extra || ""}>${label}</button>`; }
  function empOpts(sel, list) { return `<option value="">בחר/י עובד…</option>` + (list || S.employees).map((e) => `<option value="${e.id}" ${e.id === sel ? "selected" : ""}>${esc(e.name)} · ${esc(e.dept)}</option>`).join(""); }
  function locOpts(sel) { return S.locations.map((l) => `<option value="${l.id}" ${l.id === sel ? "selected" : ""}>${esc(locPath(l.id))}</option>`).join(""); }
  function field(label, inner, id) { return `<label class="fld" ${id ? `for="${id}"` : ""}><span>${label}</span>${inner}</label>`; }
  function inp(id, val, attrs) { return `<input id="${id}" data-f="${id}" value="${esc(val == null ? "" : val)}" ${attrs || ""}>`; }
  function fv(id, dflt) { return U.f[id] != null ? U.f[id] : dflt; }
  function empty(text) { return `<div class="empty">${text}</div>`; }
  function backLink(view, label) { const b = NAVSTACK[NAVSTACK.length - 1]; const target = b ? b.view : view; const nav = NAV.flatMap((g) => g[1]).find((x) => x[0] === target); const lab = backLabel(label); return `<nav class="crumbs" aria-label="מיקום"><button class="back" data-a="nav-back" data-v="${view}" aria-label="חזרה ל${esc(lab)}" title="חזרה (Alt+→)"><span class="barrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>${nav ? icon(nav[2]) : ""}<span>${esc(lab)}</span></button></nav>`; }
  function sig(id, label) {
    if (U.signed[id]) return `<div class="sigbox done"><span>✓ ${label} — נחתם</span>${btn(`נקה`, "sigclear", id, "sm ghost")}</div>`;
    return `<div class="sigbox"><canvas class="sig" id="${id}" aria-label="${esc(label)}"></canvas><div class="sigrow"><span class="sub">${label} · חתמו באצבע או בעכבר</span>${btn(`נקה`, "sigclear", id, "sm ghost")}</div></div>`;
  }
  function qr(text, px) {
    let h = 2166136261; for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const n = 21; let r = ""; const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#111"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#111"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const inF = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (!inF && rnd() > 0.52) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="#111"/>`;
    }
    return `<svg class="qr" viewBox="-2 -2 25 25" width="${px || 72}" height="${px || 72}" role="img" aria-label="קוד QR ${esc(text)}"><rect x="-2" y="-2" width="25" height="25" fill="#fff"/>${finder(0, 0)}${finder(14, 0)}${finder(0, 14)}${r}</svg>`;
  }
  function label(a) { return `<div class="sticker">${qr(a.id, 64)}<div><b>${esc(a.id)}</b><span>${esc(a.name)}</span><small>t360.link/a/${esc(a.id)}</small></div></div>`; }
  function car(marks, prev, clickable) {
    const m = (list, cls, start) => list.map((k, i) => `<g class="mk ${cls}"><circle cx="${k.x}" cy="${k.y}" r="6"/><text x="${k.x}" y="${k.y + 3}" text-anchor="middle">${start + i + 1}</text></g>`).join("");
    return `<svg class="car" viewBox="0 0 200 100" ${clickable ? `data-a="carclick" role="button" aria-label="לחצו על מקום הנזק בשרטוט"` : `aria-hidden="true"`}>
      <rect x="14" y="12" width="172" height="76" rx="30" class="body"/><rect x="58" y="20" width="70" height="60" rx="10" class="roof"/>
      <path d="M128 22 L150 28 L150 72 L128 78 Z" class="glass"/><path d="M58 22 L44 30 L44 70 L58 78 Z" class="glass"/>
      <rect x="34" y="4" width="26" height="10" rx="4" class="wheel"/><rect x="140" y="4" width="26" height="10" rx="4" class="wheel"/><rect x="34" y="86" width="26" height="10" rx="4" class="wheel"/><rect x="140" y="86" width="26" height="10" rx="4" class="wheel"/>
      <text x="186" y="54" class="dir">חזית</text>${m(prev || [], "old", 0)}${m(marks || [], "new", (prev || []).length)}</svg>`;
  }
  function stepper(list, cur) { return `<ol class="stepper">${list.map((s, i) => `<li class="${i < cur ? "done" : i === cur ? "now" : ""}"><i>${i < cur ? "✓" : i + 1}</i><span>${s}</span></li>`).join("")}</ol>`; }

  /* ---------- console views ---------- */
  const IC = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
    car: '<path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/><path d="M5 12h14"/>',
    shield: '<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M12 14v3l2 1"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13 13 21a2.8 2.8 0 0 1-4-4l8-8z" transform="translate(-2 -2)"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
    cam: '<rect x="2" y="7" width="14" height="10" rx="2"/><path d="m16 11 6-3v8l-6-3"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    flow: '<path d="M4 6h10M4 12h16M4 18h7"/><path d="m17 3 3 3-3 3"/>',
    plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
    upload: '<path d="M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    building: '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 16v4"/>',
    printer: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    snow: '<path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5 4.9 17.5"/><path d="m9 4 3 2 3-2M9 20l3-2 3 2"/>',
    drill: '<path d="M3 7h11v6H3z"/><path d="M14 9h5l2 1-2 1h-5M7 13l-1 7h4l1-7"/>',
    ruler: '<path d="m3 17 14-14 4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
    ladder: '<path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    chair: '<path d="M7 3h10v8H7zM5 11h14v3H5zM7 14v7M17 14v7"/>',
    projector: '<rect x="2" y="8" width="20" height="9" rx="2"/><circle cx="16" cy="12.5" r="2.5"/><path d="M6 17v3M18 17v3"/>',
    kit: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12h18"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    rail: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    up: '<path d="M7 17 17 7M8 7h9v9"/>', down: '<path d="M7 7l10 10M17 8v9H8"/>', flat: '<path d="M5 12h14"/>',
  };
  const icon = (n, cls) => `<svg class="ic ${cls || ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ""}</svg>`;
  function spark(vals) {
    const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
    const xy = vals.map((v, i) => [(i / (vals.length - 1)) * 94 + 3, 29 - ((v - min) / span) * 26]);
    const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
    const [lx, ly] = xy[xy.length - 1], fx = xy[0][0];
    return `<svg class="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${lx},32L${fx},32Z" class="sa"/><path d="${d}" class="sl" vector-effect="non-scaling-stroke"/><path d="M${lx},${ly}h0" class="sd1" vector-effect="non-scaling-stroke"/><path d="M${lx},${ly}h0" class="sd2" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function stat(n, label, trend, go, good) {
    const vals = [...trend, n]; const delta = n - trend[0]; const dir = delta > 0 ? "up" : delta < 0 ? "down" : "flat";
    const tone = delta === 0 || good === "neutral" ? "" : (good === "down") === delta < 0 ? "good" : "badt";
    return `<button class="stat" data-a="go" data-v="${go}"><span class="sl-l">${label}</span><span class="sv"><b>${n}</b>${spark(vals)}</span><span class="sdl ${tone}">${icon(dir)}<b>${delta > 0 ? "+" : ""}${delta}</b><span>לעומת שבוע שעבר</span></span></button>`;
  }
  const NAV = [
    [`היום`, [["today", `היום בתפעול`, "home"]]],
    [`נכסים`, [["assets", `רכוש`, "box"], ["loans", `השאלות`, "swap"], ["fleet", `צי רכב`, "car"], ["insurance", `ביטוחים`, "shield"], ["rentals", `נכסים וחוזי שכירות`, "building"], ["obligations", `לוח תוקפים`, "cal"]]],
    [`שירות`, [["fix", `Fix · קריאות`, "wrench"], ["access", `הרשאות תוכנות`, "key"]]],
    [`מבנה ואבטחה`, [["cameras", `מצלמות`, "cam"], ["alarm", `אזעקה`, "bell"], ["power", `תאורה ומיזוג`, "bulb"]]],
    [`אנשים`, [["people", `עובדים`, "users"], ["attendance", `נוכחות`, "clock"], ["lifecycle", `קליטה ועזיבה`, "flow"]]],
    [`מערכת`, [["integrations", `אינטגרציות`, "plug"], ["brand", `חברה ומיתוג`, "building"], ["types", `סוגי פריטים ושדות`, "layers"], ["locations", `אתרים ומיקומים`, "pin"], ["import", `מרכז ייבוא`, "upload"], ["groups", `קבוצות והרשאות`, "lock"]]],
  ];
  const VIEWS = NAV.flatMap((g) => g[1].map((x) => x[0]));
  function navBadge(k) {
    if (k === "fix") { const n = S.tickets.filter(breached).length; return n ? `<span class="nb bad">${n}</span>` : ""; }
    if (k === "groups") { const n = newCaps().length; return n ? `<span class="nb warn">${n}</span>` : ""; }
    if (k === "alarm") { if (!canSee("alarm")) return ""; return S.alarm.active ? `<span class="nb bad">!</span>` : ""; }
    if (k === "attendance") { const n = (S.leaves || []).filter((l) => l.status === "ממתין למנהל").length; return n ? `<span class="nb">${n}</span>` : ""; }
    if (k === "loans") { const n = S.loans.filter(overdue).length; return n ? `<span class="nb warn">${n}</span>` : ""; }
    if (k === "access") { const n = S.requests.filter((r) => ["manager", "owner", "exec", "verify"].includes(r.stage)).length; return n ? `<span class="nb">${n}</span>` : ""; }
    if (k === "obligations") { const n = obligations().filter((o) => o.days <= 7).length; return n ? `<span class="nb warn">${n}</span>` : ""; }
    if (k === "integrations") { const n = S.integrations.filter((i) => i.state === "bad" || i.state === "warn").length; return n ? `<span class="nb bad">${n}</span>` : ""; }
    if (k === "cameras") { const n = S.cams.filter((c) => !c.ok).length; return n ? `<span class="nb bad">${n}</span>` : ""; }
    return "";
  }
  function consoleShell() {
    const nav = NAV.map(([g, items]) => `<div class="sb-sec" role="group" aria-label="${g}"><div class="ng">${g}</div>` + items.filter(([k]) => canSee(k)).map(([k, l, ic]) => `<button class="ni${U.view === k ? " on" : ""}" data-a="go" data-v="${k}" title="${U.rail ? l : ""}" ${U.view === k ? 'aria-current="page"' : ""}>${icon(ic)}<span class="nl">${l}</span>${navBadge(k)}</button>`).join("") + `</div>`).join("");
    const fn = canSee(U.view) ? V[U.view] || V.today : () => head("אין הרשאה", "", "") + empty("למסך הזה אין לקבוצה שלך יכולת. אפשר לבקש אותה מהמנהל.") ; const me = E(ME());
    return `<div class="shell${U.rail ? " rail" : ""}"><aside class="side${U.navOpen ? " open" : ""}" aria-label="תפריט ראשי"><div class="sb-h"><span class="mark">ת</span><b class="nl">תפעול 360</b><button class="sb-t" data-a="railtoggle" aria-label="${U.rail ? "הרחב תפריט" : "כווץ תפריט"}" aria-expanded="${!U.rail}">${icon("rail")}</button></div><nav class="sb-nav">${nav}</nav><div class="sb-f"><span class="av">${me.name.split(" ").map((w) => w[0]).join("")}</span><span class="nl"><b>${esc(me.name)}</b><small>מנהל תפעול · כל האתרים</small></span></div></aside>${U.navOpen ? `<div class="scrim" data-a="navclose"></div>` : ""}<main class="main" id="main">${fn()}</main></div>`;
  }

  const V = {};

  V.today = function () {
    const br = S.tickets.filter(breached);
    const od = S.loans.filter(overdue);
    const ob = obligations().filter((o) => o.days <= 7);
    const planned = S.vehicles.filter((v) => v.plannedTo);
    const pend = S.requests.filter((r) => ["manager", "owner", "exec", "verify"].includes(r.stage));
    const items = [];
    br.forEach((t) => items.push([`bad`, `${t.title}`, `${t.id} · ${slaText(t)} · ${t.team}`, btn(`פתח`, "ticket", t.id, "sm")]));
    pend.filter((r) => r.stage === "exec" && r.lines.some((l) => l.status === "pending")).forEach((r) => items.push([`bad`, `בקשת הרשאה — ${en(r.emp)}`, `${r.id} · ${r.lines.filter((l) => l.status === "pending").length} שורות ממתינות לביצוע`, btn(`פתח`, "open-req", r.id, "sm")]));
    od.forEach((l) => items.push([`warn`, `${l.items.map((i) => AS(i).name).join(", ")} אצל ${en(l.emp)}`, `${l.id} · היה צריך לחזור ב-${fd(l.due)}`, btn(`תזכורת`, "remind", l.id, "sm")]));
    ob.forEach((o) => items.push([o.days < 0 ? "bad" : "warn", o.title, `${o.kind} · ${o.days < 0 ? `עבר לפני ${-o.days} ימים` : `בעוד ${o.days} ימים`} · ${o.owner}`, btn(`חידוש`, "renew", o.key, "sm")]));
    (S.rentals || []).forEach((r) => { rentKeyDates(r).filter((x) => x.k.startsWith("opt") && x.days <= 60).forEach((x) => items.push([x.days < 0 ? "bad" : "warn", `${x.days < 0 ? "עבר מועד ההודעה" : "מתקרב מועד הודעה"} על אופציה · ${r.property}`, `הודעה עד ${fd(x.due)} · ${r.dir === "in" ? "לבעל הנכס" : "מהשוכר"} · ${r.party}`, btn("פתח", "open-rent", r.id, "sm")])); const un = r.payments.filter((p) => !p.paid && days(p.due) < 0); if (un.length) items.push(["bad", `שכירות לא התקבלה · ${r.property}`, `${un.length} תשלומים · ${money(un.reduce((s, p) => s + p.amount, 0))} · ${r.party}`, btn("פתח", "open-rent", r.id, "sm")]); if (r.tenantIns && days(r.tenantIns.until) <= 30) items.push(["warn", `אישור ביטוח של השוכר פג · ${r.property}`, `בתוקף עד ${fd(r.tenantIns.until)} · לבקש אישור חדש מ${r.party}`, btn("פתח", "open-rent", r.id, "sm")]); });
    S.vehicles.forEach((v) => { const x = svc(v); if ((x.st === "due" || x.st === "late") && !x.booked) items.push([x.st === "late" ? "bad" : "warn", `טיפול ${x.nextKm.toLocaleString("he-IL")} · ${v.plate}${v.driver ? ` (${en(v.driver)})` : " · רכב מאגר"}`, `${x.reason} · אין תור`, btn("פתח", "go-svc", "", "sm")]); });
    S.contracts.forEach((c) => { const k = contractCalc(c); if (k.excess > 0) items.push(["bad", `${c.name}: צפויה חריגה של ${Math.round(k.excess).toLocaleString("he-IL")} ק"מ`, `עלות צפויה ${money(Math.round(k.cost))} · כדאי להוסיף בנק ק"מ אצל ${c.vendor}`, btn("פתח", "go-km", "", "sm")]); k.rows.filter((r) => r.state === "covered").forEach((r) => items.push(["warn", `${en(r.v.driver)} חורג/ת מהמכסה (${r.v.plate})`, `${Math.round(r.pct * 100)}% מהמכסה עד היום · מכוסה כרגע ממאגר ${c.vendor}`, btn("פתח", "go-km", "", "sm")])); });
    const noRead = S.vehicles.filter((v) => v.driver && !v.pool && !readThisMonth(v.plate)); if (noRead.length) items.push(["warn", `${noRead.length} נהגים לא דיווחו ק"מ לנובמבר`, noRead.map((v) => `${en(v.driver)} (${v.plate})`).join(", "), btn("פתח", "go-km", "", "sm")]);
    S.trips.filter(staleTrip).forEach((t) => items.push(["bad", `רכב ${t.plate} לא שוחרר`, `${en(t.emp)} נכנס/ה ב-${tWhen(t.start.at)} ולא סימן/ה יציאה · ${durText(tripHours(t))}`, btn(`פתח`, "go-trips", "", "sm")]));
    S.integrations.filter((i) => i.state === "bad").forEach((i) => items.push(["bad", `ממשק ${i.name} לא עובד`, i.last, btn(`פתח`, "open-int", i.id, "sm")]));
    void 0;
    return head(`היום בתפעול`, `יום שישי 20.11 · ${hm()}`, btn(`+ קריאה`, "modal", "newticket", "pri")) +
      `<div class="stats" role="group" aria-label="נתוני היום">${stat(br.length, `קריאות חורגות SLA`, [3, 2, 4, 3, 2, 3, 2], "fix", "down")}${stat(od.length, `השאלות באיחור`, [3, 2, 2, 4, 3, 2, 1], "loans", "down")}${stat(ob.length, `תוקפים השבוע`, [4, 5, 3, 4, 2, 3, 2], "obligations", "down")}${stat(pend.length, `בקשות הרשאה פתוחות`, [2, 3, 3, 5, 4, 4, 3], "access", "neutral")}</div>
      <div class="grid2">
        <section class="panel"><h2>דורש טיפול</h2>${items.length ? items.map(([s, t, sub, b]) => `<div class="row"><span class="sev ${s}"></span><div class="grow"><b>${esc(t)}</b><div class="sub">${esc(sub)}</div></div>${b}</div>`).join("") : empty(`אין כרגע משהו שדורש טיפול.`)}</section>
        <div class="stack">
          <section class="panel"><h2>היום בשטח</h2>
            ${planned.map((v) => `<div class="row"><div class="grow"><b>${v.plannedAt} מסירת רכב — ${en(v.plannedTo)}</b><div class="sub">${v.model} · ${v.plate}</div></div>${btn(`פתח בטלפון`, "start-ho", v.plate, "sm")}</div>`).join("")}
            ${S.trips.filter((t) => !t.end && !staleTrip(t)).map((t) => `<div class="row"><div class="grow"><b>${t.plate} בשימוש — ${esc(en(t.emp))}</b><div class="sub">מ-${tHM(t.start.at)} · יצא/ה מ${esc(PL(t.start.place).name)}</div></div>${btn(`יומן`, "go-trips", "", "sm")}</div>`).join("")}
            ${S.cases.onboarding.map((id) => `<div class="row"><div class="grow"><b>קליטה — ${en(id)} מתחילה ${fd(E(id).start)}</b><div class="sub">${onboardSummary(id)}</div></div>${btn(`פתח`, "go", "lifecycle", "sm")}</div>`).join("")}
            ${S.cams.filter((c) => !c.ok).map((c) => `<div class="row"><div class="grow"><b>מצלמה "${esc(c.name)}" מנותקת</b><div class="sub">התראה מהשער</div></div>${chip(`תקלה`, "bad")}</div>`).join("")}
          </section>
          ${alarmTile()}<section class="panel"><h2>פעילות אחרונה</h2>${S.activity.slice(0, 7).map((a) => `<div class="feed"><span class="sub mono">${a.at}</span><span>${esc(a.text)}</span></div>`).join("")}</section>
        </div>
      </div>`;
  };

  function onboardSummary(id) {
    const r = S.requests.find((x) => x.emp === id && x.type === `חדשה`);
    const eq = S.assets.filter((a) => a.holder === id).length;
    return `הרשאות ${r ? reqDone(r) + "/" + r.lines.length : "—"} · ציוד ${eq ? "מוכן" : "חסר מחשב"}`;
  }

  /* assets */
  V.assets = function () {
    if (U.param) return assetCard(AS(U.param));
    const q = U.q.trim();
    const cats = [...new Set(S.types.map((t) => t.cat))]; const tcat = (a) => (TYPE(a.type) || {}).cat;
    let list = S.assets.filter((a) => (U.assetSt === "all" || a.status === U.assetSt) && (!U.assetCat || tcat(a) === U.assetCat) && (!U.assetType || a.type === U.assetType) && (!U.assetSite || descendants(U.assetSite).includes(a.loc)));
    if (q) list = list.filter((a) => (a.id + a.name + a.type + a.serial + en(a.holder) + locPath(a.loc)).includes(q));
    const counts = Object.fromEntries(Object.keys(AST).map((k) => [k, S.assets.filter((a) => a.status === k).length]));
    return head(`רכוש`, `${S.assets.length} פריטים · כל פריט עם מדבקת QR`, `${btn(`ייבוא`, "import-preset", "assets")}${btn(`מדבקות`, "modal", "labels")}${btn(`לא נסרקו לאחרונה (${notScanned(6).length})`, "modal", "notscanned", "")}${btn(`סריקת חשבונית / רישיון`, "scan-open", "", "")}${btn(`+ פריט חדש`, "modal", "addasset", "pri")}`) +
      `<div class="toolbar"><input class="search" id="q" data-f="q" data-live="1" placeholder="חיפוש לפי קוד, שם, מחזיק, מיקום…" value="${esc(U.q)}" aria-label="חיפוש פריטים">
      <div class="afilt"><div class="seg wrap" role="group" aria-label="קטגוריה">${[["", "כל הקטגוריות"], ...cats.map((c) => [c, c])].map(([k, l]) => `<button class="${(U.assetCat || "") === k ? "on" : ""}" data-a="asset-cat" data-v="${esc(k)}">${esc(l)} <span class="cnt">${k ? S.assets.filter((a) => tcat(a) === k).length : S.assets.length}</span></button>`).join("")}</div>
      <select data-a2="asset-type" aria-label="סוג"><option value="">כל הסוגים</option>${[...new Set(S.assets.filter((a) => !U.assetCat || tcat(a) === U.assetCat).map((a) => a.type))].map((t) => `<option ${U.assetType === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>
      <select data-a2="asset-site" aria-label="אתר או מחסן"><option value="">כל האתרים והמחסנים</option>${S.locations.filter((l) => !l.parent || l.kind === "מחסן" || l.kind === "קומה").map((l) => `<option value="${l.id}" ${U.assetSite === l.id ? "selected" : ""}>${esc(locPath(l.id))}</option>`).join("")}</select></div>
      <div class="seg" role="group" aria-label="תצוגה">${[["grid", "▦ כרטיסים"], ["table", "☰ טבלה"]].map(([k, l]) => `<button class="${(U.assetView || "grid") === k ? "on" : ""}" data-a="asset-view" data-v="${k}" aria-pressed="${(U.assetView || "grid") === k}">${l}</button>`).join("")}</div>
      <div class="seg">${[["all", `הכל`, S.assets.length], ...Object.entries(AST).map(([k, v]) => [k, v[0], counts[k]])].map(([k, l, n]) => `<button class="${U.assetSt === k ? "on" : ""}" data-a="assetSt" data-v="${k}">${l} <span class="cnt">${n}</span></button>`).join("")}</div></div>
      ${(U.assetView || "grid") === "grid" ? assetGrid(list) : `<div class="tbl"><table><thead><tr><th></th><th>קוד</th><th>שם</th><th>סוג</th><th>סטטוס</th><th>מחזיק</th><th>מיקום</th><th>אחריות</th></tr></thead><tbody>
      ${list.map((a) => `<tr class="click" data-a="open-asset" data-v="${a.id}" tabindex="0"><td class="tthumb">${productPic(a, "sm")}</td><td class="mono">${a.id}</td><td><b>${esc(a.name)}</b></td><td>${esc(a.type)}</td><td>${ast(a)}</td><td>${a.holder ? esc(en(a.holder)) : `<span class="sub">—</span>`}</td><td>${esc(locShort(a.loc))}</td><td>${a.warranty ? (days(a.warranty) < 0 ? chip(`פגה ${fd(a.warranty)}`, "mute") : days(a.warranty) <= 60 ? chip(fd(a.warranty), "warn") : fd(a.warranty)) : "—"}</td></tr>`).join("") || `<tr><td colspan="7">${empty(`לא נמצאו פריטים. נסו חיפוש אחר.`)}</td></tr>`}
      </tbody></table></div>`}`;
  };
  function assetCard(a) {
    if (!a) return empty(`הפריט לא נמצא.`);
    const t = U.tab || "details";
    const mv = S.moves.filter((m) => m.asset === a.id);
    const tks = S.tickets.filter((x) => x.asset === a.id);
    const loan = loanOf(a.id);
    let body = "";
    if (t === "details") body = `${photoBox(a)}<div class="grid2"><div class="panel"><dl class="dl">
        <dt>מחזיק</dt><dd>${a.holder ? `<button class="lnk" data-a="open-emp" data-v="${a.holder}">${esc(en(a.holder))}</button> · ${esc(E(a.holder).dept)}` : "—"}</dd>
        <dt>מיקום</dt><dd>${esc(locPath(a.loc))}</dd><dt>סוג</dt><dd>${esc(a.type)}</dd><dt>מספר סידורי</dt><dd class="mono">${esc(a.serial)}</dd>
        <dt>ספק</dt><dd>${esc(a.supplier)}</dd><dt>נרכש</dt><dd>${fd(a.bought)} · ${money(a.price)}</dd><dt>אחריות עד</dt><dd>${a.warranty ? fd(a.warranty) + " " + daysChip(days(a.warranty)) : "—"}</dd>
        ${Object.entries(a.attrs || {}).map(([k, v]) => `<dt>${esc(fieldLabel(a.type, k))}</dt><dd>${esc(v)}</dd>`).join("")}
        ${loan ? `<dt>השאלה</dt><dd>${loan.id} · להחזיר עד ${fd(loan.due)} ${overdue(loan) ? chip(`באיחור`, "bad") : ""}</dd>` : ""}
      </dl></div><div class="panel qrpanel">${label(a)}<p class="sub">סריקה בטלפון של איש תפעול פותחת את הכרטיס. עובד אחר שסורק — מגיע ישר לפתיחת קריאה על הפריט.</p>${btn(`הדפס מדבקה`, "modal", "label:" + a.id)}</div></div>`;
    if (t === "moves") body = `<div class="panel"><ol class="tl">${mv.slice().reverse().map((m) => `<li><span class="mono sub">${fd(m.at)}</span> ${esc(m.text)}</li>`).join("") || `<li>אין תנועות.</li>`}</ol></div>`;
    if (t === "docs") body = `<div class="panel">${docsPanel("asset", a.id, a.type)}</div>`;
    if (t === "tickets") body = `<div class="panel">${tks.map((x) => `<div class="row click" data-a="ticket" data-v="${x.id}"><div class="grow"><b>${esc(x.title)}</b><div class="sub">${x.id} · ${fd(x.created)}</div></div>${tst(x)}</div>`).join("") || empty(`אין קריאות על הפריט.`)}</div>`;
    return backLink("assets", `רכוש`) + head(`${esc(a.name)} <span class="mono sub">${a.id}</span>`, `${esc(a.type)} · ${esc(locPath(a.loc))}`, `${ast(a)}${a.status !== "loan" ? btn(`העבר לעובד`, "modal", "assign:" + a.id) : ""}${a.status === "in_use" ? btn(`החזר למלאי`, "to-stock", a.id) : ""}${btn(`שנה מיקום`, "modal", "move:" + a.id)}${btn(`פתח קריאה`, "modal", "newticket:" + a.id)}${a.status !== "lost" ? btn(`סמן אבד`, "confirm", "lost:" + a.id, "ghost") : ""}`) +
      tabs([["details", `פרטים`], ["docs", `מסמכים`, docsFor("asset", a.id).length], ["moves", `תנועות`, mv.length], ["tickets", `קריאות`, tks.length]], t) + body;
  }

  V.locations = function () {
    const node = (l, depth) => {
      const kids = S.locations.filter((x) => x.parent === l.id);
      const n = S.assets.filter((a) => descendants(l.id).includes(a.loc)).length;
      return `<button class="tree-i${U.locSel === l.id ? " on" : ""}" style="padding-inline-start:${10 + depth * 18}px" data-a="locsel" data-v="${l.id}"><span>${esc(l.name)}</span><span class="sub">${esc(l.kind)} · ${n}</span></button>` + kids.map((k) => node(k, depth + 1)).join("");
    };
    const sel = LOC(U.locSel) || S.locations[0];
    const here = S.assets.filter((a) => descendants(sel.id).includes(a.loc));
    return head(`אתרים ומיקומים`, `הגדרת העץ: אתר ← קומה ← חדר ← ארון. משמש את הפריטים, הקריאות, התאורה, המצלמות והחוזים.`, `${btn(`ייבוא`, "import-preset", "locations")}${btn(`+ מיקום`, "modal", "addloc", "pri")}`) +
      `<div class="split"><div class="panel tree">${S.locations.filter((l) => !l.parent).map((l) => node(l, 0)).join("")}</div>
      <div class="panel"><div class="row"><div class="grow"><h2>${esc(locPath(sel.id))}</h2><div class="sub">${here.length} פריטים</div></div>${qr(sel.id, 56)}</div>
      <div class="bar">${btn(`ספירת מלאי כאן`, "modal", "count:" + sel.id, "pri")}${btn(`פתח קריאה על המיקום`, "modal", "newticket:@" + sel.id)}</div>
      ${here.map((a) => `<div class="row click" data-a="open-asset" data-v="${a.id}"><div class="grow"><b>${esc(a.name)}</b><div class="sub mono">${a.id} · ${esc(locShort(a.loc))}</div></div>${ast(a)}</div>`).join("") || empty(`אין פריטים במיקום הזה.`)}</div></div>`;
  };

  V.loans = function () {
    const t = U.loanTab;
    const open = openLoans(); const od = open.filter(overdue);
    const loanable = S.assets.filter((a) => a.loanable);
    let body;
    if (t === "stock") body = `<div class="tbl"><table><thead><tr><th>קוד</th><th>כלי</th><th>מצב</th><th>אצל</th><th>מחסן</th></tr></thead><tbody>${loanable.map((a) => `<tr class="click" data-a="open-asset" data-v="${a.id}"><td class="mono">${a.id}</td><td>${esc(a.name)}</td><td>${a.status === "stock" ? chip(`זמין`, "ok") : ast(a)}</td><td>${a.status === "loan" ? esc(en(a.holder)) : "—"}</td><td>${esc(locShort(a.loc))}</td></tr>`).join("")}</tbody></table></div>`;
    else {
      const list = t === "late" ? od : t === "history" ? S.loans.filter((l) => l.status === "closed") : open;
      body = `<div class="tbl"><table><thead><tr><th>מס'</th><th>עובד</th><th>כלים</th><th>הוצאה</th><th>להחזיר עד</th><th>מצב</th><th></th></tr></thead><tbody>${list.map((l) => `<tr><td class="mono">${l.id}</td><td>${esc(en(l.emp))}</td><td>${l.items.map((i) => `<button class="lnk" data-a="open-asset" data-v="${i}">${esc(AS(i).name)}</button>${l.returned.includes(i) ? " ✓" : ""}`).join("<br>")}</td><td>${fd(l.out)}</td><td>${fd(l.due)}</td><td>${l.status === "closed" ? chip(`הוחזר`, "ok") : overdue(l) ? chip(`באיחור ${-days(l.due)} ימים`, "bad") : daysChip(days(l.due))}</td><td class="acts">${l.status === "open" ? btn(`תזכורת`, "remind", l.id, "sm") + btn(`החזרה`, "modal", "return:" + l.id, "sm") + btn(`+3 ימים`, "extend", l.id, "sm ghost") : ""}</td></tr>`).join("") || `<tr><td colspan="7">${empty(`אין השאלות כאן.`)}</td></tr>`}</tbody></table></div>`;
    }
    body += `<section class="panel"><h2>מורשים להוציא השאלה בבוט</h2><p class="sub">מורשה סורק את הברקוד (או כותב את הקוד) בבוט ← בוחר למי ועד מתי ← המקבל מאשר בוואטסאפ. אישור הקבלה נשמר באזור האישי שלו.</p><div class="pchs">${S.loanAuth.map((u) => `<span class="pch">${esc(en(u))} · ${esc(E(u).title)}<button class="x" data-a="loan-unauth" data-v="${u}" aria-label="הסר">✕</button></span>`).join("")}<select data-a2="loan-auth" aria-label="הוסף מורשה"><option value="">+ הוסף…</option>${S.employees.filter((e) => !S.loanAuth.includes(e.id)).map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join("")}</select></div></section>`;
    return head(`השאלות`, `הוצאה והחזרה בסריקה — באפליקציית השטח או בבוט (למורשים)`, `${btn(`ייבוא`, "import-preset", "assets")}${btn(`הוצאה חדשה (בטלפון)`, "mode", "field", "pri")}`) +
      tabs([["open", `פתוחות`, open.length], ["late", `באיחור`, od.length], ["history", `היסטוריה`], ["stock", `מלאי להשאלה`, loanable.length]], t, "loanTab") + body;
  };

  /* fleet */
  V.fleet = function () {
    if (U.param) return vehicleCard(VE(U.param));
    const t = U.tab || "list";
    let body = "";
    if (t === "list") body = `<div class="tbl"><table><thead><tr><th>מספר</th><th>דגם</th><th>בעלות</th><th>נהג</th><th>ק"מ</th><th>טסט</th><th>ביטוח</th></tr></thead><tbody>${S.vehicles.map((v) => `<tr class="click" data-a="open-veh" data-v="${v.plate}"><td class="mono"><b>${v.plate}</b></td><td>${esc(v.model)}</td><td>${esc(v.owner)}${v.vendor !== "—" ? ` · ${esc(v.vendor)}` : ""}</td><td>${v.pool ? poolState(v) : v.driver ? esc(en(v.driver)) : v.plannedTo ? chip(`מסירה היום ל${en(v.plannedTo)}`, "info") : chip(`מאגר`, "mute")}</td><td class="num">${v.km.toLocaleString("he-IL")}</td><td>${fd(v.test)} ${days(v.test) <= 30 ? daysChip(days(v.test)) : ""}</td><td>${v.policy ? `<button class="lnk" data-a="open-pol" data-v="${v.policy}">${esc(POL(v.policy).insurer)}</button>` : "—"}</td></tr>`).join("")}</tbody></table></div>`;
    if (t === "board") {
      const ev = [];
      S.vehicles.forEach((v) => { if (v.plannedTo) ev.push([`היום ${v.plannedAt}`, `מסירה: ${v.plate} → ${en(v.plannedTo)}`, v.plate]); if (days(v.test) <= 30) ev.push([fd(v.test), `טסט: ${v.plate} (${v.model})`, v.plate]); });
      S.leases.filter((l) => l.stage === 3).forEach((l) => ev.push([`בקרוב`, `אספקת ליסינג ל${en(l.emp)}`, null]));
      body = `<div class="panel">${ev.map(([d, x, p]) => `<div class="row"><span class="mono when">${d}</span><div class="grow">${esc(x)}</div>${p ? btn(`פתח`, "open-veh", p, "sm") : ""}</div>`).join("") || empty(`אין אירועים קרובים.`)}</div>`;
    }
    if (t === "leasing") {
      const ST = [`בקשה`, `הצעות`, `נבחרה הצעה`, `הוזמן`, `סופק`];
      body = S.leases.map((l) => `<div class="panel"><div class="row"><div class="grow"><b>${l.id} · ${esc(en(l.emp))} · ${esc(l.tier)}</b><div class="sub">${esc(l.model)}${l.color ? ` · ${esc(l.color)}` : ""}${l.km ? ` · ${Number(l.km).toLocaleString("he-IL")} ק"מ בשנה` : ""}</div></div>${l.stage >= 4 ? chip(`סופק`, "ok") : l.waiting ? chip("ממתין לתשובות סוכנים", "warn") : ""}</div>${stepper(ST, l.stage)}
        ${l.stage === 1 && l.quotes.length ? `<div class="sub" style="margin-top:8px">בחרו הצעה:</div><div class="bar">${l.quotes.map((q, i) => btn(esc(q), "lease-pick", l.id + ":" + i)).join("")}</div>` : ""}${quoteThreads(l)}
        ${l.stage === 2 ? `<p>נבחרה: <b>${esc(l.chosen)}</b></p>${btn(`סמן הוזמן`, "lease-next", l.id, "pri")}` : ""}
        ${l.stage === 3 ? `<p>הוזמן מ${esc((l.chosen || "").split(" · ")[0])}.</p>${btn(`סמן סופק — צור רכב ופתח מסירה`, "lease-next", l.id, "pri")}` : ""}
        ${l.stage === 0 ? btn(`שלח לסוכנים בוואטסאפ`, "lease-ask", l.id, "pri") : ""}
        ${l.stage >= 4 ? `<p>נוצר רכב <button class="lnk" data-a="open-veh" data-v="${l.plate}">${l.plate}</button> ונפתחה מסירה בטלפון.</p>` : ""}</div>`).join("") + `<div class="bar">${btn(`+ הזמנת רכב ליסינג`, "modal", "leasenew", "pri")}</div>` + catalogPanel();
    }
    if (t === "km") body = kmTab();
    if (t === "svc") body = svcTab();
    if (t === "trips") { const pv = U.f.tripveh || "all"; const list = S.trips.filter((x) => pv === "all" || x.plate === pv); body = `<div class="toolbar"><select id="tripveh" data-f="tripveh" data-live="1" aria-label="רכב"><option value="all">כל רכבי המאגר</option>${S.vehicles.filter((v) => v.pool).map((v) => `<option value="${v.plate}" ${pv === v.plate ? "selected" : ""}>${v.plate} · ${esc(v.model)}</option>`).join("")}</select><span class="sub grow">כניסה ויציאה נרשמות מהטלפון של העובד, עם GPS. לחיצה על מקום פותחת מפה.</span>${btn(`${icon("shield")} דוח לרשות המיסים`, "modal", "taxlog:" + (pv === "all" ? S.vehicles.find((v) => v.pool).plate : pv), "pri")}</div>
      <div class="pools">${S.vehicles.filter((v) => v.pool).map((v) => `<button class="poolc" data-a="open-veh" data-v="${v.plate}"><b>${v.plate}</b><span class="sub">${esc(v.model)} · ${v.km.toLocaleString("he-IL")} ק"מ</span>${poolState(v)}</button>`).join("")}</div>${tripsTable(list, true)}`; }
    if (t === "fines") body = finesTab();
    if (t === "subs") body = `<section class="panel"><h2>מנויים לרכבי החברה</h2><p class="sub">כל רכב חברה שנמסר לעובד מקבל כברירת מחדל ${S.subDefaults.join(", ")}. במסירה המערכת נכנסת לאזור האישי של החברה בכל ספק ופותחת או מעדכנת מנוי עם מספר הרכב ושם הנהג; בהחזרה — מעבירה או מבטלת.</p>
      <div class="subcreds">${SUB_PROVIDERS.map((pv) => `<div class="tile"><b>${esc(pv)}</b><span class="sub">${S.subCreds[pv].set ? `מחובר · ${esc(S.subCreds[pv].user)}` : "לא הוגדרו פרטי התחברות"}</span><label class="chk"><input type="checkbox" data-a="sub-def" data-v="${esc(pv)}" ${S.subDefaults.includes(pv) ? "checked" : ""}> ברירת מחדל לרכב חדש</label>${btn(S.subCreds[pv].set ? "עדכון פרטים" : "הגדר התחברות", "modal", "subcred:" + pv, S.subCreds[pv].set ? "sm ghost" : "sm pri")}</div>`).join("")}</div></section>
      ${S.tempCars.filter((x) => !x.endedAt).map((tc) => `<div class="callout info"><p>🔁 <b>${esc(en(tc.emp))}</b> ברכב חלופי <b class="mono">${tc.repl}</b> במקום ${tc.orig} (${esc(tc.reason)}) — המנויים ${tc.subs.join(" · ")} פעילים זמנית על ${tc.repl}. ${btn("הרכב חזר — סיים", "temp-end", tc.id, "sm")}</p></div>`).join("")}<div class="tbl"><table><thead><tr><th>רכב</th><th>נהג</th>${SUB_PROVIDERS.map((p) => `<th>${p}</th>`).join("")}</tr></thead><tbody>${S.vehicles.filter((v) => !v.pool).map((v) => `<tr><td class="mono">${v.plate}</td><td>${esc(en(v.driver))}</td>${SUB_PROVIDERS.map((pv) => { const x = (v.subsState || {})[pv]; return `<td>${x ? `${chip(x.st, x.st === "פעיל" ? "ok" : x.st === "נכשל" ? "bad" : "info")}<div class="sub">${esc(x.by)} · ${esc(x.at)}</div>${x.st === "פעיל" ? btn("בטל", "sub-close", `${v.plate}|${pv}`, "sm ghost") : !/^מושהה/.test(x.st) ? btn("הפעל", "sub-open", `${v.plate}|${pv}`, "sm ghost") : ""}` : btn("פתח מנוי", "sub-open", `${v.plate}|${pv}`, "sm ghost")}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
    return head(`צי רכב`, `${S.vehicles.length} רכבים · ${S.vehicles.filter((v) => v.owner === `ליסינג`).length} בליסינג`, `${btn(`ייבוא`, "import-preset", "vehicles")}${btn(`סריקת רישיון רכב`, "scan-open", "", "")}${btn(`+ רכב`, "modal", "addveh", "pri")}`) +
      tabs([["list", `רכבים`], ["board", `לוח מסירות וטסטים`], ["svc", `טיפולים`, S.vehicles.filter((v) => { const x = svc(v); return (x.st === "due" || x.st === "late") && !x.booked; }).length || null], ["km", `ניצול ק"מ · ליסינג`, S.contracts.filter((c) => contractCalc(c).excess > 0).length || null], ["trips", `רכבי מאגר · יומן שימוש`, S.trips.filter((x) => !x.end).length], ["leasing", `ליסינג`, S.leases.filter((l) => l.stage < 4).length], ["fines", `דוחות תנועה`, S.fines.filter((f) => !f.emp || f.status === "שיוך שגוי" || f.status === "בהסבה").length || null], ["subs", `מנויים`]], t) + body;
  };
  function vehicleCard(v) {
    if (!v) return empty(`הרכב לא נמצא.`);
    const last = v.handovers[0];
    if (v.pool) { const o = openTrip(v.plate); const lp = o ? o.start : v.lastPos; const trips = S.trips.filter((x) => x.plate === v.plate);
      return backLink("fleet", `צי רכב`) + head(`${v.plate} · ${esc(v.model)}`, `רכב מסחרי במאגר · לא מוקצה לעובד`, `${vehPhotoBtn(v)}${poolState(v)}${btn(`🖼️ תמונות (${vehMediaCount(v)})`, "modal", "vgallery:" + v.plate)}${btn(`עדכון ק"מ`, "modal", "km:" + v.plate)}${btn(`פתח קריאה`, "modal", "newticket:#" + v.plate)}`) +
        `<div class="grid2"><div class="panel"><dl class="dl"><dt>מצב</dt><dd>${o ? `בשימוש ע"י <button class="lnk" data-a="open-emp" data-v="${o.emp}">${esc(en(o.emp))}</button> מ-${tWhen(o.start.at)}` : `פנוי`}</dd><dt>ק"מ</dt><dd class="num">${v.km.toLocaleString("he-IL")}</dd><dt>טסט</dt><dd>${fd(v.test)} ${daysChip(days(v.test))}</dd><dt>ביטוח</dt><dd><button class="lnk" data-a="open-pol" data-v="${v.policy}">${esc(POL(v.policy).name)}</button></dd><dt>נסיעות החודש</dt><dd class="num">${trips.length} · ${trips.filter((x) => x.end).reduce((s, x) => s + x.end.km - x.start.km, 0).toLocaleString("he-IL")} ק"מ</dd></dl></div>
        <div class="panel"><h2>${o ? `מיקום אחרון (כניסה לרכב)` : `חונה עכשיו`}</h2><div class="gps big">${icon("pin")}<span>${posText(lp)}</span></div><p class="sub">${o ? tWhen(o.start.at) : tWhen(lp.at)} · ${lp.lat}, ${lp.lng}</p><a class="btn" href="${mapsUrl(lp)}" target="_blank" rel="noopener">פתח במפה</a><div class="qrrow">${qr(v.plate, 56)}<span class="sub">מדבקה ללוח המחוונים: סריקה פותחת "נכנסתי לרכב".</span></div></div></div>
        <div class="panel"><div class="row"><h2 class="grow">יומן שימוש</h2>${btn(`${icon("shield")} דוח לרשות המיסים`, "modal", "taxlog:" + v.plate, "sm")}</div>${tripsTable(trips, false)}</div>${svcPanel(v)}${accidentsPanel(v.plate)}${finesPanel(S.fines.filter((f) => f.plate === v.plate), "veh", v.plate)}<div class="panel"><h2>מסמכים</h2>${docsPanel("veh", v.plate, "רכב", v.policy ? { "פוליסת ביטוח": POL(v.policy).name } : null)}</div>`; }
    return backLink("fleet", `צי רכב`) + head(`${v.plate} · ${esc(v.model)}`, `${esc(v.owner)}${v.vendor !== "—" ? " · " + esc(v.vendor) : ""} · ${esc(v.tier)}`, `${vehPhotoBtn(v)}${btn(`🖼️ תמונות (${vehMediaCount(v)})`, "modal", "vgallery:" + v.plate)}${v.driver && !activeTemp(v.plate) ? btn("רכב חלופי זמני", "modal", "tempcar:" + v.plate) : ""}${btn(`מסירה / החזרה בטלפון`, "start-ho", v.plate, "pri")}${btn(`עדכון ק"מ`, "modal", "km:" + v.plate)}${btn(`פתח קריאה`, "modal", "newticket:#" + v.plate)}`) +
      `<div class="grid2"><div class="panel"><dl class="dl"><dt>נהג</dt><dd>${v.driver ? `<button class="lnk" data-a="open-emp" data-v="${v.driver}">${esc(en(v.driver))}</button>` : v.plannedTo ? `מתוכננת מסירה ל${esc(en(v.plannedTo))} ב-${v.plannedAt}` : `מאגר`}</dd>
      <dt>ק"מ</dt><dd class="num">${v.km.toLocaleString("he-IL")}</dd><dt>טסט</dt><dd>${fd(v.test)} ${daysChip(days(v.test))}</dd>
      <dt>ביטוח</dt><dd>${v.policy ? `<button class="lnk" data-a="open-pol" data-v="${v.policy}">${esc(POL(v.policy).name)} · ${esc(POL(v.policy).insurer)}</button> · עד ${fd(POL(v.policy).to)}` : "—"}</dd>
      <dt>מנויים</dt><dd>${v.subs.map((s) => chip(s, "info")).join(" ") || "—"}</dd></dl></div>
      <div class="panel"><h2>מצב אחרון</h2>${last ? `${car([], last.marks, false)}<p class="sub">${esc(last.dir)} · ${fd(last.at)} · ${esc(en(last.emp))} · ${last.km.toLocaleString("he-IL")} ק"מ · ${last.marks.length} סימוני נזק</p>` : empty(`אין עדיין מסירות מתועדות לרכב.`)}</div></div>
      ${svcPanel(v)}
      <div class="panel"><h2>דיווחי ק"מ</h2>${v.contract ? (() => { const c = S.contracts.find((x) => x.id === v.contract); const k = contractCalc(c); const r = k.rows.find((x) => x.v === v); return `<p>${esc(c.name)} · ${r.used.toLocaleString("he-IL")} ק"מ מתחילת החוזה מתוך ${Math.round(r.allowTD).toLocaleString("he-IL")} עד היום · ${chip(KMST[r.state][0].replace("%", c.tolerance + "%"), KMST[r.state][1])} ${btn("פתח חוזה", "go2", "fleet|", "sm ghost")}</p>`; })() : ""}${S.kmReads.filter((r) => r.plate === v.plate).slice().reverse().map((r) => `<div class="row"><span class="mono">${fd(r.at)}</span><div class="grow num">${r.km.toLocaleString("he-IL")} ק"מ</div><span class="sub">${esc(en(r.emp))} · ${esc(r.by)}</span></div>`).join("") || empty("אין דיווחים.")}</div>
      <div class="panel"><h2>מסמכים</h2>${docsPanel("veh", v.plate, "רכב", v.policy ? { "פוליסת ביטוח": POL(v.policy).name } : null)}</div>
      ${activeTemp(v.plate) ? (() => { const tc = activeTemp(v.plate); return `<section class="panel tempbar"><div class="row"><div class="grow"><b>🔁 ${esc(en(tc.emp))} נוסע/ת ברכב חלופי ${tc.repl}${VE(tc.repl) ? ` · ${esc(VE(tc.repl).model)}` : ""}</b><div class="sub">${esc(tc.reason)} · מ-${fd(tc.from)} ${tc.to ? `עד ${fd(tc.to)}` : "· עד שהרכב יחזור"} · המנויים הועברו (${tc.subs.join(" · ")}) · דוחות על ${tc.repl} בתקופה משויכים ל${esc(en(tc.emp))}</div></div>${btn("הרכב חזר — סיים", "temp-end", tc.id, "pri")}</div></section>`; })() : ""}
      ${finesPanel(S.fines.filter((f) => f.plate === v.plate).sort((a, b) => (a.at < b.at ? 1 : -1)), "veh", v.plate)}
      ${vehicleFile(v)}`;
  }

  V.insurance = function () {
    if (U.param) return policyCard(POL(U.param));
    return head(`ביטוחים`, `${S.policies.length} פוליסות · פרמיה שנתית ${money(S.policies.reduce((s, p) => s + p.premium, 0))}`, `${btn(`ייבוא`, "import-preset", "policies")}${btn(`העלה פוליסה (PDF)`, "modal", "pdfupload", "pri")}`) +
      `<div class="tbl"><table><thead><tr><th>פוליסה</th><th>מבטח</th><th>מבוטחים</th><th>תקופה</th><th>פרמיה</th><th>חידוש</th></tr></thead><tbody>${S.policies.map((p) => `<tr class="click" data-a="open-pol" data-v="${p.id}"><td><b>${esc(p.name)}</b><div class="sub mono">${p.number}</div></td><td>${esc(p.insurer)}</td><td>${p.insured.map((i) => esc(i.label)).join(", ")}</td><td>${fd(p.from)} עד ${fd(p.to)}</td><td class="num">${money(p.premium)}</td><td>${daysChip(days(p.to))}</td></tr>`).join("")}</tbody></table></div>
      <div class="panel"><h2>תביעות פתוחות</h2>${S.claims.map((c) => `<div class="row"><div class="grow"><b>${esc(c.title)}</b><div class="sub">${c.id} · ${esc(POL(c.policy).name)} · נפתחה ${fd(c.opened)}</div></div>${chip(c.status, "warn")}</div>`).join("")}</div>`;
  };
  function policyCard(p) {
    if (!p) return empty(`הפוליסה לא נמצאה.`);
    const paid = p.installments.filter((i) => i.paid).length;
    return backLink("insurance", `ביטוחים`) + head(esc(p.name), `${esc(p.insurer)} · ${p.number} · סוכן: ${esc(p.agent)}`, `${daysChip(days(p.to))}${btn(`התחל חידוש`, "renew", "pol:" + p.id, "pri")}`) +
      `<div class="grid2"><div class="panel"><dl class="dl"><dt>תקופה</dt><dd>${fd(p.from)} עד ${fd(p.to)}</dd><dt>פרמיה</dt><dd>${money(p.premium)}</dd><dt>השתתפות עצמית</dt><dd>${money(p.deductible)}</dd>
      <dt>מבוטחים</dt><dd>${p.insured.map((i) => i.kind === "fleet" ? `${vehOfPolicy(p).length} רכבים — הרשימה למטה` : i.kind === "loc" ? `<button class="lnk" data-a="go-loc" data-v="${i.ref}">${esc(i.label)}</button>` : esc(i.label)).join(" · ")}</dd></dl></div>
      <div class="panel"><h2>תשלומים · ${paid}/${p.installments.length}</h2><div class="inst">${p.installments.map((i, k) => `<div class="row"><span class="mono">${fd(i.due)}</span><div class="grow num">${money(i.amount)}</div>${i.paid ? chip(`שולם`, "ok") : btn(`סמן שולם`, "pay", p.id + ":" + k, "sm")}</div>`).join("")}</div></div></div>
      ${p.insured.some((i) => i.kind === "fleet") ? `<section class="panel"><div class="row"><h2 class="grow">הרכבים המבוטחים <span class="cnt">${vehOfPolicy(p).length}</span></h2><select data-a2="pol-addveh" data-v="${p.id}" aria-label="שייך רכב"><option value="">+ שייך רכב…</option>${S.vehicles.filter((v) => v.policy !== p.id).map((v) => `<option value="${v.plate}">${v.plate} · ${esc(v.model)}</option>`).join("")}</select></div>
        <div class="tbl"><table><thead><tr><th>רכב</th><th>דגם</th><th>נהג</th><th>מסמכי ביטוח ברכב</th><th>תביעות</th><th></th></tr></thead><tbody>${vehOfPolicy(p).map((v) => { const dd = docsFor("veh", v.plate).filter((d) => /ביטוח|פוליס/.test(d.kind)); const cl = S.claims.filter((c) => c.plate === v.plate || c.title.includes(v.plate)); return `<tr class="click" data-a="open-veh" data-v="${v.plate}"><td class="mono">${v.plate}</td><td>${esc(v.model)}</td><td>${v.pool ? chip("מאגר", "mute") : esc(en(v.driver))}</td><td>${dd.length ? chip(`${dd.length} מסמכים`, "ok") : chip("חסר אישור ביטוח", "warn")}</td><td>${cl.length ? chip(`${cl.length}`, "info") : "—"}</td><td></td></tr>`; }).join("")}</tbody></table></div></section>` : ""}
      <div class="grid2"><div class="panel"><h2>מסמכי הפוליסה <span class="cnt">${docsFor("pol", p.id).length}</span></h2>${docsPanel("pol", p.id, "פוליסה")}<p class="sub">הפוליסה החתומה, דף הרשימה ואישור קיום ביטוח. מסמך עם תוקף נכנס ללוח התוקפים.</p></div>
      <div class="panel"><div class="row"><h2 class="grow">תביעות בפוליסה <span class="cnt">${S.claims.filter((c) => c.policy === p.id).length}</span></h2>${btn("+ תביעה", "modal", "claimnew:" + p.id, "sm pri")}</div>${S.claims.filter((c) => c.policy === p.id).map((c) => `<div class="row"><div class="grow"><b>${esc(c.title)}</b><div class="sub">${c.id} · נפתחה ${fd(c.opened)}</div></div>${chip(c.status, "warn")}</div>${docsFor("claim", c.id).map((d) => `<button class="docrow" data-a="modal" data-v="docview:${d.id}">${d.thumb ? `<img src="${d.thumb}" alt="">` : `<span class="docic">PDF</span>`}<span class="grow"><b>${esc(d.name)}</b><span class="sub">${esc(d.kind)}</span></span></button>`).join("")}`).join("") || empty("אין תביעות.")}</div></div>`;
  }

  V.obligations = function () {
    const all = obligations(); const show = U.tab === "all" ? all : all.filter((o) => o.days <= 90);
    const groups = [[`באיחור`, (o) => o.days < 0], [`השבוע`, (o) => o.days >= 0 && o.days <= 7], [`החודש`, (o) => o.days > 7 && o.days <= 30], [`3 חודשים`, (o) => o.days > 30 && o.days <= 90], [`מאוחר יותר`, (o) => o.days > 90]];
    return head(`לוח תוקפים`, `טסטים, ביטוחים, אחריות, רישוי ותוכנה — טבלה אחת שכל המודולים כותבים אליה`, `${btn(`ייבוא`, "import-preset", "obligations")}${btn(U.tab === "all" ? `רק 90 יום` : `הצג הכל`, "tab", U.tab === "all" ? "near" : "all")}`) +
      groups.map(([g, f]) => { const l = show.filter(f); return l.length ? `<section class="panel"><h2>${g} <span class="cnt">${l.length}</span></h2>${l.map((o) => `<div class="row"><span class="sev ${o.days < 0 ? "bad" : o.days <= 7 ? "warn" : ""}"></span><div class="grow"><b>${esc(o.title)}</b><div class="sub">${esc(o.kind)} · ${fd(o.due)} · אחראי: ${esc(o.owner)}</div></div>${daysChip(o.days)}${o.go ? btn(`פתח`, "go2", o.go.join("|"), "sm ghost") : ""}${o.key.startsWith("svc:") ? btn(`בוצע טיפול`, "modal", "svcdone:" + o.key.slice(4), "sm") : o.key.startsWith("fine:") ? btn(`טפל`, "modal", "fine:" + o.key.slice(5), "sm") : btn(`חידשתי`, "renew", o.key, "sm")}</div>`).join("")}</section>` : ""; }).join("");
  };

  /* fix */
  V.fix = function () {
    const t = U.tab || "board";
    const teamOk = (x) => U.fixTeam === "all" || x.team === U.fixTeam;
    let body = "";
    if (t === "board") {
      const cols = [["new", `חדשה`], ["progress", `בטיפול`], ["vendor", `ממתין לגורם חוץ`], ["done", `נסגרה`]];
      body = `<div class="kan">${cols.map(([k, l]) => { const list = S.tickets.filter((x) => x.status === k && teamOk(x)); const shown = k === "done" ? list.slice(0, 5) : list; return `<div class="col" data-drop="${k}"><h3>${l} <span class="cnt">${list.length}</span></h3>${shown.map((x) => `<div class="tk ${breached(x) ? "br" : dt(x.due) - now() < 3 * 36e5 && x.status !== "done" ? "soon" : ""}" draggable="true" data-drag="${x.id}" data-a="ticket" data-v="${x.id}" tabindex="0"><b>${esc(x.title)}</b><span class="sub">${x.id} · ${esc(x.team)}${x.assignee ? " · " + esc(en(x.assignee)) : ""}</span><span class="sub">${x.when ? `📅 ${fd(x.when)} ${x.when.slice(11, 16)} · ` : ""}${esc(locShort(x.loc))} · ${slaText(x)}${x.survey ? (x.survey === "up" ? " · 👍" : " · 👎") : ""}</span>${k !== "done" ? `<span class="tkm">${btn(`העבר ←`, "tk-next", x.id, "sm ghost")}</span>` : ""}</div>`).join("") || `<div class="sub dz">גררו לכאן</div>`}</div>`; }).join("")}</div>`;
    }
    if (t === "list") body = `<div class="tbl"><table><thead><tr><th>מס'</th><th>קריאה</th><th>קטגוריה</th><th>מיקום</th><th>צוות</th><th>מקור</th><th>SLA</th><th>מצב</th></tr></thead><tbody>${S.tickets.filter(teamOk).map((x) => `<tr class="click" data-a="ticket" data-v="${x.id}"><td class="mono">${x.id}</td><td><b>${esc(x.title)}</b></td><td>${esc(x.cat)}</td><td>${esc(locShort(x.loc))}</td><td>${esc(x.team)}</td><td>${esc(x.source)}</td><td>${breached(x) ? chip(slaText(x), "bad") : slaText(x)}</td><td>${tst(x)}</td></tr>`).join("")}</tbody></table></div>`;
    if (t === "rules") body = `<div class="panel"><p class="sub">כל קריאה חדשה מנותבת לפי הקטגוריה. שינוי כאן חל על קריאות חדשות.</p><div class="tbl"><table><thead><tr><th>קטגוריה</th><th>צוות</th><th>זמן יעד (שעות)</th></tr></thead><tbody>${S.rules.map((r, i) => `<tr><td><b>${esc(r.cat)}</b></td><td><select id="rt${i}" data-s="rules.${i}.team" aria-label="צוות">${S.teams.map((tm) => `<option ${tm === r.team ? "selected" : ""}>${esc(tm)}</option>`).join("")}</select></td><td><input id="rs${i}" class="w80" type="number" min="1" data-s="rules.${i}.sla" data-num="1" value="${r.sla}" aria-label="שעות"></td></tr>`).join("")}</tbody></table></div></div>`;
    if (t === "pm") body = `<div class="panel">${S.pm.map((p) => `<div class="row"><div class="grow"><b>${esc(p.name)}</b><div class="sub">כל ${esc(p.every)} · ${esc(p.team)} · הבא: ${fd(p.next)}</div></div>${daysChip(days(p.next))}${btn(`צור קריאה עכשיו`, "pm-run", p.id, "sm")}</div>`).join("")}</div>`;
    return head(`Fix · קריאות שירות ואחזקה`, `${S.tickets.filter((x) => x.status !== "done").length} פתוחות · ${S.tickets.filter(breached).length} חורגות · צוותים: תפעול ו-IT · ספקים כגורם חוץ`, `${btn("☀️ סיכום בוקר לאחראים", "fix-digest", "", "ghost")}<select id="fixteam" data-a2="fixteam" aria-label="צוות"><option value="all">כל הצוותים</option>${S.teams.map((tm) => `<option ${U.fixTeam === tm ? "selected" : ""}>${esc(tm)}</option>`).join("")}</select>${btn(`ייבוא`, "import-preset", "tickets")}${btn(`+ קריאה`, "modal", "newticket", "pri")}`) +
      tabs([["board", `לוח`], ["list", `רשימה`], ["rules", `כללי ניתוב ו-SLA`], ["pm", `אחזקה מונעת`]], t) + body;
  };
  function ticketDrawer(x) {
    return `<div class="dhead"><div><span class="mono sub">${x.id}</span><h2>${esc(x.title)}</h2><div class="chips">${tst(x)}${chip(x.cat, "info")}${chip(x.source, "mute")}${breached(x) ? chip(slaText(x), "bad") : chip(slaText(x), "mute")}</div></div>${btn("✕", "close", "", "ghost icon", 'aria-label="סגור"')}</div>
      <dl class="dl"><dt>מיקום</dt><dd>${esc(locPath(x.loc))}</dd><dt>פריט</dt><dd>${x.asset ? `<button class="lnk" data-a="open-asset" data-v="${x.asset}">${esc(AS(x.asset).name)} · ${x.asset}</button>` : "—"}</dd><dt>נפתחה ע"י</dt><dd>${esc(en(x.by))} · ${fd(x.created)} ${x.created.slice(11)}</dd><dt>תמונות</dt><dd>${photoRow(x.photos || [], "tk|" + x.id)}</dd>
      <dt>צוות</dt><dd><select id="dteam" data-a2="dteam" data-v="${x.id}" aria-label="צוות">${S.teams.map((tm) => `<option ${tm === x.team ? "selected" : ""}>${esc(tm)}</option>`).join("")}</select></dd><dt>אחראי</dt><dd><select id="dass" data-a2="dass" data-v="${x.id}" aria-label="אחראי"><option value="">—</option>${S.employees.filter((e) => e.status !== "left").map((e) => `<option value="${e.id}" ${x.assignee === e.id ? "selected" : ""}>${esc(e.name)} · ${esc(e.dept)}</option>`).join("")}</select><div class="sub">האחראי מקבל הודעה בוואטסאפ ועונה משם</div></dd>
      ${x.vendor ? `<dt>גורם חוץ</dt><dd>${esc(x.vendor.name)}${x.vendor.eta ? ` · צפי ${fd(x.vendor.eta)} ${x.vendor.eta.slice(11, 16)}` : ""}<div class="sub">מ-${esc(x.vendor.at)}${x.vendor.note ? ` · ${esc(x.vendor.note)}` : ""}</div></dd>` : ""}
      <dt>מתי לטפל</dt><dd><div class="addline"><input type="datetime-local" id="tkw" data-f="tkw" value="${esc(fv("tkw", x.when || ""))}" aria-label="מועד טיפול">${btn(x.when ? "עדכן מועד" : "שבץ ביומן", "tk-when", x.id, "sm")}</div>${x.when ? `<div class="sub">📅 ${fd(x.when)} ${x.when.slice(11, 16)}${x.assignee ? ` · ביומן של ${esc(en(x.assignee))}` : ""}</div>` : ""}</dd></dl>
      <div class="bar">${x.status === "new" ? btn(`התחל טיפול`, "tk-set", x.id + ":progress", "pri") : ""}${x.status !== "done" && x.status !== "vendor" ? btn(`ממתין לגורם חוץ`, "tk-set", x.id + ":vendor") : ""}${x.status === "vendor" ? btn(`חזר לטיפול`, "tk-set", x.id + ":progress") : ""}${x.status !== "done" ? btn(`סגור קריאה`, "tk-close", x.id, "ok") : btn(`פתח מחדש`, "tk-set", x.id + ":progress")}${x.status !== "done" ? btn(`שלח למשימון`, "tk-mesimon", x.id) + btn(`קישור לספק`, "tk-vendor", x.id, "ghost") : ""}</div>
      <h3>היסטוריה</h3><ol class="tl">${x.events.map((e) => `<li><span class="mono sub">${e.at}</span> ${esc(e.text)}</li>`).join("")}</ol>
      <div class="cbox"><textarea id="tkc" data-f="tkc" rows="2" placeholder="הוסף הערה או תשובה לפותח הקריאה…" aria-label="הערה">${esc(fv("tkc", ""))}</textarea>${btn(`הוסף`, "tk-comment", x.id, "pri sm")}</div>`;
  }

  /* access */
  V.access = function () {
    if (U.param) return requestDetail(RQ(U.param));
    const t = U.tab || "req";
    let body = "";
    if (t === "req") body = `<div class="tbl"><table><thead><tr><th>מס'</th><th>עובד</th><th>סוג</th><th>הרשאות</th><th>תחילה</th><th>ביקש/ה</th><th>שלב</th></tr></thead><tbody>${S.requests.map((r) => `<tr class="click" data-a="open-req" data-v="${r.id}"><td class="mono">${r.id}</td><td><b>${esc(en(r.emp))}</b><div class="sub">${esc(E(r.emp).title)}</div></td><td>${esc(r.type)}</td><td>${r.lines.map((l) => esc(APP(l.app).name)).filter((v, i, a) => a.indexOf(v) === i).join(", ")}<div class="sub">${reqDone(r)}/${r.lines.length} בוצעו</div></td><td>${fd(r.start)}</td><td>${esc(en(r.by))}</td><td>${chip(STAGE_CHIP[r.stage][0], STAGE_CHIP[r.stage][1])}</td></tr>`).join("")}</tbody></table></div>`;
    if (t === "matrix") {
      const emps = S.employees.filter((e) => S.grants.some((g) => g.emp === e.id) || S.requests.some((r) => r.emp === e.id && r.stage !== "done"));
      const dept = U.f.mdept || "all"; const onlyEx = !!U.f.monly;
      const rows = emps.filter((e) => dept === "all" || e.dept === dept).filter((e) => !onlyEx || S.grants.some((g) => g.emp === e.id && isException(g)));
      body = `<div class="toolbar"><select id="mdept" data-f="mdept" data-live="1" aria-label="מחלקה"><option value="all">כל המחלקות</option>${[...new Set(emps.map((e) => e.dept))].map((d) => `<option ${dept === d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select><label class="chk"><input type="checkbox" id="monly" data-f="monly" data-live="1" ${onlyEx ? "checked" : ""}> רק חריגות מחבילת התפקיד</label>${btn(`ייצוא לביקורת`, "export-matrix", "", "ghost")}</div>
      <div class="tbl"><table class="matrix"><thead><tr><th>עובד</th>${S.apps.map((a) => `<th>${esc(a.name)}</th>`).join("")}</tr></thead><tbody>${rows.map((e) => `<tr><td><b>${esc(e.name)}</b><div class="sub">${esc(e.title)}${e.status === "leaving" ? " · עוזב" : e.status === "onboarding" ? " · בקליטה" : ""}</div></td>${S.apps.map((a) => { const gs = S.grants.filter((g) => g.emp === e.id && g.app === a.id); const pending = S.requests.some((r) => r.emp === e.id && r.stage !== "done" && r.stage !== "rejected" && r.lines.some((l) => l.app === a.id && l.status !== "done")); return `<td><button class="cell" data-a="grantinfo" data-v="${e.id}|${a.id}" aria-label="${esc(e.name)} ${esc(a.name)}">${gs.map((g) => `<span class="lv ${g.level === "מנהל" ? "m" : g.level === "כתיבה" ? "w" : "r"}${isException(g) ? " ex" : ""}" title="${esc(g.mod)}">${LEVEL_ABBR[g.level]}</span>`).join("")}${pending ? `<span class="lv p">ממתין</span>` : ""}${!gs.length && !pending ? `<span class="sub">·</span>` : ""}</button></td>`; }).join("")}</tr>`).join("")}</tbody></table></div><p class="sub">צ = צפייה · כ = כתיבה · מ = מנהל · מסגרת אדומה = הרשאה שאינה בחבילת התפקיד, תעלה בסקירה הרבעונית. לחיצה על תא פותחת היסטוריה.</p>`;
    }
    if (t === "catalog") body = `<div class="tbl"><table><thead><tr><th>מערכת</th><th>מודולים / סביבות</th><th>בעלים (מאשר)</th><th>מבצע</th><th>שיטה</th><th></th></tr></thead><tbody>${S.apps.map((a) => `<tr><td><b>${esc(a.name)}</b></td><td>${a.modules.map((m) => chip(m, "mute")).join(" ")}</td><td>${esc(en(a.owner))}</td><td>${esc(a.executor)}</td><td>${a.auto ? chip(`אוטומטי`, "ok") : chip(`ידני`, "info")}</td><td>${btn(`ערוך`, "modal", "editapp:" + a.id, "sm")}</td></tr>`).join("")}</tbody></table></div>`;
    if (t === "pkgs") body = `<div class="grid3">${S.packages.map((p) => `<div class="panel"><h2>${esc(p.name)}</h2>${p.lines.map((l, i) => `<div class="row"><div class="grow">${esc(APP(l[0]).name)} › ${esc(l[1])}</div><span class="lv ${l[2] === "כתיבה" ? "w" : "r"}">${esc(l[2])}</span><button class="x" data-a="pkg-del" data-v="${p.id}:${i}" aria-label="הסר">✕</button></div>`).join("")}<div class="addline"><select id="pa-${p.id}" data-f="pa-${p.id}" data-live="1" aria-label="מערכת">${S.apps.map((a) => `<option value="${a.id}" ${fv("pa-" + p.id, "priority") === a.id ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select><select id="pm-${p.id}" data-f="pm-${p.id}" aria-label="מודול">${APP(fv("pa-" + p.id, "priority")).modules.map((m) => `<option>${esc(m)}</option>`).join("")}</select><select id="pl-${p.id}" data-f="pl-${p.id}" aria-label="רמה"><option>צפייה</option><option selected>כתיבה</option><option>מנהל</option></select>${btn("+", "pkg-add", p.id, "sm")}</div></div>`).join("")}</div>`;
    if (t === "review") {
      const team = S.employees.filter((e) => e.manager === S.reviews.reviewer);
      const items = S.grants.filter((g) => team.some((e) => e.id === g.emp));
      const decided = items.filter((g) => S.reviews.decided[g.id]).length;
      body = `<div class="panel"><div class="row"><div class="grow"><h2>${esc(S.reviews.name)}</h2><div class="sub">סוקר: ${esc(en(S.reviews.reviewer))} · עד ${fd(S.reviews.due)}</div></div><div class="prog"><i style="width:${Math.round((decided / items.length) * 100)}%"></i></div><span class="num">${decided}/${items.length}</span></div>
      ${items.map((g) => { const d = S.reviews.decided[g.id]; return `<div class="row"><div class="grow"><b>${esc(en(g.emp))}</b> · ${esc(APP(g.app).name)} › ${esc(g.mod)} <span class="lv ${g.level === "כתיבה" ? "w" : g.level === "מנהל" ? "m" : "r"}">${esc(g.level)}</span>${isException(g) ? chip(`חריגה מהחבילה`, "bad") : ""}</div>${d ? chip(d === "keep" ? `נשאר` : `נשלח לניתוק`, d === "keep" ? "ok" : "warn") : btn(`להשאיר`, "rv", g.id + ":keep", "sm") + btn(`לנתק`, "rv", g.id + ":revoke", "sm ghost")}</div>`; }).join("")}</div>`;
    }
    if (t === "log") body = `<div class="panel"><p class="sub">יומן שאי אפשר לערוך · כל שינוי הרשאה, מי ומתי</p><ol class="tl">${S.audit.map((a) => `<li><span class="mono sub">${a.at}</span> ${esc(a.text)}</li>`).join("")}</ol></div>`;
    return head(`הרשאות תוכנות`, `בקשה ← אישור ← ביצוע ← אימות ← פרוטוקול`, `${btn(`ייבוא`, "import-preset", "grants")}${btn(`+ בקשה חדשה`, "modal", "newreq", "pri")}`) +
      tabs([["req", `בקשות`, S.requests.filter((r) => r.stage !== "done" && r.stage !== "rejected").length], ["matrix", `מטריצה`], ["catalog", `קטלוג מערכות`], ["pkgs", `חבילות לפי תפקיד`], ["review", `סקירה תקופתית`], ["log", `יומן ביקורת`]], t) + body;
  };
  function requestDetail(r) {
    if (!r) return empty(`הבקשה לא נמצאה.`);
    const si = r.stage === "rejected" ? 1 : stageIndex(r);
    const mine = r.by === ME();
    const appr = r.approvals || {};
    const stepSub = [`${en(r.by)} · ${fd(r.created)}`, appr.manager ? `${en(appr.manager.by)} · ${appr.manager.via}` : en(E(r.emp).manager), appr.owner ? `${en(appr.owner.by)}` : "", `${reqDone(r)}/${r.lines.length}`, r.stage === "done" ? `אושר` : `העובד/ת`, r.stage === "done" ? r.doneAt || "" : ""];
    let actions = "";
    if (r.stage === "manager") actions = `<div class="callout"><b>ממתין לאישור ${esc(en(E(r.emp).manager))}</b><p>נשלחה לו הודעה בוואטסאפ עם כפתורי אישור. אפשר לנסות: מצב "בוט וואטסאפ" ← שיחה של ${esc(en(E(r.emp).manager))}.</p><div class="bar">${btn(`אשר במקום המנהל (הדמיה)`, "rq-approve", r.id + ":manager", "pri")}${btn(`דחה`, "rq-reject", r.id, "ghost")}</div></div>`;
    if (r.stage === "owner") actions = `<div class="callout"><b>ממתין לאישור בעלי המערכות</b>${mine ? `<p>את/ה הגשת את הבקשה, ולכן לא ניתן לאשר אותה מהמשתמש שלך (הפרדת סמכויות).</p>` : `<div class="bar">${btn(`אשר כבעל מערכת`, "rq-approve", r.id + ":owner", "pri")}${btn(`דחה`, "rq-reject", r.id, "ghost")}</div>`}</div>`;
    if (r.stage === "verify") actions = `<div class="callout"><b>כל השורות בוצעו. ממתין לאימות שהגישה עובדת.</b><p>העובד מקבל הודעה ומאשר באפליקציה או בבוט.</p>${btn(`העובד אישר — צור פרוטוקול`, "rq-verify", r.id, "pri")}</div>`;
    if (r.stage === "done") actions = `<div class="callout ok"><b>הבקשה הושלמה.</b><p>פרוטוקול ${r.type === `ניתוק` ? `הניתוק` : `הביצוע`} נשמר בתיק של ${esc(en(r.emp))}.</p>${btn(`פתח פרוטוקול`, "modal", "protocol:" + r.id + ":exec", "pri")}</div>`;
    if (r.stage === "rejected") actions = `<div class="callout bad"><b>הבקשה נדחתה.</b></div>`;
    const lineAct = (l, i) => {
      if (l.status === "done") return chip(r.type === `ניתוק` ? `נותק` : `בוצע`, "ok");
      if (r.stage !== "exec") return chip(`ממתין`, "mute");
      if (APP(l.app).auto) return `${l.status === "scheduled" ? chip(`מתוזמן ${l.at}`, "mute") : ""}${btn(`בצע עכשיו`, "rq-exec", r.id + ":" + i, "sm pri")}`;
      return `${l.status === "scheduled" ? chip(`מתוזמן ${l.at}`, "mute") : ""}<input class="w120" id="u-${r.id}-${i}" data-f="u-${r.id}-${i}" placeholder="שם משתמש שנפתח" value="${esc(fv("u-" + r.id + "-" + i, l.user || ""))}" aria-label="שם משתמש">${btn(`סמן ${r.type === `ניתוק` ? `נותק` : `בוצע`}`, "rq-exec", r.id + ":" + i, "sm pri")}${btn(`תזכורת`, "rq-remind", r.id + ":" + i, "sm ghost")}`;
    };
    return backLink("access", `הרשאות תוכנות`) + head(`${r.id} · ${esc(en(r.emp))} · ${esc(E(r.emp).title)}`, `בקשה ${esc(r.type)} · תחילה ${fd(r.start)} · נימוק: ${esc(r.reason)}`, `${chip(STAGE_CHIP[r.stage][0], STAGE_CHIP[r.stage][1])}${btn(`פרוטוקול בקשה`, "modal", "protocol:" + r.id + ":req")}`) +
      `<div class="panel"><ol class="stepper">${STAGES.filter((s) => !(r.type === `ניתוק` && s[0] === "verify")).map((s, i, arr) => { const k = STAGES.findIndex((x) => x[0] === s[0]); const done = k < si || r.stage === "done"; return `<li class="${done ? "done" : k === si ? "now" : ""}"><i>${done ? "✓" : i + 1}</i><span>${s[1]}</span><small>${esc(stepSub[k] || "")}</small></li>`; }).join("")}</ol></div>${actions}
      <div class="tbl"><table><thead><tr><th>מערכת › מודול</th><th>רמה</th><th>מבצע</th><th>משתמש</th><th>מתי</th><th></th></tr></thead><tbody>${r.lines.map((l, i) => `<tr><td><b>${esc(APP(l.app).name)}</b> › ${esc(l.mod)}</td><td><span class="lv ${l.level === "כתיבה" ? "w" : l.level === "מנהל" ? "m" : "r"}">${esc(l.level)}</span></td><td>${esc(APP(l.app).executor)}</td><td class="mono">${esc(l.user || "—")}</td><td class="sub">${l.status === "done" ? esc(l.at) + (l.by && l.by !== "auto" ? " · " + esc(en(l.by)) : l.by === "auto" ? " · אוטומטי" : "") : ""}</td><td class="acts">${lineAct(l, i)}</td></tr>`).join("")}</tbody></table></div>`;
  }

  /* cameras */
  V.cameras = function () {
    const t = U.tab || "wall";
    let body = "";
    if (t === "wall") body = camSitesView(null) + `<p class="sub">וידאו בהדמיה. במערכת: וידאו חי מהשער המקומי של כל אתר. כל צפייה נרשמת ביומן. מי שלא ברשימת "רואים" של אתר — לא רואה אותו, גם לא בקונסולה.</p>`;
    if (t === "dev") body = `<div class="tbl"><table><thead><tr><th>מכשיר</th><th>יצרן</th><th>כתובת</th><th>שער</th><th>ערוצים</th><th>מצב</th></tr></thead><tbody>${S.nvrs.map((n) => `<tr><td><b>${esc(n.name)}</b></td><td>${esc(n.brand)}</td><td class="mono">${esc(n.ip)}</td><td>${esc(n.gateway)}</td><td class="num">${S.cams.filter((c) => c.nvr === n.id).length}</td><td>${S.cams.some((c) => c.nvr === n.id && !c.ok) ? chip(`ערוץ מנותק`, "warn") : chip(`תקין`, "ok")}</td></tr>`).join("")}</tbody></table></div>`;
    if (t === "log") body = `<div class="tbl"><table><thead><tr><th>מתי</th><th>מי</th><th>מצלמה</th><th>אתר</th><th>מאיפה</th><th>משך</th></tr></thead><tbody>${S.viewLog.map((l) => { const c = S.cams.find((x) => x.name === l.cam); const g = c && camSites().find((x) => x.id === c.group); return `<tr><td class="mono">${esc(l.at)}</td><td>${esc(en(l.who))}</td><td>${esc(l.cam)}</td><td>${esc(g ? g.name : "—")}</td><td>${esc(l.via || "קונסולה")}</td><td>${esc(l.dur)}</td></tr>`; }).join("")}</tbody></table></div>`;
    return head(`מצלמות אבטחה`, `${S.cams.length} מצלמות · ${S.nvrs.length} מקליטים · ${S.cams.filter((c) => !c.ok).length} מנותקות`, btn(`+ מצלמות`, "ca-open", "", "pri")) +
      tabs([["wall", `אתרים ומצלמות`], ["log", `יומן צפייה`, S.viewLog.length], ["dev", `מקליטים ושערים`]], t) + body;
  };
  function camTile(c, big) { return `<button class="cam${c.ok ? "" : " off"}${big ? " big" : ""}" style="--h:${c.hue}" data-a="camview" data-v="${c.id}" aria-label="מצלמה ${esc(c.name)}">${c.ok ? `<span class="scene"></span><span class="live">LIVE</span><span class="ts"></span>` : `<span class="offmsg">אין אות</span>`}<span class="cn">${esc(c.name)}</span></button>`; }

  /* power */
  V.power = function () {
    const t = U.tab || "plan";
    let body = "";
    if (t === "plan") {
      const zs = S.zones.filter((z) => z.floor === U.floor); const layer = U.pLayer || "light";
      body = `<div class="toolbar"><div class="seg">${[1, 2].map((f) => `<button class="${U.floor === f ? "on" : ""}" data-a="floor" data-v="${f}">קומה ${f}</button>`).join("")}</div><div class="seg">${[["light", "💡 תאורה"], ["ac", "❄️ מיזוג"]].map(([k, l]) => `<button class="${layer === k ? "on" : ""}" data-a="p-layer" data-v="${k}">${l}</button>`).join("")}</div>${layer === "light" ? btn(`כבה הכל בקומה ${U.floor}`, "confirm", "alloff:" + U.floor) : btn(`כבה את כל המזגנים`, "ac-alloff", U.floor)}<span class="grow"></span><label class="btn ghost sm filebtn">${icon("upload")} העלה שרטוט קומה<input type="file" accept="image/*" data-a2="floorimg" data-v="${U.floor}"></label>${btn(U.planEdit ? "✓ סיים עריכה" : "✎ ערוך אזורים", "plan-edit", "", U.planEdit ? "pri sm" : "ghost sm")}</div>
      ${U.planEdit ? `<p class="hint ok">מצב עריכה: גררו על השרטוט כדי לסמן אזור חדש (חדר, מסדרון). אחר כך משייכים לו יציאות בלשונית "ארונות ויציאות".</p>` : ""}
      <div class="split">${floorPlan(U.floor, layer)}
      <div class="panel">${layer === "light" ? `<h2>תאורה · קומה ${U.floor}</h2>${zs.map((z) => `<div class="row"><div class="grow"><b>${esc(z.name)}</b><div class="sub">${z.ch.join(", ")}${z.mode ? " · " + esc(z.mode) : ""}</div></div>${z.protected ? chip(`מוגן`, "mute") : `<button class="swb${z.on ? " on" : ""}" data-a="zone" data-v="${z.id}" role="switch" aria-checked="${z.on}" aria-label="${esc(z.name)}"><i></i></button>`}</div>`).join("")}`
        : `<h2>מזגנים · קומה ${U.floor}</h2><p class="sub">בחרו מזגן — השרטוט מסמן את כל האזור שהוא מכסה.</p>${S.acs.filter((a) => a.zones.some((zid) => zs.some((z) => z.id === zid))).map((a) => `<div class="row acrow ${U.acSel === a.id ? "sel" : ""}"><button class="acdot" style="--c:${acColor(S.acs.indexOf(a))}" data-a="ac-sel" data-v="${a.id}" aria-label="הצג כיסוי">${icon("snow")}</button><div class="grow"><b>${esc(a.name)}</b><div class="sub">מכסה: ${a.zones.map((zid) => esc((S.zones.find((z) => z.id === zid) || {}).name || zid)).join(", ")} · ${a.ch}${a.on ? ` · ${a.mode} ${a.set}°` : ""}</div></div>${a.on ? `<div class="tset">${btn("−", "ac-temp", `${a.id}|-1`, "sm ghost icon", 'aria-label="הורד טמפרטורה"')}<b>${a.set}°</b>${btn("+", "ac-temp", `${a.id}|1`, "sm ghost icon", 'aria-label="העלה טמפרטורה"')}</div>` : ""}<button class="swb${a.on ? " on" : ""}" data-a="ac-toggle" data-v="${a.id}" role="switch" aria-checked="${a.on}" aria-label="${esc(a.name)}"><i></i></button></div>`).join("")}`}
      <p class="sub">שולטים: ${S.lightCtl.map((u) => esc(en(u))).join(", ")} · ${btn("מי שולט", "modal", "lightctl", "sm ghost")}</p></div></div>`;
    }
    if (t === "panels") {
      const chans = Array.from({ length: 16 }, (_, i) => `P1/${i + 1}`);
      body = `<div class="panel"><div class="row"><div class="grow"><b>${esc(S.panels[0].name)}</b><div class="sub">${esc(S.panels[0].ctrl)} · ${S.panels[0].ip} · ${esc(S.panels[0].gateway)}</div></div>${chip(`מחובר`, "ok")}${btn("+ ארון נוסף", "modal", "panelwiz", "sm")}</div><p class="sub">היציאות נמשכות אוטומטית כשמחברים ארון. לכל יציאה: סוג (תאורה / מזגן / מוגן), שם, ולאיזה אזור היא שייכת — או, למזגן, אילו אזורים הוא מכסה.</p></div>
      <div class="tbl"><table><thead><tr><th>יציאה</th><th>סוג</th><th>אזור / כיסוי</th><th>מצב</th><th></th></tr></thead><tbody>${chans.map((c) => { const ac = S.acs.find((a) => a.ch === c); const z = S.zones.find((x) => x.ch.includes(c)); const type = ac ? "מזגן" : z && z.protected ? "מוגן" : z ? "תאורה" : "לא משויך"; return `<tr><td class="mono">${c}</td><td><select data-a2="ch-type" data-v="${c}" aria-label="סוג ${c}">${["תאורה", "מזגן", "מוגן", "לא משויך"].map((k) => `<option ${k === type ? "selected" : ""}>${k}</option>`).join("")}</select></td><td>${ac ? `<div class="pchs">${S.zones.map((zz) => `<button class="tog${ac.zones.includes(zz.id) ? " on" : ""}" data-a="ac-cover" data-v="${ac.id}|${zz.id}" aria-pressed="${ac.zones.includes(zz.id)}">${esc(zz.name)}</button>`).join("")}</div>` : `<select id="ch-${c.replace("/", "-")}" data-a2="chmap" data-v="${c}" aria-label="אזור ליציאה ${c}"><option value="">— לא משויך —</option>${S.zones.map((zz) => `<option value="${zz.id}" ${z && z.id === zz.id ? "selected" : ""}>${esc(zz.name)} · קומה ${zz.floor}</option>`).join("")}</select>`}</td><td>${ac ? chip(ac.on ? "פועל" : "כבוי", ac.on ? "ok" : "mute") : z ? chip(z.on ? "דולק" : "כבוי", z.on ? "ok" : "mute") : "—"}</td><td></td></tr>`; }).join("")}</tbody></table></div>`;
    }
    if (t === "sched") body = S.schedules.map((s, i) => {
      const hours = Array.from({ length: 24 }, (_, h) => { const on = s.on && /^\d/.test(s.on) ? +s.on.slice(0, 2) : s.on ? 17 : null; const off = +s.off.slice(0, 2); const lit = on == null ? false : on < off ? h >= on && h < off : h >= on || h < off; return `<i class="${lit ? (s.on && !/^\d/.test(s.on) ? "a" : "f") : ""}${!s.on && h === off ? " x" : ""}"></i>`; }).join("");
      return `<div class="panel sched${s.enabled ? "" : " dis"}"><div class="row"><div class="grow"><h2>${esc(s.name)}</h2></div><button class="swb${s.enabled ? " on" : ""}" data-a="sched-toggle" data-v="${i}" role="switch" aria-checked="${s.enabled}" aria-label="הפעלת שגרה"><i></i></button></div>
      <div class="sform">${field(`הדלקה`, `<input id="son${i}" data-s="schedules.${i}.on" value="${esc(s.on)}" placeholder="—">`, "son" + i)}${field(`כיבוי`, `<input id="soff${i}" type="time" data-s="schedules.${i}.off" data-sr="1" value="${esc(s.off)}">`, "soff" + i)}<label class="chk"><input type="checkbox" id="sh${i}" data-a="sched-hol" data-v="${i}" ${s.holidays ? "checked" : ""}> לא בחגים (לוח החברה)</label></div>
      <div class="days">${["א", "ב", "ג", "ד", "ה", "ו", "ש"].map((d, k) => `<button class="${s.days.includes(k) ? "on" : ""}" data-a="sched-day" data-v="${i}:${k}" aria-pressed="${s.days.includes(k)}">${d}</button>`).join("")}</div>
      <div class="hours" aria-hidden="true">${hours}</div><div class="hlab"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
      <div class="zchips">${S.zones.filter((z) => !z.protected).map((z) => `<button class="${s.zones.includes(z.id) ? "on" : ""}" data-a="sched-zone" data-v="${i}:${z.id}" aria-pressed="${s.zones.includes(z.id)}">${esc(z.name)}</button>`).join("")}</div></div>`;
    }).join("") + `<div class="bar">${btn(`+ שגרה חדשה`, "sched-new", "", "pri")}</div>`;
    if (t === "log") body = `<div class="panel"><ol class="tl">${S.switchLog.map((l) => `<li><span class="mono sub">${l.at}</span> ${esc(l.text)}</li>`).join("")}</ol></div>`;
    return head(`תאורה ומיזוג`, `${S.zones.filter((z) => z.on && !z.protected).length} אזורים דולקים · ${S.acs.filter((a) => a.on).length} מזגנים פועלים · ${S.schedules.filter((s) => s.enabled).length} שגרות`, btn(`+ חבר ארון חשמל`, "modal", "panelwiz", "pri")) +
      tabs([["plan", `שרטוט קומה`], ["panels", `ארונות ויציאות`], ["sched", `שגרות`], ["log", `יומן`]], t) + body;
  };

  /* people */
  V.people = function () {
    if (U.param) return empCard(E(U.param));
    const q = U.q.trim();
    const list = S.employees.filter((e) => !q || (e.name + e.dept + e.title).includes(q));
    return head(`עובדים`, `${S.employees.length} עובדים בהדגמה`, `${btn(`+ עובד חדש`, "modal", "empnew", "pri")}${btn(`ייבוא`, "import-preset", "employees")}`) +
      `<div class="toolbar"><input class="search" id="q" data-f="q" data-live="1" placeholder="חיפוש עובד…" value="${esc(U.q)}" aria-label="חיפוש עובד"></div>
      <div class="tbl"><table><thead><tr><th>שם</th><th>מחלקה</th><th>תפקיד</th><th>ציוד</th><th>רכב</th><th>הרשאות</th><th>מצב</th></tr></thead><tbody>${list.map((e) => `<tr class="click" data-a="open-emp" data-v="${e.id}"><td><b>${esc(e.name)}</b></td><td>${esc(e.dept)}</td><td>${esc(e.title)}</td><td class="num">${S.assets.filter((a) => a.holder === e.id).length}</td><td>${S.vehicles.find((v) => v.driver === e.id) ? S.vehicles.find((v) => v.driver === e.id).plate : "—"}</td><td class="num">${S.grants.filter((g) => g.emp === e.id).length}</td><td>${e.status === "leaving" ? chip(`עוזב ${fd(e.end)}`, "warn") : e.status === "onboarding" ? chip(`מתחיל ${fd(e.start)}`, "info") : chip(`פעיל`, "ok")}</td></tr>`).join("")}</tbody></table></div>`;
  };
  function empCard(e) {
    if (!e) return empty(`העובד לא נמצא.`);
    const items = S.assets.filter((a) => a.holder === e.id);
    const veh = S.vehicles.find((v) => v.driver === e.id);
    const gr = S.grants.filter((g) => g.emp === e.id);
    const tks = S.tickets.filter((t) => t.by === e.id);
    const loans = openLoans().filter((l) => l.emp === e.id);
    return backLink("people", `עובדים`) + head(esc(e.name), `${esc(e.title)} · ${esc(e.dept)} · ${e.phone}`, `${btn(`בקשת הרשאה`, "newreq-for", e.id, "pri")}${e.status === "onboarding" ? btn(`שאלון קליטה`, "modal", "onbq:" + e.id) : ""}${btn(`שייך פריט`, "modal", "giveitem:" + e.id)}${e.status === "active" ? btn(`התחל עזיבה`, "modal", "offq:" + e.id, "ghost") : ""}`) +
      `<div class="grid2"><section class="panel"><h2>ציוד <span class="cnt">${items.length}</span></h2>${items.map((a) => `<div class="row click" data-a="open-asset" data-v="${a.id}"><div class="grow"><b>${esc(a.name)}</b><div class="sub mono">${a.id}</div></div>${ast(a)}</div>`).join("") || empty(`אין ציוד.`)}</section>
      <section class="panel"><h2>השאלות פתוחות <span class="cnt">${loans.length}</span></h2>${loans.map((l) => `<div class="row"><div class="grow">${l.items.map((i) => esc(AS(i).name)).join(", ")}<div class="sub">${l.id} · עד ${fd(l.due)}</div></div>${l.returnClaim ? chip(`העובד דיווח: הוחזר`, "info") : overdue(l) ? chip(`באיחור`, "bad") : daysChip(days(l.due))}</div>`).join("") || empty(`אין השאלות פתוחות.`)}</section>
      <section class="panel"><h2>רכב</h2>${veh ? `<div class="row click" data-a="open-veh" data-v="${veh.plate}"><div class="grow"><b>${veh.plate} · ${esc(veh.model)}</b><div class="sub">טסט ${fd(veh.test)}</div></div></div>` : empty(`אין רכב צמוד.`)}</section>
      <section class="panel"><h2>הרשאות למערכות <span class="cnt">${gr.length}</span></h2>${gr.map((g) => `<div class="row"><div class="grow">${esc(APP(g.app).name)} › ${esc(g.mod)}</div><span class="lv ${g.level === "כתיבה" ? "w" : g.level === "מנהל" ? "m" : "r"}">${esc(g.level)}</span>${isException(g) ? chip(`חריגה`, "bad") : ""}</div>`).join("") || empty(`אין הרשאות.`)}</section>
      ${finesPanel(S.fines.filter((f) => f.emp === e.id).sort((a, b) => (a.at < b.at ? 1 : -1)), "emp", "")}
      <section class="panel"><h2>תאונות <span class="cnt">${S.accidents.filter((a) => a.emp === e.id).length}</span></h2>${S.accidents.filter((a) => a.emp === e.id).map((a) => accidentRow(a, true)).join("") || empty("אין תאונות רשומות.")}</section>
      <section class="panel"><h2>קריאות שפתח/ה <span class="cnt">${tks.length}</span></h2>${tks.map((t) => `<div class="row click" data-a="ticket" data-v="${t.id}"><div class="grow">${esc(t.title)}<div class="sub">${t.id}</div></div>${tst(t)}</div>`).join("") || empty(`אין קריאות.`)}</section></div>`;
  }

  V.lifecycle = function () {
    const onb = S.cases.onboarding.map((id) => {
      const e = E(id); const r = S.requests.find((x) => x.emp === id && x.type === `חדשה`); const lap = S.assets.find((a) => a.holder === id) || null; const lease = S.leases.find((l) => l.emp === id);
      const tasks = [
        [`הרשאות למערכות`, r ? `${reqDone(r)}/${r.lines.length} בוצעו` : `אין בקשה`, r && r.stage === "done", r ? btn(`פתח בקשה`, "open-req", r.id, "sm") : btn(`פתח בקשה`, "newreq-for", id, "sm")],
        [`מחשב נייד`, lap ? `${lap.name} · ${lap.id}` : `IT-00450 ממתין במחסן ב'`, !!lap, lap ? "" : btn(`שייך עכשיו`, "assign-direct", "IT-00450:" + id, "sm")],
        [`רכב (ליסינג)`, lease ? [`בקשה`, `הצעות`, `נבחרה הצעה`, `הוזמן`, `סופק`][lease.stage] + (lease.color ? ` · ${lease.model} ${lease.color}` : "") : `לא הוזמן`, lease && lease.stage >= 4, !lease ? btn(`הזמן רכב`, "modal", "leasenew:" + id, "sm pri") : btn(`פתח`, "go2", "fleet|", "sm ghost")],
        (() => { const sp = S.seats.find((s) => s.emp === id || (s.hold && s.hold.emp === id)); return [`עמדה וחדר`, sp ? `עמדה ${sp.n} · ${locPath(sp.room)}${sp.emp ? "" : " · שמורה עד יום ההתחלה"}` : `לא נבחרה עמדה`, !!sp, sp ? "" : btn(`שאלון קליטה`, "modal", "onbq:" + id, "sm")]; })(),
      ];
      const ok = tasks.filter((t) => t[2]).length;
      return `<section class="panel"><div class="row"><div class="grow"><h2>${esc(e.name)} · ${esc(e.title)}</h2><div class="sub">מתחילה ${fd(e.start)} · מנהל: ${esc(en(e.manager))} · ביום ההתחלה הופך/ת לפעיל/ה אוטומטית: כניסה, הרשאות מתוזמנות, ציוד ועמדה</div></div>${btn("▶ הדמיית יום ההתחלה", "onb-activate", id, "sm ghost")}<span class="num">${ok}/${tasks.length}</span></div>${tasks.map(([n, s, d, b]) => `<div class="row"><span class="ck ${d ? "on" : ""}">${d ? "✓" : ""}</span><div class="grow"><b>${n}</b><div class="sub">${esc(s)}</div></div>${b}</div>`).join("")}</section>`;
    }).join("");
    const off = S.cases.leaving.map((id) => {
      const e = E(id); const r = S.requests.find((x) => x.emp === id && x.type === `ניתוק`); const items = S.assets.filter((a) => a.holder === id && a.status !== "loan"); const loans = openLoans().filter((l) => l.emp === id); const veh = S.vehicles.find((v) => v.driver === id); const forms = (S.offChecks[id] || {}).forms;
      const tasks = [
        [`ניתוק הרשאות`, r ? `${STAGE_CHIP[r.stage][0]} · ${reqDone(r)}/${r.lines.length}` : `—`, r && r.stage === "done", r ? btn(`פתח`, "open-req", r.id, "sm") : ""],
        [`החזרת ציוד`, items.length ? items.map((a) => a.name).join(", ") : `הכל הוחזר`, !items.length, items.length ? btn(`סמן הוחזר`, "return-all", id, "sm") : ""],
        [`השאלות פתוחות`, loans.length ? `${loans.length} פתוחות` : `אין`, !loans.length, ""],
        [`רכב`, veh ? veh.plate : `אין רכב צמוד`, !veh, veh ? btn(`מסירה`, "start-ho", veh.plate, "sm") : ""],
        [`טפסי סיום חתומים`, forms ? `נחתמו` : `ממתין לחתימה`, !!forms, forms ? "" : btn(`סמן נחתם`, "off-forms", id, "sm")],
        (() => { const sp = S.seats.find((s) => s.emp === id); return [`שחרור עמדה`, sp ? `עמדה ${sp.n} · ${locShort(sp.room)} — משתחררת ב-${fd(e.end)}` : `שוחררה / אין עמדה`, !sp, sp ? btn(`שחרר עכשיו`, "seat-free", sp.id, "sm") : ""]; })(),
        ...(S.accessKeeps.some((k) => k.emp === id && !k.done) ? [[`חריגי הרשאה (נשארים אחרי העזיבה)`, S.accessKeeps.filter((k) => k.emp === id && !k.done).map((k) => `${APP(k.app).name} עד ${fd(k.until)}`).join(", "), true, btn(`לוח התוקפים`, "go", "obligations", "sm ghost")]] : []),
      ];
      const ok = tasks.filter((t) => t[2]).length;
      return `<section class="panel"><div class="row"><div class="grow"><h2>${esc(e.name)} · ${esc(e.title)}</h2><div class="sub">יום אחרון ${fd(e.end)}</div></div><span class="num">${ok}/${tasks.length}</span></div>${tasks.map(([n, s, d, b]) => `<div class="row"><span class="ck ${d ? "on" : ""}">${d ? "✓" : ""}</span><div class="grow"><b>${n}</b><div class="sub">${esc(s)}</div></div>${b}</div>`).join("")}<div class="bar">${ok === tasks.length ? btn(`סגור תיק עזיבה`, "off-close", id, "pri") : `<button class="btn" disabled>סגור תיק עזיבה</button><span class="sub">נסגר רק כשהכל ירוק</span>`}</div></section>`;
    }).join("");
    return head(`קליטה ועזיבה`, `כל משימה נפתחת במודול שלה ונסגרת שם`) + `<div class="grid2"><div class="stack"><h2 class="gh">קליטות</h2>${onb || empty(`אין קליטות פתוחות.`)}</div><div class="stack"><h2 class="gh">עזיבות</h2>${off || empty(`אין עזיבות פתוחות.`)}</div></div>`;
  };

  /* integrations */
  V.integrations = function () {
    if (U.param) return intDetail(INT(U.param));
    const st = { ok: [`מחובר`, "ok"], warn: [`דורש טיפול`, "warn"], bad: [`תקלה`, "bad"], off: [`לא הוגדר`, "mute"] };
    return head(`אינטגרציות`, `כל חיבור למערכת אחרת מוגדר כאן — בלי קוד ובלי משתני סביבה`, btn(`+ ממשק`, "modal", "addint", "pri")) + vaultHead() +
      `<div class="ints">${S.integrations.map((i) => `<button class="int" data-a="open-int" data-v="${i.id}"><span class="sev ${i.state === "ok" ? "ok" : i.state === "off" ? "" : i.state}"></span><span class="grow"><b>${esc(i.name)}</b><span class="sub">${esc(i.desc)}</span><span class="sub">${i.enabled ? esc(i.last) : `מושהה`}</span></span>${chip(st[i.state][0], st[i.state][1])}</button>`).join("")}</div>
      <section class="panel"><div class="row"><div class="grow"><h2>מפתחות API לגורמים חיצוניים</h2><div class="sub">לכל מפתח הרשאה מוגבלת, נראה פעם אחת בלבד</div></div>${btn(`+ צור מפתח`, "modal", "apikey", "")}</div>${S.apiKeys.map((k) => `<div class="row"><div class="grow"><b>${esc(k.name)}</b><div class="sub">${esc(k.scope)} · נוצר ${k.created} · שימוש אחרון ${esc(k.last)}</div></div>${btn(`בטל`, "confirm", "revokekey:" + k.name, "sm ghost")}</div>`).join("")}</section>`;
  };
  function intDetail(i) {
    if (!i) return empty(`הממשק לא נמצא.`);
    const t = U.tab || "conn";
    const st = { ok: [`מחובר`, "ok"], warn: [`דורש טיפול`, "warn"], bad: [`תקלה`, "bad"], off: [`לא הוגדר`, "mute"] };
    let body = "";
    if (t === "conn") body = doesPanel(i) + (i.id === "labelprinter" ? printerPanel() : "") + `<div class="panel form">${i.fields.map((f) => f.t === "secret" ? field(esc(f.l), U.f["edit-" + i.id + f.k] ? `<input id="if-${i.id}-${f.k}" data-f="if-${i.id}-${f.k}" type="password" autocomplete="new-password" placeholder="הקלידו ערך חדש" value="${esc(fv("if-" + i.id + "-" + f.k, ""))}">` : `<div class="secret"><span>${f.set ? "•••••••• " : ""}<span class="sub">${f.set ? `הוגדר ${esc(f.set)}` : `לא הוגדר`}${f.stale ? ` · ייתכן שאינו בתוקף` : ""}</span></span>${btn(f.set ? `החלף` : `הגדר`, "int-edit", i.id + ":" + f.k, "sm")}</div>`, "if-" + i.id + "-" + f.k) : field(esc(f.l), `<input id="if-${i.id}-${f.k}" data-f="if-${i.id}-${f.k}" value="${esc(fv("if-" + i.id + "-" + f.k, f.v))}">`, "if-" + i.id + "-" + f.k)).join("")}
      <div class="bar">${btn(`שמור`, "int-save", i.id, "")}${btn(U.f.testing === i.id ? `בודק…` : `בדוק חיבור`, "int-test", i.id, "pri", U.f.testing === i.id ? "disabled" : "")}</div>
      ${U.f["res-" + i.id] ? `<div class="callout ${U.f["res-" + i.id].ok ? "ok" : "bad"}"><b>${U.f["res-" + i.id].ok ? `החיבור עובד` : `החיבור נכשל`}</b><p>${esc(U.f["res-" + i.id].text)}</p></div>` : ""}</div>`;
    if (t === "map") {
      if (!i.maps) body = empty(`לממשק הזה אין מיפויים.`);
      else body = `<div class="panel"><h2>${esc(i.maps.title)}</h2>${(i.maps.unmapped || []).length ? `<div class="callout warn"><b>${i.maps.unmapped.length} מספרים בשעון לא משויכים לעובד</b><p>ההחתמות שלהם נשמרות וממתינות. שייכו ושמרו.</p></div>${i.maps.unmapped.map((u, k) => `<div class="row"><span class="mono">${u[0]}</span><div class="grow"><select id="um-${k}" data-f="um-${k}" aria-label="עובד למספר ${u[0]}">${empOpts(fv("um-" + k, ""))}</select></div></div>`).join("")}<div class="bar">${btn(`שמור מיפוי`, "map-save", i.id, "pri")}</div>` : ""}
        <div class="tbl"><table><thead><tr><th>${i.id === "clock" ? `מספר בשעון` : `אצלנו`}</th><th>${i.id === "clock" ? `עובד` : `במשימון`}</th></tr></thead><tbody>${i.maps.rows.map((r) => `<tr><td class="mono">${esc(r[0])}</td><td>${esc(i.id === "clock" ? en(r[1]) : r[1])}</td></tr>`).join("")}</tbody></table></div></div>`;
    }
    if (t === "log") body = `<div class="tbl"><table><thead><tr><th>זמן</th><th>כיוון</th><th>מה</th><th>תוצאה</th><th></th></tr></thead><tbody>${i.log.map((l, k) => `<tr><td class="mono">${l[0]}</td><td>${l[1]}</td><td>${esc(l[2])}</td><td>${chip(String(l[3]), l[3] === 200 ? "ok" : "bad")}</td><td>${l[3] !== 200 ? btn(`שלח שוב`, "int-retry", i.id + ":" + k, "sm") : ""}</td></tr>`).join("") || `<tr><td colspan="5">${empty(`אין קריאות עדיין.`)}</td></tr>`}</tbody></table></div>`;
    return backLink("integrations", `אינטגרציות`) + head(esc(i.name), esc(i.desc), `${chip(st[i.state][0], st[i.state][1])}<button class="swb${i.enabled ? " on" : ""}" data-a="int-enable" data-v="${i.id}" role="switch" aria-checked="${i.enabled}" aria-label="ממשק פעיל"><i></i></button><span class="sub">${i.enabled ? `פעיל` : `מושהה`}</span>`) +
      tabs([["conn", `חיבור`], ["map", `מיפויים`], ["log", `יומן`, i.log.length]], t) + body;
  }

  /* import center */
  const TABLES = {
    employees: { name: `עובדים`, deps: [], key: "tz", fields: [["tz", `ת"ז`, 1], ["name", `שם מלא`, 1], ["dept", `מחלקה`], ["title", `תפקיד`], ["phone", `טלפון`]], syn: { tz: ["ת\"ז", "תז", "תעודת זהות", "id"], name: ["שם", "שם מלא", "name"], dept: ["מחלקה"], title: ["תפקיד"], phone: ["טלפון", "נייד"] },
      sample: "ת\"ז,שם,מחלקה,תפקיד,נייד\n141414141,ליאור בן דוד,אתרים,מנהל עבודה,050-1414141\n151515151,הדס כץ,כספים,מנהלת חשבונות,050-1515151\n044444444,רונית שמש,רכש,קניינית בכירה,050-4444444\n,ללא תעודת זהות,רכש,קניין," },
    locations: { name: `מיקומים`, deps: [], key: "name", fields: [["name", `שם`, 1], ["parent", `שייך ל (שם)`], ["kind", `סוג`]], syn: { name: ["שם", "מיקום"], parent: ["אב", "שייך ל", "בתוך"], kind: ["סוג"] },
      sample: "מיקום,בתוך,סוג\nחדר 215,קומה 2,חדר\nחדר 216,קומה 2,חדר\nארון 3,מחסן א' · כלים,ארון\nחדר 301,קומה 3,חדר" },
    assets: { name: `פריטים`, deps: ["employees", "locations"], key: "id", fields: [["id", `קוד`, 1], ["name", `שם`, 1], ["type", `סוג`], ["status", `סטטוס`], ["holder", `מחזיק (שם או ת"ז)`], ["loc", `מיקום (שם)`], ["serial", `מספר סידורי`]], syn: { id: ["קוד", "מק\"ט", "code"], name: ["שם", "תיאור", "פריט"], type: ["סוג", "קטגוריה"], status: ["סטטוס", "מצב"], holder: ["עובד", "מחזיק", "אצל"], loc: ["מיקום"], serial: ["סידורי", "מספר סידורי", "serial"] },
      sample: "קוד,פריט,קטגוריה,מצב,אצל,מיקום,סידורי\nIT-00500,Dell Latitude 7450,מחשב נייד,בשימוש,אבי מזרחי,אופן ספייס,6CG4410BB\nIT-00501,מסך LG 27,מסך,במלאי,,מחסן ב' · ציוד,LG27-0091\nDW-0420,מקדחה Makita,מקדחה,במלאי,,מחסן א' · כלים,MK-2210\nIT-00318,Dell Latitude 7440,מחשב נייד,בשימוש,רונית שמש,חדר 214,5CG3281XQ\nPR-0040,מדפסת Canon,מדפסת,בשימוש,דני לא קיים,קומה 9,CN-1" },
    vehicles: { name: `רכבים`, deps: ["employees"], key: "plate", fields: [["plate", `מספר רישוי`, 1], ["model", `דגם`, 1], ["owner", `בעלות`], ["vendor", `חברת ליסינג`], ["driver", `נהג (שם או ת"ז)`], ["test", `תוקף טסט`], ["km", `ק"מ`]], syn: { plate: ["מס' רכב", "מספר רכב", "רישוי", "plate"], model: ["דגם", "רכב"], owner: ["בעלות"], vendor: ["חברת ליסינג", "ליסינג", "ספק"], driver: ["נהג", "עובד"], test: ["טסט", "תוקף טסט"], km: ["ק\"מ", "קילומטר"] },
      sample: "מס' רכב,דגם,בעלות,חברת ליסינג,נהג,טסט,ק\"מ\n55-123-45,מאזדה 3 2025,ליסינג,אלבר,מיכל ברק,15/03/2027,12000\n66-234-56,קיה פיקנטו 2024,חברה,,נועה פרץ,01/09/2027,25000\n77-345-67,טויוטה היילקס 2023,חברה,,פלוני לא קיים,10/01/2027,60000\n12-345-67,קיה ספורטאז' 2023,ליסינג,אלבר,אבי מזרחי,26/11/2027,61500" },
    policies: { name: `פוליסות`, deps: [], key: "number", fields: [["number", `מספר פוליסה`, 1], ["name", `שם`, 1], ["insurer", `מבטח`], ["to", `בתוקף עד`], ["premium", `פרמיה`]], syn: { number: ["מספר", "מספר פוליסה"], name: ["שם", "סוג"], insurer: ["מבטח", "חברה"], to: ["עד", "תוקף"], premium: ["פרמיה"] },
      sample: "מספר פוליסה,סוג,מבטח,תוקף,פרמיה\n90-11223,אחריות מקצועית,איילון,30/06/2027,18000\n91-33445,סייבר,הראל,31/03/2027,12500" },
  };
  const DEP_ORDER = ["employees", "locations", "assets", "vehicles", "policies"];
  function parseCSV(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"' && cur === "") q = true; else if (c === ",") { row.push(cur); cur = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; } else cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim() !== ""));
  }
  function guess(tbl, h) { const t = TABLES[tbl]; const hh = h.trim(); for (const [k, list] of Object.entries(t.syn)) if (list.some((s) => hh === s || hh.includes(s))) return k; return ""; }
  function toISO(v) { v = (v || "").trim(); let m = v.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; m = v.match(/^\d{4}-\d{2}-\d{2}$/); return m ? v : null; }
  function findEmp(v) { v = (v || "").trim(); if (!v) return { id: null }; const e = S.employees.find((x) => x.name === v || x.tz === v); return e ? { id: e.id } : { err: `עובד "${v}" לא נמצא` }; }
  function findLoc(v) { v = (v || "").trim(); if (!v) return { id: null }; const l = S.locations.find((x) => x.name === v); return l ? { id: l.id } : { err: `מיקום "${v}" לא נמצא` }; }
  const STATUS_DICT = { "בשימוש": "in_use", "במלאי": "stock", "בהשאלה": "loan", "בתיקון": "repair", "אבד": "lost" };
  function validateImport() {
    const im = U.im; const t = TABLES[im.table]; const res = [];
    im.rows.forEach((r, n) => {
      const o = {}; im.headers.forEach((h, k) => { const tgt = im.map[k]; if (tgt) o[tgt] = (r[k] || "").trim(); });
      const errs = [];
      t.fields.filter((f) => f[2]).forEach((f) => { if (!o[f[0]]) errs.push(`חסר ${f[1]}`); });
      const rec = { ...o };
      if (im.table === "assets") { if (o.status) { rec.status = STATUS_DICT[o.status] || (errs.push(`סטטוס "${o.status}" לא מוכר`), "stock"); } const h = findEmp(o.holder); if (h.err) errs.push(h.err); else rec.holder = h.id; const l = findLoc(o.loc); if (l.err) errs.push(l.err); else rec.loc = l.id; }
      if (im.table === "vehicles") { const h = findEmp(o.driver); if (h.err) errs.push(h.err); else rec.driver = h.id; if (o.test) { const d = toISO(o.test); if (!d) errs.push(`תאריך טסט "${o.test}" לא תקין`); else rec.test = d; } if (o.km) rec.km = Number(String(o.km).replace(/\D/g, "")) || 0; }
      if (im.table === "locations" && o.parent) { const l = findLoc(o.parent); if (l.err) errs.push(`מיקום אב "${o.parent}" לא נמצא — ייבאו אותו קודם`); else rec.parent = l.id; }
      if (im.table === "policies") { if (o.to) { const d = toISO(o.to); if (!d) errs.push(`תאריך "${o.to}" לא תקין`); else rec.to = d; } if (o.premium) rec.premium = Number(o.premium) || 0; }
      let exists = false;
      if (im.table === "employees") exists = !!S.employees.find((e) => e.tz === o.tz);
      if (im.table === "locations") exists = !!S.locations.find((e) => e.name === o.name);
      if (im.table === "assets") exists = !!AS(o.id);
      if (im.table === "vehicles") exists = !!VE(o.plate);
      if (im.table === "policies") exists = !!S.policies.find((p) => p.number === o.number);
      res.push({ n: n + 2, raw: r, rec, errs, kind: errs.length ? "err" : exists ? "upd" : "new" });
    });
    im.result = res;
  }
  function commitImport() {
    const im = U.im; const id = next("IM"); const job = { id, table: im.table, at: stamp(), created: [], updated: [], count: 0 };
    im.result.filter((r) => r.kind !== "err").forEach((r) => {
      const x = r.rec;
      if (im.table === "employees") { const e = S.employees.find((q) => q.tz === x.tz); if (e) { job.updated.push({ ref: e.id, prev: { ...e } }); Object.assign(e, { name: x.name || e.name, dept: x.dept || e.dept, title: x.title || e.title, phone: x.phone || e.phone }); } else { const nid = "e" + (100 + S.employees.length); S.employees.push({ id: nid, name: x.name, dept: x.dept || "", title: x.title || "", phone: x.phone || "", tz: x.tz, manager: null, status: "active" }); job.created.push(nid); } }
      if (im.table === "locations") { const l = S.locations.find((q) => q.name === x.name); if (l) { job.updated.push({ ref: l.id, prev: { ...l } }); if (x.parent) l.parent = x.parent; if (x.kind) l.kind = x.kind; } else { const nid = "L" + Date.now().toString(36) + job.created.length; S.locations.push({ id: nid, name: x.name, parent: x.parent || null, kind: x.kind || `חדר` }); job.created.push(nid); } }
      if (im.table === "assets") { const a = AS(x.id); if (a) { job.updated.push({ ref: a.id, prev: JSON.parse(JSON.stringify(a)) }); Object.assign(a, { name: x.name, type: x.type || a.type, status: x.status || a.status, holder: x.holder !== undefined ? x.holder : a.holder, loc: x.loc || a.loc, serial: x.serial || a.serial }); } else { S.assets.push({ id: x.id, name: x.name, type: x.type || `אחר`, status: x.status || "stock", holder: x.holder || null, loc: x.loc || null, serial: x.serial || "—", supplier: "—", bought: iso(TODAY), price: 0, warranty: null, loanable: false, attrs: {} }); S.moves.push({ asset: x.id, at: iso(TODAY), text: `נקלט בייבוא ${id}` }); job.created.push(x.id); } }
      if (im.table === "vehicles") { const v = VE(x.plate); if (v) { job.updated.push({ ref: v.plate, prev: JSON.parse(JSON.stringify(v)) }); Object.assign(v, { model: x.model || v.model, driver: x.driver !== undefined ? x.driver : v.driver, test: x.test || v.test, km: x.km || v.km }); } else { S.vehicles.push({ plate: x.plate, model: x.model, owner: x.owner || `חברה`, vendor: x.vendor || "—", driver: x.driver || null, km: x.km || 0, test: x.test || "2027-01-01", policy: "POL-1", status: x.driver ? "active" : "pool", subs: [], tier: "—", handovers: [] }); job.created.push(x.plate); } }
      if (im.table === "policies") { const p = S.policies.find((q) => q.number === x.number); if (p) { job.updated.push({ ref: p.id, prev: JSON.parse(JSON.stringify(p)) }); Object.assign(p, { name: x.name || p.name, insurer: x.insurer || p.insurer, to: x.to || p.to, premium: x.premium || p.premium }); } else { const pid = "POL-" + (S.policies.length + 1); S.policies.push({ id: pid, name: x.name, insurer: x.insurer || "—", agent: "—", number: x.number, from: iso(TODAY), to: x.to || "2027-11-20", premium: x.premium || 0, deductible: 0, insured: [{ kind: "text", label: "—" }], installments: [] }); job.created.push(pid); } }
      job.count++;
    });
    S.imports.unshift(job); act(`ייבוא ${id}: ${job.count} שורות ל${TABLES[im.table].name}`); audit(`${en(ME())} ייבא ${job.count} שורות ל${TABLES[im.table].name} · ${id}`);
    return job;
  }
  function undoImport(id) {
    const job = S.imports.find((j) => j.id === id); if (!job || job.undone) return;
    const coll = { employees: ["employees", "id"], locations: ["locations", "id"], assets: ["assets", "id"], vehicles: ["vehicles", "plate"], policies: ["policies", "id"] }[job.table];
    S[coll[0]] = S[coll[0]].filter((x) => !job.created.includes(x[coll[1]]));
    job.updated.forEach((u) => { const i = S[coll[0]].findIndex((x) => x[coll[1]] === u.ref); if (i >= 0) S[coll[0]][i] = u.prev; });
    job.undone = true; act(`ייבוא ${id} בוטל — ${job.created.length} נמחקו, ${job.updated.length} שוחזרו`);
  }
  V.import = function () {
    const im = U.im;
    if (!im || !im.table) {
      return head(`מרכז ייבוא`, `ייבוא לפי טבלאות · ההסבה מהמערכת הישנה נעשית מכאן`) +
        `<div class="callout"><b>סדר מומלץ:</b> ${DEP_ORDER.map((k) => TABLES[k].name).join(" ← ")}. טבלה שתלויה באחרת בודקת את ההפניות אליה.</div>
        <div class="grid3">${DEP_ORDER.map((k) => { const t = TABLES[k]; return `<button class="tcard" data-a="im-table" data-v="${k}"><b>${t.name}</b><span class="sub">${t.fields.length} שדות · מפתח: ${t.fields.find((f) => f[0] === t.key)[1]}</span><span class="sub">${t.deps.length ? `תלוי ב: ${t.deps.map((d) => TABLES[d].name).join(", ")}` : `ללא תלות`}</span></button>`; }).join("")}</div>
        <section class="panel"><h2>ייבואים קודמים</h2>${S.imports.map((j) => `<div class="row"><div class="grow"><b>${j.id} · ${TABLES[j.table].name}</b><div class="sub">${j.at} · ${j.created.length} חדשים · ${j.updated.length} עודכנו</div></div>${j.undone ? chip(`בוטל`, "mute") : btn(`בטל ייבוא`, "confirm", "undoimp:" + j.id, "sm ghost")}</div>`).join("") || empty(`עוד לא בוצע ייבוא.`)}</section>`;
    }
    const t = TABLES[im.table];
    const steps = [`העלאה`, `מיפוי עמודות`, `בדיקה`, `סיום`];
    let body = "";
    if (im.step === 0) body = `<div class="panel"><div class="drop"><p><b>העלו קובץ CSV</b> (ייצוא מאקסל: שמירה בשם ← CSV UTF-8)</p><input type="file" id="imfile" accept=".csv,text/csv" data-a2="imfile" aria-label="קובץ CSV"><p class="sub">או</p>${btn(`השתמש בקובץ לדוגמה (${t.name})`, "im-sample", "", "pri")}</div>
      <p class="sub">שדות: ${t.fields.map((f) => f[1] + (f[2] ? " *" : "")).join(" · ")}</p><div class="bar">${btn(`הצג תבנית`, "modal", "template:" + im.table, "ghost")}</div></div>`;
    if (im.step === 1) body = `<div class="panel"><p class="sub">${im.rows.length} שורות בקובץ ${esc(im.file)}. המערכת הציעה מיפוי לפי שם העמודה — אפשר לשנות.</p>
      ${im.headers.map((h, k) => `<div class="maprow"><span><b>${esc(h)}</b><span class="sub">${esc((im.rows[0] || [])[k] || "")}</span></span><span aria-hidden="true">←</span><select id="map${k}" data-a2="immap" data-v="${k}" aria-label="שדה יעד ל${esc(h)}"><option value="">לא לייבא</option>${t.fields.map((f) => `<option value="${f[0]}" ${im.map[k] === f[0] ? "selected" : ""}>${f[1]}${f[2] ? " *" : ""}</option>`).join("")}</select>${im.map[k] ? chip(`ממופה`, "ok") : chip(`דילוג`, "mute")}</div>`).join("")}
      <div class="bar">${btn(`חזרה`, "im-step", "0", "ghost")}${btn(`בדוק נתונים`, "im-validate", "", "pri")}</div></div>`;
    if (im.step === 2) { const r = im.result; const nw = r.filter((x) => x.kind === "new").length, up = r.filter((x) => x.kind === "upd").length, er = r.filter((x) => x.kind === "err"); body = `<div class="kpis three"><div class="kpi"><b>${nw}</b><span>חדשים</span></div><div class="kpi"><b>${up}</b><span>עדכון קיים (לפי ${t.fields.find((f) => f[0] === t.key)[1]})</span></div><div class="kpi ${er.length ? "bad" : ""}"><b>${er.length}</b><span>שגויים — לא ייובאו</span></div></div>
      <div class="tbl"><table><thead><tr><th>שורה</th><th>תוצאה</th><th>פרטים</th></tr></thead><tbody>${r.map((x) => `<tr><td class="mono">${x.n}</td><td>${x.kind === "err" ? chip(`שגיאה`, "bad") : x.kind === "upd" ? chip(`עדכון`, "info") : chip(`חדש`, "ok")}</td><td>${x.kind === "err" ? esc(x.errs.join(" · ")) : esc(Object.values(x.raw).slice(0, 3).join(" · "))}</td></tr>`).join("")}</tbody></table></div>
      <div class="bar">${btn(`חזרה למיפוי`, "im-step", "1", "ghost")}${er.length ? btn(`הצג שגויים לתיקון`, "modal", "imerr", "") : ""}${btn(`ייבא ${nw + up} שורות`, "im-commit", "", "pri", nw + up ? "" : "disabled")}</div>`; }
    if (im.step === 3) { const j = S.imports.find((x) => x.id === im.job); body = `<div class="callout ok"><b>ייבוא ${j.id} הושלם</b><p>${j.created.length} נוצרו · ${j.updated.length} עודכנו. כל הייבוא נשמר כמקבץ אחד.</p><div class="bar">${j.undone ? chip(`בוטל`, "mute") : btn(`בטל את כל הייבוא`, "confirm", "undoimp:" + j.id, "")}${btn(`פתח ${t.name}`, "go", { employees: "people", locations: "locations", assets: "assets", vehicles: "fleet", policies: "insurance" }[im.table], "pri")}${btn(`ייבוא נוסף`, "im-reset", "", "ghost")}</div></div>`; }
    return backLink("import", `מרכז ייבוא`) + head(`ייבוא · ${t.name}`, t.deps.length ? `תלוי ב: ${t.deps.map((d) => TABLES[d].name).join(", ")}` : "", "") + `<div class="panel">${stepper(steps, im.step)}</div>` + body;
  };

  V.groups = function () {
    const c = S.caps; const nc = newCaps();
    const row = ({ k, l, m }) => { const isNew = !c.seen.includes(k); return `<tr class="${isNew ? "rnew" : ""}"><td><b>${esc(l)}</b>${isNew ? ` ${chip("חדש · בחרו למי לתת", "warn")}` : ""}<div class="sub mono">${k}</div></td>${c.groups.map((g, gi) => `<td><input type="checkbox" id="cap-${gi}-${k}" data-a="cap" data-v="${gi}|${k}" ${g.caps.includes(k) ? "checked" : ""} aria-label="${esc(g.name)}: ${esc(l)}"></td>`).join("")}${isNew ? `<td>${btn("סיימתי", "cap-seen", k, "sm")}</td>` : "<td></td>"}</tr>`; };
    return head(`קבוצות והרשאות`, `כל מודול מצהיר על היכולות שלו — והן מופיעות כאן אוטומטית. התפריט, המסכים, הכפתורים, הבוט וה-API נגזרים מהטבלה הזו.`, btn(`+ קבוצה`, "modal", "newgroup", "pri")) +
      (nc.length ? `<div class="callout warn"><p><b>${nc.length} יכולות חדשות</b> נוספו עם מודולים חדשים ועוד לא הוחלט למי לתת אותן: ${nc.map((x) => `${esc(x.m.name)} › ${esc(x.l)}`).join(" · ")}. עד שמסמנים — אף אחד לא מקבל אותן.</p></div>` : "") +
      `<div class="tbl"><table class="capm"><thead><tr><th>יכולת</th>${c.groups.map((g) => `<th>${esc(g.name)}<div class="sub">${esc(g.scope)} · ${g.members}</div></th>`).join("")}<th></th></tr></thead><tbody>${MODULES.map((m) => `<tr class="capmod"><td colspan="${c.groups.length + 2}"><b>${esc(m.name)}</b> <span class="sub">${m.caps.length} יכולות</span></td></tr>${m.caps.map(([k, l]) => row({ k, l, m })).join("")}`).join("")}</tbody></table></div>
      <p class="sub">היקף: יכולת חלה רק על האתר או הקבוצה שהוגדרו לקבוצה. כל שינוי נרשם ביומן הביקורת. דוגמה: הורידו "צפייה במצב האזעקה" מ"מנהל תפעול" — "אזעקה" ייעלם מהתפריט.</p>`;
  };

  /* ---------- modals ---------- */
  function modalHtml() {
    const m = U.modal; if (!m) return "";
    const ix = m.indexOf(":"); const t = ix < 0 ? m : m.slice(0, ix); const rest = ix < 0 ? "" : m.slice(ix + 1);
    let a1 = rest, a2;
    if (["hodoc", "protocol", "confirm", "attach"].includes(t)) { const j = rest.indexOf(":"); if (j >= 0) { a1 = rest.slice(0, j); a2 = rest.slice(j + 1); } }
    let title = "", body = "", foot = "", wide = false;
    const close = btn(`ביטול`, "close", "", "ghost");
    if (t === "assign" || t === "giveitem") {
      if (t === "assign") { const a = AS(a1); title = `העברת ${a.name} לעובד`; body = field(`עובד`, `<select id="m-emp" data-f="m-emp">${empOpts(fv("m-emp", ""))}</select>`, "m-emp") + field(`שיטת חתימה`, `<select id="m-sig" data-f="m-sig"><option>חתימה במקום (בטלפון)</option><option>קישור לחתימה מרחוק</option></select>`, "m-sig"); foot = close + btn(`העבר`, "do-assign", a1, "pri"); }
      else { title = `שיוך פריט ל${en(a1)}`; body = field(`פריט מהמלאי`, `<select id="m-item" data-f="m-item"><option value="">בחר/י…</option>${S.assets.filter((a) => a.status === "stock" && !a.loanable).map((a) => `<option value="${a.id}">${esc(a.name)} · ${a.id}</option>`).join("")}</select>`, "m-item"); foot = close + btn(`שייך`, "do-give", a1, "pri"); }
    }
    if (t === "move") { const a = AS(a1); title = `שינוי מיקום · ${a.name}`; body = field(`מיקום חדש`, `<select id="m-loc" data-f="m-loc">${locOpts(fv("m-loc", a.loc))}</select>`, "m-loc"); foot = close + btn(`שמור`, "do-move", a1, "pri"); }
    if (t === "newticket") {
      let pre = { title: "", cat: "IT", loc: "L122", asset: "" };
      if (a1 && a1.startsWith("@")) pre.loc = a1.slice(1); else if (a1 && a1.startsWith("#")) { pre.title = `רכב ${a1.slice(1)}: `; pre.cat = `אחר`; } else if (a1) { const a = AS(a1); pre = { title: `${a.name}: `, cat: /מזגן/.test(a.type) ? `מיזוג` : "IT", loc: a.loc || "L122", asset: a1 }; }
      title = `קריאה חדשה`;
      const cat = fv("m-cat", pre.cat);
      body = field(`מה קרה?`, `<input id="m-title" data-f="m-title" value="${esc(fv("m-title", pre.title))}" placeholder="למשל: המזגן לא מקרר">`, "m-title") + `<div class="g2">${field(`קטגוריה`, `<select id="m-cat" data-f="m-cat" data-live="1">${CATS.map((c) => `<option ${c === cat ? "selected" : ""}>${c}</option>`).join("")}</select>`, "m-cat")}${field(`מיקום`, `<select id="m-loc2" data-f="m-loc2">${locOpts(fv("m-loc2", pre.loc))}</select>`, "m-loc2")}</div>` +
        `<p class="sub">תנותב ל<b>${esc(ruleFor(cat).team)}</b> · יעד ${ruleFor(cat).sla} שעות (לפי כללי הניתוב)</p>`;
      U.f["m-asset"] = pre.asset;
      foot = close + btn(`פתח קריאה`, "do-ticket", "", "pri");
    }
    if (t === "label") return labelModal([a1]);
    if (t === "labels" && a1) return labelModal(a1.split(","));
    if (t === "label" || t === "labels") { const list = t === "label" ? [AS(a1)] : a1 ? a1.split(",").map(AS).filter(Boolean) : S.assets.slice(0, 12); title = t === "label" ? `מדבקה` : `גיליון מדבקות (${list.length})`; body = `<div class="labels">${list.map(label).join("")}</div><p class="sub">מדפסת מדבקות (Brother QL / Zebra) או גיליון A4. במערכת: נשלח למדפסת.</p>`; foot = close + btn(`שלח להדפסה`, "do-print", list.length, "pri"); wide = t === "labels"; }
    if (t === "addasset") return addAssetModal();
    if (t === "addloc") { title = `מיקום חדש`; body = field(`שם`, inp("l-name", fv("l-name", "")), "l-name") + field(`בתוך`, `<select id="l-par" data-f="l-par">${locOpts(fv("l-par", U.locSel))}</select>`, "l-par") + field(`סוג`, `<select id="l-kind" data-f="l-kind"><option>חדר</option><option>קומה</option><option>ארון</option><option>אתר</option></select>`, "l-kind"); foot = close + btn(`שמור`, "do-addloc", "", "pri"); }
    if (t === "addveh") { title = `רכב חדש`; wide = true; body = `<div class="g2 intake"><div class="newphoto">${U.f.vLic ? `<img class="ppic big" src="${U.f.vLic}" alt="רישיון">` : `<span class="ppic ph big">${icon("camera", "pico")}<small>רישיון רכב</small></span>`}<div><b>רישיון רכב</b><p class="sub">מספר רישוי, דגם וטסט מתמלאים מהצילום.</p><label class="btn ${U.f.vLic ? "" : "pri"} filebtn">📷 צלם רישיון<input type="file" accept="image/*" capture="environment" data-a2="veh-lic"></label>${btn("רישיון לדוגמה", "veh-lic-sample", "", "ghost sm")}</div></div>
      <div class="newphoto">${U.f.vPol ? `<img class="ppic big" src="${U.f.vPol}" alt="פוליסה">` : `<span class="ppic ph big">${icon("shield", "pico")}<small>ביטוח</small></span>`}<div><b>ביטוח</b><p class="sub">משייכים לפוליסה קיימת, או מצלמים אישור / פוליסה — נשמר גם בביטוחים וגם בתיק הרכב.</p><select id="v-pol" data-f="v-pol" aria-label="פוליסה">${S.policies.map((pp) => `<option value="${pp.id}" ${fv("v-pol", "POL-1") === pp.id ? "selected" : ""}>${esc(pp.name)} · ${esc(pp.insurer)}</option>`).join("")}</select><label class="btn filebtn sm">📷 אישור ביטוח<input type="file" accept="image/*" capture="environment" data-a2="veh-pol"></label></div></div></div>
      <div class="g2">${field(`מספר רישוי`, inp("v-plate", fv("v-plate", ""), 'placeholder="12-345-67"'), "v-plate")}${field(`דגם`, inp("v-model", fv("v-model", "")), "v-model")}${field(`בעלות`, `<select id="v-own" data-f="v-own"><option>ליסינג</option><option>חברה</option><option>שכירות</option></select>`, "v-own")}${field(`טסט`, `<input type="date" id="v-test" data-f="v-test" value="${fv("v-test", "2027-06-01")}">`, "v-test")}</div>`; foot = close + btn(`שמור`, "do-addveh", "", "pri"); }
    if (t === "count") { const here = S.assets.filter((a) => descendants(a1).includes(a.loc)); title = `ספירת מלאי · ${locShort(a1)}`; body = `<p class="sub">בטלפון סורקים כל פריט. כאן: סמנו מה נמצא.</p>${here.map((a) => `<label class="chk row"><input type="checkbox" id="cnt-${a.id}" data-f="cnt-${a.id}" ${U.f["cnt-" + a.id] !== false ? "checked" : ""}> ${esc(a.name)} <span class="mono sub">${a.id}</span></label>`).join("")}`; foot = close + btn(`סיים ספירה`, "do-count", a1, "pri"); }
    if (t === "return") { const l = S.loans.find((x) => x.id === a1); title = `החזרה · ${l.id} · ${en(l.emp)}`; body = l.items.filter((i) => !l.returned.includes(i)).map((i) => `<div class="row"><div class="grow"><b>${esc(AS(i).name)}</b><div class="sub mono">${i}</div></div><select id="rc-${i}" data-f="rc-${i}" aria-label="מצב"><option value="ok">תקין</option><option value="bad">פגום — פתח קריאה</option><option value="miss">חסר רכיב</option></select></div>`).join(""); foot = close + btn(`אשר החזרה`, "do-return", a1, "pri"); }
    if (t === "renew") { const o = obligations().find((x) => x.key === a1); title = `חידוש · ${o.title}`; body = field(`תוקף חדש עד`, `<input type="date" id="rn" data-f="rn" value="${fv("rn", addDays(o.due, 365))}">`, "rn") + `<p class="sub">המקור יתעדכן (${esc(o.kind)}) ותוקף הבא ייפתח בלוח.</p>`; foot = close + btn(`שמור`, "do-renew", a1, "pri"); }
    if (t === "km") { const v = VE(a1); title = `עדכון ק"מ · ${v.plate}`; body = `<label class="btn filebtn">צילום לוח מחוונים<input type="file" accept="image/*" id="kmfile" data-a2="kmfile" data-v="${v.plate}"></label>${U.f.kmNote ? `<p class="sub">${esc(U.f.kmNote)}</p>` : ""}` + field(`ק"מ נוכחי`, `<input id="kmv" data-f="kmv" inputmode="numeric" class="${U.f.kmNote && U.f.kmNote.includes("Claude") ? "filled" : ""}" value="${fv("kmv", v.km)}">`, "kmv") + `<p class="sub">הנהג יכול לעדכן גם בעצמו: באפליקציה, או בבוט בשליחת תמונה של לוח המחוונים.</p>`; foot = close + btn(`שמור`, "do-km", a1, "pri"); }
    if (t === "hodoc") { const v = VE(a1); const h = v.handovers.find((x) => x.id === a2); title = `פרוטוקול ${h.dir} רכב`; wide = true; body = hoDoc(v, h); foot = btn(`סגור`, "close", "", "pri") + (h.newMarks ? btn(`פתח קריאה על הנזק`, "ho-ticket", v.plate + ":" + h.id, "") : ""); }
    if (t === "pdfupload") {
      title = `פוליסה חדשה מ-PDF`;
      if (!U.f.pdfstate) body = `<div class="drop"><p>העלו את קובץ הפוליסה. השדות יחולצו אוטומטית ותאשרו אותם.</p><input type="file" id="pdff" accept=".pdf" data-a2="pdffile" aria-label="קובץ פוליסה">${btn(`השתמש בפוליסה לדוגמה`, "pdf-sample", "", "pri")}</div>`;
      else if (U.f.pdfstate === "reading") body = `<div class="loading"><span class="spin"></span> קורא את הפוליסה ומחלץ שדות…</div>`;
      else { body = `<div class="callout ok"><b>חולצו 6 שדות</b><p>בדקו ותקנו לפני שמירה.</p></div><div class="g2">${field(`שם`, inp("p-name", fv("p-name", `ביטוח ציוד אלקטרוני`)), "p-name")}${field(`מבטח`, inp("p-ins", fv("p-ins", `איילון`)), "p-ins")}${field(`מספר`, inp("p-num", fv("p-num", "55-90311")), "p-num")}${field(`בתוקף עד`, `<input type="date" id="p-to" data-f="p-to" value="${fv("p-to", "2027-11-30")}">`, "p-to")}${field(`פרמיה`, inp("p-prem", fv("p-prem", "7400")), "p-prem")}${field(`השתתפות עצמית`, inp("p-ded", fv("p-ded", "1000")), "p-ded")}</div>`; foot = close + btn(`שמור פוליסה`, "do-policy", "", "pri"); }
    }
    if (t === "newreq") return newReqModal();
    if (t === "scan") return scanModal();
    if (t === "leasenew") return leaseNewModal(a1);
    if (t === "rentnew") { const [dir, id] = rest.split(":"); return rentModal(dir, id); }
    if (t === "docview") { const d = S.docs.find((x) => x.id === a1); title = d.name; wide = true; body = `${d.thumb ? `<img class="docimg" src="${d.thumb}" alt="${esc(d.name)}">` : `<div class="empty">אין תצוגה מקדימה למסמך הזה.</div>`}<dl class="dl"><dt>סוג</dt><dd>${esc(d.kind)}</dd><dt>תאריך</dt><dd>${fd(d.date)}</dd>${d.expiry ? `<dt>בתוקף עד</dt><dd>${fd(d.expiry)} ${daysChip(days(d.expiry))}</dd>` : ""}${d.by ? `<dt>נקרא ע"י</dt><dd>${esc(d.by)}</dd>` : ""}<dt>מצורף ל</dt><dd>${d.refs.map((r) => `<button class="lnk mono" data-a="${r.t === "veh" ? "open-veh" : r.t === "rent" ? "open-rent" : "open-asset"}" data-v="${r.id}">${r.id}</button>`).join(" · ")}</dd></dl>`; foot = btn("סגור", "close", "", "pri"); }
    if (t === "attach") { title = `צירוף מסמך · ${a2}`; body = `<p class="sub">צלמו או העלו — המערכת מזהה לבד אם זה רישיון רכב, פוליסה, חשבונית או אחר, ומתייגת.</p>` + field("קובץ (תמונה)", `<input type="file" id="at-file" accept="image/*" capture="environment" data-a2="atfile" aria-label="קובץ">`, "at-file") + (U.f.atThumb ? `<img class="docimg sm" src="${U.f.atThumb}" alt="תצוגה מקדימה">` : "") + (U.f.atAuto ? `<p class="hint ok">${esc(U.f.atAuto)}</p>` : "") + field("סוג המסמך", `<select id="at-kind" data-f="at-kind">${DOC_KINDS.map((k) => `<option ${fv("at-kind", "חשבונית") === k ? "selected" : ""}>${k}</option>`).join("")}</select>`, "at-kind") + field("בתוקף עד (אם יש)", `<input type="date" id="at-exp" data-f="at-exp" value="${esc(fv("at-exp", ""))}">`, "at-exp"); foot = close + btn("צרף לתיק", "do-attach", a1 + ":" + a2, "pri"); }
    if (t === "protocol") { const r = RQ(a1); if (!U.protoV || U.protoV.id !== r.id || U.protoV.kind !== a2) U.protoV = { id: r.id, kind: a2, i: a2 === "req" ? 0 : (r.versions || []).length - 1 }; title = `פרוטוקולים · ${r.id} · ${en(r.emp)}`; wide = true; body = protocolDoc(r, a2); foot = btn(`סגור`, "close", "", "pri"); }
    if (t === "grantinfo") { const [eid, aid] = a1.split("|"); title = `${en(eid)} · ${APP(aid).name}`; const gs = S.grants.filter((g) => g.emp === eid && g.app === aid); const rs = S.requests.filter((r) => r.emp === eid && r.lines.some((l) => l.app === aid)); body = `<h3>הרשאות פעילות</h3>${gs.map((g) => `<div class="row"><div class="grow">${esc(g.mod)} · ${esc(g.level)}<div class="sub">מאז ${fd(g.since)}</div></div>${isException(g) ? chip(`חריגה מהחבילה`, "bad") : ""}</div>`).join("") || empty(`אין.`)}<h3>בקשות</h3>${rs.map((r) => `<div class="row click" data-a="open-req" data-v="${r.id}"><div class="grow">${r.id} · ${esc(r.type)}<div class="sub">${fd(r.created)}</div></div>${chip(STAGE_CHIP[r.stage][0], STAGE_CHIP[r.stage][1])}</div>`).join("") || empty(`אין.`)}`; foot = btn(`סגור`, "close", "", "") + btn(`בקשת שינוי`, "newreq-for", eid, "pri"); }
    if (t === "editapp") { const a = APP(a1); title = `עריכת ${a.name}`; body = field(`מבצע`, inp("ea-ex", fv("ea-ex", a.executor)), "ea-ex") + field(`בעלים (מאשר)`, `<select id="ea-own" data-f="ea-own">${empOpts(fv("ea-own", a.owner))}</select>`, "ea-own") + `<label class="chk"><input type="checkbox" id="ea-auto" data-f="ea-auto" ${fv("ea-auto", a.auto) ? "checked" : ""}> פתיחה אוטומטית (יש API)</label>` + field(`מודול חדש`, inp("ea-mod", fv("ea-mod", ""), 'placeholder="למשל: שכר"'), "ea-mod"); foot = close + btn(`שמור`, "do-editapp", a1, "pri"); }
    if (t === "camview") { const c = S.cams.find((x) => x.id === a1); title = c.name; wide = true; body = `${camTile(c, true)}<div class="bar">${btn(`צילום מסך`, "toast", `צילום מסך נשמר · ${c.name}`)}${btn(`הקלטות`, "toast", `צפייה בהקלטות מה-NVR — בשלב 2`)}${btn(`פתח קריאה`, "cam-ticket", c.id)}</div><p class="sub">הצפייה נרשמה ביומן: ${esc(en(ME()))} · ${stamp()}</p>`; foot = btn(`סגור`, "close", "", "pri"); }
    if (t === "camwiz" || t === "camadd") return camAddModal();
    if (t === "onbq") return onbModal(a1);
    if (t === "offq") return offqModal(a1);
    if (t === "mrprev") return mrPrevModal(a1);
    if (t === "seat") return seatModal(a1);
    if (t === "notscanned") return nsModal();
    if (t === "empnew") { title = "עובד חדש"; wide = true; body = `<div class="g2">${field("שם מלא *", inp("en-name", fv("en-name", "")), "en-name")}${field("ת\"ז *", inp("en-tz", fv("en-tz", ""), 'inputmode="numeric"'), "en-tz")}${field("טלפון", inp("en-ph", fv("en-ph", ""), 'inputmode="tel"'), "en-ph")}${field("מחלקה", inp("en-dept", fv("en-dept", "")), "en-dept")}${field("תפקיד", `<select id="en-title" data-f="en-title">${[...new Set([...S.packages.map((p) => p.name), "עובד/ת משרד", "טכנאי"])].map((x) => `<option ${fv("en-title", "") === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`, "en-title")}${field("מנהל/ת ישיר/ה", `<select id="en-mgr" data-f="en-mgr">${empOpts(fv("en-mgr", ""))}</select>`, "en-mgr")}${field("תאריך תחילה", `<input type="date" id="en-start" data-f="en-start" value="${esc(fv("en-start", addDays(iso(TODAY), 7)))}">`, "en-start")}</div><p class="sub">אחרי השמירה נפתח שאלון הקליטה: סביבת עבודה, ציוד, רכב והרשאות — וכל השאר קורה לבד.</p>`; foot = close + btn("שמור והמשך לקליטה", "do-empnew", "", "pri"); }
    if (t === "zonenew") { title = "אזור חדש בשרטוט"; body = field("שם האזור", inp("zn-name", fv("zn-name", ""), 'placeholder="למשל חדר 216"'), "zn-name") + `<p class="sub">אחר כך משייכים לו יציאות תאורה, ומזגן שמכסה אותו — בלשונית "ארונות ויציאות".</p>`; foot = btn("ביטול", "zone-cancel", "", "ghost") + btn("הוסף אזור", "zone-add", "", "pri"); }
    if (t === "lightctl") { title = "מי שולט בתאורה ובמיזוג"; body = `<p class="sub">רק ההנהלה ומי שנבחר כאן מדליקים ומכבים — בקונסולה ובאפליקציה. עובדים לא שולטים במזגנים ובתאורה של החדרים.</p><div class="who">${S.employees.filter((e) => e.status !== "left").map((e) => `<label class="chk"><input type="checkbox" data-a="lc-who" data-v="${e.id}" ${canCtl(e.id) ? "checked" : ""}> ${esc(e.name)} <span class="sub">${esc(e.title)}</span></label>`).join("")}</div>`; foot = btn("סגור", "close", "", "pri"); }
    if (t === "camwho") { const g = camSites().find((x) => x.id === a1); title = `מי רואה את ${g.name}`; body = `<div class="who">${S.employees.filter((e) => e.status !== "left").map((e) => `<label class="chk"><input type="checkbox" data-a="cam-perm" data-v="${g.id}|${e.id}" ${(S.camPerm[g.id] || []).includes(e.id) ? "checked" : ""}> ${esc(e.name)} <span class="sub">${esc(e.title)}</span></label>`).join("")}</div><p class="sub">השינוי חל מיד — גם באפליקציה. נרשם ביומן הביקורת.</p>`; foot = btn("סגור", "close", "", "pri"); }
    if (t === "panelwiz") { title = `חיבור ארון חשמל`; const st = U.f.pw || 0; body = st === 0 ? `<div class="opts">${["Shelly Pro", "Modbus TCP", "KNX IP", "Tuya", "HTTP כללי"].map((o) => `<button class="opt${fv("pw-type", "Shelly Pro") === o ? " on" : ""}" data-a="setf" data-v="pw-type|${o}">${o}</button>`).join("")}</div>${field(`כתובת`, inp("pw-ip", fv("pw-ip", "192.168.10.61")), "pw-ip")}${field(`סיסמה (נשמרת בשער)`, `<input id="pw-pass" type="password" data-f="pw-pass" value="${esc(fv("pw-pass", ""))}">`, "pw-pass")}` : st === 1 ? `<div class="loading"><span class="spin"></span> מתחבר דרך שער משרד ראשי…</div>` : `<div class="callout ok"><b>נמצאו 4 יציאות ב-${esc(fv("pw-type", "Shelly Pro"))}</b><p>שייכו אותן לאזורים בלשונית "ארונות ויציאות".</p></div>`; foot = st === 0 ? close + btn(`בדוק חיבור`, "pw-test", "", "pri") : st === 2 ? btn(`סיום`, "pw-done", "", "pri") : ""; }
    if (t === "addint") { title = `ממשק חדש`; body = `<div class="opts">${["Priority", "Microsoft 365", "Slack", "Webhook כללי", "SMS", "Active Directory"].map((o) => `<button class="opt" data-a="do-addint" data-v="${o}">${o}</button>`).join("")}</div><p class="sub">כל ממשק הוא מחבר מוכן בקוד. כאן רק ממלאים את הפרטים.</p>`; foot = close; }
    if (t === "apikey") { if (!U.f.newkey) { title = `מפתח API חדש`; body = field(`שם`, inp("k-name", fv("k-name", "")), "k-name") + field(`הרשאה`, `<select id="k-scope" data-f="k-scope"><option>סגירת קריאה בלבד</option><option>קריאת קריאות</option><option>פתיחת קריאה</option></select>`, "k-scope"); foot = close + btn(`צור`, "do-key", "", "pri"); } else { title = `המפתח נוצר`; body = `<div class="callout warn"><b>העתיקו עכשיו — הוא לא יוצג שוב.</b></div><div class="keybox"><code id="newkey">${esc(U.f.newkey)}</code>${btn(`העתק`, "copykey", "", "sm")}</div>`; foot = btn(`סיום`, "keydone", "", "pri"); } }
    if (t === "sign") { const d = S.toSign.find((x) => x.id === a1); title = d.text; body = `<p>אני מאשר/ת שקיבלתי את הפריט במצב תקין ואחזיר אותו עד המועד שנקבע.</p>${sig("sig-doc", `חתימה`)}`; foot = close + btn(`אשר וחתום`, "do-sign", a1, "pri"); }
    if (t === "leave") { title = `בקשת חופשה / היעדרות`; body = `<div class="g2">${field(`מתאריך`, `<input type="date" id="lv-from" data-f="lv-from" value="${fv("lv-from", "2026-12-28")}">`, "lv-from")}${field(`עד`, `<input type="date" id="lv-to" data-f="lv-to" value="${fv("lv-to", "2026-12-29")}">`, "lv-to")}</div>${field(`סוג`, `<select id="lv-type" data-f="lv-type">${["חופשה", "מחלה", "מילואים"].map((k) => `<option ${k === fv("lv-type", "חופשה") ? "selected" : ""}>${k}</option>`).join("")}</select>`, "lv-type")}${field(`הערה (לא חובה)`, inp("lv-r", fv("lv-r", "")), "lv-r")}<p class="sub">הבקשה נשלחת ל${esc(en(E(S.me.personal).manager || "e1"))} בוואטסאפ עם כפתורי אישור.</p>`; foot = close + btn(`שלח למנהל`, "do-leave", "", "pri"); }
    if (t === "fixpunch") { const me = S.me.personal; const wk = []; for (let d = addDays(iso(TODAY), -7); d <= iso(TODAY); d = addDays(d, 1)) if (isWork(d)) wk.push(d); title = `בקשת תיקון נוכחות`; body = field(`יום`, `<select id="fp-day" data-f="fp-day">${wk.map((d) => `<option value="${d}" ${d === fv("fp-day", U.fixDay || wk[wk.length - 2]) ? "selected" : ""}>${WD[pd(d).getDay()]} ${fd(d)}</option>`).join("")}</select>`, "fp-day") + `<div class="g2">${field(`מה חסר`, `<select id="fp-dir" data-f="fp-dir"><option value="out" ${fv("fp-dir", "out") === "out" ? "selected" : ""}>יציאה</option><option value="in" ${fv("fp-dir", "out") === "in" ? "selected" : ""}>כניסה</option></select>`, "fp-dir")}${field(`שעה`, `<input type="time" id="fp-t" data-f="fp-t" value="${fv("fp-t", "17:15")}">`, "fp-t")}</div>` + field(`סיבה`, inp("fp-r", fv("fp-r", `שכחתי להחתים`)), "fp-r") + `<p class="sub">נשלח ל${esc(en(E(me).manager || "e1"))} בוואטסאפ. אחרי אישור ההחתמה נכנסת לנוכחות.</p>`; foot = close + btn(`שלח`, "do-fixpunch", "", "pri"); }
    if (t === "attadd") { const [emp, d] = a1.split("|"); title = `הוספת החתמה · ${en(emp)} · ${fd(d)}`; body = `<div class="g2">${field("סוג", `<select id="aa-dir" data-f="aa-dir"><option value="in">כניסה</option><option value="out" ${fv("aa-dir", "out") === "out" ? "selected" : ""}>יציאה</option></select>`, "aa-dir")}${field("שעה", `<input type="time" id="aa-t" data-f="aa-t" value="${fv("aa-t", "17:00")}">`, "aa-t")}</div>${field("סיבה (נשמרת ביומן)", inp("aa-r", fv("aa-r", "")), "aa-r")}`; foot = close + btn("הוסף", "do-attadd", a1, "pri"); }
    if (t === "accreq") { const ap = fv("ar-app", "priority"); title = `בקשת שינוי הרשאה`; body = field(`מערכת`, `<select id="ar-app" data-f="ar-app" data-live="1">${S.apps.map((a) => `<option value="${a.id}" ${a.id === ap ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select>`, "ar-app") + `<div class="g2">${field(`מודול`, `<select id="ar-mod" data-f="ar-mod">${APP(ap).modules.map((m) => `<option>${esc(m)}</option>`).join("")}</select>`, "ar-mod")}${field(`רמה`, `<select id="ar-lvl" data-f="ar-lvl"><option>צפייה</option><option selected>כתיבה</option></select>`, "ar-lvl")}</div>` + field(`למה?`, inp("ar-why", fv("ar-why", "")), "ar-why") + `<p class="sub">הבקשה תעבור למנהל שלך (${esc(en(E(S.me.personal).manager))}) לאישור בוואטסאפ.</p>`; foot = close + btn(`שלח בקשה`, "do-accreq", "", "pri"); }
    if (t === "confirm") { const [k, v] = [a1, a2]; const map = { lost: [`לסמן את הפריט כאבד?`, `הפריט יוצא מהמלאי ונרשם ביומן.`], alloff: [`לכבות את כל התאורה בקומה ${v}?`, `יציאות מוגנות (שרתים) לא יכובו.`], offboard: [`להתחיל תהליך עזיבה ל${en(v)}?`, `ייפתח ניתוק לכל ההרשאות, ובקשת החזרה לכל הציוד וההשאלות.`], undoimp: [`לבטל את ייבוא ${v}?`, `כל השורות שנוצרו יימחקו, וכל השורות שעודכנו יחזרו למצב הקודם.`], revokekey: [`לבטל את המפתח?`, `מערכת שמשתמשת בו תפסיק לעבוד מיד.`], reset: [`לאפס את נתוני ההדגמה?`, `כל מה ששיניתם יימחק ויחזרו נתוני הדוגמה.`] }[k] || [`לאשר?`, ""]; title = map[0]; body = `<p>${esc(map[1])}</p>`; foot = close + btn(`כן, לבצע`, "do-confirm", k + ":" + (v || ""), "pri"); }
    if (t === "template") { const tb = TABLES[a1]; title = `תבנית · ${tb.name}`; body = `<pre class="pre">${esc(tb.fields.map((f) => f[1]).join(","))}</pre><p class="sub">שורה ראשונה = כותרות. אפשר גם קובץ עם כותרות אחרות — ממפים בשלב הבא.</p>`; foot = btn(`סגור`, "close", "", "pri"); }
    if (t === "imerr") { const er = U.im.result.filter((x) => x.kind === "err"); title = `שורות שגויות (${er.length})`; body = `<pre class="pre" id="errtxt">${esc(U.im.headers.join(",") + ",שגיאה\n" + er.map((x) => x.raw.join(",") + "," + x.errs.join(" | ")).join("\n"))}</pre><p class="sub">העתיקו לאקסל, תקנו וייבאו שוב רק אותן.</p>`; foot = btn(`העתק`, "copyerr", "", "") + btn(`סגור`, "close", "", "pri"); }
    if (t === "tripclose") { const tr = S.trips.find((x) => x.id === a1); title = `סגירה ידנית · ${tr.plate}`; body = `<p>${esc(en(tr.emp))} נכנס/ה לרכב ב-${tWhen(tr.start.at)} ולא סימן/ה יציאה. סגירה ידנית משחררת את הרכב במלאי ונרשמת ביומן בשמך.</p>` + field(`איפה הרכב עכשיו`, `<select id="tc-place" data-f="tc-place">${S.places.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select>`, "tc-place") + field(`ק"מ (אם ידוע)`, `<input id="tc-km" data-f="tc-km" inputmode="numeric" value="${tr.start.km}">`, "tc-km"); foot = close + btn(`סגור נסיעה`, "do-tripclose", a1, "pri"); }
    if (t === "accident") {
      const plate = a1; const at = `${fv("ac-date", iso(TODAY))}T${fv("ac-time", hm())}`; const w = whoDrove(plate, at); const emp = fv("ac-emp", w.emp);
      title = `דיווח תאונה · ${plate}`; wide = true;
      body = `<div class="g3">${field("תאריך", `<input type="date" id="ac-date" data-f="ac-date" data-live="1" value="${esc(fv("ac-date", iso(TODAY)))}">`, "ac-date")}${field("שעה", `<input type="time" id="ac-time" data-f="ac-time" data-live="1" value="${esc(fv("ac-time", hm()))}">`, "ac-time")}${field("מקום", inp("ac-place", fv("ac-place", "")), "ac-place")}</div>
        ${field("מי נהג", `<select id="ac-emp" data-f="ac-emp">${empOpts(emp)}</select>`, "ac-emp")}<p class="sub">${esc(w.how)}</p>
        ${field("סיכום קצר", `<textarea id="ac-sum" data-f="ac-sum" rows="3" placeholder="מה קרה, איזה נזק">${esc(fv("ac-sum", ""))}</textarea>`, "ac-sum")}
        <div class="g3">${field("אחריות", `<select id="ac-fault" data-f="ac-fault">${["עובד", "צד ג'", "משותפת", "לא ידוע"].map((o) => `<option ${fv("ac-fault", "לא ידוע") === o ? "selected" : ""}>${o}</option>`).join("")}</select>`, "ac-fault")}<label class="chk"><input type="checkbox" id="ac-third" data-f="ac-third" ${fv("ac-third", false) ? "checked" : ""}> מעורב צד ג'</label><label class="chk"><input type="checkbox" id="ac-police" data-f="ac-police" ${fv("ac-police", false) ? "checked" : ""}> דוח משטרה</label></div>
        ${field("תמונות מהתאונה", `<input type="file" accept="image/*" multiple id="ac-files" data-a2="acfiles" aria-label="תמונות">`, "ac-files")}${(U.f.acPhotos || []).length ? `<div class="prow">${U.f.acPhotos.map((p) => `<span class="pth">${carPic(p)}</span>`).join("")}</div>` : `<button class="btn sm ghost" data-a="ac-sim-photo">צלם (הדמיה)</button>`}
        <div class="g3"><label class="chk"><input type="checkbox" id="ac-inj" data-f="ac-inj" ${fv("ac-inj", false) ? "checked" : ""}> יש נפגעים</label><label class="chk"><input type="checkbox" id="ac-claim" data-f="ac-claim" ${fv("ac-claim", false) ? "checked" : ""}> לפתוח תביעה בביטוח</label><label class="chk"><input type="checkbox" id="ac-fix" data-f="ac-fix" ${fv("ac-fix", true) ? "checked" : ""}> לפתוח קריאת תיקון</label></div>`;
      foot = close + btn("שמור בתיק הרכב", "do-accident", plate, "pri");
    }
    if (t === "svcplan") { const v = VE(a1); if (!U.planDraft || U.planDraft.plate !== v.plate) U.planDraft = { plate: v.plate, items: JSON.parse(JSON.stringify((v.plan && v.plan.items) || S.maint.items)) }; const def = fv("sp-def", !(v.plan && v.plan.items)); title = `תוכנית טיפולים · ${v.plate}`; wide = true; body = `<label class="chk"><input type="checkbox" id="sp-def" data-f="sp-def" data-live="1" ${def ? "checked" : ""}> ברירת המחדל של הצי (${planText(S.maint.items)})</label>` + (def ? "" : planRows(v.plate, U.planDraft.items)) + `<p class="sub">כל שורה היא טיפול חוזר לפי ק"מ — כמה שורות שצריך. חודשים לא חובה (ריק = רק לפי ק"מ). למשל: טיפול תקופתי כל 15,000, טיפול גדול כל 45,000, רצועת תזמון כל 90,000.</p>`; foot = close + btn("שמור", "do-svcplan", a1, "pri"); }
    if (t === "svcappt") { const v = VE(a1); const x = svc(v); title = `תור לטיפול ${x.nextKm.toLocaleString("he-IL")} · ${v.plate}`; body = `<p>מוקד לקביעת תור: <b class="mono">${esc(contractPhone(v))}</b></p>` + field("תאריך התור", `<input type="date" id="sa-date" data-f="sa-date" value="${esc(fv("sa-date", addDays(iso(TODAY), 3)))}">`, "sa-date") + field("מוסך", inp("sa-gar", fv("sa-gar", "")), "sa-gar"); foot = close + btn("שמור תור", "do-svcappt", a1, "pri"); }
    if (t === "finenew") { title = "דוח תנועה חדש"; wide = true; body = fineNewModal(a1); foot = close + btn("שמור ושלח לעובד", "do-fine", "", "pri"); }
    if (t === "fine") { const f = S.fines.find((x) => x.id === a1); title = `דוח תנועה ${f.id} · ${f.plate}`; wide = true; body = fineModal(f); foot = close; }
    if (t === "accedit") { const a = S.accidents.find((x) => x.id === a1); title = `השלמת פרטים · ${a.id} · ${a.plate}`; body = `<p class="sub">דווח ע"י ${esc(en(a.by))} · ${esc(a.source)} · ${(a.photos || []).length} תמונות/סרטונים</p>${field("איפה זה קרה", inp("ae-place", fv("ae-place", a.place === "לפי מיקום הטלפון" ? "" : a.place)), "ae-place")}${field("מה קרה", `<textarea id="ae-sum" data-f="ae-sum" rows="2">${esc(fv("ae-sum", a.summary))}</textarea>`, "ae-sum")}${field("אחריות", `<select id="ae-fault" data-f="ae-fault">${["לא ידוע", "עובד", "צד ג'", "משותפת"].map((k) => `<option ${k === fv("ae-fault", a.fault) ? "selected" : ""}>${k}</option>`).join("")}</select>`, "ae-fault")}<label class="chk"><input type="checkbox" id="ae-third" data-f="ae-third" ${fv("ae-third", a.third) ? "checked" : ""}> מעורב צד ג'</label><label class="chk"><input type="checkbox" id="ae-police" data-f="ae-police" ${fv("ae-police", a.police) ? "checked" : ""}> דוח משטרה</label>`; foot = close + btn("שמור", "do-accedit", a.id, "pri"); }
    if (t === "claimnew") { const pol = POL(a1); const fleet = pol.insured.some((i) => i.kind === "fleet"); const plate = fv("cl-veh", ""); title = `תביעה חדשה · ${pol.name}`; body = `<div class="g2">${fleet ? field("רכב", `<select id="cl-veh" data-f="cl-veh" data-live="1"><option value="">בחר/י רכב…</option>${vehOfPolicy(pol).map((v) => `<option value="${v.plate}" ${plate === v.plate ? "selected" : ""}>${v.plate} · ${esc(v.model)}</option>`).join("")}</select>`, "cl-veh") : ""}${field("תאריך האירוע", `<input type="date" id="cl-date" data-f="cl-date" value="${esc(fv("cl-date", iso(TODAY)))}">`, "cl-date")}</div>${field("מה קרה", inp("cl-title", fv("cl-title", ""), 'placeholder="למשל פגיעה בחניון"'), "cl-title")}${plate ? field("תאונה מתיק הרכב", `<select id="cl-acc" data-f="cl-acc"><option value="">— ללא —</option>${S.accidents.filter((a) => a.plate === plate).map((a) => `<option value="${a.id}" ${fv("cl-acc", "") === a.id ? "selected" : ""}>${a.id} · ${fd(a.at)} · ${esc(a.place)}</option>`).join("")}</select>`, "cl-acc") : ""}${field("סכום מוערך (₪)", inp("cl-amt", fv("cl-amt", ""), 'inputmode="numeric"'), "cl-amt")}<p class="sub">התביעה נשמרת בפוליסה ובתיק הרכב, והסוכן (${esc(pol.agent)}) מקבל הודעה עם התמונות מהתאונה.</p>`; foot = close + btn("פתח תביעה", "do-claim", a1, "pri"); }
    if (t === "vendorwait") { const tk = TK(a1); title = `ממתין לגורם חוץ · ${tk.id}`; body = `<p class="sub">מי הגורם החיצוני שמטפל עכשיו, ומתי הוא אמור להגיע. פותח/ת הקריאה מקבל/ת עדכון.</p>${field("גורם חוץ (ספק / קבלן)", `<select id="vw-n" data-f="vw-n">${S.vendors.map((v) => `<option ${fv("vw-n", (tk.vendor || {}).name || S.vendors[0]) === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>`, "vw-n")}${field("צפי הגעה / פתרון", `<input type="datetime-local" id="vw-eta" data-f="vw-eta" value="${esc(fv("vw-eta", ""))}">`, "vw-eta")}${field("הערה", inp("vw-note", fv("vw-note", "")), "vw-note")}`; foot = close + btn("שמור ועדכן את הפותח/ת", "do-vendorwait", a1, "pri"); }
    if (t === "tempcar") { const v = VE(a1); const pools = S.vehicles.filter((x) => x.pool && !openTrip(x.plate) && !x.tempFor); const repl = fv("tc-repl", pools[0] ? pools[0].plate : "other"); title = `רכב חלופי זמני · ${en(v.driver)} · ${v.plate}`; body = `<p class="sub">הרכב של ${esc(en(v.driver))} יוצא לתיקון או לטיפול. בוחרים רכב חלופי — המנויים עוברים אליו זמנית, ודוחות שיגיעו עליו בתקופה משויכים ל${esc(en(v.driver))}.</p><div class="g2">${field("סיבה", `<select id="tc-r" data-f="tc-r">${["תאונה", "טיפול", "תיקון", "אחר"].map((k) => `<option ${k === fv("tc-r", "תאונה") ? "selected" : ""}>${k}</option>`).join("")}</select>`, "tc-r")}${field("רכב חלופי", `<select id="tc-repl" data-a2="temp-repl">${pools.map((x) => `<option value="${x.plate}" ${repl === x.plate ? "selected" : ""}>${x.plate} · ${esc(x.model)} (מאגר)</option>`).join("")}<option value="other" ${repl === "other" ? "selected" : ""}>רכב חלופי מחברת הליסינג / השכרה</option></select>`, "tc-repl")}${repl === "other" ? field("מספר הרכב החלופי", inp("tc-plate", fv("tc-plate", ""), 'placeholder="למשל 55-123-45"'), "tc-plate") : ""}${field("עד (אם ידוע)", `<input type="date" id="tc-to" data-f="tc-to" value="${esc(fv("tc-to", ""))}">`, "tc-to")}</div>`; foot = close + btn("העבר לרכב החלופי", "do-temp", a1, "pri"); }
    if (t === "loandoc") { const l = S.loans.find((x) => x.id === a1); title = `אישור קבלת ציוד · ${l.id}`; wide = true; body = loanDoc(l); foot = btn("סגור", "close", "", "pri"); }
    if (t === "signed") { const d = S.toSign.find((x) => x.id === a1); title = d.text; wide = true; body = `<article class="doc">${docHeader(esc(d.text), `${d.id} · נחתם ${fd(d.signedAt)}`)}<p>אני מאשר/ת שקיבלתי את הפריט במצב תקין ואחזיר אותו עד המועד שנקבע.</p><div class="sigsg">${sigBox("חתימת העובד/ת", en(d.emp || S.me.personal), fd(d.signedAt), d.sigImg)}</div><footer><span>מסמך נעול · ${d.id}</span><span>הופק ע"י תפעול 360</span></footer></article>`; foot = btn("סגור", "close", "", "pri"); }
    if (t === "subcred") { const pv = a1; const c = S.subCreds[pv]; title = `התחברות ל${pv}`; body = `<p class="sub">חשבון החברה באזור האישי של ${esc(pv)}. בעזרתו המערכת פותחת ומעדכנת מנוי לכל רכב (מספר רכב ושם הנהג) בלי הקלדה.</p>${field("שם משתמש / ח.פ.", inp("sc-user", fv("sc-user", c.user)), "sc-user")}${field("סיסמה", `<input type="password" id="sc-pass" data-f="sc-pass" autocomplete="new-password" value="" placeholder="${c.set ? "•••••••• (שמורה)" : ""}">`, "sc-pass")}<p class="sub">🔒 הסיסמה נשמרת בכספת המוצפנת של המערכת ולא מוצגת שוב.</p>`; foot = close + btn("שמור ובדוק חיבור", "do-subcred", pv, "pri"); }
    if (t === "taxlog") { const plate = a1; const per = U.taxPer || "2026-11"; title = "יומן שימוש לרשות המיסים"; wide = true;
      body = `<div class="toolbar noprint"><select data-a2="tax-veh" aria-label="רכב">${S.vehicles.filter((v) => v.pool).map((v) => `<option value="${v.plate}" ${v.plate === plate ? "selected" : ""}>${v.plate} · ${esc(v.model)}</option>`).join("")}</select><div class="seg">${TAX_PERIODS.map(([k, l]) => `<button class="${per === k ? "on" : ""}" data-a="tax-per" data-v="${k}">${l}</button>`).join("")}</div></div>${taxDoc(plate, per)}`;
      foot = btn("סגור", "close", "", "ghost") + btn("הורד Excel", "tax-csv", plate, "") + btn("הדפס / PDF", "tax-print", "", "pri"); }
    if (t === "michpal") { const mm = michpalModal(); title = mm.title; wide = true; body = mm.body; foot = mm.foot; }
    if (t === "paymail") { const e = E(a1); title = `המייל שנשלח ל${e.name}`; wide = true; body = `<div class="mailprev"><div class="sub">אל: ${esc(e.name)} · נושא: טיוטת נוכחות ${PM.label} — לבדיקה ואישור</div><h3>שלום ${esc(e.name.split(" ")[0])},</h3><p>מצורפת טיוטת הנוכחות שלך ל${PM.label}: ${hhmm(empMonth(e.id, PM.from, PM.to).mins)} שעות, ${empMonth(e.id, PM.from, PM.to).vac} ימי חופשה, ${empMonth(e.id, PM.from, PM.to).sick} ימי מחלה.</p><p>נא לבדוק עד 3 בחודש. אפשר לתקן שעות או לסמן יום חופשה/מחלה — התיקון נשלח לחשבות השכר לאישור.</p>${btn("לבדיקת הדוח ←", "pay-asemp", e.id, "pri")}<p class="sub">הקישור אישי ובתוקף 14 יום.</p></div>`; foot = btn("סגור", "close", "", "ghost"); }
    if (t === "vgallery") { const v = VE(a1); title = `תמונות וסרטונים · ${v.plate} · ${v.model}`; wide = true; body = galleryModal(v); foot = btn("סגור", "close", "", "pri"); }
    if (t === "svcdone") { const v = VE(a1); const x = svc(v); title = `בוצע טיפול · ${v.plate}`; body = `<div class="g2">${field("תאריך", `<input type="date" id="sd-date" data-f="sd-date" value="${esc(fv("sd-date", iso(TODAY)))}">`, "sd-date")}${field("ק\"מ בטיפול", `<input id="sd-km" data-f="sd-km" inputmode="numeric" value="${esc(fv("sd-km", v.km))}">`, "sd-km")}${field("מוסך", inp("sd-gar", fv("sd-gar", "")), "sd-gar")}</div><fieldset class="fset"><legend>מה בוצע</legend>${x.items.map((e, i) => `<label class="chk"><input type="checkbox" id="sd-c${i}" data-f="sd-c${i}" ${fv("sd-c" + i, e === x || (e.st !== "ok" && x.st !== "ok")) ? "checked" : ""}> ${esc(e.name)} <span class="sub">(כל ${(+e.it.km).toLocaleString("he-IL")} ק"מ · הבא ${e.nextKm.toLocaleString("he-IL")})</span></label>`).join("")}<label class="chk"><input type="checkbox" id="sd-other" data-f="sd-other" ${fv("sd-other", false) ? "checked" : ""}> תיקון / אחר (לא משנה את התוכנית)</label></fieldset>` + field("חשבונית / דוח טיפול (תמונה)", `<input type="file" id="sd-file" accept="image/*" data-a2="atfile" aria-label="קובץ">`, "sd-file") + (U.f.atThumb ? `<img class="docimg sm" src="${U.f.atThumb}" alt="תצוגה מקדימה">` : "") + `<p class="sub">כל שורה שסומנה מתחילה לספור מחדש מהק"מ הזה.</p>`; foot = close + btn("שמור טיפול", "do-svcdone", a1, "pri"); }
    if (t === "countpick") { title = "ספירת מלאי"; body = field("איפה סופרים?", `<select id="cp-loc" data-f="cp-loc">${locOpts(fv("cp-loc", "L21"))}</select>`, "cp-loc") + `<p class="sub">בטלפון של איש השטח סורקים כל פריט במיקום. כאן מסמנים מה נמצא.</p>`; foot = close + btn("התחל ספירה", "count-go", "", "pri"); }
    if (t === "photo") { const pv = U.photoView; const ph = pv.list[pv.i]; title = pv.title; wide = true; body = `<div class="pview">${mediaThumb(ph, true)}</div><p class="sub">${ph.kind === "video" ? "🎥 סרטון · " : ""}${esc(ph.side || "")}${ph.at ? ` · צולם ${esc(ph.at)}` : ""}${ph.bot ? " · נשלח בבוט" : ""}${ph.img || VIDS[ph.vid] ? "" : " · להמחשה (הדמיה)"} · ${pv.i + 1}/${pv.list.length}</p>`; foot = btn("הקודמת", "photo-nav", "-1", "ghost") + btn("הבאה", "photo-nav", "1", "") + btn("סגור", "close", "", "pri"); }
    if (t === "kmbank") { const c = S.contracts.find((x) => x.id === a1); const k = contractCalc(c); const need = Math.ceil(k.excess / 1000) * 1000; title = `בנק ק"מ · ${c.vendor}`; body = `<p>צפי חריגה: <b>${Math.round(k.excess).toLocaleString("he-IL")} ק"מ</b> מעבר לסבולת. בנק שמכסה אותה מבטל את חיוב החריגה בתעריף ${c.rate} ₪.</p>` + field(`ק"מ להוספה`, `<input id="kb-km" data-f="kb-km" inputmode="numeric" value="${esc(fv("kb-km", need || 5000))}">`, "kb-km") + field(`מחיר הבנק (₪, לפי הצעת ${c.vendor})`, `<input id="kb-cost" data-f="kb-cost" inputmode="numeric" value="${esc(fv("kb-cost", Math.round((need || 5000) * c.rate * 0.7)))}">`, "kb-cost") + `<p class="sub">ייווצר גם משימה לתפעול לשלוח את ההזמנה לחברת הליסינג.</p>`; foot = close + btn("הוסף בנק", "do-kmbank", a1, "pri"); }
    if (t === "newgroup") { title = `קבוצה חדשה`; body = field(`שם`, inp("g-name", fv("g-name", "")), "g-name") + field(`היקף`, `<select id="g-scope" data-f="g-scope"><option>כל האתרים</option><option>משרד ראשי</option><option>מחסן לוגיסטי</option></select>`, "g-scope"); foot = close + btn(`צור`, "do-group", "", "pri"); }
    return `<div class="overlay" data-a="close-ov"><div class="dialog${wide ? " wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="dh"><h2>${nwPlate(esc(title))}</h2>${btn("✕", "close", "", "ghost icon", 'aria-label="סגור"')}</div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ""}</div></div>`;
  }
  function wrapModal(title, body, foot, wide) { return `<div class="overlay" data-a="close-ov"><div class="dialog${wide ? " wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="dh"><h2>${nwPlate(esc(title))}</h2>${btn("✕", "close", "", "ghost icon", 'aria-label="סגור"')}</div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ""}</div></div>`; }
  function newReqModal() {
    const n = U.nr; const steps = [`עובד וסוג`, `הרשאות`, `נימוק וחתימה`];
    let body = stepper(steps, n.step);
    if (n.step === 0) body += field(`עובד`, `<select id="nr-emp" data-a2="nr-emp">${empOpts(n.emp)}</select>`, "nr-emp") + `<div class="seg">${[`חדשה`, `שינוי`, `ניתוק`].map((k) => `<button class="${n.type === k ? "on" : ""}" data-a="nr-type" data-v="${k}">${k}</button>`).join("")}</div>` + field(`תאריך תחילה`, `<input type="date" id="nr-start" data-a2="nr-start" value="${n.start}">`, "nr-start");
    if (n.step === 1) {
      if (n.type === `ניתוק`) body += `<p class="sub">ההרשאות הפעילות של ${esc(en(n.emp))}. סמנו מה לנתק.</p>` + S.grants.filter((g) => g.emp === n.emp).map((g, i) => `<label class="chk row"><input type="checkbox" id="rv-${i}" data-a="nr-rv" data-v="${g.app}|${g.mod}|${g.level}" ${n.lines.some((l) => l[0] === g.app && l[1] === g.mod) ? "checked" : ""}> ${esc(APP(g.app).name)} › ${esc(g.mod)} · ${esc(g.level)}</label>`).join("");
      else body += field(`חבילה לפי תפקיד`, `<select id="nr-pkg" data-a2="nr-pkg"><option value="">ללא — בחירה ידנית</option>${S.packages.map((p) => `<option value="${p.id}" ${n.pkg === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>`, "nr-pkg") +
        n.lines.map((l, i) => `<div class="row"><div class="grow">${esc(APP(l[0]).name)} › ${esc(l[1])}</div><span class="lv ${l[2] === "כתיבה" ? "w" : l[2] === "מנהל" ? "m" : "r"}">${esc(l[2])}</span><button class="x" data-a="nr-del" data-v="${i}" aria-label="הסר">✕</button></div>`).join("") +
        `<div class="addline"><select id="nr-a" data-f="nr-a" data-live="1" aria-label="מערכת">${S.apps.map((a) => `<option value="${a.id}" ${fv("nr-a", "priority") === a.id ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select><select id="nr-m" data-f="nr-m" aria-label="מודול">${APP(fv("nr-a", "priority")).modules.map((m) => `<option>${esc(m)}</option>`).join("")}</select><select id="nr-l" data-f="nr-l" aria-label="רמה"><option>צפייה</option><option selected>כתיבה</option><option>מנהל</option></select>${btn(`+ הוסף`, "nr-add", "", "sm")}</div>`;
    }
    if (n.step === 2) {
      const mgr = E(n.emp).manager; const owners = [...new Set(n.lines.map((l) => en(APP(l[0]).owner)))];
      body += field(`נימוק`, `<textarea id="nr-why" data-a2="nr-why" rows="2">${esc(n.reason)}</textarea>`, "nr-why") + `<div class="callout"><b>מסלול האישור</b><p>מנהל: ${esc(mgr ? en(mgr) : "—")} (בוואטסאפ) ← מנהל מערכות מידע: ${esc(en(S.itManager))} (בוואטסאפ) ← פתיחה אוטומטית / מבצעים: ${esc([...new Set(n.lines.map((l) => APP(l[0]).executor))].join(", "))}</p></div>` + sig("sig-nr", `חתימת המבקש/ת (${en(ME())})`);
    }
    const foot = (n.step > 0 ? btn(`חזרה`, "nr-step", n.step - 1, "ghost") : btn(`ביטול`, "close", "", "ghost")) + (n.step < 2 ? btn(`המשך`, "nr-step", n.step + 1, "pri") : btn(`חתום ושלח`, "nr-submit", "", "pri"));
    return wrapModal(`בקשת הרשאות חדשה`, body, foot, true);
  }
  function camWizard() {
    const w = U.cw; const steps = [`סוג מכשיר`, `כתובת והתחברות`, `ערוצים`, `קבוצה והרשאה`];
    let body = stepper(steps, w.step);
    if (w.step === 0) body += `<div class="opts">${["Hikvision", "Dahua", "Uniview", "ONVIF כללי", "כתובת RTSP"].map((o) => `<button class="opt${w.brand === o ? " on" : ""}" data-a="cw-brand" data-v="${o}">${o}</button>`).join("")}</div>`;
    if (w.step === 1) body += field(`שער`, `<select id="cw-gw" data-f="cw-gw"><option>שער משרד ראשי</option><option>שער מחסן</option></select>`, "cw-gw") + field(`כתובת ברשת`, inp("cw-ip", fv("cw-ip", "192.168.10.41"), 'inputmode="decimal"'), "cw-ip") + `<div class="g2">${field(`משתמש`, inp("cw-user", fv("cw-user", "viewer")), "cw-user")}${field(`סיסמה (נשמרת בשער בלבד)`, `<input id="cw-pass" type="password" data-f="cw-pass" value="${esc(fv("cw-pass", ""))}">`, "cw-pass")}</div>` + (w.testing ? `<div class="loading"><span class="spin"></span> מתחבר דרך השער…</div>` : w.err ? `<div class="callout bad"><b>החיבור נכשל</b><p>${esc(w.err)}</p></div>` : w.found ? `<div class="callout ok"><b>מחובר · נמצאו ${w.found} ערוצים</b></div>` : "");
    if (w.step === 2) body += `<div class="cams sm">${w.chans.map((c, i) => `<div class="chw"><div class="cam" style="--h:${c.hue}"><span class="scene"></span><span class="ts"></span></div><label class="chk"><input type="checkbox" id="cwc${i}" data-a="cw-inc" data-v="${i}" ${c.inc ? "checked" : ""}> לכלול</label><input id="cwn${i}" data-a2="cw-name" data-v="${i}" value="${esc(c.name)}" aria-label="שם ערוץ ${i + 1}"></div>`).join("")}</div>`;
    if (w.step === 3) body += field(`קבוצת מצלמות`, `<select id="cw-grp" data-f="cw-grp">${S.camGroups.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join("")}<option value="new">+ קבוצה חדשה</option></select>`, "cw-grp") + field(`שם לקבוצה חדשה (אם נבחר)`, inp("cw-gname", fv("cw-gname", `חצר`)), "cw-gname") + `<p class="sub">מי רואה: לפי ההרשאות של הקבוצה (לשונית "קבוצות והרשאות").</p>`;
    const foot = (w.step > 0 ? btn(`חזרה`, "cw-step", w.step - 1, "ghost") : btn(`ביטול`, "close", "", "ghost")) + (w.step === 1 && !w.found ? btn(`בדוק חיבור`, "cw-test", "", "pri", w.testing ? "disabled" : "") : w.step < 3 ? btn(`המשך`, "cw-step", w.step + 1, "pri", w.step === 0 && !w.brand ? "disabled" : "") : btn(`סיום — הוסף לקיר`, "cw-done", "", "pri"));
    return wrapModal(`חיבור מצלמה / מקליט`, body, foot, true);
  }
  /* ---------- phones ---------- */
  function phone(title, sub, body, nav, extraCls) { return `<div class="phone ${extraCls || ""}"><div class="ph-top"><span class="sub">${sub}</span><b>${title}</b></div><div class="ph-body" id="phb">${body}</div>${nav ? `<nav class="ph-nav">${nav}</nav>` : ""}</div>`; }
  function pnav(list, cur, a) { return list.map(([k, l, n]) => `<button class="${k === cur ? "on" : ""}" data-a="${a}" data-v="${k}" ${k === cur ? 'aria-current="page"' : ""}>${l}${n ? `<i>${n}</i>` : ""}</button>`).join(""); }

  function personalNav(me) { return pnav([["home", `בית`], ["att", `נוכחות`], ["req", `בקשות`], ...(FIELD_USERS.includes(me) ? [["field", `שטח`]] : []), ...(mySites(me).length ? [["cams", `מצלמות`]] : []), ["mine", `שלי`]], U.pTab, "ptab"); }
  function fieldApp() {
    const me = S.me.field; let title = "", sub = `מצב תפעול · ${en(me)}`, body = "";
    const inOne = U.mode === "personal";
    const nav = inOne ? personalNav(me) : pnav([["scan", `סריקה`], ["loans", `השאלות`, S.loans.filter(overdue).length], ["veh", `רכבים`], ["queue", `קריאות`, S.tickets.filter((t) => t.status !== "done" && (t.assignee === me || t.team === `תפעול`)).length], ["more", `עוד`]], U.fTab, "ftab");
    if (U.fFlow === "checkout") { title = `הוצאת כלים`; body = fCheckout(); }
    else if (U.fFlow === "return") { title = `החזרה`; body = fReturn(); }
    else if (U.fFlow === "ho") { title = `${U.ho.dir} רכב · ${U.ho.plate}`; body = fHandover(); }
    else if (U.fFlow === "intake") { title = `קליטת פריט`; body = fIntake(); }
    else if (U.fFlow === "ticket") { const t = TK(U.fTicket); title = t.id; body = fTicket(t); }
    else if (U.fTab === "scan") { title = `סריקה`; body = fScan(); }
    else if (U.fTab === "loans") { title = `השאלות פתוחות`; body = openLoans().map((l) => `<div class="tile ${overdue(l) ? "bad" : ""}"><div class="row"><div class="grow"><b>${esc(en(l.emp))}</b><div class="sub">${l.id} · עד ${fd(l.due)}</div></div>${l.returnClaim ? chip(`העובד דיווח: הוחזר`, "info") : overdue(l) ? chip(`באיחור`, "bad") : daysChip(days(l.due))}</div>${l.items.filter((i) => !l.returned.includes(i)).map((i) => `<div class="row"><div class="grow">${esc(AS(i).name)} <span class="mono sub">${i}</span></div>${btn(`החזר`, "f-return", l.id + ":" + i, "sm")}</div>`).join("")}${btn(`שלח תזכורת בוואטסאפ`, "remind", l.id, "sm ghost")}</div>`).join("") || empty(`אין השאלות פתוחות.`); }
    else if (U.fTab === "veh") { title = `רכבים`; body = `${tripPanel(me)}<h3>מתוכנן היום</h3>${S.vehicles.filter((v) => v.plannedTo).map((v) => `<div class="tile"><b>${v.plannedAt} · מסירה ל${esc(en(v.plannedTo))}</b><span class="sub">${esc(v.model)} · ${v.plate}</span>${btn(`התחל מסירה`, "start-ho", v.plate, "pri")}</div>`).join("") || empty(`אין מסירות מתוכננות.`)}<h3>רכבי מאגר</h3>${S.vehicles.filter((v) => v.pool).map((v) => `<div class="tile"><b>${v.plate} · ${esc(v.model)}</b>${poolState(v)}</div>`).join("")}<h3>רכבים צמודים</h3>${S.vehicles.filter((v) => !v.pool).map((v) => `<div class="tile"><div class="row"><div class="grow"><b>${v.plate}</b><div class="sub">${esc(v.model)} · ${v.driver ? esc(en(v.driver)) : `מאגר`}</div></div>${btn(v.driver ? `החזרה` : `מסירה`, "start-ho", v.plate, "sm")}</div></div>`).join("")}`; }
    else if (U.fTab === "queue") { title = `הקריאות שלי`; const list = S.tickets.filter((t) => t.status !== "done" && (t.assignee === me || t.team === `תפעול`)).sort((a, b) => dt(a.due) - dt(b.due)); body = list.map((t) => `<button class="tile click ${breached(t) ? "bad" : ""}" data-a="f-ticket" data-v="${t.id}"><div class="row"><div class="grow"><b>${esc(t.title)}</b><div class="sub">${t.id} · ${esc(locShort(t.loc))}</div></div>${breached(t) ? chip(slaText(t), "bad") : chip(slaText(t), "mute")}</div></button>`).join("") || empty(`אין קריאות פתוחות לצוות.`); }
    else { title = `עוד`; body = `<h3>מתגי תאורה</h3>${S.zones.filter((z) => !z.protected).map((z) => `<div class="tile"><div class="row"><div class="grow"><b>${esc(z.name)}</b><div class="sub">קומה ${z.floor}</div></div><button class="swb${z.on ? " on" : ""}" data-a="zone" data-v="${z.id}" role="switch" aria-checked="${z.on}" aria-label="${esc(z.name)}"><i></i></button></div></div>`).join("")}<h3>מצלמות (מחסן)</h3><div class="cams sm">${S.cams.filter((c) => c.group === "cg2").map((c) => camTile(c)).join("")}</div>`; }
    const ftabs = inOne && !U.fFlow ? `<div class="seg wrap ftabs" role="tablist" aria-label="מודול שטח">${[["scan", "סריקה"], ["loans", "השאלות"], ["veh", "רכבים"], ["queue", "קריאות"], ["more", "עוד"]].map(([k, l]) => `<button class="${U.fTab === k ? "on" : ""}" data-a="ftab" data-v="${k}">${l}</button>`).join("")}</div>` : "";
    return phone(title, inOne ? `מודול שטח · ${en(me)}` : sub, ftabs + body, nav);
  }
  function fScan() {
    const res = U.scanned ? scanResult(U.scanned) : "";
    return `<div class="vf"><span class="beam"></span><span class="vfh">כוונו למדבקה</span></div>
      <div class="sub">סריקה לדוגמה (במכשיר אמיתי: מצלמה או סורק בלוטות'):</div>
      <div class="chips wrap">${["DW-0415", "KT-007", "LS-0021", "DW-0412", "PJ-0004", "AC-0015", "98-765-43", "L122"].map((c) => `<button class="chipbtn" data-a="scan" data-v="${c}">${c}</button>`).join("")}</div>
      <div class="acts">${btn(`+ קליטת פריט והדפסת מדבקה`, "f-intake", "", "pri")}${btn(`סרוק חשבונית / רישיון רכב`, "scan-open", "", "")}</div>
      <div class="row"><input id="fcode" data-f="fcode" placeholder="או הקלידו קוד" value="${esc(fv("fcode", ""))}" aria-label="קוד">${btn(`חפש`, "scan-typed", "", "pri sm")}</div>
      ${U.cart.items.length ? `<button class="tile click hl" data-a="f-checkout"><b>סל הוצאה · ${U.cart.items.length} פריטים</b><span class="sub">${U.cart.items.map((i) => AS(i).name).join(", ")}</span><span class="sub">המשך לחתימה ←</span></button>` : ""}${res}`;
  }
  function scanResult(code) {
    const a = AS(code);
    if (a) {
      const loan = loanOf(a.id);
      return `<div class="tile"><div class="row"><div class="grow"><b>${esc(a.name)}</b><div class="sub mono">${a.id} · ${esc(locShort(a.loc))}</div></div>${a.status === "stock" && a.loanable ? chip(`זמין`, "ok") : ast(a)}</div>${a.holder ? `<div class="sub">אצל ${esc(en(a.holder))}${loan ? ` · עד ${fd(loan.due)}` : ""}</div>` : ""}
        <div class="acts col">${a.loanable && a.status === "stock" ? (U.cart.items.includes(a.id) ? chip(`בסל ההוצאה`, "info") : btn(`הוסף להוצאה`, "cart-add", a.id, "pri")) : ""}${loan ? btn(`החזרה`, "f-return", loan.id + ":" + a.id, "pri") : ""}${a.status === "repair" ? chip(`בתיקון — לא להשאלה`, "bad") : ""}${btn(`פתח קריאה על הפריט`, "f-newticket", a.id, "")}${btn(`🖨️ הדפס מדבקה מחדש`, "lp-again", a.id, "ghost")}${btn(`העבר למיקום שלי (${locShort("L21")})`, "f-move", a.id, "ghost")}</div></div>`;
    }
    const v = VE(code);
    if (v && v.pool) return `<div class="tile"><b>${v.plate} · ${esc(v.model)}</b><span class="sub">רכב מאגר</span>${poolState(v)}${openTrip(v.plate) ? "" : btn(`נכנסתי לרכב`, "trip-start-plate", S.me.field + "|" + v.plate, "pri")}</div>`;
    if (v) return `<div class="tile"><b>${v.plate} · ${esc(v.model)}</b><span class="sub">${v.driver ? `נהג: ${esc(en(v.driver))}` : `במאגר`} · ${v.km.toLocaleString("he-IL")} ק"מ</span>${btn(v.driver ? `התחל החזרה` : `התחל מסירה`, "start-ho", v.plate, "pri")}</div>`;
    const l = LOC(code);
    if (l) { const here = S.assets.filter((x) => descendants(l.id).includes(x.loc)); return `<div class="tile"><b>${esc(locPath(l.id))}</b><span class="sub">${here.length} פריטים רשומים כאן</span>${here.map((x) => `<div class="row"><div class="grow">${esc(x.name)}</div><span class="mono sub">${x.id}</span></div>`).join("")}${btn(`פתח קריאה על החדר`, "f-newticket", "@" + l.id, "")}</div>`; }
    return `<div class="tile bad"><b>הקוד ${esc(code)} לא נמצא</b><span class="sub">בדקו את המדבקה או הקלידו שוב.</span></div>`;
  }
  function fCheckout() {
    const c = U.cart;
    return `${field(`מקבל/ת`, `<select id="co-emp" data-a2="co-emp">${empOpts(c.emp)}</select>`, "co-emp")}
      ${c.items.map((i) => `<div class="tile"><div class="row"><div class="grow"><b>${esc(AS(i).name)}</b><div class="sub mono">${i}</div></div><button class="x" data-a="cart-del" data-v="${i}" aria-label="הסר">✕</button></div></div>`).join("")}
      ${btn(`+ סרוק עוד`, "f-scanmore", "", "ghost")}
      ${field(`להחזיר עד`, `<input type="date" id="co-due" data-f="co-due" value="${fv("co-due", addDays(iso(TODAY), 7))}">`, "co-due")}
      ${sig("sig-co", `חתימת המקבל/ת`)}
      <div class="acts col">${btn(`חתימה ושחרור (${c.items.length})`, "f-co-done", "", "pri big")}${btn(`ביטול`, "f-cancel", "", "ghost")}</div>`;
  }
  function fReturn() {
    const r = U.ret; const a = AS(r.item); const l = S.loans.find((x) => x.id === r.loan);
    return `<div class="tile"><b>${esc(a.name)}</b><span class="sub mono">${a.id} · ${l.id} · ${esc(en(l.emp))}</span><span class="sub">הוצא ${fd(l.out)} · היה צריך לחזור ${fd(l.due)}</span></div>
      <div class="sub">מצב הכלי:</div><div class="seg full">${[["ok", `תקין`], ["bad", `פגום`], ["miss", `חסר רכיב`]].map(([k, t]) => `<button class="${r.cond === k ? "on" : ""}" data-a="ret-cond" data-v="${k}">${t}</button>`).join("")}</div>
      ${r.cond !== "ok" ? field(`מה הבעיה?`, `<input id="ret-note" data-f="ret-note" value="${esc(fv("ret-note", ""))}" placeholder="למשל: הסוללה לא נטענת">`, "ret-note") + `<p class="sub">תיפתח קריאת Fix לתיקון, והכלי יסומן "בתיקון".</p>` : ""}
      <div class="acts col">${btn(`אשר החזרה`, "f-ret-done", "", "pri big")}${btn(`ביטול`, "f-cancel", "", "ghost")}</div>`;
  }
  function fHandover() {
    const h = U.ho; const v = VE(h.plate); const prev = v.handovers[0];
    const steps = [`נהג`, `מצב`, `תמונות`, `חתימות`];
    let body = stepper(steps, h.step);
    if (h.step === 0) body += `<div class="tile"><b>${esc(v.model)}</b><span class="sub">${v.plate} · ${esc(v.owner)} · ${v.km.toLocaleString("he-IL")} ק"מ</span></div><div class="seg full">${[`מסירה`, `החזרה`].map((d) => `<button class="${h.dir === d ? "on" : ""}" data-a="ho-dir" data-v="${d}">${d}</button>`).join("")}</div>${field(h.dir === `מסירה` ? `מקבל/ת` : `מחזיר/ה`, `<select id="ho-emp" data-a2="ho-emp">${empOpts(h.emp)}</select>`, "ho-emp")}`;
    if (h.step === 1) body += `<div class="sub">סוג נזק לסימון:</div><div class="seg full">${[`שריטה`, `מכה`, `סדק`].map((k) => `<button class="${h.kind === k ? "on" : ""}" data-a="ho-kind" data-v="${k}">${k}</button>`).join("")}</div>
      <div class="carbox">${car(h.marks, prev ? prev.marks : [], true)}</div><p class="sub">לחצו על מקום הנזק. אפור = קיים מה${prev ? prev.dir + " ב-" + fd(prev.at) : "מסירה הקודמת"}, אדום = חדש.</p>
      ${h.marks.map((m, i) => `<div class="row"><span class="dot new">${(prev ? prev.marks.length : 0) + i + 1}</span><div class="grow">${esc(m.kind)}</div><button class="x" data-a="ho-del" data-v="${i}" aria-label="הסר">✕</button></div>`).join("")}
      ${field(`ק"מ`, `<input id="ho-km" data-f="ho-km" inputmode="numeric" value="${esc(fv("ho-km", v.km))}">`, "ho-km")}
      <div class="sub">דלק</div><div class="fuel">${Array.from({ length: 8 }, (_, i) => `<button class="${i < h.fuel ? "f" : ""}" data-a="ho-fuel" data-v="${i + 1}" aria-label="דלק ${i + 1} מתוך 8"></button>`).join("")}</div>
      <div class="chips wrap">${[`מסמכי רכב`, `גלגל רזרבי`, `ערכת חירום`, `מטען`, `תג חניה`].map((c) => `<button class="chipbtn${h.checks.includes(c) ? " on" : ""}" data-a="ho-check" data-v="${c}" aria-pressed="${h.checks.includes(c)}">${h.checks.includes(c) ? "✓ " : ""}${c}</button>`).join("")}</div>`;
    if (h.step === 2) body += `<div class="photos">${[`חזית`, `אחור`, `צד ימין`, `צד שמאל`].map((p) => `<button class="photo${h.photos[p] ? " on" : ""}" data-a="ho-photo" data-v="${p}">${h.photos[p] ? `<span>✓ ${p}</span><small>${h.photos[p]}</small>` : `<span>צלם ${p}</span>`}</button>`).join("")}</div><div class="photos">${(h.extra || []).map((p, i) => `<button class="photo on" data-a="ho-xdel" data-v="${i}" aria-label="הסר">${p.kind === "video" ? "🎥" : "📷"} <span>${esc(p.side)}</span><small>✕ הסר</small></button>`).join("")}<label class="photo filebtn">＋ תמונה / סרטון נוסף<input type="file" accept="image/*,video/*" capture="environment" id="ho-xfile" data-a2="hoxfile"></label>${btn("🎥 סרטון סביב הרכב (הדגמה)", "ho-xvid", "", "photo")}</div><p class="sub">חובה 4 תמונות. מומלץ סרטון הקפה של הרכב. הכל נשמר בתיק הרכב. בהדגמה: לחיצה = צילום.</p>`;
    if (h.step === 3) body += `<div class="tile"><b>סיכום</b><span class="sub">${h.dir} ל${esc(en(h.emp))} · ${esc(fv("ho-km", v.km))} ק"מ · דלק ${h.fuel}/8 · ${h.marks.length} נזקים חדשים</span></div>${sig("sig-ho1", `חתימת המוסר/ת (${en(S.me.field)})`)}${sig("sig-ho2", `חתימת ${h.dir === `מסירה` ? `המקבל/ת` : `המחזיר/ה`} (${en(h.emp)})`)}`;
    const nextOk = h.step === 0 ? !!h.emp : h.step === 2 ? Object.keys(h.photos).length === 4 : true;
    body += `<div class="acts col">${h.step < 3 ? btn(`המשך`, "ho-step", h.step + 1, "pri big", nextOk ? "" : "disabled") : btn(`סיים ${h.dir} ושלח PDF`, "ho-done", "", "pri big")}${h.step > 0 ? btn(`חזרה`, "ho-step", h.step - 1, "ghost") : btn(`ביטול`, "f-cancel", "", "ghost")}</div>`;
    return body;
  }
  function fTicket(t) {
    return `<div class="tile"><b>${esc(t.title)}</b><span class="sub">${esc(locPath(t.loc))}</span><span class="sub">נפתחה ע"י ${esc(en(t.by))} · ${slaText(t)}</span><div class="chips">${tst(t)}${chip(t.cat, "info")}</div></div>
      <ol class="tl">${t.events.map((e) => `<li><span class="mono sub">${e.at}</span> ${esc(e.text)}</li>`).join("")}</ol>
      ${t.status !== "done" ? `${t.status === "new" ? btn(`התחל טיפול`, "f-tk-start", t.id, "pri") : ""}${field(`הערת סגירה`, `<input id="ftn" data-f="ftn" value="${esc(fv("ftn", ""))}" placeholder="מה נעשה?">`, "ftn")}<div class="acts col">${btn(`סגור קריאה`, "f-tk-close", t.id, "ok big")}${btn(`חזרה`, "f-cancel", "", "ghost")}</div>` : btn(`חזרה`, "f-cancel", "", "ghost")}`;
  }

  function personalApp() {
    const me = S.me.personal; const e = E(me); let title = "", body = "";
    const myT = S.tickets.filter((t) => t.by === me);
    const nav = personalNav(me);
    if (U.pTab === "field" && FIELD_USERS.includes(me)) { S.me.field = me; return fieldApp(); }
    if (U.pTab === "cams" && mySites(me).length) { return phone("מצלמות", `${mySites(me).map((g) => g.name).join(" · ")}`, `<p class="sub">רק האתרים שהותר לך לראות. כל צפייה נרשמת.</p>${camSitesView(me)}`, nav); }
    if (U.pTab === "power" && canCtl(me)) { return phone("תאורה ומיזוג", "שליטה", `${S.zones.filter((z) => !z.protected).map((z) => `<div class="tile"><div class="row"><div class="grow"><b>💡 ${esc(z.name)}</b></div><button class="swb${z.on ? " on" : ""}" data-a="zone" data-v="${z.id}" role="switch" aria-checked="${z.on}" aria-label="${esc(z.name)}"><i></i></button></div></div>`).join("")}${S.acs.map((a) => `<div class="tile"><div class="row"><div class="grow"><b>❄️ ${esc(a.name)}</b><div class="sub">${a.on ? `${a.mode} ${a.set}°` : "כבוי"}</div></div><button class="swb${a.on ? " on" : ""}" data-a="ac-toggle" data-v="${a.id}" role="switch" aria-checked="${a.on}" aria-label="${esc(a.name)}"><i></i></button></div></div>`).join("")}`, nav); }
    if (U.pFlow === "attrev") { title = `דוח הנוכחות שלי`; body = `<button class="back" data-a="p-back"><span class="barrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span><span>חזרה</span></button>` + empReview(me); }
    else if (U.pFlow === "nt") { title = `קריאת שירות`; body = pNewTicket(); }
    else if (U.pFlow === "tk") { const t = TK(U.pTicket); title = t.id; body = `<div class="tile"><b>${esc(t.title)}</b><span class="sub">${esc(locPath(t.loc))} · ${esc(t.team)}</span><div class="chips">${tst(t)}</div></div><ol class="tl">${t.events.map((x) => `<li><span class="mono sub">${x.at}</span> ${esc(x.text)}</li>`).join("")}</ol>${t.status === "done" && !t.survey ? `<div class="tile"><b>איך היה הטיפול?</b><div class="bar">${btn("👍", "survey", t.id + ":up", "big")}${btn("👎", "survey", t.id + ":down", "big")}</div></div>` : ""}${btn(`חזרה`, "p-back", "", "ghost")}`; }
    else if (U.pTab === "home") {
      const pin = (S.att[me] = S.att[me] || {})[iso(TODAY)] || []; const inNow = pin.length && pin[pin.length - 1].d === "in";
      title = `בוקר טוב, ${e.name.split(" ")[0]}`;
      body = `<div class="tile"><div class="row"><div class="grow"><b>${inNow ? `במשמרת מ-${pin[pin.length - 1].t}` : pin.length ? `יצאת ב-${pin[pin.length - 1].t}` : `לא החתמת היום`}</b><div class="sub">${U.punching ? `<span class="spin"></span> מאתר מיקום…` : pin.length ? `<span class="pchs">${punchChips(me, iso(TODAY))}</span>` : "📍 החתמה מהטלפון — עם מיקום (חובה)"}</div></div></div>${btn(inNow ? `יציאה ${hm()}` : `כניסה ${hm()}`, "punch", "", inNow ? "big" : "ok big")}</div>${teamTile(me)}
        ${["נשלח לעובד", "העובד ביקש תיקונים"].includes(((S.monthRep || {})[me] || {}).st) ? `<div class="tile hl"><span class="sub">📧 נשלח אליך גם במייל</span><b>טיוטת נוכחות ${PM.label} מחכה לבדיקה שלך</b><div class="acts col">${btn("לבדיקת הדוח", "pay-asemp", me, "pri")}</div></div>` : ""}
        ${myCarTile(me)}
        ${svcTile(me)}
        ${odoCard(me)}
        ${tripPanel(me)}
        ${S.vehicles.some((x) => x.driver === me) || myTrip(me) ? btn("דיווח תאונה", "p-accident", "", "ghost") : ""}
        ${btn(`+ קריאת שירות`, "p-nt", "", "big")}
        <div class="tile"><span class="sub">הקריאות שלי</span>${myT.slice(0, 4).map((t) => `<button class="row click" data-a="p-tk" data-v="${t.id}"><div class="grow">${esc(t.title)}<div class="sub">${t.id}</div></div>${tst(t)}</button>`).join("") || `<span class="sub">אין קריאות.</span>`}</div>
        <div class="tile"><span class="sub">לחתימה</span>${S.toSign.filter((d) => !d.signed).map((d) => `<div class="row"><div class="grow">${esc(d.text)}</div>${btn(`חתום`, "modal", "sign:" + d.id, "sm pri")}</div>`).join("") || `<span class="sub">אין מסמכים לחתימה.</span>`}</div>
        <div class="tile"><span class="sub">אצלי</span>${S.assets.filter((a) => a.holder === me).map((a) => `<div class="row"><div class="grow">${esc(a.name)}</div>${a.status === "loan" ? daysChip(days(loanOf(a.id) ? loanOf(a.id).due : iso(TODAY))) : ""}</div>`).join("")}</div>`;
    } else if (U.pTab === "att") {
      title = `נוכחות`;
      body = `${myAttTab(me)}${btn(`בקשת תיקון`, "modal", "fixpunch", "")}${((S.attOk || {})[me] ? `<p class="sub">✓ אישרת את דוח נובמבר · ${esc(S.attOk[me])}</p>` : btn(`אישרתי את דוח נובמבר`, "att-ok", me, "ghost", attPairs(me, "2026-11-01", iso(TODAY)).issues.some((x) => x.block) ? 'disabled title="יש חריגות פתוחות — בקשו תיקון קודם"' : ""))}`;
    } else if (U.pTab === "req") {
      title = `בקשות`;
      body = `<div class="acts col">${btn(`חופשה`, "modal", "leave", "")}${btn(`שינוי הרשאה במערכת`, "modal", "accreq", "")}${btn(`ציוד חדש`, "p-equip", "", "")}</div><h3>הבקשות שלי</h3>${S.leaves.filter((l) => l.emp === me).map((l) => `<div class="tile"><div class="row"><div class="grow">${esc(leaveText(l))}<div class="sub">${l.id}${l.by ? ` · ${esc(en(l.by))} · ${esc(l.at)}` : ` · נשלח ל${esc(en(E(me).manager || "e1"))} בוואטסאפ`}</div></div>${chip(l.status, LV_ST[l.status])}</div></div>`).join("")}${S.myRequests.map((r) => `<div class="tile"><div class="row"><div class="grow">${esc(r.text)}<div class="sub">${r.id}</div></div>${(() => { const q = S.requests.find((x) => x.id === r.id); const st2 = q ? REQ_ST[q.stage] || q.stage : r.status; return chip(st2, /בוצע|אושר/.test(st2) ? "ok" : /נדחה/.test(st2) ? "bad" : "warn"); })()}</div></div>`).join("")}`;
    } else {
      title = `שלי`;
      const loans = openLoans().filter((l) => l.emp === me);
      const z = S.zones.find((x) => x.personal === me);
      const docs = myDocs(me);
      const myF = S.fines.filter((f) => f.emp === me); const myA = S.accidents.filter((a) => a.emp === me);
      body = `<h3>המסמכים שלי <span class="cnt">${docs.length}</span></h3><div class="tile">${docs.map((x) => `<button class="row click mydoc" data-a="${x.open[0]}" data-v="${esc(x.open[1])}"><span class="docic">${icon("lock")}</span><span class="grow"><b>${esc(x.kind)}</b><span class="sub">${esc(x.name)} · ${fd(x.at)}</span></span>${x.st ? chip(x.st, /חתום|סופי|אושר|שולם/.test(x.st) ? "ok" : "mute") : ""}</button>`).join("") || `<span class="sub">עוד אין מסמכים.</span>`}</div>${myF.length ? `<h3>דוחות תנועה</h3>${myF.map((f) => `<div class="tile"><div class="row"><div class="grow"><b>${fd(f.at)} · ${esc(f.kind)} · ${f.amount.toLocaleString("he-IL")} ₪</b><div class="sub">רכב ${f.plate} · ${esc(f.place)}${f.points ? ` · ${f.points} נק'` : ""}</div></div>${chip(f.status, FINE_ST[f.status])}</div>${f.status === "נשלח לעובד" ? `<div class="acts">${btn("אשלם בעצמי", "fine-app", `${f.id}|אשלם בעצמי`, "sm pri")}${btn("אעשה הסבה", "fine-app", `${f.id}|אעשה הסבה`, "sm")}${btn("לא הייתי ברכב", "fine-app", `${f.id}|לא הייתי ברכב`, "sm ghost")}</div>` : /ע"י העובד/.test(f.status) ? `<div class="acts">${btn(/הסבה/.test(f.status) ? "ביצעתי הסבה ✅" : "שילמתי ✅", "fine-app", `${f.id}|${/הסבה/.test(f.status) ? "ביצעתי הסבה" : "שילמתי"}`, "sm pri")}</div>` : ""}</div>`).join("")}` : ""}${myA.length ? `<h3>תאונות</h3>${myA.map((a) => `<div class="tile"><b>${fd(a.at)} · ${a.plate} · ${esc(a.place)}</b><span class="sub">${esc(a.summary || "—")}</span>${(a.photos || []).length ? photoRow(a.photos, `ac|${a.id}`) : ""}</div>`).join("")}` : ""}<h3>ציוד</h3>${S.assets.filter((a) => a.holder === me && a.status !== "loan").map((a) => `<div class="tile"><b>${esc(a.name)}</b><span class="sub mono">${a.id}</span></div>`).join("")}
        <h3>השאלות</h3>${loans.map((l) => `<div class="tile"><div class="row"><div class="grow">${l.items.map((i) => esc(AS(i).name)).join(", ")}<div class="sub">להחזיר עד ${fd(l.due)}</div></div>${btn(`בקש הארכה`, "extend", l.id, "sm")}</div></div>`).join("") || `<span class="sub">אין.</span>`}
        <h3>הרשאות למערכות</h3><div class="tile">${S.grants.filter((g) => g.emp === me).map((g) => `<div class="row"><div class="grow">${esc(APP(g.app).name)} › ${esc(g.mod)}</div><span class="lv ${g.level === "כתיבה" ? "w" : "r"}">${esc(g.level)}</span></div>`).join("")}</div>
        ${canCtl(me) ? `<div class="tile"><div class="row"><div class="grow"><b>תאורה ומיזוג</b><div class="sub">יש לך הרשאת שליטה</div></div>${btn("פתח", "ptab", "power", "sm")}</div></div>` : ""}`;
    }
    return phone(title, `הסביבה האישית · ${esc(e.name)}`, body, nav);
  }
  function pNewTicket() {
    const n = U.nt; const me = S.me.personal;
    if (n.done) { const t = TK(n.done); return `<div class="tile ok"><b>נפתחה ${t.id} ✓</b><span class="sub">${esc(t.team)} · ${slaText(t)}</span><span class="sub">נעדכן אותך בוואטסאפ.</span></div>${btn(`לקריאות שלי`, "p-back", "", "pri")}`; }
    return `<div class="sub">מה צריך?</div><div class="catgrid">${CATS.map((c) => `<button class="${n.cat === c ? "on" : ""}" data-a="nt-cat" data-v="${c}">${c}</button>`).join("")}</div>
      ${field(`איפה?`, `<select id="nt-loc" data-f="nt-loc">${locOpts(fv("nt-loc", S.lastLoc[me]))}</select>`, "nt-loc")}<p class="sub">ברירת מחדל: הבחירה האחרונה שלך</p>
      ${field(`תארו בקצרה`, `<textarea id="nt-text" data-f="nt-text" rows="2" placeholder="למשל: המסך השני מהבהב">${esc(fv("nt-text", ""))}</textarea>`, "nt-text")}
      <div class="bar"><label class="photo sm filebtn${n.photo ? " on" : ""}">${n.photo ? "✓ תמונה צורפה" : "📷 צלם / צרף תמונה"}<input type="file" accept="image/*" capture="environment" id="nt-file" data-a2="ntfile"></label>${n.photo ? "" : btn("תמונה לדוגמה", "nt-photo", "", "ghost sm")}</div>
      <div class="acts col">${btn(`שלח`, "nt-send", "", "pri big", n.cat ? "" : "disabled")}${btn(`ביטול`, "p-back", "", "ghost")}</div>`;
  }

  function botApp() {
    const user = U.botUser; const msgs = S.chats[user] || [];
    const lastBot = msgs.length - 1 - [...msgs].reverse().findIndex((m) => m.from === "bot");
    const body = `<div class="chat">${msgs.map((m, i) => `<div class="bub ${m.from}">${m.img ? `<img class="chatimg" src="${m.img}" alt="תמונה">` : ""}${esc(m.text).replace(/\*(.+?)\*/g, "<b>$1</b>").replace(/\n/g, "<br>")}</div>${m.from === "bot" && m.buttons && m.buttons.length ? `<div class="wbtn">${m.buttons.map((b) => `<button data-a="bot-btn" data-v="${esc(b)}" ${i === lastBot ? "" : "disabled"}>${esc(b)}</button>`).join("")}</div>` : ""}`).join("")}${U.typing ? `<div class="bub bot typing">מקליד…</div>` : ""}</div>`;
    return `<div class="phone wa"><div class="ph-top"><b>משימון</b><span class="sub">בוט · ${esc(en(user))}</span></div><div class="ph-body" id="phb">${body}</div><form class="wa-in" data-form="bot"><label class="btn ghost icon filebtn" aria-label="שלח תמונה">📷<input type="file" accept="image/*,video/*" capture="environment" id="botimg" data-a2="botimg"></label><input id="botin" placeholder="כתבו הודעה… למשל: המזגן בחדר 214 מטפטף" autocomplete="off" aria-label="הודעה לבוט"><button type="submit" class="btn pri" aria-label="שלח">שלח</button></form></div>`;
  }
  const BOT_CATS = [[/מזגן|מיזוג|חם|קר/, `מיזוג`], [/נורה|חשמל|שקע|אור/, `חשמל`], [/מחשב|מסך|מדפסת|רשת|אינטרנט|מקלדת|עכבר/, "IT"], [/כיסא|שולחן|ארון|מדף/, `ריהוט`], [/מפתח|כרטיס|דלת/, `מפתחות וגישה`], [/ניקיון|לכלוך|שפך|פח/, `ניקיון`]];
  function botReply(user, text) {
    const st = (S.botState[user] = S.botState[user] || {});
    const say = (t, b) => pushChat(user, t, b);
    const tx = text.trim();
    if (st.odo || st.odoConfirm) {
      const veh = VE(st.odoConfirm ? st.odoConfirm.plate : st.odo);
      if (st.odoConfirm && /^נכון/.test(tx)) { const km = st.odoConfirm.km; const by = st.odoConfirm.by; const oimg = st.odoConfirm.img; st.odoConfirm = null; st.odo = null; if (km < veh.km) return say(`המספר ${km.toLocaleString("he-IL")} נמוך מהק"מ האחרון (${veh.km.toLocaleString("he-IL")}). צלם/י שוב או כתוב/י את המספר.`); say(`נשמר ✅ ${km.toLocaleString("he-IL")} ק"מ ברכב ${veh.plate}. תודה!`); saveReading(veh, user, km, by, oimg); return; }
      if (/^(תיקון|אקליד)/.test(tx)) { st.odoConfirm = null; st.odo = veh.plate; return say(`כתוב/י את המספר שמופיע בלוח המחוונים (ק"מ כולל):`); }
      const num = +tx.replace(/[^\d]/g, "");
      if (num > 1000 && /^[\d,.\s]+$/.test(tx)) { if (num < veh.km) return say(`המספר נמוך מהק"מ האחרון (${veh.km.toLocaleString("he-IL")}). בדוק/י ושלח/י שוב.`); st.odo = null; st.odoConfirm = null; say(`נשמר ✅ ${num.toLocaleString("he-IL")} ק"מ ברכב ${veh.plate}. תודה!`); saveReading(veh, user, num, "בוט · ידני"); return; }
    }
    if (st.fine) { const r = fineReply(user, tx); if (r) return Array.isArray(r) ? say(r[0], r[1]) : say(r); }
    if (st.trip || /^(נכנסתי|יצאתי)|^(QR|סריקה)[: ]+\d{2,3}-/.test(tx)) { const r = botTrip(user, tx.replace(/^נכנסתי ל-?/, "נכנסתי ").replace(/^(QR|סריקה)[: ]+/, "נכנסתי "), st); if (r) return Array.isArray(r) ? say(r[0], r[1]) : say(r); }
    if (st.loan || /^(השאלה|סריקה|QR)[: ]+[A-Z]{2}-\d/i.test(tx)) { const r = botLoan(user, tx.replace(/^(השאלה|סריקה|QR)[: ]+/i, ""), st); if (r) return Array.isArray(r) ? say(r[0], r[1]) : say(r); }
    if (/^מאשר קבלה/.test(tx)) { const l = S.loans.find((x) => x.emp === user && x.via === "וואטסאפ" && !x.empAck); if (l) { l.empAck = stamp(); act(`${en(user)} אישר/ה בוואטסאפ קבלת ${l.id}`); return say(`תודה ✅ אישור הקבלה נשמר באזור האישי שלך.`); } }
    if (/^(קיבלתי|אזעקת שווא)/.test(tx)) { const lastRef = [...(S.chats[user] || [])].reverse().find((m) => m.from === "bot" && m.buttons && m.buttons.length); const id = lastRef && (lastRef.text.match(/\((AL-\d+)\)/) || [])[1]; const ev = id && S.alarm.log.find((x) => x.id === id); if (ev) { if (ev.ack) return say(`כבר מטופל ע"י ${en(ev.ack.by)} (${ev.ack.at}).`); const fa = /^אזעקת שווא/.test(tx); alAck(ev, user, "וואטסאפ", fa); return say(fa ? "סומן אזעקת שווא ✅ השאר קיבלו עדכון." : "נרשם שאתה מטפל ✅ השאר קיבלו עדכון שאין צורך."); } }
    if (/^(מאשר|לא)/.test(tx)) { const lastRef = [...(S.chats[user] || [])].reverse().find((m) => m.from === "bot" && m.buttons && m.buttons.length); const id = lastRef && (lastRef.text.match(/\((LV-\d{4})\)/) || [])[1]; const l = id && S.leaves.find((x) => x.id === id && x.status === "ממתין למנהל"); if (l) { decideLeave(l, /^מאשר/.test(tx), user, "וואטסאפ"); const nx = S.leaves.find((x) => x.status === "ממתין למנהל" && x.mgr === user); return say(`${/^מאשר/.test(tx) ? "אושר ✅" : "נדחה"} · ${en(l.emp)} קיבל/ה הודעה.${nx ? `\nיש עוד בקשה: ${en(nx.emp)} · ${leaveText(nx)} (${nx.id})` : ""}`, nx ? ["מאשר ✅", "לא ❌"] : []); } }
    if (st.acc) {
      const a = S.accidents.find((x) => x.id === st.acc);
      if (a && /^סיימתי/.test(tx)) { st.acc = null; st.accQ = a.id; act(`${a.id}: ${en(user)} שלח/ה ${a.photos.length} תמונות/סרטונים מהבוט · בתיק הרכב ${a.plate}`); return say(`נשמר בתיק הרכב ${a.plate} ✅ (${a.photos.length} קבצים).\nמנהל הצי קיבל עדכון. היו נפגעים?`, ["אין נפגעים", "יש נפגעים"]); }
      if (a) { a.summary = (a.summary ? a.summary + " " : "") + tx; return say(`רשמתי ✍️ אפשר להמשיך לצלם, או "סיימתי".`, ["📷 תמונה לדוגמה", "🎥 סרטון לדוגמה", "סיימתי ✅"]); }
    }
    if (st.accQ && /נפגעים/.test(tx)) { const a = S.accidents.find((x) => x.id === st.accQ); st.accQ = null; if (a) { a.injuries = /^יש/.test(tx); if (!a.summary) a.summary = "דווח בבוט"; if (a.injuries) act(`🚑 ${a.id}: יש נפגעים — הודעה למנהל הצי ולממונה הבטיחות`); } return say(/^יש/.test(tx) ? `אם צריך — 101 מיד. הודעתי למנהל הצי ולממונה הבטיחות, יתקשרו אליך.` : `טוב לשמוע 🙏 הדיווח הושלם. נחזור אליך אם יחסר משהו.`); }
    if (/תאונ|פגעו בי|התנגשתי|דפקתי את הרכב|נכנסו בי/.test(tx)) return botAccStart(user, tx);
    if (st.lease && SLOTS4.includes(tx)) { const p = st.lease; st.lease = null; chooseSlot(p, SLOTS4.indexOf(tx), user); return say(`מעולה, מאשר מול המוקד ${tx}…`); }
    if (st.leaseQ && /^(מאשר|לא)/.test(tx)) { const p = st.leaseQ; st.leaseQ = null; const c = lchat(p); const ok = /^מאשר/.test(tx); lmsg(p, "us", ok ? "מאשרים" : "לא מאשרים כרגע, נחזור אליכם"); lmsg(p, "sys", `${en(user)} ${ok ? "אישר/ה" : "לא אישר/ה"} את העבודה הנוספת`); act(`${en(user)} ${ok ? "אישר/ה" : "דחה/תה"} עבודה נוספת ברכב ${p}`); setTimeout(() => { lmsg(p, "them", ok ? "תודה, ההחלפה תבוצע במסגרת הטיפול." : "בסדר, לא נבצע."); save(); render(); }, 900); return say(`העברתי למוקד ${c.vendor}: ${ok ? "מאשרים" : "לא מאשרים"} ✅`); }
    if (st.vendorFor && !/^(קיבלתי|סגרתי)/.test(tx)) { const t = TK(st.vendorFor); st.vendorFor = null; if (t) { t.vendor = { name: tx, eta: null, at: stamp() }; setTicketStatus(t, "vendor", user, "וואטסאפ", tx); return say(`עודכן ✅ ${t.id} ממתין ל${tx}. ${en(t.by)} קיבל/ה עדכון.`); } }
    if (st.ticket || st.closeTicket) {
      const t = TK(st.closeTicket || st.ticket);
      if (st.closeTicket && t && !/^(קיבלתי|סגרתי|לא אצלי)/.test(tx)) { st.closeTicket = null; closeTicket(t, tx, user); st.ticket = null; return say(`הקריאה ${t.id} נסגרה ✅ תודה!`); }
      if (t && /^קיבלתי/.test(tx)) { if (t.status === "new") t.status = "progress"; t.events.push({ at: stamp(), text: `${en(user)} אישר/ה קבלה (בוט)` }); act(`${en(user)} קיבל/ה את ${t.id} בבוט`); return say(`מעולה 👍 ${t.id} רשומה עליך.\nכשמסיימים — "סגרתי ✅".`, ["סגרתי ✅", "לא אצלי ↩️"]); }
      if (t && /^סגרתי/.test(tx)) { st.closeTicket = t.id; return say(`מה נעשה? (משפט קצר, ישלח לפותח/ת הקריאה)`); }
      if (t && /^ממתין לספק/.test(tx)) { st.vendorFor = t.id; return say(`לאיזה ספק? ומתי הוא אמור להגיע?`, S.vendors.slice(0, 3)); }
      if (t && /^לא אצלי/.test(tx)) { t.assignee = null; t.events.push({ at: stamp(), text: `${en(user)} החזיר/ה את הקריאה (בוט) — לא אצלו/ה` }); act(`${en(user)} החזיר/ה את ${t.id} — צריך אחראי אחר`); st.ticket = null; return say(`החזרתי את ${t.id} לתפעול. מנהל התפעול יקבל הודעה.`); }
    }
    if (st.itReq && user === S.itManager && /^(מאשר|לא|פרטים)/.test(tx)) { const r = S.requests.find((x) => x.id === st.itReq && x.stage === "owner"); if (r) { if (/^פרטים/.test(tx)) return say(itApprovalMsg(r), ["מאשר ✅", "לא ❌"]); st.itReq = null; if (/^מאשר/.test(tx)) { itApprove(r, user, "וואטסאפ"); return say(`אושר ✅ ${r.id}\n${r.lines.filter((l) => l.status === "done").length} נפתחו עכשיו אוטומטית, ${r.lines.filter((l) => l.status === "scheduled").length} יפתחו ביום הקליטה, ${r.lines.filter((l) => l.status === "pending").length} נשלחו למבצעים.\nהפרוטוקול נשמר בתיק העובד.`); } r.stage = "rejected"; audit(`${en(user)} דחה/תה כמנהל מערכות מידע · ${r.id}`); return say(`נדחה. ${en(r.by)} יקבל/תקבל עדכון.`); } }
    if (user !== S.me.personal && (/^(מאשר|פרטים)/.test(tx) || /^לא( ❌)?$/.test(tx))) {
      const ref = [...(S.chats[user] || [])].reverse().map((m) => (m.from === "bot" && (m.text.match(/AR-\d{4}/) || [])[0]) || null).find(Boolean);
      const r = S.requests.find((x) => x.id === ref && x.stage === "manager") || S.requests.find((x) => x.stage === "manager" && E(x.emp).manager === user);
      if (/^מאשר/.test(tx) || tx === "👍") { if (!r) return say(`אין בקשות שממתינות לאישורך ✅`); approve(r, "manager", `וואטסאפ`, user); return say(`אושר ✅\n${r.id} עברה לאישור מנהל מערכות מידע.\nאעדכן כשהגישה תיפתח.`); }
      if (/^לא/.test(tx) || tx === "👎") { if (!r) return say(`אין בקשות שממתינות לאישורך.`); r.stage = "rejected"; audit(`${en(user)} דחה בוואטסאפ · ${r.id}`); act(`בקשה ${r.id} נדחתה ע"י ${en(user)}`); return say(`הבקשה ${r.id} נדחתה ❌\nמשאבי אנוש יקבלו הודעה.`); }
      if (/פרטים/.test(tx) && r) return say(`*${r.id}* · ${en(r.emp)} (${E(r.emp).title})\nסוג: ${r.type} · מ-${fd(r.start)}\n${r.lines.map((l) => `• ${APP(l.app).name} › ${l.mod} · ${l.level}`).join("\n")}\nבעלי מערכת: ${[...new Set(r.lines.map((l) => en(APP(l.app).owner)))].join(", ")}`, [`מאשר ✅`, `לא ❌`]);
    }
    if (/^פתח קריאה/.test(tx) && st.draft) { const t = createTicket({ title: st.draft.title, cat: st.draft.cat, loc: st.draft.loc, by: user, source: `בוט`, photos: st.draftPhotos }); st.draftPhotos = null; S.lastLoc[user] = st.draft.loc; st.draft = null; return say(`נפתחה ${t.id} ✅\n${t.team} · יעד: ${slaText(t).replace("נותרו", "תוך")}\nאעדכן כשיש תשובה.`); }
    if (/^מיקום אחר/.test(tx) && st.draft) { st.pickLoc = true; return say(`איפה זה?`, ["חדר 214", "אופן ספייס", "מטבחון"]); }
    if (st.pickLoc) { const l = S.locations.find((x) => x.name === tx); if (l) { st.pickLoc = false; st.draft.loc = l.id; return proposeTicket(user, st.draft); } }
    if (/^ביטול/.test(tx)) { st.draft = null; return say(`בוטל 🗑️`); }
    if (/^קבעתי תור/.test(tx)) { const v = S.vehicles.find((x) => x.driver === user); if (v) { st.awaitAppt = v.plate; return say(`מעולה 👍 לאיזה תאריך? (למשל 3.12)`); } }
    if (st.awaitAppt) { const m = tx.match(/(\d{1,2})[./](\d{1,2})/); if (m) { const v = VE(st.awaitAppt); v.appt = `2026-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; if (v.appt < iso(TODAY)) v.appt = `2027-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; st.awaitAppt = null; act(`${en(user)} עדכן/ה תור לטיפול ברכב ${v.plate} ל-${fd(v.appt)} (בוט)`); return say(`רשמתי תור ל-${fd(v.appt)} ✅\nאזכיר יום לפני.`); } }
    if (/^עוד לא/.test(tx)) return say(`בסדר. אזכיר בעוד 3 ימים 🔔`);
    if (/^החזרתי/.test(tx)) { const l = openLoans().find((x) => x.emp === user); if (l) { l.returnClaim = stamp(); act(`${en(user)} דיווח/ה בבוט שהחזיר/ה את ${l.id} · ממתין לסריקה במחסן`); } return say(`מעולה 👍 המחסן יאשר כשיסרוק את הכלי.`); }
    if (/עוד יומיים/.test(tx)) { const l = openLoans().find((x) => x.emp === user); if (l) { l.due = addDays(l.due, 2); act(`${en(user)} האריכה את ${l.id} עד ${fd(l.due)} (בוט)`); return say(`הוארך עד ${fd(l.due)} ✅`); } }
    if (tx === "👍" || tx === "👎") { const t = S.tickets.find((x) => x.by === user && x.status === "done" && !x.survey); if (t) { t.survey = tx === "👍" ? "up" : "down"; t.events.push({ at: stamp(), text: `סקר: ${tx}` }); return say(tx === "👍" ? `תודה! 🙏` : `תודה על המשוב. מנהל התפעול יחזור אליך.`); } }
    if (/הקריאות שלי|קריאות|מצב/.test(tx) && !/מטפטף|לא עובד/.test(tx)) { const l = S.tickets.filter((t) => t.by === user && t.status !== "done"); return say(l.length ? `הקריאות הפתוחות שלך:\n${l.map((t) => `• ${t.id} · ${t.title} — ${TST[t.status][0]}`).join("\n")}` : `אין לך קריאות פתוחות ✅`); }
    if (/השאל/.test(tx)) { const l = openLoans().filter((x) => x.emp === user); return say(l.length ? l.map((x) => `• ${x.items.map((i) => AS(i).name).join(", ")} — להחזיר עד ${fd(x.due)}`).join("\n") : `אין לך השאלות פתוחות.`); }
    if (/^קריאת שירות$/.test(tx)) return say(`כתבו במילים מה קרה, למשל: "המזגן בחדר 214 מטפטף".`);
    if (st.tkReply && TK(st.tkReply) && TK(st.tkReply).status !== "done" && !/^(קריאת שירות|הקריאות שלי|ההשאלות שלי)/.test(tx)) { const t = TK(st.tkReply); t.events.push({ at: stamp(), text: `${en(user)} (פותח/ת, וואטסאפ): ${tx}` }); if (t.assignee) pushChat(t.assignee, `${en(user)} כתב/ה בקריאה ${t.id}:\n"${tx}"`); act(`${en(user)} הגיב/ה בוואטסאפ לקריאה ${t.id}`); return say(`נוסף לקריאה ${t.id} ✅ ${t.assignee ? `${en(t.assignee)} קיבל/ה את זה.` : "התפעול יראה את זה."}`); }
    const cat = BOT_CATS.find(([re]) => re.test(tx));
    if (cat || /לא עובד|תקלה|שבור|מטפטף|תקוע|חסר|רועש/.test(tx)) {
      const loc = (S.locations.find((l) => l.kind === "חדר" && tx.includes(l.name.replace("חדר ", ""))) || {}).id || S.lastLoc[user] || "L122";
      st.draft = { title: tx.length > 60 ? tx.slice(0, 57) + "…" : tx, cat: cat ? cat[1] : `אחר`, loc };
      return proposeTicket(user, st.draft);
    }
    return say(`אפשר לכתוב לי בחופשיות. מה תרצי?`, [`קריאת שירות`, `הקריאות שלי`, `ההשאלות שלי`]);
  }
  function proposeTicket(user, d) { pushChat(user, `פותח קריאת שירות 🛠️\n*${d.cat} · ${d.title}*\nמיקום: ${locPath(d.loc)}${d.loc === S.lastLoc[user] ? " (הבחירה האחרונה שלך)" : ""}\nאפשר לשלוח תמונה עכשיו.`, [`פתח קריאה ✅`, `מיקום אחר`, `ביטול 🗑️`]); }

  /* ---------- document scan: classify + extract with Claude, create items, file the document ---------- */
  const SLOTS = { "פוליסה": ["פוליסה חתומה", "דף רשימה", "אישור קיום ביטוח"], "רכב": ["רישיון רכב", "פוליסת ביטוח"], "מחשב נייד": ["חשבונית", "תעודת אחריות"], "מסך": ["חשבונית"], "מדפסת": ["חשבונית", "תעודת אחריות"], "מזגן": ["חשבונית", "תעודת אחריות"], "מקדחה": ["חשבונית", "הוראות בטיחות"], "מברגה": ["חשבונית", "הוראות בטיחות"], "מכשיר מדידה": ["חשבונית", "תעודת כיול"] };
  const DOC_KINDS = ["חשבונית", "דוח טיפול", "חוזה חתום", "ערבות בנקאית", "אישור ביטוח", "רישיון רכב", "פוליסת ביטוח", "תעודת אחריות", "הוראות בטיחות", "תעודת כיול", "חוזה", "אחר"];
  const PREFIX = { "מחשב נייד": "IT", "מסך": "IT", "מדפסת": "PR", "מזגן": "AC", "מקדחה": "DW", "מברגה": "DW", "מקרן": "PJ", "טלפון נייד": "PH", "ריהוט": "CH", "מכשיר מדידה": "LS", "סולם": "LD", "גנרטור": "GN" };
  const TOOL_TYPES = ["מקדחה", "מברגה", "מכשיר מדידה", "סולם", "גנרטור", "ערכה", "כלי עבודה"];
  const docsFor = (t, id) => S.docs.filter((d) => d.refs.some((r) => r.t === t && r.id === id));
  let samplePromise = null;
  function getSample() { if (!samplePromise) samplePromise = window.claude && window.claude.use ? window.claude.use("sample").catch(() => null) : Promise.resolve(null); return samplePromise; }
  let scanCtl = null;
  const SAMPLES = {
    lic: { label: "רישיון רכב", sub: "טויוטה היילקס · 73-418-55" },
    inv1: { label: "חשבונית · מברגות", sub: "כלי עבודה בע\"מ · 2 מברגות + ביטים" },
    inv2: { label: "חשבונית · מחשבים", sub: "אלקטרה מחשבים · נייד + 2 מסכים" },
    lease: { label: "הסכם שכירות", sub: "מחסן נוסף · 3 שנים + אופציה" },
  };
  const CANNED = {
    lease: { doc_type: "lease_contract", confidence: 0.94, lease: { direction: "in", property: "מחסן נוסף, רח' התעשייה 12", party: "נכסי הגליל בע\"מ", area: 450, from: "2027-01-01", to: "2029-12-31", rent: 14200, index: "צמוד למדד המחירים לצרכן", option_until: "2032-12-31", option_notice: "2029-09-30", guarantee_amount: 42600, guarantee_until: "2030-03-31" }, uncertain: [] },
    lic: { doc_type: "vehicle_license", confidence: 0.97, vehicle: { plate: "73-418-55", make: "טויוטה", model: "היילקס 2.4", year: 2024, fuel: "דיזל", color: "לבן", chassis: "AHTKB8CD702987431", owner: "החברה בע\"מ", valid_until: "2027-08-14" }, uncertain: [] },
    inv1: { doc_type: "invoice", confidence: 0.95, invoice: { supplier: "כלי עבודה בע\"מ", number: "20441", date: "2026-11-15", total: 1851.42, lines: [
      { description: "מברגה נטענת Makita DDF485 18V", qty: 2, unit_price: 720, is_asset: true, asset_type: "מברגה", manufacturer: "Makita", model: "DDF485", serials: ["MK485-77120", "MK485-77121"], warranty_months: 24 },
      { description: "סט ביטים 32 חלקים", qty: 1, unit_price: 89, is_asset: false },
      { description: "משלוח", qty: 1, unit_price: 40, is_asset: false }] }, uncertain: [] },
    inv2: { doc_type: "invoice", confidence: 0.96, invoice: { supplier: "אלקטרה מחשבים", number: "91307", date: "2026-11-18", total: 11033, lines: [
      { description: "מחשב נייד Dell Latitude 7450", qty: 1, unit_price: 6900, is_asset: true, asset_type: "מחשב נייד", manufacturer: "Dell", model: "Latitude 7450", serials: ["6CG4411QK"], warranty_months: 36 },
      { description: "מסך Dell 27\" P2725H", qty: 2, unit_price: 1190, is_asset: true, asset_type: "מסך", manufacturer: "Dell", model: "P2725H", serials: ["CN0P27R1", "CN0P27R2"], warranty_months: 36 },
      { description: "כבל HDMI 2 מ'", qty: 2, unit_price: 35, is_asset: false }] }, uncertain: [] },
  };
  async function drawSample(id) {
    try { await document.fonts.load("700 28px Heebo"); await document.fonts.load("400 22px Heebo"); } catch (e) { /* fallback font */ }
    const inv = id !== "lic"; const c = document.createElement("canvas"); c.width = inv ? 900 : 1000; c.height = inv ? 1120 : 640;
    if (id === "lease") { const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 900, 1120); x.direction = "rtl"; const T = (s, py, size, w, col) => { x.font = `${w || 400} ${size}px Heebo, Arial, sans-serif`; x.textAlign = "right"; x.fillStyle = col || "#111"; x.fillText(s, 840, py); };
      T("הסכם שכירות בלתי מוגנת", 90, 36, 700); T("דוגמה להדגמה בלבד — אינו מסמך משפטי", 125, 18, 500, "#b42323");
      const L = ["המשכיר: נכסי הגליל בע\"מ", "השוכר: החברה בע\"מ", "", "1. המושכר: מחסן נוסף, רח' התעשייה 12, בשטח 450 מ\"ר.", "2. תקופת השכירות: מיום 01/01/2027 ועד יום 31/12/2029.", "3. דמי השכירות: 14,200 ש\"ח לחודש בתוספת מע\"מ,", "    צמודים למדד המחירים לצרכן, ישולמו עד ה-5 בכל חודש.", "4. אופציה: לשוכר אופציה להאריך את השכירות עד 31/12/2032,", "    בהודעה בכתב למשכיר לא יאוחר מיום 30/09/2029.", "5. בטחונות: השוכר ימסור ערבות בנקאית אוטונומית בסך 42,600 ש\"ח,", "    בתוקף עד 31/03/2030.", "6. ביטוח: השוכר יערוך ביטוח תכולה וצד ג' וימציא אישור.", "", "ולראיה באו הצדדים על החתום:", "_____________ המשכיר            _____________ השוכר"];
      L.forEach((l, i) => T(l, 200 + i * 52, 22, i < 2 ? 700 : 400));
      x.save(); x.translate(450, 560); x.rotate(-0.35); x.globalAlpha = 0.07; x.font = "700 200px Heebo, Arial"; x.textAlign = "center"; x.fillStyle = "#b42323"; x.fillText("דוגמה", 0, 40); x.restore();
      const blob = await new Promise((r) => c.toBlob(r, "image/png")); return { blob, url: c.toDataURL("image/jpeg", 0.85) }; }
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.direction = "rtl"; x.fillStyle = "#111";
    const T = (s, px, py, size, w, al, col) => { x.font = `${w || 400} ${size}px Heebo, Arial, sans-serif`; x.textAlign = al || "right"; x.fillStyle = col || "#111"; x.fillText(s, px, py); };
    const line = (y) => { x.strokeStyle = "#bbb"; x.lineWidth = 1; x.beginPath(); x.moveTo(40, y); x.lineTo(c.width - 40, y); x.stroke(); };
    if (!inv) {
      x.strokeStyle = "#333"; x.lineWidth = 3; x.strokeRect(20, 20, 960, 600);
      T("רישיון רכב", 960, 85, 44, 700); T("דוגמה להדגמה בלבד — אינו מסמך רשמי", 960, 122, 20, 500, "right", "#b42323");
      const rows = [["מספר רכב", "73-418-55"], ["בעלים", "החברה בע\"מ"], ["תוצר / דגם", "טויוטה היילקס 2.4"], ["שנת ייצור", "2024"], ["סוג דלק", "דיזל"], ["צבע", "לבן"], ["מספר שלדה", "AHTKB8CD702987431"], ["בתוקף עד", "14/08/2027"]];
      rows.forEach(([k, v], i) => { const y = 180 + i * 52; T(k, 960, y, 24, 500, "right", "#555"); T(v, 640, y, 28, 700); line(y + 16); });
    } else {
      const sup = id === "inv1" ? "כלי עבודה בע\"מ" : "אלקטרה מחשבים";
      T(sup, 860, 80, 40, 700); T("ח.פ. 000000000 · דוגמה להדגמה בלבד", 860, 115, 18, 400, "right", "#b42323");
      T(`חשבונית מס ${id === "inv1" ? "20441" : "91307"}`, 860, 180, 30, 700); T(`תאריך: ${id === "inv1" ? "15/11/2026" : "18/11/2026"}`, 860, 220, 22); T("לכבוד: החברה בע\"מ", 860, 252, 22);
      const hdr = [["תיאור", 860], ["כמות", 380], ["מחיר יח'", 270], ["סה\"כ", 130]]; hdr.forEach(([h, px]) => T(h, px, 310, 20, 700, "right", "#555")); line(322);
      const L = id === "inv1" ? [["מברגה נטענת Makita DDF485 18V", 2, 720, "מס' סידורי: MK485-77120, MK485-77121 · אחריות יצרן 24 חודשים"], ["סט ביטים 32 חלקים", 1, 89, ""], ["משלוח", 1, 40, ""]]
        : [["מחשב נייד Dell Latitude 7450", 1, 6900, "מס' סידורי: 6CG4411QK · אחריות 36 חודשים"], ["מסך Dell 27\" P2725H", 2, 1190, "מס' סידורי: CN0P27R1, CN0P27R2 · אחריות 36 חודשים"], ["כבל HDMI 2 מ'", 2, 35, ""]];
      let y = 362; let sub = 0;
      L.forEach(([d, q, p, note]) => { T(d, 860, y, 22, 500); T(String(q), 380, y, 22); T(p.toLocaleString("he-IL", { minimumFractionDigits: 2 }), 270, y, 22); T((q * p).toLocaleString("he-IL", { minimumFractionDigits: 2 }), 130, y, 22, 700); if (note) T(note, 860, y + 28, 17, 400, "right", "#555"); sub += q * p; y += note ? 72 : 52; line(y - 22); });
      const vat = Math.round(sub * 0.18 * 100) / 100; const tot = Math.round((sub + vat) * 100) / 100; y += 20;
      [["סה\"כ לפני מע\"מ", sub], ["מע\"מ 18%", vat], ["סה\"כ לתשלום", tot]].forEach(([k, v], i) => { T(k, 380, y + i * 40, 22, i === 2 ? 700 : 400); T(v.toLocaleString("he-IL", { minimumFractionDigits: 2 }), 130, y + i * 40, 22, i === 2 ? 700 : 400); });
    }
    x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-0.35); x.globalAlpha = 0.07; T("דוגמה", 0, 40, 200, 700, "center", "#b42323"); x.restore();
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    return { blob, url: c.toDataURL("image/jpeg", 0.85) };
  }
  async function thumbOf(src) {
    return new Promise((res) => { const img = new Image(); img.onload = () => { const s = Math.min(1, 520 / img.width); const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.72)); }; img.onerror = () => res(null); img.src = src; });
  }
  const SCAN_PROMPT = () => `You are reading one scanned business document for an operations and asset-management system of a company in Israel. The document image is attached. Text is mostly Hebrew.
1) Decide doc_type: "vehicle_license" (רישיון רכב), "invoice" (חשבונית / חשבונית מס / קבלה), "lease_contract" (הסכם / חוזה שכירות), or "other".
2) Extract fields exactly as printed. Dates as YYYY-MM-DD. Money as plain numbers without currency signs. Israeli vehicle plate as printed with dashes.
3) For an invoice, for EACH line decide is_asset: true for durable equipment that should be tracked as company property (tools, computers, screens, printers, furniture, appliances), false for consumables, accessories under 100 NIS, services, shipping. For asset lines pick asset_type from this list when it fits, else a short Hebrew type: ${JSON.stringify([...new Set([...S.assets.map((a) => a.type), "מברגה", "כלי עבודה"])])}. qty is an integer. serials: every serial number printed for that line. warranty_months: if printed.
4) Put in "uncertain" the field paths you could not read with confidence (e.g. "vehicle.valid_until", "invoice.lines.0.serials").
Reply with only one JSON object, no other text:
{"doc_type":"invoice","confidence":0.9,"vehicle":{"plate":"","make":"","model":"","year":2024,"fuel":"","color":"","chassis":"","owner":"","valid_until":"YYYY-MM-DD"},"invoice":{"supplier":"","number":"","date":"YYYY-MM-DD","total":0,"lines":[{"description":"","qty":1,"unit_price":0,"is_asset":true,"asset_type":"","manufacturer":"","model":"","serials":[],"warranty_months":0}]},"uncertain":[]}
For a lease contract add "lease":{"direction":"in" if our company (החברה בע"מ) is the tenant, "out" if it is the landlord,"property":"","party":"the other side","area":0,"from":"YYYY-MM-DD","to":"YYYY-MM-DD","rent":0,"index":"","option_until":"YYYY-MM-DD","option_notice":"YYYY-MM-DD","guarantee_amount":0,"guarantee_until":"YYYY-MM-DD"}.
Use null for a field you cannot read. Leave out "vehicle", "invoice" or "lease" when it does not apply.`;
  function normalizeScan(r) {
    const out = { kind: r && r.doc_type === "vehicle_license" ? "vehicle" : r && r.doc_type === "invoice" ? "invoice" : r && r.doc_type === "lease_contract" ? "lease" : "other", confidence: (r && r.confidence) || 0, uncertain: (r && r.uncertain) || [] };
    const v = (r && r.vehicle) || {}; out.vehicle = { plate: v.plate || "", make: v.make || "", model: v.model || "", year: v.year || "", fuel: v.fuel || "", color: v.color || "", chassis: v.chassis || "", owner: v.owner || "", valid_until: v.valid_until || "" };
    const ls = (r && r.lease) || {}; out.lease = { direction: ls.direction === "out" ? "out" : "in", property: ls.property || "", party: ls.party || "", area: ls.area || "", from: ls.from || "", to: ls.to || "", rent: ls.rent || "", index: ls.index || "", option_until: ls.option_until || "", option_notice: ls.option_notice || "", guarantee_amount: ls.guarantee_amount || "", guarantee_until: ls.guarantee_until || "" };
    const iv = (r && r.invoice) || {}; out.invoice = { supplier: iv.supplier || "", number: iv.number || "", date: iv.date || iso(TODAY), total: iv.total || "", lines: (iv.lines || []).map((l) => ({ include: !!l.is_asset, description: l.description || "", qty: Math.max(1, parseInt(l.qty, 10) || 1), unit_price: l.unit_price || 0, type: l.asset_type || "", manufacturer: l.manufacturer || "", model: l.model || "", serials: Array.isArray(l.serials) ? l.serials.map(String) : [], warranty_months: l.warranty_months || 0 })) };
    return out;
  }
  async function runScan() {
    const sc = U.sc; sc.step = "reading"; sc.err = null; render();
    const sample = await getSample(); let lim = null;
    if (sample) lim = await sample.limits().catch(() => null);
    if (!sample || !lim || !lim.images) {
      if (sc.src === "sample") { await new Promise((r) => setTimeout(r, 900)); sc.ai = false; sc.review = normalizeScan(CANNED[sc.sampleId]); sc.step = "review"; return render(); }
      sc.step = "pick"; sc.err = "קריאת מסמך ב-AI לא זמינה בתצוגה הזו. נסו את המסמכים לדוגמה, או פתחו את ההדגמה ב-claude.ai."; return render();
    }
    scanCtl = new AbortController();
    try { const r = await sample.json(SCAN_PROMPT(), { images: [sc.blob], signal: scanCtl.signal }); sc.ai = true; sc.review = normalizeScan(r); sc.step = "review"; }
    catch (e) {
      if (e && e.code === "cancelled") { sc.step = "pick"; }
      else if (sc.src === "sample" && e && ["not_granted", "sampling_disabled", "images_unavailable", "capability_disabled"].includes(e.code)) { sc.ai = false; sc.review = normalizeScan(CANNED[sc.sampleId]); sc.step = "review"; }
      else { sc.step = "pick"; sc.err = { not_granted: "לא אישרת ל-Claude לקרוא את המסמך. אפשר למלא ידנית.", rate_limited: "יותר מדי בקשות כרגע. נסו שוב בעוד דקה.", image_rejected: "הקובץ לא נקרא. צלמו שוב כתמונה (JPG/PNG).", refused: "המסמך לא נקרא. נסו מסמך אחר.", invalid_json: "התשובה לא הובנה. נסו שוב." }[e && e.code] || "הקריאה נכשלה. נסו שוב."; }
    }
    render();
  }
  function scanModal() {
    const sc = U.sc; let body = "", foot = "";
    const steps = stepper(["מסמך", "קריאה", "בדיקה ושמירה"], sc.step === "pick" ? 0 : sc.step === "reading" ? 1 : 2);
    if (sc.step === "pick") {
      body = `${steps}<div class="drop"><p><b>צלמו או העלו רישיון רכב או חשבונית</b></p><p class="sub">Claude יזהה את סוג המסמך, ימלא את השדות ויצרף את המסמך לתיק הפריט.</p><input type="file" id="scfile" accept="image/jpeg,image/png,image/webp" capture="environment" data-a2="scfile" aria-label="תמונת מסמך"></div>
        <div class="sub">או נסו מסמך לדוגמה:</div><div class="samples">${Object.entries(SAMPLES).filter(([k]) => !sc.only || k === sc.only).map(([k, s]) => `<button class="sampc" data-a="sc-sample" data-v="${k}"><b>${s.label}</b><span class="sub">${esc(s.sub)}</span></button>`).join("")}</div>${sc.err ? `<div class="callout bad"><p>${esc(sc.err)}</p></div>` : ""}`;
      foot = btn("ביטול", "close", "", "ghost");
    }
    if (sc.step === "reading") { body = `${steps}<div class="scanwrap"><img class="docimg" src="${sc.preview}" alt="המסמך שנסרק"><div class="loading"><span class="spin"></span> Claude קורא את המסמך ומזהה שדות…</div></div>`; foot = btn("עצור", "sc-stop", "", "ghost"); }
    if (sc.step === "review") {
      const r = sc.review; const unc = (p) => (r.uncertain.includes(p) ? " unc" : "");
      const head2 = `<div class="scanhead"><img class="docimg sm" src="${sc.preview}" alt="המסמך"><div><div class="chips">${chip(r.kind === "vehicle" ? "זוהה: רישיון רכב" : r.kind === "invoice" ? "זוהה: חשבונית" : "לא זוהה סוג המסמך", r.kind === "other" ? "warn" : "ok")}${chip(sc.ai ? `נקרא ע"י Claude · ${Math.round(r.confidence * 100)}%` : "הדמיה — בלי AI", sc.ai ? "info" : "mute")}</div><p class="sub">בדקו ותקנו. שדות שהקריאה בהם לא ודאית מסומנים בכתום.</p></div></div>`;
      if (r.kind === "vehicle") {
        const v = r.vehicle; const exists = VE((fv("sc-plate", v.plate) || "").trim());
        const F = (k, l, extra) => field(l, `<input id="sc-${k}" data-f="sc-${k}" class="${unc("vehicle." + k)}" value="${esc(fv("sc-" + k, v[k]))}" ${extra || ""}>`, "sc-" + k);
        body = `${steps}${head2}<div class="g2">${F("plate", "מספר רכב")}${F("valid_until", "רישיון בתוקף עד", 'type="date"')}${F("make", "יצרן")}${F("model", "דגם")}${F("year", "שנת ייצור", 'inputmode="numeric"')}${F("fuel", "דלק")}${F("color", "צבע")}${F("chassis", "מספר שלדה")}</div>
          ${exists ? `<div class="callout warn"><b>הרכב ${esc(exists.plate)} כבר קיים במערכת</b><p>השמירה תעדכן את תוקף הרישיון ותצרף את המסמך לכרטיס שלו.</p></div>` : `<div class="g2">${field("בעלות", `<select id="sc-own" data-f="sc-own">${["חברה", "ליסינג", "שכירות"].map((o) => `<option ${fv("sc-own", "חברה") === o ? "selected" : ""}>${o}</option>`).join("")}</select>`, "sc-own")}<label class="chk"><input type="checkbox" id="sc-pool" data-f="sc-pool" ${fv("sc-pool", true) ? "checked" : ""}> רכב מאגר (מסחרי, לא מוקצה לעובד)</label></div>`}
          <p class="sub">המסמך יישמר בתיק הרכב כ"רישיון רכב", והתוקף ייכנס ללוח התוקפים.</p>`;
        foot = btn("סרוק מסמך אחר", "sc-again", "", "ghost") + btn(exists ? "עדכן רכב וצרף מסמך" : "צור רכב וצרף מסמך", "sc-save", "", "pri");
      } else if (r.kind === "invoice") {
        const iv = r.invoice; const n = iv.lines.filter((l) => l.include).reduce((s, l) => s + l.qty, 0);
        const F = (k, l, extra) => field(l, `<input id="sc-i-${k}" data-f="sc-i-${k}" class="${unc("invoice." + k)}" value="${esc(fv("sc-i-" + k, iv[k]))}" ${extra || ""}>`, "sc-i-" + k);
        const types = [...new Set([...S.assets.map((a) => a.type), "מברגה", "כלי עבודה", ...iv.lines.map((l) => l.type).filter(Boolean)])];
        body = `${steps}${head2}<div class="g2">${F("supplier", "ספק")}${F("number", "מספר חשבונית")}${F("date", "תאריך", 'type="date"')}${F("total", "סה\"כ לתשלום", 'inputmode="decimal"')}</div>
          <h3>שורות בחשבונית</h3>${iv.lines.map((l, i) => `<div class="iline${l.include ? " on" : ""}"><label class="chk"><input type="checkbox" id="sc-inc${i}" data-a="sc-inc" data-v="${i}" ${l.include ? "checked" : ""}> <b>${esc(l.description)}</b></label><span class="sub">${l.qty} × ${money(l.unit_price)}${l.include ? "" : " · לא רכוש (מתכלה / שירות)"}</span>
            ${l.include ? `<div class="g3">${field("סוג פריט", `<select id="sc-t${i}" data-a2="sc-type" data-v="${i}">${types.map((t) => `<option ${t === l.type ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`, "sc-t" + i)}${field("אחריות (חודשים)", `<input id="sc-w${i}" data-a2="sc-war" data-v="${i}" inputmode="numeric" value="${esc(l.warranty_months || "")}">`, "sc-w" + i)}${field("יגיע ל", `<span class="sub">${TOOL_TYPES.includes(l.type) ? "מחסן א' · כלים (להשאלה)" : "מחסן ב' · ציוד"}</span>`)}</div>
            <div class="serials">${Array.from({ length: l.qty }, (_, k) => `<input id="sc-s${i}-${k}" data-a2="sc-ser" data-v="${i}:${k}" class="${unc("invoice.lines." + i + ".serials")}${l.serials[k] ? "" : " miss"}" placeholder="מס' סידורי ${k + 1}" value="${esc(l.serials[k] || "")}" aria-label="מספר סידורי ${k + 1}">`).join("")}</div>` : ""}</div>`).join("")}
          <p class="sub">ייווצרו ${n} פריטים, כל אחד עם מדבקה. החשבונית תצורף לתיק של כל אחד מהם.</p>`;
        foot = btn("סרוק מסמך אחר", "sc-again", "", "ghost") + btn(`צור ${n} פריטים וצרף חשבונית`, "sc-save", "", "pri", n ? "" : "disabled");
      } else if (r.kind === "lease") {
        const L = r.lease; const F = (k, l, extra) => field(l, `<input id="sc-r-${k}" data-f="sc-r-${k}" class="${unc("lease." + k)}" value="${esc(fv("sc-r-" + k, L[k]))}" ${extra || ""}>`, "sc-r-" + k);
        const dir = fv("sc-r-direction", L.direction);
        body = `${steps}${head2}<div class="seg">${[["in", "החברה שוכרת"], ["out", "החברה משכירה"]].map(([k, l]) => `<button class="${dir === k ? "on" : ""}" data-a="setf" data-v="sc-r-direction|${k}">${l}</button>`).join("")}</div><div class="g2">${F("property", "נכס")}${F("party", dir === "in" ? "משכיר" : "שוכר")}${F("from", "מתאריך", 'type="date"')}${F("to", "עד תאריך", 'type="date"')}${F("rent", "שכירות חודשית (₪)", 'inputmode="numeric"')}${F("index", "הצמדה")}${F("option_until", "אופציה — הארכה עד", 'type="date"')}${F("option_notice", "הודעה על מימוש עד", 'type="date"')}${F("guarantee_amount", "ערבות (₪)", 'inputmode="numeric"')}${F("guarantee_until", "ערבות בתוקף עד", 'type="date"')}${F("area", "שטח (מ\"ר)", 'inputmode="numeric"')}</div><p class="sub">החוזה החתום יישמר בתיק החוזה, והתאריכים (סיום, הודעה על אופציה, ערבות) ייכנסו ללוח התוקפים.</p>`;
        foot = btn("סרוק מסמך אחר", "sc-again", "", "ghost") + btn("צור חוזה וצרף מסמך", "sc-save", "", "pri");
      } else { body = `${steps}${head2}<div class="callout warn"><p>לא זיהיתי רישיון רכב או חשבונית. אפשר לצרף את המסמך לפריט קיים מתוך כרטיס הפריט, או לפתוח פריט ידנית.</p></div>`; foot = btn("סרוק מסמך אחר", "sc-again", "", "ghost") + btn("פריט ידני", "modal", "addasset", "pri"); }
    }
    if (sc.step === "done") {
      body = `<div class="callout ok"><b>${esc(sc.doneTitle)}</b><p>המסמך נשמר בתיק ${sc.created.length > 1 ? "של כל הפריטים" : "הפריט"}.</p></div>${sc.created.map((c) => `<div class="row click" data-a="${c.t === "veh" ? "open-veh" : c.t === "rent" ? "open-rent" : "open-asset"}" data-v="${c.id}"><div class="grow"><b>${esc(c.name)}</b><div class="sub mono">${c.id}</div></div>${chip(c.isNew ? "חדש" : "עודכן", c.isNew ? "ok" : "info")}</div>`).join("")}`;
      foot = btn("סגור", "close", "", "ghost") + (sc.created.some((c) => c.t === "asset") ? btn("הדפס מדבקות", "modal", "labels:" + sc.created.filter((c) => c.t === "asset").map((c) => c.id).join(","), "pri") : (sc.created[0].t === "rent" ? btn("פתח את החוזה", "open-rent", sc.created[0].id, "pri") : btn("פתח את הרכב", "open-veh", sc.created[0].id, "pri")));
    }
    return wrapModal("סריקת מסמך", body, foot, true);
  }
  async function saveScan() {
    const sc = U.sc; const r = sc.review; const thumb = await thumbOf(sc.preview); const created = [];
    if (r.kind === "lease") {
      ensureRentals(); const L = r.lease; const g = (k) => String(fv("sc-r-" + k, L[k]) || "").trim(); const n = (k) => +g(k).replace(/[^\d.]/g, "") || 0;
      if (!g("property") || !g("party")) return toast("חסר נכס או צד שני", "bad");
      const dir = fv("sc-r-direction", L.direction); const id = "RC-" + String(S.rentals.length + 1).padStart(2, "0");
      const rec = { id, dir, property: g("property"), loc: null, party: g("party"), contact: "", from: g("from") || iso(TODAY), to: g("to") || addMonths(iso(TODAY), 24), rent: n("rent"), index: g("index") || "—", area: n("area"), options: g("option_until") ? [{ until: g("option_until"), notice: g("option_notice") || g("to"), state: "open" }] : [], guarantee: n("guarantee_amount") ? { kind: "ערבות בנקאית", amount: n("guarantee_amount"), until: g("guarantee_until") || g("to") } : null, deposit: 0, policy: null, tenantIns: null, payments: [] };
      if (dir === "out") rec.payments = Array.from({ length: 12 }, (_, i) => ({ due: addMonths(rec.from, i), amount: rec.rent, paid: false }));
      S.rentals.push(rec);
      S.docs.unshift({ id: "DOC-" + (S.docs.length + 100), kind: "חוזה חתום", name: `הסכם שכירות · ${rec.property}`, date: iso(TODAY), expiry: rec.to, refs: [{ t: "rent", id }], thumb, by: sc.ai ? "Claude" : "הדמיה" });
      act(`חוזה שכירות ${id} נקלט מסריקה: ${rec.property}`); sc.doneTitle = `נוצר חוזה ${id} · ${rec.property}`; created.push({ t: "rent", id, name: rec.property, isNew: true });
    } else if (r.kind === "vehicle") {
      const g = (k) => String(fv("sc-" + k, r.vehicle[k]) || "").trim();
      const plate = g("plate"); if (!/^\d{2,3}-\d{2,3}-\d{2,3}$/.test(plate)) return toast("מספר רכב בפורמט 12-345-67", "bad");
      const until = g("valid_until"); let v = VE(plate); const isNew = !v;
      if (!v) { const pool = !!fv("sc-pool", true); v = { plate, model: `${g("make")} ${g("model")} ${g("year")}`.replace(/\s+/g, " ").trim(), owner: fv("sc-own", "חברה"), vendor: "—", driver: null, km: 0, test: until || "2027-01-01", policy: "POL-1", status: "pool", subs: [], tier: pool ? "מסחרי · מאגר" : "—", handovers: [] }; if (pool) { v.pool = true; v.lastPos = { place: "G2", lat: 31.73928, lng: 34.97122, acc: 5, at: isoLocal(now()) }; } S.vehicles.push(v); }
      else if (until) v.test = until;
      S.docs.unshift({ id: "DOC-" + (S.docs.length + 100), kind: "רישיון רכב", name: `רישיון רכב ${plate}`, date: iso(TODAY), expiry: until || null, refs: [{ t: "veh", id: plate }], thumb, by: sc.ai ? "Claude" : "הדמיה", fields: { ...r.vehicle } });
      act(`${isNew ? "רכב חדש נקלט" : "רכב עודכן"} מסריקת רישיון: ${plate}`); created.push({ t: "veh", id: plate, name: v.model, isNew }); sc.doneTitle = isNew ? `נוצר רכב ${plate}` : `רכב ${plate} עודכן`;
    } else {
      const iv = r.invoice; const g = (k) => String(fv("sc-i-" + k, iv[k]) || "").trim(); const date = g("date") || iso(TODAY); const ids = [];
      for (const l of iv.lines.filter((x) => x.include)) {
        const pre = PREFIX[l.type] || "AS"; const tool = TOOL_TYPES.includes(l.type);
        for (let k = 0; k < l.qty; k++) {
          const used = S.assets.filter((a) => a.id.startsWith(pre + "-")).map((a) => parseInt(a.id.split("-")[1], 10) || 0); const n = Math.max(0, ...used) + 1;
          const id = `${pre}-${String(n).padStart(pre === "IT" ? 5 : 4, "0")}`; const wm = parseInt(l.warranty_months, 10) || 0;
          S.assets.unshift({ id, name: [l.manufacturer, l.model].filter(Boolean).join(" ") || l.description, type: l.type || "אחר", status: "stock", holder: null, loc: tool ? "L21" : "L22", serial: l.serials[k] || "—", supplier: g("supplier"), bought: date, price: +l.unit_price || 0, warranty: wm ? addDays(date, Math.round(wm * 30.44)) : null, loanable: tool, attrs: { "חשבונית": g("number") } });
          S.moves.push({ asset: id, at: iso(TODAY), text: `נקלט מחשבונית ${g("number")} · ${g("supplier")}` }); ids.push(id); created.push({ t: "asset", id, name: l.description, isNew: true });
        }
      }
      if (!ids.length) return toast("סמנו לפחות שורה אחת כרכוש", "bad");
      S.docs.unshift({ id: "DOC-" + (S.docs.length + 100), kind: "חשבונית", name: `חשבונית ${g("number")} · ${g("supplier")}`, date, expiry: null, refs: ids.map((id) => ({ t: "asset", id })), thumb, by: sc.ai ? "Claude" : "הדמיה", fields: { supplier: g("supplier"), number: g("number"), total: g("total") } });
      act(`נקלטו ${ids.length} פריטים מחשבונית ${g("number")} (${g("supplier")})`); sc.doneTitle = `נוצרו ${ids.length} פריטים מחשבונית ${g("number")}`;
    }
    sc.created = created; sc.step = "done"; Object.keys(U.f).filter((k) => k.startsWith("sc-")).forEach((k) => delete U.f[k]); commit("נשמר");
  }
  function docsPanel(t, id, type, extraOk) {
    const docs = docsFor(t, id); const slots = (TYPE(type) && TYPE(type).docs) || SLOTS[type] || ["חשבונית"];
    return `<div class="slots">${slots.map((s) => { const ok = docs.some((d) => d.kind === s) || (extraOk && extraOk[s]); return `<span class="slot ${ok ? "ok" : "miss"}">${ok ? "✓" : "!"} ${esc(s)}${ok && extraOk && extraOk[s] && !docs.some((d) => d.kind === s) ? ` <small>(${esc(extraOk[s])})</small>` : ""}</span>`; }).join("")}</div>
      ${docs.map((d) => `<button class="docrow" data-a="modal" data-v="docview:${d.id}">${d.thumb ? `<img src="${d.thumb}" alt="">` : `<span class="docic">PDF</span>`}<span class="grow"><b>${esc(d.name)}</b><span class="sub">${esc(d.kind)} · ${fd(d.date)}${d.expiry ? ` · בתוקף עד ${fd(d.expiry)}` : ""}${d.by ? ` · נקרא ע"י ${esc(d.by)}` : ""}</span></span></button>`).join("") || empty("אין מסמכים בתיק.")}
      <div class="bar">${btn("צרף מסמך", "modal", `attach:${t}:${id}`, "")}${btn("סרוק מסמך חדש", "scan-open", "", "ghost")}</div>`;
  }

  /* ---------- item types: fields are data, not code ---------- */
  const CAPS = [["serial", "מספר סידורי"], ["warranty", "אחריות"], ["loan", "השאלה"], ["pm", "בדיקה תקופתית"], ["spec", "שליפת מפרט לפי דגם"], ["vehicle", "רכב (צי)"], ["insurance", "ביטוח"]];
  const FTYPES = [["text", "טקסט"], ["number", "מספר"], ["date", "תאריך"], ["select", "רשימה"], ["boolean", "כן/לא"]];
  const ROLES = [["id", "מזהה"], ["expiry", "תוקף"], ["label", "במדבקה"], ["report", "בדוחות"]];
  const TYPE = (n) => S.types.find((t) => t.name === n);
  function fieldLabel(type, k) { const t = TYPE(type); const f = t && t.fields.find((x) => x.k === k); return f ? f.l + (f.unit ? ` (${f.unit})` : "") : k; }
  function fieldInput(f, val, pre, filled) {
    const id = pre + f.k; const cls = filled && filled.includes(f.k) ? "filled" : "";
    let inner;
    if (f.t === "select") inner = `<select id="${id}" data-f="${id}" class="${cls}"><option value="">—</option>${(f.opts || []).map((o) => `<option ${String(val) === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    else if (f.t === "boolean") inner = `<select id="${id}" data-f="${id}" class="${cls}"><option value="">—</option><option ${val === "כן" || val === true ? "selected" : ""}>כן</option><option ${val === "לא" || val === false ? "selected" : ""}>לא</option></select>`;
    else inner = `<input id="${id}" data-f="${id}" class="${cls}" ${f.t === "date" ? 'type="date"' : f.t === "number" ? 'inputmode="decimal"' : ""} value="${esc(val == null ? "" : val)}">`;
    return field(`${esc(f.l)}${f.unit ? ` <span class="sub">(${esc(f.unit)})</span>` : ""}${f.req ? " *" : ""}${f.roles && f.roles.includes("expiry") ? ` <span class="tagx">תוקף</span>` : ""}`, inner, id);
  }
  V.types = function () {
    const sel = TYPE(U.typeSel) || S.types[0]; const ti = S.types.indexOf(sel);
    const used = (k) => S.assets.some((a) => a.type === sel.name && a.attrs && a.attrs[k] != null && a.attrs[k] !== "");
    const list = `<div class="panel tlist">${S.types.map((t) => `<button class="tree-i${t === sel ? " on" : ""}" data-a="typesel" data-v="${esc(t.name)}"><span>${esc(t.name)}</span><span class="sub">${t.fields.filter((f) => !f.archived).length} שדות · ${S.assets.filter((a) => a.type === t.name).length} פריטים</span></button>`).join("")}<div class="addline"><input id="nt-name" data-f="nt-name" placeholder="סוג חדש" value="${esc(fv("nt-name", ""))}" aria-label="שם סוג חדש">${btn("+", "type-add", "", "sm")}</div></div>`;
    const caps = `<div class="zchips">${CAPS.map(([k, l]) => `<button class="${sel.caps.includes(k) ? "on" : ""}" data-a="type-cap" data-v="${k}" aria-pressed="${sel.caps.includes(k)}">${l}</button>`).join("")}</div>`;
    const rows = sel.fields.map((f, i) => f.archived ? "" : `<tr><td><input id="tf-l-${i}" data-s="types.${ti}.fields.${i}.l" value="${esc(f.l)}" aria-label="שם השדה"></td><td><select id="tf-t-${i}" data-s="types.${ti}.fields.${i}.t" aria-label="סוג">${FTYPES.map(([k, l]) => `<option value="${k}" ${f.t === k ? "selected" : ""}>${l}</option>`).join("")}</select>${f.t === "select" ? `<input id="tf-o-${i}" class="opts-in" data-a2="tf-opts" data-v="${i}" value="${esc((f.opts || []).join(", "))}" placeholder="אפשרויות, מופרדות בפסיק" aria-label="אפשרויות">` : ""}</td><td><input id="tf-u-${i}" class="w80" data-s="types.${ti}.fields.${i}.unit" value="${esc(f.unit || "")}" aria-label="יחידה"></td><td><input type="checkbox" id="tf-r-${i}" data-a="tf-req" data-v="${i}" ${f.req ? "checked" : ""} aria-label="חובה"></td><td><div class="roles">${ROLES.map(([k, l]) => `<button class="${(f.roles || []).includes(k) ? "on" : ""}" data-a="tf-role" data-v="${i}:${k}">${l}</button>`).join("")}</div></td><td class="acts">${btn("↑", "tf-move", i + ":-1", "sm ghost icon", 'aria-label="למעלה"')}${btn("↓", "tf-move", i + ":1", "sm ghost icon", 'aria-label="למטה"')}${btn(used(f.k) ? "לארכיון" : "מחק", "tf-del", i, "sm ghost")}</td></tr>`).join("");
    const arch = sel.fields.filter((f) => f.archived);
    const preview = `<div class="form prev">${field("שם הפריט *", `<input disabled placeholder="למשל: ${esc(sel.name)} …">`)}${sel.caps.includes("spec") ? `<div class="specrow"><input disabled placeholder="דגם"><button class="btn" disabled>שלוף מפרט</button></div>` : ""}<div class="g2">${sel.fields.filter((f) => !f.archived).map((f) => fieldInput(f, "", "pv-", [])).join("")}${sel.caps.includes("serial") ? field("מספר סידורי", `<input disabled>`) : ""}${sel.caps.includes("warranty") ? field("אחריות (חודשים)", `<input disabled>`) : ""}</div>${sel.caps.includes("loan") ? `<label class="chk"><input type="checkbox" disabled checked> זמין להשאלה</label>` : ""}<div class="slots">${sel.docs.map((d) => `<span class="slot miss">! ${esc(d)}</span>`).join("")}</div></div>`;
    return head(`סוגי פריטים ושדות`, `כל סוג מגדיר את השדות, היכולות והמסמכים שלו. הטופס של "פריט חדש", הייבוא, המדבקה והכרטיס נבנים מכאן.`, "") +
      `<div class="typegrid">${list}<div class="stack"><section class="panel"><div class="row"><div class="grow"><h2>${esc(sel.name)}</h2><div class="sub">קטגוריה: ${esc(sel.cat)}</div></div></div><h3>יכולות</h3>${caps}<p class="sub">יכולת מביאה שדות והתנהגות מוכנים: אחריות נכנסת ללוח התוקפים, השאלה מאפשרת הוצאה בסריקה, שליפת מפרט ממלאת שדות לפי דגם.</p></section>
      <section class="panel"><h2>שדות</h2><div class="tbl"><table class="fields"><thead><tr><th>שם</th><th>סוג</th><th>יחידה</th><th>חובה</th><th>תפקיד</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><div class="bar">${btn("+ שדה", "tf-add", "", "")}</div>${arch.length ? `<p class="sub">בארכיון (הערכים נשמרים בפריטים): ${arch.map((f) => esc(f.l)).join(", ")} ${btn("שחזר", "tf-unarch", "", "sm ghost")}</p>` : ""}<p class="sub">"מזהה" = עמודה ברשימה וחיפוש · "תוקף" = נכנס ללוח התוקפים עם תזכורות · "במדבקה" = מודפס על המדבקה · "בדוחות" = עמודה בייצוא. כל שינוי נשמר כגרסה של הסוג.</p></section>
      <section class="panel"><h2>מסמכים בתיק</h2><div class="slots">${sel.docs.map((d, i) => `<span class="slot ok">${esc(d)} <button class="x sm" data-a="tdoc-del" data-v="${i}" aria-label="הסר">✕</button></span>`).join("")}</div><div class="addline"><select id="tdoc" data-f="tdoc" aria-label="מסמך">${DOC_KINDS.map((k) => `<option>${k}</option>`).join("")}</select>${btn("+ מסמך", "tdoc-add", "", "sm")}</div></section></div>
      <section class="panel"><h2>תצוגה מקדימה</h2><p class="sub">כך ייראה הטופס בפתיחת ${esc(sel.name)} חדש</p>${preview}</section></div>`;
  };
  const SPEC_CANNED = [
    [/latitude\s*74[45]0/i, { manufacturer: "Dell", model: "Latitude 7450", name: "Dell Latitude 7450", warranty_months: 36, fields: { cpu: "Intel Core Ultra 7 165U", ram: "16GB", storage: "512GB SSD", screen: 14, os: "Windows 11 Pro" } }],
    [/ddf485/i, { manufacturer: "Makita", model: "DDF485", name: "מברגה נטענת Makita DDF485", warranty_months: 24, fields: { volt: 18, battery: "Li-ion 18V LXT", torque: 50 } }],
    [/m507/i, { manufacturer: "HP", model: "LaserJet Enterprise M507dn", name: "HP LaserJet M507dn", warranty_months: 12, fields: { tech: "לייזר", color: "לא", network: "כן", toner: "HP 89A (CF289A)" } }],
    [/glm\s*50/i, { manufacturer: "Bosch", model: "GLM 50 C", name: "מד לייזר Bosch GLM 50", warranty_months: 24, fields: { range: 50 } }],
    [/p2725h/i, { manufacturer: "Dell", model: "P2725H", name: "מסך Dell 27 P2725H", warranty_months: 36, fields: { size: 27, res: "1920×1080", ports: "HDMI, DisplayPort, USB-C" } }],
  ];
  async function specLookup() {
    const type = TYPE(fv("n-type", "מחשב נייד")); const q = `${U.f["n-make"] || ""} ${U.f["n-model"] || ""}`.trim();
    if (!q) return toast("כתבו דגם קודם", "bad");
    U.f.specState = "loading"; render();
    let res = null, ai = false;
    const sample = await getSample();
    if (sample) {
      const keys = type.fields.filter((f) => !f.archived).map((f) => `"${f.k}": ${f.t === "select" ? `one of ${JSON.stringify(f.opts)}` : f.t === "boolean" ? `"כן" or "לא"` : f.t === "number" ? `number${f.unit ? " in " + f.unit : ""}` : f.t === "date" ? "YYYY-MM-DD" : "string"} (${f.l})`).join(", ");
      try { res = await sample.json(`Product model typed by a user: "${q}". Asset type: ${type.name}. Using the manufacturer's published specifications for this exact model, fill the fields below. Reply with only JSON: {"found":true,"manufacturer":"","model":"","name":"short product name","warranty_months":number|null,"fields":{${keys}}}. Use null for any value you are not sure of. If you do not recognise the model, reply {"found":false}.`, { cache: { gcTime: 86400000 } }); ai = true; }
      catch (e) { if (e && e.code === "rate_limited") { U.f.specState = "err"; U.f.specMsg = "יותר מדי בקשות. נסו שוב בעוד דקה."; return render(); } }
    }
    if (!res) { const c = SPEC_CANNED.find(([re]) => re.test(q)); res = c ? { found: true, ...c[1] } : { found: false }; }
    if (!res || res.found === false) { U.f.specState = "err"; U.f.specMsg = `לא נמצא מפרט ל"${q}". בדקו את הדגם או מלאו ידנית.`; return render(); }
    const filled = [];
    Object.entries(res.fields || {}).forEach(([k, v]) => { if (v != null && v !== "" && type.fields.some((f) => f.k === k)) { U.f["nf-" + k] = String(v); filled.push(k); } });
    if (res.manufacturer && !U.f["n-make"]) U.f["n-make"] = res.manufacturer;
    if (res.name && !U.f["n-name"]) { U.f["n-name"] = res.name; filled.push("name"); }
    if (res.warranty_months) { U.f["n-war"] = String(res.warranty_months); filled.push("war"); }
    U.f.specFilled = filled; U.f.specState = ai ? "ai" : "demo"; render();
  }
  function addAssetModal() {
    const tname = fv("n-type", "מחשב נייד"); const type = TYPE(tname) || S.types[0]; const filled = U.f.specFilled || [];
    if (type.caps.includes("vehicle")) return wrapModal("פריט חדש", `<div class="g2">${field("סוג", typeSelect(tname), "n-type")}</div><div class="callout"><b>רכב נקלט לצי הרכב</b><p>סרקו רישיון רכב והשדות יתמלאו לבד, או פתחו רכב ידנית.</p></div>`, btn("ביטול", "close", "", "ghost") + btn("רכב ידני", "modal", "addveh", "") + btn("סריקת רישיון רכב", "scan-open", "", "pri"), false);
    const st = U.f.specState;
    const body = `<div class="newphoto">${U.f.nPhoto ? `<img class="ppic big" src="${U.f.nPhoto}" alt="תמונת המוצר">` : `<span class="ppic ph big">${icon("camera", "pico")}<small>עוד אין תמונה</small></span>`}<div><b>תמונת המוצר</b><p class="sub">צלמו את המוצר — זו תהיה התצוגה המקדימה שלו בכל המסכים.</p><label class="btn ${U.f.nPhoto ? "" : "pri"} filebtn">📷 ${U.f.nPhoto ? "צלם שוב" : "צלם את המוצר"}<input type="file" accept="image/*" capture="environment" id="n-photo" data-a2="newphoto"></label></div></div>
      <button class="scanhint" data-a="scan-open"><b>יש חשבונית או רישיון רכב?</b><span>סרקו אותם והשדות יתמלאו לבד ←</span></button>
      <div class="g2">${field("סוג", typeSelect(tname), "n-type")}${field("קוד", inp("n-id", fv("n-id", nextCode(tname))), "n-id")}</div>
      ${type.caps.includes("spec") ? `<div class="specbox"><div class="g2">${field("יצרן", inp("n-make", fv("n-make", "")), "n-make")}${field("דגם", inp("n-model", fv("n-model", ""), 'placeholder="למשל Latitude 7450"'), "n-model")}</div><div class="bar">${btn(st === "loading" ? "מחפש מפרט…" : "שלוף מפרט לפי הדגם", "spec-fill", "", "pri", st === "loading" ? "disabled" : "")}${st === "ai" ? chip("המפרט נשלף ע\"י Claude — בדקו את השדות הכחולים", "info") : st === "demo" ? chip("מפרט מוכן מראש (הדמיה)", "mute") : st === "err" ? chip(U.f.specMsg || "לא נמצא", "warn") : `<span class="sub">השדות יתמלאו לבד לפי המפרט של היצרן</span>`}</div></div>` : ""}
      ${field("שם הפריט *", `<input id="n-name" data-f="n-name" class="${filled.includes("name") ? "filled" : ""}" value="${esc(fv("n-name", ""))}">`, "n-name")}
      <div class="g2">${type.fields.filter((f) => !f.archived).map((f) => fieldInput(f, fv("nf-" + f.k, ""), "nf-", filled)).join("")}${type.caps.includes("serial") ? field("מספר סידורי", inp("n-serial", fv("n-serial", "")), "n-serial") : ""}${type.caps.includes("warranty") ? field("אחריות (חודשים)", `<input id="n-war" data-f="n-war" inputmode="numeric" class="${filled.includes("war") ? "filled" : ""}" value="${esc(fv("n-war", ""))}">`, "n-war") : ""}${field("מחיר", inp("n-price", fv("n-price", ""), 'inputmode="numeric"'), "n-price")}${field("מיקום", `<select id="n-loc" data-f="n-loc">${locOpts(fv("n-loc", type.caps.includes("loan") ? "L21" : "L22"))}</select>`, "n-loc")}</div>
      ${type.caps.includes("loan") ? `<label class="chk"><input type="checkbox" id="n-loan" data-f="n-loan" ${fv("n-loan", true) ? "checked" : ""}> זמין להשאלה</label>` : ""}
      <div class="slots">${type.docs.map((d) => `<span class="slot miss">! ${esc(d)}</span>`).join("")}<span class="sub">מסמכים לצרף אחרי השמירה</span></div>`;
    return wrapModal(`פריט חדש · ${type.name}`, body, btn("ביטול", "close", "", "ghost") + btn("שמור והדפס מדבקה", "do-addasset", "", "pri"), true);
  }
  function typeSelect(cur) { return `<select id="n-type" data-a2="n-type">${S.types.map((t) => `<option ${t.name === cur ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select>`; }
  function nextCode(tname) { const pre = PREFIX[tname] || "AS"; const used = S.assets.filter((a) => a.id.startsWith(pre + "-")).map((a) => parseInt(a.id.split("-")[1], 10) || 0); return `${pre}-${String(Math.max(0, ...used) + 1).padStart(pre === "IT" ? 5 : 4, "0")}`; }

  /* ---------- odometer: monthly reading for assigned cars, photo read by Claude ---------- */
  const MONTH = iso(TODAY).slice(0, 7);
  const lastRead = (plate) => S.kmReads.filter((r) => r.plate === plate).sort((a, b) => (a.at < b.at ? 1 : -1))[0];
  const readThisMonth = (plate) => S.kmReads.some((r) => r.plate === plate && r.at.slice(0, 7) === MONTH);
  async function drawOdo(value) {
    try { await document.fonts.load("700 40px 'IBM Plex Mono'"); } catch (e) { /* fallback */ }
    const c = document.createElement("canvas"); c.width = 900; c.height = 500; const x = c.getContext("2d");
    const g = x.createRadialGradient(450, 250, 40, 450, 250, 520); g.addColorStop(0, "#1d232b"); g.addColorStop(1, "#06080b"); x.fillStyle = g; x.fillRect(0, 0, 900, 500);
    const gauge = (cx, lab) => { x.strokeStyle = "#3a4654"; x.lineWidth = 10; x.beginPath(); x.arc(cx, 230, 150, Math.PI * 0.8, Math.PI * 2.2); x.stroke(); x.strokeStyle = "#e85d3a"; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, 230); x.lineTo(cx - 90, 160); x.stroke(); x.fillStyle = "#8b98a8"; x.font = "500 22px Arial"; x.textAlign = "center"; x.fillText(lab, cx, 300); };
    gauge(200, "x1000 rpm"); gauge(700, "km/h");
    x.fillStyle = "#0d1a14"; x.fillRect(300, 330, 300, 110); x.strokeStyle = "#2b3a33"; x.lineWidth = 2; x.strokeRect(300, 330, 300, 110);
    x.fillStyle = "#9ff5c8"; x.textAlign = "right"; x.font = "700 52px 'IBM Plex Mono', monospace"; x.fillText(String(value).padStart(6, "0"), 545, 395); x.font = "500 22px Arial"; x.fillText("km", 590, 395);
    x.font = "500 20px 'IBM Plex Mono', monospace"; x.fillStyle = "#6fbf97"; x.fillText("TRIP A  " + (Math.random() * 400 + 20).toFixed(1), 590, 428);
    x.fillStyle = "#c7d0da"; x.font = "500 22px Arial"; x.textAlign = "center"; x.fillText("21°C   08:12", 450, 300);
    const blob = await new Promise((r) => c.toBlob(r, "image/png")); return { blob, url: c.toDataURL("image/jpeg", 0.85) };
  }
  async function readOdo(blob, fallback) {
    const sample = await getSample(); let lim = null; if (sample) lim = await sample.limits().catch(() => null);
    if (!sample || !lim || !lim.images) return fallback != null ? { km: fallback, ai: false } : { err: "קריאת תמונה לא זמינה כאן. הקלידו את הק\"מ." };
    try { const r = await sample.json(`The attached photo shows a car dashboard. Read the ODOMETER total (the total kilometres, not the trip meter, not the speed). Reply with only JSON {"km": integer or null, "confidence": 0..1}.`, { images: [blob], modelTier: "default" }); if (r && Number.isFinite(+r.km) && +r.km > 0) return { km: Math.round(+r.km), ai: true, conf: r.confidence }; return { err: "לא הצלחתי לקרוא את המונה. צלמו קרוב יותר או הקלידו." }; }
    catch (e) { if (fallback != null && e && ["not_granted", "sampling_disabled", "images_unavailable", "capability_disabled"].includes(e.code)) return { km: fallback, ai: false }; return { err: e && e.code === "not_granted" ? "לא אישרת קריאת תמונה. הקלידו את הק\"מ." : "הקריאה נכשלה. נסו שוב או הקלידו." }; }
  }
  function odoCard(me) {
    const v = S.vehicles.find((x) => x.driver === me && !x.pool); if (!v) return "";
    const O = U.odo && U.odo.who === me ? U.odo : null; const lr = lastRead(v.plate);
    if (readThisMonth(v.plate) && !O) { const r = S.kmReads.filter((x) => x.plate === v.plate && x.at.slice(0, 7) === MONTH).pop(); return `<div class="tile"><div class="row"><div class="grow"><b>ק"מ נובמבר דווח ✓</b><div class="sub">${v.plate} · ${r.km.toLocaleString("he-IL")} ק"מ · ${fd(r.at)}</div></div></div></div>`; }
    const asked = (S.botState[me] || {}).odoAskedAt;
    if (!O) return `<div class="tile hl">${asked ? `<div class="callout info"><p>📩 תפעול ביקש בוואטסאפ ב-${esc(asked)} לצלם את לוח המחוונים. אפשר לדווח כאן או שם — הבקשה תיסגר בשניהם.</p></div>` : ""}<span class="sub">דיווח חודשי · נובמבר</span><b>מה הק"מ ברכב ${v.plate}?</b><span class="sub">דיווח אחרון: ${lr ? `${lr.km.toLocaleString("he-IL")} ק"מ ב-${fd(lr.at)}` : "—"}</span><div class="acts col"><label class="btn pri big filebtn">צלם את לוח המחוונים<input type="file" accept="image/*" capture="environment" id="odo-file" data-a2="odofile" data-v="${me}"></label>${btn("תמונה לדוגמה", "odo-sample", me, "")}${btn("הקלדה ידנית", "odo-manual", me, "ghost")}</div></div>`;
    if (O.step === "reading") return `<div class="tile hl">${O.preview ? `<img class="docimg" src="${O.preview}" alt="לוח המחוונים">` : ""}<div class="loading"><span class="spin"></span> קורא את המונה…</div></div>`;
    const jump = lr && O.km ? O.km - lr.km : 0;
    return `<div class="tile hl">${O.preview ? `<img class="docimg" src="${O.preview}" alt="לוח המחוונים">` : ""}${O.err ? `<div class="callout bad"><p>${esc(O.err)}</p></div>` : O.ai ? chip("נקרא מהתמונה ע\"י Claude — בדקו", "info") : O.preview ? chip("הדמיה — בלי AI", "mute") : ""}${field(`ק"מ ברכב ${v.plate}`, `<input id="odo-km" data-f="odo-km" inputmode="numeric" class="${O.ai ? "filled" : ""}" value="${esc(fv("odo-km", O.km || ""))}">`, "odo-km")}${lr && jump > 6000 ? `<p class="sub bad">קפיצה של ${jump.toLocaleString("he-IL")} ק"מ מהדיווח הקודם — בדקו שהמספר נכון.</p>` : ""}<div class="acts col">${btn("שלח דיווח", "odo-save", me, "pri big")}${btn("ביטול", "odo-cancel", "", "ghost")}</div></div>`;
  }

  /* ---------- accidents (vehicle file) ---------- */
  function whoDrove(plate, at) { const h = whoHad(plate, at); return h ? { emp: h.emp, how: `לפי ${h.src}` } : { emp: "", how: "לא נמצא מי נהג — בחרו ידנית" }; }
  function accidentRow(a, withVeh) {
    const cl = a.claim && S.claims.find((c) => c.id === a.claim);
    return `<div class="acc"><div class="row"><span class="sev ${a.injuries ? "bad" : a.third ? "warn" : ""}"></span><div class="grow"><b>${fd(a.at)} ${a.at.slice(11, 16)} · ${esc(a.place)}</b><div class="sub">${withVeh ? `<button class="lnk mono" data-a="open-veh" data-v="${a.plate}">${a.plate}</button> · ` : ""}נהג/ת: ${a.emp ? `<button class="lnk" data-a="open-emp" data-v="${a.emp}">${esc(en(a.emp))}</button>` : "לא ידוע"} · אחריות: ${esc(a.fault)}${a.third ? " · מעורב צד ג'" : ""}${a.police ? " · דוח משטרה" : ""}${a.injuries ? " · נפגעים" : ""}</div></div><span class="mono sub">${a.id}</span></div><p>${esc(a.summary)}</p><div class="chips">${cl ? chip(`תביעה ${cl.id} · ${cl.status}`, "info") : ""}${a.ticket ? `<button class="lnk" data-a="ticket" data-v="${a.ticket}">קריאת תיקון ${a.ticket}</button>` : ""}<span class="sub">דווח ע"י ${esc(en(a.by))} · ${esc(a.source)}</span>${accMissing(a) ? chip("חסרים פרטים", "warn") + btn("השלם פרטים", "modal", "accedit:" + a.id, "sm") : ""}${!a.claim ? btn("פתח תביעה בביטוח", "acc-claim", a.id, "sm ghost") : ""}</div>${(a.photos || []).length ? photoRow(a.photos, `ac|${a.id}`) : ""}</div>`;
  }
  function accidentsPanel(plate) { const list = S.accidents.filter((a) => a.plate === plate).sort((x, y) => (x.at < y.at ? 1 : -1)); return `<div class="panel"><div class="row"><div class="grow"><h2>תאונות <span class="cnt">${list.length}</span></h2></div>${btn("דיווח תאונה", "modal", "accident:" + plate, "")}</div>${list.map((a) => accidentRow(a, false)).join("") || empty("לא דווחו תאונות לרכב הזה.")}</div>`; }

  /* ---------- leasing km pool ---------- */
  function contractCalc(c) {
    const vs = S.vehicles.filter((v) => v.contract === c.id);
    const frac = Math.min(1, Math.max(0.02, (TODAY - pd(c.start)) / (365 * 864e5)));
    const rows = vs.map((v) => { const used = v.km - v.kmStart; const allowTD = c.annualKm * frac; const proj = used / frac; return { v, used, allowTD, pct: used / allowTD, proj }; });
    const bank = c.banks.reduce((s, b) => s + b.km, 0);
    const annual = c.annualKm * vs.length + bank; const free = annual * (1 + c.tolerance / 100);
    const projected = rows.reduce((s, r) => s + r.proj, 0);
    let excess = 0;
    if (c.pooled) excess = Math.max(0, projected - free);
    else excess = rows.reduce((s, r) => s + Math.max(0, r.proj - c.annualKm * (1 + c.tolerance / 100)), 0);
    rows.forEach((r) => { r.state = r.pct > 1 + c.tolerance / 100 ? (c.pooled && excess === 0 ? "covered" : "over") : r.pct > 1 ? "tol" : "ok"; });
    return { vs, rows, frac, annual, free, projected, excess, cost: excess * c.rate, usedTotal: rows.reduce((s, r) => s + r.used, 0), allowTD: annual * frac, bank, state: excess > 0 ? "bad" : projected > annual ? "warn" : "ok" };
  }
  const KMST = { ok: ["בתוך המכסה", "ok"], tol: ["מעל המכסה · בתוך ה-%", "warn"], covered: ["חורג · מכוסה מהמאגר", "info"], over: ["חורג", "bad"] };
  function kmTab() {
    const out = S.contracts.map((c, ci) => {
      const k = contractCalc(c); const pctBar = Math.min(100, (k.projected / k.free) * 100); const annBar = Math.min(100, (k.annual / k.free) * 100);
      return `<section class="panel"><div class="row"><div class="grow"><h2>${esc(c.name)}</h2><div class="sub">${k.vs.length} רכבים · מ-${fd(c.start)} · עברו ${Math.round(k.frac * 100)}% מהשנה</div></div>${chip(k.state === "bad" ? `צפויה חריגה של ${Math.round(k.excess).toLocaleString("he-IL")} ק"מ` : k.state === "warn" ? "מעל המכסה, בתוך הסבולת" : "בתוך המכסה", k.state === "bad" ? "bad" : k.state === "warn" ? "warn" : "ok")}</div>
        <div class="kset"><label class="fld"><span>ק"מ שנתי לרכב</span><input id="c-km-${ci}" type="number" data-s="contracts.${ci}.annualKm" data-num="1" data-sr="1" value="${c.annualKm}"></label><label class="fld"><span>סבולת חריגה</span><input id="c-tol-${ci}" type="number" data-s="contracts.${ci}.tolerance" data-num="1" data-sr="1" value="${c.tolerance}"> </label><label class="fld"><span>תעריף לק"מ חריג (₪)</span><input id="c-rate-${ci}" type="number" step="0.01" data-s="contracts.${ci}.rate" data-num="1" data-sr="1" value="${c.rate}"></label><label class="fld"><span>וואטסאפ שירות של ${esc(c.vendor)}</span><input id="c-wa-${ci}" data-s="contracts.${ci}.wa" value="${esc(c.wa || "")}" placeholder="למשל 050-0000000"></label><label class="chk"><input type="checkbox" id="c-pool-${ci}" data-a="c-pool" data-v="${ci}" ${c.pooled ? "checked" : ""}> מאגר משותף לכל רכבי החוזה</label></div>
        <div class="kmbar" aria-label="ניצול צפוי"><i class="ann" style="width:${annBar}%"></i><i class="proj ${k.state}" style="width:${pctBar}%"></i></div>
        <div class="kmleg"><span>צפי לסוף השנה: <b>${Math.round(k.projected).toLocaleString("he-IL")}</b> ק"מ</span><span>מכסה: ${k.annual.toLocaleString("he-IL")}${k.bank ? ` (כולל בנק ${k.bank.toLocaleString("he-IL")})` : ""}</span><span>עם סבולת ${c.tolerance}%: ${Math.round(k.free).toLocaleString("he-IL")}</span>${k.excess ? `<span class="bad">עלות צפויה: ${money(Math.round(k.cost))}</span>` : ""}</div>
        ${k.excess ? `<div class="callout bad"><b>כדאי להוסיף בנק ק"מ אצל ${esc(c.vendor)}</b><p>בקצב הנוכחי ${c.pooled ? "המאגר" : "רכבי החוזה"} יחרגו ב-${Math.round(k.excess).toLocaleString("he-IL")} ק"מ מעבר ל-${c.tolerance}% הסבולת. בתעריף ${c.rate} ₪ זה ${money(Math.round(k.cost))}. בנק מראש בדרך כלל זול יותר.</p>${btn("הוסף בנק ק\"מ", "modal", "kmbank:" + c.id, "pri")}</div>` : ""}
        <div class="tbl"><table><thead><tr><th>רכב</th><th>נהג</th><th>מתחילת החוזה</th><th>מכסה עד היום</th><th>ניצול</th><th>צפי שנתי</th><th>דיווח נובמבר</th><th>מצב</th></tr></thead><tbody>${k.rows.map((r) => `<tr class="click" data-a="open-veh" data-v="${r.v.plate}"><td class="mono">${r.v.plate}<div class="sub">${esc(r.v.model)}</div></td><td>${esc(en(r.v.driver || r.v.plannedTo))}</td><td class="num">${r.used.toLocaleString("he-IL")}</td><td class="num">${Math.round(r.allowTD).toLocaleString("he-IL")}</td><td><div class="minibar"><i class="${r.state}" style="width:${Math.min(100, r.pct * 70)}%"></i></div><span class="num">${Math.round(r.pct * 100)}%</span></td><td class="num">${Math.round(r.proj).toLocaleString("he-IL")}</td><td>${readThisMonth(r.v.plate) ? chip("דווח", "ok") : r.v.driver ? `${chip("חסר", "warn")} ${btn("תזכורת", "odo-remind", r.v.plate, "sm ghost")}` : "—"}</td><td>${chip(KMST[r.state][0].replace("%", c.tolerance + "%"), KMST[r.state][1])}</td></tr>`).join("")}</tbody></table></div>
        ${c.banks.length ? `<p class="sub">בנקים שנוספו: ${c.banks.map((b) => `${b.km.toLocaleString("he-IL")} ק"מ (${fd(b.at)})`).join(" · ")}</p>` : ""}</section>`;
    }).join("");
    return `<div class="bar">${btn("שלח בקשת דיווח בבוט לכל מי שלא דיווח", "odo-remind-all", "", "")}</div><p class="sub">הנתונים מגיעים מדיווחי הק"מ החודשיים של העובדים (תמונה של לוח המחוונים) וממסירות והחזרות. ההגדרות לכל חוזה נשמרות ומשפיעות מיד על החישוב.</p>${out}`;
  }

  /* ---------- service plan: every N km or M months, whichever first ---------- */
  const SVC_LAST = { "12-345-67": [50000, "2026-04-10"], "71-500-22": [20000, "2026-05-12"], "11-222-33": [20000, "2026-10-20"], "44-555-66": [10000, "2026-06-03"], "77-888-99": [20000, "2026-07-21"], "98-765-43": [40000, "2026-08-14"], "45-678-90": [80000, "2026-03-02"], "33-221-10": [132800, "2026-06-30"], "81-777-12": [30000, "2026-05-05"], "62-410-88": [50000, "2025-11-15"] };
  function ensureMaint() {
    S.contracts.forEach((c, i) => { if (c.wa === undefined) c.wa = i === 0 ? "050-0000001 (הדמיה)" : ""; });
    if (!S.maint) S.maint = { warn: 750, phone: "*6020" };
    if (!S.maint.items) S.maint.items = [{ name: "טיפול תקופתי", km: S.maint.km || 10000, months: "" }];
    if (!S.services) { S.services = []; Object.entries(SVC_LAST).forEach(([p, [km, at]]) => { if (VE(p)) S.services.push({ plate: p, at, km, garage: "מוסך מורשה", by: "e1", kind: "טיפול תקופתי" }); }); }
    S.vehicles.forEach((v) => { if (v.plan && !v.plan.items) v.plan = { items: [{ name: "טיפול תקופתי", km: v.plan.km, months: v.plan.months || "" }] }; });
    S.vehicles.forEach((v) => { if (v.plate === "44-555-66" && v.plan === undefined) v.plan = { items: [{ name: "טיפול תקופתי", km: 15000, months: "" }, { name: "טיפול גדול", km: 45000, months: "" }] }; if (v.plate === "71-500-22" && v.appt === undefined) v.appt = "2026-12-02"; });
  }
  function addMonths(s, m) { const d = pd(s); d.setMonth(d.getMonth() + m); return iso(d); }
  function pace(v) {
    const r = S.kmReads.filter((x) => x.plate === v.plate).sort((a, b) => (a.at < b.at ? -1 : 1));
    if (r.length >= 2) { const a = r[0], b = r[r.length - 1]; const d = (pd(b.at) - pd(a.at)) / 864e5; if (d > 5 && b.km > a.km) return (b.km - a.km) / d; }
    if (v.contract && v.kmStart != null) { const c = S.contracts.find((x) => x.id === v.contract); const d = (TODAY - pd(c.start)) / 864e5; if (d > 5) return (v.km - v.kmStart) / d; }
    return 60;
  }
  const SVCST = { ok: ["תקין", "ok"], soon: ["מתקרב", "warn"], due: ["צריך תור", "bad"], late: ["באיחור", "bad"], booked: ["נקבע תור", "info"] };
  const svcChip = (v, s) => { s = s || svc(v); return s.booked ? chip(`תור ${fd(v.appt)}`, "info") : chip(SVCST[s.st][0], SVCST[s.st][1]); };
  const contractPhone = (v) => (v.contract && S.contracts.find((c) => c.id === v.contract).phone) || S.maint.phone;
  function afterKm(v) {
    const s = svc(v); const lvl = { ok: 0, soon: 1, due: 2, late: 3 }[s.st];
    if (lvl >= 2 && lvl > (v.svcNotified || 0) && !s.booked && v.contract && v.driver) { const c0 = S.contracts.find((x) => x.id === v.contract); const lc = lchat(v.plate); if (c0 && c0.wa && (!lc || ["booked", "done"].includes(lc.st))) { pushChat(v.driver, `שלום ${en(v.driver).split(" ")[0]}, הגעת לסף הקילומטרים ברכב ${v.plate} (${v.km.toLocaleString("he-IL")} ק"מ · ${s.name} ${s.nextKm.toLocaleString("he-IL")}) 🔧\nשלחתי בקשה למוקד ${c0.vendor} לתיאום טיפול. אבדוק את היומן שלך ואציע רק מועדים שמתאימים לך.`); v.svcNotified = lvl; act(`טיפול ${s.nextKm.toLocaleString("he-IL")} ברכב ${v.plate}: נפתח תיאום אוטומטי מול ${c0.vendor}`); startLeasingChat(v.plate); return; } }
    if (lvl > (v.svcNotified || 0) && !s.booked) {
      const to = v.driver || (openTrip(v.plate) || {}).emp;
      const msg = `${s.st === "soon" ? "מתקרב" : "הגיע זמן"} ${s.name} ${s.nextKm.toLocaleString("he-IL")} ברכב ${v.plate} 🔧\n${s.reason}.\nקבעו תור במוקד ${contractPhone(v)} ועדכנו אותי.`;
      if (to && v.driver) pushChat(to, msg, ["קבעתי תור ✅", "עוד לא"]);
      act(`טיפול ${s.nextKm.toLocaleString("he-IL")} ברכב ${v.plate}: ${SVCST[s.st][0]}${v.driver ? ` · נשלחה הודעה ל${en(v.driver)}` : " · רכב מאגר — לתפעול"}`);
      v.svcNotified = lvl;
    }
  }
  function saveReading(veh, emp, km, by, img, quiet) {
    S.kmReads.push({ plate: veh.plate, emp, at: iso(TODAY), km, by, ...(img ? { img } : {}) }); veh.km = Math.max(veh.km, km);
    if (!quiet) act(`${en(emp)} דיווח/ה ${km.toLocaleString("he-IL")} ק"מ ברכב ${veh.plate} (${by})`); afterKm(veh);
    const d = veh.driver; const bs = d && S.botState[d];
    if (bs && (bs.odo === veh.plate || (bs.odoConfirm && bs.odoConfirm.plate === veh.plate)) && !/^בוט/.test(by)) { bs.odo = null; bs.odoConfirm = null; bs.odoAskedAt = null; pushChat(d, `קיבלתי את הדיווח ${km.toLocaleString("he-IL")} ק"מ ברכב ${veh.plate} (${by}) ✅\nאין צורך לשלוח תמונה כאן.`); }
    if (bs && /^בוט/.test(by)) bs.odoAskedAt = null;
  }
  function askOdo(veh) {
    pushChat(veh.driver, `שלום ${en(veh.driver).split(" ")[0]}, עליך לעדכן קילומטראז' ברכב ${veh.plate} 🚗\nנא צלם/י את לוח המחוונים ושלח/י כאן את התמונה.`, ["📷 תמונה לדוגמה", "אקליד מספר"]);
    const bs = (S.botState[veh.driver] = S.botState[veh.driver] || {}); bs.odo = veh.plate; bs.odoAskedAt = stamp();
  }
  function svcTab() {
    const rows = S.vehicles.map((v) => ({ v, s: svc(v) })).sort((a, b) => ({ late: 0, due: 1, soon: 2, ok: 3 }[a.s.st] - { late: 0, due: 1, soon: 2, ok: 3 }[b.s.st]) || a.s.remKm - b.s.remKm);
    return `<section class="panel"><h2>תוכנית ברירת מחדל לכל הרכבים</h2>${planRows("def", S.maint.items)}<div class="kset"><label class="fld"><span>להתריע לפני (ק"מ)</span><input id="mt-w" type="number" data-s="maint.warn" data-num="1" data-sr="1" value="${S.maint.warn}"></label><label class="fld"><span>מוקד לקביעת תור</span><input id="mt-ph" data-s="maint.phone" data-sr="1" value="${esc(S.maint.phone)}"></label></div><div class="bar">${btn("שמור ברירת מחדל", "pl-save-def", "", "pri sm")}</div><p class="sub">כל שורה נספרת בנפרד מהטיפול האחרון מאותו סוג. בשורה עם חודשים — הקודם מבין ק"מ וזמן. רכב עם תוכנית משלו מסומן "מותאם". כל דיווח ק"מ (צילום חודשי, סיום נסיעה, מסירה) בודק את הסף מחדש.</p></section>
      <div class="tbl"><table><thead><tr><th>רכב</th><th>נהג</th><th>ק"מ</th><th>תוכנית</th><th>טיפול אחרון</th><th>הטיפול הבא</th><th>נשאר</th><th>צפי</th><th>מצב</th><th></th></tr></thead><tbody>${rows.map(({ v, s }) => `<tr class="${s.st === "late" || s.st === "due" ? (s.booked ? "" : "rbad") : s.st === "soon" && !s.booked ? "ropen" : ""}"><td><button class="lnk mono" data-a="open-veh" data-v="${v.plate}">${v.plate}</button><div class="sub">${esc(v.model)}</div></td><td>${v.driver ? esc(en(v.driver)) : chip("מאגר", "mute")}</td><td class="num">${v.km.toLocaleString("he-IL")}</td><td><span class="sub">${planText(s.plan)}</span> ${s.custom ? chip("מותאם", "info") : ""}</td><td class="num">${s.last.km.toLocaleString("he-IL")} · ${fd(s.last.at)}</td><td class="num">${esc(s.name)} · ${s.nextKm.toLocaleString("he-IL")}${s.nextDate ? ` <span class="sub">או ${fd(s.nextDate)}</span>` : ""}</td><td class="num ${s.remKm < 0 ? "bad" : ""}">${s.remKm.toLocaleString("he-IL")}</td><td>${fd(s.eta)}</td><td>${svcChip(v, s)}</td><td class="acts">${v.contract && s.st !== "ok" && !s.booked && !(lchat(v.plate) && !["booked", "done"].includes(lchat(v.plate).st)) ? btn("הזמן בוואטסאפ", "lc-start", v.plate, "sm pri") : ""}${lchat(v.plate) && !["booked", "done"].includes(lchat(v.plate).st) ? btn("בתיאום…", "open-veh", v.plate, "sm ghost") : ""}${s.st !== "ok" && !s.booked && !v.contract ? btn("נקבע תור", "modal", "svcappt:" + v.plate, "sm") : ""}${btn("בוצע טיפול", "modal", "svcdone:" + v.plate, "sm" + (s.st === "ok" ? " ghost" : ""))}${btn("תוכנית", "modal", "svcplan:" + v.plate, "sm ghost")}</td></tr>`).join("")}</tbody></table></div>`;
  }
  function svcPanel(v) {
    const s = svc(v); const hist = S.services.filter((x) => x.plate === v.plate).sort((a, b) => (a.at < b.at ? 1 : -1));
    return `<div class="panel"><div class="row"><div class="grow"><h2>טיפולים</h2><div class="sub">${s.custom ? "תוכנית מותאמת לרכב" : "תוכנית ברירת מחדל"}</div></div>${svcChip(v, s)}</div>
      <div class="plst">${s.items.map((e) => `<div class="row"><div class="grow"><b>${esc(e.name)}</b> <span class="sub">כל ${(+e.it.km).toLocaleString("he-IL")} ק"מ${+e.it.months ? ` או ${e.it.months} ח'` : ""}</span></div><span class="num">הבא ${e.nextKm.toLocaleString("he-IL")} · ${remTxt(e.remKm)}</span>${chip(SVCST[e.st][0], SVCST[e.st][1])}</div>`).join("")}</div>
      <p><b>הבא בתור: ${esc(s.name)} ב-${s.nextKm.toLocaleString("he-IL")} ק"מ</b>${s.nextDate ? ` או ${fd(s.nextDate)}` : ""} · ${remTxt(s.remKm)} ק"מ · צפי לפי הקצב (${Math.round(s.pace * 30).toLocaleString("he-IL")} ק"מ בחודש): ${fd(s.eta)}${v.appt && s.booked ? ` · תור נקבע ל-${fd(v.appt)}` : ""}</p>
      <div class="bar">${v.contract && (!lchat(v.plate) || ["booked", "done"].includes(lchat(v.plate).st)) && !s.booked ? btn("הזמן טיפול בוואטסאפ", "lc-start", v.plate, "pri") : ""}${s.st !== "ok" && !s.booked ? btn("נקבע תור ידנית", "modal", "svcappt:" + v.plate, "") : ""}${btn("בוצע טיפול", "modal", "svcdone:" + v.plate, s.booked ? "pri" : "")}${btn("ערוך תוכנית לרכב", "modal", "svcplan:" + v.plate, "ghost")}<span class="sub">מוקד: ${esc(contractPhone(v))}</span></div>
      ${v.appt && s.booked && v.apptTime ? `<p class="sub">תור: ${fd(v.appt)} ${v.apptTime} · ${esc(v.apptGarage || "")}</p>` : ""}${leasingThread(v.plate)}
      ${hist.map((h) => `<div class="row"><span class="mono">${fd(h.at)}</span><div class="grow">${esc(h.kind)} · ${h.km.toLocaleString("he-IL")} ק"מ · ${esc(h.garage)}</div>${h.doc ? `<button class="lnk" data-a="modal" data-v="docview:${h.doc}">מסמך</button>` : ""}</div>`).join("")}</div>`;
  }
  function svcTile(me) {
    const v = S.vehicles.find((x) => x.driver === me); if (!v) return ""; const s = svc(v); if (s.st === "ok") return "";
    if (s.booked) return `<div class="tile"><div class="row"><div class="grow"><b>תור ל${esc(s.name)} ${s.nextKm.toLocaleString("he-IL")} · ${fd(v.appt)}</b><div class="sub">${v.plate}</div></div>${btn("בוצע", "modal", "svcdone:" + v.plate, "sm")}</div></div>`;
    return `<div class="tile ${s.st === "soon" ? "hl" : "bad"}"><span class="sub">${v.plate}</span><b>${s.st === "soon" ? "מתקרב" : "הגיע זמן"} ${esc(s.name)} ${s.nextKm.toLocaleString("he-IL")}</b><span class="sub">${esc(s.reason)} · קבעו תור במוקד <b class="mono">${esc(contractPhone(v))}</b></span><div class="acts col">${btn("קבעתי תור", "modal", "svcappt:" + v.plate, "pri")}</div></div>`;
  }

  /* ---------- leasing service bot: our bot books the service with the leasing company's WhatsApp bot ---------- */
  const SLOTS4 = ["02.12 08:00", "03.12 10:30", "07.12 13:00"];
  function lchat(plate) { S.lchats = S.lchats || {}; return S.lchats[plate]; }
  function lmsg(plate, from, text, buttons) { const c = lchat(plate); c.msgs.push({ from, text, at: stamp(), buttons: buttons || null }); }
  function lcActive(contractId, except) { return Object.entries(S.lchats || {}).find(([p, c]) => p !== except && ["start", "garage", "slots", "confirm"].includes(c.st) && VE(p).contract === contractId); }
  function startLeasingChat(plate) {
    const v = VE(plate); const c0 = S.contracts.find((x) => x.id === v.contract); const x = svc(v);
    S.lchats = S.lchats || {};
    const busy = lcActive(v.contract, plate);
    S.lchats[plate] = { st: busy ? "queued" : "start", vendor: c0.vendor, num: c0.wa || "", driver: v.driver, msgs: [] };
    if (busy) { lmsg(plate, "sys", `ממתין בתור: יש כרגע שיחה פעילה עם מוקד ${c0.vendor} על רכב ${busy[0]}. השיחה תתחיל כשהיא תסתיים, כדי שהתשובות לא יתערבבו.`); return; }
    runLeasing(plate, x);
  }
  function runLeasing(plate, x) {
    const v = VE(plate); const c = lchat(plate); x = x || svc(v); c.st = "start";
    lmsg(plate, "us", `שלום, מבקשים לתאם טיפול ${x.nextKm.toLocaleString("he-IL")} לרכב ${plate}.\nק"מ נוכחי: ${v.km.toLocaleString("he-IL")}\nנהג/ת: ${en(v.driver)}, ${E(v.driver).phone}\nאזור מועדף: בית שמש / ירושלים`);
    if (v.driver) pushChat(v.driver, `פתחתי בשבילך תיאום טיפול ${x.nextKm.toLocaleString("he-IL")} מול מוקד ${c.vendor} 🔧\nאעדכן כאן בכל שלב.`);
    act(`הבוט פתח שיחה עם מוקד ${c.vendor} לתיאום טיפול ברכב ${plate}`); save(); render();
    setTimeout(() => { c.st = "garage"; lmsg(plate, "them", `שלום! זיהינו את רכב ${plate} (${v.model}).\nלאיזה מוסך?\n1. מוסך מורשה בית שמש\n2. מוסך מורשה ירושלים — תלפיות`); save(); render();
      setTimeout(() => { lmsg(plate, "us", "1"); lmsg(plate, "sys", "הבוט בחר את המוסך לפי האזור המועדף של הנהג"); save(); render();
        setTimeout(() => { c.st = "slots"; lmsg(plate, "them", `מועדים פנויים במוסך מורשה בית שמש:\nא. ${SLOTS4[0]}\nב. ${SLOTS4[1]}\nג. ${SLOTS4[2]}`); const sl = slotsFor(v); const okS = sl.filter((x) => x.ok).map((x) => x.s); const skip = sl.filter((x) => !x.ok); if (skip.length) lmsg(plate, "sys", `לא הוצע ל${en(v.driver)}: ${skip.map((x) => `${x.s} (${x.why})`).join(", ")}`); if (v.driver) { pushChat(v.driver, `מוקד ${c.vendor} הציע מועדים לטיפול ברכב ${plate} (מוסך מורשה בית שמש).${skip.length ? `\nבדקתי ביומן: ${skip.map((x) => `${x.s} — ${x.why}`).join(", ")}, לא הצעתי.` : ""}\nמה מתאים לך?`, okS); (S.botState[v.driver] = S.botState[v.driver] || {}).lease = plate; } lmsg(plate, "sys", v.driver ? `המועדים נשלחו ל${en(v.driver)} לבחירה` : "ממתין לבחירה של התפעול"); save(); render(); }, 1300);
      }, 1100);
    }, 1300);
  }
  function chooseSlot(plate, idx, by) {
    const c = lchat(plate); const v = VE(plate); if (!c || c.st !== "slots") return;
    c.st = "confirm"; lmsg(plate, "us", "אבג"[idx]); lmsg(plate, "sys", `${en(by)} בחר/ה ${SLOTS4[idx]}`); save(); render();
    setTimeout(() => {
      const [d, t] = SLOTS4[idx].split(" "); const [dd, mm] = d.split(".");
      lmsg(plate, "them", `הטיפול נקבע ✅\n${d} בשעה ${t}, מוסך מורשה בית שמש.\nנא להגיע 10 דקות לפני ולהביא את רישיון הרכב.`);
      v.appt = `2026-${mm}-${dd}`; v.apptTime = t; v.apptGarage = "מוסך מורשה בית שמש"; c.st = "booked";
      lmsg(plate, "sys", `התאריך נקלט במערכת: ${d} ${t}`);
      if (v.driver) pushChat(v.driver, `נקבע לך טיפול ✅\n${plate} · ${d} בשעה ${t}\nמוסך מורשה בית שמש\nנא להגיע 10 דקות לפני ולהביא את רישיון הרכב.`);
      act(`נקבע טיפול לרכב ${plate}: ${d} ${t} (תואם בוואטסאפ מול ${c.vendor})`);
      const q = Object.entries(S.lchats).find(([p, x]) => x.st === "queued" && VE(p).contract === v.contract); if (q) { lmsg(q[0], "sys", "השיחה הקודמת הסתיימה — מתחילים"); runLeasing(q[0]); }
      save(); render();
    }, 1300);
  }
  const LEASE_PUSH = [["ready", "הרכב מוכן לאיסוף 🚗 אפשר לאסוף עד 18:00."], ["extra", "בבדיקה נמצא שצריך להחליף רפידות בלמים קדמיות (כ-₪650, על חשבון הליסינג). לאשר?"], ["late", "הטיפול יסתיים באיחור של כשעה. נעדכן כשהרכב מוכן."]];
  function leasingPush(plate, key) {
    const v = VE(plate); const c = lchat(plate); const m = LEASE_PUSH.find((x) => x[0] === key);
    lmsg(plate, "them", m[1]);
    if (v.driver) { pushChat(v.driver, `הודעה ממוקד ${c.vendor} על רכב ${plate}:\n"${m[1]}"`, key === "extra" ? ["מאשר ✅", "לא ❌"] : null); if (key === "extra") (S.botState[v.driver] = S.botState[v.driver] || {}).leaseQ = plate; }
    lmsg(plate, "sys", v.driver ? `הועבר ל${en(v.driver)}` : "הועבר לתפעול");
    if (key === "ready") { c.st = "done"; }
    act(`מוקד ${c.vendor}: "${m[1].slice(0, 40)}…" → ${v.driver ? en(v.driver) : "תפעול"}`);
    save(); render();
  }
  function leasingThread(plate) {
    const c = lchat(plate); const v = VE(plate);
    const head = `<div class="row"><div class="grow"><h3>שיחה עם מוקד ${esc(c ? c.vendor : "")} בוואטסאפ</h3><div class="sub">${c ? { queued: "ממתין בתור", start: "פותח שיחה…", garage: "בחירת מוסך", slots: "ממתין לבחירת מועד", confirm: "מאשר מועד…", booked: "נקבע טיפול", done: "הסתיים" }[c.st] : ""}${c && c.num ? ` · ${esc(c.num)}` : ""}</div></div>${c && c.st === "slots" ? SLOTS4.map((s, i) => btn(s, "lc-choose", plate + ":" + i, "sm")).join("") : ""}</div>`;
    if (!c) return "";
    return `<div class="lthread">${head}<div class="lmsgs">${c.msgs.map((m) => m.from === "sys" ? `<div class="lsys">${esc(m.text)}</div>` : `<div class="lm ${m.from}"><span class="lw">${m.from === "us" ? "הבוט שלנו" : `מוקד ${esc(c.vendor)}`} · ${m.at.slice(6)}</span>${esc(m.text).replace(/\n/g, "<br>")}</div>`).join("")}</div>${["booked", "done"].includes(c.st) ? `<div class="bar"><span class="sub">(הדמיה) הודעה נכנסת מהמוקד:</span>${btn("הרכב מוכן", "lc-push", plate + ":ready", "sm ghost")}${btn("עבודה נוספת לאישור", "lc-push", plate + ":extra", "sm ghost")}${btn("עיכוב", "lc-push", plate + ":late", "sm ghost")}</div>` : ""}</div>`;
  }

  /* ---------- vehicle catalog + quote requests to leasing agents over WhatsApp ---------- */
  function ensureCatalog() {
    if (!S.carCatalog) S.carCatalog = [
      { vendor: "אלבר", model: "טויוטה קורולה הייבריד", tier: "רמה 2", colors: ["לבן", "אפור מטאלי", "כחול"] },
      { vendor: "אלבר", model: "מאזדה 3", tier: "רמה 2", colors: ["לבן", "אדום", "שחור"] },
      { vendor: "אלבר", model: "קיה ספורטאז'", tier: "רמה 3", colors: ["לבן", "אפור", "ירוק"] },
      { vendor: "שלמה", model: "טויוטה קורולה הייבריד", tier: "רמה 2", colors: ["לבן", "אפור מטאלי"] },
      { vendor: "שלמה", model: "קיה נירו EV", tier: "רמה 2", colors: ["לבן", "כחול"] },
      { vendor: "שלמה", model: "יונדאי טוסון", tier: "רמה 3", colors: ["לבן", "שחור", "אפור"] },
    ];
    S.contracts.forEach((c, i) => { if (c.agent === undefined) c.agent = `052-000000${i + 2} (הדמיה)`; });
  }
  const PRICE = { "טויוטה קורולה הייבריד": 2590, "מאזדה 3": 2480, "קיה ספורטאז'": 3150, "קיה נירו EV": 2720, "יונדאי טוסון": 3290 };
  function vendorsFor(model) { return [...new Set(S.carCatalog.filter((c) => c.model === model).map((c) => c.vendor))]; }
  function askQuotes(l) {
    l.chats = l.chats || {}; l.quotes = []; l.stage = 1; l.waiting = true;
    const vendors = vendorsFor(l.model);
    vendors.forEach((vn, k) => {
      const c = S.contracts.find((x) => x.vendor === vn); const msgs = (l.chats[vn] = []);
      const push = (from, text) => msgs.push({ from, text, at: stamp() });
      push("us", `שלום, מבקשים הצעת מחיר לרכב ליסינג:\nדגם: ${l.model}\nצבע: ${l.color}\nק"מ בשנה: ${Number(l.km).toLocaleString("he-IL")}\nתקופה: 36 חודשים\nעבור: ${en(l.emp)} (${E(l.emp).title})${l.notes ? `\nהערות: ${l.notes}` : ""}\nבקשה ${l.id}`);
      setTimeout(() => {
        const base = PRICE[l.model] || 2600; const price = base + (k ? 40 : -20) + (l.km > 25000 ? 180 : 0); const weeks = k ? 5 : 3;
        push("them", `שלום! הצעה ל${l.model} ${l.color}, ${Number(l.km).toLocaleString("he-IL")} ק"מ בשנה, 36 חודשים:\n₪${price.toLocaleString("he-IL")} לחודש כולל מע"מ.\nזמן אספקה משוער: ${weeks} שבועות.`);
        l.quotes.push(`${vn} · ₪${price.toLocaleString("he-IL")} · אספקה ${weeks} שב'`);
        if (l.quotes.length === vendors.length) { l.waiting = false; act(`התקבלו ${vendors.length} הצעות מחיר לבקשה ${l.id} (${l.model})`); }
        save(); render();
      }, 1400 + k * 1200);
      if (!c || !c.agent) push("sys", `אין מספר סוכן ל${vn}`);
    });
    act(`הבוט שלח בקשת הצעת מחיר ל${vendors.join(", ")} · ${l.model} ${l.color}`);
  }
  function quoteThreads(l) {
    if (!l.chats) return "";
    return `<div class="qthreads">${Object.entries(l.chats).map(([vn, msgs]) => `<div class="lthread"><h3>סוכן ${esc(vn)} · וואטסאפ</h3><div class="lmsgs">${msgs.map((m) => m.from === "sys" ? `<div class="lsys">${esc(m.text)}</div>` : `<div class="lm ${m.from}"><span class="lw">${m.from === "us" ? "הבוט שלנו" : `סוכן ${esc(vn)}`} · ${m.at.slice(6)}</span>${esc(m.text).replace(/\n/g, "<br>")}</div>`).join("")}${msgs.length === 1 ? `<div class="lsys">ממתין לתשובה…</div>` : ""}</div></div>`).join("")}</div>`;
  }
  function leaseNewModal(empPre) {
    const emp = fv("ln-emp", empPre || ""); const tier = fv("ln-tier", "רמה 2");
    const models = [...new Set(S.carCatalog.filter((c) => c.tier === tier).map((c) => c.model))];
    const model = models.includes(fv("ln-model", "")) ? fv("ln-model", "") : models[0] || "";
    const colors = [...new Set(S.carCatalog.filter((c) => c.model === model).flatMap((c) => c.colors))];
    const body = `<div class="g2">${field("עובד/ת", `<select id="ln-emp" data-f="ln-emp">${empOpts(emp)}</select>`, "ln-emp")}${field("רמת רכב", `<select id="ln-tier" data-f="ln-tier" data-live="1">${[...new Set(S.carCatalog.map((c) => c.tier))].map((t) => `<option ${t === tier ? "selected" : ""}>${t}</option>`).join("")}</select>`, "ln-tier")}${field("דגם", `<select id="ln-model" data-f="ln-model" data-live="1">${models.map((m) => `<option ${m === model ? "selected" : ""}>${esc(m)}</option>`).join("")}</select>`, "ln-model")}${field("צבע", `<select id="ln-color" data-f="ln-color">${colors.map((c) => `<option ${fv("ln-color", colors[0]) === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>`, "ln-color")}${field("ק\"מ בשנה", `<input id="ln-km" data-f="ln-km" inputmode="numeric" value="${esc(fv("ln-km", 20000))}">`, "ln-km")}${field("הערות לסוכן", inp("ln-notes", fv("ln-notes", "")), "ln-notes")}</div>
      <p class="sub">הבקשה תישלח בוואטסאפ לסוכני: ${vendorsFor(model).map((v) => `${esc(v)} (${esc((S.contracts.find((c) => c.vendor === v) || {}).agent || "אין מספר")})`).join(", ") || "—"}. התשובות יירשמו בבקשה.</p>`;
    return wrapModal("הזמנת רכב ליסינג", body, btn("ביטול", "close", "", "ghost") + btn("שלח לסוכנים בוואטסאפ", "do-leasenew", "", "pri"), true);
  }
  function catalogPanel() {
    return `<section class="panel"><h2>דגמים וצבעים לפי חברת ליסינג</h2><div class="tbl"><table><thead><tr><th>חברה</th><th>דגם</th><th>רמה</th><th>צבעים</th><th></th></tr></thead><tbody>${S.carCatalog.map((c, i) => `<tr><td>${esc(c.vendor)}</td><td><b>${esc(c.model)}</b></td><td>${esc(c.tier)}</td><td><input id="cc-${i}" data-a2="cc-colors" data-v="${i}" value="${esc(c.colors.join(", "))}" aria-label="צבעים"></td><td>${btn("✕", "cc-del", i, "sm ghost icon", 'aria-label="הסר"')}</td></tr>`).join("")}</tbody></table></div>
      <div class="addline"><select id="cc-v" data-f="cc-v" aria-label="חברה">${S.contracts.map((c) => `<option>${esc(c.vendor)}</option>`).join("")}</select><input id="cc-m" data-f="cc-m" placeholder="דגם" value="${esc(fv("cc-m", ""))}" aria-label="דגם"><select id="cc-t" data-f="cc-t" aria-label="רמה"><option>רמה 1</option><option selected>רמה 2</option><option>רמה 3</option></select><input id="cc-c" data-f="cc-c" placeholder="צבעים, מופרדים בפסיק" value="${esc(fv("cc-c", ""))}" aria-label="צבעים">${btn("+ דגם", "cc-add", "", "sm")}</div>
      <h3>סוכני מכירות (וואטסאפ)</h3><div class="kset">${S.contracts.map((c, ci) => `<label class="fld"><span>${esc(c.vendor)}</span><input id="ag-${ci}" data-s="contracts.${ci}.agent" value="${esc(c.agent || "")}"></label>`).join("")}</div></section>`;
  }

  /* ---------- M15 · property & rental contracts (company rents in / rents out) ---------- */
  function ensureRentals() {
    if (S.rentals) return;
    const pay = (from, n, amount, paidUpTo) => Array.from({ length: n }, (_, i) => { const due = addMonths(from, i); return { due, amount, paid: due <= paidUpTo }; });
    S.rentals = [
      { id: "RC-01", dir: "in", property: "משרד ראשי", loc: "L1", party: "נכסי ההר בע\"מ (דוגמה)", contact: "050-0000010", from: "2024-01-01", to: "2026-12-31", rent: 42000, index: "צמוד למדד המחירים לצרכן", area: 620, options: [{ until: "2029-12-31", notice: "2026-09-30", state: "open" }], guarantee: { kind: "ערבות בנקאית", amount: 126000, until: "2027-03-31" }, deposit: 0, policy: "POL-2", tenantIns: null, payments: [] },
      { id: "RC-02", dir: "in", property: "מחסן לוגיסטי", loc: "L2", party: "פארק לוגיסטי (דוגמה)", contact: "050-0000011", from: "2025-06-01", to: "2028-05-31", rent: 18500, index: "צמוד למדד, עדכון שנתי", area: 900, options: [{ until: "2031-05-31", notice: "2028-02-29", state: "open" }], guarantee: { kind: "ערבות בנקאית", amount: 55500, until: "2028-08-31" }, deposit: 0, policy: "POL-2", tenantIns: null, payments: [] },
      { id: "RC-03", dir: "out", property: "קומה 3 — משרדים", loc: null, party: "סטודיו לעיצוב (דוגמה)", contact: "050-0000012", from: "2025-01-01", to: "2026-12-31", rent: 9800, index: "ללא הצמדה", area: 140, options: [{ until: "2027-12-31", notice: "2026-10-31", state: "open" }], guarantee: { kind: "ערבות בנקאית", amount: 29400, until: "2027-01-31" }, deposit: 0, policy: null, tenantIns: { until: "2026-12-05" }, payments: pay("2026-01-01", 12, 9800, "2026-10-01") },
      { id: "RC-04", dir: "out", property: "חנייה מקורה — 4 מקומות", loc: null, party: "חברת תוכנה שכנה (דוגמה)", contact: "050-0000013", from: "2026-03-01", to: "2027-02-28", rent: 1600, index: "ללא הצמדה", area: 0, options: [], guarantee: null, deposit: 3200, policy: null, tenantIns: null, payments: pay("2026-03-01", 12, 1600, "2026-11-01") },
    ];
    SLOTS["חוזה שכירות"] = ["חוזה חתום", "ערבות בנקאית", "אישור ביטוח"];
  }
  const RC = (id) => (S.rentals || []).find((r) => r.id === id);
  function rentKeyDates(r) {
    const out = [{ k: "to", title: `סיום חוזה · ${r.property}`, due: r.to, kind: "חוזה" }];
    r.options.forEach((o, i) => { if (o.state === "open") out.push({ k: "opt" + i, title: `הודעה על מימוש אופציה · ${r.property}`, due: o.notice, kind: "אופציה" }); });
    if (r.guarantee) out.push({ k: "gu", title: `ערבות ${r.dir === "in" ? "שנתנו" : "שקיבלנו"} · ${r.property}`, due: r.guarantee.until, kind: "ערבות" });
    if (r.tenantIns) out.push({ k: "ti", title: `אישור ביטוח מהשוכר · ${r.property}`, due: r.tenantIns.until, kind: "ביטוח שוכר" });
    return out.map((x) => ({ ...x, days: days(x.due) }));
  }
  function rentStatus(r) {
    const d = rentKeyDates(r).filter((x) => x.days <= 60).sort((a, b) => a.days - b.days)[0];
    const unpaid = r.payments.filter((p) => !p.paid && days(p.due) < 0).length;
    if (unpaid) return [`${unpaid} תשלומים לא התקבלו`, "bad"];
    if (d) return [`${d.kind}: ${d.days < 0 ? "עבר" : `בעוד ${d.days} ימים`}`, d.days < 0 ? "bad" : "warn"];
    return ["תקין", "ok"];
  }
  V.rentals = function () {
    ensureRentals();
    if (U.param) return rentalCard(RC(U.param));
    const t = U.tab || "in";
    const list = S.rentals.filter((r) => r.dir === t);
    const sumIn = S.rentals.filter((r) => r.dir === "in").reduce((s, r) => s + r.rent, 0), sumOut = S.rentals.filter((r) => r.dir === "out").reduce((s, r) => s + r.rent, 0);
    return head("נכסים וחוזי שכירות", `משלמים ${money(sumIn)} בחודש · מקבלים ${money(sumOut)} בחודש`, `${btn("סריקת חוזה", "scan-open-lease", "", "")}${btn("+ חוזה חדש", "modal", "rentnew:" + t, "pri")}`) +
      tabs([["in", "החברה שוכרת", S.rentals.filter((r) => r.dir === "in").length], ["out", "החברה משכירה", S.rentals.filter((r) => r.dir === "out").length]], t) +
      `<div class="tbl"><table><thead><tr><th>נכס</th><th>${t === "in" ? "משכיר" : "שוכר"}</th><th>תקופה</th><th>שכירות חודשית</th><th>אופציה</th><th>ערבות</th><th>מצב</th></tr></thead><tbody>${list.map((r) => { const st = rentStatus(r); const o = r.options[0]; return `<tr class="click" data-a="open-rent" data-v="${r.id}"><td><b>${esc(r.property)}</b><div class="sub mono">${r.id}${r.area ? ` · ${r.area} מ"ר` : ""}</div></td><td>${esc(r.party)}</td><td class="num">${fd(r.from)} עד ${fd(r.to)}</td><td class="num">${money(r.rent)}<div class="sub">${esc(r.index)}</div></td><td>${o ? `עד ${fd(o.until)}<div class="sub">הודעה עד ${fd(o.notice)}${o.state !== "open" ? ` · ${o.state === "yes" ? "מומשה" : "לא ממומשת"}` : ""}</div>` : "—"}</td><td>${r.guarantee ? `${money(r.guarantee.amount)}<div class="sub">עד ${fd(r.guarantee.until)}</div>` : r.deposit ? `פיקדון ${money(r.deposit)}` : "—"}</td><td>${chip(st[0], st[1])}</td></tr>`; }).join("") || `<tr><td colspan="7">${empty("אין חוזים.")}</td></tr>`}</tbody></table></div>`;
  };
  function rentalCard(r) {
    if (!r) return empty("החוזה לא נמצא.");
    const kd = rentKeyDates(r).sort((a, b) => a.days - b.days);
    return backLink("rentals", "נכסים וחוזי שכירות") + head(`${esc(r.property)} <span class="mono sub">${r.id}</span>`, `${r.dir === "in" ? "החברה שוכרת מ" : "החברה משכירה ל"}${esc(r.party)} · ${esc(r.contact || "")}`, `${chip(...rentStatus(r))}${btn("עריכה", "modal", "rentnew:" + r.dir + ":" + r.id, "")}`) +
      `<div class="grid2"><section class="panel"><h2>החוזה</h2><dl class="dl"><dt>תקופה</dt><dd>${fd(r.from)} עד ${fd(r.to)} ${daysChip(days(r.to))}</dd><dt>שכירות</dt><dd>${money(r.rent)} לחודש · ${esc(r.index)}</dd>${r.area ? `<dt>שטח</dt><dd>${r.area} מ"ר</dd>` : ""}${r.loc ? `<dt>אתר במערכת</dt><dd><button class="lnk" data-a="go-loc" data-v="${r.loc}">${esc(locPath(r.loc))}</button></dd>` : ""}
        <dt>${r.dir === "in" ? "ערבות שנתנו" : "ערבות שקיבלנו"}</dt><dd>${r.guarantee ? `${esc(r.guarantee.kind)} · ${money(r.guarantee.amount)} · עד ${fd(r.guarantee.until)} ${daysChip(days(r.guarantee.until))}` : "—"}</dd>${r.deposit ? `<dt>פיקדון</dt><dd>${money(r.deposit)}</dd>` : ""}
        <dt>ביטוח</dt><dd>${r.dir === "in" ? (r.policy ? `<button class="lnk" data-a="open-pol" data-v="${r.policy}">${esc(POL(r.policy).name)} · ${esc(POL(r.policy).insurer)}</button>` : "—") : r.tenantIns ? `אישור ביטוח מהשוכר עד ${fd(r.tenantIns.until)} ${daysChip(days(r.tenantIns.until))}` : `<span class="bad">אין אישור ביטוח מהשוכר</span>`}</dd></dl></section>
      <section class="panel"><h2>אופציות הארכה</h2>${r.options.map((o, i) => `<div class="row"><div class="grow"><b>הארכה עד ${fd(o.until)}</b><div class="sub">הודעה ל${r.dir === "in" ? "משכיר" : "חברה"} עד ${fd(o.notice)} ${o.state === "open" ? daysChip(days(o.notice)) : ""}</div></div>${o.state === "open" ? btn("מממשים", "rent-opt", r.id + ":" + i + ":yes", "sm pri") + btn("לא מממשים", "rent-opt", r.id + ":" + i + ":no", "sm ghost") : chip(o.state === "yes" ? "מומשה" : "לא ממומשת", o.state === "yes" ? "ok" : "mute")}</div>`).join("") || empty("אין אופציות בחוזה.")}
      <h3>תאריכים חשובים</h3>${kd.map((x) => `<div class="row"><span class="sev ${x.days < 0 ? "bad" : x.days <= 60 ? "warn" : ""}"></span><div class="grow">${esc(x.kind)} · ${fd(x.due)}</div>${daysChip(x.days)}</div>`).join("")}<p class="sub">כל התאריכים נמצאים גם בלוח התוקפים, עם תזכורות.</p></section></div>
      ${r.dir === "out" ? `<section class="panel"><h2>תשלומים מהשוכר</h2><div class="inst">${r.payments.map((p, i) => `<div class="row"><span class="mono">${fd(p.due)}</span><div class="grow num">${money(p.amount)}</div>${p.paid ? chip("התקבל", "ok") : days(p.due) < 0 ? chip("לא התקבל", "bad") + btn("סמן התקבל", "rent-pay", r.id + ":" + i, "sm") : chip("עתידי", "mute")}</div>`).join("")}</div></section>` : ""}
      <section class="panel"><h2>תיק מסמכים</h2>${docsPanel("rent", r.id, "חוזה שכירות")}</section>`;
  }
  function rentModal(dir, id) {
    const r = id ? RC(id) : null; const g = (k, d) => fv("rn-" + k, r ? d(r) : "");
    const body = `<div class="seg">${[["in", "החברה שוכרת"], ["out", "החברה משכירה"]].map(([k, l]) => `<button class="${fv("rn-dir", dir) === k ? "on" : ""}" data-a="setf" data-v="rn-dir|${k}">${l}</button>`).join("")}</div>
      <div class="g2">${field("נכס", inp("rn-prop", g("prop", (x) => x.property)), "rn-prop")}${field(fv("rn-dir", dir) === "in" ? "משכיר" : "שוכר", inp("rn-party", g("party", (x) => x.party)), "rn-party")}${field("טלפון", inp("rn-contact", g("contact", (x) => x.contact)), "rn-contact")}${field("שטח (מ\"ר)", inp("rn-area", g("area", (x) => x.area), 'inputmode="numeric"'), "rn-area")}
      ${field("מתאריך", `<input type="date" id="rn-from" data-f="rn-from" value="${esc(g("from", (x) => x.from) || iso(TODAY))}">`, "rn-from")}${field("עד תאריך", `<input type="date" id="rn-to" data-f="rn-to" value="${esc(g("to", (x) => x.to) || addMonths(iso(TODAY), 24))}">`, "rn-to")}
      ${field("שכירות חודשית (₪)", inp("rn-rent", g("rent", (x) => x.rent), 'inputmode="numeric"'), "rn-rent")}${field("הצמדה", inp("rn-index", g("index", (x) => x.index) || "צמוד למדד המחירים לצרכן"), "rn-index")}
      ${field("אופציה — הארכה עד", `<input type="date" id="rn-ou" data-f="rn-ou" value="${esc(g("ou", (x) => (x.options[0] || {}).until || ""))}">`, "rn-ou")}${field("הודעה על מימוש עד", `<input type="date" id="rn-on" data-f="rn-on" value="${esc(g("on", (x) => (x.options[0] || {}).notice || ""))}">`, "rn-on")}
      ${field("ערבות (₪)", inp("rn-ga", g("ga", (x) => (x.guarantee || {}).amount || ""), 'inputmode="numeric"'), "rn-ga")}${field("ערבות בתוקף עד", `<input type="date" id="rn-gu" data-f="rn-gu" value="${esc(g("gu", (x) => (x.guarantee || {}).until || ""))}">`, "rn-gu")}
      ${fv("rn-dir", dir) === "out" ? field("אישור ביטוח מהשוכר עד", `<input type="date" id="rn-ti" data-f="rn-ti" value="${esc(g("ti", (x) => (x.tenantIns || {}).until || ""))}">`, "rn-ti") : ""}</div>`;
    return wrapModal(r ? `עריכת חוזה ${r.id}` : "חוזה שכירות חדש", body, btn("ביטול", "close", "", "ghost") + btn("שמור", "do-rent", id || "", "pri"), true);
  }

  /* ---------- vehicle file: one row per assignment, with handover / accidents / return inside ---------- */
  const SIDES = ["חזית", "אחור", "צד ימין", "צד שמאל"];
  function ensureVehFiles() {
    const add = (plate, h) => { const v = VE(plate); if (v && !v.handovers.some((x) => x.id === h.id)) v.handovers.push(h); };
    const ph = (dmg) => SIDES.map((s) => ({ side: s, dmg: dmg && dmg.includes(s) }));
    add("98-765-43", { id: "VH-0024", at: "2026-09-01", time: "08:40", dir: "מסירה", emp: "e5", km: 41900, fuel: 8, marks: [], newMarks: 0, checks: ["מסמכי רכב", "גלגל רזרבי", "ערכת חירום"], photos: ph([]) });
    add("45-678-90", { id: "VH-0012", at: "2025-08-03", time: "09:15", dir: "מסירה", emp: "e5", km: 61000, fuel: 7, marks: [], newMarks: 0, checks: ["מסמכי רכב", "גלגל רזרבי"], photos: ph([]) });
    add("12-345-67", { id: "VH-0018", at: "2026-01-01", time: "10:00", dir: "מסירה", emp: "e6", km: 38000, fuel: 8, marks: [], newMarks: 0, checks: ["מסמכי רכב", "גלגל רזרבי", "ערכת חירום", "תג חניה"], photos: ph([]) });
    add("71-500-22", { id: "VH-0019", at: "2026-01-01", time: "11:30", dir: "מסירה", emp: "e3", km: 14500, fuel: 8, marks: [], newMarks: 0, checks: ["מסמכי רכב"], photos: ph([]) });
    const r = VE("98-765-43") && VE("98-765-43").handovers.find((x) => x.id === "VH-0031"); if (r && !Array.isArray(r.photos)) { r.photos = ph(["צד ימין"]); r.time = "16:20"; r.newMarks = 1; r.checks = r.checks || ["מסמכי רכב", "גלגל רזרבי"]; }
    S.vehicles.forEach((v) => v.handovers.forEach((h) => { if (!Array.isArray(h.photos)) h.photos = SIDES.slice(0, h.photos || 0).map((s) => ({ side: s })); }));
    (S.accidents || []).forEach((a) => { if (!a.photos) a.photos = a.id === "TA-0007" ? [{ side: "אחור", dmg: true }, { side: "צד שמאל", dmg: true }] : a.id === "TA-0009" ? [{ side: "צד ימין", dmg: true }] : []; });
  }
  function carPic(p, big) {
    if (p.img) return `<img src="${p.img}" alt="${esc(p.side || "תמונה")}" class="${big ? "pbig" : ""}">`;
    const side = p.side || "חזית"; const front = side === "חזית" || side === "אחור";
    const body = front ? `<rect x="50" y="38" width="60" height="34" rx="9" class="cb"/><rect x="58" y="28" width="44" height="18" rx="6" class="cw"/><rect x="${side === "חזית" ? 54 : 56}" y="56" width="10" height="6" rx="2" class="${side === "חזית" ? "cl" : "ct"}"/><rect x="${side === "חזית" ? 96 : 94}" y="56" width="10" height="6" rx="2" class="${side === "חזית" ? "cl" : "ct"}"/>`
      : `<path d="M22 66 L28 50 L52 44 L70 32 L104 32 L122 44 L140 48 L142 66 Z" class="cb"/><path d="M58 44 L72 35 L86 35 L86 44 Z M90 44 L90 35 L102 35 L114 44 Z" class="cw"/><circle cx="46" cy="68" r="9" class="cr"/><circle cx="118" cy="68" r="9" class="cr"/>`;
    const dmgX = front ? 92 : side === "צד ימין" ? 108 : 50;
    return `<svg viewBox="0 0 160 100" class="cpic${big ? " pbig" : ""}" role="img" aria-label="תמונת רכב · ${esc(side)}"><rect width="160" height="100" class="bg"/><rect y="74" width="160" height="26" class="gr"/>${body}${p.dmg ? `<circle cx="${dmgX}" cy="52" r="9" class="dm"/>` : ""}<text x="152" y="14" text-anchor="end" class="lb">${esc(side)}</text></svg>`;
  }
  function photoRow(list, ctx) { return `<div class="prow">${list.map((p, i) => `<button class="pth" data-a="photo-view" data-v="${esc(ctx)}|${i}" aria-label="הגדל ${esc(p.side || "")}">${mediaThumb(p)}</button>`).join("") || `<span class="sub">אין תמונות</span>`}</div>`; }
  function vehPeriods(v) {
    const hs = v.handovers.slice().sort((a, b) => (a.at + (a.time || "")).localeCompare(b.at + (b.time || "")));
    const out = []; let cur = null;
    hs.forEach((h) => { if (h.dir === "מסירה") { if (cur) out.push(cur); cur = { emp: h.emp, start: h, end: null }; } else { if (cur && cur.emp === h.emp) { cur.end = h; out.push(cur); cur = null; } else out.push({ emp: h.emp, start: null, end: h }); } });
    if (cur) out.push(cur);
    if (v.driver && !out.some((p) => p.emp === v.driver && !p.end)) out.push({ emp: v.driver, start: null, end: null, legacy: true });
    out.forEach((p) => { const from = p.start ? p.start.at : "0000"; const to = p.end ? p.end.at : "9999"; p.acc = S.accidents.filter((a) => a.plate === v.plate && a.at.slice(0, 10) >= from && a.at.slice(0, 10) <= to); p.fines = (S.fines || []).filter((f) => f.plate === v.plate && f.emp === p.emp && f.at.slice(0, 10) >= from && f.at.slice(0, 10) <= to); });
    return out.reverse();
  }
  function hoBlock(v, h, title) {
    if (!h) return `<div class="hob empty"><h4>${title}</h4><p class="sub">${title === "החזרה" ? "הרכב עדיין אצל העובד" : "לפני שהמערכת תיעדה מסירות"}</p></div>`;
    return `<div class="hob"><div class="row"><div class="grow"><h4>${title} · ${fd(h.at)}${h.time ? " " + h.time : ""}</h4><div class="sub">${h.km.toLocaleString("he-IL")} ק"מ · דלק ${h.fuel}/8 · ${(h.checks || []).length} פריטים בצ'קליסט · חתימות ✓</div></div>${btn("פרוטוקול", "modal", "hodoc:" + v.plate + ":" + h.id, "sm ghost")}</div>
      ${car(h.marks.slice(h.marks.length - (h.newMarks || 0)), h.marks.slice(0, h.marks.length - (h.newMarks || 0)), false)}${h.newMarks ? `<p class="bad sub">${h.newMarks} נזקים חדשים לעומת המסירה</p>` : ""}${photoRow(h.photos || [], `ho|${v.plate}|${h.id}`)}</div>`;
  }
  function vehicleFile(v) {
    const ps = vehPeriods(v); U.perOpen = U.perOpen || {};
    return `<section class="panel"><div class="row"><h2 class="grow">תיק הרכב · הצמדות לעובדים</h2>${btn(`🖼️ כל התמונות והסרטונים (${vehMediaCount(v)})`, "modal", "vgallery:" + v.plate, "sm")}</div><p class="sub">שורה לכל עובד שהרכב היה אצלו. בפנים: המסירה, התאונות בתקופה, וההחזרה — עם תמונות.</p>${ps.map((p, i) => { const key = v.plate + ":" + i; const open = U.perOpen[key] != null ? U.perOpen[key] : i === 0; const kmd = p.start && p.end ? p.end.km - p.start.km : p.start && !p.end ? v.km - p.start.km : null; const nPh = (p.start ? p.start.photos.length : 0) + (p.end ? p.end.photos.length : 0) + p.acc.reduce((s, a) => s + a.photos.length, 0);
      return `<div class="per${open ? " open" : ""}"><button class="perh" data-a="per-toggle" data-v="${key}" aria-expanded="${open}"><span class="grow"><b>${esc(en(p.emp))}</b><span class="sub">${p.start ? `מ-${fd(p.start.at)}` : "לפני התיעוד"} ${p.end ? `עד ${fd(p.end.at)}` : "· עד היום"}${kmd != null ? ` · ${kmd.toLocaleString("he-IL")} ק"מ` : ""} · ${nPh} תמונות</span></span>${!p.end ? chip("אצלו עכשיו", "info") : chip("הוחזר", "mute")}${p.acc.length ? chip(`${p.acc.length} תאונות`, "bad") : ""}${p.end && p.end.newMarks ? chip(`${p.end.newMarks} נזקים חדשים`, "warn") : ""}<span class="chev">${open ? "▴" : "▾"}</span></button>
        ${open ? `<div class="perb">${hoBlock(v, p.start, "מסירה")}<div class="hob"><h4>תאונות בתקופה</h4>${p.acc.map((a) => accidentRow(a, false)).join("") || `<p class="sub">אין תאונות</p>`}${!p.end ? btn("דיווח תאונה", "modal", "accident:" + v.plate, "sm") : ""}</div><div class="hob"><h4>דוחות תנועה בתקופה</h4>${p.fines.map((f) => fineRow(f, "emp")).join("") || `<p class="sub">אין דוחות</p>`}</div>${hoBlock(v, p.end, "החזרה")}</div>` : ""}</div>`; }).join("") || empty("אין עדיין הצמדות מתועדות.")}</section>`;
  }

  /* ---------- company branding, signatures and protocol versions ---------- */
  function ensureBrand() {
    if (!S.brand) S.brand = { name: "החברה בע\"מ", reg: "ח.פ. 000000000", address: "רח' התעשייה 1, בית שמש", phone: "02-0000000", logo: null, color: "#1E4E8C" };
    (S.requests || []).forEach((r) => { if (!r.versions) { r.versions = []; snapVersion(r, "בקשה · נחתמה ע\"י המבקש", r.created); if (r.approvals && r.approvals.owner) snapVersion(r, "אושרה · מנהל מערכות מידע"); if (["verify", "done"].includes(r.stage)) snapVersion(r, r.type === "ניתוק" ? "ניתוק בוצע" : "בוצע · ממתין לאימות"); if (r.stage === "done" && r.type !== "ניתוק") snapVersion(r, "סופי · העובד אימת"); } });
  }
  function snapVersion(r, label, when) { r.versions = r.versions || []; r.versions.push({ n: r.versions.length + 1, label, at: when ? fd(when) : stamp(), stage: r.stage, lines: JSON.parse(JSON.stringify(r.lines)), approvals: JSON.parse(JSON.stringify(r.approvals || {})), doneAt: r.doneAt || "" }); }
  function logoHtml(size) {
    const b = S.brand; if (b.logo) return `<img src="${b.logo}" alt="לוגו ${esc(b.name)}" class="blogo" style="height:${size || 44}px">`;
    const ch = (b.name || "ח").trim()[0];
    return `<svg class="blogo" viewBox="0 0 48 48" style="height:${size || 44}px;width:${size || 44}px" role="img" aria-label="לוגו"><rect width="48" height="48" rx="10" fill="${esc(b.color)}"/><text x="24" y="32" text-anchor="middle" font-size="24" font-weight="700" fill="#fff" font-family="Heebo, Arial">${esc(ch)}</text></svg>`;
  }
  function docHeader(title, sub) { const b = S.brand; return `<header class="dochead"><div class="dbrand">${logoHtml(44)}<div><b>${esc(b.name)}</b><span>${esc(b.reg)} · ${esc(b.address)} · ${esc(b.phone)}</span></div></div><div class="dtitle"><b>${title}</b><span>${sub}</span></div></header>`; }
  function fakeSig(name) {
    let h = 7; for (const ch of name || "x") h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
    let x = 12, y = 30, d = `M${x} ${y}`; for (let i = 0; i < 7; i++) { const nx = x + 14 + rnd() * 16, ny = 14 + rnd() * 28; d += ` Q${(x + nx) / 2 + rnd() * 8} ${rnd() > 0.5 ? 6 : 48} ${nx.toFixed(1)} ${ny.toFixed(1)}`; x = nx; y = ny; }
    return `<svg viewBox="0 0 ${Math.ceil(x + 12)} 56" class="sigimg" aria-label="חתימה"><path d="${d}" fill="none" stroke="#1b2a6b" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  }
  const sigBox = (label, who, when, img, stamp2) => `<div class="sigb"><div class="sigv">${img ? `<img src="${img}" alt="חתימה" class="sigimg">` : stamp2 ? `<span class="dstamp">${stamp2}</span>` : fakeSig(who)}</div><span class="sigl"><b>${esc(label)}</b> · ${esc(who)}${when ? ` · ${esc(when)}` : ""}</span></div>`;
  function protocolDoc(r, kind) {
    const vs = r.versions || []; U.protoV = U.protoV && U.protoV.id === r.id ? U.protoV : { id: r.id, i: kind === "req" ? 0 : vs.length - 1 };
    const vi = Math.min(U.protoV.i, vs.length - 1); const v = vs[vi] || { lines: r.lines, approvals: r.approvals || {}, n: 1, label: "", at: "" }; const a = v.approvals || {};
    const isRevoke = r.type === "ניתוק"; const executed = v.lines.some((l) => l.status === "done");
    const title = vi === 0 ? "פרוטוקול בקשת הרשאות" : isRevoke ? "פרוטוקול ניתוק הרשאות" : executed ? "פרוטוקול ביצוע הרשאות" : "פרוטוקול בקשת הרשאות · מאושר";
    const execs = [...new Set(v.lines.filter((l) => l.status === "done").map((l) => l.by))];
    return `<div class="vchips">${vs.map((x, i) => `<button class="${i === vi ? "on" : ""}" data-a="proto-v" data-v="${i}">גרסה ${x.n} · ${esc(x.label)}<small>${esc(x.at)}</small></button>`).join("")}</div>
    <article class="doc">${docHeader(title, `${r.id} · גרסה ${v.n} מתוך ${vs.length} · ${esc(v.at)}`)}
      <dl class="dl"><dt>עובד/ת</dt><dd>${esc(en(r.emp))} · ${esc(E(r.emp).title)} · ${esc(E(r.emp).dept)}</dd><dt>סוג</dt><dd>${esc(r.type)} · בתוקף מ-${fd(r.start)}</dd><dt>נימוק</dt><dd>${esc(r.reason)}</dd></dl>
      <table><thead><tr><th>מערכת</th><th>מודול</th><th>רמה</th><th>משתמש</th><th>${isRevoke ? "נותק" : "בוצע"}</th><th>ע"י</th></tr></thead><tbody>${v.lines.map((l) => `<tr><td>${esc(APP(l.app).name)}</td><td>${esc(l.mod)}</td><td>${esc(l.level)}</td><td class="mono">${esc(l.user || "—")}</td><td>${l.status === "done" ? esc(l.at) : l.status === "scheduled" ? `מתוזמן ${esc(l.at)}` : "—"}</td><td>${l.status === "done" ? (l.by === "auto" ? "אוטומטי" : esc(en(l.by))) : "—"}</td></tr>`).join("")}</tbody></table>
      <h4>חתימות ואישורים</h4><div class="sigsg">
        ${sigBox("ביקש/ה וחתם/ה", en(r.by), fd(r.created), r.sigReq && r.sigReq.img)}
        ${a.manager ? sigBox("אישור מנהל", en(a.manager.by), a.manager.at, null, `✓ אושר דיגיטלית · ${esc(a.manager.via)}`) : vi > 0 || !isRevoke ? `<div class="sigb pending"><span class="sigl">אישור מנהל — ממתין</span></div>` : ""}
        ${a.owner ? sigBox("אישור מנהל מערכות מידע", en(a.owner.by), a.owner.at, null, `✓ אושר דיגיטלית · ${esc(a.owner.via)}`) : `<div class="sigb pending"><span class="sigl">אישור מנהל מערכות מידע — ממתין</span></div>`}
        ${execs.map((b) => sigBox(isRevoke ? "ניתק/ה" : "ביצע/ה", b === "auto" ? "מערכת (אוטומטי)" : en(b), "", null, b === "auto" ? "⚙ בוצע אוטומטית" : `✓ סומן ${isRevoke ? "נותק" : "בוצע"} במערכת`)).join("")}
        ${!isRevoke && v.label.startsWith("סופי") ? sigBox("אימות העובד/ת", en(r.emp), v.doneAt, null, "✓ הגישה עובדת") : ""}
      </div>
      <footer><span>מסמך נעול · גרסה ${v.n} · מזהה ${r.id}-V${v.n}</span><span>${isRevoke ? "ניתוק לא דורש אישור עובד" : ""}</span><span>הופק ע"י תפעול 360</span></footer></article>`;
  }
  function hoDoc(v, h) {
    const prev = v.handovers.slice().sort((a, b) => (a.at < b.at ? 1 : -1)).find((x) => x.at < h.at); const nm = h.newMarks || 0;
    return `<article class="doc">${docHeader(`פרוטוקול ${esc(h.dir)} רכב`, `${h.id} · ${fd(h.at)}${h.time ? " " + h.time : ""}`)}
      <dl class="dl"><dt>רכב</dt><dd>${v.plate} · ${esc(v.model)}</dd><dt>${h.dir === "מסירה" ? `מקבל/ת` : `מחזיר/ה`}</dt><dd>${esc(en(h.emp))}</dd><dt>מוסר/ת</dt><dd>${esc(en(S.me.field))}</dd><dt>ק"מ</dt><dd class="num">${h.km.toLocaleString("he-IL")}</dd><dt>דלק</dt><dd>${h.fuel}/8</dd><dt>צ'קליסט</dt><dd>${(h.checks || []).join(", ") || "—"}</dd></dl>
      ${car(h.marks.slice(h.marks.length - nm), h.marks.slice(0, h.marks.length - nm), false)}
      <p>${nm ? `<b class="bad">${nm} נזקים חדשים</b> לעומת ${prev ? `ה${prev.dir} מ-${fd(prev.at)}` : `המצב הקודם`}.` : `אין נזקים חדשים לעומת המסירה הקודמת.`}</p>
      ${photoRow(h.photos || [], `ho|${v.plate}|${h.id}`)}
      <h4>חתימות</h4><div class="sigsg">${sigBox("מוסר/ת", en(S.me.field), fd(h.at), h.sigs && h.sigs.giver)}${sigBox(h.dir === "מסירה" ? "מקבל/ת" : "מחזיר/ה", en(h.emp), fd(h.at), h.sigs && h.sigs.receiver)}</div>
      <footer><span>מסמך נעול · ${h.id}</span><span>נשלח כ-PDF לשני הצדדים · נשמר בתיק הרכב</span><span>הופק ע"י תפעול 360</span></footer></article>`;
  }
  V.brand = function () {
    const b = S.brand; const sample = S.requests.find((r) => r.stage === "done") || S.requests[0];
    return head("חברה ומיתוג", "הלוגו והפרטים שמופיעים בראש כל פרוטוקול, מסמך ומייל שהמערכת מפיקה", "") +
      `<div class="grid2"><section class="panel form"><div class="row"><div class="grow">${logoHtml(64)}</div><label class="btn filebtn">העלה לוגו<input type="file" accept="image/*" id="brand-logo" data-a2="brandlogo"></label>${b.logo ? btn("הסר", "brand-nologo", "", "ghost") : ""}</div>
        ${field("שם החברה", `<input id="br-name" data-s="brand.name" data-sr="1" value="${esc(b.name)}">`, "br-name")}${field("ח.פ.", `<input id="br-reg" data-s="brand.reg" data-sr="1" value="${esc(b.reg)}">`, "br-reg")}${field("כתובת", `<input id="br-addr" data-s="brand.address" data-sr="1" value="${esc(b.address)}">`, "br-addr")}${field("טלפון", `<input id="br-ph" data-s="brand.phone" data-sr="1" value="${esc(b.phone)}">`, "br-ph")}${field("צבע (בלי לוגו)", `<input type="color" id="br-col" data-s="brand.color" data-sr="1" value="${esc(b.color)}">`, "br-col")}
        <p class="sub">בחברה עם כמה חברות־בנות לכל חברה מיתוג משלה, והפרוטוקול יוצא במיתוג של החברה שהעובד שייך אליה.</p></section>
      <section class="panel"><h2>תצוגה מקדימה</h2>${sample ? protocolDoc(sample, "exec") : ""}</section></div>`;
  };

  /* ---------- service plan rows ---------- */
  const planItems = (v) => ((v.plan && v.plan.items) || S.maint.items).filter((i) => +i.km > 0);
  const planText = (items) => items.map((i) => `${esc(i.name || "טיפול")} כל ${(+i.km).toLocaleString("he-IL")} ק"מ${+i.months ? ` או ${i.months} ח'` : ""}`).join(" · ");
  function svcItem(v, it, hist) {
    const km = +it.km, months = +it.months || 0;
    const last = hist.find((x) => x.kind === it.name || (x.covers || []).includes(it.name)); const any = hist[0];
    const base = last ? { km: last.km, at: last.at } : { km: Math.floor((any ? any.km : v.km) / km) * km, at: any ? any.at : "2026-01-01" };
    const nextKm = base.km + km; const remKm = nextKm - v.km; const nextDate = months ? addMonths(base.at, months) : null; const dLeft = nextDate ? days(nextDate) : 99999;
    const p = pace(v); const byKm = remKm > 0 ? addDays(iso(TODAY), Math.round(remKm / p)) : iso(TODAY); const eta = nextDate && nextDate < byKm ? nextDate : byKm;
    let st = "ok";
    if (remKm <= S.maint.warn || dLeft <= 30) st = "soon";
    if (remKm <= 0 || dLeft <= 0) st = "due";
    if (remKm <= -1000 || dLeft < -14) st = "late";
    const nm = it.name || "טיפול";
    return { name: nm, it, base, nextKm, remKm, nextDate, dLeft, eta, st, pace: p, reason: remKm <= 0 ? `${nm}: עבר ב-${(-remKm).toLocaleString("he-IL")} ק"מ` : dLeft <= 0 ? `${nm}: עברו ${months} חודשים` : remKm <= S.maint.warn ? `${nm}: נשארו ${remKm.toLocaleString("he-IL")} ק"מ` : dLeft <= 30 ? `${nm}: ${months} חודשים מגיעים ב-${fd(nextDate)}` : "" };
  }
  function svc(v) {
    const items = planItems(v); const hist = S.services.filter((x) => x.plate === v.plate).sort((a, b) => (a.at < b.at ? 1 : -1));
    const ev = (items.length ? items : [{ name: "טיפול תקופתי", km: 10000 }]).map((it) => svcItem(v, it, hist));
    const R = { late: 0, due: 1, soon: 2, ok: 3 };
    const x = ev.slice().sort((a, b) => R[a.st] - R[b.st] || a.eta.localeCompare(b.eta) || b.it.km - a.it.km)[0];
    let st = x.st; const booked = v.appt && days(v.appt) >= 0 && st !== "ok";
    if (v.appt && days(v.appt) < 0 && st !== "ok") st = "late";
    const also = ev.filter((e) => e !== x && e.st !== "ok").map((e) => e.name);
    return { ...x, st, booked, items: ev, plan: items, custom: !!(v.plan && v.plan.items), last: hist[0] || { km: 0, at: "2026-01-01" }, reason: x.reason + (also.length ? ` (וגם ${also.join(", ")})` : "") };
  }
  function planRows(scope, items) {
    return `<div class="plrows"><div class="plr plh"><span>טיפול</span><span>כל (ק"מ)</span><span>או כל (חודשים) · לא חובה</span><span></span></div>${items.map((it, i) => `<div class="plr"><input id="pl-${scope}-${i}-n" aria-label="שם הטיפול" placeholder="למשל טיפול גדול" value="${esc(it.name || "")}" data-a2="pl-ed" data-v="${scope}|${i}|name"><input id="pl-${scope}-${i}-k" inputmode="numeric" aria-label="קילומטרים" placeholder="45000" value="${esc(it.km || "")}" data-a2="pl-ed" data-v="${scope}|${i}|km"><input id="pl-${scope}-${i}-m" inputmode="numeric" aria-label="חודשים (לא חובה)" placeholder="—" value="${esc(it.months || "")}" data-a2="pl-ed" data-v="${scope}|${i}|months">${items.length > 1 ? btn("✕", "pl-del", `${scope}|${i}`, "ghost icon sm", 'aria-label="הסר שורה"') : "<span></span>"}</div>`).join("")}</div><div class="bar">${btn("+ הוסף שורה", "pl-add", scope, "sm")}</div>`;
  }
  const planArr = (sc) => (sc === "def" ? S.maint.items : U.planDraft.items);
  function cleanPlan(arr) { const out = arr.map((i) => ({ name: String(i.name || "").trim(), km: +String(i.km || "").replace(/\D/g, ""), months: +String(i.months || "").replace(/\D/g, "") || "" })).filter((i) => i.name || i.km); return out.some((i) => !i.km || !i.name) ? null : out; }

  /* ---------- traffic tickets ---------- */
  const FINE_KINDS = ["מהירות", "רמזור", "חניה", "מצלמת אכיפה", "טלפון בנהיגה", "אחר"];
  const FINE_ST = { "ממתין לשיוך": "bad", "נשלח לעובד": "warn", "שיוך שגוי": "bad", "בהסבה": "info", "בתשלום ע\"י העובד": "warn", "לא בוצעה הסבה · לתשלום": "bad", "בהסבה ע\"י העובד": "warn", "הוסב לעובד": "info", "לניכוי משכר": "info", "שולם": "ok", "בערעור": "mute" };
  const fineOpen = (f) => ["לא בוצעה הסבה · לתשלום", "ממתין לשיוך", "נשלח לעובד", "שיוך שגוי", "בהסבה", "בתשלום ע\"י העובד", "בהסבה ע\"י העובד"].includes(f.status);
  function drawPolicyDoc(p, kind) {
    try { const c = document.createElement("canvas"); c.width = 420; c.height = 300; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 420, 300); x.fillStyle = "#1E4E8C"; x.fillRect(0, 0, 420, 46); x.fillStyle = "#fff"; x.font = "700 20px Heebo, Arial"; x.textAlign = "right"; x.direction = "rtl"; x.fillText(p.insurer, 400, 30);
      x.fillStyle = "#222"; x.font = "700 18px Heebo, Arial"; x.fillText(kind, 400, 82); x.font = "15px Heebo, Arial"; [p.name, `מס' ${p.number}`, `${fd(p.from)} עד ${fd(p.to)}`, `סוכן: ${p.agent}`].forEach((t, i) => x.fillText(t, 400, 116 + i * 28)); x.fillStyle = "#ccd"; for (let i = 0; i < 4; i++) x.fillRect(20, 230 + i * 14, 380 - i * 60, 6); return c.toDataURL("image/jpeg", 0.75); } catch (e) { return null; }
  }
  function ensurePolicyDocs() {
    if (S.polDocsSeeded) return; S.polDocsSeeded = true;
    S.policies.forEach((p, i) => { [["פוליסה חתומה", null], ["אישור קיום ביטוח", p.to]].slice(0, i === 0 ? 2 : 1).forEach(([kind, exp]) => S.docs.push({ id: "DOC-P" + p.id + kind.length, kind, name: `${kind} · ${p.name}`, date: p.from, expiry: exp, refs: [{ t: "pol", id: p.id }], thumb: drawPolicyDoc(p, kind), by: "ייבוא" })); });
  }
  function ensureFines() {
    if (S.seq.TF == null) S.seq.TF = 3;
    if (!S.fines) { const v1 = S.vehicles.find((x) => x.driver && !x.pool);
      S.fines = [{ id: "TF-0003", emp: "e5", plate: "33-221-10", at: "2026-11-18T09:12", kind: "מהירות", place: "כביש 1, מחלף שורק", no: "9-11-482713", authority: "משטרת ישראל", amount: 750, points: 8, received: "2026-11-24", status: "נשלח לעובד", src: "נסיעה TR-0408", sentAt: "24.11 10:05" }];
      if (v1) S.fines.push({ id: "TF-0002", emp: v1.driver, plate: v1.plate, at: "2026-10-30T14:40", kind: "חניה", place: "רח' יפו, ירושלים", no: "77-2026-11804", authority: "עיריית ירושלים", amount: 250, points: 0, received: "2026-11-03", status: "שולם", src: "נהג צמוד", reply: "שילמתי" });
      S.fines.push({ id: "TF-0001", emp: null, plate: "62-410-88", at: "2026-11-02T22:15", kind: "חניה", place: "חניון לילה, אשדוד", no: "31-55021", authority: "עיריית אשדוד", amount: 100, points: 0, received: "2026-11-15", status: "ממתין לשיוך", src: "" }); sendFine(S.fines[0]); S.fines[0].sentAt = "24.11 10:05"; }
    S.fines.forEach((f) => { if (f.status === "התקבל") f.status = f.emp ? "נשלח לעובד" : "ממתין לשיוך"; });
  }
  function whoHad(plate, at) {
    if (!plate || !at) return null;
    const tcx = (S.tempCars || []).find((x) => x.repl === plate && x.from <= at.slice(0, 10) && (!x.endedAt || ("2026-" + x.endedAt.slice(3, 5) + "-" + x.endedAt.slice(0, 2)) >= at.slice(0, 10))); if (tcx) return { emp: tcx.emp, src: `רכב חלופי ${tcx.id}` };
    const t = S.trips.find((x) => x.plate === plate && x.start.at <= at && (!x.end || x.end.at >= at)); if (t) return { emp: t.emp, src: `נסיעה ${t.id}` };
    if (S.trips.some((x) => x.plate === plate)) return null;
    const v = VE(plate); if (!v) return null; const d = at.slice(0, 10);
    const p = vehPeriods(v).find((p) => !p.legacy && (!p.start || p.start.at <= d) && (!p.end || p.end.at >= d)) || vehPeriods(v).find((p) => p.legacy);
    return p ? { emp: p.emp, src: p.start ? `מסירה ${p.start.id}` : "נהג צמוד" } : null;
  }
  const fineDue = (f) => addDays(f.received, 30);
  function drawFineDoc(f) {
    const c = document.createElement("canvas"); c.width = 620; c.height = 400; const x = c.getContext("2d");
    x.fillStyle = "#fffdf5"; x.fillRect(0, 0, 620, 400); x.strokeStyle = "#1b2a6b"; x.lineWidth = 3; x.strokeRect(10, 10, 600, 380);
    x.direction = "rtl"; x.textAlign = "right"; x.fillStyle = "#1b2a6b"; x.font = "700 26px Heebo, Arial"; x.fillText(`הודעת תשלום קנס · ${f.authority}`, 590, 52);
    x.font = "500 19px Heebo, Arial"; x.fillStyle = "#222";
    [[`מס' דוח: ${f.no || "—"}`], [`מספר רכב: ${f.plate}`], [`מועד העבירה: ${fd(f.at)} ${f.at.slice(11, 16)}`], [`מקום: ${f.place}`], [`עבירה: ${f.kind}`], [`סכום לתשלום: ${f.amount.toLocaleString("he-IL")} ₪${f.points ? ` · ${f.points} נקודות` : ""}`], [`לתשלום או הסבה עד: ${fd(fineDue(f))}`]].forEach(([t], i) => x.fillText(t, 590, 100 + i * 38));
    x.strokeStyle = "#c33"; x.lineWidth = 3; x.save(); x.translate(110, 330); x.rotate(-0.15); x.strokeRect(-80, -26, 160, 52); x.fillStyle = "#c33"; x.textAlign = "center"; x.font = "700 20px Heebo, Arial"; x.fillText("דוגמה", 0, 8); x.restore();
    return c.toDataURL("image/jpeg", 0.8);
  }
  function fineImg(f) { if (f.img) return f.img; const d = f.doc && S.docs.find((x) => x.id === f.doc); return (d && d.thumb) || drawFineDoc(f); }
  function sendFine(f) {
    const first = en(f.emp).split(" ")[0];
    (S.chats[f.emp] = S.chats[f.emp] || []).push({ from: "bot", img: fineImg(f), text: `שלום ${first}, התקבל דוח תנועה על הרכב ${f.plate} 🚦\nלפי ${f.src || "יומן הרכב"} הרכב היה אצלך ב-${fd(f.at)} ${f.at.slice(11, 16)}.\n${f.kind} · ${f.place}\n*${f.amount.toLocaleString("he-IL")} ₪*${f.points ? ` · ${f.points} נקודות` : ""}\nנא לשלם את הדוח, או להסב אותו על שמך — עד ${fd(fineDue(f))}.`, buttons: ["אשלם בעצמי 💳", "אעשה הסבה על שמי", "לא הייתי ברכב ❌"] });
    (S.botState[f.emp] = S.botState[f.emp] || {}).fine = f.id; f.status = "נשלח לעובד"; f.sentAt = stamp();
  }
  const fineLink = (f, kind) => `${/משטרה|משטרת/.test(f.authority) ? "gov.il · משטרת ישראל" : f.authority} · ${kind === "pay" ? "תשלום" : "הסבה"} · דוח ${f.no || f.id}`;
  function fineReply(user, tx) {
    const st = S.botState[user] || {}; const f = S.fines.find((x) => x.id === st.fine); if (!f) return null;
    if (/^אשלם/.test(tx)) { f.status = "בתשלום ע\"י העובד"; f.reply = "ישלם בעצמו"; f.remindAt = stamp(); f.nags = 0; act(`${en(user)} ישלם/תשלם בעצמו/ה את דוח ${f.id}`); return [`הנה קישור לתשלום דוח ${f.no || f.id} (${f.authority}) 💳\n🔗 ${fineLink(f, "pay")}\nכששילמת — לחץ/י "שילמתי". אזכיר כל יומיים עד אז.`, ["שילמתי ✅"]]; }
    if (/^אעשה הסבה|^הסבו/.test(tx)) { f.status = "בהסבה ע\"י העובד"; f.reply = "יסב על שמו"; f.remindAt = stamp(); act(`${en(user)} יסב/תסב את דוח ${f.id} על שמו/ה`); return [`הנה הקישור להסבת הדוח על שמך (${f.authority}) 📝\n🔗 ${fineLink(f, "transfer")}\nצריך: מספר דוח ${f.no || f.id}, מספר רכב ${f.plate}, ת"ז ורישיון נהיגה.\nכשסיימת — לחץ/י "ביצעתי הסבה". אזכיר כל יומיים עד אז.`, ["ביצעתי הסבה ✅"]]; }
    if (/^ביצעתי הסבה/.test(tx)) { st.fine = null; f.status = "הוסב לעובד"; f.reply = "ביצע הסבה"; act(`${en(user)} ביצע/ה הסבה של דוח ${f.id}`); return `תודה ✅ סימנתי שהדוח הוסב על שמך.`; }
    if (/^שילמתי/.test(tx)) { st.fine = null; f.status = "שולם"; f.reply = "שילמתי"; act(`${en(user)}: שילמ/ה את דוח ${f.id} (${f.plate}) · בוט`); return `תודה 🙏 סימנתי ששולם. אם יש לך אישור תשלום — אפשר לשלוח צילום כאן.`; }
    if (/^הסבו|^אסב/.test(tx)) { st.fine = null; f.status = "בהסבה"; f.reply = "ביקש/ה הסבה"; act(`${en(user)} ביקש/ה להסב את דוח ${f.id} על שמו/ה · תפעול מגיש הסבה`); return `בסדר 👍 תפעול יגיש את ההסבה על שמך, ותקבל/י את הדוח מהרשות.`; }
    if (/^לא הייתי/.test(tx)) { st.fine = null; f.status = "שיוך שגוי"; f.reply = "לא היה/תה ברכב"; act(`⚠️ ${en(user)}: לא היה/תה ברכב ${f.plate} בזמן דוח ${f.id} — לבדוק שיוך`); return `הבנתי. העברתי לתפעול לבדיקה מי היה ברכב.`; }
    return null;
  }
  function fineRow(f, mode) {
    return `<div class="row click" data-a="modal" data-v="fine:${f.id}"><span class="sev ${fineOpen(f) ? (days(fineDue(f)) <= 7 || !f.emp ? "bad" : "warn") : ""}"></span><div class="grow"><b>${fd(f.at)} ${f.at.slice(11, 16)} · ${esc(f.kind)} · ${f.amount.toLocaleString("he-IL")} ₪${f.points ? ` · ${f.points} נק'` : ""}</b><div class="sub">${mode === "emp" || mode === "me" ? `רכב <span class="mono">${f.plate}</span>` : f.emp ? esc(en(f.emp)) : "<b>לא שויך</b>"} · ${esc(f.place)} · ${f.id}${fineOpen(f) ? ` · עד ${fd(fineDue(f))}` : ""}</div></div>${chip(f.status, FINE_ST[f.status])}</div>`;
  }
  function finesPanel(list, mode, plate) {
    return `<section class="panel"><div class="row"><h2 class="grow">דוחות תנועה <span class="cnt">${list.length}</span></h2>${plate ? btn("+ דוח על הרכב", "modal", "finenew:" + plate, "sm") : ""}</div>${list.map((f) => fineRow(f, mode)).join("") || empty("אין דוחות תנועה.")}</section>`;
  }
  function finesTab() {
    const l = S.fines.slice().sort((a, b) => (fineOpen(b) - fineOpen(a)) || (!a.emp ? -1 : 0) - (!b.emp ? -1 : 0) || (a.at < b.at ? 1 : -1));
    return `<section class="panel"><div class="row"><div class="grow"><h2>דוחות תנועה</h2><div class="sub">הדוח מגיע על שם הרכב. מזינים רכב ומועד — המערכת מוצאת מי החזיק ברכב באותו זמן (נסיעה ברכב מאגר, מסירה או נהג צמוד), משייכת לו ושולחת לו בבוט את הדוח: לשלם או להסב על שמו. התשובה שלו מעדכנת כאן.</div></div>${btn("+ דוח תנועה", "modal", "finenew:", "pri")}</div></section>
      <div class="tbl"><table><thead><tr><th>מתי</th><th>רכב</th><th>שויך ל</th><th>עבירה</th><th>סכום</th><th>עד</th><th>תשובת העובד</th><th>מצב</th></tr></thead><tbody>${l.map((f) => `<tr class="click ${!f.emp || f.status === "שיוך שגוי" ? "rbad" : ""}" data-a="modal" data-v="fine:${f.id}"><td class="mono">${fd(f.at)} ${f.at.slice(11, 16)}</td><td class="mono">${f.plate}</td><td>${f.emp ? esc(en(f.emp)) : "<b>לא שויך</b>"}<div class="sub">${esc(f.src || "")}</div></td><td>${esc(f.kind)}<div class="sub">${esc(f.place)}</div></td><td class="num">${f.amount.toLocaleString("he-IL")} ₪</td><td>${fineOpen(f) ? daysChip(days(fineDue(f))) : "—"}</td><td>${esc(f.reply || (f.status === "נשלח לעובד" ? "ממתין לתשובה" : "—"))}</td><td>${chip(f.status, FINE_ST[f.status])}</td></tr>`).join("")}</tbody></table></div>`;
  }
  function fineNewModal(platePre) {
    const plate = fv("fn-plate", platePre || ""); const at = fv("fn-at", "");
    const hit = whoHad(plate, at);
    return `<div class="newphoto">${U.f.atThumb ? `<img class="ppic big" src="${U.f.atThumb}" alt="הדוח">` : `<span class="ppic ph big">${icon("camera", "pico")}<small>צלמו את הדוח</small></span>`}<div><b>צלמו את הדוח — הכל מתמלא לבד</b><p class="sub">מספר רכב, מועד, סכום, נקודות, מספר דוח ורשות. אחר כך המערכת בודקת מי היה ברכב ושולחת לו.</p><label class="btn ${U.f.atThumb ? "" : "pri"} filebtn">📷 ${U.f.atThumb ? "צלם שוב" : "צלם / העלה דוח"}<input type="file" id="fn-file" accept="image/*" capture="environment" data-a2="finephoto" aria-label="צילום הדוח"></label>${btn("דוח לדוגמה", "fine-sample", "", "ghost sm")}</div></div>${U.f.fnAuto ? `<p class="hint ok">${esc(U.f.fnAuto)}</p>` : ""}
      <div class="g2">${field("מספר הרכב שעל הדוח", `<select id="fn-plate" data-f="fn-plate" data-live="1"><option value="">בחר/י רכב…</option>${S.vehicles.map((v) => `<option value="${v.plate}" ${v.plate === plate ? "selected" : ""}>${v.plate} · ${esc(v.model)}</option>`).join("")}</select>`, "fn-plate")}${field("מועד העבירה", `<input type="datetime-local" id="fn-at" data-f="fn-at" data-live="1" value="${esc(at)}">`, "fn-at")}</div>
      ${plate && at ? hit ? `<p class="hint ok">🔎 ברכב היה/תה <b>${esc(en(hit.emp))}</b> (לפי ${esc(hit.src)}). הדוח ישויך אליו/ה וישלח בבוט.</p>` : `<p class="hint warn">לא נמצא מי היה ברכב בזמן הזה. הדוח יישמר "ממתין לשיוך" ותוכלו לשייך ידנית.</p>` : ""}
      <div class="g2">${field("סוג עבירה", `<select id="fn-kind" data-f="fn-kind">${FINE_KINDS.map((k) => `<option ${k === fv("fn-kind", "מהירות") ? "selected" : ""}>${k}</option>`).join("")}</select>`, "fn-kind")}${field("מקום", inp("fn-place", fv("fn-place", "")), "fn-place")}
      ${field("מס' דוח", inp("fn-no", fv("fn-no", ""), 'class="mono"'), "fn-no")}${field("רשות", `<select id="fn-auth" data-f="fn-auth">${["משטרת ישראל", "עירייה", "רשות אחרת"].map((k) => `<option ${k === fv("fn-auth", "משטרת ישראל") ? "selected" : ""}>${k}</option>`).join("")}</select>`, "fn-auth")}
      ${field("סכום (₪)", inp("fn-amt", fv("fn-amt", ""), 'inputmode="numeric"'), "fn-amt")}${field("נקודות", inp("fn-pts", fv("fn-pts", ""), 'inputmode="numeric" placeholder="0"'), "fn-pts")}
      ${field("תאריך קבלת הדוח", `<input type="date" id="fn-rec" data-f="fn-rec" value="${esc(fv("fn-rec", iso(TODAY)))}">`, "fn-rec")}</div>`;
  }
  function fineModal(f) {
    return `<div class="grid2"><div><dl class="dl"><dt>רכב</dt><dd><button class="lnk mono" data-a="open-veh" data-v="${f.plate}">${f.plate}</button></dd><dt>מועד</dt><dd>${fd(f.at)} ${f.at.slice(11, 16)}</dd><dt>שויך ל</dt><dd>${f.emp ? `<button class="lnk" data-a="open-emp" data-v="${f.emp}">${esc(en(f.emp))}</button> <span class="sub">(${esc(f.src || "ידני")})</span>` : "<b>לא שויך</b>"}</dd><dt>עבירה</dt><dd>${esc(f.kind)} · ${esc(f.place)}</dd><dt>דוח</dt><dd class="mono">${esc(f.no || "—")} · ${esc(f.authority)}</dd><dt>סכום</dt><dd>${f.amount.toLocaleString("he-IL")} ₪${f.points ? ` · ${f.points} נקודות` : ""}</dd><dt>לשלם/להסב עד</dt><dd>${fd(fineDue(f))}</dd><dt>נשלח בבוט</dt><dd>${esc(f.sentAt || "—")}</dd><dt>תשובת העובד</dt><dd>${esc(f.reply || "—")}</dd><dt>מצב</dt><dd>${chip(f.status, FINE_ST[f.status])}</dd></dl>
      ${!f.emp || f.status === "שיוך שגוי" ? `<h4>שיוך ידני</h4><div class="addline"><select id="fa-emp" data-f="fa-emp" aria-label="עובד">${empOpts(fv("fa-emp", ""))}</select>${btn("שייך ושלח בבוט", "fine-assign", f.id, "pri sm")}</div>` : ""}
      ${f.status === "נשלח לעובד" ? `<div class="bar">${btn("שלח תזכורת בבוט", "fine-remind", f.id, "sm")}</div>` : ""}${/ע"י העובד/.test(f.status) ? `<div class="bar">${btn("הדמיה: עבר יום — תזכורת", "fine-nag", f.id, "sm")}<span class="sub">ימים: ${f.nags || 0}${/הסבה/.test(f.status) ? " · ביום 3 בלי הסבה: קישור לתשלום והתראה לתפעול" : ""}</span></div>` : ""}
      <h4>עדכון מצב</h4><div class="bar">${["בהסבה", "הוסב לעובד", "לניכוי משכר", "שולם", "בערעור"].filter((s) => s !== f.status).map((s) => btn(s, "fine-st", `${f.id}|${s}`, "sm ghost")).join("")}</div></div>
      <div><img class="docimg" src="${fineImg(f)}" alt="הדוח"></div></div>`;
  }


  /* ---------- odometer by photo inside trips ---------- */
  function odoBlock(T, key) {
    if (T.odoReading) return `${T.odoPreview ? `<img class="docimg" src="${T.odoPreview}" alt="לוח המחוונים">` : ""}<div class="loading"><span class="spin"></span> קורא את המונה מהתמונה…</div>`;
    const km = U.f[key];
    if (km && !T.manual) return `<div class="odores">${T.odoPreview ? `<img class="odothumb" src="${T.odoPreview}" alt="לוח המחוונים">` : ""}<div class="grow"><span class="sub">ק"מ שנקרא מהתמונה</span><b class="num">${(+km).toLocaleString("he-IL")}</b>${T.odoNote ? chip(T.odoNote, T.odoNote.includes("Claude") ? "info" : "mute") : ""}</div>${btn("צלם שוב", "trip-odo-reset", "", "sm ghost")}</div>`;
    return `${T.odoErr ? `<div class="callout bad"><p>${esc(T.odoErr)}</p></div>` : ""}<div class="acts col"><label class="btn pri big filebtn">📷 צלם את לוח המחוונים<input type="file" accept="image/*" capture="environment" id="tr-odo" data-a2="tripodo"></label>${btn("תמונה לדוגמה", "trip-odo-sample", "", "")}</div>${T.manual ? field(`ק"מ (הקלדה ידנית)`, `<input id="${key}" data-f="${key}" data-live="1" inputmode="numeric" value="${esc(fv(key, ""))}">`, key) : `<button class="lnk sub" data-a="trip-odo-manual">אין אפשרות לצלם? הקלדה ידנית</button>`}`;
  }
  const odoKey = (T) => (T.step === "confirm" ? "tr-km" : "tr-km2");
  async function tripOdoRead(blob, url, fallback) {
    const T = U.trip; if (!T) return; const key = odoKey(T); T.odoPreview = url; T.odoReading = true; T.odoErr = null; T.manual = false; render();
    const r = await readOdo(blob, fallback); T.odoReading = false;
    if (r.km) { U.f[key] = String(r.km); T.odoNote = r.ai ? "נקרא ע\"י Claude" : "הדמיה — בלי AI"; T.odoThumb = await thumbOf(url); } else { T.odoErr = r.err; delete U.f[key]; }
    render();
  }

  /* ---------- vehicle media: photos + video, all in the vehicle file ---------- */
  const VIDS = {};
  function mediaThumb(p, big) {
    if (p.kind === "video") return VIDS[p.vid] && big ? `<video controls playsinline src="${VIDS[p.vid]}" class="pbig"></video>` : `<span class="vthumb">${carPic({ side: p.side || "סרטון", dmg: p.dmg }, big)}<i>▶${p.dur ? " " + esc(p.dur) : ""}</i></span>`;
    if (p.kind === "pic" && !p.img) return `<svg viewBox="0 0 160 100" class="cpic${big ? " pbig" : ""}" role="img" aria-label="תמונה"><rect width="160" height="100" class="bg"/><rect x="50" y="26" width="60" height="44" rx="6" class="cb"/><rect x="58" y="34" width="44" height="14" rx="3" class="cw"/><text x="80" y="88" text-anchor="middle" class="lb">${esc(p.side || "תמונה")}</text></svg>`;
    return carPic(p, big);
  }
  function vehMedia(v) {
    const g = [];
    v.handovers.slice().sort((a, b) => (a.at < b.at ? 1 : -1)).forEach((h) => g.push({ cat: "ho", title: `${h.dir} · ${en(h.emp)} · ${fd(h.at)}${h.time ? " " + h.time : ""}`, ctx: `ho|${v.plate}|${h.id}`, list: h.photos || [] }));
    S.accidents.filter((a) => a.plate === v.plate).forEach((a) => g.push({ cat: "acc", title: `תאונה ${a.id} · ${en(a.emp)} · ${fd(a.at)}${a.source === "בוט" ? " · מהבוט" : ""}`, ctx: `ac|${a.id}`, list: a.photos || [] }));
    S.trips.filter((t) => t.plate === v.plate && ((t.start.odo) || (t.end && t.end.odo))).forEach((t) => g.push({ cat: "odo", title: `נסיעה ${t.id} · ${en(t.emp)} · ${fd(t.start.at)}`, ctx: `tr|${t.id}`, list: tripPics(t) }));
    S.kmReads.filter((r) => r.plate === v.plate && r.img).forEach((r, i) => g.push({ cat: "odo", title: `דיווח ק"מ · ${en(r.emp)} · ${fd(r.at)}`, ctx: `km|${v.plate}|${i}`, list: [{ img: r.img, side: `${r.km.toLocaleString("he-IL")} ק"מ` }] }));
    return g.filter((x) => x.list.length);
  }
  const tripPics = (t) => [t.start.odo && { img: t.start.odo, side: `כניסה · ${t.start.km.toLocaleString("he-IL")}` }, t.end && t.end.odo && { img: t.end.odo, side: `יציאה · ${t.end.km.toLocaleString("he-IL")}` }].filter(Boolean);
  function galleryModal(v) {
    const all = vehMedia(v); const F = U.galF || "all"; const g = all.filter((x) => F === "all" || x.cat === F);
    const n = (c) => all.filter((x) => c === "all" || x.cat === c).reduce((s, x) => s + x.list.length, 0);
    return `<div class="seg">${[["all", "הכל"], ["ho", "מסירות והחזרות"], ["acc", "תאונות"], ["odo", "לוח מחוונים"]].map(([k, l]) => `<button class="${F === k ? "on" : ""}" data-a="gal-f" data-v="${k}">${l} (${n(k)})</button>`).join("")}</div>
      ${g.map((x) => `<div class="galg"><h4>${esc(x.title)} <span class="cnt">${x.list.length}</span></h4>${photoRow(x.list, x.ctx)}</div>`).join("") || empty("אין תמונות בקטגוריה הזאת.")}`;
  }
  const vehMediaCount = (v) => vehMedia(v).reduce((s, x) => s + x.list.length, 0);

  /* ---------- accident by bot ---------- */
  function myCarTile(me) {
    const v = S.vehicles.find((x) => x.driver === me && !x.pool); if (!v) return "";
    const n = vehMediaCount(v); const f = S.fines.filter((x) => x.emp === me && fineOpen(x)).length;
    return `<div class="tile"><div class="row"><div class="grow"><span class="sub">הרכב שלי</span><b>${v.plate} · ${esc(v.model)}</b><span class="sub">${v.km.toLocaleString("he-IL")} ק"מ · טסט ${fd(v.test)}${f ? ` · <b class="bad">${f} דוחות פתוחים</b>` : ""}</span></div></div><div class="bar">${btn(`🖼️ תמונות הרכב (${n})`, "modal", "vgallery:" + v.plate, "sm")}${f ? btn("הדוחות שלי", "ptab", "mine", "sm ghost") : ""}</div></div>`;
  }
  const accMissing = (a) => !a.completed && (a.place === "לפי מיקום הטלפון" || !a.summary || a.fault === "לא ידוע") && a.source === "בוט";
  function botAccStart(user, tx) {
    const tr = myTrip(user); const v = tr ? VE(tr.plate) : S.vehicles.find((x) => x.driver === user);
    if (!v) return pushChat(user, `חס ושלום 🙏 אם יש פצועים — 101.\nלא מצאתי רכב שרשום עליך כרגע. כתוב/י את מספר הרכב.`);
    if (!S.seq.TA) S.seq.TA = 9;
    const a = { id: next("TA"), plate: v.plate, emp: user, at: isoLocal(now()), place: "לפי מיקום הטלפון", summary: tx.length > 12 ? tx : "", fault: "לא ידוע", third: false, police: false, injuries: false, claim: null, ticket: null, by: user, source: "בוט", photos: [] };
    S.accidents.unshift(a); const st = (S.botState[user] = S.botState[user] || {}); st.acc = a.id;
    act(`🚨 ${en(user)} דיווח/ה בבוט על תאונה ברכב ${v.plate} (${a.id}) · נשמר בתיק הרכב`);
    pushChat(user, `חס ושלום 🙏 קודם כל — כולם בסדר? אם יש פצועים: 101.\nפתחתי דיווח *${a.id}* על רכב ${v.plate}${tr ? ` (נסיעה ${tr.id})` : ""}.\nצלם/י: את הנזק מכמה כיוונים, את הרכב השני ומספר הרישוי שלו, ורישיון הנהג השני. אפשר גם סרטון.\nכל מה שתשלח/י נכנס ישר לתיק הרכב.`, ["📷 תמונה לדוגמה", "🎥 סרטון לדוגמה", "סיימתי ✅"]);
  }
  function botAccMedia(user, m) {
    const st = S.botState[user] || {}; const a = S.accidents.find((x) => x.id === st.acc); if (!a) return false;
    a.photos.push({ ...m, at: stamp(), bot: true });
    pushChat(user, `התקבל ✅ ${a.photos.length} ${a.photos.length === 1 ? "קובץ" : "קבצים"} בתיק הרכב ${a.plate}.\nעוד? אפשר גם לכתוב במילים מה קרה.`, ["📷 תמונה לדוגמה", "🎥 סרטון לדוגמה", "סיימתי ✅"]);
    return true;
  }

  /* ---------- attendance and leave ---------- */
  const WD = ["א'", "ב'", "ג'", "ד'", "ה'", "ו'", "ש'"];
  const isWork = (d) => pd(d).getDay() <= 4;
  const tmin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const hhmm = (m) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, "0")}`;
  const LV_ST = { "ממתין למנהל": "warn", "אושר": "ok", "נדחה": "bad" };
  function ensureAtt() {
    if (!S.seq.LV) S.seq.LV = 230;
    if (!S.att) {
      S.att = {}; let h = 11; const rnd = () => { h = (h * 9301 + 49297) % 233280; return h / 233280; };
      const emps = ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "e10", "e12"];
      for (let d = "2026-11-01"; d <= iso(TODAY); d = addDays(d, 1)) {
        if (!isWork(d) && d !== iso(TODAY)) continue;
        emps.forEach((e) => {
          const day = (S.att[e] = S.att[e] || {});
          if (e === "e6" && d >= "2026-11-19") return;
          const inn = `0${7 + Math.floor(rnd() * 2)}:${String(Math.floor(rnd() * 6) * 10 + 2).padStart(2, "0")}`.slice(-5);
          const out = `${16 + Math.floor(rnd() * 2)}:${String(Math.floor(rnd() * 6) * 10 + 5).padStart(2, "0")}`;
          const src = e === "e5" ? "טלפון · אתר" : e === "e8" ? "שעון מחסן" : "שעון משרד";
          if (d === iso(TODAY)) { if (["e1", "e2", "e3", "e5", "e8", "e10"].includes(e)) day[d] = [{ t: inn, d: "in", src }]; if (e === "e5") day[d] = [{ t: "06:55", d: "in", src }, { t: "11:30", d: "out", src }, { t: "12:40", d: "in", src: "טלפון · אתר רמות" }]; return; }
          day[d] = [{ t: inn, d: "in", src }, { t: out, d: "out", src }];
        });
      }
      S.att.e4["2026-11-19"] = [{ t: "07:55", d: "in", src: "שעון משרד" }];
      S.att.e5["2026-11-18"] = [{ t: "07:00", d: "in", src: "טלפון · אתר רמות" }, { t: "11:30", d: "out", src: "טלפון · אתר רמות" }, { t: "13:00", d: "in", src: "טלפון · אתר הגפן" }, { t: "17:45", d: "out", src: "טלפון · אתר הגפן" }];
      S.att.e8["2026-11-18"] = [{ t: "22:00", d: "in", src: "שעון מחסן" }]; S.att.e8["2026-11-19"] = [{ t: "06:10", d: "out", src: "שעון מחסן" }];
      S.att.e10["2026-11-17"] = [{ t: "08:00", d: "in", src: "שעון משרד" }, { t: "09:02", d: "in", src: "שעון משרד" }, { t: "17:10", d: "out", src: "שעון משרד" }];
    }
    if (!S.leaves) {
      S.leaves = [{ id: "LV-0221", emp: "e4", kind: "חופשה", from: "2026-12-24", to: "2026-12-25", reason: "", status: "אושר", by: "e3", at: "10.11 09:12", via: "וואטסאפ" },
        { id: "LV-0226", emp: "e6", kind: "חופשה", from: "2026-11-19", to: "2026-11-20", reason: "", status: "אושר", by: "e1", at: "12.11 14:30", via: "קונסולה" },
        { id: "LV-0229", emp: "e2", kind: "חופשה", from: "2026-12-28", to: "2026-12-31", reason: "חופשה משפחתית", status: "ממתין למנהל", at: "19.11 16:40" }];
      leaveToManager(S.leaves[2]);
      S.myRequests = (S.myRequests || []).filter((r) => !/^(LV|CR)-/.test(r.id));
    }
    if (S.punches && S.punches.today && S.punches.today.length) { const me = S.me.personal; S.att[me][iso(TODAY)] = S.punches.today.map((t, i) => ({ t, d: i % 2 ? "out" : "in", src: "טלפון" })); }
    delete S.punches;
  }
  const leaveOn = (emp, d) => { const ov = ((S.dayType || {})[emp] || {})[d]; if (ov && ov !== "עבודה") return { kind: ov }; return S.leaves.find((l) => l.emp === emp && l.status === "אושר" && l.kind !== "תיקון נוכחות" && l.from <= d && l.to >= d); };
  const leaveText = (l) => l.kind === "תיקון נוכחות" ? `תיקון נוכחות ${fd(l.day)} · ${l.dir === "out" ? "יציאה" : "כניסה"} ${l.t}` : `${l.kind} ${fd(l.from)}${l.to !== l.from ? ` עד ${fd(l.to)}` : ""}`;
  function leaveToManager(l) {
    const m = E(l.emp).manager || "e1"; l.mgr = m;
    pushChat(m, `${en(l.emp)} מבקש/ת *${leaveText(l)}* (${l.id})${l.reason ? `\nסיבה: ${l.reason}` : ""}\nלאשר?`, ["מאשר ✅", "לא ❌"]);
  }
  function decideLeave(l, ok, who, via) {
    l.status = ok ? "אושר" : "נדחה"; l.by = who; l.at = stamp(); l.via = via;
    if (ok && l.kind === "תיקון נוכחות") { const day = ((S.att[l.emp] = S.att[l.emp] || {})[l.day] = S.att[l.emp][l.day] || []); day.push({ t: l.t, d: l.dir, src: `תיקון מאושר ${l.id}` }); day.sort((a, b) => tmin(a.t) - tmin(b.t)); }
    pushChat(l.emp, ok ? `✅ ${en(who)} אישר/ה: ${leaveText(l)}.` : `❌ ${en(who)} לא אישר/ה: ${leaveText(l)}. אפשר לדבר איתו/ה ישירות.`);
    act(`${l.id}: ${leaveText(l)} של ${en(l.emp)} — ${l.status} ע"י ${en(who)} (${via})`);
  }
  /* pair punches across days: an in pairs with the next out within 20h, filed under the in-day */
  function attPairs(emp, from, to) {
    const all = []; const days = S.att[emp] || {};
    Object.keys(days).sort().forEach((d) => days[d].forEach((p, i) => all.push({ ...p, day: d, i, abs: (pd(d) - pd("2026-01-01")) / 6e4 + tmin(p.t) })));
    all.sort((a, b) => a.abs - b.abs);
    const pairs = [], issues = []; let open = null;
    all.forEach((p) => {
      if (p.d === "in") { if (open) issues.push({ day: open.day, kind: "כניסה בלי יציאה", t: open.t, block: true }); open = p; }
      else if (open && p.abs - open.abs <= 1200) { pairs.push({ day: open.day, in: open, out: p, min: p.abs - open.abs, night: p.day !== open.day }); open = null; }
      else { if (open) { issues.push({ day: open.day, kind: "כניסה בלי יציאה", t: open.t, block: true }); open = null; } issues.push({ day: p.day, kind: "יציאה בלי כניסה", t: p.t, block: true }); }
    });
    if (open && open.day < iso(TODAY)) issues.push({ day: open.day, kind: "כניסה בלי יציאה", t: open.t, block: true });
    for (let d = from; d < to && d < iso(TODAY); d = addDays(d, 1)) {
      if (!isWork(d) || leaveOn(emp, d)) continue;
      const e = E(emp); const ds = (x) => (x ? (typeof x === "string" ? x.slice(0, 10) : iso(x)) : null); if ((e.start && d < ds(e.start)) || (e.end && d > ds(e.end))) continue;
      if (!pairs.some((x) => x.day === d) && !issues.some((x) => x.day === d) && !(days[d] || []).length) issues.push({ day: d, kind: "יום עבודה בלי החתמות", t: "", block: true });
    }
    pairs.filter((x) => x.min > 720).forEach((x) => issues.push({ day: x.day, kind: `משמרת ארוכה (${hhmm(x.min)})`, t: x.in.t, block: false }));
    pairs.filter((x) => x.night).forEach((x) => issues.push({ day: x.day, kind: "משמרת לילה — נרשמת ביום הכניסה", t: x.in.t, block: false }));
    return { pairs: pairs.filter((x) => x.day >= from && x.day <= to), issues: issues.filter((x) => x.day >= from && x.day <= to).sort((a, b) => a.day.localeCompare(b.day)) };
  }
  const attEmps = () => S.employees.filter((e) => S.att[e.id] || e.status === "active");
  function dayStatus(emp, d) {
    const l = leaveOn(emp, d); if (l) return [l.kind, "info"];
    const ps = (S.att[emp] || {})[d] || []; if (!ps.length) return [d === iso(TODAY) ? "לא החתים/ה" : "—", "mute"];
    return ps[ps.length - 1].d === "in" ? ["במשמרת", "ok"] : ["יצא/ה", "mute"];
  }
  const punchChips = (emp, d, edit) => ((S.att[emp] || {})[d] || []).map((p, i) => `<span class="pch ${p.d}" title="${esc(p.src)}">${p.d === "in" ? "↓" : "↑"} ${p.t}${edit ? `<button class="x" data-a="att-del" data-v="${emp}|${d}|${i}" aria-label="מחק החתמה ${p.t}">✕</button>` : ""}</span>`).join("");
  function michpalRows(from, to) {
    const rows = [];
    attEmps().forEach((e) => { const days = S.att[e.id] || {}; Object.keys(days).sort().filter((d) => d >= from && d <= to).forEach((d) => days[d].forEach((p) => { if (d === to && p.d === "in" && days[d].filter((x) => x.d === "out").length < days[d].filter((x) => x.d === "in").length && p === days[d][days[d].length - 1]) return; const [y, m, dd] = d.split("-"); rows.push([e.tz, `${dd}/${m}/${y}`, p.t, p.d === "in" ? 0 : 1]); })); });
    return rows;
  }
  function myAttTab(me) {
    const T = iso(TODAY); const wk = []; for (let d = addDays(T, -pd(T).getDay()); d <= T; d = addDays(d, 1)) wk.push(d);
    const pr = attPairs(me, wk[0], T);
    return `<div class="tile"><b>היום</b><div class="pchs">${punchChips(me, T) || `<span class="sub">אין החתמות</span>`}</div></div>
      <div class="tile"><b>השבוע</b>${wk.filter((d) => d < T).map((d) => { const iss = pr.issues.filter((x) => x.day === d && x.block); const mins = pr.pairs.filter((x) => x.day === d).reduce((s, x) => s + x.min, 0); const l = leaveOn(me, d); return `<div class="row"><div class="grow">${WD[pd(d).getDay()]} ${fd(d)}<div class="pchs">${punchChips(me, d)}${l ? chip(l.kind, "info") : ""}</div></div>${iss.length ? `<span class="bad sub">${esc(iss[0].kind)}</span>${btn("בקש תיקון", "fix-for", d, "sm")}` : `<span class="num">${mins ? hhmm(mins) : "—"}</span>`}</div>`; }).join("")}</div>`;
  }

  /* ---------- alarm (M14): PIMA panel -> SIA DC-09 -> office gateway ---------- */
  const AL_CODES = { "3408": ["דריכה", "arm"], "3400": ["דריכה", "arm"], "1400": ["נטרול", "disarm"], "1130": ["פריצה", "alarm"], "1110": ["אש", "alarm"], "1120": ["מצוקה", "alarm"], "1302": ["סוללה חלשה", "trouble"], "1350": ["תקלת תקשורת", "trouble"], "1301": ["הפסקת חשמל", "trouble"], "1602": ["אות חיים", "hb"] };
  const AL_RULES = [["alarm", "🚨 אזעקה (פריצה / אש / מצוקה)"], ["notarmed", "🌙 לא נדרך בזמן"], ["armdisarm", "🔐 דריכה / נטרול"], ["trouble", "⚠️ תקלה (סוללה, חשמל, תקשורת, אין אות חיים)"]];
  const AL_CH = ["וואטסאפ", "Push", "שיחה קולית", "SMS"];
  function ensureAlarm() {
    if (S.alarm) return;
    const log = []; let n = 40;
    for (let d = "2026-11-12"; d <= "2026-11-19"; d = addDays(d, 1)) { if (pd(d).getDay() === 6) continue; const f = pd(d).getDay() === 5;
      log.push({ at: `${d}T${f ? "08:40" : "07:0" + (n % 6)}`, code: "1400", part: 1, user: "03", seq: n++ }, { at: `${d}T${f ? "13:10" : "19:" + (30 + (n % 20))}`, code: "3408", part: 1, user: "01", seq: n++ });
      log.push({ at: `${d}T06:5${n % 9}`, code: "1400", part: 2, user: "05", seq: n++ }, { at: `${d}T${f ? "12:30" : "17:5" + (n % 9)}`, code: "3408", part: 2, user: "05", seq: n++ }); }
    log.push({ at: "2026-11-14T23:12", code: "1130", part: 2, zone: "Z07", seq: n++, ack: { by: "e8", at: "14.11 23:15", via: "וואטסאפ", note: "אזעקת שווא — חתול במחסן, נבדק במצלמה" } });
    log.push({ at: "2026-11-17T03:40", code: "1302", part: 1, zone: "Z03", seq: n++, ack: { by: "e10", at: "17.11 08:20", via: "קונסולה", note: "הוחלפה סוללה בגלאי" } });
    log.push({ at: "2026-11-20T06:58", code: "1400", part: 2, user: "03", seq: n++ });
    log.sort((a, b) => (a.at < b.at ? 1 : -1));
    S.alarm = { panel: { name: "PIMA Hunter-Pro 832", ip: "10.0.0.95", gw: "10.0.0.113:10001", proto: "SIA DC-09", hb: "20.11 15:14", ok: true, remote: false },
      parts: [{ id: 1, name: "משרד ראשי" }, { id: 2, name: "מחסן לוגיסטי" }],
      zones: { Z01: "דלת כניסה ראשית", Z02: "לובי", Z03: "מסדרון קומה 2", Z05: "חדר שרתים", Z07: "מחסן — דלת אחורית", Z08: "מחסן — רמפה" },
      users: { "01": "e1", "03": "e8", "05": "e5" }, log, active: null, seq: n,
      deadline: { 1: "20:00", 2: "19:00" },
      viewers: ["e1", "e8", "e10"],
      rules: { alarm: { l1: ["e1", "e8"], l2: ["e5", "e3"], after: 5, ch: ["וואטסאפ", "שיחה קולית"], when: "תמיד" },
        notarmed: { l1: ["e1", "e8"], l2: [], after: 0, ch: ["וואטסאפ"], when: "תמיד" },
        armdisarm: { l1: ["e1"], l2: [], after: 0, ch: ["Push"], when: "מחוץ לשעות העבודה" },
        trouble: { l1: ["e10", "e1"], l2: [], after: 0, ch: ["וואטסאפ"], when: "תמיד" } } };
  }
  const alPartState = (pid) => { const e = S.alarm.log.find((x) => x.part === pid && ["arm", "disarm"].includes(AL_CODES[x.code][1])); return e ? { armed: AL_CODES[e.code][1] === "arm", e } : { armed: false, e: null }; };
  const alWho = (x) => (x.user ? (S.alarm.users[x.user] ? en(S.alarm.users[x.user]) : `קוד משתמש ${x.user}`) : x.zone ? `${x.zone} · ${S.alarm.zones[x.zone] || ""}` : "—");
  const alWhen = (at) => `${fd(at)} ${at.slice(11, 16)}`;
  function alNotify(kind, text, ev, level) {
    const r = S.alarm.rules[kind]; const to = [...new Set([...(level === 2 ? r.l2 : r.l1), ...(level !== 2 && r.admins ? adminIds() : [])])]; if (!to.length) return [];
    to.forEach((u) => pushChat(u, text, kind === "alarm" ? ["קיבלתי ✅", "אזעקת שווא"] : []));
    if (ev) (ev.sent = ev.sent || []).push({ level, to: to.slice(), at: stamp(), ch: r.ch.slice() });
    return to;
  }
  function alTrigger(code, part, zone) {
    const A = S.alarm; const ev = { at: isoLocal(now()), code, part, zone, seq: A.seq++, id: `AL-${A.seq}` }; A.log.unshift(ev);
    const [name, kind] = AL_CODES[code]; const pn = A.parts.find((p) => p.id === part).name;
    if (kind === "alarm") { A.active = ev.id; const to = alNotify("alarm", `🚨 *${name}* · ${pn}\n${zone} · ${A.zones[zone] || ""}\nמ-${hm()} · אפשר לבדוק במצלמות. (${ev.id})`, ev, 1); act(`🚨 ${name} ב${pn} (${zone}) · התראה נשלחה ל${to.map(en).join(", ")}`); }
    else if (kind === "trouble") { alNotify("trouble", `⚠️ ${name} · ${pn}${zone ? ` · ${zone}` : ""} (${ev.id})`, ev, 1); act(`⚠️ תקלה באזעקה: ${name} · ${pn}`); }
    return ev;
  }
  function alAck(ev, who, via, falseAlarm, note) {
    ev.ack = { by: who, at: stamp(), via, note: note || (falseAlarm ? "אזעקת שווא" : "התקבל") }; if (S.alarm.active === ev.id) S.alarm.active = null;
    const others = [...new Set((ev.sent || []).flatMap((s) => s.to))].filter((u) => u !== who);
    others.forEach((u) => pushChat(u, `${en(who)} ${falseAlarm ? "סימן/ה אזעקת שווא" : "קיבל/ה את האזעקה ומטפל/ת"} (${ev.id}). אין צורך בטיפול שלך.`));
    act(`${ev.id}: ${en(who)} ${falseAlarm ? "סימן/ה אזעקת שווא" : "קיבל/ה ומטפל/ת"} (${via})`);
  }
  V.alarm = function () {
    const A = S.alarm; const t = U.tab || "status";
    const act1 = A.active && A.log.find((x) => x.id === A.active);
    let body = "";
    const banner = act1 ? `<div class="alarmbar" role="alert"><div class="grow"><b>🚨 ${AL_CODES[act1.code][0]} פעילה · ${esc(A.parts.find((p) => p.id === act1.part).name)} · ${esc(alWho(act1))}</b><div class="sub">מ-${act1.at.slice(11, 16)} · נשלח ל${(act1.sent || []).map((s) => `${s.to.map(en).join(", ")} (רמה ${s.level}, ${s.ch.join(" + ")})`).join(" ← ")}</div></div>${btn("קיבלתי ומטפל", "al-ack", act1.id, "pri")}${btn("אזעקת שווא", "al-false", act1.id, "")}${(act1.sent || []).length < 2 && A.rules.alarm.l2.length ? btn(`הדמיה: עברו ${A.rules.alarm.after} דק' בלי מענה`, "al-esc", act1.id, "ghost") : ""}${btn("מצלמות", "go", "cameras", "ghost")}</div>` : "";
    if (t === "status") {
      body = `<div class="grid2">${A.parts.map((p) => { const s = alPartState(p.id); const late = !s.armed && hm() > A.deadline[p.id]; return `<section class="panel alp ${s.armed ? "armed" : "off"}"><div class="row"><div class="grow"><span class="sub">אזור ${p.id}</span><h2>${esc(p.name)}</h2></div><span class="alst ${s.armed ? "on" : ""}">${icon("lock")} ${s.armed ? "דרוך" : "מנוטרל"}</span></div>${s.e ? `<p>${s.armed ? "נדרך" : "נוטרל"} ב-<b>${alWhen(s.e.at)}</b> ע"י <b>${esc(alWho(s.e))}</b></p>` : ""}<p class="sub">צריך להיות דרוך עד ${A.deadline[p.id]} · ${late ? `<b class="bad">עבר הזמן — נשלחה התראה</b>` : "עוד לא הגיע הזמן"}</p><div class="bar">${btn(s.armed ? "נטרול מרחוק" : "דריכה מרחוק", "al-remote", p.id, "", 'disabled title="לא זמין בפרוטוקול הנוכחי"')}${btn(`הדמיה: פריצה ב${p.id === 1 ? "לובי" : "מחסן"}`, "al-sim", `${p.id}|${p.id === 1 ? "Z02" : "Z07"}`, "ghost sm")}</div></section>`; }).join("")}</div>
        ${S.alarm.emptyAlert ? `<div class="callout warn"><p>🌙 <b>המבנה ריק אבל האזעקה לא דרוכה</b> — כל התאורה והמזגנים במשרד ראשי כבויים מ-${esc(S.alarm.emptyAlert)}, ואזור 1 מנוטרל. נשלחה התראה למנהלי המערכת.</p></div>` : ""}<section class="panel"><h2>חיבור</h2><dl class="dl"><dt>רכזת</dt><dd>${esc(A.panel.name)} · <span class="mono">${A.panel.ip}</span></dd><dt>מקלט</dt><dd>שער משרד ראשי · <span class="mono">${A.panel.gw}</span> · ${A.panel.proto}</dd><dt>אות חיים אחרון</dt><dd>${chip(A.panel.ok ? "תקין" : "אין אות", A.panel.ok ? "ok" : "bad")} ${esc(A.panel.hb)} · אם לא מגיע 10 דקות — התראת תקלה</dd><dt>שליטה מרחוק</dt><dd>${chip("קריאה בלבד", "mute")} <span class="sub">דריכה ונטרול מהמערכת יתאפשרו אחרי עדכון קושחה ל-JSON או התקנת ממסר על כניסת המפתח ברכזת.</span></dd></dl>${btn("הדמיה: תקלת סוללה", "al-sim", "1|Z03|1302", "ghost sm")}${btn("הדמיה: כיבוי כל התאורה והמיזוג", "al-empty-sim", "", "ghost sm")}<p class="sub">האזעקה מוצגת בלבד — אין דריכה או נטרול מהמערכת.</p></section>`;
    }
    if (t === "log") {
      const F = U.alF || "all"; const kinds = { all: "הכל", arm: "דריכה / נטרול", alarm: "אזעקות", trouble: "תקלות" };
      const rows = A.log.filter((x) => F === "all" || (F === "arm" ? ["arm", "disarm"].includes(AL_CODES[x.code][1]) : AL_CODES[x.code][1] === F));
      body = `<div class="seg">${Object.entries(kinds).map(([k, l]) => `<button class="${F === k ? "on" : ""}" data-a="al-f" data-v="${k}">${l}</button>`).join("")}</div>
        <div class="tbl"><table><thead><tr><th>מתי</th><th>אזור</th><th>אירוע</th><th>מי / גלאי</th><th>קוד</th><th>טיפול</th></tr></thead><tbody>${rows.map((x) => { const [nm, k] = AL_CODES[x.code]; return `<tr class="${k === "alarm" && !x.ack ? "rbad" : ""}"><td class="mono">${alWhen(x.at)}</td><td>${esc(A.parts.find((p) => p.id === x.part).name)}</td><td>${chip(nm, k === "alarm" ? "bad" : k === "trouble" ? "warn" : k === "arm" ? "info" : "mute")}</td><td>${esc(alWho(x))}</td><td class="mono sub">${x.code}</td><td>${x.ack ? `${esc(en(x.ack.by))} · ${esc(x.ack.at)} · ${esc(x.ack.via)}<div class="sub">${esc(x.ack.note)}</div>` : k === "alarm" || k === "trouble" ? `<b class="bad">ממתין</b>` : ""}${(x.sent || []).length ? `<div class="sub">נשלח ל: ${x.sent.map((s) => s.to.map(en).join(", ")).join(" ← ")}</div>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
    }
    if (t === "rules") {
      const chips = (k, lv) => `${A.rules[k][lv].map((u) => `<span class="pch">${esc(en(u))}<button class="x" data-a="al-rm" data-v="${k}|${lv}|${u}" aria-label="הסר ${esc(en(u))}">✕</button></span>`).join("")}<select data-a2="aladd" data-v="${k}|${lv}" aria-label="הוסף נמען"><option value="">+ הוסף…</option>${S.employees.filter((e) => e.status !== "left" && !A.rules[k][lv].includes(e.id)).map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join("")}</select>`;
      body = `<p class="sub">לכל סוג אירוע: מי מקבל, באיזה ערוץ ומתי. באזעקה — אם אף אחד לא לחץ "קיבלתי" תוך הזמן שהוגדר, ההתראה עוברת לרמה 2. מי שלוחץ ראשון "קיבלתי" — כל השאר מקבלים "אין צורך בטיפול שלך".</p>
        ${AL_RULES.map(([k, l]) => { const r = A.rules[k]; return `<section class="panel"><h2>${l}</h2><div class="alrule"><div><span class="sub">מקבלים</span><div class="pchs">${chips(k, "l1")}</div></div>
          ${k === "alarm" ? `<div><span class="sub">אם אין מענה תוך <input type="number" class="mini" min="1" value="${r.after}" data-a2="alafter" data-v="${k}" aria-label="דקות"> דק' — רמה 2</span><div class="pchs">${chips(k, "l2")}</div></div>` : ""}
          <label class="chk"><input type="checkbox" data-a="al-admins" data-v="${k}" ${r.admins ? "checked" : ""}> גם לכל מנהלי המערכת (${adminIds().map(en).join(", ")})</label>
          <div><span class="sub">ערוצים</span><div class="pchs">${AL_CH.map((c) => `<button class="tog${r.ch.includes(c) ? " on" : ""}" data-a="al-ch" data-v="${k}|${c}" aria-pressed="${r.ch.includes(c)}">${c}</button>`).join("")}</div></div>
          <div><span class="sub">מתי</span><select data-a2="alwhen" data-v="${k}" aria-label="מתי">${["תמיד", "מחוץ לשעות העבודה", "רק כשהאזור דרוך"].map((w) => `<option ${w === r.when ? "selected" : ""}>${w}</option>`).join("")}</select></div>
          ${k === "notarmed" ? `<div><span class="sub">דרוך עד</span>${A.parts.map((p) => `<label class="sub">${esc(p.name)} <input type="time" value="${A.deadline[p.id]}" data-a2="aldead" data-v="${p.id}"></label>`).join(" ")}</div>` : ""}</div></section>`; }).join("")}
        <section class="panel"><h2>מי רואה את מסך האזעקה</h2><p>נקבע ב${btn("קבוצות והרשאות", "go", "groups", "sm ghost")} לפי היכולת <span class="mono">alarm.view</span>. כרגע: ${S.caps.groups.filter((g) => g.caps.includes("alarm.view")).map((g) => chip(`${g.name} · ${g.members}`, "info")).join(" ") || "אף קבוצה"}</p><p class="sub">מי שלא בקבוצה כזו לא רואה את "אזעקה" בתפריט ולא את היומן. מי מקבל התראות (למעלה) — נפרד: אפשר לקבל התראה בוואטסאפ גם בלי גישה למסך.</p></section>`;
    }
    if (t === "users") {
      body = `<p class="sub">הרכזת מדווחת מספר משתמש (קוד), לא שם. כאן משייכים כל קוד לעובד — ואז ביומן רואים מי דרך ומי נטרל.</p><div class="tbl"><table><thead><tr><th>קוד ברכזת</th><th>עובד</th></tr></thead><tbody>${["01", "02", "03", "04", "05"].map((c) => `<tr><td class="mono">${c}</td><td><select data-a2="aluser" data-v="${c}" aria-label="עובד לקוד ${c}"><option value="">— לא משויך —</option>${S.employees.map((e) => `<option value="${e.id}" ${A.users[c] === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>
        <h3>גלאים</h3><div class="tbl"><table><tbody>${Object.entries(A.zones).map(([z, n]) => `<tr><td class="mono">${z}</td><td>${esc(n)}</td></tr>`).join("")}</tbody></table></div>`;
    }
    return head("אזעקה", `${esc(A.panel.name)} · ${A.parts.map((p) => `${p.name}: ${alPartState(p.id).armed ? "דרוך" : "מנוטרל"}`).join(" · ")}`, "") + banner +
      tabs([["status", "מצב"], ["log", "יומן"], ["rules", "התראות ומי רואה"]], t) + body;
  };
  function alarmTile() {
    if (!S.alarm || !canSee("alarm")) return "";
    const A = S.alarm; const act1 = A.active && A.log.find((x) => x.id === A.active);
    return `<section class="panel"><div class="row"><h2 class="grow">אזעקה</h2>${btn("פתח", "go", "alarm", "sm ghost")}</div>${act1 ? `<p class="bad"><b>🚨 ${AL_CODES[act1.code][0]} פעילה · ${esc(A.parts.find((p) => p.id === act1.part).name)}</b></p>` : ""}${A.parts.map((p) => { const s = alPartState(p.id); return `<div class="row"><div class="grow">${esc(p.name)}<div class="sub">${s.e ? `${s.armed ? "נדרך" : "נוטרל"} ${alWhen(s.e.at)} · ${esc(alWho(s.e))}` : ""}</div></div>${chip(s.armed ? "🔒 דרוך" : "🔓 מנוטרל", s.armed ? "ok" : "mute")}</div>`; }).join("")}</section>`;
  }

  /* ---------- product photos ---------- */
  const TYPE_IC = { "מחשב נייד": "laptop", "מסך": "monitor", "מדפסת": "printer", "מזגן": "snow", "מקדחה": "drill", "מברגה": "drill", "מכשיר מדידה": "ruler", "סולם": "ladder", "גנרטור": "bolt", "טלפון נייד": "phone", "ריהוט": "chair", "מקרן": "projector", "ערכה": "kit" };
  const TYPE_EMO = { "מחשב נייד": "💻", "מסך": "🖥️", "מדפסת": "🖨️", "מזגן": "❄️", "מקדחה": "🛠️", "מברגה": "🪛", "מכשיר מדידה": "📏", "סולם": "🪜", "גנרטור": "⚡", "טלפון נייד": "📱", "ריהוט": "🪑", "מקרן": "📽️", "ערכה": "🧰" };
  function productPic(a, cls) {
    if (a.photo) return `<img class="ppic ${cls || ""}" src="${a.photo}" alt="${esc(a.name)}" loading="lazy">`;
    return `<span class="ppic ph ${cls || ""}" role="img" aria-label="אין תמונה · ${esc(a.type)}">${icon(TYPE_IC[a.type] || "box", "pico")}<small>אין תמונה · צלמו</small></span>`;
  }
  function assetGrid(list) {
    return `<div class="agrid">${list.map((a) => `<button class="acard" data-a="open-asset" data-v="${a.id}"><span class="aimg">${productPic(a)}<span class="ast">${ast(a)}</span></span><span class="abody"><b>${esc(a.name)}</b><span class="sub mono">${a.id} · ${esc(a.type)}</span><span class="sub">${a.holder ? `👤 ${esc(en(a.holder))}` : `📍 ${esc(locShort(a.loc))}`}</span></span></button>`).join("") || empty("אין פריטים")}</div>`;
  }
  function photoBox(a) {
    return `<div class="panel pbox">${productPic(a, "big")}<div class="bar"><label class="btn ${a.photo ? "" : "pri"} filebtn">📷 ${a.photo ? "החלף תמונה" : "צלם את המוצר"}<input type="file" accept="image/*" capture="environment" id="ap-file" data-a2="assetphoto" data-v="${a.id}"></label>${a.photo ? btn("הסר", "asset-nophoto", a.id, "ghost") : ""}</div><p class="sub">התמונה היא התצוגה המקדימה של הפריט בכל המסכים.</p></div>`;
  }

  /* ---------- UI layer: ported from 21st.dev (Animated Tabs, Command Palette, Animated Number) + ui-ux-pro-max rules ---------- */
  const RM = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const indPrev = {}; const numPrev = {}; let lastModal = null, lastDrawer = null;
  function enhance() {
    const scope = `${U.mode}|${U.view}|${U.param || ""}`;
    /* sliding indicator (21st Animated Tabs: segment + underline variants) */
    document.querySelectorAll(".tabs, .seg, .modes, .ph-nav, .botsel").forEach((box, i) => {
      const on = box.querySelector(":scope > .on"); if (!on) return;
      box.classList.add("has-ind"); const ind = document.createElement("span"); ind.className = "tind" + (box.classList.contains("ph-nav") ? " line" : ""); ind.setAttribute("aria-hidden", "true"); box.prepend(ind);
      const r = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
      const key = (box.classList.contains("modes") ? "modes" : scope) + "|" + i + "|" + box.className;
      const p = indPrev[key]; const place = (q) => { ind.style.transform = `translate(${q.x}px,${q.y}px)`; ind.style.width = q.w + "px"; ind.style.height = q.h + "px"; };
      if (p && !RM() && (p.x !== r.x || p.w !== r.w)) { ind.style.transition = "none"; place(p); void ind.offsetWidth; ind.style.transition = ""; place(r); } else place(r);
      indPrev[key] = r;
      box.setAttribute("role", box.getAttribute("role") || "tablist");
    });
    /* roll numbers to their new value (21st Animated Number) */
    document.querySelectorAll(".stat .sv b, .kpis .tile b, .alst").forEach((b) => {
      const n = parseInt(b.textContent.replace(/[^\d]/g, ""), 10); if (!Number.isFinite(n) || b.classList.contains("alst")) return;
      const key = scope + "|" + (b.closest(".stat, .tile").querySelector(".sl-l, .sub") || {}).textContent;
      const from = numPrev[key] == null ? (U.mode === "console" && U.view === "today" && !numPrev.__today ? 0 : n) : numPrev[key]; numPrev[key] = n;
      if (from === n || RM()) return;
      b.classList.add("rolling", n > from ? "up" : "down"); const t0 = performance.now(), dur = 600;
      const stepF = (t) => { const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(from + (n - from) * e).toLocaleString("he-IL"); if (k < 1) requestAnimationFrame(stepF); else b.classList.remove("rolling", "up", "down"); };
      requestAnimationFrame(stepF);
    });
    if (U.mode === "console" && U.view === "today") numPrev.__today = true;
    /* tables become labelled cards on narrow screens */
    document.querySelectorAll(".tbl table").forEach((t) => { const hs = [...t.querySelectorAll("thead th")].map((th) => th.textContent.trim()); t.querySelectorAll("tbody tr").forEach((tr) => [...tr.children].filter((td) => !td.classList.contains("timg")).forEach((td, j) => { if (hs[j]) td.setAttribute("data-label", hs[j]); })); });
    /* dialogs animate only when they open, not on every re-render */
    const dl = document.querySelector(".dialog"); if (dl && U.modal !== lastModal) dl.classList.add("enter"); lastModal = U.modal;
    const dr = document.querySelector(".drawer"); if (dr && U.drawer !== lastDrawer) dr.classList.add("enter"); lastDrawer = U.drawer;
    /* keyboard: arrow keys move between tabs (21st Animated Tabs keyboard model, RTL aware) */
    document.querySelectorAll(".tabs, .seg, .ph-nav").forEach((box) => { box.onkeydown = (e) => { const bs = [...box.querySelectorAll(":scope > button:not([disabled])")]; const i = bs.indexOf(document.activeElement); if (i < 0) return; const dir = { ArrowLeft: 1, ArrowRight: -1, Home: -99, End: 99 }[e.key]; if (dir == null) return; e.preventDefault(); const j = dir === -99 ? 0 : dir === 99 ? bs.length - 1 : (i + dir + bs.length) % bs.length; bs[j].focus(); bs[j].click(); }; });
  }

  /* command palette (21st Command Palette: grouped, fuzzy, arrow keys, springy highlight) */
  const CP = { open: false, q: "", active: 0, items: [] };
  function fuzzy(needle, hay) { if (!needle) return true; needle = needle.toLowerCase(); hay = hay.toLowerCase(); if (hay.includes(needle)) return true; let i = 0; for (const ch of hay) { if (ch === needle[i]) i++; if (i === needle.length) return true; } return false; }
  function cpItems() {
    const it = []; const nav = (label, ic, run, kw) => it.push({ group: "מסכים", label, ic, run, kw: kw || "" });
    NAV.forEach(([g, list]) => list.forEach(([k, l, ic]) => nav(l, ic, () => go(k), g)));
    const actn = (label, ic, run, kw) => it.push({ group: "פעולות", label, ic, run, kw: kw || "" });
    actn("פריט חדש לרכוש", "box", () => { go("assets"); U.modal = "addasset"; render(); }, "קליטה צילום");
    actn("קריאת שירות חדשה", "wrench", () => { go("fix"); U.modal = "newticket"; render(); }, "תקלה fix");
    actn("בקשת הרשאה חדשה", "key", () => { go("access"); U.modal = "newreq"; render(); }, "הרשאות");
    actn("דוח תנועה על רכב", "car", () => { go("fleet", null, "fines"); U.modal = "finenew:"; render(); }, "קנס משטרה");
    actn("יומן רכב לרשות המיסים", "shield", () => { go("fleet", null, "trips"); U.modal = "taxlog:" + S.vehicles.find((x) => x.pool).plate; render(); }, "מאגר מס הכנסה נסיעות");
    actn("ייצוא למיכפל", "upload", () => { go("attendance", null, "payroll"); U.modal = "michpal"; render(); }, "נוכחות שכר סגירת חודש");
    actn("שכר · סגירת חודש", "clock", () => go("attendance", null, "payroll"), "חשבות שכר טיוטות");
    actn("מעבר לטלפון האישי", "users", () => setMode("personal"), "אפליקציה");
    actn("מעבר לטלפון שטח", "swap", () => setMode("field"), "מחסן");
    actn("מעבר לבוט וואטסאפ", "bell", () => setMode("bot"), "משימון");
    S.employees.forEach((e) => it.push({ group: "עובדים", label: e.name, sub: `${e.title} · ${e.dept}`, ic: "users", run: () => { go("people", e.id); }, kw: e.phone }));
    S.vehicles.forEach((v) => it.push({ group: "רכבים", label: v.plate, sub: v.model, ic: "car", run: () => go("fleet", v.plate), kw: v.model + (v.driver ? en(v.driver) : "") }));
    S.assets.forEach((a) => it.push({ group: "רכוש", label: a.name, sub: a.id, ic: "box", run: () => go("assets", a.id), kw: a.id + a.type + a.serial }));
    S.tickets.forEach((t) => it.push({ group: "קריאות", label: t.title, sub: t.id, ic: "wrench", run: () => { go("fix"); U.drawer = t.id; render(); }, kw: t.id }));
    return it;
  }
  function cpRender() {
    let el = document.getElementById("cmdk"); if (!el) { el = document.createElement("div"); el.id = "cmdk"; document.body.appendChild(el); }
    if (!CP.open) { el.innerHTML = ""; el.className = ""; return; }
    const q = CP.q.trim(); const all = cpItems().filter((x) => fuzzy(q, x.label + " " + (x.sub || "") + " " + x.kw + " " + x.group));
    const groups = []; all.forEach((x) => { let g = groups.find((y) => y[0] === x.group); if (!g) groups.push((g = [x.group, []])); if (g[1].length < (q ? 8 : x.group === "מסכים" ? 30 : 4)) g[1].push(x); });
    CP.items = groups.flatMap((g) => g[1]); CP.active = Math.min(CP.active, Math.max(0, CP.items.length - 1));
    let idx = 0;
    el.className = "cmdk-on";
    el.innerHTML = `<button class="cmdk-scrim" aria-label="סגור חיפוש" data-cp="close"></button><div class="cmdk${CP.fresh ? " enter" : ""}" role="dialog" aria-modal="true" aria-label="חיפוש ופעולות"><div class="cmdk-in">${icon("flow")}<input id="cmdk-q" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-activedescendant="cp-${CP.active}" autocomplete="off" placeholder="חפשו מסך, עובד, רכב, פריט או פעולה…" value="${esc(CP.q)}"><kbd>Esc</kbd></div>
      <div class="cmdk-list" id="cmdk-list" role="listbox"><span class="cmdk-hl" aria-hidden="true"></span>${CP.items.length ? groups.filter((g) => g[1].length).map(([g, l]) => `<div class="cmdk-g" aria-hidden="true">${esc(g)}</div>${l.map((x) => { const i = idx++; return `<button id="cp-${i}" role="option" aria-selected="${i === CP.active}" data-cp="${i}" class="${i === CP.active ? "on" : ""}">${icon(x.ic)}<span class="grow">${esc(x.label)}${x.sub ? ` <span class="sub">${esc(x.sub)}</span>` : ""}</span>${x.group === "פעולות" ? `<kbd>↵</kbd>` : ""}</button>`; }).join("")}`).join("") : `<div class="cmdk-empty"><b>לא נמצא "${esc(q)}"</b><span class="sub">נסו שם עובד, מספר רכב (למשל 12-345-67) או קוד פריט (IT-00318).</span></div>`}</div>
      <div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> מעבר</span><span><kbd>↵</kbd> פתיחה</span><span><kbd>Ctrl</kbd><kbd>K</kbd> פתיחה מכל מקום</span></div></div>`;
    CP.fresh = false;
    const inp = document.getElementById("cmdk-q"); inp.focus(); inp.setSelectionRange(CP.q.length, CP.q.length);
    inp.oninput = () => { CP.q = inp.value; CP.active = 0; cpRender(); };
    cpMoveHl(false);
  }
  function cpMoveHl(anim) {
    const list = document.getElementById("cmdk-list"); const on = list && list.querySelector(`[data-cp="${CP.active}"]`); const hl = list && list.querySelector(".cmdk-hl"); if (!on || !hl) return;
    list.querySelectorAll("[role=option]").forEach((b) => { const s = b === on; b.classList.toggle("on", s); b.setAttribute("aria-selected", s); });
    document.getElementById("cmdk-q").setAttribute("aria-activedescendant", on.id);
    if (!anim) hl.style.transition = "none"; hl.style.transform = `translateY(${on.offsetTop}px)`; hl.style.height = on.offsetHeight + "px"; if (!anim) { void hl.offsetWidth; hl.style.transition = ""; }
    on.scrollIntoView({ block: "nearest" });
  }
  function cpOpen() { CP.open = true; CP.q = ""; CP.active = 0; CP.fresh = true; cpRender(); }
  function cpClose() { CP.open = false; cpRender(); }
  function cpRun(i) { const x = CP.items[i]; if (!x) return; cpClose(); x.run(); }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); CP.open ? cpClose() : cpOpen(); return; }
    if (!CP.open) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); cpClose(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); CP.active = Math.min(CP.items.length - 1, CP.active + 1); cpMoveHl(true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); CP.active = Math.max(0, CP.active - 1); cpMoveHl(true); }
    else if (e.key === "Enter") { e.preventDefault(); cpRun(CP.active); }
  }, true);
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-cp]"); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.cp === "close") cpClose(); else cpRun(+b.dataset.cp); }, true);
  document.addEventListener("mouseover", (e) => { const b = e.target.closest("[data-cp]"); if (!b || b.dataset.cp === "close" || +b.dataset.cp === CP.active) return; CP.active = +b.dataset.cp; cpMoveHl(true); });

  /* responsive preview: the same app (same data) inside phone / tablet frames */
  function previewHtml() {
    if (!U.preview) return "";
    const src = location.href.split("#")[0] + "#" + (U.mode === "console" ? U.view : U.mode);
    const sizes = { "390": [390, 760, "טלפון 390"], "768": [768, 900, "טאבלט 768"], "1280": [1280, 800, "מחשב 1280"] };
    const [w, h] = sizes[U.preview];
    return `<div class="pv" role="dialog" aria-modal="true" aria-label="תצוגה רספונסיבית"><div class="pv-bar"><b>תצוגה רספונסיבית</b><div class="seg">${Object.entries(sizes).map(([k, v]) => `<button class="${U.preview === k ? "on" : ""}" data-a="preview" data-v="${k}">${v[2]}</button>`).join("")}</div><span class="sub">אותה מערכת ואותם נתונים — שינוי כאן מופיע גם בחלון הראשי.</span>${btn("סגור", "preview", "", "pri")}</div><div class="pv-stage"><iframe title="תצוגה ברוחב ${w}" src="${esc(src)}" style="width:${w}px;height:${h}px"></iframe></div></div>`;
  }

  /* ---------- capability registry: every module declares its own capabilities ---------- */
  const MODULES = [];
  function registerModule(id, name, caps, views) { MODULES.push({ id, name, caps, views: views || [] }); }
  registerModule("assets", "רכוש", [["assets.read", "צפייה ברכוש"], ["assets.write", "עריכת רכוש וצילום מוצר"]], ["assets", "locations", "types"]);
  registerModule("loans", "השאלות", [["loans.checkout", "הוצאה והחזרה"]], ["loans"]);
  registerModule("fleet", "צי רכב", [["fleet.handover", "מסירת רכב"], ["fines.manage", "דוחות תנועה — הזנה ושיוך"], ["accidents.manage", "תאונות — השלמת פרטים"]], ["fleet"]);
  registerModule("insurance", "ביטוחים", [["insurance.manage", "ביטוחים"]], ["insurance"]);
  registerModule("fix", "Fix", [["fix.work", "טיפול בקריאות"]], ["fix"]);
  registerModule("access", "הרשאות תוכנות", [["access.request", "בקשת הרשאות"], ["access.approve", "אישור הרשאות"], ["access.execute", "ביצוע הרשאות"]], ["access"]);
  registerModule("cameras", "מצלמות", [["cameras.view", "צפייה במצלמות"]], ["cameras"]);
  registerModule("alarm", "אזעקה", [["alarm.view", "צפייה במצב האזעקה וביומן"], ["alarm.ack", "אישור אזעקה (\"קיבלתי\")"], ["alarm.manage", "הגדרת התראות, קודים וגלאים"]], ["alarm"]);
  registerModule("power", "חשמל ותאורה", [["lighting.switch", "שליטה בתאורה"]], ["power"]);
  registerModule("attendance", "נוכחות", [["attendance.view", "צפייה בנוכחות"], ["attendance.edit", "תיקון החתמות"], ["leave.approve", "אישור חופשות (בנוסף למנהל הישיר)"], ["attendance.export", "סגירת חודש וייצוא למיכפל"]], ["attendance"]);
  registerModule("admin", "ניהול מערכת", [["admin.manage", "ניהול מערכת"], ["brand.manage", "חברה ומיתוג"]], ["integrations", "import", "groups", "brand"]);
  const allCaps = () => MODULES.flatMap((m) => m.caps.map(([k, l]) => ({ k, l, m })));
  function ensureCapsRegistry() {
    const c = S.caps; c.seen = c.seen || ["assets.read", "assets.write", "loans.checkout", "fleet.handover", "insurance.manage", "fix.work", "access.request", "access.approve", "access.execute", "cameras.view", "lighting.switch", "admin.manage", "alarm.view", "attendance.view", "attendance.edit", "fines.manage", "accidents.manage", "brand.manage"];
    if (!c.migrated2) { c.migrated2 = true; const g0 = c.groups[0]; ["alarm.view", "attendance.view", "attendance.edit", "fines.manage", "accidents.manage", "brand.manage"].forEach((k) => { if (!g0.caps.includes(k)) g0.caps.push(k); }); const it = c.groups.find((g) => g.name === "IT"); if (it && !it.caps.includes("alarm.view")) it.caps.push("alarm.view"); const hr = c.groups.find((g) => g.name === "משאבי אנוש"); if (hr) ["attendance.view", "attendance.edit"].forEach((k) => { if (!hr.caps.includes(k)) hr.caps.push(k); }); }
  }
  const newCaps = () => allCaps().filter((x) => !S.caps.seen.includes(x.k));
  /* the console user is in group 0 (מנהל תפעול); the menu shows only what the group may see */
  const canSee = (view) => { const m = MODULES.find((x) => x.views.includes(view)); if (!m) return true; const g = S.caps.groups[0]; return m.caps.some(([k]) => g.caps.includes(k)); };

  /* ---------- tiles view for every table: same rows, as cards with a picture ---------- */
  const TV = (() => { try { return JSON.parse(localStorage.getItem("t360-tview") || "{}"); } catch (e) { return {}; } })();
  function avatar(emp) { const e = E(emp); if (!e) return ""; const ini = e.name.split(" ").map((w) => w[0]).slice(0, 2).join(""); const h = ((parseInt(e.id.replace(/\D/g, ""), 10) || 1) * 137) % 360; return `<span class="tavatar" style="--h:${h}">${esc(ini)}</span>`; }
  /* the vehicle picture is the front photo of its FIRST handover; a photo taken from the vehicle card overrides it */
  function firstFront(v) { const first = v.handovers.slice().sort((a, b) => (a.at + (a.time || "")).localeCompare(b.at + (b.time || "")))[0]; const ps = (first && first.photos) || []; return ps.find((p) => p.side === "חזית" && p.img) || ps.find((p) => p.side === "חזית") || ps.find((p) => p.img) || null; }
  function vehPic(v) { if (v.photo) return `<img src="${v.photo}" alt="${esc(v.model)}">`; const f = firstFront(v); return f && f.img ? `<img src="${f.img}" alt="${esc(v.model)} · חזית מהמסירה הראשונה">` : carPic({ side: "חזית", ...(f ? { dmg: f.dmg } : {}) }); }
  function rowImage(tr) {
    const el = tr.matches("[data-a]") ? tr : tr.querySelector("[data-a^='open-'],[data-a=ticket],[data-a=att-emp],[data-a=modal][data-v^='fine:'],[data-a=modal][data-v^='svcplan:']");
    const a = el && el.dataset.a, v = el && el.dataset.v;
    if (a === "open-veh" || (a === "modal" && /^svcplan:/.test(v))) { const veh = VE(a === "modal" ? v.slice(8) : v); if (veh) return vehPic(veh); }
    if (a === "open-asset" && AS(v)) return productPic(AS(v));
    if ((a === "open-emp" || a === "att-emp") && E(v)) return avatar(v);
    if (a === "ticket") { const t = TK(v); if (t && (t.photos || []).length) return mediaThumb(t.photos[0]); return `<span class="ticon">${icon("wrench")}</span>`; }
    if (a === "modal" && /^fine:/.test(v)) { const f = S.fines.find((x) => x.id === v.slice(5)); if (f) return `<img src="${fineImg(f)}" alt="דוח ${esc(f.id)}">`; }
    const plate = (tr.textContent.match(/\d{2,3}-\d{2,3}-\d{2}/) || [])[0]; if (plate && VE(plate)) return vehPic(VE(plate));
    const nav = NAV.flatMap((g) => g[1]).find((x) => x[0] === U.view); return `<span class="ticon">${icon(nav ? nav[2] : "box")}</span>`;
  }
  const vehPhotoBtn = (v) => `<label class="btn filebtn vphoto" title="${v.photo ? "תמונה שצולמה מכרטיס הרכב" : "ברירת המחדל: חזית מהמסירה הראשונה"}">${v.photo ? `<img src="${v.photo}" alt="">` : icon("camera")} ${v.photo ? "החלף תמונה" : "צלם רכב"}<input type="file" accept="image/*" capture="environment" id="vp-${v.plate}" data-a2="vehphoto" data-v="${v.plate}"></label>`;
  function tilesEnhance() {
    if (U.mode !== "console") return;
    document.querySelectorAll("#app .tbl").forEach((tbl, i) => {
      if (tbl.closest(".dialog") || tbl.classList.contains("paytbl") || tbl.querySelector("table.capm") || (U.view === "assets" && !U.param)) return;
      const key = `${U.view}|${U.param ? "card" : ""}|${U.tab || ""}|${i}`; const mode = TV[key] || "table";
      const bar = document.createElement("div"); bar.className = "tvbar";
      bar.innerHTML = `<div class="seg" role="group" aria-label="תצוגה">${[["table", "☰ טבלה"], ["tiles", "▦ אריחים"]].map(([k, l]) => `<button class="${mode === k ? "on" : ""}" data-a="tview" data-v="${esc(key)}|${k}" aria-pressed="${mode === k}">${l}</button>`).join("")}</div>`;
      tbl.parentNode.insertBefore(bar, tbl);
      if (mode !== "tiles") return;
      tbl.classList.add("tiles");
      tbl.querySelectorAll("tbody tr").forEach((tr) => { if (tr.querySelector("td[colspan]")) return; const td = document.createElement("td"); td.className = "timg"; td.setAttribute("aria-hidden", "true"); td.innerHTML = rowImage(tr); tr.prepend(td); });
    });
  }

  /* ---------- attendance & payroll: HR monitoring + payroll month close + employee review link ---------- */
  const DAY_KINDS = ["עבודה", "חופשה", "מחלה", "מילואים", "אישי", "ללא תשלום", "היעדרות"];
  const MICH_ABS = { "חופשה": "חפש", "מחלה": "חלת", "מילואים": "צבא", "אישי": "001", "ללא תשלום": "002", "היעדרות": "002" };
  const REP_ST = { "טיוטה": "mute", "נשלח לעובד": "info", "העובד אישר": "ok", "העובד ביקש תיקונים": "warn", "אושר": "ok" };
  const NORM_MIN = 504; // 8.4 שעות ליום עבודה (42 שבועיות)
  const PM = { from: "2026-11-01", to: iso(TODAY), label: "נובמבר 2026" };
  function ensurePayroll() {
    S.dayType = S.dayType || {}; S.monthRep = S.monthRep || {}; S.balOpen = S.balOpen || {};
    S.employees.forEach((e, i) => { if (!e.code) e.code = "EMP-" + (1001 + i); if (S.balOpen[e.id] == null) S.balOpen[e.id] = { vac: 8 + (i % 5) * 2.5, sick: 12 + (i % 4) * 3 }; });
    if (!S.reportSubs) S.reportSubs = [{ id: "RS1", name: "חריגות נוכחות", freq: "שבועי", day: "ה'", time: "08:00", to: "hr@company.example", fmt: "סיכום במייל + Excel" }, { id: "RS2", name: "סיכום חודשי לשכר", freq: "חודשי", day: "1", time: "07:30", to: "payroll@company.example", fmt: "Excel" }];
    if (!S.payroll) S.payroll = { exportedAt: null, vacLimit: 4, sickLimit: 3 };
    const ex = S.monthRep.e2; if (!ex) { S.monthRep.e2 = { st: "העובד ביקש תיקונים", sentAt: "19.11 09:00", props: [{ id: "P1", d: "2026-11-12", kind: "punch", dir: "out", t: "18:30", note: "נשארתי לישיבת ספקים", st: "pending" }, { id: "P2", d: "2026-11-10", kind: "day", type: "חופשה", note: "הייתי בחופשה מאושרת", st: "pending" }] }; S.monthRep.e7 = { st: "העובד אישר", sentAt: "19.11 09:00", empAt: "19.11 14:20", props: [] }; S.monthRep.e9 = { st: "אושר", sentAt: "19.11 09:00", empAt: "19.11 10:05", okAt: "19.11 16:00", okBy: "e7", props: [] }; }
  }
  const tracked = () => S.employees.filter((e) => S.att[e.id] && e.status !== "onboarding");
  const rep = (emp) => (S.monthRep[emp] = S.monthRep[emp] || { st: "טיוטה", props: [] });
  function dayInfo(emp, d) {
    const ov = (S.dayType[emp] || {})[d]; const lv = S.leaves.find((l) => l.emp === emp && l.status === "אושר" && l.kind !== "תיקון נוכחות" && l.from <= d && l.to >= d);
    const ps = (S.att[emp] || {})[d] || [];
    const kind = ov || (lv ? lv.kind : ps.length ? "עבודה" : isWork(d) ? "חסר" : "מנוחה");
    return { kind, ps, src: ov ? "שכר" : lv ? `בקשה ${lv.id}` : "" };
  }
  function empMonth(emp, from, to) {
    const pr = attPairs(emp, from, to); const days = []; const cnt = {}; let missing = 0, inOnly = 0, outOnly = 0;
    for (let d = from; d <= to; d = addDays(d, 1)) { const di = dayInfo(emp, d); if (di.kind === "מנוחה" && !di.ps.length && !((S.monthRep || {})[emp] || { props: [] }).props.some((p) => p.d === d)) continue; const iss = pr.issues.filter((x) => x.day === d); const mins = pr.pairs.filter((x) => x.day === d).reduce((s, x) => s + x.min, 0); days.push({ d, ...di, iss, mins }); cnt[di.kind] = (cnt[di.kind] || 0) + 1; if (di.kind === "חסר") missing++; inOnly += iss.filter((x) => x.kind === "כניסה בלי יציאה").length; outOnly += iss.filter((x) => x.kind === "יציאה בלי כניסה").length; }
    let maxRun = 0, run = 0; days.forEach((x) => { if (x.kind === "חסר") { run++; maxRun = Math.max(maxRun, run); } else if (isWork(x.d)) run = 0; });
    const workDays = days.filter((x) => isWork(x.d) && x.d < iso(TODAY)).length; const mins = pr.pairs.reduce((s, x) => s + x.min, 0);
    const leaveDays = (k) => days.filter((x) => x.kind === k && isWork(x.d)).length;
    const norm = days.filter((x) => isWork(x.d) && x.d < iso(TODAY) && x.kind === "עבודה" || (isWork(x.d) && x.kind === "חסר")).length * NORM_MIN;
    const blocking = days.reduce((s, x) => s + x.iss.filter((i) => i.block).length, 0);
    return { days, cnt, missing, maxRun, inOnly, outOnly, mins, norm, vac: leaveDays("חופשה"), sick: leaveDays("מחלה"), blocking, workDays };
  }
  const balanceTxt = (emp, m) => { const b = S.balOpen[emp]; return { vac: b.vac - m.vac, sick: b.sick - m.sick, b }; };

  V.attendance = function () {
    const t = U.tab || "hr";
    const pend = S.leaves.filter((l) => l.status === "ממתין למנהל").length;
    const notOk = tracked().filter((e) => rep(e.id).st !== "אושר").length;
    let body = t === "hr" ? hrTab() : t === "payroll" ? payrollTab() : t === "req" ? reqTab() : reportsTab2();
    return head("נוכחות ושכר", `${PM.label} · מקור האמת לנוכחות ולניצול חופשה ומחלה עד הייצוא למיכפל`, `${btn(`${icon("upload")} ייצוא למיכפל${notOk ? ` · ${notOk} לא אושרו` : " ✓"}`, "modal", "michpal", notOk ? "" : "pri")}`) +
      tabs([["hr", "בקרה · משאבי אנוש"], ["payroll", "שכר · סגירת חודש", notOk || null], ["req", "בקשות", pend || null], ["reports", "דוחות במייל", Object.values(S.mailRep).filter((r) => r.on).length]], t) + body;
  };
  function hrTab() {
    const per = U.hrPer || "month"; const from = per === "week" ? addDays(iso(TODAY), -pd(iso(TODAY)).getDay()) : PM.from; const to = iso(TODAY);
    const rows = hrScope().map((e) => ({ e, m: empMonth(e.id, from, to) }));
    const F = U.hrF || "all";
    const filters = [["all", "כולם", rows.length, ""], ["missing", "לא החתימו", rows.filter((r) => r.m.missing).length, "ימי עבודה בלי החתמה"], ["run", "2+ ימים ברצף", rows.filter((r) => r.m.maxRun >= 2).length, "לא החתימו כמה ימים"], ["inonly", "כניסה בלבד", rows.filter((r) => r.m.inOnly).length, "חסרה יציאה"], ["outonly", "יציאה בלבד", rows.filter((r) => r.m.outOnly).length, "חסרה כניסה"], ["hours", "לא משלימים שעות", rows.filter((r) => r.m.norm && r.m.mins < r.m.norm * 0.95).length, "מתחת לתקן"], ["leave", "חופשה / מחלה מעל הסף", rows.filter((r) => r.m.vac > S.payroll.vacLimit || r.m.sick > S.payroll.sickLimit).length, `מעל ${S.payroll.vacLimit} ימי חופשה או ${S.payroll.sickLimit} מחלה`]];
    const pass = (r) => F === "all" || (F === "missing" && r.m.missing) || (F === "run" && r.m.maxRun >= 2) || (F === "inonly" && r.m.inOnly) || (F === "outonly" && r.m.outOnly) || (F === "hours" && r.m.norm && r.m.mins < r.m.norm * 0.95) || (F === "leave" && (r.m.vac > S.payroll.vacLimit || r.m.sick > S.payroll.sickLimit));
    const T = iso(TODAY); const inNow = tracked().filter((e) => dayStatus(e.id, T)[0] === "במשמרת").length;
    return `<div class="toolbar"><div class="seg">${[["week", "השבוע"], ["month", "החודש"]].map(([k, l]) => `<button class="${per === k ? "on" : ""}" data-a="hr-per" data-v="${k}">${l}</button>`).join("")}</div>${hrMgrSel()}<span class="sub">עכשיו במשמרת: <b>${inNow}</b> · לא החתימו היום: <b>${tracked().filter((e) => dayStatus(e.id, T)[0] === "לא החתים/ה").length}</b></span></div>
      <div class="hrk">${filters.map(([k, l, n, s]) => `<button class="hrc ${F === k ? "on" : ""} ${k !== "all" && n ? "warn" : ""}" data-a="hr-f" data-v="${k}" aria-pressed="${F === k}"><b>${n}</b><span>${l}</span><small>${s}</small></button>`).join("")}</div>
      <div class="tbl"><table><thead><tr><th>עובד</th><th>שעות מול תקן</th><th>ימים</th><th>בלי החתמה</th><th>כניסה / יציאה בלבד</th><th>חופשה</th><th>מחלה</th><th>חריגות</th></tr></thead><tbody>${rows.filter(pass).map(({ e, m }) => { const pct = m.norm ? Math.round((m.mins / m.norm) * 100) : 100; return `<tr class="click" data-a="pay-open" data-v="${e.id}"><td><b>${esc(e.name)}</b><div class="sub">${esc(e.dept)}</div></td><td><div class="hbar"><span style="width:${Math.min(100, pct)}%" class="${pct < 95 ? "low" : ""}"></span></div><span class="num sub">${hhmm(m.mins)} / ${hhmm(m.norm)} · ${pct}%</span></td><td class="num">${m.cnt["עבודה"] || 0}</td><td>${m.missing ? chip(`${m.missing}${m.maxRun >= 2 ? ` · ${m.maxRun} ברצף` : ""}`, "bad") : "—"}</td><td>${m.inOnly || m.outOnly ? chip(`${m.inOnly ? `כניסה בלבד ${m.inOnly}` : ""}${m.inOnly && m.outOnly ? " · " : ""}${m.outOnly ? `יציאה בלבד ${m.outOnly}` : ""}`, "warn") : "—"}</td><td class="num ${m.vac > S.payroll.vacLimit ? "bad" : ""}">${m.vac || "—"}</td><td class="num ${m.sick > S.payroll.sickLimit ? "bad" : ""}">${m.sick || "—"}</td><td>${m.blocking ? chip(`${m.blocking} לתיקון`, "bad") : chip("תקין", "ok")}</td></tr>`; }).join("") || `<tr><td colspan="8">${empty("אין עובדים בסינון הזה.")}</td></tr>`}</tbody></table></div>
      <p class="sub">לחיצה על עובד פותחת את החודש שלו בלשונית "שכר". הספים (${S.payroll.vacLimit} ימי חופשה, ${S.payroll.sickLimit} ימי מחלה בחודש) ניתנים לשינוי ב"דוחות במייל".</p>`;
  }
  function payrollTab() {
    const list = tracked(); const sel = U.payEmp && E(U.payEmp) ? U.payEmp : list[0].id; const F = U.payF || "all";
    const counts = Object.keys(REP_ST).map((s) => [s, list.filter((e) => rep(e.id).st === s).length]);
    const drafts = list.filter((e) => rep(e.id).st === "טיוטה").length;
    const steps = [["בדיקה ותיקון", list.filter((e) => empMonth(e.id, PM.from, PM.to).blocking === 0).length], ["נשלח לעובדים", list.filter((e) => rep(e.id).st !== "טיוטה").length], ["תיקונים מעובדים", list.filter((e) => rep(e.id).props.every((p) => p.st !== "pending")).length], ["אושר בשכר", list.filter((e) => rep(e.id).st === "אושר").length], ["ייצוא למיכפל", S.payroll.exportedAt ? list.length : 0]];
    const m = empMonth(sel, PM.from, PM.to); const r = rep(sel); const bal = balanceTxt(sel, m); const pendP = r.props.filter((p) => p.st === "pending");
    const canOk = m.blocking === 0 && !pendP.length;
    return `<ol class="pflow">${steps.map(([l, n], i) => `<li class="${n === list.length ? "done" : n ? "part" : ""}"><i>${n === list.length ? "✓" : i + 1}</i><span>${l}</span><small>${n}/${list.length}</small></li>`).join("")}</ol>
      <div class="paygrid"><aside class="panel paylist"><div class="row"><h2 class="grow">עובדים</h2>${drafts ? btn(`שלח טיוטות לעובדים (${drafts})`, "pay-send-all", "", "pri sm") : ""}</div>
        <div class="seg wrap">${[["all", "הכל", list.length], ...counts].map(([k, l, n]) => `<button class="${F === k ? "on" : ""}" data-a="pay-f" data-v="${k}">${k === "all" ? l : k} <span class="cnt">${k === "all" ? l === "הכל" ? n : "" : l}</span></button>`).join("")}</div>
        ${list.filter((e) => F === "all" || rep(e.id).st === F).map((e) => { const mm = empMonth(e.id, PM.from, PM.to); const rr = rep(e.id); const pp = rr.props.filter((p) => p.st === "pending").length; return `<button class="pitem ${e.id === sel ? "on" : ""}" data-a="pay-sel" data-v="${e.id}">${avatar(e.id)}<span class="grow"><b>${esc(e.name)}</b><span class="sub">${hhmm(mm.mins)} ש' · ${mm.blocking ? `<b class="bad">${mm.blocking} פערים</b>` : "אין פערים"}${pp ? ` · <b class="warn-t">${pp} תיקונים מהעובד</b>` : ""}</span></span>${chip(rr.st, REP_ST[rr.st])}</button>`; }).join("")}</aside>
      <section class="panel paymain"><div class="row"><div class="grow"><h2>${esc(en(sel))} <span class="sub mono">${esc(E(sel).code.replace(/^EMP-/, ""))}</span></h2><div class="sub">${esc(E(sel).title)} · ${esc(E(sel).dept)} · ${chip(r.st, REP_ST[r.st])}${r.sentAt ? ` · נשלח ${esc(r.sentAt)}` : ""}${r.empAt ? ` · העובד ענה ${esc(r.empAt)}` : ""}</div></div>${r.st === "טיוטה" || r.st === "העובד ביקש תיקונים" ? btn(r.st === "טיוטה" ? "שלח לעובד" : "שלח שוב לעובד", "pay-send", sel, "sm") : ""}${btn("מה העובד רואה", "pay-asemp", sel, "sm ghost")}</div>
        ${pendP.length ? `<div class="callout warn"><p><b>${pendP.length} תיקונים שהעובד ביקש</b> — מסומנים בטבלה. אשרו או דחו כל אחד; שום תיקון לא נכנס לבד.</p></div>` : ""}
        <div class="tbl paytbl"><table><thead><tr><th>יום</th><th>סוג יום</th><th>כניסה ← יציאה</th><th>שעות</th><th>הערות</th></tr></thead><tbody>${m.days.map((x) => { const props = r.props.filter((p) => p.d === x.d); const blk = x.iss.some((i) => i.block); return `<tr class="${blk ? "rbad" : ""} ${props.some((p) => p.st === "pending") ? "rprop" : ""}"><td class="mono">${WD[pd(x.d).getDay()]} ${fd(x.d)}</td>
          <td><select class="dk" data-a2="pay-kind" data-v="${sel}|${x.d}" aria-label="סוג יום ${fd(x.d)}" ${r.st === "אושר" ? "disabled" : ""}>${(x.kind === "חסר" || x.kind === "מנוחה" ? [x.kind, ...DAY_KINDS] : DAY_KINDS).map((k) => `<option ${k === x.kind ? "selected" : ""}>${k}</option>`).join("")}</select>${x.src && x.kind !== "עבודה" ? `<div class="sub">${esc(x.src)}</div>` : ""}</td>
          <td><div class="pedit">${x.ps.map((p, i) => `<label class="pin ${p.d}"><span>${p.d === "in" ? "כניסה" : "יציאה"}</span><input type="time" value="${p.t}" data-a2="pay-time" data-v="${sel}|${x.d}|${i}" aria-label="${p.d === "in" ? "כניסה" : "יציאה"} ${fd(x.d)}" ${r.st === "אושר" ? "disabled" : ""}>${r.st === "אושר" ? "" : `<button class="x" data-a="pay-pdel" data-v="${sel}|${x.d}|${i}" aria-label="מחק">✕</button>`}</label>`).join("")}${r.st === "אושר" || ["חופשה", "מחלה", "מילואים", "אישי", "ללא תשלום"].includes(x.kind) ? "" : `${(() => { const need = !x.ps.length || x.ps[x.ps.length - 1].d === "in"; const dir = x.ps.length && x.ps[x.ps.length - 1].d === "in" ? "out" : "in"; return need ? `<button class="addp" data-a="pay-padd" data-v="${sel}|${x.d}|${dir}">+ ${dir === "out" ? "יציאה" : "כניסה"}</button>` : `<button class="addp mini" data-a="pay-padd" data-v="${sel}|${x.d}|in" aria-label="הוסף מקטע נוסף ב-${fd(x.d)}" title="מקטע נוסף">+</button>`; })()}`}</div></td>
          <td class="num">${x.mins ? hhmm(x.mins) : "—"}</td>
          <td>${x.iss.map((i) => chip(i.kind, i.block ? "bad" : "info")).join(" ")}${props.map((p) => `<div class="prop ${p.st}"><b>העובד מבקש:</b> ${p.kind === "punch" ? `${p.dir === "in" ? "כניסה" : "יציאה"} ${p.t}` : `לסמן ${esc(p.type)}`}${p.note ? ` · "${esc(p.note)}"` : ""} ${p.st === "pending" ? btn("אשר", "pay-pok", `${sel}|${p.id}`, "sm ok") + btn("דחה", "pay-pno", `${sel}|${p.id}`, "sm ghost") : chip(p.st === "ok" ? "אושר" : "נדחה", p.st === "ok" ? "ok" : "mute")}</div>`).join("")}</td></tr>`; }).join("")}</tbody></table></div>
        <div class="paysum"><div><span class="sub">שעות</span><b>${hhmm(m.mins)}</b><small>תקן ${hhmm(m.norm)}</small></div><div><span class="sub">ימי עבודה</span><b>${m.cnt["עבודה"] || 0}</b></div><div><span class="sub">חופשה</span><b>${m.vac}</b><small>יתרה ${bal.vac} מתוך ${bal.b.vac}</small></div><div><span class="sub">מחלה</span><b>${m.sick}</b><small>יתרה ${bal.sick} מתוך ${bal.b.sick}</small></div><div><span class="sub">פערים פתוחים</span><b class="${m.blocking ? "bad" : ""}">${m.blocking}</b></div></div>
        <div class="bar">${r.st === "אושר" ? `${chip(`✓ אושר ע"י ${en(r.okBy)} · ${r.okAt}`, "ok")}${btn("בטל אישור", "pay-unok", sel, "ghost sm")}` : btn(`אשר את הדוח של ${en(sel).split(" ")[0]}`, "pay-ok", sel, "pri", canOk ? "" : `disabled title="${m.blocking ? `${m.blocking} פערים פתוחים` : `${pendP.length} תיקונים ממתינים`}"`)}${!canOk && r.st !== "אושר" ? `<span class="sub">${m.blocking ? `צריך לסגור ${m.blocking} פערים` : ""}${m.blocking && pendP.length ? " ו" : ""}${pendP.length ? `להחליט על ${pendP.length} תיקונים` : ""} לפני אישור.</span>` : r.st !== "העובד אישר" && r.st !== "אושר" ? `<span class="sub">העובד עוד לא אישר — אפשר לאשר בכל זאת.</span>` : ""}</div></section></div>`;
  }
  function reqTab() {
    const l = S.leaves.slice().sort((a, b) => (a.status === "ממתין למנהל" ? -1 : 0) - (b.status === "ממתין למנהל" ? -1 : 0));
    return `<p class="sub">בקשות חופשה, מחלה, מילואים ותיקוני נוכחות שהעובדים שלחו מהאפליקציה. נשלחות למנהל הישיר בוואטסאפ; אפשר לאשר גם מכאן. בקשה שאושרה מופיעה כסוג היום בלשונית "שכר".</p><div class="tbl"><table><thead><tr><th>מס'</th><th>עובד</th><th>בקשה</th><th>מנהל</th><th>מצב</th><th></th></tr></thead><tbody>${l.map((x) => `<tr><td class="mono">${x.id}</td><td>${esc(en(x.emp))}</td><td>${esc(leaveText(x))}${x.reason ? `<div class="sub">${esc(x.reason)}</div>` : ""}</td><td>${esc(en(x.mgr || E(x.emp).manager || "e1"))}${x.by ? `<div class="sub">${esc(x.at || "")} · ${esc(x.via || "")}</div>` : `<div class="sub">נשלח בוואטסאפ</div>`}</td><td>${chip(x.status, LV_ST[x.status])}</td><td class="acts">${x.status === "ממתין למנהל" ? btn("אשר", "lv-ok", x.id, "sm ok") + btn("דחה", "lv-no", x.id, "sm ghost") : ""}</td></tr>`).join("")}</tbody></table></div>`;
  }
  function reportsTab() {
    return `<section class="panel"><h2>דוחות נוכחות במייל</h2><p class="sub">משאבי אנוש בוחרת אילו דוחות, באיזו תדירות ולמי. כל דוח: סיכום במייל (מי לא החתים, כניסה/יציאה בלבד, לא משלימים שעות, חופשה ומחלה מעל הסף) + קובץ Excel.</p>
      <div class="tbl"><table><thead><tr><th>דוח</th><th>תדירות</th><th>מתי</th><th>נמענים</th><th>פורמט</th><th></th></tr></thead><tbody>${S.reportSubs.map((r, i) => `<tr><td><input value="${esc(r.name)}" data-a2="rs-ed" data-v="${i}|name" aria-label="שם הדוח"></td><td><select data-a2="rs-ed" data-v="${i}|freq" aria-label="תדירות">${["יומי", "שבועי", "חודשי"].map((f) => `<option ${f === r.freq ? "selected" : ""}>${f}</option>`).join("")}</select></td><td><input class="mini" value="${esc(r.day)}" data-a2="rs-ed" data-v="${i}|day" aria-label="יום"> <input type="time" value="${r.time}" data-a2="rs-ed" data-v="${i}|time" aria-label="שעה"></td><td><input value="${esc(r.to)}" data-a2="rs-ed" data-v="${i}|to" aria-label="נמענים"></td><td>${esc(r.fmt)}</td><td class="acts">${btn("שלח עכשיו", "rs-send", i, "sm")}${btn("✕", "rs-del", i, "sm ghost", 'aria-label="מחק דוח"')}</td></tr>`).join("")}</tbody></table></div>
      <div class="bar">${btn("+ דוח חדש", "rs-add", "", "")}</div></section>
      <section class="panel"><h2>ספים לבקרה</h2><div class="kset"><label class="fld"><span>ימי חופשה בחודש מעל</span><input type="number" min="0" value="${S.payroll.vacLimit}" data-a2="pl-lim" data-v="vacLimit"></label><label class="fld"><span>ימי מחלה בחודש מעל</span><input type="number" min="0" value="${S.payroll.sickLimit}" data-a2="pl-lim" data-v="sickLimit"></label></div></section>`;
  }
  function michpalRows2() {
    const rows = [];
    tracked().forEach((e) => { const card = e.code.replace(/^EMP-/, ""); for (let d = PM.from; d <= PM.to; d = addDays(d, 1)) { const di = dayInfo(e.id, d); const [y, mo, dd] = d.split("-"); const ds = `${dd}/${mo}/${y}`; if (MICH_ABS[di.kind]) { if (isWork(d)) rows.push([ds, "", MICH_ABS[di.kind], card, "", ""]); continue; } di.ps.forEach((p) => rows.push([ds, p.t, p.d === "in" ? "0" : "1", card, "", ""])); } });
    return rows.sort((a, b) => a[3].localeCompare(b[3]) || a[0].split("/").reverse().join("").localeCompare(b[0].split("/").reverse().join("")) || a[1].localeCompare(b[1]));
  }
  function michpalModal() {
    const list = tracked(); const bad = list.filter((e) => rep(e.id).st !== "אושר").map((e) => { const m = empMonth(e.id, PM.from, PM.to); const r = rep(e.id); const why = []; if (m.blocking) why.push(`${m.blocking} פערי נוכחות`); const pp = r.props.filter((p) => p.st === "pending").length; if (pp) why.push(`${pp} תיקונים מהעובד ממתינים`); if (!why.length) why.push(r.st === "טיוטה" ? "עוד לא נשלח לעובד ולא אושר" : "לא אושר בשכר"); return { e, why }; });
    if (bad.length) return { title: "ייצוא למיכפל — עוד לא אפשר", body: `<div class="callout bad"><p><b>${bad.length} מתוך ${list.length} עובדים לא אושרו.</b> הייצוא נפתח רק כשכל הדוחות אושרו בשכר.</p></div>${bad.map(({ e, why }) => `<div class="row">${avatar(e.id)}<div class="grow"><b>${esc(e.name)}</b><div class="sub">${why.join(" · ")}</div></div>${btn("פתח ותקן", "pay-open", e.id, "sm")}</div>`).join("")}`, foot: btn("סגור", "close", "", "ghost") + btn("ייצוא", "noop", "", "pri", "disabled") };
    const rows = michpalRows2();
    return { title: "ייצוא למיכפל · " + PM.label, body: `<div class="callout ok"><p>✓ כל ${list.length} הדוחות אושרו · ${rows.length} שורות${S.payroll.exportedAt ? ` · יוצא לאחרונה ${S.payroll.exportedAt}` : ""}</p></div><div class="tbl"><table><thead><tr><th>תאריך</th><th>שעה</th><th>קוד פעולה</th><th>זיהוי כרטיס</th></tr></thead><tbody>${rows.slice(0, 10).map((r) => `<tr><td class="mono">${r[0]}</td><td class="mono">${r[1] || "—"}</td><td>${r[2]}</td><td class="mono">${r[3]}</td></tr>`).join("")}</tbody></table></div><p class="sub">מוצגות 10 מתוך ${rows.length}. הקובץ: כותרת "תאריך,שעה,קוד פעולה,זיהוי כרטיס,אירוע,אירוע חלקי", זיהוי כרטיס = קוד העובד בלי EMP-, 0 כניסה / 1 יציאה, היעדרות = קוד ההיעדרות בלי שעה (רק בימי עבודה). במערכת האמיתית: Windows-1255 ו-CRLF.</p>`, foot: btn("סגור", "close", "", "ghost") + btn("הורד קובץ למיכפל", "michpal-dl2", "", "pri") };
  }
  /* the employee's review link (opened from the email) */
  function empReview(me) {
    const m = empMonth(me, PM.from, PM.to); const r = rep(me); const edit = U.revEdit;
    if (r.st === "טיוטה") return `<div class="tile"><b>אין כרגע דוח לבדיקה</b><span class="sub">כשהשכר ישלח את טיוטת ${PM.label}, היא תופיע כאן ובמייל.</span></div>`;
    return `<div class="tile hl"><b>טיוטת נוכחות · ${PM.label}</b><span class="sub">בדקו כל יום. מה שתתקנו נשלח לחשבות השכר לאישור — לא משתנה לבד.</span>${chip(r.st, REP_ST[r.st])}</div>
      ${m.days.map((x) => { const props = r.props.filter((p) => p.d === x.d); return `<div class="tile rv ${x.iss.some((i) => i.block) ? "bad" : ""}"><div class="row"><div class="grow"><b>${WD[pd(x.d).getDay()]} ${fd(x.d)} · ${esc(x.kind)}</b><div class="pchs">${punchChips(me, x.d)}</div>${x.iss.filter((i) => i.block).map((i) => `<span class="bad sub">${esc(i.kind)}</span>`).join("")}${props.map((p) => `<div class="prop ${p.st}">ביקשת: ${p.kind === "punch" ? `${p.dir === "in" ? "כניסה" : "יציאה"} ${p.t}` : esc(p.type)} · ${p.st === "pending" ? "ממתין לשכר" : p.st === "ok" ? "אושר" : "נדחה"}</div>`).join("")}</div><span class="num">${x.mins ? hhmm(x.mins) : ""}</span>${r.st === "אושר" ? "" : btn("תקן", "rev-edit", x.d, "sm ghost")}</div>
        ${edit === x.d ? `<div class="revf"><label class="fld"><span>מה לתקן</span><select id="rv-what" data-f="rv-what" data-live="1"><option value="out" ${fv("rv-what", "out") === "out" ? "selected" : ""}>שעת יציאה</option><option value="in" ${fv("rv-what", "out") === "in" ? "selected" : ""}>שעת כניסה</option><option value="day" ${fv("rv-what", "out") === "day" ? "selected" : ""}>סוג היום (חופשה, מחלה…)</option></select></label>${fv("rv-what", "out") === "day" ? `<label class="fld"><span>סוג היום</span><select id="rv-type" data-f="rv-type">${DAY_KINDS.map((k) => `<option ${k === fv("rv-type", "חופשה") ? "selected" : ""}>${k}</option>`).join("")}</select></label>` : `<label class="fld"><span>שעה</span><input type="time" id="rv-t" data-f="rv-t" value="${fv("rv-t", "17:00")}"></label>`}<label class="fld"><span>הסבר (לא חובה)</span><input id="rv-n" data-f="rv-n" value="${esc(fv("rv-n", ""))}"></label><div class="acts">${btn("הוסף לתיקונים", "rev-add", x.d, "pri sm")}${btn("ביטול", "rev-edit", "", "ghost sm")}</div></div>` : ""}</div>`; }).join("")}
      <div class="acts col">${r.props.some((p) => p.st === "draft") ? btn(`שלח ${r.props.filter((p) => p.st === "draft").length} תיקונים לשכר`, "rev-send", me, "pri big") : ""}${r.st !== "אושר" && r.st !== "העובד אישר" && !r.props.some((p) => p.st === "draft") ? btn("הדוח נכון — מאשר/ת", "rev-ok", me, "ok big", m.blocking ? `disabled title="יש ${m.blocking} פערים — תקנו קודם"` : "") : ""}</div>`;
  }

  /* ---------- pool-vehicle usage log for the Tax Authority (vehicles claimed at 100% deduction) ---------- */
  const TAX_PERIODS = [["2026-11", "נובמבר 2026"], ["2026-10", "אוקטובר 2026"], ["2026", "שנת 2026"]];
  function taxLog(plate, per) {
    const inP = (at) => at.slice(0, per.length) === per;
    const trips = S.trips.filter((t) => t.plate === plate && inP(t.start.at)).sort((a, b) => a.start.at.localeCompare(b.start.at));
    const rows = []; let prevEnd = null, km = 0, mins = 0, gaps = 0, openN = 0, manualN = 0;
    trips.forEach((t) => {
      if (prevEnd != null && t.start.km > prevEnd) { rows.push({ gap: t.start.km - prevEnd, from: prevEnd, to: t.start.km }); gaps += t.start.km - prevEnd; }
      const d = t.end ? t.end.km - t.start.km : null; const m = t.end ? (new Date(t.end.at) - new Date(t.start.at)) / 6e4 : null;
      if (d != null) km += d; if (m != null) mins += m; if (!t.end) openN++; if (!t.start.odo || (t.end && !t.end.odo)) manualN++;
      rows.push({ t, d, m }); prevEnd = t.end ? t.end.km : prevEnd;
    });
    return { trips, rows, km, mins, gaps, openN, manualN };
  }
  function taxDoc(plate, per) {
    const v = VE(plate); const L = taxLog(plate, per); const pl = (TAX_PERIODS.find((x) => x[0] === per) || [per, per])[1];
    const place = (p) => `${esc(PL(p.place) ? PL(p.place).name : "—")}`;
    return `<article class="doc taxdoc">${docHeader("יומן שימוש ברכב", `${plate} · ${esc(v.model)} · ${pl}`)}
      <dl class="dl"><dt>רכב</dt><dd>${plate} · ${esc(v.model)} · ${esc(v.owner)}</dd><dt>שימוש</dt><dd>רכב מסחרי במאגר, לא מוקצה לעובד · נדרש לצורך הוצאות בשיעור 100%</dd><dt>תקופה</dt><dd>${pl}</dd><dt>מקור הנתונים</dt><dd>כל נסיעה נרשמת מהטלפון של הנוהג: צילום לוח מחוונים (או הקלדה), מיקום GPS ושעה — בכניסה וביציאה מהרכב</dd></dl>
      <div class="tbl"><table><thead><tr><th>#</th><th>תאריך</th><th>שם הנוהג</th><th>יציאה · מאיפה</th><th>חזרה · לאן</th><th>משך</th><th>ק"מ התחלה</th><th>ק"מ סיום</th><th>ק"מ</th><th>תיעוד</th></tr></thead><tbody>${L.rows.map((r, i) => (!r.gap && (i === 0 || L.rows.slice(0, i).reverse().find((x) => !x.gap)?.t.start.at.slice(0, 10) !== r.t.start.at.slice(0, 10)) ? `<tr class="dayrow"><td colspan="10"><b>${WD[pd(r.t.start.at).getDay()]} ${fd(r.t.start.at)}</b> <span class="sub">${L.trips.filter((t) => t.start.at.slice(0, 10) === r.t.start.at.slice(0, 10)).length} נסיעות · ${L.trips.filter((t) => t.end && t.start.at.slice(0, 10) === r.t.start.at.slice(0, 10)).reduce((s2, t) => s2 + t.end.km - t.start.km, 0).toLocaleString("he-IL")} ק"מ</span></td></tr>` : "") + (r.gap ? `<tr class="rbad"><td></td><td colspan="9"><b>פער לא מתועד: ${r.gap.toLocaleString("he-IL")} ק"מ</b> (בין ${r.from.toLocaleString("he-IL")} ל-${r.to.toLocaleString("he-IL")}) — לבירור לפני הגשה</td></tr>` : `<tr class="${!r.t.end ? "ropen" : ""}"><td class="num">${L.rows.slice(0, i).filter((x) => !x.gap).length + 1}</td><td class="mono">${fd(r.t.start.at)}</td><td>${esc(en(r.t.emp))}</td><td><span class="mono">${r.t.start.at.slice(11, 16)}</span> · ${place(r.t.start)}</td><td>${r.t.end ? `<span class="mono">${r.t.end.at.slice(11, 16)}</span> · ${place(r.t.end)}` : chip("בנסיעה", "warn")}</td><td class="num">${r.m != null ? hhmm(r.m) : "—"}</td><td class="num">${r.t.start.km.toLocaleString("he-IL")}</td><td class="num">${r.t.end ? r.t.end.km.toLocaleString("he-IL") : "—"}</td><td class="num"><b>${r.d != null ? r.d.toLocaleString("he-IL") : "—"}</b>${tripFlag(r.t) ? `<div>${chip("⚠ " + tripFlag(r.t), "bad")}</div>` : ""}</td><td class="sub">${r.t.start.odo || (r.t.end && r.t.end.odo) ? "📷 צילום מונה + GPS" : "הקלדה + GPS"}${r.t.end ? `<div>✓ אושר ע"י הנוהג בטלפון</div>` : ""}</td></tr>`)).join("") || `<tr><td colspan="10">${empty("אין נסיעות בתקופה הזו.")}</td></tr>`}</tbody>
      <tfoot><tr><td colspan="5"><b>סה"כ ${L.trips.length} נסיעות</b></td><td class="num"><b>${hhmm(L.mins)}</b></td><td colspan="2"></td><td class="num"><b>${L.km.toLocaleString("he-IL")}</b></td><td></td></tr></tfoot></table></div>
      ${L.trips.some((t) => tripFlag(t)) ? `<p class="bad"><b>${L.trips.filter((t) => tripFlag(t)).length} נסיעות לא סבירות</b> (מעל ${MAX_KMH} קמ"ש ממוצע) — לבדוק את קריאות המונה לפני הגשה.</p>` : ""}
      ${L.gaps || L.openN ? `<p class="bad"><b>לפני הגשה:</b> ${L.gaps ? `${L.gaps.toLocaleString("he-IL")} ק"מ לא מתועדים` : ""}${L.gaps && L.openN ? " · " : ""}${L.openN ? `${L.openN} נסיעות עדיין פתוחות` : ""}.</p>` : `<p class="good-t">✓ רצף ק"מ מלא — כל ק"מ בתקופה משויך לנסיעה ולנוהג.</p>`}
      <div class="sigsg"><div class="sigb"><div class="sigv"></div><span class="sigl"><b>מנהל/ת הצי</b> · ${esc(en("e1"))}</span></div><div class="sigb"><div class="sigv"></div><span class="sigl"><b>תאריך</b></span></div></div>
      <footer><span>הופק ${stamp()} · תפעול 360</span><span>הנתונים נשמרים 7 שנים ואינם ניתנים לעריכה בלי רישום ביומן</span></footer></article>`;
  }
  function taxCsv(plate, per) {
    const L = taxLog(plate, per); const v = VE(plate);
    const rows = [["מספר רכב", "תאריך", "שם הנוהג", "שעת יציאה", "מאיפה", "שעת חזרה", "לאן", "ק\"מ התחלה", "ק\"מ סיום", "ק\"מ", "תיעוד"]];
    L.rows.forEach((r) => { if (r.gap) rows.push([plate, "", "פער לא מתועד", "", "", "", "", r.from, r.to, r.gap, ""]); else rows.push([plate, fd(r.t.start.at), en(r.t.emp), r.t.start.at.slice(11, 16), PL(r.t.start.place) ? PL(r.t.start.place).name : "", r.t.end ? r.t.end.at.slice(11, 16) : "", r.t.end && PL(r.t.end.place) ? PL(r.t.end.place).name : "", r.t.start.km, r.t.end ? r.t.end.km : "", r.d != null ? r.d : "", r.t.start.odo ? "צילום" : "הקלדה"]); });
    return "﻿" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n") + `\r\n"סה\"כ","","","","","","","","",${L.km},""` + "\r\n" + `"${v.model}"`;
  }

  /* ---------- walkthrough round: bot trips & loans, my documents, auto service booking, fine links, subscriptions ---------- */
  const SUB_PROVIDERS = ["פנגו", "מנהרות הכרמל", "כביש 6", "כביש 6 צפון"];
  function subOpen(v, pv, by) { v.subsState = v.subsState || {}; if (!S.subCreds[pv].set) { v.subsState[pv] = { st: "ממתין לפרטי התחברות", at: stamp(), by: "אוטומטי", driver: v.driver }; return; } v.subsState[pv] = { st: "פעיל", at: stamp(), by: by === "auto" ? "אוטומטי" : en(by), driver: v.driver }; act(`מנוי ${pv} ${by === "auto" ? "נפתח אוטומטית" : "נפתח"} לרכב ${v.plate}${v.driver ? ` · ${en(v.driver)}` : ""}`); }
  function ensureRound2() {
    if (!S.loanAuth) S.loanAuth = ["e5", "e8"];
    if (!S.subCreds) S.subCreds = { "פנגו": { user: "fleet@company", set: true }, "מנהרות הכרמל": { user: "", set: false }, "כביש 6": { user: "51-555555-5", set: true }, "כביש 6 צפון": { user: "", set: false } };
    if (!S.subDefaults) S.subDefaults = SUB_PROVIDERS.slice();
    S.vehicles.forEach((v) => { if (!v.subsState) { v.subsState = {}; (v.subs || []).forEach((s) => { const k = s === "כביש 6" ? "כביש 6" : s === "פנגו" ? "פנגו" : s; v.subsState[k] = { st: "פעיל", at: "01.11", by: "ייבוא", driver: v.driver }; }); } });
    if (!S.leaves.some((l) => l.id === "LV-0231")) { const v = VE("12-345-67"); if (v && v.driver) S.leaves.push({ id: "LV-0231", emp: v.driver, kind: "חופשה", from: "2026-12-02", to: "2026-12-02", reason: "", status: "אושר", by: "e1", at: "18.11 10:00", via: "קונסולה" }); }
  }
  /* calendar-aware slots: a slot on a day the driver is on approved leave is not offered */
  function slotsFor(v) { return SLOTS4.map((s) => { const [d] = s.split(" "); const [dd, mm] = d.split("."); const iso2 = `2026-${mm}-${dd}`; const off = v.driver && S.leaves.find((l) => l.emp === v.driver && l.status === "אושר" && l.kind !== "תיקון נוכחות" && l.from <= iso2 && l.to >= iso2); return { s, ok: !off, why: off ? `${off.kind} לפי היומן` : "" }; }); }

  /* my documents: everything the employee signed or that was issued to them */
  function myDocs(me) {
    const out = [];
    S.requests.filter((r) => r.emp === me).forEach((r) => out.push({ at: r.created, kind: "פרוטוקול הרשאות", name: `${r.type} · ${r.id}`, open: ["modal", `protocol:${r.id}:exec`], st: r.stage === "done" ? "סופי" : "בתהליך" }));
    S.vehicles.forEach((v) => v.handovers.filter((h) => h.emp === me).forEach((h) => out.push({ at: h.at, kind: `פרוטוקול ${h.dir} רכב`, name: `${v.plate} · ${h.id}`, open: ["modal", `hodoc:${v.plate}:${h.id}`], st: "חתום" })));
    S.loans.filter((l) => l.emp === me).forEach((l) => out.push({ at: l.out, kind: "אישור קבלת ציוד", name: `${l.items.map((i) => AS(i) ? AS(i).name : i).join(", ")} · ${l.id}`, open: ["modal", `loandoc:${l.id}`], st: l.via === "וואטסאפ" ? "אושר בוואטסאפ" : "חתום" }));
    (S.toSign || []).filter((d) => d.signed && (d.emp || S.me.personal) === me).forEach((d) => out.push({ at: d.signedAt || iso(TODAY), kind: "מסמך חתום", name: d.text, open: ["modal", `signed:${d.id}`], st: "חתום" }));
    S.docs.filter((d) => d.refs.some((r) => r.t === "emp" && r.id === me)).forEach((d) => out.push({ at: d.date, kind: d.kind, name: d.name, open: ["modal", `docview:${d.id}`], st: "" }));
    S.fines.filter((f) => f.emp === me).forEach((f) => out.push({ at: f.received, kind: "דוח תנועה", name: `${f.plate} · ${f.no || f.id}`, open: ["modal", `fine:${f.id}`], st: f.status }));
    return out.sort((a, b) => (a.at < b.at ? 1 : -1));
  }
  function loanDoc(l) {
    return `<article class="doc">${docHeader("אישור קבלת ציוד בהשאלה", `${l.id} · ${fd(l.out)}`)}<dl class="dl"><dt>עובד/ת</dt><dd>${esc(en(l.emp))}</dd><dt>להחזיר עד</dt><dd>${fd(l.due)}</dd><dt>הוצא ע"י</dt><dd>${esc(l.byName || en(S.me.field))}${l.via ? ` · ${esc(l.via)}` : ""}</dd></dl><table><thead><tr><th>קוד</th><th>פריט</th></tr></thead><tbody>${l.items.map((i) => `<tr><td class="mono">${i}</td><td>${esc(AS(i) ? AS(i).name : i)}</td></tr>`).join("")}</tbody></table><p>אני מאשר/ת שקיבלתי את הפריטים במצב תקין ואחזיר אותם עד המועד שנקבע.</p><div class="sigsg">${l.via === "וואטסאפ" ? `<div class="sigb"><div class="sigv"><span class="dstamp">✓ אושר בוואטסאפ · ${esc(l.ackAt || "")}</span></div><span class="sigl"><b>המקבל/ת</b> · ${esc(en(l.emp))}</span></div>` : sigBox("המקבל/ת", en(l.emp), fd(l.out))}</div><footer><span>מסמך נעול · ${l.id}</span><span>נשמר באזור האישי של העובד</span><span>הופק ע"י תפעול 360</span></footer></article>`;
  }

  /* document type recognition on upload (AI, with a filename fallback) */
  const DOC_GUESS = [[/רישיון|רשיון|license|rishayon/i, "רישיון רכב"], [/פוליס|policy|ביטוח|insur/i, "פוליסת ביטוח"], [/חשבונית|invoice|קבלה|receipt/i, "חשבונית"], [/אחריות|warranty/i, "תעודת אחריות"], [/חוזה|contract/i, "חוזה חתום"], [/טיפול|service/i, "דוח טיפול"]];
  async function classifyDoc(blob, name, t, id) {
    U.f.atAuto = "מזהה את סוג המסמך…"; render();
    let kind = null, how = "";
    const sample = await getSample(); let lim = null; if (sample) lim = await sample.limits().catch(() => null);
    if (sample && lim && lim.images) { try { const r = await sample.json(`Classify this document photo. Answer only JSON {"kind": one of ${JSON.stringify(DOC_KINDS)}, "expiry": "YYYY-MM-DD" or null}. Israeli documents: רישיון רכב is the vehicle licence, פוליסת ביטוח an insurance policy.`, { images: [blob], modelTier: "default" }); if (r && DOC_KINDS.includes(r.kind)) { kind = r.kind; how = "זוהה ע\"י AI"; if (r.expiry) U.f["at-exp"] = r.expiry; } } catch (e) { /* fall back */ } }
    if (!kind) { const g = DOC_GUESS.find(([re]) => re.test(name || "")); if (g) { kind = g[1]; how = "זוהה לפי שם הקובץ"; } }
    if (!kind) { const slots = t === "veh" ? ["רישיון רכב", "פוליסת ביטוח"] : t === "pol" ? ["פוליסה חתומה", "דף רשימה", "אישור קיום ביטוח"] : ["חשבונית"]; const have = docsFor(t, id).map((d) => d.kind); kind = slots.find((k) => !have.includes(k)) || slots[0]; how = "הוצע לפי מה שחסר בתיק"; }
    U.f["at-kind"] = kind; U.f.atAuto = `${how}: ${kind} — אפשר לשנות`; render();
  }

  /* bot: pool-vehicle trip and authorised loans */
  function botTrip(user, tx, st) {
    const T = st.trip;
    if (!T) {
      const plate = (tx.match(/\d{2,3}-\d{2,3}-\d{2}/) || [])[0]; const open = myTrip(user);
      if (/^יצאתי/.test(tx)) { if (!open) return "אין לך נסיעה פתוחה."; st.trip = { phase: "end", plate: open.plate, step: "km" }; return [`סיום נסיעה ברכב ${open.plate} 🚙\nצלם/י את לוח המחוונים (או כתוב/י את הק"מ).`, ["📷 תמונה לדוגמה"]]; }
      if (open) return [`את/ה כבר ברכב ${open.plate}. כשתצא/י כתוב/י "יצאתי מהרכב".`, ["יצאתי מהרכב"]];
      if (plate && !(VE(plate) || {}).pool) return `${plate} אינו רכב מאגר.`;
      if (!plate) { const free = S.vehicles.filter((v) => v.pool && !openTrip(v.plate)); return [`על איזה רכב? (או סרוק/י את ה-QR שעל לוח המחוונים)`, free.map((v) => `נכנסתי ל-${v.plate}`).slice(0, 3)]; }
      if (openTrip(plate)) return `הרכב ${plate} בשימוש ע"י ${en(openTrip(plate).emp)} מ-${tWhen(openTrip(plate).start.at)}.`;
      st.trip = { phase: "start", plate, step: "km" }; return [`נכנסת לרכב ${plate} · ${VE(plate).model} 🚙\nצלם/י את לוח המחוונים (או כתוב/י את הק"מ).`, ["📷 תמונה לדוגמה"]];
    }
    if (T.step === "km") { const n = +tx.replace(/[^\d]/g, ""); if (!(n > 1000)) return ["כתוב/י את הק\"מ שבלוח המחוונים (מספר), או שלח/י תמונה.", ["📷 תמונה לדוגמה"]]; const v = VE(T.plate); const min = T.phase === "start" ? v.km : myTrip(user).start.km; if (n < min) return `המספר נמוך מהק"מ האחרון (${min.toLocaleString("he-IL")}). בדוק/י ושלח/י שוב.`; T.km = n; T.step = "loc"; return [`${n.toLocaleString("he-IL")} ק"מ ✅\nשלח/י מיקום כדי לרשום ${T.phase === "start" ? "מאיפה יצאת" : "איפה החנית"}.`, ["📍 שליחת מיקום"]]; }
    if (T.step === "loc" && /מיקום/.test(tx)) {
      const v = VE(T.plate); st.trip = null;
      if (T.phase === "start") { const pos = fakeFix(v.lastPos.place); const t = startTrip(T.plate, user, pos, T.km); if (T.img) t.start.odo = T.img; saveReading(v, user, T.km, `כניסה לנסיעה ${t.id} · בוט`, null, true); return [`הנסיעה התחילה ✅ ${t.id}\n${PL(pos.place).name} · ${hm()}\nכשתצא/י מהרכב כתוב/י "יצאתי מהרכב".`, ["יצאתי מהרכב"]]; }
      const t = myTrip(user); const pos = fakeFix(t.plate === "81-777-12" ? "G3" : t.start.place); endTrip(t, pos, T.km); if (T.img) t.end.odo = T.img; saveReading(v, user, T.km, `סיום נסיעה ${t.id} · בוט`, null, true); const fl = tripFlag(t); if (fl) act(`⚠ נסיעה ${t.id} סומנה לבדיקה: ${fl}`); return `הנסיעה נסגרה ✅ ${T.km - t.start.km} ק"מ · ${PL(pos.place).name}\nהרכב שוחרר. תודה!${fl ? `\n⚠ ${fl} — סומן לבדיקה של התפעול. אם טעית במספר, כתוב/י לתפעול.` : ""}`;
    }
    return null;
  }
  function botLoan(user, tx, st) {
    const L = st.loan;
    if (!L) {
      const code = (tx.match(/[A-Z]{2}-\d{3,5}/i) || [])[0]; if (!code) return null; const a = AS(code.toUpperCase());
      if (!a) return `לא מצאתי פריט ${code}.`;
      if (!S.loanAuth.includes(user)) return `אין לך הרשאה להוציא השאלות בבוט. אפשר לפנות למחסן, או לבקש מ${en("e1")} להוסיף אותך למורשים.`;
      if (!a.loanable || a.status !== "stock") return `${a.name} (${a.id}) לא זמין להשאלה כרגע${a.holder ? ` — אצל ${en(a.holder)}` : ""}.`;
      st.loan = { code: a.id, step: "who" }; return [`${a.name} (${a.id}) · ${locShort(a.loc)} 🧰\nלמי ההשאלה?`, ["לעצמי", ...S.employees.filter((e) => e.manager === user && e.id !== user).slice(0, 2).map((e) => e.name)]];
    }
    if (L.step === "who") { const e = /^לעצמי/.test(tx) ? E(user) : S.employees.find((x) => x.name === tx || tx.includes(x.name)); if (!e) return ["למי? כתוב/י שם עובד.", ["לעצמי"]]; L.emp = e.id; L.step = "due"; return [`עד מתי?`, ["יום", "3 ימים", "שבוע"]]; }
    if (L.step === "due") { const n = /^יום/.test(tx) ? 1 : /^3/.test(tx) ? 3 : 7; L.due = addDays(iso(TODAY), n); L.step = "ack"; return [`${AS(L.code).name} → ${en(L.emp)} עד ${fd(L.due)}.\n${L.emp === user ? "מאשר/ת שקיבלת את הפריט במצב תקין?" : `${en(L.emp)} יקבל/תקבל אישור לחתימה.`}`, L.emp === user ? ["מאשר קבלה ✅", "ביטול"] : ["שלח לאישור ✅", "ביטול"]]; }
    if (L.step === "ack") { st.loan = null; if (/^ביטול/.test(tx)) return "בוטל 🗑️"; const id = next("LN"); const a = AS(L.code); S.loans.unshift({ id, emp: L.emp, items: [a.id], out: iso(TODAY), due: L.due, status: "open", returned: [], via: "וואטסאפ", ackAt: stamp(), byName: `${en(user)} (בוט)` }); a.status = "loan"; a.holder = L.emp; S.moves.push({ asset: a.id, at: iso(TODAY), text: `הושאל ל${en(L.emp)} · ${id} · בבוט ע"י ${en(user)}` }); act(`${en(user)} הוציא/ה בבוט ${a.name} ל${en(L.emp)} · ${id}`); if (L.emp !== user) pushChat(L.emp, `קיבלת בהשאלה 🧰 ${a.name} (${a.id})\nמ${en(user)} · להחזיר עד ${fd(L.due)}.\nמאשר/ת שקיבלת במצב תקין?`, ["מאשר קבלה ✅"]); return `נפתחה השאלה ${id} ✅\nאישור הקבלה נשמר באזור האישי. אזכיר יום לפני ההחזרה.`; }
    return null;
  }

  /* ---------- round 3: exact back, trip plausibility, fine photo fill, fine escalation, temporary vehicle ---------- */
  /* back returns to the exact screen (view + tab + scroll) we came from */
  const NAVSTACK = [];
  function pushBack() { NAVSTACK.push({ view: U.view, tab: U.tab, param: U.param, y: window.scrollY }); if (NAVSTACK.length > 20) NAVSTACK.shift(); }
  function goBack(fallback) { const b = NAVSTACK.pop(); if (!b) return go(fallback); U.mode = "console"; U.view = b.view; U.param = b.param; U.tab = b.tab; U.modal = null; U.drawer = null; try { history.replaceState(null, "", "#" + b.view); } catch (e) { /* n/a */ } render(); window.scrollTo(0, b.y || 0); }
  const backLabel = (fallbackLabel) => { const b = NAVSTACK[NAVSTACK.length - 1]; if (!b) return fallbackLabel; const nav = NAV.flatMap((g) => g[1]).find((x) => x[0] === b.view); const tl = { trips: "רכבי מאגר", svc: "טיפולים", km: "ניצול ק\"מ", fines: "דוחות תנועה", subs: "מנויים", leasing: "ליסינג", board: "לוח מסירות", payroll: "סגירת חודש", hr: "בקרה" }[b.tab]; return `${nav ? nav[1] : fallbackLabel}${tl ? ` · ${tl}` : ""}${b.param ? ` · ${b.param}` : ""}`; };

  /* trips: flag physically impossible trips */
  const MAX_KMH = 140;
  function tripSpeed(t) { if (!t.end) return 0; const h = Math.max(1 / 60, (new Date(t.end.at) - new Date(t.start.at)) / 36e5); return (t.end.km - t.start.km) / h; }
  const tripFlag = (t) => (t.end && tripSpeed(t) > MAX_KMH ? `לא סביר: ${(t.end.km - t.start.km).toLocaleString("he-IL")} ק"מ ב-${hhmm(Math.max(1, (new Date(t.end.at) - new Date(t.start.at)) / 6e4))} (${Math.round(tripSpeed(t)).toLocaleString("he-IL")} קמ"ש)` : "");

  /* fine from a photo: fields filled automatically (AI, with a demo fallback) */
  async function fineFromPhoto(blob) {
    U.f.fnAuto = "קורא את הדוח…"; render();
    let r = null; const sample = await getSample(); let lim = null; if (sample) lim = await sample.limits().catch(() => null);
    if (sample && lim && lim.images) { try { r = await sample.json(`This is an Israeli traffic ticket (דוח תנועה / הודעת תשלום קנס). Extract JSON {"plate":"NN-NNN-NN or NNN-NN-NNN","at":"YYYY-MM-DDTHH:MM","amount":number,"points":number,"no":"ticket number","authority":"משטרת ישראל" or "עירייה" or "רשות אחרת","place":"short place","kind": one of ${JSON.stringify(FINE_KINDS)}, "payBy":"YYYY-MM-DD" or null}. Use null when unreadable.`, { images: [blob], modelTier: "default" }); } catch (e) { r = null; } }
    const demo = !r; if (demo) r = { plate: "33-221-10", at: "2026-11-19T13:05", amount: 250, points: 0, no: "9-11-500812", authority: "משטרת ישראל", place: "כביש 1, מחלף הראל", kind: "מהירות" };
    const set = (k, v) => { if (v != null && v !== "") U.f[k] = String(v); };
    set("fn-plate", r.plate); set("fn-at", r.at); set("fn-amt", r.amount); set("fn-pts", r.points); set("fn-no", r.no); set("fn-auth", r.authority); set("fn-place", r.place); set("fn-kind", r.kind);
    U.f.fnAuto = demo ? "מולא מתמונת הדוח (הדגמה — בלי AI). בדקו ותקנו." : "מולא מתמונת הדוח ע\"י AI. בדקו ותקנו."; render();
  }

  /* temporary / replacement vehicle (accident, service…) */
  function ensureRound3() { S.tempCars = S.tempCars || []; }
  const activeTemp = (plate) => S.tempCars.find((x) => x.orig === plate && !x.endedAt);
  function startTemp(orig, repl, reason, to) {
    const v = VE(orig); const emp = v.driver; const tc = { id: next("TC"), orig, repl, emp, reason, from: iso(TODAY), to: to || null, at: stamp() }; S.tempCars.unshift(tc);
    const rv = VE(repl); if (rv) { tc.replWasPool = !!rv.pool; rv.tempFor = tc.id; }
    v.subsState = v.subsState || {}; Object.keys(v.subsState).forEach((pv) => { if (v.subsState[pv].st === "פעיל") { v.subsState[pv] = { ...v.subsState[pv], st: "מושהה · רכב ב" + reason, at: stamp(), by: "אוטומטי" }; } });
    const subsOn = S.subDefaults.filter((pv) => S.subCreds[pv].set);
    tc.subs = subsOn;
    act(`רכב חלופי ${repl} ל${en(emp)} במקום ${orig} (${reason}) · המנויים הועברו זמנית: ${subsOn.join(", ")}`);
    if (emp) pushChat(emp, `קיבלת רכב חלופי ${repl}${rv ? ` · ${rv.model}` : ""} במקום ${orig} (${reason}) 🚗\n${to ? `עד ${fd(to)}` : "עד שהרכב יחזור"}.\nהמנויים (${subsOn.join(" · ")}) הועברו לרכב החלופי.`);
    return tc;
  }
  function endTemp(id) {
    const tc = S.tempCars.find((x) => x.id === id); tc.endedAt = stamp(); const v = VE(tc.orig); const rv = VE(tc.repl); if (rv) delete rv.tempFor;
    Object.keys(v.subsState || {}).forEach((pv) => { if (/^מושהה/.test(v.subsState[pv].st)) v.subsState[pv] = { ...v.subsState[pv], st: "פעיל", at: stamp(), by: "אוטומטי" }; });
    act(`רכב חלופי ${tc.repl} הוחזר · ${en(tc.emp)} חזר/ה לרכב ${tc.orig} · המנויים חזרו`);
    if (tc.emp) pushChat(tc.emp, `הרכב ${tc.orig} חזר אליך ✅ הרכב החלופי ${tc.repl} שוחרר והמנויים חזרו לרכב שלך.`);
  }

  /* ---------- round 4: insurance (per-vehicle insured, claims, intake with licence+policy) + Fix (2 teams, vendor wait, two-way sync) ---------- */
  function ensureRound4() {
    if (!S.r4) { S.r4 = true;
      S.teams = ["תפעול", "IT"]; S.vendors = S.vendors || ["קבלן מיזוג", "ספק מדפסות", "חשמלאי חוץ", "ספק תוכנה"];
      S.rules.forEach((r) => { if (!S.teams.includes(r.team)) { r.vendor = r.team; r.team = r.cat === "IT" ? "IT" : "תפעול"; } });
      S.tickets.forEach((t) => { if (!S.teams.includes(t.team)) { t.vendor = { name: t.team, at: t.created.slice(5, 10).split("-").reverse().join("."), eta: null }; t.team = t.cat === "IT" ? "IT" : "תפעול"; } });
      (S.pm || []).forEach((x) => { if (!S.teams.includes(x.team)) { x.vendor = x.team; x.team = "תפעול"; } });
    }
  }
  function notifyOpener(t, text) { if (!t.by || t.by === ME()) return; pushChat(t.by, `עדכון בקריאה ${t.id} (${t.title}):\n${text}\nאפשר לענות כאן — התשובה נכנסת לקריאה.`); (S.botState[t.by] = S.botState[t.by] || {}).tkReply = t.id; t.events.push({ at: stamp(), text: `נשלח בוואטסאפ ל${en(t.by)}` }); }
  function setTicketStatus(t, s, who, via, extra) {
    t.status = s; t.events.push({ at: stamp(), text: `עבר ל"${TST[s][0]}"${extra ? ` · ${extra}` : ""} · ${en(who)}${via ? ` (${via})` : ""}` });
    notifyOpener(t, `הסטטוס עודכן: ${TST[s][0]}${extra ? ` — ${extra}` : ""}`);
    if (t.assignee && t.assignee !== who) pushChat(t.assignee, `${en(who)} עדכן/ה את ${t.id} ל"${TST[s][0]}"${extra ? ` — ${extra}` : ""}.`);
  }
  const vehOfPolicy = (p) => S.vehicles.filter((v) => v.policy === p.id);

  /* ---------- round 5: cameras by site (simple add, per-site viewers, personal app), one phone app, alarm empty-building trigger ---------- */
  const FIELD_USERS = ["e5", "e8"];
  function ensureRound5() {
    if (S.r5) return; S.r5 = true;
    S.camGroups = [{ id: "cg1", name: "משרדים" }, { id: "cg2", name: "מחסן לוגיסטי" }, { id: "cg4", name: "אתר רכסים" }, { id: "cg5", name: "אתר חיפה" }, { id: "cg6", name: "אתר אלעד" }];
    S.cams.forEach((c) => { if (c.group === "cg3") c.group = "cg1"; });
    S.camPerm = { cg1: ["e1", "e10"], cg2: ["e1", "e5", "e8"], cg4: ["e1", "e5"], cg5: ["e1"], cg6: ["e1"] };
    if (S.alarm) { S.alarm.rules.alarm.admins = true; S.alarm.rules.notarmed.admins = true; S.alarm.rules.trouble.admins = true; }
  }
  const camSites = () => S.camGroups;
  const canSeeSite = (emp, sid) => (S.camPerm[sid] || []).includes(emp) || S.caps.groups[0].caps.includes("cameras.view") && emp === S.me.console;
  const mySites = (emp) => camSites().filter((g) => (S.camPerm[g.id] || []).includes(emp));
  const adminIds = () => S.employees.filter((e) => ["e1", "e10"].includes(e.id)).map((e) => e.id);
  function camAddModal() {
    const c = U.ca = U.ca || { step: 0, site: camSites()[0].id, ip: "", user: "viewer", pass: "", found: null, who: null };
    const site = camSites().find((g) => g.id === c.site);
    const steps = ["איפה", "חיבור ומשיכת מצלמות", "מי רואה"];
    let body = `<ol class="stepper sm">${steps.map((s, i) => `<li class="${i < c.step ? "done" : i === c.step ? "now" : ""}"><i>${i < c.step ? "✓" : i + 1}</i><span>${s}</span></li>`).join("")}</ol>`;
    if (c.step === 0) body += `<div class="sitepick">${camSites().map((g) => `<button class="pick ${c.site === g.id ? "on" : ""}" data-a="ca-site" data-v="${g.id}"><span><b>${esc(g.name)}</b></span><span class="sub">${S.cams.filter((x) => x.group === g.id).length} מצלמות</span></button>`).join("")}</div><div class="addline">${inp("ca-new", fv("ca-new", ""), 'placeholder="או אתר חדש — למשל אתר בית שמש" aria-label="אתר חדש"')}${btn("+ הוסף אתר", "ca-newsite", "", "sm")}</div>`;
    if (c.step === 1) body += `<p class="sub">כתובת המקליט (NVR) ב${esc(site.name)}. החיבור עובר דרך השער המקומי של האתר — בלי לפתוח פורטים ובלי להתקין כלום על המקליט. משתמש צפייה בלבד.</p><div class="g2">${field("כתובת המקליט", inp("ca-ip", fv("ca-ip", c.ip || "10.0.0.50"), 'inputmode="decimal" class="mono"'), "ca-ip")}${field("משתמש צפייה", inp("ca-user", fv("ca-user", c.user)), "ca-user")}${field("סיסמה", `<input type="password" id="ca-pass" data-f="ca-pass" autocomplete="new-password" value="${esc(fv("ca-pass", ""))}">`, "ca-pass")}</div>${c.loading ? `<div class="loading"><span class="spin"></span> מתחבר דרך השער ומושך מצלמות…</div>` : c.found ? `<p class="hint ok">נמצאו ${c.found.length} ערוצים. סמנו מה להוסיף ותנו שם — שמות כפולים מסומנים.</p><div class="found">${c.found.map((f, i) => `<label class="frow ${!f.ok ? "off" : ""}"><input type="checkbox" data-a="ca-ch" data-v="${i}" ${f.on ? "checked" : ""} ${f.ok ? "" : "disabled"}><span class="mono">ערוץ ${i + 1}</span><input value="${esc(f.name)}" data-a2="ca-name" data-v="${i}" aria-label="שם ערוץ ${i + 1}" ${f.ok ? "" : "disabled"}>${!f.ok ? chip("לא מחובר", "bad") : c.found.filter((x) => x.name === f.name).length > 1 ? chip("שם כפול", "warn") : ""}</label>`).join("")}</div>` : btn("התחבר ומשוך מצלמות", "ca-pull", "", "pri")}`;
    if (c.step === 2) { const who = c.who || S.camPerm[c.site] || ["e1"]; body += `<p class="sub">מי יראה את המצלמות של ${esc(site.name)} — באפליקציה בטלפון ובקונסולה. מי שלא ברשימה לא רואה אותן בכלל. כל צפייה נרשמת ביומן.</p><div class="who">${S.employees.filter((e) => e.status !== "left").map((e) => `<label class="chk"><input type="checkbox" data-a="ca-who" data-v="${e.id}" ${who.includes(e.id) ? "checked" : ""}> ${esc(e.name)} <span class="sub">${esc(e.title)}</span></label>`).join("")}</div>`; }
    const foot = btn("ביטול", "close", "", "ghost") + (c.step > 0 ? btn("חזרה", "ca-step", c.step - 1, "ghost") : "") + (c.step < 2 ? btn("המשך", "ca-step", c.step + 1, "pri", c.step === 1 && !(c.found && c.found.some((f) => f.on)) ? "disabled" : "") : btn(`שמור ${c.found ? c.found.filter((f) => f.on).length : 0} מצלמות`, "ca-save", "", "pri"));
    return wrapModal(`הוספת מצלמות`, body, foot, true);
  }
  function camSitesView(forEmp) {
    const sites = forEmp ? mySites(forEmp) : camSites();
    return sites.map((g) => { const cs = S.cams.filter((x) => x.group === g.id); return `<section class="panel site"><div class="row"><h2 class="grow">${esc(g.name)} <span class="cnt">${cs.length}</span></h2>${forEmp ? "" : `<span class="sub">רואים: ${(S.camPerm[g.id] || []).map((u) => esc(en(u))).join(", ") || "—"}</span>${btn("מי רואה", "modal", "camwho:" + g.id, "sm ghost")}${btn("+ מצלמות", "ca-open", g.id, "sm")}`}</div>${cs.length ? `<div class="cams">${cs.map((c) => camTile(c)).join("")}</div>` : `<p class="sub">עוד אין מצלמות באתר. ${forEmp ? "" : btn("+ הוסף מצלמות", "ca-open", g.id, "sm pri")}</p>`}</section>`; }).join("") || empty("אין אתרים שמותר לך לראות.");
  }
  /* empty building but alarm not armed → alert admins */
  function alarmEmptyCheck() {
    if (!S.alarm) return; const lit = S.zones.filter((z) => !z.protected && z.on); const st = alPartState(1);
    if (!lit.length && !st.armed && !S.alarm.emptyAlert) { S.alarm.emptyAlert = stamp(); const to = [...new Set([...S.alarm.rules.notarmed.l1, ...adminIds()])]; to.forEach((u) => pushChat(u, `🌙 כל התאורה והמזגנים במשרד ראשי כבויים — אבל האזעקה לא דרוכה.\nמישהו שכח לדרוך? אם המבנה ריק — צריך לדרוך.`)); act(`🌙 המבנה ריק (תאורה ומיזוג כבויים) והאזעקה לא דרוכה — התראה ל${to.map(en).join(", ")}`); }
    if (lit.length) S.alarm.emptyAlert = null;
  }

  /* ---------- round 6: lighting & AC (separate layers, AC coverage, floor plan upload + draw), control only by management, one phone app ---------- */
  function ensureRound6() {
    if (S.r6) return; S.r6 = true;
    S.lightCtl = ["e1", "e3"]; // management + chosen people (add בת שבע here once she is in the employee list)
    S.acs = [{ id: "AC1", name: "מזגן מרכזי · אופן ספייס", ch: "P1/14", zones: ["z1", "z4"], on: true, set: 23, mode: "קירור" }, { id: "AC2", name: "מזגן · חדר ישיבות 2", ch: "P1/15", zones: ["z2"], on: false, set: 24, mode: "קירור", asset: "AC-0012" }, { id: "AC3", name: "מזגן · חדר 214", ch: "P1/16", zones: ["z5", "z3"], on: false, set: 24, mode: "קירור", asset: "AC-0015" }, { id: "AC4", name: "מזגן · לובי", ch: "P1/12", zones: ["z6"], on: true, set: 22, mode: "קירור" }];
    S.floorImg = S.floorImg || {};
    S.zones.forEach((z) => delete z.personal);
  }
  const canCtl = (emp) => (S.lightCtl || []).includes(emp);
  const acColor = (i) => ["#2563eb", "#0d9488", "#9333ea", "#ea580c"][i % 4];
  function floorPlan(floor, layer) {
    const zs = S.zones.filter((z) => z.floor === floor); const sel = U.acSel; const acs = S.acs.filter((a) => a.zones.some((zid) => zs.some((z) => z.id === zid)));
    const coverOf = (z) => acs.findIndex((a) => a.zones.includes(z.id) && (!sel || a.id === sel));
    return `<div class="floor ${U.planEdit ? "editing" : ""} layer-${layer}" role="group" aria-label="שרטוט קומה" data-floor="${floor}" ${S.floorImg[floor] ? `style="background-image:url(${S.floorImg[floor]})"` : ""}>
      ${zs.map((z) => { const ci = coverOf(z); const cov = layer === "ac" && ci >= 0; return `<button class="zone${layer === "light" && z.on ? " lit" : ""}${z.protected ? " prot" : ""}${cov ? " cov" : ""}" style="right:${z.x}%;top:${z.y}%;width:${z.w}%;height:${z.h}%;${cov ? `--cov:${acColor(S.acs.indexOf(acs[ci]))}` : ""}" data-a="${layer === "light" ? "zone" : "noop"}" data-v="${z.id}" aria-pressed="${z.on}"><b>${esc(z.name)}</b><span>${layer === "light" ? (z.protected ? "מוגן" : z.on ? "דולק" : "כבוי") : cov ? esc(acs[ci].name.replace(/^מזגן ?·? ?/, "")) : ""}</span></button>`; }).join("")}
      ${layer === "ac" ? acs.map((a) => { const zz = zs.filter((z) => a.zones.includes(z.id)); if (!zz.length) return ""; const x = zz.reduce((s2, z) => s2 + z.x + z.w / 2, 0) / zz.length, y = zz.reduce((s2, z) => s2 + z.y + z.h / 2, 0) / zz.length; return `<button class="acpin ${a.on ? "on" : ""} ${sel === a.id ? "sel" : ""}" style="right:calc(${x}% - 16px);top:calc(${y}% - 16px);--c:${acColor(S.acs.indexOf(a))}" data-a="ac-sel" data-v="${a.id}" aria-label="${esc(a.name)}" title="${esc(a.name)}">${icon("snow")}</button>`; }).join("") : ""}
      ${U.drawRect ? `<span class="drawrect" style="right:${U.drawRect.x}%;top:${U.drawRect.y}%;width:${U.drawRect.w}%;height:${U.drawRect.h}%"></span>` : ""}</div>`;
  }
  function initFloorDraw() {
    const fl = document.querySelector(".floor.editing"); if (!fl) return;
    let start = null; const pct = (e) => { const r = fl.getBoundingClientRect(); return { x: Math.max(0, Math.min(100, ((r.right - e.clientX) / r.width) * 100)), y: Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)) }; };
    fl.onpointerdown = (e) => { if (e.target.closest(".acpin")) return; start = pct(e); fl.setPointerCapture(e.pointerId); };
    fl.onpointermove = (e) => { if (!start) return; const p = pct(e); const rect = { x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) }; let el = fl.querySelector(".drawrect"); if (!el) { el = document.createElement("span"); el.className = "drawrect"; fl.appendChild(el); } Object.assign(el.style, { right: rect.x + "%", top: rect.y + "%", width: rect.w + "%", height: rect.h + "%" }); U.drawRect = rect; };
    fl.onpointerup = () => { if (!start) return; start = null; if (U.drawRect && U.drawRect.w > 4 && U.drawRect.h > 4) { U.modal = "zonenew"; render(); } else { U.drawRect = null; render(); } };
  }

  /* ---------- round 7: add employee, onboarding questionnaire, IT-manager approval with automatic execution ---------- */
  const ONB_EQUIP = ["מחשב נייד", "מסך נוסף", "טלפון נייד", "אוזניות", "כיסא ארגונומי", "ערכת כלים"];
  function ensureRound7() { if (!S.itManager) S.itManager = "e10"; S.onb = S.onb || {}; }
  function itApprovalMsg(r) { return `🔐 קליטה/בקשת הרשאות ${r.id} · *${en(r.emp)}* (${E(r.emp).title})\nלפתוח אוטומטית:\n${r.lines.map((l) => `• ${APP(l.app).name} › ${l.mod} · ${l.level}${APP(l.app).auto ? " (אוטומטי)" : ` (${APP(l.app).executor})`}`).join("\n")}\nמתחיל/ה ${fd(r.start)} · ביקש/ה: ${en(r.by)}\nמאשר/ת?`; }
  function sendToIT(r) { pushChat(S.itManager, itApprovalMsg(r), ["מאשר ✅", "לא ❌", "פרטים"]); (S.botState[S.itManager] = S.botState[S.itManager] || {}).itReq = r.id; }
  function itApprove(r, who, via) {
    r.approvals.owner = { by: who, at: stamp(), via }; afterOwner(r); audit(`${en(who)} אישר/ה כמנהל מערכות מידע (${via}) · ${r.id}`); snapVersion(r, "אושרה · מנהל מערכות מידע");
    const today = days(r.start) <= 0;
    r.lines.forEach((l, i) => { if (APP(l.app).auto && today && l.status === "pending") execLine(r, i, "", "auto"); else if (!APP(l.app).auto && APP(l.app).executorEmp && l.status === "pending") pushChat(APP(l.app).executorEmp, `משימת הרשאה ${r.id}: לפתוח ל${en(r.emp)} — ${APP(l.app).name} › ${l.mod} · ${l.level} עד ${fd(r.start)}.\nכשסיימת כתוב/י "בוצע ${r.id}".`); });
    act(`${r.id} אושרה ע"י ${en(who)} · ${r.lines.filter((l) => APP(l.app).auto).length} מערכות נפתחות אוטומטית${today ? "" : ` ב-${fd(r.start)}`}, ${r.lines.filter((l) => !APP(l.app).auto).length} משימות למבצעים`);
  }
  function onbModal(emp) {
    const e = E(emp); const q = (U.onbq = U.onbq && U.onbq.emp === emp ? U.onbq : { emp, step: 0, work: "office", room: "L121", seat: true, site: "G3", siteSeat: true, equip: ["מחשב נייד", "טלפון נייד"], car: "none", model: "", color: "", pkg: (S.packages.find((p) => p.name === e.title) || S.packages[0]).id, extra: [] });
    const steps = ["סביבת עבודה", "ציוד", "רכב", "הרשאות", "סיכום"]; let body = `<ol class="stepper sm">${steps.map((s, i) => `<li class="${i < q.step ? "done" : i === q.step ? "now" : ""}"><i>${i < q.step ? "✓" : i + 1}</i><span>${s}</span></li>`).join("")}</ol>`;
    if (q.step === 0) body += `<div class="seg">${[["office", "משרד"], ["field", "שטח / אתר"]].map(([k, l]) => `<button class="${q.work === k ? "on" : ""}" data-a="onb-set" data-v="work|${k}">${l}</button>`).join("")}</div>${q.work === "office" ? onbSeatPick(q) : `<div class="g2">${field("אתר", `<select data-a2="onb-v" data-v="site">${S.places.map((p) => `<option value="${p.id}" ${q.site === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>`)}<label class="chk"><input type="checkbox" data-a="onb-tog" data-v="siteSeat" ${q.siteSeat ? "checked" : ""}> צריך מקום ישיבה באתר</label></div>`}`;
    if (q.step === 1) body += `<p class="sub">מה להכין ל${esc(e.name)} ליום הראשון. כל פריט נשמר במלאי ומשויך אליו ביום הקליטה.</p><div class="who">${ONB_EQUIP.map((x) => `<label class="chk"><input type="checkbox" data-a="onb-eq" data-v="${x}" ${q.equip.includes(x) ? "checked" : ""}> ${x}</label>`).join("")}</div>`;
    if (q.step === 2) { const models = [...new Set(S.carCatalog.map((c) => c.model))]; body += `<div class="seg">${[["none", "בלי רכב"], ["lease", "רכב ליסינג צמוד"], ["pool", "גישה לרכבי מאגר"]].map(([k, l]) => `<button class="${q.car === k ? "on" : ""}" data-a="onb-set" data-v="car|${k}">${l}</button>`).join("")}</div>${q.car === "lease" ? `<div class="g2">${field("דגם (מהקטלוג)", `<select data-a2="onb-v" data-v="model">${models.map((m) => `<option ${q.model === m ? "selected" : ""}>${esc(m)}</option>`).join("")}</select>`)}${field("צבע", `<select data-a2="onb-v" data-v="color">${[...new Set(S.carCatalog.filter((c) => c.model === (q.model || models[0])).flatMap((c) => c.colors))].map((c) => `<option ${q.color === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>`)}</div><p class="sub">הבוט ישלח לסוכנים בקשת הצעת מחיר; ההצעות יחזרו לאישורך.</p>` : ""}`; }
    if (q.step === 3) { const pk = S.packages.find((p) => p.id === q.pkg); body += `<p class="sub">בוחרים קבוצת הרשאות (חבילה לפי תפקיד) ומוסיפים אם צריך. אחרי השליחה — מנהל מערכות מידע (${esc(en(S.itManager))}) מאשר בוואטסאפ, והמערכת פותחת לבד.</p><div class="seg wrap">${S.packages.map((p) => `<button class="${q.pkg === p.id ? "on" : ""}" data-a="onb-set" data-v="pkg|${p.id}">${esc(p.name)}</button>`).join("")}</div><div class="tile">${pk.lines.map((l) => `<div class="row"><div class="grow">${esc(APP(l[0]).name)} › ${esc(l[1])}</div><span class="lv">${esc(l[2])}</span>${APP(l[0]).auto ? chip("אוטומטי", "ok") : chip(APP(l[0]).executor, "mute")}</div>`).join("")}</div><div class="who">${S.apps.filter((a) => !pk.lines.some((l) => l[0] === a.id)).map((a) => `<label class="chk"><input type="checkbox" data-a="onb-ex" data-v="${a.id}" ${q.extra.includes(a.id) ? "checked" : ""}> + ${esc(a.name)} · ${esc(a.modules[0])}</label>`).join("")}</div>`; }
    if (q.step === 4) { const pk = S.packages.find((p) => p.id === q.pkg); body += `<div class="tile"><b>${esc(e.name)} · ${esc(e.title)} · מתחיל/ה ${fd(e.start ? (typeof e.start === "string" ? e.start : iso(e.start)) : iso(TODAY))}</b><dl class="dl"><dt>סביבת עבודה</dt><dd>${q.work === "office" ? `${esc(locPath(q.room))}${q.seat ? " · עמדה קבועה" : ""}` : `${esc(PL(q.site).name)}${q.siteSeat ? " · מקום ישיבה באתר" : ""}`}</dd><dt>ציוד</dt><dd>${q.equip.join(", ") || "—"}</dd><dt>רכב</dt><dd>${q.car === "lease" ? `ליסינג · ${esc(q.model)} ${esc(q.color)}` : q.car === "pool" ? "גישה לרכבי מאגר" : "—"}</dd><dt>הרשאות</dt><dd>${esc(pk.name)} (${pk.lines.length})${q.extra.length ? ` + ${q.extra.map((a) => APP(a).name).join(", ")}` : ""}</dd></dl></div><p class="sub">בשליחה: בקשת הרשאות נשלחת לאישור ${esc(en(S.itManager))} בוואטסאפ · משימות הכנת ציוד ועמדה לתפעול ו-IT · ${q.car === "lease" ? "בקשת הצעת מחיר לסוכנים · " : ""}הכל מופיע ב"קליטה ועזיבה".</p>`; }
    const foot = btn("ביטול", "close", "", "ghost") + (q.step ? btn("חזרה", "onb-step", q.step - 1, "ghost") : "") + (q.step < 4 ? btn("המשך", "onb-step", q.step + 1, "pri") : btn("שלח קליטה", "onb-send", emp, "pri"));
    return wrapModal(`קליטת עובד · ${e.name}`, body, foot, true);
  }

  /* ---------- round 8 (plan items 1–7): my team, smart mail reports, auto-activation, offboarding questionnaire, vault, seats, not-scanned report ---------- */
  const VAULT = [
    { id: "pango", name: `פנגו`, sub: "פנגו", user: "fleet@company", does: [`פתיחת מנוי חניה לרכב חדש או חלופי`, `העברת המנוי לנהג חדש במסירה`, `ביטול המנוי בהחזרת רכב`, `משיכת חיובי החניה לחודש`] },
    { id: "carmel", name: `מנהרות הכרמל`, sub: "מנהרות הכרמל", user: "", does: [`רישום רכב חדש במנוי החברה`, `הסרת רכב שהוחזר`, `משיכת חיובי מעבר`] },
    { id: "k6", name: `כביש 6`, sub: "כביש 6", user: "51-555555-5", does: [`צירוף רכב לחשבון החברה`, `הסרת רכב שהוחזר`, `משיכת חשבוניות חודשיות`] },
    { id: "k6n", name: `כביש 6 צפון`, sub: "כביש 6 צפון", user: "", does: [`צירוף רכב לחשבון החברה`, `הסרת רכב שהוחזר`] },
    { id: "prioadm", name: `פריוריטי · משתמש מערכת`, app: "priority", user: "t360-admin", does: [`פתיחת משתמש לעובד חדש לפי קבוצת ההרשאות`, `שינוי הרשאות לפי בקשה שמנהל מערכות מידע אישר`, `נעילת המשתמש ביום האחרון בעזיבה`] },
  ];
  function ensureRound8() {
    VAULT.forEach((x) => { if (INT(x.id)) return; const cred = x.sub && S.subCreds ? S.subCreds[x.sub] : null; const set = cred ? cred.set : true; S.integrations.push({ id: x.id, name: x.name, desc: `ספק · ${x.does[0]}`, vault: true, sub: x.sub || null, app: x.app || null, does: x.does, state: set ? "ok" : "off", enabled: true, last: set ? `לפני שעה` : `—`, fields: [{ k: "user", l: `משתמש החברה`, t: "text", v: (cred && cred.user) || x.user }, { k: "pass", l: `סיסמה / מפתח של החברה`, t: "secret", set: set ? `01.11 · אורי גל` : null }], log: set ? [[`20.11 07:00`, `יוצא`, x.does[x.does.length - 1], 200]] : [] }); });
    S.integrations.forEach((i) => { if (!i.does) i.does = { mesimon: [`פתיחת משימה מכל קריאה`, `סגירת הקריאה כשהמשימה נסגרת`], google: [`התחברות עם Google`, `השעיית חשבון Google ביום האחרון בעזיבה`], michpal: [`ייצוא נוכחות חודשית לשכר`], mail: [`שליחת דוחות ותזכורות במייל`] }[i.id] || null; });
    if (!E("e13")) {
      S.employees.push({ id: "e13", name: `חסן עלי`, dept: `אתרים`, title: `פועל בניין`, phone: "050-1414141", tz: "141414140", manager: "e5", status: "active" }, { id: "e14", name: `ולדימיר קוגן`, dept: `אתרים`, title: `מפעיל מנוף`, phone: "050-1515151", tz: "151515150", manager: "e5", status: "active" });
      ["e13", "e14"].forEach((id, k) => { const day = (S.att[id] = {}); for (let d = "2026-11-01"; d < iso(TODAY); d = addDays(d, 1)) if (isWork(d)) day[d] = [{ t: k ? "06:40" : "07:05", d: "in", src: "טלפון · אתר רמות" }, { t: k ? "15:50" : "16:20", d: "out", src: "טלפון · אתר רמות" }]; });
      delete S.att.e13["2026-11-17"]; delete S.att.e13["2026-11-18"]; S.att.e14["2026-11-19"] = [{ t: "06:45", d: "in", src: "טלפון · אתר הגפן" }]; S.att.e14[iso(TODAY)] = [{ t: "06:50", d: "in", src: "טלפון · אתר רמות" }];
      S.employees.forEach((e, i) => { if (!e.code) e.code = "EMP-" + (1001 + i); if (S.balOpen && S.balOpen[e.id] == null) S.balOpen[e.id] = { vac: 6, sick: 10 }; });
    }
    if (!S.seats) {
      const mk = (room, n, holders) => Array.from({ length: n }, (_, i) => ({ id: `${room}-${i + 1}`, room, n: i + 1, emp: holders[i] || null, hold: null }));
      S.seats = [...mk("L121", 8, ["e2", "e12", "e6", null, null, "e10"]), ...mk("L122", 3, ["e4", "e3", null]), ...mk("L112", 2, ["e7", "e9"])];
      S.seats.find((x) => x.id === "L121-4").hold = { note: `שמור לסטודנט שמגיע בינואר`, until: "2027-01-05", by: "e9" };
    }
    if (!S.mailRep) S.mailRep = { week: { on: true, freq: "שבועי", day: "א'", time: "08:00", roles: ["hr", "mgr"] }, month: { on: true, freq: "חודשי", day: "1", time: "07:00", roles: ["payroll", "hr"] }, leave: { on: true, freq: "שבועי", day: "ה'", time: "08:00", roles: ["hr", "mgr"] } };
    S.accessKeeps = S.accessKeeps || [];
    S.assets.forEach((a, i) => { if (!a.seen) a.seen = addDays(iso(TODAY), -[8, 40, 75, 130, 200, 260, 400][i % 7]); });
    activateDue();
  }

  /* 1. hierarchy: a manager sees everyone under him */
  function myTeam(mgr) { const out = []; const walk = (m) => S.employees.filter((e) => e.manager === m && e.status !== "left").forEach((e) => { out.push(e); walk(e.id); }); walk(mgr); return out; }
  const managers = () => S.employees.filter((m) => myTeam(m.id).some((e) => S.att[e.id]));
  function hrScope() { const t = tracked(); if (!U.hrMgr) return t; const ids = myTeam(U.hrMgr).map((e) => e.id); return t.filter((e) => ids.includes(e.id)); }
  function hrMgrSel() { return `<label class="fld inl"><span>הצג</span><select data-a2="hr-mgr" aria-label="של מי העובדים"><option value="">כל העובדים</option>${managers().map((m) => `<option value="${m.id}" ${U.hrMgr === m.id ? "selected" : ""}>העובדים של ${esc(m.name)} (${myTeam(m.id).filter((e) => S.att[e.id]).length})</option>`).join("")}</select></label>`; }
  function gapsOf(id, from) { const m = empMonth(id, from, iso(TODAY)); const g = []; m.days.forEach((x) => x.iss.filter((i) => i.block).forEach((i) => g.push({ d: x.d, kind: i.kind }))); return g; }
  function teamTile(me) {
    const team = myTeam(me).filter((e) => S.att[e.id]); if (!team.length) return "";
    const from = addDays(iso(TODAY), -14); const rows = team.map((e) => ({ e, g: gapsOf(e.id, from) })).filter((r) => r.g.length);
    return `<div class="tile team"><div class="row"><b class="grow">👷 הצוות שלי · פערים בשבועיים האחרונים</b>${chip(rows.length ? `${rows.length} עם פערים` : "הכל תקין", rows.length ? "warn" : "ok")}</div>${rows.map(({ e, g }) => `<div class="row">${avatar(e.id)}<div class="grow"><b>${esc(e.name)}</b><div class="sub">${g.slice(0, 3).map((x) => `${fd(x.d)} · ${esc(x.kind)}`).join(" · ")}${g.length > 3 ? ` ועוד ${g.length - 3}` : ""}</div></div>${btn("תזכורת", "team-nudge", e.id, "sm")}</div>`).join("") || `<p class="sub">אין פערים לעובדים שלך.</p>`}<p class="sub">${team.length} עובדים תחתיך. משאבי אנוש רואים את אותם פערים.</p></div>`;
  }

  /* 2. mail reports: three ready reports, recipients by role, each manager gets only his people, sent only when there is something */
  const MREP = { week: { name: `חריגות השבוע`, what: `מי לא החתים, כניסה או יציאה בלבד, מי לא השלים שעות` }, month: { name: `סיכום חודשי לשכר`, what: `שעות, ימי עבודה, חופשה ומחלה לכל עובד + קובץ Excel` }, leave: { name: `חופשה / מחלה מעל הסף`, what: `עובדים שעברו את הסף החודשי (${"{v}"} ימי חופשה, ${"{s}"} ימי מחלה)` } };
  const MROLES = { hr: [`משאבי אנוש`, `כל העובדים`], mgr: [`כל מנהל`, `רק העובדים שלו`], payroll: [`חשבות שכר`, `כל העובדים`] };
  function repRows(id, emps) {
    if (id === "week") { const from = addDays(iso(TODAY), -pd(iso(TODAY)).getDay()); return emps.map((e) => ({ e, m: empMonth(e.id, from, iso(TODAY)) })).filter(({ m }) => m.missing || m.inOnly || m.outOnly || (m.norm && m.mins < m.norm * 0.95)).map(({ e, m }) => [e, [m.missing ? `${m.missing} ימים בלי החתמה` : "", m.inOnly ? `${m.inOnly} כניסה בלבד` : "", m.outOnly ? `${m.outOnly} יציאה בלבד` : "", m.norm && m.mins < m.norm * 0.95 ? `${hhmm(m.mins)} מתוך ${hhmm(m.norm)} ש'` : ""].filter(Boolean).join(" · ")]); }
    if (id === "leave") return emps.map((e) => ({ e, m: empMonth(e.id, PM.from, PM.to) })).filter(({ m }) => m.vac > S.payroll.vacLimit || m.sick > S.payroll.sickLimit).map(({ e, m }) => [e, `${m.vac} ימי חופשה · ${m.sick} ימי מחלה`]);
    return emps.map((e) => { const m = empMonth(e.id, PM.from, PM.to); return [e, `${hhmm(m.mins)} ש' · ${m.cnt["עבודה"] || 0} ימי עבודה · חופשה ${m.vac} · מחלה ${m.sick}`]; });
  }
  function repRecipients(id) {
    const r = S.mailRep[id]; const out = [];
    if (r.roles.includes("hr")) out.push({ who: "e9", role: "hr", emps: tracked() });
    if (r.roles.includes("payroll")) out.push({ who: "e7", role: "payroll", emps: tracked() });
    if (r.roles.includes("mgr")) managers().forEach((m) => { if (out.some((o) => o.who === m.id)) return; out.push({ who: m.id, role: "mgr", emps: tracked().filter((e) => myTeam(m.id).some((t) => t.id === e.id)) }); });
    return out.map((o) => ({ ...o, rows: repRows(id, o.emps) }));
  }
  function reportsTab2() {
    return `<p class="sub">שלושה דוחות מוכנים. בוחרים רק למי ומתי — המערכת שולחת לכל מנהל רק את העובדים שלו, <b>ורק כשיש מה לדווח</b>. אין דוח ריק בתיבה.</p><div class="mrep">${Object.keys(MREP).map((id) => {
      const r = S.mailRep[id]; const rc = repRecipients(id); const send = rc.filter((x) => x.rows.length);
      return `<section class="panel mr ${r.on ? "" : "off"}"><div class="row"><div class="grow"><h2>${MREP[id].name}</h2><div class="sub">${MREP[id].what.replace("{v}", S.payroll.vacLimit).replace("{s}", S.payroll.sickLimit)}</div></div><button class="swb${r.on ? " on" : ""}" data-a="mr-on" data-v="${id}" role="switch" aria-checked="${r.on}" aria-label="הפעלת ${MREP[id].name}"><i></i></button></div>
        <div class="g3">${field("תדירות", `<select data-a2="mr-ed" data-v="${id}|freq">${["יומי", "שבועי", "חודשי"].map((f) => `<option ${f === r.freq ? "selected" : ""}>${f}</option>`).join("")}</select>`)}${field(r.freq === "חודשי" ? "יום בחודש" : "יום", `<select data-a2="mr-ed" data-v="${id}|day">${(r.freq === "חודשי" ? ["1", "2", "5", "אחרון"] : ["א'", "ב'", "ג'", "ד'", "ה'"]).map((f) => `<option ${f === r.day ? "selected" : ""}>${f}</option>`).join("")}</select>`)}${field("שעה", `<input type="time" value="${r.time}" data-a2="mr-ed" data-v="${id}|time">`)}</div>
        <div class="sub">נמענים</div><div class="roles">${Object.keys(MROLES).map((k) => `<button class="rolec ${r.roles.includes(k) ? "on" : ""}" data-a="mr-role" data-v="${id}|${k}" aria-pressed="${r.roles.includes(k)}"><b>${MROLES[k][0]}</b><small>${MROLES[k][1]}</small></button>`).join("")}</div>
        <div class="mrsum">${r.on ? send.length ? `בשליחה הבאה: <b>${send.length}</b> מיילים · ${send.map((x) => `${esc(en(x.who))} (${x.rows.length})`).join(" · ")}${rc.length > send.length ? ` · <span class="sub">${rc.length - send.length} לא יקבלו — אין להם חריגות</span>` : ""}` : `<span class="ok">✓ אין חריגות — לא יישלח מייל</span>` : `<span class="sub">כבוי</span>`}</div>
        <div class="bar">${btn("תצוגה מקדימה", "modal", "mrprev:" + id, "")}${r.on && send.length ? btn("שלח עכשיו", "mr-send", id, "ghost") : ""}</div></section>`;
    }).join("")}</div>
    <section class="panel"><h2>ספים לבקרה</h2><div class="kset"><label class="fld"><span>ימי חופשה בחודש מעל</span><input type="number" min="0" value="${S.payroll.vacLimit}" data-a2="pl-lim" data-v="vacLimit"></label><label class="fld"><span>ימי מחלה בחודש מעל</span><input type="number" min="0" value="${S.payroll.sickLimit}" data-a2="pl-lim" data-v="sickLimit"></label></div></section>`;
  }
  function mrPrevModal(id) {
    const rc = repRecipients(id); const who = U.f.mrWho && rc.some((x) => x.who === U.f.mrWho) ? U.f.mrWho : (rc.find((x) => x.role === "mgr") || rc[0] || {}).who; const x = rc.find((y) => y.who === who);
    const body = `<div class="seg wrap">${rc.map((y) => `<button class="${y.who === who ? "on" : ""}" data-a="mr-who" data-v="${y.who}">${esc(en(y.who))} <span class="cnt">${y.rows.length}</span></button>`).join("")}</div>
      ${!x ? empty("אין נמענים — בחרו נמען בכרטיס הדוח.") : !x.rows.length ? `<div class="callout ok"><p><b>לא יישלח ל${esc(en(who))}</b> — אין חריגות אצל ${x.role === "mgr" ? "העובדים שלו" : "העובדים"}.</p></div>` : `<div class="mailprev"><div class="mh"><div><span class="sub">אל:</span> ${esc(en(who))} · ${x.role === "mgr" ? `${x.emps.length} העובדים שלו` : "כל העובדים"}</div><div><span class="sub">נושא:</span> <b>${MREP[id].name} · ${x.rows.length} עובדים</b></div></div><div class="mb"><p>שלום ${esc(en(who).split(" ")[0])},</p><p>${id === "month" ? `סיכום ${PM.label} לעובדים שלך:` : "אלה העובדים שצריך לבדוק:"}</p><table><tbody>${x.rows.map(([e, t]) => `<tr><td><b>${esc(e.name)}</b></td><td>${esc(t)}</td></tr>`).join("")}</tbody></table><p><a>פתח בתפעול 360 ←</a>${id === "month" ? " · מצורף Excel" : ""}</p></div></div>`}`;
    return wrapModal(`תצוגה מקדימה · ${MREP[id].name}`, body, btn("סגור", "close", "", "ghost"), true);
  }

  /* 3. onboarding → active on the start date, automatically */
  function startOf(e) { return e.start ? (typeof e.start === "string" ? e.start : iso(e.start)) : null; }
  function activate(id, how) {
    const e = E(id); if (!e || e.status !== "onboarding") return; e.status = "active"; e.login = true; S.cases.onboarding = S.cases.onboarding.filter((x) => x !== id); const done = [];
    S.requests.filter((r) => r.emp === id && r.type === "חדשה").forEach((r) => r.lines.forEach((l, i) => { if (APP(l.app).auto && l.status === "pending" && r.approvals.owner) { execLine(r, i, "", "auto"); done.push(APP(l.app).name); } }));
    const sp = S.seats.find((s) => s.hold && s.hold.emp === id); if (sp) { sp.emp = id; sp.hold = null; done.push(`עמדה ${sp.n} ב${locShort(sp.room)}`); }
    const want = (S.onb[id] || {}).equip || []; want.forEach((w) => { const a = S.assets.find((x) => x.type === w && x.status === "stock"); if (a) { a.holder = id; a.status = "in_use"; done.push(`${a.name} (${a.id})`); } });
    if (!S.assets.some((a) => a.holder === id)) { const a = AS("IT-00450"); if (a && !a.holder) { a.holder = id; a.status = "in_use"; done.push(`${a.name} (${a.id})`); } }
    pushChat(id, `ברוך הבא ל${"חברה"}, ${e.name.split(" ")[0]}! 👋\nהכניסה לתפעול 360 פתוחה — אפשר להחתים מהטלפון.\nמה כבר מחכה לך: ${done.join(", ") || "—"}.`);
    if (e.manager) pushChat(e.manager, `✅ ${e.name} התחיל/ה היום. נפתחו: ${done.join(", ") || "הכניסה למערכת"}.`);
    act(`${e.name} הופעל/ה ${how === "auto" ? "אוטומטית ביום ההתחלה" : "ידנית"} · כניסה פתוחה${done.length ? " · " + done.join(", ") : ""}`); audit(`הפעלת עובד ${e.name} (${how === "auto" ? "אוטומטי" : en(ME())})`);
  }
  function activateDue() { S.employees.filter((e) => e.status === "onboarding" && startOf(e) && startOf(e) <= iso(TODAY)).forEach((e) => activate(e.id, "auto")); }

  /* 4. offboarding questionnaire */
  function offqModal(emp) {
    const e = E(emp); const gs = S.grants.filter((g) => g.emp === emp);
    const q = (U.offq = U.offq && U.offq.emp === emp ? U.offq : { emp, last: addDays(iso(TODAY), 10), mode: "all", lines: gs.map((g) => ({ app: g.app, mod: g.mod, level: g.level, keep: false, until: addDays(iso(TODAY), 40), why: "" })) });
    const how = (app) => { const v = S.integrations.find((i) => i.app === app && i.vault) ; return APP(app).auto || (v && v.state === "ok") ? `אוטומטי${v ? ` · דרך ${v.name}` : ""}` : `משימה ל${APP(app).executor}`; };
    const keeps = q.mode === "partial" ? q.lines.filter((l) => l.keep) : [];
    const sp = S.seats.find((s) => s.emp === emp);
    const body = `${field("יום אחרון", `<input type="date" value="${q.last}" data-a2="offq-v" data-v="last">`)}
      <div class="seg">${[["all", "לנתק הכל ביום האחרון"], ["partial", "ניתוק חלקי / חריגים"]].map(([k, l]) => `<button class="${q.mode === k ? "on" : ""}" data-a="offq-mode" data-v="${k}">${l}</button>`).join("")}</div>
      <div class="tbl"><table><thead><tr><th>מערכת</th><th>הרשאה</th><th>איך מנתקים</th>${q.mode === "partial" ? "<th>מה לעשות</th>" : ""}</tr></thead><tbody>${q.lines.map((l, i) => `<tr><td><b>${esc(APP(l.app).name)}</b><div class="sub">${esc(l.mod)}</div></td><td>${esc(l.level)}</td><td>${chip(how(l.app), how(l.app).startsWith("אוטומטי") ? "ok" : "info")}</td>${q.mode === "partial" ? `<td><select data-a2="offq-l" data-v="${i}|keep" aria-label="מה לעשות ב${esc(APP(l.app).name)}"><option value="">לנתק ביום האחרון</option><option value="1" ${l.keep ? "selected" : ""}>להשאיר עד תאריך</option></select>${l.keep ? `<div class="g2 keep"><input type="date" value="${l.until}" data-a2="offq-l" data-v="${i}|until" aria-label="עד"><input placeholder="סיבה (חובה) — למשל: מסירת תיקי פרויקט" value="${esc(l.why)}" data-a2="offq-l" data-v="${i}|why" aria-label="סיבה"></div>` : ""}</td>` : ""}</tr>`).join("") || `<tr><td colspan="4">${empty("אין הרשאות פתוחות.")}</td></tr>`}</tbody></table></div>
      <div class="callout info"><p>ביום האחרון: <b>${q.lines.length - keeps.length}</b> הרשאות ננעלות — המערכת מתחברת עם פרטי החברה מהכספת (לא עם הסיסמה של העובד) ומנתקת. ${keeps.length ? `<b>${keeps.length} חריגים</b> נכנסים ללוח ההתחייבויות ומנותקים אוטומטית בתאריך שנקבע.` : ""} ${sp ? `עמדה ${sp.n} ב${esc(locShort(sp.room))} תשתחרר ביום האחרון.` : ""} בקשה להחזרת ציוד והשאלות נפתחת עכשיו.</p></div>`;
    return wrapModal(`שאלון עזיבה · ${e.name}`, body, btn("ביטול", "close", "", "ghost") + btn("פתח תהליך עזיבה", "offq-go", emp, "pri"), true);
  }

  /* 5. vault panel on the integrations screen */
  function vaultHead() {
    const v = S.integrations.filter((i) => i.vault); const bad = v.filter((i) => i.state !== "ok");
    return `<section class="panel vault"><div class="row"><div class="grow"><h2>🔐 כספת החיבורים</h2><div class="sub">כל פרטי ההתחברות של <b>החברה</b> לספקים ולמערכות — במקום אחד, מוצפנים, ונראים פעם אחת בלבד. ${v.length} ספקים${bad.length ? ` · <b class="bad">${bad.length} בלי פרטים</b>` : " · כולם מחוברים"}.</div></div>${btn(U.f.testingAll ? "בודק…" : "בדוק את כולם", "vault-test", "", "pri", U.f.testingAll ? "disabled" : "")}</div>
      <div class="callout warn"><p><b>סיסמאות אישיות של עובדים לא נשמרות כאן</b> — לא של תיבת המייל ולא של שום מערכת. רק משתמשי מערכת ומפתחות של החברה.</p></div></section>`;
  }
  function doesPanel(i) { return i.does ? `<section class="panel"><h2>מה המערכת עושה שם</h2>${i.does.map((d) => `<div class="row"><span class="ck on">✓</span><div class="grow">${esc(d)}</div></div>`).join("")}${i.vault ? `<p class="sub">כל פעולה נרשמת ביומן של הממשק. ${i.state === "ok" ? "" : "<b>עד שיוזנו פרטי החברה — הפעולות נשארות כמשימה ידנית.</b>"}</p>` : ""}</section>` : ""; }

  /* 6. rooms & seats */
  function seatState(s) { return s.emp ? "taken" : s.hold ? "held" : "free"; }
  const SEAT_L = { taken: "תפוס", held: "שמור", free: "פנוי" };
  function seatsPanel() {
    const rooms = [...new Set(S.seats.map((s) => s.room))]; const c = (st) => S.seats.filter((s) => seatState(s) === st).length;
    return `<section class="panel"><div class="row"><div class="grow"><h2>חדרים ועמדות במטה</h2><div class="sub"><span class="sdot free"></span> ${c("free")} פנויות · <span class="sdot held"></span> ${c("held")} שמורות · <span class="sdot taken"></span> ${c("taken")} תפוסות. שאלון הקליטה מציע רק עמדות פנויות; עזיבה משחררת את העמדה.</div></div></div>
      <div class="seatmap">${rooms.map((r) => { const ss = S.seats.filter((s) => s.room === r); return `<div class="room"><div class="row"><b class="grow">${esc(locShort(r))}</b><span class="sub">${ss.filter((s) => seatState(s) === "free").length}/${ss.length} פנויות</span></div><div class="seats">${ss.map((s) => `<button class="seat ${seatState(s)}" data-a="modal" data-v="seat:${s.id}" title="${SEAT_L[seatState(s)]}${s.emp ? " · " + esc(en(s.emp)) : s.hold ? " · " + esc(s.hold.emp ? en(s.hold.emp) : s.hold.note) : ""}"><i>${s.n}</i><span>${s.emp ? esc(en(s.emp).split(" ")[0]) : s.hold ? (s.hold.emp ? esc(en(s.hold.emp).split(" ")[0]) : "שמור") : "פנוי"}</span></button>`).join("")}</div></div>`; }).join("")}</div></section>`;
  }
  function seatModal(id) {
    const s = S.seats.find((x) => x.id === id); const st = seatState(s);
    const free = S.employees.filter((e) => e.status !== "left" && !S.seats.some((x) => x.emp === e.id));
    let body = `<p>${chip(SEAT_L[st], st === "free" ? "ok" : st === "held" ? "warn" : "info")} ${s.emp ? `<b>${esc(en(s.emp))}</b>` : s.hold ? `${esc(s.hold.emp ? `נשמר ל${en(s.hold.emp)} (קליטה)` : s.hold.note)} · עד ${fd(s.hold.until)}` : ""}</p>`;
    if (st === "free") body += `<div class="g2">${field("לשבץ עובד", `<select id="se-emp" data-f="se-emp"><option value="">—</option>${free.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join("")}</select>`, "se-emp")}${field("או לשמור עד", `<input type="date" id="se-until" data-f="se-until" value="${fv("se-until", addDays(iso(TODAY), 30))}">`, "se-until")}</div>${field("הערה לשמירה", inp("se-note", fv("se-note", "")), "se-note")}`;
    const foot = btn("סגור", "close", "", "ghost") + (st === "free" ? btn("שמור עמדה", "seat-hold", id, "") + btn("שבץ", "seat-give", id, "pri") : btn("שחרר עמדה", "seat-free", id, "pri"));
    return wrapModal(`עמדה ${s.n} · ${locShort(s.room)}`, body, foot);
  }
  function onbSeatPick(q) {
    const rooms = [...new Set(S.seats.filter((s) => seatState(s) === "free").map((s) => s.room))];
    if (!rooms.includes(q.room)) q.room = rooms[0] || q.room;
    const free = S.seats.filter((s) => s.room === q.room && seatState(s) === "free"); if (!free.some((s) => s.id === q.seatId)) q.seatId = free[0] ? free[0].id : null;
    return `<div class="g2">${field("חדר (רק חדרים עם עמדה פנויה)", `<select data-a2="onb-v" data-v="room">${rooms.map((r) => `<option value="${r}" ${q.room === r ? "selected" : ""}>${esc(locPath(r))} · ${S.seats.filter((s) => s.room === r && seatState(s) === "free").length} פנויות</option>`).join("")}</select>`)}<label class="chk"><input type="checkbox" data-a="onb-tog" data-v="seat" ${q.seat ? "checked" : ""}> צריך עמדת ישיבה קבועה</label></div>${q.seat ? `<div class="seats pick">${S.seats.filter((s) => s.room === q.room).map((s) => seatState(s) === "free" ? `<button class="seat free ${q.seatId === s.id ? "on" : ""}" data-a="onb-set" data-v="seatId|${s.id}" aria-pressed="${q.seatId === s.id}"><i>${s.n}</i><span>${q.seatId === s.id ? "נבחר" : "פנוי"}</span></button>` : `<span class="seat ${seatState(s)}"><i>${s.n}</i><span>${SEAT_L[seatState(s)]}</span></span>`).join("")}</div>` : ""}`;
  }

  /* 7. no stock count — report of items not scanned for X months */
  function notScanned(months, loc) { const cut = addDays(iso(TODAY), -Math.round(months * 30.4)); return S.assets.filter((a) => !["lost", "retired"].includes(a.status) && a.seen < cut && (!loc || descendants(loc).includes(a.loc))).sort((a, b) => (a.seen < b.seen ? -1 : 1)); }
  function nsModal() {
    const m = +fv("ns-m", "6"); const loc = fv("ns-loc", ""); const l = notScanned(m, loc); const holders = [...new Set(l.filter((a) => a.holder).map((a) => a.holder))];
    const body = `<p class="sub">אין ספירת מלאי. כל סריקה של מדבקה — במסירה, בהשאלה, בקריאה או סתם בטלפון — מעדכנת "נראה לאחרונה". הדוח מראה מה לא נראה מזמן.</p><div class="g2">${field("לא נסרקו", `<select id="ns-m" data-f="ns-m" data-live="1">${[3, 6, 12].map((x) => `<option value="${x}" ${m === x ? "selected" : ""}>מעל ${x} חודשים</option>`).join("")}</select>`, "ns-m")}${field("מיקום", `<select id="ns-loc" data-f="ns-loc" data-live="1"><option value="">כל המיקומים</option>${locOpts(loc)}</select>`, "ns-loc")}</div>
      <div class="tbl"><table><thead><tr><th>פריט</th><th>אצל / איפה</th><th>נסרק לאחרונה</th></tr></thead><tbody>${l.map((a) => `<tr class="click" data-a="go2" data-v="assets|${a.id}"><td><b>${esc(a.name)}</b><div class="sub mono">${a.id}</div></td><td>${a.holder ? esc(en(a.holder)) : esc(locShort(a.loc))}</td><td class="mono">${fd(a.seen)} <span class="sub">· לפני ${Math.round(-days(a.seen) / 30.4)} ח'</span></td></tr>`).join("") || `<tr><td colspan="3">${empty("הכל נסרק לאחרונה ✓")}</td></tr>`}</tbody></table></div>`;
    return wrapModal(`לא נסרקו לאחרונה · ${l.length}`, body, btn("סגור", "close", "", "ghost") + (holders.length ? btn(`בקש מ-${holders.length} מחזיקים לסרוק בבוט`, "ns-ask", `${m}|${loc}`, "") : "") + btn("ייצוא Excel", "ns-xls", "", "pri"), true);
  }

  /* late wiring: wrap handlers defined after this block */
  function round8Wrap() {
    const _scan = A.scan; A.scan = (v) => { const a = AS(v); if (a) a.seen = iso(TODAY); _scan(v); };
    const _save = A["int-save"]; A["int-save"] = (v) => { const i = INT(v); _save(v); if (i.vault) { const s = i.fields.find((f) => f.k === "pass"); i.state = s && s.set ? "ok" : "off"; if (i.sub && S.subCreds[i.sub]) { S.subCreds[i.sub].set = !!(s && s.set); S.subCreds[i.sub].user = i.fields.find((f) => f.k === "user").v; } save(); render(); } };
    const _test = A["int-test"]; A["int-test"] = (v) => { const i = INT(v); if (!i.vault) return _test(v); U.f.testing = v; U.f["res-" + v] = null; render(); setTimeout(() => { const s = i.fields.find((f) => f.k === "pass"); const ok = !!(s && s.set); U.f["res-" + v] = { ok, text: ok ? `התחברנו ל${i.name} עם משתמש החברה. ${i.does.length} פעולות זמינות.` : `חסרה סיסמה / מפתח של החברה. הזינו ושמרו.` }; i.state = ok ? "ok" : "off"; i.log.unshift([stamp(), "יוצא", "בדיקת חיבור", ok ? 200 : 401]); U.f.testing = null; save(); render(); }, 600); };
  }
  { const _locV = V.locations; V.locations = function () { return _locV() + seatsPanel(); }; }

  /* ---------- round 9: Brother P-touch CUBE label printers (SDK) — print from the console and straight from the app ---------- */
  function ensureRound9() {
    if (!S.printer) S.printer = { model: "Brother PT-P910BT (CUBE XP)", tape: 24, auto: true, pcDev: "PR-2", devices: [
      { id: "PR-1", name: "CUBE · מחסן", kind: "bt", emp: "e8", battery: 78, last: "18.11 15:40" },
      { id: "PR-2", name: "CUBE · עמדת קליטה", kind: "usb", emp: null, battery: 100, last: "19.11 10:12" },
      { id: "PR-3", name: "CUBE · אתרים", kind: "bt", emp: "e5", battery: 41, last: "17.11 07:05" }] };
    S.printJobs = S.printJobs || [];
    if (!INT("labelprinter")) S.integrations.push({ id: "labelprinter", name: "מדפסות מדבקות", desc: "Brother P-touch CUBE · ערכת פיתוח (SDK)", state: "ok", enabled: true, last: "לפני יום", does: ["הדפסת מדבקת QR בסוף כל קליטת פריט — בלי חלון הדפסה", "הדפסה ישירה מהאפליקציה בטלפון דרך Bluetooth", "הדפסה חוזרת למדבקה שנפגעה, מסריקת הפריט", "גיליון מדבקות לכמה פריטים יחד"], fields: [{ k: "model", l: "דגם", t: "text", v: "Brother PT-P910BT" }, { k: "tape", l: "רוחב סרט (מ\"מ)", t: "text", v: "24" }], log: [] });
  }
  const PDEV = (id) => S.printer.devices.find((d) => d.id === id);
  const myDev = (emp) => S.printer.devices.find((d) => d.emp === emp);
  function devLine(d) { if (!d) return `<span class="sub">אין מדפסת מחוברת</span>`; return `<span class="pdev"><b>🖨️ ${esc(d.name)}</b><span class="sub">${d.kind === "bt" ? "Bluetooth" : "USB"} · ${d.emp ? esc(en(d.emp)) : "עמדה קבועה"} · <span class="${d.battery < 25 ? "bad" : ""}">🔋 ${d.battery}%</span></span></span>`; }
  function printLabels(ids, devId) {
    const d = PDEV(devId); if (!d) return toast("אין מדפסת מחוברת", "bad");
    if (d.battery < 5) return toast(`הסוללה של ${d.name} ריקה — חברו לטעינה`, "bad");
    U.printing = { n: ids.length, dev: d.name }; render();
    setTimeout(() => { U.printing = null; d.battery = Math.max(0, d.battery - ids.length); d.last = stamp(); S.labelsPrinted += ids.length; S.printJobs.unshift({ at: stamp(), ids, dev: d.id, by: U.mode === "console" ? ME() : S.me.field }); S.printJobs = S.printJobs.slice(0, 30); const i = INT("labelprinter"); if (i) i.log.unshift([stamp(), "יוצא", `${ids.length} מדבקות · ${d.name}`, 200]); save(); render(); toast(`✓ ${ids.length === 1 ? "המדבקה הודפסה" : ids.length + " מדבקות הודפסו"} · ${d.name}`); }, 900);
  }
  function printingBar() { return U.printing ? `<div class="printing"><span class="spin"></span> מדפיס ${U.printing.n} ${U.printing.n === 1 ? "מדבקה" : "מדבקות"} ב-${esc(U.printing.dev)}…</div>` : ""; }
  function tapeLabel(a) { return `<div class="tape" style="--w:${S.printer.tape}mm">${qr(a.id, 52)}<div><b>${esc(a.id)}</b><span>${esc(a.name)}</span><small>t360.link/a/${esc(a.id)}</small></div></div>`; }
  function labelModal(ids) {
    const list = ids.map(AS).filter(Boolean); const dev = fv("lp-dev", S.printer.pcDev);
    const body = `${printingBar()}<div class="tapes">${list.map(tapeLabel).join("")}</div>
      <div class="g2">${field("מדפסת", `<select id="lp-dev" data-f="lp-dev">${S.printer.devices.map((d) => `<option value="${d.id}" ${d.id === dev ? "selected" : ""}>${esc(d.name)} · 🔋${d.battery}%</option>`).join("")}</select>`, "lp-dev")}<div class="sub">סרט TZe מצופה ${S.printer.tape} מ"מ · ${esc(S.printer.model)}<br>נשלח ישר למדפסת דרך ערכת הפיתוח של Brother — בלי חלון הדפסה.</div></div>`;
    return wrapModal(list.length === 1 ? `מדבקה · ${list[0].id}` : `מדבקות (${list.length})`, body, btn("סגור", "close", "", "ghost") + btn(U.printing ? "מדפיס…" : `הדפס ${list.length === 1 ? "" : list.length + " "}`.trim(), "lp-print", ids.join(","), "pri", U.printing ? "disabled" : ""), list.length > 1);
  }
  function printerPanel() {
    const p = S.printer;
    return `<section class="panel"><div class="row"><div class="grow"><h2>מדפסות מחוברות</h2><div class="sub">${esc(p.model)} · סרט ${p.tape} מ"מ. במחשב — USB דרך ערכת הפיתוח ל-Windows; בטלפון — Bluetooth מהאפליקציה.</div></div></div>
      ${p.devices.map((d) => `<div class="row">${devLine(d)}<span class="grow"></span><span class="sub">הדפסה אחרונה ${esc(d.last)}</span>${btn("מדבקת בדיקה", "lp-test", d.id, "sm")}</div>`).join("")}
      <label class="chk"><input type="checkbox" data-a="lp-auto" ${p.auto ? "checked" : ""}> הדפסה אוטומטית בסוף קליטת פריט</label>
      <h3>הדפסות אחרונות</h3>${S.printJobs.slice(0, 6).map((j) => `<div class="row sub"><span class="mono">${j.at}</span><span class="grow">${j.ids.join(", ")}</span><span>${esc(PDEV(j.dev) ? PDEV(j.dev).name : "")} · ${esc(en(j.by))}</span></div>`).join("") || empty("עוד לא הודפס.")}</section>`;
  }
  /* field app: intake straight from the phone, with the paired printer */
  function fIntake() {
    const me = S.me.field; const d = myDev(me); const tn = fv("fi-type", S.types[0].name); const done = U.fiDone && AS(U.fiDone);
    if (done) return `${printingBar()}<div class="tile hl"><b>✓ ${esc(done.name)} נקלט</b><span class="sub">${done.id} · ${esc(locShort(done.loc))}</span></div><div class="tapes">${tapeLabel(done)}</div><div class="tile">${devLine(d)}</div><div class="acts col">${btn("הדפס שוב", "lp-again", done.id, "")}${btn("קליטת פריט נוסף", "f-intake", "", "pri big")}${btn("סיום", "p-done-intake", "", "ghost")}</div>`;
    return `${printingBar()}<div class="tile">${d ? `<div class="row">${devLine(d)}<span class="grow"></span>${chip("מחובר", "ok")}</div>` : `<div class="row"><span class="grow sub">לא מחוברת מדפסת לטלפון</span>${btn("חבר מדפסת", "lp-pair", me, "sm pri")}</div>`}</div>
      <div class="newphoto">${U.f.nPhoto ? `<img class="ppic big" src="${U.f.nPhoto}" alt="תמונת המוצר">` : `<span class="ppic ph big">${icon("camera", "pico")}<small>עוד אין תמונה</small></span>`}<label class="btn ${U.f.nPhoto ? "" : "pri"} filebtn">📷 ${U.f.nPhoto ? "צלם שוב" : "צלם את המוצר"}<input type="file" accept="image/*" capture="environment" data-a2="newphoto"></label></div>
      ${field("סוג", `<select id="fi-type" data-f="fi-type">${S.types.map((t) => `<option ${t.name === tn ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select>`, "fi-type")}
      ${field("שם הפריט *", inp("fi-name", fv("fi-name", ""), 'placeholder="למשל מקדחה Makita"'), "fi-name")}
      ${field("מיקום", `<select id="fi-loc" data-f="fi-loc">${locOpts(fv("fi-loc", "L21"))}</select>`, "fi-loc")}
      <div class="acts col">${btn(d ? "שמור והדפס מדבקה" : "שמור (בלי הדפסה)", "f-intake-save", "", "pri big")}</div>`;
  }

  /* ---------- top level ---------- */
  const MODES = [["console", `קונסולת תפעול`, `קונסולה`], ["personal", `אפליקציה (טלפון)`, `אפליקציה`], ["bot", `בוט וואטסאפ`, `בוט`]];
  const TOUR = [
    [`פתיחת קריאה מהבוט`, `כתבו לבוט "המזגן בחדר 214 מטפטף", אשרו בכפתור, ופתחו את Fix בקונסולה.`, "bot"],
    [`הוצאת כלי בהשאלה בסריקה`, `בטלפון השטח סרקו DW-0415 ו-KT-007, בחרו מקבל, חתמו. ההשאלה תופיע במסך השאלות.`, "field"],
    [`מסירת רכב`, `98-765-43 למיכל ברק: סמנו נזק על השרטוט, צלמו, חתמו — וקבלו פרוטוקול.`, "ho"],
    [`אישור הרשאה בוואטסאפ`, `בבוט עברו לשיחה של משה קדוש ולחצו "מאשר ✅". אחר כך בקונסולה: הרשאות ← AR-0146 ← בצע.`, "bot3"],
    [`חיבור מצלמה באשף`, `מצלמות ← "+ חבר מצלמה": יצרן, כתובת, בדיקה, ערוצים, קבוצה.`, "cam"],
    [`ייבוא קובץ רכבים`, `מרכז ייבוא ← רכבים ← קובץ לדוגמה ← מיפוי ← בדיקה ← ייבוא, ואז "בטל ייבוא".`, "imp"],
    [`כיבוי אורות בקומה`, `חשמל ותאורה ← לחצו על חדר, או "כבה הכל בקומה". חדר השרתים מוגן.`, "power"],
    [`תיקון ממשק GIT`, `אינטגרציות ← GIT ← "בדוק חיבור" נכשל ← החליפו סיסמה ← שמור ← בדוק שוב.`, "git"],
    [`אזעקה`, `מבנה ואבטחה ← אזעקה: מצב כל אזור (דרוך/מנוטרל, מתי ומי), יומן, "התראות ומי רואה". לחצו "הדמיה: פריצה במחסן" — ההתראה נשלחת בבוט לאורי ולשמעון. בבוט ← שמעון: "קיבלתי ✅" — אורי מקבל "אין צורך". אפשר להדמות הסלמה לרמה 2.`, "alarm"],
    [`רכב חלופי זמני`, `צי רכב ← רכב של מיכל ברק ← "רכב חלופי זמני": בוחרים רכב מאגר או מספר של רכב מהליסינג. המנויים עוברים זמנית, ודוח שמגיע על הרכב החלופי משויך למיכל. "הרכב חזר — סיים" מחזיר הכל.`, "tempcar"],
    [`בוט: רכב מאגר והשאלה בסריקה`, `בוט ← יוסי כהן: כתבו "נכנסתי לרכב" (או "QR 33-221-10") ← 📷 ← 📍 — הנסיעה נפתחת. "יצאתי מהרכב" סוגר. השאלה: "השאלה DW-0415" — רק למורשים (השאלות ← מורשים).`, "botrip"],
    [`יומן רכב לרשות המיסים`, `צי רכב ← רכבי מאגר · יומן שימוש ← "דוח לרשות המיסים": לכל רכב מאגר ולכל חודש — תאריך, נוהג, מאיפה ולאן (GPS), שעות, ק"מ התחלה וסיום (מצילום המונה). פערי ק"מ מסומנים. Excel או PDF.`, "taxlog"],
    [`נוכחות ושכר · סגירת חודש`, `אנשים ← נוכחות ושכר ← "שכר · סגירת חודש": מתקנים שעות ישר בטבלה, מסמנים יום חסר כחופשה/מחלה, "שלח טיוטות לעובדים". ב"מה העובד רואה" — העובד מבקש תיקון שלא נכנס לבד; חוזרים, מאשרים, ואז "ייצוא למיכפל" (חסום עד שכולם אושרו).`, "payroll"],
    [`נוכחות וחופשות`, `טלפון אישי (רונית) ← נוכחות: ב-19.11 חסרה יציאה ← "בקש תיקון". בבוט ← משה קדוש (המנהל): "מאשר ✅". בקונסולה ← אנשים ← נוכחות: ההחתמה נכנסה. "סגירת חודש · מיכפל" חוסם עד שכל החריגות מתוקנות.`, "att"],
    [`תאונה בבוט → תיק הרכב`, `בוט: כתבו "הייתה לי תאונה". הבוט פותח דיווח ומבקש לצלם — "📷 תמונה לדוגמה" / "🎥 סרטון לדוגמה" / העלאה אמיתית. אחר כך צי רכב ← הרכב ← "כל התמונות והסרטונים".`, "accbot"],
    [`ק"מ בנסיעה — בצילום`, `טלפון ← "נכנסתי לרכב": במקום להקליד, מצלמים את לוח המחוונים והמספר נקרא מהתמונה. התמונה נשמרת בתיק הרכב.`, "trip"],
    [`תוכנית טיפולים בשורות`, `צי רכב ← טיפולים: ברירת המחדל היא רשימה — הוסיפו שורה "טיפול גדול כל 45,000". ברכב 44-555-66 יש תוכנית מותאמת עם שתי שורות.`, "svcplan"],
    [`דוח תנועה על רכב → לעובד בבוט`, `צי רכב ← דוחות תנועה ← "+ דוח תנועה": רכב 33-221-10, מועד 18.11 09:00, סכום. המערכת מוצאת שזה היה יוסי (נסיעה TR-0408) ושולחת לו בבוט את הדוח. בבוט ← יוסי: "שילמתי" / "הסבו על שמי" / "לא הייתי ברכב". TF-0001 — דוח שלא נמצא לו נהג, לשיוך ידני.`, "fines"],
    [`פרוטוקול עם לוגו וגרסאות`, `מערכת ← חברה ומיתוג: העלו לוגו. אחר כך הרשאות תוכנות ← AR-0147 ← "פרוטוקול בקשה": גרסאות 1–3 עם חתימות. בקשה חדשה שתחתמו עליה תציג את החתימה שציירתם.`, "brand"],
    [`תיק רכב עם הצמדות ותמונות`, `צי רכב ← 98-765-43: שורה לכל עובד שהרכב היה אצלו. פותחים שורה ורואים מסירה, תאונות והחזרה — עם תמונות ושרטוט נזקים.`, "vfile"],
    [`חוזי שכירות`, `נכסים ← נכסים וחוזי שכירות: שני כיוונים (שוכרים / משכירים), אופציות עם מועד הודעה, ערבויות, תשלומים מהשוכר. "סריקת חוזה" ממלאת את השדות מתמונת החוזה.`, "rent"],
    [`עדכון ק"מ בבוט עם צילום`, `צי רכב ← ניצול ק"מ ← "תזכורת" ליד 12-345-67. בבוט ← אבי מזרחי: "📷 תמונה לדוגמה" (או 📷 להעלאת צילום אמיתי). Claude מזהה את המספר, הנהג מאשר, והק"מ נכנס למערכת.`, "odobot"],
    [`הזמנת רכב ליסינג מהסוכנים`, `צי רכב ← ליסינג ← "+ הזמנת רכב ליסינג": עובד, רמה, דגם, צבע וק"מ. הבוט שולח לסוכני החברות שיש להן את הדגם, וההצעות נרשמות בבקשה.`, "leaseq"],
    [`הזמנת טיפול מול בוט הליסינג`, `צי רכב ← טיפולים ← "הזמן בוואטסאפ" ליד 12-345-67. הבוט שלנו מתכתב עם מוקד הליסינג (הדמיה), שולח לאבי מזרחי את המועדים, ומעדכן את כולם כשהטיפול נקבע.`, "lease"],
    [`העברת קריאה לאחראי בבוט`, `Fix ← פתחו קריאה ← בחרו "אחראי" ושבצו מועד. האחראי מקבל הודעה בוואטסאפ ועונה "קיבלתי" / "סגרתי" / "לא אצלי" — והקריאה מתעדכנת.`, "assign"],
    [`טיפולים לפי ק"מ`, `צי רכב ← טיפולים: ברירת מחדל 10,000 ק"מ, תוכנית מותאמת לרכב, "נקבע תור" ו"בוצע טיפול". בטלפון האישי של אבי מזרחי מופיעה ההתראה, ובבוט אפשר לענות "קבעתי תור".`, "svc"],
    [`סוגי פריטים ושדות`, `מערכת ← סוגי פריטים ושדות: הוסיפו שדה למברגה, סמנו תפקיד, וראו את התצוגה המקדימה. אחר כך רכוש ← פריט חדש ← "שלוף מפרט לפי הדגם" (נסו Latitude 7450).`, "types"],
    [`דיווח ק"מ וחוזי ליסינג`, `טלפון אישי ← "אבי מזרחי": צלמו את לוח המחוונים. בקונסולה: צי רכב ← ניצול ק"מ — מאגר, סבולת 15%, התראה ובנק ק"מ.`, "km"],
    [`סריקת חשבונית / רישיון רכב`, `רכוש ← "סריקת חשבונית / רישיון" ← בחרו מסמך לדוגמה. Claude מזהה, ממלא, יוצר את הפריטים ומצרף את המסמך לתיק.`, "scan"],
    [`רכב מאגר עם GPS`, `בטלפון האישי: "נכנסתי לרכב" ← בחרו את הטרנזיט ← התחילו נסיעה. אחר כך "יצאתי מהרכב". בקונסולה: צי רכב ← יומן שימוש.`, "trip"],
    [`עזיבת עובד`, `קליטה ועזיבה: גיל שחר — החזירו ציוד, סמנו טפסים, ותיק העזיבה ייסגר רק כשהכל ירוק.`, "life"],
  ];
  function topbar() {
    return `<header class="top"><button class="btn ghost icon menu" data-a="navtoggle" aria-label="תפריט" ${U.mode === "console" ? "" : "hidden"}>☰</button><div class="brand"><b>תפעול 360</b><span>הדגמה</span></div>
      <div class="modes" role="tablist" aria-label="מסך">${MODES.map(([k, l, s]) => `<button role="tab" class="${U.mode === k ? "on" : ""}" aria-selected="${U.mode === k}" data-a="mode" data-v="${k}"><span class="l">${l}</span><span class="s">${s}</span></button>`).join("")}</div>
      ${U.mode === "console" ? `<button class="gsearch cpbtn" data-a="cp-open" aria-label="חיפוש ופעולות (Ctrl+K)">${icon("flow")}<span>חיפוש או פעולה…</span><kbd>Ctrl K</kbd></button>` : ""}
      <button class="btn ghost" data-a="preview" data-v="390" title="איך זה נראה בטלפון ובטאבלט">${icon("rail")}<span class="hide-sm">רספונסיבי</span></button><button class="btn" data-a="tour" aria-expanded="${U.tour}">מה לנסות</button><button class="btn ghost" data-a="confirm" data-v="reset">איפוס</button></header>`;
  }
  function searchResults() {
    const q = U.search.trim(); const r = [];
    S.assets.filter((a) => (a.id + a.name).includes(q)).slice(0, 4).forEach((a) => r.push([`פריט`, `${a.name} · ${a.id}`, "open-asset", a.id]));
    S.vehicles.filter((v) => (v.plate + v.model).includes(q)).slice(0, 3).forEach((v) => r.push([`רכב`, `${v.plate} · ${v.model}`, "open-veh", v.plate]));
    S.employees.filter((e) => e.name.includes(q)).slice(0, 3).forEach((e) => r.push([`עובד`, e.name, "open-emp", e.id]));
    S.tickets.filter((t) => (t.id + t.title).includes(q)).slice(0, 3).forEach((t) => r.push([`קריאה`, `${t.id} · ${t.title}`, "ticket", t.id]));
    return `<div class="sres">${r.map(([k, t, a, v]) => `<button data-a="${a}" data-v="${esc(v)}"><span class="sub">${k}</span> ${esc(t)}</button>`).join("") || `<div class="sub">לא נמצא.</div>`}</div>`;
  }
  function tourPanel() { return U.tour ? `<aside class="tourp" aria-label="מה לנסות"><div class="row"><h2 class="grow">מה לנסות</h2>${btn("✕", "tour", "", "ghost icon", 'aria-label="סגור"')}</div><p class="sub">הכל עובד על נתוני דוגמה משותפים: מה שעושים בטלפון מופיע בקונסולה ולהפך.</p>${TOUR.map(([t, d, k], i) => `<button class="tstep" data-a="tour-go" data-v="${k}"><b>${i + 1}. ${t}</b><span>${d}</span></button>`).join("")}</aside>` : ""; }

  function render() {
    const ae = document.activeElement; const fid = ae && ae.id; let sel = null; try { sel = ae && ae.selectionStart; } catch (e) { /* n/a */ }
    const phb = document.getElementById("phb"); const phScroll = phb ? phb.scrollTop : 0;
    let main = "";
    if (U.mode === "console") main = consoleShell();
    else main = `<div class="stage">${U.mode === "bot" ? `<div class="botsel" role="tablist">${Object.keys(S.chats).map((k) => `<button class="${U.botUser === k ? "on" : ""}" data-a="botuser" data-v="${k}">${esc(en(k))} · ${esc(E(k).title)}</button>`).join("")}</div>` : ""}${U.mode === "personal" ? `<div class="botsel" role="tablist" aria-label="צפה כעובד">${["e4", "e6", "e5", "e8", "e1"].map((k) => `<button class="${S.me.personal === k ? "on" : ""}" data-a="psel" data-v="${k}">${esc(en(k))} · ${k === "e6" ? "רכב ליסינג" : k === "e5" ? "מנהל עבודה · שטח + מצלמות" : k === "e8" ? "טכנאי · מודול שטח" : k === "e1" ? "מנהל · תאורה, מיזוג ומצלמות" : "עובדת משרד"}</button>`).join("")}</div>` : ""}${U.mode === "field" ? fieldApp() : U.mode === "personal" ? personalApp() : botApp()}<p class="sub hint">${U.mode === "field" ? `האפליקציה של אנשי התפעול בשטח` : U.mode === "personal" ? `מה שכל עובד רואה בטלפון` : `הבוט של משימון, מחובר לתפעול 360`}</p></div>`;
    document.getElementById("app").innerHTML = topbar() + main + (U.drawer ? `<div class="scrim d" data-a="close"></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="קריאה">${ticketDrawer(TK(U.drawer))}</aside>` : "") + (U.modal ? modalHtml() : "") + tourPanel() + previewHtml();
    if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); try { if (sel != null) el.setSelectionRange(sel, sel); } catch (e) { /* n/a */ } } }
    const nb = document.getElementById("phb");
    if (nb) { if (U.mode === "bot") nb.scrollTop = nb.scrollHeight; else if (U.keepScroll) nb.scrollTop = phScroll; }
    U.keepScroll = false;
    initSigs(); tick(); document.querySelectorAll(".lmsgs").forEach((e) => (e.scrollTop = e.scrollHeight));
    try { tilesEnhance(); } catch (e) { /* visual only */ }
    try { enhance(); } catch (e) { /* visual only */ }
    try { initFloorDraw(); } catch (e) { /* n/a */ }
  }
  function initSigs() {
    document.querySelectorAll("canvas.sig").forEach((c) => {
      const r = c.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1; c.width = r.width * dpr; c.height = r.height * dpr;
      const ctx = c.getContext("2d"); ctx.scale(dpr, dpr); ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue("--ink").trim() || "#111";
      let down = false;
      const pt = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
      c.addEventListener("pointerdown", (e) => { down = true; c.setPointerCapture(e.pointerId); const [x, y] = pt(e); ctx.beginPath(); ctx.moveTo(x, y); });
      c.addEventListener("pointermove", (e) => { if (!down) return; const [x, y] = pt(e); ctx.lineTo(x, y); ctx.stroke(); c.dataset.len = String((+c.dataset.len || 0) + 1); });
      c.addEventListener("pointerup", () => { down = false; if (+c.dataset.len > 8) { U.signed[c.id] = "drawn"; U.sigImg = U.sigImg || {}; try { U.sigImg[c.id] = c.toDataURL("image/png"); } catch (e) { /* n/a */ } } });
    });
  }
  function signedOk(id) { return !!U.signed[id]; }
  function tick() { const d = new Date(); const s = `20.11.2026 ${d.toLocaleTimeString("he-IL", { hour12: false })}`; document.querySelectorAll(".ts").forEach((el) => (el.textContent = s)); }
  setInterval(tick, 1000);

  function go(view, param, tab) { U.mode = "console"; U.view = view; U.param = param || null; U.tab = tab || null; U.drawer = null; U.modal = null; U.navOpen = false; U.q = ""; U.search = ""; try { if (location.hash !== "#" + view) history.replaceState(null, "", "#" + view); } catch (e) { /* n/a */ } window.scrollTo(0, 0); render(); }
  function setMode(m) { U.trip = null; U.mode = m; U.modal = null; U.drawer = null; U.navOpen = false; try { history.replaceState(null, "", "#" + (m === "console" ? U.view : m)); } catch (e) { /* n/a */ } render(); }
  function commit(msg) { save(); render(); if (msg) toast(msg); }
  function commitUndo(msg, before) { save(); render(); toast(msg, "", () => { Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, JSON.parse(before)); save(); render(); toast("בוטל"); }); }
  function startHo(plate) { const v = VE(plate); U.ho = { plate, step: 0, dir: v.driver ? `החזרה` : `מסירה`, emp: v.driver || v.plannedTo || "", marks: [], kind: `שריטה`, fuel: 6, checks: [], photos: {} }; delete U.f["ho-km"]; U.signed["sig-ho1"] = U.signed["sig-ho2"] = false; U.fFlow = "ho"; U.fTab = "veh"; setMode("field"); }

  /* ---------- actions ---------- */
  const A = {
    go: (v) => { NAVSTACK.length = 0; go(v); }, go2: (v) => { const [a, b] = v.split("|"); if (b) pushBack(); go(a, b || null); },
    mode: (v) => setMode(v), railtoggle: () => { U.rail = !U.rail; try { localStorage.setItem("t360rail", U.rail ? "1" : ""); } catch (e) { /* n/a */ } render(); }, navtoggle: () => { U.navOpen = !U.navOpen; render(); }, navclose: () => { U.navOpen = false; render(); },
    tab: (v) => { U.tab = v; render(); }, loanTab: (v) => { U.loanTab = v; render(); },
    tour: () => { U.tour = !U.tour; render(); },
    "tour-go": (v) => {
      U.tour = false;
      if (v === "bot") { U.botUser = S.me.personal; setMode("bot"); }
      else if (v === "bot3") { U.botUser = "e3"; if (!S.chats.e3) S.chats.e3 = []; setMode("bot"); }
      else if (v === "field") { U.fFlow = null; U.fTab = "scan"; setMode("field"); }
      else if (v === "ho") startHo("98-765-43");
      else if (v === "cam") { go("cameras", null, "dev"); U.cw = { step: 0, brand: "Hikvision", chans: [] }; U.modal = "camwiz"; render(); }
      else if (v === "imp") { U.im = { table: "vehicles", step: 0 }; go("import"); }
      else if (v === "power") go("power");
      else if (v === "git") go("integrations", "git");
      else if (v === "life") go("lifecycle");
      else if (v === "types") go("types");
      else if (v === "svc") go("fleet", null, "svc");
      else if (v === "lease") go("fleet", null, "svc");
      else if (v === "leaseq") go("fleet", null, "leasing");
      else if (v === "odobot") go("fleet", null, "km");
      else if (v === "rent") go("rentals");
      else if (v === "vfile") go("fleet", "98-765-43");
      else if (v === "brand") go("brand");
      else if (v === "svcplan") go("fleet", null, "svc");
      else if (v === "alarm") go("alarm");
      else if (v === "payroll") go("attendance", null, "payroll");
      else if (v === "tempcar") { const v2 = S.vehicles.find((x) => x.driver === "e7") || S.vehicles.find((x) => x.driver && !x.pool); go("fleet", v2.plate); }
      else if (v === "botrip") { U.botUser = "e5"; if (!S.chats.e5) S.chats.e5 = []; setMode("bot"); }
      else if (v === "taxlog") { go("fleet", null, "trips"); U.modal = "taxlog:" + S.vehicles.find((x) => x.pool).plate; render(); }
      else if (v === "att") { U.pTab = "att"; U.pFlow = null; setMode("personal"); }
      else if (v === "accbot") { const dr = S.vehicles.find((x) => x.driver && !x.pool); U.botUser = dr ? dr.driver : S.me.personal; if (!S.chats[U.botUser]) S.chats[U.botUser] = []; setMode("bot"); }
      else if (v === "fines") go("fleet", null, "fines");
      else if (v === "assign") { go("fix"); U.drawer = "FX-1189"; render(); }
      else if (v === "km") { S.me.personal = "e6"; U.pTab = "home"; U.pFlow = null; setMode("personal"); }
      else if (v === "scan") { go("assets"); A["scan-open"](); }
      else if (v === "trip") { U.pTab = "home"; U.pFlow = null; setMode("personal"); }
    },
    close: () => { U.planDraft = null; U.modal = null; U.drawer = null; U.f.pdfstate = null; U.f.newkey = null; U.f.pw = 0; render(); },
    "close-ov": (v, el, e) => { if (e.target === el) A.close(); },
    modal: (v) => { if (String(v).startsWith("accident:")) Object.keys(U.f).filter((k) => k.startsWith("ac-")).forEach((k) => delete U.f[k]); U.modal = v; if (v === "newreq") U.nr = { step: 0, emp: "", type: `חדשה`, start: addDays(iso(TODAY), 3), pkg: "", lines: [], reason: "" }; if (v === "camwiz") U.cw = { step: 0, brand: "", chans: [] }; ["m-title", "m-cat", "m-loc2", "m-emp", "rn", "kmv", "kmNote"].forEach((k) => delete U.f[k]); render(); },
    toast: (v) => toast(v),
    setf: (v) => { const [k, x] = v.split("|"); U.f[k] = x; render(); },
    "open-asset": (v) => { pushBack(); go("assets", v); }, "open-veh": (v) => { pushBack(); go("fleet", v); }, "open-pol": (v) => { pushBack(); go("insurance", v); }, "open-emp": (v) => { pushBack(); go("people", v); }, "open-req": (v) => { pushBack(); go("access", v); },
    "nav-back": (v) => goBack(v), "open-int": (v) => go("integrations", v),
    "go-loc": (v) => { U.locSel = v; go("locations"); },
    ticket: (v) => { if (U.mode !== "console") { U.mode = "console"; } U.drawer = v; U.modal = null; render(); },
    assetSt: (v) => { U.assetSt = v; render(); },
    tview: (v) => { const j = v.lastIndexOf("|"); TV[v.slice(0, j)] = v.slice(j + 1); try { localStorage.setItem("t360-tview", JSON.stringify(TV)); } catch (e) { /* n/a */ } render(); },
    "veh-nophoto": (p) => { const before = JSON.stringify(S); delete VE(p).photo; commitUndo("תמונת הרכב הוסרה", before); },
    preview: (v) => { U.preview = v || null; render(); },
    "cp-open": () => cpOpen(),
    "cap-seen": (k) => { S.caps.seen.push(k); audit(`${en(ME())} סימן/ה את "${k}" כמוחלט`); commit("נשמר"); },
    "loan-unauth": (u) => { const before = JSON.stringify(S); S.loanAuth.splice(S.loanAuth.indexOf(u), 1); commitUndo(`${en(u)} הוסר/ה ממורשי ההשאלה`, before); },
    "asset-cat": (v) => { U.assetCat = v || null; U.assetType = null; render(); },
    "asset-view": (v) => { U.assetView = v; try { localStorage.setItem("t360-assetView", v); } catch (e) { /* n/a */ } render(); },
    "asset-nophoto": (id) => { const before = JSON.stringify(S); delete AS(id).photo; commitUndo("התמונה הוסרה", before); },
    locsel: (v) => { U.locSel = v; render(); },
    camgroup: (v) => { U.camGroup = v; render(); }, floor: (v) => { U.floor = +v; render(); },
    "import-preset": (v) => { if (TABLES[v]) { U.im = { table: v, step: 0 }; } else { U.im = null; toast(`ייבוא ל${{ grants: "הרשאות", tickets: "קריאות", obligations: "תוקפים" }[v] || v} — אותו אשף, בהדגמה זמין לטבלאות הראשיות`); } go("import"); },
    confirm: (v) => { U.modal = "confirm:" + v; render(); },
    "do-confirm": (v) => {
      const [k, x] = [v.slice(0, v.indexOf(":")), v.slice(v.indexOf(":") + 1)]; U.modal = null;
      if (k === "lost") { const a = AS(x); a.status = "lost"; a.holder = null; S.moves.push({ asset: x, at: iso(TODAY), text: `סומן אבד ע"י ${en(ME())}` }); act(`${a.name} (${x}) סומן אבד`); return commit(`הפריט סומן אבד`); }
      if (k === "alloff") { const z = S.zones.filter((q) => q.floor === +x && !q.protected && q.on); z.forEach((q) => { q.on = false; q.mode = ""; }); alarmEmptyCheck(); S.switchLog.unshift({ at: stamp(), text: `${en(ME())} כיבה הכל בקומה ${x}: ${z.map((q) => q.name).join(", ") || "—"}` }); return commit(`כובו ${z.length} אזורים בקומה ${x}`); }
      if (k === "offboard") { const e = E(x); e.status = "leaving"; e.end = addDays(iso(TODAY), 10); S.cases.leaving.push(x); S.offChecks[x] = { forms: false }; const gs = S.grants.filter((g) => g.emp === x); if (gs.length) { const r = newRequest({ emp: x, type: `ניתוק`, by: ME(), start: e.end, reason: `סיום העסקה ${fd(e.end)}`, silent: true, lines: gs.map((g) => [g.app, g.mod, g.level]) }); r.stage = "exec"; r.approvals = { manager: { by: e.manager || ME(), at: stamp(), via: `אוטומטי (עזיבה)` }, owner: { by: ME(), at: stamp(), via: `אוטומטי (עזיבה)` } }; } act(`נפתח תהליך עזיבה ל${e.name}`); U.view = "lifecycle"; U.param = null; return commit(`נפתח תיק עזיבה ל${e.name}`); }
      if (k === "undoimp") { undoImport(x); return commit(`הייבוא בוטל`); }
      if (k === "revokekey") { S.apiKeys = S.apiKeys.filter((q) => q.name !== x); audit(`${en(ME())} ביטל מפתח API "${x}"`); return commit(`המפתח בוטל`); }
      if (k === "reset") { S = fresh(); ensureMaint(); ensureCatalog(); ensureRentals(); ensureVehFiles(); ensureBrand(); ensureFines(); ensureAtt(); ensureAlarm(); ensureCapsRegistry(); ensurePolicyDocs(); ensurePayroll(); ensureRound2(); ensureRound3(); ensureRound4(); ensureRound5(); ensureRound6(); ensureRound7(); ensureRound8(); ensureRound9(); S.tickets.forEach((t) => { if (!t.photos) t.photos = t.id === "FX-1185" ? [{ kind: "pic", side: "מדפסת · מגש תקוע" }] : t.id === "FX-1182" ? [{ kind: "pic", side: "מזגן · נורית שגיאה" }] : []; }); save(); U.modal = null; U.drawer = null; U.fFlow = null; U.pFlow = null; U.cart = { emp: "", items: [] }; U.im = null; U.signed = {}; go("today"); return toast(`נתוני ההדגמה אופסו`); }
    },
    /* assets */
    "do-assign": (v) => { const emp = U.f["m-emp"]; if (!emp) return toast(`בחרו עובד`, "bad"); const a = AS(v); const prev = a.holder; a.holder = emp; a.status = "in_use"; S.moves.push({ asset: v, at: iso(TODAY), text: `${prev ? `הועבר מ${en(prev)} ל` : `נמסר ל`}${en(emp)} · ${U.f["m-sig"] || `חתימה במקום`}` }); act(`${a.name} (${v}) נמסר ל${en(emp)}`); U.modal = null; commit(`${a.name} הועבר ל${en(emp)}${(U.f["m-sig"] || "").includes("קישור") ? " · קישור לחתימה נשלח" : ""}`); },
    "do-give": (v) => { const id = U.f["m-item"]; if (!id) return toast(`בחרו פריט`, "bad"); const a = AS(id); a.holder = v; a.status = "in_use"; S.moves.push({ asset: id, at: iso(TODAY), text: `נמסר ל${en(v)}` }); act(`${a.name} נמסר ל${en(v)}`); U.modal = null; commit(`${a.name} שויך ל${en(v)}`); },
    "assign-direct": (v) => { const [id, emp] = v.split(":"); const a = AS(id); a.holder = emp; a.status = "in_use"; a.loc = "L121"; S.moves.push({ asset: id, at: iso(TODAY), text: `שויך ל${en(emp)} לקראת הקליטה` }); act(`${a.name} שויך ל${en(emp)}`); commit(`המחשב שויך ל${en(emp)}`); },
    "to-stock": (v) => { const a = AS(v); const p = a.holder; a.holder = null; a.status = "stock"; a.loc = "L22"; S.moves.push({ asset: v, at: iso(TODAY), text: `הוחזר למלאי מ${en(p)}` }); act(`${a.name} הוחזר למלאי`); commit(`הוחזר למלאי · מחסן ב'`); },
    "do-move": (v) => { const a = AS(v); a.loc = U.f["m-loc"] || a.loc; S.moves.push({ asset: v, at: iso(TODAY), text: `הועבר ל${locPath(a.loc)}` }); U.modal = null; commit(`המיקום עודכן`); },
    "do-print": (v) => { S.labelsPrinted += +v; U.modal = null; commit(`${v} מדבקות נשלחו למדפסת`); },
    "do-addasset": () => { const tname = fv("n-type", "מחשב נייד"); const type = TYPE(tname); const id = (U.f["n-id"] || nextCode(tname)).trim(), name = (U.f["n-name"] || "").trim(); if (!name) return toast(`חסר שם לפריט`, "bad"); if (AS(id)) return toast(`הקוד ${id} כבר קיים`, "bad"); const miss = type.fields.filter((f) => f.req && !f.archived && !U.f["nf-" + f.k]); if (miss.length) return toast(`חסר: ${miss.map((f) => f.l).join(", ")}`, "bad"); const attrs = {}; type.fields.forEach((f) => { const v = U.f["nf-" + f.k]; if (v != null && v !== "") attrs[f.k] = f.t === "number" ? Number(v) : v; }); const wm = parseInt(U.f["n-war"], 10) || 0; S.assets.unshift({ id, name, type: tname, status: "stock", holder: null, loc: U.f["n-loc"] || (type.caps.includes("loan") ? "L21" : "L22"), serial: U.f["n-serial"] || "—", supplier: "—", bought: iso(TODAY), price: +U.f["n-price"] || 0, warranty: wm ? addDays(iso(TODAY), Math.round(wm * 30.44)) : null, loanable: type.caps.includes("loan") ? fv("n-loan", true) !== false : false, attrs, ...(U.f.nPhoto ? { photo: U.f.nPhoto } : {}) }); S.moves.push({ asset: id, at: iso(TODAY), text: `נקלט ע"י ${en(ME())}${U.f.specState === "ai" ? " · מפרט נשלף אוטומטית" : ""}` }); act(`פריט חדש נקלט: ${name} (${id})`); if (S.printer.auto) { U.modal = null; setTimeout(() => printLabels([id], S.printer.pcDev), 30); } else U.modal = "label:" + id; U.f.nPhoto = null; Object.keys(U.f).filter((k) => /^(n-|nf-|spec)/.test(k)).forEach((k) => delete U.f[k]); commit(`הפריט נקלט`); },
    "do-addloc": () => { const name = (U.f["l-name"] || "").trim(); if (!name) return toast(`חסר שם`, "bad"); const id = "L" + Date.now().toString(36); S.locations.push({ id, name, parent: U.f["l-par"] || U.locSel, kind: U.f["l-kind"] || `חדר` }); U.locSel = id; U.modal = null; delete U.f["l-name"]; commit(`המיקום נוסף`); },
    "do-count": (v) => { const here = S.assets.filter((a) => descendants(v).includes(a.loc)); const miss = here.filter((a) => U.f["cnt-" + a.id] === false); act(`ספירת מלאי ב${locShort(v)}: ${here.length - miss.length}/${here.length} נמצאו`); U.modal = null; commit(miss.length ? `חסרים ${miss.length}: ${miss.map((a) => a.id).join(", ")}` : `הספירה תקינה · ${here.length} פריטים`); },
    /* loans */
    remind: (v) => { const l = S.loans.find((x) => x.id === v); pushChat(l.emp, `תזכורת 🔔\n${l.items.map((i) => AS(i).name).join(", ")} ${overdue(l) ? `היה צריך לחזור ב-${fd(l.due)}` : `צריך לחזור עד ${fd(l.due)}`}.`, [`החזרתי ✅`, `צריך עוד יומיים`]); act(`נשלחה תזכורת בוואטסאפ ל${en(l.emp)} · ${l.id}`); commit(`נשלחה תזכורת בוואטסאפ ל${en(l.emp)}`); },
    extend: (v) => { const l = S.loans.find((x) => x.id === v); l.due = addDays(l.due, 3); act(`${l.id} הוארך עד ${fd(l.due)}`); commit(`הוארך עד ${fd(l.due)}`); },
    "do-return": (v) => { const l = S.loans.find((x) => x.id === v); l.items.filter((i) => !l.returned.includes(i)).forEach((i) => returnItem(l, i, U.f["rc-" + i] || "ok", "")); U.modal = null; commit(`ההחזרה נקלטה`); },
    /* fleet */
    "open-ho": (v) => startHo(v), "start-ho": (v) => startHo(v),
    "do-km": (v) => { const n = +String(fv("kmv", "")).replace(/\D/g, ""); const veh = VE(v); if (!n || n < veh.km) return toast(`ק"מ חייב להיות גדול מ-${veh.km.toLocaleString("he-IL")}`, "bad"); saveReading(veh, veh.driver || ME(), n, U.f.kmNote && U.f.kmNote.includes("Claude") ? "קונסולה · צילום · Claude" : "קונסולה · ידני"); delete U.f.kmNote; U.modal = null; commit(`ק"מ עודכן`); },
    "do-addveh": () => { const p = (U.f["v-plate"] || "").trim(); if (!/^\d{2,3}-\d{2,3}-\d{2,3}$/.test(p)) return toast(`מספר רישוי בפורמט 12-345-67`, "bad"); if (VE(p)) return toast(`הרכב כבר קיים`, "bad"); const pol = fv("v-pol", "POL-1"); S.vehicles.push({ plate: p, model: U.f["v-model"] || "—", owner: U.f["v-own"] || `ליסינג`, vendor: "—", driver: null, km: 0, test: U.f["v-test"] || "2027-06-01", policy: pol, status: "pool", subs: [], tier: "—", handovers: [] }); if (U.f.vLic) S.docs.unshift({ id: "DOC-L" + p, kind: "רישיון רכב", name: `רישיון רכב · ${p}`, date: iso(TODAY), expiry: U.f["v-test"] || null, refs: [{ t: "veh", id: p }], thumb: U.f.vLic }); if (U.f.vPol) S.docs.unshift({ id: "DOC-I" + p, kind: "פוליסת ביטוח", name: `אישור ביטוח · ${p} · ${POL(pol).name}`, date: iso(TODAY), expiry: POL(pol).to, refs: [{ t: "veh", id: p }, { t: "pol", id: pol }], thumb: U.f.vPol }); act(`רכב חדש: ${p} · שויך לפוליסה ${POL(pol).name}${U.f.vLic ? " · רישיון נסרק" : ""}`); ["v-plate", "v-model", "v-own", "v-test", "v-pol", "vLic", "vPol"].forEach((k) => delete U.f[k]); U.modal = null; commit(`הרכב נוסף · הרישיון והביטוח בתיק הרכב ובפוליסה`); },
    "sub-open": (k) => { const [p, pv] = k.split("|"); subOpen(VE(p), pv, ME()); commit(`נשלח ל${pv}`); },
    "sub-close": (k) => { const before = JSON.stringify(S); const [p, pv] = k.split("|"); const v = VE(p); v.subsState[pv] = { st: "בוטל", at: stamp(), by: en(ME()), driver: v.driver }; act(`מנוי ${pv} בוטל לרכב ${p}`); commitUndo(`המנוי ב${pv} בוטל`, before); },
    "sub-def": (pv) => { const a = S.subDefaults; if (a.includes(pv)) a.splice(a.indexOf(pv), 1); else a.push(pv); commit(); },
    "do-subcred": (pv) => { const u = (U.f["sc-user"] || S.subCreds[pv].user || "").trim(); if (!u) return toast("כתבו שם משתמש", "bad"); if (!S.subCreds[pv].set && !(U.f["sc-pass"] || "").trim()) return toast("כתבו סיסמה", "bad"); S.subCreds[pv] = { user: u, set: true }; delete U.f["sc-pass"]; delete U.f["sc-user"]; act(`פרטי התחברות ל${pv} נשמרו בכספת`); U.modal = null; commit(`מחובר ל${pv} ✓`); },
    "sub-toggle": (v) => { const [p, s] = v.split("|"); const veh = VE(p); veh.subs = veh.subs.includes(s) ? veh.subs.filter((x) => x !== s) : [...veh.subs, s]; commit(); },
    "lease-pick": (v) => { const [id, i] = v.split(":"); const l = S.leases.find((x) => x.id === id); l.chosen = l.quotes[+i]; l.stage = 2; commit(`נבחרה הצעה: ${l.chosen}`); },
    "lease-next": (v) => { const l = S.leases.find((x) => x.id === v); l.stage++; if (l.stage === 1) toast(`הבקשה נשלחה ל-3 חברות ליסינג · התקבלו הצעות`); if (l.stage === 4) { const plate = "22-" + (300 + S.vehicles.length) + "-44"; l.plate = plate; S.vehicles.push({ plate, model: l.model, owner: `ליסינג`, vendor: l.chosen.split(" · ")[0], driver: null, km: 12, test: "2027-11-20", policy: "POL-1", status: "pool", subs: [], tier: l.tier, plannedTo: l.emp, plannedAt: `23.11 09:00`, handovers: [] }); act(`רכב ${plate} סופק מליסינג ונוצר במערכת · מסירה ל${en(l.emp)}`); return commit(`נוצר רכב ${plate} ונפתחה מסירה`); } commit(); },
    "lease-ask": (v) => { const l = S.leases.find((x) => x.id === v); if (!l.color) l.color = "לבן"; if (!l.km) l.km = 20000; askQuotes(l); commit("הבקשה נשלחה לסוכנים בוואטסאפ"); },
    "do-leasenew": () => { const emp = U.f["ln-emp"] || ""; if (!emp) return toast("בחרו עובד", "bad"); const tier = fv("ln-tier", "רמה 2"); const models = [...new Set(S.carCatalog.filter((c) => c.tier === tier).map((c) => c.model))]; const model = models.includes(U.f["ln-model"]) ? U.f["ln-model"] : models[0]; const colors = [...new Set(S.carCatalog.filter((c) => c.model === model).flatMap((c) => c.colors))]; const color = colors.includes(U.f["ln-color"]) ? U.f["ln-color"] : colors[0]; const km = +String(fv("ln-km", 20000)).replace(/\D/g, "") || 20000; const l = { id: "LR-00" + (13 + S.leases.length), emp, tier, stage: 0, quotes: [], chosen: null, model, color, km, notes: (U.f["ln-notes"] || "").trim() }; S.leases.push(l); askQuotes(l); Object.keys(U.f).filter((k) => k.startsWith("ln-")).forEach((k) => delete U.f[k]); U.modal = null; U.view = "fleet"; U.param = null; U.tab = "leasing"; commit(`נשלחה בקשת הצעת מחיר ל${vendorsFor(model).join(", ")}`); },
    "cc-add": () => { const m = (U.f["cc-m"] || "").trim(); if (!m) return toast("כתבו דגם", "bad"); S.carCatalog.push({ vendor: U.f["cc-v"] || S.contracts[0].vendor, model: m, tier: U.f["cc-t"] || "רמה 2", colors: (U.f["cc-c"] || "לבן").split(",").map((x) => x.trim()).filter(Boolean) }); ["cc-m", "cc-c"].forEach((k) => delete U.f[k]); commit("הדגם נוסף"); },
    "cc-del": (v) => { S.carCatalog.splice(+v, 1); commit(); },
    "lease-new": () => { S.leases.push({ id: "LR-00" + (13 + S.leases.length), emp: "e7", tier: `רמה 2`, stage: 0, quotes: [`אלבר · ₪2,480`, `שלמה · ₪2,510`], chosen: null, model: `יונדאי טוסון` }); commit(`נפתחה בקשת ליסינג`); },
    /* insurance */
    pay: (v) => { const [id, k] = v.split(":"); POL(id).installments[+k].paid = true; commit(`התשלום סומן כשולם`); },
    renew: (v) => { U.modal = "renew:" + v; delete U.f.rn; render(); },
    "do-renew": (v) => { const d = U.f.rn || addDays(obligations().find((o) => o.key === v).due, 365); renewObligation(v, d); act(`חודש: ${obligations().find((o) => o.key === v).title} עד ${fd(d)}`); U.modal = null; commit(`עודכן עד ${fd(d)}`); },
    "pdf-sample": () => { U.f.pdfstate = "reading"; render(); setTimeout(() => { U.f.pdfstate = "done"; render(); }, 1300); },
    "do-policy": () => { const id = "POL-" + (S.policies.length + 1); S.policies.push({ id, name: fv("p-name", `ביטוח ציוד אלקטרוני`), insurer: fv("p-ins", `איילון`), agent: `סוכנות אורן`, number: fv("p-num", "55-90311"), from: iso(TODAY), to: fv("p-to", "2027-11-30"), premium: +fv("p-prem", 7400), deductible: +fv("p-ded", 1000), insured: [{ kind: "text", label: `ציוד מחשוב` }], installments: [{ due: addDays(iso(TODAY), 10), amount: +fv("p-prem", 7400), paid: false }] }); act(`פוליסה חדשה נוספה מ-PDF: ${id}`); U.modal = null; U.f.pdfstate = null; U.view = "insurance"; U.param = id; S.docs.push({ id: "DOC-P" + id, kind: "פוליסה חתומה", name: `פוליסה חתומה · ${fv("p-name", "ביטוח ציוד אלקטרוני")}`, date: iso(TODAY), expiry: null, refs: [{ t: "pol", id }], thumb: null, by: "AI" }); commit(`הפוליסה נשמרה`); },
    /* fix */
    "do-ticket": () => { const title = (U.f["m-title"] || "").trim(); if (title.length < 3) return toast(`תארו מה קרה`, "bad"); const t = createTicket({ title, cat: U.f["m-cat"] || "IT", loc: U.f["m-loc2"] || "L122", asset: U.f["m-asset"] || null, by: ME(), source: `קונסולה` }); U.modal = null; U.drawer = t.id; commit(`נפתחה ${t.id}`); },
    "tk-next": (v) => { const t = TK(v); const order = ["new", "progress", "vendor", "done"]; const n = order[order.indexOf(t.status) + 1]; if (n === "done") return closeAndCommit(t, ""); t.status = n; t.events.push({ at: stamp(), text: `עבר ל"${TST[n][0]}" · ${en(ME())}` }); commit(); },
    "tk-set": (v) => { const [id, s] = v.split(":"); const t = TK(id); if (s === "vendor") { U.modal = "vendorwait:" + id; return render(); } setTicketStatus(t, s, ME(), "קונסולה"); commit(t.by ? `עודכן · ${en(t.by)} קיבל/ה הודעה` : "עודכן"); },
    "do-vendorwait": (id) => { const t = TK(id); const n = fv("vw-n", S.vendors[0]); const eta = fv("vw-eta", ""); t.vendor = { name: n, eta: eta || null, at: stamp(), note: (U.f["vw-note"] || "").trim() }; setTicketStatus(t, "vendor", ME(), "קונסולה", `${n}${eta ? ` · צפי ${fd(eta)} ${eta.slice(11, 16)}` : ""}`); ["vw-n", "vw-eta", "vw-note"].forEach((k) => delete U.f[k]); U.modal = null; commit(`ממתין ל${n} · הפותח/ת עודכן/ה`); },
    "fix-digest": () => { const by = {}; S.tickets.filter((t) => t.status !== "done" && t.assignee).forEach((t) => (by[t.assignee] = by[t.assignee] || []).push(t)); Object.entries(by).forEach(([u, l]) => pushChat(u, `☀️ בוקר טוב — ${l.length} קריאות פתוחות אצלך:\n${l.map((t) => `• ${t.id} · ${t.title} · ${TST[t.status][0]}${breached(t) ? " · ⚠ חרג מה-SLA" : ""}`).join("\n")}\nאפשר לעדכן כל אחת כאן או באתר.`)); act(`נשלח סיכום בוקר ל-${Object.keys(by).length} אחראים`); commit(`נשלח סיכום בוקר ל-${Object.keys(by).length} אחראים`); },
    "tk-close": (v) => closeAndCommit(TK(v), (U.f.tkc || "").trim()),
    "tk-comment": (v) => { const c = (U.f.tkc || "").trim(); if (!c) return toast(`כתבו הערה`, "bad"); const tk = TK(v); tk.events.push({ at: stamp(), text: `${en(ME())}: ${c}` }); notifyOpener(tk, c); U.f.tkc = ""; commit(`ההערה נוספה`); },
    "tk-when": (v) => { const t = TK(v); const w = U.f.tkw; if (!w) return toast("בחרו תאריך ושעה", "bad"); t.when = w; t.events.push({ at: stamp(), text: `שובצה ל-${fd(w)} ${w.slice(11, 16)}${t.assignee ? ` ביומן של ${en(t.assignee)}` : ""}` }); if (t.assignee) notifyAssignee(t); delete U.f.tkw; commit(t.assignee ? `שובץ ביומן של ${en(t.assignee)} ונשלחה הודעה` : "המועד נשמר · בחרו אחראי כדי לשלוח לו"); },
    "tk-mesimon": (v) => { const t = TK(v); t.events.push({ at: stamp(), text: `נשלחה למשימון כמשימה · תפעול › ${t.cat === "IT" ? "מחשוב" : "אחזקה"}` }); INT("mesimon").log.unshift([stamp(), `יוצא`, `${t.id} → משימה חדשה`, 200]); commit(`נשלחה למשימון. סגירה שם תסגור גם כאן.`); },
    "tk-vendor": (v) => { const t = TK(v); t.status = "vendor"; t.events.push({ at: stamp(), text: `נשלח קישור לספק (${t.team}) · בלי משתמש במערכת` }); commit(`הקישור נשלח לספק`); },
    "pm-run": (v) => { const p = S.pm.find((x) => x.id === v); const t = createTicket({ title: p.name, cat: p.cat, loc: "L1", by: ME(), source: `אחזקה מונעת`, team: p.team }); p.next = addDays(p.next, p.every === `רבעון` ? 91 : p.every === `שנה` ? 365 : 182); commit(`נפתחה ${t.id} · הבא: ${fd(p.next)}`); },
    /* access */
    "rq-approve": (v) => { const [id, lv] = v.split(":"); const r = RQ(id); approve(r, lv, `קונסולה`, lv === "manager" ? E(r.emp).manager || ME() : ME()); commit(`אושר`); },
    "rq-reject": (v) => { const r = RQ(v); r.stage = "rejected"; audit(`${en(ME())} דחה · ${r.id}`); commit(`הבקשה נדחתה`); },
    "rq-exec": (v) => { const [id, i] = v.split(":"); const r = RQ(id); const l = r.lines[+i]; const auto = APP(l.app).auto; const user = auto ? "" : (U.f["u-" + id + "-" + i] || l.user || "").trim(); if (!auto && !user && r.type !== `ניתוק`) return toast(`הקלידו את שם המשתמש שנפתח`, "bad"); execLine(r, +i, user, auto ? "auto" : ME()); commit(auto ? `בוצע אוטומטית` : `סומן ${r.type === `ניתוק` ? `נותק` : `בוצע`}`); },
    "rq-remind": (v) => { const [id, i] = v.split(":"); const l = RQ(id).lines[+i]; toast(`נשלחה תזכורת ל${APP(l.app).executor}`); },
    "rq-verify": (v) => { finishRequest(RQ(v)); U.modal = "protocol:" + v + ":exec"; commit(`הפרוטוקול נוצר ונשמר בתיק העובד`); },
    "newreq-for": (v) => { U.modal = "newreq"; U.nr = { step: 0, emp: v, type: `חדשה`, start: addDays(iso(TODAY), 3), pkg: "", lines: [], reason: "" }; U.mode = "console"; render(); },
    "nr-type": (v) => { U.nr.type = v; U.nr.lines = []; render(); },
    "nr-step": (v) => { const n = U.nr; const to = +v; if (to > n.step) { if (n.step === 0 && !n.emp) return toast(`בחרו עובד`, "bad"); if (n.step === 1 && !n.lines.length) return toast(`הוסיפו לפחות הרשאה אחת`, "bad"); } n.step = to; render(); },
    "nr-del": (v) => { U.nr.lines.splice(+v, 1); render(); },
    "nr-add": () => { const a = fv("nr-a", "priority"); const m = U.f["nr-m"] || APP(a).modules[0]; const l = U.f["nr-l"] || `כתיבה`; if (!U.nr.lines.some((x) => x[0] === a && x[1] === m)) U.nr.lines.push([a, m, l]); render(); },
    "nr-rv": (v) => { const [a, m, l] = v.split("|"); const i = U.nr.lines.findIndex((x) => x[0] === a && x[1] === m); if (i >= 0) U.nr.lines.splice(i, 1); else U.nr.lines.push([a, m, l]); render(); },
    "nr-submit": () => { const n = U.nr; if (!signedOk("sig-nr")) return toast(`חתמו לפני השליחה`, "bad"); const r = newRequest({ emp: n.emp, type: n.type, by: ME(), start: n.start, reason: n.reason || "—", lines: n.lines, sig: (U.sigImg || {})["sig-nr"] }); U.modal = null; U.signed["sig-nr"] = false; U.view = "access"; U.param = r.id; const mgr = E(n.emp).manager; commit(mgr ? `נשלח לאישור ${en(mgr)} בוואטסאפ` : `הבקשה נשלחה`); },
    "pkg-del": (v) => { const [id, i] = v.split(":"); S.packages.find((p) => p.id === id).lines.splice(+i, 1); commit(); },
    "pkg-add": (v) => { const p = S.packages.find((x) => x.id === v); const a = fv("pa-" + v, "priority"); const m = U.f["pm-" + v] || APP(a).modules[0]; p.lines.push([a, m, U.f["pl-" + v] || `כתיבה`]); commit(`נוסף לחבילת ${p.name}`); },
    rv: (v) => { const [gid, d] = v.split(":"); S.reviews.decided[gid] = d; if (d === "revoke") { const g = S.grants.find((x) => x.id === gid); const r = newRequest({ emp: g.emp, type: `ניתוק`, by: S.reviews.reviewer, start: iso(TODAY), reason: `סקירה רבעונית`, silent: true, lines: [[g.app, g.mod, g.level]] }); approve(r, "manager", `סקירה`, S.reviews.reviewer); approve(r, "owner", `סקירה`, ME()); toast(`נפתחה בקשת ניתוק ${r.id}`); } commit(); },
    grantinfo: (v) => { U.modal = "grantinfo:" + v; render(); },
    "do-editapp": (v) => { const a = APP(v); a.executor = U.f["ea-ex"] || a.executor; a.owner = U.f["ea-own"] || a.owner; if (U.f["ea-auto"] != null) a.auto = !!U.f["ea-auto"]; const m = (U.f["ea-mod"] || "").trim(); if (m && !a.modules.includes(m)) a.modules.push(m); audit(`${en(ME())} עדכן את ${a.name} בקטלוג`); ["ea-ex", "ea-own", "ea-auto", "ea-mod"].forEach((k) => delete U.f[k]); U.modal = null; commit(`נשמר`); },
    "export-matrix": () => toast(`המטריצה יוצאה לאקסל לביקורת (במערכת: קובץ להורדה)`),
    /* cameras */
    camview: (v) => { const c = S.cams.find((x) => x.id === v); const who = U.mode === "personal" ? S.me.personal : ME(); if (U.mode === "personal" && !canSeeSite(who, c.group)) return toast("אין לך הרשאה למצלמה הזו", "bad"); if (!c.ok) { U.modal = null; return toast(`המצלמה מנותקת — נשלחה התראה לתפעול`, "bad"); } S.viewLog.unshift({ at: stamp(), who, cam: c.name, dur: `עכשיו`, via: U.mode === "personal" ? "אפליקציה" : "קונסולה" }); U.modal = "camview:" + v; commit(); },
    "cam-ticket": (v) => { const c = S.cams.find((x) => x.id === v); const t = createTicket({ title: `מצלמה ${c.name}: בעיה בתמונה`, cat: "IT", loc: "L1", by: ME(), source: `קונסולה` }); U.modal = null; commit(`נפתחה ${t.id}`); },
    camperm: (v) => { const [id, g] = v.split("|"); const cg = S.camGroups.find((x) => x.id === id); cg.groups = cg.groups.includes(g) ? cg.groups.filter((x) => x !== g) : [...cg.groups, g]; audit(`${en(ME())} שינה הרשאת צפייה: ${g} ← ${cg.name}`); commit(); },
    "cw-brand": (v) => { U.cw.brand = v; render(); },
    "cw-step": (v) => { U.cw.step = +v; if (+v === 2 && !U.cw.chans.length) U.cw.chans = Array.from({ length: U.cw.found || 4 }, (_, i) => ({ name: `ערוץ ${i + 1}`, inc: true, hue: 180 + i * 25 })); render(); },
    "cw-test": () => { const w = U.cw; w.testing = true; w.err = null; render(); setTimeout(() => { w.testing = false; const ip = (U.f["cw-ip"] || "192.168.10.41").trim(); const pass = (U.f["cw-pass"] || "").trim(); if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) w.err = `הכתובת "${ip}" לא תקינה. כתובת ברשת המשרד נראית כך: 192.168.10.41`; else if (!pass) w.err = `המכשיר ענה, אבל לא הוזנה סיסמה. הקלידו את הסיסמה של משתמש הצפייה.`; else { w.found = w.brand === "כתובת RTSP" ? 1 : 4; w.chans = []; } render(); }, 1200); },
    "cw-inc": (v) => { U.cw.chans[+v].inc = !U.cw.chans[+v].inc; },
    "cw-done": () => { const w = U.cw; let gid = U.f["cw-grp"] || S.camGroups[0].id; if (gid === "new") { gid = "cg" + Date.now().toString(36); S.camGroups.push({ id: gid, name: U.f["cw-gname"] || `קבוצה חדשה`, groups: [`מנהל תפעול`] }); } const nid = "N" + (S.nvrs.length + 1); S.nvrs.push({ id: nid, name: `${w.brand} ${(U.f["cw-ip"] || "192.168.10.41").split(".").pop()}`, brand: w.brand, ip: U.f["cw-ip"] || "192.168.10.41", gateway: U.f["cw-gw"] || `שער משרד ראשי`, channels: w.chans.length }); const added = w.chans.filter((c) => c.inc); added.forEach((c, i) => S.cams.push({ id: "c" + Date.now().toString(36) + i, name: c.name, group: gid, nvr: nid, ok: true, hue: c.hue })); act(`חוברו ${added.length} מצלמות חדשות (${w.brand})`); U.modal = null; U.tab = "wall"; U.camGroup = gid; commit(`${added.length} מצלמות נוספו לקיר`); },
    /* power */
    zone: (v) => { const z = S.zones.find((x) => x.id === v); if (z.protected) return toast(`יציאה מוגנת — לא ניתן לשלוט מהאפליקציה`, "bad"); { const who0 = U.mode === "personal" ? S.me.personal : U.mode === "field" ? S.me.field : ME(); if (!canCtl(who0) && U.mode !== "field") return toast("רק ההנהלה ומי שהוגדר שולטים בתאורה", "bad"); } setTimeout(alarmEmptyCheck, 0); z.on = !z.on; const inSched = S.schedules.some((s) => s.enabled && s.zones.includes(z.id) && s.on && /^\d/.test(s.on) && hm() >= s.on && hm() < s.off); z.mode = z.on ? (inSched ? `שגרה` : `ידני · ייכבה ב-22:00`) : ""; const who = U.mode === "personal" ? S.me.personal : U.mode === "field" ? S.me.field : ME(); S.switchLog.unshift({ at: stamp(), text: `${en(who)} ${z.on ? "הדליק" : "כיבה"}: ${z.name}` }); U.keepScroll = true; commit(); },
    identify: (v) => toast(`יציאה ${v} הודלקה לשנייה — בדקו איזה אור הבהב`),
    "sched-toggle": (v) => { const s = S.schedules[+v]; s.enabled = !s.enabled; S.switchLog.unshift({ at: stamp(), text: `${en(ME())} ${s.enabled ? "הפעיל" : "השהה"} שגרה "${s.name}"` }); commit(); },
    "sched-day": (v) => { const [i, d] = v.split(":").map(Number); const s = S.schedules[i]; s.days = s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort(); commit(); },
    "sched-zone": (v) => { const [i, z] = v.split(":"); const s = S.schedules[+i]; s.zones = s.zones.includes(z) ? s.zones.filter((x) => x !== z) : [...s.zones, z]; commit(); },
    "sched-hol": (v) => { const s = S.schedules[+v]; s.holidays = !s.holidays; commit(); },
    "sched-new": () => { S.schedules.push({ id: "sc" + Date.now().toString(36), name: `שגרה חדשה`, on: "08:00", off: "18:00", days: [0, 1, 2, 3, 4], zones: [], enabled: false, holidays: true }); commit(`נוספה שגרה — בחרו אזורים והפעילו`); },
    "pw-test": () => { U.f.pw = 1; render(); setTimeout(() => { U.f.pw = 2; render(); }, 1100); },
    "pw-done": () => { S.panels.push({ id: "P" + (S.panels.length + 1), name: `ארון נוסף`, ctrl: fv("pw-type", "Shelly Pro"), ip: fv("pw-ip", "192.168.10.61"), gateway: `שער משרד ראשי`, ok: true }); U.f.pw = 0; U.modal = null; commit(`הארון חובר`); },
    /* people */
    "do-sign": (v) => { if (!signedOk("sig-doc")) return toast(`חתמו לפני האישור`, "bad"); const sd = S.toSign.find((x) => x.id === v); sd.signed = true; sd.emp = S.me.personal; sd.signedAt = iso(TODAY); sd.sigImg = (U.sigImg || {})["sig-doc"]; U.signed["sig-doc"] = false; act(`${en(S.me.personal)} חתמה על ${S.toSign.find((x) => x.id === v).text}`); U.modal = null; commit(`נחתם ונשמר · נמצא ב"שלי ← המסמכים שלי"`); },
    "return-all": (v) => { S.assets.filter((a) => a.holder === v && a.status !== "loan").forEach((a) => { a.holder = null; a.status = "stock"; a.loc = "L22"; S.moves.push({ asset: a.id, at: iso(TODAY), text: `הוחזר בעזיבה של ${en(v)}` }); }); act(`הציוד של ${en(v)} הוחזר`); commit(`הציוד סומן כהוחזר`); },
    "off-forms": (v) => { S.offChecks[v] = S.offChecks[v] || {}; S.offChecks[v].forms = true; commit(`הטפסים סומנו כחתומים`); },
    "off-close": (v) => { S.seats.filter((s) => s.emp === v).forEach((s) => { s.emp = null; delete s.release; }); S.cases.leaving = S.cases.leaving.filter((x) => x !== v); E(v).status = "left"; act(`תיק העזיבה של ${en(v)} נסגר`); commit(`תיק העזיבה נסגר`); },
    /* integrations */
    "int-edit": (v) => { const [id, k] = v.split(":"); U.f["edit-" + id + k] = true; render(); },
    "int-save": (v) => { const i = INT(v); i.fields.forEach((f) => { const val = U.f["if-" + v + "-" + f.k]; if (f.t === "secret") { if (val) { f.set = `${stamp()} · ${en(ME())}`; f.stale = false; delete U.f["if-" + v + "-" + f.k]; U.f["edit-" + v + f.k] = false; } } else if (val != null) f.v = val; }); audit(`${en(ME())} עדכן הגדרות ממשק ${i.name}`); commit(`נשמר. הסודות מוצפנים ולא יוצגו שוב.`); },
    "int-test": (v) => { U.f.testing = v; U.f["res-" + v] = null; render(); setTimeout(() => { const i = INT(v); let ok = true, text = ""; const get = (k) => (i.fields.find((f) => f.k === k) || {});
      if (v === "git") { if (get("pass").stale) { ok = false; text = `הכתובת נכונה והשרת ענה, אבל המשתמש או הסיסמה שגויים (401). החליפו את הסיסמה, שמרו ובדקו שוב.`; } else text = `התחברנו ל-GIT. נמצאו 3 קריאות פתוחות לסנכרון.`; }
      else if (v === "google") { const cid = U.f["if-google-client"] || get("client").v; if (!cid || !get("secret").set) { ok = false; text = `חסרים Client ID או Client Secret. יוצרים אותם ב-Google Cloud Console ← Credentials.`; } else text = `Google אישר את הפרטים. ההתחברות עם Google פעילה.`; }
      else if (v === "clock") { text = `2 שעונים ענו. ${i.maps.unmapped.length ? `${i.maps.unmapped.length} מספרי עובד לא משויכים — לשונית מיפויים.` : `כל המספרים משויכים.`}`; ok = true; }
      else text = { mesimon: `משימון ענה · 6 מחלקות, 14 פרויקטים`, mail: `מייל בדיקה נשלח אליך`, ai: `הספק ענה · המפתח תקין`, gw1: `השער מחובר · גרסה 1.4.2`, michpal: `התבנית תקינה` }[v] || `החיבור עובד`;
      i.state = ok ? (v === "clock" && i.maps.unmapped.length ? "warn" : "ok") : "bad"; if (ok && v === "google") i.enabled = true; i.last = ok ? `עכשיו` : `${stamp()} · נכשל`; i.log.unshift([stamp(), `יוצא`, `בדיקת חיבור`, ok ? 200 : 401]); U.f.testing = null; U.f["res-" + v] = { ok, text }; commit(); }, 1100); },
    "int-enable": (v) => { const i = INT(v); i.enabled = !i.enabled; audit(`${en(ME())} ${i.enabled ? "הפעיל" : "השהה"} את ממשק ${i.name}`); commit(i.enabled ? `הממשק פעיל` : `הממשק הושהה — ההגדרות נשמרו`); },
    "int-retry": (v) => { const [id, k] = v.split(":"); const i = INT(id); if (i.state === "bad") return toast(`הממשק עדיין לא עובד — תקנו את החיבור קודם`, "bad"); i.log[+k][3] = 200; commit(`נשלח שוב בהצלחה`); },
    "map-save": (v) => { const i = INT(v); const left = []; i.maps.unmapped.forEach((u, k) => { const e = U.f["um-" + k]; if (e) i.maps.rows.push([u[0], e]); else left.push(u); }); const n = i.maps.unmapped.length - left.length; i.maps.unmapped = left; Object.keys(U.f).filter((k) => k.startsWith("um-")).forEach((k) => delete U.f[k]); if (!left.length) i.state = "ok"; commit(n ? `${n} מספרים שויכו · ההחתמות שלהם נקלטו` : `בחרו עובד לפחות למספר אחד`); },
    "do-addint": (v) => { S.integrations.push({ id: "x" + Date.now().toString(36), name: v, desc: `ממתין להגדרה`, state: "off", enabled: false, last: `לא הוגדר`, fields: [{ k: "url", l: `כתובת`, t: "text", v: "" }, { k: "key", l: `מפתח`, t: "secret", set: "" }], log: [] }); U.modal = null; commit(`${v} נוסף — מלאו את פרטי החיבור`); },
    "do-key": () => { const name = (U.f["k-name"] || "").trim() || `מפתח חדש`; const key = "t360_" + Array.from({ length: 32 }, () => "abcdefghijkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join(""); S.apiKeys.push({ name, scope: U.f["k-scope"] || `סגירת קריאה בלבד`, created: "20.11", last: `לא נעשה שימוש` }); audit(`${en(ME())} יצר מפתח API "${name}"`); U.f.newkey = key; commit(); },
    copykey: () => { const t = U.f.newkey; try { navigator.clipboard.writeText(t).then(() => toast(`הועתק`), () => selectText("newkey")); } catch (e) { selectText("newkey"); } },
    copyerr: () => { const el = document.getElementById("errtxt"); try { navigator.clipboard.writeText(el.textContent).then(() => toast(`הועתק`), () => selectText("errtxt")); } catch (e) { selectText("errtxt"); } },
    keydone: () => { U.f.newkey = null; U.modal = null; render(); },
    /* import */
    "im-table": (v) => { U.im = { table: v, step: 0 }; render(); },
    "im-sample": () => loadCSV(TABLES[U.im.table].sample, `${TABLES[U.im.table].name}-דוגמה.csv`),
    "im-step": (v) => { U.im.step = +v; render(); },
    "im-validate": () => { if (!U.im.map.some(Boolean)) return toast(`מפו לפחות עמודה אחת`, "bad"); validateImport(); U.im.step = 2; render(); },
    "im-commit": () => { const j = commitImport(); U.im.job = j.id; U.im.step = 3; commit(`יובאו ${j.count} שורות`); },
    "im-reset": () => { U.im = null; render(); },
    /* phone: field */
    ftab: (v) => { U.fTab = v; U.fFlow = null; render(); },
    scan: (v) => { U.scanned = v; render(); },
    "scan-typed": () => { const c = (U.f.fcode || "").trim().toUpperCase(); if (!c) return; U.scanned = c; U.f.fcode = ""; render(); },
    "cart-add": (v) => { if (!U.cart.items.includes(v)) U.cart.items.push(v); U.scanned = null; toast(`נוסף לסל · ${AS(v).name}`); render(); },
    "cart-del": (v) => { U.cart.items = U.cart.items.filter((x) => x !== v); if (!U.cart.items.length) U.fFlow = null; render(); },
    "f-checkout": () => { U.fFlow = "checkout"; U.signed["sig-co"] = false; render(); },
    "f-scanmore": () => { U.fFlow = null; U.fTab = "scan"; render(); },
    "f-cancel": () => { U.fFlow = null; U.ret = null; render(); },
    "f-co-done": () => { const c = U.cart; if (!c.emp) return toast(`בחרו מקבל`, "bad"); if (!signedOk("sig-co")) return toast(`נדרשת חתימת המקבל`, "bad"); const due = U.f["co-due"] || addDays(iso(TODAY), 7); const id = next("LN"); S.loans.unshift({ id, emp: c.emp, items: [...c.items], out: iso(TODAY), due, status: "open", returned: [] }); c.items.forEach((i) => { const a = AS(i); a.status = "loan"; a.holder = c.emp; S.moves.push({ asset: i, at: iso(TODAY), text: `הושאל ל${en(c.emp)} · ${id}` }); }); act(`${en(S.me.field)} הוציא ${c.items.length} כלים ל${en(c.emp)} · ${id}`); pushChat(c.emp, `קיבלת בהשאלה 🧰\n${c.items.map((i) => "• " + AS(i).name).join("\n")}\nלהחזיר עד ${fd(due)}. אזכיר יום לפני.`); U.cart = { emp: "", items: [] }; U.fFlow = null; U.fTab = "loans"; U.signed["sig-co"] = false; commit(`ההשאלה ${id} נרשמה`); },
    "f-return": (v) => { const [lid, item] = v.split(":"); U.ret = { loan: lid, item, cond: "ok" }; U.fFlow = "return"; U.mode = "field"; render(); },
    "ret-cond": (v) => { U.ret.cond = v; render(); },
    "f-ret-done": () => { const l = S.loans.find((x) => x.id === U.ret.loan); const t = returnItem(l, U.ret.item, U.ret.cond, (U.f["ret-note"] || "").trim()); U.fFlow = null; U.ret = null; U.scanned = null; delete U.f["ret-note"]; commit(t ? `הוחזר · נפתחה ${t.id} לתיקון` : `הכלי הוחזר למחסן`); },
    "f-newticket": (v) => { let o; if (v.startsWith("@")) o = { title: `תקלה ב${locShort(v.slice(1))}`, cat: `אחר`, loc: v.slice(1) }; else { const a = AS(v); o = { title: `${a.name}: תקלה`, cat: /מזגן/.test(a.type) ? `מיזוג` : /מחשב|מסך|מדפסת/.test(a.type) ? "IT" : `אחר`, loc: a.loc, asset: v }; } const t = createTicket({ ...o, by: S.me.field, source: `סריקת QR` }); U.scanned = null; commit(`נפתחה ${t.id}`); },
    "f-move": (v) => { const a = AS(v); a.loc = "L21"; S.moves.push({ asset: v, at: iso(TODAY), text: `הועבר למחסן א' בסריקה` }); commit(`המיקום עודכן: מחסן א'`); },
    "f-ticket": (v) => { U.fFlow = "ticket"; U.fTicket = v; render(); },
    "f-tk-start": (v) => { const t = TK(v); t.status = "progress"; t.assignee = S.me.field; t.events.push({ at: stamp(), text: `${en(S.me.field)} התחיל טיפול` }); commit(); },
    "f-tk-close": (v) => { const t = TK(v); const note = (U.f.ftn || "").trim(); if (!note) return toast(`כתבו מה נעשה`, "bad"); closeTicket(t, note, S.me.field); U.f.ftn = ""; U.fFlow = null; commit(`הקריאה נסגרה${t.by === S.me.personal ? " · הפותחת קיבלה הודעה בוואטסאפ" : ""}`); },
    "ho-dir": (v) => { U.ho.dir = v; render(); }, "ho-kind": (v) => { U.ho.kind = v; render(); },
    "ho-step": (v) => { const to = +v; if (to > U.ho.step && U.ho.step === 1) { const km = +String(fv("ho-km", VE(U.ho.plate).km)).replace(/\D/g, ""); if (km < VE(U.ho.plate).km) return toast(`ק"מ לא יכול להיות נמוך מ-${VE(U.ho.plate).km.toLocaleString("he-IL")}`, "bad"); } U.ho.step = to; render(); },
    carclick: (v, el, e) => { const svg = el.closest("svg"); const r = svg.getBoundingClientRect(); const x = Math.round(((e.clientX - r.left) / r.width) * 200), y = Math.round(((e.clientY - r.top) / r.height) * 100); U.ho.marks.push({ x, y, kind: U.ho.kind }); U.keepScroll = true; render(); },
    "ho-del": (v) => { U.ho.marks.splice(+v, 1); U.keepScroll = true; render(); },
    "ho-fuel": (v) => { U.ho.fuel = +v; U.keepScroll = true; render(); },
    "ho-check": (v) => { const c = U.ho.checks; U.ho.checks = c.includes(v) ? c.filter((x) => x !== v) : [...c, v]; U.keepScroll = true; render(); },
    "ho-xvid": () => { (U.ho.extra = U.ho.extra || []).push({ kind: "video", side: "סרטון הקפה", dur: "0:42", at: hm() }); render(); },
    "ho-xdel": (v) => { U.ho.extra.splice(+v, 1); render(); },
    "ho-photo": (v) => { U.ho.photos[v] = U.ho.photos[v] ? undefined : hm(); if (!U.ho.photos[v]) delete U.ho.photos[v]; render(); },
    "ho-done": () => { const h = U.ho; if (!signedOk("sig-ho1") || !signedOk("sig-ho2")) return toast(`נדרשות שתי החתימות`, "bad"); const v = VE(h.plate); const prev = v.handovers[0]; const km = +String(fv("ho-km", v.km)).replace(/\D/g, ""); const rec = { id: next("VH"), sigs: { giver: (U.sigImg || {})["sig-ho1"], receiver: (U.sigImg || {})["sig-ho2"] }, at: iso(TODAY), dir: h.dir, emp: h.emp, km, fuel: h.fuel, marks: [...(prev ? prev.marks : []), ...h.marks.map((m) => ({ ...m, where: "" }))], newMarks: h.marks.length, checks: h.checks, photos: [...Object.entries(h.photos).map(([side, at]) => ({ side, at, dmg: h.marks.length > 0 && side === "צד ימין" })), ...(h.extra || [])] }; v.handovers.unshift(rec); saveReading(v, h.emp, km, `${h.dir} ${rec.id}`, null, true); if (h.dir === `מסירה`) { v.driver = h.emp; v.status = "active"; S.subDefaults.forEach((pv) => subOpen(v, pv, "auto")); const okSubs = S.subDefaults.filter((pv) => v.subsState[pv].st === "פעיל"); if (okSubs.length) pushChat(h.emp, `נפתחו לך מנויים לרכב ${v.plate} 🛣️\n${okSubs.join(" · ")}\nהחיובים עוברים לחברה.`); } else { v.driver = null; v.status = "pool"; Object.keys(v.subsState || {}).forEach((pv) => { v.subsState[pv] = { st: "הועבר למאגר", at: stamp(), by: "אוטומטי", driver: null }; }); } delete v.plannedTo; delete v.plannedAt; act(`${h.dir} רכב ${v.plate} ${h.dir === `מסירה` ? "ל" : "מ"}${en(h.emp)} · ${h.marks.length} נזקים חדשים`); pushChat(h.emp, `${h.dir === `מסירה` ? `קיבלת את הרכב` : `החזרת את הרכב`} ${v.plate} 🚗\nהפרוטוקול החתום נשלח אליך במייל.`); U.fFlow = null; U.ho = null; U.signed["sig-ho1"] = U.signed["sig-ho2"] = false; U.modal = "hodoc:" + v.plate + ":" + rec.id; commit(`ה${rec.dir} נשמרה · PDF נשלח לשני הצדדים`); },
    "ho-ticket": (v) => { const [p] = v.split(":"); const t = createTicket({ title: `נזק חדש ברכב ${p} (מסירה)`, cat: `אחר`, loc: "L1", by: S.me.field, source: `מסירת רכב`, team: `תפעול` }); U.modal = null; commit(`נפתחה ${t.id} · אפשר להמשיך ממנה לתביעה`); },
    /* item types */
    typesel: (v) => { U.typeSel = v; render(); },
    "type-add": () => { const n = (U.f["nt-name"] || "").trim(); if (!n) return toast("כתבו שם לסוג", "bad"); if (TYPE(n)) return toast("הסוג כבר קיים", "bad"); S.types.push({ name: n, cat: "כללי", caps: ["serial", "warranty"], docs: ["חשבונית"], fields: [] }); U.typeSel = n; delete U.f["nt-name"]; audit(`${en(ME())} יצר סוג פריט "${n}"`); commit(`נוסף סוג "${n}" — הוסיפו שדות`); },
    "type-cap": (v) => { const t = TYPE(U.typeSel) || S.types[0]; t.caps = t.caps.includes(v) ? t.caps.filter((x) => x !== v) : [...t.caps, v]; commit(); },
    "tf-add": () => { const t = TYPE(U.typeSel) || S.types[0]; t.fields.push({ k: "f" + Date.now().toString(36), l: "שדה חדש", t: "text", roles: [] }); commit(); },
    "tf-req": (v) => { const t = TYPE(U.typeSel) || S.types[0]; const f = t.fields[+v]; f.req = !f.req; commit(); },
    "tf-role": (v) => { const [i, r] = v.split(":"); const t = TYPE(U.typeSel) || S.types[0]; const f = t.fields[+i]; f.roles = (f.roles || []).includes(r) ? f.roles.filter((x) => x !== r) : [...(f.roles || []), r]; if (r === "expiry" && f.roles.includes("expiry")) f.t = "date"; commit(); },
    "tf-move": (v) => { const [i, d] = v.split(":").map(Number); const t = TYPE(U.typeSel) || S.types[0]; const j = i + d; if (j < 0 || j >= t.fields.length) return; [t.fields[i], t.fields[j]] = [t.fields[j], t.fields[i]]; commit(); },
    "tf-del": (v) => { const t = TYPE(U.typeSel) || S.types[0]; const f = t.fields[+v]; if (S.assets.some((a) => a.type === t.name && a.attrs && a.attrs[f.k] != null)) { f.archived = true; commit(`"${f.l}" הועבר לארכיון — הערכים בפריטים נשמרו`); } else { t.fields.splice(+v, 1); commit(`השדה נמחק`); } },
    "tf-unarch": () => { const t = TYPE(U.typeSel) || S.types[0]; t.fields.forEach((f) => delete f.archived); commit(); },
    "tdoc-del": (v) => { const t = TYPE(U.typeSel) || S.types[0]; t.docs.splice(+v, 1); commit(); },
    "tdoc-add": () => { const t = TYPE(U.typeSel) || S.types[0]; const k = U.f.tdoc || DOC_KINDS[0]; if (!t.docs.includes(k)) t.docs.push(k); commit(); },
    "spec-fill": () => { specLookup(); },
    /* odometer + leasing */
    psel: (v) => { S.me.personal = v; U.pFlow = null; U.odo = null; U.trip = null; commit(); },
    "odo-sample": async (v) => { const veh = S.vehicles.find((x) => x.driver === v && !x.pool); const lr = lastRead(veh.plate); const val = Math.max(veh.km, lr ? lr.km : 0) + 1400 + Math.floor(Math.random() * 900); const d = await drawOdo(val); U.odo = { who: v, step: "reading", preview: d.url }; render(); const r = await readOdo(d.blob, val); U.odo = { who: v, step: "confirm", preview: d.url, km: r.km, ai: r.ai, err: r.err }; delete U.f["odo-km"]; render(); },
    "odo-manual": (v) => { U.odo = { who: v, step: "confirm" }; delete U.f["odo-km"]; render(); },
    "odo-cancel": () => { U.odo = null; render(); },
    "odo-save": (v) => { const veh = S.vehicles.find((x) => x.driver === v && !x.pool); const km = +String(fv("odo-km", U.odo.km || "")).replace(/\D/g, ""); if (!km || km < veh.km) return toast(`הק"מ חייב להיות לפחות ${veh.km.toLocaleString("he-IL")}`, "bad"); saveReading(veh, v, km, U.odo.ai ? "צילום · Claude" : U.odo.preview ? "צילום" : "ידני"); if (U.odo.preview) thumbOf(U.odo.preview).then((t) => { const r = S.kmReads[S.kmReads.length - 1]; if (r) { r.img = t; save(); } }); U.odo = null; delete U.f["odo-km"]; commit(`הדיווח נשמר · תודה`); },
    "odo-remind": (v) => { const veh = VE(v); askOdo(veh); act(`נשלחה לנהג/ת ${en(veh.driver)} בקשה לצלם את לוח המחוונים (${v})`); commit(`נשלחה בקשה בוואטסאפ ל${en(veh.driver)}`); },
    "odo-remind-all": () => { const list = S.vehicles.filter((x) => x.driver && !x.pool && !readThisMonth(x.plate)); list.forEach(askOdo); act(`נשלחו ${list.length} בקשות דיווח ק"מ בבוט`); commit(list.length ? `נשלחו ${list.length} בקשות בוואטסאפ` : "כולם כבר דיווחו החודש"); },
    "go-km": () => go("fleet", null, "km"),
    "go-svc": () => go("fleet", null, "svc"),
    "proto-v": (v) => { U.protoV.i = +v; render(); },
    "brand-nologo": () => { S.brand.logo = null; commit("הלוגו הוסר"); },
    "per-toggle": (v) => { U.perOpen = U.perOpen || {}; const i = v.split(":").pop(); const cur = U.perOpen[v] != null ? U.perOpen[v] : +i === 0; U.perOpen[v] = !cur; U.keepScroll = true; render(); },
    "photo-view": (v) => { const parts = v.split("|"); const i = +parts.pop(); const c = parts; let list = [], title = ""; if (c[0] === "ho") { const h = VE(c[1]).handovers.find((x) => x.id === c[2]); list = h.photos; title = `${h.dir} · ${c[1]} · ${fd(h.at)}${h.time ? " " + h.time : ""} · ${en(h.emp)}`; } else if (c[0] === "tr") { const t = S.trips.find((x) => x.id === c[1]); list = tripPics(t); title = `נסיעה ${t.id} · ${t.plate} · ${en(t.emp)}`; } else if (c[0] === "km") { const r = S.kmReads.filter((x) => x.plate === c[1] && x.img)[+c[2]]; list = [{ img: r.img, side: `${r.km.toLocaleString("he-IL")} ק"מ` }]; title = `דיווח ק"מ · ${c[1]} · ${en(r.emp)}`; } else if (c[0] === "tk") { const t = TK(c[1]); list = t.photos; title = `קריאה ${t.id} · ${t.title}`; } else { const a = S.accidents.find((x) => x.id === c[1]); list = a.photos; title = `תאונה ${a.id} · ${a.plate} · ${fd(a.at)}`; } U.photoView = { list, i, title }; U.modal = "photo"; render(); },
    "photo-nav": (v) => { const pv = U.photoView; pv.i = (pv.i + +v + pv.list.length) % pv.list.length; render(); },
    "ac-sim-photo": () => { U.f.acPhotos = [{ side: "אחור", dmg: true, at: stamp() }, { side: "צד שמאל", dmg: true, at: stamp() }]; render(); },
    "count-go": () => { U.modal = "count:" + fv("cp-loc", "L21"); render(); },
    "open-rent": (v) => go("rentals", v),
    "rent-opt": (v) => { const [id, i, st] = v.split(":"); const r = RC(id); const o = r.options[+i]; o.state = st; if (st === "yes") { r.to = o.until; } act(`${r.property}: אופציה עד ${fd(o.until)} ${st === "yes" ? "מומשה" : "לא ממומשת"}`); audit(`${en(ME())} סימן אופציה ${st === "yes" ? "ממומשת" : "לא ממומשת"} · ${r.id}`); commit(st === "yes" ? `החוזה הוארך עד ${fd(o.until)}` : "נרשם: לא מממשים את האופציה"); },
    "rent-pay": (v) => { const [id, i] = v.split(":"); RC(id).payments[+i].paid = true; commit("התשלום סומן כהתקבל"); },
    "do-rent": (v) => {
      const dir = fv("rn-dir", (U.modal || "").split(":")[1] || "in"); const g = (k) => (U.f["rn-" + k] != null ? String(U.f["rn-" + k]).trim() : null); const r = v ? RC(v) : null;
      const prop = g("prop") ?? (r && r.property); const party = g("party") ?? (r && r.party); if (!prop || !party) return toast("חסר נכס או צד שני", "bad");
      const num = (k, d) => { const x = g(k); return x == null ? d : +x.replace(/[^\d.]/g, "") || 0; };
      const rec = r || { id: "RC-" + String(S.rentals.length + 1).padStart(2, "0"), payments: [], options: [], loc: null, policy: null, deposit: 0 };
      Object.assign(rec, { dir, property: prop, party, contact: g("contact") ?? rec.contact ?? "", area: num("area", rec.area || 0), from: g("from") || rec.from || iso(TODAY), to: g("to") || rec.to || addMonths(iso(TODAY), 24), rent: num("rent", rec.rent || 0), index: g("index") || rec.index || "צמוד למדד המחירים לצרכן" });
      const ou = g("ou"), on = g("on"); if (ou) rec.options = [{ until: ou, notice: on || addMonths(rec.to, -3), state: (rec.options[0] || {}).state || "open" }];
      const ga = num("ga", (rec.guarantee || {}).amount || 0), gu = g("gu") || (rec.guarantee || {}).until; rec.guarantee = ga && gu ? { kind: "ערבות בנקאית", amount: ga, until: gu } : rec.guarantee || null;
      const ti = g("ti"); if (dir === "out" && ti) rec.tenantIns = { until: ti };
      if (dir === "out" && !rec.payments.length) rec.payments = Array.from({ length: 12 }, (_, i) => ({ due: addMonths(rec.from, i), amount: rec.rent, paid: false }));
      if (!r) S.rentals.push(rec); act(`${r ? "עודכן" : "נוסף"} חוזה שכירות ${rec.id} · ${rec.property}`); Object.keys(U.f).filter((k) => k.startsWith("rn-")).forEach((k) => delete U.f[k]); U.modal = null; U.view = "rentals"; U.param = rec.id; commit("החוזה נשמר");
    },
    "scan-open-lease": () => { U.sc = { step: "pick", only: "lease" }; U.modal = "scan"; render(); },
    "lc-start": (v) => { const veh = VE(v); const c = S.contracts.find((x) => x.id === veh.contract); if (!c.wa) { toast(`הגדירו את מספר הוואטסאפ של ${c.vendor} בחוזה (צי רכב ← ניצול ק"מ)`, "bad"); return; } startLeasingChat(v); U.view = "fleet"; U.param = v; commit("הבוט פתח שיחה עם מוקד הליסינג"); },
    "lc-choose": (v) => { const [p, i] = v.split(":"); chooseSlot(p, +i, ME()); },
    "lc-push": (v) => { const [p, k] = v.split(":"); leasingPush(p, k); },
    "do-svcplan": (v) => { const veh = VE(v); if (fv("sp-def", !(veh.plan && veh.plan.items))) delete veh.plan; else { const items = cleanPlan(U.planDraft.items); if (!items || !items.length) return toast("בכל שורה: שם וק\"מ", "bad"); veh.plan = { items }; } veh.svcNotified = 0; afterKm(veh); delete U.f["sp-def"]; U.planDraft = null; U.modal = null; commit("התוכנית נשמרה"); },
    "pl-add": (sc) => { planArr(sc).push({ name: "", km: "", months: "" }); render(); const n = document.getElementById(`pl-${sc}-${planArr(sc).length - 1}-n`); if (n) n.focus(); },
    "pl-del": (k) => { const [sc, i] = k.split("|"); planArr(sc).splice(+i, 1); if (sc === "def") save(); render(); },
    "pl-save-def": () => { const items = cleanPlan(S.maint.items); if (!items || !items.length) return toast("בכל שורה: שם וק\"מ", "bad"); S.maint.items = items; S.vehicles.forEach((v) => { v.svcNotified = 0; afterKm(v); }); commit("ברירת המחדל נשמרה · כל הרכבים חושבו מחדש"); },
    "fine-st": (k) => { const [id, st] = k.split("|"); const f = S.fines.find((x) => x.id === id); f.status = st; act(`דוח ${id}${f.emp ? ` (${en(f.emp)})` : ""}: ${st}`); if (f.emp && (st === "הוסב לעובד" || st === "לניכוי משכר")) pushChat(f.emp, st === "הוסב לעובד" ? `דוח התנועה ${f.no || id} (${f.kind}, ${fd(f.at)}) הוסב על שמך. התשלום והנקודות — אצלך.` : `דוח התנועה ${f.no || id} (${f.kind}, ${fd(f.at)}) שולם ע"י החברה ויקוזז מהשכר: ${f.amount.toLocaleString("he-IL")} ₪.`); commit(`עודכן: ${st}`); },
    "fine-app": (k) => { const [id, ans] = k.split("|"); const f = S.fines.find((x) => x.id === id); const st = (S.botState[f.emp] = S.botState[f.emp] || {}); st.fine = id; const r0 = fineReply(f.emp, ans); const r = Array.isArray(r0) ? r0[0] : r0; if (r) pushChat(f.emp, `ענית באפליקציה: "${ans}"\n${r}`, Array.isArray(r0) ? r0[1] : undefined); f.reply = (f.reply || "") + " (מהאפליקציה)"; commit(r || "עודכן"); },
    "fine-assign": (id) => { const f = S.fines.find((x) => x.id === id); const emp = fv("fa-emp", ""); if (!emp) return toast("בחרו עובד", "bad"); f.emp = emp; f.src = "שיוך ידני"; f.reply = ""; sendFine(f); delete U.f["fa-emp"]; act(`דוח ${id} שויך ידנית ל${en(emp)} ונשלח בבוט`); commit(`נשלח ל${en(emp)} בוואטסאפ`); },
    "do-temp": (orig) => { const pools = S.vehicles.filter((x) => x.pool && !openTrip(x.plate) && !x.tempFor); const r0 = fv("tc-repl", pools[0] ? pools[0].plate : "other"); const repl = r0 === "other" ? (U.f["tc-plate"] || "").trim() : r0; if (!repl) return toast("כתבו את מספר הרכב החלופי", "bad"); startTemp(orig, repl, fv("tc-r", "תאונה"), fv("tc-to", "") || null); ["tc-repl", "tc-plate", "tc-r", "tc-to"].forEach((k) => delete U.f[k]); U.modal = null; commit(`הועבר לרכב החלופי ${repl} · המנויים הועברו`); },
    "temp-end": (id) => { endTemp(id); commit("הרכב חזר · המנויים חזרו"); },
    "do-claim": (pid) => { const plate = fv("cl-veh", ""); const title = (U.f["cl-title"] || "").trim() || (plate ? `נזק לרכב ${plate}` : ""); if (!title) return toast("כתבו במה מדובר", "bad"); const id = "CL-" + String(8 + S.claims.length).padStart(4, "0"); const acc = fv("cl-acc", ""); S.claims.unshift({ id, policy: pid, title: plate && !title.includes(plate) ? `${title} — ${plate}` : title, status: "נפתחה · הודעה לסוכן", opened: fv("cl-date", iso(TODAY)), plate: plate || null, accident: acc || null, amount: +String(U.f["cl-amt"] || "").replace(/\D/g, "") || null }); if (acc) { const a = S.accidents.find((x) => x.id === acc); if (a) a.claim = id; } act(`נפתחה תביעה ${id} בפוליסה ${POL(pid).name}${plate ? ` · רכב ${plate}` : ""} · נשלחה הודעה ל${POL(pid).agent}`); ["cl-veh", "cl-title", "cl-acc", "cl-amt", "cl-date"].forEach((k) => delete U.f[k]); U.modal = null; commit(`התביעה ${id} נפתחה · הסוכן עודכן`); },
    "veh-lic-sample": () => { U.f.vLic = drawPolicyDoc({ insurer: "משרד התחבורה", name: "טויוטה קורולה 2025 · 61-222-33", number: "61-222-33", from: "2026-05-14", to: "2027-05-14", agent: "בעלים: החברה" }, "רישיון רכב"); U.f["v-plate"] = "61-222-33"; U.f["v-model"] = "טויוטה קורולה 2025"; U.f["v-test"] = "2027-05-14"; render(); toast("הפרטים מולאו מהרישיון (הדגמה)"); },
    "acc-claim": (aid) => { const a = S.accidents.find((x) => x.id === aid); const v = VE(a.plate); U.f["cl-veh"] = a.plate; U.f["cl-acc"] = aid; U.f["cl-title"] = `תאונה ${aid}`; U.f["cl-date"] = a.at.slice(0, 10); U.modal = "claimnew:" + (v.policy || "POL-1"); render(); },
    "fine-sample": async () => { const f0 = { plate: "33-221-10", at: "2026-11-19T13:05", amount: 250, points: 0, no: "9-11-500812", authority: "משטרת ישראל", place: "כביש 1, מחלף הראל", kind: "מהירות", received: iso(TODAY) }; const url = drawFineDoc(f0); U.f.atThumb = url; const blob = await (await fetch(url)).blob(); fineFromPhoto(blob); },
    "fine-nag": (id) => { const f = S.fines.find((x) => x.id === id); f.nags = (f.nags || 0) + 1; const pay = /תשלום/.test(f.status); (S.botState[f.emp] = S.botState[f.emp] || {}).fine = f.id;
      if (!pay && f.nags >= 3) { f.status = "לא בוצעה הסבה · לתשלום"; pushChat(f.emp, `עברו 3 ימים והסבה לא בוצעה לדוח ${f.no || f.id} (${f.plate}).\nנא לשלם את הדוח עכשיו 💳\n🔗 ${fineLink(f, "pay")}\nמשאבי אנוש והתפעול עודכנו.`, ["שילמתי ✅"]); act(`🔔 ${en(f.emp)} לא ביצע/ה הסבה לדוח ${f.id} תוך 3 ימים — נשלח קישור לתשלום, התראה לתפעול ולמשאבי אנוש`); return commit("עברו 3 ימים — נשלח קישור לתשלום והתראה לתפעול"); }
      pushChat(f.emp, `⏰ תזכורת (יום ${f.nags}): ${pay ? "עוד לא סימנת ששילמת" : "עוד לא סימנת שביצעת הסבה"} לדוח ${f.no || f.id} (${f.plate}).\n🔗 ${fineLink(f, pay ? "pay" : "transfer")}${!pay ? `\nאם ההסבה לא תבוצע תוך ${3 - f.nags} ימים — יישלח קישור לתשלום ותישלח התראה לתפעול.` : ""}`, [pay ? "שילמתי ✅" : "ביצעתי הסבה ✅"]); act(`תזכורת ${f.nags} על דוח ${f.id} נשלחה ל${en(f.emp)}`); commit("התזכורת נשלחה"); },
    "fine-remind": (id) => { const f = S.fines.find((x) => x.id === id); sendFine(f); act(`תזכורת על דוח ${id} נשלחה ל${en(f.emp)}`); commit("התזכורת נשלחה"); },
    "do-fine": () => { const plate = fv("fn-plate", ""), at = fv("fn-at", ""); const amount = +String(fv("fn-amt", "")).replace(/\D/g, ""); if (!plate || !at || !amount) return toast("רכב, מועד וסכום — חובה", "bad"); const hit = whoHad(plate, at); const id = next("TF"); let doc = null; if (U.f.atThumb) { doc = "DOC-" + (S.docs.length + 100); S.docs.unshift({ id: doc, kind: "דוח תנועה", name: `דוח תנועה ${id} · ${plate}`, date: at.slice(0, 10), expiry: null, refs: [{ t: "veh", id: plate }].concat(hit ? [{ t: "emp", id: hit.emp }] : []), thumb: U.f.atThumb }); } const f = { id, emp: hit ? hit.emp : null, plate, at, kind: fv("fn-kind", "מהירות"), place: (U.f["fn-place"] || "").trim() || "—", no: (U.f["fn-no"] || "").trim(), authority: fv("fn-auth", "משטרת ישראל"), amount, points: +String(fv("fn-pts", "")).replace(/\D/g, "") || 0, received: fv("fn-rec", iso(TODAY)), status: "ממתין לשיוך", src: hit ? hit.src : "", doc }; S.fines.unshift(f); if (hit) { sendFine(f); act(`דוח ${id} על ${plate} שויך ל${en(hit.emp)} (${hit.src}) ונשלח בבוט`); } else act(`דוח ${id} על ${plate} — לא נמצא מי היה ברכב, ממתין לשיוך`); Object.keys(U.f).filter((k) => k.startsWith("fn-") || k === "atThumb" || k === "atName").forEach((k) => delete U.f[k]); U.modal = null; commit(hit ? `נשלח ל${en(hit.emp)} בוואטסאפ עם הדוח` : "נשמר · ממתין לשיוך"); },
    "do-svcappt": (v) => { const veh = VE(v); veh.appt = fv("sa-date", addDays(iso(TODAY), 3)); act(`נקבע תור לטיפול ברכב ${v} ל-${fd(veh.appt)}`); ["sa-date", "sa-gar"].forEach((k) => delete U.f[k]); U.modal = null; commit(`התור נשמר · ${fd(veh.appt)}`); },
    "do-svcdone": (v) => { const veh = VE(v); const km = +String(fv("sd-km", veh.km)).replace(/\D/g, ""); if (!km) return toast("כתבו ק\"מ", "bad"); const at = fv("sd-date", iso(TODAY)); let doc = null; if (U.f.atThumb) { doc = "DOC-" + (S.docs.length + 100); S.docs.unshift({ id: doc, kind: "דוח טיפול", name: `טיפול ${km.toLocaleString("he-IL")} · ${v}`, date: at, expiry: null, refs: [{ t: "veh", id: v }], thumb: U.f.atThumb }); } const x0 = svc(veh); const covers = x0.items.filter((e, i) => fv("sd-c" + i, e === x0 || (e.st !== "ok" && x0.st !== "ok"))).map((e) => e.name); const other = fv("sd-other", false); if (!covers.length && !other) return toast("סמנו מה בוצע", "bad"); S.services.push({ plate: v, at, km, garage: (U.f["sd-gar"] || "").trim() || "—", by: U.mode === "personal" ? S.me.personal : ME(), kind: [...covers, ...(other ? ["תיקון / אחר"] : [])].join(" + "), covers, doc }); veh.km = Math.max(veh.km, km); delete veh.appt; veh.svcNotified = 0; const x = svc(veh); act(`בוצע טיפול ברכב ${v} ב-${km.toLocaleString("he-IL")} ק"מ · הבא: ${x.nextKm.toLocaleString("he-IL")}`); Object.keys(U.f).filter((k) => k.startsWith("sd-") || k === "atThumb" || k === "atName").forEach((k) => delete U.f[k]); U.modal = null; commit(`נשמר · הבא: ${x.name} ב-${x.nextKm.toLocaleString("he-IL")} ק"מ`); },
    "do-accident": (v) => {
      const at = `${fv("ac-date", iso(TODAY))}T${fv("ac-time", hm())}`; const w = whoDrove(v, at); const emp = fv("ac-emp", w.emp); const sum = (U.f["ac-sum"] || "").trim(); const place = (U.f["ac-place"] || "").trim();
      if (!sum) return toast("כתבו סיכום קצר", "bad"); if (!place) return toast("כתבו איפה זה קרה", "bad");
      const by = U.mode === "personal" ? S.me.personal : ME(); const veh = VE(v);
      if (!S.seq.TA) S.seq.TA = 9; const a = { id: next("TA"), photos: U.f.acPhotos || [], plate: v, emp, at, place, summary: sum, fault: fv("ac-fault", "לא ידוע"), third: !!U.f["ac-third"], police: !!U.f["ac-police"], injuries: !!U.f["ac-inj"], claim: null, ticket: null, by, source: U.mode === "personal" ? "דיווח עובד" : "קונסולה" };
      if (U.f["ac-claim"]) { const id = "CL-" + String(S.claims.length + 8).padStart(4, "0"); S.claims.unshift({ id, policy: veh.policy, title: `תאונה ${fd(at)} — ${v}`, status: "נפתחה", opened: at.slice(0, 10) }); a.claim = id; }
      if (fv("ac-fix", true)) { const t = createTicket({ title: `תיקון נזק תאונה — רכב ${v}`, cat: "אחר", loc: "L1", by, source: `תאונה ${a.id}`, team: "תפעול" }); a.ticket = t.id; }
      S.accidents.unshift(a); act(`תאונה ${a.id} דווחה ברכב ${v}${emp ? ` · נהג/ת: ${en(emp)}` : ""}`); audit(`${en(by)} רשם תאונה ${a.id} ברכב ${v}`);
      Object.keys(U.f).filter((k) => k.startsWith("ac-")).forEach((k) => delete U.f[k]); delete U.f.acPhotos; U.modal = null;
      commit(`התאונה נשמרה בתיק הרכב${a.claim ? ` · נפתחה תביעה ${a.claim}` : ""}${a.ticket ? ` · נפתחה ${a.ticket}` : ""}`);
    },
    "p-accident": () => { const me = S.me.personal; const t = myTrip(me); const v = t ? VE(t.plate) : S.vehicles.find((x) => x.driver === me); if (!v) return toast("אין לך רכב פעיל", "bad"); ["ac-date", "ac-time", "ac-emp"].forEach((k) => delete U.f[k]); U.f["ac-emp"] = me; U.modal = "accident:" + v.plate; render(); },
    "c-pool": (v) => { const c = S.contracts[+v]; c.pooled = !c.pooled; commit(); },
    "do-kmbank": (v) => { const c = S.contracts.find((x) => x.id === v); const need = Math.ceil(contractCalc(c).excess / 1000) * 1000 || 5000; const km = +String(fv("kb-km", need)).replace(/\D/g, ""); if (!km) return toast("כתבו כמה ק\"מ", "bad"); c.banks.push({ km, at: iso(TODAY), cost: +fv("kb-cost", Math.round(need * c.rate * 0.7)) || 0 }); const t = createTicket({ title: `להזמין בנק ${km.toLocaleString("he-IL")} ק"מ מ${c.vendor}`, cat: "אחר", loc: "L1", by: ME(), source: "קונסולה", team: "תפעול" }); audit(`${en(ME())} הוסיף בנק ${km} ק"מ לחוזה ${c.name}`); U.modal = null; ["kb-km", "kb-cost"].forEach((k) => delete U.f[k]); commit(`הבנק נוסף לחישוב · נפתחה ${t.id} לשליחת ההזמנה`); },
    "trip-odo-sample": async () => { const T = U.trip; const t = myTrip(T.who); const val = T.step === "confirm" ? VE(T.plate).km + Math.floor(Math.random() * 3) : t.start.km + 25 + Math.floor(Math.random() * 90); const d = await drawOdo(val); tripOdoRead(d.blob, d.url, val); },
    "trip-odo-reset": () => { const T = U.trip; delete U.f[odoKey(T)]; T.odoPreview = null; T.odoNote = null; T.odoThumb = null; T.manual = false; render(); },
    "trip-odo-manual": () => { U.trip.manual = true; render(); },
    "do-accedit": (v) => { const a = S.accidents.find((x) => x.id === v); const place = (fv("ae-place", "") || "").trim(); if (!place) return toast("כתבו איפה זה קרה", "bad"); a.place = place; a.summary = (fv("ae-sum", a.summary) || "").trim() || a.summary; a.fault = fv("ae-fault", a.fault); a.third = !!fv("ae-third", a.third); a.police = !!fv("ae-police", a.police); a.completed = true; Object.keys(U.f).filter((k) => k.startsWith("ae-")).forEach((k) => delete U.f[k]); act(`${a.id} הושלם · ${a.plate}`); U.modal = null; commit("הפרטים נשמרו בתיק הרכב"); },
    "gal-f": (v) => { U.galF = v; render(); },
    /* document scan */
    "scan-open": () => { U.sc = { step: "pick" }; U.modal = "scan"; render(); },
    "sc-sample": async (v) => { const d = await drawSample(v); U.sc = { step: "reading", src: "sample", sampleId: v, blob: d.blob, preview: d.url }; runScan(); },
    "sc-stop": () => { if (scanCtl) scanCtl.abort(); },
    "sc-again": () => { U.sc = { step: "pick" }; Object.keys(U.f).filter((k) => k.startsWith("sc-")).forEach((k) => delete U.f[k]); render(); },
    "sc-inc": (v) => { const l = U.sc.review.invoice.lines[+v]; l.include = !l.include; render(); },
    "sc-save": () => { saveScan(); },
    "do-attach": async (v) => { delete U.f.atAuto; const [t, id] = v.split(":"); S.docs.unshift({ id: "DOC-" + (S.docs.length + 100), kind: U.f["at-kind"] || "חשבונית", name: `${U.f["at-kind"] || "חשבונית"} · ${U.f.atName || id}`, date: iso(TODAY), expiry: U.f["at-exp"] || null, refs: [{ t, id }], thumb: U.f.atThumb || null }); ["at-kind", "at-exp", "atThumb", "atName"].forEach((k) => delete U.f[k]); U.modal = null; commit("המסמך צורף לתיק"); },
    /* pool vehicle trips */
    "trip-start": (v) => { if (myTrip(v)) return toast(`כבר פתוחה לך נסיעה`, "bad"); U.trip = { who: v, step: "pick" }; U.keepScroll = true; render(); },
    "trip-start-plate": (v) => { const [who, plate] = v.split("|"); U.fTab = "veh"; U.fFlow = null; U.scanned = null; if (myTrip(who)) return toast(`כבר פתוחה לך נסיעה`, "bad"); U.trip = { who, step: "pick" }; A["trip-pick"](plate); },
    "trip-pick": (v) => { const veh = VE(v); if (openTrip(v)) return toast(`הרכב בשימוש`, "bad"); U.trip.plate = v; U.trip.step = "locating"; delete U.f["tr-km"]; render(); setTimeout(() => { if (!U.trip) return; U.trip.pos = fakeFix(veh.lastPos.place); U.trip.step = "confirm"; render(); }, 900); },
    "trip-go": () => { const T = U.trip; const veh = VE(T.plate); if (!U.f["tr-km"]) return toast("צלמו את לוח המחוונים", "bad"); const km = +String(U.f["tr-km"]).replace(/\D/g, ""); if (km < veh.km) return toast(`ק"מ לא יכול להיות נמוך מ-${veh.km.toLocaleString("he-IL")}`, "bad"); const t = startTrip(T.plate, T.who, T.pos, km); if (T.odoThumb) t.start.odo = T.odoThumb; saveReading(VE(T.plate), T.who, km, `כניסה לנסיעה ${t.id}`, null, true); U.trip = null; delete U.f["tr-km"]; commit(`נסיעה ${t.id} נפתחה · ${T.plate} רשום עליך`); },
    "trip-end": (v) => { const t = myTrip(v); U.trip = { who: v, step: "endlocating" }; delete U.f["tr-km2"]; render(); setTimeout(() => { if (!U.trip) return; const guess = t.plate === "81-777-12" ? "G3" : t.start.place; U.trip.pos = fakeFix(guess); U.trip.step = "end"; render(); }, 900); },
    "trip-finish": () => { const T = U.trip; const t = myTrip(T.who); if (!U.f["tr-km2"]) return toast("צלמו את לוח המחוונים", "bad"); const km = +String(U.f["tr-km2"]).replace(/\D/g, ""); if (!km || km < t.start.km) return toast(`ק"מ בסיום חייב להיות לפחות ${t.start.km.toLocaleString("he-IL")}`, "bad"); endTrip(t, T.pos, km); if (T.odoThumb) t.end.odo = T.odoThumb; saveReading(VE(t.plate), t.emp, km, `סיום נסיעה ${t.id}`, null, true); U.trip = null; delete U.f["tr-km2"]; commit(`הנסיעה נסגרה · ${km - t.start.km} ק"מ · הרכב פנוי`); },
    "trip-cancel": () => { U.trip = null; render(); },
    "go-trips": () => go("fleet", null, "trips"),
    "do-tripclose": (v) => { const t = S.trips.find((x) => x.id === v); const km = +String(U.f["tc-km"] || t.start.km).replace(/\D/g, ""); endTrip(t, { ...fakeFix(U.f["tc-place"] || t.start.place) }, Math.max(km, t.start.km), ME()); U.modal = null; commit(`הנסיעה נסגרה ידנית · הרכב שוחרר`); },
    /* phone: personal */
    ptab: (v) => { U.pTab = v; U.pFlow = null; render(); },
    punch: () => { const me = S.me.personal; if (U.punching) return; U.punching = true; render(); setTimeout(() => { U.punching = false; const ok = !U.f.denyGeo; if (!ok) { render(); return toast("אין מיקום — החתמה מהטלפון דורשת מיקום. אפשרו מיקום ונסו שוב.", "bad"); } const day = ((S.att[me] = S.att[me] || {})[iso(TODAY)] = S.att[me][iso(TODAY)] || []); const inNow = !(day.length && day[day.length - 1].d === "in"); day.push({ t: hm(), d: inNow ? "in" : "out", src: "טלפון · משרד ראשי (±12 מ')", geo: { lat: 31.74701, lng: 34.98859, acc: 12 } }); act(`${en(me)} ${inNow ? "נכנס/ה" : "יצא/ה"} ${hm()} (טלפון · מיקום נבדק)`); commit(inNow ? `כניסה נרשמה ${hm()} · מיקום נשמר` : `יציאה נרשמה ${hm()} · מיקום נשמר`); }, 700); },
    "p-nt": () => { U.pFlow = "nt"; U.nt = { cat: "", photo: false }; delete U.f["nt-text"]; delete U.f["nt-loc"]; render(); },
    "nt-cat": (v) => { U.nt.cat = v; render(); }, "nt-photo": () => { U.nt.photo = !U.nt.photo; render(); },
    "nt-send": () => { const me = S.me.personal; const txt = (U.f["nt-text"] || "").trim() || U.nt.cat; const loc = U.f["nt-loc"] || S.lastLoc[me]; const t = createTicket({ title: txt, cat: U.nt.cat, loc, by: me, source: `אפליקציה` }); if (U.nt.photo) t.photos.push(U.nt.photoImg ? { img: U.nt.photoImg, side: "תמונה מהאפליקציה" } : { kind: "pic", side: "תמונה מהאפליקציה" }); S.lastLoc[me] = loc; U.nt.done = t.id; commit(); },
    "p-back": () => { U.pFlow = null; U.pTab = "home"; render(); },
    "p-tk": (v) => { U.pFlow = "tk"; U.pTicket = v; render(); },
    survey: (v) => { const [id, s] = v.split(":"); const t = TK(id); t.survey = s; t.events.push({ at: stamp(), text: `סקר: ${s === "up" ? "👍" : "👎"}` }); commit(`תודה על המשוב`); },
    "p-equip": () => { S.myRequests.unshift({ id: "EQ-" + (100 + S.myRequests.length), text: `ציוד: מסך נוסף`, status: `ממתין` }); const t = createTicket({ title: `בקשת ציוד: מסך נוסף`, cat: "IT", loc: S.lastLoc[S.me.personal], by: S.me.personal, source: `אפליקציה` }); commit(`הבקשה נשלחה · ${t.id}`); },
    "do-leave": () => { const me = S.me.personal; const from = fv("lv-from", "2026-12-28"), to = fv("lv-to", "2026-12-29"); if (to < from) return toast("תאריך הסיום לפני תאריך ההתחלה", "bad"); if (S.leaves.some((l) => l.emp === me && l.status !== "נדחה" && l.kind !== "תיקון נוכחות" && l.from <= to && l.to >= from)) return toast("יש כבר בקשה לימים האלה", "bad"); const l = { id: next("LV"), emp: me, kind: fv("lv-type", "חופשה"), from, to, reason: (U.f["lv-r"] || "").trim(), status: "ממתין למנהל", at: stamp() }; S.leaves.unshift(l); leaveToManager(l); act(`${en(me)} ביקש/ה ${leaveText(l)} · נשלח ל${en(l.mgr)} בוואטסאפ`); ["lv-from", "lv-to", "lv-type", "lv-r"].forEach((k) => delete U.f[k]); U.modal = null; commit(`נשלח ל${en(l.mgr)} בוואטסאפ`); },
    "do-fixpunch": () => { const me = S.me.personal; const l = { id: next("LV"), emp: me, kind: "תיקון נוכחות", day: fv("fp-day", U.fixDay || addDays(iso(TODAY), -1)), dir: fv("fp-dir", "out"), t: fv("fp-t", "17:15"), reason: (U.f["fp-r"] || "שכחתי להחתים").trim(), status: "ממתין למנהל", at: stamp() }; l.from = l.to = l.day; S.leaves.unshift(l); leaveToManager(l); act(`${en(me)} ביקש/ה ${leaveText(l)}`); ["fp-day", "fp-dir", "fp-t", "fp-r"].forEach((k) => delete U.f[k]); U.fixDay = null; U.modal = null; commit(`נשלח ל${en(l.mgr)} בוואטסאפ`); },
    "att-ok": (me) => { (S.attOk = S.attOk || {})[me] = stamp(); act(`${en(me)} אישר/ה את דוח הנוכחות של נובמבר`); commit("הדוח אושר · מופיע אצל השכר"); },
    "al-ack": (id) => { alAck(S.alarm.log.find((x) => x.id === id), ME(), "קונסולה", false); commit("נרשם: מטפל/ת · השאר קיבלו עדכון"); },
    "al-false": (id) => { alAck(S.alarm.log.find((x) => x.id === id), ME(), "קונסולה", true); commit("סומן אזעקת שווא"); },
    "al-esc": (id) => { const ev = S.alarm.log.find((x) => x.id === id); const to = alNotify("alarm", `🚨 *הסלמה* · אף אחד לא אישר תוך ${S.alarm.rules.alarm.after} דק'\n${AL_CODES[ev.code][0]} · ${S.alarm.parts.find((p) => p.id === ev.part).name} (${ev.id})`, ev, 2); act(`${ev.id}: אין מענה ${S.alarm.rules.alarm.after} דק' · הוסלם ל${to.map(en).join(", ")}`); commit("הוסלם לרמה 2"); },
    "al-sim": (v) => { const [part, zone, code] = v.split("|"); const ev = alTrigger(code || "1130", +part, zone); commit(`${AL_CODES[ev.code][0]} · ההתראות נשלחו בוואטסאפ`); },
    "al-f": (v) => { U.alF = v; render(); },
    "al-rm": (k) => { const before = JSON.stringify(S); const [r, lv, u] = k.split("|"); const a = S.alarm.rules[r][lv]; a.splice(a.indexOf(u), 1); act(`התראות אזעקה: ${en(u)} הוסר/ה מ"${AL_RULES.find((x) => x[0] === r)[1]}"`); commitUndo(`${en(u)} הוסר/ה מההתראות`, before); },
    "al-ch": (k) => { const [r, c] = k.split("|"); const a = S.alarm.rules[r].ch; if (a.includes(c)) { if (a.length === 1) return toast("צריך לפחות ערוץ אחד", "bad"); a.splice(a.indexOf(c), 1); } else a.push(c); commit(); },
    "al-vrm": (u) => { if (S.alarm.viewers.length === 1) return toast("צריך לפחות צופה אחד", "bad"); S.alarm.viewers.splice(S.alarm.viewers.indexOf(u), 1); act(`${en(u)} הוסר/ה מצופי האזעקה`); commit(); },
    "al-admins": (k) => { S.alarm.rules[k].admins = !S.alarm.rules[k].admins; commit(); },
    "al-remote": () => toast("דריכה מרחוק לא זמינה בפרוטוקול הנוכחי", "bad"),
    "hr-per": (v) => { U.hrPer = v; render(); }, "hr-f": (v) => { U.hrF = v; render(); },
    "pay-f": (v) => { U.payF = v; render(); }, "pay-sel": (v) => { U.payEmp = v; render(); },
    "pay-open": (e) => { U.payEmp = e; U.modal = null; go("attendance", null, "payroll"); U.payEmp = e; render(); },
    "pay-padd": (k) => { const [emp, d, dir] = k.split("|"); const day = ((S.att[emp] = S.att[emp] || {})[d] = S.att[emp][d] || []); day.push({ t: dir === "in" ? "08:00" : "17:00", d: dir, src: `שכר · ${en(ME())}` }); day.sort((a, b) => tmin(a.t) - tmin(b.t)); act(`שכר: נוספה ${dir === "in" ? "כניסה" : "יציאה"} ל${en(emp)} ב-${fd(d)}`); commit(); },
    "pay-pdel": (k) => { const before = JSON.stringify(S); const [emp, d, i] = k.split("|"); const p = S.att[emp][d].splice(+i, 1)[0]; act(`שכר: נמחקה ${p.d === "in" ? "כניסה" : "יציאה"} ${p.t} של ${en(emp)} ב-${fd(d)}`); commitUndo("ההחתמה נמחקה", before); },
    "pay-send": (emp) => { const r = rep(emp); r.st = "נשלח לעובד"; r.sentAt = stamp(); act(`טיוטת נוכחות ${PM.label} נשלחה ל${en(emp)} במייל`); U.modal = "paymail:" + emp; commit("נשלח במייל לעובד"); },
    "pay-send-all": () => { const l = tracked().filter((e) => rep(e.id).st === "טיוטה"); l.forEach((e) => { const r = rep(e.id); r.st = "נשלח לעובד"; r.sentAt = stamp(); }); act(`טיוטות נוכחות ${PM.label} נשלחו במייל ל-${l.length} עובדים`); commit(`נשלחו ${l.length} מיילים · כל עובד מקבל קישור לדוח שלו`); },
    "pay-asemp": (emp) => { S.me.personal = emp; U.pFlow = "attrev"; U.revEdit = null; U.modal = null; setMode("personal"); },
    "pay-pok": (k) => { const [emp, id] = k.split("|"); const p = rep(emp).props.find((x) => x.id === id); p.st = "ok"; if (p.kind === "punch") { const day = ((S.att[emp] = S.att[emp] || {})[p.d] = S.att[emp][p.d] || []); const ex = day.filter((y) => y.d === p.dir); if (ex.length === 1) { ex[0].t = p.t; ex[0].src = `תיקון עובד ${id} · אושר בשכר`; } else day.push({ t: p.t, d: p.dir, src: `תיקון עובד ${id} · אושר בשכר` }); day.sort((a, b) => tmin(a.t) - tmin(b.t)); } else { (S.dayType[emp] = S.dayType[emp] || {})[p.d] = p.type; } act(`שכר אישר תיקון של ${en(emp)}: ${fd(p.d)}`); commit("התיקון אושר ונכנס"); },
    "pay-pno": (k) => { const [emp, id] = k.split("|"); const p = rep(emp).props.find((x) => x.id === id); p.st = "no"; pushChat(emp, `חשבות השכר לא אישרה את התיקון שביקשת ל-${fd(p.d)}. אפשר לפנות אליה ישירות.`); commit("התיקון נדחה · העובד קיבל הודעה"); },
    "pay-ok": (emp) => { const r = rep(emp); r.st = "אושר"; r.okAt = stamp(); r.okBy = ME(); act(`דוח נוכחות ${PM.label} של ${en(emp)} אושר בשכר`); commit(`אושר · ${tracked().filter((e) => rep(e.id).st !== "אושר").length} עוד לא אושרו`); },
    "pay-unok": (emp) => { const r = rep(emp); r.st = r.empAt ? "העובד אישר" : "נשלח לעובד"; delete r.okAt; act(`אישור הדוח של ${en(emp)} בוטל`); commit("האישור בוטל"); },
    "rev-edit": (d) => { U.revEdit = d || null; ["rv-what", "rv-t", "rv-type", "rv-n"].forEach((k) => delete U.f[k]); render(); },
    "rev-add": (d) => { const me = S.me.personal; const r = rep(me); const what = fv("rv-what", "out"); r.props.push(what === "day" ? { id: "P" + Date.now(), d, kind: "day", type: fv("rv-type", "חופשה"), note: (U.f["rv-n"] || "").trim(), st: "draft" } : { id: "P" + Date.now(), d, kind: "punch", dir: what, t: fv("rv-t", "17:00"), note: (U.f["rv-n"] || "").trim(), st: "draft" }); U.revEdit = null; commit("נוסף לתיקונים · עוד לא נשלח"); },
    "rev-send": (me) => { const r = rep(me); const n = r.props.filter((p) => p.st === "draft").length; r.props.forEach((p) => { if (p.st === "draft") p.st = "pending"; }); r.st = "העובד ביקש תיקונים"; r.empAt = stamp(); act(`${en(me)} שלח/ה ${n} תיקונים לדוח ${PM.label}`); commit("נשלח לחשבות השכר"); },
    "rev-ok": (me) => { const r = rep(me); r.st = "העובד אישר"; r.empAt = stamp(); act(`${en(me)} אישר/ה את דוח ${PM.label}`); commit("תודה! הדוח אושר ונשלח לשכר"); },
    "rs-add": () => { S.reportSubs.push({ id: "RS" + Date.now(), name: "דוח חדש", freq: "שבועי", day: "א'", time: "08:00", to: "hr@company.example", fmt: "סיכום במייל + Excel" }); commit(); },
    "rs-del": (i) => { const before = JSON.stringify(S); S.reportSubs.splice(+i, 1); commitUndo("הדוח הוסר", before); },
    "rs-send": (i) => { const r = S.reportSubs[+i]; act(`דוח "${r.name}" נשלח עכשיו ל-${r.to}`); commit(`נשלח ל-${r.to}`); },
    "michpal-dl2": () => { const rows = michpalRows2(); const csv = "\ufeff" + ["תאריך,שעה,קוד פעולה,זיהוי כרטיס,אירוע,אירוע חלקי", ...rows.map((r) => r.join(","))].join("\r\n"); try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "michpal-2026-11.csv"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { /* n/a */ } S.payroll.exportedAt = stamp(); const it = S.integrations.find((x) => x.id === "michpal"); if (it) it.last = stamp(); act(`ייצוא ${PM.label} למיכפל · ${rows.length} שורות`); U.modal = null; commit(`יוצא למיכפל · ${rows.length} שורות`); },
    noop: () => {},
    "do-empnew": () => { const n = (U.f["en-name"] || "").trim(); const tz = (U.f["en-tz"] || "").replace(/\D/g, ""); if (!n) return toast("כתבו שם", "bad"); if (tz.length !== 9) return toast("ת\"ז — 9 ספרות", "bad"); if (S.employees.some((x) => x.tz === tz)) return toast("עובד עם ת\"ז זו כבר קיים", "bad"); const id = "e" + (S.employees.length + 1 + Math.floor(Math.random() * 900)); const start = fv("en-start", addDays(iso(TODAY), 7)); S.employees.push({ id, name: n, tz, phone: (U.f["en-ph"] || "").trim() || "—", dept: (U.f["en-dept"] || "").trim() || "—", title: fv("en-title", "עובד/ת משרד"), manager: fv("en-mgr", "") || null, status: start > iso(TODAY) ? "onboarding" : "active", start, code: "EMP-" + (2000 + S.employees.length) }); if (start > iso(TODAY)) S.cases.onboarding.push(id); act(`עובד/ת חדש/ה: ${n} · מתחיל/ה ${fd(start)}`); Object.keys(U.f).filter((k) => k.startsWith("en-")).forEach((k) => delete U.f[k]); U.onbq = null; U.modal = "onbq:" + id; commit(`${n} נוסף/ה · שאלון קליטה`); },
    "onb-step": (v) => { U.onbq.step = +v; render(); },
    "onb-set": (k) => { const [f, v] = k.split("|"); U.onbq[f] = v; render(); },
    "onb-tog": (f) => { U.onbq[f] = !U.onbq[f]; render(); },
    "onb-eq": (x) => { const a = U.onbq.equip; U.onbq.equip = a.includes(x) ? a.filter((y) => y !== x) : [...a, x]; render(); },
    "onb-ex": (x) => { const a = U.onbq.extra; U.onbq.extra = a.includes(x) ? a.filter((y) => y !== x) : [...a, x]; render(); },
    "onb-send": (emp) => { const q = U.onbq; const e = E(emp); const pk = S.packages.find((p) => p.id === q.pkg); const start = e.start ? (typeof e.start === "string" ? e.start : iso(e.start)) : iso(TODAY); const lines = [...pk.lines, ...q.extra.map((a) => [a, APP(a).modules[0], "כתיבה"])]; const r = newRequest({ emp, type: "חדשה", by: S.me.console, start, reason: `קליטה · ${e.title}`, lines, skipManager: true }); e.workspace = q.work === "office" ? { kind: "משרד", loc: q.room, seat: q.seat } : { kind: "שטח", site: q.site, seat: q.siteSeat }; S.onb[emp] = { ...q, req: r.id, at: stamp() }; if (q.work === "office" && q.seat && q.seatId) { const sp = S.seats.find((x) => x.id === q.seatId); if (sp && !sp.emp) sp.hold = { emp, note: "קליטה", until: start, by: ME() }; }
      q.equip.forEach((x) => createTicket({ title: `קליטה · ${x} ל${e.name} עד ${fd(start)}`, cat: /מחשב|מסך|טלפון|אוזניות/.test(x) ? "IT" : "ריהוט", loc: q.work === "office" ? q.room : "L22", by: S.me.console, source: "קליטה" }));
      if (q.seat || q.siteSeat) createTicket({ title: `קליטה · עמדת ישיבה ל${e.name} · ${q.work === "office" ? locPath(q.room) : PL(q.site).name}`, cat: "ריהוט", loc: q.work === "office" ? q.room : "L22", by: S.me.console, source: "קליטה" });
      if (q.car === "lease") { const model = q.model || S.carCatalog[0].model; const color = q.color || S.carCatalog.find((c) => c.model === model).colors[0]; const l = { id: "LR-00" + (13 + S.leases.length), emp, tier: "רמה 2", stage: 0, quotes: [], chosen: null, model, color, km: 20000, notes: "מקליטה" }; S.leases.push(l); askQuotes(l); }
      act(`שאלון קליטה של ${e.name} נשלח · ${r.id} לאישור ${en(S.itManager)} · ${q.equip.length} פריטי ציוד${q.car === "lease" ? " · בקשת רכב לסוכנים" : ""}`); U.onbq = null; U.modal = null; commit(`נשלח · ${en(S.itManager)} יאשר את ההרשאות בוואטסאפ`); },
    "team-nudge": (id) => { const g = gapsOf(id, addDays(iso(TODAY), -14)); pushChat(id, `שלום ${en(id).split(" ")[0]}, חסרות לך החתמות: ${g.slice(0, 3).map((x) => `${fd(x.d)} (${x.kind})`).join(", ")}.\nאפשר לתקן באפליקציה ← נוכחות ← בקשת תיקון.`, ["תיקון החתמה"]); act(`${en(S.me.personal)} שלח/ה תזכורת החתמה ל${en(id)}`); commit(`נשלחה תזכורת בוואטסאפ ל${en(id)}`); },
    "mr-on": (id) => { S.mailRep[id].on = !S.mailRep[id].on; commit(); },
    "mr-role": (v) => { const [id, k] = v.split("|"); const r = S.mailRep[id]; r.roles = r.roles.includes(k) ? r.roles.filter((x) => x !== k) : [...r.roles, k]; commit(); },
    "mr-who": (v) => { U.f.mrWho = v; render(); },
    "mr-send": (id) => { const sn = repRecipients(id).filter((x) => x.rows.length); act(`דוח "${MREP[id].name}" נשלח ל-${sn.length} נמענים · ${sn.map((x) => en(x.who)).join(", ")}`); commit(`נשלחו ${sn.length} מיילים — כל מנהל קיבל רק את העובדים שלו`); },
    "onb-activate": (id) => { activate(id, "auto"); commit(`${en(id)} פעיל/ה — כניסה, הרשאות, ציוד ועמדה נפתחו`); },
    "offq-mode": (k) => { U.offq.mode = k; render(); },
    "offq-go": (x) => { const q = U.offq; const e = E(x); if (q.mode === "partial" && q.lines.some((l) => l.keep && !String(l.why).trim())) return toast("לכל חריג — סיבה", "bad"); const keeps = q.mode === "partial" ? q.lines.filter((l) => l.keep) : []; const cut = q.lines.filter((l) => !keeps.includes(l));
      e.status = "leaving"; e.end = q.last; if (!S.cases.leaving.includes(x)) S.cases.leaving.push(x); S.offChecks[x] = { forms: false };
      if (cut.length) { const r = newRequest({ emp: x, type: `ניתוק`, by: ME(), start: e.end, reason: `סיום העסקה ${fd(e.end)}`, silent: true, lines: cut.map((l) => [l.app, l.mod, l.level]) }); r.stage = "exec"; r.approvals = { manager: { by: e.manager || ME(), at: stamp(), via: `אוטומטי (עזיבה)` }, owner: { by: S.itManager, at: stamp(), via: `אוטומטי (עזיבה)` } }; }
      keeps.forEach((l) => S.accessKeeps.push({ id: "K" + (S.accessKeeps.length + 1), emp: x, app: l.app, mod: l.mod, level: l.level, until: l.until, why: String(l.why).trim(), done: false }));
      const sp = S.seats.find((st) => st.emp === x); if (sp) sp.release = e.end;
      act(`נפתח תהליך עזיבה ל${e.name} · ${cut.length} הרשאות ננעלות ב-${fd(e.end)}${keeps.length ? ` · ${keeps.length} חריגים עד תאריך` : ""}`); U.offq = null; U.modal = null; U.view = "lifecycle"; U.param = null; commit(`נפתח תיק עזיבה ל${e.name}${keeps.length ? ` · ${keeps.length} חריגים בלוח התוקפים` : ""}`); },
    "seat-give": (id) => { const emp = U.f["se-emp"]; if (!emp) return toast("בחרו עובד", "bad"); const st = S.seats.find((x) => x.id === id); st.emp = emp; st.hold = null; act(`${en(emp)} שובץ/ה לעמדה ${st.n} ב${locShort(st.room)}`); U.modal = null; U.f["se-emp"] = ""; commit("שובץ"); },
    "seat-hold": (id) => { const st = S.seats.find((x) => x.id === id); const note = (U.f["se-note"] || "").trim(); if (!note) return toast("כתבו למה שומרים", "bad"); st.hold = { note, until: U.f["se-until"] || addDays(iso(TODAY), 30), by: ME() }; U.modal = null; U.f["se-note"] = ""; commit("העמדה שמורה"); },
    "seat-free": (id) => { const st = S.seats.find((x) => x.id === id); const before = JSON.stringify(S); st.emp = null; st.hold = null; delete st.release; U.modal = null; commitUndo(`עמדה ${st.n} שוחררה`, before); },
    "ns-ask": (v) => { const [m, loc] = v.split("|"); const by = {}; notScanned(+m, loc).filter((a) => a.holder).forEach((a) => (by[a.holder] = by[a.holder] || []).push(a)); Object.keys(by).forEach((h) => pushChat(h, `📷 בקשה קטנה: סרקו את המדבקה של ${by[h].map((a) => `${a.name} (${a.id})`).join(", ")}.\nמספיק לצלם את ה-QR כאן.`, ["צילום QR"])); act(`נשלחה בקשת סריקה ל-${Object.keys(by).length} מחזיקים`); commit(`נשלח בוואטסאפ ל-${Object.keys(by).length} מחזיקים`); },
    "ns-xls": () => toast("הקובץ ירד (הדמיה)"),
    "vault-test": () => { U.f.testingAll = true; render(); setTimeout(() => { S.integrations.filter((i) => i.vault).forEach((i) => { const sc = i.fields.find((f) => f.k === "pass"); i.state = sc && sc.set ? "ok" : "off"; i.log.unshift([stamp(), "יוצא", "בדיקת חיבור", i.state === "ok" ? 200 : 401]); }); U.f.testingAll = false; const bad = S.integrations.filter((i) => i.vault && i.state !== "ok"); commit(bad.length ? `${bad.length} ספקים בלי פרטי חברה: ${bad.map((i) => i.name).join(", ")}` : "כל הספקים מחוברים"); }, 700); },
    "lp-print": (v) => { printLabels(v.split(","), fv("lp-dev", S.printer.pcDev)); setTimeout(() => { if (!U.printing) { U.modal = null; render(); } }, 950); },
    "lp-test": (dv) => { printLabels([S.assets[0].id], dv); },
    "lp-auto": () => { S.printer.auto = !S.printer.auto; commit(S.printer.auto ? "הדפסה אוטומטית בקליטה — פעיל" : "הדפסה אוטומטית — כבוי"); },
    "lp-again": (id) => { const dv = myDev(S.me.field) || PDEV(S.printer.pcDev); printLabels([id], dv.id); },
    "lp-pair": (emp) => { const fr = S.printer.devices.find((x) => !x.emp && x.kind === "bt") || S.printer.devices.find((x) => x.kind === "bt"); fr.emp = emp; act(`${fr.name} חוברה בבלוטות' לטלפון של ${en(emp)}`); commit(`${fr.name} מחוברת`); },
    "f-intake": () => { U.fFlow = "intake"; U.fiDone = null; ["fi-name"].forEach((k) => delete U.f[k]); U.f.nPhoto = null; render(); },
    "p-done-intake": () => { U.fFlow = null; U.fiDone = null; render(); },
    "f-intake-save": () => { const me = S.me.field; const name = (U.f["fi-name"] || "").trim(); if (!name) return toast("כתבו שם לפריט", "bad"); const tn = fv("fi-type", S.types[0].name); const type = TYPE(tn); const id = nextCode(tn); S.assets.unshift({ id, name, type: tn, status: "stock", holder: null, loc: fv("fi-loc", "L21"), serial: "—", supplier: "—", bought: iso(TODAY), price: 0, warranty: null, loanable: type.caps.includes("loan"), attrs: {}, seen: iso(TODAY), ...(U.f.nPhoto ? { photo: U.f.nPhoto } : {}) }); S.moves.push({ asset: id, at: iso(TODAY), text: `נקלט מהאפליקציה ע"י ${en(me)}` }); act(`${en(me)} קלט/ה מהטלפון: ${name} (${id})`); U.fiDone = id; U.f.nPhoto = null; delete U.f["fi-name"]; save(); const dv = myDev(me); if (dv) printLabels([id], dv.id); else render(); },
    "p-layer": (v) => { U.pLayer = v; U.acSel = null; render(); },
    "plan-edit": () => { U.planEdit = !U.planEdit; U.drawRect = null; render(); },
    "zone-cancel": () => { U.drawRect = null; U.modal = null; render(); },
    "zone-add": () => { const n = (U.f["zn-name"] || "").trim(); if (!n) return toast("כתבו שם", "bad"); const r = U.drawRect; S.zones.push({ id: "z" + Date.now(), name: n, floor: U.floor, x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.w.toFixed(1), h: +r.h.toFixed(1), on: false, ch: [], mode: "" }); U.drawRect = null; delete U.f["zn-name"]; U.modal = null; act(`נוסף אזור "${n}" בשרטוט קומה ${U.floor}`); commit(`האזור "${n}" נוסף · שייכו לו יציאות`); },
    "ac-sel": (v) => { U.acSel = U.acSel === v ? null : v; render(); },
    "ac-toggle": (v) => { const who = U.mode === "personal" ? S.me.personal : ME(); if (!canCtl(who)) return toast("רק ההנהלה ומי שהוגדר שולטים במיזוג", "bad"); const a = S.acs.find((x) => x.id === v); a.on = !a.on; S.switchLog.unshift({ at: stamp(), text: `${en(who)} ${a.on ? "הפעיל/ה" : "כיבה"} ${a.name}` }); alarmEmptyCheck(); commit(); },
    "ac-temp": (k) => { const [id, d] = k.split("|"); const a = S.acs.find((x) => x.id === id); a.set = Math.max(16, Math.min(30, a.set + +d)); S.switchLog.unshift({ at: stamp(), text: `${en(ME())} כיוון ${a.name} ל-${a.set}°` }); commit(); },
    "ac-alloff": () => { S.acs.forEach((a) => (a.on = false)); S.switchLog.unshift({ at: stamp(), text: `${en(ME())} כיבה את כל המזגנים` }); alarmEmptyCheck(); commit("כל המזגנים כובו"); },
    "ac-cover": (k) => { const [id, zid] = k.split("|"); const a = S.acs.find((x) => x.id === id); a.zones = a.zones.includes(zid) ? a.zones.filter((x) => x !== zid) : [...a.zones, zid]; commit(); },
    "lc-who": (v) => { const a = S.lightCtl; if (a.includes(v)) { if (a.length === 1) return toast("צריך לפחות אחד", "bad"); a.splice(a.indexOf(v), 1); } else a.push(v); audit(`${en(ME())} ${a.includes(v) ? "נתן/ה" : "הסיר/ה"} ל${en(v)} שליטה בתאורה ובמיזוג`); commit(); },
    "ca-open": (sid) => { U.ca = { step: sid ? 1 : 0, site: sid || camSites()[0].id, ip: "", user: "viewer", pass: "", found: null, who: null }; U.modal = "camadd"; render(); },
    "ca-site": (v) => { U.ca.site = v; render(); },
    "ca-newsite": () => { const n = (U.f["ca-new"] || "").trim(); if (!n) return toast("כתבו שם אתר", "bad"); const id = "cg" + Date.now(); S.camGroups.push({ id, name: n }); S.camPerm[id] = ["e1"]; U.ca.site = id; delete U.f["ca-new"]; act(`נוסף אתר מצלמות: ${n}`); save(); render(); },
    "ca-step": (v) => { U.ca.step = +v; render(); },
    "ca-pull": () => { const c = U.ca; c.ip = fv("ca-ip", "10.0.0.50"); c.loading = true; render(); setTimeout(() => { c.loading = false; const site = camSites().find((g) => g.id === c.site).name; c.found = [["כניסה", true], ["חניה", true], ["Camera 01", true], ["Camera 01", true], ["מחסן", true], ["Camera 01", false], ["היקפי צפון", true], ["היקפי דרום", true]].map(([n, ok], i) => ({ name: n === "Camera 01" ? n : `${site} · ${n}`, ok, on: ok })); render(); }, 1100); },
    "ca-ch": (v) => { const f = U.ca.found[+v]; f.on = !f.on; render(); },
    "ca-who": (v) => { const c = U.ca; c.who = c.who || (S.camPerm[c.site] || ["e1"]).slice(); c.who = c.who.includes(v) ? c.who.filter((x) => x !== v) : [...c.who, v]; render(); },
    "ca-save": () => { const c = U.ca; const site = camSites().find((g) => g.id === c.site); const nv = { id: "N" + (S.nvrs.length + 1), name: `NVR ${site.name}`, brand: "זוהה אוטומטית", ip: c.ip, gateway: `שער ${site.name}`, channels: c.found.length }; S.nvrs.push(nv); const add = c.found.filter((f) => f.on); add.forEach((f, i) => S.cams.push({ id: "c" + Date.now() + i, name: f.name, group: c.site, nvr: nv.id, ok: true, hue: (i * 47) % 360 })); S.camPerm[c.site] = c.who || S.camPerm[c.site] || ["e1"]; act(`נוספו ${add.length} מצלמות ב${site.name} · רואים: ${S.camPerm[c.site].map(en).join(", ")}`); U.ca = null; U.modal = null; commit(`נוספו ${add.length} מצלמות ל${site.name}`); },
    "cam-perm": (k) => { const [g, e] = k.split("|"); const a = (S.camPerm[g] = S.camPerm[g] || []); if (a.includes(e)) a.splice(a.indexOf(e), 1); else a.push(e); audit(`${en(ME())} ${a.includes(e) ? "נתן/ה" : "הסיר/ה"} ל${en(e)} צפייה במצלמות ${camSites().find((x) => x.id === g).name}`); commit(); },
    "al-empty-sim": () => { S.zones.forEach((z) => { if (!z.protected) z.on = false; }); act("הדמיה: כל התאורה והמזגנים כובו"); alarmEmptyCheck(); commit(S.alarm.emptyAlert ? "המבנה ריק והאזעקה לא דרוכה — נשלחה התראה" : "כובה"); },
    "tax-per": (v) => { U.taxPer = v; render(); },
    "tax-csv": (plate) => { const per = U.taxPer || "2026-11"; try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([taxCsv(plate, per)], { type: "text/csv" })); a.download = `vehicle-log-${plate}-${per}.csv`; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { /* n/a */ } act(`הופק יומן שימוש לרשות המיסים · ${plate} · ${per}`); commit("הקובץ הופק"); },
    "tax-print": () => { act("יומן שימוש הודפס / נשמר כ-PDF"); try { window.print(); } catch (e) { /* n/a */ } },
    "fix-for": (d) => { U.fixDay = d; U.f["fp-day"] = d; U.modal = "fixpunch"; render(); },
    "lv-ok": (id) => { decideLeave(S.leaves.find((x) => x.id === id), true, ME(), "קונסולה"); commit("אושר · העובד קיבל הודעה"); },
    "lv-no": (id) => { decideLeave(S.leaves.find((x) => x.id === id), false, ME(), "קונסולה"); commit("נדחה · העובד קיבל הודעה"); },
    "att-emp": (e) => { U.attEmp = e; U.tab = "month"; U.view = "attendance"; U.mode = "console"; render(); },
    "att-del": (k) => { const before = JSON.stringify(S); const [emp, d, i] = k.split("|"); const p = S.att[emp][d].splice(+i, 1)[0]; act(`${en(ME())} מחק/ה החתמה ${p.d === "in" ? "כניסה" : "יציאה"} ${p.t} של ${en(emp)} ב-${fd(d)}`); commitUndo("ההחתמה נמחקה · נרשם ביומן", before); },
    "do-attadd": (k) => { const [emp, d] = k.split("|"); const r = (U.f["aa-r"] || "").trim(); if (!r) return toast("כתבו סיבה", "bad"); const day = ((S.att[emp] = S.att[emp] || {})[d] = S.att[emp][d] || []); const p = { t: fv("aa-t", "17:00"), d: fv("aa-dir", "out"), src: `ידני · ${en(ME())}: ${r}` }; day.push(p); day.sort((a, b) => tmin(a.t) - tmin(b.t)); act(`${en(ME())} הוסיף/ה ${p.d === "in" ? "כניסה" : "יציאה"} ${p.t} ל${en(emp)} ב-${fd(d)} · ${r}`); ["aa-t", "aa-dir", "aa-r"].forEach((x) => delete U.f[x]); U.modal = null; commit("ההחתמה נוספה"); },
    "michpal-dl": () => { const rows = michpalRows("2026-11-01", iso(TODAY)); const csv = rows.map((r) => r.join(",")).join("\r\n"); try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "michpal-2026-11.csv"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { /* n/a */ } const it = S.integrations.find((x) => x.id === "michpal"); if (it) it.last = stamp(); act(`ייצוא נוכחות נובמבר למיכפל · ${rows.length} שורות`); commit(`הקובץ הופק · ${rows.length} שורות`); },
    "do-accreq": () => { const me = S.me.personal; const ap = fv("ar-app", "priority"); const mod = U.f["ar-mod"] || APP(ap).modules[0]; const r = newRequest({ emp: me, type: `שינוי`, by: me, start: addDays(iso(TODAY), 2), reason: (U.f["ar-why"] || "").trim() || `—`, lines: [[ap, mod, U.f["ar-lvl"] || `כתיבה`]] }); S.myRequests.unshift({ id: r.id, text: `הרשאה: ${APP(ap).name} › ${mod}`, status: `ממתין למנהל` }); U.modal = null; commit(`נשלח ל${en(E(me).manager)} לאישור בוואטסאפ`); },
    /* bot */
    botuser: (v) => { U.botUser = v; render(); },
    "bot-btn": (v) => { const bu = U.botUser; const bst = S.botState[bu] || {};
      if (bst.trip && bst.trip.step === "km" && v === "📷 תמונה לדוגמה") { const veh = VE(bst.trip.plate); const t = myTrip(bu); const val = bst.trip.phase === "start" ? veh.km + 1 : t.start.km + 40 + Math.floor(Math.random() * 60); drawOdo(val).then(async (d) => { const th = await thumbOf(d.url); (S.chats[bu] = S.chats[bu] || []).push({ from: "me", text: "", img: th }); U.typing = true; save(); render(); const r = await readOdo(d.blob, val); U.typing = false; bst.trip.img = th; botReply(bu, String(r.km || val)); save(); render(); }); return; } if (bst.acc && (v === "📷 תמונה לדוגמה" || v === "🎥 סרטון לדוגמה")) { const a = S.accidents.find((x) => x.id === bst.acc); const sides = ["חזית", "צד ימין", "אחור", "צד שמאל"]; const isV = v.startsWith("🎥"); (S.chats[bu] = S.chats[bu] || []).push({ from: "me", text: isV ? "🎥 סרטון" : "📷 תמונה" }); botAccMedia(bu, isV ? { kind: "video", side: "סרטון מהבוט", dur: "0:18", dmg: true } : { side: sides[(a ? a.photos.length : 0) % 4], dmg: true }); return commit(); } if (v === "📷 תמונה לדוגמה") return botOdoSample(); botSend(v); },
    /* misc */
    sigclear: (v) => { U.signed[v] = false; U.keepScroll = true; render(); },
  };
  function notifyAssignee(t) {
    pushChat(t.assignee, `קריאת שירות הועברה אליך 🛠️\n*${t.id} · ${t.title}*\nמיקום: ${locPath(t.loc)}${t.asset ? `\nפריט: ${AS(t.asset).name} (${t.asset})` : ""}\nפתח/ה: ${en(t.by)} · יעד: ${slaText(t).replace("נותרו", "תוך")}${t.when ? `\n📅 מתוזמן ל-${fd(t.when)} ${t.when.slice(11, 16)} (נוסף ליומן שלך)` : ""}\nאפשר לעדכן כאן או באתר — הסטטוס מסונכרן, ופותח/ת הקריאה מתעדכן/ת.`, ["קיבלתי ✅", "ממתין לספק ⏳", "סגרתי ✅"]);
    (S.botState[t.assignee] = S.botState[t.assignee] || {}).ticket = t.id;
  }
  function closeAndCommit(t, note) { closeTicket(t, note, ME()); U.f.tkc = ""; commit(`הקריאה נסגרה${S.chats[t.by] ? ` · ${en(t.by)} קיבל/ה הודעה בוואטסאפ` : ""}`); }
  function returnItem(l, item, cond, note) {
    const a = AS(item); l.returned.push(item); let t = null;
    if (cond === "ok") { a.status = "stock"; a.holder = null; S.moves.push({ asset: item, at: iso(TODAY), text: `הוחזר תקין · ${l.id}` }); }
    else { a.status = "repair"; a.holder = null; t = createTicket({ title: `תיקון: ${a.name} — ${note || (cond === "bad" ? "פגום" : "חסר רכיב")}`, cat: `אחר`, loc: a.loc, asset: item, by: S.me.field, source: `החזרת השאלה`, team: `תפעול` }); S.moves.push({ asset: item, at: iso(TODAY), text: `הוחזר ${cond === "bad" ? "פגום" : "חסר רכיב"} · ${t.id}` }); }
    if (l.items.every((i) => l.returned.includes(i))) l.status = "closed";
    act(`${a.name} הוחזר מ${en(l.emp)} (${cond === "ok" ? "תקין" : cond === "bad" ? "פגום" : "חסר רכיב"})`);
    return t;
  }
  function selectText(id) { const el = document.getElementById(id); if (!el) return; const r = document.createRange(); r.selectNodeContents(el); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); toast(`סומן — העתיקו עם Ctrl+C`); }
  function loadCSV(text, name) { const rows = parseCSV(text.replace(/^﻿/, "")); if (rows.length < 2) return toast(`הקובץ ריק או בלי שורות נתונים`, "bad"); const im = U.im; im.headers = rows[0]; im.rows = rows.slice(1); im.file = name; im.map = im.headers.map((h) => guess(im.table, h)); im.step = 1; render(); }
  async function botOdoImage(blob, url, fallback) {
    const user = U.botUser; const st = (S.botState[user] = S.botState[user] || {}); const veh = VE(st.odo) || S.vehicles.find((x) => x.driver === user && !x.pool);
    const thumb = await thumbOf(url); (S.chats[user] = S.chats[user] || []).push({ from: "me", text: "", img: thumb }); U.typing = true; save(); render();
    if (!veh) { U.typing = false; pushChat(user, "קיבלתי את התמונה, אבל לא מצאתי רכב שרשום עליך."); save(); return render(); }
    const r = await readOdo(blob, fallback); U.typing = false;
    if (r.km) { st.odoConfirm = { plate: veh.plate, km: r.km, by: r.ai ? "בוט · צילום · Claude" : "בוט · צילום", img: thumb }; st.odo = veh.plate; pushChat(user, `זיהיתי בלוח המחוונים: *${r.km.toLocaleString("he-IL")} ק"מ* (רכב ${veh.plate}).${r.ai ? "" : "\n(הדמיה — בלי AI)"}\nנכון?`, ["נכון ✅", "תיקון"]); }
    else pushChat(user, `${r.err || "לא הצלחתי לקרוא את המונה."}\nאפשר לצלם שוב, או לכתוב את המספר.`);
    save(); render();
  }
  async function botOdoSample() { const user = U.botUser; const st = S.botState[user] || {}; const veh = VE(st.odo) || S.vehicles.find((x) => x.driver === user && !x.pool); const base = veh ? veh.km : 50000; const val = base + 900 + Math.floor(Math.random() * 900); const d = await drawOdo(val); botOdoImage(d.blob, d.url, val); }
  function botSend(text) { if (!text.trim() || U.typing) return; const user = U.botUser; (S.chats[user] = S.chats[user] || []).push({ from: "me", text }); U.typing = true; save(); render(); setTimeout(() => { botReply(user, text); U.typing = false; save(); render(); }, 650); }

  /* change-driven actions (selects / inputs that act immediately) */
  round8Wrap();
  const C = {
    fixteam: (v) => { U.fixTeam = v; render(); },
    dteam: (val, id) => { const t = TK(id); t.team = val; t.events.push({ at: stamp(), text: `נותבה מחדש ל${val} · ${en(ME())}` }); commit(); },
    dass: (val, id) => { const t = TK(id); const prev = t.assignee; t.assignee = val || null; t.events.push({ at: stamp(), text: val ? `שויכה ל${en(val)} · נשלחה הודעה בבוט` : `השיוך הוסר` }); if (prev && prev !== val) pushChat(prev, `הקריאה ${t.id} הועברה ל${val ? en(val) : "צוות " + t.team}. אין צורך בטיפול שלך.`); if (val) notifyAssignee(t); act(`${t.id} שויכה ל${val ? en(val) : "—"}`); commit(val ? `${en(val)} קיבל/ה הודעה בוואטסאפ` : "השיוך הוסר"); },
    chmap: (val, ch) => { S.zones.forEach((z) => (z.ch = z.ch.filter((c) => c !== ch))); if (val) S.zones.find((z) => z.id === val).ch.push(ch); S.switchLog.unshift({ at: stamp(), text: `${en(ME())} שייך יציאה ${ch} ל${val ? S.zones.find((z) => z.id === val).name : "—"}` }); commit(); },
    "nr-emp": (val) => { U.nr.emp = val; U.nr.lines = []; if (val && U.nr.type !== `ניתוק`) { const p = pkgFor(E(val).title); if (p) { U.nr.pkg = p.id; U.nr.lines = p.lines.map((l) => [...l]); } } render(); },
    "nr-start": (val) => { U.nr.start = val; },
    "nr-pkg": (val) => { U.nr.pkg = val; const p = S.packages.find((x) => x.id === val); U.nr.lines = p ? p.lines.map((l) => [...l]) : []; render(); },
    "nr-why": (val) => { U.nr.reason = val; },
    "co-emp": (val) => { U.cart.emp = val; },
    "ho-emp": (val) => { U.ho.emp = val; render(); },
    immap: (val, k) => { U.im.map[+k] = val; render(); },
    imfile: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => loadCSV(String(rd.result), f.name); rd.onerror = () => toast(`לא ניתן לקרוא את הקובץ`, "bad"); rd.readAsText(f, "utf-8"); },
    pdffile: () => A["pdf-sample"](),
    "cw-name": (val, i) => { U.cw.chans[+i].name = val; },
    scfile: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { U.sc = { step: "reading", src: "file", blob: f, preview: String(rd.result) }; runScan(); }; rd.readAsDataURL(f); },
    atfile: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; U.f.atName = f.name; const rd = new FileReader(); rd.onload = async () => { U.f.atThumb = await thumbOf(String(rd.result)); render(); if (U.modal && U.modal.startsWith("attach:")) { const [, t, eid] = U.modal.split(":"); classifyDoc(f, f.name, t, eid); } }; rd.readAsDataURL(f); },
    "sc-type": (val, i) => { U.sc.review.invoice.lines[+i].type = val; render(); },
    "sc-war": (val, i) => { U.sc.review.invoice.lines[+i].warranty_months = val; },
    "sc-ser": (val, ik) => { const [i, k] = ik.split(":").map(Number); U.sc.review.invoice.lines[i].serials[k] = val; },
    "n-type": (val) => { U.f["n-type"] = val; Object.keys(U.f).filter((k) => /^(nf-|spec|n-id|n-war|n-loc)/.test(k)).forEach((k) => delete U.f[k]); render(); },
    "tf-opts": (val, i) => { const t = TYPE(U.typeSel) || S.types[0]; t.fields[+i].opts = val.split(",").map((x) => x.trim()).filter(Boolean); save(); },
    odofile: (val, who, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { const url = String(rd.result); U.odo = { who, step: "reading", preview: url }; render(); const r = await readOdo(f, null); U.odo = { who, step: "confirm", preview: url, km: r.km, ai: r.ai, err: r.err }; delete U.f["odo-km"]; render(); }; rd.readAsDataURL(f); },
    tripodo: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => tripOdoRead(f, String(rd.result), null); rd.readAsDataURL(f); },
    "cc-colors": (val, i) => { S.carCatalog[+i].colors = val.split(",").map((x) => x.trim()).filter(Boolean); save(); },
    hoxfile: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const ex = (U.ho.extra = U.ho.extra || []); if (f.type.startsWith("video")) { const vid = "v" + Date.now(); VIDS[vid] = URL.createObjectURL(f); ex.push({ kind: "video", vid, side: "סרטון", at: hm() }); render(); } else { const rd = new FileReader(); rd.onload = async () => { ex.push({ img: await thumbOf(String(rd.result)), side: `תמונה ${ex.length + 1}`, at: hm() }); render(); }; rd.readAsDataURL(f); } },
    ntfile: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { U.nt.photo = true; U.nt.photoImg = await thumbOf(String(rd.result)); render(); }; rd.readAsDataURL(f); },
    botimg: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const bu = U.botUser; const bst = S.botState[bu] || {}; if (bst.acc) { if (f.type.startsWith("video")) { const vid = "v" + Date.now(); VIDS[vid] = URL.createObjectURL(f); (S.chats[bu] = S.chats[bu] || []).push({ from: "me", text: "🎥 סרטון" }); botAccMedia(bu, { kind: "video", vid, side: "סרטון מהבוט" }); commit(); } else { const rd2 = new FileReader(); rd2.onload = async () => { const t = await thumbOf(String(rd2.result)); (S.chats[bu] = S.chats[bu] || []).push({ from: "me", text: "", img: t }); botAccMedia(bu, { img: t, side: "תמונה מהבוט" }); commit(); }; rd2.readAsDataURL(f); } return; } if (bst.draft) { const rd3 = new FileReader(); rd3.onload = async () => { const t = await thumbOf(String(rd3.result)); (S.chats[bu] = S.chats[bu] || []).push({ from: "me", text: "", img: t }); (bst.draftPhotos = bst.draftPhotos || []).push({ img: t, side: "תמונה מהבוט", bot: true }); pushChat(bu, "התמונה תצורף לקריאה 📎", ["פתח קריאה ✅", "מיקום אחר", "ביטול"]); commit(); }; rd3.readAsDataURL(f); return; } const rd = new FileReader(); rd.onload = () => botOdoImage(f, String(rd.result), null); rd.readAsDataURL(f); },
    kmfile: (val, plate, el) => { const f = el.files && el.files[0]; if (!f) return; U.f.kmNote = "קורא את המונה…"; render(); readOdo(f, null).then((r) => { if (r.km) { U.f.kmv = String(r.km); U.f.kmNote = "נקרא מהתמונה ע\"י Claude — בדקו"; } else U.f.kmNote = r.err; render(); }); },
    acfiles: (val, id, el) => { const fs = [...(el.files || [])].slice(0, 6); Promise.all(fs.map((f) => new Promise((res) => { const rd = new FileReader(); rd.onload = async () => res({ img: await thumbOf(String(rd.result)), side: f.name }); rd.readAsDataURL(f); }))).then((list) => { U.f.acPhotos = list; render(); }); },
    aladd: (val, k) => { if (!val) return; const [r, lv] = k.split("|"); S.alarm.rules[r][lv].push(val); act(`התראות אזעקה: ${en(val)} נוסף/ה ל"${AL_RULES.find((x) => x[0] === r)[1]}"`); commit(); },
    alafter: (val, r) => { S.alarm.rules[r].after = Math.max(1, +val || 5); save(); },
    alwhen: (val, r) => { S.alarm.rules[r].when = val; commit(); },
    aldead: (val, p) => { S.alarm.deadline[p] = val; commit(); },
    aluser: (val, c) => { if (val) S.alarm.users[c] = val; else delete S.alarm.users[c]; act(`קוד אזעקה ${c} שויך ל${val ? en(val) : "—"}`); commit(); },
    alview: (val) => { if (!val) return; S.alarm.viewers.push(val); act(`${en(val)} נוסף/ה לצופי האזעקה`); commit(); },
    vehphoto: (val, p, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { VE(p).photo = await thumbOf(String(rd.result)); act(`${en(ME())} צילם/ה את הרכב ${p}`); commit("תמונת הרכב נשמרה"); }; rd.readAsDataURL(f); },
    assetphoto: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { AS(id).photo = await thumbOf(String(rd.result)); act(`${en(ME())} צילם/ה את ${AS(id).name} (${id})`); commit("התמונה נשמרה"); }; rd.readAsDataURL(f); },
    newphoto: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { U.f.nPhoto = await thumbOf(String(rd.result)); render(); }; rd.readAsDataURL(f); },
    "pay-kind": (val, k) => { const [emp, d] = k.split("|"); (S.dayType[emp] = S.dayType[emp] || {})[d] = val; act(`שכר: ${fd(d)} של ${en(emp)} סומן ${val}`); commit(); },
    "pay-time": (val, k) => { const [emp, d, i] = k.split("|"); const p = S.att[emp][d][+i]; if (!val || p.t === val) return; act(`שכר: ${p.d === "in" ? "כניסה" : "יציאה"} של ${en(emp)} ב-${fd(d)} שונתה ${p.t} ← ${val}`); p.t = val; p.src = `שכר · ${en(ME())}`; S.att[emp][d].sort((a, b) => tmin(a.t) - tmin(b.t)); commit(); },
    "rs-ed": (val, k) => { const [i, f] = k.split("|"); S.reportSubs[+i][f] = val; save(); },
    "pl-lim": (val, f) => { S.payroll[f] = Math.max(0, +val || 0); commit(); },
    "tax-veh": (val) => { U.modal = "taxlog:" + val; render(); },
    "asset-type": (val) => { U.assetType = val || null; render(); },
    "asset-site": (val) => { U.assetSite = val || null; render(); },
    "loan-auth": (val) => { if (!val) return; S.loanAuth.push(val); act(`${en(val)} נוסף/ה למורשי ההשאלה בבוט`); commit(); },
    finephoto: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { U.f.atThumb = await thumbOf(String(rd.result)); fineFromPhoto(f); }; rd.readAsDataURL(f); },
    "temp-repl": (val) => { U.f["tc-repl"] = val; render(); },
    "veh-lic": (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { U.f.vLic = await thumbOf(String(rd.result)); render(); }; rd.readAsDataURL(f); },
    "veh-pol": (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { U.f.vPol = await thumbOf(String(rd.result)); render(); }; rd.readAsDataURL(f); },
    "pol-addveh": (val, pid) => { if (!val) return; VE(val).policy = pid; act(`רכב ${val} שויך לפוליסה ${POL(pid).name}`); commit(`${val} שויך לפוליסה`); },
    floorimg: (val, f, el) => { const fl = el.files && el.files[0]; if (!fl) return; const rd = new FileReader(); rd.onload = async () => { S.floorImg[f] = await thumbOf(String(rd.result)); act(`הועלה שרטוט לקומה ${f}`); commit("השרטוט הועלה · ערכו את האזורים עליו"); }; rd.readAsDataURL(fl); },
    "ch-type": (val, c) => { const ac = S.acs.find((a) => a.ch === c); if (val === "מזגן" && !ac) { S.zones.forEach((z) => (z.ch = z.ch.filter((x) => x !== c))); S.acs.push({ id: "AC" + Date.now(), name: `מזגן · ${c}`, ch: c, zones: [], on: false, set: 24, mode: "קירור" }); } else if (val !== "מזגן" && ac) S.acs.splice(S.acs.indexOf(ac), 1); if (val === "מוגן") { const z = S.zones.find((x) => x.ch.includes(c)); if (z) z.protected = true; } commit(); },
    "onb-v": (val, f) => { U.onbq[f] = val; if (f === "model") U.onbq.color = ""; render(); },
    "hr-mgr": (val) => { U.hrMgr = val || null; render(); },
    "mr-ed": (val, k) => { const [id, f] = k.split("|"); S.mailRep[id][f] = val; if (f === "freq") S.mailRep[id].day = val === "חודשי" ? "1" : "א'"; save(); render(); },
    "offq-v": (val, f) => { U.offq[f] = val; render(); },
    "offq-l": (val, k) => { const [i, f] = k.split("|"); const l = U.offq.lines[+i]; if (f === "keep") { l.keep = !!val; render(); } else l[f] = val; },
    "ca-name": (val, i) => { U.ca.found[+i].name = val; },
    attemp: (val) => { U.attEmp = val; render(); },
    "pl-ed": (val, k) => { const [sc, i, f] = k.split("|"); const arr = planArr(sc); if (!arr[+i]) return; arr[+i][f] = f === "name" ? val : val.replace(/\D/g, ""); if (sc === "def") save(); },
    brandlogo: (val, id, el) => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async () => { S.brand.logo = await thumbOf(String(rd.result)); commit("הלוגו עודכן — מופיע בכל הפרוטוקולים"); }; rd.readAsDataURL(f); },
    "tr-place": (val) => { U.trip.pos = fakeFix(val); render(); },
  };

  /* ---------- events ---------- */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-a]"); if (!el) { const sr = document.querySelector(".sres"); if (sr && !e.target.closest(".gsearch")) { U.search = ""; render(); } return; }
    if (el.disabled) return;
    const a = el.dataset.a; if (el.tagName === "INPUT" && el.type === "checkbox" && !["camperm", "cap", "sched-hol", "nr-rv", "cw-inc", "c-pool", "tf-req", "sc-inc", "ca-ch", "ca-who", "cam-perm", "sub-def", "al-admins", "onb-tog", "onb-eq", "onb-ex", "lc-who", "lp-auto"].includes(a)) return;
    const fn = A[a] || ({ camperm: A.camperm, cap: capToggle })[a];
    if (fn) { if (el.tagName === "BUTTON" || el.tagName === "A") e.preventDefault(); fn(el.dataset.v, el, e); }
  });
  function capToggle(v) { const [gi, k] = v.split("|"); const g = S.caps.groups[+gi]; g.caps = g.caps.includes(k) ? g.caps.filter((x) => x !== k) : [...g.caps, k]; audit(`${en(ME())} ${g.caps.includes(k) ? "הוסיף" : "הסיר"} "${k}" ${g.caps.includes(k) ? "ל" : "מ"}קבוצת ${g.name}`); commit(`נשמר ונרשם ביומן`); }
  A.cap = capToggle;
  document.addEventListener("keydown", (e) => {
    if (e.altKey && (e.key === "ArrowRight" || e.key === "ArrowLeft") && U.mode === "console" && U.param && !U.modal) { e.preventDefault(); const b = document.querySelector(".crumbs .back"); if (b) b.click(); return; }
    if (e.key === "Escape" && (U.modal || U.drawer || U.tour || U.navOpen)) { U.modal = null; U.drawer = null; U.tour = false; U.navOpen = false; render(); }
    if (e.key === "Enter" && e.target.matches("tr.click,[role=button].tk,.tk")) { e.target.click(); }
    if (e.key === "Enter" && e.target.id === "fcode") A["scan-typed"]();
  });
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.f) { U.f[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value; if (el.dataset.f === "q") U.q = el.value; if (el.dataset.f === "search") U.search = el.value; if (el.dataset.live) render(); }
    if (el.dataset.s) { setPath(S, el.dataset.s, el.dataset.num ? Number(el.value) : el.value); save(); }
    if (el.dataset.a2 && C[el.dataset.a2] && el.tagName !== "SELECT" && el.type !== "file" && el.type !== "date") C[el.dataset.a2](el.value, el.dataset.v, el);
  });
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.f && el.tagName === "SELECT") { U.f[el.dataset.f] = el.value; if (el.dataset.live) render(); }
    if (el.dataset.f && el.type === "checkbox") { U.f[el.dataset.f] = el.checked; if (el.dataset.live) render(); }
    if (el.dataset.s && (el.tagName === "SELECT" || el.dataset.sr)) { setPath(S, el.dataset.s, el.dataset.num ? Number(el.value) : el.value); save(); render(); toast(`נשמר`); }
    if (el.dataset.a2 && C[el.dataset.a2] && (el.tagName === "SELECT" || el.type === "file" || el.type === "date")) C[el.dataset.a2](el.value, el.dataset.v, el);
  });
  document.addEventListener("submit", (e) => { const f = e.target; if (f.dataset.form === "bot") { e.preventDefault(); const i = document.getElementById("botin"); const t = i.value; i.value = ""; botSend(t); } });
  document.addEventListener("dragstart", (e) => { const d = e.target.closest && e.target.closest("[data-drag]"); if (d) { e.dataTransfer.setData("text/plain", d.dataset.drag); e.dataTransfer.effectAllowed = "move"; } });
  document.addEventListener("dragover", (e) => { const c = e.target.closest && e.target.closest("[data-drop]"); if (c) { e.preventDefault(); c.classList.add("over"); } });
  document.addEventListener("dragleave", (e) => { const c = e.target.closest && e.target.closest("[data-drop]"); if (c) c.classList.remove("over"); });
  document.addEventListener("drop", (e) => { const c = e.target.closest && e.target.closest("[data-drop]"); if (!c) return; e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); const t = TK(id); const s = c.dataset.drop; if (!t || t.status === s) return render(); if (s === "done") return closeAndCommit(t, ""); t.status = s; t.events.push({ at: stamp(), text: `עבר ל"${TST[s][0]}" · ${en(ME())}` }); commit(`${t.id} ← ${TST[s][0]}`); });
  function setPath(o, p, v) { const k = p.split("."); let x = o; for (let i = 0; i < k.length - 1; i++) x = x[k[i]]; x[k[k.length - 1]] = v; }

  try { U.rail = !!localStorage.getItem("t360rail"); } catch (e) { /* n/a */ }
  ensureMaint(); ensureCatalog(); ensureRentals(); ensureVehFiles(); ensureBrand(); ensureFines(); ensureAtt(); ensureAlarm(); ensureCapsRegistry(); ensurePolicyDocs(); ensurePayroll(); ensureRound2(); ensureRound3(); ensureRound4(); ensureRound5(); ensureRound6(); ensureRound7(); ensureRound8(); ensureRound9(); S.tickets.forEach((t) => { if (!t.photos) t.photos = t.id === "FX-1185" ? [{ kind: "pic", side: "מדפסת · מגש תקוע" }] : t.id === "FX-1182" ? [{ kind: "pic", side: "מזגן · נורית שגיאה" }] : []; }); save();
  function fromHash() { const h = (location.hash || "").slice(1); if (VIEWS.includes(h)) { U.mode = "console"; U.view = h; U.param = null; U.tab = null; } else if (["field", "personal", "bot"].includes(h)) U.mode = h; }
  window.addEventListener("hashchange", () => { U.modal = null; U.drawer = null; fromHash(); render(); });
  fromHash();
  render();
})();
