/* =========================================================
   CALCULADORA DE IMC
   ========================================================= */
(function () {
  "use strict";

  var FAIXAS = [
    // fundo: as mesmas cores das ilustrações do projeto original (amarelo, verde, vermelho, vinho)
    { ate: 18.5, faixa: "Abaixo de 18,5", nome: "Magreza", obesidade: "0", emoji: "magreza", cor: "#4fd8ff", fundo: ["#f7b52b", "#ffd65c", "#f6dd94"] },
    { ate: 25, faixa: "18,5 a 24,9", nome: "Normal", obesidade: "0", emoji: "normal", cor: "#3ddc84", fundo: ["#7bd957", "#00b85c", "#c2f76a"] },
    { ate: 30, faixa: "25,0 a 29,9", nome: "Sobrepeso", obesidade: "I", emoji: "sobrepeso", cor: "#ffb547", fundo: ["#f7b52b", "#ffd65c", "#f6dd94"] },
    { ate: 40, faixa: "30,0 a 39,9", nome: "Obesidade", obesidade: "II", emoji: "obesidade", cor: "#ff8a5b", fundo: ["#ff3434", "#ff5c5c", "#ff7a6b"] },
    { ate: Infinity, faixa: "40,0 ou mais", nome: "Obesidade grave", obesidade: "III", emoji: "grave", cor: "#ff5a6e", fundo: ["#9a1612", "#7d0000", "#b3221b"] },
  ];

  var form = document.getElementById("imc-form");
  var altura = document.getElementById("imc-altura");
  var peso = document.getElementById("imc-peso");
  var erro = document.getElementById("imc-erro");
  var limpar = document.getElementById("imc-limpar");
  var resultado = document.getElementById("imc-resultado");
  var imagem = document.getElementById("imc-imagem");
  var cena = document.getElementById("imc-cena");
  var numero = document.querySelector("#imc-numero span");
  var info = document.querySelector("#imc-info span");
  var tabela = document.getElementById("imc-tabela");

  // monta a tabela de classificações
  tabela.innerHTML = FAIXAS.map(function (f, i) {
    return (
      '<tr data-i="' + i + '" style="--faixa:' + f.cor + '">' +
      "<td>" + f.faixa + "</td><td>" + f.nome + "</td><td>" + f.obesidade + "</td></tr>"
    );
  }).join("");
  var linhas = tabela.querySelectorAll("tr");

  // pré-carrega as ilustrações para a troca ser instantânea
  FAIXAS.forEach(function (f) {
    new Image().src = "img/emoji-" + f.emoji + ".webp";
  });

  // aceita "1,75" ou "1.75" (e "175" cm na altura)
  function numeroDe(texto) {
    var v = parseFloat(String(texto).trim().replace(",", "."));
    return isNaN(v) ? NaN : v;
  }

  function marcarErro(msg, campos) {
    erro.textContent = msg;
    [altura, peso].forEach(function (c) {
      c.classList.toggle("erro", campos.indexOf(c) !== -1);
    });
  }

  function zerar() {
    form.reset();
    erro.textContent = "";
    altura.classList.remove("erro");
    peso.classList.remove("erro");
    resultado.hidden = true;
    linhas.forEach(function (l) {
      l.classList.remove("atual");
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var h = numeroDe(altura.value);
    var p = numeroDe(peso.value);

    if (h > 3 && h <= 300) h = h / 100; // digitou em centímetros

    var invalidos = [];
    if (!(h >= 0.5 && h <= 3)) invalidos.push(altura);
    if (!(p >= 2 && p <= 500)) invalidos.push(peso);

    if (invalidos.length) {
      marcarErro(
        invalidos.length === 2
          ? "Preencha altura e peso corretamente."
          : invalidos[0] === altura
          ? "Informe uma altura válida, ex: 1,75."
          : "Informe um peso válido, ex: 70,5.",
        invalidos
      );
      resultado.hidden = true;
      invalidos[0].focus();
      return;
    }

    marcarErro("", []);
    var imc = p / (h * h);
    var arredondado = Math.round(imc * 10) / 10;
    var indice = FAIXAS.findIndex(function (f) {
      return arredondado < f.ate;
    });
    var faixa = FAIXAS[indice];

    numero.textContent = arredondado.toFixed(1).replace(".", ",");
    numero.style.color = faixa.cor;
    info.textContent = faixa.nome;
    info.style.color = faixa.cor;
    imagem.src = "img/emoji-" + faixa.emoji + ".webp";
    imagem.alt = "Emoji da classificação " + faixa.nome;
    cena.style.setProperty("--f1", faixa.fundo[0]);
    cena.style.setProperty("--f2", faixa.fundo[1]);
    cena.style.setProperty("--f3", faixa.fundo[2]);
    // reinicia a animação de entrada
    cena.classList.remove("entrar");
    void cena.offsetWidth;
    cena.classList.add("entrar");

    linhas.forEach(function (l, i) {
      l.classList.toggle("atual", i === indice);
    });

    resultado.hidden = false;
    RT.falar(indice === 1 ? "teddy" : "ralph", indice === 1 ? "Tudo certo por aqui! 💪" : "Situação: " + faixa.nome + ". Cuide-se! ❤️");
  });

  limpar.addEventListener("click", function () {
    zerar();
    altura.focus();
  });

  [altura, peso].forEach(function (c) {
    c.addEventListener("input", function () {
      c.classList.remove("erro");
    });
  });
})();
