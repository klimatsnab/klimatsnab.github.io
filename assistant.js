/* ИИ-помощник сайта: виджет и обмен с /api/chat */
(function () {
  var API = "https://klimatsnab-bot.klimatsnab.workers.dev/api/chat";
  var history = [];
  var busy = false;
  var started = false;

  var css = document.createElement("style");
  css.textContent = [
    ".ai-fab{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:50;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:12px 16px;background:linear-gradient(135deg,#37c3ff,#18e0b8);color:#04141c;font:inherit;font-weight:700;font-size:14px;cursor:pointer;box-shadow:0 8px 24px #0009,0 0 0 1px #ffffff22;transition:transform .2s}",
    ".ai-fab:hover{transform:translateY(-2px)}",
    ".ai-fab svg{width:18px;height:18px}",
    ".ai-panel{position:fixed;left:16px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:51;width:min(380px,calc(100vw - 32px));max-height:min(560px,75vh);display:none;flex-direction:column;background:#0b151d;border:1px solid var(--bd,#15283a);border-radius:18px;overflow:hidden;box-shadow:0 18px 50px #000b}",
    ".ai-panel.on{display:flex}",
    ".ai-head{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--bd,#15283a);background:#08131b}",
    ".ai-head b{font-size:15px;color:var(--tx,#e9f2f8)}",
    ".ai-head span{font-size:11px;color:#8fa6b6}",
    ".ai-close{margin-left:auto;background:none;border:0;color:#8fa6b6;font-size:22px;line-height:1;cursor:pointer;padding:4px 6px}",
    ".ai-body{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}",
    ".ai-msg{max-width:88%;padding:10px 12px;border-radius:14px;font-size:14px;line-height:1.45;white-space:pre-line}",
    ".ai-msg.bot{background:#101f2a;border:1px solid #1b3b4f;color:#dbe9f3;align-self:flex-start;border-bottom-left-radius:4px}",
    ".ai-msg.me{background:#37c3ff;color:#04141c;align-self:flex-end;border-bottom-right-radius:4px}",
    ".ai-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}",
    ".ai-links a{font-size:13px;padding:6px 10px;border-radius:999px;background:#12283a;color:#37c3ff;text-decoration:none;border:1px solid #1b3b4f}",
    ".ai-links a:hover{background:#173347}",
    ".ai-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px}",
    ".ai-chips button{font-size:12px;padding:7px 10px;border-radius:999px;background:#0f2231;border:1px solid #1b3b4f;color:#9fc4d8;cursor:pointer}",
    ".ai-chips button:hover{color:#37c3ff;border-color:#254a63}",
    ".ai-form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--bd,#15283a);background:#08131b}",
    ".ai-form input{flex:1;background:#0b151d;border:1px solid #1b3b4f;border-radius:10px;color:#e9f2f8;padding:10px 12px;font:inherit;font-size:16px}",
    ".ai-form input:focus{outline:2px solid #37c3ff;outline-offset:1px}",
    ".ai-form button{background:#37c3ff;color:#04141c;border:0;border-radius:10px;padding:0 14px;font-weight:700;cursor:pointer}",
    ".ai-form button:disabled{opacity:.5;cursor:default}",
    ".ai-note{font-size:11px;color:#6d8494;padding:0 14px 10px;margin:0}",
    ".ai-typing{display:flex;gap:4px;align-self:flex-start;padding:10px 12px}",
    ".ai-typing i{width:6px;height:6px;border-radius:50%;background:#5b7c92;animation:aib 1s infinite}",
    ".ai-typing i:nth-child(2){animation-delay:.15s}.ai-typing i:nth-child(3){animation-delay:.3s}",
    "@keyframes aib{0%,80%,100%{opacity:.3}40%{opacity:1}}",
    "@media(max-width:560px){.ai-panel{left:8px;right:8px;width:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px))}.ai-fab{left:12px;padding:11px 14px;font-size:13px}}",
    "@media(prefers-reduced-motion:reduce){.ai-fab,.ai-typing i{animation:none;transition:none}}",
  ].join("");
  document.head.appendChild(css);

  var fab = document.createElement("button");
  fab.className = "ai-fab";
  fab.type = "button";
  fab.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/></svg><span>Спросить ИИ</span>';

  var panel = document.createElement("div");
  panel.className = "ai-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "ИИ-помощник Климатснаб");
  panel.innerHTML =
    '<div class="ai-head"><b>Помощник</b><span>расчёт · каталог</span>' +
    '<button class="ai-close" type="button" aria-label="Закрыть">×</button></div>' +
    '<div class="ai-body" aria-live="polite"></div>' +
    '<div class="ai-chips"></div>' +
    '<form class="ai-form"><input type="text" maxlength="400" placeholder="Например: 2000 м³/ч, с −20 до +20" aria-label="Ваш вопрос"><button type="submit">→</button></form>' +
    '<p class="ai-note">Отвечает ИИ, точные характеристики и цену подтверждает менеджер.</p>';

  document.body.appendChild(fab);
  document.body.appendChild(panel);

  var body = panel.querySelector(".ai-body");
  var chips = panel.querySelector(".ai-chips");
  var form = panel.querySelector("form");
  var input = form.querySelector("input");
  var send = form.querySelector("button");

  function scroll() {
    body.scrollTop = body.scrollHeight;
  }

  function add(role, text, links) {
    var d = document.createElement("div");
    d.className = "ai-msg " + (role === "me" ? "me" : "bot");
    d.textContent = text;
    if (links && links.length) {
      var wrap = document.createElement("div");
      wrap.className = "ai-links";
      links.forEach(function (l) {
        var a = document.createElement("a");
        a.href = l.url;
        a.textContent = l.label;
        wrap.appendChild(a);
      });
      d.appendChild(wrap);
    }
    body.appendChild(d);
    scroll();
  }

  function typing(on) {
    var t = body.querySelector(".ai-typing");
    if (on && !t) {
      t = document.createElement("div");
      t.className = "ai-typing";
      t.innerHTML = "<i></i><i></i><i></i>";
      body.appendChild(t);
      scroll();
    } else if (!on && t) {
      t.remove();
    }
  }

  var QUICK = [
    "Сколько кВт на 1000 м³/ч с −20 до +20?",
    "Диаметр воздуховода при 1000 м³/ч и 5 м/с",
    "Потери давления на 20 м, Ø200",
    "Покажи клапаны дымоудаления",
  ];

  function renderChips() {
    chips.innerHTML = "";
    QUICK.forEach(function (q) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = q;
      b.addEventListener("click", function () {
        input.value = q;
        form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit", { cancelable: true }));
      });
      chips.appendChild(b);
    });
  }

  async function ask(text) {
    if (busy || !text) return;
    busy = true;
    send.disabled = true;
    add("me", text);
    history.push({ role: "user", content: text });
    typing(true);
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 45000) : null;
    try {
      var req = {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text, history: history.slice(-6), page: location.pathname }),
      };
      if (ctrl) req.signal = ctrl.signal;
      var res = await fetch(API, req);
      var data = await res.json().catch(function () { return {}; });
      typing(false);
      var reply = res.ok && data && data.reply ? data.reply : "Не получилось ответить. Позвоните: 8 909 946-79-97";
      add("bot", reply, data && data.links);
      history.push({ role: "assistant", content: reply });
      if (window.ymGoal) window.ymGoal("ai_message");
    } catch (e) {
      typing(false);
      var msg = e && e.name === "AbortError"
        ? "Помощник отвечает дольше обычного. Попробуйте ещё раз чуть позже или напишите нам сразу:"
        : "Нет связи с помощником. Позвоните: 8 909 946-79-97 или напишите в Telegram.";
      add("bot", msg, [
        { label: "Telegram", url: "https://t.me/klimatsnab_bot" },
      ]);
    } finally {
      if (timer) clearTimeout(timer);
      busy = false;
      send.disabled = false;
      input.value = "";
      input.focus();
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    ask(input.value.trim().slice(0, 400));
  });

  function open() {
    panel.classList.add("on");
    fab.style.display = "none";
    if (!started) {
      started = true;
      add(
        "bot",
        "Здравствуйте! Я помогу посчитать калорифер, сечение воздуховода, потери давления или найти оборудование.\nОпишите задачу — например: «2000 м³/ч, с −20 до +20»."
      );
      renderChips();
      if (window.ymGoal) window.ymGoal("ai_open");
    }
    input.focus();
  }

  function close() {
    panel.classList.remove("on");
    fab.style.display = "";
    fab.focus();
  }

  fab.addEventListener("click", open);
  panel.querySelector(".ai-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && panel.classList.contains("on")) close();
  });
})();
