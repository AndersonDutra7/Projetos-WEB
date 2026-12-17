/* =========================================================
   LISTA DE TAREFAS
   ========================================================= */
(function () {
  "use strict";

  var form = document.getElementById("tarefa-form");
  var input = document.getElementById("tarefa-input");
  var busca = document.getElementById("tarefa-busca");
  var lista = document.getElementById("tarefa-lista");
  var vazio = document.getElementById("tarefa-vazio");
  var vazioTexto = document.getElementById("tarefa-vazio-texto");
  var contador = document.getElementById("tarefa-contador");
  var limpar = document.getElementById("tarefa-limpar");
  var barra = document.getElementById("tarefa-barra");
  var chips = document.querySelectorAll("[data-filtro]");

  var filtro = "todos";

  function atualizar(id, mudanca) {
    var todas = WS.tarefas();
    var t = todas.find(function (x) {
      return x.id === id;
    });
    if (!t) return null;
    mudanca(t);
    WS.salvarTarefas(todas);
    return t;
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

  function criarItem(t) {
    var li = document.createElement("li");
    li.className = "tarefa" + (t.feita ? " feita" : "");
    li.dataset.id = t.id;

    var check = document.createElement("button");
    check.type = "button";
    check.className = "check";
    check.setAttribute("role", "checkbox");
    check.setAttribute("aria-checked", String(t.feita));
    check.setAttribute("aria-label", "Marcar como feita: " + t.texto);
    check.innerHTML = '<i class="bi bi-check-lg"></i>';

    var texto = document.createElement("span");
    texto.className = "tarefa-texto";
    texto.textContent = t.texto;

    var acoes = document.createElement("div");
    acoes.className = "acoes";
    acoes.append(botao("bi-pencil", "editar", "Editar tarefa"), botao("bi-trash3", "remover", "Remover tarefa"));

    li.append(check, texto, acoes);
    return li;
  }

  function render() {
    var todas = WS.tarefas();
    var termo = WS.normalizar(busca.value.trim());
    var visiveis = todas.filter(function (t) {
      if (filtro === "afazer" && t.feita) return false;
      if (filtro === "feitos" && !t.feita) return false;
      return !termo || WS.normalizar(t.texto).indexOf(termo) !== -1;
    });

    lista.replaceChildren.apply(lista, visiveis.map(criarItem));

    var feitas = todas.filter(function (t) {
      return t.feita;
    }).length;
    var afazer = todas.length - feitas;

    vazio.hidden = visiveis.length > 0;
    if (!todas.length) vazioTexto.textContent = "Nenhuma tarefa por aqui. O Teddy está de folga!";
    else if (termo) vazioTexto.textContent = "Nada encontrado para “" + busca.value.trim() + "”. O Teddy farejou tudo!";
    else if (filtro === "afazer") vazioTexto.textContent = "Tudo feito! Hora do biscoito do Teddy. 🍪";
    else vazioTexto.textContent = "Nenhuma tarefa concluída ainda. Bora começar?";

    contador.textContent = todas.length
      ? WS.plural(afazer, "a fazer", "a fazer") + " · " + WS.plural(feitas, "feita", "feitas")
      : "0 tarefas";
    limpar.hidden = feitas === 0;
    barra.style.width = todas.length ? (feitas / todas.length) * 100 + "%" : "0";
  }

  /* ---------- criar ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var texto = input.value.trim();
    if (!texto) {
      input.focus();
      RT.falar("teddy", "Escreve a tarefa primeiro, que eu ajudo! 🐾");
      return;
    }
    var todas = WS.tarefas();
    todas.unshift({ id: WS.novoId(), texto: texto, feita: false, criada: Date.now() });
    WS.salvarTarefas(todas);
    input.value = "";
    if (filtro === "feitos") definirFiltro("todos");
    render();
    RT.falar("teddy", "Tarefa anotada! ✍️");
  });

  /* ---------- concluir, editar, remover (delegação de eventos) ---------- */
  lista.addEventListener("click", function (e) {
    var li = e.target.closest(".tarefa");
    if (!li) return;
    var id = li.dataset.id;

    if (e.target.closest(".check")) {
      var t = atualizar(id, function (x) {
        x.feita = !x.feita;
      });
      render();
      if (t && t.feita) {
        var restantes = WS.tarefas().filter(function (x) {
          return !x.feita;
        }).length;
        RT.falar("ralph", restantes ? "Boa! Menos uma. ✅" : "Tudo concluído! Você é demais! 🎉");
      }
    } else if (e.target.closest(".remover")) {
      li.classList.add("saindo");
      setTimeout(function () {
        WS.salvarTarefas(
          WS.tarefas().filter(function (x) {
            return x.id !== id;
          })
        );
        render();
      }, 220);
      RT.falar("teddy", "Tarefa removida. 🗑️");
    } else if (e.target.closest(".editar")) {
      editar(li);
    }
  });

  lista.addEventListener("dblclick", function (e) {
    var li = e.target.closest(".tarefa");
    if (li && e.target.closest(".tarefa-texto")) editar(li);
  });

  // edição direto na linha: Enter salva, Esc cancela
  function editar(li) {
    if (li.querySelector(".tarefa-edicao")) return;
    var span = li.querySelector(".tarefa-texto");
    var campo = document.createElement("input");
    campo.className = "tarefa-edicao";
    campo.value = span.textContent;
    campo.maxLength = 200;
    campo.setAttribute("aria-label", "Editar tarefa");
    span.replaceWith(campo);
    li.classList.add("editando");
    campo.focus();
    campo.select();

    var fim = false;
    function concluir(salvar) {
      if (fim) return;
      fim = true;
      var novo = campo.value.trim();
      if (salvar && novo && novo !== span.textContent) {
        atualizar(li.dataset.id, function (x) {
          x.texto = novo;
        });
        RT.falar("ralph", "Tarefa atualizada! ✏️");
      }
      render();
    }
    campo.addEventListener("keydown", function (e) {
      if (e.key === "Enter") concluir(true);
      if (e.key === "Escape") concluir(false);
    });
    campo.addEventListener("blur", function () {
      concluir(true);
    });
  }

  /* ---------- buscar e filtrar ---------- */
  busca.addEventListener("input", render);

  function definirFiltro(valor) {
    filtro = valor;
    chips.forEach(function (c) {
      var ativo = c.dataset.filtro === valor;
      c.classList.toggle("ativo", ativo);
      c.setAttribute("aria-pressed", String(ativo));
    });
  }

  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      definirFiltro(c.dataset.filtro);
      render();
    });
  });

  limpar.addEventListener("click", function () {
    var todas = WS.tarefas();
    var restantes = todas.filter(function (t) {
      return !t.feita;
    });
    WS.salvarTarefas(restantes);
    render();
    RT.falar("teddy", WS.plural(todas.length - restantes.length, "tarefa concluída arquivada", "tarefas concluídas arquivadas") + "! 🧹");
  });

  // o painel também conclui tarefas: mantém a lista em dia
  document.addEventListener("ws:mudou", function () {
    if (!lista.querySelector(".tarefa-edicao")) render();
  });

  definirFiltro("todos");
  render();
})();
