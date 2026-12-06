/* يرسم الصفحة الأساسية من المحتوى (المحفوظ أو الأصلي)، ويشغّل نموذج انضمام المسوقين.
   ?preview=1: وضع المعاينة داخل المحرر (يستقبل المحتوى من المحرر ويعلّم القسم اللي تضغطين عليه). */
(function(){
"use strict";
var CFG=window.WARAQ||{}, FB=CFG.firebase||{};
var PREVIEW=/[?&]preview=1/.test(location.search);
/* نفس الملف يرسم الصفحة الأساسية وصفحة «من نحن» (body data-page="about") */
var PG=document.body.getAttribute("data-page")||"home";   // home | about | services | campaigns | join | works | contact | track | page
var PAGE=PG==="about"?"about":"home";   // أي محتوى تقرأ الصفحة
var AB=null, HB=null;   // محتوى «من نحن» (لرابطها في الشريط) ومحتوى الصفحة الأساسية (لشعار صفحة «من نحن»)
function compose(h,a){return {brand:h.brand,seo:a.seo||{},sections:a.sections||[],pages:h.pages}}
function aboutLink(){return AB&&String(AB.menu||"").trim()?'<a href="about.html"'+(PAGE==="about"?' aria-current="page"':'')+'>'+esc(AB.menu)+'</a>':""}
var hasDB=!!(FB.apiKey&&FB.projectId&&FB.appId);
var SDK="https://www.gstatic.com/firebasejs/10.12.2/";
var C=null, WA="", hasWA=false;
var AR="٠١٢٣٤٥٦٧٨٩", CHEV='<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
function $(i){return document.getElementById(i)}
function each(l,f){Array.prototype.forEach.call(l,f)}
function esc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function ar(n){return String(n)}
function vis(list){return (list||[]).filter(function(x){return x&&!x.hidden})}
function lines(s){return String(s||"").split("\n").map(function(x){return x.trim()}).filter(Boolean)}
function tags(s){return String(s||"").split(/[،,]/).map(function(x){return x.trim()}).filter(Boolean)}
function wa(text){return "https://wa.me/"+WA+"?text="+encodeURIComponent(text)}
function reqLink(q){var p=new URLSearchParams();Object.keys(q).forEach(function(k){if(q[k])p.set(k,q[k])});var s=p.toString();return "request.html"+(s?"?"+s:"")}
function safeUrl(u){u=String(u||"").trim();return /^(https?:|mailto:|tel:|#|\/|[\w.\-]+\.html)/i.test(u)?u:"#"}
function socials(){return '<span class="soc">'+vis(C.brand.socials).filter(function(s){return s.url}).map(function(s){return '<a href="'+esc(safeUrl(s.url))+'" target="_blank" rel="noopener">'+esc(s.name)+'</a>'}).join("")+'</span>'}
var ICO={
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  store:'<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 12.5V20h14v-7.5"/><path d="M10 20v-5h4v5"/>',
  mega:'<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  pen:'<path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/>',
  spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 3v4M17 5h4M5 17v4M3 19h4"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  heart:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  feather:'<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  ul:'<path d="M17 17 7 7"/><path d="M7 17V7h10"/>'
};
function ic(n,cls){return '<svg class="ic'+(cls?" "+cls:"")+'" viewBox="0 0 24 24" aria-hidden="true">'+ICO[n]+'</svg>'}
var SVC_IC=["users","store","mega","pen","spark"], WHY_IC=["feather","target","heart","spark","users"];
function two(n){return (n<10?"0":"")+n}
/* كلمات تطلع من تحت وحدة ورا الثانية */
function words(t,delay){return String(t||"").split(/\s+/).filter(Boolean).map(function(w,i){return '<span class="w"><span style="--i:'+i+';--d:'+(delay||0)+'s">'+esc(w)+'&nbsp;</span></span>'}).join("")}
function head(n,d,c){return NOHEAD?'':'<div class="head'+(c?" c":"")+'"><div><span class="eyebrow">— '+esc(d.eyebrow||(n?two(n):"")||"")+'</span><h2>'+esc(d.title)+'</h2></div>'+(d.sub?'<p>'+esc(d.sub)+'</p>':'')+'</div>'}
var SHIP="img/mark-192.png", WAVES='<svg class="waves" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60 C 150 20, 300 100, 450 60 S 750 20, 900 60 S 1150 100, 1200 60"/><path d="M0 60 C 150 20, 300 100, 450 60 S 750 20, 900 60 S 1150 100, 1200 60"/><path d="M0 60 C 150 20, 300 100, 450 60 S 750 20, 900 60 S 1150 100, 1200 60"/></svg>';
/* بطاقة زرقاء كبيرة بقارب وأمواج (دار نشر؟ / جاهز تبدأ؟) */
function bigCTA(title,text,btnText,href,i){
  return '<section class="ctaw"'+(i!=null?' data-sec="'+i+'"':'')+'><div class="wrap"><div class="band"><img class="bship" src="'+SHIP+'" alt="" aria-hidden="true">'+WAVES+
    '<h2>'+esc(title)+'</h2>'+(text?'<p>'+esc(text)+'</p>':'')+(btnText?'<span class="mag"><a class="btn light big" href="'+esc(href)+'">'+esc(btnText)+ic("ul","ul")+'</a></span>':'')+'</div></div></section>';
}
function anchor(s){return s.type==="request"?"request.html":SUBPAGE[s.type]||(s.type==="faq"?(PG==="services"?"":"services.html")+"#"+s.id:((PG==="home"?"":"index.html")+"#"+s.id))}

/* ---------- sections ---------- */
var R={
  hero:function(s,i,ctx){
    var d=s.data, hasC=ctx.secs.some(function(x){return x.type==="campaigns"}), nW=String(d.title||"").split(/\s+/).filter(Boolean).length;
    var c1=d.cta1||C.brand.cta||"اطلب خدمة", c2t=String(d.cta2||"").trim(), c2=hasC?["campaigns.html",c2t&&c2t!==c1&&!/اطلب/.test(c2t)?c2t:"شوف الحملات الجاهزة"]:["services.html","خدماتنا"];
    return '<section class="hero grain" id="top" data-sec="'+i+'"><div class="blob b1"></div><div class="blob b2"></div>'+
      '<svg class="trail" viewBox="0 0 1200 800" preserveAspectRatio="none" aria-hidden="true"><defs><mask id="trm" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="800"><path class="trm" pathLength="1" d="M1150 120 C 900 60, 820 380, 600 330 S 260 560, 40 700"/></mask></defs><path class="trd" mask="url(#trm)" d="M1150 120 C 900 60, 820 380, 600 330 S 260 560, 40 700"/></svg>'+
      '<div class="wrap hgrid"><div>'+
      (C.brand.tagline?'<span class="badge">'+ic("spark")+esc(C.brand.tagline)+'</span>':'')+
      '<h1>'+words(d.title)+(d.highlight?'<span class="hl">'+words(d.highlight,.08*nW)+'<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 14 Q 60 2, 110 10 T 196 8"/></svg></span>':'')+'</h1>'+
      (d.lead?'<p class="lead">'+esc(d.lead)+'</p>':'')+
      '<div class="cta"><span class="mag"><a class="btn big" href="request.html">'+esc(c1)+ic("ul","ul")+'</a></span><a class="btn line big" href="'+c2[0]+'">'+esc(c2[1])+'</a></div>'+
      (vis(d.bullets).length?'<ul class="for">'+vis(d.bullets).map(function(b){return '<li>'+esc(b.text)+'</li>'}).join("")+'</ul>':'')+
      '</div><div class="stage" aria-hidden="true"><div class="sheet s1"></div><div class="sheet s2"></div><div class="sheet s3"></div>'+
      '<div class="book"><div class="book3d">'+[0,1,2,3,4,5].map(function(k){return '<div class="page" style="transform:translateZ('+(-6-k*6)+'px)"></div>'}).join("")+'<div class="back"></div>'+
      '<div class="cover"><img class="cship" src="img/mark-512.png" alt=""><span class="spine"></span><div class="cin"><span class="live"><i></i>مباشر</span><div><img class="wm" src="img/wordmark-white.png" alt="">'+
      '<p>فكرة، محتوى، ونشر يصل للقارئ</p><div class="cstats">'+vis(d.bullets).slice(0,3).map(function(b){return '<span>'+esc(b.text)+'</span>'}).join("")+'</div></div></div></div>'+
      '</div><div class="shadow"></div></div></div></div></section>'+marquee();
  },
  /* الخدمات بنفس شكل بطاقات الحملات: الاسم والوصف ظاهرين، والوسوم مربعات تحتها، وزر طلب واحد تحت البطاقات */
  services:function(s,i,ctx){
    var d=s.data, items=vis(d.items);
    if(SUB==="services")return '<section id="'+esc(s.id)+'" class="stack" data-sec="'+i+'"><div class="wrap">'+items.map(function(it,k){
      var tg=tags(it.tags), n=SVC_IC[k%SVC_IC.length];
      return '<article class="chap" style="--i:'+k+'"><span class="bigno" aria-hidden="true">'+two(k+1)+'</span><div><span class="kick">الخدمة '+two(k+1)+' / '+two(items.length)+'</span><h2>'+esc(it.title)+'</h2>'+(it.text?'<p>'+esc(it.text)+'</p>':'')+
        (tg.length?'<ul class="tags">'+tg.map(function(t){return '<li>'+ic("check")+esc(t)+'</li>'}).join("")+'</ul>':'')+'</div>'+
        '<div class="illu" aria-hidden="true"><div class="ring r1"><i></i></div><div class="ring r2"><i></i></div><span class="chip" style="top:15%;left:8%;rotate:-8deg"></span><span class="chip" style="top:40%;left:72%;animation-delay:1s"></span><span class="chip" style="top:65%;left:8%;rotate:8deg;animation-delay:2s"></span><div class="core">'+ic(n)+'</div></div></article>';
    }).join("")+'</div></section>';
    return '<section id="'+esc(s.id)+'" data-sec="'+i+'"><div class="wrap">'+head(ctx.folio[s.id],d)+svcGrid(items,"")+
    '<div class="svc-cta"><a class="btn big" href="request.html">'+esc(d.button||"اطلب خدمة")+ic("ul","ul")+'</a></div></div></section>';
  },
  campaigns:function(s,i,ctx){ return wrapSec(s,i,campaignsInner(s,i,ctx)) },
  _campaigns:function(s,i,ctx){
    var d=s.data, A=vis(d.a), B=vis(d.b), two=A.length&&B.length, pubWho=whoPublisher();
    function card(c,pub){
      var href=reqLink({pick:c.pick,pkg:c.title+(pub&&!/\(.*\)$/.test(c.title)?" (دار نشر)":""),who:pub?pubWho:""});
      // الوصف ظاهر تحت اسم الحملة، و«التفاصيل» فيها المميزات بس
      var more=lines(c.items).length?'<ul class="ck">'+lines(c.items).map(function(x){return '<li>'+ic("check")+'<span>'+esc(x)+'</span></li>'}).join("")+'</ul>':'<span class="grow"></span>';
      return '<article class="card'+(c.star?' star':'')+'">'+(c.star?'<span class="most">★ الأكثر طلبًا</span>':'')+(c.label?'<span class="lbl">'+esc(c.label)+'</span>':'')+'<h3>'+esc(c.title)+'</h3>'+(c.text?'<p class="desc">'+esc(c.text)+'</p>':'')+
        more+'<a class="cbtn" href="'+esc(href)+'" aria-label="'+esc((d.button||"اطلب هذه الحملة")+": "+c.title)+'">'+esc(d.button||"اطلب هذه الحملة")+'</a></article>';
    }
    return '<div class="crow">'+head(ctx.folio[s.id],d)+
      (two?'<div class="aud" role="tablist" aria-label="نوع العميل"><span class="pill" aria-hidden="true"></span><button type="button" role="tab" id="t-auth-'+i+'" data-tab="a" aria-selected="true" aria-controls="pk-a-'+i+'">'+esc(d.tabA)+'</button>'+
        '<button type="button" role="tab" id="t-pub-'+i+'" data-tab="b" aria-selected="false" aria-controls="pk-b-'+i+'" tabindex="-1">'+esc(d.tabB)+'</button></div>':'')+'</div>'+
      (A.length?'<div class="pk" id="pk-a-'+i+'" role="tabpanel"'+(two?' aria-labelledby="t-auth-'+i+'"':'')+'>'+A.map(function(c){return card(c,false)}).join("")+'</div>':'')+
      (B.length?'<div class="pk" id="pk-b-'+i+'" role="tabpanel"'+(two?' aria-labelledby="t-pub-'+i+'" hidden':'')+'>'+B.map(function(c){return card(c,true)}).join("")+'</div>':'');
  },
  cols:function(s,i,ctx){
    var items=vis(s.data.items);
    if(PG==="about")return wrapSec(s,i,head(ctx.folio[s.id],s.data)+whyCards(items));
    return '<section id="'+esc(s.id)+'" class="whys" data-sec="'+i+'"><div class="wrap">'+head(ctx.folio[s.id],s.data)+
      '<div class="wgrid">'+items.map(function(it,k){return '<div class="wcard"><span class="wglow" aria-hidden="true"></span><span class="wico">'+ic(WHY_IC[k%WHY_IC.length])+'</span><h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p></div>'}).join("")+'</div></div></section>';
  },
  steps:function(s,i,ctx){
    var items=vis(s.data.items);
    if(PG==="home")return '<section id="'+esc(s.id)+'" class="journey" data-sec="'+i+'"><div class="jpin"><div class="wrap">'+head(ctx.folio[s.id],s.data)+'</div>'+
      '<div class="jtrack">'+items.map(function(it,k){return '<article class="jcard'+(k===0?" lit":"")+'"><span class="jn" aria-hidden="true">'+(k+1)+'</span><span class="st">المحطة '+(k+1)+'</span><div><h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p></div></article>'}).join("")+
      '<div class="jcard go"><p>جاهز للانطلاق؟</p><a class="btn acc" href="request.html">'+esc(C.brand.cta||"اطلب خدمة")+' الآن</a></div></div>'+
      '<div class="ship" aria-hidden="true"><svg viewBox="0 0 1200 40" preserveAspectRatio="none"><path class="wv" d="M0 20 C 100 0, 200 40, 300 20 S 500 0, 600 20 S 800 40, 900 20 S 1100 0, 1200 20"/><path class="wv2" pathLength="1300" d="M1200 20 C 1100 0, 1000 40, 900 20 S 700 0, 600 20 S 400 40, 300 20 S 100 0, 0 20"/></svg><img src="'+SHIP+'" alt=""></div></div></section>';
    return wrapSec(s,i,head(ctx.folio[s.id],s.data,true)+stepsList(items));
  },
  band:function(s,i){
    var d=s.data;
    return bigCTA(d.title,d.text,d.button,reqLink({who:d.who,pick:d.pick}),i).replace('<section class="ctaw"','<section class="ctaw" id="'+esc(s.id)+'"');
  },
  faq:function(s,i,ctx){
    return '<section id="'+esc(s.id)+'" class="faqs" data-sec="'+i+'"><div class="wrap">'+head(ctx.folio[s.id],s.data)+'<div class="faq">'+
      vis(s.data.items).map(function(it,k){return '<details name="faq-'+i+'"'+(k===0?' open':'')+'><summary><span>'+esc(it.q)+'</span><i aria-hidden="true"></i></summary><div class="fa"><p>'+esc(it.a)+'</p></div></details>'}).join("")+'</div></div></section>';
  },
  text:function(s,i,ctx){
    var ps=String(s.data.text||"").split(/\n\s*\n/).map(function(p){return p.trim()}).filter(Boolean);
    if(ps.length===1&&ps[0].length<=320&&!/\n/.test(ps[0]))return wrapSec(s,i,(s.data.title?head(ctx.folio[s.id],s.data,true):'')+'<p class="bigtext">'+ps[0].split(/\s+/).map(function(w){return '<span>'+esc(w)+' </span>'}).join("")+'</p>');
    return wrapSec(s,i,head(ctx.folio[s.id],s.data)+'<div class="prose">'+
      ps.map(function(p){return '<p>'+esc(p).replace(/\n/g,"<br>")+'</p>'}).join("")+'</div>');
  },
  /* أعمالنا: صورة (تنقرا من works/معرّف) وعنوان ووصف ورابط */
  works:function(s,i,ctx){
    var items=vis(s.data.items).filter(function(it){return it.title||it.img}); if(!items.length)return "";
    return wrapSec(s,i,'<div class="wrow">'+head(ctx.folio[s.id],s.data)+'<div class="rail-btns"><button type="button" class="rb" data-rail="1" aria-label="الأعمال السابقة">'+ARROWR+'</button><button type="button" class="rb" data-rail="-1" aria-label="الأعمال التالية">'+ARROW+'</button></div></div><div class="works rail">'+
      items.map(function(it){var u=safeUrl(it.link||""),ext=/^https?:/i.test(u);
        return '<figure class="work">'+(it.img?'<div class="wimg"><img data-work="'+esc(it.img)+'" alt="'+esc(it.title||"")+'" loading="lazy"></div>':'')+
          '<figcaption>'+(it.title?'<h3>'+esc(it.title)+'</h3>':'')+(it.text?'<p>'+esc(it.text)+'</p>':'')+
          (u&&it.link?'<a class="wlink" href="'+esc(u)+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+esc(it.linkText||"شوف العمل")+' ←</a>':'')+'</figcaption></figure>'}).join("")+
      '</div>');
  },
  quotes:function(s,i,ctx){
    return wrapSec(s,i,head(ctx.folio[s.id],s.data)+'<div class="quotes">'+
      vis(s.data.items).map(function(it){return '<figure><blockquote><p>'+esc(it.quote)+'</p></blockquote><figcaption><b>'+esc(it.name)+'</b>'+(it.role?'<span>'+esc(it.role)+'</span>':'')+'</figcaption></figure>'}).join("")+
      '</div>');
  },
  request:function(s,i,ctx){
    var d=s.data;
    return '<section class="req" id="'+esc(s.id)+'" data-sec="'+i+'"><div class="wrap">'+head(ctx.folio[s.id],d)+
      '<div class="start"><div><h3>'+esc(d.boxTitle)+'</h3><p>'+esc(d.boxText)+'</p></div><a class="btn" href="request.html">'+esc(d.button||"ابدأ الطلب")+'</a></div>'+
      '<div class="contact">'+(hasWA&&d.waButton?'<a class="btn wa" href="'+esc(wa("السلام عليكم، أرغب بالاستفسار عن خدمات وكالة "+C.brand.name+"."))+'" target="_blank" rel="noopener">'+esc(d.waButton)+'</a>':'')+
      '<p>'+esc(d.socialText)+' <span class="handle">'+esc(C.brand.handle)+'</span></p>'+socials()+'</div></div></section>';
  },
  join:function(s,i,ctx){
    var d=s.data;
    return '<section class="req alt2" id="'+esc(s.id)+'" data-sec="'+i+'"><div class="wrap">'+head(ctx.folio[s.id],d)+
    '<form id="mk-form" novalidate>'+joinFieldsHTML(d)+
      '<div class="hp" aria-hidden="true"><label for="mk-web">اترك هذا الحقل فارغًا</label><input type="text" id="mk-web" tabindex="-1" autocomplete="off"></div>'+
      '<div class="full send"><button type="submit" class="btn" id="mk-go"><span class="spin" aria-hidden="true"></span><span class="t">'+esc(d.button||"أرسل طلب الانضمام")+'</span></button><span class="err" id="mk-err" role="alert"></span><p class="consent">بإرسال الطلب توافق على استخدام بياناتك للتواصل معك بخصوص الانضمام، كما في <a href="privacy.html">سياسة الخصوصية</a>.</p></div>'+
      '<div class="out" id="mk-out" hidden tabindex="-1"><div class="ok" hidden><svg viewBox="0 0 34 34" aria-hidden="true"><rect x="1" y="1" width="32" height="32" fill="#c9d4f7" stroke="currentColor" stroke-width="2"/><path d="M9 17.5l5.5 5.5L25 12" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>'+
        '<div><h3><span>'+esc(d.okTitle)+'</span></h3><p>رقم الطلب <span class="ref"></span>. '+esc(d.okText)+'</p></div></div>'+
        '<div class="fb"><p class="note warn" hidden></p><label for="mk-text">طلب الانضمام جاهز للإرسال</label><textarea id="mk-text" readonly></textarea>'+
        '<div class="row">'+(hasWA?'<a class="btn wa" id="mk-wa" href="#" target="_blank" rel="noopener">إرسال بالواتساب</a>':'')+'<button type="button" class="btn line" data-copy="mk-text">نسخ الطلب</button><span class="done" aria-live="polite"></span></div></div></div>'+
    '</form></div></section>';
  }
};
function wrapSec(s,i,inner){return '<section id="'+esc(s.id)+'" data-sec="'+i+'"><div class="wrap">'+inner+'</div></section>'}
function campaignsInner(s,i,ctx){return R._campaigns(s,i,ctx)}
function svcGrid(items,href){
  return '<div class="svc-grid">'+items.map(function(it,k){
    var tag=href?"a":"article";
    return '<'+tag+' class="scard"'+(href?' href="'+href+'"':'')+'><div class="top2"><span class="sico">'+ic(SVC_IC[k%SVC_IC.length])+'</span><span class="sno" aria-hidden="true">'+two(k+1)+'</span></div>'+
      '<h3>'+esc(it.title)+'</h3>'+(it.text?'<p>'+esc(it.text)+'</p>':'')+(href?'<span class="go">التفاصيل'+ARROW+'</span>':'')+'</'+tag+'>';
  }).join("")+'</div>';
}
function whyCards(items){return '<div class="why" style="--n:'+Math.max(1,Math.min(3,items.length))+'">'+items.map(function(it,k){return '<div>'+ic(WHY_IC[k%WHY_IC.length])+'<h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p></div>'}).join("")+'</div>'}
function stepsList(items){return '<ol class="steps">'+items.map(function(it,k){return '<li><span class="sn">المحطة '+(k+1)+'</span><h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p></li>'}).join("")+'</ol>'}
/* الشريط المتحرك تحت الواجهة: أسماء الخدمات */
function marquee(){
  if(PG!=="home"||!C)return "";
  var sv=C.sections.filter(function(x){return x.type==="services"&&!x.hidden})[0];
  var list=sv?vis(sv.data.items).map(function(x){return x.title}).filter(Boolean):[];
  if(list.length<2)return "";
  var row=list.concat(list).map(function(t){return '<span>'+esc(t)+'<b aria-hidden="true">✦</b></span>'}).join("");
  return '<div class="marquee" aria-hidden="true"><div class="mtrack">'+row+row+'</div></div>';
}
/* خانات نموذج الانضمام من «تعديل الصفحة الأساسية» */
function jOpts(f){return String(f.options||"").split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean).slice(0,12)}
function joinList(d){return WaraqContent.joinFields(d).filter(function(f){return f&&!f.hidden&&f.label&&!((f.type==="checks"||f.type==="radio")&&!jOpts(f).length)})}
function joinFieldsHTML(d){
  return joinList(d).map(function(f,n){
    var id="mk-f"+n, req=f.required?' required':'', ph=f.placeholder?' placeholder="'+esc(f.placeholder)+'"':'', lab=esc(f.label)+(f.required?'':' <small>(اختياري)</small>');
    if(f.type==="checks"||f.type==="radio"){
      var ty=f.type==="checks"?"checkbox":"radio";
      return '<fieldset class="full" data-jf="'+n+'"><legend>'+lab+'</legend><div class="picks" id="'+id+'">'+jOpts(f).map(function(o,k){return '<label for="'+id+'-'+k+'"><input type="'+ty+'" name="'+id+'" id="'+id+'-'+k+'" value="'+esc(o)+'">'+esc(o)+'</label>'}).join("")+'</div></fieldset>';
    }
    if(f.type==="area")return '<div class="full" data-jf="'+n+'"><label for="'+id+'">'+lab+'</label><textarea id="'+id+'" maxlength="1500"'+ph+req+'></textarea></div>';
    var tel=f.type==="tel", num=f.type==="number", ltr=tel||f.key==="handle";
    return '<div data-jf="'+n+'"><label for="'+id+'">'+lab+'</label><input type="text" id="'+id+'"'+(ltr?' dir="ltr"':'')+(tel?' inputmode="tel" autocomplete="tel"':num?' inputmode="numeric"':f.key==="name"?' autocomplete="name"':'')+' maxlength="'+(tel?20:num?40:200)+'"'+ph+req+'></div>';
  }).join("");
}
var whoOpts=null;
function whoPublisher(){return whoOpts&&whoOpts[1]||"دار نشر"}

/* صور «أعمالنا» من works/معرّف (مع حماية App Check)، ونحفظها في الصفحة عشان ما تنقرا مرتين */
var WCACHE={};
/* الصورة ما انلقت (انحذفت أو ما وصلنا): يختفي مكانها بدل أيقونة صورة مكسورة */
function noImg(im){var w=im.closest(".wimg");if(w)w.remove()}
function loadWorks(root){
  var FBC=CFG.firebase||(window.WARAQ||{}).firebase||{}; if(!FBC.projectId)return;
  Array.prototype.forEach.call((root||document).querySelectorAll("img[data-work]"),function(im){
    var id=im.getAttribute("data-work"); if(!/^[A-Za-z0-9_-]{1,40}$/.test(id))return;
    if(WCACHE[id]){im.src=WCACHE[id];return}
    var url="https://firestore.googleapis.com/v1/projects/"+FBC.projectId+"/databases/(default)/documents/works/"+id+"?key="+encodeURIComponent(FBC.apiKey);
    (window.WaraqAC?WaraqAC.headers({}):Promise.resolve({})).then(function(h){return fetch(url,{headers:h})}).then(function(r){return r.ok?r.json():null})
      .then(function(d){var s=d&&d.fields&&d.fields.data&&d.fields.data.stringValue;if(s&&/^data:image\/(jpeg|png|webp);base64,/.test(s)){WCACHE[id]=s;im.src=s}else noImg(im)}).catch(function(){noImg(im)});
  });
}
/* ---------- secondary pages: الخدمات، الحملات، الانضمام ----------
   محتواها من الصفحة الأساسية نفسها (نفس القسم)، والصفحة الأساسية تعرض منها مختصر يودّي لصفحتها. */
var SUBPAGE={services:"services.html",campaigns:"campaigns.html",join:"join.html"};
var SUB=SUBPAGE[PG]?PG:"";
var NOHEAD=false;
var ARROWR='<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
var ARROW='<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
function joinDefaults(){var j=WaraqContent.defaults("home").sections.filter(function(s){return s.type==="join"})[0];return j?j.data:{}}
/* الصفحة الأساسية: مختصر القسم ورابط صفحته */
var ctx0={folio:{}};
function teaser(s,i){
  var d=s.data, href=SUBPAGE[s.type], id=esc(s.id);
  if(s.type==="join")return bigCTA(d.title,d.sub,d.teaser||"قدّم على الانضمام",href,i).replace('<section class="ctaw"','<section class="ctaw tz" id="'+id+'"');
  var body="";
  if(s.type==="services")body=svcGrid(vis(d.items).slice(0,6),href);
  if(s.type==="campaigns"){
    var all=vis(d.a).map(function(c){return [c,0]}).concat(vis(d.b).map(function(c){return [c,1]}));
    body='<div class="strip">'+all.slice(0,8).map(function(x){var c=x[0];return '<a class="'+(c.star?"star":"")+'" href="'+href+(x[1]?"#pub":"")+'">'+(c.label?'<span class="lbl">'+esc(c.label)+'</span>':'')+'<h3>'+esc(c.title)+'</h3>'+(c.text?'<p>'+esc(c.text)+'</p>':'')+'<span class="go">التفاصيل'+ARROW+'</span></a>'}).join("")+'</div>';
  }
  var btn=d.teaser||(s.type==="services"?"كل الخدمات وتفاصيلها":"كل الحملات الجاهزة");
  return '<section id="'+id+'" class="tz" data-sec="'+i+'"><div class="wrap">'+head(ctx0.folio[s.id],d)+body+'<div class="more-row"><a class="btn line big" href="'+href+'">'+esc(btn)+ARROW+'</a></div></div></section>';
}
/* رأس الصفحة الثانوية */
function pageHead(d,extra){
  return '<header class="phead grain"><div class="blob b1"></div><div class="blob b2"></div><div class="wrap"><nav class="crumb" aria-label="مسار الصفحة"><a href="index.html">الرئيسية</a><span aria-hidden="true">/</span><span aria-current="page">'+esc(d.title)+'</span></nav>'+
    '<h1>'+words(d.title,.1)+'</h1>'+(d.sub?'<p class="lead">'+esc(d.sub)+'</p>':'')+(extra||"")+'</div></header>';
}
function subMain(s,i,ctx){
  var d=s.data, out="";
  NOHEAD=true;
  try{
    if(SUB==="join"){
      var J=joinDefaults(), perks=vis(d.perks===undefined?J.perks:d.perks), steps=vis(d.steps===undefined?J.steps:d.steps);
      out=pageHead(d,'<a class="btn big jgo" href="#'+esc(s.id)+'">'+esc(d.teaser||"قدّم على الانضمام")+ic("ul","ul")+'</a>')+
        (perks.length?'<section class="perks-s"><div class="wrap">'+whyCards(perks)+'</div></section>':'')+
        (steps.length?'<section class="jsteps"><div class="wrap"><h2 class="jh">'+esc(d.stepsTitle||"كيف تنضم؟")+'</h2>'+stepsList(steps)+'</div></section>':'');
      NOHEAD=false;
      var form={id:s.id,type:"join",data:Object.assign({},d,{title:d.formTitle||"قدّم طلب الانضمام",sub:""})};
      out+=R.join(form,i,ctx);
    }else{
      var hs=function(t){var k=-1;C.sections.forEach(function(x,j){if(k<0&&x.type===t&&!x.hidden)k=j});return k};
      var extra="", wi=hs("cols"), fi=hs("faq");
      if(SUB==="services"&&wi>-1)extra+=R.cols(C.sections[wi],wi,ctx);
      if((SUB==="services"||SUB==="campaigns")&&fi>-1)extra+=R.faq(C.sections[fi],fi,ctx);
      out=pageHead(d)+R[SUB](s,i,ctx)+extra+bigCTA("جاهز تبدأ؟","أرسل طلبك، ونتواصل معك.",C.brand.cta||"اطلب خدمة","request.html");
    }
  }finally{NOHEAD=false}
  return out;
}

/* ---------- القائمة: على الجوال تنفتح كصفحة فهرس ---------- */
function navItems(src){
  var out=[];
  if(PG!=="home")out.push({href:"index.html",text:"الرئيسية"});
  src.forEach(function(s){out.push({href:anchor(s),text:s.nav,cur:!!SUBPAGE[s.type]&&PG===s.type})});
  if(AB&&String(AB.menu||"").trim())out.push({href:"about.html",text:AB.menu,cur:PG==="about"});
  return out;
}
function linkA(l,cls){var ext=/^https?:/i.test(l.url);return '<a class="'+cls+'" href="'+esc(safeUrl(l.url))+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+esc(l.text)+'</a>'}
function render(content){
  C=content;
  WA=String(C.brand.whatsapp||CFG.whatsapp||"").replace(/\D/g,""); hasWA=/^\d{8,15}$/.test(WA);
  var secs=C.sections.filter(function(s){return !s.hidden&&R[s.type]});
  var folio={}, n=0;
  secs.forEach(function(s){if(s.type!=="hero"&&s.type!=="band")folio[s.id]=++n});
  var ctx={secs:secs,folio:folio};
  var navSrc=(PAGE==="about"?((HB&&HB.sections)||[]):C.sections).filter(function(s){return !s.hidden&&R[s.type]&&s.nav});
  var items=navItems(navSrc), links=vis(C.brand.links).filter(function(l){return l.text&&l.url}), cta=esc(C.brand.cta||"اطلب خدمة");
  ctx0.folio=folio;
  var P=window.WaraqPagesUse?WaraqPagesUse(C.pages):window.WaraqPages, cta=esc(C.brand.cta||"اطلب خدمة"); WITEMS=[];
  PCUR=P; var main=buildMain(ctx,P);
  var cq=new URLSearchParams(location.search).get("p")||"";
  var hid=function(k){return k&&k!=="home"&&((P.pages||{})[k]||{}).hideNav};
  var navL=P.nav.filter(function(n){return !hid(n[2])}).map(function(n){return {href:n[0],text:n[1],cur:PG===n[2]}}).concat((P.custom||[]).filter(function(c){return c&&!c.hidden&&c.showNav&&c.slug}).map(function(c){return {href:"page.html?p="+encodeURIComponent(c.slug),text:c.nav||c.title||"",cur:PG==="page"&&cq===c.slug}}));
  var html='<a class="skip" href="request.html">انتقل إلى طلب الخدمة</a><div class="prog" aria-hidden="true"></div>'+
    '<div class="top" data-sec="brand">'+annc(P)+'<header class="mast"><a class="brand" href="index.html" aria-label="رحلة ورق للدعاية والإعلان — الرئيسية"><img class="mk" src="img/mark-192.png" alt="" width="44" height="44"><img class="logo" src="img/wordmark-blue.png" alt="رحلة ورق" width="42" height="44"></a>'+
    '<nav aria-label="أقسام الموقع">'+navL.map(function(it){return '<a href="'+it.href+'"'+(it.cur?' aria-current="page"':'')+'>'+esc(it.text)+'</a>'}).join("")+'</nav>'+
    '<span class="mright"><a class="btn mcta" href="request.html">'+cta+ic("ul","ul")+'</a>'+
    '<button type="button" class="burger" aria-expanded="false" aria-controls="drawer" aria-label="فتح القائمة"><span></span><span></span><span></span></button></span></header></div>'+
    '<div class="drawer" id="drawer" hidden><div class="dsheet" role="dialog" aria-modal="true" aria-label="القائمة">'+
      '<div class="dtop"><a class="brand" href="index.html"><img class="mk" src="img/mark-192.png" alt="" width="44" height="44"><img class="logo" src="img/wordmark-blue.png" alt="رحلة ورق" width="42" height="44"></a><button type="button" class="dclose" aria-label="إغلاق القائمة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'+
      '<ol class="toc">'+navL.map(function(it,k){return '<li style="--k:'+k+'"><a href="'+it.href+'"'+(it.cur?' aria-current="page"':'')+'><span>'+esc(it.text)+'</span></a></li>'}).join("")+'</ol>'+
    '</div></div>'+
    '<main id="top" class="pg-'+PG+'">'+main+'</main>'+footNew(P);
  var y=window.scrollY;
  document.documentElement.classList.remove("dopen");
  $("site").innerHTML=html;
  if(PREVIEW)window.scrollTo(0,y);
  PCUR=P; applyStyle(P.style); seo(P);
  document.body.classList.remove("loading");
  ctx0.folio=folio;
  watchNav(); loadWorks(); reveal(); watchBase(); fx();
  if(PG==="track"&&window.WaraqTrack)WaraqTrack.mount();
  loadWorks();
  if(SUB==="campaigns"&&location.hash==="#pub"){var pb=document.querySelector('.aud [data-tab="b"]');if(pb)setTab(pb.parentNode,pb)}
  if(!PREVIEW&&location.hash&&!render.jumped){render.jumped=true;var t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
}


/* ---------- صفحات الموقع (نفس النسخة الجديدة) ---------- */
function secOf(t){var k=-1;C.sections.forEach(function(x,j){if(k<0&&x.type===t&&!x.hidden)k=j});return k}
function withHead(t,h){var k=secOf(t);if(k<0)return null;var x=C.sections[k];return [{id:x.id,type:x.type,nav:x.nav,data:Object.assign({},x.data,{eyebrow:h.eyebrow,title:h.title,sub:h.sub||h.lead||""})},k]}
var PCUR=null;
/* عناصر إضافية داخل الأقسام (نص، زر، صورة) */
function blocksOf(list){return (list||[]).filter(function(b){return b&&!b.hidden}).map(function(b){
  if(b.kind==="button"){var u=safeUrl(b.link||""),ext=/^https?:/i.test(u);return '<a class="btn '+(b.style==="line"?"line ":b.style==="acc"?"acc ":"")+'big xb-btn" href="'+esc(u)+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+esc(b.text||"زر")+'</a>'}
  if(b.kind==="image")return b.img?'<figure class="xb-img"><img data-work="'+esc(b.img)+'" alt="'+esc(b.text||"")+'" loading="lazy">'+(b.text?'<figcaption>'+esc(b.text)+'</figcaption>':'')+'</figure>':'';
  return String(b.text||"").trim()?'<p class="xb-text">'+esc(b.text).replace(/\n/g,"<br>")+'</p>':'';
}).join("")}
function blocksHTML(key){var P=PCUR||{},h=blocksOf(((P.blocks||{})[key])||[]);return h?'<div class="xblocks">'+h+'</div>':''}
/* شريط الإعلان أعلى الموقع */
function annc(P){var a=P.announce||{};if(!a.on||!String(a.text||"").trim())return "";var u=String(a.link||"").trim(),ok=/^(https?:\/\/|[\w.\-]+\.html)/i.test(u);
  return '<div class="annc">'+(ok?'<a href="'+esc(u)+'"'+(/^https?:/i.test(u)?' target="_blank" rel="noopener"':'')+'>':'<span>')+esc(a.text)+(ok?' <b aria-hidden="true">←</b></a>':'</span>')+'</div>'}
/* الخطوط وحجم النص من الإدارة */
var FONTS_G={"IBM Plex Sans Arabic":"IBM+Plex+Sans+Arabic:wght@400;700","Tajawal":"Tajawal:wght@400;700;900","Cairo":"Cairo:wght@400;700;900","Almarai":"Almarai:wght@400;700;800","Noto Kufi Arabic":"Noto+Kufi+Arabic:wght@400;700;900","Readex Pro":"Readex+Pro:wght@400;700","Amiri":"Amiri:wght@400;700","Lalezar":"Lalezar"};
function fontLink(f){if(!FONTS_G[f]||document.querySelector('link[data-font="'+f+'"]'))return;var l=document.createElement("link");l.rel="stylesheet";l.dataset.font=f;l.href="https://fonts.googleapis.com/css2?family="+FONTS_G[f]+"&display=swap";document.head.appendChild(l)}
function applyStyle(st){st=st||{};var R2=document.documentElement,d=String(st.display||"EYEN Ammon"),b=String(st.body||"Felfel"),sc=Math.max(80,Math.min(130,parseInt(st.scale,10)||100));
  fontLink(d);fontLink(b);
  R2.style.setProperty("--display",'"Outfit","'+d.replace(/"/g,"")+'","Felfel",system-ui,sans-serif');
  R2.style.setProperty("--body",'"Outfit","'+b.replace(/"/g,"")+'",system-ui,sans-serif');
  R2.style.fontSize=sc===100?"":sc+"%"; document.body.style.fontSize=sc===100?"":(17*sc/100).toFixed(1)+"px"}
/* الظهور في قوقل لكل صفحة */
function seo(P){var h=(P.pages||{})[PG]||{}, t="", ds="";
  if(PG==="home"){t=(C.seo||{}).title||"";ds=(C.seo||{}).description||""}else if(PG==="page"){var cp=customPage(P);t=cp?(cp.seoTitle||((cp.title||"صفحة")+" | رحلة ورق")):"الصفحة غير موجودة | رحلة ورق";ds=cp?(cp.seoDesc||cp.lead||""):""}else{t=h.seoTitle||h.seo||"";ds=h.seoDesc||""}
  if(t)document.title=t; if(ds){var md=document.querySelector('meta[name=description]');if(md)md.setAttribute("content",ds)}}
function phead(k,extra){var h=((PCUR||window.WaraqPages).pages||{})[k]||window.WaraqPages.pages[k]||{title:""};
  return '<header class="phead grain"><div class="blob b1"></div><div class="blob b2"></div><div class="wrap"><span class="eyebrow ph-e">— '+esc(h.eyebrow||"")+'</span>'+
    '<h1>'+words(h.title,.1)+'</h1>'+(h.lead?'<p class="lead">'+esc(h.lead)+'</p>':'')+(extra||"")+blocksHTML(k+":head")+'</div></header>'}
function ctaNew(P){var c=P.cta;
  return '<section class="ctaw"><div class="wrap"><div class="band"><img class="bship" src="'+SHIP+'" alt="" aria-hidden="true">'+WAVES+
    '<h2>'+esc(c.title)+'<span class="op">'+esc(c.highlight)+'</span></h2><p>'+esc(c.lead)+'</p><span class="mag"><a class="btn light big" href="request.html">'+esc(c.button)+ic("ul","ul")+'</a></span>'+blocksHTML("cta")+'</div></div></section>'}
function heroNew(P){var h=P.home, n1=h.line1.split(/\s+/).length, n2=h.line2.split(/\s+/).length;
  return '<section class="hero grain" id="hero"><div class="blob b1"></div><div class="blob b2"></div>'+
    '<svg class="trail" viewBox="0 0 1200 800" preserveAspectRatio="none" aria-hidden="true"><defs><mask id="trm" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="800"><path class="trm" pathLength="1" d="M1150 120 C 900 60, 820 380, 600 330 S 260 560, 40 700"/></mask></defs><path class="trd" mask="url(#trm)" d="M1150 120 C 900 60, 820 380, 600 330 S 260 560, 40 700"/></svg>'+
    '<div class="wrap hgrid"><div><span class="badge">'+ic("spark")+esc(h.badge)+'</span>'+
    '<h1>'+words(h.line1)+'<br>'+words(h.line2,.2)+'<span class="hl">'+words(h.highlight,.3)+'<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 14 Q 60 2, 110 10 T 196 8"/></svg></span></h1>'+
    '<p class="lead">'+esc(h.lead)+'</p>'+
    '<div class="cta"><span class="mag"><a class="btn big" href="request.html">'+esc(h.cta1)+ic("ul","ul")+'</a></span><a class="btn line big" href="services.html">'+esc(h.cta2)+'</a></div>'+blocksHTML("home:hero")+
    '</div><div class="stage" aria-hidden="true"><div class="sheet s1"></div><div class="sheet s2"></div><div class="sheet s3"></div>'+
    '<div class="book"><div class="book3d">'+[0,1,2,3,4,5].map(function(k){return '<div class="page" style="transform:translateZ('+(-6-k*6)+'px)"></div>'}).join("")+'<div class="back"></div>'+
    '<div class="cover"><img class="cship" src="img/mark-512.png" alt=""><span class="spine"></span><div class="cin"><span class="live"><i></i>مباشر</span><div><img class="wm" src="img/wordmark-white.png" alt="">'+
    '<p>'+esc(h.cover)+'</p><div class="cstats">'+h.stats.map(function(x){return '<span><b dir="ltr">'+esc(x[0])+'</b><small>'+esc(x[1])+'</small></span>'}).join("")+'</div></div></div></div>'+
    '</div><div class="shadow"></div></div></div></div></section>'}
function marqueeNew(P){var row=P.home.marquee.concat(P.home.marquee).map(function(t){return '<span>'+esc(t)+'<b aria-hidden="true">✦</b></span>'}).join("");
  return '<div class="marquee" aria-hidden="true"><div class="mtrack">'+row+row+'</div></div>'}
function journeyNew(P){var h=P.home.journey, items=P.steps;
  return '<section id="journey" class="journey"><div class="jpin"><div class="wrap"><div class="head"><div><span class="eyebrow">— '+esc(h.eyebrow)+'</span><h2>'+esc(h.title)+'</h2></div></div></div>'+
    '<div class="jtrack">'+items.map(function(it,k){return '<article class="jcard'+(k===0?" lit":"")+'"><span class="jn" aria-hidden="true">'+(k+1)+'</span><span class="st">المحطة '+arNum(k+1)+'</span><div><h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p></div></article>'}).join("")+
    '<div class="jcard go"><p>'+esc(h.go)+'</p><a class="btn acc" href="request.html">'+esc(h.button)+'</a></div></div>'+
    '<div class="ship" aria-hidden="true"><svg viewBox="0 0 1200 40" preserveAspectRatio="none"><path class="wv" d="M0 20 C 100 0, 200 40, 300 20 S 500 0, 600 20 S 800 40, 900 20 S 1100 0, 1200 20"/></svg><div class="trailw"><svg viewBox="0 0 1200 40" preserveAspectRatio="none"><path class="wv2" d="M0 20 C 100 0, 200 40, 300 20 S 500 0, 600 20 S 800 40, 900 20 S 1100 0, 1200 20"/></svg></div><img src="'+SHIP+'" alt=""></div></div></section>'}
function arNum(n){return String(n).replace(/\d/g,function(d){return "٠١٢٣٤٥٦٧٨٩"[d]})}
function bigText(t){return '<p class="bigtext">'+String(t).split(/\s+/).map(function(w){return '<span>'+esc(w)+' </span>'}).join("")+'</p>'}
function worksItems(){var k=secOf("works");return k<0?[]:vis(C.sections[k].data.items).filter(function(it){return it.title||it.img||it.file||it.link})}
function worksCats(){var k=secOf("works");return k<0?[]:String(C.sections[k].data.cats||"").split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean)}
/* أعمالنا: صورة، مقطع، مستند، أو رابط. الضغط يفتح العمل كبير (WBOX) */
var WITEMS=[], KIND_IC={video:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/></svg>',
  document:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>',
  link:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>'};
function workFig(it){
  var i=WITEMS.indexOf(it); if(i<0){WITEMS.push(it);i=WITEMS.length-1}
  var kind=it.kind||"image";
  return '<figure class="work k-'+kind+'"'+(it.cat?' data-cat="'+esc(it.cat)+'"':'')+'><button type="button" class="wopen" data-wi="'+i+'" aria-label="عرض '+esc(it.title||"العمل")+'"><span class="wimg">'+
    (it.img?'<img data-work="'+esc(it.img)+'" alt="" loading="lazy">':'<span class="wkic">'+(KIND_IC[kind]||KIND_IC.link)+'</span>')+
    (kind==="video"&&it.img?'<span class="wplay">'+KIND_IC.video+'</span>':'')+'</span></button>'+
    '<figcaption>'+(it.title?'<h3>'+esc(it.title)+'</h3>':'')+(it.text?'<p>'+esc(it.text)+'</p>':'')+'</figcaption></figure>'}
function embedOf(u){u=String(u||"").trim();var m;
  if((m=u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/)))return "https://www.youtube.com/embed/"+m[1];
  if((m=u.match(/vimeo\.com\/(\d+)/)))return "https://player.vimeo.com/video/"+m[1];
  if((m=u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/)))return "https://drive.google.com/file/d/"+m[1]+"/preview";
  if((m=u.match(/tiktok\.com\/.*\/video\/(\d+)/)))return "https://www.tiktok.com/embed/v2/"+m[1];
  if((m=u.match(/instagram\.com\/(?:p|reel|tv)\/([\w-]+)/)))return "https://www.instagram.com/p/"+m[1]+"/embed";
  if(/^https:\/\/.+\.pdf(\?|$)/i.test(u))return u;
  return "";
}
function wbox(i){
  var it=WITEMS[i]; if(!it)return;
  var d=$("wbox"); if(!d){d=document.createElement("dialog");d.id="wbox";d.className="wbox";d.setAttribute("aria-labelledby","wbox-t");document.body.appendChild(d);
    d.addEventListener("click",function(e){if(e.target===d||e.target.closest(".wx"))d.close();var nv=e.target.closest("[data-wmove]");if(nv)wbox((+d.dataset.i+ +nv.dataset.wmove+WITEMS.length)%WITEMS.length)});
    d.addEventListener("keydown",function(e){if(e.key==="ArrowLeft"){e.preventDefault();wbox((+d.dataset.i+1)%WITEMS.length)}if(e.key==="ArrowRight"){e.preventDefault();wbox((+d.dataset.i-1+WITEMS.length)%WITEMS.length)}});
    d.addEventListener("close",function(){var f=d.querySelector("iframe");if(f)f.src="about:blank"})}
  d.dataset.i=i;
  var kind=it.kind||"image", link=String(it.link||"").trim(), emb=embedOf(link), media="";
  if(kind==="image"&&it.img)media='<img data-work="'+esc(it.img)+'" alt="'+esc(it.title||"")+'">';
  else if((kind==="video"||kind==="document")&&emb)media='<iframe src="'+esc(emb)+'" title="'+esc(it.title||"")+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>';
  else if(kind==="document"&&it.file)media='<iframe data-doc="'+esc(it.file)+'" title="'+esc(it.title||"")+'"></iframe>';
  else if(it.img)media='<img data-work="'+esc(it.img)+'" alt="'+esc(it.title||"")+'">';
  else media='<span class="wkic">'+(KIND_IC[kind]||KIND_IC.link)+'</span>';
  var go=/^https?:\/\//i.test(link)?'<a class="btn line sm" href="'+esc(link)+'" target="_blank" rel="noopener">'+KIND_IC.link+esc(it.linkText||"رابط العمل")+'</a>':
    (kind==="document"&&it.file?'<button type="button" class="btn line sm" data-docopen="'+esc(it.file)+'">'+KIND_IC.document+'فتح الملف</button>':'');
  d.innerHTML='<div class="wbin"><button type="button" class="wx" aria-label="إغلاق">×</button><div class="wmedia'+(media.indexOf("<iframe")===0?" fr":"")+'">'+media+'</div>'+
    '<h2 id="wbox-t">'+esc(it.title||"")+'</h2>'+(it.text?'<p>'+esc(it.text)+'</p>':'')+
    '<div class="wnav"><div class="wmv"><button type="button" class="rb" data-wmove="-1" aria-label="العمل السابق"'+(WITEMS.length<2?" disabled":"")+'>'+ARROWR+'</button><span dir="ltr">'+(i+1)+' / '+WITEMS.length+'</span><button type="button" class="rb" data-wmove="1" aria-label="العمل التالي"'+(WITEMS.length<2?" disabled":"")+'>'+ARROW+'</button></div>'+go+'</div></div>';
  if(!d.open){if(d.showModal)d.showModal();else d.setAttribute("open","")}
  loadWorks(d); loadDocs(d);
}
/* ملفات المستندات المرفوعة (PDF) تنقرا من works/معرّف وتنعرض داخل النافذة */
var DCACHE={};
function docData(id){
  if(DCACHE[id])return Promise.resolve(DCACHE[id]);
  var FBC=CFG.firebase||{}, url="https://firestore.googleapis.com/v1/projects/"+FBC.projectId+"/databases/(default)/documents/works/"+id+"?key="+encodeURIComponent(FBC.apiKey);
  return (window.WaraqAC?WaraqAC.headers({}):Promise.resolve({})).then(function(h){return fetch(url,{headers:h})}).then(function(r){return r.ok?r.json():null}).then(function(d){
    var s=d&&d.fields&&d.fields.data&&d.fields.data.stringValue; if(!s||!/^data:application\/pdf;base64,/.test(s))throw new Error("no doc");
    var b=atob(s.split(",")[1]), a=new Uint8Array(b.length); for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
    return DCACHE[id]=URL.createObjectURL(new Blob([a],{type:"application/pdf"}));
  });
}
function loadDocs(root){each(root.querySelectorAll("iframe[data-doc]"),function(f){if(/^[A-Za-z0-9_-]{1,40}$/.test(f.dataset.doc))docData(f.dataset.doc).then(function(u){f.src=u}).catch(function(){f.replaceWith(Object.assign(document.createElement("p"),{className:"wempty",textContent:"ما قدرنا نفتح الملف الحين."}))})})}
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-wi]"); if(b){wbox(+b.dataset.wi);return}
  var o=e.target.closest&&e.target.closest("[data-docopen]"); if(o)docData(o.dataset.docopen).then(function(u){window.open(u,"_blank","noopener")});
});
var BRAND_IC={
  wa:'<path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.66-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37A9.86 9.86 0 0 1 2.16 12C2.16 6.55 6.6 2.12 12.06 2.12c2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.89-9.89 9.89m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.33 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41"/>',
  ig:'<path d="M12 0C8.74 0 8.33.02 7.05.07 5.78.13 4.9.33 4.14.63c-.79.3-1.46.72-2.12 1.38A5.86 5.86 0 0 0 .63 4.14C.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.3.79.72 1.46 1.38 2.12a5.86 5.86 0 0 0 2.13 1.38c.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.86 5.86 0 0 0 2.12-1.38 5.86 5.86 0 0 0 1.38-2.12c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.86 5.86 0 0 0-1.38-2.13A5.86 5.86 0 0 0 19.86.63c-.76-.3-1.64-.5-2.91-.56C15.67.01 15.26 0 12 0zm0 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.72 3.72 0 0 1-1.38-.9 3.72 3.72 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41 1.27-.06 1.65-.07 4.85-.07zM12 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm7.85-10.4a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0z"/>',
  tt:'<path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>',
  x:'<path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.64 7.58H.48l8.6-9.83L0 1.15h7.59l5.24 6.93zm-1.29 19.5h2.04L6.48 3.24H4.3z"/>'
};
function bIcon(k){return '<svg class="bic" viewBox="0 0 24 24" aria-hidden="true">'+BRAND_IC[k]+'</svg>'}
function contactPage(P){var c=P.contact, b=C.brand||{}, chans=[], mailOk=/^[^s@]+@[^s@]+.[^s@]+$/.test(String(b.email||""));
  if(hasWA)chans.push({k:"wa",name:"واتساب",h:"+"+WA.replace(/^(\d{3})(\d{2})(\d{3})(\d{4})$/,"$1 $2 $3 $4"),url:"https://wa.me/"+WA,cls:"c1"});
  vis(b.socials).filter(function(x){return x.url}).forEach(function(x){var u=String(x.url).toLowerCase(),k=u.indexOf("instagram")>-1?"ig":u.indexOf("tiktok")>-1?"tt":/(^|\/\/|\.)(x|twitter)\.com/.test(u)?"x":"";
    if(k)chans.push({k:k,name:x.name||socName(x.url),h:b.handle||"",url:safeUrl(x.url),cls:["c2","c3","c4"][chans.length%3]})});
  chans.forEach(function(x,i){x.cls=["c1","c2","c3","c4"][i%4]});
  return '<section class="ct-fast"><div class="wrap"><div class="fastcard"><div class="fglow"></div><div class="fbody"><span class="eyebrow">'+esc(c.fast.eyebrow)+'</span><h2>'+esc(c.fast.title)+'</h2><p>'+esc(c.fast.text)+'</p>'+
      '<span class="mag"><a class="btn acc big" href="request.html">'+esc(c.fast.button)+ic("ul","ul")+'</a></span></div>'+
      '<div class="env" aria-hidden="true">'+[0,1,2].map(function(k){return '<div class="letter" style="--k:'+k+'"><i style="width:70%"></i><i style="width:90%"></i><i style="width:60%"></i><i style="width:80%"></i></div>'}).join("")+'<div class="ebox"></div><div class="eflap"></div></div></div></div></section>'+
    (chans.length||mailOk?'<section class="ct-ch"><div class="wrap"><div class="head1"><span class="eyebrow">'+esc(c.channels.eyebrow)+'</span><h2>'+esc(c.channels.title)+'</h2></div><div class="chgrid">'+
      chans.map(function(x,i){return '<a class="chan '+x.cls+'" href="'+esc(x.url)+'" target="_blank" rel="noopener" style="--rt:'+(i%2?1.5:-1.5)+'deg" aria-label="'+esc(x.name)+'">'+ic("ul","ul")+'<div>'+bIcon(x.k)+'<p dir="ltr">'+esc(x.h)+'</p></div></a>'}).join("")+
      (mailOk?'<a class="chan cmail" href="mailto:'+esc(b.email)+'" aria-label="البريد الإلكتروني: '+esc(b.email)+'">'+ic("ul","ul")+'<div><svg class="bic mail" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3.5 6.5 8.5 7 8.5-7"/></svg><span class="mtxt"><b>البريد الإلكتروني</b><p dir="ltr">'+esc(b.email)+'</p></span></div></a>':'')+'</div></div></section>':'')+
    '<section class="ct-sup"><div class="wrap"><form class="supcard" id="sup-inline" novalidate><div class="sh"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.93 4.93 4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M4.93 19.07l4.24-4.24"/></svg><h2>'+esc(c.support.title)+'</h2></div><p>'+esc(c.support.text)+'</p>'+
      '<div class="sgrid"><input id="si-name" placeholder="اسمك" aria-label="اسمك" maxlength="80" autocomplete="name"><input id="si-contact" placeholder="جوالك أو بريدك" aria-label="جوالك أو بريدك" dir="ltr" maxlength="120"><textarea id="si-msg" placeholder="وش المشكلة أو السؤال؟" aria-label="وش المشكلة أو السؤال؟" maxlength="1500"></textarea></div>'+
      '<p class="sout" id="si-out" role="status"></p><button type="submit" class="sbtn">إرسال</button></form></div></section>'+
    '<section class="ct-who"><div class="wrap"><div class="whogrid">'+c.who.map(function(a,k){return '<div class="who"><span class="wico">'+ic(["pen","store","mega"][k])+'</span><h3>'+esc(a.title)+'</h3><p>'+esc(a.text)+'</p><a href="'+esc(a.href)+'">'+esc(a.link)+' ←</a></div>'}).join("")+'</div>'+
      '<a class="pnote" href="privacy.html">'+ic("check")+esc(c.note)+'</a></div></section>';
}
function buildMain(ctx,P){
  var out="", x;
  if(PG==="home"){
    out=heroNew(P);
    var wall=worksItems(), wf=wall.filter(function(x){return x.featured!==false}), wi=wf.length?wf:wall, wh=P.home.works, HS={};
    HS.marquee=function(){return marqueeNew(P)};
    HS.works=function(){return !wi.length?"":'<section id="works"><div class="wrap"><div class="wrow"><div class="head"><div><span class="eyebrow">— '+esc(wh.eyebrow)+'</span><h2>'+esc(wh.title)+'</h2><p class="hsub">'+esc(wh.lead)+'</p></div></div>'+
      '<div class="rail-btns"><button type="button" class="rb" data-rail="1" aria-label="الأعمال السابقة">'+ARROWR+'</button><button type="button" class="rb" data-rail="-1" aria-label="الأعمال التالية">'+ARROW+'</button><a class="allw" href="works.html">'+esc(wh.all)+ARROW+'</a></div></div>'+
      '<div class="works rail">'+wi.map(workFig).join("")+'</div></div></section>'};
    HS.journey=function(){return journeyNew(P)};
    HS.why=function(){return '<section id="why" class="whytext"><div class="wrap"><span class="eyebrow">— '+esc(P.home.why.eyebrow)+'</span>'+bigText(P.home.why.text)+blocksHTML("home:why")+'</div></section>'};
    HS.cta=function(){return ctaNew(P)};
    (P.homeOrder||[]).forEach(function(x){if(x&&!x.hidden&&HS[x.id])out+=HS[x.id]()});
  }else if(PG==="services"){
    out=phead("services");
    if((x=withHead("services",{}))){var sv=C.sections[x[1]];out+=R.services(sv,x[1],ctx)}
    if((x=withHead("cols",P.servicesWhy)))out+=R.cols(x[0],x[1],ctx);
    if((x=withHead("faq",P.faq)))out+=R.faq(x[0],x[1],ctx);
    out+=ctaNew(P);
  }else if(PG==="campaigns"){
    out=phead("campaigns");
    if((x=withHead("campaigns",P.campaignsHead)))out+=R.campaigns(x[0],x[1],ctx);
    if((x=withHead("faq",P.faq)))out+=R.faq(x[0],x[1],ctx);
    out+=ctaNew(P);
  }else if(PG==="works"){
    var items=worksItems(), cats=worksCats().filter(function(c){return items.some(function(it){return it.cat===c})}); items.forEach(function(it){if(it.cat&&cats.indexOf(it.cat)<0)cats.push(it.cat)});
    out=phead("works")+'<section class="wpage"><div class="wrap">'+(cats.length?'<div class="wfilter" role="group" aria-label="تصفية الأعمال"><button type="button" aria-pressed="true" data-wcat="">الكل</button>'+cats.map(function(c){return '<button type="button" aria-pressed="false" data-wcat="'+esc(c)+'">'+esc(c)+'</button>'}).join("")+'</div>':'')+
      (items.length?'<div class="works wgrid3">'+items.map(workFig).join("")+'</div>':'<p class="wempty">نجهّز أعمالنا للعرض قريبًا.</p>')+'</div></section>'+ctaNew(P);
  }else if(PG==="about"){
    var A=P.about;
    out=phead("about")+'<section class="story"><div class="wrap">'+bigText(A.story)+'</div></section>'+
      '<section class="vals"><div class="wrap"><div class="why">'+A.values.map(function(v){return '<div>'+ic(v.icon)+'<h3>'+esc(v.title)+'</h3><p>'+esc(v.text)+'</p></div>'}).join("")+'</div></div></section>'+
      '<section id="process" class="proc"><div class="wrap"><div class="head c"><div><span class="eyebrow">— '+esc(A.process.eyebrow)+'</span><h2>'+esc(A.process.title)+'</h2></div><p>'+esc(A.process.lead)+'</p></div>'+
      '<ol class="steps">'+P.steps.map(function(it,k){return '<li><span class="sn">المحطة '+arNum(k+1)+'</span><h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p></li>'}).join("")+'</ol></div></section>'+ctaNew(P);
  }else if(PG==="contact"){
    out=phead("contact")+contactPage(P);
  }else if(PG==="track"){
    out=phead("track")+'<section class="tpage"><div class="wrap"><div id="trk-page"></div></div></section>'+ctaNew(P);
  }else if(PG==="page"){
    var cp=customPage(P);
    if(!cp)out='<header class="phead grain"><div class="wrap"><h1>الصفحة غير موجودة</h1><p class="lead"><a class="btn" href="index.html">الرجوع للرئيسية</a></p></div></header>';
    else out='<header class="phead grain"><div class="blob b1"></div><div class="blob b2"></div><div class="wrap">'+(cp.eyebrow?'<span class="eyebrow ph-e">— '+esc(cp.eyebrow)+'</span>':'')+'<h1>'+words(cp.title||"",.1)+'</h1>'+(cp.lead?'<p class="lead">'+esc(cp.lead)+'</p>':'')+'</div></header>'+
      extraHTML(cp.sections,ctx)+ctaNew(P);
    return out;
  }else if(PG==="join"){
    var J=P.join, k=secOf("join");
    out=phead("join")+'<section class="jpage"><div class="wrap jgrid"><div class="jperks">'+J.perks.map(function(p,n){return '<div class="jp"><span>'+(n+1)+'</span><div><h3>'+esc(p.title)+'</h3><p>'+esc(p.text)+'</p></div></div>'}).join("")+'</div>'+
      (k>-1?'<div class="jform">'+R.join({id:C.sections[k].id,type:"join",data:Object.assign({},C.sections[k].data,{title:J.formTitle,sub:"",eyebrow:""})},k,ctx).replace(/^<section[^>]*><div class="wrap">/,"").replace(/<\/div><\/section>$/,"")+'</div>':'')+'</div></section>';
  }
  var X=extraHTML(((P.extra||{})[PG])||[],ctx), ORD=(P.order||{})[PG];
  if(Array.isArray(ORD)){
    /* أقسام الصفحة بالترتيب المحفوظ، والمخفي ما يطلع، وعناصر كل قسم داخله */
    var parts=out.split(/(?=<section[\s>]|<header class="phead)/), head0="", by={}, rest=[];
    parts.forEach(function(h){var id=secId(h);if(id==="head")head0+=h;else if(id&&!by[id])by[id]=h;else rest.push(h)});
    out=head0; var put=false;
    ORD.forEach(function(o){if(!o||o.hidden||!by[o.id])return;if(o.id==="cta"&&X){out+=X;put=true}out+=o.id==="cta"?by[o.id]:addB(by[o.id],PG+":"+o.id)});
    out+=rest.join("");
    if(X&&!put)out+=X;
    return out;
  }
  if(X){var cta=ctaNew(P),ix=out.lastIndexOf(cta);out=ix>-1?out.slice(0,ix)+X+out.slice(ix):out+X}
  return out;
}
function secId(h){
  if(/^<header class="phead/.test(h))return "head";
  var m=h.match(/^<section[^>]*class="([^"]*)"/), c=m?m[1]:"";
  var MAP={stack:"stack",whys:"why",faqs:"faq",ctaw:"cta",wpage:"grid",story:"story",vals:"values",proc:"process","ct-fast":"fast","ct-ch":"channels","ct-sup":"support","ct-who":"who",tpage:"track",jpage:"join"};
  var k=c.split(/\s+/).filter(function(x){return MAP[x]})[0]; if(k)return MAP[k];
  if(/class="crow"/.test(h))return "campaigns";
  return "";
}
function addB(h,key){var b=blocksHTML(key);if(!b)return h;var i=h.lastIndexOf('</div></section>');return i>-1?h.slice(0,i)+b+h.slice(i):h+b}
/* أقسام مضافة من الإدارة (نص حر، آراء، أسئلة، بطاقات، خطوات، شريط دعوة) */
var XTYPES={text:1,quotes:1,faq:1,cols:1,steps:1,band:1,free:1};
R.free=function(s,i,ctx){var d=s.data||{};return wrapSec(s,i,(d.title||d.sub?head(0,d,true):'')+'<div class="xblocks free">'+blocksOf(d.items)+'</div>')};
function extraHTML(list,ctx){return (list||[]).map(function(s,n){if(!s||s.hidden||!XTYPES[s.type]||!R[s.type])return "";var x={id:s.id||("x"+n),type:s.type,data:s.data||{}};try{return s.type==="steps"?wrapSec(x,900+n,head(0,x.data,true)+stepsList(vis(x.data.items))):R[s.type](x,900+n,ctx)}catch(e){return ""}}).join("")}
function customPage(P){var q=new URLSearchParams(location.search).get("p")||"";return (P.custom||[]).filter(function(c){return c&&!c.hidden&&String(c.slug||"")===q})[0]||null}
function footNew(P){
  var b=(C&&C.brand)||{};
  // أيقونات التواصل (واتساب، البريد، الحسابات) وبعدها روابط الأقسام الإضافية (مثل مجلة وَرَق). اللي مخفي من الإدارة ما يطلع
  var it=contactItems(b);
  vis(b.footBlocks).forEach(function(bl){vis(bl.items).filter(function(x){return x.url}).forEach(function(x){var ic=socIcon(x.url);
    it.push({href:safeUrl(x.url),icon:ic===IC.link?IC.book:ic,label:String(x.name||"").trim()||String(bl.title||"").trim()||socName(x.url),ext:/^https?:/i.test(x.url)})})});
  var soc=it.length?'<div class="fsoc">'+it.map(function(x){return '<a href="'+esc(x.href)+'"'+(x.ext?' target="_blank" rel="noopener"':'')+' aria-label="'+esc(x.label)+'" title="'+esc(x.label)+'">'+x.icon+'</a>'}).join("")+'</div>':'';
  var ctry=b.noCountry?"":(String(b.country||"").trim()||"المملكة العربية السعودية");
  return '<footer class="sfoot" data-sec="brand"><div class="wrap ftop"><div class="fid"><a class="brand" href="index.html" aria-label="رحلة ورق للدعاية والإعلان — الرئيسية"><img class="mk" src="img/mark-192.png" alt="" width="44" height="44"><img class="logo" src="img/wordmark-blue.png" alt="رحلة ورق" width="42" height="44"></a>'+
    '<div class="fcopy"><p>'+esc(P.copyright)+' '+new Date().getFullYear()+'</p>'+(ctry?'<p class="fctry">'+esc(ctry)+'</p>':'')+'</div></div>'+soc+'</div>'+
    '<div class="wrap fbot"><nav aria-label="روابط الموقع">'+P.foot.filter(function(l){var n=(P.nav||[]).filter(function(x){return x[0]===l[0]})[0];return !(n&&((P.pages||{})[n[2]]||{}).hideNav)&&!(l[0]==="join.html"&&((P.pages||{}).join||{}).hideNav)}).concat((P.custom||[]).filter(function(c){return c&&!c.hidden&&c.showNav&&c.slug}).map(function(c){return ["page.html?p="+encodeURIComponent(c.slug),c.nav||c.title||""]})).map(function(l){return '<a href="'+l[0]+'"'+(l[2]?' class="dim"':'')+'>'+esc(l[1])+'</a>'}).join("")+'</nav></div></footer>';
}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-wcat]");if(!b)return;var c=b.dataset.wcat;
  each(document.querySelectorAll("[data-wcat]"),function(x){x.setAttribute("aria-pressed",x===b)});
  each(document.querySelectorAll(".wgrid3 .work"),function(w){w.hidden=!!c&&w.dataset.cat!==c})});
/* «دعم فني» في صفحة تواصل معنا: نفس رسالة الدعم الفني (تنحفظ في «الدعم الفني» في الإدارة) */
document.addEventListener("submit",function(e){
  if(e.target.id!=="sup-inline")return; e.preventDefault();
  var out=$("si-out"), dn=$("sup-name"), dc=$("sup-contact"), dm=$("sup-msg"), f=document.querySelector(".sup-dlg form");
  if(!f){out.textContent="ما قدرنا نرسل الحين. راسلنا على حساباتنا.";return}
  dn.value=$("si-name").value;dc.value=$("si-contact").value;dm.value=$("si-msg").value;
  var so=$("sup-out"); so.textContent="";
  var ob=new MutationObserver(function(){if(so.className==="sup-err"&&so.textContent){out.className="sout err";out.textContent=so.textContent;ob.disconnect();mo.disconnect()}});
  var mo=new MutationObserver(function(ms){ms.forEach(function(m){each(m.addedNodes,function(n){if(n.classList&&n.classList.contains("sup-toast")){e.target.reset();out.className="sout ok";out.textContent="وصلت رسالتك، نرد عليك على جوالك أو بريدك.";ob.disconnect();mo.disconnect()}})})});
  ob.observe(so,{childList:true,characterData:true,subtree:true,attributes:true});mo.observe(document.body,{childList:true});
  out.className="sout";out.textContent="جارٍ الإرسال…";
  if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event("submit",{cancelable:true}));
});

/* ---------- أسفل الموقع (الكولوفون): روابط سريعة، التواصل، «اترك رقمك» ---------- */
var IC={
  wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.3-2-.9-.9.8a4 4 0 0 1-2.4-2.4l.8-.9-.9-2z"/></svg>',
  ig:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.8 7.2h.01"/></svg>',
  tt:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.4 2.6 2.2 4.3 5 4.5"/></svg>',
  x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.5h4L19.5 19.5h-4z"/><path d="M19 5l-6.3 6.8M11.3 12.6L5 19"/></svg>',
  sc:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c3 0 4.6 2.2 4.6 4.8v2.4l1.9.8-1.5 1.2c.5 1.4 1.7 2.3 3 2.6-.9 1-2.4 1-3.4 1.3-.6 1-1.7 2.2-4.6 2.2s-4-1.2-4.6-2.2c-1-.3-2.5-.3-3.4-1.3 1.3-.3 2.5-1.2 3-2.6L5.5 12l1.9-.8V8.8C7.4 6.2 9 4 12 4z"/></svg>',
  yt:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/></svg>',
  mail:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13"/><path d="M4 6l8 7 8-7"/></svg>',
  book:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13"/></svg>',
  link:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
};
function socIcon(u){u=String(u||"").toLowerCase();return /^mailto:/.test(u)?IC.mail:/wa\.me|whatsapp/.test(u)?IC.wa:u.indexOf("instagram")>-1?IC.ig:u.indexOf("tiktok")>-1?IC.tt:/(^|\/\/|\.)(x|twitter)\.com/.test(u)?IC.x:u.indexOf("snapchat")>-1?IC.sc:/youtu/.test(u)?IC.yt:IC.link}
function socName(u){u=String(u||"").toLowerCase();return /^mailto:/.test(u)?"البريد":/wa\.me|whatsapp/.test(u)?"واتساب":u.indexOf("instagram")>-1?"إنستقرام":u.indexOf("tiktok")>-1?"تيك توك":/(^|\/\/|\.)(x|twitter)\.com/.test(u)?"إكس":u.indexOf("snapchat")>-1?"سناب شات":/youtu/.test(u)?"يوتيوب":"رابط"}
/* أيقونات الحسابات (في القائمة) */
/* عناصر «تواصل معنا» والأقسام الإضافية — نفسها أسفل الموقع وفي القائمة */
function contactItems(b){
  var ct=[];
  if(hasWA)ct.push({href:wa("السلام عليكم، أرغب بالاستفسار عن خدمات وكالة "+(String(b.name||"").trim()||"رحلة ورق")+"."),icon:IC.wa,label:"واتساب",ext:1});
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.email||"")))ct.push({href:"mailto:"+b.email,icon:IC.mail,label:b.email,ltr:1});
  vis(b.socials).filter(function(x){return x.url}).forEach(function(x){ct.push({href:safeUrl(x.url),icon:socIcon(x.url),label:String(x.name||"").trim()||socName(x.url),ext:/^https?:/i.test(x.url),ltr:/^mailto:/i.test(x.url)&&!String(x.name||"").trim()})});
  return ct;
}
function blockItems(bl){return vis(bl.items).filter(function(x){return x.url}).map(function(x){
  return {href:safeUrl(x.url),icon:socIcon(x.url),label:String(x.name||"").trim()||socName(x.url),ext:/^https?:/i.test(x.url)}})}
