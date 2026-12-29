/* مراحل الطلبات وفحص أرقامها: ملف واحد لصفحة الطلبات ولوحة المسوقين ولوحة الوكالة.
   الطلب له نفس المرحلة ونفس الأزرار في الثلاث، وأي تغيير من وحدة ينكتب بنفس الطريقة فيبان في الباقي على طول.
   (لوحة المسوقين تعرض بس اللي فيها مسوقين وتحدد سعرها: mkReq في admin.js)
   نسختين متطابقات: marketers-site/js/stages.js و الوكالة/js/stages.js (ومعهم clean.js). أي تعديل هنا ينحط هناك بعد */
window.ORD = (function () {
  "use strict";
  var NAME = { new: "جديد", pricing: "بالتسعير", prep: "قيد التجهيز", lastpay: "انتظار الدفعة الأخيرة", done: "مكتمل", rejected: "مرفوض", refused: "العميل اعتذر" };
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function fmtN(n) { return Math.round(num(n)).toLocaleString("en-US"); }
  /* رقم أو تاريخ لاتيني وسط جملة عربية: نعزله عشان ما ينقلب ترتيبه (#AB12CD ما يصير AB12CD#) */
  function ltr(t) { return "\u2066" + t + "\u2069"; }
  /* رقم الطلب اللي يشوفه العميل: أول 6 حروف من معرّفه */
  function refNo(d) { return String(d && d.id || "").slice(0, 6).toUpperCase(); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function nm(x) { return String(x || "").replace(/[\s\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase(); }

  /* ---------- المرحلة ----------
     «انتظار الدفعة الأخيرة» خطوة بين التجهيز والاكتمال. ما هي مرحلة جديدة في البيانات: الطلب يبقى stage: prep ومعه lastPay: true،
     ونسخة التتبّع (اللي يشوفها العميل) تبقى prep ومعها last: true. rawStage = المرحلة اللي في البيانات، وstageOf = المرحلة اللي تبان */
  function rawStage(d) { return d.stage || (d.state === "rejected" ? "rejected" : d.state === "approved" ? "prep" : d.agencyOk ? "pricing" : "new"); }
  function stageOf(d) { var s = rawStage(d); return s === "prep" && d.lastPay === true ? "lastpay" : s; }
  function stLabel(d) { var s = stageOf(d); return s === "pricing" && d.quote && d.quote.price && !d.answer ? "بانتظار رد العميل" : NAME[s] || s; }
  /* خطوات الطلب الست مع حالتها (done خلصت، cur وصلناها، stop توقّف عندها). التاريخ يطلع بس على خطوة وصلناها:
     الطلب اللي رجع للتسعير باقي فيه تاريخ التجهيز القديم، وما ينعرض لين يوصل للتجهيز من جديد */
  function steps(d) {
    var st = stageOf(d), t = d.times || {}, at = { new: 1, pricing: 2, prep: 3, lastpay: 4, done: 6, rejected: 1, refused: 2 }[st], stop = st === "rejected" || st === "refused" ? at : -1, here = st === "prep" || st === "lastpay";
    return [["استلمنا الطلب", d.createdAt], ["قبلناه", t.accepted], ["السعر وموافقة العميل", t.answered], ["التجهيز", t.prep], ["انتظار الدفعة الأخيرة", t.lastpay], ["اكتمل", t.done]].map(function (x, i) {
      return { l: i === stop ? (st === "rejected" ? "رفضناه" : "العميل اعتذر") : x[0], c: i === stop ? "stop" : i < at ? "done" : i === at ? "cur" : "", t: (i < at || (i === at && here)) && x[1] || null };
    });
  }
  /* لون المرحلة: good أخضر، bad أحمر، wait ينتظرك، plain عادي */
  function tone(d) { var s = stageOf(d); return s === "done" ? "good" : s === "rejected" || s === "refused" ? "bad" : s === "new" || s === "lastpay" ? "wait" : "plain"; }
  /* الطلب يخص لوحة المسوقين: تسعيرته فيها مقاطع مسوّقين، أو اختار خدمة معلّمة وللحين ما تسعّر في الحاسبة.
     السعر هو اللي يحدد: لو طلع بدون مسوقين (offDash) ما له شغل هناك حتى لو اختار الخدمة المعلّمة. واللي مربوط بكتاب من قبل يبقى */
  function hasMk(q) { return !!q && (num(q.mk) > 0 || Object.keys(q.mq || {}).some(function (k) { return num(q.mq[k]) > 0; })); }
  function noMk(q) { return !!q && q.mk === 0 && !hasMk(q); }
  function offDash(d) { return !d.bookId && noMk(d.quote); }
  function toDash(d) { return hasMk(d.quote) || (d.dash === true && !offDash(d)); }
  function legacy(st) { return st === "new" ? "new" : st === "rejected" || st === "refused" ? "rejected" : "approved"; }

  /* زر موافقة العميل: نفسه في الصفحات كلها */
  var YES = "العميل وافق ← التجهيز";
  /* السبب اللي تكتبينه يبقى لو انرسمت الصفحة من جديد قبل ما تضغطين (وصل طلب مثلًا) */
  var TYPED = {};
  document.addEventListener("input", function (e) { if (/^sh-/.test(e.target.id || "")) TYPED[e.target.id] = e.target.value; });
  function untype(id) { delete TYPED["sh-" + id]; }

  /* ---------- الروابط أقل من المتفق عليه ----------
     ما يتقفل الطلب ولا الحملة وروابطها ناقصة إلا بسبب مكتوب. المتفق عليه = مقاطع الحملة في لوحة المسوقين (plan)، وإلا من عرض السعر، وإلا المطلوب من كل مسوق.
     السبب ينحفظ في الطلب (doneShort) وفي الحملة (short)، واللي انكتب مرة ما ينطلب مرة ثانية. الرابط المكرر ينحسب مرة */
  function clipsNeed(q, bk) {
    var per = 0, sum = 0; bk = bk || {}; if (num((bk.plan || {}).clips) > 0) return num(bk.plan.clips);
    Object.keys((q && q.mq) || {}).forEach(function (k) { per += num(q.mq[k]); }); if (per > 0) return Math.round(per * (num(q.books) || 1));
    (bk.mk || []).forEach(function (m) { var p = (bk.pay || {})[m]; sum += p && p.n > 0 ? num(p.n) : num(bk.target) || 1; }); return sum;
  }
  function short(q, bk, links) {
    var need = clipsNeed(q, bk), seen = {}, got = 0; if (!need) return null;
    if (bk) links.forEach(function (l) { if (l.b !== bk.id) return; var k = l.m + "|" + String(l.url || "").trim().replace(/\/+$/, "").toLowerCase(); if (!seen[k]) { seen[k] = 1; got++; } });
    return got < need ? { got: got, need: need } : null;
  }
  function shortT(s) { return s.got ? "وصل " + window.linkN(s.got) + " من " + s.need : "ما وصل ولا رابط من " + s.need; }
  /* صندوق السبب (خانته sh-رقم الطلب أو الحملة)، والسطر اللي يبقى مكتوب بعد القفل */
  function shortBox(id, s, B) {
    return '<div class="askbox" role="group" aria-label="سبب القفل"><label for="sh-' + esc(id) + '">' + shortT(s) + '. عشان تقفلينه كذا، اكتبي السبب:</label><input type="text" id="sh-' + esc(id) + '" maxlength="200" autocomplete="off" value="' + esc(TYPED["sh-" + id] || "") + '" placeholder="مثل: اتفقنا مع العميل على ' + (s.got ? window.linkN(s.got) : "عدد أقل") + '">' +
      '<div class="askrow">' + B("short-ok", "أقفليه", "primary") + B("short-no", "إلغاء", "") + '</div></div>';
  }
  function shortWhy(v) { v = String(v || "").replace(/\s+/g, " ").trim(); return v.length < 3 ? "" : v.slice(0, 200); }
  function shortLine(s) { return s && s.why ? "انقفل والروابط " + s.got + " من " + s.need + ". السبب: " + s.why : ""; }

  /* ---------- المسودات ----------
     طلب معلّق حطّيتيه على جنب (hold في الطلب): يطلع في «مسودات» بس، وما ينحسب مع الجديد. مرحلته وحساباته واللي يشوفه العميل تبقى زي ما هي، وأي تغيير مرحلة يرجّعه */
  var HOLD = "حطّيه في المسودات", HELD = "هالطلب في المسودات.", NOHOLD = ["ما فيه مسودات", "الطلب اللي تبين تأجلينه افتحيه واضغطي «" + HOLD + "»."];
  function canHold(d) { return !d.deleted && ["new", "pricing", "prep", "lastpay"].indexOf(stageOf(d)) > -1; }
  function onHold(d) { return d.hold === true && canHold(d); }

  /* ---------- التبويبات فوق القائمة ----------
     «الكل» = الطلبات الشغالة. المكتمل يروح «مكتملة»، والمعلّق «مسودات»، والمحذوف «المحذوفات» (ومنها يرجع أو ينحذف نهائيًا).
     آخر ثنتين تطلع لو فيه طلبات فيها. wrong(d) = فيه أرقام غلط؟ */
  var TABS = [["all", "الكل"], ["new", "جديد"], ["pricing", "بالتسعير"], ["prep", "قيد التجهيز"], ["lastpay", "انتظار الدفعة الأخيرة"], ["closed", "ملغية"], ["done", "مكتملة"], ["hold", "مسودات"], ["trash", "المحذوفات"], ["warn", "⚠ أرقام غلط"]];
  function inTab(d, k, wrong) {
    if (k === "trash") return !!d.deleted; if (d.deleted) return false; if (k === "warn") return wrong(d);
    var s = stageOf(d), h = onHold(d); if (h || k === "hold") return h && k === "hold";
    return k === "all" ? s !== "done" : k === "closed" ? s === "rejected" || s === "refused" : s === k;
  }
  function tabs(list, wrong) {
    return TABS.map(function (t) { return { k: t[0], t: t[1], n: list.filter(function (d) { return inTab(d, t[0], wrong); }).length }; })
      .filter(function (t) { return t.n || (t.k !== "trash" && t.k !== "warn"); });
  }

  /* ---------- تغيير المرحلة ----------
     أزرار كل مرحلة: [وين يروح، اسم الزر، شكله]. «بالتسعير» يتسعّر ويتسجّل رد العميل عليه (yes / no) */
  var BTN = {
    new: [["pricing", "قبول ← التسعير", "primary"], ["rejected", "رفض", "danger"]],
    pricing: [["new", "رجّعيه جديد", ""]],
    prep: [["lastpay", "انتظار الدفعة الأخيرة", "primary"], ["done", "اكتمل الطلب", ""], ["pricing", "رجّعيه للتسعير", ""]],
    lastpay: [["done", "اكتمل الطلب", "primary"], ["prep", "رجّعيه للتجهيز", ""]],
    done: [["lastpay", "رجّعيه لانتظار الدفعة الأخيرة", ""], ["prep", "رجّعيه للتجهيز", ""]],
    rejected: [["new", "رجّعيه جديد", ""]],
    refused: [["pricing", "افتحيه للتسعير من جديد", ""]]
  };
  function btns(d) { return d.deleted || onHold(d) ? [] : BTN[stageOf(d)] || []; }
  /* تسعّر وينتظر رد العميل */
  function waits(d) { return !d.deleted && stageOf(d) === "pricing" && !!d.quote && num(d.quote.price) > 0; }
  /* الكلام اللي يطلع قبل ما يتغيّر (الضغطة الأولى)، وبعد ما يتغيّر */
  function ask(d, to) {
    var from = stageOf(d);
    return { pricing: from === "new" ? "اضغطي مرة ثانية: تقبلين الطلب وينتقل للتسعير." : "اضغطي مرة ثانية: الطلب يرجع للتسعير ويتمسح رد العميل.", rejected: "اضغطي مرة ثانية: ترفضين الطلب.",
      done: toDash(d) && !d.bookId ? "انتبهي: الكتاب ما انضاف للوحة المسوقين. اضغطي مرة ثانية لو تبين تكمّلين." : "اضغطي مرة ثانية: الطلب اكتمل.", lastpay: "اضغطي مرة ثانية: الطلب ينتظر الدفعة الأخيرة من العميل.",
      prep: "اضغطي مرة ثانية: الطلب يرجع للتجهيز.", new: "اضغطي مرة ثانية: الطلب يرجع جديد.",
      yes: "اضغطي مرة ثانية: العميل وافق، والطلب ينتقل للتجهيز وينضاف للحسابات.", no: "اضغطي مرة ثانية: العميل اعتذر ويتقفل الطلب." }[to];
  }
  function said(d, to, where) {
    return { pricing: stageOf(d) === "new" ? "قبلتي الطلب. سعّريه من " + (where || "صفحة الطلبات") + "." : "رجع الطلب للتسعير.", rejected: "انرفض الطلب.", done: "اكتمل الطلب 🎉", lastpay: "الطلب بانتظار الدفعة الأخيرة.", prep: "رجع للتجهيز.", new: "رجع الطلب جديد.",
      yes: "العميل وافق. الطلب صار «قيد التجهيز» وانضاف للحسابات.", no: "تقفل الطلب: العميل اعتذر." }[to] || "انحفظ.";
  }
  /* المرحلة اللي تنكتب في البيانات */
  function real(to) { return to === "lastpay" ? "prep" : to; }
  /* وش ينكتب في الطلب. ts = وقت السيرفر، del = «شيل الخانة».
     أي مرحلة غير «انتظار الدفعة» تشيل علامتها، وتاريخ الخطوة اللي رجعنا قبلها يتشال عشان ما يبقى تاريخ على خطوة ما وصلناها */
  function change(d, to, ts, del) {
    var from = stageOf(d), tm = d.times || {}, u = { stage: real(to), state: legacy(real(to)) };
    if (to === "lastpay") { u.lastPay = true; u["times.lastpay"] = ts; } else if (d.lastPay) u.lastPay = del;
    if (to !== "lastpay" && to !== "done" && tm.lastpay) u["times.lastpay"] = del;
    if (from === "done" && to !== "done" && tm.done) u["times.done"] = del;
    if (to !== "done" && d.doneBy) u.doneBy = del;
    if (d.hold) u.hold = del;
    if (d.doneShort) u.doneShort = del; /* سبب القفل: يروح لو رجع الطلب، ومع القفل الجديد ينكتب من جديد */
    if (to === "pricing" && from === "new") u["times.accepted"] = ts;
    if (to === "pricing" && from !== "new") { u.answer = del; u.answerNote = del; u["times.reopened"] = ts; }
    if (to === "rejected") u["times.closed"] = ts;
    if (to === "prep" && !tm.prep) u["times.prep"] = ts; /* لو رجّعناه من «انتظار الدفعة» أو «اكتمل» يبقى تاريخ بداية التجهيز القديم */
    if (to === "done") u["times.done"] = ts;
    if (to === "new") { u["times.reopened"] = ts; u["times.closed"] = del; }
    return u;
  }
  /* العميل وافق: مربوط بحملته في الحسابات، وللتجهيز. gone = كتابه القديم انحذف من لوحة المسوقين، فينضاف من جديد */
  function yes(d, dealId, ts, del, gone) {
    var u = { dealId: dealId, answer: "yes", stage: "prep", state: "approved", dash: toDash(d), "times.answered": ts, "times.prep": ts };
    if (d.lastPay) u.lastPay = del; if (d.hold) u.hold = del; if (gone) { u.bookId = del; u.prepDone = del; } return u;
  }
  function no(note, ts) { return { answer: "no", answerNote: String(note || "").trim().slice(0, 500), stage: "refused", state: "rejected", "times.answered": ts, "times.closed": ts }; }
  /* حملة الطلب في الحسابات: تنضاف، أو تتحدّث لو موجودة */
  function upsertDeal(st, d) {
    var q = d.quote; st.deals = st.deals || [];
    /* لو فيه حملة من الحاسبة بنفس اسم العميل وقريبة من السعر وما لها طلب، نربطها بدال ما نضيف ثانية. سعر بعيد = حملة ثانية له، ما نكتب فوقها */
    var same = nm(d.name) ? st.deals.filter(function (x) { return !x.reqId && nm(x.client) === nm(d.name) && (!num(x.price) || Math.abs(num(x.price) - num(q.price)) <= num(q.price) * 0.05); }) : [];
    var dl = st.deals.filter(function (x) { return x.reqId === d.id; })[0] || (same.length === 1 ? same[0] : null), v = { client: d.name || "", title: q.title, price: q.price, mk: q.mk, des: q.des, me: q.me };
    if (q.items) v.items = q.items;
    if (q.fees) v.fees = q.fees; else if (dl) delete dl.fees;
    if (dl) { Object.keys(v).forEach(function (k) { dl[k] = v[k]; }); dl.reqId = d.id; }
    else { var t = new Date(); dl = Object.assign({ id: "d" + Date.now() + Math.random().toString(36).slice(2, 5), reqId: d.id, date: t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2) }, v, { got: 0, costsPaid: false, meTaken: false }); st.deals.push(dl); }
    return dl.id;
  }

  /* ---------- «محوّلة للمسوقين» في الحسابات = «تم التحويل» في لوحة المسوقين ----------
     b = كتاب الحملة (mk وpay)، deal = رقمها في الحسابات. التعليم: كل مسوق له مبلغ وما انحوّل له ينكتب له «تم التحويل» وتاريخ اليوم، ومعه acc = رقم الحملة.
     والترجيع: اللي انعلّم من الحسابات (acc) بس، واللي علّمتيه بيدك في اللوحة يبقى. يرجّع المسوقين اللي تغيّروا */
  function payMark(b, deal, on) {
    var t = new Date(), day = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2);
    return (b.mk || []).filter(function (m) {
      var p = (b.pay || {})[m]; if (!p || (on ? p.paid || !(num(p.amount) > 0) : !p.paid || p.acc !== deal)) return false;
      p.paid = !!on; p.paidAt = on ? day : ""; if (on) p.acc = deal; else delete p.acc; return true;
    });
  }

  /* ---------- رسالة العميل بالواتساب ----------
     زر «واتساب» في الطلب يفتح رسالة جاهزة تناسب مرحلته، ونفسها في صفحة الطلبات ولوحة المسوقين ولوحة الوكالة.
     tpl = النصوص المحفوظة من إعدادات لوحة الوكالة («رسائل الواتساب»)، واللي ما انحفظ ياخذ النص اللي هنا. الطلب الملغي (رفض أو اعتذار): تحية بس وتكمّلين بكلامك.
     السطر اللي فيه كلمة ما لها شي في الطلب (مثل {الرابط} لطلب ما له صفحة تتبّع) ما يطلع، إلا الاسم: تبقى التحية بدونه */
  var AGENCY = "وكالة رحلة ورق", TRACK = "https://waraq-agency.com/track.html?track=", HI = "السلام عليكم أ. {الاسم}،", MSG = {
    customer: HI + "\nوصلنا طلبك في {الوكالة}، ونراجعه ونتواصل معك قريب.\nرقم طلبك {الرقم}، وتتابعه من هنا: {الرابط}",
    pricing: HI + "\nراجعنا طلبك، ونجهّز لك عرض السعر ونرسله لك هنا.",
    quote: "{الحملة}\n{البنود}\n\nالسعر: {السعر} ر.س\n{الدفع}\n{الإعلانات}",
    offer: HI + "\nوصلك عرض السعر؟ إذا ناسبك عطنا خبر ونبدأ، ولو عندك ملاحظة قلها لنا.",
    prep: HI + "\nبدأنا نجهّز حملتك، ولو احتجنا منك شي نتواصل معك.\nتتابع طلبك من هنا: {الرابط}",
    lastpay: HI + "\nخلصنا تجهيز حملتك، وباقي الدفعة الأخيرة. إذا حوّلتها أرسل لنا الإيصال هنا.",
    done: HI + "\nاكتمل طلبك، وشكرًا لثقتك في {الوكالة}. يسعدنا نسمع رأيك."
  };
  function hello(d, tpl) { var s = stageOf(d), k = s === "new" ? "customer" : waits(d) ? "offer" : s; return fill((tpl && tpl[k]) || MSG[k] || HI, d); }
  /* تعبّي الكلمات اللي بين { }. more = كلمات تخص رسالة وحدة */
  function fill(t, d, more) {
    var no = refNo(d), on = !!d.trk && /^[A-Z0-9]{6}$/.test(no), seen = {}, name = String(d.name || "").trim();
    var v = Object.assign({ "الاسم": name, "الكتاب": d.book, "الوكالة": AGENCY, "الرقم": on ? no : "", "الرابط": on ? TRACK + no : "",
      "الخدمات": [].concat(d.picks || [], (d.services || []).map(function (x) { return x && x.s; })).filter(function (x) { var n = nm(x); return n && !seen[n] && (seen[n] = 1); }).join("، ") }, more);
    t = String(t);
    if (!name || /دار|مكتبة|متجر/.test(d.who || "")) t = t.replace(/أ\.\s*(?=\{الاسم\})/g, ""); /* «أ.» لشخص، مو لدار نشر */
    return t.split("\n").map(function (l) {
      var gone = false; l = l.replace(/\{([^{}]+)\}/g, function (m, w) { if (!(w in v)) return m; var x = String(v[w] || "").trim(); if (!x && w !== "الاسم") gone = true; return x; });
      return gone ? null : l.replace(/ +(?=،)/g, "").trim();
    }).filter(function (l) { return l !== null; }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  /* ---------- «أرسلي العرض بالواتساب» (صفحة الطلبات والحاسبة) ----------
     نص العرض من الحاسبة (quote.text)، أو على صيغتك لكل العملاء من إعدادات لوحة الوكالة («عرض السعر»).
     وتعديلك لهالعميل ينحفظ في طلبه (quote.msg) ويمشي لين يتغيّر العرض (quote.msgOf = النص اللي عدّلتي عليه)، فما ينرسل سعر قديم */
  function quoteMsg(d, tpl) {
    var q = d.quote || {}, t = String(q.text || "").trim(), f = tpl && tpl.quote, L = t.split("\n"), pick = function (re) { return L.filter(function (l) { return re.test(l); }).join("\n"); };
    if (t && f && f !== MSG.quote) t = fill(f, d, { "الحملة": L[0], "البنود": pick(/^•/), "السعر": fmtN(q.price), "الدفع": pick(/^الدفع:/), "الإعلانات": pick(/^(ميزانية الإعلانات|لا يشمل السعر)/) });
    return { text: t, own: t && q.msgOf === t && q.msg || "" };
  }
  /* نافذة تعدّلين فيها الرسالة وبعدها ينفتح الواتساب. to = الرقم، now() = quoteMsg الحين، save(msg, of) = ينحفظ تعديلك (فاضي = رجعتي للنص الأصلي) */
  function offerBox(o) {
    var x = o.now(), d = document.createElement("dialog"), q = function (s) { return d.querySelector(s); };
    d.className = "offerbox"; d.setAttribute("aria-labelledby", "of-h");
    d.innerHTML = '<h3 id="of-h">رسالة العرض</h3><label for="of-t">عدّليها مثل ما تبين، وبعدها أرسليها:</label><textarea id="of-t" rows="12" maxlength="3000"></textarea>' +
      '<p class="hint" id="of-n" role="status">التعديل هنا لهالعميل بس. لكل العملاء: من لوحة الوكالة، «الإعدادات»، «عرض السعر».</p>' +
      '<div class="ofacts"><a class="btn wa ofgo" id="of-go" href="#" target="_blank" rel="noopener">أرسليها بالواتساب</a><button type="button" class="btn ghost" id="of-0">رجّعي النص الأصلي</button><button type="button" class="btn ghost" id="of-x">إلغاء</button></div>';
    var t = q("#of-t"), back = function () { q("#of-0").hidden = t.value.trim() === x.text; }, put = function (s) { t.value = s; back(); };
    put(x.own || x.text); t.oninput = back;
    q("#of-0").onclick = function () { put(x.text); };
    q("#of-x").onclick = function () { d.close(); };
    q("#of-go").onclick = function (e) {
      var m = t.value.trim(), n = o.now();
      if (!m || n.text !== x.text) { /* فاضية، أو السعر تغيّر والنافذة مفتوحة */
        e.preventDefault(); q("#of-n").textContent = m ? "العرض تغيّر، وهذا نصه الجديد. راجعيه وأرسليه." : "اكتبي الرسالة أول."; if (m) { x = n; put(n.own || n.text); } else t.focus(); return; }
      this.href = "https://wa.me/" + o.to + "?text=" + encodeURIComponent(m);
      if (m !== (x.own || x.text)) o.save(m === x.text ? "" : m, x.text);
      d.close();
    };
    d.onclose = function () { d.remove(); };
    document.body.appendChild(d); d.showModal(); q("#of-go").focus();
  }

  /* ---------- رسائل الواتساب التلقائية ----------
     المرسل (apps-script/whatsapp/Code.gs) يكتب في الطلب (أو طلب انضمام المسوّق) وش انرسل: autoWa = {new أو done أو join: {at, st}}. وهنا سطر واحد: آخر رسالة انرسلت له، أو ليش ما وصلت. ما فيه رسائل = ما يطلع شي */
  var AUTO = { new: "وصلنا طلبك", done: "اكتمل طلبك", join: "وصلنا طلب انضمامك" };
  function autoLine(d) {
    var w = d.autoWa || {}, at = function (k) { var t = w[k].at; return t && t.toMillis ? t.toMillis() : 0; };
    var k = Object.keys(AUTO).filter(function (x) { return w[x]; }).sort(function (a, b) { return at(b) - at(a); })[0], n = "«" + AUTO[k] + "»";
    var t = k && { sent: "انرسلت له تلقائيًا رسالة " + n + ".", fail: "⚠ رسالة " + n + " التلقائية ما وصلت له.", none: "⚠ ما توصله الرسائل التلقائية: رقمه ما عليه واتساب.", stop: (k === "join" ? "المسوّق" : "العميل") + " وقّف الرسائل التلقائية." }[w[k].st];
    return t ? '<p class="hint">' + t + '</p>' : "";
  }

  /* ---------- نموذج «اطلب خدمة» في موقع الوكالة: الخدمة اللي اختارها العميل، وهل تروح للوحة المسوقين (dash) ---------- */
  function svcOption(form, kind, val) {
    var fs = ((form && form.parts) || []).reduce(function (a, p) { return a.concat(p.fields || []); }, []);
    for (var i = 0; i < fs.length; i++) { var f = fs[i]; if (!Array.isArray(f.options)) continue;
      if (kind === "id" && f.type !== "svclist") continue;
      if (kind === "name" && f.key !== "picks" && f.type !== "svclist") continue;
      var o = f.options.filter(function (o) { return o && (kind === "id" ? o.id === val : String(o.t || "").trim() === val || (Array.isArray(o.aka) && o.aka.indexOf(val) > -1)); })[0];
      if (o) return { name: String(o.t).trim(), dash: !!o.dash }; }
    return null;
  }

  /* ---------- مبلغ الفاتورة والمدفوع فيها والباقي: حساب واحد للورقة والبريد والقوائم وكل الصفحات ----------
     المدفوع = اللي دفعه العميل فعلًا، حتى لو أكثر من مبلغ الفاتورة */
  function r2(n) { return Math.round(n * 100) / 100; }
  function invSums(v) {
    var sub = r2((v.items || []).reduce(function (a, it) { return a + num(it.q) * num(it.u); }, 0)), due = Math.max(0, r2(sub - num(v.discount))), paid = Math.max(0, r2(num(v.paid)));
    paid = v.status === "غير مدفوعة" ? 0 : v.status === "مدفوعة" ? Math.max(due, paid) : paid;
    return { sub: sub, due: due, paid: paid, left: Math.max(0, r2(due - paid)) };
  }
  function invState(got, due) { return got >= due && due > 0 ? "مدفوعة" : got > 0 ? "دفعة مقدمة" : "غير مدفوعة"; }

  /* ---------- أرقام الطلب: حملته في الحسابات وفواتيره وكتابه في لوحة المسوقين ----------
     X = بيانات الصفحة: deals وinv وbooks وall (كل الطلبات)، وbad (الحسابات ما انقرت)، وhasBooks (الكتب وصلت) */
  function money(X) {
    function dealOf(d) { if (d.pseudo) return X.deals().filter(function (x) { return x.id === d.dealId; })[0] || null;
      return X.deals().filter(function (x) { return x.reqId === d.id || (d.dealId && x.id === d.dealId); })[0] || null; }
    /* الطلب رجع للتسعير (أو انقفل) وحملته باقية في الحسابات وما تحرّك فيها ريال: كأنها ما انضافت لين يوافق العميل، فلا تطلع هنا ولا تنحسب في الحسابات (held في calc.js) */
    function held(d, x) {
      if (d.pseudo || d.deleted || !window.reqBack(d, stageOf(d)) || num(x.got) > 0 || x.costsPaid || x.meTaken || (d.bookId && !X.hasBooks())) return false;
      var s = mkSum(d); return !(s && s.paid > 0);
    }
    function accOf(d) { var x = dealOf(d); return x && !held(d, x) ? x : null; }
    /* روابط الفاتورة: الأصلية (reqId / dealId) + اللي جت من الدمج (refReqs / refDeals / mergedFrom) + الربط اليدوي من الطلب (linkReqs / linkDeals).
       الفاتورة تطلع في كل طلب وحملة مرتبطة فيها، بس المزامنة والتنبيهات تمشي على الربط الأصلي بس (ownInv) */
    function uniqIds(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
    function derivedLinks(v) { var m = v.mergedFrom || []; return { rq: uniqIds([v.reqId].concat(v.refReqs || [], m.map(function (x) { return x.reqId; }))), dr: uniqIds([v.dealId].concat(v.refDeals || [], m.map(function (x) { return x.dealId; }))) }; }
    function invLinks(v) { var L = derivedLinks(v); return { rq: L.rq.concat(v.linkReqs || []), dr: L.dr.concat(v.linkDeals || []) }; }
    function ownInv(v, d, dl) { return parts(v) < 2 && ((!d.pseudo && v.reqId === d.id) || (!!dl && v.dealId === dl.id)); }
    function invOf(d, dl) { return X.inv().filter(function (v) { var L = invLinks(v); return (!d.pseudo && L.rq.indexOf(d.id) > -1) || (dl && L.dr.indexOf(dl.id) > -1); }); }
    /* حملات الفاتورة في الحسابات: حملتها الأصلية (برقمها أو برقم طلبها). المدموجة: حملة لكل جزء منها. المربوطة بيدك: لو مجموع أسعار حملاتها هو مبلغها.
       غير كذا null، يعني ما نعرف كم انستلم عنها (وفاتورتين لنفس الحملة، ومبلغها غير سعرها: ما نعرف المستلم لأي وحدة، فما ينكتب عليها شي لحاله) */
    function parts(v) { return (v.mergedFrom || []).reduce(function (n, m) { return n + parts(m); }, 1); }
    function same(a, b) { return !!a && a === b; }
    function ownDeal(v) { var all = X.deals(); return parts(v) > 1 ? null : all.filter(function (x) { return same(v.dealId, x.id); })[0] || all.filter(function (x) { return same(v.reqId, x.reqId); })[0] || null; }
    function invDeals(v) {
      var n = parts(v), due = invSums(v).due, L = invLinks(v), own = ownDeal(v);
      if (own) return Math.abs(due - num(own.price)) < 1 || X.inv().filter(function (o) { return same(o.dealId, own.id) || same(o.reqId, own.reqId); }).length < 2 ? [own] : null;
      var ds = X.deals().filter(function (x) { return L.dr.indexOf(x.id) > -1 || (!!x.reqId && L.rq.indexOf(x.reqId) > -1); });
      return ds.length && ((n > 1 && ds.length === n) || Math.abs(ds.reduce(function (t, x) { return t + num(x.price); }, 0) - due) < 1) ? ds : null;
    }
    /* كم انستلم عن هالفاتورة في الحسابات */
    function gotOf(v) { var ds = invDeals(v); return ds && r2(ds.reduce(function (t, x) { return t + num(x.got); }, 0)); }
    /* الحسابات تقول انستلم أكثر من المدفوع في الفاتورة: المدفوع الصح. null = راكبة، أو الفاتورة أكثر (يطلع تنبيه في الطلب)، أو علّمتيها «صح، متعمدة» */
    function paidUp(v) {
      var g = gotOf(v), s = invSums(v); if (g == null || g - s.paid < 0.01) return null;
      return invDeals(v).some(function (x) { return (x.ok || {})["invp-" + v.id] === Math.round(s.paid) + "|" + g; }) ? null : { paid: g, status: invState(g, s.due) };
    }
    /* الفاتورة وقت ما تطلع (ورقة، بريد، المحرر): بالمستلم اللي في الحسابات، حتى لو نسختها المحفوظة ما لحقت تتحدّث */
    function paidNow(v) { var up = paidUp(v); return up ? Object.assign({}, v, up) : v; }
    /* ميزانية المسوقين مثل ما تبينها لوحة المسوقين: لو انعدلت في اللوحة (plan) تمشي، وإلا من العرض اللي وافق عليه العميل */
    function budgetOf(d, bk) { var pl = (bk && bk.plan) || {}; if (typeof pl.mk === "number") return pl.mk; var q = !d.pseudo && d.quote; return q && num(q.mk) > 0 ? Math.round(num(q.mk)) : null; }
    /* مبلغ المسوقين الصح للحملة: لما يخلص توزيعهم في اللوحة = مجموع المكتوب لهم (mkGo في clean.js)، وقبلها الميزانية. كتاب عليه حملتين في الحسابات: مجموعه مو لوحدة منهم */
    function mkDone(d, bk) { var x = window.mkDist(bk, !d.pseudo && d.quote);
      return window.mkGo(dealOf(d) || {}, x) && !X.all().some(function (o) { return o.id !== d.id && o.bookId === bk.id && dealOf(o); }) ? x.sum : null; }
    /* مبالغ المسوقين في لوحة المسوقين لكتاب الطلب: المجموع واللي انحوّل */
    function mkSum(d) { var bk = d.bookId && X.books().filter(function (x) { return x.id === d.bookId; })[0]; if (!bk || !(bk.mk || []).length) return null;
      var set = 0, paid = 0; bk.mk.forEach(function (m) { var p = (bk.pay || {})[m] || {}; set += num(p.amount); if (p.paid) paid += num(p.amount); }); return { bk: bk, set: Math.round(set * 100) / 100, paid: paid }; }
    /* كتاب الحملة اللي يتعلّم مسوقينه مع «دفعت للمسوقين». كتاب عليه حملتين في الحسابات: ما نعرف أي مسوق لأي وحدة، فما نلمسه */
    function payBook(d) { var s = mkSum(d); return s && !X.all().some(function (o) { return o.id !== d.id && o.bookId === s.bk.id && dealOf(o); }) ? s.bk : null; }
    /* الاسم بدون فراغات وتشكيل والهمزات والتاء المربوطة موحّدة، عشان «نورة  أحمد» و«نورة أحمد» يعتبرون نفس العميل */
    function normName(t) { return String(t || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, ""); }
    /* فحص الأرقام: يقارن أرقام الطلب ببعضها (العرض، الحسابات، الفاتورة، لوحة المسوقين) ويرجع كل شي مو راكب.
       كل تنبيه له: k مفتاح، sig الأرقام اللي طلع عليها (لو وافقتِ عليه وتغيّرت الأرقام يرجع)، go وين يوديك */
    function checksAll(d) {
      var dl = accOf(d), out = []; if (!dl || X.bad()) return out;
      var price = num(dl.price), got = num(dl.got), mk = num(dl.mk), des = num(dl.des), me = num(dl.me), f = fmtN, D = dl.id;
      var add = function (k, t, sig, go) { out.push({ k: k, t: t, sig: String(sig), go: go }); };
      if (price <= 0) add("p0", "سعر الحملة صفر أو فاضي.", price, { el: "calc" });
      if (got < 0 || mk < 0 || des < 0 || me < 0) add("neg", "فيه رقم بالسالب في الحسابات.", [got, mk, des, me].join("|"), { el: got < 0 ? "got-" + D : "calc" });
      /* العميل لو دفع أكثر من السعر، الزيادة تدخل صندوق الوكالة (مثل «ربح الحملة» في الحسابات) */
      if (price > 0 && mk + des + me > Math.max(price, got)) add("cost", "المسوقين والفريق ونصيبك (" + f(mk + des + me) + ") أكثر من السعر (" + f(price) + "). صندوق الوكالة بالسالب.", [mk, des, me, price].join("|"), { el: "calc" });
      if (!d.pseudo && d.quote && num(d.quote.price) && Math.abs(num(d.quote.price) - price) >= 1) add("quote", "السعر في الحسابات (" + f(price) + ") غير عن السعر اللي وافق عليه العميل (" + f(d.quote.price) + ").", price + "|" + num(d.quote.price), { el: "calc" });
      var its = (dl.items || []).filter(function (x) { return x && x.s; });
      /* البنود = سطور الحملة اللي تطلع في الفاتورة (الخدمة × الكمية × سعرها). نقارن مجموعها بالسعر، والفرق أقل من ريال (هللات التقريب) مو غلط */
      if (its.length && num(its[0].u)) {
        var isum = its.reduce(function (a, x) { return a + num(x.q || 1) * num(x.u); }, 0);
        if (Math.abs(isum - price) >= 1) {
          var qp = !d.pseudo && d.quote && num(d.quote.price), accOff = qp && Math.abs(isum - qp) < 1;
          var lst = its.map(function (x) { return x.s + " " + fmtN(x.q || 1) + " × " + (Math.round(num(x.u) * 100) / 100) + " = " + fmtN(num(x.q || 1) * num(x.u)); }).join("، ");
          add("items", "مجموع البنود (" + f(isum) + ") مو نفس السعر (" + f(price) + "). البنود: " + lst + "." + (accOff ? " البنود نفس السعر اللي وافق عليه العميل، فالغلط غالبًا في سعر الحسابات." : ""), Math.round(isum) + "|" + price, { el: "calc" });
        }
      }
      /* الفاتورة المرتبطة مو أصلية للطلب (مدموجة أو ربط يدوي): مبلغها مو مبلغ هالطلب فما نقارنه، والمدفوع نقارنه بالمستلم عن كل حملاتها */
      invOf(d, dl).forEach(function (v) { var own = ownInv(v, d, dl), sm = invSums(v), no = v.no || "بدون رقم", g = own ? got : gotOf(v);
        if (own && Math.abs(sm.due - price) >= 1) add("invd-" + v.id, "الفاتورة " + no + " مبلغها (" + f(sm.due) + ") والسعر (" + f(price) + ").", Math.round(sm.due) + "|" + price, { inv: v.id });
        if (g != null && Math.abs(sm.paid - g) >= 1) add("invp-" + v.id, "الفاتورة " + no + " تقول العميل دفع (" + f(sm.paid) + ") والحسابات تقول (" + f(g) + ")" + (own ? "." : " عن كل حملاتها."), Math.round(sm.paid) + "|" + g, { inv: v.id }); });
      var nm = normName(dl.client || d.name);
      if (nm && price > 0) X.all().forEach(function (o) { if (o.id === d.id || o.deleted) return; var ol = dealOf(o); if (!ol || ol.id === dl.id) return;
        if (normName(ol.client || o.name) !== nm || Math.abs(num(ol.price) - price) >= 1) return;
        add("dup-" + ol.id, "متكرر؟ فيه طلب ثاني لنفس العميل («" + (ol.client || o.name) + "») وبنفس السعر (" + f(price) + "): " + (o.pseudo ? "من المحاسبة" : ltr("#" + refNo(o))) + (ol.date ? " بتاريخ " + ol.date : "") + ".", ol.id + "|" + price, { dup: o.id }); });
      var bk = d.bookId && X.books().filter(function (x) { return x.id === d.bookId; })[0];
      if (bk && (bk.mk || []).length) { var set = 0, paid = 0; bk.mk.forEach(function (m) { var p = (bk.pay || {})[m] || {}; set += num(p.amount); if (p.paid) paid += num(p.amount); });
        var DN = mkDone(d, bk), BG = DN != null ? null : budgetOf(d, bk);
        if (BG != null) { if (Math.abs(BG - mk) >= 1) add("mkset", "ميزانية المسوقين في اللوحة (" + f(BG) + ") والحسابات تقول (" + f(mk) + ").", "b" + Math.round(BG) + "|" + mk, { box: "camp", to: BG }); }
        else if (set && Math.abs(set - mk) >= 1) add("mkset", "مبالغ المسوقين في اللوحة (" + f(set) + ") والحسابات تقول (" + f(mk) + ").", Math.round(set) + "|" + mk, { box: "camp", to: set });
        if (dl.costsPaid && set > paid) add("mkpaid", "معلّم «دفعت للمسوقين» بس في اللوحة باقي لهم " + f(set - paid) + ".", Math.round(set - paid), { box: "camp" }); }
      return out;
    }
    /* التنبيهات اللي ما وافقتِ عليها */
    function checks(d) { var dl = dealOf(d), ok = (dl && dl.ok) || {}; return checksAll(d).filter(function (c) { return ok[c.k] !== c.sig; }); }
    function wrong(d) { return checks(d).length > 0; }
    /* الحملة اللي تنشال من الحسابات مع الحذف النهائي (وإلا ترجع تطلع كطلب جديد). لو طلب ثاني ماسك نفس الحملة (دمج ما كمل) ما تنشال */
    function lone(d) { var x = dealOf(d); return x && !X.all().some(function (r) { var l = !r.pseudo && r.id !== d.id && !r.deleted && dealOf(r); return l && l.id === x.id; }) ? x : null; }
    /* كتاب الطلب انحذف من لوحة المسوقين */
    function bookGone(d) { return X.hasBooks() && !d.pseudo && !!d.bookId && !X.books().some(function (b) { return b.id === d.bookId; }); }
    return { dealOf: dealOf, held: held, accOf: accOf, uniqIds: uniqIds, derivedLinks: derivedLinks, invLinks: invLinks, ownInv: ownInv, invOf: invOf, invSums: invSums, ownDeal: ownDeal, invDeals: invDeals, gotOf: gotOf, paidUp: paidUp, paidNow: paidNow, budgetOf: budgetOf, mkDone: mkDone, mkSum: mkSum, payBook: payBook,
      checksAll: checksAll, checks: checks, wrong: wrong, lone: lone, bookGone: bookGone };
  }
  function sureGone(deal) { return "اضغطي «حذف نهائي» مرة ثانية. ما يرجع بعدها أبد" + (deal ? "، وحملته (" + fmtN(deal.price) + " ر.س) تنشال من الحسابات بعد" : "") + "."; }

  /* ---------- الحفظ ----------
     F = دوال فايرستور. كل تغيير مرحلة ينكتب في الطلب وفي نسخة التتبّع (اللي يشوفها العميل برقم طلبه) مع بعض */
  function io(F, db) {
    var ref = function (id) { return F.doc(db, "requests", id); }, trk = function (id) { return F.doc(db, "track", refNo({ id: id })); };
    /* نسخة من كتاب في لوحة المسوقين نعدّل عليها داخل نفس العملية */
    async function bookOf(tx, id) { var r = F.doc(db, "books", id), s = await tx.get(r), x = s.exists() ? s.data() : null; return x && { ref: r, mk: x.mk || [], pay: JSON.parse(JSON.stringify(x.pay || {})) }; }
    var X = {
      set: function (id, data, st) {
        var b = F.writeBatch(db), t = F.serverTimestamp();
        b.update(ref(id), Object.assign({}, data, { handledAt: t }, st ? { trk: st } : {}));
        if (st) b.set(trk(id), Object.assign({ stage: st, updatedAt: t }, "lastPay" in data ? { last: data.lastPay } : {}), { merge: true });
        return b.commit();
      },
      /* الحسابات محفوظة في calc/main مع رقم نسخة (rev) مثل الحاسبة: نعدّل الحملة ونرفع الرقم، فالحاسبة المفتوحة تعرف إن فيه نسخة أحدث.
         book = كتاب الحملة لو نبي نعلّم مسوقينه معها: fn(st, mark) وmark(deal, on) ترجّع كم مسوق تغيّر. ينحفظون مع بعض، يا كلهم يا ولا واحد */
      calc: function (fn, book) {
        return F.runTransaction(db, async function (tx) {
          var r = F.doc(db, "calc", "main"), s = await tx.get(r), B = book ? await bookOf(tx, book) : null, n = 0;
          if (!s.exists() || !s.data().json) throw new Error("الحاسبة ما انحفظت بعد. افتحيها مرة وحدة.");
          var st = JSON.parse(s.data().json), out = fn(st, function (deal, on) { var k = B ? payMark(B, deal, on).length : 0; n += k; return k; });
          tx.set(r, { json: JSON.stringify(st), rev: (s.data().rev || 0) + 1, at: F.serverTimestamp() });
          if (n) tx.update(B.ref, { pay: B.pay });
          return out;
        });
      },
      /* التعليم في اللوحة لحاله (الحاسبة تحفظ حساباتها بنفسها). يرجّع كم مسوق تغيّر */
      mkPaid: function (book, deal, on) {
        return F.runTransaction(db, async function (tx) { var B = await bookOf(tx, book), n = B ? payMark(B, deal, on).length : 0; if (n) tx.update(B.ref, { pay: B.pay }); return n; });
      },
      /* اتفاقيات الطلب تتعلّم «وافق العميل» لما يوافق */
      agr: async function (reqId) {
        var s = await F.getDocs(F.query(F.collection(db, "agreements"), F.where("reqId", "==", reqId)));
        var todo = s.docs.filter(function (d) { return !d.data().approved; }); if (!todo.length) return 0;
        var b = F.writeBatch(db); todo.forEach(function (d) { b.update(d.ref, { approved: true, approvedAt: F.serverTimestamp() }); }); await b.commit(); return todo.length;
      },
      /* الكتب اللي انحذف طلبها نهائيًا: ما نسوي لها طلب ثاني. تنحفظ في settings/adoptSkip (خريطة الكتب بس) */
      skipAdd: function (bookId) { var o = {}; o[bookId] = true; return F.setDoc(F.doc(db, "settings", "adoptSkip"), { books: o }, { merge: true }); },
      remove: async function (id) { await F.deleteDoc(ref(id)); await F.deleteDoc(trk(id)).catch(function () { }); },
      move: function (d, to, more) { return X.set(d.id, Object.assign(change(d, to, F.serverTimestamp(), F.deleteField()), more || {}), real(to)); },
      /* العميل وافق: الحسابات، وبعدها الطلب واتفاقيته. يرجع كم اتفاقية تعلّمت */
      yes: function (d, gone) {
        return X.calc(function (st) { return upsertDeal(st, d); }).then(function (id) { return X.set(d.id, yes(d, id, F.serverTimestamp(), F.deleteField(), gone), "prep"); })
          .then(function () { return X.agr(d.id).catch(function () { return 0; }); });
      },
      no: function (d) { return X.set(d.id, no(d.answerNote, F.serverTimestamp()), "refused"); },
      trash: function (d) { return F.updateDoc(ref(d.id), { deleted: true, deletedAt: F.serverTimestamp() }); },
      hold: function (d) { return F.updateDoc(ref(d.id), { hold: true }); },
      back: function (d) { return F.updateDoc(ref(d.id), d.deleted ? { deleted: F.deleteField(), deletedAt: F.deleteField() } : { hold: F.deleteField() }); },
      /* حذف نهائي: حملته تنشال من الحسابات (deal)، وكتابه ما ينسوى له طلب ثاني، وبعدها الطلب */
      purge: async function (d, deal) {
        if (deal) await X.calc(function (st) { st.deals = (st.deals || []).filter(function (x) { return x.id !== deal.id; }); });
        if (d.bookId) await X.skipAdd(d.bookId); return X.remove(d.id);
      }
    };
    return X;
  }

  return { NAME: NAME, num: num, fmtN: fmtN, ltr: ltr, refNo: refNo, rawStage: rawStage, stageOf: stageOf, stLabel: stLabel, steps: steps, tone: tone, hasMk: hasMk, noMk: noMk, offDash: offDash, toDash: toDash, legacy: legacy, tabs: tabs, inTab: inTab, HOLD: HOLD, HELD: HELD, NOHOLD: NOHOLD, canHold: canHold, onHold: onHold, payMark: payMark,
    YES: YES, untype: untype, clipsNeed: clipsNeed, short: short, shortT: shortT, shortBox: shortBox, shortWhy: shortWhy, shortLine: shortLine, btns: btns, waits: waits, ask: ask, said: said, real: real, change: change, yes: yes, no: no, upsertDeal: upsertDeal, MSG: MSG, hello: hello, quoteMsg: quoteMsg, offerBox: offerBox, autoLine: autoLine, svcOption: svcOption, invSums: invSums, invState: invState, money: money, sureGone: sureGone, io: io };
})();
