/* A LITTLE RITUAL — 主程式 */
{
const D = window.RITUAL_DATA, A = window.RITUAL_ART;
const LS_KEY = "alr:v1";
const root = document.getElementById("root");

/* ---------- 工具 ---------- */
const pad = n => (n < 10 ? "0" : "") + n;
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = s => { const p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const todayStr = () => ymd(new Date());
const WD = ["日", "一", "二", "三", "四", "五", "六"];
const WDE = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ME = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const md = s => { const d = parse(s); return (d.getMonth() + 1) + "/" + d.getDate() + "（" + WD[d.getDay()] + "）"; };
const hm = t => { const d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sym = s => s + "︎";
function hash(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; }
function rng(seed) { let a = hash(seed); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
function pickN(arr, n, r) { const a = arr.slice(), o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; }
function rand() { try { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] / 4294967296; } catch (e) { return Math.random(); } }
const uid = () => Date.now().toString(36) + Math.floor(rand() * 1e8).toString(36);
let toastT;
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }

/* ---------- 資料 ---------- */
let lsOK = true;
function loadLocal() { try { const s = localStorage.getItem(LS_KEY); return s ? JSON.parse(s) : null; } catch (e) { lsOK = false; return null; } }
let store = normalize(loadLocal());
function normalize(s) {
  s = s && typeof s === "object" ? s : {};
  return { v: 1, profile: s.profile || null, days: s.days || {}, weeks: s.weeks || {} };
}
function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(store)); lsOK = true; } catch (e) { lsOK = false; } }
function blankDay(date) { return { date, todos: [], energy: null, mood: null, journal: { morning: { a: ["", "", ""], done: false }, evening: { a: ["", "", ""], done: false } }, tarot: null, reward: null, updatedAt: 0 }; }
function fixDay(d, date) {
  const b = blankDay(date); d = Object.assign(b, d || {});
  d.journal = d.journal || b.journal;
  ["morning", "evening"].forEach(k => { d.journal[k] = Object.assign({ a: ["", "", ""], done: false }, d.journal[k] || {}); if (!Array.isArray(d.journal[k].a)) d.journal[k].a = ["", "", ""]; });
  if (!Array.isArray(d.todos)) d.todos = [];
  return d;
}
function dayR(date) { return store.days[date] ? fixDay(store.days[date], date) : blankDay(date); }
function dayW(date) { store.days[date] = fixDay(store.days[date], date); return store.days[date]; }
function touchDay(date) { store.days[date].updatedAt = Date.now(); saveLocal(); cloudQueue("d-" + date); }
function weekW(w) { store.weeks[w] = Object.assign({ praise: "", remember: "", next: "", updatedAt: 0 }, store.weeks[w] || {}); return store.weeks[w]; }
function touchWeek(w) { store.weeks[w].updatedAt = Date.now(); saveLocal(); cloudQueue("w-" + w); }
function touchProfile() { store.profile.updatedAt = Date.now(); saveLocal(); cloudQueue("profile"); }

/* ---------- 雲端同步（Claude 平台的個人私有資料區） ---------- */
const cloud = { state: "init", col: null, timers: {}, writing: {}, again: {}, last: 0 };
function payloadFor(id) {
  if (id === "profile") return store.profile;
  if (id.startsWith("d-")) return store.days[id.slice(2)];
  if (id.startsWith("w-")) return store.weeks[id.slice(2)];
  return null;
}
function cloudQueue(id) { if (!cloud.col) return; clearTimeout(cloud.timers[id]); cloud.timers[id] = setTimeout(() => cloudFlush(id), 1200); }
async function cloudFlush(id) {
  delete cloud.timers[id];
  if (!cloud.col) return;
  if (cloud.writing[id]) { cloud.again[id] = true; return; }
  cloud.writing[id] = true;
  try {
    const data = payloadFor(id), ref = cloud.col.doc(id);
    if (data) await ref.set(JSON.parse(JSON.stringify(data))); else await ref.delete();
    cloud.last = Date.now(); if (cloud.state !== "on") { cloud.state = "on"; syncLabel(); }
  } catch (e) {
    cloud.state = "error"; syncLabel();
    if (e && e.code === "quota_exceeded") toast("雲端備份空間已滿，資料仍保存在這個瀏覽器中。");
  }
  cloud.writing[id] = false;
  if (cloud.again[id]) { cloud.again[id] = false; cloudFlush(id); }
}
function flushAll() { Object.keys(cloud.timers).forEach(id => { clearTimeout(cloud.timers[id]); cloudFlush(id); }); }
function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: "timeout" }), ms))]); }
const GAS = !!(window.google && google.script && google.script.run);
function gasCall(fn) { const args = Array.prototype.slice.call(arguments, 1); return new Promise((res, rej) => { const r = google.script.run.withSuccessHandler(res).withFailureHandler(rej); r[fn].apply(r, args); }); }
const PWA = window.RITUAL_TARGET === "pwa";
function syncCfg() { try { return JSON.parse(localStorage.getItem("alr:sync") || "null"); } catch (e) { return null; } }
async function remoteCall(body, cfg) {
  cfg = cfg || syncCfg();
  const r = await withTimeout(fetch(cfg.url, { method: "POST", body: JSON.stringify(Object.assign({ key: cfg.key }, body)) }), 30000);
  const j = await r.json();
  if (!j.ok) throw { code: j.error || "error" };
  return j;
}
async function loadRemote() {
  if (!GAS && syncCfg()) {
    cloud.mode = "sheet";
    const j = await remoteCall({ op: "loadAll" }), remote = {};
    j.rows.forEach(r => { try { remote[r[0]] = JSON.parse(r[1]); } catch (e) { } });
    cloud.col = { doc: id => ({ set: d => remoteCall({ op: "save", k: id, json: JSON.stringify(d), u: d.updatedAt || 0 }), delete: () => remoteCall({ op: "delete", k: id }) }) };
    return remote;
  }
  if (GAS) {
    cloud.mode = "gas";
    const rows = await withTimeout(gasCall("loadAll"), 30000), remote = {};
    rows.forEach(r => { try { remote[r[0]] = JSON.parse(r[1]); } catch (e) { } });
    cloud.col = { doc: id => ({ set: d => gasCall("saveDoc", id, JSON.stringify(d), d.updatedAt || 0), delete: () => gasCall("deleteDoc", id) }) };
    return remote;
  }
  if (!window.claude || typeof window.claude.use !== "function") return null;
  const user = await window.claude.use("user"), db = await window.claude.use("db");
  if (!user || !db) return null;
  const id = await user.id();
  if (!id) return null;
  cloud.mode = "claude";
  cloud.col = db.collection("data/users/" + id);
  const snap = await withTimeout(cloud.col.limit(1000).get(), 12000), remote = {};
  snap.docs.forEach(doc => { if (doc.exists) remote[doc.id] = doc.data(); });
  return remote;
}
async function initCloud() {
  try {
    const remote = await loadRemote();
    if (!remote) { cloud.state = "none"; syncLabel(); return; }
    let changed = false;
    const take = (id, r, local, apply) => { const lt = (local && local.updatedAt) || 0, rt = (r && r.updatedAt) || 0; if (r && rt > lt) { apply(JSON.parse(JSON.stringify(r))); changed = true; } else if (local && lt > rt) cloudQueue(id); };
    take("profile", remote.profile, store.profile, v => { store.profile = v; });
    const dayIds = new Set(Object.keys(store.days).map(k => "d-" + k).concat(Object.keys(remote).filter(k => k.startsWith("d-"))));
    dayIds.forEach(id => take(id, remote[id], store.days[id.slice(2)], v => { store.days[id.slice(2)] = v; }));
    const wkIds = new Set(Object.keys(store.weeks).map(k => "w-" + k).concat(Object.keys(remote).filter(k => k.startsWith("w-"))));
    wkIds.forEach(id => take(id, remote[id], store.weeks[id.slice(2)], v => { store.weeks[id.slice(2)] = v; }));
    cloud.state = "on"; cloud.last = Date.now();
    if (changed || GAS) { saveLocal(); render(); } else syncLabel();
  } catch (e) { cloud.state = "error"; if (GAS) render(); else syncLabel(); }
}
function syncText() {
  return {
    init: "正在連線雲端備份…",
    none: PWA ? "資料目前只存在這支手機裡。設定下方的「同步到 Google 試算表」後，就會和試算表同步。" : "資料保存在這個瀏覽器中（目前無法使用雲端備份，建議定期匯出 JSON）。",
    on: cloud.mode === "gas" || cloud.mode === "sheet" ? "已同步到妳 Google 雲端硬碟裡的「A LITTLE RITUAL 資料」試算表，換裝置開啟也找得回來。" : "已同步到你在 Claude 上的私人備份，換裝置開啟也找得回來。",
    error: "雲端備份暫時連不上，資料仍安全保存在這個瀏覽器中。"
  }[cloud.state] + (lsOK ? "" : " 注意：此瀏覽器不允許本機儲存。");
}
function syncLabel() { document.querySelectorAll("[data-sync]").forEach(el => { el.textContent = syncText(); }); }

