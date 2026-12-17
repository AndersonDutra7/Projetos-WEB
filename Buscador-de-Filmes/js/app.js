/* =========================================================
   Cine Ralph & Teddy · Buscador de Filmes
   Busca na OMDb API, filtros, paginação, detalhes, "Minha lista"
   e estado na URL (?q=&tipo=&ano=&p=&f= | ?ver=lista).
   ========================================================= */
(function () {
  "use strict";

  const API = "https://www.omdbapi.com/";
  const CHAVE = "e6c43dc6";
  const POR_PAGINA = 10; // a OMDb devolve 10 resultados por página
  const MAX_PAGINAS = 100; // a OMDb não aceita page > 100
  const CHAVE_LISTA = "buscador:lista";
  const TIPOS = { movie: "Filme", series: "Série", episode: "Episódio", game: "Jogo" };

  const $ = (sel) => document.querySelector(sel);

  const dom = {
    html: document.documentElement,
    palco: $(".palco"),
    form: $("#busca"),
    q: $("#q"),
    tipo: $("#tipo"),
    ano: $("#ano"),
    sugestoes: $("#sugestoes"),
    sala: $("#resultados"),
    rotulo: $("#sala-rotulo"),
    titulo: $("#sala-titulo"),
    info: $("#sala-info"),
    grade: $("#grade"),
    aviso: $("#aviso"),
    avisoIcone: $("#aviso-icone"),
    avisoTitulo: $("#aviso-titulo"),
    avisoTexto: $("#aviso-texto"),
    avisoAcao: $("#aviso-acao"),
    paginacao: $("#paginacao"),
    anterior: $("#anterior"),
    proxima: $("#proxima"),
    paginaAtual: $("#pagina-atual"),
    contador: $("#contador-lista"),
    luzes: $("#luzes"),
    luzesTexto: $("#luzes-texto"),
    fala: $("#fala"),
    ralph: $(".mascote-ralph"),
    teddy: $(".mascote-teddy"),
    dialog: $("#detalhes"),
    detCorpo: $("#det-corpo"),
    fechar: $("#fechar"),
  };

  const estado = {
    exibindo: null, // chave do que está na grade ("busca|...", "lista", "inicio")
    pagina: 1,
    paginas: 1,
    controle: null, // AbortController da busca em andamento
    cacheBusca: new Map(),
    cacheDetalhe: new Map(),
    detalheAtual: null,
    modalEmpilhado: false, // o modal foi aberto com pushState nesta visita?
    fechandoPorURL: false,
    ultimaBusca: null,
    acaoAviso: null,
  };

  /* ---------- utilidades ---------- */
  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }

  function icone(nome) {
    const i = el("i", "bi " + nome);
    i.setAttribute("aria-hidden", "true");
    return i;
  }

  const temValor = (v) => v != null && v !== "" && v !== "N/A";
  const numero = (n) => Number(n).toLocaleString("pt-BR");
  const plural = (n, um, varios) => numero(n) + " " + (n === 1 ? um : varios);

  function reduzirMovimento() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* ---------- URL ---------- */
  function lerURL() {
    const p = new URLSearchParams(location.search);
    const tipo = p.get("tipo") || "";
    const ano = p.get("ano") || "";
    const pagina = parseInt(p.get("p"), 10);
    const f = p.get("f") || "";
    return {
      ver: p.get("ver") === "lista" ? "lista" : "cartaz",
      q: (p.get("q") || "").trim().slice(0, 80),
      tipo: TIPOS[tipo] && tipo !== "game" ? tipo : "",
      ano: /^\d{4}$/.test(ano) ? ano : "",
      p: pagina >= 1 && pagina <= MAX_PAGINAS ? pagina : 1,
      f: /^tt\d{5,10}$/.test(f) ? f : "",
    };
  }

  function montarURL(r) {
    const p = new URLSearchParams();
    if (r.ver === "lista") p.set("ver", "lista");
    else if (r.q) {
      p.set("q", r.q);
      if (r.tipo) p.set("tipo", r.tipo);
      if (r.ano) p.set("ano", r.ano);
      if (r.p > 1) p.set("p", r.p);
    }
    if (r.f) p.set("f", r.f);
    const s = p.toString();
    return s ? "?" + s : location.pathname;
  }

  function navegar(r, substituir) {
    const url = montarURL(r);
    if (substituir) history.replaceState(null, "", url);
    else history.pushState(null, "", url);
    aplicar();
  }

  /* ---------- a sala reage à URL ---------- */
  function aplicar() {
    const r = lerURL();

    // formulário espelha a busca
    if (r.ver === "cartaz") {
      dom.q.value = r.q;
      dom.tipo.value = r.tipo;
      dom.ano.value = r.ano;
    }

    document.querySelectorAll(".salas a").forEach((a) => {
      if (a.dataset.ver === r.ver) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    if (r.ver === "lista") {
      if (estado.exibindo !== "lista") mostrarLista();
      document.title = "Minha lista · Cine Ralph & Teddy";
    } else if (r.q) {
      const chave = ["busca", r.q.toLowerCase(), r.tipo, r.ano, r.p].join("|");
      estado.ultimaBusca = { ver: "cartaz", q: r.q, tipo: r.tipo, ano: r.ano, p: r.p };
      if (estado.exibindo !== chave) buscar(r, chave);
      document.title = "“" + r.q + "” · Cine Ralph & Teddy";
    } else {
      if (estado.exibindo !== "inicio") mostrarInicio();
      document.title = "Cine Ralph & Teddy · Buscador de Filmes · Anderson Dutra";
    }

    // modal de detalhes
    if (r.f) {
      if (!dom.dialog.open || estado.detalheAtual !== r.f) abrirDetalhes(r.f);
    } else if (dom.dialog.open) {
      estado.fechandoPorURL = true;
      dom.dialog.close();
    }
  }

  function rolarParaSala() {
    dom.sala.scrollIntoView({ behavior: reduzirMovimento() ? "auto" : "smooth", block: "start" });
  }

  /* ---------- avisos e cabeçalho da sala ---------- */
  function cabecalho(rotulo, titulo, info) {
    dom.rotulo.textContent = rotulo;
    dom.titulo.textContent = titulo;
    dom.info.textContent = info || "";
  }

  function avisar(iconeNome, titulo, texto, acao) {
    dom.grade.replaceChildren();
    dom.paginacao.hidden = true;
    dom.aviso.hidden = false;
    dom.avisoIcone.className = "bi " + iconeNome;
    dom.avisoTitulo.textContent = titulo;
    dom.avisoTexto.textContent = texto;
    estado.acaoAviso = acao ? acao.fazer : null;
    dom.avisoAcao.hidden = !acao;
    if (acao) dom.avisoAcao.textContent = acao.rotulo;
  }

  function mostrarInicio() {
    estado.exibindo = "inicio";
    if (estado.controle) estado.controle.abort();
    cabecalho("Programação", "A sala está pronta");
    avisar(
      "bi-camera-reels",
      "Escolha o filme da sessão",
      "Digite um título na bilheteria acima ou escolha uma das sessões caninas do Ralph & Teddy.",
      { rotulo: "Ir para a bilheteria", fazer: () => focarBusca() }
    );
  }

  function focarBusca() {
    window.scrollTo({ top: 0, behavior: reduzirMovimento() ? "auto" : "smooth" });
    dom.q.focus({ preventScroll: true });
  }

  /* ---------- busca ---------- */
  function esqueleto() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < POR_PAGINA; i++) {
      const c = el("div", "card card-esqueleto");
      c.setAttribute("aria-hidden", "true");
      c.append(el("div", "poster"), el("div", "linha"), el("div", "linha curta"));
      frag.append(c);
    }
    dom.aviso.hidden = true;
    dom.paginacao.hidden = true;
    dom.grade.replaceChildren(frag);
  }

  async function buscar(r, chave) {
    estado.exibindo = chave;
    if (estado.controle) estado.controle.abort();

    cabecalho("Em cartaz", "“" + r.q + "”", "Procurando na bilheteria…");
    dom.grade.setAttribute("aria-busy", "true");

    const emCache = estado.cacheBusca.get(chave);
    if (emCache) {
      dom.grade.removeAttribute("aria-busy");
      return exibirResultados(r, emCache);
    }

    esqueleto();
    const controle = new AbortController();
    estado.controle = controle;

    const params = new URLSearchParams({ apikey: CHAVE, s: r.q, page: r.p });
    if (r.tipo) params.set("type", r.tipo);
    if (r.ano) params.set("y", r.ano);

    try {
      const resp = await fetch(API + "?" + params, { signal: controle.signal });
      if (!resp.ok && resp.status !== 401) throw new Error("HTTP " + resp.status);
      const dados = await resp.json();
      if (estado.exibindo !== chave) return; // o usuário já pediu outra coisa

      if (dados.Response === "True") {
        estado.cacheBusca.set(chave, dados);
        exibirResultados(r, dados);
      } else {
        erroDaAPI(r, dados.Error || "");
      }
    } catch (erro) {
      if (erro.name === "AbortError" || estado.exibindo !== chave) return;
      cabecalho("Em cartaz", "“" + r.q + "”");
      avisar(
        "bi-wifi-off",
        "Projetor desligado",
        "Não consegui falar com a OMDb. Confira sua conexão e tente de novo.",
        { rotulo: "Tentar de novo", fazer: () => ((estado.exibindo = null), aplicar()) }
      );
      falar("ralph", "Opa, a fita enroscou! Parece que estamos sem conexão.");
    } finally {
      dom.grade.removeAttribute("aria-busy");
    }
  }

  function exibirResultados(r, dados) {
    const total = parseInt(dados.totalResults, 10) || dados.Search.length;
    const paginas = Math.min(MAX_PAGINAS, Math.max(1, Math.ceil(total / POR_PAGINA)));

    estado.pagina = r.p;
    estado.paginas = paginas;

    const filtros = [r.tipo ? TIPOS[r.tipo] + "s" : "", r.ano ? "de " + r.ano : ""].filter(Boolean).join(" ");
    cabecalho("Em cartaz", "“" + r.q + "”", plural(total, "título encontrado", "títulos encontrados") + (filtros ? " · " + filtros.toLowerCase() : ""));

    dom.aviso.hidden = true;
    const frag = document.createDocumentFragment();
    vistos(dados.Search).forEach((f, i) => frag.append(criarCard(f, i)));
    dom.grade.replaceChildren(frag);

    dom.paginacao.hidden = paginas <= 1;
    dom.anterior.disabled = r.p <= 1;
    dom.proxima.disabled = r.p >= paginas;
    dom.paginaAtual.textContent = "Página " + r.p + " de " + numero(paginas);

    if (r.p === 1) falar("teddy", "Achei " + plural(total, "título", "títulos") + " pra você! Toque num cartaz para ver os detalhes.");
  }

  // a OMDb às vezes repete o mesmo título na página
  function vistos(lista) {
    const ids = new Set();
    return lista.filter((f) => !ids.has(f.imdbID) && ids.add(f.imdbID));
  }

  function erroDaAPI(r, mensagem) {
    cabecalho("Em cartaz", "“" + r.q + "”");
    const comFiltro = r.tipo || r.ano;

    if (/not found/i.test(mensagem)) {
      avisar(
        "bi-camera-reels",
        "Nada em cartaz",
        "Não encontramos nenhum título para “" + r.q + "”." + (comFiltro ? " Experimente tirar o filtro de tipo ou ano." : " Confira a grafia ou tente o nome original em inglês."),
        comFiltro ? { rotulo: "Limpar filtros", fazer: () => navegar({ ver: "cartaz", q: r.q, tipo: "", ano: "", p: 1 }) } : null
      );
      falar("ralph", "Farejei a sala inteira e não achei “" + r.q + "”…");
    } else if (/too many/i.test(mensagem)) {
      avisar("bi-collection", "Fila grande demais", "Essa busca traz títulos demais. Use pelo menos 3 letras ou um nome mais completo.");
      falar("teddy", "Ufa, muita gente na fila! Seja mais específico.");
    } else if (/limit/i.test(mensagem)) {
      avisar("bi-door-closed", "Bilheteria fechada", "A OMDb atingiu o limite diário de consultas desta chave. Tente de novo mais tarde.");
      falar("ralph", "A bilheteria fechou por hoje. Voltamos amanhã!");
    } else {
      avisar("bi-exclamation-octagon", "Sessão interrompida", mensagem || "A OMDb respondeu com um erro inesperado.", {
        rotulo: "Tentar de novo",
        fazer: () => ((estado.exibindo = null), aplicar()),
      });
    }
  }

  /* ---------- cartazes ---------- */
  function criarPoster(url, titulo, grande) {
    const box = el("div", "poster");
    const vazio = () => {
      const v = el("div", "poster-vazio");
      v.append(icone("bi-film"), el("span", null, titulo));
      box.replaceChildren(v);
    };
    if (temValor(url)) {
      const img = el("img");
      img.alt = "";
      img.loading = grande ? "eager" : "lazy";
      img.decoding = "async";
      img.src = grande ? url.replace(/_SX300(?=\.jpg$)/, "_SX600") : url;
      img.addEventListener("error", vazio, { once: true });
      box.append(img);
    } else vazio();
    return box;
  }

  function criarCard(f, i) {
    const card = el("article", "card");
    card.style.setProperty("--i", i);

    const abrir = el("button", "card-abrir");
    abrir.type = "button";
    abrir.dataset.abrir = f.imdbID;
    const tipoTxt = TIPOS[f.Type] || "Título";
    abrir.setAttribute("aria-label", "Ver detalhes: " + f.Title + " (" + tipoTxt + ", " + f.Year + ")");

    const info = el("div", "card-info");
    const meta = el("p", "card-meta");
    const selo = el("span", "selo", tipoTxt);
    selo.dataset.tipo = f.Type;
    meta.append(selo, el("span", null, f.Year));
    info.append(el("h3", null, f.Title), meta);

    abrir.append(criarPoster(f.Poster, f.Title), info);
    card.append(abrir, criarBotaoSalvar(f));
    return card;
  }

  /* ---------- minha lista ---------- */
  function lerLista() {
    try {
      const l = JSON.parse(localStorage.getItem(CHAVE_LISTA));
      return Array.isArray(l) ? l.filter((f) => f && /^tt\d+$/.test(f.imdbID)) : [];
    } catch {
      return [];
    }
  }

  let lista = lerLista();

  function salvarLista() {
    try {
      localStorage.setItem(CHAVE_LISTA, JSON.stringify(lista));
    } catch {
      /* armazenamento cheio ou bloqueado: a lista segue só nesta visita */
    }
    atualizarContador();
  }

  const naLista = (id) => lista.some((f) => f.imdbID === id);

  function atualizarContador() {
    dom.contador.hidden = lista.length === 0;
    dom.contador.textContent = lista.length;
  }

  function criarBotaoSalvar(f) {
    const b = el("button", "salvar");
    b.type = "button";
    b.dataset.salvar = f.imdbID;
    b._filme = { imdbID: f.imdbID, Title: f.Title, Year: f.Year, Type: f.Type, Poster: f.Poster };
    b.append(icone(""));
    pintarSalvar(b, naLista(f.imdbID));
    return b;
  }

  function pintarSalvar(b, salvo) {
    const titulo = b._filme.Title;
    b.setAttribute("aria-pressed", String(salvo));
    const i = b.querySelector(".bi");
    if (b.classList.contains("btn-pri")) {
      i.className = "bi " + (salvo ? "bi-bookmark-check-fill" : "bi-bookmark-plus");
      b.querySelector("span").textContent = salvo ? "Na minha lista" : "Guardar na lista";
    } else {
      i.className = "bi " + (salvo ? "bi-bookmark-heart-fill" : "bi-bookmark-plus");
      b.setAttribute("aria-label", (salvo ? "Remover da minha lista: " : "Guardar na minha lista: ") + titulo);
      b.title = salvo ? "Remover da lista" : "Guardar na lista";
    }
  }

  function alternarLista(b) {
    const f = b._filme;
    const salvo = naLista(f.imdbID);
    if (salvo) lista = lista.filter((x) => x.imdbID !== f.imdbID);
    else lista.unshift(f);
    salvarLista();

    document.querySelectorAll('[data-salvar="' + f.imdbID + '"]').forEach((x) => {
      pintarSalvar(x, !salvo);
      if (!reduzirMovimento()) {
        x.classList.remove("pulo");
        void x.offsetWidth;
        x.classList.add("pulo");
      }
    });

    if (salvo) falar("ralph", "Tirei “" + f.Title + "” da sua lista.");
    else falar("teddy", "Guardei “" + f.Title + "” na sua lista!");

    // na própria lista, o cartaz removido sai da grade
    if (estado.exibindo === "lista" && salvo) {
      const foco = document.activeElement;
      mostrarLista();
      if (foco && !document.contains(foco)) dom.sala.focus({ preventScroll: true });
    }
  }

  function mostrarLista() {
    estado.exibindo = "lista";
    if (estado.controle) estado.controle.abort();
    dom.paginacao.hidden = true;

    if (!lista.length) {
      cabecalho("Minha lista", "Seus ingressos guardados");
      avisar(
        "bi-bookmark-heart",
        "Sua lista está vazia",
        "Toque no marcador de um cartaz para guardar o filme aqui. Ela fica salva neste navegador.",
        { rotulo: "Ver a programação", fazer: () => navegar(estado.ultimaBusca || { ver: "cartaz" }) }
      );
      return;
    }

    cabecalho("Minha lista", "Seus ingressos guardados", plural(lista.length, "título guardado", "títulos guardados"));
    dom.aviso.hidden = true;
    const frag = document.createDocumentFragment();
    lista.forEach((f, i) => frag.append(criarCard(f, i)));
    dom.grade.replaceChildren(frag);
  }

  /* ---------- detalhes ---------- */
  const GENEROS = {
    Action: "Ação", Adventure: "Aventura", Animation: "Animação", Biography: "Biografia", Comedy: "Comédia",
    Crime: "Crime", Documentary: "Documentário", Drama: "Drama", Family: "Família", Fantasy: "Fantasia",
    "Film-Noir": "Noir", "Game-Show": "Game show", History: "História", Horror: "Terror", Music: "Música",
    Musical: "Musical", Mystery: "Mistério", News: "Notícias", "Reality-TV": "Reality show", Romance: "Romance",
    "Sci-Fi": "Ficção científica", Short: "Curta", Sport: "Esporte", "Talk-Show": "Talk show",
    Thriller: "Suspense", War: "Guerra", Western: "Faroeste", Adult: "Adulto",
  };
  const MESES = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

  function dataBR(txt) {
    const m = /^(\d{1,2}) (\w{3}) (\d{4})$/.exec(txt || "");
    if (!m || MESES[m[2]] == null) return txt;
    return new Date(+m[3], MESES[m[2]], +m[1]).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  }

  function duracao(txt) {
    const min = parseInt(txt, 10);
    if (!min) return txt;
    if (min < 60) return min + " min";
    const h = Math.floor(min / 60);
    const r = min % 60;
    return h + "h" + (r ? " " + String(r).padStart(2, "0") + "min" : "");
  }

  function abrirDetalhes(id) {
    estado.detalheAtual = id;
    if (!dom.dialog.open) dom.dialog.showModal();

    const carregando = el("div", "det-carregando");
    carregando.append(icone("bi-film"), el("p", null, "Rebobinando a fita…"));
    dom.detCorpo.replaceChildren(carregando);
    dom.dialog.setAttribute("aria-busy", "true");

    const emCache = estado.cacheDetalhe.get(id);
    if (emCache) return montarDetalhes(emCache);

    fetch(API + "?" + new URLSearchParams({ apikey: CHAVE, i: id, plot: "full" }))
      .then((r) => r.json())
      .then((d) => {
        if (estado.detalheAtual !== id || !dom.dialog.open) return;
        if (d.Response === "True") {
          estado.cacheDetalhe.set(id, d);
          montarDetalhes(d);
        } else erroDetalhes(/limit/i.test(d.Error || "") ? "A OMDb atingiu o limite diário de consultas." : "Não encontramos esse título.");
      })
      .catch(() => {
        if (estado.detalheAtual === id && dom.dialog.open) erroDetalhes("Não consegui falar com a OMDb. Confira sua conexão.");
      });
  }

  function erroDetalhes(texto) {
    dom.dialog.removeAttribute("aria-busy");
    const box = el("div", "det-erro");
    box.append(icone("bi-exclamation-octagon"), el("p", null, texto));
    dom.detCorpo.replaceChildren(box);
  }

  function montarDetalhes(d) {
    dom.dialog.removeAttribute("aria-busy");

    const cartaz = el("div", "det-cartaz");
    cartaz.append(criarPoster(d.Poster, d.Title, true));

    const info = el("div", "det-info");
    const h2 = el("h2", null, d.Title);
    h2.id = "det-titulo";
    h2.tabIndex = -1;

    const meta = el("p", "det-meta");
    const addMeta = (ic, txt) => {
      if (!temValor(txt)) return;
      const s = el("span");
      s.append(icone(ic), document.createTextNode(txt));
      meta.append(s);
    };
    addMeta("bi-tag", TIPOS[d.Type] || d.Type);
    addMeta("bi-calendar3", d.Year);
    addMeta("bi-clock", temValor(d.Runtime) ? duracao(d.Runtime) : "");
    addMeta("bi-person-badge", temValor(d.Rated) ? "Classificação " + d.Rated : "");
    if (temValor(d.totalSeasons)) addMeta("bi-collection-play", plural(+d.totalSeasons, "temporada", "temporadas"));

    info.append(h2, meta);

    if (temValor(d.Genre)) {
      const ul = el("ul", "generos");
      ul.setAttribute("aria-label", "Gêneros");
      d.Genre.split(", ").forEach((g) => ul.append(el("li", null, GENEROS[g] || g)));
      info.append(ul);
    }

    const notas = (d.Ratings || [])
      .map((n) => {
        if (/Internet Movie/.test(n.Source)) return { cls: "imdb", valor: n.Value.replace("/10", ""), rotulo: "IMDb" + (temValor(d.imdbVotes) ? " · " + d.imdbVotes.replace(/,/g, ".") + " votos" : "") };
        if (/Rotten/.test(n.Source)) return { cls: "rt", valor: n.Value, rotulo: "Rotten Tomatoes" };
        if (/Metacritic/.test(n.Source)) return { cls: "mc", valor: n.Value.replace("/100", ""), rotulo: "Metacritic" };
        return null;
      })
      .filter(Boolean);
    if (notas.length) {
      const ul = el("ul", "notas");
      ul.setAttribute("aria-label", "Notas da crítica");
      notas.forEach((n) => {
        const li = el("li", n.cls);
        li.append(el("strong", null, n.valor), el("small", null, n.rotulo));
        ul.append(li);
      });
      info.append(ul);
    }

    if (temValor(d.Plot)) {
      info.append(el("h3", null, "Sinopse"), el("p", "sinopse", d.Plot), el("p", "idioma-nota", "Texto original da OMDb, em inglês."));
    }

    const ficha = el("dl", "ficha");
    [
      ["Lançamento", temValor(d.Released) ? dataBR(d.Released) : ""],
      ["Direção", d.Director],
      ["Roteiro", d.Writer],
      ["Elenco", d.Actors],
      ["País", d.Country],
      ["Idioma", d.Language],
      ["Prêmios", d.Awards],
      ["Bilheteria", d.BoxOffice],
    ].forEach(([rotulo, valor]) => {
      if (!temValor(valor)) return;
      ficha.append(el("dt", null, rotulo), el("dd", null, valor));
    });
    if (ficha.children.length) info.append(ficha);

    const acoes = el("div", "det-acoes");
    const salvar = el("button", "btn-pri");
    salvar.type = "button";
    salvar.dataset.salvar = d.imdbID;
    salvar._filme = { imdbID: d.imdbID, Title: d.Title, Year: d.Year, Type: d.Type, Poster: d.Poster };
    salvar.append(icone(""), el("span"));
    pintarSalvar(salvar, naLista(d.imdbID));

    const imdb = el("a", "btn-sec");
    imdb.href = "https://www.imdb.com/title/" + encodeURIComponent(d.imdbID) + "/";
    imdb.target = "_blank";
    imdb.rel = "noopener";
    imdb.append(icone("bi-box-arrow-up-right"), el("span", null, "Ver no IMDb"));
    acoes.append(salvar, imdb);
    info.append(acoes);

    dom.detCorpo.replaceChildren(cartaz, info);
    dom.dialog.scrollTop = 0;
  }

  function pedirFechamento() {
    dom.dialog.close();
  }

  dom.dialog.addEventListener("close", () => {
    estado.detalheAtual = null;
    if (estado.fechandoPorURL) {
      estado.fechandoPorURL = false;
      return;
    }
    // fechado pelo usuário: tira o ?f= da URL
    if (lerURL().f) {
      if (estado.modalEmpilhado) history.back();
      else history.replaceState(null, "", montarURL({ ...lerURL(), f: "" }));
    }
    estado.modalEmpilhado = false;
  });

  dom.fechar.addEventListener("click", pedirFechamento);

  // clique no fundo escuro fecha
  dom.dialog.addEventListener("click", (e) => {
    if (e.target !== dom.dialog) return;
    const r = dom.dialog.getBoundingClientRect();
    const fora = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (fora) pedirFechamento();
  });

  /* ---------- mascotes ---------- */
  let timerFala = 0;
  let plateiaVisivel = true;
  const modoFala = () => dom.fala.classList.toggle("flutuante", !plateiaVisivel || window.innerWidth <= 720);
  // se a página rolar com o balão aberto, ele troca de modo
  new IntersectionObserver(
    ([e]) => {
      plateiaVisivel = e.isIntersecting;
      if (!dom.fala.hidden) modoFala();
    },
    { threshold: 0.6 }
  ).observe($(".plateia"));

  function falar(quem, texto, ms) {
    clearTimeout(timerFala);
    modoFala();
    dom.ralph.classList.toggle("falando", quem === "ralph");
    dom.teddy.classList.toggle("falando", quem === "teddy");
    dom.fala.hidden = true;
    dom.fala.dataset.quem = quem;
    dom.fala.dataset.nome = quem === "ralph" ? "Ralph" : "Teddy";
    dom.fala.textContent = texto;
    requestAnimationFrame(() => (dom.fala.hidden = false));
    timerFala = setTimeout(() => {
      dom.fala.hidden = true;
      dom.ralph.classList.remove("falando");
      dom.teddy.classList.remove("falando");
    }, ms || 4800);
  }

  /* ---------- luzes (tema) ---------- */
  function pintarLuzes() {
    const escuro = dom.html.getAttribute("data-theme") === "dark";
    dom.luzes.setAttribute("aria-pressed", String(escuro));
    dom.luzesTexto.textContent = escuro ? "Acender as luzes" : "Apagar as luzes";
    dom.luzes.querySelector(".bi").className = "bi " + (escuro ? "bi-lightbulb" : "bi-lightbulb-fill");
    document.querySelector('meta[name="theme-color"]').content = escuro ? "#1a0609" : "#7a1420";
  }

  dom.luzes.addEventListener("click", () => {
    const escuro = dom.html.getAttribute("data-theme") !== "dark";
    dom.html.setAttribute("data-theme", escuro ? "dark" : "light");
    try {
      localStorage.setItem("tema", escuro ? "dark" : "light");
    } catch {
      /* sem armazenamento: o tema vale só nesta visita */
    }
    pintarLuzes();
    if (escuro) falar("teddy", "Shhh… luzes apagadas, a sessão vai começar!");
    else falar("ralph", "Luzes acesas! Intervalo para a pipoca.");
  });

  /* ---------- eventos ---------- */
  dom.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = dom.q.value.trim();
    const ano = dom.ano.value.trim();
    if (q.length < 2) {
      falar("ralph", "Digite pelo menos 2 letras do título pra eu farejar.");
      dom.q.focus();
      return;
    }
    const anoMax = new Date().getFullYear() + 5;
    if (ano && (!/^\d{4}$/.test(ano) || +ano < 1888 || +ano > anoMax)) {
      falar("ralph", "Esse ano não existe no cinema! Use um ano entre 1888 e " + anoMax + ".");
      dom.ano.focus();
      return;
    }
    navegar({ ver: "cartaz", q, tipo: dom.tipo.value, ano, p: 1 });
    rolarParaSala();
  });

  dom.sugestoes.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-q]");
    if (!b) return;
    navegar({ ver: "cartaz", q: b.dataset.q, tipo: "", ano: "", p: 1 });
    rolarParaSala();
  });

  dom.anterior.addEventListener("click", () => mudarPagina(-1));
  dom.proxima.addEventListener("click", () => mudarPagina(1));

  function mudarPagina(delta) {
    const r = lerURL();
    const p = Math.min(estado.paginas, Math.max(1, r.p + delta));
    if (p === r.p) return;
    navegar({ ...r, p, f: "" });
    rolarParaSala();
  }

  dom.grade.addEventListener("click", (e) => {
    const salvar = e.target.closest("[data-salvar]");
    if (salvar) return alternarLista(salvar);
    const abrir = e.target.closest("[data-abrir]");
    if (abrir) {
      estado.modalEmpilhado = true;
      navegar({ ...lerURL(), f: abrir.dataset.abrir });
    }
  });

  dom.detCorpo.addEventListener("click", (e) => {
    const salvar = e.target.closest("[data-salvar]");
    if (salvar) alternarLista(salvar);
  });

  dom.avisoAcao.addEventListener("click", () => estado.acaoAviso && estado.acaoAviso());

  document.querySelectorAll(".salas a").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      if (a.dataset.ver === "lista") navegar({ ver: "lista" });
      else navegar(estado.ultimaBusca || { ver: "cartaz" });
      rolarParaSala();
    })
  );

  // atalho: "/" leva à busca
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    const alvo = e.target;
    if (alvo.matches("input, select, textarea") || dom.dialog.open) return;
    e.preventDefault();
    focarBusca();
  });

  window.addEventListener("popstate", () => {
    estado.modalEmpilhado = false;
    aplicar();
  });

  // outra aba mexeu na lista
  window.addEventListener("storage", (e) => {
    if (e.key !== CHAVE_LISTA) return;
    lista = lerLista();
    atualizarContador();
    document.querySelectorAll("[data-salvar]").forEach((b) => pintarSalvar(b, naLista(b.dataset.salvar)));
    if (estado.exibindo === "lista") mostrarLista();
  });

  /* ---------- abertura ---------- */
  document.getElementById("ano-rodape").textContent = new Date().getFullYear();
  dom.ano.max = new Date().getFullYear() + 5;
  pintarLuzes();
  atualizarContador();
  aplicar();

  if (!lerURL().q && lerURL().ver !== "lista") {
    setTimeout(() => falar("ralph", "Bem-vindo ao cine! Digite um título ou escolha uma sessão canina."), 1300);
  }
})();
