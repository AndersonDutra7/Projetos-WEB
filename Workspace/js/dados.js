/* =========================================================
   DADOS — tarefas e notas no localStorage
   Cada item tem um id único (os projetos antigos usavam o texto
   da tarefa como chave e um id aleatório de 0 a 5000 nas notas).
   ========================================================= */
(function () {
  "use strict";

  var CHAVE_TAREFAS = "workspace:tarefas";
  var CHAVE_NOTAS = "workspace:notas";

  function ler(chave) {
    try {
      var v = JSON.parse(localStorage.getItem(chave));
      return Array.isArray(v) ? v : null;
    } catch (e) {
      return null;
    }
  }

  function gravar(chave, lista) {
    try {
      localStorage.setItem(chave, JSON.stringify(lista));
    } catch (e) {
      RT.falar("ralph", "Não consegui salvar no navegador. 😕");
    }
    document.dispatchEvent(new CustomEvent("ws:mudou"));
  }

  function novoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- importa o que estava salvo nos projetos antigos ---------- */
  function migrar() {
    if (ler(CHAVE_TAREFAS) === null) {
      var antigas = ler("todos") || [];
      gravarSilencioso(
        CHAVE_TAREFAS,
        antigas
          .filter(function (t) {
            return t && typeof t.text === "string" && t.text.trim();
          })
          .map(function (t) {
            return { id: novoId(), texto: t.text.trim(), feita: !!t.done, criada: Date.now() };
          })
      );
    }
    if (ler(CHAVE_NOTAS) === null) {
      var notas = ler("notes") || [];
      gravarSilencioso(
        CHAVE_NOTAS,
        notas
          .filter(function (n) {
            return n && typeof n.content === "string";
          })
          .map(function (n) {
            return { id: novoId(), texto: n.content, fixa: !!n.fixed, cor: "amarelo", editada: Date.now() };
          })
      );
    }
  }

  function gravarSilencioso(chave, lista) {
    try {
      localStorage.setItem(chave, JSON.stringify(lista));
    } catch (e) {}
  }

  migrar();

  /* ---------- API usada pelas telas ---------- */
  window.WS = {
    novoId: novoId,

    tarefas: function () {
      return ler(CHAVE_TAREFAS) || [];
    },
    salvarTarefas: function (lista) {
      gravar(CHAVE_TAREFAS, lista);
    },

    notas: function () {
      // fixadas primeiro, depois as editadas mais recentemente
      return (ler(CHAVE_NOTAS) || []).slice().sort(function (a, b) {
        return (b.fixa - a.fixa) || (b.editada - a.editada);
      });
    },
    salvarNotas: function (lista) {
      gravar(CHAVE_NOTAS, lista);
    },

    // busca sem diferenciar maiúsculas nem acentos
    normalizar: function (texto) {
      return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "");
    },

    plural: function (n, um, varios) {
      return n + " " + (n === 1 ? um : varios);
    },
  };
})();
