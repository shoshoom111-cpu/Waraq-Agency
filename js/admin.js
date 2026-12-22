/* إدارة موقع وكالة ورق: الطلبات، تعديل الصفحة الأساسية، تعديل صفحة الطلبات، السجل والنسخ، الإعدادات */
const FBC = (window.WARAQ || {}).firebase || {};
const WC = window.WaraqContent;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const toAr = (n) => String(n);
const GATES = ["g-config","g-login","g-noadmin"];
const VIEWS = { requests:"v-requests", home:"v-editor", about:"v-editor", form:"v-editor", history:"v-history", settings:"v-settings", privacy:"v-privacy" };
function gate(id) { GATES.forEach(g => $(g).hidden = g !== id); document.querySelectorAll(".view").forEach(v => v.hidden = true); $("appnav").hidden = true; $("dash").hidden = true; }
let toastT;
function toast(t) { const el = $("toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 3500); }
function arm(btn, msg) {
  if (btn.dataset.armed === "1") return true;
  btn.dataset.armed = "1"; btn.classList.add("armed"); toast(msg);
  setTimeout(() => { if (btn.isConnected) { btn.dataset.armed = ""; btn.classList.remove("armed"); } }, 4000);
  return false;
}
const ICON = {
  up:'<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>', down:'<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  eye:'<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  off:'<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.8M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1"/></svg>',
  del:'<svg viewBox="0 0 24 24"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>'
};
if (!(FBC.apiKey && FBC.projectId && FBC.appId)) { gate("g-config"); throw new Error("config"); }

const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
const [{ initializeApp }, A, F] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js")]);
const app = window.WaraqAC ? await window.WaraqAC.app() : initializeApp(FBC);   // نفس التطبيق مع حماية App Check
const auth = A.getAuth(app); auth.languageCode = "ar";
const db = F.getFirestore(app);

/* =============== sign in =============== */
const lmsg = (t, ok) => { $("login-msg").textContent = t; $("login-msg").className = "msg " + (ok ? "ok" : "err"); };
$("g-login").addEventListener("submit", async (e) => {
  e.preventDefault(); const btn = $("login-btn"); lmsg("");
  if (!$("em").value || !$("pw").value) return lmsg("اكتبي البريد وكلمة المرور.");
  btn.disabled = true; btn.textContent = "جارٍ الدخول…";
  try { await A.signInWithEmailAndPassword(auth, $("em").value.trim(), $("pw").value); }
  catch (err) { const c = err.code || "";
    lmsg(c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found") ? "البريد أو كلمة المرور غير صحيحة. جرّبي «نسيت كلمة المرور؟»." :
      c.includes("too-many-requests") ? "محاولات كثيرة. انتظري دقائق وجرّبي مرة ثانية." : c.includes("network") ? "ما فيه اتصال بالإنترنت." : "تعذّر تسجيل الدخول (" + c + ")."); }
  finally { btn.disabled = false; btn.textContent = "دخول"; }
});
$("forgot").addEventListener("click", async () => {
  const em = $("em").value.trim();
  if (!/^\S+@\S+\.\S+$/.test(em)) return lmsg("اكتبي بريدك أولًا، ثم اضغطي «نسيت كلمة المرور؟».");
  try { await A.sendPasswordResetEmail(auth, em); lmsg("إذا كان البريد مسجّلًا، وصلك رابط لتغيير كلمة المرور. شيّكي على البريد المزعج كمان.", true); }
  catch { lmsg("تعذّر الإرسال. تأكدي من البريد وحاولي بعد قليل."); }
});
$("logout").addEventListener("click", () => {
  if (anyDirty() && !confirm("عندك تعديلات ما انحفظت. تبين تطلعين؟")) return;
  A.signOut(auth);
});

let USER = null, unsubs = [];
A.onAuthStateChanged(auth, (user) => {
  unsubs.forEach(u => u()); unsubs = []; USER = user;
  $("me").hidden = !user;
  if (!user) { gate("g-login"); return; }
  GATES.forEach(g => $(g).hidden = true); $("appnav").hidden = false; $("dash").hidden = false;
  try { localStorage.setItem("waraq-staff", "1"); } catch (e) {}
  startRequests(); loadSettings(); route();
});

/* =============== routing =============== */
let VIEW = null;
function route() {
  if (!USER) return;
  let v = location.hash.slice(1); if (!VIEWS[v]) v = "requests";
  VIEW = v; document.body.dataset.view = v;
  document.querySelectorAll(".view").forEach(el => el.hidden = el.id !== VIEWS[v]);
  document.querySelectorAll(".appnav a").forEach(a => { if (a.dataset.view === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  $("frame").classList.toggle("wide", v === "home" || v === "form" || v === "about");
  if (v === "home") openEditor("home"); else if (v === "form") openEditor("request"); else if (v === "about") openEditor("about");
  if (v === "history") loadHistory();
  if (v === "privacy") loadPolicy();
  if (v === "settings") { renderTeam(); renderTpl(); loadAgr(); }
}
window.addEventListener("hashchange", route);

/* =============== requests =============== */
const STATES = [["new","جديد"],["approved","مقبول"],["rejected","مرفوض"]];
const SNAME = Object.fromEntries(STATES);
const RF = {
  requests: [["who","الصفة"],["phone","الجوال"],["email","البريد"],["book","الكتاب"],["genre","النوع"],["status","حالة الكتاب"],["date","الموعد المهم"],["where","يُباع في"],["link","رابط"],["picks","الخدمات"],["pkg","الحملة الجاهزة"],["budget","الميزانية"],["notes","تفاصيل العميل"]],
  joinRequests: [["handle","الحساب"],["phone","الجوال"],["platforms","المنصات"],["genre","نوع الكتب"],["views","متوسط المشاهدات"],["price","السعر للمقطع"],["license","رخصة موثوق"]]
};
const fmt = new Intl.DateTimeFormat("ar-u-ca-gregory-nu-latn", { dateStyle: "medium", timeStyle: "short" });
/* التاريخ نص عربي، فلا ينحط داخل .num (خانة الأرقام اللي تمشي من اليسار) لأن أجزاءه تتلخبط */
const when = (d) => d && d.toDate ? fmt.format(d.toDate()) : "الآن";
const txt = (v) => Array.isArray(v) ? v.join("، ") : (v ?? "");
const RQ = { requests: [], joinRequests: [] }, RQL = { requests: false, joinRequests: false };
/* قبلتيه وانتقل للوحة المسوقين: يبقى «جديد» هناك عشان تكمّلين الموافقة فيها */
/* مراحل طلب الخدمة: استلام ← قبول/رفض ← التسعير في الحاسبة (والعميل يوافق أو يعتذر) ← التجهيز ← انتظار الدفعة الأخيرة ← الاكتمال.
   نفس الدالة موجودة في لوحة المسوقين والحاسبة. الطلبات القديمة: «مقبول» = قيد التجهيز. */
const STAGES = [["new","جديد"],["pricing","بالتسعير"],["prep","قيد التجهيز"],["lastpay","انتظار الدفعة الأخيرة"],["done","مكتمل"],["rejected","مرفوض"],["refused","العميل اعتذر"]];
const STNAME = Object.fromEntries(STAGES);
/* «انتظار الدفعة الأخيرة» خطوة بين التجهيز والاكتمال. ما هي مرحلة جديدة في البيانات: الطلب يبقى stage: prep ومعه lastPay: true،
   عشان لوحة المسوقين والحاسبة وصفحة «تتبّع طلبك» تظل تشوفه «قيد التجهيز» وما تتلخبط. هنا يطلع مرحلة لحاله (stageOf)، وrawStage هي المرحلة اللي في البيانات.
   نفس الشي في صفحة الطلبات في موقع المسوقين */
const rawStage = (d) => d.stage || (d.state === "rejected" ? "rejected" : d.state === "approved" ? "prep" : d.agencyOk ? "pricing" : "new");
const stageOf = (d) => { const s = rawStage(d); return s === "prep" && d.lastPay === true ? "lastpay" : s; };
const stOf = (d) => col === "requests" ? stageOf(d) : d.state;
const stLabel = (d) => col === "requests" ? (stageOf(d) === "pricing" && d.quote && !d.answer ? "بانتظار رد العميل" : STNAME[stageOf(d)]) : SNAME[d.state];
/* الطلب يخص لوحة المسوقين: خدمة معلّمة، أو تسعيرة الحاسبة فيها مقاطع مسوّقين (نفس الشرط في اللوحة والحاسبة) */
const toDashReq = (d) => d.dash === true || !!(d.quote && (Number(d.quote.mk) > 0 || Object.values(d.quote.mq || {}).some(n => Number(n) > 0)));
const legacyState = (st) => st === "new" ? "new" : st === "rejected" || st === "refused" ? "rejected" : "approved";
const CALC_URL = "https://book-campaigns.web.app/calc.html";
function stepperHTML(d) {
  const st = stageOf(d), t = d.times || {}, dt = (x) => x && x.toDate ? fmt.format(x.toDate()) : "";
  const at = { new: 1, pricing: 2, prep: 3, lastpay: 4, done: 6, rejected: 1, refused: 2 }[st];
  const steps = [["استلمنا الطلب", dt(d.createdAt)], ["قبلناه", dt(t.accepted)], ["التسعير وموافقة العميل", dt(t.answered)], ["التجهيز", dt(t.prep)], ["انتظار الدفعة الأخيرة", dt(t.lastpay)], ["اكتمل", dt(t.done)]];
  const stop = st === "rejected" ? 1 : st === "refused" ? 2 : -1;
  return `<ol class="stepper">` + steps.map(([l, w], i) => {
    const cls = i === stop ? "stop" : i < at ? "done" : i === at ? "cur" : "";
    const lab = i === stop ? (st === "rejected" ? "رفضناه" : "العميل اعتذر") : l;
    return `<li class="${cls}"><i>${i < at && i !== stop ? "✓" : toAr(i + 1)}</i><b>${esc(lab)}</b>${w && i !== stop ? `<small>${esc(w)}</small>` : ""}</li>`;
  }).join("") + `</ol>`;
}
let EXEC = {};
const EXEC_DOC = () => F.doc(db, "siteSettings", "executors");
let PEOPLE = [], TPL = {};
const TPL_DEF = {
  customer: "السلام عليكم {الاسم}،\nوصلنا طلبك من موقع {الوكالة}، ونراجعه ونتواصل معك قريب.",
  join: "أهلًا {الاسم}،\nوصلنا طلب انضمامك لشبكة مسوقي {الوكالة}.",
  joinOk: "أهلًا {الاسم}،\nتم قبولك في شبكة مسوقي {الوكالة}، أهلًا فيك.\n\nرمزك: {الرمز}\nلما تنشر عن كتاب، أرسل روابط النشر من هنا:\n{الرابط}",
  exec: "السلام عليكم {المنفذ}،\nعندنا طلب جديد من {الوكالة}:\n\n{التفاصيل}\n\nللتنسيق تواصل معنا."
};
const agency = () => { try { return (JSON.parse(ED.home.pub || "{}").brand || {}).name || "الوكالة"; } catch { return "الوكالة"; } };
const fill = (t, v) => String(t || "").replace(/\{([^{}]+)\}/g, (m, k) => (k in v ? v[k] : m)).replace(/\n{3,}/g, "\n\n").trim();
async function loadExec(strict) { try { const s = await F.getDoc(EXEC_DOC()), x = s.exists() ? s.data() : {}; EXEC = x.map || {}; PEOPLE = Array.isArray(x.people) ? x.people : []; TPL = x.tpl || {}; } catch (err) { if (strict) throw err; EXEC = {}; PEOPLE = []; TPL = {}; } }
const person = (id) => PEOPLE.find(p => p.id === id);
/* نموذج الطلب المنشور (مو المسودة): منه نعرف الخدمات ومنفذيها */
let PUBD = null;
const pubReq = () => { try { return prep("request", ED.request.pub || JSON.stringify(WC.defaults("request"))); } catch { return null; } };
/* الخدمة: الاسم الحالي، ومرجعها الثابت (رقم الحقل/رقم الخيار) عشان تغيير الاسم ما يقطع توجيهها */
function svcOption(D, kind, val) {
  for (const f of reqFields(D)) {
    if (!Array.isArray(f.options)) continue;
    if (kind === "id" && f.type !== "svclist") continue;
    if (kind === "name" && f.key !== "picks" && f.type !== "svclist") continue;
    const o = f.options.find(o => o && (kind === "id" ? o.id === val : String(o.t || "").trim() === val || (Array.isArray(o.aka) && o.aka.includes(val))));   // aka = أسماء الخيار القديمة (الطلبات القديمة)
    if (o) return { name: String(o.t).trim(), ref: f.id + "/" + o.id, dash: !!o.dash };
  }
  return null;
}
/* كل خدمة في الطلب ومين ينفذها */
function routesOf(d, D) {
  D = D || PUBD; const seen = new Set(), out = [];
  const asg = d.assign || {};
  const add = (name, det, hit) => { name = String((hit && hit.name) || name || "").trim(); if (!name || seen.has(name)) return; seen.add(name);
    const who = person(asg[name]), kind = hit && hit.dash ? "dash" : who ? "person" : "me";
    out.push({ name, det: det || "", kind, who }); };
  (d.services || []).forEach(x => add(x.s, x.d, D && (svcOption(D, "id", x.id) || svcOption(D, "name", String(x.s || "").trim()))));
  (d.picks || []).forEach(p => add(p, "", D && svcOption(D, "name", String(p || "").trim())));
  return out;
}
function execMsg(d, items, who) {
  const det = execDetails(d, items);
  return fill(TPL.exec || TPL_DEF.exec, { "المنفذ": (who && who.name) || "", "الوكالة": agency(), "التفاصيل": det, "الاسم": d.name || "", "الكتاب": d.book || "" });
}
function execDetails(d, items) {
  const head = [];
  items.forEach(r => { head.push("الخدمة: " + r.name); if (r.det) head.push("المطلوب: " + r.det); head.push(""); });
  [["الكتاب", d.book], ["النوع", d.genre], ["حالة الكتاب", d.status], ["الموعد", d.date], ["الرابط", d.link]].forEach(([l, v]) => { if (v) head.push(l + ": " + v); });
  return head.join("\n").trim();
}
const waNum = (v) => { let n = String(v || "").replace(/\D/g, ""); if (n.startsWith("00")) n = n.slice(2); if (n.startsWith("05") && n.length === 10) n = "966" + n.slice(1); return n; };
function sendExecEmail(to, d, items) {
  return fetch("https://formsubmit.co/ajax/" + to, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ _subject: "طلب خدمة: " + items.map(r => r.name).join("، "), _template: "box", _captcha: "false", message: execMsg(d, items, items[0] && items[0].who) }) })
    .then(r => r.json().catch(() => ({}))).then(j => String(j.success) === "true" ? "ok" : /activat/i.test(j.message || "") ? "activate" : "fail").catch(() => "fail");
}
function routesHTML(d) {
  const rs = routesOf(d); if (!rs.length) return "";
  const done = ["prep", "lastpay", "done"].includes(stageOf(d));
  const opts = (sel) => `<option value="">أنا (بدون إرسال)</option>` + PEOPLE.map(p => `<option value="${esc(p.id)}"${p.id === sel ? " selected" : ""}>${esc(p.name)}${p.role ? " — " + esc(p.role) : ""}</option>`).join("");
  return `<div class="routes"><h4>${done ? "الخدمات ومنفذينها <small>(كلّمي المنفذ وأرسلي له لما يوافق)</small>" : "كل خدمة لمين؟ <small>(تقدرين تختارين الحين، والإرسال يكون في مرحلة التجهيز)</small>"}</h4>` + rs.map(r => {
    if (r.kind === "dash") return `<div class="route"><b>${esc(r.name)}</b><span class="to">← لوحة المسوقين</span></div>`;
    const sel = r.who ? r.who.id : "";
    let act = "";
    if (done && r.who) {
      const n = waNum(r.who.phone);
      if (n.length >= 10) act += `<button class="btn sm" type="button" data-wa="${n}" data-wato="${esc(r.who.name + (r.who.role ? " — " + r.who.role : ""))}" data-wam="${esc(execMsg(d, [r], r.who))}">إرسال بالواتساب</button>`;
      if (r.who.email) act += `<button class="btn line sm" type="button" data-resend="${esc(d.id)}" data-svc="${esc(r.name)}">إرسال بالإيميل</button>`;
    }
    return `<div class="route"><b>${esc(r.name)}</b><select data-assign data-id="${esc(d.id)}" data-svc="${esc(r.name)}" aria-label="منفذ ${esc(r.name)}">${opts(sel)}</select>${act}</div>`;
  }).join("") + (PEOPLE.length ? "" : `<p class="hint">أضيفي الفريق من «الإعدادات» عشان يطلعون هنا.</p>`) + `</div>`;
}
/* اختيارات المنفذين الظاهرة في الطلب المفتوح (حتى لو ما وصل حفظها لسا) */
function liveAssign(d) {
  const a = { ...(d.assign || {}) };
  document.querySelectorAll(`[data-assign][data-id="${esc(d.id)}"]`).forEach(el => { a[el.dataset.svc] = el.value; });
  return a;
}
async function approve(d) {
  let D;
  try {
    const [s] = await Promise.all([F.getDoc(F.doc(db, "siteContent", "request")), loadExec(true)]);
    D = prep("request", s.exists() && s.data().json ? s.data().json : JSON.stringify(WC.defaults("request"))); PUBD = D;
  } catch (err) { toast("ما قدرت أحمّل الإعدادات، فما قبلت الطلب. تأكدي من الاتصال وجرّبي مرة ثانية."); return; }
  const assign = liveAssign(d), dd = { ...d, assign };
  const rs = routesOf(dd, D), toDash = rs.some(r => r.kind === "dash");
  await F.updateDoc(F.doc(db, "requests", d.id), { assign, dash: toDash, stage: "pricing", state: "approved", "times.accepted": F.serverTimestamp(), handledAt: F.serverTimestamp() });
  toast("قُبل الطلب وانتقل للتسعير. افتحيه في الحاسبة وسعّريه.");
}
/* قبول طلب انضمام مسوق من هنا: يصير مسوق في لوحة المسوقين (marketers) برمز يرسل فيه روابطه (codes). نفس طريقة لوحة المسوقين. */
const MK_URL = "https://book-campaigns.web.app/";
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const PNAMES = ["إنستقرام", "تيك توك", "إكس", "سناب شات", "يوتيوب", "فيسبوك", "ثريدز"];
const cleanH = (h) => String(h || "").trim().replace(/^@/, "").toLowerCase();
function newCode(ms) { let c; do { c = ""; for (let i = 0; i < 6; i++) c += ALPHA.charAt(Math.floor(Math.random() * ALPHA.length)); } while (ms.some(m => m.code === c)); return c; }
async function approveJoin(d) {
  const snap = await F.getDocs(F.collection(db, "marketers"));
  const ms = snap.docs.map(x => ({ ...x.data(), id: x.id }));
  const nm = String(d.name || "").trim(), h = String(d.handle || "").trim();
  const ex = ms.find(m => String(m.name || "").trim() === nm);
  const notes = ["انضم عبر موقع الوكالة.", d.genre ? "نوع الكتب: " + d.genre : "", d.views ? "متوسط المشاهدات: " + d.views : "", d.price ? "السعر للمقطع: " + d.price + " ريال" : "", d.license ? "رخصة موثوق: " + d.license : ""].filter(Boolean).join("\n");
  const m = ex ? { ...ex } : { id: "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: nm, phone: d.phone || "", accounts: [], code: newCode(ms), active: true, address: "", iban: "", notes: "" };
  m.accounts = Array.isArray(m.accounts) ? m.accounts.slice() : [];
  (d.platforms || []).forEach(p => { if (PNAMES.includes(p) && !m.accounts.some(a => a.p === p && cleanH(a.h) === cleanH(h))) m.accounts.push({ p, h }); });
  if (!m.phone && d.phone) m.phone = d.phone;
  m.notes = m.notes ? m.notes + "\n" + notes : notes;
  const batch = F.writeBatch(db);
  batch.set(F.doc(db, "marketers", m.id), JSON.parse(JSON.stringify(m)));
  if (!ex) batch.set(F.doc(db, "codes", m.code), { m: m.id, name: m.name, active: true, bookIds: [], books: [] });
  batch.update(F.doc(db, "joinRequests", d.id), { state: "approved", marketerId: m.id, code: m.code, handledAt: F.serverTimestamp() });
  await batch.commit();
  toast(ex ? `قُبل الطلب. «${m.name}» موجود من قبل في لوحة المسوقين، وانضافت حساباته له.` : `قُبل «${m.name}» وصار مسوق في لوحة المسوقين برمز ${m.code}. أرسلي له رمزه من «رسالة القبول».`);
}
function welcomeMsg(d) {
  return fill(TPL.joinOk || TPL_DEF.joinOk, { "الاسم": d.name || "", "الوكالة": agency(), "الرمز": d.code || "", "الرابط": MK_URL });
}
let col = "requests", filter = "all", query = "", openId = null;
/* نسخة التتبّع (track/رقم الطلب): المرحلة والخدمات والحملة بس، عشان العميل يتابع طلبه من الموقع برقمه.
   أي طلب مرحلته تغيّرت (أو قديم ما له نسخة) تتحدّث نسخته هنا، ويتسجّل في الطلب trk = المرحلة عشان ما تتكرر الكتابة. */
const TRK_BUSY = new Set();
function syncTrack(list) {
  /* نسخة التتبّع تمشي على المرحلة اللي في البيانات (prep حتى لو ينتظر الدفعة الأخيرة)، فصفحة «تتبّع طلبك» ما تتغيّر */
  const todo = (list || []).filter(d => d && d.id && !TRK_BUSY.has(d.id) && d.trk !== rawStage(d)).slice(0, 40);
  if (!todo.length) return;
  const b = F.writeBatch(db);
  todo.forEach(d => {
    TRK_BUSY.add(d.id);
    const st = rawStage(d), sv = [...(d.picks || []), ...(d.services || []).map(x => x && x.s)].filter(Boolean).map(s => String(s).slice(0, 120)).slice(0, 30);
    const tr = { stage: st, services: sv, updatedAt: F.serverTimestamp() }; if (d.pkg) tr.pkg = String(d.pkg).slice(0, 200); if (d.createdAt && d.createdAt.toDate) tr.at = d.createdAt;
    b.set(F.doc(db, "track", refNo(d)), tr, { merge: true });
    b.update(F.doc(db, "requests", d.id), { trk: st });
  });
  b.commit().catch(err => { if (window.console) console.warn("track:", err); }).finally(() => todo.forEach(d => TRK_BUSY.delete(d.id)));
}
/* الكلام اللي يكتبه الزائر في موقع الوكالة يوصلنا زي ما هو. نضمن شكله قبل ما ينعرض:
   عنصر غريب واحد في قائمة (الخدمات، الإجابات…) كان يوقّف الصفحة كلها وتختفي باقي الطلبات.
   ونشيل الرموز المخفية اللي تقلب اتجاه الكلام. اللي في قاعدة البيانات ما يتغيّر. (نفسها js/clean.js في موقع المسوقين) */
const cleanReq = function (r) {
  var str = function (v) { return v == null ? "" : Array.isArray(v) ? v.map(str).filter(Boolean).join("، ") : typeof v === "object" ? "" : String(v).replace(/[\u202a-\u202e\u2066-\u2069]/g, ""); };
  var list = function (k, f) { if (r[k] != null) r[k] = [].concat(r[k]).map(f).filter(Boolean); };
  var pair = function (a, b) {
    return function (x) {
      if (!x || typeof x !== "object" || Array.isArray(x)) return null;
      x = Object.assign({}, x); x[a] = str(x[a]); x[b] = str(x[b]); if ("id" in x) x.id = str(x.id);
      return x[a] || x[b] ? x : null;
    };
  };
  "name who phone email book genre status date where link pkg budget notes handle views price license".split(" ").forEach(function (k) { if (typeof r[k] === "string") r[k] = str(r[k]); });
  list("picks", str); list("platforms", str); list("services", pair("s", "d")); list("answers", pair("l", "v"));
  return r;
};
/* رابط البريد من بريد كتبه الزائر: أي ? أو & فيه تنكتب كنص، عشان ما يقدر يضيف مستلم أو رسالة */
const mailTo = function (e) { return "mailto:" + encodeURIComponent(String(e || "").trim()).replace(/%40/g, "@"); };
function startRequests() {
  loadExec(); loadContent("home").catch(() => {}); loadContent("request").then(() => { PUBD = pubReq(); if (VIEW === "requests") renderReq(); }).catch(() => {});
  Object.keys(RQ).forEach(c => {
    const q = F.query(F.collection(db, c), F.orderBy("createdAt", "desc"), F.limit(1000));
    unsubs.push(F.onSnapshot(q, (snap) => {
      RQ[c] = snap.docs.map(d => cleanReq({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })); RQL[c] = true;
      document.querySelector(`[data-count="${c}"]`).textContent = toAr(RQ[c].filter(x => c === "requests" ? stageOf(x) === "new" : x.state === "new").length);
      const n = RQ.requests.filter(x => stageOf(x) === "new").length + RQ.joinRequests.filter(x => x.state === "new").length;
      $("nav-new").hidden = !n; $("nav-new").textContent = toAr(n);
      if (c === "requests") syncTrack(RQ.requests);
      if (c === col) renderReq();
    }, (err) => {
      if (err.code === "permission-denied") { gate("g-noadmin"); $("me").hidden = false; return; }
      RQL[c] = true; if (c === col) reqEmpty("تعذّر تحميل الطلبات", err.code || err.message);
    }));
  });
  /* الحسابات للقراءة بس: السعر والمستلم والباقي في تفاصيل الطلب (الأساس لها صفحة الطلبات والمحاسبة) */
  unsubs.push(F.onSnapshot(F.doc(db, "calc", "main"), (s) => {
    let st = {}; try { st = JSON.parse((s.exists() ? s.data().json : "") || "{}"); } catch { /* نسخة ما تنقرأ: يبقى سعر العرض */ }
    DEALS = Array.isArray(st.deals) ? st.deals : []; if (col === "requests" && openId) renderReq();
  }, () => {}));
  startExtra();
}

/* =============== الطلبات غير المكتملة والزوار =============== */
const EX = { drafts: [], visits: [], dl: false, vl: false, derr: "", verr: "" };
const DAY = 864e5, ago = (ms) => new Date(Date.now() - ms);
const tsd = (t) => t && t.toDate ? t.toDate() : null;
function startExtra() {
  unsubs.push(F.onSnapshot(F.query(F.collection(db, "drafts"), F.orderBy("at", "desc"), F.limit(500)), (snap) => {
    EX.drafts = snap.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })); EX.dl = true; EX.derr = "";
    const old = EX.drafts.filter(d => tsd(d.at) && tsd(d.at) < ago(30 * DAY));   // ننظف بعد ٣٠ يوم، مثل ما في سياسة الخصوصية
    old.forEach(d => F.deleteDoc(F.doc(db, "drafts", d.id)).catch(() => {}));
    const n = openDrafts().length; document.querySelector('[data-count="drafts"]').textContent = toAr(n);
    if (col === "drafts" || col === "visits") renderReq();
  }, (err) => { EX.dl = true; EX.derr = err.code || err.message; if (col === "drafts") renderReq(); }));
  unsubs.push(F.onSnapshot(F.query(F.collection(db, "messages"), F.orderBy("at", "desc"), F.limit(500)), (snap) => {
    EX.msgs = snap.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })); EX.ml = true; EX.merr = "";
    const n = EX.msgs.filter(m => m.state === "new").length; document.querySelector('[data-count="messages"]').textContent = toAr(n);
    if (col === "messages") renderReq();
  }, (err) => { EX.ml = true; EX.merr = err.code || err.message; if (col === "messages") renderReq(); }));
  unsubs.push(F.onSnapshot(F.query(F.collection(db, "visits"), F.where("at", ">=", F.Timestamp.fromDate(ago(30 * DAY))), F.orderBy("at", "desc"), F.limit(10000)), (snap) => {
    EX.visits = snap.docs.map(d => d.data({ serverTimestamps: "estimate" })); EX.vl = true; EX.verr = "";
    if (col === "visits") renderReq();
  }, (err) => { EX.vl = true; EX.verr = err.code || err.message; if (col === "visits") renderReq(); }));
}
/* غير مكتمل = ما انرسل، وآخر كتابة فيه قبل ١٠ دقايق على الأقل (عشان ما يطلع اللي يعبّي الحين) */
const openDrafts = () => EX.drafts.filter(d => !d.done && tsd(d.at) && tsd(d.at) < ago(10 * 60e3));
const since = (d) => { if (!d) return ""; const m = Math.round((Date.now() - d) / 60e3); return m < 60 ? "قبل " + m + " دقيقة" : m < 1440 ? "قبل " + Math.round(m / 60) + " ساعة" : "قبل " + Math.round(m / 1440) + " يوم"; };
function renderDrafts() {
  $("chips").innerHTML = ""; $("loading").hidden = EX.dl; if (!EX.dl) { $("list").innerHTML = ""; $("empty").hidden = true; return; }
  if (EX.derr) return reqEmpty("تعذّر تحميل الطلبات غير المكتملة", EX.derr);
  const all = openDrafts().filter(d => !query || JSON.stringify(Object.values(d)).toLowerCase().includes(query));
  if (!all.length) return reqEmpty("ما فيه طلبات غير مكتملة", "لما أحد يكتب اسمه أو جواله في نموذج الطلب وما يرسله، يظهر هنا بعد ١٠ دقايق، عشان تتواصلين معه.");
  $("empty").hidden = true;
  $("list").innerHTML = all.map(d => {
    const n = waNum(d.phone), open = openId === d.id;
    const hi = "السلام عليكم" + (d.name ? " " + d.name : "") + "، معك " + agency() + ". لاحظنا إنك بديت طلب خدمة" + (d.book ? " لكتاب «" + d.book + "»" : "") + " وما اكتمل. نقدر نساعدك تكمله أو نجاوب على أي سؤال؟";
    const det = open ? `<div class="detail" id="d-${esc(d.id)}"><dl>
      <dt>آخر كتابة</dt><dd>${esc(when(d.at))} (${esc(since(tsd(d.at)))})</dd>
      ${d.who ? `<dt>الصفة</dt><dd>${esc(d.who)}</dd>` : ""}${d.phone ? `<dt>الجوال</dt><dd class="num">${esc(d.phone)}</dd>` : ""}${d.email ? `<dt>البريد</dt><dd>${esc(d.email)}</dd>` : ""}
      ${d.book ? `<dt>الكتاب</dt><dd>${esc(d.book)}</dd>` : ""}${d.pkg ? `<dt>الحملة الجاهزة</dt><dd>${esc(d.pkg)}</dd>` : ""}${d.services ? `<dt>الخدمات</dt><dd>${esc(d.services)}</dd>` : ""}${d.budget ? `<dt>الميزانية</dt><dd>${esc(d.budget)}</dd>` : ""}
      <dt>جاء من</dt><dd>${esc(srcName(d.src))} · ${d.device === "mobile" ? "جوال" : "كمبيوتر"}</dd></dl>
      <div class="acts">${n.length >= 10 ? `<button class="btn sm" type="button" data-wa="${n}" data-wato="${esc(d.name || "")}" data-wam="${esc(hi)}">راسليه بالواتساب</button><a class="btn line sm" href="tel:+${n}">اتصال</a>` : ""}
      <button class="btn danger sm" type="button" data-ddel="${esc(d.id)}">حذف</button></div></div>` : "";
    return `<li class="item${open ? " open" : ""}"><button class="row" type="button" data-open="${esc(d.id)}" aria-expanded="${open}" aria-controls="d-${esc(d.id)}">
      <span class="nm">${esc(d.name || d.phone || "بدون اسم")}</span><span class="sm">${esc([d.book && "«" + d.book + "»", d.services || d.pkg, (d.filled || 0) + " خانات معبّاة"].filter(Boolean).join(" · "))}</span><span class="pill" data-s="new">غير مكتمل</span><span class="dt num">${esc(since(tsd(d.at)))}</span>
    </button>${det}</li>`;
  }).join("");
}
/* رسائل «دعم فني» */
function renderMsgs() {
  $("chips").innerHTML = ""; $("loading").hidden = !!EX.ml; if (!EX.ml) { $("list").innerHTML = ""; $("empty").hidden = true; return; }
  if (EX.merr) return reqEmpty("تعذّر تحميل الرسائل", EX.merr);
  const all = (EX.msgs || []).filter(m => !query || JSON.stringify(Object.values(m)).toLowerCase().includes(query));
  if (!all.length) return reqEmpty("ما فيه رسائل", "لما أحد يرسل من زر «دعم فني» في الموقع تظهر رسالته هنا.");
  $("empty").hidden = true;
  $("list").innerHTML = all.map(m => {
    const open = openId === m.id, n = waNum(m.contact), mail = /@/.test(m.contact || "");
    const det = open ? `<div class="detail" id="d-${esc(m.id)}"><dl><dt>التاريخ</dt><dd>${esc(when(m.at))}</dd><dt>للتواصل</dt><dd dir="auto">${esc(m.contact || "")}</dd><dt>من صفحة</dt><dd>${esc(({ home: "الرئيسية", request: "صفحة الطلب", privacy: "الخصوصية", about: "من نحن", services: "الخدمات", campaigns: "الحملات", join: "انضم كمسوق", works: "أعمالنا", contact: "تواصل معنا", track: "تتبّع طلبك", page: "صفحة مضافة" })[m.page] || m.page || "")}</dd></dl>
      <p style="white-space:pre-wrap;margin:10px 0 14px;line-height:1.9">${esc(m.msg || "")}</p>
      <div class="acts">${!mail && n.length >= 10 ? `<button class="btn sm" type="button" data-wa="${n}" data-wato="${esc(m.name || "")}" data-wam="${esc("أهلًا " + (m.name || "") + "، معك " + agency() + ". بخصوص رسالتك: ")}">رد بالواتساب</button>` : ""}${mail ? `<a class="btn sm" href="${esc(mailTo(m.contact))}?subject=${encodeURIComponent("رد من " + agency())}">رد بالبريد</a>` : ""}
      ${m.state === "new" ? `<button class="btn line sm" type="button" data-mdone="${esc(m.id)}">تم الرد</button>` : `<button class="btn line sm" type="button" data-mnew="${esc(m.id)}">رجّعها جديدة</button>`}
      <button class="btn danger sm" type="button" data-mdel="${esc(m.id)}">حذف</button></div></div>` : "";
    return `<li class="item${open ? " open" : ""}"><button class="row" type="button" data-open="${esc(m.id)}" aria-expanded="${open}" aria-controls="d-${esc(m.id)}">
      <span class="nm">${esc(m.name || "بدون اسم")}</span><span class="sm">${esc(String(m.msg || "").slice(0, 90))}</span><span class="pill" data-s="${m.state === "new" ? "new" : "approved"}">${m.state === "new" ? "جديدة" : "تم الرد"}</span><span class="dt">${esc(when(m.at))}</span>
    </button>${det}</li>`;
  }).join("");
}
const SRC = { direct: "مباشر (رابط محفوظ أو مكتوب)", "google.com": "قوقل", "google.com.sa": "قوقل", "bing.com": "بينق", "t.co": "إكس (تويتر)", "x.com": "إكس (تويتر)", "instagram.com": "انستقرام", "l.instagram.com": "انستقرام", "facebook.com": "فيسبوك", "m.facebook.com": "فيسبوك", "l.facebook.com": "فيسبوك", "tiktok.com": "تيك توك", "snapchat.com": "سناب شات", "linkedin.com": "لينكدإن", "youtube.com": "يوتيوب", "waraqmagazine.com": "مجلة ورق", "book-campaigns.web.app": "لوحة المسوقين" };
const srcName = (s) => SRC[s] || (/google\./.test(s || "") ? "قوقل" : s || "غير معروف");
function renderVisits() {
  $("chips").innerHTML = ""; $("loading").hidden = EX.vl; $("empty").hidden = true; if (!EX.vl) { $("list").innerHTML = ""; return; }
  if (EX.verr) return reqEmpty("تعذّر تحميل الزوار", EX.verr);
  const V = EX.visits.filter(v => tsd(v.at)), day = (d) => d.toISOString().slice(0, 10), today = day(new Date());
  const uniq = (list) => new Set(list.map(v => v.visitor)).size;
  const inDays = (n) => V.filter(v => tsd(v.at) >= ago(n * DAY));
  const t1 = V.filter(v => day(tsd(v.at)) === today), reqPage = V.filter(v => v.page === "request");
  const sent = RQ.requests.filter(d => tsd(d.createdAt) && tsd(d.createdAt) >= ago(30 * DAY) && d.source !== "dash").length;
  const started = EX.drafts.filter(d => tsd(d.startedAt || d.at) && tsd(d.startedAt || d.at) >= ago(30 * DAY)).length;
  const u30 = uniq(V), pct = (a, b) => b ? Math.round(a * 100 / b) + "٪" : "—";
  const byDay = {}; V.forEach(v => { const k = day(tsd(v.at)); (byDay[k] = byDay[k] || new Set()).add(v.visitor); });
  const days = []; for (let i = 29; i >= 0; i--) { const k = day(ago(i * DAY)); days.push([k, byDay[k] ? byDay[k].size : 0]); }
  const max = Math.max(1, ...days.map(x => x[1]));
  const firstSeen = {}; V.forEach(v => { if (!firstSeen[v.visitor] || tsd(v.at) < firstSeen[v.visitor].t) firstSeen[v.visitor] = { t: tsd(v.at), v }; });
  const count = (list, key) => { const m = {}; list.forEach(x => { const k = key(x); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const bars = (rows, name) => { const tot = rows.reduce((s, r) => s + r[1], 0) || 1; return rows.slice(0, 8).map(([k, n]) => `<div class="vbar"><span>${esc(name(k))}</span><u style="width:${Math.max(3, Math.round(n * 100 / tot))}%"></u><span class="n num">${toAr(n)}</span></div>`).join("") || '<p class="dmeta">ما فيه بيانات بعد.</p>'; };
  const firsts = Object.values(firstSeen).map(x => x.v);
  const stat = (n, l, s) => `<div class="vstat"><b class="num">${n}</b><span>${l}</span>${s ? `<small>${s}</small>` : ""}</div>`;
  $("list").innerHTML = `<li style="list-style:none">
    <p class="vnote">الأرقام للزوار الحقيقيين في آخر ٣٠ يوم: كل متصفح ينحسب زائر واحد مهما فتح صفحات. ما ننحسب برامج البحث ومعاينات الروابط، ولا أجهزتك وأجهزة الفريق اللي فتحت لوحة التحكم.</p>
    <div class="vstats">${stat(uniq(t1), "زوار اليوم")}${stat(uniq(inDays(7)), "زوار آخر ٧ أيام")}${stat(u30, "زوار آخر ٣٠ يوم")}${stat(uniq(reqPage), "فتحوا صفحة الطلب", pct(uniq(reqPage), u30) + " من الزوار")}${stat(started, "بدوا يعبّون الطلب")}${stat(sent, "أرسلوا طلب", pct(sent, uniq(reqPage)) + " من اللي فتحوا صفحة الطلب")}${stat(openDrafts().length, "طلبات غير مكتملة", "تلقينها في تبويب «غير مكتملة»")}</div>
    <div class="vcard" style="margin-bottom:14px"><h3>الزوار يوميًا — آخر ٣٠ يوم</h3><div class="vchart">${days.map(([k, n]) => `<i style="height:${Math.round(n * 100 / max)}%" title="${k}: ${n} زائر"></i>`).join("")}</div><div class="vaxis"><span class="num">${days[0][0]}</span><span>اليوم</span></div></div>
    <div class="vgrid">
      <div class="vcard"><h3>من وين جوا</h3>${bars(count(firsts, v => srcName(v.src)), x => x)}</div>
      <div class="vcard"><h3>الأجهزة</h3>${bars(count(firsts, v => v.device === "mobile" ? "جوال" : "كمبيوتر"), x => x)}</div>
      <div class="vcard"><h3>الصفحات (زوار)</h3>${bars(count([...new Map(V.map(v => [v.visitor + "|" + v.page, v])).values()], v => ({ home: "الصفحة الرئيسية", request: "صفحة الطلب", privacy: "الخصوصية", about: "من نحن", services: "الخدمات", campaigns: "الحملات", join: "انضم كمسوق", works: "أعمالنا", contact: "تواصل معنا", track: "تتبّع طلبك", page: "صفحة مضافة" })[v.page] || v.page), x => x)}</div>
    </div></li>`;
}
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => selectTab(b)));
document.querySelector(".tabs").addEventListener("keydown", (e) => {
  if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
  const tabs = [...document.querySelectorAll(".tabs button")], i = tabs.findIndex(b => b.getAttribute("aria-selected") === "true");
  const other = tabs[(i + (e.key === "ArrowLeft" ? 1 : tabs.length - 1)) % tabs.length]; selectTab(other); other.focus();
});
/* البطاقات فوق: طلبات الخدمة وغيرها تفتح صفحة الطلبات، و«أعمالنا» يفتح صفحته في المحرر */
$("tiles").addEventListener("click", (e) => {
  if (e.target.closest("button[data-col]") && location.hash !== "#requests" && location.hash !== "") location.hash = "#requests";
  const w = e.target.closest("[data-open]"); if (w) { OPEN.home.pg = w.dataset.open.replace("pg:", ""); if (location.hash === "#home" && CUR && CUR.id === "home") { renderPanel(); const want = prevUrl(curPg()); if (!frame.src.endsWith(want)) frame.src = want; } }
});
function selectTab(b) { document.querySelectorAll(".tabs button").forEach(x => { const on = x === b; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; }); col = b.dataset.col; filter = "all"; openId = null; renderReq(); }
$("q").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); renderReq(); });
$("chips").addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; filter = b.dataset.f; openId = null; renderReq(); });
function matches(d) {
  const st = stOf(d);
  if (filter === "closed") { if (st !== "rejected" && st !== "refused") return false; }
  else if (filter !== "all" && st !== filter) return false;
  if (!query) return true;
  return (JSON.stringify(Object.values(d)) + " #" + refNo(d)).toLowerCase().includes(query.replace(/^#/, "")) || refNo(d).toLowerCase() === query.replace(/^#/, "");
}
/* رقم الطلب اللي يشوفه العميل بعد الإرسال (أول ٦ حروف من معرّف الطلب) */
const refNo = (d) => String(d && d.id || "").slice(0, 6).toUpperCase();
/* الخدمات اللي طلبها العميل، كل وحدة مرة (اللي يكتبها بنفسه تنحفظ في services وpicks) */
const wants = (d) => [...new Set([...(d.services || []).map(x => x.s), ...(d.picks || [])])];
function summary(d) {
  return col === "requests" ? [toDashReq(d) ? "لوحة المسوقين" : "", d.who, d.book && "«" + d.book + "»", nrm(d.pkg) === nrm(d.book) ? "" : d.pkg, inCamp(d) || txt(wants(d))].filter(Boolean).join(" · ")
    : [d.handle && "\u2066" + d.handle + "\u2069", txt(d.platforms), d.price && d.price + " ريال"].filter(Boolean).join(" · ");
}
function contactLinks(d) {
  let out = "";
  if (d.phone) {
    let n = String(d.phone).replace(/\D/g, "");
    if (n.startsWith("00")) n = n.slice(2);
    if (n.startsWith("05") && n.length === 10) n = "966" + n.slice(1); else if (n.startsWith("5") && n.length === 9) n = "966" + n;
    const hi = fill(col === "requests" ? (TPL.customer || TPL_DEF.customer) : (TPL.join || TPL_DEF.join), { "الاسم": d.name || "", "الكتاب": d.book || "", "الوكالة": agency(), "الخدمات": wants(d).join("، ") });
    out += `<button class="btn sm" type="button" data-wa="${n}" data-wato="${esc(d.name || "")}" data-wam="${esc(hi)}">واتساب</button>`;
  }
  if (d.email) out += `<a class="btn line sm" href="${esc(mailTo(d.email))}">بريد</a>`;
  return out;
}
/* الحملة في الحسابات (للقراءة)، وسعرها والمستلم والباقي. لو ما دخلت الحسابات: السعر من عرض الحاسبة */
let DEALS = [];
const dealOf = (d) => DEALS.find(x => x && (x.reqId === d.id || (d.dealId && x.id === d.dealId)));
const sar = (n) => Math.round(Number(n) || 0).toLocaleString("en-US") + " ر.س";
function priceLine(d) {
  const dl = dealOf(d), price = Number(dl ? dl.price : (d.quote || {}).price) || 0, left = price - (Number(dl && dl.got) || 0);
  return !price ? "" : sar(price) + (!dl ? "" : left > 0 ? " · باقي " + sar(left) : " · مستلم كامل ✓");
}
/* وش في الحملة وكم عددها، من بنود تسعيرها (نفس اللي يبان في صفحة الطلبات). بند واحد اسمه مثل اسم الحملة ما يوضّح شي، فما ينكتب */
const nrm = (t) => String(t || "").replace(/[\s\u0640\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();
function inCamp(d) {
  const dl = dealOf(d) || {}, q = d.quote || {}, L = [dl.items, q.items, (q.lines || []).map(x => x && ({ s: x.n, q: x.v }))].map(a => (a || []).filter(x => x && x.s)).find(a => a.length) || [];
  if (L.length === 1 && [dl.title, q.title, "حملة تسويقية", "حملة"].some(t => t && nrm(t) === nrm(L[0].s))) return "";
  return L.map(x => { const s = String(x.s).trim(), m = /\(([\d,]+) مقطع\)/.exec(s); return s.startsWith("مقاطع من صنّاع محتوى") ? (m ? m[1] : x.q) + " مقطع" : s + (Number(x.q) > 1 ? " × " + x.q : ""); }).join("، ");
}
function rows(d) {
  /* اللي تكتبينه عن الحملة في صفحة الطلبات (موقع المسوقين) يبان هنا بعد */
  const has = col === "requests" ? inCamp(d) : "", more = [...(has ? [[null, "وش في الحملة", has]] : []), ...(txt(d.campDesc) !== "" ? [[null, "تفاصيل الحملة", d.campDesc]] : [])];
  /* الحملة اللي جت من المحاسبة أو المخصّصة مو «حملة جاهزة» اختارها العميل، فاسمها «نوع الحملة» */
  const lab = ([k, l]) => k === "pkg" && (d.fromAcc || d.source === "calc" || /مخصّ?ص/.test(d.pkg)) ? "نوع الحملة" : l;
  const main = RF[col].filter(([k]) => txt(d[k]) !== ""), at = main.findIndex(([k]) => k === "pkg"); main.splice(at < 0 ? main.length : at + 1, 0, ...more); /* وش في الحملة: جنب نوعها */
  return [...main, ...(d.services || []).map(x => [null, "خدمة: " + x.s, x.d || "—"]), ...(d.answers || []).map(a => [null, a.l, a.v])]
    .map(r => r[0] === null ? [r[1], r[2]] : [lab(r), txt(d[r[0]])]);
}
/* رابط العميل: اسم الموقع بس وينفتح بضغطة، بدل رابط طويل */
const siteLk = (v) => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer" title="${esc(v)}"><bdi>${esc(u.hostname.replace(/^www\./, ""))}</bdi></a>` : ""; } catch { return ""; } };
/* تفاصيل الطلب: المهم قدامك (العميل وجواله، وكتابه، ووش طلب، وسعره وكم باقي، وموعده)، والباقي مطوي تحت «بقية التفاصيل».
   رقم الطلب وتاريخه ومرحلته فوق في السطر والخطوات. و«نسخ الطلب» ينسخ كل شي (rows) */
function infoHTML(d) {
  const t = (k) => String(txt(d[k])).trim(), price = priceLine(d), has = inCamp(d), ask = txt(wants(d));
  const dl = (L) => L.filter(r => String(r[1] ?? "").trim()).map(([l, v, h]) => `<dt>${esc(l)}</dt><dd>${h || esc(v)}</dd>`).join("");
  const top = dl([["العميل", [t("name") || "بدون اسم", t("who")].filter(Boolean).join(" · ")], ["الجوال", t("phone") && "\u2066" + t("phone") + "\u2069"], ["الكتاب", t("book")],
    ["الطلب", [nrm(d.pkg) === nrm(d.book) ? "" : t("pkg"), has || ask].filter(Boolean).join(" · ")], ["السعر", price || (stageOf(d) === "pricing" ? "ما تسعّر بعد (من الحاسبة)" : "")],
    ["الميزانية", price ? "" : t("budget")], ["الموعد المهم", t("date")], ["سبب الاعتذار", t("answerNote")]]);
  const rest = dl([["البريد", t("email")], ["النوع", t("genre")], ["حالة الكتاب", t("status")], ["يُباع في", t("where")], ["رابط", t("link"), siteLk(t("link"))], ["كلام العميل", t("notes")], ["الميزانية", price ? t("budget") : ""],
    ["الخدمات اللي طلبها", has ? ask : ""], ["تفاصيل الحملة", t("campDesc")], ...(d.services || []).map(x => [x.s, x.d]), ...(d.answers || []).map(a => [a.l, txt(a.v)])]);
  return `<div><dl>${top}</dl>${rest ? `<details class="d-more" id="mr-${esc(d.id)}"><summary>بقية التفاصيل${t("notes") ? " <small>(فيها كلام من العميل)</small>" : ""}</summary><dl>${rest}</dl></details>` : ""}</div>`;
}
function reqDetail(d) {
  if (col === "requests") return svcDetail(d);
  const st = d.state;
  const decide = st === "new"
    ? (col === "joinRequests"
      // طلبات انضمام المسوقين تنقبل أو تنرفض من لوحة المسوقين بس (مكان واحد)
      ? `<a class="btn sm" href="${MK_URL}admin.html" target="_blank" rel="noopener">افتحيه في لوحة المسوقين</a><p class="hint" style="flex-basis:100%;margin:6px 0 0">القبول والرفض من لوحة المسوقين: هناك ينضاف المسوق برمز دخوله.</p>`
      : `<button class="btn sm" type="button" data-accept="${esc(d.id)}">قبول</button><button class="btn danger sm" type="button" data-reject="${esc(d.id)}">رفض</button>`)
    : (col === "joinRequests" && st === "approved" && waNum(d.phone).length >= 10 ? `<button class="btn sm" type="button" data-wa="${waNum(d.phone)}" data-wato="${esc(d.name || "")}" data-wam="${esc(welcomeMsg(d))}">رسالة القبول بالواتساب</button>` : "") +
      (col === "joinRequests" && st === "approved" ? `<a class="btn line sm" href="${MK_URL}admin.html" target="_blank" rel="noopener">فتح لوحة المسوقين</a>` : "") +
      (d.agencyOk && d.state === "new" ? `<a class="btn line sm" href="https://book-campaigns.web.app/admin.html" target="_blank" rel="noopener">كمّلي في لوحة المسوقين</a>` : "") + `<button class="btn danger sm" type="button" data-del="${esc(d.id)}">حذف</button>`;
  return `<div class="detail" id="d-${esc(d.id)}"><dl><dt>التاريخ</dt><dd>${esc(when(d.createdAt))}</dd><dt>الحالة</dt><dd>${esc(SNAME[st] || st || "")}${d.agencyOk && d.state === "new" ? " · بانتظار لوحة المسوقين" : ""}</dd>
    ${rows(d).map(([l, v]) => `<dt>${esc(l)}</dt><dd>${/^@\S+$/.test(v) ? `<bdi>${esc(v)}</bdi>` : esc(v)}</dd>`).join("")}</dl>
    <div class="side"><div class="acts">${contactLinks(d)}<button class="btn line sm" type="button" data-copy="${esc(d.id)}">نسخ الطلب</button></div>
      <div class="field"><label for="nt-${esc(d.id)}">ملاحظة داخلية <small>(تظهر في لوحة المسوقين بعد)</small></label><textarea id="nt-${esc(d.id)}" maxlength="2000" placeholder="عرض السعر، موعد المكالمة…">${esc(d.adminNote || "")}</textarea></div>
      <div class="acts"><button class="btn sm" type="button" data-save="${esc(d.id)}">حفظ الملاحظة</button><span class="saved" aria-live="polite"></span></div>
      ${col === "requests" ? routesHTML(d) : ""}
      <div class="acts" style="margin-top:16px">${decide}</div></div></div>`;
}
/* تفاصيل طلب خدمة: المراحل، والأزرار حسب المرحلة */
function svcDetail(d) {
  const st = stageOf(d), B = (stage, label, cls = "line") => `<button class="btn ${cls} sm" type="button" data-stage="${stage}" data-id="${esc(d.id)}">${label}</button>`;
  let act = "";
  if (st === "new") act = `<button class="btn sm" type="button" data-accept="${esc(d.id)}">قبول</button><button class="btn danger sm" type="button" data-reject="${esc(d.id)}">رفض</button>`;
  if (st === "pricing") act = `<a class="btn sm" href="${CALC_URL}?req=${esc(d.id)}" target="_blank" rel="noopener">افتحيه في الحاسبة</a>`;
  const dashLk = toDashReq(d) ? `<a class="btn line sm" href="${MK_URL}admin.html" target="_blank" rel="noopener">لوحة المسوقين</a>` : "", doneTo = toDashReq(d) && !d.bookId ? "done-nobook" : "done";
  if (st === "prep") act = B("lastpay", "انتظار الدفعة الأخيرة", "") + B(doneTo, "اكتمل الطلب") + dashLk + B("pricing", "رجّعيه للتسعير");
  if (st === "lastpay") act = B(doneTo, "اكتمل الطلب", "") + dashLk + B("prep", "رجّعيه للتجهيز");
  if (st === "done") act = B("lastpay", "رجّعيه لانتظار الدفعة الأخيرة") + B("prep", "رجّعيه للتجهيز");
  if (st === "rejected") act = B("new", "رجّعيه جديد");
  if (st === "refused") act = B("pricing", "افتحيه للتسعير من جديد");
  /* المسوقين والفواتير والحسابات كاملة هناك */
  const full = `<a class="btn line sm" href="${MK_URL}orders.html#${encodeURIComponent(d.id)}" target="_blank" rel="noopener">افتحيه في صفحة الطلبات</a>`;
  return `<div class="detail" id="d-${esc(d.id)}">${stepperHTML(d)}${infoHTML(d)}
    <div class="side"><div class="acts">${contactLinks(d)}<button class="btn line sm" type="button" data-copy="${esc(d.id)}">نسخ الطلب</button></div>
      <div class="field"><label for="nt-${esc(d.id)}">ملاحظة داخلية <small>(تظهر في لوحة المسوقين بعد)</small></label><textarea id="nt-${esc(d.id)}" maxlength="2000" placeholder="موعد المكالمة، اتفاق المنفذ…">${esc(d.adminNote || "")}</textarea></div>
      <div class="acts"><button class="btn sm" type="button" data-save="${esc(d.id)}">حفظ الملاحظة</button><span class="saved" aria-live="polite"></span></div>
      <div class="field"><label for="cm-${esc(d.id)}">رسالة للعميل <small>(تظهر له في «تتبّع طلبك» برقم <span class="num">#${esc(refNo(d))}</span>)</small></label><textarea id="cm-${esc(d.id)}" maxlength="500" placeholder="مثل: استلمنا النسخ، والحملة تبدأ الأحد.">${esc(d.publicNote || "")}</textarea></div>
      <div class="acts"><button class="btn sm" type="button" data-cmsave="${esc(d.id)}">حفظ الرسالة</button><span class="saved" aria-live="polite"></span></div>
      ${routesHTML(d)}
      <div class="acts" style="margin-top:16px">${act}${full}<button class="btn danger sm" type="button" data-del="${esc(d.id)}">حذف</button></div></div></div>`;
}
function reqEmpty(h, p) { $("loading").hidden = true; $("list").innerHTML = ""; $("empty").hidden = false; $("empty-h").textContent = h; $("empty-p").textContent = p; }
function renderReq() {
  $("q").hidden = col === "visits"; $("csv").hidden = col === "drafts" || col === "visits" || col === "messages";
  if (col === "drafts") return renderDrafts();
  if (col === "messages") return renderMsgs();
  if (col === "visits") return renderVisits();
  const all = RQ[col];
  const chip = (key, label, n) => `<button type="button" data-f="${key}" aria-pressed="${filter === key}">${label} <span class="num">${toAr(n)}</span></button>`;
  $("chips").innerHTML = chip("all", "الكل", all.length) + (col === "requests"
    ? [["new", "جديد"], ["pricing", "بالتسعير"], ["prep", "قيد التجهيز"], ["lastpay", "انتظار الدفعة الأخيرة"], ["done", "مكتمل"]].map(([k, l]) => chip(k, l, all.filter(d => stageOf(d) === k).length)).join("") + chip("closed", "مقفل", all.filter(d => ["rejected", "refused"].includes(stageOf(d))).length)
    : STATES.map(([k, l]) => chip(k, l, all.filter(d => d.state === k).length)).join(""));
  if (!RQL[col]) { $("loading").hidden = false; $("list").innerHTML = ""; $("empty").hidden = true; return; }
  $("loading").hidden = true;
  const items = all.filter(matches);
  if (!all.length) return reqEmpty(col === "requests" ? "ما فيه طلبات خدمة بعد" : "ما فيه طلبات انضمام بعد", "أول ما يرسل أحد طلبًا من الموقع يظهر هنا. طلب الخدمة يوصل لوحة المسوقين بعد ما يوافق العميل على السعر.");
  if (!items.length) return reqEmpty("ما فيه نتائج", "غيّري الكلمة أو الحالة المختارة.");
  $("empty").hidden = true;
  /* القائمة تنرسم من جديد مع كل تحديث يوصل (حتى لما تحفظين خانة ثانية)، فاللي كتبتيه وما حفظتيه يرجع مكانه */
  const typed = [...$("list").querySelectorAll(".detail textarea")].filter(t => t.value !== t.defaultValue).map(t => [t.id, t.value]), act = document.activeElement;
  const on = act && act.tagName === "TEXTAREA" && $("list").contains(act) ? [act.id, act.selectionStart, act.selectionEnd] : null;
  const more = [...$("list").querySelectorAll("details.d-more[open]")].map(x => x.id);
  $("list").innerHTML = items.map(d => `<li class="item${openId === d.id ? " open" : ""}"><button class="row" type="button" data-open="${esc(d.id)}" aria-expanded="${openId === d.id}" aria-controls="d-${esc(d.id)}">
    <span class="nm">${col === "requests" ? `<span class="rref num" title="رقم الطلب">#${esc(refNo(d))}</span>` : ""}${esc(d.name || "بدون اسم")}</span><span class="sm">${esc(summary(d))}</span><span class="pill" data-s="${esc(stOf(d) || "")}">${esc(stLabel(d) || "—")}</span><span class="dt">${esc(when(d.createdAt))}</span>
    </button>${openId === d.id ? reqDetail(d) : ""}</li>`).join("");
  more.forEach(id => { if ($(id)) $(id).open = true; });
  typed.forEach(([id, v]) => { const t = $(id); if (t && v.trim() !== t.defaultValue.trim()) t.value = v; });
  if (on && $(on[0])) { $(on[0]).focus(); try { $(on[0]).setSelectionRange(on[1], on[2]); } catch { /* مكان المؤشر بس */ } }
  showSaid();
}
/* كلمة «تم الحفظ»: تنكتب جنب الزر الموجود الحين، وترجع لو انرسمت القائمة وهي توها طالعة */
const SAID = {};
function showSaid() {
  Object.keys(SAID).forEach(k => { const x = SAID[k], b = $("list").querySelector(`[${x.attr}="${CSS.escape(x.id)}"]`), m = b && b.parentNode.querySelector(".saved");
    if (Date.now() - x.at > 8000) { delete SAID[k]; return; } if (m) { m.className = "saved" + (x.bad ? " err" : ""); m.textContent = x.t; } });
}
function sayAt(attr, id, t, bad) { SAID[attr + id] = { attr, id, t, bad, at: Date.now() }; showSaid(); }
$("list").addEventListener("click", async (e) => {
  const md = e.target.closest("[data-mdone],[data-mnew]");
  if (md) { const id = md.dataset.mdone || md.dataset.mnew; try { await F.updateDoc(F.doc(db, "messages", id), { state: md.dataset.mdone ? "done" : "new" }); } catch (err) { toast("ما انحفظ: " + (err.code || err.message)); } return; }
  const mx = e.target.closest("[data-mdel]");
  if (mx) { if (!arm(mx, "اضغطي «حذف» مرة ثانية للتأكيد.")) return; try { await F.deleteDoc(F.doc(db, "messages", mx.dataset.mdel)); toast("انحذفت الرسالة."); } catch (err) { toast("ما انحذفت: " + (err.code || err.message)); } return; }
  const dd = e.target.closest("[data-ddel]");
  if (dd) { if (!arm(dd, "اضغطي «حذف» مرة ثانية للتأكيد.")) return; try { await F.deleteDoc(F.doc(db, "drafts", dd.dataset.ddel)); toast("انحذف."); } catch (err) { toast("ما انحذف: " + (err.code || err.message)); } return; }
  const o = e.target.closest("[data-open]");
  if (o) { openId = openId === o.dataset.open ? null : o.dataset.open; renderReq(); document.querySelector(`[data-open="${o.dataset.open}"]`)?.focus(); return; }
  const s = e.target.closest("[data-save]");
  if (s) { const id = s.dataset.save; s.disabled = true; sayAt("data-save", id, "");
    try { await F.updateDoc(F.doc(db, col, id), { adminNote: $("nt-" + id).value.trim() }); sayAt("data-save", id, "تم الحفظ."); }
    catch (err) { sayAt("data-save", id, "ما انحفظ: " + (err.code || err.message), true); } finally { s.disabled = false; } return; }
  const cm = e.target.closest("[data-cmsave]");
  if (cm) { const id = cm.dataset.cmsave, d = RQ.requests.find(x => x.id === id); if (!d) return; cm.disabled = true; sayAt("data-cmsave", id, "");
    const note = $("cm-" + id).value.trim().slice(0, 500);
    try { const b = F.writeBatch(db); b.update(F.doc(db, "requests", id), { publicNote: note }); b.set(F.doc(db, "track", refNo(d)), { note, updatedAt: F.serverTimestamp() }, { merge: true }); await b.commit();
      sayAt("data-cmsave", id, note ? "انحفظت، والعميل يشوفها الحين." : "انشالت الرسالة."); }
    catch (err) { sayAt("data-cmsave", id, "ما انحفظت: " + (err.code || err.message), true); } finally { cm.disabled = false; } return; }
  const ac = e.target.closest("[data-accept]");
  if (ac) { const d = RQ[col].find(x => x.id === ac.dataset.accept); ac.disabled = true;
    try { await approve(d); } catch (err) { toast("ما انحفظ: " + (err.code || err.message)); } finally { ac.disabled = false; } return; }
  const jo = e.target.closest("[data-joinok]");
  if (jo) { const d = RQ.joinRequests.find(x => x.id === jo.dataset.joinok); if (!d) return; jo.disabled = true; jo.textContent = "جارٍ القبول…";
    try { await approveJoin(d); } catch (err) { toast("ما انقبل: " + (err.code || err.message)); jo.disabled = false; jo.textContent = "قبول وإضافته للمسوقين"; } return; }
  const rs = e.target.closest("[data-resend]");
  if (rs) { const d = RQ[col].find(x => x.id === rs.dataset.resend), r = routesOf(d).find(x => x.name === rs.dataset.svc); if (!r || !r.who || !r.who.email) return;
    rs.disabled = true; const res = await sendExecEmail(r.who.email, d, [r]); rs.disabled = false;
    toast(res === "ok" ? "انرسل." : res === "activate" ? "المنفذ لازم يفعّل FormSubmit من الإيميل اللي وصله أول." : "ما انرسل. تأكدي من الإيميل والاتصال."); return; }
  const rj = e.target.closest("[data-reject]");
  if (rj) { if (!arm(rj, "اضغطي «رفض» مرة ثانية للتأكيد.")) return;
    try { await F.updateDoc(F.doc(db, col, rj.dataset.reject), col === "requests" ? { stage: "rejected", state: "rejected", "times.closed": F.serverTimestamp(), handledAt: F.serverTimestamp() } : { state: "rejected", handledAt: F.serverTimestamp() }); } catch (err) { toast("ما انحفظ: " + (err.code || err.message)); } return; }
  const sg = e.target.closest("[data-stage]");
  if (sg) {
    const d = RQ.requests.find(x => x.id === sg.dataset.id); let to = sg.dataset.stage; if (!d) return;
    const msg = { prep: stageOf(d) === "pricing" ? "اضغطي مرة ثانية: العميل وافق والطلب يروح للتجهيز. (الحاسبة تضيفه في «الحسابات» أول ما تنفتح)" : "اضغطي مرة ثانية: الطلب يرجع للتجهيز.", lastpay: "اضغطي مرة ثانية: الطلب ينتظر الدفعة الأخيرة من العميل.", refused: "اضغطي مرة ثانية: العميل اعتذر ويتقفل الطلب.", done: "اضغطي مرة ثانية: الطلب اكتمل.", "done-nobook": "انتبهي: الكتاب ما انضاف في لوحة المسوقين بعد. اضغطي مرة ثانية لو تبين تعلّمينه مكتمل.", pricing: "اضغطي مرة ثانية: الطلب يرجع للتسعير.", new: "اضغطي مرة ثانية: الطلب يرجع «جديد» وتقبلينه أو ترفضينه من جديد." }[to] || "اضغطي مرة ثانية للتأكيد.";
    if (to === "done-nobook") to = "done";
    if (!arm(sg, msg)) return;
    const ts = F.serverTimestamp(), from = stageOf(d), tm = d.times || {}, real = to === "lastpay" ? "prep" : to, up = { stage: real, state: legacyState(real) };
    /* «انتظار الدفعة الأخيرة» يتحفظ مرحلة prep ومعها lastPay (شوفي stageOf). وأي مرحلة ثانية تشيل العلامة، وتاريخ الخطوة اللي رجعنا قبلها يتشال عشان ما يبقى تاريخ على خطوة ما وصلناها */
    if (to === "lastpay") { up.lastPay = true; up["times.lastpay"] = ts; } else if (d.lastPay) up.lastPay = F.deleteField();
    if (to !== "lastpay" && to !== "done" && tm.lastpay) up["times.lastpay"] = F.deleteField();
    if (from === "done" && to !== "done" && tm.done) up["times.done"] = F.deleteField();
    if (to === "prep" && from === "pricing") Object.assign(up, { answer: "yes", "times.answered": ts, "times.prep": ts });
    else if (to === "prep" && !tm.prep) up["times.prep"] = ts; /* لو رجّعناه من «انتظار الدفعة» أو «اكتمل» يبقى تاريخ بداية التجهيز القديم */
    if (to === "refused") Object.assign(up, { answer: "no", "times.answered": ts, "times.closed": ts });
    if (to === "done") up["times.done"] = ts;
    if (to === "pricing") { up.answer = F.deleteField(); up.answerNote = F.deleteField(); up["times.reopened"] = ts; }
    if (to === "new") { up["times.reopened"] = ts; up["times.closed"] = F.deleteField(); }
    try { await F.updateDoc(F.doc(db, "requests", d.id), up); toast({ new: "رجع الطلب «جديد».", prep: from === "pricing" ? "الطلب صار قيد التجهيز." : "رجع الطلب للتجهيز.", lastpay: "الطلب بانتظار الدفعة الأخيرة.", refused: "تقفل الطلب: العميل اعتذر.", done: "اكتمل الطلب 🎉", pricing: "رجع الطلب للتسعير." }[to] || "انحفظ."); }
    catch (err) { toast("ما انحفظ: " + (err.code || err.message)); } return; }
  const del = e.target.closest("[data-del]");
  if (del) { if (!arm(del, "اضغطي «حذف» مرة ثانية. الحذف نهائي وينحذف من لوحة المسوقين بعد.")) return;
    try { await F.deleteDoc(F.doc(db, col, del.dataset.del)); if (col === "requests") F.deleteDoc(F.doc(db, "track", refNo({ id: del.dataset.del }))).catch(() => {}); openId = null; } catch (err) { toast("ما انحذف: " + (err.code || err.message)); } return; }
  const cp = e.target.closest("[data-copy]");
  if (cp) { const d = RQ[col].find(x => x.id === cp.dataset.copy);
    try { await navigator.clipboard.writeText([`الاسم: ${d.name}`, ...rows(d).map(([l, v]) => `${l}: ${v}`)].join("\n")); toast("تم نسخ الطلب."); } catch { toast("تعذّر النسخ."); } }
});
$("list").addEventListener("change", async (e) => {
  const el = e.target.closest("[data-assign]"); if (!el) return;
  const d = RQ.requests.find(x => x.id === el.dataset.id); if (!d) return;
  try { await F.updateDoc(F.doc(db, "requests", d.id), { assign: liveAssign(d) }); }
  catch (err) { toast("ما انحفظ الاختيار: " + (err.code || err.message)); }
});
$("csv").addEventListener("click", () => {
  const list = RQ[col].filter(matches);
  const extra = [...new Set(list.flatMap(d => (d.answers || []).map(a => a.l)))];
  const cols = [["name","الاسم"], ...RF[col], ["adminNote","ملاحظة"]];
  const more = col !== "requests" ? [] : [["رقم الطلب", d => "#" + refNo(d)], ["شرح الخدمات", d => (d.services || []).filter(x => x && x.d).map(x => x.s + ": " + x.d).join(" | ")], ["وش في الحملة", inCamp], ["تفاصيل الحملة", d => d.campDesc], ["رسالة للعميل", d => d.publicNote],
    ["السعر", d => Number((dealOf(d) || d.quote || {}).price) || ""], ["المستلم", d => dealOf(d) ? Number(dealOf(d).got) || 0 : ""]];
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const csv = [...cols.map(c => c[1]), ...extra, ...more.map(m => m[0]), "الحالة", "التاريخ"].map(cell).join(",") + "\n" +
    list.map(d => [...cols.map(([k]) => txt(d[k])), ...extra.map(l => ((d.answers || []).find(a => a.l === l) || {}).v || ""), ...more.map(m => m[1](d)), stLabel(d) || d.state, when(d.createdAt)].map(cell).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = (col === "requests" ? "طلبات-الخدمة" : "طلبات-المسوقين") + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

/* =============== content: load / publish =============== */
const ED = {
  home: { id: "home", title: "تعديل الصفحة الأساسية", page: "index.html", data: null, saved: null, undo: [], loading: null },
  request: { id: "request", title: "تعديل صفحة الطلبات", page: "request.html", data: null, saved: null, undo: [], loading: null },
  about: { id: "about", title: "تعديل صفحة من نحن", page: "about.html", data: null, saved: null, undo: [], loading: null }
};
const OPEN = { home: {}, request: {}, about: {} };
let CUR = null;
function loadContent(id) {
  const E = ED[id];
  if (!E.loading) E.loading = F.getDoc(F.doc(db, "siteContent", id)).then(s => {
    const j = s.exists() ? s.data().json : null;
    E.ver = s.exists() && s.data().updatedAt && s.data().updatedAt.toMillis ? s.data().updatedAt.toMillis() : 0;
    E.pub = j || JSON.stringify(WC.defaults(id));
    E.data = prep(id, E.pub); E.saved = JSON.stringify(E.data);
    let draft = null; try { draft = localStorage.getItem("waraq-draft-" + id); } catch {}
    E.draft = draft && draft !== E.saved ? draft : null;
  }).catch(err => { E.loading = null; throw err; });
  return E.loading;
}
/* request options get a hidden stable id, so a renamed option can be followed everywhere it is used */
function prep(id, json) {
  const D = JSON.parse(json);
  if (id === "home" || id === "about") (D.sections || []).forEach(s => { if (s && s.type === "join") s.data.fields = WC.joinFields(s.data); });
  // صفحة الانضمام: المميزات والخطوات تطلع في المحرر بنصها الحالي بدل ما تكون فاضية
  if (id === "home") { const JD = WC.defaults("home").sections.find(s => s.type === "join").data; (D.sections || []).forEach(s => { if (s && s.type === "join") ["perks", "steps", "teaser", "formTitle", "stepsTitle"].forEach(k => { if (s.data[k] === undefined) s.data[k] = WC.clone(JD[k]); }); }); }
  // نصوص جديدة ما انحفظت قبل (مثل «التالي» و«غيّر الحملة»): تطلع في المحرر بنصها الحالي بدل ما تكون فاضية
  if (id === "home" && window.WaraqPagesEdit) D.pages = WaraqPagesMerge(WaraqPagesEdit(), D.pages || {});
  if (id === "request") { const DF = WC.defaults("request"); Object.keys(DF).forEach(k => { if (typeof DF[k] === "string" && D[k] == null) D[k] = DF[k]; }); }
  if (id === "request") { WC.normRequest(D); reqFields(D).forEach(f => { if (Array.isArray(f.options)) f.options.forEach((o, i) => { if (o && !o.id) o.id = "o" + i; }); }); }
  return D;
}
const reqFields = (D) => ((D && D.parts) || []).flatMap(p => p.fields || []);
const baseT = (s) => String(s || "").replace(/\s*\(.*\)\s*$/, "").trim();
const sameRef = (ref, t) => !!ref && (ref === t || baseT(ref) === baseT(t) || baseT(t).startsWith(baseT(ref)));
function refOptions(src) {
  const f = reqFields(ED.request.data).find(x => x.key === src);
  return f && Array.isArray(f.options) ? f.options.filter(o => o && o.t && !/^#/.test(o.t)) : [];
}
/* every place on the home page that points at a request option */
function homeRefs(H, fn) {
  ((H && H.sections) || []).forEach(s => {
    if (s.type === "campaigns") ["a", "b"].forEach(k => (s.data[k] || []).forEach(c => fn(c, "pick", "picks")));
    if (s.type === "band") { fn(s.data, "pick", "picks"); fn(s.data, "who", "who"); }
  });
}
/* campaign cards → the «حملة جاهزة» options of the order form (linked by the card's cid). Returns true if something changed. */
function syncPkg(H, Rq) {
  const f = reqFields(Rq).find(x => x.key === "pkg"); if (!f || !Array.isArray(f.options)) return false;
  const sec = ((H && H.sections) || []).find(s => s.type === "campaigns"); if (!sec) return false;
  const before = JSON.stringify(f.options), live = new Set();
  [["a", false], ["b", true]].forEach(([k, pub]) => (sec.data[k] || []).forEach(c => {
    if (!c || !c.title || !c.cid) return;
    live.add(c.cid);
    const sameAud = (t) => pub === /\(دار نشر\)/.test(t);
    let o = f.options.find(x => x && x.cid === c.cid) || f.options.find(x => x && x.t && !x.cid && !/^#/.test(x.t) && sameAud(x.t) && baseT(x.t) === baseT(c.title));
    if (!o) { o = { id: uid("o") }; const h = pub ? -1 : f.options.findIndex(x => x && /^#/.test(x.t || "") && /دور|دار/.test(x.t)); if (h >= 0) f.options.splice(h, 0, o); else f.options.push(o); }
    o.t = c.title + (pub && !/\(.*\)$/.test(c.title) ? " (دار نشر)" : ""); o.cid = c.cid;
    if (c.hidden) o.hidden = true; else delete o.hidden;
  }));
  // options with no card behind them (deleted campaign) are hidden, not deleted: they can come back from «تعديل صفحة الطلبات»
  f.options.forEach(o => { if (o && o.t && !/^#/.test(o.t) && (!o.cid || !live.has(o.cid))) o.hidden = true; });
  return JSON.stringify(f.options) !== before;
}
/* «خدمات متخصصة» في الصفحة الأساسية → خيارات «خدمات مخصصة» في نموذج الطلب. كل خدمة لها معرّف ثابت (sid) يربطها بخيارها:
   خدمة جديدة = خيار جديد، تغيّر اسمها = يتغيّر اسم الخيار (وأسئلته تبقى)، انخفت أو انحذفت = الخيار ينخفي. الخيارات اللي مو مربوطة بخدمة ما تنلمس.
   يرجّع أسماء الخيارات اللي تغيّرت [قديم، جديد] عشان روابط البطاقات تتحدّث. */
const PICK_ALIAS = { "معارض الكتاب": ["معرض كتاب"], "تصاميم خاصة": ["بوسترات"], "حملة ترويجية متكاملة": ["حملة متكاملة"] };   // ربط أول مرة للخيارات القديمة
function syncPicks(H, Rq) {
  const f = reqFields(Rq).find(x => x.key === "picks"); if (!f || !Array.isArray(f.options)) return null;
  const sec = ((H && H.sections) || []).find(s => s.type === "services"); if (!sec) return null;
  const before = JSON.stringify(f.options), live = new Set(), ren = [], norm = t => String(t || "").replace(/\s+/g, " ").trim();
  (sec.data.items || []).forEach(it => {
    if (!it || !norm(it.title)) return;
    if (!it.sid) it.sid = uid("s");
    const t = norm(it.title), off = !!(it.hidden || sec.hidden); live.add(it.sid);
    let o = f.options.find(x => x && x.sid === it.sid) ||
      f.options.find(x => x && !x.sid && x.t && (norm(x.t) === t || (PICK_ALIAS[t] || []).includes(norm(x.t))));
    if (!o) { if (off) return; o = { id: uid("o"), t }; f.options.push(o); }
    if (o.t !== t) { ren.push([o.t, t]); if (o.t) o.aka = [...new Set([...(o.aka || []), norm(o.t)])].slice(-5); o.t = t; }
    o.sid = it.sid;
    if (off) o.hidden = true; else delete o.hidden;
  });
  f.options.forEach(o => { if (o && o.sid && !live.has(o.sid)) o.hidden = true; });
  return JSON.stringify(f.options) !== before ? ren : null;
}
/* الحفظ ما يكتب فوق نسخة أحدث انحفظت من جهاز أو صفحة ثانية بعد ما انفتح المحرر هنا (الاسترجاع من السجل يتجاوز هذا عن قصد) */
async function publish(id, json, note, force) {
  const ref = F.doc(db, "siteContent", id), E = ED[id];
  await F.runTransaction(db, async (tx) => {
    const cur = await tx.get(ref);
    const v = cur.exists() && cur.data().updatedAt && cur.data().updatedAt.toMillis ? cur.data().updatedAt.toMillis() : 0;
    if (!force && E.ver != null && v && v !== E.ver) { const e = new Error("stale"); e.code = "stale"; throw e; }
    tx.set(ref, { json, updatedAt: F.serverTimestamp() });
    tx.set(F.doc(F.collection(db, "siteHistory")), { kind: id, json, at: F.serverTimestamp(), note: String(note || "").slice(0, 300), by: (USER && USER.email || "").slice(0, 120) });
  });
  try { const s = await F.getDoc(ref); E.ver = s.exists() && s.data().updatedAt && s.data().updatedAt.toMillis ? s.data().updatedAt.toMillis() : E.ver; } catch {}
  ED[id].saved = json; ED[id].pub = json;
  try { localStorage.setItem("waraq-content-" + id, json); } catch {}
}
const isDirty = (id) => ED[id].data && JSON.stringify(ED[id].data) !== ED[id].saved;
const anyDirty = () => isDirty("home") || isDirty("request") || isDirty("about");
window.addEventListener("beforeunload", (e) => { if (anyDirty()) { e.preventDefault(); e.returnValue = ""; } });

/* =============== editor schema =============== */
const S = (k, l, t = "text", ex = {}) => ({ k, l, t, ...ex });
const TITLE = S("title", "العنوان", "text", { title: true }), SUB = S("sub", "السطر تحت العنوان");
const L = (k, l, item, tpl, tk, ex = {}) => S(k, l, "list", { item, tpl, tk, ...ex });
const TYPES = {
  hero: { name: "الواجهة", unique: true, nav: false, fields: [S("title", "العنوان", "text", { title: true }), S("highlight", "الكلمة المظللة بالأصفر"), S("lead", "النص تحت العنوان", "area"), S("cta2", "الزر الثاني (يودّي للحملات)"),
      L("bullets", "النقاط تحت الأزرار", [S("text", "النقطة", "text", { title: true })], { text: "نقطة جديدة" }, "text")] },
  services: { name: "الخدمات", fields: [TITLE, SUB, S("button", "زر الطلب تحت الخدمات", "text", { hint: "فاضي = «اطلب خدمة»" }), L("items", "الخدمات", [S("title", "اسم الخدمة", "text", { title: true }), S("text", "الوصف", "area"), S("tags", "الوسوم", "text", { hint: "افصلي بينها بفاصلة ،" })], { title: "خدمة جديدة", text: "", tags: "" }, "title")],
    make: () => ({ title: "خدماتنا", sub: "", items: [{ title: "خدمة جديدة", text: "", tags: "" }] }) },
  campaigns: { name: "الحملات الجاهزة", unique: true, fields: [TITLE, SUB, S("tabA", "اسم التبويب الأول"), S("tabB", "اسم التبويب الثاني"), S("button", "نص زر الحملة"), S("more", "نص زر التفاصيل في البطاقة", "text", { hint: "فاضي = «التفاصيل»" }),
      L("a", "حملات التبويب الأول", null, null, "title"), L("b", "حملات التبويب الثاني", null, null, "title")],
    make: () => ({ title: "حملات جاهزة", sub: "", tabA: "للمؤلفين", tabB: "لدور النشر", button: "اطلب هذه الحملة", a: [], b: [] }) },
  cols: { name: "أعمدة", fields: [TITLE, SUB, L("items", "الأسباب", [S("title", "العنوان", "text", { title: true }), S("text", "النص", "area")], { title: "عنوان جديد", text: "" }, "title")],
    make: () => ({ title: "لماذا نحن", sub: "", items: [{ title: "عنوان", text: "" }, { title: "عنوان", text: "" }, { title: "عنوان", text: "" }] }) },
  steps: { name: "خطوات", fields: [TITLE, SUB, L("items", "الخطوات", [S("title", "الخطوة", "text", { title: true }), S("text", "الشرح", "area")], { title: "خطوة جديدة", text: "" }, "title")],
    make: () => ({ title: "كيف نعمل", sub: "", items: [{ title: "الخطوة الأولى", text: "" }, { title: "الخطوة الثانية", text: "" }, { title: "الخطوة الثالثة", text: "" }] }) },
  band: { name: "شريط دعوة", fields: [S("title", "العنوان", "text", { title: true }), S("text", "النص", "area"), S("button", "نص الزر"), S("who", "يختار في صفحة الطلب «أنت»", "ref", { src: "who" }), S("pick", "يختار في صفحة الطلب «وش تحتاج؟»", "ref", { src: "picks" })],
    make: () => ({ title: "عنوان الشريط", text: "", button: "اطلب خدمة", who: "", pick: "" }) },
  faq: { name: "أسئلة شائعة", fields: [TITLE, SUB, L("items", "الأسئلة", [S("q", "السؤال", "text", { title: true }), S("a", "الجواب", "area")], { q: "سؤال جديد؟", a: "" }, "q")],
    make: () => ({ title: "أسئلة شائعة", sub: "", items: [{ q: "سؤال جديد؟", a: "" }] }) },
  text: { name: "نص حر", fields: [TITLE, SUB, S("text", "النص", "area", { rows: 8, hint: "سطر فاضي بين الفقرات" })], make: () => ({ title: "عنوان", sub: "", text: "" }) },
  works: { name: "أعمالنا", fields: [TITLE, SUB, S("cats", "التصنيفات", "area", { rows: 3, hint: "كل سطر تصنيف، مثل: تصاميم، فيديوهات، مستندات. تطلع أزرار تصفية في صفحة «أعمالنا»" }),
      L("items", "الأعمال", [S("kind", "نوع العمل", "select", { re: true, opts: [["image", "صورة"], ["video", "مقطع فيديو"], ["document", "مستند"], ["link", "رابط لعمل"]] }),
        S("title", "العنوان", "text", { title: true }), S("text", "وصف قصير", "area"), S("cat", "التصنيف", "catsel"),
        S("img", "الصورة (للمقطع والمستند والرابط: صورة الغلاف، اختيارية)", "img"),
        S("file", "ملف المستند (PDF حتى ٦٠٠ كيلوبايت)", "file", { only: "document" }),
        S("link", "الرابط", "text", { ltr: true, hint: "للمقطع: رابط يوتيوب أو تيك توك أو إنستقرام أو درايف. للمستند الكبير: رابط درايف. للرابط: رابط العمل" }),
        S("linkText", "نص زر الرابط", "text", { hint: "فاضي = «رابط العمل»" }),
        S("featured", "يظهر في الصفحة الرئيسية", "bool")],
      { kind: "image", img: "", file: "", title: "عمل جديد", text: "", cat: "", link: "", linkText: "", featured: true }, "title")],
    make: () => ({ title: "أعمالنا", sub: "نماذج من حملات وتصاميم سويناها لكتّاب ودور نشر.", cats: "تصاميم\nفيديوهات\nمستندات", items: [] }) },
  quotes: { name: "آراء العملاء", fields: [TITLE, SUB, L("items", "الآراء", [S("quote", "الرأي", "area"), S("name", "الاسم", "text", { title: true }), S("role", "الصفة أو الكتاب")], { quote: "", name: "اسم العميل", role: "" }, "name")],
    make: () => ({ title: "قالوا عنا", sub: "", items: [{ quote: "", name: "اسم العميل", role: "" }] }) },
  request: { name: "قسم اطلب خدمة", unique: true, fields: [TITLE, SUB, S("boxTitle", "عنوان المربع"), S("boxText", "نص المربع", "area"), S("button", "نص الزر"), S("waButton", "زر الواتساب"), S("socialText", "نص الحسابات")],
    make: () => WC.defaults("home").sections.find(s => s.type === "request").data },
  join: { name: "انضم كمسوق", unique: true, fields: [TITLE, SUB,
    L("fields", "خانات النموذج", [S("label", "اسم الخانة", "text", { title: true }),
      S("type", "نوع الخانة", "select", { opts: [["text", "نص قصير"], ["area", "نص طويل"], ["tel", "رقم جوال"], ["number", "رقم"], ["checks", "اختيارات (أكثر من وحدة)"], ["radio", "اختيار واحد"]] }),
      S("options", "الخيارات", "area", { hint: "لخانات الاختيار بس. كل سطر خيار" }), S("placeholder", "نص رمادي داخل الخانة"), S("required", "إجبارية", "bool")],
      { label: "خانة جديدة", type: "text", options: "", placeholder: "", required: false }, "label", { lockKeys: ["name", "handle"] }),
    S("button", "زر الإرسال"), S("okTitle", "عنوان رسالة النجاح"), S("okText", "نص رسالة النجاح", "area")],
    make: () => WC.defaults("home").sections.find(s => s.type === "join").data }
};
TYPES.free = { name: "عناصر حرة", fields: [S("title", "العنوان (اختياري)", "text", { title: true }), S("sub", "السطر تحت العنوان (اختياري)"),
  L("items", "العناصر", [S("kind", "نوع العنصر", "select", { re: true, opts: [["text", "نص"], ["button", "زر"], ["image", "صورة"]] }), S("text", "النص (للزر: نص الزر، للصورة: وصف تحتها)", "area", { rows: 2, title: true }),
    S("link", "الرابط", "text", { ltr: true, only2: "button" }), S("style", "شكل الزر", "select", { only2: "button", opts: [["", "أزرق"], ["line", "أبيض بإطار"], ["acc", "أصفر"]] }), S("img", "الصورة", "img", { only2: "image" })],
    { kind: "text", text: "", link: "", style: "", img: "" }, "text")],
  make: () => ({ title: "", sub: "", items: [{ kind: "text", text: "اكتبي هنا." }, { kind: "button", text: "اطلب خدمة", link: "request.html", style: "" }] }) };
const CARD = [S("label", "الوسم الصغير"), S("title", "اسم الحملة", "text", { title: true }), S("text", "الوصف"), S("items", "المميزات", "area", { hint: "كل سطر ميزة" }), S("pick", "تنختار في صفحة الطلب «وش تحتاج؟»", "ref", { src: "picks" }), S("star", "تمييزها (الأكثر طلبًا)", "bool")];
TYPES.campaigns.fields[TYPES.campaigns.fields.findIndex(x => x.k === "a")] = L("a", "حملات التبويب الأول", CARD, { label: "", title: "حملة جديدة", text: "", items: "", pick: "", star: false }, "title");
TYPES.campaigns.fields[TYPES.campaigns.fields.findIndex(x => x.k === "b")] = L("b", "حملات التبويب الثاني", CARD, { label: "", title: "حملة جديدة", text: "", items: "", pick: "", star: false }, "title");
/* الخدمات والحملات والانضمام صار لها صفحات، والرئيسية تعرض مختصرها وزر يفتح صفحتها */
const TEASER = S("teaser", "نص الزر اللي يفتح صفحتها من الرئيسية");
TYPES.services.fields.push(TEASER); TYPES.campaigns.fields.push(TEASER);
TYPES.join.fields.push(S("teaser", "نص الزر اللي يفتح صفحة الانضمام"), S("formTitle", "عنوان النموذج في صفحة الانضمام"),
  L("perks", "مميزات الانضمام (أعلى صفحة الانضمام)", [S("title", "الميزة", "text", { title: true }), S("text", "الشرح", "area")], { title: "ميزة جديدة", text: "" }, "title"),
  S("stepsTitle", "عنوان الخطوات"), L("steps", "خطوات الانضمام", [S("title", "الخطوة", "text", { title: true }), S("text", "الشرح")], { title: "خطوة جديدة", text: "" }, "title"));
const BRAND = [S("name", "اسم الوكالة", "text", { title: true }), S("tagline", "الوصف القصير"), S("cta", "زر «اطلب خدمة» في الأعلى"), S("whatsapp", "رقم الواتساب", "text", { hint: "بالصيغة الدولية مثل 9665XXXXXXXX. فاضي = أزرار الواتساب مخفية", ltr: true }),
  S("email", "البريد للتواصل", "text", { ltr: true, hint: "يطلع أسفل الموقع. فاضي = ما يطلع" }), S("handle", "اسم الحساب", "text", { ltr: true }), S("domain", "الدومين", "text", { ltr: true }), S("year", "سنة الحقوق"),
  L("socials", "الحسابات", [S("name", "المنصة", "text", { title: true }), S("url", "الرابط", "text", { ltr: true })], { name: "منصة", url: "https://" }, "name"),
  L("links", "أزرار في الشريط العلوي", [S("text", "نص الزر", "text", { title: true }), S("url", "الرابط", "text", { ltr: true, hint: "رابط كامل يبدأ بـ https:// أو اسم صفحة" })], { text: "زر جديد", url: "https://" }, "text"),
  S("country", "السطر تحت اسم الوكالة أسفل الموقع", "text", { hint: "فاضي = «المملكة العربية السعودية»" }), S("noCountry", "إخفاء هذا السطر", "bool"),
  S("contactTitle", "عنوان «تواصل معنا» أسفل الموقع", "text", { hint: "فاضي = «تواصل معنا»" }),
  S("footNames", "أسفل الموقع: إظهار الأسماء جنب الأيقونات (بدونه: أيقونات بس جنب بعض)", "bool"),
  S("contactNoMenu", "إخفاء أيقونات «تواصل معنا» من القائمة (الفهرس)", "bool"),
  L("footBlocks", "أقسام إضافية أسفل الموقع (زي «تواصل معنا»)", [S("title", "عنوان القسم", "text", { title: true }), S("noMenu", "إخفاء هذا القسم من القائمة (الفهرس)", "bool"),
    L("items", "الروابط", [S("name", "الاسم", "text", { title: true, hint: "يطلع لما تفعّلين إظهار الأسماء" }), S("url", "الرابط", "text", { ltr: true, hint: "https://… أو mailto:بريد" })], { name: "", url: "https://" }, "name")],
    { title: "قسم جديد", items: [] }, "title")];
const SEO = [S("title", "عنوان الصفحة في قوقل والتبويب"), S("description", "وصف الصفحة في نتائج البحث", "area")];

const FTYPES = [["text","نص قصير"],["textarea","نص طويل"],["tel","جوال"],["email","بريد"],["url","رابط"],["radio","اختيار واحد"],["checks","اختيار متعدد"],["select","قائمة منسدلة"],["number","رقم"],["date","تاريخ"],["svclist","خدمات يضيفها العميل (+ أضف خدمة)"]];
const FTN = Object.fromEntries(FTYPES);
const CORE_NAMES = { who:"الصفة (مؤلف / دار نشر)", name:"الاسم", book:"عنوان الكتاب", genre:"نوع الكتاب", date:"الموعد المهم", status:"حالة الكتاب", where:"أين يُباع", link:"الرابط", picks:"الخدمات المطلوبة", pkg:"الحملة الجاهزة", budget:"الميزانية", notes:"التفاصيل", phone:"الجوال", email:"البريد" };
const REQ_TEXTS = [S("title", "العنوان"), S("highlight", "الكلمة المظللة"), S("intro", "النص تحت العنوان", "area"), S("submit", "زر الإرسال"), S("next", "زر «التالي» (الخطوة الأولى)"), S("next2", "زر الخطوة الثانية (يودي للمراجعة)"), S("backReview", "زر الرجوع للمراجعة (بعد «تعديل»)"), S("step1", "اسم الخطوة الأولى"), S("step2", "اسم الخطوة الثانية"), S("step3", "اسم الخطوة الثالثة (المراجعة قبل الإرسال)"), S("step4", "اسم الخطوة الرابعة (بعد الإرسال)"),
  S("checkTitle", "المراجعة: العنوان"), S("checkNote", "المراجعة: تنبيه إن الطلب ما انرسل للحين", "area"), S("reviewEdit", "المراجعة: زر «تعديل»"),
  S("orderLabel", "بعد الإرسال: عنوان رقم الطلب"), S("orderNote", "بعد الإرسال: النص تحت رقم الطلب", "area"),
  S("consent", "نص الموافقة قبل الإرسال", "area", { hint: "عبارة «سياسة الخصوصية» تصير رابط لصفحة السياسة" }), S("consentErr", "تنبيه لو ما وافق"),
  S("agree", "النص تحت زر الإرسال", "area"), S("saveNote", "ملاحظة حفظ الطلب أول بأول", "area"),
  S("pkgFeat", "عنوان «مميزات الحملة»"), S("pkgChange", "زر «غيّر الحملة»"), S("pkgRemove", "زر «إزالة الحملة»"), S("pkgAdd", "زر «إضافة حملة»"),
  S("whoNote", "النص جنب «أنت» لما تحددها الحملة"), S("lockNote", "تنبيه خدمة الحملة المقفولة", "text", { hint: "{الخدمة} = اسم الخدمة" }),
  S("okTitle", "عنوان رسالة النجاح"), S("okText", "نص رسالة النجاح", "area"), S("afterTitle", "عنوان «بعد ما ترسل الطلب»"),
  L("after", "خطوات «بعد ما ترسل الطلب»", [S("title", "الخطوة", "text", { title: true }), S("text", "الشرح")], { title: "خطوة", text: "" }, "title")];

/* =============== editor: generic form builder =============== */
const getP = (o, p) => p === "" ? o : p.split(".").reduce((a, k) => a == null ? a : a[k], o);
function setP(o, p, v) { const ks = p.split("."), last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; }
const uid = (pre) => pre + Math.random().toString(36).slice(2, 8);
function ops(path, i, n, item, opts = {}) {
  return `<span class="ops">
    <button class="ib" type="button" data-op="up" data-p="${path}" data-i="${i}" title="فوق" aria-label="تحريك لفوق"${i === 0 ? " disabled" : ""}>${ICON.up}</button>
    <button class="ib" type="button" data-op="down" data-p="${path}" data-i="${i}" title="تحت" aria-label="تحريك لتحت"${i === n - 1 ? " disabled" : ""}>${ICON.down}</button>
    <button class="ib" type="button" data-op="hide" data-p="${path}" data-i="${i}" title="${item.hidden ? "إظهار" : "إخفاء"}" aria-label="${item.hidden ? "إظهار" : "إخفاء"}"${opts.noHide ? " disabled" : ""}>${item.hidden ? ICON.off : ICON.eye}</button>
    <button class="ib" type="button" data-op="del" data-p="${path}" data-i="${i}" title="حذف" aria-label="حذف"${opts.noDel ? " disabled" : ""}>${ICON.del}</button></span>`;
}
function inputHTML(f, base, obj) {
  const p = (base ? base + "." : "") + f.k, v = obj ? obj[f.k] : "", id = "e-" + p.replace(/\./g, "-");
  const hint = f.hint ? ` <small>(${esc(f.hint)})</small>` : "";
  if (f.t === "list") return listHTML(f, p, v || []);
  if (f.t === "subs") return subsHTML(p, Array.isArray(v) ? v : []);
  if (f.t === "img") return `<div class="fld"><span class="lab">${esc(f.l)} <small>(تنصغّر تلقائيًا وتنحفظ مع الموقع)</small></span><div class="imgpick">` +
    (v ? `<img data-wimg="${esc(v)}" alt="">` : `<span class="hint">ما فيه صورة</span>`) +
    `<label class="btn line sm">${v ? "تغيير الصورة" : "اختاري صورة"}<input type="file" accept="image/*" data-imgp="${p}" hidden></label>` +
    (v ? `<button type="button" class="btn line sm" data-imgdel="${p}">إزالة</button>` : "") + `<span class="saved" data-imgmsg="${p}" aria-live="polite"></span></div></div>`;
  if (f.only && obj && (obj.kind || "image") !== f.only) return "";
  if (f.only2 && obj && (obj.kind || "text") !== f.only2) return "";
  if (f.t === "order") {
    const arr = Array.isArray(v) ? v : [];
    return `<div class="lst"><h4>${esc(f.l)}</h4><p class="hint">الواجهة دايم أول شي. رتّبي الباقي بالأسهم، والعين تخفي القسم بدون ما ينحذف.</p>` + arr.map((it, i) =>
      `<div class="ordrow${it.hidden ? " off" : ""}"><span>${esc(HOME_SEC_NAMES[it.id] || it.id)}</span>${ops(p, i, arr.length, it, { noDel: true })}</div>`).join("") + `</div>`;
  }
  if (f.t === "catsel") {
    const secP = base.replace(/\.items\.\d+$/, ""), cats = String((getP(CUR.data, secP) || {}).cats || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const all = v && !cats.includes(v) ? cats.concat([v]) : cats;
    return `<div class="fld"><label for="${id}">${esc(f.l)} <small>(التصنيفات تنكتب فوق في «التصنيفات»)</small></label><select id="${id}" data-p="${p}"><option value="">بدون تصنيف</option>${all.map(c => `<option${c === v ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div>`;
  }
  if (f.t === "file") return `<div class="fld"><span class="lab">${esc(f.l)}</span><div class="imgpick">` +
    (v ? `<span class="hint">📄 فيه ملف مرفوع</span>` : `<span class="hint">ما فيه ملف</span>`) +
    `<label class="btn line sm">${v ? "تغيير الملف" : "اختاري ملف PDF"}<input type="file" accept="application/pdf" data-filep="${p}" hidden></label>` +
    (v ? `<button type="button" class="btn line sm" data-imgdel="${p}">إزالة</button>` : "") + `<span class="saved" data-imgmsg="${p}" aria-live="polite"></span></div></div>`;
  if (f.t === "bool") return `<label class="chk"><input type="checkbox" data-p="${p}"${v ? " checked" : ""}>${esc(f.l)}</label>`;
  if (f.t === "area") return `<div class="fld"><label for="${id}">${esc(f.l)}${hint}</label><textarea id="${id}" data-p="${p}" rows="${f.rows || 3}">${esc(v)}</textarea></div>`;
  if (f.t === "ref") {
    const os = refOptions(f.src), hit = os.find(o => o.t === v) || os.find(o => sameRef(v, o.t));
    const opt = (val, lab, sel) => `<option value="${esc(val)}"${sel ? " selected" : ""}>${esc(lab)}</option>`;
    return `<div class="fld"><label for="${id}">${esc(f.l)} <small>(الخيارات من «تعديل صفحة الطلبات»)</small></label><select id="${id}" data-p="${p}">` +
      opt("", "بدون", !v) + os.map(o => opt(o.t, o.t + (o.hidden ? " (مخفي)" : ""), hit === o)).join("") +
      (v && !hit ? opt(v, v + " (مو موجود في صفحة الطلبات)", true) : "") + `</select></div>`;
  }
  if (f.t === "select") return `<div class="fld"><label for="${id}">${esc(f.l)}${hint}</label><select id="${id}" data-p="${p}"${f.re ? ' data-re="1"' : ""}>${f.opts.map(([a, b]) => `<option value="${esc(a)}"${a === v ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></div>`;
  return `<div class="fld"><label for="${id}">${esc(f.l)}${hint}</label><input type="text" id="${id}" data-p="${p}" value="${esc(v)}"${f.title ? ' data-title="1"' : ""}${f.ltr ? ' dir="ltr"' : ""}></div>`;
}
function fieldsHTML(schema, base, obj) { return schema.map(f => inputHTML(f, base, obj)).join(""); }
function listHTML(f, p, arr) {
  const open = OPEN[CUR.id];
  return `<div class="lst"><h4>${esc(f.l)} <span class="hint">${toAr(arr.length)}</span></h4>` +
    arr.map((it, i) => { const k = p + "." + i, t = (it && it[f.tk]) || "عنصر " + toAr(i + 1);
      return `<details class="card${it.hidden ? " off" : ""}" data-k="${k}"${open[k] ? " open" : ""}><summary><span class="t"><span class="tt">${esc(t)}</span></span>${ops(p, i, arr.length, it, f.lockKeys && it && f.lockKeys.includes(it.key) ? { noHide: true, noDel: true } : {})}</summary><div class="body">${fieldsHTML(f.item, k, it)}</div></details>`;
    }).join("") + `<div class="addrow"><button class="btn line sm" type="button" data-op="add" data-p="${p}" data-tpl='${esc(JSON.stringify(f.tpl))}'>+ إضافة</button></div></div>`;
}

/* ---- home panel ---- */
function homePanel(D) {
  const isAbout = CUR && CUR.id === "about", open = OPEN[isAbout ? "about" : "home"], n = D.sections.length;
  let h = isAbout
    ? `<details class="card" data-k="brand"${open.brand ? " open" : ""}><summary><span class="t">معلومات الصفحة <small>رابطها في الشريط العلوي، البحث</small></span></summary><div class="body">
      ${inputHTML(S("menu", "اسمها في الشريط العلوي", "text", { hint: "فاضي = يختفي رابط الصفحة من الشريط" }), "", D)}
      <p class="hint">الشعار والحسابات وزر «اطلب خدمة» تتعدّل من «تعديل الصفحة الأساسية» ← معلومات عامة.</p>
      <div class="lst"><h4>الظهور في قوقل</h4>${fieldsHTML(SEO, "seo", D.seo || {})}</div></div></details>`
    : `<details class="card" data-k="brand"${open.brand ? " open" : ""}><summary><span class="t">معلومات عامة <small>الاسم، الواتساب، الحسابات، البحث</small></span></summary><div class="body">${fieldsHTML(BRAND, "brand", D.brand)}
    <div class="lst"><h4>الظهور في قوقل</h4>${fieldsHTML(SEO, "seo", D.seo || {})}</div></div></details>`;
  if (!isAbout && D.pages) return sitePanel(D, open);
  h += `<h4 class="hint" style="margin:16px 2px 8px">أقسام الصفحة بالترتيب</h4>`;
  h += D.sections.map((s, i) => {
    const T = TYPES[s.type] || { name: s.type, fields: [] }, k = "sec:" + s.id;
    return `<details class="card${s.hidden ? " off" : ""}" data-k="${k}" data-sec="${i}"${open[k] ? " open" : ""}><summary><span class="t">${esc(T.name)}<small class="tt">${esc(s.data.title || "")}</small></span>${ops("sections", i, n, s)}</summary><div class="body">
      ${T.nav === false ? "" : `<div class="two">${inputHTML(S("nav", "اسمه في القائمة العلوية", "text", { hint: "فاضي = ما يظهر" }), "sections." + i, s)}</div>`}
      ${fieldsHTML(T.fields, "sections." + i + ".data", s.data)}</div></details>`;
  }).join("");
  const have = new Set(D.sections.map(s => s.type));
  const addable = Object.entries(TYPES).filter(([t, T]) => T.make && !(T.unique && have.has(t)));
  h += `<div class="addrow" style="margin:6px 0 30px"><select id="sec-type" aria-label="نوع القسم">${addable.map(([t, T]) => `<option value="${t}">${esc(T.name)}</option>`).join("")}</select><button class="btn sm" type="button" data-op="sec-add">+ إضافة قسم</button></div>`;
  return h;
}

/* ---- «نصوص الصفحات»: نصوص النسخة الجديدة (الواجهة، الرحلة، الدعوة، عناوين الصفحات، من نحن، تواصل معنا) ---- */
const PH = [S("eyebrow", "الكلمة الصغيرة فوق العنوان"), S("title", "العنوان", "text", { title: true }), S("lead", "النص تحت العنوان", "area"),
  S("seoTitle", "عنوان الصفحة في قوقل والتبويب"), S("seoDesc", "وصف الصفحة في نتائج قوقل", "area", { rows: 2, hint: "جملة أو جملتين" }),
  S("hideNav", "إخفاء الصفحة من القائمة وأسفل الموقع (تظل تنفتح برابطها)", "bool")];
/* أقسام كل صفحة: الاسم، والخانات اللي تخصها */
const ONAMES = { stack: "الخدمات", why: "لماذا ورق", faq: "الأسئلة الشائعة", cta: "البطاقة الزرقاء الأخيرة", campaigns: "الحملات", grid: "الأعمال والتصنيفات", story: "القصة", values: "القيم", process: "منهجنا",
  fast: "الطريق الأسرع", channels: "قنواتنا", support: "الدعم الفني", who: "البطاقات الداكنة", join: "المميزات ونموذج الانضمام", track: "مربع التتبّع" };
const FAQP = [["p", "faq", "العنوان"], ["s", "faq", "الأسئلة (نفسها في الخدمات والحملات)", ["items"]]];
const PSEC = {
  services: { stack: [["s", "services", "الخدمات", ["items"]]], why: [["p", "servicesWhy", "العنوان"], ["s", "cols", "الأسباب", ["items"]]], faq: FAQP },
  campaigns: { campaigns: [["p", "campaignsHead", "العنوان فوق الحملات"], ["s", "campaigns", "الحملات", ["tabA", "tabB", "button", "a", "b"]]], faq: FAQP },
  works: { grid: [["s", "works", "الأعمال والتصنيفات", ["cats", "items"]]] },
  about: { story: [["pf", "about", "القصة", ["story"]]], values: [["pf", "about", "القيم", ["values"]]], process: [["p", "about.process", "العنوان"], ["p", "", "المحطات (نفس محطات الرئيسية)"]] },
  contact: { fast: [["p", "contact.fast", "الطريق الأسرع"]], channels: [["p", "contact.channels", "قنواتنا"]], support: [["p", "contact.support", "الدعم الفني"]], who: [["pf", "contact", "البطاقات", ["who", "note"]]] },
  join: { join: [["p", "join", "المميزات وعنوان النموذج"], ["s", "join", "نموذج الانضمام", ["fields", "button", "okTitle", "okText"]]] },
  track: { track: [] }
};
const FONT_OPTS = [["EYEN Ammon", "عين عمّون (خط الموقع)"], ["Felfel", "فلفل (خط الموقع)"], ["IBM Plex Sans Arabic", "آي بي إم بلكس"], ["Tajawal", "تجوّل"], ["Cairo", "القاهرة"], ["Almarai", "المراعي"], ["Noto Kufi Arabic", "نوتو كوفي"], ["Readex Pro", "ريدكس"], ["Amiri", "أميري (نسخ)"], ["Lalezar", "لاله‌زار (عريض)"]];
const LOOK = [S("display", "خط العناوين", "select", { opts: FONT_OPTS }), S("body", "خط النصوص", "select", { opts: FONT_OPTS }),
  S("scale", "حجم النص في الموقع", "select", { opts: [["85", "أصغر"], ["90", "أصغر شوي"], ["100", "عادي"], ["110", "أكبر شوي"], ["120", "أكبر"]] })];
const ANNC = [S("on", "إظهار الشريط", "bool"), S("text", "نص الشريط", "text", { hint: "مثل: خصم ٢٠٪ على حملات معرض الرياض" }), S("link", "رابط عند الضغط (اختياري)", "text", { ltr: true, hint: "رابط يبدأ بـ https:// أو اسم صفحة مثل campaigns.html" })];
const HOME_SEC_NAMES = { marquee: "الشريط المتحرك", works: "من أعمالنا", journey: "رحلة كتابك", why: "لماذا رحلة ورق", cta: "البطاقة الزرقاء الأخيرة" };
const PAGES_UI = [
  ["الواجهة (الصفحة الرئيسية)", "home", [S("badge", "الشارة فوق العنوان"), S("line1", "العنوان: السطر الأول"), S("line2", "العنوان: السطر الثاني"), S("highlight", "الكلمة الملوّنة بالأزرق"), S("lead", "النص تحت العنوان", "area"),
    S("cta1", "الزر الأول (اطلب خدمة)"), S("cta2", "الزر الثاني (الخدمات)"), S("cover", "الجملة على غلاف الكتاب"),
    L("stats", "الأرقام على غلاف الكتاب", [S("n", "الرقم", "text", { title: true, ltr: true }), S("l", "تحته")], { n: "0", l: "" }, "n"),
    S("marquee", "الشريط المتحرك", "area", { rows: 5, hint: "كل سطر كلمة" })]],
  ["الرئيسية: من أعمالنا", "home.works", [S("eyebrow", "الكلمة الصغيرة"), S("title", "العنوان", "text", { title: true }), S("lead", "النص تحته"), S("all", "زر «كل الأعمال»")]],
  ["الرئيسية: رحلة كتابك", "home.journey", [S("eyebrow", "الكلمة الصغيرة"), S("title", "العنوان", "text", { title: true }), S("go", "البطاقة الأخيرة"), S("button", "زر البطاقة الأخيرة")]],
  ["محطات الرحلة (الرئيسية ومن نحن)", "", [L("steps", "المحطات", [S("title", "المحطة", "text", { title: true }), S("text", "الشرح", "area")], { title: "محطة جديدة", text: "" }, "title")]],
  ["الرئيسية: لماذا رحلة ورق", "home.why", [S("eyebrow", "الكلمة الصغيرة"), S("text", "الجملة الكبيرة", "area")]],
  ["الدعوة الأخيرة (البطاقة الزرقاء)", "cta", [S("title", "السطر الأول", "text", { title: true }), S("highlight", "السطر الثاني"), S("lead", "النص تحته"), S("button", "الزر")]],
  ["عنوان صفحة الخدمات", "pages.services", PH], ["عنوان صفحة الحملات", "pages.campaigns", PH], ["عنوان صفحة أعمالنا", "pages.works", PH],
  ["عنوان صفحة من نحن", "pages.about", PH], ["عنوان صفحة تواصل معنا", "pages.contact", PH], ["عنوان صفحة الانضمام", "pages.join", PH], ["عنوان صفحة تتبّع طلبك", "pages.track", PH],
  ["صفحة الخدمات: لماذا ورق", "servicesWhy", [S("eyebrow", "الكلمة الصغيرة"), S("title", "العنوان", "text", { title: true })]],
  ["الأسئلة الشائعة (الخدمات والحملات)", "faq", [S("eyebrow", "الكلمة الصغيرة"), S("title", "العنوان", "text", { title: true }), S("sub", "النص تحته")]],
  ["صفحة الحملات: العنوان فوق الحملات", "campaignsHead", [S("eyebrow", "الكلمة الصغيرة"), S("title", "العنوان", "text", { title: true }), S("sub", "النص تحته")]],
  ["صفحة من نحن", "about", [S("story", "جملة القصة الكبيرة", "area"),
    L("values", "القيم", [S("title", "القيمة", "text", { title: true }), S("text", "الشرح"), S("icon", "الأيقونة", "select", { opts: [["feather", "ريشة"], ["target", "هدف"], ["heart", "قلب"], ["spark", "نجمة"], ["users", "أشخاص"]] })], { title: "قيمة جديدة", text: "", icon: "spark" }, "title")]],
  ["صفحة من نحن: منهجنا", "about.process", [S("eyebrow", "الكلمة الصغيرة"), S("title", "العنوان", "text", { title: true }), S("lead", "النص تحته", "area")]],
  ["تواصل معنا: الطريق الأسرع", "contact.fast", [S("eyebrow", "الكلمة الصغيرة"), S("title", "العنوان", "text", { title: true }), S("text", "النص", "area"), S("button", "الزر")]],
  ["تواصل معنا: قنواتنا", "contact.channels", [S("eyebrow", "الكلمة الصغيرة"), S("title", "العنوان", "text", { title: true })]],
  ["تواصل معنا: الدعم الفني", "contact.support", [S("title", "العنوان", "text", { title: true }), S("text", "النص", "area")]],
  ["تواصل معنا: البطاقات الداكنة", "contact", [L("who", "البطاقات", [S("title", "العنوان", "text", { title: true }), S("text", "النص"), S("link", "نص الرابط"), S("href", "الرابط", "text", { ltr: true })], { title: "عنوان", text: "", link: "", href: "request.html" }, "title"), S("note", "السطر الأخير")]],
  ["صفحة الانضمام", "join", [L("perks", "المميزات المرقّمة", [S("title", "الميزة", "text", { title: true }), S("text", "الشرح")], { title: "ميزة جديدة", text: "" }, "title"), S("formTitle", "عنوان النموذج")]]
];
/* المحرر بترتيب صفحات الموقع: كل صفحة صندوق فيه نصوصها وقوائمها بنفس ترتيبها في الموقع، والمعاينة تفتح نفس الصفحة */
const UI = (path) => PAGES_UI.find(x => x[1] === path);
const pick = (type, keys) => keys.map(k => (TYPES[type].fields.find(f => f.k === k))).filter(Boolean);
const SITE_PAGES = [
  { k: "home", name: "الصفحة الرئيسية", page: "index.html", parts: [["o", "homeOrder", "ترتيب أقسام الرئيسية"], ["seo", "", "الظهور في قوقل (الصفحة الرئيسية)"], ["p", "home", "الواجهة"], ["p", "home.works", "من أعمالنا"], ["p", "home.journey", "رحلة كتابك"], ["p", "", "محطات الرحلة"], ["p", "home.why", "لماذا رحلة ورق"], ["p", "cta", "البطاقة الزرقاء الأخيرة (في كل الصفحات)"]] },
  { k: "services", name: "خدماتنا", page: "services.html", parts: [["p", "pages.services", "عنوان الصفحة"], ["s", "services", "الخدمات", ["items"]], ["p", "servicesWhy", "لماذا ورق"], ["s", "cols", "أسباب «لماذا ورق»", ["items"]], ["p", "faq", "الأسئلة الشائعة (هنا وفي الحملات)"], ["s", "faq", "الأسئلة", ["items"]]] },
  { k: "campaigns", name: "الحملات", page: "campaigns.html", parts: [["p", "pages.campaigns", "عنوان الصفحة"], ["p", "campaignsHead", "العنوان فوق الحملات"], ["s", "campaigns", "الحملات", ["tabA", "tabB", "button", "a", "b"]]] },
  { k: "works", name: "أعمالنا", page: "works.html", parts: [["p", "pages.works", "عنوان الصفحة"], ["s", "works", "الأعمال والتصنيفات", ["cats", "items"]]] },
  { k: "about", name: "من نحن", page: "about.html", parts: [["p", "pages.about", "عنوان الصفحة"], ["p", "about", "القصة والقيم"], ["p", "about.process", "منهجنا (محطاته نفس محطات الرحلة في الصفحة الرئيسية)"]] },
  { k: "contact", name: "تواصل معنا", page: "contact.html", parts: [["p", "pages.contact", "عنوان الصفحة"], ["p", "contact.fast", "الطريق الأسرع"], ["p", "contact.channels", "قنواتنا (الحسابات من «معلومات عامة»)"], ["p", "contact.support", "الدعم الفني"], ["p", "contact", "البطاقات الداكنة"]] },
  { k: "join", name: "انضم كمسوق", page: "join.html", parts: [["p", "pages.join", "عنوان الصفحة"], ["p", "join", "المميزات وعنوان النموذج"], ["s", "join", "نموذج الانضمام", ["fields", "button", "okTitle", "okText"]]] },
  { k: "track", name: "تتبّع طلبك", page: "track.html", parts: [["p", "pages.track", "عنوان الصفحة"]] },
  { k: "look", name: "الخطوط والإعلان", page: "index.html", parts: [["f", "style", "الخطوط وحجم النص", LOOK], ["f", "announce", "شريط الإعلان أعلى الموقع", ANNC]] }
];
/* صفحات الموقع تبويبات: تختارين صفحة وتطلع نصوصها لحالها، والمعاينة تفتح نفس الصفحة */
function curPg() { const k = OPEN.home.pg; if (/^c:\d+$/.test(k || "") && CUR && CUR.data.pages && (CUR.data.pages.custom || [])[+k.slice(2)]) return k; return k === "brand" || SITE_PAGES.some(G => G.k === k) ? k : "home"; }
function pgPage(k) { if (/^c:\d+$/.test(k || "")) { const c = ((CUR && CUR.data.pages && CUR.data.pages.custom) || [])[+k.slice(2)]; return "page.html?p=" + encodeURIComponent((c && c.slug) || ""); } const G = SITE_PAGES.find(x => x.k === k); return G ? G.page : "index.html"; }
function prevUrl(k) { const u = pgPage(k); return u + (u.includes("?") ? "&" : "?") + "preview=1"; }
/* أقسام مضافة: أنواع تنضاف لأي صفحة */
const XTYPES = [["free", "عناصر حرة (نص، أزرار، صور)"], ["text", "نص حر"], ["quotes", "آراء العملاء"], ["faq", "أسئلة"], ["cols", "بطاقات"], ["steps", "خطوات"], ["band", "شريط دعوة"]];
/* «عناصر إضافية» داخل الصناديق */
const BLOCK = [S("kind", "نوع العنصر", "select", { re: true, opts: [["text", "نص"], ["button", "زر"], ["image", "صورة"]] }),
  S("text", "النص (للزر: نص الزر، للصورة: وصف تحتها)", "area", { rows: 2, title: true }),
  S("link", "الرابط", "text", { ltr: true, only2: "button", hint: "https://… أو اسم صفحة مثل request.html" }),
  S("style", "شكل الزر", "select", { only2: "button", opts: [["", "أزرق"], ["line", "أبيض بإطار"], ["acc", "أصفر"]] }),
  S("img", "الصورة", "img", { only2: "image" })];
function blocksField(key, PD) {
  const bl = PD.blocks || {};
  return `<div class="xblk">${inputHTML(L(key, "عناصر إضافية (نص، زر، صورة)", BLOCK, { kind: "text", text: "", link: "", style: "", img: "" }, "text"), "pages.blocks", bl)}</div>`;
}
function extraBlock(path, arr, open) {
  arr = Array.isArray(arr) ? arr : [];
  return `<div class="xsecs"><h4 class="hint" style="margin:18px 2px 8px">أقسام مضافة (تطلع قبل البطاقة الزرقاء الأخيرة)</h4>` + arr.map((s, i) => {
    const T = TYPES[s.type] || { name: s.type, fields: [] }, k = path + "." + i, fl = T.fields.filter(f => f.k !== "teaser" && f.k !== "nav");
    return `<details class="card hsec${s.hidden ? " off" : ""}" data-k="${k}"${open[k] ? " open" : ""}><summary><span class="t">${esc(T.name)}<small class="tt">${esc((s.data && s.data.title) || "")}${s.hidden ? " (مخفي)" : ""}</small></span>${ops(path, i, arr.length, s)}</summary><div class="body">${fieldsHTML(fl, k + ".data", s.data || {})}</div></details>`;
  }).join("") + `<div class="addrow"><select data-xtype aria-label="نوع القسم">${XTYPES.map(([t, n]) => `<option value="${t}">${n}</option>`).join("")}</select><button class="btn sm" type="button" data-op="xsec-add" data-p="${path}">+ إضافة قسم</button></div></div>`;
}
/* صناديق كل صفحة: العنوان والعناصر اللي تخص نفس القسم مع بعض */
const BOXES = {
  services: [["عنوان الصفحة وقوقل", [0]], ["الخدمات", [1]], ["لماذا ورق", [2, 3]], ["الأسئلة الشائعة (تطلع هنا وفي الحملات)", [4, 5]]],
  campaigns: [["عنوان الصفحة وقوقل", [0]], ["الحملات", [1, 2]]],
  works: [["عنوان الصفحة وقوقل", [0]], ["الأعمال والتصنيفات", [1]]],
  about: [["عنوان الصفحة وقوقل", [0]], ["القصة والقيم", [1]], ["منهجنا", [2]]],
  contact: [["عنوان الصفحة وقوقل", [0]], ["الطريق الأسرع", [1]], ["قنواتنا", [2]], ["الدعم الفني", [3]], ["البطاقات الداكنة", [4]]],
  join: [["عنوان الصفحة وقوقل", [0]], ["المميزات المرقّمة", [1]], ["نموذج الانضمام", [2]]],
  track: [["عنوان الصفحة وقوقل", [0]]]
};
function sitePanel(D, open) {
  const PD = D.pages, cur = curPg();
  const CP = Array.isArray(PD.custom) ? PD.custom : [];
  const tabs = `<div class="pgtabs" role="tablist" aria-label="صفحات الموقع">` + SITE_PAGES.concat(CP.map((c, i) => ({ k: "c:" + i, name: (c.nav || c.title || "صفحة") + (c.hidden ? " (مخفية)" : "") })), [{ k: "brand", name: "معلومات عامة" }]).map(G =>
    `<button type="button" role="tab" data-pg="${G.k}" aria-selected="${G.k === cur}">${esc(G.name)}</button>`).join("") + `<button type="button" class="newpg" data-op="page-add">+ صفحة جديدة</button></div>`;
  if (/^c:\d+$/.test(cur)) {
    const i = +cur.slice(2), c = CP[i], base = "pages.custom." + i;
    const F = [S("nav", "اسمها في القائمة"), S("showNav", "تطلع في القائمة وأسفل الموقع", "bool"), S("slug", "رابط الصفحة", "text", { ltr: true, hint: "حروف إنجليزية وأرقام وشرطة بس. الرابط: page.html?p=الرابط" }),
      S("eyebrow", "الكلمة الصغيرة فوق العنوان"), S("title", "العنوان", "text", { title: true }), S("lead", "النص تحت العنوان", "area"), S("seoTitle", "عنوان الصفحة في قوقل"), S("seoDesc", "وصف الصفحة في قوقل", "area", { rows: 2 })];
    return tabs + `<div class="pgbody" data-k="pg:${cur}"><div class="pghead"><h3>${esc(c.title || "صفحة")}</h3><span class="acts"><a class="btn line sm" href="${pgPage(cur)}" target="_blank" rel="noopener">فتح الصفحة</a>${ops("pages.custom", i, CP.length, c)}</span></div>` +
      `<details class="card hsec" data-k="cp:${i}:info"${open["cp:" + i + ":info"] !== false ? " open" : ""}><summary><span class="t">معلومات الصفحة<small class="tt">${esc(c.slug || "")}</small></span></summary><div class="body">${fieldsHTML(F, base, c)}</div></details>` +
      extraBlock(base + ".sections", c.sections, open) + `</div>`;
  }
  if (cur === "brand") return tabs + `<div class="pgbody" data-k="brand"><div class="pghead"><h3>معلومات عامة</h3><span class="hint">الاسم، الواتساب، الحسابات، والظهور في قوقل</span></div>${fieldsHTML(BRAND, "brand", D.brand)}<div class="lst"><h4>الظهور في قوقل</h4>${fieldsHTML(SEO, "seo", D.seo || {})}</div></div>`;
  const G = SITE_PAGES.find(x => x.k === cur);
  if (G.k === "home") return tabs + `<div class="pgbody" data-k="pg:home"><div class="pghead"><h3>${esc(G.name)}</h3><a class="btn line sm" href="${G.page}" target="_blank" rel="noopener">فتح الصفحة</a></div>${homeCards(D, open)}${extraBlock("pages.extra.home", (PD.extra || {}).home, open)}</div>`;
  const partHTML = ([kind, path, title, keys], inBox) => {
    const h = inBox ? `<h4>${esc(title)}</h4>` : "";
    if (kind === "p") { const u = UI(path); if (!u) return ""; return `<div class="lst">${h}${fieldsHTML(u[2], "pages" + (path ? "." + path : ""), path ? getP(PD, path) : PD)}</div>`; }
    if (kind === "f") return `<div class="lst">${h}${fieldsHTML(keys, "pages." + path, PD[path] || {})}</div>`;
    if (kind === "seo") return `<div class="lst">${h}${fieldsHTML(SEO, "seo", D.seo || {})}</div>`;
    const i = D.sections.findIndex(x => x && x.type === path);
    if (i < 0) return `<div class="lst">${h}<p class="hint">هذا القسم مو موجود. <button class="btn line sm" type="button" data-op="sec-make" data-t="${path}">إضافته</button></p></div>`;
    return `<div class="lst" data-sec="${i}">${h}${fieldsHTML(pick(path, keys), "sections." + i + ".data", D.sections[i].data)}</div>`;
  };
  const subOf = ([kind, path]) => {
    if (kind === "p" || kind === "pf") { const v = path ? getP(PD, path) : null; return v ? (v.title || v.eyebrow || v.story || v.note || "") : ""; }
    if (kind === "f") { const v = PD[path] || {}; return path === "announce" ? (v.on ? v.text || "" : "مطفي") : [v.display, v.body].filter(Boolean).join(" · "); }
    const x = D.sections.find(y => y && y.type === path); if (!x) return "";
    const n = (x.data.items || x.data.a || []).length; return n ? "العدد: " + toAr(n) : (x.data.title || "");
  };
  if (PSEC[G.k]) {
    const order = ((PD.order || {})[G.k]) || [], partP = (x) => x[0] === "pf" ? `<div class="lst"><h4>${esc(x[2])}</h4>${fieldsHTML(UI(x[1])[2].filter(f => x[3].includes(f.k)), "pages." + x[1], getP(PD, x[1]))}</div>` : partHTML(x, true);
    const bx = (k, name, sub, inner, opsH, hidden) => `<details class="card hsec${hidden ? " off" : ""}" data-k="${k}"${open[k] ? " open" : ""}><summary><span class="t">${esc(name)}<small class="tt">${esc(sub || "")}${hidden ? " (مخفي)" : ""}</small></span>${opsH || ""}</summary><div class="body">${inner}</div></details>`;
    const headB = bx("ob:" + G.k + ":head", "عنوان الصفحة وقوقل", (getP(PD, "pages." + G.k) || {}).title, partHTML(["p", "pages." + G.k, ""], false) + blocksField(G.k + ":head", PD));
    const secs = order.map((o, i) => {
      const inner = o.id === "cta" ? fieldsHTML(UI("cta")[2], "pages.cta", PD.cta) + blocksField("cta", PD) + `<p class="hint">نص البطاقة نفسه في كل الصفحات. الإخفاء هنا لهذي الصفحة بس.</p>`
        : ((PSEC[G.k][o.id] || []).map(partP).join("") || `<p class="hint">ما فيه نصوص تتعدّل هنا.</p>`) + blocksField(G.k + ":" + o.id, PD);
      const sub = o.id === "cta" ? PD.cta.title : subOf((PSEC[G.k][o.id] || [])[0] || ["", ""]);
      return bx("ob:" + G.k + ":" + o.id, ONAMES[o.id] || o.id, sub, inner, ops("pages.order." + G.k, i, order.length, o, { noDel: true }), o.hidden);
    }).join("");
    return tabs + `<div class="pgbody" data-k="pg:${G.k}"><div class="pghead"><h3>${esc(G.name)}</h3><a class="btn line sm" href="${G.page}" target="_blank" rel="noopener">فتح الصفحة</a></div>${headB}${secs}${extraBlock("pages.extra." + G.k, (PD.extra || {})[G.k], open)}</div>`;
  }
  const groups = (BOXES[G.k] || G.parts.map((x, n) => [x[2], [n]])).map(([t, idx]) => [t, idx.map(n => G.parts[n]).filter(Boolean)]);
  const body = groups.map(([t, parts], gi) => {
    const k = "bx:" + G.k + ":" + gi, multi = parts.length > 1;
    const head = parts[0] && parts[0][0] === "p" && /^pages\./.test(parts[0][1]) ? blocksField(G.k + ":head", PD) : "";
    return `<details class="card hsec" data-k="${k}"${open[k] ? " open" : ""}><summary><span class="t">${esc(t)}<small class="tt">${esc(subOf(parts[0]) || "")}</small></span></summary><div class="body">${parts.map(x => partHTML(x, multi)).join("")}${head}</div></details>`;
  }).join("");
  return tabs + `<div class="pgbody" data-k="pg:${G.k}"><div class="pghead"><h3>${esc(G.name)}</h3><a class="btn line sm" href="${G.page}" target="_blank" rel="noopener">فتح الصفحة</a></div>${body}${G.k === "look" ? "" : extraBlock("pages.extra." + G.k, (PD.extra || {})[G.k], open)}</div>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("#panel [data-pg]"); if (!b || !CUR || CUR.id !== "home") return;
  OPEN.home.pg = b.dataset.pg; renderPanel(); panel.scrollTop = 0;
  const want = prevUrl(curPg()); if (!frame.src.endsWith(want)) frame.src = want;
});
/* الصفحة الرئيسية: كل قسم صندوق فيه نصوصه وأسهم الترتيب والعين، بنفس ترتيبه في الموقع */
function homeCards(D, open) {
  const PD = D.pages, order = Array.isArray(PD.homeOrder) ? PD.homeOrder : [], heroF = UI("home")[2].filter(f => f.k !== "marquee");
  const box = (k, name, inner, opsHTML, hidden, sub) => `<details class="card hsec${hidden ? " off" : ""}" data-k="${k}"${open[k] ? " open" : ""}><summary><span class="t">${esc(name)}<small class="tt">${esc(sub || "")}${hidden ? " (مخفي)" : ""}</small></span>${opsHTML || ""}</summary><div class="body">${inner}</div></details>`;
  const wi = D.sections.findIndex(x => x && x.type === "works");
  const SUBT = { marquee: () => String(PD.home.marquee || "").split(/\r?\n/)[0], works: () => PD.home.works.title, journey: () => PD.home.journey.title, why: () => PD.home.why.eyebrow, cta: () => PD.cta.title };
  const lst = (t, html) => `<div class="lst"><h4>${esc(t)}</h4>${html}</div>`;
  const BODY = {
    marquee: () => fieldsHTML(UI("home")[2].filter(f => f.k === "marquee"), "pages.home", PD.home),
    works: () => lst("عنوان القسم في الرئيسية", fieldsHTML(UI("home.works")[2], "pages.home.works", PD.home.works)) +
      (wi < 0 ? `<p class="hint">ما فيه قسم أعمال. <button class="btn line sm" type="button" data-op="sec-make" data-t="works">إضافته</button></p>`
        : `<div data-sec="${wi}">${fieldsHTML(pick("works", ["cats", "items"]), "sections." + wi + ".data", D.sections[wi].data)}</div>`),
    journey: () => lst("عنوان القسم", fieldsHTML(UI("home.journey")[2], "pages.home.journey", PD.home.journey)) + fieldsHTML(UI("")[2], "pages", PD),
    why: () => fieldsHTML(UI("home.why")[2], "pages.home.why", PD.home.why) + blocksField("home:why", PD),
    cta: () => fieldsHTML(UI("cta")[2], "pages.cta", PD.cta) + blocksField("cta", PD) + `<p class="hint">نفس البطاقة تطلع آخر كل صفحات الموقع.</p>`
  };
  return box("hs:hero", "الواجهة", fieldsHTML(heroF, "pages.home", PD.home) + blocksField("home:hero", PD) + `<p class="hint">الواجهة دايم أول شي في الصفحة.</p>`, "", false, [PD.home.line1, PD.home.line2, PD.home.highlight].join(" ")) +
    order.map((it, i) => BODY[it.id] ? box("hs:" + it.id, HOME_SEC_NAMES[it.id] || it.id, BODY[it.id](), ops("pages.homeOrder", i, order.length, it, { noDel: true }), it.hidden, SUBT[it.id] ? SUBT[it.id]() : "") : "").join("") +
    box("hs:seo", "الظهور في قوقل", fieldsHTML(SEO, "seo", D.seo || {}), "", false, (D.seo || {}).title || "");
}

/* ---- request form panel ---- */
/* حقول تفصيلية داخل الخيار: تطلع تحته في صفحة الطلب لما يختاره العميل */
function subsHTML(p, arr) {
  const open = OPEN[CUR.id];
  return `<div class="lst subs"><h4>تفاصيل تطلع لما يختار العميل هذا الخيار <span class="hint">${toAr(arr.length)}</span></h4>` +
    arr.map((sf, i) => { const k = p + "." + i;
      return `<details class="card${sf.hidden ? " off" : ""}" data-k="${k}"${open[k] ? " open" : ""}><summary><span class="t"><span class="tt">${esc(sf.label || "حقل")}</span></span><span class="tag">${esc(FTN[sf.type] || sf.type)}</span>${sf.required ? '<span class="tag">إلزامي</span>' : ""}${ops(p, i, arr.length, sf)}</summary><div class="body">${subEditor(sf, k)}</div></details>`;
    }).join("") + `<div class="addrow"><button class="btn line sm" type="button" data-op="sub-add" data-p="${p}">+ حقل تفصيلي</button></div></div>`;
}
function subEditor(f, base) {
  const isChoice = !!WC.CHOICE[f.type];
  return inputHTML(S("label", "اسم الحقل", "text", { title: true }), base, f) +
    inputHTML(S("type", "نوع الحقل", "select", { opts: FTYPES, re: true }), base, f) +
    inputHTML(S("hint", "ملاحظة صغيرة جنب الاسم"), base, f) +
    (isChoice ? listHTML(L("options", "الخيارات", [S("t", "نص الخيار", "text", { title: true })], { t: "خيار جديد" }, "t"), base + ".options", Array.isArray(f.options) ? f.options : [])
      : inputHTML(S("placeholder", "النص الرمادي داخل الخانة"), base, f)) +
    (["textarea", "radio", "checks"].includes(f.type) ? "" : inputHTML(S("width", "العرض", "select", { opts: [["half", "نص السطر"], ["full", "سطر كامل"]] }), base, f)) +
    inputHTML(S("required", "إلزامي (لما يظهر)", "bool"), base, f);
}
/* حقل مشروط قديم (f.when): نعرض اسم الخيار اللي يظهره */
function whenNames(D, f) {
  const src = f.when && reqFields(D).find(x => x.id === f.when.f); if (!src) return [];
  return src.options.filter(o => o && (f.when.o || []).includes(o.id)).map(o => o.t);
}
function fieldEditor(f, base, pi, parts) {
  const core = WC.CORE[f.key], locked = WC.LOCKED[f.key];
  const typeRow = core ? `<p class="hint" style="margin:-4px 0 10px">نوعه: ${esc(FTN[f.type] || f.type)}. حقل أساسي${f.key === "name" || f.key === "book" ? "، تستخدمه «الموافقة» في لوحة المسوقين" : ""}.</p>`
    : inputHTML(S("type", "نوع الحقل", "select", { opts: FTYPES, re: true }), base, f);
  const isChoice = !!WC.CHOICE[f.type];
  const optsHTML = f.type === "svclist"
    ? listHTML(L("options", "الخدمات اللي يختار منها العميل", [S("t", "اسم الخدمة", "text", { title: true }), S("dash", "هذي حملة المسوقين: تنتقل للوحة المسوقين لما تقبلين الطلب", "bool")], { t: "خدمة جديدة" }, "t"), base + ".options", Array.isArray(f.options) ? f.options : []) +
      inputHTML(S("addText", "نص زر الإضافة", "text", { hint: "فاضي = «أضف خدمة»" }), base, f) +
      `<p class="hint">مين ينفذ كل خدمة تحددينه من «الإعدادات» ← منفذو الخدمات.</p>`
    : isChoice
    ? listHTML(L("options", "الخيارات" + (f.type === "select" ? " (خيار يبدأ بـ # = عنوان مجموعة)" : ""),
        [S("t", "نص الخيار", "text", { title: true }), S("dash", "لو اختاره العميل، الطلب يروح للوحة المسوقين بعد ما تقبلينه", "bool")].concat(f.type === "checks" ? [S("more", "يظهر بعد ما يضغط العميل زر «خدمات أخرى»", "bool")] : []).concat([S("sub", "", "subs")]), { t: "خيار جديد" }, "t"), base + ".options", Array.isArray(f.options) ? f.options : []) +
      (f.type === "checks" ? `<div class="lst when"><h4>زر «خدمات أخرى»</h4><p class="hint">يطلع الزر لو فيه خيار معلّم «يظهر بعد ما يضغط العميل زر خدمات أخرى»، أو لو فعّلتي الكتابة.</p>` +
        inputHTML(S("moreText", "نص الزر", "text", { hint: "فاضي = «+ خدمات أخرى»" }), base, f) +
        inputHTML(S("other", "العميل يقدر يكتب خدمة من عنده", "bool"), base, f) +
        (f.other ? inputHTML(S("otherLabel", "عنوان خانة الكتابة", "text", { hint: "فاضي = «خدمة غير موجودة؟ اكتبها»" }), base, f) + inputHTML(S("otherPh", "النص الرمادي داخل الخانة"), base, f) : "") + `</div>` : "")
    : f.type === "text" ? inputHTML(S("options", "اقتراحات تطلع للعميل", "area", { hint: "اختياري، كل سطر اقتراح", rows: 3 }), base, f) : "";
  return inputHTML(S("label", "اسم الحقل", "text", { title: true }), base, f) +
    (f.key === "name" ? inputHTML(S("altLabel", "اسمه لما يختار الخيار الثاني في «أنت»", "text", { hint: "مثل: اسم دار النشر" }), base, f) : "") +
    typeRow + inputHTML(S("hint", "ملاحظة صغيرة جنب الاسم"), base, f) +
    (["radio", "checks"].includes(f.type) ? "" : inputHTML(S("placeholder", f.type === "svclist" ? "النص الرمادي داخل مربع التفاصيل" : "النص الرمادي داخل الخانة"), base, f)) +
    optsHTML +
    `<div class="two">${["textarea", "radio", "checks", "svclist"].includes(f.type) ? "<span></span>" : inputHTML(S("width", "العرض", "select", { opts: [["half", "نص السطر"], ["full", "سطر كامل"]] }), base, f)}
      <div class="fld"><label for="mv-${f.id}">نقله لقسم ثاني</label><select id="mv-${f.id}" data-move="${pi}" data-fid="${f.id}">${parts.map((p, j) => `<option value="${j}"${j === pi ? " selected" : ""}>${esc(p.title || "قسم " + toAr(j + 1))}</option>`).join("")}</select></div></div>` +
    (locked ? `<label class="chk"><input type="checkbox" checked disabled>إلزامي (دايمًا، ما ينشال)</label>` : inputHTML(S("required", f.when && f.when.f ? "إلزامي (لما يظهر)" : "إلزامي", "bool"), base, f));
}
function stepsHint(noRev, noTbl) {
  return noRev ? "الطلب الحين ثلاث خطوات: الموافقة وزر «أرسل الطلب» في الخطوة الثانية" + (noTbl ? "، وصفحة «تم الإرسال» فيها رقم الطلب بس." : "، وفي صفحة «تم الإرسال» جدول بكل اللي كتبه العميل (للقراءة بس).")
    : "الطلب الحين أربع خطوات: العميل يشوف كل طلبه في «راجع طلبك» قبل ما يرسله. (جدول «تم الإرسال» يطلع بس لما «راجع طلبك» مخفية.)";
}
document.addEventListener("change", (e) => {
  const box = e.target.closest && e.target.closest(".stepsbox"); if (!box) return;
  const v = (k) => { const x = box.querySelector(`[data-p="${k}"]`); return !!(x && x.checked); };
  const hn = document.getElementById("steps-hint"); if (hn) hn.textContent = stepsHint(v("noReview"), v("noSentTable"));
});
function requestPanel(D) {
  const open = OPEN.request;
  let h = `<div class="card stepsbox"><div class="body"><h4>خطوات الطلب</h4>${inputHTML(S("noReview", "إخفاء الخطوة الثالثة «راجع طلبك»", "bool"), "", D)}${inputHTML(S("noSentTable", "إخفاء جدول «تفاصيل طلبك» من صفحة «تم الإرسال»", "bool"), "", D)}<p class="hint" id="steps-hint">${stepsHint(D.noReview, D.noSentTable)}</p></div></div>`;
  h += `<details class="card" data-k="texts"${open.texts ? " open" : ""}><summary><span class="t">نصوص الصفحة <small>العنوان، الأزرار، رسالة النجاح</small></span></summary><div class="body">${fieldsHTML(REQ_TEXTS, "", D)}</div></details>`;
  h += `<h4 class="hint" style="margin:16px 2px 8px">أقسام النموذج وحقوله</h4>`;
  const used = new Set(D.parts.flatMap(p => p.fields.map(f => f.key)));
  h += D.parts.map((p, i) => {
    const k = "part:" + p.id, hasLock = p.fields.some(f => WC.LOCKED[f.key]);
    const flds = p.fields.map((f, j) => {
      const fk = "fld:" + f.id, lock = WC.LOCKED[f.key];
      const toDash = Array.isArray(f.options) && f.options.some(o => o && o.dash && !o.hidden);
      const wn = whenNames(D, f), nsub = Array.isArray(f.options) ? f.options.reduce((a, o) => a + ((o && Array.isArray(o.sub)) ? o.sub.length : 0), 0) : 0;
      const tags = `<span class="tag">${esc(FTN[f.type] || f.type)}</span>${nsub ? `<span class="tag">${toAr(nsub)} تفاصيل</span>` : ""}${wn.length ? `<span class="tag">يظهر مع: ${esc(wn.join("، "))}</span>` : ""}${toDash ? '<span class="tag lock">← لوحة المسوقين</span>' : ""}${lock ? '<span class="tag lock">أساسي</span>' : f.required ? '<span class="tag">إلزامي</span>' : ""}`;
      return `<details class="card${f.hidden ? " off" : ""}" data-k="${fk}" data-fid="${f.id}"${open[fk] ? " open" : ""}><summary><span class="t"><span class="tt">${esc(f.label || "حقل")}</span></span>${tags}${ops("parts." + i + ".fields", j, p.fields.length, f, { noHide: lock, noDel: lock })}</summary>
        <div class="body">${fieldEditor(f, "parts." + i + ".fields." + j, i, D.parts)}</div></details>`;
    }).join("");
    const missing = Object.keys(WC.CORE).filter(c => !used.has(c));
    return `<details class="card${p.hidden ? " off" : ""}" data-k="${k}" data-part="${i}"${open[k] ? " open" : ""}><summary><span class="t">${esc(p.title || "قسم")}<small>${toAr(p.fields.length)} حقول</small></span>${ops("parts", i, D.parts.length, p, { noHide: hasLock, noDel: hasLock })}</summary><div class="body">
      ${inputHTML(S("title", "عنوان القسم", "text", { title: true }), "parts." + i, p)}<div class="lst"><h4>الحقول</h4>${flds}
      <div class="addrow"><button class="btn line sm" type="button" data-op="fld-add" data-pi="${i}">+ حقل جديد</button>
      ${missing.length ? `<select data-core="${i}" aria-label="إرجاع حقل أساسي"><option value="">+ إرجاع حقل أساسي محذوف</option>${missing.map(c => `<option value="${c}">${esc(CORE_NAMES[c])}</option>`).join("")}</select>` : ""}</div></div></div></details>`;
  }).join("");
  h += `<div class="addrow" style="margin:6px 0 30px"><button class="btn sm" type="button" data-op="part-add">+ إضافة قسم للنموذج</button></div>`;
  return h;
}

/* =============== editor: state, preview, events =============== */
const panel = $("panel"), frame = $("frame-prev");
let undoTimer = null, previewTimer = null;
async function openEditor(id) {
  const E = ED[id]; CUR = E;
  $("ed-title").textContent = E.title; $("ed-note").value = "";
  panel.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  try { await Promise.all([loadContent("home"), loadContent("request"), loadContent("about")]); }
  catch (err) { panel.innerHTML = `<div class="empty"><h2>تعذّر التحميل</h2><p>${esc(err.code || err.message)}</p></div>`; return; }
  if (CUR !== E) return;
  $("ed-draft").innerHTML = E.draft ? `<div class="restore"><span>عندك تعديلات من قبل ما انحفظت على هذي الصفحة.</span><span class="acts"><button class="btn sm" type="button" id="dr-use">استرجاعها</button><button class="btn line sm" type="button" id="dr-drop">تجاهلها</button></span></div>` : "";
  renderPanel();
  const want = id === "home" ? prevUrl(curPg()) : E.page + "?preview=1";
  if (!frame.src.endsWith(want)) frame.src = want; else sendPreview();
}
$("ed-draft").addEventListener("click", (e) => {
  const E = CUR; if (!E) return;
  if (e.target.id === "dr-use") { pushUndo(); E.data = JSON.parse(E.draft); E.draft = null; $("ed-draft").innerHTML = ""; changed(true); }
  if (e.target.id === "dr-drop") { E.draft = null; try { localStorage.removeItem("waraq-draft-" + E.id); } catch {} $("ed-draft").innerHTML = ""; }
});
function renderPanel() {
  const y = panel.scrollTop;
  panel.innerHTML = CUR.id === "request" ? requestPanel(CUR.data) : homePanel(CUR.data);
  panel.scrollTop = y; updateState(); fillWorkImgs();
}
/* صور «أعمالنا»: تنصغّر (أطول ضلع ١٢٠٠) وتنحفظ JPEG في works/معرّف، والقسم يحفظ المعرّف بس */
const WIMG = new Map();
function fillWorkImgs() {
  panel.querySelectorAll("img[data-wimg]").forEach(im => {
    const id = im.dataset.wimg; if (WIMG.has(id)) { im.src = WIMG.get(id); return; }
    F.getDoc(F.doc(db, "works", id)).then(s => { if (s.exists()) { WIMG.set(id, s.data().data); im.src = s.data().data; } }).catch(() => {});
  });
}
function shrinkImg(file) {
  return new Promise((ok, bad) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, 1200 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
      let q = .82, out = c.toDataURL("image/jpeg", q);
      while (out.length > 850000 && q > .4) { q -= .1; out = c.toDataURL("image/jpeg", q); }
      out.length > 890000 ? bad(new Error("الصورة كبيرة حتى بعد التصغير")) : ok(out);
    };
    im.onerror = () => { URL.revokeObjectURL(url); bad(new Error("ما قدرت أقرأ الصورة")); };
    im.src = url;
  });
}
panel.addEventListener("change", async (e) => {
  const el = e.target; if (!el.dataset || el.dataset.imgp == null || !CUR || !el.files || !el.files[0]) return;
  const p = el.dataset.imgp, msg = panel.querySelector(`[data-imgmsg="${CSS.escape(p)}"]`);
  if (msg) { msg.className = "saved"; msg.textContent = "جارٍ رفع الصورة…"; }
  try {
    const data = await shrinkImg(el.files[0]), id = uid("w") + Date.now().toString(36);
    await F.setDoc(F.doc(db, "works", id), { data, at: F.serverTimestamp() });
    WIMG.set(id, data); pushUndo(); setP(CUR.data, p, id); changed(true);
  } catch (err) { if (msg) { msg.className = "saved err"; msg.textContent = "ما انرفعت: " + (err.code || err.message); } }
});
/* ملف مستند (PDF صغير) لـ«أعمالنا»: ينحفظ مثل الصور في works/معرّف */
panel.addEventListener("change", async (e) => {
  const el = e.target; if (!el.dataset || el.dataset.filep == null || !CUR || !el.files || !el.files[0]) return;
  const p = el.dataset.filep, msg = panel.querySelector(`[data-imgmsg="${CSS.escape(p)}"]`), file = el.files[0];
  const say = (t, bad) => { if (msg) { msg.className = "saved" + (bad ? " err" : ""); msg.textContent = t; } };
  if (file.type !== "application/pdf") return say("الملف لازم يكون PDF.", true);
  if (file.size > 600 * 1024) return say("الملف أكبر من ٦٠٠ كيلوبايت. ارفعيه على درايف وحطي رابطه في «الرابط».", true);
  say("جارٍ رفع الملف…");
  try {
    const data = await new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => bad(new Error("ما قدرت أقرأ الملف")); r.readAsDataURL(file); });
    const id = uid("d") + Date.now().toString(36);
    await F.setDoc(F.doc(db, "works", id), { data, at: F.serverTimestamp() });
    pushUndo(); setP(CUR.data, p, id); changed(true);
  } catch (err) { say("ما انرفع: " + (err.code || err.message), true); }
});
panel.addEventListener("click", (e) => {
  const b = e.target.closest("[data-imgdel]"); if (!b || !CUR) return;
  pushUndo(); setP(CUR.data, b.dataset.imgdel, ""); changed(true);
});
function updateState() {
  if (!CUR) return;
  const d = isDirty(CUR.id);
  $("ed-state").textContent = d ? "تعديلات ما انحفظت" : "كل شي محفوظ ومنشور"; $("ed-state").className = "state" + (d ? " dirty" : "");
  $("ed-save").disabled = !d; $("ed-revert").disabled = !d; $("ed-undo").disabled = !CUR.undo.length;
  document.querySelectorAll("[data-dirty]").forEach(el => el.hidden = !isDirty(el.dataset.dirty));
  try { if (d) localStorage.setItem("waraq-draft-" + CUR.id, JSON.stringify(CUR.data)); else localStorage.removeItem("waraq-draft-" + CUR.id); } catch {}
}
function pushUndo() { CUR.undo.push(JSON.stringify(CUR.data)); if (CUR.undo.length > 60) CUR.undo.shift(); }
function changed(rerender) {
  if (rerender) renderPanel(); else updateState();
  clearTimeout(previewTimer); previewTimer = setTimeout(sendPreview, rerender ? 0 : 200);
}
function sendPreview(focus) {
  if (!CUR || !frame.contentWindow) return;
  frame.contentWindow.postMessage({ type: "waraq-content", id: CUR.id, content: CUR.data, home: ED.home.data, request: ED.request.data, about: ED.about.data, focus }, location.origin);
}
function focusPreview(details) {
  if (!frame.contentWindow) return;
  if (CUR.id === "home" || CUR.id === "about") { const s = details.dataset.sec ?? (details.dataset.k === "brand" ? "brand" : null); if (s != null) frame.contentWindow.postMessage({ type: "waraq-focus", sec: s }, location.origin); }
  else { const sel = details.dataset.fid ? { field: details.dataset.fid } : details.dataset.part != null ? { part: +details.dataset.part } : details.dataset.k === "texts" ? { box: "intro" } : null;
    if (sel) frame.contentWindow.postMessage({ type: "waraq-focus", sel }, location.origin); }
}
window.addEventListener("message", (e) => {
  const m = e.data || {};
  if (e.source === $("modal-frame").contentWindow) { if (m.type === "waraq-ready") sendModal(); return; }
  if (e.source !== frame.contentWindow || !CUR) return;
  if (m.type === "waraq-ready") sendPreview();
  if (m.type === "waraq-pick") {
    let key = null;
    if (m.id === "home" || m.id === "about") key = m.sec === "brand" ? "brand" : CUR.data.sections[+m.sec] && "sec:" + CUR.data.sections[+m.sec].id;
    else if (m.sel) {
      if (m.sel.field) { const pi = CUR.data.parts.findIndex(p => p.fields.some(f => f.id === m.sel.field)); if (pi > -1) { OPEN.request["part:" + CUR.data.parts[pi].id] = true; key = "fld:" + m.sel.field; } }
      else if (m.sel.part != null && CUR.data.parts[m.sel.part]) key = "part:" + CUR.data.parts[m.sel.part].id;
      else if (m.sel.box) key = "texts";
    }
    if (!key) return;
    OPEN[CUR.id][key] = true; renderPanel();
    const el = panel.querySelector(`[data-k="${CSS.escape(key)}"]`);
    if (el) { el.scrollIntoView({ block: "start", behavior: "smooth" }); el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
  }
});
panel.addEventListener("toggle", (e) => {
  const d = e.target; if (!d.dataset || !d.dataset.k || !CUR) return;
  OPEN[CUR.id][d.dataset.k] = d.open;
  if (d.open && d.dataset.page && CUR.id === "home") { panel.querySelectorAll("details[data-page][open]").forEach(x => { if (x !== d) { x.open = false; OPEN.home[x.dataset.k] = false; } }); const want = d.dataset.page + "?preview=1"; if (!frame.src.endsWith(want)) frame.src = want; return; }
  if (d.open) focusPreview(d);
}, true);
panel.addEventListener("input", (e) => {
  const el = e.target, p = el.dataset.p; if (!p || !CUR) return;
  if (!undoTimer) pushUndo(); clearTimeout(undoTimer); undoTimer = setTimeout(() => undoTimer = null, 900);
  setP(CUR.data, p, el.type === "checkbox" ? el.checked : el.value);
  if (/\.(fields|sub)\.\d+\.type$/.test(p)) WC.normField(getP(CUR.data, p.slice(0, -5)));
  if (/\.options\.\d+\.dash$/.test(p)) el.dataset.re = "1";
  if (/\.(other|more)$/.test(p)) el.dataset.re = "1";
  if (el.dataset.title) { const t = el.closest(".card")?.querySelector(":scope>summary .tt"); if (t) t.textContent = el.value; }
  changed(!!el.dataset.re);
});
panel.addEventListener("change", (e) => {
  const el = e.target; if (!CUR) return;
  if (el.dataset.wsrc != null) {   // which choice field controls this field
    pushUndo(); const f = getP(CUR.data, el.dataset.wsrc);
    if (el.value) f.when = { f: el.value, o: [] }; else delete f.when;
    changed(true); return;
  }
  if (el.dataset.wopt != null) {   // which options show it
    pushUndo(); const f = getP(CUR.data, el.dataset.wopt);
    f.when = f.when || { f: "", o: [] };
    f.when.o = [...panel.querySelectorAll(`[data-wopt="${CSS.escape(el.dataset.wopt)}"]`)].filter(x => x.checked).map(x => x.value);
    changed(true); return;
  }
  if (el.dataset.move != null) {   // move field to another part
    pushUndo(); const from = +el.dataset.move, to = +el.value, P = CUR.data.parts;
    const k = P[from].fields.findIndex(f => f.id === el.dataset.fid); const [f] = P[from].fields.splice(k, 1); P[to].fields.push(f); if (P[to].hidden && WC.LOCKED[f.key]) P[to].hidden = false;
    OPEN.request["part:" + P[to].id] = true; OPEN.request["fld:" + f.id] = true; changed(true); toast("انتقل الحقل لقسم «" + (P[to].title || "") + "».");
  }
  if (el.dataset.core != null && el.value) {   // bring back a core field
    pushUndo(); const key = el.value, def = WC.defaults("request").parts.flatMap(p => p.fields).find(f => f.key === key) || { key, type: WC.CORE[key], label: CORE_NAMES[key] };
    const f = { ...def, id: uid("f-"), hidden: false }; CUR.data.parts[+el.dataset.core].fields.push(f);
    OPEN.request["fld:" + f.id] = true; changed(true);
  }
});
panel.addEventListener("click", (e) => {
  const b = e.target.closest("[data-op]"); if (!b || !CUR) return;
  e.preventDefault(); e.stopPropagation();
  const op = b.dataset.op, p = b.dataset.p, i = +b.dataset.i, D = CUR.data;
  if (op === "del") { if (!arm(b, "اضغطي الحذف مرة ثانية للتأكيد. وتقدرين تتراجعين بزر «تراجع».")) return; }
  pushUndo();
  if (op === "sec-make") {
    const t = b.dataset.t, T = TYPES[t]; if (!T || !T.make) return;
    const data = T.make(); D.sections.push({ id: uid(t + "-"), type: t, nav: "", toc: data.title || "", data }); changed(true); return;
  }
  if (op === "sec-add") {
    const t = $("sec-type").value, T = TYPES[t]; if (!T) return;
    const data = T.make(), s = { id: uid(t + "-"), type: t, nav: "", toc: data.title || "", data };
    D.sections.splice(Math.max(0, D.sections.length - (CUR.id === "about" ? 1 : 2)), 0, s); OPEN[CUR.id]["sec:" + s.id] = true;
    changed(true); setTimeout(() => panel.querySelector(`[data-k="sec:${s.id}"]`)?.scrollIntoView({ block: "center" }), 50); return;
  }
  if (op === "xsec-add") {
    const t = (b.parentNode.querySelector("[data-xtype]") || {}).value, T = TYPES[t]; if (!T || !T.make) return;
    if (p.startsWith("pages.extra.")) { D.pages.extra = D.pages.extra || {}; const pk = p.slice(12); if (!Array.isArray(D.pages.extra[pk])) D.pages.extra[pk] = []; }
    const arr = getP(D, p); if (!Array.isArray(arr)) return;
    arr.push({ id: uid(t + "-"), type: t, data: T.make() }); OPEN.home[p + "." + (arr.length - 1)] = true; changed(true); return;
  }
  if (op === "page-add") {
    D.pages.custom = Array.isArray(D.pages.custom) ? D.pages.custom : [];
    let n = D.pages.custom.length + 1; while (D.pages.custom.some(c => c.slug === "page-" + n)) n++;
    D.pages.custom.push({ slug: "page-" + n, nav: "صفحة جديدة", showNav: true, eyebrow: "", title: "صفحة جديدة", lead: "", seoTitle: "", seoDesc: "", sections: [{ id: uid("text-"), type: "text", data: { title: "", sub: "", text: "اكتبي هنا محتوى الصفحة." } }] });
    OPEN.home.pg = "c:" + (D.pages.custom.length - 1); changed(true);
    setTimeout(() => { const want = prevUrl(curPg()); if (!frame.src.endsWith(want)) frame.src = want; }, 400); return;
  }
  if (op === "sub-add") {
    let arr = getP(D, p); if (!Array.isArray(arr)) { setP(D, p, []); arr = getP(D, p); }
    arr.push({ id: uid("f-"), key: uid("c_"), type: "text", label: "حقل جديد", width: "half" });
    OPEN[CUR.id][p + "." + (arr.length - 1)] = true; changed(true); return;
  }
  if (op === "part-add") { const pt = { id: uid("p"), title: "قسم جديد", fields: [] }; D.parts.push(pt); OPEN.request["part:" + pt.id] = true; changed(true); return; }
  if (op === "fld-add") { const f = { id: uid("f-"), key: uid("c_"), type: "text", label: "حقل جديد", width: "half" }; D.parts[+b.dataset.pi].fields.push(f); OPEN.request["fld:" + f.id] = true; changed(true); return; }
  let arr = getP(D, p); if (arr === undefined && op === "add") { setP(D, p, []); arr = getP(D, p); } if (!Array.isArray(arr)) return;
  if (op === "add") { arr.push(JSON.parse(b.dataset.tpl)); OPEN[CUR.id][p + "." + (arr.length - 1)] = true; }
  else if (op === "up" && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
  else if (op === "down" && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
  else if (op === "hide") arr[i].hidden = !arr[i].hidden;
  else if (op === "del") arr.splice(i, 1);
  changed(true);
});
$("ed-undo").addEventListener("click", () => { if (!CUR || !CUR.undo.length) return; CUR.data = JSON.parse(CUR.undo.pop()); changed(true); });
$("ed-revert").addEventListener("click", (e) => { if (!CUR || !arm(e.currentTarget, "اضغطي مرة ثانية: ترجع الصفحة لآخر نسخة محفوظة.")) return; pushUndo(); CUR.data = JSON.parse(CUR.saved); changed(true); });
$("ed-save").addEventListener("click", async () => {
  if (!CUR) return; const E = CUR, btn = $("ed-save"); let json = JSON.stringify(E.data);
  btn.disabled = true; btn.textContent = "جارٍ النشر…";
  try {
    let extra = "";
    if (E.id === "request") {
      reqFields(E.data).forEach(f => { if (Array.isArray(f.options)) f.options.forEach(o => { if (o && !o.id) o.id = uid("o"); }); });
      const before = reqFields(JSON.parse(E.saved)), ren = [];
      reqFields(E.data).forEach(f => { if (!Array.isArray(f.options) || !["picks", "who"].includes(f.key)) return;
        const old = before.find(x => x.key === f.key); if (!old || !Array.isArray(old.options)) return;
        f.options.forEach(o => { const was = old.options.find(x => x && x.id === o.id); if (was && was.t !== o.t) ren.push([f.key, was.t, o.t]); }); });
      json = JSON.stringify(E.data);
      await publish(E.id, json, $("ed-note").value.trim() || "تعديل");
      if (ren.length) {
        const H = ED.home, wasClean = !isDirty("home"); let n = 0;
        homeRefs(H.data, (obj, k, src) => { const r = ren.find(x => x[0] === src && sameRef(obj[k], x[1])); if (r) { obj[k] = r[2]; n++; } });
        if (n && wasClean) { await publish("home", JSON.stringify(H.data), "تحديث أسماء الخيارات تلقائيًا"); extra = " وتحدّث الاسم الجديد في الصفحة الأساسية بعد."; }
        else if (n) { try { localStorage.setItem("waraq-draft-home", JSON.stringify(H.data)); } catch {} extra = " وتحدّث الاسم في الصفحة الأساسية، احفظيها من «تعديل الصفحة الأساسية»."; }
      }
    } else {
      // كل بطاقة حملة جاهزة تاخذ معرّف ثابت (cid) عشان حاسبة الحملات تتبعها لو تغيّر اسمها أو انحذفت
      if (E.id === "home") { const seen = new Set(); (E.data.sections || []).filter(s => s.type === "campaigns").forEach(s => ["a", "b"].forEach(k => (s.data[k] || []).forEach(c => { if (c && (!c.cid || seen.has(c.cid))) c.cid = uid("k"); if (c) seen.add(c.cid); })));
        // وكل خدمة في «خدمات متخصصة» تاخذ معرّف ثابت (sid) يربطها بخيارها في نموذج الطلب
        const ss = new Set(); (E.data.sections || []).filter(s => s.type === "services").forEach(s => (s.data.items || []).forEach(it => { if (it && (!it.sid || ss.has(it.sid))) it.sid = uid("s"); if (it) ss.add(it.sid); }));
        json = JSON.stringify(E.data); }
      await publish(E.id, json, $("ed-note").value.trim() || "تعديل");
      // قائمة «حملة جاهزة» في نموذج الطلب تمشي مع البطاقات: تنضاف، يتغيّر اسمها، أو تنخفي
      if (E.id === "home") {
        try { await loadContent("request"); } catch {}
        const R = ED.request;
        if (R && R.data) {
          const wasClean = !isDirty("request");
          const pk = syncPkg(E.data, R.data), ren = syncPicks(E.data, R.data);
          if (pk || ren) {
            if (wasClean) { await publish("request", JSON.stringify(R.data), "تحديث خيارات نموذج الطلب من الصفحة الأساسية تلقائيًا"); extra = " وتحدّثت خيارات نموذج الطلب (الحملات الجاهزة والخدمات المتخصصة)."; }
            else { try { localStorage.setItem("waraq-draft-request", JSON.stringify(R.data)); } catch {} extra = " وتحدّثت خيارات صفحة الطلبات، احفظيها من «تعديل صفحة الطلبات»."; }
          }
          // خدمة تغيّر اسمها: البطاقات اللي تشير لخيارها القديم تتحدّث للاسم الجديد
          if (ren && ren.length) {
            let n = 0; homeRefs(E.data, (obj, k, src) => { const r = src === "picks" && ren.find(x => sameRef(obj[k], x[0])); if (r) { obj[k] = r[1]; n++; } });
            if (n) await publish("home", JSON.stringify(E.data), "تحديث أسماء الخدمات في البطاقات تلقائيًا");
          }
        }
      }
    }
    $("ed-note").value = ""; toast("انحفظ ونُشر. التعديل ظاهر في الموقع الحين." + extra);
  }
  catch (err) { toast(err.code === "stale" ? "ما انحفظ: فيه نسخة أحدث انحفظت من جهاز أو صفحة ثانية. انسخي تعديلك، وحدّثي الصفحة (F5) وعدّلي على النسخة الجديدة." : "ما انحفظ: " + (err.code || err.message)); }
  finally { btn.textContent = "حفظ ونشر"; updateState(); }
});
document.querySelectorAll("[data-dev]").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll("[data-dev]").forEach(x => x.setAttribute("aria-pressed", x === b)); $("prev").classList.toggle("mobile", b.dataset.dev === "mobile");
}));
$("ed-show").addEventListener("click", () => $("prev").classList.add("open"));
$("ed-hide").addEventListener("click", () => $("prev").classList.remove("open"));
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && (VIEW === "home" || VIEW === "form" || VIEW === "about")) { e.preventDefault(); if (!$("ed-save").disabled) $("ed-save").click(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && (VIEW === "home" || VIEW === "form" || VIEW === "about") && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $("ed-undo").click(); }
  if (e.key === "Escape" && !$("modal").hidden) closeModal();
});

