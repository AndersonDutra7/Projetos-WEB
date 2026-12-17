/* =========================================================
   O Latido · o blog do Ralph & Teddy
   CRUD com a JSONPlaceholder. Como a API apenas simula as
   escritas, o que o leitor cria, edita ou exclui fica numa
   camada local (localStorage) aplicada por cima dos dados.
   Rotas: #/  #/?q=&autor=  #/post/:id  #/escrever  #/editar/:id
   ========================================================= */
(function () {
  "use strict";

  const API = "https://jsonplaceholder.typicode.com";
  const POR_PAGINA = 10;
  const K = {
    locais: "blog:locais",
    edicoes: "blog:edicoes",
    excluidos: "blog:excluidos",
    cartas: "blog:cartas",
    semeado: "blog:semeado",
  };

  const CAES = {
    ralph: { id: "ralph", name: "Ralph", cargo: "editor-chefe", img: "img/ralph.webp" },
    teddy: { id: "teddy", name: "Teddy", cargo: "repórter investigativo", img: "img/teddy.webp" },
  };
  const CORES = ["#5b6b8c", "#8c5b6b", "#4f7a5a", "#8a6a3b", "#6b5b8c", "#3b7a8a", "#8c4f3b", "#5a5a5a", "#7a6a2f", "#3f5f9a"];

  const $ = (s) => document.querySelector(s);

  /* ---------- armazenamento ---------- */
  function ler(chave, padrao) {
    try {
      const v = JSON.parse(localStorage.getItem(chave));
      return v ?? padrao;
    } catch {
      return padrao;
    }
  }

  function gravar(chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      /* armazenamento indisponível: vale só nesta visita */
    }
  }

  let locais, edicoes, excluidos, cartas;

  function carregarLocal() {
    if (!localStorage.getItem(K.semeado)) semear();
    locais = ler(K.locais, []).filter((p) => p && p.id && p.title != null);
    edicoes = ler(K.edicoes, {});
    excluidos = new Set(ler(K.excluidos, []));
    cartas = ler(K.cartas, {});
  }

  function salvarLocal() {
    gravar(K.locais, locais);
    gravar(K.edicoes, edicoes);
    gravar(K.excluidos, [...excluidos]);
    gravar(K.cartas, cartas);
  }

  // as duas primeiras matérias da casa, em português
  function semear() {
    const agora = Date.now();
    gravar(K.locais, [
      {
        id: "l-boas-vindas",
        userId: "ralph",
        criado: agora - 2 * 3600e3,
        title: "Bem-vindos à primeira edição d'O Latido",
        body:
          "Aqui quem escreve é o Ralph, editor-chefe desta redação. O Teddy e eu montamos este blog para mostrar como um site conversa com uma API.\n\nAs outras matérias da capa chegam da JSONPlaceholder, uma API de testes muito usada por quem está aprendendo. Por isso elas estão em latim de mentirinha, o famoso lorem ipsum.\n\nExperimente: escreva uma notícia, edite, exclua e mande cartas. Depois abra os Bastidores, lá em cima, para ver cada requisição que o navegador fez.",
      },
      {
        id: "l-investigacao",
        userId: "teddy",
        criado: agora - 3600e3,
        title: "Investigação: para onde vão os posts que a API não guarda?",
        body:
          "Farejei o caso de perto. Quando você publica, o navegador envia um POST para a JSONPlaceholder, e ela responde com sucesso e um id novinho, o 101. Mas é tudo encenação: a API não grava nada.\n\nPara a sua notícia não sumir, a redação guarda uma cópia no localStorage do seu navegador. O mesmo vale para edições (PATCH) e exclusões (DELETE).\n\nConclusão do repórter: a API ensina o caminho, e o navegador segura a memória. Caso encerrado.",
      },
    ]);
    localStorage.setItem(K.semeado, "1");
  }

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

  const capitalizar = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const normalizar = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
  const palavras = (s) => (String(s || "").trim().match(/\S+/g) || []).length;
  const leitura = (s) => Math.max(1, Math.round(palavras(s) / 200));
  const ehLocal = (id) => String(id).startsWith("l-");
  const plural = (n, um, varios) => n.toLocaleString("pt-BR") + " " + (n === 1 ? um : varios);
  const dataLonga = (t) => new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

  function comEdicao(post) {
    const e = edicoes[post.id];
    return e ? { ...post, title: e.title, body: e.body, editado: e.editado } : post;
  }

  function reduzirMovimento() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* ---------- autores ---------- */
  const usuarios = new Map();
  let usuariosPromessa = null;

  function carregarUsuarios() {
    if (!usuariosPromessa) {
      usuariosPromessa = api("GET", "/users", null, "Busca os 10 colunistas da API para mostrar quem assina cada matéria.")
        .then((r) => {
          if (r.ok && Array.isArray(r.dados)) r.dados.forEach((u) => usuarios.set(u.id, u));
          montarColunistas();
        })
        .catch(() => {
          usuariosPromessa = null; // tenta de novo na próxima navegação
          montarColunistas();
        });
    }
    return usuariosPromessa;
  }

  function autorDe(post) {
    if (CAES[post.userId]) return CAES[post.userId];
    const u = usuarios.get(post.userId);
    return u ? { id: u.id, name: u.name, cargo: "@" + u.username } : { id: post.userId, name: "Colunista nº " + post.userId, cargo: "" };
  }

  function avatar(autor) {
    const a = el("span", "avatar");
    a.setAttribute("aria-hidden", "true");
    if (autor.img) {
      const img = el("img");
      img.src = autor.img;
      img.alt = "";
      a.append(img);
    } else {
      a.style.setProperty("--cor", CORES[(Number(autor.id) || 0) % CORES.length]);
      a.textContent = autor.name
        .split(/\s+/)
        .filter((p) => /^[A-Za-zÀ-ú]/.test(p))
        .slice(0, 2)
        .map((p) => p[0])
        .join("");
    }
    return a;
  }

  function assinatura(autor) {
    const s = el("span", "assinatura");
    s.append(avatar(autor), document.createTextNode(autor.name));
    return s;
  }

  /* ---------- API + Bastidores ---------- */
  const dom = {
    noticias: $("#noticias"),
    capaInfo: $("#capa-info"),
    capaTitulo: $("#capa-titulo"),
    capaAviso: $("#capa-aviso"),
    mais: $("#carregar-mais"),
    busca: $("#busca"),
    colunista: $("#colunista"),
    filtros: $("#filtros"),
    colunistas: $("#colunistas"),
    telas: { capa: $("#tela-capa"), post: $("#tela-post"), redacao: $("#tela-redacao") },
    materia: $("#materia"),
    cartas: $("#cartas"),
    listaCartas: $("#lista-cartas"),
    formCarta: $("#form-carta"),
    vizinhos: $("#vizinhos"),
    formRedacao: $("#form-redacao"),
    bastidores: $("#bastidores"),
    requisicoes: $("#requisicoes"),
    contadorReq: $("#contador-req"),
    abrirBastidores: $("#abrir-bastidores"),
    recados: $("#recados"),
    confirmar: $("#confirmar"),
  };

  let totalReq = 0;

  function resumoJSON(dados) {
    if (dados == null) return "(sem corpo)";
    let v = dados;
    if (Array.isArray(dados) && dados.length > 2) v = [...dados.slice(0, 2), "… mais " + (dados.length - 2) + " itens"];
    const txt = JSON.stringify(v, null, 2);
    return txt.length > 2500 ? txt.slice(0, 2500) + "\n…" : txt;
  }

  function registrar({ metodo, url, status, ms, envio, resposta, explica }) {
    totalReq++;
    dom.contadorReq.hidden = false;
    dom.contadorReq.textContent = totalReq > 99 ? "99+" : totalReq;

    const li = el("li", "req");
    const det = el("details");
    const sum = el("summary");
    const m = el("span", "metodo", metodo);
    m.dataset.m = metodo;
    const st = el("span", "req-status", status === "local" ? "navegador" : status + (ms != null ? " · " + ms + "ms" : ""));
    if (typeof status === "number" && status >= 400) st.classList.add("erro");
    if (status === "falhou") st.classList.add("erro");
    sum.append(m, el("span", "req-url", url), st);
    det.append(sum);
    if (explica) det.append(el("p", "req-explica", explica));
    if (envio) det.append(el("p", "req-explica", "Enviado:"), el("pre", null, resumoJSON(envio)));
    if (resposta !== undefined) det.append(el("p", "req-explica", "Resposta:"), el("pre", null, resumoJSON(resposta)));
    li.append(det);
    dom.requisicoes.prepend(li);
    while (dom.requisicoes.children.length > 60) dom.requisicoes.lastElementChild.remove();
  }

  async function api(metodo, caminho, envio, explica) {
    const t0 = performance.now();
    const opcoes = { method: metodo };
    if (envio) {
      opcoes.headers = { "Content-Type": "application/json; charset=UTF-8" };
      opcoes.body = JSON.stringify(envio);
    }
    try {
      const resp = await fetch(API + caminho, opcoes);
      const dados = await resp.json().catch(() => null);
      registrar({ metodo, url: caminho, status: resp.status, ms: Math.round(performance.now() - t0), envio, resposta: dados, explica });
      return { ok: resp.ok, status: resp.status, dados, total: parseInt(resp.headers.get("x-total-count"), 10) };
    } catch (erro) {
      registrar({ metodo, url: caminho, status: "falhou", envio, explica: "Sem resposta: verifique a conexão." });
      throw erro;
    }
  }

  function registrarLocal(metodo, caminho, explica, envio) {
    registrar({ metodo: "LOCAL", url: metodo + " " + caminho, status: "local", envio, explica });
  }

  function abrirBastidores() {
    dom.bastidores.hidden = false;
    dom.abrirBastidores.setAttribute("aria-expanded", "true");
    $("#fechar-bastidores").focus();
  }

  function fecharBastidores() {
    if (dom.bastidores.hidden) return;
    dom.bastidores.hidden = true;
    dom.abrirBastidores.setAttribute("aria-expanded", "false");
    dom.abrirBastidores.focus();
  }

  /* ---------- recados dos mascotes ---------- */
  function recado(quem, texto, acao) {
    const cao = CAES[quem] || CAES.ralph;
    const r = el("div", "recado");
    r.setAttribute("role", "status");
    const img = el("img");
    img.src = cao.img;
    img.alt = "";
    const p = el("p");
    p.append(el("strong", null, cao.name), document.createTextNode(texto));
    r.append(img, p);
    if (acao) {
      const b = el("button", "link", acao.rotulo);
      b.type = "button";
      b.addEventListener("click", () => {
        acao.fazer();
        sair();
      });
      r.append(b);
    }
    dom.recados.append(r);
    while (dom.recados.children.length > 3) dom.recados.firstElementChild.remove();
    const sair = () => {
      r.classList.add("saindo");
      setTimeout(() => r.remove(), 260);
    };
    setTimeout(sair, acao ? 8000 : 5000);
  }

  function confirmar(texto) {
    $("#confirmar-texto").textContent = texto;
    dom.confirmar.returnValue = "";
    dom.confirmar.showModal();
    return new Promise((ok) => dom.confirmar.addEventListener("close", () => ok(dom.confirmar.returnValue === "sim"), { once: true }));
  }

  /* ---------- rotas ---------- */
  function lerRota() {
    const h = location.hash || "#/";
    let m;
    if ((m = /^#\/post\/([\w-]+)$/.exec(h))) return { tela: "post", id: m[1] };
    if (h === "#/escrever") return { tela: "redacao" };
    if ((m = /^#\/editar\/([\w-]+)$/.exec(h))) return { tela: "redacao", id: m[1] };
    const q = new URLSearchParams(h.split("?")[1] || "");
    const autor = q.get("autor") || "";
    return {
      tela: "capa",
      q: (q.get("q") || "").trim().slice(0, 60),
      autor: CAES[autor] || /^\d{1,2}$/.test(autor) ? autor : "",
    };
  }

  function linkCapa(q, autor) {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (autor) p.set("autor", autor);
    const s = p.toString();
    return "#/" + (s ? "?" + s : "");
  }

  let telaAtual = null;

  function navegar() {
    const r = lerRota();
    const mudouTela = telaAtual !== r.tela;
    telaAtual = r.tela;

    Object.entries(dom.telas).forEach(([nome, t]) => (t.hidden = nome !== r.tela));
    document.querySelectorAll(".menu a").forEach((a) => {
      const ativo = a.dataset.rota === "capa" ? r.tela !== "redacao" : r.tela === "redacao" && !r.id;
      if (ativo) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    if (r.tela === "capa") {
      dom.busca.value = r.q;
      dom.colunista.value = r.autor;
      carregarCapa(r);
    } else {
      dom.busca.value = "";
      dom.colunista.value = "";
    }
    if (r.tela === "post") abrirPost(r.id);
    else if (r.tela === "redacao") abrirRedacao(r.id);

    if (r.tela !== "capa" || mudouTela) {
      const alvo = r.tela === "capa" ? 0 : $("#conteudo").getBoundingClientRect().top + scrollY - 70;
      window.scrollTo({ top: Math.max(0, alvo), behavior: "auto" });
    }
  }

  /* ---------- capa ---------- */
  const capa = { chave: null, pagina: 0, itens: [], totalApi: 0, locaisFiltrados: 0, fim: true, filtro: null };
  let geracao = 0; // descarta respostas de navegações antigas

  function esqueleto() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 6; i++) {
      const s = el("div", "noticia esqueleto" + (i === 0 ? " manchete" : ""));
      s.setAttribute("aria-hidden", "true");
      s.append(el("div", "linha titulo"), el("div", "linha"), el("div", "linha"), el("div", "linha curta"));
      frag.append(s);
    }
    dom.noticias.replaceChildren(frag);
  }

  async function carregarCapa(r, maisUma) {
    const chave = r.q + "|" + r.autor;
    const minha = ++geracao;

    if (!maisUma) {
      capa.chave = chave;
      capa.pagina = 0;
      capa.itens = [];
      capa.filtro = r;
      dom.capaAviso.hidden = true;
      dom.mais.hidden = true;
      esqueleto();
      dom.noticias.setAttribute("aria-busy", "true");
      const autor = r.autor ? (CAES[r.autor] || usuarios.get(+r.autor) || { name: "colunista nº " + r.autor }) : null;
      dom.capaTitulo.textContent = r.q ? "Busca: “" + r.q + "”" : autor ? "Coluna de " + autor.name : "Últimas notícias";
      dom.capaInfo.textContent = "Rodando a rotativa…";
      document.title = (r.q ? "“" + r.q + "” · " : "") + "O Latido · o blog do Ralph & Teddy";
    }

    capa.pagina++;
    const pagina = capa.pagina;

    // matérias da casa (só na primeira página)
    let daCasa = [];
    if (pagina === 1) {
      const nq = normalizar(r.q);
      daCasa = locais
        .filter((p) => (!r.autor || p.userId === r.autor) && (!nq || normalizar(p.title + " " + p.body).includes(nq)))
        .sort((a, b) => b.criado - a.criado);
      capa.locaisFiltrados = daCasa.length;
    }

    let daApi = [];
    try {
      await carregarUsuarios();
      if (!maisUma && /^\d+$/.test(r.autor) && usuarios.has(+r.autor) && minha === geracao) {
        dom.capaTitulo.textContent = "Coluna de " + usuarios.get(+r.autor).name;
      }
      if (CAES[r.autor]) {
        capa.totalApi = 0;
      } else {
        const p = new URLSearchParams({ _page: pagina, _limit: POR_PAGINA });
        if (r.autor) p.set("userId", r.autor);
        if (r.q) p.set("q", r.q);
        const resp = await api("GET", "/posts?" + p, null, "Pede a página " + pagina + " das matérias (" + POR_PAGINA + " por vez). O total vem no cabeçalho X-Total-Count.");
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        capa.totalApi = resp.total || 0;
        daApi = resp.dados.filter((p) => !excluidos.has(p.id)).map(comEdicao);
      }
    } catch {
      if (minha !== geracao) return;
      capa.pagina--;
      dom.noticias.removeAttribute("aria-busy");
      if (!capa.itens.length && !daCasa.length) {
        dom.noticias.replaceChildren();
        avisoCapa("bi-wifi-off", "A rotativa parou", "Não consegui falar com a JSONPlaceholder. Confira a conexão e tente de novo.", {
          rotulo: "Tentar de novo",
          fazer: () => carregarCapa(lerRota()),
        });
        return;
      }
      recado("teddy", "A API não respondeu. Tente carregar mais daqui a pouco.");
    }
    if (minha !== geracao) return;

    capa.itens.push(...daCasa, ...daApi);
    capa.fim = Boolean(CAES[r.autor]) || pagina * POR_PAGINA >= capa.totalApi;
    dom.noticias.removeAttribute("aria-busy");
    desenharCapa(maisUma ? capa.itens.length - daApi.length : 0);
  }

  function totalCapa() {
    const semFiltro = !capa.filtro.q && !capa.filtro.autor;
    const excl = semFiltro ? [...excluidos].filter((id) => !ehLocal(id)).length : 0;
    return capa.locaisFiltrados + Math.max(0, capa.totalApi - excl);
  }

  function desenharCapa(aPartirDe) {
    const r = capa.filtro;
    if (!capa.itens.length) {
      dom.noticias.replaceChildren();
      dom.mais.hidden = true;
      dom.capaInfo.textContent = "";
      avisoCapa(
        "bi-search",
        "Nenhuma notícia por aqui",
        r.q ? "Não achamos nada com “" + r.q + "”. As matérias da API estão em latim: tente palavras como “dolor” ou “quia”." : "Esta coluna está vazia. Que tal escrever a primeira notícia?",
        r.q || r.autor ? { rotulo: "Ver todas as notícias", fazer: () => (location.hash = "#/") } : { rotulo: "Escrever notícia", fazer: () => (location.hash = "#/escrever") }
      );
      return;
    }
    dom.capaAviso.hidden = true;

    const temManchete = !r.q && !r.autor;
    const frag = document.createDocumentFragment();
    const inicio = aPartirDe || 0;
    capa.itens.slice(inicio).forEach((p, i) => frag.append(criarNoticia(p, inicio + i === 0 && temManchete, i)));
    if (inicio) dom.noticias.append(frag);
    else dom.noticias.replaceChildren(frag);

    const total = totalCapa();
    dom.capaInfo.textContent = "Mostrando " + capa.itens.length + " de " + plural(total, "notícia", "notícias");
    dom.mais.hidden = capa.fim;
  }

  function avisoCapa(ic, titulo, texto, acao) {
    const a = dom.capaAviso;
    a.replaceChildren(icone(ic), el("h3", null, titulo), el("p", null, texto));
    if (acao) {
      const b = el("button", "btn-papel", acao.rotulo);
      b.type = "button";
      b.addEventListener("click", acao.fazer);
      a.append(b);
    }
    a.hidden = false;
  }

  function criarNoticia(p, manchete, i) {
    const autor = autorDe(p);
    const art = el("article", "noticia" + (manchete ? " manchete" : "") + (ehLocal(p.id) ? " tem-carimbo" : ""));
    art.dataset.id = p.id;
    art.style.setProperty("--i", i);

    const titulo = capitalizar(p.title);
    const h3 = el("h3");
    const a = el("a", null, titulo);
    a.href = "#/post/" + p.id;
    h3.append(a);

    const rodape = el("footer", "noticia-rodape");
    rodape.append(assinatura(autor), el("span", null, leitura(p.body) + " min de leitura"));
    const acoes = el("div", "acoes");
    const editar = el("a", "btn-icone");
    editar.href = "#/editar/" + p.id;
    editar.setAttribute("aria-label", "Editar: " + titulo);
    editar.title = "Editar";
    editar.append(icone("bi-pencil"));
    const excluir = el("button", "btn-icone perigo");
    excluir.type = "button";
    excluir.dataset.excluir = p.id;
    excluir.setAttribute("aria-label", "Excluir: " + titulo);
    excluir.title = "Excluir";
    excluir.append(icone("bi-trash3"));
    acoes.append(editar, excluir);
    rodape.append(acoes);

    art.append(el("p", "chapeu", ehLocal(p.id) ? "Da redação" : "Correspondência nº " + p.id), h3, el("p", "resumo", capitalizar(p.body.replace(/\s*\n\s*/g, " "))), rodape);
    if (ehLocal(p.id)) art.append(el("span", "carimbo", "Exclusivo"));
    return art;
  }

  /* ---------- excluir (com desfazer) ---------- */
  function acharPost(id) {
    return capa.itens.find((p) => String(p.id) === String(id)) || locais.find((p) => p.id === id) || materiaAtual;
  }

  async function excluir(id) {
    const post = acharPost(id);
    const titulo = post ? capitalizar(post.title) : "esta notícia";
    if (!(await confirmar("“" + titulo + "” vai sair da capa. Você pode desfazer logo em seguida."))) return;

    let desfazer;
    if (ehLocal(id)) {
      const pos = locais.findIndex((p) => p.id === id);
      if (pos < 0) return;
      const [removido] = locais.splice(pos, 1);
      registrarLocal("DELETE", "/posts/" + id, "Este post só existe no navegador (a API nunca o guardou), então a exclusão é feita aqui mesmo, sem requisição.");
      desfazer = () => {
        locais.splice(pos, 0, removido);
        salvarLocal();
      };
    } else {
      try {
        const r = await api("DELETE", "/posts/" + id, null, "A API responde 200 como se tivesse apagado. A redação anota o id como excluído no navegador.");
        if (!r.ok) throw new Error();
      } catch {
        recado("ralph", "Não consegui falar com a API, então a notícia continua no ar.");
        return;
      }
      excluidos.add(Number(id));
      desfazer = () => {
        excluidos.delete(Number(id));
        salvarLocal();
      };
    }
    salvarLocal();

    const naCapa = lerRota().tela === "capa";
    const desfazerTudo = () => {
      desfazer();
      registrarLocal("UNDO", "/posts/" + id, "Exclusão desfeita: a notícia voltou para a camada local.");
      if (lerRota().tela === "capa") carregarCapa(lerRota());
      else location.hash = "#/post/" + id;
      recado("teddy", "Prontinho, a notícia voltou para a capa.");
    };

    if (naCapa) {
      capa.itens = capa.itens.filter((p) => String(p.id) !== String(id));
      if (ehLocal(id)) capa.locaisFiltrados--;
      const card = dom.noticias.querySelector('[data-id="' + id + '"]');
      const eraManchete = card && card.classList.contains("manchete");
      if (eraManchete || !card) desenharCapa(0);
      else {
        card.remove();
        dom.capaInfo.textContent = "Mostrando " + capa.itens.length + " de " + plural(totalCapa(), "notícia", "notícias");
        if (!capa.itens.length) desenharCapa(0);
      }
    } else location.hash = "#/";

    recado("ralph", "Notícia tirada de circulação.", { rotulo: "Desfazer", fazer: desfazerTudo });
  }

  /* ---------- matéria ---------- */
  let materiaAtual = null;

  async function abrirPost(id) {
    const minha = ++geracao;
    materiaAtual = null;
    dom.cartas.hidden = true;
    dom.vizinhos.replaceChildren();
    const carregando = el("p", "aviso");
    carregando.append(icone("bi-hourglass-split"), el("h3", null, "Buscando a matéria…"));
    dom.materia.replaceChildren(carregando);

    let post = null;
    let comentarios = [];
    try {
      await carregarUsuarios();
      if (ehLocal(id)) post = locais.find((p) => p.id === id) || null;
      else if (/^\d+$/.test(id) && !excluidos.has(Number(id))) {
        const [rp, rc] = await Promise.all([
          api("GET", "/posts/" + id, null, "Busca uma matéria pelo id."),
          api("GET", "/posts/" + id + "/comments", null, "Busca as cartas do leitor (comentários) desta matéria."),
        ]);
        if (rp.ok) post = comEdicao(rp.dados);
        if (rc.ok) comentarios = rc.dados;
      }
    } catch {
      if (minha !== geracao) return;
      return materiaErro("A rotativa parou", "Não consegui falar com a JSONPlaceholder. Confira a conexão e tente de novo.");
    }
    if (minha !== geracao) return;
    if (!post) return materiaErro("Matéria fora de circulação", "Esta notícia não existe ou foi excluída.");

    materiaAtual = post;
    const autor = autorDe(post);
    const titulo = capitalizar(post.title);
    document.title = titulo + " · O Latido";

    const voltar = el("a", "voltar");
    voltar.href = "#/";
    voltar.append(icone("bi-arrow-left"), document.createTextNode("Voltar à capa"));

    const h1 = el("h1", null, titulo);
    h1.tabIndex = -1;

    const meta = el("div", "materia-meta");
    meta.append(assinatura(autor), el("span", null, leitura(post.body) + " min de leitura"));
    if (post.criado) meta.append(el("span", null, "Publicada em " + dataLonga(post.criado)));
    if (post.editado) meta.append(el("span", null, "Editada em " + dataLonga(post.editado)));
    const acoes = el("div", "acoes");
    const editar = el("a", "btn-papel");
    editar.href = "#/editar/" + post.id;
    editar.append(icone("bi-pencil"), document.createTextNode("Editar"));
    const excluirBtn = el("button", "btn-papel");
    excluirBtn.type = "button";
    excluirBtn.dataset.excluir = post.id;
    excluirBtn.append(icone("bi-trash3"), document.createTextNode("Excluir"));
    acoes.append(editar, excluirBtn);
    meta.append(acoes);

    const corpo = el("div", "materia-corpo", capitalizar(ehLocal(post.id) ? post.body : post.body.replace(/\s*\n\s*/g, " ")));
    dom.materia.replaceChildren(voltar, el("p", "chapeu", ehLocal(post.id) ? "Da redação · " + autor.cargo : "Correspondência nº " + post.id), h1, meta, corpo);
    if (!ehLocal(post.id)) {
      dom.materia.append(
        el("p", "materia-nota", "Texto de exemplo (lorem ipsum) fornecido pela JSONPlaceholder, a API de testes que abastece esta redação." + (post.editado ? " A versão que você está lendo foi editada neste navegador." : ""))
      );
    }
    h1.focus({ preventScroll: true });

    // cartas do leitor
    const daCasa = cartas[post.id] || [];
    dom.listaCartas.replaceChildren(...comentarios.map((c) => criarCarta(capitalizar(c.name), c.email.toLowerCase(), capitalizar(c.body))), ...daCasa.map((c) => criarCarta(c.name, "carta enviada daqui · " + dataLonga(c.criado), c.body, true)));
    $("#cartas-titulo").textContent = "Cartas do leitor (" + (comentarios.length + daCasa.length) + ")";
    dom.formCarta.reset();
    $("#carta-erro").textContent = "";
    dom.cartas.hidden = false;

    // matérias vizinhas
    if (!ehLocal(post.id)) {
      const n = Number(post.id);
      const anterior = acharVizinho(n, -1);
      const proxima = acharVizinho(n, 1);
      if (anterior) dom.vizinhos.append(linkVizinho(anterior, "← Matéria anterior", ""));
      if (proxima) dom.vizinhos.append(linkVizinho(proxima, "Próxima matéria →", "prox"));
    }
  }

  function acharVizinho(n, passo) {
    for (let i = n + passo; i >= 1 && i <= 100; i += passo) if (!excluidos.has(i)) return i;
    return null;
  }

  function linkVizinho(id, rotulo, classe) {
    const a = el("a", classe);
    a.href = "#/post/" + id;
    a.append(el("small", null, rotulo), el("strong", null, "Correspondência nº " + id));
    return a;
  }

  function materiaErro(titulo, texto) {
    document.title = titulo + " · O Latido";
    const voltar = el("a", "voltar");
    voltar.href = "#/";
    voltar.append(icone("bi-arrow-left"), document.createTextNode("Voltar à capa"));
    const aviso = el("div", "aviso");
    aviso.append(icone("bi-newspaper"), el("h3", null, titulo), el("p", null, texto));
    dom.materia.replaceChildren(voltar, aviso);
  }

  function criarCarta(nome, sub, texto, nova) {
    const li = el("li", "carta" + (nova ? " nova" : ""));
    const topo = el("div", "carta-topo");
    topo.append(el("strong", null, nome), el("small", null, sub));
    li.append(topo, el("p", null, texto));
    return li;
  }

  dom.formCarta.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!materiaAtual) return;
    const nome = $("#carta-nome");
    const texto = $("#carta-texto");
    const erro = $("#carta-erro");
    nome.removeAttribute("aria-invalid");
    texto.removeAttribute("aria-invalid");
    if (nome.value.trim().length < 2) {
      nome.setAttribute("aria-invalid", "true");
      erro.textContent = "Assine a carta com pelo menos 2 letras.";
      return nome.focus();
    }
    if (texto.value.trim().length < 3) {
      texto.setAttribute("aria-invalid", "true");
      erro.textContent = "Escreva um comentário antes de enviar.";
      return texto.focus();
    }
    erro.textContent = "";
    const botao = dom.formCarta.querySelector("button");
    botao.disabled = true;
    const carta = { id: "c-" + Date.now().toString(36), name: nome.value.trim(), body: texto.value.trim(), criado: Date.now() };
    const post = materiaAtual;
    try {
      const r = await api(
        "POST",
        "/comments",
        { postId: post.id, name: carta.name, email: "leitor@olatido.blog", body: carta.body },
        "Envia a carta como um novo comentário. A API devolve id 501 e não guarda; a redação mantém a cópia no navegador."
      );
      if (!r.ok) throw new Error();
    } catch {
      botao.disabled = false;
      erro.textContent = "Não consegui enviar agora. Confira a conexão e tente de novo.";
      return;
    }
    botao.disabled = false;
    (cartas[post.id] = cartas[post.id] || []).push(carta);
    salvarLocal();
    if (materiaAtual !== post) return;
    const li = criarCarta(carta.name, "carta enviada daqui · " + dataLonga(carta.criado), carta.body, true);
    dom.listaCartas.append(li);
    $("#cartas-titulo").textContent = "Cartas do leitor (" + dom.listaCartas.children.length + ")";
    dom.formCarta.reset();
    li.scrollIntoView({ behavior: reduzirMovimento() ? "auto" : "smooth", block: "center" });
    recado("teddy", "Carta recebida! Já está publicada no fim da matéria.");
  });

  /* ---------- redação ---------- */
  const r$ = { titulo: $("#r-titulo"), texto: $("#r-texto"), erro: $("#redacao-erro"), enviar: $("#redacao-enviar") };
  let editando = null; // post sendo editado, ou null para notícia nova

  async function abrirRedacao(id) {
    const minha = ++geracao;
    editando = null;
    r$.erro.textContent = "";
    [r$.titulo, r$.texto].forEach((c) => c.removeAttribute("aria-invalid"));
    $("#campo-autor").hidden = !!id;
    $("#assinatura-fixa").hidden = !id;
    $("#redacao-chapeu").textContent = id ? "Revisão" : "Redação";
    $("#redacao-titulo").textContent = id ? "Editar notícia" : "Escrever notícia";
    r$.enviar.querySelector("span").textContent = id ? "Salvar alterações" : "Publicar";
    $("#redacao-cancelar").href = id ? "#/post/" + id : "#/";
    document.title = (id ? "Editar notícia" : "Escrever notícia") + " · O Latido";

    if (!id) {
      dom.formRedacao.reset();
      atualizarProva();
      return;
    }

    r$.titulo.value = "Carregando…";
    r$.texto.value = "";
    r$.enviar.disabled = true;
    let post = null;
    try {
      await carregarUsuarios();
      if (ehLocal(id)) post = locais.find((p) => p.id === id) || null;
      else if (/^\d+$/.test(id) && !excluidos.has(Number(id))) {
        post = acharNaCapa(id);
        if (!post) {
          const r = await api("GET", "/posts/" + id, null, "Busca a matéria para preencher o formulário de edição.");
          if (r.ok) post = comEdicao(r.dados);
        }
      }
    } catch {
      /* tratado abaixo */
    }
    if (minha !== geracao) return;
    r$.enviar.disabled = false;
    if (!post) {
      r$.titulo.value = "";
      recado("ralph", "Não encontrei essa notícia para editar.");
      location.hash = "#/";
      return;
    }
    editando = post;
    $("#assinatura-fixa").textContent = "Assinada por " + autorDe(post).name + ". A assinatura não muda na edição.";
    r$.titulo.value = capitalizar(post.title);
    r$.texto.value = post.body;
    atualizarProva();
  }

  function acharNaCapa(id) {
    return capa.itens.find((p) => String(p.id) === String(id)) || null;
  }

  function autorEscolhido() {
    if (editando) return autorDe(editando);
    const v = dom.formRedacao.querySelector('input[name="autor"]:checked');
    return CAES[v ? v.value : "ralph"];
  }

  function atualizarProva() {
    const t = r$.titulo.value.trim();
    const x = r$.texto.value.trim();
    $("#r-titulo-cont").textContent = r$.titulo.value.length + "/120";
    const n = palavras(x);
    $("#r-texto-cont").textContent = plural(n, "palavra", "palavras") + (n ? " · " + leitura(x) + " min de leitura" : "");
    $("#prova-autor").textContent = "Por " + autorEscolhido().name;
    $("#prova-titulo").textContent = t || "Sua manchete aparece aqui";
    $("#prova-texto").textContent = x || "Comece a escrever e veja como a notícia vai sair na capa d'O Latido.";
  }

  dom.formRedacao.addEventListener("input", (e) => {
    e.target.removeAttribute("aria-invalid");
    atualizarProva();
  });
  dom.formCarta.addEventListener("input", (e) => e.target.removeAttribute("aria-invalid"));

  dom.formRedacao.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = r$.titulo.value.trim();
    const body = r$.texto.value.trim();
    [r$.titulo, r$.texto].forEach((c) => c.removeAttribute("aria-invalid"));
    if (title.length < 5) {
      r$.titulo.setAttribute("aria-invalid", "true");
      r$.erro.textContent = "A manchete precisa de pelo menos 5 caracteres.";
      return r$.titulo.focus();
    }
    if (palavras(body) < 5) {
      r$.texto.setAttribute("aria-invalid", "true");
      r$.erro.textContent = "Escreva pelo menos 5 palavras no texto.";
      return r$.texto.focus();
    }
    r$.erro.textContent = "";
    r$.enviar.disabled = true;

    try {
      if (!editando) {
        const autor = autorEscolhido();
        const r = await api(
          "POST",
          "/posts",
          { title, body, userId: 1 },
          "Cria a notícia. A API responde 201 com id 101, mas não guarda nada: a redação salva a notícia no navegador com um id próprio."
        );
        if (!r.ok) throw new Error();
        const novo = { id: "l-" + Date.now().toString(36), userId: autor.id, title, body, criado: Date.now() };
        locais.unshift(novo);
        salvarLocal();
        location.hash = "#/post/" + novo.id;
        recado(autor.id, "Notícia publicada! A API respondeu com o id " + (r.dados && r.dados.id) + ", e a cópia ficou guardada aqui.");
      } else if (ehLocal(editando.id)) {
        const p = locais.find((x) => x.id === editando.id);
        if (p) Object.assign(p, { title, body, editado: Date.now() });
        salvarLocal();
        registrarLocal("PATCH", "/posts/" + editando.id, "A API não conhece notícias criadas aqui (responderia 404), então a edição ficou só no navegador.", { title, body });
        location.hash = "#/post/" + editando.id;
        recado("ralph", "Edição salva. Já está nas bancas!");
      } else {
        const r = await api("PATCH", "/posts/" + editando.id, { title, body }, "Atualiza só os campos enviados. A API devolve o post alterado, mas não guarda: a edição fica no navegador.");
        if (!r.ok) throw new Error();
        edicoes[editando.id] = { title, body, editado: Date.now() };
        salvarLocal();
        location.hash = "#/post/" + editando.id;
        recado("ralph", "Edição salva. A API confirmou com status " + r.status + ".");
      }
    } catch {
      r$.erro.textContent = "Não consegui falar com a API. Seu texto continua aqui; tente de novo.";
    } finally {
      r$.enviar.disabled = false;
    }
  });

  /* ---------- colunistas ---------- */
  function montarColunistas() {
    const filtro = lerRota();
    const lista = [CAES.ralph, CAES.teddy, ...[...usuarios.values()].map((u) => ({ id: u.id, name: u.name, cargo: "@" + u.username }))];
    dom.colunistas.replaceChildren(
      ...lista.map((a) => {
        const li = el("li");
        const b = el("button");
        b.type = "button";
        b.dataset.autor = a.id;
        b.setAttribute("aria-pressed", String(filtro.tela === "capa" && String(filtro.autor) === String(a.id)));
        const nome = el("span");
        nome.append(document.createTextNode(a.name), el("small", null, a.cargo));
        b.append(avatar(a), nome);
        li.append(b);
        return li;
      })
    );

    // opções do filtro
    const atual = dom.colunista.value;
    [...dom.colunista.querySelectorAll("option[data-api]")].forEach((o) => o.remove());
    usuarios.forEach((u) => {
      const o = el("option", null, u.name);
      o.value = u.id;
      o.dataset.api = "1";
      dom.colunista.append(o);
    });
    dom.colunista.value = atual;
  }

  dom.colunistas.addEventListener("click", (e) => {
    const b = e.target.closest("[data-autor]");
    if (!b) return;
    const ativo = b.getAttribute("aria-pressed") === "true";
    location.hash = linkCapa("", ativo ? "" : b.dataset.autor);
  });

  /* ---------- eventos gerais ---------- */
  dom.filtros.addEventListener("submit", (e) => {
    e.preventDefault();
    location.hash = linkCapa(dom.busca.value.trim(), dom.colunista.value);
  });
  dom.colunista.addEventListener("change", () => dom.filtros.requestSubmit());

  dom.mais.addEventListener("click", () => carregarCapa(capa.filtro, true));

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-excluir]");
    if (b) excluir(b.dataset.excluir);
  });

  dom.abrirBastidores.addEventListener("click", () => (dom.bastidores.hidden ? abrirBastidores() : fecharBastidores()));
  $("#ver-bastidores").addEventListener("click", abrirBastidores);
  $("#fechar-bastidores").addEventListener("click", fecharBastidores);
  $("#limpar-req").addEventListener("click", () => {
    dom.requisicoes.replaceChildren();
    totalReq = 0;
    dom.contadorReq.hidden = true;
  });
  $("#restaurar").addEventListener("click", async () => {
    if (!(await confirmar("Isso apaga as notícias, edições, exclusões e cartas feitas neste navegador e volta à edição original."))) return;
    Object.values(K).forEach((k) => localStorage.removeItem(k));
    carregarLocal();
    registrarLocal("RESET", "localStorage", "A camada local foi apagada: a capa volta a mostrar só o que vem da API e as duas matérias da casa.");
    fecharBastidores();
    if (location.hash === "#/" || location.hash === "") navegar();
    else location.hash = "#/";
    recado("teddy", "Edição original restaurada. Tudo limpinho!");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dom.bastidores.hidden && !dom.confirmar.open) fecharBastidores();
  });

  window.addEventListener("hashchange", () => {
    const h = location.hash;
    if (h && !h.startsWith("#/")) return; // âncoras comuns, como o "pular para o conteúdo"
    navegar();
    montarColunistasAtivo();
  });

  function montarColunistasAtivo() {
    const r = lerRota();
    dom.colunistas.querySelectorAll("[data-autor]").forEach((b) => b.setAttribute("aria-pressed", String(r.tela === "capa" && String(r.autor) === b.dataset.autor)));
  }

  // outra aba mexeu na camada local
  window.addEventListener("storage", (e) => {
    if (!Object.values(K).includes(e.key)) return;
    carregarLocal();
    if (lerRota().tela === "capa") carregarCapa(lerRota());
  });

  /* ---------- tema: edição diurna / noturna ---------- */
  const html = document.documentElement;
  function pintarTema() {
    const noite = html.getAttribute("data-theme") === "dark";
    const b = $("#tema");
    b.setAttribute("aria-pressed", String(noite));
    $("#tema-texto").textContent = noite ? "Edição diurna" : "Edição noturna";
    b.querySelector(".bi").className = "bi " + (noite ? "bi-sun" : "bi-moon-stars");
    document.querySelector('meta[name="theme-color"]').content = noite ? "#15140f" : "#f3eee3";
  }
  $("#tema").addEventListener("click", () => {
    const noite = html.getAttribute("data-theme") !== "dark";
    html.setAttribute("data-theme", noite ? "dark" : "light");
    try {
      localStorage.setItem("tema", noite ? "dark" : "light");
    } catch {
      /* sem armazenamento */
    }
    pintarTema();
    if (noite) recado("ralph", "Edição noturna no ar: menos brilho para ler antes de dormir.");
    else recado("teddy", "Bom dia! Edição diurna saindo quentinha da gráfica.");
  });

  /* ---------- abertura ---------- */
  const hoje = new Date();
  const dataTxt = hoje.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  $("#data-edicao").textContent = capitalizar(dataTxt);
  const diaDoAno = Math.floor((hoje - new Date(hoje.getFullYear(), 0, 0)) / 864e5);
  $("#numero-edicao").textContent = "Edição nº " + diaDoAno;
  $("#ano").textContent = hoje.getFullYear();

  carregarLocal();
  pintarTema();
  montarColunistas();
  navegar();
})();
