/* =========================================================
   ANDERSON DUTRA · DEV PACK 2027 — interações
   ========================================================= */

const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ponteiroFino = matchMedia("(pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- LOADER ---------- */
const loader = $("#loader");
if (loader) {
  const esconderLoader = () => {
    loader.classList.add("saiu");
    document.dispatchEvent(new CustomEvent("loader:saiu"));
  };
  if (movimentoReduzido || sessionStorage.getItem("ja-carregou")) {
    esconderLoader();
  } else {
    sessionStorage.setItem("ja-carregou", "1");
    const minimo = new Promise((r) => setTimeout(r, 1800));
    const carregou = new Promise((r) =>
      document.readyState === "complete" ? r() : addEventListener("load", r, { once: true })
    );
    const limite = new Promise((r) => setTimeout(r, 4000));
    Promise.race([Promise.all([minimo, carregou]), limite]).then(esconderLoader);
  }
}

/* ---------- TEMA CLARO / ESCURO ---------- */
const btnTema = $("#btn-tema");
btnTema?.addEventListener("click", () => {
  const atual = document.documentElement.getAttribute("data-theme");
  const novo = atual === "dark" ? "light" : "dark";
  const aplicar = () => {
    document.documentElement.setAttribute("data-theme", novo);
    localStorage.setItem("tema", novo);
    document.dispatchEvent(new CustomEvent("tema:mudou", { detail: novo }));
  };
  // View Transitions API (quando disponível) para uma troca suave
  if (document.startViewTransition && !movimentoReduzido) document.startViewTransition(aplicar);
  else aplicar();

  narrar(
    novo === "light" ? "teddy" : "ralph",
    novo === "light"
      ? "Acendeu a luz! Agora dá pra ver meus pelos dourados ☀️"
      : "Modo noturno ativado. Hora da soneca... mas só depois do deploy 🌙"
  );
});

/* ---------- MENU MOBILE ---------- */
const menu = $("#menu-mobile");
$("#btn-menu")?.addEventListener("click", () => {
  menu.classList.add("abrir-menu");
  document.body.classList.add("travado");
});
const fecharMenu = () => {
  menu.classList.remove("abrir-menu");
  document.body.classList.remove("travado");
};
$(".btn-fechar", menu)?.addEventListener("click", fecharMenu);
$$("a", menu).forEach((a) => a.addEventListener("click", fecharMenu));
$("#overlay-menu")?.addEventListener("click", fecharMenu);
addEventListener("keydown", (e) => e.key === "Escape" && fecharMenu());

/* ---------- HEADER AO ROLAR + LINK ATIVO ---------- */
const header = $("#header");
const aoRolar = () => header.classList.toggle("rolado", scrollY > 30);
addEventListener("scroll", aoRolar, { passive: true });
aoRolar();

const linksMenu = $$(".menu-desktop a");
const obsSecoes = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      linksMenu.forEach((l) => l.classList.toggle("ativo", l.getAttribute("href") === "#" + en.target.id));
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
$$("main section[id]").forEach((s) => obsSecoes.observe(s));

/* ---------- REVEAL + CONTADORES ---------- */
// atraso em cascata para elementos irmãos
$$(".bento, .servicos-grid, .projetos-grid, .hero-texto").forEach((grupo) =>
  $$(".reveal", grupo).forEach((el, i) => el.style.setProperty("--atraso", `${i * 0.08}s`))
);
$$(".projeto").forEach((el, i) => {
  el.classList.add("reveal");
  el.style.setProperty("--atraso", `${(i % 3) * 0.08}s`);
});

const contar = (el) => {
  const alvo = +el.dataset.contar;
  if (movimentoReduzido) return (el.textContent = alvo);
  const ini = performance.now();
  const passo = (t) => {
    const p = Math.min((t - ini) / 1400, 1);
    el.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
};

const obsReveal = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("visivel");
      $$("[data-contar]", en.target).forEach(contar);
      if (en.target.matches("[data-contar]")) contar(en.target);
      obsReveal.unobserve(en.target);
    });
  },
  { threshold: 0.12 }
);
$$(".reveal").forEach((el) => obsReveal.observe(el));
$$(".bento-stat").forEach((el) => obsReveal.observe(el));