function iconRow(items){return '<div class="dsoc">'+items.map(function(it){return '<a href="'+esc(it.href)+'"'+(it.ext?' target="_blank" rel="noopener"':'')+' aria-label="'+esc(it.label)+'" title="'+esc(it.label)+'">'+it.icon+'</a>'}).join("")+'</div>'}
/* القائمة: أيقونات «تواصل معنا» وأقسامك، إلا اللي مخفي من القائمة */
function socIcons(){
  var b=C.brand||{}, out="", ct=b.contactNoMenu?[]:contactItems(b);
  if(ct.length)out+=iconRow(ct);
  vis(b.footBlocks).forEach(function(bl){if(bl.noMenu)return;var it=blockItems(bl);if(it.length)out+=(bl.title?'<p class="dsh">'+esc(bl.title)+'</p>':'')+iconRow(it)});
  return out;
}
function footerHTML(){
  var b=C.brand||{}, H=PAGE==="about"?((HB&&HB.sections)||[]):C.sections;
  var has=function(t){return H.some(function(s){return s.type===t&&!s.hidden})};
  var ql=[["index.html","الرئيسية"]];
  if(AB&&String(AB.menu||"").trim())ql.push(["about.html",AB.menu]);
  if(has("services"))ql.push(["services.html","الخدمات"]);
  if(has("campaigns"))ql.push(["campaigns.html","الحملات الجاهزة"]);
  if(has("join"))ql.push(["join.html","انضم كمسوق"]);
  ql.push(["request.html",b.cta||"اطلب خدمة"],["privacy.html","سياسة الخصوصية"]);
  var ct=contactItems(b);
  var names=b.footNames===true;
  var block=function(title,items){if(!items.length)return "";
    return '<div class="cblk"><h2>'+esc(title)+'</h2><ul class="cct'+(names?'':' ionly')+'">'+items.map(function(it){
      return '<li><a href="'+esc(it.href)+'"'+(it.ext?' target="_blank" rel="noopener"':'')+(names?'':' aria-label="'+esc(it.label)+'" title="'+esc(it.label)+'"')+'><span class="ci">'+it.icon+'</span>'+
        (names?(it.ltr?'<bdi dir="ltr">'+esc(it.label)+'</bdi>':'<span>'+esc(it.label)+'</span>'):'')+'</a></li>'}).join("")+'</ul></div>'};
  var extra=vis(b.footBlocks).map(function(bl){return block(bl.title||"",blockItems(bl))}).join("");
  return '<footer class="colo" data-sec="brand"><div class="wrap"><div class="cgrid">'+
    '<div class="cbrand"><img src="img/wordmark-white.png" alt="'+esc(b.name)+'" width="78" height="64"><p>'+esc(b.tagline)+'</p>'+(b.handle?'<span class="handle">'+esc(b.handle)+'</span>':'')+'</div>'+
    '<nav class="cblk" aria-label="روابط سريعة"><h2>روابط سريعة</h2><ul class="cql">'+ql.map(function(x){return '<li><a href="'+x[0]+'">'+esc(x[1])+'</a></li>'}).join("")+'<li><button type="button" data-trk>تتبّع طلبك</button></li></ul></nav>'+
    '<div class="cside">'+block(b.contactTitle||"تواصل معنا",ct)+extra+'</div>'+
    '</div><div class="cbase"><span>'+(b.year?'© '+esc(b.year)+' ':'')+esc(b.name)+'</span>'+(b.domain?'<span class="handle">'+esc(b.domain)+'</span>':'')+'<img class="cmark" src="img/mark-192.png" alt="" width="48" height="48"></div></div></footer>';
}