/* ---------- 星座 ---------- */
const BOUND = [[1, 20, "aquarius"], [2, 19, "pisces"], [3, 21, "aries"], [4, 20, "taurus"], [5, 21, "gemini"], [6, 22, "cancer"], [7, 23, "leo"], [8, 23, "virgo"], [9, 23, "libra"], [10, 24, "scorpio"], [11, 23, "sagittarius"], [12, 22, "capricorn"]];
function signOf(dateStr) { const d = parse(dateStr), m = d.getMonth() + 1, day = d.getDate(); let s = "capricorn"; BOUND.forEach(b => { if (m > b[0] || (m === b[0] && day >= b[1])) s = b[2]; }); return s; }
const signById = id => D.SIGNS.find(s => s.id === id) || D.SIGNS[0];
function horoscope(signId, date) {
  const s = signById(signId), H = D.HORO_SHARED, r = rng("horo|" + signId + "|" + date);
  const mix = (own, shared) => r() < .55 ? pick(own, r) : pick(shared, r);
  const score = () => 2 + Math.floor(r() * 4);
  return {
    overall: mix(s.overall, H.overall), work: mix(s.work, H.work), love: mix(s.love, H.love), money: mix(s.money, H.money),
    color: pick(D.LUCKY_COLORS, r), num: 1 + Math.floor(r() * 49),
    dos: pickN(s.do, 1, r).concat(pickN(H.do, 2, r)), donts: pickN(s.dont, 1, r).concat(pickN(H.dont, 2, r)),
    remind: mix(s.remind, H.remind), sc: { overall: score(), work: score(), love: score(), money: score() }
  };
}
const starRow = n => "★".repeat(n) + "☆".repeat(5 - n);

/* ---------- 塔羅 ---------- */
const cardById = id => D.TAROT.find(c => c.id === id);
function composeReading(c, rev, date) {
  const r = rng("tarot|" + date + "|" + c.id + "|" + rev);
  let work, people, growth;
  if (c.arcana === "major") { work = c.work; people = c.people; growth = c.growth; }
  else { const S = D.SUITS[c.suit]; work = pick(rev ? S.workR : S.work, r); people = pick(rev ? S.peopleR : S.people, r); growth = pick(rev ? S.growthR : S.growth, r); }
  return { message: rev ? c.rev : c.up, work, people, growth, question: pick(D.TAROT_QUESTIONS, r), advice: pick(D.TAROT_ADVICE, r), silly: pick(D.TAROT_SILLY, r) };
}
function doDraw(date, card, mode) {
  const d = dayW(date);
  if (d.tarot) { toast("今天已經抽過牌了，結果會好好保存。"); return false; }
  const rev = rand() < 0.5;
  d.tarot = { id: card.id, rev, mode, at: Date.now(), reading: composeReading(card, rev, date) };
  touchDay(date); return true;
}
function tcHTML(c, rev, flipped, cls) { return '<div class="tc ' + (flipped ? "flipped " : "") + (rev ? "rev " : "") + (cls || "") + '"><div class="inner"><div class="backf">' + A.cardBack() + '</div><div class="face">' + (c ? A.cardFace(c) : "") + "</div></div></div>"; }

/* ---------- 狀態與路由 ---------- */
const VIEWS = [
  { id: "today", zh: "今日", en: "Today", g: "☉" }, { id: "horoscope", zh: "星座", en: "Horoscope", g: "✧" },
  { id: "tarot", zh: "塔羅", en: "Tarot", g: "☽" }, { id: "todo", zh: "待辦", en: "To Do", g: "✓" },
  { id: "journal", zh: "日記", en: "Journal", g: "✎" }, { id: "collection", zh: "收藏", en: "Collection", g: "❀" },
  { id: "review", zh: "回顧", en: "Weekly", g: "◷" }, { id: "profile", zh: "設定", en: "Settings", g: "⚙" }
];
const ui = { view: "today", cur: todayStr(), setupStep: 0, draft: {}, spread: null, flipNow: false, horoSign: null, week: null, more: false, showRem: false, exportText: null };
function route() { const h = location.hash.replace("#", ""); ui.view = VIEWS.some(v => v.id === h) ? h : "today"; ui.more = false; render(); window.scrollTo(0, 0); }
window.addEventListener("hashchange", route);

/* ---------- 版面 ---------- */
function shell(inner) {
  const nav = VIEWS.map(v => '<a href="#' + v.id + '"' + (ui.view === v.id ? ' aria-current="page"' : "") + '><span class="g">' + sym(v.g) + "</span>" + v.zh + '<span class="e">' + v.en + "</span></a>").join("");
  const tabs = VIEWS.slice(0, 5).map(v => '<a href="#' + v.id + '"' + (ui.view === v.id ? ' aria-current="page"' : "") + '><span class="g">' + sym(v.g) + "</span>" + v.zh + "</a>").join("") +
    '<button data-act="more"' + (["collection", "review", "profile"].includes(ui.view) ? ' aria-current="page"' : "") + '><span class="g">' + sym("⋯") + "</span>更多</button>";
  const more = ui.more ? '<div class="more">' + VIEWS.slice(5).map(v => '<a href="#' + v.id + '"><span class="g">' + sym(v.g) + "</span>" + v.zh + ' <span class="en">' + v.en + "</span></a>").join("") + "</div>" : "";
  return '<div class="app"><aside class="side"><div class="brand">A LITTLE RITUAL<small>每天留一點時間，給自己。</small></div><nav class="nav" aria-label="主要導覽">' + nav + '</nav><div class="foot" data-sync>' + esc(syncText()) + "</div></aside>" +
    '<header class="topbar"><div class="brand">A LITTLE RITUAL</div><span class="en small">' + esc(store.profile ? store.profile.nickname : "") + "</span></header>" +
    '<main class="main" id="main">' + reminderBanner() + inner + "</main>" + '<nav class="tabbar" aria-label="分頁">' + tabs + "</nav>" + more + "</div>";
}
function head(zh, en, withDate) {
  return '<div class="head"><div><h1>' + zh + '</h1><span class="en">' + en + "</span></div>" + (withDate ? dateBar() : "") + "</div>" + (withDate && ui.cur !== todayStr() ? '<div class="past">你正在查看 <b>' + md(ui.cur) + '</b> 的紀錄。<button class="link" data-act="go-today">回到今天</button></div>' : "");
}
function dateBar() {
  const t = todayStr();
  return '<div class="datebar" role="group" aria-label="切換日期"><button data-act="prev-day" aria-label="前一天">‹</button><label class="sr" for="datepick">選擇日期</label><input type="date" id="datepick" value="' + ui.cur + '" max="' + t + '" data-act="pick-date"><button data-act="next-day" aria-label="後一天"' + (ui.cur >= t ? " disabled" : "") + ">›</button>" + (ui.cur !== t ? '<button class="today" data-act="go-today">今天</button>' : "") + "</div>";
}
function reminderBanner() {
  if (!ui.showRem || !store.profile) return "";
  return '<div class="banner" role="status"><span>' + esc(D.REMINDERS[store.profile.style] || D.REMINDERS.gentle) + '</span><a class="btn sm" href="#journal" data-act="rem-ok">開始</a><button class="link" style="color:#f4eedf" data-act="rem-ok">稍後</button></div>';
}

/* ---------- 首次設定 ---------- */
function setupView() {
  const s = ui.setupStep, d = ui.draft, steps = 5;
  const dots = '<div class="steps" aria-hidden="true">' + Array.from({ length: steps }, (_, i) => '<i class="' + (i <= s ? "on" : "") + '"></i>').join("") + "</div>";
  let body = "";
  if (s === 0) body = "<h2>先認識一下你</h2><p class='muted'>這本手帳只屬於你。想被怎麼稱呼呢？</p><label class='f' for='s-nick'>暱稱 Nickname</label><input type='text' id='s-nick' maxlength='20' value='" + esc(d.nickname || "") + "' placeholder='例如：小樹、Lu'>" +
    "<p class='small muted' style='margin-top:18px'>在其他裝置用過了嗎？<button class='link' data-act='open-import'>從 JSON 備份匯入</button>" + (PWA ? "，或<button class='link' data-act='open-sync'>連線到 Google 試算表</button>" : "") + "</p>";
  if (s === 1) body = "<h2>你的生日是？</h2><p class='muted'>用來判斷你的星座，不會傳送到任何外部服務。</p><label class='f' for='s-birth'>出生日期 Birthday</label><input type='date' id='s-birth' max='" + todayStr() + "' value='" + esc(d.birth || "") + "'>" + (d.birth ? signBox(signOf(d.birth)) : "");
  if (s === 2) {
    const auto = signOf(d.birth), cur = d.sign || auto;
    body = "<h2>這是你的星座</h2><p class='muted'>依照出生日期自動判斷。如果你出生在交界日，也可以自行調整。</p>" + signBox(cur, auto === cur ? "依生日自動判斷" : "已自行調整") +
      "<label class='f' for='s-sign'>星座 Sign</label><select id='s-sign'>" + D.SIGNS.map(x => "<option value='" + x.id + "'" + (x.id === cur ? " selected" : "") + ">" + x.zh + " " + x.en + "（" + x.range + "）</option>").join("") + "</select>";
  }
  if (s === 3) body = "<h2>每天什麼時候提醒你？</h2><p class='muted'>到了這個時間，如果手帳開著，會溫柔地提醒你留點時間給自己。</p><label class='f' for='s-time'>每日提醒時間 Reminder</label><input type='time' id='s-time' value='" + esc(d.remindTime || "21:30") + "'>" +
    "<p class='note'>瀏覽器網頁的限制：只有當這個頁面開著時才能提醒；關閉頁面後無法推播通知。</p>";
  if (s === 4) {
    const st = d.style || "gentle";
    const opts = [["gentle", "溫柔", "早安，今天也慢慢來就好。"], ["rational", "理性", "先決定今天的三件重點。"], ["humor", "幽默", "咖啡還沒喝之前，請勿做任何重大決定。"], ["direct", "直接", "選三件事，開始做。"]];
    body = "<h2>你希望怎麼被提醒？</h2><p class='muted'>問候語與提醒會換成這個語氣，之後隨時可以改。</p><div class='choice' role='radiogroup'>" + opts.map(o => "<label><input type='radio' name='s-style' value='" + o[0] + "'" + (o[0] === st ? " checked" : "") + "><span><b>" + o[1] + "</b><span class='s'>「" + o[2] + "」</span></span></label>").join("") + "</div>";
  }
  const nav = '<div style="display:flex;justify-content:space-between;margin-top:26px;gap:10px">' + (s > 0 ? '<button class="btn ghost" data-act="setup-back">上一步</button>' : "<span></span>") +
    '<button class="btn" data-act="setup-next">' + (s === steps - 1 ? "完成，進入手帳" : "下一步") + "</button></div>";
  return '<div class="setup"><div class="brand">A LITTLE RITUAL<small>每天留一點時間，給自己。</small></div>' + dots + '<div class="card orn">' + body + nav + '<p class="small muted" id="setup-err" role="alert" style="margin:10px 0 0"></p></div></div>';
}
function signBox(id, note) { const s = signById(id); return '<div class="signbox"><div class="sigil">' + sym(s.sym) + "</div><div><b style='font-family:var(--zh-serif);font-size:20px'>" + s.zh + '</b> <span class="en">' + s.en + "</span><div class='small muted'>" + s.range + "・" + s.el + "・守護星 " + s.ruler + (note ? "・" + note : "") + "</div><div class='small'>" + s.trait + "</div></div></div>"; }
function setupCollect() {
  const d = ui.draft, s = ui.setupStep, q = id => document.getElementById(id);
  if (s === 0) { d.nickname = q("s-nick").value.trim(); if (!d.nickname) return "請輸入暱稱。"; }
  if (s === 1) { d.birth = q("s-birth").value; if (!d.birth) return "請選擇出生日期。"; if (d.birth > todayStr()) return "出生日期不能晚於今天。"; if (d.autoFrom !== d.birth) { d.sign = signOf(d.birth); d.autoFrom = d.birth; } }
  if (s === 2) d.sign = q("s-sign").value;
  if (s === 3) { d.remindTime = q("s-time").value || ""; }
  if (s === 4) { const c = document.querySelector("input[name=s-style]:checked"); d.style = c ? c.value : "gentle"; }
  return "";
}

