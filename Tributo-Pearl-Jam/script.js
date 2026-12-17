/* =========================================================
   Tributo Pearl Jam
   Tema, menu, números, carrossel, integrantes, discografia
   e o setlist que fica salvo no navegador.
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- os 12 álbuns de estúdio ---------- */
  const DISCOS = [
    {
      id: "ten", titulo: "Ten", ano: 1991, selo: "Diamante · 13× Platina",
      texto: "A estreia que levou o som de Seattle para o mundo e segue entre os discos de rock mais vendidos da história.",
      hits: ["Alive", "Even Flow", "Jeremy", "Black"],
      faixas: ["Once", "Even Flow", "Alive", "Why Go", "Black", "Jeremy", "Oceans", "Porch", "Release"],
    },
    {
      id: "vs", titulo: "Vs.", ano: 1993, selo: "Billboard #1 · 7× Platina",
      texto: "Mais cru e urgente, bateu o recorde de vendas na primeira semana nos Estados Unidos.",
      hits: ["Daughter", "Go", "Animal", "Rearviewmirror"],
      faixas: ["Go", "Animal", "Daughter", "Dissident", "Rearviewmirror", "Elderly Woman Behind the Counter in a Small Town", "Indifference"],
    },
    {
      id: "vitalogy", titulo: "Vitalogy", ano: 1994, selo: "Grammy · Spin the Black Circle",
      texto: "Saiu primeiro em vinil, com um encarte que imita um velho livro de medicina.",
      hits: ["Better Man", "Corduroy", "Spin the Black Circle"],
      faixas: ["Last Exit", "Spin the Black Circle", "Not for You", "Tremor Christ", "Corduroy", "Better Man", "Immortality"],
    },
    {
      id: "nocode", titulo: "No Code", ano: 1996, selo: "Billboard #1",
      texto: "A banda foge da fórmula do grunge e experimenta ritmos, texturas e silêncios.",
      hits: ["Hail, Hail", "Off He Goes", "Who You Are"],
      faixas: ["Who You Are", "In My Tree", "Hail, Hail", "Red Mosquito", "Off He Goes", "Present Tense"],
    },
    {
      id: "yield", titulo: "Yield", ano: 1998, selo: "Platina",
      texto: "A volta ao rock direto, com o clipe animado de “Do the Evolution” desenhado por Todd McFarlane.",
      hits: ["Given to Fly", "Wishlist", "Do the Evolution"],
      faixas: ["Brain of J.", "Faithfull", "Given to Fly", "Wishlist", "Do the Evolution", "In Hiding"],
    },
    {
      id: "binaural", titulo: "Binaural", ano: 2000, selo: "Ouro",
      texto: "O primeiro disco de estúdio com Matt Cameron na bateria.",
      hits: ["Light Years", "Nothing as It Seems", "Insignificance"],
      faixas: ["Breakerfall", "Grievance", "Nothing as It Seems", "Thin Air", "Insignificance", "Light Years"],
    },
    {
      id: "riot", titulo: "Riot Act", ano: 2002, selo: "Estreia de Boom Gaspar",
      texto: "Denso e político, gravado depois da tragédia do festival de Roskilde, em 2000.",
      hits: ["I Am Mine", "Love Boat Captain", "Save You"],
      faixas: ["Love Boat Captain", "Save You", "Thumbing My Way", "I Am Mine", "Green Disease"],
    },
    {
      id: "avocado", titulo: "Pearl Jam", ano: 2006, selo: "O disco “Avocado”",
      texto: "Leva o nome da banda, mas os fãs o chamam pelo abacate da capa.",
      hits: ["World Wide Suicide", "Life Wasted", "Come Back"],
      faixas: ["Life Wasted", "World Wide Suicide", "Severed Hand", "Unemployable", "Come Back", "Inside Job"],
    },
    {
      id: "backspacer", titulo: "Backspacer", ano: 2009, selo: "Billboard #1",
      texto: "O disco mais curto e ensolarado da banda — e o primeiro #1 desde No Code.",
      hits: ["Just Breathe", "The Fixer", "Amongst the Waves"],
      faixas: ["Gonna See My Friend", "Got Some", "The Fixer", "Just Breathe", "Amongst the Waves", "Unthought Known"],
    },
    {
      id: "lightningbolt", titulo: "Lightning Bolt", ano: 2013, selo: "Billboard #1",
      texto: "Mais um topo da Billboard, da pancada de “Mind Your Manners” à balada “Sirens”.",
      hits: ["Sirens", "Mind Your Manners", "Lightning Bolt"],
      faixas: ["Getaway", "Mind Your Manners", "Sirens", "Lightning Bolt", "Infallible", "Future Days"],
    },
    {
      id: "gigaton", titulo: "Gigaton", ano: 2020, selo: "Volta após 7 anos",
      texto: "Lançado em março de 2020, às vésperas de um mundo inteiro parar.",
      hits: ["Dance of the Clairvoyants", "Superblood Wolfmoon"],
      faixas: ["Superblood Wolfmoon", "Dance of the Clairvoyants", "Quick Escape", "Seven O'Clock", "Retrograde", "River Cross"],
    },
    {
      id: "darkmatter", titulo: "Dark Matter", ano: 2024, selo: "Produção de Andrew Watt",
      texto: "Gravado em poucas semanas, soa como a banda tocando junta na mesma sala.",
      hits: ["Dark Matter", "Running", "Wreckage", "React, Respond"],
      faixas: ["Scared of Fear", "React, Respond", "Wreckage", "Dark Matter", "Running", "Something Special"],
    },
  ];
  const porId = Object.fromEntries(DISCOS.map((d) => [d.id, d]));

  /* ---------- recado (toast) ---------- */
  const recado = $("#recado");
  let recadoTimer;
  function avisar(msg, acao) {
    clearTimeout(recadoTimer);
    recado.textContent = "";
    const span = document.createElement("span");
    span.textContent = msg;
    recado.append(span);
    if (acao) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = acao.rotulo;
      b.addEventListener("click", () => {
        acao.fazer();
        recado.classList.remove("visivel");
      });
      recado.append(b);
    }
    recado.classList.add("visivel");
    recadoTimer = setTimeout(() => recado.classList.remove("visivel"), acao ? 6000 : 3000);
  }

  /* ---------- tema (compartilhado com o portfólio) ---------- */
  const btnTema = $("#tema");
  function pintarTema() {
    const claro = html.getAttribute("data-theme") === "light";
    btnTema.setAttribute("aria-label", claro ? "Ativar tema escuro" : "Ativar tema claro");
    $('meta[name="theme-color"]').content = claro ? "#f4ead5" : "#1a0f07";
  }
  btnTema.addEventListener("click", () => {
    const claro = html.getAttribute("data-theme") !== "light";
    html.setAttribute("data-theme", claro ? "light" : "dark");
    try {
      localStorage.setItem("tema", claro ? "light" : "dark");
    } catch (e) {
      /* navegação privada: o tema vale só para esta visita */
    }
    pintarTema();
  });
  pintarTema();

  /* ---------- nav: sombra, menu e seção ativa ---------- */
  const navbar = $("#navbar");
  const menu = $("#navLinks");
  const hamburger = $("#hamburger");

  const aoRolar = () => navbar.classList.toggle("scrolled", window.scrollY > 60);
  window.addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  function abrirMenu(abrir) {
    menu.classList.toggle("open", abrir);
    hamburger.setAttribute("aria-expanded", String(abrir));
    hamburger.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
  }
  hamburger.addEventListener("click", () => abrirMenu(!menu.classList.contains("open")));
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) abrirMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) {
      abrirMenu(false);
      hamburger.focus();
    }
  });

  if ("IntersectionObserver" in window) {
    const links = $$('.nav-links a[href^="#"]');
    const vigia = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((a) => {
            if (a.getAttribute("href") === "#" + en.target.id) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ["topo", "shows", "banda", "discografia", "setlist"].forEach((id) => vigia.observe(document.getElementById(id)));
  }

  /* ---------- números ---------- */
  function contar(el) {
    let alvo = el.dataset.contar;
    if (alvo === "desde-1990") alvo = new Date().getFullYear() - 1990;
    alvo = Number(alvo);
    const sufixo = el.dataset.sufixo || "";
    if (semMovimento) {
      el.textContent = alvo + sufixo;
      return;
    }
    const inicio = performance.now();
    const dur = 1400;
    const passo = (agora) => {
      const p = Math.min((agora - inicio) / dur, 1);
      const suave = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(alvo * suave) + sufixo;
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }
  const numeros = $$("[data-contar]");

  /* ---------- aparecer ao rolar ---------- */
  const revelaveis = $$(".reveal");
  if ("IntersectionObserver" in window && !semMovimento) {
    const obs = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add("visible");
          $$("[data-contar]", en.target).forEach(contar);
          obs.unobserve(en.target);
        });
      },
      { threshold: 0.12 }
    );
    revelaveis.forEach((el) => obs.observe(el));
  } else {
    revelaveis.forEach((el) => el.classList.add("visible"));
    numeros.forEach(contar);
  }

  /* ---------- carrossel de shows ---------- */
  const carrossel = $("#carrossel");
  const trilho = $("#carouselTrack");
  const slides = $$(".carousel-slide", trilho);
  const pontos = $$(".dot", carrossel);
  const progresso = $("#progresso");
  const btnPausar = $("#pausar");
  let atual = 0;
  let pausadoPeloUsuario = semMovimento;
  let pausasTemporarias = new Set();

  function irPara(n) {
    atual = (n + slides.length) % slides.length;
    trilho.style.transform = `translateX(-${atual * 100}%)`;
    slides.forEach((s, i) => {
      const ativo = i === atual;
      s.classList.toggle("is-active", ativo);
      s.inert = !ativo;
      s.setAttribute("aria-hidden", String(!ativo));
    });
    pontos.forEach((p, i) => {
      if (i === atual) p.setAttribute("aria-current", "true");
      else p.removeAttribute("aria-current");
    });
    reiniciarProgresso();
  }

  // o próprio preenchimento da barra é o relógio da troca automática
  function reiniciarProgresso() {
    progresso.classList.remove("correndo");
    if (pausadoPeloUsuario) return;
    void progresso.offsetWidth;
    progresso.classList.add("correndo");
    atualizarPausa();
  }
  function atualizarPausa() {
    progresso.classList.toggle("parado", pausasTemporarias.size > 0);
  }
  progresso.addEventListener("animationend", () => irPara(atual + 1));

  function pausarTemp(motivo, sim) {
    if (sim) pausasTemporarias.add(motivo);
    else pausasTemporarias.delete(motivo);
    atualizarPausa();
  }

  function pintarPausa() {
    btnPausar.setAttribute("aria-label", pausadoPeloUsuario ? "Retomar a troca automática" : "Pausar a troca automática");
    btnPausar.firstElementChild.textContent = pausadoPeloUsuario ? "▶" : "❚❚";
  }
  btnPausar.addEventListener("click", () => {
    pausadoPeloUsuario = !pausadoPeloUsuario;
    pintarPausa();
    reiniciarProgresso();
  });

  $("#anterior").addEventListener("click", () => irPara(atual - 1));
  $("#proximo").addEventListener("click", () => irPara(atual + 1));
  pontos.forEach((p, i) => p.addEventListener("click", () => irPara(i)));

  carrossel.addEventListener("mouseenter", () => pausarTemp("mouse", true));
  carrossel.addEventListener("mouseleave", () => pausarTemp("mouse", false));
  carrossel.addEventListener("focusin", () => pausarTemp("foco", true));
  carrossel.addEventListener("focusout", (e) => {
    if (!carrossel.contains(e.relatedTarget)) pausarTemp("foco", false);
  });
  carrossel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") irPara(atual - 1);
    if (e.key === "ArrowRight") irPara(atual + 1);
  });

  // arrastar com o dedo
  let toqueX = null;
  const area = $(".carousel-wrap", carrossel);
  area.addEventListener("pointerdown", (e) => (toqueX = e.clientX));
  area.addEventListener("pointerup", (e) => {
    if (toqueX === null) return;
    const dx = e.clientX - toqueX;
    toqueX = null;
    if (Math.abs(dx) > 50) irPara(atual + (dx < 0 ? 1 : -1));
  });

  // só corre quando está na tela
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((en) => pausarTemp("fora", !en[0].isIntersecting), { threshold: 0.3 }).observe(carrossel);
  }
  document.addEventListener("visibilitychange", () => pausarTemp("aba", document.hidden));

  pintarPausa();
  irPara(0);

  /* ---------- integrantes (acordeão) ---------- */
  const itens = $$(".accordion-item");
  itens.forEach((item) => {
    const botao = $(".accordion-header", item);
    botao.addEventListener("click", () => {
      const abrir = !item.classList.contains("open");
      itens.forEach((outro) => {
        outro.classList.remove("open");
        $(".accordion-header", outro).setAttribute("aria-expanded", "false");
      });
      if (abrir) {
        item.classList.add("open");
        botao.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---------- setlist (estado salvo) ---------- */
  const CHAVE = "pearljam:setlist";
  const hoje = new Date().toLocaleDateString("pt-BR");
  let setlist = carregar();

  function carregar() {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE));
      if (s && Array.isArray(s.itens)) return s;
    } catch (e) {
      /* setlist corrompido: começa do zero */
    }
    return { titulo: "Meu show · " + hoje, itens: [] };
  }
  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(setlist));
    } catch (e) {
      /* sem armazenamento: o setlist vale só para esta visita */
    }
  }

  const temMusica = (nome) => setlist.itens.some((i) => i.t === "m" && i.nome === nome);
  const qtdMusicas = () => setlist.itens.filter((i) => i.t === "m").length;

  function alternarMusica(nome, album) {
    if (temMusica(nome)) {
      setlist.itens = setlist.itens.filter((i) => !(i.t === "m" && i.nome === nome));
      avisar(`“${nome}” saiu do setlist.`);
    } else {
      setlist.itens.push({ t: "m", nome, album });
      avisar(`“${nome}” entrou no setlist.`);
    }
    salvar();
    pintarSetlist();
  }

  /* ---------- discografia ---------- */
  const grade = $("#discos");
  grade.innerHTML = DISCOS.map(
    (d, i) => `
      <li class="reveal${i % 4 ? " reveal-delay-" + (i % 4) : ""}">
        <button type="button" class="album-card" data-disco="${d.id}" aria-haspopup="dialog">
          <span class="album-cover">
            <img src="img/${d.id}.webp" alt="" class="album-image" width="378" height="378" loading="lazy" />
            <span class="album-overlay" aria-hidden="true"><span class="play-icon">▶ Abrir álbum</span></span>
            <span class="album-no-setlist" hidden></span>
          </span>
          <span class="album-info">
            <span class="album-year">${d.ano}</span>
            <span class="album-title">${d.titulo}</span>
            <span class="album-tracks">${d.hits.join(" · ")}</span>
            <span class="album-badge">${d.selo}</span>
          </span>
        </button>
      </li>`
  ).join("");
  // os cartões entraram depois da varredura do reveal
  if ("IntersectionObserver" in window && !semMovimento) {
    const obsDiscos = new IntersectionObserver(
      (en) =>
        en.forEach((x) => {
          if (x.isIntersecting) {
            x.target.classList.add("visible");
            obsDiscos.unobserve(x.target);
          }
        }),
      { threshold: 0.1 }
    );
    $$(".reveal", grade).forEach((li) => obsDiscos.observe(li));
  } else {
    $$(".reveal", grade).forEach((li) => li.classList.add("visible"));
  }

  function pintarSelosDosDiscos() {
    $$(".album-card", grade).forEach((card) => {
      const d = porId[card.dataset.disco];
      const n = setlist.itens.filter((i) => i.t === "m" && i.album === d.titulo).length;
      const selo = $(".album-no-setlist", card);
      selo.hidden = n === 0;
      selo.textContent = n === 1 ? "1 no setlist" : `${n} no setlist`;
    });
  }

  /* ---------- diálogo do álbum ---------- */
  const dialogo = $("#dialogo");
  let discoAberto = null;
  let quemAbriu = null;

  function pintarFaixas() {
    const d = discoAberto;
    $("#dlg-faixas").innerHTML = d.faixas
      .map((f) => {
        const no = temMusica(f);
        return `<li><span>${f}</span><button type="button" class="faixa-btn" data-faixa="${f.replace(/"/g, "&quot;")}" aria-pressed="${no}" aria-label="${no ? "Tirar" : "Pôr"} “${f}” ${no ? "do" : "no"} setlist">${no ? "✓ No setlist" : "+ Setlist"}</button></li>`;
      })
      .join("");
  }

  function abrirDisco(id, origem) {
    const d = porId[id];
    if (!d) return;
    discoAberto = d;
    quemAbriu = origem || document.activeElement;
    $("#dlg-capa").src = `img/${d.id}.webp`;
    $("#dlg-capa").alt = `Capa do álbum ${d.titulo}`;
    $("#dlg-arte").style.setProperty("--capa", `url("img/${d.id}.webp")`);
    $("#dlg-ano").textContent = `${d.ano} · ${d.selo}`;
    $("#dlg-titulo").textContent = d.titulo;
    $("#dlg-texto").textContent = d.texto;
    $("#dlg-ouvir").href = "https://open.spotify.com/search/" + encodeURIComponent(`Pearl Jam ${d.titulo}`);
    pintarFaixas();
    dialogo.showModal();
  }

  grade.addEventListener("click", (e) => {
    const card = e.target.closest(".album-card");
    if (card) abrirDisco(card.dataset.disco, card);
  });
  $$("[data-abrir]").forEach((b) => b.addEventListener("click", () => abrirDisco(b.dataset.abrir, b)));

  $("#dlg-faixas").addEventListener("click", (e) => {
    const b = e.target.closest(".faixa-btn");
    if (!b) return;
    alternarMusica(b.dataset.faixa, discoAberto.titulo);
    pintarFaixas();
    $(`.faixa-btn[data-faixa="${CSS.escape(b.dataset.faixa)}"]`, dialogo)?.focus();
  });

  $("#dlg-fechar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", (e) => {
    if (e.target === dialogo) dialogo.close(); // clique no fundo escurecido
  });
  dialogo.addEventListener("close", () => {
    if (quemAbriu && document.contains(quemAbriu)) quemAbriu.focus();
  });

  /* ---------- a folha do setlist ---------- */
  const lista = $("#folha-lista");
  const vazia = $("#folha-vazia");
  const contagem = $("#folha-contagem");
  const titulo = $("#folha-titulo");
  const btnBis = $("#bis");

  function pintarSetlist() {
    const total = setlist.itens.length;
    lista.innerHTML = setlist.itens
      .map((it, i) => {
        const ctrl = `
          <span class="folha-ctrl">
            <button type="button" data-acao="subir" data-i="${i}" ${i === 0 ? "disabled" : ""} aria-label="Subir ${it.t === "bis" ? "o bis" : "“" + it.nome + "”"}">↑</button>
            <button type="button" data-acao="descer" data-i="${i}" ${i === total - 1 ? "disabled" : ""} aria-label="Descer ${it.t === "bis" ? "o bis" : "“" + it.nome + "”"}">↓</button>
            <button type="button" data-acao="tirar" data-i="${i}" aria-label="Tirar ${it.t === "bis" ? "o bis" : "“" + it.nome + "”"}">✕</button>
          </span>`;
        if (it.t === "bis") return `<li class="folha-item separador"><span class="nome">— Bis —</span>${ctrl}</li>`;
        return `<li class="folha-item musica"><span class="nome">${it.nome}<span class="album">${it.album}</span></span>${ctrl}</li>`;
      })
      .join("");
    const n = qtdMusicas();
    vazia.hidden = total > 0;
    contagem.textContent = n === 1 ? "1 música" : `${n} músicas`;
    btnBis.setAttribute("aria-pressed", String(setlist.itens.some((i) => i.t === "bis")));
    if (document.activeElement !== titulo) titulo.value = setlist.titulo;
    pintarSelosDosDiscos();
  }

  lista.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-acao]");
    if (!b) return;
    const i = Number(b.dataset.i);
    const acao = b.dataset.acao;
    const its = setlist.itens;
    let foco = i;
    if (acao === "subir" && i > 0) {
      [its[i - 1], its[i]] = [its[i], its[i - 1]];
      foco = i - 1;
    } else if (acao === "descer" && i < its.length - 1) {
      [its[i + 1], its[i]] = [its[i], its[i + 1]];
      foco = i + 1;
    } else if (acao === "tirar") {
      const [saiu] = its.splice(i, 1);
      avisar(saiu.t === "bis" ? "O bis saiu da folha." : `“${saiu.nome}” saiu do setlist.`);
      foco = Math.min(i, its.length - 1);
    }
    salvar();
    pintarSetlist();
    // mantém o foco no mesmo controle da música que se moveu
    const alvo =
      $(`button[data-acao="${acao}"][data-i="${foco}"]:not(:disabled)`, lista) ||
      $(`button[data-i="${foco}"]:not(:disabled)`, lista) ||
      $("#sortear");
    alvo.focus();
  });

  titulo.addEventListener("input", () => {
    setlist.titulo = titulo.value;
    salvar();
  });
  titulo.addEventListener("blur", () => {
    if (!titulo.value.trim()) {
      setlist.titulo = "Meu show · " + hoje;
      titulo.value = setlist.titulo;
      salvar();
    }
  });

  btnBis.addEventListener("click", () => {
    const idx = setlist.itens.findIndex((i) => i.t === "bis");
    if (idx >= 0) {
      setlist.itens.splice(idx, 1);
      avisar("Sem bis: o show termina na última música.");
    } else {
      // o bis separa as três últimas músicas, como de costume
      const n = setlist.itens.length;
      setlist.itens.splice(Math.max(0, n - 3), 0, { t: "bis" });
      avisar("Bis marcado — mova o traço para onde quiser.");
    }
    salvar();
    pintarSetlist();
  });

  function embaralhar(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  $("#sortear").addEventListener("click", () => {
    const todas = DISCOS.flatMap((d) => d.faixas.map((f) => ({ t: "m", nome: f, album: d.titulo })));
    const escolha = embaralhar(todas).slice(0, 15);
    setlist.itens = [...escolha.slice(0, 12), { t: "bis" }, ...escolha.slice(12), { t: "m", nome: "Yellow Ledbetter", album: "Lado B" }];
    salvar();
    pintarSetlist();
    avisar("Show sorteado — e fecha com Yellow Ledbetter, como manda a tradição.");
  });

  $("#copiar").addEventListener("click", async () => {
    if (!setlist.itens.length) {
      avisar("A folha está em branco — nada para copiar.");
      return;
    }
    let n = 0;
    const linhas = setlist.itens.map((i) => (i.t === "bis" ? "— BIS —" : `${++n}. ${i.nome}`));
    const texto = `PEARL JAM · ${setlist.titulo}\n\n${linhas.join("\n")}`;
    try {
      await navigator.clipboard.writeText(texto);
      avisar("Setlist copiado. É só colar onde quiser.");
    } catch (e) {
      const area = document.createElement("textarea");
      area.value = texto;
      document.body.append(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      avisar(ok ? "Setlist copiado." : "Não deu para copiar neste navegador.");
    }
  });

  $("#limpar").addEventListener("click", () => {
    if (!setlist.itens.length) {
      avisar("A folha já está em branco.");
      return;
    }
    const antes = setlist.itens;
    setlist.itens = [];
    salvar();
    pintarSetlist();
    avisar("Folha apagada.", {
      rotulo: "Desfazer",
      fazer: () => {
        setlist.itens = antes;
        salvar();
        pintarSetlist();
      },
    });
  });

  pintarSetlist();

  /* ---------- rodapé ---------- */
  $("#ano").textContent = new Date().getFullYear();
})();
