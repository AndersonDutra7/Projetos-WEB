/* =========================================================
   GERADOR DE BOX SHADOW
   ========================================================= */
(function () {
  "use strict";

  var ids = ["horizontal", "vertical", "blur", "spread", "opacity"];
  var ranges = {};
  ids.forEach(function (id) {
    ranges[id] = document.getElementById(id);
  });

  var numeros = document.querySelectorAll("#sombra-controles .valor input[data-ref]");
  var cor = document.getElementById("color");
  var corValor = document.getElementById("color-valor");
  var inset = document.getElementById("inset");
  var preview = document.getElementById("preview-box");
  var regra = document.getElementById("regra");
  var regraWebkit = document.getElementById("regra-webkit");
  var regraMoz = document.getElementById("regra-moz");
  var area = document.getElementById("regra-area");
  var dica = document.getElementById("regra-dica");

  var PRESETS = {
    suave: { horizontal: 0, vertical: 10, blur: 30, spread: -8, opacity: 25, color: "#0b1330", inset: false },
    flutuante: { horizontal: 0, vertical: 30, blur: 60, spread: -20, opacity: 55, color: "#000000", inset: false },
    neon: { horizontal: 0, vertical: 0, blur: 40, spread: 4, opacity: 90, color: "#4fd8ff", inset: false },
    interna: { horizontal: 6, vertical: 6, blur: 18, spread: 0, opacity: 45, color: "#000000", inset: true },
  };

  function hexParaRgb(hex) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  function gerar() {
    var rgb = hexParaRgb(cor.value);
    var alfa = Number(ranges.opacity.value) / 100;
    var valor =
      (inset.checked ? "inset " : "") +
      ranges.horizontal.value + "px " +
      ranges.vertical.value + "px " +
      ranges.blur.value + "px " +
      ranges.spread.value + "px " +
      "rgba(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ", " + Number(alfa.toFixed(2)) + ")";

    preview.style.boxShadow = valor;
    regra.textContent = valor;
    regraWebkit.textContent = valor;
    regraMoz.textContent = valor;
    corValor.textContent = cor.value;

    numeros.forEach(function (n) {
      if (document.activeElement !== n) n.value = ranges[n.dataset.ref].value;
    });
    ids.forEach(function (id) {
      RT.pintarRange(ranges[id]);
    });

    dica.textContent = "Clique no quadro acima para copiar as regras";
    dica.classList.remove("ok");
  }

  ids.forEach(function (id) {
    ranges[id].addEventListener("input", gerar);
  });

  // campo numérico → slider (respeitando os limites)
  numeros.forEach(function (n) {
    n.addEventListener("input", function () {
      if (n.value === "" || n.value === "-") return;
      var r = ranges[n.dataset.ref];
      var v = Math.min(Number(r.max), Math.max(Number(r.min), Math.round(Number(n.value))));
      if (!isNaN(v)) {
        r.value = v;
        gerar();
      }
    });
    n.addEventListener("blur", function () {
      n.value = ranges[n.dataset.ref].value;
    });
  });

  cor.addEventListener("input", gerar);
  inset.addEventListener("change", gerar);

  document.querySelectorAll("[data-preset]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var p = PRESETS[chip.dataset.preset];
      ids.forEach(function (id) {
        ranges[id].value = p[id];
      });
      cor.value = p.color;
      inset.checked = p.inset;
      gerar();
    });
  });

  area.addEventListener("click", function () {
    var texto =
      "box-shadow: " + regra.textContent + ";\n" +
      "-webkit-box-shadow: " + regraWebkit.textContent + ";\n" +
      "-moz-box-shadow: " + regraMoz.textContent + ";";

    RT.copiar(texto).then(
      function () {
        dica.textContent = "Regra copiada com sucesso";
        dica.classList.add("ok");
        RT.falar("teddy", "Regra copiada! É só colar no CSS. 🎨");
      },
      function () {
        dica.textContent = "Não foi possível copiar. Selecione o texto manualmente.";
      }
    );
  });

  gerar();
})();