/* ---------- 首頁 ---------- */
function greeting() {
  const h = new Date().getHours(), b = h >= 5 && h < 11 ? "morning" : h < 17 && h >= 11 ? "afternoon" : h >= 17 && h < 22 ? "evening" : "night";
  const pool = (D.GREETINGS[store.profile.style] || D.GREETINGS.gentle)[b];
  return esc(pick(pool, rng("greet|" + todayStr() + b))).replace("{n}", "<b>" + esc(store.profile.nickname) + "</b>");
}
function todayView() {
  const date = ui.cur, dt = parse(date), d = dayR(date), p = store.profile, s = signById(p.sign), h = horoscope(p.sign, date), isToday = date === todayStr();
  const done = d.todos.filter(t => t.done).length, tot = d.todos.length, pct = tot ? Math.round(done / tot * 100) : 0;
  const oracle = pick(D.ORACLES, rng("oracle|" + date));
  const tarot = d.tarot ? cardById(d.tarot.id) : null;
  const tarotHTML = tarot ? '<div class="minitarot">' + tcHTML(tarot, d.tarot.rev, true) + '<div><b style="font-family:var(--zh-serif);font-size:19px">' + tarot.zh + '</b> <span class="pill ' + (d.tarot.rev ? "" : "gold") + '">' + (d.tarot.rev ? "逆位" : "正位") + '</span><div class="en">' + tarot.en + '</div><div class="kw">' + (d.tarot.rev ? tarot.kwRev : tarot.kwUp).split("・").map(k => "<span>" + k + "</span>").join("") + '</div><a class="link" href="#tarot">看完整解讀</a></div></div>'
    : isToday ? '<p class="muted">今天的牌還在牌堆裡等你。</p><a class="btn gold" href="#tarot">抽今日的牌</a>' : '<p class="muted">這一天沒有抽牌紀錄。</p>';
  const list = d.todos.slice().sort(todoSort).slice(0, 4).map(t => '<li class="' + (t.done ? "done" : "") + '"><span style="color:var(--gold)">' + (t.done ? "✓" : "○") + "</span>" + esc(t.text) + "</li>").join("");
  const jm = d.journal.morning, je = d.journal.evening;
  const moods = D.MOODS.map(m => '<button class="mood" data-act="mood" data-id="' + m.id + '" aria-pressed="' + (d.mood === m.id) + '"><b>' + sym(m.sym) + "</b>" + m.zh + "</button>").join("");
  return '<section class="hero"><div class="card orn" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px"><div><div class="date">' + (dt.getMonth() + 1) + "月" + dt.getDate() + "日 星期" + WD[dt.getDay()] + "<small>" + WDE[dt.getDay()] + ", " + ME[dt.getMonth()] + " " + dt.getDate() + ", " + dt.getFullYear() + '</small></div><p class="greet">' + (isToday ? greeting() : "回到 " + md(date) + " 這一天。") + "</p></div>" + dateBar() + "</div>" +
    '<div class="oracle"><span class="lbl">Oracle of the Day ・ 今日神諭</span><q>' + esc(oracle) + "</q>" + '<svg viewBox="-60 -60 120 120">' + A.glyph("moon", 0, 0, 1) + "</svg></div></section>" +
    (date !== todayStr() ? '<div class="past">你正在查看 <b>' + md(date) + '</b> 的紀錄。<button class="link" data-act="go-today">回到今天</button></div>' : "") +
    '<section class="grid dash">' +
    '<article class="card c-horo"><h3>今日星座運勢 <span class="en">Horoscope</span></h3><div class="signhead" style="gap:14px"><div class="sigil" style="width:58px;height:58px;font-size:28px">' + sym(s.sym) + '</div><div><b>' + s.zh + '</b> <span class="stars" aria-label="整體 ' + h.sc.overall + ' 顆星">' + starRow(h.sc.overall) + "</span><p style='margin:4px 0 0'>" + esc(h.overall) + '</p></div></div><div class="kv"><span>幸運色 <i class="swatch" style="background:' + h.color.c + '"></i>' + h.color.n + "</span><span>幸運數字 <b>" + h.num + '</b></span></div><p class="small muted" style="margin-top:10px">今日提醒：' + esc(h.remind) + '</p><a class="link" href="#horoscope">看完整運勢</a></article>' +
    '<article class="card c-tarot"><h3>今日塔羅 <span class="en">Tarot</span></h3>' + tarotHTML + "</article>" +
    '<article class="card c-todo"><h3>待辦進度 <span class="en">To Do</span></h3><div style="display:flex;gap:16px;align-items:center"><div class="ring" style="--p:' + pct + '"><span>' + pct + '%</span></div><div><b>' + done + " / " + tot + '</b> 已完成<div class="small muted">' + (tot ? (done === tot ? "全部完成，好好休息。" : "一件一件來就好。") : "今天還沒有待辦。") + '</div></div></div><ul class="miniList">' + list + '</ul><a class="link" href="#todo">' + (tot ? "打開清單" : "建立今天的清單") + "</a></article>" +
    '<article class="card c-journal"><h3>六分鐘日記 <span class="en">Journal</span></h3><div class="status"><span class="dot ' + (jm.done ? "on" : "") + '">' + (jm.done ? "✓" : "") + "</span><div><b>早晨三分鐘</b><div class='small muted'>" + (jm.done ? "已完成" : jm.a.some(x => x.trim()) ? "草稿已保存" : "尚未書寫") + '</div></div></div><div class="status"><span class="dot ' + (je.done ? "on" : "") + '">' + (je.done ? "✓" : "") + "</span><div><b>夜晚三分鐘</b><div class='small muted'>" + (je.done ? "已完成" : je.a.some(x => x.trim()) ? "草稿已保存" : "尚未書寫") + "</div></div></div>" + (d.reward ? '<p class="small" style="color:var(--gold)">今天得到了：' + esc((D.COLLECTIBLES.find(c => c.id === d.reward.id) || {}).zh || "") + "</p>" : "") + '<a class="link" href="#journal">打開日記</a></article>' +
    '<article class="card c-mood"><h3>今日心情與能量 <span class="en">Mood &amp; Energy</span></h3><div class="moods" role="group" aria-label="今日心情">' + moods + '</div><div class="energy"><label for="energy" class="small muted" style="white-space:nowrap">能量值</label><input type="range" id="energy" min="0" max="100" step="5" value="' + (d.energy == null ? 50 : d.energy) + '" data-act="energy"><output id="energy-out">' + (d.energy == null ? "—" : d.energy + "%") + "</output></div><p class='small muted' id='energy-tip'>" + energyTip(d.energy) + "</p></article>" +
    "</section>";
}
function energyTip(e) {
  if (e == null) return "滑動記錄今天的能量，我會幫你看看工作量。";
  if (e <= 30) return "能量偏低。今天建議 1～2 件必須完成的事就好，其餘的可以留給明天，或留給休息。";
  if (e <= 60) return "能量中等。3 件左右剛好，記得留一件給自己。";
  return "能量不錯！可以安排 4～5 件，但不需要把每一格都填滿。";
}
const recCount = e => e == null ? 5 : e <= 30 ? 2 : e <= 60 ? 3 : 5;

