/* =========================================================
   TABUADA — com o diálogo do Ralph & Teddy do projeto original
   ========================================================= */
(function () {
  "use strict";

  var form = document.getElementById("tabuada-form");
  var campoNumero = document.getElementById("tabuada-numero");
  var campoAte = document.getElementById("tabuada-ate");
  var erro = document.getElementById("tabuada-erro");
  var balaoRalph = document.getElementById("balao-ralph");
  var balaoTeddy = document.getElementById("balao-teddy");
  var pular = document.getElementById("tabuada-pular");
  var titulo = document.getElementById("tabuada-titulo");
  var grade = document.getElementById("tabuada-grade");

  var rodada = 0; // cancela uma animação antiga quando outra começa
  var timers = [];

  function limparTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function esperar(ms, id) {
    return new Promise(function (ok, cancelado) {
      timers.push(
        setTimeout(function () {
          id === rodada ? ok() : cancelado();
        }, ms)
      );
    });
  }

  function dizer(balao, texto) {
    var outro = balao === balaoRalph ? balaoTeddy : balaoRalph;
    outro.hidden = true;
    balao.hidden = true;
    void balao.offsetWidth; // reinicia a animação do balão
    balao.textContent = texto;
    balao.hidden = false;
  }

  function calar() {
    balaoRalph.hidden = true;
    balaoTeddy.hidden = true;
  }

  function renderizar(n, ate) {
    titulo.querySelector("span").textContent = n;
    titulo.hidden = false;
    var html = "";
    for (var i = 1; i <= ate; i++) {
      html +=
        '<div class="conta" style="animation-delay:' + Math.min(i * 30, 600) + 'ms">' +
        "<span>" + n + " × " + i + "</span><strong>" + n * i + "</strong></div>";
    }
    grade.innerHTML = html;
  }

  function terminar(id, n, ate) {
    if (id !== rodada) return;
    limparTimers();
    pular.hidden = true;
    renderizar(n, ate);
    dizer(balaoTeddy, "Obrigado por me ajudar!!!");
    timers.push(setTimeout(calar, 3000));
  }

  async function animar(id, n, ate) {
    pular.hidden = false;
    pular.onclick = function () {
      terminar(id, n, ate);
    };

    dizer(balaoRalph, "Ook Teddy!!!\nVamos fazer algumas contas...");
    await esperar(2000, id);

    // as primeiras contas (até 5) ganham diálogo, o resto aparece direto
    var limite = Math.min(ate, 5);
    for (var i = 1; i <= limite; i++) {
      dizer(balaoRalph, n + " × " + i + " = ?");
      await esperar(1500, id);
      dizer(balaoTeddy, String(n * i));
      await esperar(1500, id);
    }
    terminar(id, n, ate);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var n = Number(campoNumero.value);
    var ate = Number(campoAte.value) || 10;

    if (!campoNumero.value || !Number.isInteger(n) || n < 1 || n > 1000) {
      erro.textContent = "Informe um número inteiro entre 1 e 1000 para calcular sua tabuada.";
      campoNumero.focus();
      return;
    }
    if (!Number.isInteger(ate) || ate < 1 || ate > 30) {
      erro.textContent = "Multiplique até um número inteiro entre 1 e 30.";
      campoAte.focus();
      return;
    }
    erro.textContent = "";

    rodada++;
    limparTimers();
    var id = rodada;
    grade.innerHTML = "";
    titulo.hidden = true;

    if (RT.reduzirMovimento()) {
      terminar(id, n, ate);
      return;
    }

    animar(id, n, ate).catch(function () {
      /* animação cancelada por uma nova rodada */
    });
  });

  // ao sair da tela, interrompe a conversa
  document.addEventListener("tela:aberta", function (e) {
    if (e.detail.id !== "tabuada" && !pular.hidden) pular.click();
  });
})();