/* =============== history =============== */
const KIND = { home: "الصفحة الأساسية", request: "صفحة الطلبات", about: "صفحة من نحن" };
let HIST = [], hKind = "all", MODAL = null;
async function loadHistory() {
  $("hist").innerHTML = '<div class="skel"></div><div class="skel"></div>'; $("h-empty").hidden = true;
  try {
    await Promise.all([loadContent("home"), loadContent("request"), loadContent("about")]);
    const s = await F.getDocs(F.query(F.collection(db, "siteHistory"), F.orderBy("at", "desc"), F.limit(300)));
    HIST = s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
    renderHistory();
  } catch (err) { $("hist").innerHTML = `<li><span></span><span class="what"><b>تعذّر التحميل</b><p>${esc(err.code || err.message)}</p></span></li>`; }
}
function renderHistory() {
  const chip = (k, l, n) => `<button type="button" data-hk="${k}" aria-pressed="${hKind === k}">${l} <span class="num">${toAr(n)}</span></button>`;
  $("h-chips").innerHTML = chip("all", "الكل", HIST.length) + Object.entries(KIND).map(([k, l]) => chip(k, l, HIST.filter(h => h.kind === k).length)).join("");
  const list = HIST.filter(h => hKind === "all" || h.kind === hKind);
  $("h-empty").hidden = !!list.length;
  const curSeen = {};
  $("hist").innerHTML = list.map(h => {
    const isCur = !curSeen[h.kind] && h.json === ED[h.kind].pub; if (isCur) curSeen[h.kind] = 1;
    return `<li><span class="when">${esc(when(h.at))}</span><span class="what"><b>${esc(KIND[h.kind] || h.kind)}</b>${isCur ? '<span class="cur">المنشورة الحين</span>' : ""}<p>${esc(h.note || "بدون وصف")}</p></span>
      <span class="acts"><button class="btn line sm" type="button" data-hv="${esc(h.id)}">معاينة</button>${isCur ? "" : `<button class="btn sm" type="button" data-hr="${esc(h.id)}">استرجاع</button>`}<button class="ib" type="button" data-hd="${esc(h.id)}" title="حذف النسخة" aria-label="حذف النسخة">${ICON.del}</button></span></li>`;
  }).join("");
}
$("h-chips").addEventListener("click", (e) => { const b = e.target.closest("[data-hk]"); if (b) { hKind = b.dataset.hk; renderHistory(); } });
async function restore(kind, json, note, btn) {
  if (isDirty(kind) && !confirm("عندك تعديلات ما انحفظت على " + KIND[kind] + "، بتنمسح بالاسترجاع. تكملين؟")) return;
  if (btn) btn.disabled = true;
  try {
    await publish(kind, json, note, true);
    ED[kind].data = prep(kind, json); ED[kind].saved = JSON.stringify(ED[kind].data); ED[kind].undo = []; updateState();
    toast("رجعت " + KIND[kind] + " لهذي النسخة، وصارت منشورة."); closeModal(); loadHistory();
  } catch (err) { toast("ما انحفظ: " + (err.code || err.message)); }
  finally { if (btn) btn.disabled = false; }
}
$("hist").addEventListener("click", async (e) => {
  const v = e.target.closest("[data-hv]"), r = e.target.closest("[data-hr]"), d = e.target.closest("[data-hd]");
  const h = HIST.find(x => x.id === (v || r || d)?.dataset[v ? "hv" : r ? "hr" : "hd"]); if (!h) return;
  if (v) openModal(h);
  if (r) { if (!arm(r, "اضغطي «استرجاع» مرة ثانية للتأكيد.")) return; restore(h.kind, h.json, "استرجاع نسخة " + when(h.at), r); }
  if (d) { if (!arm(d, "اضغطي مرة ثانية لحذف هذي النسخة من السجل.")) return;
    try { await F.deleteDoc(F.doc(db, "siteHistory", h.id)); HIST = HIST.filter(x => x !== h); renderHistory(); } catch (err) { toast("ما انحذفت: " + (err.code || err.message)); } }
});
document.querySelectorAll("[data-orig]").forEach(b => b.addEventListener("click", () => {
  const k = b.dataset.orig; if (!arm(b, "اضغطي مرة ثانية: ترجع " + KIND[k] + " للنسخة الأصلية (والحالية تبقى في السجل).")) return;
  restore(k, JSON.stringify(WC.defaults(k)), "رجوع للنسخة الأصلية", b);
}));
function openModal(h) {
  MODAL = h; $("modal-t").textContent = KIND[h.kind] + " · " + when(h.at) + (h.note ? " · " + h.note : "");
  $("modal-restore").hidden = h.json === ED[h.kind].pub;
  $("modal").hidden = false; $("modal-frame").src = ((ED[h.kind] && ED[h.kind].page) || "index.html") + "?preview=1&v=" + h.id;
}
function sendModal() { if (MODAL) $("modal-frame").contentWindow.postMessage({ type: "waraq-content", id: MODAL.kind, content: JSON.parse(MODAL.json), home: ED.home.data, request: ED.request.data, about: ED.about.data }, location.origin); }
function closeModal() { $("modal").hidden = true; $("modal-frame").src = "about:blank"; MODAL = null; }
$("modal-close").addEventListener("click", closeModal);
$("modal-restore").addEventListener("click", (e) => { if (MODAL) { if (!arm(e.currentTarget, "اضغطي مرة ثانية للتأكيد.")) return; restore(MODAL.kind, MODAL.json, "استرجاع نسخة " + when(MODAL.at), e.currentTarget); } });