/* ---------- 星座頁 ---------- */
function horoscopeView() {
  const sid = ui.horoSign || store.profile.sign, s = signById(sid), h = horoscope(sid, ui.cur), mine = sid === store.profile.sign;
  const sec = (zh, en, html) => '<div class="horo-sec"><div class="t">' + zh + '<span class="en">' + en + "</span></div><div>" + html + "</div></div>";
  return head("每日星座", "Daily Horoscope", true) +
    '<div class="card orn"><div class="signhead"><div class="sigil">' + sym(s.sym) + '</div><div><h2>' + s.zh + ' <span class="en" style="font-size:20px">' + s.en + "</span></h2><div class='small muted'>" + s.range + "・" + s.el + "・守護星 " + s.ruler + (mine ? "・你的星座" : "") + "</div><p style='margin:6px 0 0'>" + s.trait + "</p></div></div>" +
    '<label class="f" for="horo-sign">看看其他星座</label><select id="horo-sign" data-act="horo-sign" style="max-width:320px">' + D.SIGNS.map(x => "<option value='" + x.id + "'" + (x.id === sid ? " selected" : "") + ">" + x.zh + " " + x.en + (x.id === store.profile.sign ? "（我的）" : "") + "</option>").join("") + "</select><hr class='rule'>" +
    sec("今日整體運勢", "Overall", '<span class="stars">' + starRow(h.sc.overall) + "</span><p>" + esc(h.overall) + "</p>") +
    sec("工作運勢", "Work", '<span class="stars">' + starRow(h.sc.work) + "</span><p>" + esc(h.work) + "</p>") +
    sec("感情與人際", "Love &amp; People", '<span class="stars">' + starRow(h.sc.love) + "</span><p>" + esc(h.love) + "</p>") +
    sec("財運", "Money", '<span class="stars">' + starRow(h.sc.money) + "</span><p>" + esc(h.money) + "</p>") +
    sec("幸運色與數字", "Lucky", '<div class="lucky"><div class="box"><div class="chip" style="background:' + h.color.c + '"></div><b>' + h.color.n + '</b><div class="small muted">今日幸運色</div></div><div class="box"><div class="big">' + h.num + '</div><div class="small muted">今日幸運數字</div></div></div>') +
    sec("今日適合", "Do", '<ul class="tick">' + h.dos.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>") +
    sec("今日不適合", "Don't", '<ul class="tick no">' + h.donts.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>") +
    sec("今日一句提醒", "Reminder", '<blockquote>' + esc(h.remind) + "</blockquote>") +
    '<p class="note">星座內容來自內建資料庫，依日期與星座輪替，僅供娛樂與自我反思，不是確定的預測。同一天內容固定不變。</p></div>';
}

/* ---------- 塔羅頁 ---------- */
function tarotView() {
  const date = ui.cur, d = dayR(date), isToday = date === todayStr();
  let main = "";
  if (d.tarot) {
    const c = cardById(d.tarot.id), R = d.tarot.reading, rev = d.tarot.rev;
    const flip = ui.flipNow; ui.flipNow = false;
    main = '<div class="card orn reading"><div class="tcwrap">' + tcHTML(c, rev, !flip, flip ? "anim" : "") + '<div style="text-align:center"><span class="pill orient ' + (rev ? "" : "gold") + '">' + (rev ? "逆位 Reversed" : "正位 Upright") + '</span><div class="small muted" style="margin-top:6px">' + (d.tarot.mode === "self" ? "親手抽出" : "系統抽出") + "・" + hm(d.tarot.at) + "</div></div></div><div>" +
      "<h2>" + c.zh + ' <span class="en" style="font-size:20px">' + c.en + "</span></h2>" + '<div class="small muted">' + (c.arcana === "major" ? "大阿爾克那 Major Arcana ・ " + c.roman : "小阿爾克那 Minor Arcana ・ " + D.SUITS[c.suit].zh + "（" + D.SUITS[c.suit].el + "）" + D.SUITS[c.suit].theme) + "</div>" +
      '<div class="kw">' + (rev ? c.kwRev : c.kwUp).split("・").map(k => "<span>" + k + "</span>").join("") + "</div>" +
      '<div class="rsec"><h4>牌義與今日訊息 <span class="en">Message</span></h4><p>' + esc(R.message) + "</p></div>" +
      '<div class="grid g3" style="margin-top:10px">' + [["工作", "Work", R.work], ["人際", "People", R.people], ["個人成長", "Growth", R.growth]].map(x => '<div class="rsec"><h4>' + x[0] + ' <span class="en">' + x[1] + "</span></h4><p class='small'>" + esc(x[2]) + "</p></div>").join("") + "</div>" +
      '<div class="rsec"><h4>值得思考的問題 <span class="en">Reflect</span></h4><blockquote>' + esc(R.question) + "</blockquote></div>" +
      '<div class="rsec"><h4>今日小建議 <span class="en">Advice</span></h4><p>' + esc(R.advice) + "</p></div>" +
      '<div class="silly"><b style="font-family:var(--zh-serif)">今日不負責任建議</b> <span class="en small">Irresponsible advice</span><p style="margin-bottom:0">' + esc(R.silly) + "</p></div>" +
      (isToday ? '<p class="small muted" style="margin-top:14px">今天的牌已經保存，明天再來抽新的一張。</p>' : "") + "</div></div>";
  } else if (!isToday) {
    main = '<div class="card orn"><p>這一天沒有抽牌紀錄。</p><p class="small muted">塔羅只能在當天抽，過去的日子就讓它保持原樣吧。</p><button class="btn ghost" data-act="go-today">回到今天抽牌</button></div>';
  } else if (ui.spread) {
    main = '<div class="card orn"><h3>靜下心，選一張讓你在意的牌 <span class="en">Choose a card</span></h3><p class="small muted">左右滑動，點一張牌翻開。抽出後就會保存，今天不能重抽。</p><div class="spread" role="list">' + ui.spread.map((ci, i) => '<button role="listitem" data-act="pick-card" data-i="' + i + '" aria-label="第 ' + (i + 1) + ' 張牌">' + '<div class="tc">' + '<div class="inner"><div class="backf">' + A.cardBack() + "</div></div></div></button>").join("") + '</div><button class="link" data-act="cancel-spread">改由系統抽牌</button></div>';
  } else {
    main = '<div class="card orn" style="text-align:center"><div style="width:150px;margin:0 auto 14px">' + tcHTML(null, false, false) + '</div><h3 style="justify-content:center">今天想怎麼抽牌？</h3><p class="muted">每天抽一張，正位或逆位都有它想說的話。</p><div class="drawpick" style="justify-content:center"><button class="btn" data-act="spread">自己抽牌</button><button class="btn ghost" data-act="auto-draw">由系統抽牌</button></div></div>';
  }
  const hist = Object.keys(store.days).filter(k => store.days[k].tarot).sort().reverse();
  const histHTML = hist.length ? '<div class="hist">' + hist.map(k => { const t = store.days[k].tarot, c = cardById(t.id); return c ? '<button data-act="goto-date" data-date="' + k + '" data-view="tarot">' + tcHTML(c, t.rev, true) + '<span><b style="font-size:14px">' + c.zh + "</b><span class='d'>" + (t.rev ? "逆位" : "正位") + "</span><br><span class='d'>" + md(k) + "</span></span></button>" : ""; }).join("") + "</div>" : '<p class="muted small">還沒有抽牌紀錄。</p>';
  return head("每日塔羅", "Daily Tarot", true) + main + '<h2 class="orn-title" style="margin-top:34px">抽牌紀錄 <span class="en" style="font-size:16px">History ・ ' + hist.length + "</span></h2>" + histHTML +
    '<p class="note">78 張牌與解讀來自內建資料庫，僅供娛樂與自我反思。</p>';
}

/* ---------- 待辦頁 ---------- */
const CATS = [["must", "必須完成", "Must do"], ["hope", "希望完成", "Hope to"], ["self", "留給自己的事", "For myself"]];
const PRI = { 1: "高", 2: "中", 3: "低" };
const todoSort = (a, b) => (a.done - b.done) || (a.pri - b.pri) || (a.createdAt - b.createdAt);
function todoView() {
  const date = ui.cur, d = dayR(date), done = d.todos.filter(t => t.done).length, tot = d.todos.length, rec = recCount(d.energy);
  const cats = CATS.map(c => { const items = d.todos.filter(t => t.cat === c[0]).sort(todoSort);
    return '<div class="cat"><h3>' + c[1] + ' <span class="en">' + c[2] + '</span><span class="small muted">' + items.filter(t => t.done).length + "/" + items.length + "</span></h3>" +
      (items.length ? items.map(t => '<div class="todo ' + (t.done ? "done" : "") + '"><button class="chk" role="checkbox" aria-checked="' + t.done + '" aria-label="完成 ' + esc(t.text) + '" data-act="todo-toggle" data-id="' + t.id + '">' + (t.done ? "✓" : "") + '</button><input class="txt" type="text" value="' + esc(t.text) + '" aria-label="待辦內容" data-act="todo-text" data-id="' + t.id + '" maxlength="80"><select aria-label="優先順序" data-act="todo-pri" data-id="' + t.id + '">' + [1, 2, 3].map(p => "<option value='" + p + "'" + (t.pri === p ? " selected" : "") + ">優先：" + PRI[p] + "</option>").join("") + '</select><button class="iconbtn" title="移到隔天" aria-label="移到隔天" data-act="todo-later" data-id="' + t.id + '">↷</button><button class="iconbtn" title="刪除" aria-label="刪除" data-act="todo-del" data-id="' + t.id + '">✕</button></div>').join("") : '<p class="small muted" style="margin:4px 0">還沒有項目。</p>') + "</div>"; }).join("");
  const over = tot > rec && d.energy != null ? '<p class="note">你今天排了 ' + tot + " 件，依照目前的能量，建議約 " + rec + " 件。可以把一件按「↷」移到隔天，沒有人會怪你。</p>" : "";
  let carry = "";
  for (let i = 1; i <= 14; i++) { const k = addDays(date, -i), pd = store.days[k]; if (pd && pd.todos && pd.todos.some(t => !t.done)) { const n = pd.todos.filter(t => !t.done && !d.todos.some(x => x.from === t.id)).length; if (n) carry = '<button class="btn ghost sm" data-act="carry" data-from="' + k + '">帶入 ' + md(k) + " 未完成的 " + n + " 件</button>"; break; } }
  const r = rng("sugg|" + date), sg = (d.energy != null && d.energy <= 30) ? [["self", 3], ["must", 1], ["hope", 1]] : [["must", 2], ["hope", 2], ["self", 2]];
  const sugg = sg.map(x => pickN(D.TODO_SUGGEST[x[0]], x[1], r).map(t => '<button data-act="sugg-add" data-cat="' + x[0] + '" data-text="' + esc(t) + '"' + (d.todos.some(y => y.text === t) ? " disabled" : "") + ">＋ " + esc(t) + "</button>").join("")).join("");
  return head("今日待辦", "Today's List", true) +
    '<div class="grid todogrid" id="todo-grid"><div class="card orn"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><h3 style="margin:0">完成進度 <span class="en">Progress</span></h3><span><b>' + done + " / " + tot + "</b>（" + (tot ? Math.round(done / tot * 100) : 0) + '%）</span></div><div class="prog"><i style="width:' + (tot ? done / tot * 100 : 0) + '%"></i></div>' + cats +
    '<form class="addrow" data-act="todo-add"><label class="sr" for="t-text">新增待辦</label><input type="text" id="t-text" placeholder="寫下一件事…" maxlength="80"><select id="t-cat" aria-label="分類">' + CATS.map(c => "<option value='" + c[0] + "'>" + c[1] + "</option>").join("") + '</select><select id="t-pri" aria-label="優先順序"><option value="1">優先：高</option><option value="2" selected>優先：中</option><option value="3">優先：低</option></select><button class="btn" type="submit">新增</button></form>' + over + "</div>" +
    '<div class="grid" style="align-content:start"><div class="card"><h3>今日能量 <span class="en">Energy</span></h3><div class="energy"><input type="range" id="energy" min="0" max="100" step="5" value="' + (d.energy == null ? 50 : d.energy) + '" data-act="energy" aria-label="能量值"><output id="energy-out">' + (d.energy == null ? "—" : d.energy + "%") + "</output></div><p class='small' id='energy-tip'>" + energyTip(d.energy) + "</p><p class='small muted'>建議 3～5 件就好，不必每天都完成很多事。</p></div>" +
    '<div class="card"><h3>系統建議 <span class="en">Ideas</span></h3><p class="small muted">點一下加入清單，加入後可以直接修改文字。</p><div class="sugg">' + sugg + "</div>" + (carry ? '<hr class="rule" style="margin:16px 0">' + carry : "") + "</div></div></div>";
}

/* ---------- 日記頁 ---------- */
const JQ = {
  morning: [["今天有什麼值得感謝的事？", "可以很小，例如：早上的陽光剛好照進來。"], ["今天怎麼做，會讓這一天更好？", "一個具體、做得到的小動作。"], ["今天我想成為怎樣的自己？", "例如：一個不急著回答的人。"]],
  evening: [["今天發生了哪三件好事？", "1.\n2.\n3."], ["今天有什麼地方可以做得更好？", "不是責備，是溫柔的觀察。"], ["今天有什麼情緒或想法，是我還沒好好整理的？", "不必整理好，也不必正向。誠實寫下來就好。"]]
};
function journalView() {
  const date = ui.cur, d = dayR(date);
  const block = (k, zh, en, startN) => { const j = d.journal[k];
    return '<section class="paper" style="margin-bottom:22px"><h2>' + zh + ' <span class="en" style="font-size:19px">' + en + "</span></h2>" + JQ[k].map((q, i) => '<div class="q"><b>' + (startN + i) + "</b><label for='j-" + k + i + "'>" + q[0] + "</label></div><textarea id='j-" + k + i + "' rows='3' data-act='journal' data-k='" + k + "' data-i='" + i + "' placeholder='" + esc(q[1]) + "'>" + esc(j.a[i]) + "</textarea>").join("") +
      '<div class="foot"><span id="js-' + k + '">' + (j.savedAt ? "草稿已自動儲存 " + hm(j.savedAt) : "書寫時會自動儲存") + "</span>" + (j.done ? '<span><span class="pill ok">已完成 ✓ ' + (j.doneAt ? hm(j.doneAt) : "") + '</span> <button class="link" data-act="j-undone" data-k="' + k + '">標回草稿</button></span>' : '<button class="btn" data-act="j-done" data-k="' + k + '">完成' + zh.replace("Morning", "") + "</button>") + "</div></section>"; };
  const past = Object.keys(store.days).filter(k => { const j = store.days[k].journal; return j && ["morning", "evening"].some(x => j[x] && j[x].a && j[x].a.some(a => a && a.trim())); }).sort().reverse();
  const pastHTML = past.length ? past.map(k => { const j = fixDay(store.days[k], k).journal, snip = j.morning.a.concat(j.evening.a).find(a => a.trim()) || ""; return '<button data-act="goto-date" data-date="' + k + '" data-view="journal"' + (k === date ? ' aria-current="true"' : "") + "><b>" + md(k) + "</b> <span class='small'>" + (j.morning.done ? "☼" : "·") + (j.evening.done ? "☾" : "·") + "</span><span class='s'>" + esc(snip.slice(0, 60)) + "</span></button>"; }).join("") : '<p class="small muted">寫下第一篇之後，會出現在這裡。</p>';
  return head("六分鐘日記", "The Six-Minute Journal", true) + '<div class="jgrid"><div>' + block("morning", "早晨三分鐘", "Morning", 1) + block("evening", "夜晚三分鐘", "Evening", 4) +
    '<p class="note">不需要每天保持正向。這裡允許任何情緒，寫下來，就是一種整理。完成早晨與夜晚日記，會得到一個小小的收藏品。</p></div><aside class="card"><h3>過往日記 <span class="en">Archive</span></h3><div class="past-list">' + pastHTML + "</div></aside></div>";
}

/* ---------- 收藏頁 ---------- */
function collectionView() {
  const got = Object.keys(store.days).filter(k => store.days[k].reward).sort().reverse();
  const kinds = new Set(got.map(k => store.days[k].reward.id));
  const wall = got.length ? '<div class="wall">' + got.map(k => { const c = D.COLLECTIBLES.find(x => x.id === store.days[k].reward.id) || D.COLLECTIBLES[0]; return '<div class="relicbox">' + A.collectible(c.id, 120) + '<div class="n">' + c.zh + '</div><div class="en small">' + c.en + '</div><div class="d">' + md(k) + "・" + c.kind + "</div></div>"; }).join("") + "</div>"
    : '<div class="card orn" style="text-align:center"><div style="opacity:.5">' + A.collectible("star", 110) + '</div><p>收藏牆還空著。</p><p class="small muted">在同一天完成早晨與夜晚日記，就會收到第一個收藏品。</p><a class="btn" href="#journal">去寫日記</a></div>';
  return head("我的收藏", "Cabinet of Little Things", false) + '<p class="muted">每完成一天的早晨與夜晚日記，就會收到一件小東西。這不是比賽，漏掉的日子也沒關係，收藏會一直在這裡。</p><p class="small" style="margin-bottom:18px">已收集 <b>' + got.length + "</b> 件・遇見過 <b>" + kinds.size + "</b> / " + D.COLLECTIBLES.length + " 種</p>" + wall;
}

/* ---------- 每週回顧 ---------- */
const weekOf = s => addDays(s, -((parse(s).getDay() + 6) % 7));
function reviewView() {
  const w = ui.week || weekOf(ui.cur), t = todayStr(), dates = Array.from({ length: 7 }, (_, i) => addDays(w, i)).filter(x => x <= t);
  const days = dates.map(k => [k, store.days[k] ? fixDay(store.days[k], k) : null]).filter(x => x[1]);
  const doneItems = []; days.forEach(([k, d]) => d.todos.filter(x => x.done).forEach(x => doneItems.push([k, x])));
  const mc = {}; days.forEach(([, d]) => { if (d.mood) mc[d.mood] = (mc[d.mood] || 0) + 1; });
  const moodRank = Object.keys(mc).sort((a, b) => mc[b] - mc[a]), maxM = moodRank.length ? mc[moodRank[0]] : 0;
  const top = moodRank.filter(m => mc[m] === maxM).map(m => D.MOODS.find(x => x.id === m).zh);
  const mDone = days.filter(([, d]) => d.journal.morning.done).length, eDone = days.filter(([, d]) => d.journal.evening.done).length;
  const selfDone = doneItems.filter(([, x]) => x.cat === "self").length, tarotN = days.filter(([, d]) => d.tarot).length;
  const energies = days.filter(([, d]) => d.energy != null).map(([, d]) => d.energy);
  const lowDays = days.filter(([, d]) => d.energy != null && d.energy <= 30);
  const facts = [];
  if (mDone || eDone) facts.push("寫了 " + mDone + " 篇早晨日記、" + eDone + " 篇夜晚日記。");
  if (doneItems.length) facts.push("完成了 " + doneItems.length + " 件待辦" + (selfDone ? "，其中 " + selfDone + " 件是留給自己的事" : "") + "。");
  if (lowDays.length) { const n = lowDays.reduce((s, [, d]) => s + d.todos.filter(x => x.done).length, 0); facts.push("有 " + lowDays.length + " 天能量偏低" + (n ? "，那些日子你仍然完成了 " + n + " 件事" : "，你選擇了休息，這也算數") + "。"); }
  if (tarotN) facts.push("抽了 " + tarotN + " 次牌，花時間和自己對話。");
  const selves = days.map(([k, d]) => [k, d.journal.morning.a[2]]).filter(x => x[1] && x[1].trim());
  const goods = days.map(([k, d]) => [k, d.journal.evening.a[0]]).filter(x => x[1] && x[1].trim());
  const W = weekW(w); // 讀取用，不會寫入直到使用者輸入
  const q = (k, txt) => "<blockquote>" + esc(txt).replace(/\n/g, "<br>") + '<span class="d">' + md(k) + "</span></blockquote>";
  const sec = (n, zh, en, html) => '<div class="card"><h3><span style="font-family:var(--serif);color:var(--gold)">' + n + "</span> " + zh + ' <span class="en">' + en + "</span></h3>" + html + "</div>";
  const end = addDays(w, 6), d0 = parse(w), d1 = parse(end);
  const empty = !days.length;
  return head("每週回顧", "Weekly Review", false) +
    '<div class="datebar" style="width:fit-content;margin-bottom:18px"><button data-act="prev-week" aria-label="上一週">‹</button><span style="padding:0 10px;white-space:nowrap">' + (d0.getMonth() + 1) + "/" + d0.getDate() + " – " + (d1.getMonth() + 1) + "/" + d1.getDate() + '</span><button data-act="next-week" aria-label="下一週"' + (end >= t ? " disabled" : "") + ">›</button></div>" +
    (empty ? '<div class="card orn"><p>這一週還沒有任何紀錄。</p><p class="small muted">回顧只會使用你實際寫下的日記與待辦，不會替你編造內容。</p></div>' : "") +
    '<div class="grid g2" style="margin-top:6px">' +
    sec("1", "本週完成的事情", "Done this week", doneItems.length ? '<ul class="tick">' + doneItems.map(([k, x]) => "<li>" + esc(x.text) + ' <span class="small muted">' + md(k) + "</span></li>").join("") + "</ul>" : '<p class="small muted">這週還沒有勾選完成的待辦。</p>') +
    sec("2", "本週出現最多的心情", "Mood", moodRank.length ? "<p>出現最多的是 <b>" + top.join("、") + "</b>（" + maxM + " 天）。</p><div class='bars'>" + moodRank.map(m => { const mm = D.MOODS.find(x => x.id === m); return '<div class="row"><span>' + mm.zh + '</span><span class="bar"><i style="width:' + (mc[m] / maxM * 100) + '%"></i></span><span>' + mc[m] + "</span></div>"; }).join("") + "</div>" + (energies.length ? "<p class='small muted'>平均能量 " + Math.round(energies.reduce((a, b) => a + b, 0) / energies.length) + "%</p>" : "") : '<p class="small muted">這週還沒有記錄心情，可以在首頁點選。</p>') +
    sec("3", "本週值得肯定自己的地方", "Credit yourself", (facts.length ? '<ul class="tick">' + facts.map(f => "<li>" + f + "</li>").join("") + "</ul>" : "") + (selves.length ? "<p class='small muted' style='margin-top:10px'>你這週想成為的自己：</p>" + selves.map(x => q(x[0], x[1])).join("") : "") + '<label class="f" for="w-praise">我想肯定自己的是…</label><textarea id="w-praise" rows="3" data-act="week" data-f="praise">' + esc(W.praise) + "</textarea>") +
    sec("4", "本週最想記住的事情", "Remember", (goods.length ? "<p class='small muted'>這週你記下的好事（點一下設為最想記住的）：</p>" + goods.map(x => '<button class="link" style="display:block;text-align:left;text-decoration:none;width:100%" data-act="w-remember" data-text="' + esc(x[1]) + '">' + q(x[0], x[1]) + "</button>").join("") : "<p class='small muted'>夜晚日記第 4 題的內容會出現在這裡。</p>") + '<label class="f" for="w-remember">最想記住的是…</label><textarea id="w-remember" rows="3" data-act="week" data-f="remember">' + esc(W.remember) + "</textarea>") +
    "</div>" + '<div class="card orn" style="margin-top:18px"><h3><span style="font-family:var(--serif);color:var(--gold)">5</span> 下週想留給自己的一件事 <span class="en">For next week</span></h3><textarea id="w-next" rows="2" data-act="week" data-f="next" placeholder="例如：週三晚上不排任何事。">' + esc(W.next) + '</textarea><p class="small muted" id="w-saved">輸入後自動儲存。</p></div>';
}

/* ---------- 設定 ---------- */
function profileView() {
  const p = store.profile, notif = "Notification" in window;
  const nperm = notif ? Notification.permission : "unsupported";
  return head("設定與備份", "Settings & Backup", false) + '<div class="grid g2">' +
    '<div class="card orn"><h3>個人資料 <span class="en">Profile</span></h3><form data-act="save-profile"><label class="f" for="p-nick">暱稱</label><input type="text" id="p-nick" maxlength="20" value="' + esc(p.nickname) + '"><label class="f" for="p-birth">出生日期</label><input type="date" id="p-birth" max="' + todayStr() + '" value="' + esc(p.birth) + '"><label class="f" for="p-sign">星座（依生日自動判斷：' + signById(signOf(p.birth)).zh + '）</label><select id="p-sign">' + D.SIGNS.map(x => "<option value='" + x.id + "'" + (x.id === p.sign ? " selected" : "") + ">" + x.zh + " " + x.en + "（" + x.range + "）</option>").join("") + '</select><label class="f" for="p-time">每日提醒時間</label><input type="time" id="p-time" value="' + esc(p.remindTime || "") + '">' + (GAS || cloud.mode === "sheet" ? '<label style="display:flex;gap:10px;align-items:center;margin-top:14px"><input type="checkbox" id="p-email"' + (p.emailRemind !== false ? " checked" : "") + ' style="width:20px;height:20px;accent-color:var(--green)">每天在提醒時間寄 Email 提醒我（當天日記都寫完就不寄）</label>' : "") + '<label class="f" for="p-style">提醒風格</label><select id="p-style">' + [["gentle", "溫柔"], ["rational", "理性"], ["humor", "幽默"], ["direct", "直接"]].map(o => "<option value='" + o[0] + "'" + (p.style === o[0] ? " selected" : "") + ">" + o[1] + "</option>").join("") + '</select><div style="margin-top:18px"><button class="btn" type="submit">儲存設定</button></div></form>' +
    '<p class="note">提醒的運作方式：手帳開著時，到了提醒時間會在頁面上方出現提醒。' + (notif ? (nperm === "granted" ? "已允許瀏覽器通知，頁面開著時也會跳出系統通知。" : nperm === "denied" ? "瀏覽器通知已被封鎖。" : '<button class="link" data-act="notif">允許瀏覽器通知</button>（如果目前環境不支援，會告訴你）。') : "此環境不支援瀏覽器通知。") + (GAS ? "關閉網頁後，可以改用每日 Email 提醒（Google 的排程會在設定時間前後 15 分鐘內寄出）。" : "關閉網頁後無法推播提醒，這是網頁 App 的限制。") + "</p></div>" +
    '<div class="grid" style="align-content:start"><div class="card"><h3>資料保存 <span class="en">Storage</span></h3><p class="small" data-sync>' + esc(syncText()) + '</p><p class="small muted">所有日記、塔羅、待辦都依日期分開保存，不同日期不會互相覆蓋。</p></div>' +
    (PWA ? syncCard() : "") + '<div class="card"><h3>匯出備份 <span class="en">Export</span></h3><p class="small muted">匯出全部資料為 JSON 檔。</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" data-act="export-dl">下載 JSON</button><button class="btn ghost" data-act="export-copy">複製 JSON</button>' + (GAS ? '<button class="btn ghost" data-act="export-drive">存到 Google 雲端硬碟</button>' : "") + '</div>' + (ui.exportText ? '<label class="f" for="exp-text">備份內容（可全選後複製保存）</label><textarea class="code" id="exp-text" readonly>' + esc(ui.exportText) + "</textarea>" : "") + "</div>" +
    '<div class="card"><h3>匯入備份 <span class="en">Import</span></h3><button class="btn ghost" data-act="open-import">選擇檔案或貼上 JSON</button><p class="small muted">匯入會與現有資料合併：同一天的資料以較新的版本為準。</p></div>' +
    '<div class="card"><h3>清除資料 <span class="en">Reset</span></h3><p class="small muted">刪除這本手帳的所有內容。建議先匯出備份。</p><button class="btn danger" data-act="reset">清除所有資料</button></div></div></div>' +
    '<p class="note" style="margin-top:22px">星座與塔羅內容來自內建資料庫，沒有連接即時占星或 AI 服務，僅供娛樂與自我反思。</p>';
}

function syncCard() {
  const c = syncCfg() || {};
  return '<div class="card"><h3>同步到 Google 試算表 <span class="en">Sync</span></h3><p class="small muted">貼上 GAS「任何人」部署的網址，以及在編輯器執行 createSyncKey 得到的金鑰。</p><label class="f" for="sy-url">同步網址（結尾是 /exec）</label><input type="text" id="sy-url" inputmode="url" autocomplete="off" value="' + esc(c.url || "") + '"><label class="f" for="sy-key">同步金鑰</label><input type="text" id="sy-key" autocomplete="off" value="' + esc(c.key || "") + '"><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button class="btn" data-act="sync-save">連線並同步</button>' + (c.url ? '<button class="btn ghost" data-act="sync-off">停止同步</button>' : "") + '</div><p class="small" id="sy-msg" role="status"></p></div>';
}
async function syncSave() {
  const url = document.getElementById("sy-url").value.trim(), key = document.getElementById("sy-key").value.trim(), msg = document.getElementById("sy-msg");
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(url)) { msg.textContent = "網址格式不對，應該是 https://script.google.com/macros/s/…/exec"; return; }
  if (!key) { msg.textContent = "請貼上同步金鑰。"; return; }
  msg.textContent = "連線中…";
  try { await remoteCall({ op: "ping" }, { url, key }); }
  catch (e) { msg.textContent = e && e.code === "bad_key" ? "金鑰不正確。" : "連不上，請確認網址、部署的存取權是「任何人」，以及網路連線。"; return; }
  try { localStorage.setItem("alr:sync", JSON.stringify({ url, key })); } catch (e) { msg.textContent = "這個瀏覽器無法保存設定。"; return; }
  cloud.state = "init"; msg.textContent = "已連線，正在同步…";
  await initCloud();
  if (store.profile) { Object.keys(store.days).forEach(k => cloudQueue("d-" + k)); cloudQueue("profile"); }
  closeModal(); render(); toast(cloud.state === "on" ? "同步完成" : "同步時發生問題，請稍後再試");
}

/* ---------- 彈窗 ---------- */
function modal(html, cls) { closeModal(); const m = document.createElement("div"); m.className = "modal"; m.id = "modal"; m.innerHTML = '<div class="box ' + (cls || "") + '" role="dialog" aria-modal="true">' + html + "</div>"; document.body.appendChild(m); const f = m.querySelector("button,textarea,input"); if (f) f.focus(); }
function closeModal() { const m = document.getElementById("modal"); if (m) m.remove(); }
function rewardModal(date) {
  const r = store.days[date].reward, c = D.COLLECTIBLES.find(x => x.id === r.id);
  modal('<p class="en">A little something for you</p>' + A.collectible(c.id, 150) + '<h2 style="margin-top:8px">' + c.zh + '</h2><p class="en">' + c.en + '</p><p>完成了 ' + md(date) + " 的早晨與夜晚日記，這件「" + c.kind + "」放進你的收藏牆了。</p><div class='row'><a class='btn' href='#collection' data-act='close-modal'>看看收藏牆</a><button class='btn ghost' data-act='close-modal'>好</button></div>");
}
function importModal() {
  modal('<h2>匯入備份</h2><p class="small muted">選擇先前匯出的 JSON 檔，或直接貼上內容。</p><label class="f" for="imp-file">JSON 檔案</label><input type="file" id="imp-file" accept="application/json,.json"><label class="f" for="imp-text">或貼上 JSON</label><textarea class="code" id="imp-text"></textarea><p class="small" id="imp-err" role="alert" style="color:var(--danger)"></p><div class="row"><button class="btn" data-act="do-import">匯入</button><button class="btn ghost" data-act="close-modal">取消</button></div>', "left");
}

/* ---------- 匯出／匯入 ---------- */
function exportJSON() { return JSON.stringify({ app: "a-little-ritual", version: 1, exportedAt: new Date().toISOString(), profile: store.profile, days: store.days, weeks: store.weeks }, null, 2); }
function doImport(text) {
  let o; try { o = JSON.parse(text); } catch (e) { return "這不是有效的 JSON。"; }
  if (!o || o.app !== "a-little-ritual" || typeof o.days !== "object") return "這個檔案不是 A LITTLE RITUAL 的備份。";
  let n = 0;
  const merge = (bag, key, val, prefix) => { if (!val || typeof val !== "object") return; const cur = bag[key]; if (!cur || (val.updatedAt || 0) >= (cur.updatedAt || 0)) { bag[key] = Object.assign({}, val, { updatedAt: Math.max(val.updatedAt || 0, 1) }); cloudQueue(prefix + key); n++; } };
  Object.keys(o.days).forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k)) merge(store.days, k, fixDay(o.days[k], k), "d-"); });
  Object.keys(o.weeks || {}).forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k)) merge(store.weeks, k, o.weeks[k], "w-"); });
  if (o.profile && o.profile.nickname && (!store.profile || (o.profile.updatedAt || 0) >= (store.profile.updatedAt || 0))) { store.profile = Object.assign({}, o.profile); cloudQueue("profile"); }
  saveLocal(); toast("匯入完成，更新了 " + n + " 筆紀錄。"); return "";
}

