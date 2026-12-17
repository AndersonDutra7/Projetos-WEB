/* =========================================================
   ECO-MERCADO · PÁGINAS DE PRODUTO
   Projeto de portfólio (sem back-end): o carrinho é
   apenas demonstrativo.
   ========================================================= */

const qtdValor = document.querySelector(".qtd-valor");
let quantidade = 1;

function atualizarQtd(delta) {
  quantidade = Math.min(99, Math.max(1, quantidade + delta));
  qtdValor.textContent = quantidade;
}

document.querySelector(".qtd-menos").addEventListener("click", () => atualizarQtd(-1));
document.querySelector(".qtd-mais").addEventListener("click", () => atualizarQtd(1));

/* toast */
const toast = document.getElementById("toast");
let timerToast;

function mostrarToast(texto) {
  toast.textContent = texto;
  toast.classList.add("mostrar");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => toast.classList.remove("mostrar"), 4000);
}

document.querySelector(".btn-carrinho").addEventListener("click", () => {
  const nome = document.querySelector(".produto-info .titulo-produto").textContent.trim();
  const un = quantidade > 1 ? `${quantidade}x ` : "";
  mostrarToast(`🌿 ${un}${nome} no carrinho! Este é um projeto de portfólio, então a compra é apenas demonstrativa.`);
});