/* =============== agreement text (used by the campaign calculator: calc/agreement) =============== */
const AGR_DOC = () => F.doc(db, "calc", "agreement");
let AGR_LOADED = false;
/* =============== سياسة الخصوصية (siteContent/privacy) =============== */
let POL_LOADED = false;
const POL_DOC = () => F.doc(db, "siteContent", "privacy");
async function polOriginal() {   // النص الأصلي اللي في صفحة privacy.html
  const h = await (await fetch("privacy.html?orig=" + Date.now(), { cache: "no-store" })).text();
  const d = new DOMParser().parseFromString(h, "text/html"), box = d.getElementById("policy"), dt = d.getElementById("pol-date");
  return { text: box && window.WaraqPolicy ? WaraqPolicy.fromDOM(box) : "", updated: dt ? dt.textContent.replace(/^\s*آخر تحديث:\s*/, "").trim() : "" };
}
const polPreview = () => { $("pol-prev").innerHTML = window.WaraqPolicy ? WaraqPolicy.html($("pol-text").value) : ""; };
async function loadPolicy() {
  if (POL_LOADED) return polPreview();
  const t = $("pol-text"), m = $("pol-msg"); t.disabled = true;
  try {
    const s = await F.getDoc(POL_DOC()); let p = null;
    if (s.exists() && s.data().json) { try { p = JSON.parse(s.data().json); } catch {} }
    if (!p || !String(p.text || "").trim()) p = await polOriginal();
    t.value = p.text || ""; $("pol-date-in").value = p.updated || ""; POL_LOADED = true; m.textContent = ""; polPreview();
  } catch (err) { m.className = "saved err"; m.textContent = "ما قدرت أحمّل النص: " + (err.code || err.message); }
  finally { t.disabled = false; }
}
$("pol-text").addEventListener("input", polPreview);
$("pol-save").addEventListener("click", async () => {
  const m = $("pol-msg"), b = $("pol-save"), text = $("pol-text").value.trim();
  if (!text) { m.className = "saved err"; m.textContent = "النص فاضي."; return; }
  b.disabled = true; m.className = "saved"; m.textContent = "جارٍ النشر…";
  try {
    await F.setDoc(POL_DOC(), { json: JSON.stringify({ text, updated: $("pol-date-in").value.trim().slice(0, 60) }), updatedAt: F.serverTimestamp() });
    m.textContent = "انحفظ ونُشر. التعديل ظاهر في صفحة سياسة الخصوصية الحين.";
  }
  catch (err) { m.className = "saved err"; m.textContent = "ما انحفظ: " + (err.code || err.message); }
  finally { b.disabled = false; }
});
$("pol-reset").addEventListener("click", async (e) => {
  if (!arm(e.currentTarget, "اضغطي مرة ثانية: يرجع النص الأصلي هنا (ما ينحفظ لين تضغطين «حفظ ونشر»).")) return;
  try { const p = await polOriginal(); $("pol-text").value = p.text; $("pol-date-in").value = p.updated; polPreview(); } catch {}
});

