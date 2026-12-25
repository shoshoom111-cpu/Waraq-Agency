/* «أوقفها» في آخر الإعلان: نحفظ إن صاحب هالبريد ما يبغى إعلانات (mailStops)، وسكربت البريد ما عاد يرسل له.
   الرابط فيه بصمة البريد مو البريد نفسه. والإيقاف بضغطة الزر بس، لأن برامج البريد تفتح الروابط لحالها عشان تفحصها. */
(function () {
  "use strict";
  var FB = (window.WARAQ || {}).firebase || {}, id = (location.search.match(/[?&]m=([a-f0-9]{32})(?:&|$)/) || [])[1], $ = function (i) { return document.getElementById(i); };
  function say(t) { $("out").textContent = t; }
  if (!id || !FB.projectId) { $("go").hidden = true; say("الرابط ناقص. افتحه من آخر الرسالة اللي وصلتك."); return; }
  var DB = "projects/" + FB.projectId + "/databases/(default)/documents";
  $("go").addEventListener("click", function () {
    $("go").disabled = true; say("لحظة…");
    WaraqAC.headers({ "Content-Type": "application/json" }).then(function (h) {
      return fetch("https://firestore.googleapis.com/v1/" + DB + ":commit?key=" + encodeURIComponent(FB.apiKey), { method: "POST", headers: h, body: JSON.stringify({ writes: [{ update: { name: DB + "/mailStops/" + id, fields: {} }, updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }] }] }) });
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      $("go").hidden = true; say("تم. ما عاد توصلك إعلاناتنا.");
    }).catch(function () { $("go").disabled = false; say("ما ضبطت. جرّب مرة ثانية، أو رد على الرسالة بكلمة «إيقاف»."); });
  });
})();
