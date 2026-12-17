/* =========================================================
   APP — rotas, tema, narrador (Ralph & Teddy) e utilidades do Workspace
   ========================================================= */
(function () {
  "use strict";

  var TITULO_BASE = "Ralph & Teddy · Anderson Dutra";
  var telas = document.querySelectorAll(".tela");
  var abas = document.querySelectorAll(".abas a[data-rota]");

  /* ---------- Rotas por hash (#painel, #tarefas, #notas) ---------- */
  function mostrarTela() {
    var id = (location.hash || "#painel").slice(1);
    var alvo = document.getElementById(id);
    if (!alvo || !alvo.classList.contains("tela")) {
      id = "painel";
      alvo = document.getElementById(id);
    }

    telas.forEach(function (tela) {
      tela.hidden = tela !== alvo;
    });

    abas.forEach(function (aba) {
      var ativa = aba.dataset.rota === id;
      aba.classList.toggle("ativo", ativa);
      if (ativa) {
        aba.setAttribute("aria-current", "page");
        // mantém a aba visível no menu rolável do celular
        aba.scrollIntoView({ block: "nearest", inline: "center" });
      } else {
        aba.removeAttribute("aria-current");
      }
    });

    // a cor de destaque do fundo acompanha a ferramenta aberta
    var cor = alvo.style.getPropertyValue("--cor");
    if (cor) document.body.style.setProperty("--cor", cor);
    else document.body.style.removeProperty("--cor");

    document.title = alvo.dataset.titulo + " · " + TITULO_BASE;
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent("tela:aberta", { detail: { id: id } }));
  }

  window.addEventListener("hashchange", mostrarTela);
  mostrarTela();

  /* ---------- Tema (mesma chave do portfólio) ---------- */
  var raiz = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');

  function aplicarTema(tema) {
    raiz.setAttribute("data-theme", tema);
    if (meta) meta.setAttribute("content", tema === "light" ? "#b98552" : "#2e1e12");
  }

  aplicarTema(raiz.getAttribute("data-theme") || "light");

  document.getElementById("btn-tema").addEventListener("click", function () {
    var novo = raiz.getAttribute("data-theme") === "light" ? "dark" : "light";
    aplicarTema(novo);
    try {
      localStorage.setItem("tema", novo);
    } catch (e) {}
    falar(novo === "light" ? "teddy" : "ralph", novo === "light" ? "Bom dia! Abri a janela. ☀️" : "Acendi a luminária! 💡");
  });

  /* ---------- Narrador: Ralph ou Teddy avisam o que aconteceu ---------- */
  var narrador = document.getElementById("narrador");
  var foto = document.getElementById("narrador-foto");
  var texto = document.getElementById("narrador-texto");
  var timer;

  function falar(personagem, mensagem) {
    foto.src = "img/" + (personagem === "ralph" ? "ralph" : "teddy") + ".webp";
    texto.textContent = mensagem;
    narrador.classList.add("mostrar");
    clearTimeout(timer);
    timer = setTimeout(function () {
      narrador.classList.remove("mostrar");
    }, 2800);
  }

  /* ---------- Copiar para a área de transferência ---------- */
  function copiar(conteudo) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(conteudo);
    }
    return new Promise(function (ok, erro) {
      var area = document.createElement("textarea");
      area.value = conteudo;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy") ? ok() : erro();
      } catch (e) {
        erro(e);
      }
      document.body.removeChild(area);
    });
  }

  /* ---------- Preenchimento colorido dos sliders ---------- */
  function pintarRange(range) {
    var min = Number(range.min) || 0;
    var max = Number(range.max) || 100;
    var pct = ((Number(range.value) - min) / (max - min)) * 100;
    range.style.setProperty("--pct", pct + "%");
  }

  document.addEventListener("input", function (e) {
    if (e.target.matches('input[type="range"]')) pintarRange(e.target);
  });

  document.getElementById("ano").textContent = new Date().getFullYear();

  window.RT = {
    falar: falar,
    copiar: copiar,
    pintarRange: pintarRange,
    reduzirMovimento: function () {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    },
  };
})();
