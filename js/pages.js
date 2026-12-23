/* نصوص وترتيب صفحات الموقع (منسوخة من النسخة الجديدة waraq-pages-in-motion).
   الخدمات والحملات وأسباب «لماذا ورق» والأسئلة الشائعة والأعمال وخانات الانضمام تجي من المحتوى المحفوظ في الإدارة،
   والباقي (عناوين الصفحات، الواجهة، الرحلة، الدعوة الأخيرة، صفحة من نحن وتواصل معنا) من هنا. */
window.WaraqPages = {
  nav: [
    ["index.html", "الرئيسية", "home"],
    ["services.html", "خدماتنا", "services"],
    ["campaigns.html", "الحملات", "campaigns"],
    ["works.html", "أعمالنا", "works"],
    ["about.html", "من نحن", "about"],
    ["contact.html", "تواصل معنا", "contact"],
    ["track.html", "تتبّع طلبك", "track"]
  ],
  foot: [
    ["services.html", "خدماتنا"], ["campaigns.html", "الحملات"], ["works.html", "أعمالنا"], ["about.html", "من نحن"],
    ["contact.html", "تواصل معنا"], ["track.html", "تتبّع طلبك"], ["join.html", "للمسوقين"], ["privacy.html", "سياسة الخصوصية"]
  ],
  copyright: "وكالة رحلة ورق للدعاية والاعلان - جميع الحقوق محفوظة ©",
  style: { display: "EYEN Ammon", body: "Felfel", scale: "100" },
  announce: { on: false, text: "", link: "" },
  /* قائمة الأقسام: كلمة الزر، واسم كل صفحة ووصفها (D) */
  menu: { button: "الأقسام", home: "الرئيسية", homeD: "بداية الرحلة", services: "خدماتنا", servicesD: "ما نقدّمه لكتابك", campaigns: "الحملات", campaignsD: "حملات جاهزة للانطلاق", works: "أعمالنا", worksD: "مقاطع ولقاءات وتصاميم", about: "من نحن", aboutD: "قصتنا ومنهجنا", contact: "تواصل معنا", contactD: "واتساب وحساباتنا", track: "تتبّع طلبك", trackD: "أين وصل طلبك؟" },
  homeOrder: [{ id: "marquee" }, { id: "works" }, { id: "journey" }, { id: "why" }, { id: "cta" }],
  extra: {},
  blocks: {},
  order: {
    services: [{ id: "stack" }, { id: "why" }, { id: "faq" }, { id: "cta" }],
    campaigns: [{ id: "campaigns" }, { id: "faq" }, { id: "cta" }],
    works: [{ id: "grid" }, { id: "cta" }],
    about: [{ id: "story" }, { id: "values" }, { id: "process" }, { id: "cta" }],
    contact: [{ id: "fast" }, { id: "channels" }, { id: "support" }, { id: "who" }],
    join: [{ id: "join" }],
    track: [{ id: "track" }, { id: "cta" }]
  },
  custom: [],
  home: {
    badge: "تسويق متخصص للمؤلفين ودور النشر",
    line1: "كل كتاب", line2: "يستحق", highlight: "رحلة",
    lead: "وكالة رحلة ورق للدعاية والإعلان تتولى ما يحتاجه الكاتب من تسويق: حملات متعددة عبر منصات السوشال ميديا، حضور في معارض الكتاب، أمسيات، تصاميم خاصة ومقاطع جاهزة للنشر.",
    cta1: "ابدأ رحلة كتابك", cta2: "اكتشف خدماتنا",
    cover: "فكرة، محتوى، ونشر يصل للجمهور",
    stats: [["+307", "ألف مشاهدة"], ["168", "مقطع ومنشور"], ["14", "حملة"]],
    marquee: ["إطلاق الكتب", "معارض الكتاب", "حملات ممولة", "صناعة المحتوى", "هوية المؤلف", "مراجعات القرّاء", "التسويق بالمؤثرين", "نوادي القراءة"],
    works: { eyebrow: "أعمالنا", title: "من أعمالنا", lead: "من معرض الرياض الدولي للكتاب 2026.", all: "كل الأعمال" },
    journey: { eyebrow: "رحلة كتابك", title: "من الفكرة إلى القرّاء", go: "جاهز للانطلاق؟", button: "اطلب خدمة الآن" },
    why: { eyebrow: "لماذا رحلة ورق؟", text: "لأننا لا نسوّق كتباً فحسب، بل نصنع لقاءً بين قصة تستحق أن تُروى وقارئ كان يبحث عنها دون أن يعرف." }
  },
  steps: [
    { title: "نفهم كتابك", text: "نقرأ كتابك ونفهم جمهوره وهدفك قبل أي خطوة إعلانية." },
    { title: "نرسم الخطة", text: "استراتيجية واضحة: الرسالة، والقنوات، والميزانية، والجدول الزمني." },
    { title: "ننفّذ الحملة", text: "تصاميم، ومقاطع، ومحتوى، وإعلانات تجعل كتابك حديث القرّاء." },
    { title: "نقيس ونطوّر", text: "تقارير دورية وتحسين مستمر حتى يصل كتابك أبعد مما تتوقع." }
  ],
  cta: { title: "كتابك جاهز؟", highlight: "رحلته تبدأ الآن.", lead: "أخبرنا عن كتابك، ونعود إليك بخطة تناسبه.", button: "اطلب خدمة" },
  pages: {
    services: { eyebrow: "خدماتنا", title: "خدمات تصنع لكتابك جمهوراً", lead: "من أول منشور قبل الصدور إلى آخر توقيع في المعرض — نغطي كل محطة في رحلة كتابك.", seo: "خدماتنا | رحلة ورق" },
    campaigns: { eyebrow: "الحملات الجاهزة", title: "حملات جاهزة لكل محطة", lead: "حملات تسويق مصمّمة للمؤلفين ودور النشر: البداية، الإطلاق، معارض الكتاب ومواسم الإصدارات.", seo: "الحملات الجاهزة | رحلة ورق" },
    works: { eyebrow: "أعمالنا", title: "رحلات كتب أبحرنا معها", lead: "نماذج من تصاميم وحملات نفّذناها للمؤلفين ودور النشر.", seo: "أعمالنا | رحلة ورق" },
    about: { eyebrow: "من نحن", title: "قرّاء قبل نكون مسوّقين", lead: "رحلة ورق وكالة دعاية وإعلان متخصصة في عالم الكتب، نعمل مع المؤلفين ودور النشر ليصل كل كتاب إلى قارئه.", seo: "من نحن | رحلة ورق" },
    contact: { eyebrow: "تواصل معنا", title: "لنبدأ رحلة كتابك", lead: "اختر الطريقة الأسهل لك: نموذج الطلب، أو رسالة على الواتساب، أو حساباتنا في منصات التواصل.", seo: "تواصل معنا | رحلة ورق" },
    join: { eyebrow: "للمسوقين", title: "انضم إلى شبكة المسوقين", lead: "تسوّق للكتب في حساباتك؟ نكلّفك بكتب تناسب جمهورك، بمدة ومطلوب واضحين لكل حملة.", seo: "انضم إلى شبكة المسوقين | رحلة ورق" },
    track: { eyebrow: "تتبّع طلبك", title: "وين وصل طلبك؟", lead: "اكتب رقم الطلب اللي ظهر لك بعد الإرسال.", seo: "تتبّع طلبك | رحلة ورق" }
  },
  servicesWhy: { eyebrow: "لماذا ورق", title: "نعرف طريق الكتاب إلى قارئه" },
  faq: { eyebrow: "أسئلة شائعة", title: "قبل أن تسأل", sub: "إن لم تجد جوابك هنا، أرسل طلبك ونرد عليك." },
  campaignsHead: { eyebrow: "حملات جاهزة", title: "اختر حملتك", sub: "اختر الأقرب لاحتياجك، ونعدّلها معك حسب كتابك." },
  about: {
    story: "بدأنا من سؤال بسيط: لماذا تختفي كتب جميلة لأن أحداً لم يسمع بها؟ ومن هنا صارت مهمتنا أن نمنح كل كتاب جيد فرصته العادلة.",
    values: [
      { icon: "feather", title: "نحترم النص", text: "نسوّق الكتاب بما هو عليه، دون مبالغة تخذل القارئ." },
      { icon: "target", title: "نستهدف بدقّة", text: "القارئ المناسب أهم من الوصول الواسع." },
      { icon: "heart", title: "نحب الكتب", text: "فريقنا قرّاء قبل أن يكونوا مسوّقين." }
    ],
    process: { eyebrow: "منهجنا", title: "خريطة واضحة لكل كتاب", lead: "لا نرتجل. كل كتاب يمر بأربع محطات مدروسة، تعرف في كل منها ما نفعله ولماذا." }
  },
  contact: {
    fast: { eyebrow: "الطريق الأسرع", title: "صفحة واحدة، وتوصلنا كل التفاصيل", text: "اسمك، كتابك وحالته، والخدمة اللي تحتاجها، وطريقة التواصل معك. نراجع طلبك ونرد عليك.", button: "ابدأ الطلب" },
    channels: { eyebrow: "قنواتنا", title: "تجدنا هنا" },
    support: { title: "دعم فني", text: "واجهتك مشكلة في الموقع أو عندك سؤال؟ اكتبه هنا، ونرد عليك على جوالك أو بريدك.", button: "اكتب رسالتك" },
    who: [
      { title: "مؤلف؟", text: "أخبرنا عن كتابك وموعده، ونقترح الحملة المناسبة.", link: "اطلب خدمة", href: "request.html" },
      { title: "دار نشر؟", text: "حملة لكل إصدار أو اشتراك شهري، مع فاتورة رسمية.", link: "تواصل كدار نشر", href: "request.html?who=" + encodeURIComponent("دار نشر") },
      { title: "مسوّق كتب؟", text: "نكلّفك بكتب تناسب جمهورك، بمدة ومطلوب واضحين.", link: "انضم كمسوّق", href: "join.html" }
    ],
    note: "بياناتك تُستخدم للرد عليك فقط"
  },
  join: {
    perks: [
      { title: "كتب تناسبك", text: "نختار لك كتبًا يناسب نوعها جمهورك." },
      { title: "مطلوب واضح", text: "مدة ومحتوى وموعد محددين لكل حملة." },
      { title: "تعامل منظم", text: "اتفاق قبل البدء ومتابعة حتى النشر." }
    ],
    formTitle: "طلب الانضمام"
  }
};

