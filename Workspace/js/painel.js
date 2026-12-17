/* =========================================================
   PAINEL — saudação, números, progresso e atalhos
   ========================================================= */
(function () {
  "use strict";

  var el = function (id) {
    return document.getElementById(id);
  };

  function saudar() {
    var h = new Date().getHours();
    var periodo = h < 5 ? "boa noite" : h < 12 ? "bom dia" : h < 18 ? "boa tarde" : "boa noite";
    el("saudacao-rotulo").textContent = periodo + "!";
  }

  function resumo(afazer, feitas, notas) {
    if (!afazer && !feitas && !notas) return "Suas tarefas e anotações num só lugar, salvas no seu navegador.";
    if (!afazer && feitas) return "Tudo concluído por aqui! O Ralph e o Teddy estão orgulhosos. 🐾";
    return (
      "Você tem " + WS.plural(afazer, "tarefa a fazer", "tarefas a fazer") +
      " e " + WS.plural(notas, "nota guardada", "notas guardadas") + "."
    );
  }

  function itemVazio(texto) {
    var li = document.createElement("li");
    li.className = "mini-vazio";
    li.textContent = texto;
    return li;
  }

  function render() {
    var tarefas = WS.tarefas();
    var notas = WS.notas();
    var feitas = tarefas.filter(function (t) {
      return t.feita;
    }).length;
    var afazer = tarefas.length - feitas;
    var pct = tarefas.length ? Math.round((feitas / tarefas.length) * 100) : 0;

    el("stat-afazer").textContent = afazer;
    el("stat-feitas").textContent = feitas;
    el("stat-notas").textContent = notas.length;
    el("stat-pct").textContent = pct + "%";
    el("anel").style.setProperty("--p", pct);
    el("saudacao-texto").textContent = resumo(afazer, feitas, notas.length);

    el("stat-progresso-titulo").textContent = !tarefas.length
      ? "Nenhuma tarefa ainda"
      : pct === 100
      ? "Dia concluído! 🎉"
      : WS.plural(feitas, "tarefa feita", "tarefas feitas") + " de " + tarefas.length;
    el("stat-progresso-texto").textContent = !tarefas.length
      ? "Crie a primeira e acompanhe por aqui."
      : pct === 100
      ? "Hora do biscoito do Teddy."
      : "Continue assim, falta pouco!";

    // badges nas abas
    var bt = el("badge-tarefas");
    bt.textContent = afazer;
    bt.hidden = !afazer;
    var bn = el("badge-notas");
    bn.textContent = notas.length;
    bn.hidden = !notas.length;

    // próximas tarefas (até 4)
    var mini = el("mini-tarefas");
    var proximas = tarefas
      .filter(function (t) {
        return !t.feita;
      })
      .slice(0, 4);
    mini.replaceChildren();
    if (!proximas.length) mini.append(itemVazio(tarefas.length ? "Nada pendente. 🎉" : "Nenhuma tarefa ainda."));
    proximas.forEach(function (t) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mini-check";
      b.dataset.id = t.id;
      b.setAttribute("aria-label", "Concluir: " + t.texto);
      b.innerHTML = '<i class="bi bi-check-lg"></i>';
      var s = document.createElement("span");
      s.textContent = t.texto;
      li.append(b, s);
      mini.append(li);
    });

    // notas fixadas (ou as mais recentes)
    var miniN = el("mini-notas");
    var fixadas = notas.filter(function (n) {
      return n.fixa;
    });
    var mostrar = (fixadas.length ? fixadas : notas).slice(0, 3);
    miniN.replaceChildren();
    if (!mostrar.length) miniN.append(itemVazio("Nenhuma nota ainda."));
    mostrar.forEach(function (n) {
      var li = document.createElement("li");
      li.className = "mini-nota cor-" + n.cor;
      var a = document.createElement("a");
      a.href = "#notas";
      a.textContent = n.texto.trim() || "(nota vazia)";
      li.append(a);
      miniN.append(li);
    });
  }

  // concluir direto pelo painel
  el("mini-tarefas").addEventListener("click", function (e) {
    var b = e.target.closest(".mini-check");
    if (!b) return;
    var todas = WS.tarefas();
    var t = todas.find(function (x) {
      return x.id === b.dataset.id;
    });
    if (!t) return;
    t.feita = true;
    b.closest("li").classList.add("saindo");
    setTimeout(function () {
      WS.salvarTarefas(todas);
    }, 250);
    RT.falar("ralph", "Boa! Menos uma. ✅");
  });

  document.addEventListener("ws:mudou", render);
  document.addEventListener("tela:aberta", function (e) {
    if (e.detail.id === "painel") {
      saudar();
      render();
    }
  });

  saudar();
  render();
})();
