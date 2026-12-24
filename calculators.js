/* Калькуляторы Климатснаб — без зависимостей */
(function () {
  var RHO = 1.2;        // плотность воздуха, кг/м3 (при 20 °C)
  var CPV = 0.335;      // Вт на (м3/ч · K): 1.2 * 1.005 / 3.6
  var NU = 1.5e-5;      // кинематическая вязкость воздуха, м2/с

  function num(el) {
    var v = parseFloat(String(el && el.value || "").replace(",", ".").replace(/\s/g, ""));
    return isFinite(v) ? v : NaN;
  }
  function f(v, d) {
    if (!isFinite(v)) return "—";
    return v.toLocaleString("ru-RU", { minimumFractionDigits: d === undefined ? 1 : d, maximumFractionDigits: d === undefined ? 1 : d });
  }
  function rows(list) {
    return list.map(function (r) {
      return '<div class="crow"><span>' + r[0] + "</span><b>" + r[1] + "</b></div>" +
        (r[2] ? '<p class="cnote">' + r[2] + "</p>" : "");
    }).join("");
  }

  var CALC = {};

  /* Электрический калорифер */
  CALC["kalkulyator-elektricheskogo-kalorifera"] = function (g) {
    var L = g("L"), tin = g("tin"), tout = g("tout"), U = g("U");
    if (!(L > 0)) return '<p class="calc-hint">Укажите расход воздуха больше нуля.</p>';
    var dT = tout - tin;
    if (!(dT > 0)) return '<p class="calc-hint">Температура воздуха на выходе должна быть выше начальной: иначе это режим охлаждения, а не нагрева калорифером.</p>';
    var Q = L * dT * CPV / 1000;
    var Qr = Q * 1.12;
    var three = U > 300;
    var I = three ? Q * 1000 / (Math.sqrt(3) * U) : Q * 1000 / U;
    var Ir = three ? Qr * 1000 / (Math.sqrt(3) * U) : Qr * 1000 / U;
    var br = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250].filter(function (x) { return x >= Ir; })[0];
    return rows([
      ["Тепловая мощность", f(Q) + " кВт"],
      ["Мощность с запасом 12 %", f(Qr) + " кВт"],
      ["Ток (" + (three ? "3 фазы, " : "1 фаза, ") + f(U, 0) + " В)", f(I) + " А", "при мощности с запасом 12 %: " + f(Ir, 1) + " А"],
      ["Рекомендуемый автомат", br ? br + " А" : "подбор по проекту"],
      ["Нагрев воздуха", f(dT) + " °C", "с " + f(tin, 0) + " до " + f(tout, 0) + " °C при " + f(L, 0) + " м³/ч"]
    ]);
  };

  /* Водяной калорифер */
  CALC["kalkulyator-vodyanogo-kalorifera"] = function (g) {
    var L = g("L"), tin = g("tin"), tout = g("tout"), tw1 = g("tw1"), tw2 = g("tw2");
    var dT = tout - tin, dTw = tw1 - tw2;
    if (!(L > 0)) return '<p class="calc-hint">Укажите расход воздуха больше нуля.</p>';
    if (!(dT > 0)) return '<p class="calc-hint">Температура воздуха на выходе должна быть выше начальной — иначе это режим охлаждения.</p>';
    if (!(dTw > 0)) return '<p class="calc-hint">Температура воды на входе (подача) должна быть выше, чем на выходе (обратка). Сейчас задано ' + f(tw1, 0) + ' → ' + f(tw2, 0) + ' °C.</p>';
    var Q = L * dT * CPV / 1000;
    var G = 0.86 * Q / dTw;
    return rows([
      ["Тепловая мощность", f(Q) + " кВт"],
      ["Расход воды", f(G, 2) + " м³/ч"],
      ["Расход воды", f(G / 3.6, 2) + " л/с"],
      ["Перепад воды", f(dTw, 0) + " °C", f(tw1, 0) + " → " + f(tw2, 0) + " °C"],
      ["Нагрев воздуха", f(dT) + " °C", f(L, 0) + " м³/ч, с " + f(tin, 0) + " до " + f(tout, 0) + " °C"]
    ]);
  };

  /* Сечение воздуховода */
  CALC["kalkulyator-secheniya-vozduhovoda"] = function (g) {
    var mode = g("mode") || "size", shape = g("shape") || "round";
    var Q = g("Q"), v = g("v"), ratio = g("ratio") || 1;
    var d = g("d") / 1000, a = g("a") / 1000, b = g("b") / 1000;
    var F, out = [];

    if (mode === "size") {
      if (!(Q > 0) || !(v > 0)) return '<p class="calc-hint">Укажите расход воздуха и скорость.</p>';
      F = Q / 3600 / v;
      out.push(["Площадь сечения", f(F, 4) + " м²"]);
      if (shape === "round") {
        var dd = Math.sqrt(4 * F / Math.PI) * 1000;
        out.push(["Диаметр воздуховода", Math.ceil(dd / 50) * 50 + " мм", "расчётный: " + f(dd, 0) + " мм"]);
      } else {
        var bb = Math.sqrt(F / ratio) * 1000, aa = bb * ratio;
        out.push(["Стороны (a × b)", Math.ceil(aa / 50) * 50 + " × " + Math.ceil(bb / 50) * 50 + " мм",
          "расчётные: " + f(aa, 0) + " × " + f(bb, 0) + " мм"]);
        out.push(["Эквивалентный диаметр", f(2 * aa * bb / (aa + bb), 0) + " мм"]);
      }
      out.push(["Скорость воздуха", f(v) + " м/с"]);
    } else {
      F = shape === "round" ? Math.PI * d * d / 4 : a * b;
      if (!(F > 0)) return '<p class="calc-hint">Укажите размер сечения: диаметр или длину сторон.</p>';
      out.push(["Площадь сечения", f(F, 4) + " м²"]);
      if (shape === "rect") out.push(["Эквивалентный диаметр", f(2 * a * b / (a + b) * 1000, 0) + " мм"]);
      if (mode === "velocity") {
        if (!(Q > 0)) return '<p class="calc-hint">Укажите расход воздуха.</p>';
        v = Q / 3600 / F;
        out.push(["Скорость воздуха", f(v) + " м/с"]);
      } else {
        if (!(v > 0)) return '<p class="calc-hint">Укажите скорость воздуха.</p>';
        Q = 3600 * F * v;
        out.push(["Скорость воздуха", f(v) + " м/с"]);
        out.push(["Расход воздуха", f(Q, 0) + " м³/ч"]);
      }
    }
    if (v) out.push(["Оценка скорости", v > 8 ? "высокая — возможен шум" : v < 2 ? "низкая — большой размер" : "в пределах нормы"]);
    return rows(out);
  };

  /* Скорость воздуха в воздуховоде */
  CALC["kalkulyator-skorosti-vozduha"] = function (g) {
    var shape = g("shape") || "round", Q = g("Q");
    var d = g("d") / 1000, a = g("a") / 1000, b = g("b") / 1000;
    var F = shape === "round" ? Math.PI * d * d / 4 : a * b;
    if (!(F > 0)) return '<p class="calc-hint">Укажите размер сечения: диаметр или стороны.</p>';
    if (!(Q > 0)) return '<p class="calc-hint">Укажите расход воздуха.</p>';
    var v = Q / 3600 / F;
    var verdict = v > 12 ? "очень высокая — сильный шум и рост потерь"
      : v > 8 ? "выше рекомендуемой для магистралей"
      : v < 2 ? "низкая — сечение завышено" : "в рекомендуемом диапазоне";
    var out = [["Площадь сечения", f(F, 4) + " м²"], ["Скорость воздуха", f(v) + " м/с"],
               ["Оценка", verdict]];
    if (shape === "rect") out.push(["Эквивалентный диаметр", f(2 * a * b / (a + b) * 1000, 0) + " мм"]);
    out.push(["Расход воздуха", f(Q, 0) + " м³/ч"]);
    return rows(out);
  };

  /* Потери давления */
  CALC["kalkulyator-poteri-davleniya"] = function (g) {
    var Q = g("Q"), d = g("d") / 1000, Lp = g("Lp"), z = g("z") || 0, k = g("k");
    var F = Math.PI * d * d / 4, v = Q / 3600 / F, Re = v * d / NU;
    var lam = 0.11 * Math.pow(k / 1000 / d + 68 / Re, 0.25);
    var pd = RHO * v * v / 2;
    var dpF = lam * (Lp / d) * pd, dpZ = z * pd, dp = dpF + dpZ;
    return rows([
      ["Скорость воздуха", f(v) + " м/с"],
      ["Динамическое давление", f(pd, 1) + " Па"],
      ["Коэффициент трения λ", f(lam, 3)],
      ["Потери на трение", f(dpF, 0) + " Па"],
      ["Потери в местных сопротивлениях", f(dpZ, 0) + " Па"],
      ["Итого потери давления", f(dp, 0) + " Па", "Re = " + Math.round(Re).toLocaleString("ru-RU")]
    ]);
  };

  /* Воздухообмен */
  CALC["kalkulyator-vozduhoobmena"] = function (g) {
    var V = g("V"), n = g("n"), N = g("N"), norm = g("norm"), S = g("S"), perM2 = 3;
    var byMult = V * n, byPeople = N * norm, byArea = S * perM2;
    var res = Math.max(byMult, byPeople, byArea);
    return rows([
      ["По кратности (V × n)", f(byMult, 0) + " м³/ч"],
      ["По людям (N × норма)", f(byPeople, 0) + " м³/ч", f(N, 0) + " чел. × " + f(norm, 0) + " м³/ч"],
      ["По площади (3 м³/ч на м²)", f(byArea, 0) + " м³/ч"],
      ["Расчётный воздухообмен", f(res, 0) + " м³/ч", "принимается наибольшее значение"]
    ]);
  };

  /* Мощность вентилятора */
  CALC["kalkulyator-moshchnosti-ventilyatora"] = function (g) {
    var Q = g("Q"), dp = g("dp"), eff = g("eff") || 0.7, res = g("res");
    var N = Q * dp / (3600 * 1000 * eff);
    return rows([
      ["Мощность на валу", f(N, 2) + " кВт"],
      ["Мощность двигателя с запасом", f(N * (1 + res / 100), 2) + " кВт"],
      ["КПД вентилятора", f(eff, 2)],
      ["Запас", f(res, 0) + " %"]
    ]);
  };

  /* Конвертер расхода */
  CALC["kalkulyator-rashoda-vozduha"] = function (g) {
    var v = g("val"), from = g("from");
    var m3h = from === "m3h" ? v : from === "ls" ? v * 3.6 : from === "m3min" ? v * 60 : v * 1.699;
    return rows([
      ["м³/ч", f(m3h, 1)],
      ["л/с", f(m3h / 3.6, 1)],
      ["м³/мин", f(m3h / 60, 2)],
      ["CFM (фут³/мин)", f(m3h / 1.699, 1)]
    ]);
  };

  function collect(form) {
    return function (name) {
      var el = form.elements[name];
      if (!el) return NaN;
      if (el.type === "radio") {
        var c = form.querySelector('input[name="' + name + '"]:checked');
        return c ? c.value : NaN;
      }
      if (el.tagName === "SELECT") return el.value;
      return num(el);
    };
  }

  function run(form) {
    var key = form.getAttribute("data-calc");
    var fn = CALC[key];
    if (!fn) return;
    var out = form.querySelector(".calc-res") || document.getElementById("res-" + key);
    var g = collect(form);
    var vals = [];
    for (var i = 0; i < form.elements.length; i++) {
      var el = form.elements[i];
      if (!el.name) continue;
      if (el.type === "radio") continue;
      if (el.required && (el.value === "" || (el.type === "number" && !isFinite(num(el))))) {
        out.innerHTML = '<p class="calc-hint">Заполните поле «' + (el.dataset.label || el.name) + '».</p>';
        return;
      }
      if (isFinite(num(el))) vals.push(num(el));
    }
    if (key !== "duct" && !vals.length) return;
    try {
      out.innerHTML = fn(g);
    } catch (e) {
      out.innerHTML = '<p class="calc-hint">Проверьте введённые значения.</p>';
    }
  }

  function setupVisibility(form) {
    var modeEl = form.elements["mode"], shapeEl = form.elements["shape"];
    if (!modeEl && !shapeEl) return;
    function upd() {
      var mode = modeEl ? modeEl.value : "", shape = shapeEl ? shapeEl.value : "";
      form.querySelectorAll("[data-show]").forEach(function (el) {
        var req = el.getAttribute("data-show").split(/\s+/);
        var needsMode = req.filter(function (t) { return t === "size" || t === "velocity" || t === "flow"; });
        var needsShape = req.filter(function (t) { return t === "round" || t === "rect"; });
        var show = (!needsMode.length || needsMode.indexOf(mode) >= 0) &&
                   (!needsShape.length || needsShape.indexOf(shape) >= 0);
        el.style.display = show ? "" : "none";
      });
    }
    if (modeEl) modeEl.addEventListener("change", upd);
    if (shapeEl) shapeEl.addEventListener("change", upd);
    upd();
  }

  document.querySelectorAll("form[data-calc]").forEach(function (form) {
    setupVisibility(form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      run(form);
      if (window.ymGoal) window.ymGoal("calc_use", { calc: form.getAttribute("data-calc") });
    });
    form.addEventListener("input", function () { run(form); });
    form.addEventListener("change", function () { run(form); });
    run(form);
  });
})();
