/* =========================================================
   ECO-MERCADO · LANDING PAGE
   ========================================================= */

/* ---------- MENU MOBILE ---------- */
const btnMenu = document.getElementById("btn-menu");
const btnFechar = document.getElementById("btn-fechar");
const menu = document.getElementById("menu-mobile");
const overlay = document.getElementById("overlay-menu");

function abrirMenu(abrir) {
  menu.classList.toggle("abrir-menu", abrir);
  menu.setAttribute("aria-hidden", String(!abrir));
  btnMenu.setAttribute("aria-expanded", String(abrir));
  document.body.style.overflow = abrir ? "hidden" : "";
}

btnMenu.addEventListener("click", () => abrirMenu(true));
btnFechar.addEventListener("click", () => abrirMenu(false));
overlay.addEventListener("click", () => abrirMenu(false));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => abrirMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") abrirMenu(false);
});

/* ---------- HEADER + BARRA DE PROGRESSO ---------- */
const header = document.getElementById("header");
const progresso = document.getElementById("progresso");

function aoRolar() {
  const y = window.scrollY;
  header.classList.toggle("rolou", y > 30);
  const total = document.documentElement.scrollHeight - innerHeight;
  progresso.style.transform = `scaleX(${total > 0 ? y / total : 0})`;
}

addEventListener("scroll", aoRolar, { passive: true });
aoRolar();

/* ---------- REVELAR AO ROLAR ---------- */
const observarReveal = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add("visivel");
        observarReveal.unobserve(entrada.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
);

document.querySelectorAll(".revelar").forEach((el) => observarReveal.observe(el));

/* ---------- LINK ATIVO NO MENU / CHIPS ---------- */
const linksMenu = document.querySelectorAll(".menu-desktop a[href^='#']");
const chips = document.querySelectorAll(".produto-chips a");

const observarSecao = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      const id = entrada.target.id;
      linksMenu.forEach((a) => a.classList.toggle("ativo", a.getAttribute("href") === `#${id}`));
      chips.forEach((a) => a.classList.toggle("ativo", a.getAttribute("href") === `#${id}`));
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);

document.querySelectorAll("#produtos, #parceiros, #calcCarbono, .produto").forEach((s) => observarSecao.observe(s));

/* ---------- BUSCADOR DE PRODUTOS ---------- */
const formBusca = document.getElementById("busca");
const campoBusca = document.getElementById("buscador");
const listaBusca = document.getElementById("busca-resultados");

const normalizar = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// catálogo base (usado nas páginas que não listam os produtos, ex.: Quem Somos)
const catalogo = [
  { id: "ecocup", nome: "Eco Cup", img: "imgs/eco-cup.jpg", chave: "copo papel bebidas" },
  { id: "ecobrush", nome: "Eco Brush", img: "imgs/ecobrush.PNG", chave: "escova de dentes bambu" },
  { id: "ecostraw", nome: "Eco Straw", img: "imgs/ecostraw.PNG", chave: "canudo bambu" },
  { id: "ecoglass", nome: "Eco Glass", img: "imgs/ecoglass.PNG", chave: "oculos" },
  { id: "ecobag", nome: "Eco Bag", img: "imgs/ecobag.PNG", chave: "sacola algodao" },
  { id: "ecoslipper", nome: "Eco Slipper", img: "imgs/ecoslipper.PNG", chave: "sandalia chinelo" },
];

const naHome = !!document.querySelector(".produto");

const produtos = catalogo.map((c) => {
  const el = document.getElementById(c.id);
  return {
    ...c,
    href: naHome ? `#${c.id}` : `index.html#${c.id}`,
    texto: normalizar(`${c.nome} ${c.chave} ${el ? el.textContent : ""}`),
  };
});

let resultados = [];
let foco = -1;

function renderizarBusca() {
  const termo = normalizar(campoBusca.value);
  listaBusca.innerHTML = "";
  foco = -1;

  if (!termo) {
    listaBusca.classList.remove("aberta");
    return;
  }

  resultados = produtos.filter((p) => p.texto.includes(termo));

  if (!resultados.length) {
    const li = document.createElement("li");
    li.className = "vazio";
    li.textContent = "Nenhum produto encontrado 🌱";
    listaBusca.append(li);
  }

  resultados.forEach((p) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = p.href;
    a.setAttribute("role", "option");
    const img = document.createElement("img");
    img.src = p.img;
    img.alt = "";
    a.append(img, p.nome);
    a.addEventListener("click", () => fecharBusca());
    li.append(a);
    listaBusca.append(li);
  });

  listaBusca.classList.add("aberta");
}

function fecharBusca() {
  listaBusca.classList.remove("aberta");
  campoBusca.blur();
}

campoBusca.addEventListener("input", renderizarBusca);
campoBusca.addEventListener("focus", renderizarBusca);

campoBusca.addEventListener("keydown", (e) => {
  const links = listaBusca.querySelectorAll("a");
  if (!links.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    foco = (foco + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
    links.forEach((l, i) => l.classList.toggle("foco", i === foco));
  }
});

formBusca.addEventListener("submit", (e) => {
  e.preventDefault();
  const links = listaBusca.querySelectorAll("a");
  const alvo = links[Math.max(foco, 0)];
  if (alvo) {
    location.href = alvo.getAttribute("href");
    fecharBusca();
  }
});

document.addEventListener("click", (e) => {
  if (!formBusca.contains(e.target)) listaBusca.classList.remove("aberta");
});

/* ---------- CALCULADORA DE CARBONO ---------- */
const formCalc = document.getElementById("calculadora");
const resultado = document.getElementById("resultado");

formCalc?.addEventListener("submit", (e) => {
  e.preventDefault();

  const campos = ["eletrecidade", "gas", "combustivel"].map((id) => document.getElementById(id));
  let valido = true;

  campos.forEach((c) => {
    const ok = c.value !== "" && Number(c.value) >= 0;
    c.classList.toggle("erro", !ok);
    if (!ok) valido = false;
  });

  if (!valido) {
    resultado.innerHTML = '<p class="aviso">Preencha os três campos com valores válidos.</p>';
    return;
  }

  const [eletrecidade, gas, combustivel] = campos.map((c) => parseFloat(c.value));
  const emissaoCarbono = eletrecidade * 0.5 + gas * 2 + combustivel * 2.3;

  resultado.innerHTML = "<p>Emissões de Carbono Estimadas:</p><strong>0.00 kg CO2e</strong>";
  const alvo = resultado.querySelector("strong");

  // contador animado até o valor final
  const inicio = performance.now();
  const duracao = 900;
  function animar(agora) {
    const t = Math.min((agora - inicio) / duracao, 1);
    const suave = 1 - Math.pow(1 - t, 3);
    alvo.textContent = `${(emissaoCarbono * suave).toFixed(2)} kg CO2e`;
    if (t < 1) requestAnimationFrame(animar);
  }
  requestAnimationFrame(animar);
});

formCalc?.addEventListener("input", (e) => e.target.classList.remove("erro"));