/* النصوص المحفوظة من الإدارة («تعديل الصفحة الأساسية» ← «نصوص الصفحات») تنحفظ داخل محتوى الصفحة الأساسية (pages)،
   وتنركّب فوق النصوص اللي فوق. شكل المحرر: الشريط المتحرك سطر لكل كلمة، والأرقام {n,l}. */
(function (W) {
  "use strict";
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isObj(o) { return o && typeof o === "object" && !Array.isArray(o); }
  function merge(a, b) { if (!isObj(b)) return a; Object.keys(b).forEach(function (k) { var v = b[k]; if (v === undefined || v === null) return; if (isObj(v) && isObj(a[k])) merge(a[k], v); else a[k] = clone(v); }); return a; }
  var BASE = clone(W.WaraqPages);
  /* شكل المحرر */
  W.WaraqPagesEdit = function () {
    var e = clone(BASE);
    e.home.marquee = BASE.home.marquee.join("\n");
    e.home.stats = BASE.home.stats.map(function (x) { return { n: x[0], l: x[1] }; });
    delete e.nav; delete e.foot; delete e.copyright;
    Object.keys(e.pages).forEach(function (k) { e.pages[k].seoTitle = e.pages[k].seo || ""; e.pages[k].seoDesc = ""; delete e.pages[k].seo; });
    return e;
  };
  /* المحفوظ (شكل المحرر) ← شكل الموقع */
  W.WaraqPagesUse = function (saved) {
    var out = clone(BASE); if (!isObj(saved)) return out;
    var s = clone(saved);
    if (s.home) {
      if (typeof s.home.marquee === "string") s.home.marquee = s.home.marquee.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (Array.isArray(s.home.stats)) s.home.stats = s.home.stats.filter(function (x) { return x && !x.hidden; }).map(function (x) { return Array.isArray(x) ? x : [x.n || "", x.l || ""]; });
    }
    ["steps"].forEach(function (k) { if (Array.isArray(s[k])) s[k] = s[k].filter(function (x) { return x && !x.hidden; }); });
    if (s.about && Array.isArray(s.about.values)) s.about.values = s.about.values.filter(function (x) { return x && !x.hidden; });
    if (s.contact && Array.isArray(s.contact.who)) s.contact.who = s.contact.who.filter(function (x) { return x && !x.hidden; });
    if (s.join && Array.isArray(s.join.perks)) s.join.perks = s.join.perks.filter(function (x) { return x && !x.hidden; });
    ["steps"].forEach(function (k) { if (Array.isArray(s[k])) { out[k] = s[k]; delete s[k]; } });
    ["values"].forEach(function (k) { if (s.about && Array.isArray(s.about[k])) { out.about[k] = s.about[k]; delete s.about[k]; } });
    if (s.contact && Array.isArray(s.contact.who)) { out.contact.who = s.contact.who; delete s.contact.who; }
    if (s.join && Array.isArray(s.join.perks)) { out.join.perks = s.join.perks; delete s.join.perks; }
    if (s.home && Array.isArray(s.home.marquee)) { out.home.marquee = s.home.marquee; delete s.home.marquee; }
    if (s.home && Array.isArray(s.home.stats)) { out.home.stats = s.home.stats; delete s.home.stats; }
    if (s.order && typeof s.order === "object") Object.keys(BASE.order).forEach(function (pg) {
      var arr = s.order[pg]; if (!Array.isArray(arr)) return;
      var ids = {}, list = arr.filter(function (x) { if (!x || !x.id || ids[x.id]) return false; ids[x.id] = 1; return BASE.order[pg].some(function (b) { return b.id === x.id; }); });
      BASE.order[pg].forEach(function (b) { if (!ids[b.id]) list.push(clone(b)); });
      out.order[pg] = list; delete s.order[pg];
    });
    if (Array.isArray(s.homeOrder)) {
      var ids = {}; out.homeOrder = s.homeOrder.filter(function (x) { if (!x || !x.id || ids[x.id]) return false; ids[x.id] = 1; return BASE.homeOrder.some(function (b) { return b.id === x.id; }); });
      BASE.homeOrder.forEach(function (b) { if (!ids[b.id]) out.homeOrder.push(clone(b)); });
      delete s.homeOrder;
    }
    return merge(out, s);
  };
  W.WaraqPagesMerge = merge;
})(window);
