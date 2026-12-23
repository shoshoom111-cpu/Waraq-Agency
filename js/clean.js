/* الكلام اللي يكتبه الزائر في موقع الوكالة يوصلنا زي ما هو. نضمن شكله قبل ما ينعرض:
   عنصر غريب واحد في قائمة (الخدمات، الإجابات…) كان يوقّف الصفحة كلها وتختفي باقي الطلبات.
   ونشيل الرموز المخفية اللي تقلب اتجاه الكلام. اللي في قاعدة البيانات ما يتغيّر. */
window.cleanReq = function (r) {
  "use strict";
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
  /* الطلب اللي انسوى لحاله من الحسابات أو اللوحة ما أحد كتب فيه الصفة، فكان ينكتب «مؤلف» حتى لدار النشر. اللي اختاره العميل بنفسه في الموقع ما نلمسه */
  if (r.fromAcc && r.who === "مؤلف" && window.pubName(r.name)) r.who = "دار نشر";
  return r;
};
/* الاسم اسم دار نشر؟ (دار …، مكتبة …، منشورات …، أو فيه «للنشر») */
window.pubName = function (n) {
  "use strict";
  n = String(n || "").replace(/[\u064b-\u0652\u0640]/g, "").trim();
  return /^((شركة|شركه|مؤسسة|مؤسسه|مجموعة|مجموعه)\s+)?(دار|مكتبة|مكتبه|منشورات)\s/.test(n) || /(^|\s)(للنشر|النشر والتوزيع)/.test(n);
};
/* رسالة «المؤلف» لدار نشر: بدون «أ.» قبل اسم الدار */
window.msgFor = function (t, name) { return window.pubName(name) ? String(t).replace(/(أ\s*\.|الأستاذة?|أستاذة?)\s*(?=\{(المؤلف|الكاتب)\})/g, "") : String(t); };
/* العدد مع كلمته: مقطع واحد، مقطعين، 5 مقاطع، 12 مقطع */
window.clipN = function (n) { return window.numW(n, "مقطع واحد", "مقطعين", "مقاطع", "مقطع"); };
window.linkN = function (n) { return window.numW(n, "رابط واحد", "رابطين", "روابط", "رابط"); };
window.numW = function (n, one, two, few, many) { n = Number(String(n == null ? "" : n).replace(/,/g, "")) || 0; var r = n % 100; return n === 1 ? one : n === 2 ? two : Math.round(n).toLocaleString("en-US") + " " + (r > 2 && r < 11 ? few : many); };
window.viewN = function (n) { return window.numW(n, "مشاهدة وحدة", "مشاهدتين", "مشاهدات", "مشاهدة"); };
/* المشاهدات مثل ما تنكتب من التطبيق: 12500 أو 12,500 أو ١٢٥٠٠ أو 12.5K أو «12.5 ألف». فاضي = null، واللي ما ينفهم = NaN */
window.viewsOf = function (t) {
  "use strict";
  t = String(t == null ? "" : t).replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 1776; }).toLowerCase()
    .replace(/[,\u060C](?=\d{1,2}\s*(k|m|ألف|الف|مليون)\s*$)/, ".").replace(/\u066B/g, ".").replace(/[\u066C,\u060C\s\u2066-\u2069]/g, "");
  if (!t) return null; if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  var m = /^(\d+)(\.\d+)?(k|m|ألف|الف|مليون)?$/.exec(t), n = !m || (m[2] && !m[3]) ? NaN : Math.round(Number(m[1] + (m[2] || "")) * (!m[3] ? 1 : m[3] === "m" || m[3] === "مليون" ? 1e6 : 1e3));
  return n > 1e11 ? NaN : n;
};
/* مجموع مشاهدات الروابط (sum)، وكم رابط (all)، وكم منها ما انكتبت مشاهداته (miss). الرابط المكرر (نفس المسوق حطه مرتين لنفس الكتاب) ينحسب مرة وحدة */
window.viewSum = function (ls) {
  "use strict";
  var u = {}, r = { sum: 0, n: 0, all: 0, miss: 0 };
  ls.forEach(function (l) { var k = l.b + "|" + l.m + "|" + String(l.url || "").trim().replace(/\/+$/, "").toLowerCase(); if (!(k in u)) { u[k] = null; r.all++; } if (l.views != null && (u[k] == null || l.views > u[k])) u[k] = l.views; });
  Object.keys(u).forEach(function (k) { if (u[k] != null) { r.sum += u[k]; r.n++; } }); r.miss = r.all - r.n; return r;
};
/* مبلغ مكتوب بيدك: يقبل ١٢٣ و 1,500 والمسافات. اللي ما ينفهم = صفر */
window.amtOf = function (t) {
  "use strict";
  var n = Number(String(t == null ? "" : t).replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 1776; }).replace(/\u066B/g, ".").replace(/[\u066C,\u060C\s\u2066-\u2069]/g, ""));
  return isFinite(n) ? n : 0;
};
/* رابط البريد من بريد كتبه الزائر: أي ? أو & فيه تنكتب كنص، عشان ما يقدر يضيف مستلم أو رسالة */
window.mailTo = function (e) { return "mailto:" + encodeURIComponent(String(e || "").trim()).replace(/%40/g, "@"); };
/* المكتوب لمسوّقين الكتاب في لوحة المسوقين: sum = مجموع مبالغهم.
   done = توزيعهم خلص أكيد: كل مسوّق مكتوب مبلغه، وكل المقاطع موزّعة أو الكتاب انقفل. وقتها تكلفة المسوّقين في الحسابات هي هالمجموع، والباقي من الميزانية ما ينحسب على الحملة.
   can = ممكن يكون خلص بس مو أكيد (ما نعرف كم مقطع، أو الكتاب انقفل وفيه مسوّق بدون مبلغ): ما يتغيّر شي لحاله، ويطلع لك زر
   q = تسعيرة الطلب: منها عدد المقاطع. والمسوّق اللي مبلغه صفر فيها، أو كتبتِ له صفر بيدك (man)، ما ننتظر له مبلغ */