/* ---------- 提醒 ---------- */
function syncReminder() { if (!store.profile) return; if (!GAS && cloud.mode === "sheet") { remoteCall({ op: "setReminder", time: store.profile.emailRemind !== false ? (store.profile.remindTime || "") : "" }).catch(() => { }); return; } if (!GAS) return; const p = store.profile; gasCall("setReminder", p.emailRemind !== false ? (p.remindTime || "") : "").then(() => { }, () => toast("Email 提醒設定失敗，請到設定頁再儲存一次。")); }
function remKey() { return "alr:rem:" + todayStr(); }
function checkReminder() {
  const p = store.profile; if (!p || !p.remindTime) return;
  const now = new Date(), t = pad(now.getHours()) + ":" + pad(now.getMinutes());
  let seen = false; try { seen = !!localStorage.getItem(remKey()); } catch (e) { seen = ui.remSeen === todayStr(); }
  if (seen || t < p.remindTime) return;
  const d = dayR(todayStr()); if (d.journal.morning.done && d.journal.evening.done) return;
  try { localStorage.setItem(remKey(), "1"); } catch (e) { ui.remSeen = todayStr(); }
  ui.showRem = true; render();
  try { if ("Notification" in window && Notification.permission === "granted") new Notification("A LITTLE RITUAL", { body: D.REMINDERS[p.style] || D.REMINDERS.gentle }); } catch (e) { }
}

