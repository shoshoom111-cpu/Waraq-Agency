/* «الإعلانات» في لوحة الوكالة: رسالة بالبريد للعملاء (نصوص وصور وزر)، ومعاينتها قدامك وأنتِ تكتبين.
   - بريد العملاء يتجمّع لحاله من طلباتهم، والمكرر مرة وحدة، ومقسّمين: مؤلفين، دور نشر، مكتبات ومتاجر.
   - اللي تكتبينه ينحفظ لحاله (mails/draft)، وتقسيم العملاء لو غيّرتيه (mails/people)، والصور (mailImgs).
   - «أرسليه» يحط الرسالة جاهزة في mails، وسكربت بريد الوكالة (apps-script/whatsapp، دالة waOut) يرسلها لكل عميل لحاله خلال ٥ دقايق.
   - اللي يضغط «أوقفها» في آخر الرسالة (stop.html) ما عاد ينرسل له (mailStops). ومعرّف العميل بصمة بريده، مو بريده نفسه.
   شكل الرسالة ينبني هنا بس، فاللي في المعاينة هو نفسه اللي يوصل. والسكربت يعبّي {{name}} و{{stop}} لكل عميل. */
(function () {
  "use strict";
  const SITE = "https://waraq-agency.com/", BLUE = "#1230b4", HELLO = "السلام عليكم {الاسم}،\n";
  const h = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* رابط الزر: بدون https:// نضيفها، واللي مو رابط يرجع فاضي */
  function link(v) {
    v = String(v || "").trim(); if (!v || /\s/.test(v)) return "";
    try { const u = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v); return /^https?:$/.test(u.protocol) && /\.[^.]{2,}$/.test(u.hostname) && !u.username ? u.href : ""; } catch { return ""; }
  }
  /* الروابط اللي داخل الكلام تنضغط، حتى لو انكتبت بدون https (والبريد ما ينحسب رابط) */
  const words = (t) => String(t || "").split(/((?:https?:\/\/|www\.)[^\s]+|(?<![\w@.-])(?:[a-z0-9-]+\.)+(?:com|net|org|sa|me|co|io|app|store|shop)(?![\w@.-]*\w)(?:\/[^\s]*)?)/gi).map((x, i) => {
    if (i % 2 === 0) return h(x).replace(/\r?\n/g, "<br>");
    const end = (/[.,،؛:!؟?)\]»"']+$/.exec(x) || [""])[0], u = link(x.slice(0, x.length - end.length));
    return u ? `<a href="${h(u)}" dir="ltr" style="color:${BLUE}">${h(x.slice(0, x.length - end.length))}</a>${h(end)}` : h(x);
  }).join("");
  /* الرسالة: m = { subject, blocks }. o = { name, stop, src(معرّف الصورة)، mark: للمعاينة (نعرف كل جزء وش هو، ومكان الفاضي) }. ترجع { subject, html, text } */
  function mail(m, o) {
    const name = (t) => String(t).split("{الاسم}").join(o.name), at = (b) => o.mark ? ` data-b="${b.id}"` : "", T = [m.subject.trim()];
    const B = m.blocks.map(b => {
      if (b.t === "img") { const w = Math.min(Number(b.w) || 512, 512); return `<img${at(b)} src="${h(o.src(b.img))}" alt="${h(m.subject)}" width="${w}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;border-radius:12px;margin:0 auto 18px">`; }
      if (b.t === "btn") { const u = link(b.url), v = (b.v || "").trim(); if (!v || (!u && !o.mark)) return ""; T.push(v + ": " + u); return `<a${at(b)} href="${h(u)}" style="display:block;margin:4px 0 20px;background:${BLUE};color:#fff;text-align:center;font-weight:bold;padding:13px;border-radius:12px;text-decoration:none">${h(v)}</a>`; }
      const v = (b.v || "").trim(); if (!v) return ""; T.push(v);
      return `<div${at(b)} style="margin:0 0 18px${b.big ? ";font-size:20px;font-weight:bold;line-height:1.5" : ""}">${words(v)}</div>`;
    }).join("");
    const head = m.subject.trim() ? h(m.subject.trim()) : o.mark ? '<span style="color:#a9b1c9">العنوان يطلع هنا</span>' : "", peek = m.blocks.filter(b => b.t === "text").map(b => String(b.v || "").replace(HELLO.trim(), "").trim()).filter(Boolean)[0] || "";
    const why = "وصلتك لأنك طلبت من الوكالة قبل. ما تبغى توصلك إعلاناتنا؟";
    return {
      subject: name(m.subject.trim()),
      text: name(T.filter(Boolean).join("\n\n")) + "\n\n—\nوكالة رحلة ورق\n" + why + " أوقفها من هنا: " + o.stop,
      html: name(window.mailBox({ title: head, peek, body: B, foot: `${why} <a href="${h(o.stop)}" style="color:#5d678a">أوقفها</a>` }))
    };
  }

  /* مؤلف (who) أو دار نشر (dar) أو مكتبة ومتجر (lib): من اسمه ومن الصفة اللي اختارها في الطلب */
  const KINDS = [["who", "مؤلفين", "مؤلف"], ["dar", "دور نشر", "دار نشر"], ["lib", "مكتبات ومتاجر", "مكتبة أو متجر"], ["off", "ما نرسل لهم", "لا ترسلين له"]];
  function kindOf(name, who) {
    return /^(مكتبة|مكتبه|مكتبات|متجر|متاجر)(\s|$)/.test(name) && !/نشر/.test(name) || /مكتب|متجر|متاجر/.test(who) || /\b(book ?)?(store|shop)\b/i.test(name) ? "lib" : window.pubName(name) || /دار|نشر/.test(who) ? "dar" : "who";
  }
  const HASH = {};
  async function hash(e) {
    if (!HASH[e]) HASH[e] = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("waraq-mail:" + e)))].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
    return HASH[e];
  }
  const cl = (n) => window.numW(n, "عميل واحد", "عميلين", "عملاء", "عميل"), rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const norm = (t) => String(t || "").toLowerCase().replace(/[\u0640\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

  /* C = { F, db, toast, arm, ICON, shrink, reqs: الطلبات (الأحدث أول), refNo, waNum, when, sub: ينادى عليه وقت الخروج } */
  window.WaraqAds = function (C) {
    const F = C.F, db = C.db, toast = C.toast, $ = (id) => document.getElementById(id), DOC = (id) => F.doc(db, "mails", id), IMG = new Map();
    let D = null, P = [], NONE = 0, KIND = {}, STOPS = new Set(), M = [], on = false, dirty = false, saveT = 0, find = "", OPEN = {}, TESTS = new Set();
    const blank = () => ({ subject: "", blocks: [{ id: rid(), t: "text", v: HELLO }], to: "all", pick: [] });
    const empty = () => !D || (!D.subject.trim() && !D.blocks.some(b => b.t !== "text" || (b.v || "").trim() && b.v.trim() !== HELLO.trim()));
    const say = (t, bad) => { $("ad-state").textContent = t; $("ad-state").style.color = bad ? "var(--bad)" : ""; };
    const oops = (err) => err.code || err.message;

    /* ---------- العملاء ---------- */
    async function people() {
      if (!on) return;
      const L = [], by = {}, tel = {}, rest = [];
      C.reqs().forEach(d => {
        if (d.deleted) return;
        const e = window.okMail(d.email); if (!e) return rest.push(d);
        const p = by[e] || (L.push(by[e] = { e, n: "", who: "", nos: [] }), by[e]), t = C.waNum(d.phone);
        p.n = p.n || String(d.name || "").trim(); p.who = p.who || String(d.who || "").replace(/^من .*/, ""); p.nos.push(C.refNo(d)); if (d.ads === true) p.ok = true; if (t.length > 9 && !tel[t]) tel[t] = p;
      });
      /* طلب بدون بريد، وصاحبه له بريد في طلب ثاني (نفس الجوال): رقمه مع أرقامه */
      const none = new Set(); rest.forEach(d => { const t = C.waNum(d.phone), p = tel[t]; if (p) p.nos.push(C.refNo(d)); else none.add(t.length > 9 ? t : d.id); });
      await Promise.all(L.map(async p => { p.h = await hash(p.e); }));
      P = L; NONE = none.size; drawWho();
    }
    const kind = (p) => STOPS.has(p.h) ? "off" : KIND[p.h] || kindOf(p.n, p.who);
    const goes = () => P.filter(p => kind(p) !== "off" && (D.to === "all" || (D.to === "yes" ? p.ok : D.pick.includes(p.h))));
    function drawWho() {
      if (!D) return;
      const some = D.to === "some", q = norm(find).replace(/^#/, ""), box = $("ad-groups"), y = box.scrollTop;
      document.querySelectorAll("[data-adto]").forEach(b => b.setAttribute("aria-pressed", b.dataset.adto === D.to)); $("ad-find").hidden = !some;
      box.innerHTML = KINDS.map(([k, many]) => {
        const all = P.filter(p => kind(p) === k && (D.to !== "yes" || p.ok)), L = some && q ? all.filter(p => norm([p.n, p.e, p.nos.join(" ")].join(" ")).includes(q)) : all, tick = some && k !== "off";
        if ((k === "off" || D.to === "yes") && !all.length || some && q && !L.length) return "";
        return `<details class="adgrp" data-g="${k}"${OPEN[k] ?? (D.to !== "all" || q) ? " open" : ""}><summary>${tick ? `<input type="checkbox" data-gall="${k}" aria-label="كل ${many}"${all.length ? "" : " disabled"}>` : ""}<b>${many}</b><span class="num" data-gn="${k}">${all.length}</span></summary>` +
          (L.map(p => `<div class="adrow"><label>${tick ? `<input type="checkbox" data-pick="${p.h}"${D.pick.includes(p.h) ? " checked" : ""}>` : ""}<span class="nm">${h(p.n || p.e)}</span>${p.ok ? `<span class="adyes" title="وافق توصله العروض">وافق</span>` : ""}${p.nos.slice(0, 4).map(n => `<span class="rref num">#${h(n)}</span>`).join("")}${p.nos.length > 4 ? `<small>و${p.nos.length - 4} غيرها</small>` : ""}${p.n ? `<small class="em" dir="ltr">${h(p.e)}</small>` : ""}</label>` +
            (STOPS.has(p.h) ? `<small>أوقفها بنفسه</small>` : `<select data-kind="${p.h}" title="انقليه لقسم ثاني" aria-label="قسم ${h(p.n || p.e)}">${KINDS.map(([x, , one]) => `<option value="${x}"${x === k ? " selected" : ""}>${one}</option>`).join("")}</select>`) + `</div>`).join("") || `<p class="hint">ما فيه أحد.</p>`) + `</details>`;
      }).join("") || `<p class="hint">${D.to === "yes" ? "ما وافق أحد للحين. خانة الموافقة تطلع في صفحة الطلب للي يكتب بريده." : "ما فيه أحد بهالاسم."}</p>`;
      box.scrollTop = y; $("ad-none").textContent = NONE ? cl(NONE) + " ما كتبوا بريدهم، فما توصلهم." : ""; paintWho();
    }
    /* الأعداد وعلامات الأقسام والزر، بدون ما تنرسم القائمة من جديد */
    function paintWho() {
      KINDS.forEach(([k]) => {
        const all = P.filter(p => kind(p) === k), n = all.filter(p => D.pick.includes(p.h)).length, c = document.querySelector(`[data-gall="${k}"]`), t = document.querySelector(`[data-gn="${k}"]`);
        if (c) { c.checked = n > 0 && n === all.length; c.indeterminate = n > 0 && n < all.length; if (t) t.textContent = n ? n + " من " + all.length : all.length; }
      });
      const n = goes().length, ok = P.filter(p => p.ok && kind(p) !== "off").length, y = document.querySelector("[data-adto=yes]"); y.textContent = "اللي وافقوا" + (ok ? " " + ok : ""); $("ad-send").textContent = n ? "أرسليه لـ " + cl(n) : "أرسليه"; $("ad-send").disabled = !n;
    }

    /* ---------- الكتابة ---------- */
    const at = (el) => D.blocks.find(b => b.id === (el.closest("[data-id]") || { dataset: {} }).dataset.id);
    const file = (attr, t, many) => `<label class="btn line sm">${t}<input class="vh" type="file" accept="image/*" ${attr}${many ? " multiple" : ""}></label>`;
    function drawBlocks() {
      const op = (o, t, i, off) => `<button class="ib" type="button" data-op="${o}" title="${t}" aria-label="${t}"${off ? " disabled" : ""}>${C.ICON[i]}</button>`;
      $("ad-blocks").innerHTML = D.blocks.map((b, i) => `<div class="card adcard" data-id="${b.id}"><div class="adhd"><b>${{ text: "نص", img: "صورة", btn: "زر" }[b.t]}</b>` +
        (b.t === "text" ? `<button type="button" class="adchip" data-op="name">+ اسم العميل</button><button type="button" class="adchip" data-op="big" aria-pressed="${!!b.big}">خط كبير</button>` : "") +
        `<span class="ops">${op("up", "فوق", "up", !i)}${op("down", "تحت", "down", i === D.blocks.length - 1)}${op("del", "حذف", "del")}</span></div>` +
        (b.t === "img" ? `<div class="imgpick"><img data-im="${b.img}" alt="">${file("data-chg", "تغيير الصورة")}</div>`
          : b.t === "btn" ? `<div class="two"><div class="fld"><label for="ab-${b.id}">كلمة الزر</label><input id="ab-${b.id}" type="text" data-k="v" maxlength="40" value="${h(b.v)}"></div><div class="fld"><label for="au-${b.id}">الرابط اللي يفتحه</label><input id="au-${b.id}" type="text" dir="ltr" inputmode="url" data-k="url" maxlength="500" value="${h(b.url)}"></div></div>`
            : `<textarea data-k="v" maxlength="5000" rows="4" aria-label="النص">${h(b.v)}</textarea>`) + `</div>`).join("");
      pics(); view();
    }
    /* الصور المحفوظة: تتحمّل مرة وحدة */
    function pics() {
      D.blocks.filter(b => b.t === "img" && !IMG.has(b.img)).forEach(b => F.getDoc(F.doc(db, "mailImgs", b.img)).then(s => { if (s.exists()) { IMG.set(b.img, s.data().data); pics(); view(); } }).catch(() => {}));
      document.querySelectorAll("#ad-blocks img[data-im]").forEach(im => { const x = IMG.get(im.dataset.im); if (x && im.src !== x) im.src = x; });
    }
    function draw() { $("ad-subj").value = D.subject; drawBlocks(); drawWho(); }
    function touch() {
      dirty = true; say("جارٍ الحفظ…"); clearTimeout(saveT); saveT = setTimeout(save, 900); view();
    }
    async function save() {
      clearTimeout(saveT); if (!dirty || !D) return true; dirty = false;
      try { await F.setDoc(DOC("draft"), { ...JSON.parse(JSON.stringify(D)), at: F.serverTimestamp() }); if (!dirty) say("محفوظ"); return true; }
      catch (err) { dirty = true; say("ما انحفظ: " + oops(err), true); return false; }
    }
    /* صورة ما عاد لها رسالة: تنحذف من القاعدة */
    function dropPic(id) { if (id && !D.blocks.some(b => b.img === id) && !M.some(m => (m.blocks || []).some(b => b.img === id))) F.deleteDoc(F.doc(db, "mailImgs", id)).catch(() => {}); }
    async function addPic(f) {
      const data = await C.shrink(f, 1200, 420000), id = rid(), w = await new Promise(ok => { const im = new Image(); im.onload = () => ok(im.naturalWidth); im.onerror = () => ok(512); im.src = data; });
      await F.setDoc(F.doc(db, "mailImgs", id), { data, at: F.serverTimestamp() }); IMG.set(id, data); return { img: id, w };
    }

    /* ---------- المعاينة ---------- */
    const frame = $("ad-frame"); let shown = false, raf = 0;
    frame.addEventListener("load", () => {
      const d = frame.contentDocument; if (!d || !d.body) return; shown = true;
      /* الضغط على جزء يوديك لمكان كتابته، والروابط ما تفتح */
      d.addEventListener("click", (e) => { e.preventDefault(); const b = e.target.closest("[data-b]"), c = b ? document.querySelector(`#ad-blocks [data-id="${b.dataset.b}"]`) : e.target.closest("h1") ? $("ad-subj").parentNode : null; if (!c) return; $("ad-prev").classList.remove("open"); c.scrollIntoView({ block: "nearest" }); const t = c.querySelector("textarea,input:not([type=file])"); if (t) t.focus(); });
      view();
    });
    function view() {
      if (!shown || !D || raf) return;
      raf = requestAnimationFrame(() => { raf = 0; const d = frame.contentDocument; if (d && d.body && D) d.body.innerHTML = mail(D, { name: "أ. نورة", stop: "#", src: (id) => IMG.get(id) || "", mark: true }).html; });
    }

    /* ---------- الإرسال ---------- */
    function wrong() {
      const no = (t, el) => { if (el) { el.scrollIntoView({ block: "nearest" }); el.focus(); } return t; }, el = (b, k) => document.querySelector(`#ad-blocks [data-id="${b.id}"] [data-k="${k}"]`);
      if (!D.subject.trim()) return no("اكتبي العنوان أول.", $("ad-subj"));
      if (empty() || !D.blocks.some(b => b.t === "img" || (b.v || "").trim() && b.v.trim() !== HELLO.trim())) return no("اكتبي الرسالة أول.", document.querySelector("#ad-blocks textarea"));
      const b = D.blocks.find(x => x.t === "btn" && (!(x.v || "").trim() || !link(x.url))); if (b) return no("كمّلي الزر: كلمته ورابطه، أو احذفيه.", el(b, (b.v || "").trim() ? "url" : "v"));
      if (D.blocks.some(x => x.t === "img" && !IMG.has(x.img))) return "فيه صورة ما تحمّلت. جرّبي بعد ثواني، أو احذفيها.";
      return "";
    }
    async function send(test) {
      const L = goes(), x = mail(D, { name: "{{name}}", stop: "{{stop}}", src: (id) => "cid:" + id }), id = rid(), b = F.writeBatch(db);
      const doc = { state: "send", subject: x.subject, html: x.html, text: x.text, imgs: [...new Set(D.blocks.filter(k => k.t === "img").map(k => k.img))], blocks: JSON.parse(JSON.stringify(D.blocks)), n: 0, ok: 0, at: F.serverTimestamp() };
      if (test) { doc.test = true; TESTS.add(id); } else { doc.to = L.map(p => ({ e: p.e, n: p.n.slice(0, 80), w: kind(p) === "who" ? "" : "دار" })); doc.total = L.length; }
      b.set(DOC(id), doc); if (!test) { clearTimeout(saveT); dirty = false; b.set(DOC("draft"), { ...blank(), at: F.serverTimestamp() }); }
      await b.commit();
      if (!test) { D = blank(); find = $("ad-find").value = ""; draw(); say(""); }
    }
    const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (err) { toast("ما ضبطت: " + oops(err)); } finally { btn.disabled = false; if (D) paintWho(); } };
    const dlg = $("ad-dlg");
    $("ad-send").addEventListener("click", () => {
      const t = wrong(); if (t) return toast(t); const L = goes(), n = L.length, ok = L.filter(p => p.ok).length;
      $("ad-dlg-t").textContent = "ترسلينه لـ " + cl(n) + "؟"; $("ad-dlg-who").textContent = L.slice(0, 5).map(p => p.n || p.e).join("، ") + (n > 5 ? "، و" + (n - 5) + " غيرهم" : "");
      $("ad-dlg-ok").textContent = ok === n ? "" : ok ? "وافق منهم على العروض " + ok + " بس." : "ما أحد منهم وافق على العروض للحين."; $("ad-dlg-note").textContent = "كل واحد توصله لحاله من بريد الوكالة، وما تنسحب بعد الإرسال." + (n > 80 ? " وبريد الوكالة له حد باليوم، فالباقي ينرسل لحاله بكرة." : ""); dlg.showModal();
    });
    $("ad-dlg-no").addEventListener("click", () => dlg.close());
    $("ad-dlg-go").addEventListener("click", (e) => busy(e.currentTarget, async () => { if (!dlg.open) return; await send(false); dlg.close(); toast("بيبدأ الإرسال خلال ٥ دقايق."); }));
    $("ad-test").addEventListener("click", (e) => { const t = wrong(); if (t) return toast(t); busy(e.currentTarget, async () => { await send(true); toast("توصلك على بريد الوكالة خلال ٥ دقايق."); }); });

    /* ---------- اللي ينرسل الحين واللي انرسل ---------- */
    const stat = (m) => {
      const ok = m.ok || 0, all = m.total || 0, bad = m.bad || [];
      return m.state === "done" ? "انرسل لـ " + cl(ok) + (bad.length ? "، وما وصل لـ " + bad.slice(0, 3).join("، ") + (bad.length > 3 ? " و" + (bad.length - 3) + " غيرهم" : "") : "") : m.state === "stop" ? "وقف عند " + ok + " من " + all + (m.why ? ": " + m.why : "") : !m.n ? "بيبدأ خلال ٥ دقايق" : m.wait ? "انرسل لـ " + ok + " من " + all + "، والباقي ينرسل لحاله بكرة" : "ينرسل الحين: " + ok + " من " + all;
    };
    function drawSent() {
      const L = M.filter(m => !m.test), now = L.filter(m => m.state !== "done"), old = L.filter(m => m.state === "done"), b = (o, t, m, c) => `<button class="btn ${c || "line"} sm" type="button" data-ad="${o}" data-m="${m.id}">${t}</button>`;
      $("ad-now").innerHTML = now.map(m => `<div class="info adnow"><b>${h(m.subject)}</b><span>${h(stat(m))}</span><span class="acts">${m.state === "send" ? b("stop", "أوقفيه", m) : b("go", "كمّليه", m, " ") + b("del", "حذف", m, "danger")}</span></div>`).join("");
      $("ad-old").hidden = !old.length; $("ad-old-n").textContent = old.length;
      $("ad-old-l").innerHTML = old.map(m => `<div class="adsent"><b>${h(m.subject)}</b><small>${h(stat(m))} · ${h(C.when(m.at))}</small><span class="acts">${b("again", "استخدميه من جديد", m)}${b("del", "حذف", m, "danger")}</span></div>`).join("");
    }
    $("v-ads").addEventListener("click", async (e) => {
      const x = e.target.closest("[data-ad]"); if (!x) return; const m = M.find(k => k.id === x.dataset.m), o = x.dataset.ad; if (!m) return;
      if (o === "again") {
        if (!empty() && !C.arm(x, "اضغطي مرة ثانية: بيروح اللي كاتبته الحين.")) return;
        const was = D.blocks; D = { ...blank(), subject: m.subject.split("{{name}}").join("{الاسم}"), blocks: (m.blocks || []).map(b => ({ ...b, id: rid() })) }; was.forEach(b => dropPic(b.img)); draw(); touch(); $("ad-panel").scrollTop = 0; return $("ad-subj").focus();
      }
      if (o === "del" && !C.arm(x, "اضغطي «حذف» مرة ثانية للتأكيد.")) return;
      busy(x, async () => {
        if (o === "del") { await F.deleteDoc(DOC(m.id)); M = M.filter(k => k !== m); (m.blocks || []).forEach(b => dropPic(b.img)); drawSent(); }
        else await F.updateDoc(DOC(m.id), o === "stop" ? { state: "stop" } : { state: "send", why: F.deleteField() });
      });
    });

    /* ---------- الأزرار والخانات ---------- */
    const panel = $("ad-panel");
    panel.addEventListener("input", (e) => {
      const el = e.target; if (!D) return;
      if (el.id === "ad-subj") { D.subject = el.value; return touch(); }
      if (el.id === "ad-find") { find = el.value; return drawWho(); }
      if (el.dataset.k) { at(el)[el.dataset.k] = el.value; touch(); }
    });
    panel.addEventListener("change", async (e) => {
      const el = e.target; if (!D) return;
      if (el.dataset.pick || el.dataset.gall) {
        const ids = el.dataset.pick ? [el.dataset.pick] : P.filter(p => kind(p) === el.dataset.gall).map(p => p.h), set = new Set(D.pick);
        ids.forEach(i => el.checked ? set.add(i) : set.delete(i)); D.pick = [...set];
        if (el.dataset.gall) document.querySelectorAll(`[data-g="${el.dataset.gall}"] [data-pick]`).forEach(c => { c.checked = el.checked; });
        paintWho(); return touch();
      }
      if (el.dataset.kind) {
        const id = el.dataset.kind, was = KIND[id]; KIND[id] = el.value; drawWho();
        try { await F.setDoc(DOC("people"), { k: { [id]: el.value }, at: F.serverTimestamp() }, { merge: true }); } catch (err) { if (was) KIND[id] = was; else delete KIND[id]; drawWho(); toast("ما انحفظ: " + oops(err)); }
        return;
      }
      if (el.type === "file" && el.files && el.files.length) {
        const chg = el.dataset.chg != null && at(el), L = [...el.files].slice(0, 8 - (chg ? 0 : D.blocks.filter(b => b.t === "img").length)); el.value = ""; if (!L.length) return toast("٨ صور تكفي في الرسالة الوحدة.");
        say("جارٍ رفع الصورة…");
        try { for (const f of L) { const x = await addPic(f); if (chg) { const was = chg.img; Object.assign(chg, x); dropPic(was); } else D.blocks.push({ id: rid(), t: "img", ...x }); } drawBlocks(); touch(); }
        catch (err) { say("ما انرفعت الصورة: " + oops(err), true); }
      }
    });
    panel.addEventListener("toggle", (e) => { if (e.target.dataset.g) OPEN[e.target.dataset.g] = e.target.open; }, true);
    panel.addEventListener("click", (e) => {
      if (!D) return; const add = e.target.closest("[data-add]"), to = e.target.closest("[data-adto]"), op = e.target.closest("[data-op]");
      if (add) {
        const b = add.dataset.add === "btn" ? { id: rid(), t: "btn", v: "اطلب خدمة", url: SITE + "request.html" } : { id: rid(), t: "text", v: "" };
        D.blocks.push(b); drawBlocks(); touch(); const c = document.querySelector(`#ad-blocks [data-id="${b.id}"]`); c.scrollIntoView({ block: "nearest" }); return c.querySelector("[data-k]").focus();
      }
      if (to) { D.to = to.dataset.adto; OPEN = {}; drawWho(); return touch(); }
      if (!op) return; const b = at(op), i = D.blocks.indexOf(b), o = op.dataset.op, box = op.closest("[data-id]");
      if (o === "name") { const t = box.querySelector("textarea"), s = t.selectionStart; t.setRangeText("{الاسم}", s, t.selectionEnd, "end"); b.v = t.value; t.focus(); return touch(); }
      if (o === "big") { b.big = !b.big; op.setAttribute("aria-pressed", b.big); return touch(); }
      if (o === "del") { if ((b.t === "img" || (b.v || "").trim()) && !C.arm(op, "اضغطي «حذف» مرة ثانية للتأكيد.")) return; D.blocks.splice(i, 1); drawBlocks(); dropPic(b.img); return touch(); }
      const j = i + (o === "up" ? -1 : 1); [D.blocks[i], D.blocks[j]] = [D.blocks[j], D.blocks[i]]; drawBlocks(); touch();
      const c = document.querySelector(`#ad-blocks [data-id="${b.id}"]`), k = c.querySelector(`[data-op="${o}"]:not(:disabled)`) || c.querySelector(".ib:not(:disabled)"); c.scrollIntoView({ block: "nearest" }); k.focus();
    });
    document.querySelectorAll("[data-addev]").forEach(b => b.addEventListener("click", () => { document.querySelectorAll("[data-addev]").forEach(x => x.setAttribute("aria-pressed", x === b)); $("ad-prev").classList.toggle("mobile", b.dataset.addev === "mobile"); }));
    $("ad-show").addEventListener("click", () => $("ad-prev").classList.add("open")); $("ad-hide").addEventListener("click", () => $("ad-prev").classList.remove("open"));

    async function open() {
      const top = () => { if (matchMedia("(max-width:980px)").matches) $("v-ads").scrollIntoView(); };
      if (on) return top(); on = true; $("ad-load").hidden = false; $("ad-load").textContent = "جارٍ التحميل…"; panel.hidden = true;
      if (!frame.srcdoc) frame.srcdoc = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#e9ecf7}[data-b],h1{cursor:pointer}[data-b]:hover,h1:hover{outline:2px solid #aebdf0;outline-offset:4px}</style></head><body></body></html>`;
      try {
        const [d, p] = await Promise.all([F.getDoc(DOC("draft")), F.getDoc(DOC("people"))]);
        KIND = p.exists() && p.data().k || {}; D = blank(); if (d.exists()) { const x = d.data(); ["subject", "to"].forEach(k => { if (typeof x[k] === "string") D[k] = x[k]; }); if (Array.isArray(x.blocks) && x.blocks.length) D.blocks = x.blocks; if (Array.isArray(x.pick)) D.pick = x.pick; }
      } catch (err) { on = false; $("ad-load").textContent = "ما تحمّلت: " + oops(err) + ". حدّثي الصفحة."; return; }
      $("ad-load").hidden = true; panel.hidden = false; draw(); people(); say(""); top();
      C.sub(F.onSnapshot(F.query(F.collection(db, "mails"), F.orderBy("at", "desc"), F.limit(40)), (s) => {
        M = s.docs.map(x => ({ id: x.id, ...x.data({ serverTimestamps: "estimate" }) })).filter(m => m.state && !m.inv); drawSent();
        /* التجربة وصلت: ما لها داعي تبقى */
        M.filter(m => m.test && m.state !== "send").forEach(m => { if (TESTS.delete(m.id)) toast(m.state === "done" ? "وصلت التجربة لبريد الوكالة." : "ما انرسلت التجربة" + (m.why ? ": " + m.why : ".")); F.deleteDoc(DOC(m.id)).catch(() => {}); });
      }, (err) => toast("تعذّر تحميل الإعلانات: " + oops(err))));
      C.sub(F.onSnapshot(F.collection(db, "mailStops"), (s) => { STOPS = new Set(s.docs.map(x => x.id)); drawWho(); }, () => {}));
      C.sub(() => { clearTimeout(saveT); on = false; D = null; dirty = false; P = []; M = []; });
    }
    return { open, people, save, dirty: () => dirty };
  };
  window.WaraqAds.mail = mail; window.WaraqAds.kindOf = kindOf; window.WaraqAds.hash = hash;
})();
