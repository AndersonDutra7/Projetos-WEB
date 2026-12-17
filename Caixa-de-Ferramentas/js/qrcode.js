/* =========================================================
   GERADOR DE QR CODE
   ========================================================= */
(function () {
  "use strict";

  var form = document.getElementById("qr-form");
  var campo = document.getElementById("qr-texto");
  var tamanho = document.getElementById("qr-tamanho");
  var cor = document.getElementById("qr-cor");
  var fundo = document.getElementById("qr-fundo");
  var botao = document.getElementById("qr-gerar");
  var botaoTexto = botao.querySelector("span");
  var palco = document.getElementById("qr-palco");
  var imagem = document.getElementById("qr-imagem");
  var vazio = document.getElementById("qr-vazio");
  var baixar = document.getElementById("qr-baixar");

  var API = "https://api.qrserver.com/v1/create-qr-code/";

  function hex(valor) {
    return valor.replace("#", "");
  }

  function montarUrl(formato) {
    var px = tamanho.value;
    return (
      API +
      "?size=" + px + "x" + px +
      "&margin=10" +
      "&color=" + hex(cor.value) +
      "&bgcolor=" + hex(fundo.value) +
      "&format=" + (formato || "png") +
      "&data=" + encodeURIComponent(campo.value.trim())
    );
  }

  function resetar() {
    palco.classList.remove("ativo");
    imagem.hidden = true;
    vazio.hidden = false;
    baixar.disabled = true;
    botaoTexto.textContent = "Gerar QR Code";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var valor = campo.value.trim();

    if (!valor) {
      campo.focus();
      RT.falar("ralph", "Opa! Digite uma URL ou texto primeiro. 🐾");
      return;
    }

    botao.disabled = true;
    botaoTexto.textContent = "Gerando código...";
    palco.classList.remove("ativo");

    imagem.onload = function () {
      imagem.hidden = false;
      vazio.hidden = true;
      palco.classList.add("ativo");
      baixar.disabled = false;
      botao.disabled = false;
      botaoTexto.textContent = "Código criado";
      RT.falar("teddy", "QR Code pronto! Pode escanear. 📱");
    };

    imagem.onerror = function () {
      resetar();
      botao.disabled = false;
      RT.falar("ralph", "Não consegui gerar o código. Confira sua conexão. 😕");
    };

    imagem.src = montarUrl("png");
  });

  // mudou alguma coisa? o botão volta a oferecer "Gerar"
  [campo, tamanho, cor, fundo].forEach(function (el) {
    el.addEventListener("input", function () {
      if (!campo.value.trim()) resetar();
      else botaoTexto.textContent = "Gerar QR Code";
    });
  });

  baixar.addEventListener("click", function () {
    var url = imagem.src;
    fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.blob();
      })
      .then(function (blob) {
        var link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "qrcode-ralph-teddy.png";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () {
          URL.revokeObjectURL(link.href);
        }, 1000);
        RT.falar("teddy", "Download feito! ✅");
      })
      .catch(function () {
        window.open(url, "_blank", "noopener");
      });
  });
})();
