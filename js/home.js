/* يرسم الصفحة الأساسية من المحتوى (المحفوظ أو الأصلي)، ويشغّل نموذج انضمام المسوقين.
   ?preview=1: وضع المعاينة داخل المحرر (يستقبل المحتوى من المحرر ويعلّم القسم اللي تضغطين عليه). */
(function(){
"use strict";
var CFG=window.WARAQ||{}, FB=CFG.firebase||{};
var PREVIEW=/[?&]preview=1/.test(location.search);
/* نفس الملف يرسم الصفحة الأساسية وصفحة «من نحن» (body data-page="about") */
var PG=document.body.getAttribute("data-page")||"home";   // home | about | services | campaigns | join
var PAGE=PG==="about"?"about":"home";   // أي محتوى تقرأ الصفحة
var AB=null, HB=null;   // محتوى «من نحن» (لرابطها في الشريط) ومحتوى الصفحة الأساسية (لشعار صفحة «من نحن»)
function compose(h,a){return {brand:h.brand,seo:a.seo||{},sections:a.sections||[]}}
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
function head(n,d){return NOHEAD?'':'<div class="head"><h2>'+esc(d.title)+'</h2>'+(d.sub?'<p>'+esc(d.sub)+'</p>':'')+'</div>'}
function anchor(s){return s.type==="request"?"request.html":SUBPAGE[s.type]||((PG==="home"?"":"index.html")+"#"+s.id)}

/* ---------- sections ---------- */
var R={
  hero:function(s,i,ctx){
    var d=s.data, firstLink=ctx.secs.filter(function(x){return x.type==="campaigns"})[0]||ctx.secs.filter(function(x){return x.type!=="hero"})[0];
    return '<div class="wrap" data-sec="'+i+'"><div class="hero"><div>'+
      '<h1>'+esc(d.title)+(d.highlight?' <span class="hl">'+esc(d.highlight)+'</span>':'')+'</h1>'+
      (d.lead?'<p class="lead">'+esc(d.lead)+'</p>':'')+
      (vis(d.bullets).length?'<ul class="for">'+vis(d.bullets).map(function(b){return '<li>'+esc(b.text)+'</li>'}).join("")+'</ul>':'')+
      '</div></div></div>';
  },
  /* الخدمات بنفس شكل بطاقات الحملات: الاسم والوصف ظاهرين، والوسوم مربعات تحتها، وزر طلب واحد تحت البطاقات */
  services:function(s,i,ctx){
    var d=s.data, items=vis(d.items);
    if(SUB==="services")return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'"><div class="chapters">'+items.map(function(it){
      var tg=tags(it.tags);
      return '<article class="chap"><div class="cbody"><h2>'+esc(it.title)+'</h2>'+(it.text?'<p>'+esc(it.text)+'</p>':'')+
        (tg.length?'<div class="tags">'+tg.map(function(t){return '<span>'+esc(t)+'</span>'}).join("")+'</div>':'')+'</div>'+'</article>';
    }).join("")+'</div></section></div>';
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'">'+head(ctx.folio[s.id],d)+'<div class="pk svc-cards">'+items.map(function(it){
      var tg=tags(it.tags);
      return '<article class="card"><h3>'+esc(it.title)+'</h3>'+(it.text?'<p class="desc">'+esc(it.text)+'</p>':'')+
        (tg.length?'<div class="tags">'+tg.map(function(t){return '<span>'+esc(t)+'</span>'}).join("")+'</div>':'')+'</article>';
    }).join("")+'</div>'+
    '<div class="svc-cta"><a class="btn" href="request.html">'+esc(d.button||"اطلب خدمة")+'</a></div></section></div>';
  },
  campaigns:function(s,i,ctx){
    var d=s.data, A=vis(d.a), B=vis(d.b), two=A.length&&B.length, pubWho=whoPublisher();
    function card(c,pub){
      var href=reqLink({pick:c.pick,pkg:c.title+(pub&&!/\(.*\)$/.test(c.title)?" (دار نشر)":""),who:pub?pubWho:""});
      // الوصف ظاهر تحت اسم الحملة، و«التفاصيل» فيها المميزات بس
      var more=lines(c.items).length?'<ul>'+lines(c.items).map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul>':'';
      return '<article class="card'+(c.star?' star':'')+'">'+(c.label?'<span class="lbl">'+esc(c.label)+'</span>':'')+'<h3>'+esc(c.title)+'</h3>'+(c.text?'<p class="desc">'+esc(c.text)+'</p>':'')+
        (more?'<details class="more"><summary aria-label="'+esc((d.more||"التفاصيل")+": "+c.title)+'">'+esc(d.more||"التفاصيل")+CHEV+'</summary>'+more+'</details>':'')+'<span class="grow"></span>'+
        '<a class="btn'+(c.star?'':' line')+'" href="'+esc(href)+'" aria-label="'+esc((d.button||"اطلب هذه الحملة")+": "+c.title)+'">'+esc(d.button||"اطلب هذه الحملة")+'</a></article>';
    }
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'">'+head(ctx.folio[s.id],d)+
      (two?'<div class="aud" role="tablist" aria-label="نوع العميل"><button type="button" role="tab" id="t-auth-'+i+'" data-tab="a" aria-selected="true" aria-controls="pk-a-'+i+'">'+esc(d.tabA)+'</button>'+
        '<button type="button" role="tab" id="t-pub-'+i+'" data-tab="b" aria-selected="false" aria-controls="pk-b-'+i+'" tabindex="-1">'+esc(d.tabB)+'</button></div>':'')+
      (A.length?'<div class="pk" id="pk-a-'+i+'" role="tabpanel"'+(two?' aria-labelledby="t-auth-'+i+'"':'')+'>'+A.map(function(c){return card(c,false)}).join("")+'</div>':'')+
      (B.length?'<div class="pk" id="pk-b-'+i+'" role="tabpanel"'+(two?' aria-labelledby="t-pub-'+i+'" hidden':'')+'>'+B.map(function(c){return card(c,true)}).join("")+'</div>':'')+
      '</section></div>';
  },
  cols:function(s,i,ctx){
    var items=vis(s.data.items);
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'">'+head(ctx.folio[s.id],s.data)+'<div class="why" style="--n:'+Math.max(1,Math.min(4,items.length))+'">'+
      items.map(function(it){return '<div><h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p></div>'}).join("")+'</div></section></div>';
  },
  steps:function(s,i,ctx){
    var items=vis(s.data.items);
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'">'+head(ctx.folio[s.id],s.data)+'<ol class="steps" style="--n:'+Math.max(1,Math.min(6,items.length))+'">'+
      items.map(function(it){return '<li><h3>'+esc(it.title)+'</h3><p>'+esc(it.text)+'</p></li>'}).join("")+'</ol></section></div>';
  },
  band:function(s,i){
    var d=s.data;
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'"><div class="band"><div><h2><span>'+esc(d.title)+'</span></h2>'+(d.text?'<p>'+esc(d.text)+'</p>':'')+'</div>'+
      (d.button?'<a class="btn" href="'+esc(reqLink({who:d.who,pick:d.pick}))+'">'+esc(d.button)+'</a>':'')+'</div></section></div>';
  },
  faq:function(s,i,ctx){
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'">'+head(ctx.folio[s.id],s.data)+'<div class="faq">'+
      vis(s.data.items).map(function(it){return '<details><summary>'+esc(it.q)+'</summary><p>'+esc(it.a)+'</p></details>'}).join("")+'</div></section></div>';
  },
  text:function(s,i,ctx){
    var ps=String(s.data.text||"").split(/\n\s*\n/).map(function(p){return p.trim()}).filter(Boolean);
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'">'+head(ctx.folio[s.id],s.data)+'<div class="prose">'+
      ps.map(function(p){return '<p>'+esc(p).replace(/\n/g,"<br>")+'</p>'}).join("")+'</div></section></div>';
  },
  /* أعمالنا: صورة (تنقرا من works/معرّف) وعنوان ووصف ورابط */
  works:function(s,i,ctx){
    var items=vis(s.data.items).filter(function(it){return it.title||it.img}); if(!items.length)return "";
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'">'+head(ctx.folio[s.id],s.data)+'<div class="works">'+
      items.map(function(it){var u=safeUrl(it.link||""),ext=/^https?:/i.test(u);
        return '<figure class="work">'+(it.img?'<div class="wimg"><img data-work="'+esc(it.img)+'" alt="'+esc(it.title||"")+'" loading="lazy"></div>':'')+
          '<figcaption>'+(it.title?'<h3>'+esc(it.title)+'</h3>':'')+(it.text?'<p>'+esc(it.text)+'</p>':'')+
          (u&&it.link?'<a class="wlink" href="'+esc(u)+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+esc(it.linkText||"شوف العمل")+' ←</a>':'')+'</figcaption></figure>'}).join("")+
      '</div></section></div>';
  },
  quotes:function(s,i,ctx){
    return '<div class="wrap" data-sec="'+i+'"><section id="'+esc(s.id)+'">'+head(ctx.folio[s.id],s.data)+'<div class="quotes">'+
      vis(s.data.items).map(function(it){return '<figure><blockquote><p>'+esc(it.quote)+'</p></blockquote><figcaption><b>'+esc(it.name)+'</b>'+(it.role?'<span>'+esc(it.role)+'</span>':'')+'</figcaption></figure>'}).join("")+
      '</div></section></div>';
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
function loadWorks(){
  var FBC=CFG.firebase||(window.WARAQ||{}).firebase||{}; if(!FBC.projectId)return;
  Array.prototype.forEach.call(document.querySelectorAll("img[data-work]"),function(im){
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
var ARROW='<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
function joinDefaults(){var j=WaraqContent.defaults("home").sections.filter(function(s){return s.type==="join"})[0];return j?j.data:{}}
/* الصفحة الأساسية: مختصر القسم ورابط صفحته */
function teaser(s,i){
  var d=s.data, href=SUBPAGE[s.type], id=esc(s.id);
  if(s.type==="join")return '<div class="wrap" data-sec="'+i+'"><section id="'+id+'" class="tz"><div class="band jband"><div><h2><span>'+esc(d.title)+'</span></h2>'+(d.sub?'<p>'+esc(d.sub)+'</p>':'')+'</div>'+
    '<a class="btn" href="'+href+'">'+esc(d.teaser||"قدّم على الانضمام")+ARROW+'</a></div></section></div>';
  var body="";
  if(s.type==="services")body='<ol class="tz-toc">'+vis(d.items).slice(0,8).map(function(it,k){return '<li><a href="'+href+'"><span>'+esc(it.title)+'</span>'+ARROW+'</a></li>'}).join("")+'</ol>';
  if(s.type==="campaigns"){
    var all=vis(d.a).map(function(c){return [c,0]}).concat(vis(d.b).map(function(c){return [c,1]}));
    body='<div class="strip">'+all.slice(0,8).map(function(x){var c=x[0];return '<a class="'+(c.star?"star":"")+'" href="'+href+(x[1]?"#pub":"")+'">'+(c.label?'<span class="lbl">'+esc(c.label)+'</span>':'')+'<h3>'+esc(c.title)+'</h3>'+(c.text?'<p>'+esc(c.text)+'</p>':'')+'<span class="go">التفاصيل'+ARROW+'</span></a>'}).join("")+'</div>';
  }
  var btn=d.teaser||(s.type==="services"?"كل الخدمات وتفاصيلها":"كل الحملات الجاهزة");
  return '<div class="wrap" data-sec="'+i+'"><section id="'+id+'" class="tz">'+head(0,d)+body+'<div class="tz-more"><a class="btn line" href="'+href+'">'+esc(btn)+ARROW+'</a></div></section></div>';
}
/* رأس الصفحة الثانوية */
function pageHead(d,extra){
  return '<div class="wrap"><header class="phead"><nav class="crumb" aria-label="مسار الصفحة"><a href="index.html">الرئيسية</a><span aria-hidden="true">/</span><span aria-current="page">'+esc(d.title)+'</span></nav>'+
    '<h1>'+esc(d.title)+'</h1>'+(d.sub?'<p class="lead">'+esc(d.sub)+'</p>':'')+(extra||"")+'</header></div>';
}
function subMain(s,i,ctx){
  var d=s.data, out="";
  NOHEAD=true;
  try{
    if(SUB==="join"){
      var J=joinDefaults(), perks=vis(d.perks===undefined?J.perks:d.perks), steps=vis(d.steps===undefined?J.steps:d.steps);
      out=pageHead(d,(perks.length?'<div class="why perks" style="--n:'+Math.max(1,Math.min(4,perks.length))+'">'+perks.map(function(p){return '<div><h3>'+esc(p.title)+'</h3><p>'+esc(p.text)+'</p></div>'}).join("")+'</div>':'')+
        '<a class="btn jgo" href="#'+esc(s.id)+'">'+esc(d.teaser||"قدّم على الانضمام")+'</a>')+
        (steps.length?'<div class="wrap"><section class="jsteps"><h2 class="jh">'+esc(d.stepsTitle||"كيف تنضم؟")+'</h2><ol class="steps" style="--n:'+Math.max(1,Math.min(6,steps.length))+'">'+steps.map(function(p){return '<li><h3>'+esc(p.title)+'</h3><p>'+esc(p.text)+'</p></li>'}).join("")+'</ol></section></div>':'');
      NOHEAD=false;
      var form={id:s.id,type:"join",data:Object.assign({},d,{title:d.formTitle||"قدّم طلب الانضمام",sub:""})};
      out+=R.join(form,i,ctx);
    }else{
      out=pageHead(d)+R[SUB](s,i,ctx)+(SUB==="campaigns"?'':
        '<div class="wrap"><section class="endcta"><div class="band"><div><h2><span>جاهز تبدأ؟</span></h2><p>أرسل طلبك، ونتواصل معك.</p></div><a class="btn" href="request.html">'+esc(C.brand.cta||"اطلب خدمة")+ARROW+'</a></div></section></div>');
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
  var main;
  if(SUB){var me=secs.filter(function(s){return s.type===SUB})[0];
    main=me?subMain(me,C.sections.indexOf(me),ctx):pageHead({title:"الصفحة غير متاحة الآن",sub:""},'<p style="margin-top:18px"><a class="btn" href="index.html">الرجوع للرئيسية</a></p>');}
  else main=C.sections.map(function(s,i){return s.hidden||!R[s.type]||(PG==="home"&&(s.type==="request"||SUBPAGE[s.type]))?"":R[s.type](s,i,ctx)}).join("");
  var html='<a class="skip" href="request.html">انتقل إلى طلب الخدمة</a>'+
    '<div class="top" data-sec="brand"><div class="wrap"><header class="mast"><a class="brand" href="'+(PG==="home"?"#top":"index.html")+'"><img class="logo" src="img/wordmark-blue.png" alt="'+esc(C.brand.name)+'" width="56" height="46"><span>'+esc(C.brand.tagline)+'</span></a>'+
    '<span class="beta">إصدار تجريبي</span><span class="mright"><button type="button" class="trk-btn" id="trk-open">تتبّع طلبك</button>'+
    '<button type="button" class="burger" aria-expanded="false" aria-controls="drawer" aria-label="فتح القائمة"><span></span><span></span><span></span></button></span>'+
    '<nav aria-label="أقسام الموقع">'+links.map(function(l){return linkA(l,"xl")}).join("")+
    items.map(function(it){return '<a href="'+esc(it.href)+'"'+(it.cur?' aria-current="page"':'')+'>'+esc(it.text)+'</a>'}).join("")+
    '</nav></header></div></div>'+
    '<div class="drawer" id="drawer" hidden><div class="dsheet" role="dialog" aria-modal="true" aria-labelledby="dr-h">'+
      '<div class="dtop"><h2 id="dr-h">الفهرس</h2><button type="button" class="dclose" aria-label="إغلاق القائمة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'+
      '<ol class="toc">'+items.map(function(it,k){return '<li style="--k:'+k+'"><a href="'+esc(it.href)+'"'+(it.cur?' aria-current="page"':'')+'><span>'+esc(it.text)+'</span>'+ARROW+'</a></li>'}).join("")+'</ol>'+
      '<div class="dacts"><button type="button" class="btn line" data-trk>تتبّع طلبك</button></div>'+
      '<div class="dfoot">'+(links.length?'<div class="dlinks">'+links.map(function(l){return linkA(l,"xl")}).join("")+'</div>':'')+socIcons()+'<span class="beta">إصدار تجريبي</span><div class="drow">'+(C.brand.handle?'<span class="handle">'+esc(C.brand.handle)+'</span>':'<span></span>')+'<img class="dmark" src="img/mark-192.png" alt="" width="48" height="48"></div></div>'+
    '</div></div>'+
    '<main id="top"'+(SUB?' class="sp sp-'+SUB+'"':'')+'>'+main+'</main>'+
    footerHTML();
  var y=window.scrollY;
  document.documentElement.classList.remove("dopen");
  $("site").innerHTML=html;
  if(PREVIEW)window.scrollTo(0,y);
  if(C.seo&&!SUB){if(C.seo.title)document.title=C.seo.title;var md=document.querySelector('meta[name=description]');if(md&&C.seo.description)md.setAttribute("content",C.seo.description)}
  document.body.classList.remove("loading");
  watchNav(); loadWorks(); reveal(); watchBase();
  if(SUB==="campaigns"&&location.hash==="#pub"){var pb=document.querySelector('.aud [data-tab="b"]');if(pb)setTab(pb.parentNode,pb)}
  if(!PREVIEW&&location.hash&&!render.jumped){render.jumped=true;var t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
}


/* ---------- أسفل الموقع (الكولوفون): روابط سريعة، التواصل، «اترك رقمك» ---------- */
var IC={
  wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.3-2-.9-.9.8a4 4 0 0 1-2.4-2.4l.8-.9-.9-2z"/></svg>',
  ig:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.8 7.2h.01"/></svg>',
  tt:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.4 2.6 2.2 4.3 5 4.5"/></svg>',
  x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.5h4L19.5 19.5h-4z"/><path d="M19 5l-6.3 6.8M11.3 12.6L5 19"/></svg>',
  sc:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c3 0 4.6 2.2 4.6 4.8v2.4l1.9.8-1.5 1.2c.5 1.4 1.7 2.3 3 2.6-.9 1-2.4 1-3.4 1.3-.6 1-1.7 2.2-4.6 2.2s-4-1.2-4.6-2.2c-1-.3-2.5-.3-3.4-1.3 1.3-.3 2.5-1.2 3-2.6L5.5 12l1.9-.8V8.8C7.4 6.2 9 4 12 4z"/></svg>',
  yt:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/></svg>',
  mail:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13"/><path d="M4 6l8 7 8-7"/></svg>',
  link:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
};
function socIcon(u){u=String(u||"").toLowerCase();return /^mailto:/.test(u)?IC.mail:/wa\.me|whatsapp/.test(u)?IC.wa:u.indexOf("instagram")>-1?IC.ig:u.indexOf("tiktok")>-1?IC.tt:/(^|\/\/|\.)(x|twitter)\.com/.test(u)?IC.x:u.indexOf("snapchat")>-1?IC.sc:/youtu/.test(u)?IC.yt:IC.link}
function socName(u){u=String(u||"").toLowerCase();return /^mailto:/.test(u)?"البريد":/wa\.me|whatsapp/.test(u)?"واتساب":u.indexOf("instagram")>-1?"إنستقرام":u.indexOf("tiktok")>-1?"تيك توك":/(^|\/\/|\.)(x|twitter)\.com/.test(u)?"إكس":u.indexOf("snapchat")>-1?"سناب شات":/youtu/.test(u)?"يوتيوب":"رابط"}
/* أيقونات الحسابات (في القائمة) */
/* عناصر «تواصل معنا» والأقسام الإضافية — نفسها أسفل الموقع وفي القائمة */
function contactItems(b){
  var ct=[];
  if(hasWA)ct.push({href:wa("السلام عليكم، أرغب بالاستفسار عن خدمات وكالة "+b.name+"."),icon:IC.wa,label:"واتساب",ext:1});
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
var RV_SEL=".card,.tz-toc li,.strip a,.why>div,.steps li,.faq details,.work,.quotes figure";
var ro=null;
function reveal(){
  if(!document.documentElement.classList.contains("anim"))return;
  if(ro)ro.disconnect();
  ro=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");ro.unobserve(e.target)}})},{rootMargin:"0px 0px -10% 0px"});
  each(document.querySelectorAll("main section,.phead"),function(s){
    each(s.querySelectorAll(RV_SEL),function(el,k){el.style.setProperty("--k",Math.min(k,7))});
    ro.observe(s);
  });
}

/* ---------- tabs (event delegation so it survives re-rendering) ---------- */
function setTab(tl,b,focus){
  var tabsEls=tl.querySelectorAll("[role=tab]");
  each(tabsEls,function(t){var on=t===b;t.setAttribute("aria-selected",on);t.tabIndex=on?0:-1;var p=$(t.getAttribute("aria-controls"));if(p)p.hidden=!on;if(on&&focus)t.focus()});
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
    WaraqContent.load("about",function(a){AB=a;both("about")});
  }else{
    WaraqContent.load("home",function(c,net){
      if(C&&net&&dirty)return;   // ما نعيد الرسم والزائر يكتب في نموذج الانضمام
      HB=c;safe("home",function(){render(c)});
    });
    WaraqContent.load("about",function(a){AB=a;if(HB&&!dirty)safe("home",function(){render(HB)})});
  }
}
})();