/* ---------- 繪製 ---------- */
function render() {
  if (!store.profile && (GAS || (PWA && syncCfg())) && cloud.state === "init") { root.innerHTML = '<p style="padding:60px 20px;text-align:center;font-family:var(--serif)">A LITTLE RITUAL<br><small class="muted">正在從 Google 雲端硬碟讀取你的手帳…</small></p>'; return; }
  if (!store.profile) { root.innerHTML = setupView(); return; }
  const v = { today: todayView, horoscope: horoscopeView, tarot: tarotView, todo: todoView, journal: journalView, collection: collectionView, review: reviewView, profile: profileView }[ui.view] || todayView;
  root.innerHTML = shell(v());
  root.querySelectorAll("textarea[data-act=journal],textarea[data-act=week]").forEach(grow);
  const anim = root.querySelector(".tc.anim"); if (anim) requestAnimationFrame(() => requestAnimationFrame(() => anim.classList.add("flipped")));
  document.title = (VIEWS.find(x => x.id === ui.view) || VIEWS[0]).zh + "・A LITTLE RITUAL";
}
function grow(el) { el.style.height = "auto"; el.style.height = Math.max(el.scrollHeight, 102) + "px"; }
function setDate(s) { const t = todayStr(); ui.cur = s > t ? t : s; ui.spread = null; render(); }

