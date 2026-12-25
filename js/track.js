/* «تتبّع طلبك» أعلى الصفحة الأساسية: العميل يكتب رقم طلبه ويشوف حالته وخدماته.
   - الحالة تجي من track/رقم الطلب (نسخة صغيرة بدون اسم أو جوال، تحدّثها لوحة الوكالة والحاسبة).
   - الجهاز يتذكر الطلبات اللي انرسلت منه (waraq-my-orders) وتطلع تحت المربع، يضغط عليها بدل ما يكتب الرقم. */
(function () {
  "use strict";
  var FB = (window.WARAQ || {}).firebase || {};
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var STAGE = {
    "new": ["وصلنا طلبك", "نراجعه ونتواصل معك قريب."],
    pricing: ["نجهّز لك عرض السعر", "نتواصل معك على الواتساب بعرض واضح."],
    prep: ["طلبك قيد التجهيز", "وافقت على العرض، ونجهّز الحملة الحين."],
    lastpay: ["بانتظار الدفعة الأخيرة", "خلصنا تجهيز طلبك، وباقي الدفعة الأخيرة."],
    done: ["اكتمل طلبك", "شكرًا لثقتك."],
    rejected: ["ما قدرنا نخدمك في هالطلب", "تقدر تتواصل معنا لو عندك سؤال."],
    refused: ["انقفل الطلب", "ما تم الاتفاق على العرض. تقدر ترسل طلب جديد أي وقت."]
  };
  var ORDER = ["new", "pricing", "prep", "done"];
  function mine() { try { var l = JSON.parse(localStorage.getItem("waraq-my-orders") || "[]"); return Array.isArray(l) ? l.filter(function (x) { return x && /^[A-Z0-9]{6}$/.test(x.no); }) : []; } catch (e) { return []; } }
  function clean(v) { return String(v || "").toUpperCase().replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[^A-Z0-9]/g, "").slice(0, 6); }
  function val(f) { if (!f) return null; if ("stringValue" in f) return f.stringValue; if ("timestampValue" in f) return f.timestampValue; if (f.arrayValue) return (f.arrayValue.values || []).map(val); return null; }
  function fmt(ts) { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(new Date(ts)); } catch (e) { return ""; } }

  function lookup(code) {
    var out = $("trk-out"); code = clean(code);
    if (code.length !== 6) { out.innerHTML = '<p class="trk-err">رقم الطلب ٦ حروف وأرقام، تلقاه في رسالة «وصلنا طلبك».</p>'; return; }
    out.innerHTML = '<p class="trk-wait">جارٍ البحث…</p>';
    var url = "https://firestore.googleapis.com/v1/projects/" + FB.projectId + "/databases/(default)/documents/track/" + code + "?key=" + encodeURIComponent(FB.apiKey);
    (window.WaraqAC ? WaraqAC.headers({}) : Promise.resolve({})).then(function (h) { return fetch(url, { cache: "no-store", headers: h }); })
      .then(function (r) { if (r.status === 404) return null; if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.fields) { out.innerHTML = '<p class="trk-err">ما لقينا طلب بالرقم <b dir="ltr">' + esc(code) + '</b>. تأكد من الرقم، أو راسلنا على الواتساب.</p>'; return; }
        var f = d.fields, st = val(f.stage) || "new"; if (st === "firstpay") st = "prep"; /* مرحلة قديمة انشالت */ if (st === "prep" && f.last && f.last.booleanValue) st = "lastpay";
        var s = STAGE[st] || STAGE["new"], sv = (val(f.services) || []).filter(function (x, k, l) { return l.indexOf(x) === k; }), pk = val(f.pkg), at = val(f.at), nt = val(f.note);
        var i = st === "lastpay" ? 2.5 : ORDER.indexOf(st), closed = st === "rejected" || st === "refused";
        out.innerHTML = '<div class="trk-res"><p class="trk-no">طلب <b dir="ltr">#' + esc(code) + '</b>' + (at ? ' · ' + esc(fmt(at)) : '') + '</p>' +
          '<h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p>' +
          (closed ? '' : '<ol class="trk-steps">' + ["وصل", "التسعير", "التجهيز", "اكتمل"].map(function (t, k) { return '<li class="' + (k < i ? "ok" : k === i ? "now" : "") + '">' + t + '</li>'; }).join("") + '</ol>') +
          (pk ? '<p class="trk-k"><span>الحملة</span>' + esc(pk.replace(/\s*\((دار نشر|مكتبة)\)\s*$/, "")) + '</p>' : '') +
          (sv.length ? '<p class="trk-k"><span>الخدمات</span>' + sv.map(esc).join("، ") + '</p>' : '') +
          (nt ? '<p class="trk-note"><span>رسالة من الوكالة</span>' + esc(nt) + '</p>' : '') + '</div>';
      })
      .catch(function () { out.innerHTML = '<p class="trk-err">ما قدرنا نوصل الحين. جرّب بعد شوي.</p>'; });
  }
  function drawMine() {
    var l = mine(), box = $("trk-mine"); if (!box) return;
    box.hidden = !l.length;
    box.innerHTML = l.length ? '<p class="trk-h">طلباتك من هذا الجهاز</p><div class="trk-list">' + l.map(function (x) {
      return '<button type="button" data-no="' + esc(x.no) + '"><b dir="ltr">#' + esc(x.no) + '</b><span>' + esc(x.book ? "«" + x.book + "»" : x.pkg || "") + (x.at ? " · " + esc(fmt(x.at)) : "") + '</span></button>';
    }).join("") + '</div>' : "";
  }
  function build() {
    if ($("trk")) return $("trk");
    var d = document.createElement("dialog"); d.id = "trk"; d.className = "trk"; d.setAttribute("aria-labelledby", "trk-h");
    d.innerHTML = '<div class="trk-in"><div class="trk-top"><h2 id="trk-h">تتبّع طلبك</h2><button type="button" class="trk-x" id="trk-x" aria-label="إغلاق">×</button></div>' +
      '<form id="trk-f" class="trk-f" novalidate><label for="trk-q">رقم الطلب</label><div class="trk-row"><input id="trk-q" dir="ltr" inputmode="text" autocomplete="off" maxlength="8" placeholder="مثل: K7M2QX"><button type="submit" class="btn">ابحث</button></div></form>' +
      '<div id="trk-out" aria-live="polite"></div><div id="trk-mine" hidden></div></div>';
    document.body.appendChild(d);
    $("trk-f").addEventListener("submit", function (e) { e.preventDefault(); lookup($("trk-q").value); });
    $("trk-x").addEventListener("click", function () { d.close(); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); var b = e.target.closest("[data-no]"); if (b) { $("trk-q").value = b.dataset.no; lookup(b.dataset.no); } });
    return d;
  }
  function open() {
    var d = build(); drawMine(); $("trk-out").innerHTML = "";
    var l = mine(); if (l.length === 1) { $("trk-q").value = l[0].no; lookup(l[0].no); }
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
    setTimeout(function () { $("trk-q").focus(); }, 30);
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#trk-open,[data-trk]")) { if ($("trk-page")) { $("trk-q").focus(); return; } open(); } });
  /* صفحة «تتبّع طلبك» (track.html): نفس البحث، بدون نافذة */
  function mount() {
    var host = $("trk-page"); if (!host || host.dataset.on) return; host.dataset.on = "1";
    host.innerHTML = '<form id="trk-f" class="trk-f tbig" novalidate><label for="trk-q" class="vh">رقم الطلب</label><input id="trk-q" dir="ltr" inputmode="text" autocomplete="off" maxlength="8" placeholder="رقم الطلب"><button type="submit" class="btn"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>تتبّع</button></form>' +
      '<div id="trk-out" class="tout" aria-live="polite"></div><div id="trk-mine" hidden></div>';
    $("trk-f").addEventListener("submit", function (e) { e.preventDefault(); lookup($("trk-q").value); });
    host.addEventListener("click", function (e) { var b = e.target.closest("[data-no]"); if (b) { $("trk-q").value = b.dataset.no; lookup(b.dataset.no); } });
    drawMine();
    var q0 = new URLSearchParams(location.search).get("track") || (mine().length === 1 ? mine()[0].no : "");
    if (q0) { $("trk-q").value = clean(q0); lookup(q0); }
  }
  window.WaraqTrack = { mount: mount };
  // رابط مباشر: index.html?track=K7M2QX
  var q = new URLSearchParams(location.search).get("track");
  if (q && !/track\.html$/.test(location.pathname)) location.replace("track.html?track=" + encodeURIComponent(clean(q)));
})();
