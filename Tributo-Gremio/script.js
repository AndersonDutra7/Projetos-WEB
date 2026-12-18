/* =========================================================
   Imortal Tricolor — tributo ao Grêmio
   Tema, menu, placar, telão (YouTube sob demanda), linha do
   tempo em acordeão, álbum da seleção salvo no navegador,
   desafio do torcedor e o hino.
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const yt = (id, q = "hqdefault") => `https://i.ytimg.com/vi/${id}/${q}.jpg`;

  /* ---------- vídeos do telão ---------- */
  const VIDEOS = [
    {
      id: "9qjmFDLFwIw", ano: "1983", nome: "Grêmio 2 × 1 Peñarol", jogo: "Final da Libertadores",
      texto: "No Olímpico lotado, o Grêmio vence o Peñarol e conquista a América pela primeira vez.",
    },
    {
      id: "PoJUp0z_vYA", ano: "1983", nome: "Grêmio 2 × 1 Hamburgo", jogo: "Final do Mundial, em Tóquio",
      texto: "Renato Portaluppi marca os dois gols — o segundo na prorrogação — e o Grêmio é campeão do mundo.",
    },
    {
      id: "mCOuhUEMVI4", ano: "1995", nome: "Grêmio 3 × 1 Atlético Nacional", jogo: "Final da Libertadores, jogo de ida",
      texto: "O time de Felipão, com Jardel e Paulo Nunes, encaminha o bi da América no Olímpico.",
    },
    {
      id: "9NMvCf5zxyU", ano: "2005", nome: "Náutico 0 × 1 Grêmio", jogo: "A Batalha dos Aflitos",
      texto: "Com sete jogadores em campo, Galatto defende um pênalti e Anderson faz o gol do acesso.",
    },
    {
      id: "Mj4dVSW-3LA", ano: "2016", nome: "Campeão da Copa do Brasil", jogo: "Final contra o Atlético-MG",
      texto: "O penta da Copa do Brasil, com Renato no banco, depois dos 3 a 1 no Mineirão.",
    },
    {
      id: "-Afq6TjKOGU", ano: "2017", nome: "Lanús 1 × 2 Grêmio", jogo: "Final da Libertadores",
      texto: "Fernandinho e Luan marcam na Argentina e o Grêmio é tricampeão da América.",
    },
  ];

  /* ---------- linha do tempo ---------- */
  const MARCOS = [
    {
      ano: "1903", titulo: "Nasce o Grêmio", img: "img/t1903.webp", alt: "Primeira formação do Grêmio, em 1903",
      resumo: "Fundado em 15 de setembro, em Porto Alegre.",
      texto: "Um grupo de jovens liderado por Cândido Dias da Silva funda o Grêmio Foot-Ball Porto Alegrense. Em dezembro, o time posa para a primeira foto oficial — a da imagem.",
      ficha: [["Fundação", "15/09/1903"], ["Fundador", "Cândido Dias da Silva"]],
    },
    {
      ano: "1954", titulo: "Olímpico Monumental", img: "img/t1954.webp", alt: "Gramado e arquibancadas do Estádio Olímpico",
      resumo: "A casa tricolor por quase 60 anos.",
      texto: "O Estádio Olímpico abre as portas em 1954. Ampliado em 1980, ganha o apelido de Monumental e vê nascer as maiores conquistas do clube, até o último Grenal, em dezembro de 2012.",
      ficha: [["Inauguração", "1954"], ["Despedida", "Grenal de 02/12/2012"]],
    },
    {
      ano: "1970", titulo: "A estrela dourada", img: "img/t1970.webp", alt: "Everaldo com a camisa da Seleção e com a do Grêmio, ao lado da Taça Jules Rimet",
      resumo: "Everaldo é tricampeão mundial com a Seleção.",
      texto: "Titular da lateral esquerda no México, Everaldo leva o nome do Grêmio ao tri mundial. O clube o homenageia com a estrela dourada da bandeira.",
      ficha: [["Copa", "México, 1970"], ["Posição", "Lateral-esquerdo"]],
    },
    {
      ano: "1981", titulo: "Campeão brasileiro", img: "img/t1981.webp", alt: "Time do Grêmio campeão brasileiro de 1981 posado no gramado", taca: true,
      resumo: "O primeiro Brasileirão, contra o São Paulo.",
      texto: "Depois de vencer por 2 a 1 no Olímpico, o Grêmio segura o São Paulo no Morumbi e Baltazar faz o gol do título: 1 a 0. É a primeira Taça de Ouro do Rio Grande do Sul.",
      ficha: [["Final", "2 × 1 e 1 × 0"], ["Técnico", "Ênio Andrade"]],
    },
    {
      ano: "1983", titulo: "Campeão da América", img: "img/t1983.webp", alt: "Lance do Grêmio na Libertadores de 1983", taca: true, video: "9qjmFDLFwIw",
      resumo: "A primeira Libertadores, sobre o Peñarol.",
      texto: "Empate em Montevidéu e vitória por 2 a 1 no Olímpico, em 28 de julho. O capitão Hugo De León ergue a taça com a testa sangrando — uma das imagens mais famosas do clube.",
      ficha: [["Final", "1 × 1 e 2 × 1"], ["Técnico", "Valdir Espinosa"]],
    },
    {
      ano: "1983", titulo: "Campeão do mundo", img: yt("PoJUp0z_vYA"), alt: "Cena da final do Mundial de 1983", taca: true, video: "PoJUp0z_vYA",
      resumo: "Em Tóquio, Renato derruba o Hamburgo.",
      texto: "Em 11 de dezembro, no Estádio Nacional de Tóquio, Renato Portaluppi marca aos 37 minutos e de novo na prorrogação. O Grêmio é campeão do mundo.",
      ficha: [["Placar", "Grêmio 2 × 1 Hamburgo"], ["Gols", "Renato (2)"]],
    },
    {
      ano: "1995", titulo: "Bi da Libertadores", img: yt("mCOuhUEMVI4"), alt: "Cena da final da Libertadores de 1995", taca: true, video: "mCOuhUEMVI4",
      resumo: "O time de Felipão volta ao topo da América.",
      texto: "Com Danrlei, Arce, Dinho, Paulo Nunes e Jardel — artilheiro da competição —, o Grêmio vence o Atlético Nacional por 3 a 1 no Olímpico e empata em Medellín.",
      ficha: [["Final", "3 × 1 e 1 × 1"], ["Técnico", "Luiz Felipe Scolari"]],
    },
    {
      ano: "1996", titulo: "Bi brasileiro", img: "img/t1996.webp", alt: "O Estádio Olímpico visto da arquibancada", taca: true,
      resumo: "A virada contra a Portuguesa, no Olímpico.",
      texto: "Depois de perder por 2 a 0 em São Paulo, o Grêmio devolve o placar no Olímpico. O gol do título é de Aílton, já no fim do jogo.",
      ficha: [["Final", "0 × 2 e 2 × 0"], ["Técnico", "Luiz Felipe Scolari"]],
    },
    {
      ano: "2005", titulo: "A Batalha dos Aflitos", img: yt("9NMvCf5zxyU"), alt: "Cena do jogo Náutico x Grêmio de 2005", video: "9NMvCf5zxyU",
      resumo: "Com sete em campo, o Grêmio volta à Série A.",
      texto: "Em 26 de novembro, no Recife, o Grêmio tem quatro expulsos e um pênalti contra. Galatto defende, e minutos depois Anderson faz o gol do acesso e do título da Série B.",
      ficha: [["Placar", "Náutico 0 × 1 Grêmio"], ["Técnico", "Mano Menezes"]],
    },
    {
      ano: "2012", titulo: "A Arena", img: "img/t2012.webp", alt: "Gramado iluminado da Arena do Grêmio",
      resumo: "Em 8 de dezembro, a nova casa abre as portas.",
      texto: "A Arena do Grêmio é inaugurada com um amistoso contra o Hamburgo — o mesmo adversário da final de Tóquio, 29 anos antes.",
      ficha: [["Inauguração", "08/12/2012"], ["Adversário", "Hamburgo"]],
    },
    {
      ano: "2016", titulo: "Penta da Copa do Brasil", img: yt("Mj4dVSW-3LA"), alt: "Jogadores do Grêmio comemoram a Copa do Brasil de 2016", taca: true, video: "Mj4dVSW-3LA",
      resumo: "Renato no comando e o quinto título.",
      texto: "Vitória por 3 a 1 no Mineirão e empate por 1 a 1 na Arena contra o Atlético-MG. O fim de um jejum de 15 anos sem títulos nacionais.",
      ficha: [["Final", "3 × 1 e 1 × 1"], ["Técnico", "Renato Portaluppi"]],
    },
    {
      ano: "2017", titulo: "Tri da Libertadores", img: yt("-Afq6TjKOGU"), alt: "Jogadores do Grêmio com a taça da Libertadores de 2017", taca: true, video: "-Afq6TjKOGU",
      resumo: "Renato faz história como jogador e técnico.",
      texto: "1 a 0 na Arena, gol de Cícero, e 2 a 1 na Argentina, com Fernandinho e Luan. Renato se torna o primeiro brasileiro campeão da América como jogador e como técnico.",
      ficha: [["Final", "1 × 0 e 2 × 1"], ["Rei da América", "Luan"]],
    },
  ];

  /* ---------- a seleção de todos os tempos (4-3-3) ---------- */
  const SELECAO = [
    { id: "renato", nome: "Renato Portaluppi", pos: "Ponta-direita", linha: "ataque", fato: "Dois gols na final do Mundial de 1983." },
    { id: "jardel", nome: "Mário Jardel", pos: "Centroavante", linha: "ataque", fato: "Artilheiro da Libertadores de 1995." },
    { id: "paulonunes", nome: "Paulo Nunes", pos: "Atacante", linha: "ataque", fato: "Velocidade e provocação no time de Felipão." },
    { id: "luan", nome: "Luan", pos: "Meia-atacante", linha: "meio", fato: "O Rei da América em 2017." },
    { id: "arthur", nome: "Arthur", pos: "Meia", linha: "meio", fato: "O cérebro do tri da Libertadores." },
    { id: "dinho", nome: "Dinho", pos: "Volante", linha: "meio", fato: "Gol do empate em Medellín, em 1995." },
    { id: "everaldo", nome: "Everaldo", pos: "Lateral-esquerdo", linha: "defesa", fato: "Tri mundial em 1970 — a estrela dourada." },
    { id: "geromel", nome: "Pedro Geromel", pos: "Zagueiro", linha: "defesa", fato: "Muralha do tri e da Seleção em 2018." },
    { id: "deleon", nome: "Hugo De León", pos: "Zagueiro", linha: "defesa", fato: "Capitão da Libertadores de 1983." },
    { id: "arce", nome: "Francisco Arce", pos: "Lateral-direito", linha: "defesa", fato: "Cruzamentos certeiros no bi da América." },
    { id: "mazaropi", nome: "Mazaropi", pos: "Goleiro", linha: "gol", fato: "Goleiro dos títulos de 1983." },
    { id: "felipao", nome: "Felipão", pos: "Técnico", linha: "banco", fato: "Comandou o bi da América em 1995." },
  ];
  const LINHAS = [
    ["ataque", "Ataque"],
    ["meio", "Meio-campo"],
    ["defesa", "Defesa"],
    ["gol", "Gol"],
    ["banco", "Técnico"],
  ];

  /* ---------- créditos das fotos (Wikimedia Commons) ---------- */
  const CREDITOS = [
    ["Escudo do Grêmio", "Gremio logo.svg", "domínio público"],
    ["Paulo Nunes", "série “GRENAL Monumental”, Editorial J", "CC BY-SA 2.0"],
    ["Mazaropi, Mário Jardel, Dinho, Francisco Arce, Pedro Geromel e Luan", "fotos de arquivo", ""],
    ["Hugo De León (1984)", "Ayton Moza", "domínio público"],
    ["Renato Portaluppi", "reprodução da transmissão de 1983", ""],
    ["Arthur", "Agencia de Noticias ANDES", "CC BY-SA 2.0"],
    ["Everaldo (figurinha)", "fotos de 1970", "domínio público"],
    ["Glórias de 1970 e 1981", "fotos de arquivo", ""],
    ["Felipão", "Danilo Borges", "CC BY 3.0"],
    ["Grêmio em 1903", "autor desconhecido", "domínio público"],
    ["Libertadores de 1983", "El Gráfico", "domínio público"],
    ["Estádio Olímpico", "heber coimbra (CC BY 2.0) e Dziczka (CC BY-SA 3.0)", ""],
    ["Arena do Grêmio", "Vf moritz", "CC BY-SA 3.0"],
    ["Taças do Mundial, da Libertadores e da Recopa", "LCont5 e colaboradores", "CC0"],
    ["Taça do Campeonato Gaúcho", "Gmttos", "CC BY-SA 4.0"],
    ["Taça da Copa do Brasil", "Guigoma", "CC BY-SA 4.0"],
    ["Taça do Brasileirão", "ilustração feita para este tributo", ""],
  ];

  /* ---------- desafio do torcedor ---------- */
  const QUIZ = [
    { p: "Em que ano o Grêmio foi fundado?", o: ["1900", "1903", "1909", "1913"], c: 1 },
    { p: "Quem marcou os dois gols na final do Mundial de 1983?", o: ["Tarciso", "Hugo De León", "Renato Portaluppi", "Baltazar"], c: 2 },
    { p: "Quantas Libertadores o Grêmio conquistou?", o: ["Uma", "Duas", "Três", "Quatro"], c: 2 },
    { p: "Contra quem foi a Batalha dos Aflitos, em 2005?", o: ["Sport", "Santa Cruz", "Bahia", "Náutico"], c: 3 },
    { p: "Quem compôs o hino do Grêmio?", o: ["Lupicínio Rodrigues", "Teixeirinha", "Kleiton e Kledir", "Elis Regina"], c: 0 },
  ];

  /* ---------- utilitários ---------- */
  const recado = $("#recado");
  let recadoTimer;
  function avisar(msg) {
    clearTimeout(recadoTimer);
    recado.textContent = msg;
    recado.classList.add("visivel");
    recadoTimer = setTimeout(() => recado.classList.remove("visivel"), 3200);
  }
  function lerSalvo(chave, padrao) {
    try {
      const v = JSON.parse(localStorage.getItem(chave));
      return v ?? padrao;
    } catch (e) {
      return padrao;
    }
  }
  function salvar(chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch (e) {
      /* sem armazenamento: vale só para esta visita */
    }
  }

  /* ---------- tema (compartilhado com o portfólio) ---------- */
  const btnTema = $("#tema");
  function pintarTema() {
    const claro = html.getAttribute("data-theme") === "light";
    btnTema.setAttribute("aria-label", claro ? "Jogo à noite: ativar tema escuro" : "Jogo de dia: ativar tema claro");
    $('meta[name="theme-color"]').content = claro ? "#8fd0f5" : "#06111c";
  }
  btnTema.addEventListener("click", () => {
    const claro = html.getAttribute("data-theme") !== "light";
    html.setAttribute("data-theme", claro ? "light" : "dark");
    try {
      localStorage.setItem("tema", claro ? "light" : "dark");
    } catch (e) {
      /* sem armazenamento */
    }
    pintarTema();
  });
  pintarTema();

  /* ---------- nav ---------- */
  const nav = $("#nav");
  const menu = $("#menu");
  const hamburger = $("#hamburger");
  const aoRolar = () => nav.classList.toggle("rolou", window.scrollY > 40);
  window.addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  function abrirMenu(abrir) {
    menu.classList.toggle("aberto", abrir);
    hamburger.setAttribute("aria-expanded", String(abrir));
    hamburger.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
  }
  hamburger.addEventListener("click", () => abrirMenu(!menu.classList.contains("aberto")));
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) abrirMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("aberto")) {
      abrirMenu(false);
      hamburger.focus();
    }
  });

  if ("IntersectionObserver" in window) {
    const links = $$('.menu a[href^="#"]');
    const vigia = new IntersectionObserver(
      (entradas) =>
        entradas.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((a) =>
            a.getAttribute("href") === "#" + en.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")
          );
        }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ["topo", "telao", "glorias", "album", "desafio", "hino"].forEach((id) => vigia.observe(document.getElementById(id)));
  }

  /* ---------- placar ---------- */
  function contar(el) {
    const alvo = Number(el.dataset.contar);
    if (semMovimento) return;
    let n = 0;
    el.textContent = "0";
    const t = setInterval(() => {
      n++;
      el.textContent = n;
      if (n >= alvo) clearInterval(t);
    }, Math.max(30, 1300 / alvo)); // todos terminam em ~1,3 s, do 1 ao 44
  }
  $$("[data-contar]").forEach((el, i) => setTimeout(() => contar(el), 500 + i * 120));

  /* ---------- telão ---------- */
  const tela = $("#tela");
  const playlist = $("#playlist");
  let atual = VIDEOS[0];

  playlist.innerHTML = VIDEOS.map(
    (v, i) => `
      <li>
        <button type="button" data-video="${v.id}" ${i === 0 ? 'aria-current="true"' : ""}>
          <img src="${yt(v.id, "mqdefault")}" alt="" width="320" height="180" loading="lazy" />
          <span><span class="pl-ano">${v.ano}</span><span class="pl-nome">${v.nome}</span></span>
        </button>
      </li>`
  ).join("");

  function posterDe(v) {
    tela.innerHTML = `
      <button type="button" class="telao-poster" id="poster" aria-label="Assistir: ${v.nome} (${v.ano})">
        <img src="${yt(v.id)}" alt="" width="480" height="360" />
        <span class="telao-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></span>
      </button>`;
  }

  function tocar(v) {
    tela.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1"
      title="${v.nome} — ${v.jogo} (${v.ano})" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    fecharRadinho(); // dois áudios ao mesmo tempo não dá
  }

  function escolher(id) {
    const v = VIDEOS.find((x) => x.id === id);
    if (!v) return;
    const estavaTocando = !!$("iframe", tela);
    atual = v;
    $("#tela-ano").textContent = `${v.ano} · ${v.jogo}`;
    $("#tela-nome").textContent = v.nome;
    $("#tela-texto").textContent = v.texto;
    $("#tela-yt").href = `https://www.youtube.com/watch?v=${v.id}`;
    $$("button", playlist).forEach((b) => {
      if (b.dataset.video !== id) {
        b.removeAttribute("aria-current");
        return;
      }
      b.setAttribute("aria-current", "true");
      // mantém o jogo escolhido à vista dentro da lista com rolagem
      const topo = b.offsetTop; // a lista é o offsetParent (position: relative)
      if (topo < playlist.scrollTop || topo + b.offsetHeight > playlist.scrollTop + playlist.clientHeight) {
        playlist.scrollTo({ top: topo - 8, behavior: semMovimento ? "auto" : "smooth" });
      }
    });
    if (estavaTocando) tocar(v);
    else posterDe(v);
  }

  tela.addEventListener("click", (e) => {
    if (e.target.closest(".telao-poster")) {
      tocar(atual);
      $("iframe", tela)?.focus();
    }
  });
  playlist.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-video]");
    if (b) escolher(b.dataset.video);
  });
  escolher(VIDEOS[0].id);

  /* ---------- linha do tempo em acordeão ---------- */
  const linha = $("#linha");
  linha.innerHTML = MARCOS.map(
    (m, i) => `
      <li class="marco revelar${m.taca ? " taca" : ""}">
        <h3 class="marco-h">
          <button type="button" class="marco-cabeca" id="mc-${i}" aria-expanded="false" aria-controls="mp-${i}">
            <span class="marco-foto"><img src="${m.img}" alt="" width="640" height="400" loading="lazy" /></span>
            <span class="marco-ano">${m.ano}</span>
            <span class="marco-titulos">
              <span class="marco-titulo">${m.titulo}</span>
              <span class="marco-resumo">${m.resumo}</span>
            </span>
            ${m.taca ? '<span class="marco-selo">Título</span>' : ""}
            <span class="marco-seta" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="marco-corpo" id="mp-${i}" role="region" aria-labelledby="mc-${i}">
          <div class="marco-dentro">
            <div class="marco-detalhe">
              <figure class="marco-imagem"><img src="${m.img}" alt="${m.alt}" width="640" height="400" loading="lazy" /></figure>
              <div>
                <p>${m.texto}</p>
                <dl class="marco-ficha">${m.ficha.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
                ${m.video ? `<button type="button" class="marco-video" data-ver="${m.video}"><span aria-hidden="true">▶</span> Ver no telão</button>` : ""}
              </div>
            </div>
          </div>
        </div>
      </li>`
  ).join("");

  linha.addEventListener("click", (e) => {
    const ver = e.target.closest("[data-ver]");
    if (ver) {
      escolher(ver.dataset.ver);
      $("#telao").scrollIntoView({ behavior: semMovimento ? "auto" : "smooth" });
      setTimeout(() => $("#poster")?.focus({ preventScroll: true }), semMovimento ? 0 : 700);
      return;
    }
    const cab = e.target.closest(".marco-cabeca");
    if (!cab) return;
    const item = cab.closest(".marco");
    const abrir = !item.classList.contains("aberto");
    $$(".marco.aberto", linha).forEach((o) => {
      o.classList.remove("aberto");
      $(".marco-cabeca", o).setAttribute("aria-expanded", "false");
    });
    if (abrir) {
      item.classList.add("aberto");
      cab.setAttribute("aria-expanded", "true");
    }
  });

  /* ---------- álbum da seleção ---------- */
  const CHAVE = "gremio:selecao";
  let album = lerSalvo(CHAVE, null);
  if (!album || typeof album.qtd !== "object") album = { qtd: {}, pacotes: 0 };

  const coladas = () => SELECAO.filter((f) => album.qtd[f.id] > 0);
  const faltando = () => SELECAO.filter((f) => !(album.qtd[f.id] > 0));
  const repetidas = () => SELECAO.reduce((s, f) => s + Math.max(0, (album.qtd[f.id] || 0) - 1), 0);

  const grade = $("#album-grade");
  const numero = (f) => String(SELECAO.indexOf(f) + 1).padStart(2, "0");

  function figurinha(f, novas) {
    const q = album.qtd[f.id] || 0;
    const num = numero(f);
    if (!q) {
      return `<li class="figurinha" aria-label="Figurinha ${num}: ${f.pos}, vaga">
        <div class="fig-vaga"><strong>${num}</strong><span>${f.pos}</span></div></li>`;
    }
    const rep = q > 1 ? `<span class="fig-rep" aria-hidden="true">+${q - 1}</span>` : "";
    return `<li class="figurinha${novas.includes(f.id) ? " colada" : ""}"
        aria-label="Figurinha ${num}: ${f.nome}, ${f.pos}${q > 1 ? `, ${q - 1} repetida${q > 2 ? "s" : ""}` : ""}">${rep}
      <div class="fig-cartao">
        <div class="fig-arte">
          <img src="img/sel-${f.id}.webp" alt="" width="480" height="640" loading="lazy" />
          <span class="fig-num">${num}</span>
        </div>
        <div class="fig-info">
          <span class="fig-nome">${f.nome}</span>
          <span class="fig-pos">${f.pos}</span>
          <span class="fig-fato">${f.fato}</span>
        </div>
      </div></li>`;
  }

  function pintarAlbum(novas = []) {
    grade.innerHTML = LINHAS.map(
      ([id, rotulo]) => `
        <li class="setor setor-${id}">
          <p class="setor-nome">${rotulo}</p>
          <ol class="setor-lista">${SELECAO.filter((f) => f.linha === id).map((f) => figurinha(f, novas)).join("")}</ol>
        </li>`
    ).join("");
    const n = coladas().length;
    $("#album-contagem").textContent = n === SELECAO.length ? "Seleção completa — Imortal!" : `${n} de ${SELECAO.length} coladas`;
    $("#album-barra").style.width = (n / SELECAO.length) * 100 + "%";
    const r = repetidas();
    const btnTrocar = $("#trocar");
    btnTrocar.disabled = r < 3 || faltando().length === 0;
    btnTrocar.textContent = `Trocar 3 repetidas (${r})`;
  }

  const sortear = () => SELECAO[Math.floor(Math.random() * SELECAO.length)];
  const pacotinho = $("#pacotinho");

  $("#pacote").addEventListener("click", () => {
    const novas = [];
    const itens = [sortear(), sortear(), sortear()].map((f) => {
      const nova = !(album.qtd[f.id] > 0) && !novas.includes(f.id);
      album.qtd[f.id] = (album.qtd[f.id] || 0) + 1;
      if (nova) novas.push(f.id);
      return `<span class="saiu ${nova ? "nova" : "repetida"}"><b>${nova ? "Nova" : "Repetida"}</b>${f.nome}</span>`;
    });
    album.pacotes++;
    salvar(CHAVE, album);
    pacotinho.hidden = false;
    pacotinho.innerHTML = `<p>Pacotinho ${album.pacotes}:</p>${itens.join("")}`;
    pintarAlbum(novas);
    if (!faltando().length && novas.length) avisar("Seleção completa! O Imortal está escalado.");
  });

  $("#trocar").addEventListener("click", () => {
    const falta = faltando();
    if (repetidas() < 3 || !falta.length) return;
    for (let k = 0; k < 3; k++) {
      const mais = SELECAO.slice().sort((a, b) => (album.qtd[b.id] || 0) - (album.qtd[a.id] || 0))[0];
      album.qtd[mais.id]--;
    }
    const ganhou = falta[Math.floor(Math.random() * falta.length)];
    album.qtd[ganhou.id] = 1;
    salvar(CHAVE, album);
    pacotinho.hidden = false;
    pacotinho.innerHTML = `<p>Troca feita:</p><span class="saiu nova"><b>Nova</b>${ganhou.nome}</span>`;
    pintarAlbum([ganhou.id]);
    avisar(`Troca feita: ${ganhou.nome} colado no álbum.`);
  });

  $("#recomecar").addEventListener("click", () => {
    if (!album.pacotes) {
      avisar("O álbum já está novinho.");
      return;
    }
    album = { qtd: {}, pacotes: 0 };
    salvar(CHAVE, album);
    pacotinho.hidden = true;
    pintarAlbum();
    avisar("Álbum novo em folha. Bora abrir pacotinho!");
  });

  pintarAlbum();

  /* ---------- desafio do torcedor ---------- */
  const quiz = $("#quiz");
  const cena = $("#arquibancada");
  const legenda = $("#cena-legenda");
  const CHAVE_QUIZ = "gremio:desafio";

  $("#quiz-perguntas").innerHTML = QUIZ.map(
    (q, i) => `
      <fieldset class="pergunta" id="q${i}">
        <legend><span class="pergunta-num">${i + 1}</span> ${q.p}</legend>
        <div class="opcoes">
          ${q.o.map((o, j) => `<label class="opcao"><input type="radio" name="q${i}" value="${j}" /><span>${o}</span></label>`).join("")}
        </div>
      </fieldset>`
  ).join("");

  function abrirPortao(animar) {
    cena.dataset.estado = "aberto";
    legenda.textContent = "Portão aberto! Ralph e Teddy entram na Arena com a bandeira do Imortal.";
    if (animar && !semMovimento) {
      $(".confete", cena).innerHTML = Array.from({ length: 36 }, (_, k) => {
        const cor = ["#1592d8", "#0b0d10", "#ffffff", "#e7b923"][k % 4];
        return `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * 0.8).toFixed(2)}s;--r:${Math.floor(Math.random() * 360)}deg;background:${cor}"></i>`;
      }).join("");
    }
  }

  quiz.addEventListener("submit", (e) => {
    e.preventDefault();
    const resultado = $("#quiz-resultado");
    const marcada = (i) => quiz.querySelector(`input[name="q${i}"]:checked`);
    const faltam = QUIZ.map((_, i) => i).filter((i) => !marcada(i));
    if (faltam.length) {
      resultado.textContent = `Falta responder ${faltam.length} pergunta${faltam.length > 1 ? "s" : ""}.`;
      resultado.className = "quiz-resultado erro";
      quiz.querySelector(`input[name="q${faltam[0]}"]`).focus();
      return;
    }
    let acertos = 0;
    QUIZ.forEach((q, i) => {
      const certo = Number(marcada(i).value) === q.c;
      if (certo) acertos++;
      $(`#q${i}`).classList.toggle("certa", certo);
      $(`#q${i}`).classList.toggle("errada", !certo);
    });
    if (acertos >= 4) {
      resultado.textContent = `${acertos} de 5! Gremista de verdade — o portão abriu.`;
      resultado.className = "quiz-resultado ok";
      salvar(CHAVE_QUIZ, true);
      abrirPortao(true);
      if (window.innerWidth < 960) cena.scrollIntoView({ behavior: semMovimento ? "auto" : "smooth", block: "center" });
    } else {
      resultado.textContent = `${acertos} de 5. Quase! Reveja as perguntas em vermelho e tente de novo.`;
      resultado.className = "quiz-resultado erro";
    }
  });
  quiz.addEventListener("change", (e) => e.target.closest(".pergunta")?.classList.remove("certa", "errada"));
  if (lerSalvo(CHAVE_QUIZ, false) === true) abrirPortao(false);

  /* ---------- hino no radinho ---------- */
  const HINO = "qvordeHye-I";
  const radinho = $("#radinho");
  let quemChamou = null;

  function fecharRadinho() {
    if (radinho.hidden) return;
    $("#radinho-tela").innerHTML = "";
    radinho.hidden = true;
  }
  $$("[data-hino]").forEach((b) =>
    b.addEventListener("click", () => {
      quemChamou = b;
      if ($("iframe", tela)) posterDe(atual); // pausa o telão para o hino tocar sozinho
      $("#radinho-tela").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${HINO}?autoplay=1&rel=0&playsinline=1"
        title="Hino do Grêmio" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      radinho.hidden = false;
      $("#radinho-fechar").focus();
    })
  );
  $("#radinho-fechar").addEventListener("click", () => {
    fecharRadinho();
    quemChamou?.focus();
  });

  /* ---------- créditos ---------- */
  $("#creditos-lista").innerHTML = CREDITOS.map(
    ([o, a, l]) => `<li><strong>${o}:</strong> ${a}${l ? ` · ${l}` : ""}</li>`
  ).join("");

  /* ---------- revelar ao rolar ---------- */
  const revelaveis = $$(".revelar");
  if ("IntersectionObserver" in window && !semMovimento) {
    const obs = new IntersectionObserver(
      (en) =>
        en.forEach((x) => {
          if (x.isIntersecting) {
            x.target.classList.add("visivel");
            obs.unobserve(x.target);
          }
        }),
      { threshold: 0.1 }
    );
    revelaveis.forEach((el) => obs.observe(el));
  } else {
    revelaveis.forEach((el) => el.classList.add("visivel"));
  }

  $("#ano").textContent = new Date().getFullYear();
})();
