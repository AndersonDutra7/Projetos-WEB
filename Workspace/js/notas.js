/* =========================================================
   DEVNOTES — bloco de notas
   ========================================================= */
(function () {
  "use strict";

  var CORES = ["amarelo", "rosa", "azul", "verde", "laranja"]; // cores de post-it

  var form = document.getElementById("nota-form");
  var input = document.getElementById("nota-input");
  var busca = document.getElementById("nota-busca");
  var grade = document.getElementById("nota-grade");
  var vazio = document.getElementById("nota-vazio");
  var vazioTexto = document.getElementById("nota-vazio-texto");
  var exportar = document.getElementById("nota-exportar");

  var salvarTimer;

  function alterar(id, mudanca) {
    var todas = WS.notas();
    var n = todas.find(function (x) {
      return x.id === id;
    });
    if (!n) return null;
    mudanca(n);
    WS.salvarNotas(todas);
    return n;
  }

  function data(ms) {
    var d = new Date(ms);
    var hoje = new Date();
    var hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    if (d.toDateString() === hoje.toDateString()) return "hoje, " + hora;
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) + ", " + hora;
  }

  function botao(icone, classe, rotulo) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "icone-btn " + classe;
    b.setAttribute("aria-label", rotulo);
    b.title = rotulo;
    b.innerHTML = '<i class="bi ' + icone + '"></i>';
    return b;
  }

  // cada post-it fica levemente torto, sempre do mesmo jeito
  function giro(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
    return ((Math.abs(h) % 7) - 3) * 0.8;
  }

  function ajustarAltura(area) {
    area.style.height = "auto";
    area.style.height = area.scrollHeight + "px";
  }

  function criarCard(n) {
    var card = document.createElement("article");
    card.className = "nota cor-" + (CORES.indexOf(n.cor) === -1 ? "amarelo" : n.cor) + (n.fixa ? " fixa" : "");
    card.dataset.id = n.id;
    card.style.setProperty("--giro", giro(n.id) + "deg");

    var topo = document.createElement("div");
    topo.className = "nota-topo";
    var quando = document.createElement("span");
    quando.className = "mono nota-data";
    quando.textContent = (n.fixa ? "📌 fixada · " : "") + data(n.editada);
    var fixar = botao(n.fixa ? "bi-pin-angle-fill" : "bi-pin-angle", "fixar", n.fixa ? "Desafixar nota" : "Fixar nota");
    fixar.setAttribute("aria-pressed", String(!!n.fixa));
    topo.append(quando, fixar);

    var area = document.createElement("textarea");
    area.value = n.texto;
    area.placeholder = "Adicione algum texto";
    area.rows = 3;
    area.setAttribute("aria-label", "Conteúdo da nota");

    var rodape = document.createElement("div");
    rodape.className = "nota-rodape";
    rodape.append(
      botao("bi-palette", "cor", "Trocar a cor"),
      botao("bi-copy", "duplicar", "Duplicar nota"),
      botao("bi-trash3", "remover", "Excluir nota")
    );

    card.append(topo, area, rodape);
    requestAnimationFrame(function () {
      ajustarAltura(area);
    });
    return card;
  }

  function render() {
    var termo = WS.normalizar(busca.value.trim());
    var todas = WS.notas();
    var visiveis = todas.filter(function (n) {
      return !termo || WS.normalizar(n.texto).indexOf(termo) !== -1;
    });
    grade.replaceChildren.apply(grade, visiveis.map(criarCard));
    vazio.hidden = visiveis.length > 0;
    vazioTexto.textContent = todas.length
      ? "Nenhuma nota com “" + busca.value.trim() + "”. O Ralph procurou em todo canto!"
      : "Nenhuma nota ainda. O Ralph está esperando sua primeira ideia!";
  }

  /* ---------- criar ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var texto = input.value.trim();
    if (!texto) {
      input.focus();
      RT.falar("ralph", "O que vamos anotar? Escreve aí! 📝");
      return;
    }
    var todas = WS.notas();
    todas.push({ id: WS.novoId(), texto: texto, fixa: false, cor: CORES[todas.length % CORES.length], editada: Date.now() });
    WS.salvarNotas(todas);
    input.value = "";
    busca.value = "";
    render();
    RT.falar("ralph", "Nota guardada! 🗒️");
  });

  /* ---------- editar (salva enquanto digita, sem perder a última letra) ---------- */
  grade.addEventListener("input", function (e) {
    if (e.target.tagName !== "TEXTAREA") return;
    var area = e.target;
    var id = area.closest(".nota").dataset.id;
    ajustarAltura(area);
    clearTimeout(salvarTimer);
    salvarTimer = setTimeout(function () {
      alterar(id, function (n) {
        n.texto = area.value;
        n.editada = Date.now();
      });
    }, 300);
  });

  /* ---------- fixar, cor, duplicar, excluir ---------- */
  grade.addEventListener("click", function (e) {
    var card = e.target.closest(".nota");
    if (!card) return;
    var id = card.dataset.id;

    if (e.target.closest(".fixar")) {
      var n = alterar(id, function (x) {
        x.fixa = !x.fixa;
      });
      render();
      RT.falar("teddy", n && n.fixa ? "Nota fixada no topo! 📌" : "Nota desafixada.");
    } else if (e.target.closest(".cor")) {
      var nota = alterar(id, function (x) {
        x.cor = CORES[(Math.max(CORES.indexOf(x.cor), 0) + 1) % CORES.length];
      });
      if (nota) card.className = card.className.replace(/cor-\w+/, "cor-" + nota.cor);
    } else if (e.target.closest(".duplicar")) {
      var todas = WS.notas();
      var original = todas.find(function (x) {
        return x.id === id;
      });
      if (!original) return;
      todas.push({ id: WS.novoId(), texto: original.texto, fixa: false, cor: original.cor, editada: Date.now() });
      WS.salvarNotas(todas);
      render();
      RT.falar("teddy", "Nota duplicada! 📄📄");
    } else if (e.target.closest(".remover")) {
      card.classList.add("saindo");
      setTimeout(function () {
        WS.salvarNotas(
          WS.notas().filter(function (x) {
            return x.id !== id;
          })
        );
        render();
      }, 220);
      RT.falar("ralph", "Nota excluída. 🗑️");
    }
  });

  busca.addEventListener("input", render);

  /* ---------- exportar CSV (abre certinho no Excel) ---------- */
  function celula(valor) {
    return '"' + String(valor).replace(/"/g, '""') + '"';
  }

  exportar.addEventListener("click", function () {
    var notas = WS.notas();
    if (!notas.length) {
      RT.falar("ralph", "Ainda não há notas para exportar. 🐾");
      return;
    }
    var linhas = [["Conteúdo", "Fixada", "Cor", "Editada em"]].concat(
      notas.map(function (n) {
        return [n.texto, n.fixa ? "Sim" : "Não", n.cor, new Date(n.editada).toLocaleString("pt-BR")];
      })
    );
    var csv = "﻿" + linhas.map(function (l) {
      return l.map(celula).join(";");
    }).join("\r\n");
    var link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "devnotes-ralph-teddy.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(link.href);
    }, 1000);
    RT.falar("teddy", WS.plural(notas.length, "nota exportada", "notas exportadas") + " em CSV! 📊");
  });

  // ao voltar para a tela, mostra o estado atual
  document.addEventListener("tela:aberta", function (e) {
    if (e.detail.id === "notas") render();
  });

  render();
})();
