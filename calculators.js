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
    var dT = tout - tin;
    var Q = L * dT * CPV / 1000;
    var I = U > 300 ? Q * 1000 / (Math.sqrt(3) * U) : Q * 1000 / U;
    var br = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250].filter(function (x) { return x >= I * 1.15; })[0];
    return rows([
      ["Тепловая мощность", f(Q) + " кВт"],
      ["Мощность с запасом 10–15 %", f(Q * 1.12) + " кВт"],
      ["Ток (одна фаза / три фазы)", f(I) + " А"],
      ["Рекомендуемый автомат", br ? br + " А" : "подбор по проекту"],
      ["Нагрев воздуха", f(dT) + " °C", "с " + f(tin, 0) + " до " + f(tout, 0) + " °C при " + f(L, 0) + " м³/ч"]
    ]);
  };

  /* Водяной калорифер */
  CALC["kalkulyator-vodyanogo-kalorifera"] = function (g) {
    var L = g("L"), tin = g("tin"), tout = g("tout"), tw1 = g("tw1"), tw2 = g("tw2");
    var dT = tout - tin, dTw = tw1 - tw2;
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
    var Q = g("Q"), v = g("v"), shape = g("shape"), ratio = g("ratio") || 1;
    var F = Q / 3600 / v;
    var out = [["Площадь сечения", f(F, 4) + " м²"], ["Скорость воздуха", f(v) + " м/с"]];
    if (shape === "round") {
      var d = Math.sqrt(4 * F / Math.PI) * 1000;
      out.push(["Диаметр воздуховода", Math.ceil(d / 50) * 50 + " мм", "расчётный: " + f(d, 0) + " мм"]);
    } else {
      var b = Math.sqrt(F / ratio) * 1000, a = b * ratio;
      out.push(["Стороны (a × b)", Math.ceil(a / 50) * 50 + " × " + Math.ceil(b / 50) * 50 + " мм",
        "расчётные: " + f(a, 0) + " × " + f(b, 0) + " мм"]);
      out.push(["Эквивалентный диаметр", f(2 * a * b / (a + b), 0) + " мм"]);
    }
    out.push(["Рекомендация", v > 8 ? "высокая скорость — возможен шум" : v < 2 ? "низкая скорость — большой размер" : "в пределах нормы"]);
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
    if (key === "duct" && (g("Q") <= 0 || g("v") <= 0)) return;
    if (key !== "duct" && !vals.length) return;
    try {
      out.innerHTML = fn(g);
    } catch (e) {
      out.innerHTML = '<p class="calc-hint">Проверьте введённые значения.</p>';
    }
  }

  document.querySelectorAll("form[data-calc]").forEach(function (form) {
    form.addEventListener("submit", function (e) { e.preventDefault(); run(form); });
    form.addEventListener("input", function () { run(form); });
    form.addEventListener("change", function () { run(form); });
    run(form);
  });
})();