async function loadAgr() {
  const t = $("agr-text"), m = $("agr-msg");
  $("agr-keys").innerHTML = (window.AGR_KEYS || []).map(([k, l]) => `<button type="button" data-agk="${esc(k)}" title="${esc(l)}">{${esc(k)}}</button>`).join("");
  if (AGR_LOADED) return;
  t.disabled = true;
  try { const s = await F.getDoc(AGR_DOC()); t.value = (s.exists() && (s.data().client || "").trim()) || window.AGR_DEFAULT || ""; AGR_LOADED = true; m.textContent = ""; }
  catch (err) { m.className = "saved err"; m.textContent = "ما قدرت أحمّل النص: " + (err.code || err.message); }
  finally { t.disabled = false; }
}
$("agr-keys").addEventListener("click", (e) => {
  const b = e.target.closest("[data-agk]"); if (!b) return; const t = $("agr-text"), ins = "{" + b.dataset.agk + "}";
  const a = t.selectionStart ?? t.value.length, z = t.selectionEnd ?? a;
  t.value = t.value.slice(0, a) + ins + t.value.slice(z); t.focus(); t.selectionStart = t.selectionEnd = a + ins.length;
});
$("agr-save").addEventListener("click", async (e) => {
  const b = e.currentTarget, m = $("agr-msg"), v = $("agr-text").value.trim();
  if (!v) { m.className = "saved err"; m.textContent = "النص فاضي. لو تبين الأصلي اضغطي «رجوع للنص الأصلي»."; return; }
  b.disabled = true;
  try { await F.setDoc(AGR_DOC(), { client: v.slice(0, 30000), updatedAt: F.serverTimestamp() }); m.className = "saved"; m.textContent = "انحفظ. الحاسبة بتستخدم النص الجديد."; }
  catch (err) { m.className = "saved err"; m.textContent = "ما انحفظ: " + (err.code || err.message); }
  finally { b.disabled = false; }
});
$("agr-reset").addEventListener("click", (e) => {
  if (!arm(e.currentTarget, "اضغطي مرة ثانية: يرجع النص الأصلي في المربع، وبعدها اضغطي «حفظ».")) return;
  $("agr-text").value = window.AGR_DEFAULT || ""; $("agr-msg").className = "saved"; $("agr-msg").textContent = "رجع النص الأصلي. اضغطي «حفظ» عشان يتطبّق.";
});