/* ---------- 事件 ---------- */
const timers = {};
function debounce(key, fn, ms) { clearTimeout(timers[key]); timers[key] = setTimeout(fn, ms); }
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (a && GAS) { e.preventDefault(); const h = a.getAttribute("href"); if (location.hash === h) route(); else location.hash = h; }
  const el = e.target.closest("[data-act]");
  if (e.target.classList && e.target.classList.contains("modal")) { closeModal(); return; }
  if (ui.more && !e.target.closest(".more") && !(el && el.dataset.act === "more")) { ui.more = false; render(); }
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;
  switch (act) {
    case "more": ui.more = !ui.more; render(); break;
    case "setup-next": { const err = setupCollect(); if (err) { document.getElementById("setup-err").textContent = err; return; }
      if (ui.setupStep < 4) { ui.setupStep++; render(); } else { const d = ui.draft; store.profile = { nickname: d.nickname, birth: d.birth, sign: d.sign || signOf(d.birth), remindTime: d.remindTime || "", style: d.style || "gentle", createdAt: Date.now(), updatedAt: Date.now() }; if (GAS) store.profile.emailRemind = true; saveLocal(); cloudQueue("profile"); syncReminder(); location.hash = "#today"; route(); checkReminder(); toast("歡迎，" + d.nickname + "。手帳已經準備好了。"); } break; }
    case "setup-back": setupCollect(); ui.setupStep = Math.max(0, ui.setupStep - 1); render(); break;
    case "prev-day": setDate(addDays(ui.cur, -1)); break;
    case "next-day": setDate(addDays(ui.cur, 1)); break;
    case "go-today": setDate(todayStr()); break;
    case "goto-date": ui.cur = el.dataset.date; if (el.dataset.view && ui.view !== el.dataset.view) location.hash = "#" + el.dataset.view; else render(); window.scrollTo(0, 0); break;
    case "mood": { const d = dayW(ui.cur); d.mood = d.mood === id ? null : id; touchDay(ui.cur); render(); break; }
    case "spread": { const idx = D.TAROT.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } ui.spread = idx.slice(0, 22); render(); break; }
    case "cancel-spread": ui.spread = null; render(); break;
    case "pick-card": { const c = D.TAROT[ui.spread[+el.dataset.i]]; ui.spread = null; if (doDraw(ui.cur, c, "self")) ui.flipNow = true; render(); break; }
    case "auto-draw": { const c = D.TAROT[Math.floor(rand() * D.TAROT.length)]; if (doDraw(ui.cur, c, "auto")) ui.flipNow = true; render(); break; }
    case "todo-toggle": { const d = dayW(ui.cur), t = d.todos.find(x => x.id === id); if (t) { t.done = !t.done; t.doneAt = t.done ? Date.now() : null; touchDay(ui.cur); render(); } break; }
    case "todo-del": { const d = dayW(ui.cur); d.todos = d.todos.filter(x => x.id !== id); touchDay(ui.cur); render(); toast("已刪除"); break; }
    case "todo-later": { const d = dayW(ui.cur), t = d.todos.find(x => x.id === id); if (!t) break; const nk = addDays(ui.cur, 1), nd = dayW(nk); d.todos = d.todos.filter(x => x.id !== id); nd.todos.push(Object.assign({}, t, { id: uid(), done: false })); touchDay(ui.cur); touchDay(nk); render(); toast("已移到 " + md(nk)); break; }
    case "sugg-add": { const d = dayW(ui.cur); d.todos.push({ id: uid(), text: el.dataset.text, cat: el.dataset.cat, pri: 2, done: false, createdAt: Date.now() }); touchDay(ui.cur); render(); break; }
    case "carry": { const from = fixDay(store.days[el.dataset.from], el.dataset.from), d = dayW(ui.cur); from.todos.filter(t => !t.done && !d.todos.some(x => x.from === t.id)).forEach(t => d.todos.push({ id: uid(), text: t.text, cat: t.cat, pri: t.pri, done: false, createdAt: Date.now(), from: t.id })); touchDay(ui.cur); render(); toast("已帶入未完成的事項"); break; }
    case "j-done": { const k = el.dataset.k, d = dayW(ui.cur), j = d.journal[k]; if (!j.a.some(a => a.trim())) { toast("先寫下一點點吧，一句話也可以。"); return; } j.done = true; j.doneAt = Date.now(); const both = d.journal.morning.done && d.journal.evening.done, newR = both && !d.reward; if (newR) d.reward = { id: D.COLLECTIBLES[hash("relic|" + ui.cur) % D.COLLECTIBLES.length].id, at: Date.now() }; touchDay(ui.cur); render(); if (newR) rewardModal(ui.cur); else toast(k === "morning" ? "早晨日記完成。祝你有美好的一天。" : "夜晚日記完成。晚安。"); break; }
    case "j-undone": { const d = dayW(ui.cur); d.journal[el.dataset.k].done = false; touchDay(ui.cur); render(); break; }
    case "prev-week": ui.week = addDays(ui.week || weekOf(ui.cur), -7); render(); break;
    case "next-week": ui.week = addDays(ui.week || weekOf(ui.cur), 7); render(); break;
    case "w-remember": { const ta = document.getElementById("w-remember"); ta.value = el.dataset.text; ta.dispatchEvent(new Event("input", { bubbles: true })); grow(ta); break; }
    case "rem-ok": ui.showRem = false; if (el.tagName !== "A") render(); break;
    case "notif": e.preventDefault(); try { Notification.requestPermission().then(p => { toast(p === "granted" ? "已允許通知" : "目前環境沒有允許通知，提醒會顯示在頁面上。"); render(); }).catch(() => toast("目前環境不支援通知，提醒會顯示在頁面上。")); } catch (err) { toast("目前環境不支援通知，提醒會顯示在頁面上。"); } break;
    case "export-dl": exportDownload(); break;
    case "sync-save": syncSave(); break;
    case "sync-off": try { localStorage.removeItem("alr:sync"); } catch (err) { } cloud.col = null; cloud.mode = null; cloud.state = "none"; render(); toast("已停止同步，資料仍保存在手機裡"); break;
    case "open-sync": modal('<h2>從試算表載入</h2>' + syncCard() + '<div class="row"><button class="btn ghost" data-act="close-modal">取消</button></div>', "left"); break;
    case "export-drive": gasCall("backupToDrive", exportJSON(), todayStr()).then(name => toast("已存到雲端硬碟：" + name), () => toast("存檔失敗，請稍後再試。")); break;
    case "export-copy": { const txt = exportJSON(); ui.exportText = txt; render(); const done = () => toast("已複製到剪貼簿"); try { navigator.clipboard.writeText(txt).then(done, () => toast("無法自動複製，請從下方文字框手動複製。")); } catch (err) { toast("無法自動複製，請從下方文字框手動複製。"); } break; }
    case "open-import": importModal(); break;
    case "do-import": { const f = document.getElementById("imp-file").files[0], txt = document.getElementById("imp-text").value.trim(), errEl = document.getElementById("imp-err");
      const run = text => { const err = doImport(text); if (err) errEl.textContent = err; else { closeModal(); if (!store.profile) { errEl.textContent = ""; } render(); } };
      if (f) f.text().then(run, () => { errEl.textContent = "無法讀取檔案。"; }); else if (txt) run(txt); else errEl.textContent = "請選擇檔案或貼上內容。"; break; }
    case "reset": modal('<h2>清除所有資料？</h2><p>日記、塔羅、待辦、收藏與設定都會被刪除，包含雲端備份。這個動作無法復原。</p><div class="row"><button class="btn danger" data-act="reset-yes">確定清除</button><button class="btn" data-act="close-modal">取消</button></div>'); break;
    case "reset-yes": { const ids = ["profile"].concat(Object.keys(store.days).map(k => "d-" + k), Object.keys(store.weeks).map(k => "w-" + k)); store = normalize(null); saveLocal(); ids.forEach(cloudQueue); closeModal(); ui.setupStep = 0; ui.draft = {}; render(); toast("資料已清除"); break; }
    case "close-modal": closeModal(); break;
  }
});
async function exportDownload() {
  const txt = exportJSON(), name = "a-little-ritual-backup-" + todayStr() + ".json";
  let dl = null; try { dl = window.claude && window.claude.use ? await withTimeout(window.claude.use("downloads"), 4000) : null; } catch (e) { dl = null; }
  if (dl) { try { await dl.save({ filename: name, data: txt }); toast("已下載備份"); return; } catch (e) { /* 使用者取消或被拒 */ } }
  ui.exportText = txt; render(); toast("此環境無法直接下載，備份內容已顯示在下方，可複製保存。");
}
document.addEventListener("input", e => {
  const el = e.target, act = el.dataset && el.dataset.act; if (!act) return;
  if (act === "energy") { const v = +el.value, d = dayW(ui.cur); d.energy = v; document.querySelectorAll("#energy-out").forEach(o => o.textContent = v + "%"); document.querySelectorAll("#energy-tip").forEach(o => o.textContent = energyTip(v)); debounce("energy", () => touchDay(ui.cur), 400); }
  if (act === "journal") { const d = dayW(ui.cur), k = el.dataset.k; d.journal[k].a[+el.dataset.i] = el.value; grow(el); const st = document.getElementById("js-" + k); if (st) st.textContent = "書寫中…"; debounce("j" + k, () => { d.journal[k].savedAt = Date.now(); touchDay(ui.cur); const s2 = document.getElementById("js-" + k); if (s2) s2.textContent = "草稿已自動儲存 " + hm(Date.now()); }, 600); }
  if (act === "todo-text") { const d = dayW(ui.cur), t = d.todos.find(x => x.id === el.dataset.id); if (t) { t.text = el.value; debounce("tt" + t.id, () => touchDay(ui.cur), 500); } }
  if (act === "week") { const w = ui.week || weekOf(ui.cur), W = weekW(w); W[el.dataset.f] = el.value; grow(el); debounce("w" + el.dataset.f, () => { touchWeek(w); const s = document.getElementById("w-saved"); if (s) s.textContent = "已儲存 " + hm(Date.now()); }, 600); }
});
document.addEventListener("change", e => {
  const el = e.target, act = el.dataset && el.dataset.act;
  if (el.id === "s-birth" && el.value) { ui.draft.birth = el.value; ui.draft.sign = signOf(el.value); ui.draft.autoFrom = el.value; render(); return; }
  if (!act) return;
  if (act === "pick-date" && el.value) setDate(el.value);
  if (act === "energy") render();
  if (act === "horo-sign") { ui.horoSign = el.value; render(); }
  if (act === "todo-pri") { const d = dayW(ui.cur), t = d.todos.find(x => x.id === el.dataset.id); if (t) { t.pri = +el.value; touchDay(ui.cur); render(); } }
  if (act === "todo-text") { const d = dayW(ui.cur), t = d.todos.find(x => x.id === el.dataset.id); if (t && !el.value.trim()) { d.todos = d.todos.filter(x => x !== t); touchDay(ui.cur); render(); toast("內容清空，已刪除這一項"); } }
});
document.addEventListener("submit", e => {
  e.preventDefault(); const f = e.target, act = f.dataset.act;
  if (act === "todo-add") { const txt = document.getElementById("t-text").value.trim(); if (!txt) { toast("先寫下一件事吧"); return; } const d = dayW(ui.cur); d.todos.push({ id: uid(), text: txt, cat: document.getElementById("t-cat").value, pri: +document.getElementById("t-pri").value, done: false, createdAt: Date.now() }); touchDay(ui.cur); const cat = document.getElementById("t-cat").value; render(); const c2 = document.getElementById("t-cat"); if (c2) c2.value = cat; const t2 = document.getElementById("t-text"); if (t2) t2.focus(); }
  if (act === "save-profile") { const q = id => document.getElementById(id).value; const nick = q("p-nick").trim(), birth = q("p-birth"); if (!nick || !birth) { toast("暱稱與出生日期不能空白"); return; } const p = store.profile, bChanged = birth !== p.birth; Object.assign(p, { nickname: nick, birth, sign: bChanged && q("p-sign") === p.sign ? signOf(birth) : q("p-sign"), remindTime: q("p-time"), style: q("p-style") }); const em = document.getElementById("p-email"); if (em) p.emailRemind = em.checked; touchProfile(); syncReminder(); try { localStorage.removeItem(remKey()); } catch (err) { } render(); toast("設定已儲存"); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeModal(); if (ui.more) { ui.more = false; render(); } }
  if (e.key === "Enter" && e.target.id === "s-nick") { e.preventDefault(); document.querySelector("[data-act=setup-next]").click(); }
  if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && e.target.closest && e.target.closest(".spread")) { const s = e.target.closest(".spread"); s.scrollBy({ left: e.key === "ArrowLeft" ? -160 : 160, behavior: "smooth" }); }
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") flushAll();
  else { if (ui.lastToday && ui.lastToday !== todayStr() && ui.cur === ui.lastToday) { ui.cur = todayStr(); render(); } ui.lastToday = todayStr(); checkReminder(); }
});
window.addEventListener("pagehide", flushAll);

/* ---------- 啟動 ---------- */
ui.lastToday = todayStr();
route();
checkReminder();
setInterval(() => { if (ui.lastToday !== todayStr()) { if (ui.cur === ui.lastToday) ui.cur = todayStr(); ui.lastToday = todayStr(); render(); } checkReminder(); }, 30000);
initCloud();
window.__ritual = { store: () => store, signOf, horoscope, ui };
}