/* ---------- DIGITAÇÃO DOS CARGOS ---------- */
const digitando = $("#digitando");
const cargos = [
  "Desenvolvedor Full Stack",
  "Professor de Tecnologia · SENAI/SC",
  "Node.js · Express · PostgreSQL",
  "React & interfaces modernas",
  "Tutor oficial de Ralph & Teddy 🐾",
];
if (digitando && !movimentoReduzido) {
  let ci = 0,
    li = digitando.textContent.length,
    apagando = true;
  const tick = () => {
    const txt = cargos[ci];
    li += apagando ? -1 : 1;
    digitando.textContent = txt.slice(0, li);
    let espera = apagando ? 35 : 70;
    if (!apagando && li === txt.length) {
      apagando = true;
      espera = 2200;
    } else if (apagando && li === 0) {
      apagando = false;
      ci = (ci + 1) % cargos.length;
      espera = 350;
    }
    setTimeout(tick, espera);
  };
  setTimeout(tick, 3200);
}

/* ---------- EDITOR: CÓDIGO SE DIGITANDO ---------- */
const codigo = $("#codigo-anderson");
const consoleEditor = $("#editor-console");
if (codigo) {
  const cursor = document.createElement("span");
  cursor.className = "editor-cursor";
  const finalizar = () => {
    codigo.lastElementChild.append(cursor);
    consoleEditor?.classList.add("pronto");
  };

  if (movimentoReduzido) {
    finalizar();
  } else {
    // guarda o texto de cada nó e esvazia; os números de linha continuam visíveis
    const walker = document.createTreeWalker(codigo, NodeFilter.SHOW_TEXT);
    const nos = [];
    while (walker.nextNode()) nos.push({ no: walker.currentNode, txt: walker.currentNode.textContent });
    nos.forEach((n) => (n.no.textContent = ""));
    codigo.firstElementChild.append(cursor);

    const digitar = () => {
      let i = 0,
        c = 0;
      const passo = () => {
        if (i >= nos.length) return finalizar();
        const { no, txt } = nos[i];
        // [...txt] respeita emojis (não quebra caracteres de 2 unidades)
        const chars = [...txt];
        c++;
        no.textContent = chars.slice(0, c).join("");
        no.after(cursor);
        if (c >= chars.length) {
          i++;
          c = 0;
        }
        const ch = chars[c - 1] || "";
        setTimeout(passo, ch === "," || ch === "{" ? 140 : 18 + Math.random() * 30);
      };
      passo();
    };

    const obsCodigo = new IntersectionObserver(
      ([en]) => {
        if (!en.isIntersecting) return;
        obsCodigo.disconnect();
        setTimeout(digitar, 500);
      },
      { threshold: 0.15 }
    );
    obsCodigo.observe(codigo);
  }
}