/* =============== WhatsApp: confirm and edit before opening =============== */
const waDlg = $("wa-dlg");
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-wa]"); if (!b) return;
  e.preventDefault();
  waDlg.dataset.n = b.dataset.wa; $("wa-dlg-to").textContent = "إلى: " + (b.dataset.wato || "") + " (" + b.dataset.wa + ")"; $("wa-dlg-msg").value = b.dataset.wam || "";
  waDlg.showModal(); $("wa-dlg-msg").focus();
});
$("wa-dlg-go").addEventListener("click", (e) => {
  e.preventDefault();
  window.open("https://wa.me/" + waDlg.dataset.n + "?text=" + encodeURIComponent($("wa-dlg-msg").value), "_blank", "noopener");
  waDlg.close(); toast("انفتح الواتساب والرسالة جاهزة. اضغطي إرسال فيه.");
});
$("wa-dlg-no").addEventListener("click", () => waDlg.close());

/* =============== settings =============== */
async function renderTpl() {
  try { await loadExec(true); } catch { return; }
  ["customer", "join", "exec"].forEach(k => { $("tpl-" + k).value = TPL[k] || TPL_DEF[k]; });
}
$("tpl-save").addEventListener("click", async () => {
  const m = $("tpl-msg"), tpl = {}; ["customer", "join", "exec"].forEach(k => { tpl[k] = $("tpl-" + k).value.trim().slice(0, 1500) || TPL_DEF[k]; });
  $("tpl-save").disabled = true; m.textContent = "";
  try { await F.setDoc(EXEC_DOC(), { tpl, updatedAt: F.serverTimestamp() }, { merge: true }); TPL = tpl; m.className = "saved"; m.textContent = "انحفظ."; }
  catch (err) { m.className = "saved err"; m.textContent = "ما انحفظ: " + (err.code || err.message); } finally { $("tpl-save").disabled = false; }
});
$("tpl-reset").addEventListener("click", (e) => {
  if (!arm(e.currentTarget, "اضغطي مرة ثانية: ترجع الرسائل للنص الأصلي (ما تنحفظ إلا لما تضغطين حفظ).")) return;
  ["customer", "join", "exec"].forEach(k => { $("tpl-" + k).value = TPL_DEF[k]; });
});
let TEAM = [];
const teamRow = (p) => `<div class="exrow team" data-pid="${esc(p.id)}">
  <input data-t="name" aria-label="الاسم" placeholder="الاسم" value="${esc(p.name || "")}">
  <input data-t="role" aria-label="الوظيفة" placeholder="الوظيفة (مثل: مصمم)" value="${esc(p.role || "")}">
  <input data-t="phone" aria-label="رقم الجوال" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(p.phone || "")}">
  <input data-t="email" aria-label="الإيميل (اختياري)" dir="ltr" type="email" placeholder="الإيميل (اختياري)" value="${esc(p.email || "")}">
  <button class="btn danger sm" type="button" data-tdel aria-label="حذف ${esc(p.name || "الشخص")}">حذف</button></div>`;