window.mkDist = function (b, q) {
  "use strict";
  b = b || {}; q = q || {};
  var num = function (v) { return Number(v) || 0; }, pay = b.pay || {}, sum = 0, clips = 0, blank = 0, per = 0, free = {};
  (Array.isArray(q.mkp) ? q.mkp : []).forEach(function (x) { if (x && x.pid && !num(x.amt)) free[x.pid] = 1; });
  (b.mk || []).forEach(function (id) { var p = pay[id] || {}; sum += num(p.amount); clips += num(p.n) || num(b.target) || 1; if (!num(p.amount) && !p.man && !free[id]) blank++; });
  Object.keys(q.mq || {}).forEach(function (k) { per += num(q.mq[k]); });
  var need = num((b.plan || {}).clips) || Math.round(per * (num(q.books) || 1));
  return { sum: Math.round(sum * 100) / 100, done: sum > 0 && !blank && (!!b.archived || (need > 0 && clips >= need)), can: sum > 0 && (!!b.archived || (!blank && !need)) };
};
/* رجع الطلب للتسعير (أو انقفل) بعد ما انضافت حملته للحسابات؟ وقتها الحملة ما هي متفق عليها، فما تنحسب لين يوافق العميل.
   والحملة المتفق عليها اللي اندمجت في طلب للحين «جديد» أو «بالتسعير» (بدون ما ترجّعينه) تنحسب عادي */
window.reqBack = function (r, stage) {
  "use strict";
  var T = r.times || {}, ms = function (t) { return !t ? 0 : t.toMillis ? t.toMillis() : Number(t.seconds) * 1000 || Number(t) || 0; };
  var at = stage === "refused" || stage === "rejected" ? ms(T.closed) || 1 : stage === "new" || stage === "pricing" ? ms(T.reopened) : 0;
  return at > 0 && !(Array.isArray(r.merged) ? r.merged : []).some(function (m) { return m && m.deal && ms(m.at) > at; });
};
/* تكلفة المسوّقين في الحملة d تمشي مع مجموع اللوحة x لو: التوزيع خلص، أو كانت مطابقة له من قبل (mkSet)، أو المكتوب لهم صار أكثر من التكلفة */
window.mkGo = function (d, x) {
  "use strict";
  var mk = Number(d.mk) || 0;
  return x.done || (x.sum > 0 && ((d.mkSet != null && Math.abs(mk - d.mkSet) < 0.5) || (x.can && x.sum > mk)));
};
/* الدفعة المقدمة: ما يبدأ التجهيز قبل ما تنسجّل. المطلوب = نسبتها المكتوبة في العرض × السعر (صفر = ما فيه دفعة مقدمة).
   العرض اللي ما انكتبت فيه النسبة: يكفي أي مبلغ. q = العرض، dl = حملته في الحسابات (منها السعر الحالي والمستلم)، ok = وصلت أو ما تلزم */
window.firstPay = function (q, dl) {
  "use strict";
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; }; q = q || {};
  var known = q.deposit != null && q.deposit !== "", pct = Math.min(100, Math.max(0, num(q.deposit))), price = num((dl || q).price), got = num(dl && dl.got), need = Math.round(price * pct / 100);
  return { pct: pct, need: need, got: got, price: price, ok: !(price > 0) || (known ? !need || got > need - 1 : got > 0) };
};
/* أجور الفريق على الخدمات: تختارين مين ياخذها من هالثلاثة. في الحملة والعرض: des = مجموعها، و fees = كم لكل واحد ({cam:30, prt:10}).
   اللي ما فيها fees (حملة قديمة، أو كلها للمصمم)، أو مجموع fees ما يطابق des: كلها للمصمم */
window.TEAM = { des: "المصمم / المونتاج", cam: "المصور", prt: "الطباعة" };
window.feesOf = function (x) {
  "use strict";
  var n = function (v) { return Math.max(0, Number(v) || 0); }, all = n(x && x.des), f = (x && x.fees) || {}, sum = 0;
  var L = Object.keys(window.TEAM).filter(function (r) { return n(f[r]) > 0; }).map(function (r) { sum += n(f[r]); return { r: r, name: window.TEAM[r], amt: n(f[r]) }; });
  return L.length && Math.abs(sum - all) < 1 ? L : all > 0 ? [{ r: "des", name: window.TEAM.des, amt: all }] : [];
};