/* ---------- TILT 3D ---------- */
if (ponteiroFino && !movimentoReduzido) {
  $$("[data-tilt]").forEach((el) => {
    const forca = el.classList.contains("holo-card") ? 14 : 7;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.classList.add("tilt-ativo");
      el.style.setProperty("--ry", `${(x - 0.5) * forca}deg`);
      el.style.setProperty("--rx", `${(0.5 - y) * forca}deg`);
      el.style.setProperty("--gx", `${x * 100}%`);
      el.style.setProperty("--gy", `${y * 100}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--rx", "0deg");
    });
  });

  // parallax dos mascotes no hero
  const heroVisual = $(".hero-visual");
  heroVisual?.addEventListener("pointermove", (e) => {
    const r = heroVisual.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    $$(".mascote", heroVisual).forEach((m, i) => {
      const k = i ? -18 : 18;
      m.style.setProperty("--mx", `${x * k}px`);
      m.style.setProperty("--my", `${y * 12}px`);
    });
  });
}

/* ---------- MASCOTES: FALAS ---------- */
const falas = {
  ralph: [
    "Oi! Eu sou o Ralph, Head of Frontend 💅",
    "Esse cabelo? É CSS puro, sem framework.",
    "Já viu um pixel desalinhado? Eu late pra ele. 🐶",
    "Me clica de novo que eu faço um flexbox! 📦",
  ],
  teddy: [
    "Teddy aqui! Eu caço bugs no backend 🐛",
    "Meu ronco é mais estável que muita API por aí. 😴",
    "SELECT * FROM petiscos WHERE dono = 'Anderson';",
    "404: petisco não encontrado. Pode me ajudar?",
  ],
};
$$(".mascote").forEach((m) => {
  let i = 0;
  m.addEventListener("click", () => {
    const lista = falas[m.dataset.mascote];
    i = (i + 1) % lista.length;
    $(".balao", m).textContent = lista[i];
    m.classList.add("falando");
    clearTimeout(m._t);
    m._t = setTimeout(() => m.classList.remove("falando"), 3000);
  });
});

/* ---------- NARRADOR POR SEÇÃO ---------- */
const narrador = $("#narrador");
const imgsNarrador = { ralph: "imagens/ralph-rosto.webp", teddy: "imagens/teddy-rosto.webp" };
let tNarrador;
function narrar(quem, texto, tempo = 5200) {
  if (!narrador) return;
  $("#narrador-img").src = imgsNarrador[quem];
  $("#narrador-txt").textContent = texto;
  narrador.classList.add("mostrar");
  clearTimeout(tNarrador);
  tNarrador = setTimeout(() => narrador.classList.remove("mostrar"), tempo);
}
$("#narrador-fechar")?.addEventListener("click", () => narrador.classList.remove("mostrar"));

let narracoes = 0;
const obsNarrador = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting || narracoes >= 4) return;
      narracoes++;
      narrar(en.target.dataset.narrador, en.target.dataset.fala);
      obsNarrador.unobserve(en.target);
    });
  },
  { threshold: 0.35 }
);
$$("[data-narrador]").forEach((s) => obsNarrador.observe(s));

/* ---------- FILTRO DE PROJETOS ---------- */
const filtros = $$(".filtro");
filtros.forEach((btn) =>
  btn.addEventListener("click", () => {
    filtros.forEach((b) => b.classList.toggle("ativo", b === btn));
    const f = btn.dataset.filtro;
    $$(".projeto").forEach((p) => {
      const mostra = f === "todos" || p.dataset.cat.split(" ").includes(f);
      p.classList.toggle("escondido", !mostra);
      if (mostra) {
        p.classList.remove("entrando");
        void p.offsetWidth;
        p.classList.add("entrando", "visivel");
      }
    });
  })
);

/* ---------- ESFERA 3D DE TECNOLOGIAS ---------- */
const esfera = $("#esfera");
if (esfera) {
  const itens = $$("span", esfera);
  const n = itens.length;
  // distribuição de Fibonacci na esfera
  const pontos = itens.map((_, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const raio = Math.sqrt(1 - y * y);
    const th = Math.PI * (3 - Math.sqrt(5)) * i;
    return { x: Math.cos(th) * raio, y, z: Math.sin(th) * raio };
  });
  let rotX = 0.3,
    rotY = 0,
    velX = 0.0015,
    velY = 0.004,
    arrastando = false,
    ultX = 0,
    ultY = 0,
    visivel = false;

  new IntersectionObserver(([en]) => (visivel = en.isIntersecting)).observe(esfera);

  const desenhar = () => {
    const R = esfera.clientWidth * 0.4;
    const cx = Math.cos(rotX),
      sx = Math.sin(rotX),
      cy = Math.cos(rotY),
      sy = Math.sin(rotY);
    pontos.forEach((p, i) => {
      let x = p.x * cy - p.z * sy;
      let z = p.x * sy + p.z * cy;
      let y = p.y * cx - z * sx;
      z = p.y * sx + z * cx;
      const escala = (z + 2) / 3;
      const el = itens[i];
      el.style.transform = `translate3d(${x * R}px, ${y * R}px, 0) scale(${escala})`;
      el.style.opacity = 0.25 + ((z + 1) / 2) * 0.75;
      el.style.zIndex = Math.round((z + 1) * 50);
    });
  };

  const loop = () => {
    if (visivel && !arrastando) {
      rotY += velY;
      rotX += velX;
      desenhar();
    }
    requestAnimationFrame(loop);
  };
  desenhar();
  if (!movimentoReduzido) loop();

  esfera.addEventListener("pointerdown", (e) => {
    arrastando = true;
    ultX = e.clientX;
    ultY = e.clientY;
    esfera.setPointerCapture(e.pointerId);
  });
  esfera.addEventListener("pointermove", (e) => {
    if (arrastando) {
      const dx = e.clientX - ultX,
        dy = e.clientY - ultY;
      rotY += dx * 0.008;
      rotX += dy * 0.008;
      velY = dx * 0.0008 || velY;
      velX = dy * 0.0008 || velX;
      ultX = e.clientX;
      ultY = e.clientY;
      desenhar();
    } else if (ponteiroFino) {
      const r = esfera.getBoundingClientRect();
      velY = ((e.clientX - r.left) / r.width - 0.5) * 0.02;
      velX = -((e.clientY - r.top) / r.height - 0.5) * 0.02;
    }
  });
  const soltar = () => (arrastando = false);
  esfera.addEventListener("pointerup", soltar);
  esfera.addEventListener("pointercancel", soltar);
}

/* ---------- FORMULÁRIO + TEDDY ASSISTENTE ---------- */
const tel = $("#input-fone");
tel?.addEventListener("input", () => {
  let v = tel.value.replace(/\D/g, "").slice(0, 11);
  if (v.length > 10) v = v.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3");
  else if (v.length > 6) v = v.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, "($1) $2-$3");
  else if (v.length > 2) v = v.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
  else if (v.length) v = v.replace(/^(\d*)/, "($1");
  tel.value = v;
});

const assistente = $("#assistente");
const fala = $("#assistente-fala");
const reagir = (txt, classe = "animado") => {
  if (!fala) return;
  fala.textContent = txt;
  assistente.classList.remove("animado", "feliz");
  void assistente.offsetWidth;
  assistente.classList.add(classe);
};
const falasCampos = {
  "input-nome": "Prazer! Como devo te chamar? 🐶",
  "input-mail": "Pode confiar, eu não mando spam. Só lambidas. 💌",
  "input-fone": "Telefone é opcional, mas o chefe responde mais rápido no WhatsApp!",
  "input-msg": "Capricha! Tô farejando cada palavra... 👃",
};
Object.entries(falasCampos).forEach(([id, txt]) =>
  $("#" + id)?.addEventListener("focus", () => reagir(txt))
);
$("#input-nome")?.addEventListener("change", (e) => {
  const nome = e.target.value.trim().split(" ")[0];
  if (nome) reagir(`Oi, ${nome}! Já abanei o rabo aqui. 🐾`);
});
// título do terminal com o nome do visitante: "joao@anderson.dev:~/contato"
const usuarioTerminal = $("#terminal-usuario");
$("#input-nome")?.addEventListener("input", (e) => {
  if (!usuarioTerminal) return;
  const usuario =
    e.target.value
      .trim()
      .split(/\s+/)[0]
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // remove acentos: "João" -> "joao"
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 16) || "visitante";
  if (usuario === usuarioTerminal.textContent) return;
  usuarioTerminal.textContent = usuario;
  usuarioTerminal.classList.remove("mudou");
  void usuarioTerminal.offsetWidth;
  usuarioTerminal.classList.add("mudou");
});

const msg = $("#input-msg");
let marcos = new Set();
msg?.addEventListener("input", () => {
  const n = msg.value.length;
  if (n > 40 && !marcos.has(40)) marcos.add(40), reagir("Hmm, tá ficando interessante... 🤔");
  if (n > 160 && !marcos.has(160)) marcos.add(160), reagir("Uau, projeto grande! O chefe vai amar. 🚀");
});

// envio em segundo plano (API do Web3Forms): o visitante não sai do site.
// sem JS, o <form> continua enviando do jeito tradicional.
const form = $("#formulario");
const sucesso = $("#form-sucesso");
form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    reagir("Opa! Faltou alguma coisa aí. Confere os campos? 🐾");
    return;
  }

  const btn = $(".btn-enviar", form);
  const textoBtn = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span class="mono">enviando...</span> <i class="bi bi-arrow-repeat girando"></i>';
  reagir("Enviando... tô correndo até a caixa de entrada do chefe! 🏃‍♂️💨", "feliz");

  planoB.hidden = true;
  const dados = Object.fromEntries(new FormData(form));
  try {
    if (!dados.access_key || dados.access_key.startsWith("COLE-"))
      throw new Error("Access Key do Web3Forms não configurada no index.html");
    delete dados.redirect; // só serve para o envio tradicional (sem JS)
    const resp = await fetch(form.action, {
      method: "POST",
      signal: AbortSignal.timeout(20000), // nunca fica preso em "enviando..."
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(dados),
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok || String(json.success) !== "true") throw new Error(json.message || resp.status);

    $("#sucesso-nome").textContent = dados.nome.trim().split(/\s+/)[0] || "visitante";
    form.reset();
    if (usuarioTerminal) usuarioTerminal.textContent = "visitante";
    form.hidden = true;
    sucesso.hidden = false;
    reagir("Entreguei! O chefe já tá lendo. Missão cumprida! 🎉", "feliz");
  } catch (erro) {
    console.error("Falha no envio do formulário:", erro);
    mostrarPlanoB(dados);
    reagir("Desculpa, tropecei no caminho! 😵 Por favor, envie pelo WhatsApp ou Gmail: deixei sua mensagem prontinha. 👇");
  } finally {
    btn.disabled = false;
    btn.innerHTML = textoBtn;
  }
});

// ---------- PLANO B: WhatsApp / Gmail com a mensagem já preenchida ----------
const planoB = $("#form-plano-b");
const WHATSAPP = "5548996046421";
const EMAIL = "andersonrdutra7@gmail.com";

function mostrarPlanoB(d) {
  const nome = (d.nome || "").trim();
  const contato = [d.email, d.telefone].filter(Boolean).join(" · ");
  const texto =
    `Olá, Anderson! Vim pelo seu portfólio.\n\n` +
    (nome ? `Nome: ${nome}\n` : "") +
    (contato ? `Contato: ${contato}\n` : "") +
    `\n${(d.mensagem || "").trim()}`;

  $("#plano-b-whats").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  $("#plano-b-gmail").href =
    "https://mail.google.com/mail/?view=cm&fs=1" +
    `&to=${encodeURIComponent(EMAIL)}` +
    `&su=${encodeURIComponent("Contato pelo portfólio" + (nome ? " — " + nome : ""))}` +
    `&body=${encodeURIComponent(texto)}`;

  planoB.hidden = false;
  planoB.scrollIntoView({ behavior: movimentoReduzido ? "auto" : "smooth", block: "nearest" });
}

$$("#plano-b-whats, #plano-b-gmail").forEach((a) =>
  a.addEventListener("click", () => reagir("Boa! Por esse caminho chega rapidinho. 🚀", "feliz"))
);
$("#plano-b-tentar")?.addEventListener("click", () => form.requestSubmit());

$("#btn-nova-msg")?.addEventListener("click", () => {
  sucesso.hidden = true;
  form.hidden = false;
  marcos = new Set();
  $("#input-nome")?.focus();
  reagir("Bora mais uma! Tô pronto pra farejar. 🐾");
});

/* ---------- COPIAR E-MAIL ---------- */
const btnCopiar = $("#btn-copiar-email");
btnCopiar?.addEventListener("click", async () => {
  const email = btnCopiar.dataset.email;
  // Clipboard API com limite de tempo (em alguns navegadores ela fica esperando permissão)
  const copiou = await Promise.race([
    navigator.clipboard?.writeText(email).then(() => true, () => false) ?? Promise.resolve(false),
    new Promise((r) => setTimeout(() => r(false), 800)),
  ]);
  if (!copiou) {
    // reserva para navegadores sem a Clipboard API (ou sem HTTPS)
    const campo = Object.assign(document.createElement("textarea"), { value: email });
    campo.style.cssText = "position:fixed;opacity:0";
    document.body.append(campo);
    campo.select();
    document.execCommand("copy");
    campo.remove();
  }
  btnCopiar.classList.add("copiado");
  $(".copiar-txt", btnCopiar).textContent = "copiado!";
  $("i", btnCopiar).className = "bi bi-check2";
  narrar("teddy", "E-mail copiado! É só colar no seu app favorito. 📋🐾", 3500);
  clearTimeout(btnCopiar._t);
  btnCopiar._t = setTimeout(() => {
    btnCopiar.classList.remove("copiado");
    $(".copiar-txt", btnCopiar).textContent = "copiar";
    $("i", btnCopiar).className = "bi bi-copy";
  }, 2500);
});

/* ---------- EASTER EGG: CORRIDA ---------- */
const corrida = $("#corrida");
function soltarCachorros() {
  if (!corrida || corrida.classList.contains("correndo")) return;
  corrida.classList.add("correndo");
  narrar("teddy", "AU AU! Você nos encontrou! 🎉🐾", 3500);
  setTimeout(() => corrida.classList.remove("correndo"), 4000);
}
const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
let kPos = 0;
addEventListener("keydown", (e) => {
  // o preenchimento automático do navegador dispara keydown sem "key"
  if (typeof e.key !== "string") return;
  kPos = e.key.toLowerCase() === konami[kPos].toLowerCase() ? kPos + 1 : 0;
  if (kPos === konami.length) {
    kPos = 0;
    soltarCachorros();
  }
});
let cliquesLogo = 0,
  tLogo;
$("#logo")?.addEventListener("click", () => {
  cliquesLogo++;
  clearTimeout(tLogo);
  tLogo = setTimeout(() => (cliquesLogo = 0), 1500);
  if (cliquesLogo >= 5) {
    cliquesLogo = 0;
    soltarCachorros();
  }
});

/* ---------- ANO NO RODAPÉ ---------- */
const ano = $("#ano");
if (ano) ano.textContent = new Date().getFullYear();

/* ---------- HOMENAGEM: A ESTRELA DO TEDDY ---------- */
// flutua devagar pela tela, cinza e discreta; ao passar o mouse (ou tocar, ou Enter pelo teclado)
// ela acende, para e abre a nota do Teddy
const estrela = $("#estrela-teddy");
if (estrela) {
  const botao = $("#estrela-botao");
  const nota = $("#estrela-nota");
  const MARGEM = 24;
  let aberta = false;
  let fecharDepois = null;
  let x = 0;
  let y = 0;

  const posicionar = (nx, ny) => {
    x = nx;
    y = ny;
    estrela.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  // a nota abre para o lado e para a altura em que há espaço
  const escolherLado = () => {
    estrela.classList.toggle("para-esquerda", x > innerWidth / 2);
    estrela.classList.toggle("para-cima", y > innerHeight / 2);
  };
  const abrir = () => {
    clearTimeout(fecharDepois);
    if (aberta) return;
    aberta = true;
    escolherLado();
    nota.hidden = false;
    // em tela pequena a nota não cabe inteira para um lado: desliza até caber, com margem
    nota.style.translate = "";
    const r = nota.getBoundingClientRect();
    const dx = Math.max(12 - r.left, Math.min(0, innerWidth - 12 - r.right));
    const dy = Math.max(12 - r.top, Math.min(0, innerHeight - 12 - r.bottom));
    if (dx || dy) nota.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`;
    estrela.classList.add("aberta");
    botao.setAttribute("aria-expanded", "true");
  };
  const fechar = () => {
    clearTimeout(fecharDepois);
    aberta = false;
    nota.hidden = true;
    estrela.classList.remove("aberta");
    botao.setAttribute("aria-expanded", "false");
  };

  if (ponteiroFino) {
    estrela.addEventListener("mouseenter", abrir);
    estrela.addEventListener("mouseleave", () => (fecharDepois = setTimeout(fechar, 450)));
  }
  botao.addEventListener("click", () => (aberta ? fechar() : abrir()));
  estrela.addEventListener("focusout", (e) => !estrela.contains(e.relatedTarget) && fechar());
  document.addEventListener("keydown", (e) => e.key === "Escape" && aberta && fechar());
  document.addEventListener("pointerdown", (e) => aberta && !estrela.contains(e.target) && fechar());

  if (movimentoReduzido) {
    // sem animação: fica parada perto do canto, ainda escondida no fundo
    const fixar = () => posicionar(innerWidth * 0.88, innerHeight * 0.32);
    fixar();
    addEventListener("resize", fixar);
  } else {
    // caminho de Lissajous bem lento (cerca de 4 minutos para cruzar a tela), que nunca se repete igual
    const inicio = performance.now() - Math.random() * 600000;
    const passo = (agora) => {
      if (!aberta && !document.hidden) {
        const t = (agora - inicio) / 1000;
        const topo = 90; // abaixo do cabeçalho
        const w = innerWidth - MARGEM * 2 - 46;
        const h = innerHeight - topo - MARGEM - 46;
        posicionar(
          MARGEM + w * (0.5 + 0.47 * Math.sin((t * 2 * Math.PI) / 226)),
          topo + h * (0.5 + 0.46 * Math.sin((t * 2 * Math.PI) / 314 + 1.3))
        );
      }
      requestAnimationFrame(passo);
    };
    passo(performance.now()); // já nasce no caminho, sem aparecer no canto
  }
}