async function renderTeam() {
  const box = $("team-list"); box.innerHTML = '<div class="skel"></div>';
  try { await loadExec(true); } catch (err) { box.innerHTML = `<p class="hint">تعذّر التحميل: ${esc(err.code || err.message)}</p>`; return; }
  TEAM = PEOPLE.map(p => ({ ...p })); drawTeam();
}
function drawTeam() {
  $("team-list").innerHTML = TEAM.length ? `<div class="exrow team head"><span>الاسم</span><span>الوظيفة</span><span>الجوال</span><span>الإيميل</span><span></span></div>` + TEAM.map(teamRow).join("")
    : '<p class="hint">ما فيه أحد. اضغطي «+ إضافة شخص».</p>';
}
function readTeam() {
  document.querySelectorAll("#team-list [data-pid]").forEach(row => {
    const p = TEAM.find(x => x.id === row.dataset.pid); if (!p) return;
    row.querySelectorAll("[data-t]").forEach(i => { p[i.dataset.t] = i.value.trim(); });
  });
}
$("team-add").addEventListener("click", () => { readTeam(); TEAM.push({ id: uid("p"), name: "", role: "", phone: "", email: "" }); drawTeam(); const r = $("team-list").querySelector(".exrow.team:last-child input"); if (r) r.focus(); });
$("team-list").addEventListener("click", (e) => {
  const x = e.target.closest("[data-tdel]"); if (!x) return;
  if (!arm(x, "اضغطي «حذف» مرة ثانية للتأكيد.")) return;
  readTeam(); TEAM = TEAM.filter(p => p.id !== x.closest("[data-pid]").dataset.pid); drawTeam();
});
$("team-save").addEventListener("click", async () => {
  readTeam(); const m = $("team-msg"); let bad = null;
  const list = TEAM.filter(p => p.name || p.phone || p.email || p.role).map(p => ({ id: p.id, name: p.name.slice(0, 80), role: (p.role || "").slice(0, 80), phone: waNum(p.phone), email: (p.email || "").slice(0, 120) }));
  list.forEach(p => {
    if (!p.name) bad = bad || "فيه شخص بدون اسم";
    else if (p.phone.length < 10 || p.phone.length > 15) bad = bad || p.name + ": رقم الجوال غير صحيح";
    else if (p.email && !okEmail(p.email)) bad = bad || p.name + ": الإيميل غير صحيح";
  });
  if (bad) { m.className = "saved err"; m.textContent = bad + "."; return; }
  $("team-save").disabled = true; m.textContent = "";
  try { await F.setDoc(EXEC_DOC(), { people: list, updatedAt: F.serverTimestamp() }, { merge: true }); PEOPLE = list; TEAM = list.map(p => ({ ...p })); drawTeam(); m.className = "saved"; m.textContent = "انحفظ."; }
  catch (err) { m.className = "saved err"; m.textContent = "ما انحفظ: " + (err.code || err.message); } finally { $("team-save").disabled = false; }
});
const NOTIFY = F.doc(db, "siteSettings", "notify");
/* إقفال الموقع مؤقتًا: siteSettings/site { closed, msg } — الموقع يقرأه ويعرض صفحة الإقفال للزوار */
const SITE = F.doc(db, "siteSettings", "site");
let CLOSED = { closed: false, msg: "" };
function drawClosed() {
  $("cl-btn").textContent = CLOSED.closed ? "افتحي الموقع للزوار" : "اقفلي الموقع مؤقتًا";
  $("cl-btn").className = CLOSED.closed ? "btn sm" : "btn line sm";
  $("cl-state").textContent = CLOSED.closed ? "مقفل الحين" : "مفتوح"; $("cl-state").dataset.s = CLOSED.closed ? "rejected" : "approved";
  if (document.activeElement !== $("cl-msg")) $("cl-msg").value = CLOSED.msg || "";
}
async function loadClosed() { try { const s = await F.getDoc(SITE); CLOSED = s.exists() ? { closed: !!s.data().closed, msg: s.data().msg || "" } : { closed: false, msg: "" }; } catch {} drawClosed(); }
$("cl-btn").addEventListener("click", async (e) => {
  const next = !CLOSED.closed, b = e.currentTarget, m = $("cl-msgbox");
  if (next && !arm(b, "اضغطي مرة ثانية للتأكيد: الزوار بيشوفون «الموقع مغلق مؤقتًا» لين تفتحينه.")) return;
  b.disabled = true; m.textContent = "";
  const val = { closed: next, msg: $("cl-msg").value.trim().slice(0, 300), updatedAt: F.serverTimestamp() };
  try { await F.setDoc(SITE, val); CLOSED = { closed: next, msg: val.msg }; drawClosed(); m.className = "saved"; m.textContent = next ? "انقفل الموقع للزوار." : "انفتح الموقع للزوار."; }
  catch (err) { m.className = "saved err"; m.textContent = "ما انحفظ: " + (err.code || err.message); }
  finally { b.disabled = false; }
});
// بريد التنبيهات هنا للتذكير بس: الإرسال يصير من Apps Script (خانة NOTIFY_TO)، والزوار ما يقراون هذا الحقل
const okEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const nmsg = (t, bad) => { $("ntf-msg").textContent = t; $("ntf-msg").className = "saved" + (bad ? " err" : ""); };
async function loadSettings() { loadClosed(); try { const s = await F.getDoc(NOTIFY), d = s.exists() ? s.data() : {}; $("ntf").value = d.email || ""; } catch {} }
$("ntf-save").addEventListener("click", async () => {
  const v = $("ntf").value.trim(); if (v && !okEmail(v)) return nmsg("اكتبي بريد صحيح، أو اتركيه فاضي.", true);
  $("ntf-save").disabled = true; nmsg("");
  try { await F.setDoc(NOTIFY, { email: v, updatedAt: F.serverTimestamp() }, { merge: true }); nmsg("انحفظ. التنبيهات تروح للبريد اللي في Apps Script (NOTIFY_TO)، مو لهذا الحقل."); }
  catch (err) { nmsg("ما انحفظ: " + (err.code || err.message), true); } finally { $("ntf-save").disabled = false; }
});
$("ntf-test").addEventListener("click", async () => {
  const url = (window.WARAQ || {}).notifyUrl; if (!url) return nmsg("ما فيه رابط التنبيهات في config.js.", true);
  $("ntf-test").disabled = true; nmsg("جارٍ الإرسال…");
  try {
    const r = await fetch(url, { method: "POST", body: JSON.stringify({ subject: "تجربة تنبيهات موقع الوكالة", body: "هذا إيميل تجربة من صفحة إدارة الوكالة. إذا وصلك، التنبيهات شغالة." }) });
    const j = await r.json().catch(() => ({}));
    if (j.ok) nmsg("انرسل. شيّكي على بريدك (والمزعج).");
    else if (j.error === "not-configured") nmsg("ما فيه بريد في NOTIFY_TO داخل Apps Script. شوفي الدليل.", true);
    else nmsg("ما انرسل: " + (j.error || r.status), true);
  } catch { nmsg("ما قدرت أتأكد من الرد. شيّكي على بريدك بعد دقيقة، وإذا ما وصل تأكدي من NOTIFY_TO.", true); } finally { $("ntf-test").disabled = false; }
});