/* زر «دعم فني» يختفي لما يوصل الزائر لآخر سطر في الموقع، عشان ما يزحم الشعار */
var bo=null;
function watchBase(){
  var el=document.querySelector(".cbase"); if(!el||!("IntersectionObserver" in window))return;
  if(bo)bo.disconnect();
  bo=new IntersectionObserver(function(es){document.documentElement.classList.toggle("atbase",es[0].isIntersecting)});
  bo.observe(el);
}

/* ---------- الحركة مع التمرير: شريط التقدّم، الرأس، ميلان الكتاب، الرحلة الأفقية، النص الكبير، الخط الزمني ---------- */
var fxOn=false, ticking=false;
function fx(){
  var R2=document.documentElement;
  var book=document.querySelector(".book3d"), hero=document.querySelector(".hero"), hg=document.querySelector(".hgrid");
  if(book&&hero&&!REDUCE&&matchMedia("(hover:hover)").matches)hero.onmousemove=function(e){var r=hero.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;
    book.style.setProperty("--ry",(-15+x*23)+"deg");book.style.setProperty("--rx",(-y*12)+"deg")};
  each(document.querySelectorAll(".scard"),function(c){if(REDUCE||PREVIEW)return;
    c.onmousemove=function(e){var r=c.getBoundingClientRect();c.style.setProperty("--ty",((e.clientX-r.left)/r.width-.5)*14+"deg");c.style.setProperty("--tx",-((e.clientY-r.top)/r.height-.5)*14+"deg")};
    c.onmouseleave=function(){c.style.setProperty("--tx","0deg");c.style.setProperty("--ty","0deg")}});
  if(!REDUCE&&!PREVIEW&&matchMedia("(hover:hover)").matches)each(document.querySelectorAll(".mag"),function(m){
    m.onmousemove=function(e){var r=m.getBoundingClientRect();m.style.translate=((e.clientX-r.left-r.width/2)*.3)+"px "+((e.clientY-r.top-r.height/2)*.3)+"px"};
    m.onmouseleave=function(){m.style.translate="0 0"}});
  each(document.querySelectorAll(".aud"),function(a){var on=a.querySelector('[aria-selected="true"]');if(on)pill(a,on)});
  var jr=document.querySelector(".journey"), big=document.querySelector(".bigtext"), st=document.querySelector(".steps");
  var wide=matchMedia("(min-width:861px)").matches;
  if(jr){var tr=jr.querySelector(".jtrack");
    if(!PREVIEW){tr.style.overflowX="";tr.style.scrollSnapType="";R2.classList.add("js-journey");jr.style.height=Math.round(window.innerHeight+Math.max(0,tr.scrollWidth-window.innerWidth))+"px"}
    else{R2.classList.remove("js-journey");jr.style.height="";tr.style.transform="";tr.style.overflowX="auto";tr.style.scrollSnapType="x mandatory";each(tr.children,function(x){x.style.scrollSnapAlign="center"})}}
  if(big&&!REDUCE)R2.classList.add("js-scrolltext");
  if(!fxOn){fxOn=true;
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",function(){clearTimeout(fx.t);fx.t=setTimeout(fx,150)});
  }
  onScroll();
}
function pill(a,b){var p=a.querySelector(".pill");if(!p)return;p.style.width=b.offsetWidth+"px";p.style.left=b.offsetLeft+"px"}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-rail]");if(!b)return;var r=b.closest("section").querySelector(".rail");if(r)r.scrollBy({left:+b.dataset.rail*r.clientWidth*.8,behavior:REDUCE?"instant":"smooth"})});
function onScroll(){if(ticking)return;ticking=true;requestAnimationFrame(function(){ticking=false;paint()})}
function prog(el,a,b){var r=el.getBoundingClientRect(),h=window.innerHeight;return Math.max(0,Math.min(1,(a*h-r.top)/(r.height+(b-a)*h)))}
function paint(){
  var R2=document.documentElement, y=window.scrollY, H=R2.scrollHeight-window.innerHeight;
  R2.style.setProperty("--p",H>0?(y/H).toFixed(4):0);
  R2.classList.toggle("solid",y>40);
  var jr=document.querySelector(".journey");
  if(jr&&R2.classList.contains("js-journey")){var tr=jr.querySelector(".jtrack"), r=jr.getBoundingClientRect(), span=jr.offsetHeight-window.innerHeight, p=span>0?Math.max(0,Math.min(1,-r.top/span)):0;
    tr.style.transform="translateX("+(p*Math.max(0,tr.scrollWidth-window.innerWidth))+"px)";jr.style.setProperty("--jp",p.toFixed(4));
    var shp=jr.querySelector(".ship img"),tw=jr.querySelector(".trailw");if(shp){shp.style.right=(4+84*p)+"%";if(!REDUCE)shp.style.transform="translateY("+(Math.sin(p*Math.PI*8)*6).toFixed(2)+"px) rotate("+(Math.cos(p*Math.PI*8)*6).toFixed(2)+"deg)"}if(tw)tw.style.width=(p*100)+"%";
    var cards=tr.querySelectorAll(".jcard:not(.go)");each(cards,function(c,k){c.classList.toggle("lit",k===0||p>=k/cards.length-.02)})}
  else if(jr){jr.style.setProperty("--jp",prog(jr,.9,.1).toFixed(4))}
  if(REDUCE)return;
  var hg=document.querySelector(".hgrid"), hero=document.querySelector(".hero");
  if(hg&&hero){var hp=Math.min(1,Math.max(0,y/hero.offsetHeight));hg.style.transform="translateY("+(hp*160)+"px)";hg.style.opacity=Math.max(0,1-hp/.8);
    var tm=hero.querySelector(".trm");if(tm)tm.style.strokeDashoffset=(1-(.15+.85*Math.min(1,hp/.6))).toFixed(4)}
  var big=document.querySelector(".bigtext");
  // الكلمات تنوّر من لما يوصل أعلى الفقرة ٨٥٪ من الشاشة لين ٤٠٪، وتبقى منوّرة بعدها
  // (prog القديمة تعطي صفر للفقرات القصيرة على الشاشات الكبيرة، فكان الكلام يبقى باهت)
  if(big&&R2.classList.contains("js-scrolltext")){var bh=window.innerHeight, bp=Math.max(0,Math.min(1,(.85*bh-big.getBoundingClientRect().top)/(.45*bh))), ws=big.children, n=ws.length;
    each(ws,function(w,k){w.style.setProperty("--o",Math.max(.15,Math.min(1,.15+(bp*n-k)*.85)).toFixed(3))})}
  each(document.querySelectorAll(".steps"),function(st){st.style.setProperty("--sp",prog(st,.6,.0).toFixed(4))});
  each(document.querySelectorAll(".wgrid"),function(g){var r=g.getBoundingClientRect(),h=window.innerHeight,wp=Math.max(0,Math.min(1,(.85*h-r.top)/(r.height+.35*h))),cs=g.children,n=cs.length;
    each(cs,function(c,k){c.style.setProperty("--lit",Math.max(0,Math.min(1,(wp-k/n)*n)).toFixed(3))})});
  var stk=document.querySelector(".stack");
  if(stk){var sr=stk.getBoundingClientRect(),span=Math.max(1,stk.offsetHeight-window.innerHeight),sp=Math.max(0,Math.min(1,-sr.top/span)),ch=stk.querySelectorAll(".chap"),tot=ch.length;
    each(ch,function(c,k){var a=k/tot,t=sp<=a?0:(sp-a)/(1-a);c.style.setProperty("--sc",(1-t*(tot-k)*.04).toFixed(4))})}
}

