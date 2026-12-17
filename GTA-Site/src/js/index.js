/* =========================================================
   GTA V · LANDING PAGE
   ========================================================= */

/* ---------- CABEÇALHO AO ROLAR ---------- */
const cabecalho = document.getElementById("cabecalho");
const aoRolar = () => cabecalho.classList.toggle("rolou", scrollY > 40);
addEventListener("scroll", aoRolar, { passive: true });
aoRolar();

/* link ativo no menu */
const links = document.querySelectorAll(".menu a[href^='#']");
const observarSecao = new IntersectionObserver(
  (entradas) =>
    entradas.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle("ativo", a.getAttribute("href") === `#${e.target.id}`));
    }),
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("#home, #comprar").forEach((s) => observarSecao.observe(s));

/* ---------- REVELAR AO ROLAR ---------- */
const observarReveal = new IntersectionObserver(
  (entradas) =>
    entradas.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("visivel");
        observarReveal.unobserve(e.target);
      }
    }),
  { threshold: 0.15 }
);
document.querySelectorAll(".revelar").forEach((el) => observarReveal.observe(el));

/* ---------- SELEÇÃO DE PLATAFORMA ---------- */
const botao = document.querySelector(".btn-plataforma");
const elementoPlataformas = document.querySelector(".plataformas-opcoes");
const aviso = document.getElementById("aviso-compra");

botao.addEventListener("click", () => {
  const aberto = elementoPlataformas.classList.toggle("ativo");
  botao.setAttribute("aria-expanded", String(aberto));
});

// site educativo: ao escolher a plataforma, indica o site oficial da Rockstar
elementoPlataformas.querySelectorAll("button").forEach((opcao) => {
  opcao.addEventListener("click", () => {
    elementoPlataformas.querySelectorAll("button").forEach((b) => b.classList.toggle("escolhida", b === opcao));
    aviso.innerHTML = "";
    const texto = document.createElement("span");
    texto.textContent = `${opcao.dataset.plataforma} selecionado! Este é um site educativo, então a compra é feita no `;
    const link = document.createElement("a");
    link.href = "https://www.rockstargames.com/br/gta-v";
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "site oficial da Rockstar Games";
    aviso.append(texto, link, ".");
  });
});

document.getElementById("ano").textContent = new Date().getFullYear();
