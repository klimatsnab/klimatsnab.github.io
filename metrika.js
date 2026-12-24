/* Яндекс.Метрика: счётчик 114846260, цели и уведомление о cookie */
(function () {
  var ID = 114846260;

  (function (m, e, t, r, i, k, a) {
    m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
    m[i].l = 1 * new Date();
    for (var j = 0; j < document.scripts.length; j++) {
      if (document.scripts[j].src === r) return;
    }
    k = e.createElement(t);
    a = e.getElementsByTagName(t)[0];
    k.async = 1;
    k.src = r;
    a.parentNode.insertBefore(k, a);
  })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

  window.ym(ID, "init", {
    webvisor: true,
    clickmap: true,
    accurateTrackBounce: true,
    trackLinks: true,
  });

  /* Цели: вызываются из форм и калькуляторов */
  window.ymGoal = function (name, params) {
    try {
      window.ym(ID, "reachGoal", name, params || {});
    } catch (e) {}
  };

  /* Клики по телефону, почте, Telegram и калькуляторам */
  document.addEventListener(
    "click",
    function (e) {
      var a = e.target.closest && e.target.closest("a");
      if (!a) return;
      var h = a.getAttribute("href") || "";
      if (h.indexOf("tel:") === 0) window.ymGoal("phone_click");
      else if (h.indexOf("klimatsnab_bot") >= 0) window.ymGoal("bot_open");
      else if (h.indexOf("t.me/") >= 0) window.ymGoal("telegram_click");
      else if (h.indexOf("mailto:") === 0) window.ymGoal("email_click");
      else if (h.indexOf("kalkulyator-") >= 0) window.ymGoal("calc_open");
    },
    { passive: true }
  );

  /* Уведомление о cookie — один раз, запоминается в localStorage */
  function cookieNote() {
    try {
      if (localStorage.getItem("cookie_ok") === "1") return;
    } catch (e) {
      return;
    }
    var d = document.createElement("div");
    d.className = "cookie-note";
    d.innerHTML =
      '<span class="cookie-note-txt">Мы используем cookie и Яндекс.Метрику, чтобы понимать, как работает сайт. ' +
      'Продолжая пользоваться сайтом, вы соглашаетесь с <a href="politika-konfidencialnosti.html">политикой</a>.</span>' +
      '<button type="button">Понятно</button>';
    document.body.appendChild(d);
    d.querySelector("button").addEventListener("click", function () {
      try {
        localStorage.setItem("cookie_ok", "1");
      } catch (e) {}
      d.remove();
    });
  }
  if (document.body) cookieNote();
  else document.addEventListener("DOMContentLoaded", cookieNote);
})();