/* ---------- drawer ---------- */
var REDUCE=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
function drawer(open,refocus){
  var d=$("drawer"), b=document.querySelector(".burger"), R2=document.documentElement; if(!d)return;
  if(open){d.hidden=false;void d.offsetWidth;R2.classList.add("dopen");if(b)b.setAttribute("aria-expanded","true");var f=d.querySelector(".dclose");if(f)f.focus({preventScroll:true});return}
  if(!R2.classList.contains("dopen"))return;
  R2.classList.remove("dopen");if(b)b.setAttribute("aria-expanded","false");
  setTimeout(function(){if(!R2.classList.contains("dopen"))d.hidden=true},REDUCE?0:420);
  if(refocus&&b)b.focus({preventScroll:true});
}
document.addEventListener("click",function(e){
  if(!e.target.closest)return;
  if(e.target.closest(".burger")){drawer(true);return}
  if(e.target.closest(".dclose")||e.target.id==="drawer"){drawer(false,true);return}
  if(e.target.closest(".drawer a,.drawer [data-trk]"))drawer(false,false);
});
document.addEventListener("keydown",function(e){
  if(!document.documentElement.classList.contains("dopen"))return;
  if(e.key==="Escape"){drawer(false,true);return}
  if(e.key==="Tab"){var f=$("drawer").querySelectorAll("a,button"),a=f[0],z=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
});

/* ---------- الحركة: كل قسم يدخل، والقلم يمرّ على عنوانه ---------- */
if(!REDUCE&&!PREVIEW&&"IntersectionObserver" in window)document.documentElement.classList.add("anim");
var RV_SEL=".scard,.card,.strip a,.why>div,.steps li,.work,.quotes figure";
var ro=null;
function reveal(){
  if(!document.documentElement.classList.contains("anim"))return;
  if(ro)ro.disconnect();
  ro=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");ro.unobserve(e.target)}})},{rootMargin:"0px 0px -10% 0px"});
  each(document.querySelectorAll("main section,.phead"),function(s){
    each(s.querySelectorAll(RV_SEL),function(el,k){el.style.setProperty("--k",Math.min(k%6,5))});
    ro.observe(s);
  });
}

/* ---------- tabs (event delegation so it survives re-rendering) ---------- */
function setTab(tl,b,focus){
  var tabsEls=tl.querySelectorAll("[role=tab]");
  each(tabsEls,function(t){var on=t===b;t.setAttribute("aria-selected",on);t.tabIndex=on?0:-1;var p=$(t.getAttribute("aria-controls"));if(p){p.hidden=!on;if(on){p.classList.remove("swap");void p.offsetWidth;p.classList.add("swap")}}if(on&&focus)t.focus()});
  pill(tl,b);
}
document.addEventListener("click",function(e){var b=e.target.closest(".aud [role=tab]");if(b)setTab(b.parentNode,b)});
document.addEventListener("keydown",function(e){
  var b=e.target.closest&&e.target.closest(".aud [role=tab]");if(!b)return;
  if(["ArrowLeft","ArrowRight","Home","End"].indexOf(e.key)<0)return;e.preventDefault();
  var all=b.parentNode.querySelectorAll("[role=tab]"), k=Array.prototype.indexOf.call(all,b);
  k=e.key==="Home"?0:e.key==="End"?all.length-1:(k+1)%all.length; setTab(b.parentNode,all[k],true);
});

/* ---------- current section in the nav ---------- */
var io=null;
function watchNav(){
  if(!("IntersectionObserver" in window))return;
  if(io)io.disconnect();
  var links={};each(document.querySelectorAll(".mast nav a:not(.btn)"),function(a){var h=a.getAttribute("href");if(h.charAt(0)==="#")links[h.slice(1)]=a});
  io=new IntersectionObserver(function(es){es.forEach(function(e){
    var a=links[e.target.id];if(!a||!e.isIntersecting)return;
    each(document.querySelectorAll(".mast nav a[aria-current]"),function(x){x.removeAttribute("aria-current")});a.setAttribute("aria-current","true");
  })},{rootMargin:"-45% 0px -50% 0px"});
  Object.keys(links).forEach(function(id){var s=$(id);if(s)io.observe(s)});
}

/* ---------- Firestore (marketers join form) ---------- */
var dbReady=null;
function db(){
  if(!dbReady){
    dbReady=Promise.all([window.WaraqAC?WaraqAC.app():import(SDK+"firebase-app.js").then(function(a){return a.initializeApp(FB)}),import(SDK+"firebase-firestore.js")]).then(function(m){return {fs:m[1],db:m[1].getFirestore(m[0])}});
    dbReady.catch(function(){dbReady=null});
  }
  return dbReady;
}
/* تنبيه واتساب لجوال الوكالة عن طريق CallMeBot (الرقم والمفتاح من الإعدادات) */
function waSend(d,subject,ls){return;/* انشال: مفتاح CallMeBot كان لازم يكون مقروء للعامة */
  var ph=String(d.waPhone||"").replace(/\D/g,""), key=String(d.waKey||"").trim(); if(ph.length<10||!key)return;
  var text=(subject+"\n\n"+ls.filter(function(l,i){return i>1||l}).join("\n")).slice(0,1500);
  try{fetch("https://api.callmebot.com/whatsapp.php?phone=%2B"+ph+"&apikey="+encodeURIComponent(key)+"&text="+encodeURIComponent(text),{mode:"no-cors",keepalive:true}).catch(function(){})}catch(e){}
}
function notify(x,subject,ls){
  return x.fs.getDoc(x.fs.doc(x.db,"siteSettings","notify")).then(function(s){
    var d=s.exists()?s.data():{}, em=String(d.email||"").trim();
    waSend(d,subject,ls);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em))return;
    return fetch("https://formsubmit.co/ajax/"+em,{method:"POST",keepalive:true,headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({_subject:subject,_template:"box",_captcha:"false",message:ls.join("\n")+"\n\nتفاصيل الطلب في صفحة طلبات الوكالة ولوحة المسوقين."})});
  }).catch(function(e){if(window.console)console.warn("notify:",e)});
}
function save(col,data,ls,onLate){
  return db().then(function(x){
    Object.keys(data).forEach(function(k){if(data[k]==="")delete data[k]});
    data.state="new";data.createdAt=x.fs.serverTimestamp();data.source=(location.hostname||"local").slice(0,100);
    var work=x.fs.addDoc(x.fs.collection(x.db,col),data).then(function(ref){notify(x,"طلب انضمام مسوق: "+data.name,ls);return ref});
    var late=false; work.then(function(ref){if(late&&onLate)onLate(ref)},function(){});
    return Promise.race([work,new Promise(function(_,rej){setTimeout(function(){late=true;rej(new Error("timeout"))},20000)})]);
  });
}
if(hasDB&&!PREVIEW)document.addEventListener("focusin",function f(e){if(e.target.closest&&e.target.closest("#mk-form")){document.removeEventListener("focusin",f);db().catch(function(){})}});

