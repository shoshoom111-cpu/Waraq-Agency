/* مراحل الطلبات وفحص أرقامها: ملف واحد لصفحة الطلبات ولوحة المسوقين ولوحة الوكالة.
   الطلب له نفس المرحلة ونفس الأزرار في الثلاث، وأي تغيير من وحدة ينكتب بنفس الطريقة فيبان في الباقي على طول.
   (لوحة المسوقين تعرض بس اللي فيها مسوقين وتحدد سعرها: mkReq في admin.js)
   نسختين متطابقات: marketers-site/js/stages.js و الوكالة/js/stages.js (ومعهم clean.js). أي تعديل هنا ينحط هناك بعد */
window.ORD = (function () {
  "use strict";
  var NAME = { new: "جديد", pricing: "بالتسعير", firstpay: "انتظار الدفعة المقدمة", prep: "قيد التجهيز", lastpay: "انتظار الدفعة الأخيرة", done: "مكتمل", rejected: "مرفوض", refused: "العميل اعتذر" };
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
     عشان نسخة التتبّع (اللي يشوفها العميل) تظل تمشي على «قيد التجهيز». rawStage = المرحلة اللي في البيانات، وstageOf = المرحلة اللي تبان */
  function rawStage(d) { return d.stage || (d.state === "rejected" ? "rejected" : d.state === "approved" ? "prep" : d.agencyOk ? "pricing" : "new"); }
  function stageOf(d) { var s = rawStage(d); return s === "prep" && d.lastPay === true ? "lastpay" : s; }
  function stLabel(d) { var s = stageOf(d); return s === "pricing" && d.quote && d.quote.price && !d.answer ? "بانتظار رد العميل" : NAME[s] || s; }
  /* خطوات الطلب السبع مع حالتها (done خلصت، cur وصلناها، stop توقّف عندها). التاريخ يطلع بس على خطوة وصلناها:
     الطلب اللي رجع للتسعير باقي فيه تاريخ التجهيز القديم، وما ينعرض لين يوصل للتجهيز من جديد.
     «الدفعة المقدمة» ما تتعلّم ✓ إلا وهي مسجّلة (miss = تعدّاها وما انسجّلت)، وما تطلع لو عرضه ما فيه دفعة مقدمة أو ماله سعر عندنا.
     deal = حملته في الحسابات: null ما له حملة، undefined الحسابات ما تحمّلت بعد */
  function steps(d, deal) {
    var st = stageOf(d), t = d.times || {}, at = { new: 1, pricing: 2, firstpay: 3, prep: 4, lastpay: 5, done: 7, rejected: 1, refused: 2 }[st], stop = st === "rejected" || st === "refused" ? at : -1, here = st === "prep" || st === "lastpay";
    var past = here || st === "done", f = first(d, deal), dep = (d.quote || {}).deposit, none = st !== "firstpay" && (f.price > 0 ? dep != null && dep !== "" && !f.need : past);
    return [["استلمنا الطلب", d.createdAt], ["قبلناه", t.accepted], ["السعر وموافقة العميل", t.answered], ["الدفعة المقدمة"], ["التجهيز", t.prep], ["انتظار الدفعة الأخيرة", t.lastpay], ["اكتمل", t.done]].map(function (x, i) {
      var miss = i === 3 && past && !f.ok;
      return { l: i === stop ? (st === "rejected" ? "رفضناه" : "العميل اعتذر") : x[0], c: i === stop ? "stop" : miss ? "miss" : i < at ? "done" : i === at ? "cur" : "", t: (i < at || (i === at && here)) && x[1] || null, n: miss && deal !== undefined ? "ما انسجّلت" : "" };
    }).filter(function (x, i) { return i !== 3 || !none; });
  }
  /* لون المرحلة: good أخضر، bad أحمر، wait ينتظرك، plain عادي */
  function tone(d) { var s = stageOf(d); return s === "done" ? "good" : s === "rejected" || s === "refused" ? "bad" : s === "new" || s === "firstpay" || s === "lastpay" ? "wait" : "plain"; }
  /* الطلب يخص لوحة المسوقين: خدمة معلّمة، أو تسعيرته فيها مقاطع مسوّقين */
  function hasMk(q) { return !!q && (num(q.mk) > 0 || Object.keys(q.mq || {}).some(function (k) { return num(q.mq[k]) > 0; })); }
  function toDash(d) { return d.dash === true || hasMk(d.quote); }
  function legacy(st) { return st === "new" ? "new" : st === "rejected" || st === "refused" ? "rejected" : "approved"; }

  /* ---------- الدفعة المقدمة ----------
     «العميل وافق» تضيف الطلب للحسابات، والتجهيز (والكتاب والمسوقين) يبدأ أول ما تنسجّل الدفعة المقدمة: من زرها في الطلب، أو من الحسابات أو الفاتورة ويبدأ لحاله.
     الحساب نفسه في js/clean.js (firstPay) لأن الحاسبة تستخدمه بعد */
  function first(d, deal) { return window.firstPay(d.quote, deal); }
  /* وين يروح الطلب لما يوافق العميل: للتجهيز على طول لو دفعته مسجّلة أو ما فيه دفعة مقدمة */
  function goes(d, deal) { return window.firstPay(d.quote, { price: d.quote && d.quote.price, got: deal && deal.got }).ok ? "prep" : "firstpay"; }
  function yesLabel(d, deal) { return "العميل وافق ← " + (goes(d, deal) === "prep" ? "التجهيز" : "الدفعة المقدمة"); }
  /* اللي تكتبينه في خانة الدفعة أو السبب يبقى لو انرسمت الصفحة من جديد قبل ما تضغطين (وصل طلب مثلًا) */
  var TYPED = {};
  document.addEventListener("input", function (e) { if (/^(fp|sh)-/.test(e.target.id || "")) TYPED[e.target.id] = e.target.value; });
  function untype(id) { delete TYPED["fp-" + id]; delete TYPED["sh-" + id]; }
  /* صندوق الدفعة: نفسه في الصفحات الثلاث. B(act, label, cls) = الزر بشكل الصفحة، وخانة المبلغ fp-رقم الطلب */
  function payBox(d, deal, B) {
    if (d.deleted || d.pseudo || stageOf(d) !== "firstpay") return "";
    var f = first(d, deal), id = esc(d.id), k = "fp-" + d.id;
    return '<div class="askbox"><label for="fp-' + id + '">' + (f.need ? "الدفعة المقدمة " + f.pct + "% = " + fmtN(f.need) + " ر.س" : "الدفعة المقدمة") + '</label><div class="askrow"><input type="text" inputmode="decimal" autocomplete="off" id="fp-' + id + '" value="' + esc(k in TYPED ? TYPED[k] : f.need || "") + '" aria-label="المبلغ اللي وصل من العميل"><span>ر.س</span>' +
      B("pay", "وصلت ← ابدئي التجهيز", "primary") + '</div><small>' + (f.got > 0 ? "المسجّل الحين " + fmtN(f.got) + " ر.س، فاكتبي مجموع اللي وصل. " : "") + 'التجهيز ما يبدأ قبل ما تنسجّل.</small></div>';
  }
  /* الكلام قبل التسجيل (الضغطة الأولى). فاضي = ما انكتب مبلغ */
  function payAsk(d, deal, got) {
    var f = first(d, deal); if (!(got > 0)) return "";
    return f.need && got < f.need - 0.99 ? "أقل من الدفعة المقدمة (" + fmtN(f.need) + " ر.س). اضغطي مرة ثانية لو تبين تبدئين بـ" + fmtN(got) + " ر.س."
      : f.price > 0 && got > f.price ? "أكثر من سعر الحملة (" + fmtN(f.price) + " ر.س). اضغطي مرة ثانية لو المبلغ صح."
      : "اضغطي مرة ثانية: تسجّلين إن العميل دفع " + fmtN(got) + " ر.س، ويبدأ التجهيز.";
  }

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

  /* ---------- المراحل العشر فوق القائمة ----------
     «الكل» = الطلبات الشغالة. المكتملة تروح «الأرشيف»، والمحذوفة تروح «المحذوفات» (ومنها ترجع أو تنحذف نهائيًا).
     آخر ثنتين تطلع لو فيه طلبات فيها. wrong(d) = فيه أرقام غلط؟ */
  var TABS = [["all", "الكل"], ["new", "جديد"], ["pricing", "بالتسعير"], ["firstpay", "انتظار الدفعة المقدمة"], ["prep", "قيد التجهيز"], ["lastpay", "انتظار الدفعة الأخيرة"], ["closed", "مقفل"], ["done", "الأرشيف"], ["trash", "المحذوفات"], ["warn", "⚠ أرقام غلط"]];
  function inTab(d, k, wrong) {
    if (k === "trash") return !!d.deleted; if (d.deleted) return false; var s = stageOf(d);
    return k === "all" ? s !== "done" : k === "warn" ? wrong(d) : k === "closed" ? s === "rejected" || s === "refused" : s === k;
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
    firstpay: [["pricing", "رجّعيه للتسعير", ""], ["refused", "العميل اعتذر", "danger"]],
    prep: [["lastpay", "انتظار الدفعة الأخيرة", "primary"], ["done", "اكتمل الطلب", ""], ["pricing", "رجّعيه للتسعير", ""]],
    lastpay: [["done", "اكتمل الطلب", "primary"], ["prep", "رجّعيه للتجهيز", ""]],
    done: [["lastpay", "رجّعيه لانتظار الدفعة الأخيرة", ""], ["prep", "رجّعيه للتجهيز", ""]],
    rejected: [["new", "رجّعيه جديد", ""]],
    refused: [["pricing", "افتحيه للتسعير من جديد", ""]]
  };
  /* قيد التجهيز وما وصلت دفعته المقدمة (طلب بدا قبل هالخطوة، أو انسجّلت بالغلط وشلتيها): يقدر يرجع ينتظرها */
  function btns(d, deal) { var s = stageOf(d); return d.deleted ? [] : (BTN[s] || []).concat(s === "prep" && deal && !first(d, deal).ok ? [["firstpay", "رجّعيه لانتظار الدفعة المقدمة", ""]] : []); }
  /* تسعّر وينتظر رد العميل */
  function waits(d) { return !d.deleted && stageOf(d) === "pricing" && !!d.quote && num(d.quote.price) > 0; }
  /* الكلام اللي يطلع قبل ما يتغيّر (الضغطة الأولى)، وبعد ما يتغيّر */
  function ask(d, to, deal) {
    var from = stageOf(d);
    return { pricing: from === "new" ? "اضغطي مرة ثانية: تقبلين الطلب وينتقل للتسعير." : "اضغطي مرة ثانية: الطلب يرجع للتسعير ويتمسح رد العميل.", rejected: "اضغطي مرة ثانية: ترفضين الطلب.",
      done: toDash(d) && !d.bookId ? "انتبهي: الكتاب ما انضاف للوحة المسوقين. اضغطي مرة ثانية لو تبين تكمّلين." : "اضغطي مرة ثانية: الطلب اكتمل.", lastpay: "اضغطي مرة ثانية: الطلب ينتظر الدفعة الأخيرة من العميل.",
      prep: "اضغطي مرة ثانية: الطلب يرجع للتجهيز.", new: "اضغطي مرة ثانية: الطلب يرجع جديد.", firstpay: "اضغطي مرة ثانية: الطلب يرجع ينتظر الدفعة المقدمة.",
      yes: goes(d, deal) === "prep" ? "اضغطي مرة ثانية: العميل وافق، والطلب ينتقل للتجهيز وينضاف للحسابات." : "اضغطي مرة ثانية: العميل وافق. الطلب ينضاف للحسابات وينتظر الدفعة المقدمة.",
      no: "اضغطي مرة ثانية: العميل اعتذر ويتقفل الطلب.", refused: "اضغطي مرة ثانية: العميل اعتذر ويتقفل الطلب." }[to];
  }
  function said(d, to, where, deal) {
    return { pricing: stageOf(d) === "new" ? "قبلتي الطلب. سعّريه من " + (where || "صفحة الطلبات") + "." : "رجع الطلب للتسعير.", rejected: "انرفض الطلب.", done: "اكتمل الطلب 🎉", lastpay: "الطلب بانتظار الدفعة الأخيرة.", prep: "رجع للتجهيز.", new: "رجع الطلب جديد.", firstpay: "الطلب بانتظار الدفعة المقدمة.", pay: "انسجّلت الدفعة وبدأ التجهيز.",
      yes: goes(d, deal) === "prep" ? "العميل وافق. الطلب صار «قيد التجهيز» وانضاف للحسابات." : "العميل وافق، وانضاف للحسابات. التجهيز يبدأ أول ما تسجّلين الدفعة المقدمة.", no: "تقفل الطلب: العميل اعتذر.", refused: "تقفل الطلب: العميل اعتذر." }[to] || "انحفظ.";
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
    if (d.doneShort) u.doneShort = del; /* سبب القفل: يروح لو رجع الطلب، ومع القفل الجديد ينكتب من جديد */
    if (to === "refused") return Object.assign(u, no(d.answerNote, ts)); /* وافق وبعدها اعتذر قبل ما يدفع */
    if (to === "firstpay" && tm.prep) u["times.prep"] = del;
    if (to === "pricing" && from === "new") u["times.accepted"] = ts;
    if (to === "pricing" && from !== "new") { u.answer = del; u.answerNote = del; u["times.reopened"] = ts; }
    if (to === "rejected") u["times.closed"] = ts;
    if (to === "prep" && (!tm.prep || from === "firstpay")) u["times.prep"] = ts; /* لو رجّعناه من «انتظار الدفعة» أو «اكتمل» يبقى تاريخ بداية التجهيز القديم */
    if (to === "done") u["times.done"] = ts;
    if (to === "new") { u["times.reopened"] = ts; u["times.closed"] = del; }
    return u;
  }
  /* العميل وافق: مربوط بحملته في الحسابات، وللتجهيز أو ينتظر الدفعة المقدمة (to من goes). gone = كتابه القديم انحذف من لوحة المسوقين، فينضاف من جديد */
  function yes(d, dealId, ts, del, gone, to) {
    var u = { dealId: dealId, answer: "yes", stage: to, state: "approved", dash: toDash(d), "times.answered": ts };
    if (to === "prep") u["times.prep"] = ts; else if ((d.times || {}).prep) u["times.prep"] = del;
    if (d.lastPay) u.lastPay = del; if (gone) { u.bookId = del; u.prepDone = del; } return u;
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

  /* ---------- رسالة العميل بالواتساب ----------
     زر «واتساب» في الطلب يفتح رسالة جاهزة تناسب مرحلته، ونفسها في صفحة الطلبات ولوحة المسوقين ولوحة الوكالة.
     tpl = النصوص المحفوظة من إعدادات لوحة الوكالة («رسائل الواتساب»)، واللي ما انحفظ ياخذ النص اللي هنا. الطلب المقفل (رفض أو اعتذار): تحية بس وتكمّلين بكلامك.
     السطر اللي فيه كلمة ما لها شي في الطلب (مثل {الرابط} لطلب ما له صفحة تتبّع) ما يطلع، إلا الاسم: تبقى التحية بدونه */
  var AGENCY = "وكالة رحلة ورق", TRACK = "https://waraq-agency.com/track.html?track=", HI = "السلام عليكم أ. {الاسم}،", MSG = {
    customer: HI + "\nوصلنا طلبك في {الوكالة}، ونراجعه ونتواصل معك قريب.\nرقم طلبك {الرقم}، وتتابعه من هنا: {الرابط}",
    pricing: HI + "\nراجعنا طلبك، ونجهّز لك عرض السعر ونرسله لك هنا.",
    offer: HI + "\nوصلك عرض السعر؟ إذا ناسبك عطنا خبر ونبدأ، ولو عندك ملاحظة قلها لنا.",
    firstpay: HI + "\nسعدنا بموافقتك. نبدأ تجهيز حملتك أول ما توصلنا الدفعة المقدمة.\nالدفعة المقدمة: {المقدمة} ر.س\nإذا حوّلتها أرسل لنا الإيصال هنا.",
    prep: HI + "\nبدأنا نجهّز حملتك، ولو احتجنا منك شي نتواصل معك.\nتتابع طلبك من هنا: {الرابط}",
    lastpay: HI + "\nخلصنا تجهيز حملتك، وباقي الدفعة الأخيرة. إذا حوّلتها أرسل لنا الإيصال هنا.",
    done: HI + "\nاكتمل طلبك، وشكرًا لثقتك في {الوكالة}. يسعدنا نسمع رأيك."
  };
  function hello(d, tpl) {
    var s = stageOf(d), k = s === "new" ? "customer" : waits(d) ? "offer" : s, no = refNo(d), on = !!d.trk && /^[A-Z0-9]{6}$/.test(no), seen = {}, name = String(d.name || "").trim();
    var v = { "الاسم": name, "الكتاب": d.book, "الوكالة": AGENCY, "الرقم": on ? no : "", "الرابط": on ? TRACK + no : "", "المقدمة": first(d).need ? fmtN(first(d).need) : "",
      "الخدمات": [].concat(d.picks || [], (d.services || []).map(function (x) { return x && x.s; })).filter(function (x) { var n = nm(x); return n && !seen[n] && (seen[n] = 1); }).join("، ") };
    var t = String((tpl && tpl[k]) || MSG[k] || HI);
    if (!name || /دار/.test(d.who || "")) t = t.replace(/أ\.\s*(?=\{الاسم\})/g, ""); /* «أ.» لشخص، مو لدار نشر */
    return t.split("\n").map(function (l) {
      var gone = false; l = l.replace(/\{([^{}]+)\}/g, function (m, w) { if (!(w in v)) return m; var x = String(v[w] || "").trim(); if (!x && w !== "الاسم") gone = true; return x; });
      return gone ? null : l.replace(/ +(?=،)/g, "").trim();
    }).filter(function (l) { return l !== null; }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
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
    function ownInv(v, d, dl) { return (!d.pseudo && v.reqId === d.id) || (!!dl && v.dealId === dl.id); }
    function invOf(d, dl) { return X.inv().filter(function (v) { var L = invLinks(v); return (!d.pseudo && L.rq.indexOf(d.id) > -1) || (dl && L.dr.indexOf(dl.id) > -1); }); }
    function invSums(v) { var sub = (v.items || []).reduce(function (a, it) { return a + num(it.q) * num(it.u); }, 0), due = Math.max(0, sub - num(v.discount)); var paid = v.status === "مدفوعة" ? due : v.status === "غير مدفوعة" ? 0 : Math.min(due, num(v.paid)); return { due: due, paid: paid, left: Math.max(0, due - paid) }; }
    /* العميل دفع got: فواتير الطلب الأصلية اللي يتغيّر المدفوع فيها، ووش ينكتب */
    function invPay(d, dl, got) { return invOf(d, dl).filter(function (v) { return ownInv(v, d, dl); }).map(function (v) { var s = invSums(v); return Math.abs(s.paid - Math.min(got, s.due)) < 1 ? null : { id: v.id, up: { paid: got, status: got >= s.due && s.due > 0 ? "مدفوعة" : got > 0 ? "دفعة مقدمة" : "غير مدفوعة" } }; }).filter(Boolean); }
    /* ميزانية المسوقين مثل ما تبينها لوحة المسوقين: لو انعدلت في اللوحة (plan) تمشي، وإلا من العرض اللي وافق عليه العميل */
    function budgetOf(d, bk) { var pl = (bk && bk.plan) || {}; if (typeof pl.mk === "number") return pl.mk; var q = !d.pseudo && d.quote; return q && num(q.mk) > 0 ? Math.round(num(q.mk)) : null; }
    /* مبلغ المسوقين الصح للحملة: لما يخلص توزيعهم في اللوحة = مجموع المكتوب لهم (mkGo في clean.js)، وقبلها الميزانية. كتاب عليه حملتين في الحسابات: مجموعه مو لوحدة منهم */
    function mkDone(d, bk) { var x = window.mkDist(bk, !d.pseudo && d.quote);
      return window.mkGo(dealOf(d) || {}, x) && !X.all().some(function (o) { return o.id !== d.id && o.bookId === bk.id && dealOf(o); }) ? x.sum : null; }
    /* مبالغ المسوقين في لوحة المسوقين لكتاب الطلب: المجموع واللي انحوّل */
    function mkSum(d) { var bk = d.bookId && X.books().filter(function (x) { return x.id === d.bookId; })[0]; if (!bk || !(bk.mk || []).length) return null;
      var set = 0, paid = 0; bk.mk.forEach(function (m) { var p = (bk.pay || {})[m] || {}; set += num(p.amount); if (p.paid) paid += num(p.amount); }); return { bk: bk, set: Math.round(set * 100) / 100, paid: paid }; }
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
      invOf(d, dl).forEach(function (v) { if (!ownInv(v, d, dl)) return; /* الفاتورة المرتبطة مو أصلية للطلب (مدموجة أو ربط يدوي): مبلغها مو مبلغ هالطلب، فما نقارنه */ var sm = invSums(v), no = v.no || "بدون رقم";
        if (Math.abs(sm.due - price) >= 1) add("invd-" + v.id, "الفاتورة " + no + " مبلغها (" + f(sm.due) + ") والسعر (" + f(price) + ").", Math.round(sm.due) + "|" + price, { inv: v.id });
        if (Math.abs(sm.paid - Math.min(got, sm.due)) >= 1) add("invp-" + v.id, "الفاتورة " + no + " تقول العميل دفع (" + f(sm.paid) + ") والحسابات تقول (" + f(got) + ").", Math.round(sm.paid) + "|" + got, { inv: v.id }); });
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
    return { dealOf: dealOf, held: held, accOf: accOf, uniqIds: uniqIds, derivedLinks: derivedLinks, invLinks: invLinks, ownInv: ownInv, invOf: invOf, invSums: invSums, invPay: invPay, budgetOf: budgetOf, mkDone: mkDone, mkSum: mkSum,
      checksAll: checksAll, checks: checks, wrong: wrong, lone: lone, bookGone: bookGone };
  }
  function sureGone(deal) { return "اضغطي «حذف نهائي» مرة ثانية. ما يرجع بعدها أبد" + (deal ? "، وحملته (" + fmtN(deal.price) + " ر.س) تنشال من الحسابات بعد" : "") + "."; }

  /* ---------- الحفظ ----------
     F = دوال فايرستور. كل تغيير مرحلة ينكتب في الطلب وفي نسخة التتبّع (اللي يشوفها العميل برقم طلبه) مع بعض */
  function io(F, db) {
    var GOING = {}, dealIn = function (st, d) { return (st.deals || []).filter(function (x) { return x.reqId === d.id || (d.dealId && x.id === d.dealId); })[0]; };
    var ref = function (id) { return F.doc(db, "requests", id); }, trk = function (id) { return F.doc(db, "track", refNo({ id: id })); };
    var X = {
      set: function (id, data, st) {
        var b = F.writeBatch(db), t = F.serverTimestamp();
        b.update(ref(id), Object.assign({}, data, { handledAt: t }, st ? { trk: st } : {}));
        if (st) b.set(trk(id), { stage: st, updatedAt: t }, { merge: true });
        return b.commit();
      },
      /* الحسابات محفوظة في calc/main مع رقم نسخة (rev) مثل الحاسبة: نعدّل الحملة ونرفع الرقم، فالحاسبة المفتوحة تعرف إن فيه نسخة أحدث */
      calc: function (fn) {
        return F.runTransaction(db, async function (tx) {
          var r = F.doc(db, "calc", "main"), s = await tx.get(r);
          if (!s.exists() || !s.data().json) throw new Error("الحاسبة ما انحفظت بعد. افتحيها مرة وحدة.");
          var st = JSON.parse(s.data().json), out = fn(st);
          tx.set(r, { json: JSON.stringify(st), rev: (s.data().rev || 0) + 1, at: F.serverTimestamp() });
          return out;
        });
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
      /* العميل وافق: الحسابات، وبعدها الطلب واتفاقيته. يرجع وين راح (prep أو firstpay) وكم اتفاقية تعلّمت */
      yes: function (d, gone) {
        var to = "firstpay";
        return X.calc(function (st) { var id = upsertDeal(st, d); return { id: id, got: num((st.deals.filter(function (x) { return x.id === id; })[0] || {}).got) }; })
          .then(function (x) { to = goes(d, x); return X.set(d.id, yes(d, x.id, F.serverTimestamp(), F.deleteField(), gone, to), to); })
          .then(function () { return X.agr(d.id).catch(function () { return 0; }); }).then(function (n) { return { to: to, agr: n }; });
      },
      /* وصلت الدفعة المقدمة: تنكتب في الحسابات (لو حملته مو فيها تنضاف) وفي فاتورة الطلب (invs من invPay)، ويبدأ التجهيز */
      pay: function (d, got, invs) {
        return X.calc(function (st) { var x = dealIn(st, d), id = x ? x.id : upsertDeal(st, d); x = x || st.deals.filter(function (y) { return y.id === id; })[0]; x.got = got; return id; })
          .then(function (id) { return Promise.all((invs || []).map(function (v) { return F.updateDoc(F.doc(db, "invoices", v.id), v.up).catch(function () { }); })).then(function () { return X.move(d, "prep", d.dealId === id ? null : { dealId: id }); }); });
      },
      /* الدفعة انسجّلت من مكان ثاني (الحسابات أو الفاتورة): الطلبات اللي تنتظرها تبدأ لحالها. يرجع اللي بدت */
      begin: function (list, dealOf) {
        var go = list.filter(function (d) { if (d.deleted || d.pseudo || GOING[d.id] || stageOf(d) !== "firstpay") return false; var x = dealOf(d); return !!x && first(d, x).ok; }), ok = [];
        go.forEach(function (d) { GOING[d.id] = 1; });
        /* ما انحفظ؟ نجرّب مرة ثانية بعد دقيقة، مو كل لحظة */
        return Promise.all(go.map(function (d) { return X.move(d, "prep").then(function () { ok.push(d); delete GOING[d.id]; }, function () { setTimeout(function () { delete GOING[d.id]; }, 60000); }); })).then(function () { return ok; });
      },
      no: function (d) { return X.set(d.id, no(d.answerNote, F.serverTimestamp()), "refused"); },
      trash: function (d) { return F.updateDoc(ref(d.id), { deleted: true, deletedAt: F.serverTimestamp() }); },
      back: function (d) { return F.updateDoc(ref(d.id), { deleted: F.deleteField(), deletedAt: F.deleteField() }); },
      /* حذف نهائي: حملته تنشال من الحسابات (deal)، وكتابه ما ينسوى له طلب ثاني، وبعدها الطلب */
      purge: async function (d, deal) {
        if (deal) await X.calc(function (st) { st.deals = (st.deals || []).filter(function (x) { return x.id !== deal.id; }); });
        if (d.bookId) await X.skipAdd(d.bookId); return X.remove(d.id);
      }
    };
    return X;
  }

  return { NAME: NAME, num: num, fmtN: fmtN, ltr: ltr, refNo: refNo, rawStage: rawStage, stageOf: stageOf, stLabel: stLabel, steps: steps, tone: tone, hasMk: hasMk, toDash: toDash, legacy: legacy, tabs: tabs, inTab: inTab,
    first: first, goes: goes, yesLabel: yesLabel, payBox: payBox, payAsk: payAsk, untype: untype, clipsNeed: clipsNeed, short: short, shortT: shortT, shortBox: shortBox, shortWhy: shortWhy, shortLine: shortLine, btns: btns, waits: waits, ask: ask, said: said, real: real, change: change, yes: yes, no: no, upsertDeal: upsertDeal, MSG: MSG, hello: hello, svcOption: svcOption, money: money, sureGone: sureGone, io: io };
})();
