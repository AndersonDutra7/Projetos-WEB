/* =========================================================
   GERADOR DE SENHAS (crypto.getRandomValues)
   ========================================================= */
(function () {
  "use strict";

  var CONJUNTOS = {
    letras: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
    numeros: "0123456789",
    simbolos: "!@#$%&*()-_=+[]{}<>?/|~^.,;:",
  };
  var NIVEIS = ["—", "Fraca", "Razoável", "Boa", "Forte"];

  var saida = document.getElementById("senha-texto");
  var forca = document.getElementById("senha-forca");
  var forcaTexto = document.getElementById("senha-forca-texto");
  var copiar = document.getElementById("senha-copiar");
  var copiarTexto = copiar.querySelector("span");
  var gerarBtn = document.getElementById("senha-gerar");
  var tamanho = document.getElementById("senha-tamanho");
  var tamanhoNum = document.querySelector('[data-ref="senha-tamanho"]');
  var opcoes = {
    letras: document.getElementById("senha-letras"),
    numeros: document.getElementById("senha-numeros"),
    simbolos: document.getElementById("senha-simbolos"),
  };

  // inteiro aleatório e sem viés em [0, max)
  function aleatorio(max) {
    var limite = Math.floor(0x100000000 / max) * max;
    var buf = new Uint32Array(1);
    do {
      crypto.getRandomValues(buf);
    } while (buf[0] >= limite);
    return buf[0] % max;
  }

  function sortear(texto) {
    return texto[aleatorio(texto.length)];
  }

  function embaralhar(lista) {
    for (var i = lista.length - 1; i > 0; i--) {
      var j = aleatorio(i + 1);
      var t = lista[i];
      lista[i] = lista[j];
      lista[j] = t;
    }
    return lista;
  }

  function selecionados() {
    return Object.keys(opcoes).filter(function (k) {
      return opcoes[k].checked;
    });
  }

  function avaliar(qtd, alfabeto) {
    var bits = qtd * Math.log2(alfabeto);
    if (bits < 40) return 1;
    if (bits < 60) return 2;
    if (bits < 80) return 3;
    return 4;
  }

  function gerar() {
    var tipos = selecionados();
    var qtd = Number(tamanho.value);

    if (!tipos.length) {
      saida.textContent = "Escolha ao menos uma opção";
      forca.dataset.nivel = "0";
      forcaTexto.textContent = NIVEIS[0];
      copiar.disabled = true;
      return;
    }

    var alfabeto = tipos.map(function (k) {
      return CONJUNTOS[k];
    }).join("");

    // garante pelo menos um caractere de cada tipo escolhido
    var chars = tipos.map(function (k) {
      return sortear(CONJUNTOS[k]);
    });
    while (chars.length < qtd) chars.push(sortear(alfabeto));

    saida.textContent = embaralhar(chars).join("");
    saida.classList.remove("trocou");
    void saida.offsetWidth;
    saida.classList.add("trocou");

    var nivel = avaliar(qtd, alfabeto.length);
    forca.dataset.nivel = String(nivel);
    forcaTexto.textContent = NIVEIS[nivel];
    copiar.disabled = false;
    copiarTexto.textContent = "Copiar";
  }

  tamanho.addEventListener("input", function () {
    if (document.activeElement !== tamanhoNum) tamanhoNum.value = tamanho.value;
    gerar();
  });

  tamanhoNum.addEventListener("input", function () {
    var v = Math.round(Number(tamanhoNum.value));
    if (isNaN(v) || v < 4 || v > 64) return;
    tamanho.value = v;
    RT.pintarRange(tamanho);
    gerar();
  });

  tamanhoNum.addEventListener("blur", function () {
    tamanhoNum.value = tamanho.value;
  });

  Object.keys(opcoes).forEach(function (k) {
    opcoes[k].addEventListener("change", gerar);
  });

  // ao criar uma senha nova, Ralph e Teddy se revezam no aviso
  var vez = 0;
  gerarBtn.addEventListener("click", function () {
    gerar();
    if (copiar.disabled) {
      RT.falar("ralph", "Escolha ao menos uma opção para eu criar a senha! 🐾");
      return;
    }
    var nivel = forcaTexto.textContent.toLowerCase();
    vez++;
    RT.falar(
      vez % 2 ? "teddy" : "ralph",
      vez % 2 ? "Senha nova no cofre! Força: " + nivel + " 💪" : "Prontinho, criei outra senha " + nivel + "! 🔑"
    );
  });

  copiar.addEventListener("click", function () {
    RT.copiar(saida.textContent).then(
      function () {
        copiarTexto.textContent = "Copiada!";
        RT.falar("ralph", "Senha copiada com sucesso. Guarde bem! 🔐");
      },
      function () {
        RT.falar("ralph", "Não consegui copiar. Selecione a senha manualmente.");
      }
    );
  });

  tamanhoNum.value = tamanho.value;
  RT.pintarRange(tamanho);
  gerar();
})();