function val(i){return $(i).value.trim()}
function checked(box){return Array.prototype.filter.call($(box).querySelectorAll("input"),function(c){return c.checked}).map(function(c){return c.value})}
function digits(s){return String(s||"").replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-0x6F0}).replace(/\D/g,"")}
function fail(field,msg){$("mk-err").textContent=msg;if(field){$(field).setAttribute("aria-invalid","true");$(field).focus()}}
function busy(btn,on){btn.disabled=on;btn.setAttribute("aria-busy",on);var t=btn.querySelector(".t");if(!btn.dataset.label)btn.dataset.label=t.textContent;t.textContent=on?"جارٍ الإرسال…":btn.dataset.label}
function showOut(ok,ref,ls,warn){
  var out=$("mk-out");out.querySelector(".ok").hidden=!ok;out.querySelector(".fb").hidden=ok;
  if(ok)out.querySelector(".ref").textContent=ref;
  else{var n=out.querySelector(".note");n.hidden=!warn;n.textContent=warn||"";$("mk-text").value=ls.join("\n");if(hasWA&&$("mk-wa"))$("mk-wa").href=wa(ls.join("\n"));out.querySelector(".done").textContent=""}
  out.hidden=false;out.focus({preventScroll:true});out.scrollIntoView({block:"nearest",behavior:"smooth"});
}
document.addEventListener("submit",function(e){
  if(e.target.id!=="mk-form")return;
  e.preventDefault(); if(PREVIEW)return;
  var form=e.target;$("mk-err").textContent="";each(form.querySelectorAll("[aria-invalid]"),function(x){x.removeAttribute("aria-invalid")});
  if(val("mk-web"))return showOut(true,"------");
  var d={answers:[]}, t=["طلب انضمام لشبكة مسوقي وكالة "+C.brand.name,""], bad=null, KEYS={name:1,handle:1,phone:1,genre:1,platforms:1,views:1,price:1,license:1};
  joinList(C.sections.filter(function(s){return s.type==="join"})[0].data).some(function(f,n){
    var id="mk-f"+n, v, shown;
    if(f.type==="checks"||f.type==="radio"){v=checked(id);shown=v.join("، ");if(f.required&&!v.length){bad=[id+"-0","اختر من «"+f.label+"»."];return true}}
    else{v=val(id);shown=v;if(f.required&&!v){bad=[id,"اكتب "+f.label.replace(/\s*\(.*$/,"")+"."];return true}
      if(v&&f.type==="tel"){var dg=digits(v);if(dg.length<9||dg.length>15){bad=[id,"رقم الجوال غير صحيح. اكتبه مثل 05xxxxxxxx"+(f.required?".":" أو اتركه فارغًا.")];return true}}}
    if(!shown)return false;
    t.push(f.label+": "+shown);
    if(f.key&&KEYS[f.key]&&!d.hasOwnProperty(f.key))d[f.key]=f.key==="platforms"?(Array.isArray(v)?v:[v]).slice(0,10):f.key==="phone"?digits(v).slice(0,20):String(shown).slice(0,f.key==="genre"?200:f.key==="name"||f.key==="handle"?120:40);
    else d.answers.push({l:String(f.label).slice(0,120),v:String(shown).slice(0,1500)});
    return false;
  });
  if(bad)return fail(bad[0],bad[1]);
  if(!d.name||!d.handle)return fail(null,"اكتب اسمك وحسابك.");
  if(!d.answers.length)delete d.answers; else d.answers=d.answers.slice(0,20);
  var name=d.name;
  if(!hasDB)return showOut(false,"",t);
  var btn=$("mk-go");busy(btn,true);
  var okd=function(ref){busy(btn,false);form.reset();showOut(true,ref.id.slice(0,6).toUpperCase())};
  save("joinRequests",d,t,okd).then(okd,
    function(err){busy(btn,false);if(window.console)console.warn("Firestore:",err);showOut(false,"",t,"ما قدرنا نحفظ الطلب الآن (تحقّق من اتصالك). انسخه وأرسله على حساباتنا.")});
});
document.addEventListener("input",function(e){if(e.target.removeAttribute)e.target.removeAttribute("aria-invalid")});
document.addEventListener("click",function(e){
  var b=e.target.closest("[data-copy]");if(!b)return;
  var ta=$(b.dataset.copy),done=b.parentNode.querySelector(".done");
  function manual(){ta.focus();ta.select();done.textContent="حدّدنا النص لك. انسخه يدويًا."}
  try{navigator.clipboard.writeText(ta.value).then(function(){done.textContent="تم النسخ."},manual)}catch(err){manual()}
});

/* ---------- preview mode (inside the editor) ---------- */
if(PREVIEW){
  document.documentElement.classList.add("preview");
  var host=window.parent!==window?window.parent:window.opener;
  window.addEventListener("message",function(e){
    if(e.origin!==location.origin)return;
    var m=e.data||{};
    if(m.type==="waraq-content"&&PAGE==="about"&&m.id==="home"){HB=m.content;AB=m.about||AB||WaraqContent.defaults("about");render(compose(HB,AB));return}
    if(m.type==="waraq-content"&&m.id===PAGE){if(m.request&&m.request.parts)whoOpts=reqWho(m.request);
      if(PAGE==="about"){AB=m.content;HB=m.home||WaraqContent.defaults("home");render(compose(HB,m.content))}else{if(m.about)AB=m.about;render(m.content)}mark(m.focus)}
    if(m.type==="waraq-focus")mark(m.sec,true);
  });
  document.addEventListener("click",function(e){
    var a=e.target.closest("a,button[type=submit]");if(a)e.preventDefault();
    var s=e.target.closest("[data-sec]");if(s&&host)host.postMessage({type:"waraq-pick",id:PAGE,sec:s.dataset.sec},"*");
  },true);
  if(host)host.postMessage({type:"waraq-ready",id:PAGE},"*");
}
function reqWho(r){var out=null;(r.parts||[]).forEach(function(p){(p.fields||[]).forEach(function(f){if(f.key==="who")out=(Array.isArray(f.options)?f.options.filter(function(o){return !o.hidden}).map(function(o){return o.t}):lines(f.options)).filter(function(x){return x.charAt(0)!=="#"})})});return out}
function mark(sec,scroll){
  each(document.querySelectorAll(".sel-sec"),function(x){x.classList.remove("sel-sec")});
  if(sec==null)return;
  var els=document.querySelectorAll('[data-sec="'+sec+'"]');
  each(els,function(x){x.classList.add("sel-sec")});
  if(scroll&&els[0])els[0].scrollIntoView({block:"start",behavior:"smooth"});
}

if(!PREVIEW){
  WaraqContent.load("request",function(r){whoOpts=reqWho(r)});
  var dirty=false;
  document.addEventListener("input",function(e){if(e.target.closest&&e.target.closest("#mk-form"))dirty=true});
  document.addEventListener("change",function(e){if(e.target.closest&&e.target.closest("#mk-form"))dirty=true});
  var safe=function(id,fn){try{fn()}catch(err){if(window.console)console.warn("render:",err);try{localStorage.removeItem("waraq-content-"+id)}catch(x){}
    if(PAGE==="about")render(compose(WaraqContent.defaults("home"),WaraqContent.defaults("about")));else render(WaraqContent.defaults("home"))}};
  if(PAGE==="about"){
    var both=function(id){if(HB&&AB&&!(C&&dirty))safe(id,function(){render(compose(HB,AB))})};
    WaraqContent.load("home",function(c){HB=c;both("home")});
    AB=WaraqContent.defaults("about");   // صفحة «من نحن» الجديدة تقرا نصوصها من الصفحة الأساسية، فما نطلب محتوى about القديم
  }else{
    WaraqContent.load("home",function(c,net){
      if(C&&net&&dirty)return;   // ما نعيد الرسم والزائر يكتب في نموذج الانضمام
      HB=c;safe("home",function(){render(c)});
    });
  }
}
})();
