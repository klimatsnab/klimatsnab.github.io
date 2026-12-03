/* Форма заявки: отправка в Cloudflare Worker (Telegram-бот) */
(function () {
  var ENDPOINT = "https://klimatsnab-bot.klimatsnab.workers.dev/api/lead";

  function digits(s) {
    return String(s).replace(/[^\d]/g, "");
  }

  function setStatus(form, text, kind) {
    var el = form.querySelector(".lead-status");
    if (!el) return;
    el.textContent = text;
    el.className = "lead-status" + (kind ? " " + kind : "");
  }

  document.querySelectorAll("form[data-lead]").forEach(function (form) {
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (form.dataset.sent === "1") return;

      var f = form.elements;
      var phone = f.phone.value.trim();
      var name = f.name.value.trim();
      var comment = f.comment ? f.comment.value.trim() : "";
      var consent = f.consent.checked;
      var hp = f.hp ? f.hp.value : "";

      if (!consent) {
        setStatus(form, "Отметьте согласие на обработку персональных данных.", "err");
        return;
      }
      if (digits(phone).length < 10) {
        setStatus(form, "Проверьте номер телефона — нужно не менее 10 цифр.", "err");
        f.phone.focus();
        return;
      }

      var btn = form.querySelector('button[type="submit"]');
      var btnText = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Отправляем…"; }
      setStatus(form, "");

      try {
        var res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            name: name,
            phone: phone,
            comment: comment,
            page: f.page ? f.page.value : location.pathname,
            product: f.product ? f.product.value : "",
            hp: hp,
          }),
        });
        var data = await res.json().catch(function () { return {}; });
        if (res.ok && data.ok) {
          form.dataset.sent = "1";
          if (window.ymGoal) window.ymGoal("lead_form", { product: f.product ? f.product.value : "" });
          form.innerHTML =
            '<div class="lead-done"><b>Заявка отправлена ✅</b>' +
            "<p>Менеджер свяжется с вами в рабочее время. Если срочно — " +
            '<a href="tel:+79099467997">8 909 946-79-97</a> или ' +
            '<a href="https://t.me/klimatsnab_bot" target="_blank" rel="noopener">Telegram</a>.</p></div>';
          return;
        }
        if (res.status === 429) {
          setStatus(form, "Слишком много заявок подряд. Попробуйте через час или позвоните нам.", "err");
        } else {
          setStatus(form, "Не удалось отправить. Позвоните: 8 909 946-79-97", "err");
        }
      } catch (err) {
        setStatus(form, "Нет связи с сервером. Позвоните: 8 909 946-79-97", "err");
      } finally {
        if (btn && form.dataset.sent !== "1") {
          btn.disabled = false;
          btn.textContent = btnText;
        }
      }
    });
  });
})();