/* =============== «إضافة طلب» من الإدارة: نفس حفظ طلبات الموقع (طلب + نسخة تتبّع برقم ٦ حروف) =============== */
{
  const dlg = $("nr-dlg"), D = () => PUBD || pubReq();
  const optsOf = (key) => { const f = reqFields(D()).find(x => x.key === key); return f && Array.isArray(f.options) ? f.options.filter(o => o && !o.hidden && o.t && String(o.t).charAt(0) !== "#").map(o => String(o.t).trim()) : []; };
  $("nr-open").addEventListener("click", () => {
    const who = optsOf("who"), picks = optsOf("picks"), pkgs = optsOf("pkg");
    $("nr-who").innerHTML = (who.length ? who : ["مؤلف", "دار نشر"]).map(x => `<option>${esc(x)}</option>`).join("");
    $("nr-picks").innerHTML = picks.length ? picks.map((x, i) => `<label><input type="checkbox" value="${esc(x)}" id="nr-p${i}">${esc(x)}</label>`).join("") : `<span class="hint">ما فيه خدمات في صفحة الطلبات.</span>`;
    $("nr-pkg").innerHTML = `<option value="">بدون</option>` + pkgs.map(x => `<option>${esc(x)}</option>`).join("");
    $("nr-form").reset(); $("nr-err").textContent = ""; $("nr-go").disabled = false;
    dlg.showModal(); $("nr-name").focus();
  });
  $("nr-no").addEventListener("click", () => dlg.close());
  $("nr-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = (id) => $(id).value.trim(), err = (t, id) => { $("nr-err").textContent = t; if (id) $(id).focus(); };
    const name = v("nr-name"), phone = v("nr-phone").replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/\D/g, "");
    if (!name) return err("اكتبي الاسم.", "nr-name");
    if (phone.length < 9 || phone.length > 15) return err("رقم الجوال غير صحيح.", "nr-phone");
    const picks = [...$("nr-picks").querySelectorAll("input:checked")].map(x => x.value);
    const data = { name: name.slice(0, 200), phone: phone.slice(0, 20), who: v("nr-who").slice(0, 200), book: v("nr-book").slice(0, 200), picks, pkg: v("nr-pkg").slice(0, 200), notes: v("nr-notes").slice(0, 2000), dash: false };
    Object.keys(data).forEach(k => { if (data[k] === "" || (Array.isArray(data[k]) && !data[k].length)) delete data[k]; });
    const AB = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", rnd = (n, set) => { const a = crypto.getRandomValues(new Uint32Array(n)); let o = ""; for (let i = 0; i < n; i++) o += set.charAt(a[i] % set.length); return o; };
    const code = rnd(6, AB), id = code + rnd(14, AB + "abcdefghijkmnpqrstuvwxyz");
    Object.assign(data, { state: "new", createdAt: F.serverTimestamp(), source: "admin", trk: "new" });
    const tr = { stage: "new", services: picks.map(x => x.slice(0, 120)).slice(0, 30), at: F.serverTimestamp() }; if (data.pkg) tr.pkg = data.pkg;
    $("nr-go").disabled = true;
    try {
      const b = F.writeBatch(db); b.set(F.doc(db, "requests", id), data); b.set(F.doc(db, "track", code), tr); await b.commit();
      dlg.close(); toast("انحفظ الطلب. رقم التتبّع: " + code); openId = id; col = "requests";
    } catch (ex) { $("nr-go").disabled = false; err("ما انحفظ: " + (ex.code || ex.message)); }
  });
}
