/* =========================================================
   ONE PIECE · TRIPULAÇÃO DO CHAPÉU DE PALHA
   Seleção de personagens com troca automática, setas,
   teclado e gesto de deslizar no celular.
   ========================================================= */

const personagens = [...document.querySelectorAll(".personagem")];
const botoes = [...document.querySelectorAll(".botao")];
const contadorAtual = document.querySelector(".contador-atual");
const progresso = document.querySelector(".contador-progresso");

const TEMPO = 8000; // troca automática a cada 8s
const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

let atual = personagens.findIndex((p) => p.classList.contains("selecionado"));
let timer = null;
let restante = TEMPO;
let inicio = 0;

// foco da imagem de cada personagem (vem do data-foco no HTML)
personagens.forEach((p) => {
  if (p.dataset.foco) p.style.setProperty("--foco", p.dataset.foco);
});

function selecionar(indice) {
  const total = personagens.length;
  atual = (indice + total) % total;

  personagens.forEach((p, i) => {
    const ativo = i === atual;
    p.classList.toggle("selecionado", ativo);
    p.setAttribute("aria-hidden", String(!ativo));
  });

  botoes.forEach((b, i) => {
    b.classList.toggle("selecionado", i === atual);
    b.setAttribute("aria-pressed", String(i === atual));
  });

  document.documentElement.style.setProperty("--cor", personagens[atual].dataset.cor);
  contadorAtual.textContent = String(atual + 1).padStart(2, "0");

  reiniciarAutoplay();
}

/* ---------- TROCA AUTOMÁTICA ---------- */
function reiniciarAutoplay() {
  if (semMovimento) return;
  clearTimeout(timer);
  restante = TEMPO;
  progresso.classList.remove("rodando", "pausado");
  void progresso.offsetWidth; // reinicia a animação da barra
  progresso.style.setProperty("--tempo", `${TEMPO}ms`);
  progresso.classList.add("rodando");
  inicio = performance.now();
  timer = setTimeout(() => selecionar(atual + 1), restante);
}

function pausar() {
  if (semMovimento || progresso.classList.contains("pausado")) return;
  clearTimeout(timer);
  restante -= performance.now() - inicio;
  progresso.classList.add("pausado");
}

function retomar() {
  if (semMovimento || !progresso.classList.contains("pausado")) return;
  progresso.classList.remove("pausado");
  inicio = performance.now();
  timer = setTimeout(() => selecionar(atual + 1), Math.max(restante, 0));
}

// pausa enquanto o visitante está lendo ou escolhendo
document.querySelectorAll(".conteudo, .botoes, .controles").forEach((el) => {
  el.addEventListener("mouseenter", pausar);
  el.addEventListener("mouseleave", retomar);
});

document.addEventListener("visibilitychange", () => (document.hidden ? pausar() : retomar()));

/* ---------- INTERAÇÕES ---------- */
botoes.forEach((botao, indice) => botao.addEventListener("click", () => selecionar(indice)));

document.querySelector(".seta-anterior").addEventListener("click", () => selecionar(atual - 1));
document.querySelector(".seta-proxima").addEventListener("click", () => selecionar(atual + 1));

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowDown") selecionar(atual + 1);
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") selecionar(atual - 1);
});

// deslizar no celular
let toqueX = null;
document.addEventListener("touchstart", (e) => (toqueX = e.touches[0].clientX), { passive: true });
document.addEventListener("touchend", (e) => {
  if (toqueX === null) return;
  const dx = e.changedTouches[0].clientX - toqueX;
  if (Math.abs(dx) > 50) selecionar(atual + (dx < 0 ? 1 : -1));
  toqueX = null;
});

/* ---------- PRÉ-CARREGAMENTO ---------- */
// depois que a página carrega, baixa as outras imagens para a troca ser instantânea
addEventListener("load", () => {
  personagens.forEach((p) => {
    const img = p.querySelector(".imagem");
    if (img.loading === "lazy") img.loading = "eager";
  });
});

document.getElementById("ano").textContent = new Date().getFullYear();

selecionar(atual);
