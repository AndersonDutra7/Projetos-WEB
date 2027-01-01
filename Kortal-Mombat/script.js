/* =========================================================
   Kortal Mombat API — página do projeto
   Conversa com a API publicada; se ela estiver dormindo ou
   fora do ar, mostra os dados de exemplo (dados/torneio.json).
   Para testar com a API local: ?api=http://localhost:3000
   ========================================================= */
(() => {
  "use strict";

  const API = (new URLSearchParams(location.search).get("api") || "https://kortal-mombat.onrender.com").replace(/\/$/, "");
  const VISITANTE = { email: "visitante@kortal.example", senha: "torneio-aberto" };
  const CHAVE_TOKEN = "kortal:token";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const escapar = (t) =>
    String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const estado = { online: false, lutadores: [], reserva: null, reino: "", escolhido: null };

  /* ---------- utilidades de interface ---------- */
  let tempoRecado;
  function recado(texto) {
    const el = $("#recado");
    el.textContent = texto;
    el.classList.add("visivel");
    clearTimeout(tempoRecado);
    tempoRecado = setTimeout(() => el.classList.remove("visivel"), 3200);
  }

  $$("[data-api-link]").forEach((a) => (a.href = API + a.dataset.apiLink));
  $("#ano").textContent = new Date().getFullYear();

  /* ---------- tema (compartilhado com o portfólio) ---------- */
  const btnTema = $("#tema");
  function rotularTema() {
    const claro = html.getAttribute("data-theme") === "light";
    btnTema.setAttribute("aria-label", claro ? "Arena à noite: ativar tema escuro" : "Templo Shaolin: ativar tema claro");
  }
  btnTema.addEventListener("click", () => {
    const claro = html.getAttribute("data-theme") !== "light";
    html.setAttribute("data-theme", claro ? "light" : "dark");
    try {
      localStorage.setItem("tema", claro ? "light" : "dark");
    } catch (e) {}
    rotularTema();
  });
  rotularTema();

  /* ---------- menu no celular ---------- */
  const hamburger = $("#hamburger");
  const menu = $("#menu");
  hamburger.addEventListener("click", () => {
    const aberto = menu.classList.toggle("aberto");
    hamburger.setAttribute("aria-expanded", String(aberto));
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      menu.classList.remove("aberto");
      hamburger.setAttribute("aria-expanded", "false");
    }
  });

  /* ---------- comunicação com a API ---------- */
  async function buscar(caminho, { metodo = "GET", corpo, token, tempo = 20000 } = {}) {
    const headers = {};
    if (corpo !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const inicio = performance.now();
    const resposta = await fetch(API + caminho, {
      method: metodo,
      headers,
      body: corpo === undefined ? undefined : typeof corpo === "string" ? corpo : JSON.stringify(corpo),
      signal: AbortSignal.timeout(tempo),
    });
    const tipo = resposta.headers.get("content-type") || "";
    const dados = tipo.includes("json") ? await resposta.json() : await resposta.text();
    return { status: resposta.status, headers: resposta.headers, dados, ms: Math.round(performance.now() - inicio) };
  }

  async function obterToken(novo = false) {
    let token = novo ? null : sessionStorage.getItem(CHAVE_TOKEN);
    if (token) return token;
    const r = await buscar("/auth/login", { metodo: "POST", corpo: VISITANTE });
    if (r.status !== 200) throw new Error(r.dados?.erro || "Não foi possível entrar com a conta de visitante");
    token = r.dados.token;
    sessionStorage.setItem(CHAVE_TOKEN, token);
    return token;
  }

  // Requisição autenticada: se o token venceu, entra de novo e repete uma vez
  async function buscarAutenticado(caminho, opcoes = {}) {
    let r = await buscar(caminho, { ...opcoes, token: await obterToken() });
    if (r.status === 401) r = await buscar(caminho, { ...opcoes, token: await obterToken(true) });
    return r;
  }

  /* ---------- estado do servidor ---------- */
  const status = $("#status");
  function mostrarStatus(tipo, texto) {
    status.dataset.estado = tipo;
    $(".status-texto", status).textContent = texto;
    status.title = texto;
  }

  // O plano gratuito desliga a API sem visitas: o primeiro pedido a acorda (~1 min)
  async function acordarServidor() {
    mostrarStatus("acordando", "Acordando a API…");
    const limite = Date.now() + 110000;
    const aviso = setTimeout(() => ($("#aviso-servidor").hidden = false), 4000);
    while (Date.now() < limite) {
      try {
        const r = await buscar("/health", { tempo: 30000 });
        if (r.status === 200) {
          clearTimeout(aviso);
          $("#aviso-servidor").hidden = true;
          mostrarStatus("online", `API no ar · v${r.dados.versao}`);
          estado.online = true;
          return true;
        }
      } catch (e) {
        /* ainda acordando ou sem rede */
      }
      await esperar(4000);
    }
    clearTimeout(aviso);
    mostrarStatus("offline", "API fora do ar · dados de exemplo");
    $("#aviso-servidor").hidden = false;
    $("#aviso-servidor p").innerHTML =
      "<strong>A API não respondeu.</strong> Ela pode estar em manutenção. A página segue com os dados de exemplo, e a arena de testes volta a funcionar quando o servidor acordar.";
    return false;
  }

  status.addEventListener("click", async () => {
    if (status.dataset.estado === "acordando") return;
    if (await acordarServidor()) carregarLutadoresDaApi();
  });

  /* ---------- lutadores ---------- */
  const PATA =
    '<svg class="lutador-pata" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="9" r="2.3"/><circle cx="9.5" cy="5" r="2.3"/><circle cx="14.5" cy="5" r="2.3"/><circle cx="19" cy="9" r="2.3"/><path d="M12 10.5c-3.2 0-6.5 4.6-6.5 7.3 0 1.9 1.5 2.7 3.2 2.7 1.4 0 2.2-.8 3.3-.8s1.9.8 3.3.8c1.7 0 3.2-.8 3.2-2.7 0-2.7-3.3-7.3-6.5-7.3Z"/></svg>';

  // as artes dos lutadores são as mesmas do jogo (mesmo site): rosto no card, corpo inteiro na ficha.
  // Lutador sem arte (um cadastrado pela rota de registro, por exemplo) fica com as iniciais.
  const PASTA_ARTES = "../Kortal-Mombat-Jogo/img/";
  const slug = (t) =>
    String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const arquivoArte = (l) => `${String(l.id).padStart(2, "0")}-${slug(l.nome)}.webp`;

  function sigla(nome) {
    const partes = nome.split(/[\s-]+/).filter(Boolean);
    return (partes.length > 1 ? partes[0][0] + partes[1][0] : nome.slice(0, 2)).toUpperCase();
  }

  function desenharGrade() {
    const grade = $("#grade-lutadores");
    const lista = estado.lutadores.filter((l) => !estado.reino || l.reino === estado.reino);
    grade.innerHTML = lista
      .map(
        (l) => `<li>
          <button type="button" class="lutador com-rosto" data-id="${l.id}" style="--cor: var(--${escapar(l.reino)}, var(--ouro))"
            aria-pressed="${estado.escolhido === l.id}" aria-label="${escapar(l.nome)}, ${escapar(l.raca || "")}, ${escapar(l.reino)}, poder ${l.nivel_poder}">
            <img class="lutador-rosto" src="${PASTA_ARTES}rostos/${arquivoArte(l)}" alt="" width="160" height="160" loading="lazy" />
            ${PATA}
            <span class="lutador-sigla" aria-hidden="true">${escapar(sigla(l.nome))}</span>
            <span class="lutador-nome">${escapar(l.nome)}</span>
            <span class="lutador-raca">${escapar(l.raca || "")}</span>
            <span class="lutador-poder" aria-hidden="true"><i style="width:${l.nivel_poder}%"></i></span>
          </button>
        </li>`,
      )
      .join("");
  }

  function desenharFicha(l, golpes) {
    $("#ficha").innerHTML = `
      <img class="ficha-figura" src="${PASTA_ARTES}lutadores/${arquivoArte(l)}" alt="${escapar(l.nome)}" width="587" height="900" />
      <span class="ficha-reino" style="--cor: var(--${escapar(l.reino)}, var(--ouro))">${escapar(l.reino)}</span>
      <h3>${escapar(l.nome)}</h3>
      <p class="ficha-raca">${escapar(l.raca || "Raça desconhecida")}</p>
      <div class="ficha-medidor"><span>Poder</span><span class="barra"><i></i></span><strong>${l.nivel_poder}</strong></div>
      <p class="ficha-descricao">${escapar(l.descricao || "")}</p>
      <p class="ficha-golpes-titulo">GOLPES ESPECIAIS</p>
      <ul class="golpes">${
        golpes?.length
          ? golpes
              .map((g) => `<li><strong>${escapar(g.nome)}</strong><span class="dano">${g.dano}</span><small>${escapar(g.comando)}</small></li>`)
              .join("")
          : "<li><small>Carregando…</small></li>"
      }</ul>`;
    requestAnimationFrame(() => ($(".ficha-medidor .barra i").style.width = `${l.nivel_poder}%`));
  }

  async function escolher(id) {
    estado.escolhido = id;
    $$(".lutador").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.id) === id)));
    const lutador = estado.lutadores.find((l) => l.id === id);
    const reserva = estado.reserva?.lutadores.find((l) => l.id === id);
    desenharFicha(lutador, estado.online ? null : reserva?.golpes);
    if (!estado.online) return;
    try {
      const r = await buscarAutenticado(`/lutadores/${id}`);
      if (r.status === 200 && estado.escolhido === id) desenharFicha(r.dados, r.dados.golpes);
    } catch {
      desenharFicha(lutador, reserva?.golpes);
    }
  }

  // sem arte: tira a imagem quebrada e volta para as iniciais
  $("#grade-lutadores").addEventListener(
    "error",
    (e) => {
      if (!e.target.matches?.(".lutador-rosto")) return;
      e.target.closest(".lutador")?.classList.remove("com-rosto");
      e.target.remove();
    },
    true,
  );
  $("#ficha").addEventListener("error", (e) => e.target.matches?.(".ficha-figura") && e.target.remove(), true);

  $("#grade-lutadores").addEventListener("click", (e) => {
    const botao = e.target.closest(".lutador");
    if (!botao) return;
    escolher(Number(botao.dataset.id));
    // no celular a ficha fica abaixo da grade: leva a pessoa até ela
    if (matchMedia("(max-width: 1020px)").matches) $("#ficha").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("#filtro-reinos").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    estado.reino = chip.dataset.reino;
    $$(".chip", e.currentTarget).forEach((c) => c.classList.toggle("ativo", c === chip));
    desenharGrade();
  });

  async function carregarReserva() {
    try {
      estado.reserva = await (await fetch("dados/torneio.json")).json();
    } catch {
      estado.reserva = { lutadores: [], arenas: [] };
    }
    if (!estado.online) {
      estado.lutadores = estado.reserva.lutadores;
      desenharGrade();
      $("#origem-lutadores").textContent = "Mostrando os dados de exemplo enquanto a API acorda.";
    }
  }

  async function carregarLutadoresDaApi() {
    try {
      const r = await buscarAutenticado("/lutadores?limite=50&ordem=id");
      if (r.status !== 200) throw new Error();
      estado.lutadores = r.dados.dados;
      desenharGrade();
      $("#origem-lutadores").textContent = `Ao vivo da API · ${r.dados.paginacao.total} lutadores · cache: ${r.headers.get("x-cache") || "—"} · ${r.ms} ms`;
      if (estado.escolhido) escolher(estado.escolhido);
    } catch {
      $("#origem-lutadores").textContent = "Não foi possível ler a API agora: mostrando os dados de exemplo.";
    }
  }

  /* ---------- arena de testes (console) ---------- */
  const REQUISICOES = [
    { metodo: "GET", caminho: "/health", publica: true, titulo: "Saúde da API", descricao: "Estado da API, do PostgreSQL e do Redis. Rota pública." },
    {
      metodo: "POST",
      caminho: "/auth/login",
      publica: true,
      titulo: "Login (JWT)",
      descricao: "Entra com a conta pública de visitante e devolve o token. O console usa esse token nas outras rotas.",
      corpo: VISITANTE,
    },
    {
      metodo: "GET",
      caminho: "/lutadores?reino=Outworld&ordem=-nivel_poder&limite=5",
      titulo: "Filtrar lutadores",
      descricao: "Filtros, ordenação e paginação. Envie duas vezes e veja o X-Cache mudar de MISS para HIT.",
    },
    { metodo: "GET", caminho: "/lutadores/ranking?limite=5", titulo: "Ranking", descricao: "Ordenado por nível de poder, com vitórias e lutas calculadas no banco." },
    { metodo: "GET", caminho: "/lutadores/busca?q=quem cospe fogo", titulo: "Busca semântica", descricao: "Embeddings + pgvector: busca pelo significado. Troque o texto depois de q=." },
    {
      metodo: "POST",
      caminho: "/lutadores/pergunta",
      titulo: "Pergunta (RAG)",
      descricao: "A IA responde usando os lutadores mais parecidos como contexto.",
      corpo: { pergunta: "Quem luta com leques de aço?" },
    },
    { metodo: "GET", caminho: "/combates/1", titulo: "Combate com golpes", descricao: "Include de arena, três lutadores e os golpes usados (N:N com vezes e acertos)." },
    {
      metodo: "POST",
      caminho: "/combates",
      titulo: "Registrar combate",
      descricao: "Transação: grava o combate e aumenta o poder do vencedor. Sem vencedor_id, o servidor decide a luta.",
      corpo: { arena_id: 7, lutador1_id: 2, lutador2_id: 7 },
    },
    { metodo: "POST", caminho: "/combates/1/narracao", titulo: "Narração com IA", descricao: "Saída estruturada validada com Zod, com chamada de ferramenta e cache." },
    { metodo: "GET", caminho: "/combates/2/narracao/stream", titulo: "Narração ao vivo (SSE)", descricao: "A narração chega aos pedaços, por Server-Sent Events.", sse: true },
    { metodo: "GET", caminho: "/lutadores?poderMin=90&poderMax=10", titulo: "Erro de validação", descricao: "O Zod recusa o filtro e a API responde 400 com os detalhes." },
    { metodo: "DELETE", caminho: "/lutadores/1", titulo: "Acesso negado", descricao: "O visitante tenta apagar um lutador: 403, só o admin pode." },
  ];

  let atual = REQUISICOES[0];
  const listaReq = $("#lista-requisicoes");
  listaReq.innerHTML = REQUISICOES.map(
    (r, i) =>
      `<li><button type="button" class="req-item" data-i="${i}"><span class="metodo" data-metodo="${r.metodo}">${r.metodo}</span>${escapar(r.titulo)}</button></li>`,
  ).join("");

  function selecionar(i) {
    atual = REQUISICOES[i];
    $$(".req-item").forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.i) === i)));
    const metodo = $("#req-metodo");
    metodo.textContent = atual.metodo;
    metodo.dataset.metodo = atual.metodo;
    $("#req-caminho").value = atual.caminho;
    $("#req-descricao").textContent = atual.descricao + (atual.publica ? "" : " Rota protegida: vai com o token do visitante.");
    $("#req-corpo-bloco").hidden = !atual.corpo;
    $("#req-corpo").value = atual.corpo ? JSON.stringify(atual.corpo, null, 2) : "";
  }
  listaReq.addEventListener("click", (e) => {
    const botao = e.target.closest(".req-item");
    if (botao) selecionar(Number(botao.dataset.i));
  });
  selecionar(0);

  // Realce simples de JSON
  function realcar(dados) {
    const texto = escapar(typeof dados === "string" ? dados : JSON.stringify(dados, null, 2));
    if (typeof dados === "string") return texto;
    return texto.replace(
      /(&quot;(?:\\.|[^&\\]|&(?!quot;))*?&quot;)(\s*:)?|\b(true|false|null)\b|-?\b\d+(?:\.\d+)?\b/g,
      (m, str, doisPontos, literal) => {
        if (str) return doisPontos ? `<span class="j-chave">${str}</span>${doisPontos}` : `<span class="j-texto">${str}</span>`;
        if (literal) return `<span class="j-literal">${m}</span>`;
        return `<span class="j-numero">${m}</span>`;
      },
    );
  }

  const resCorpo = $("#res-corpo code");
  const resStatus = $("#res-status");
  const resInfo = $("#res-info");
  const btnCopiar = $("#btn-copiar");
  let ultimoTexto = "";

  function mostrarResposta(status, info, dados) {
    resStatus.textContent = status || "ERRO";
    resStatus.dataset.faixa = String(status || 0)[0];
    resInfo.textContent = info;
    ultimoTexto = typeof dados === "string" ? dados : JSON.stringify(dados, null, 2);
    resCorpo.innerHTML = realcar(dados);
    btnCopiar.hidden = false;
  }

  btnCopiar.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(ultimoTexto);
      recado("Resposta copiada");
    } catch {
      recado("Não foi possível copiar");
    }
  });

  // Narração em streaming: lê os eventos SSE de uma resposta fetch
  async function executarStream(caminho) {
    const inicio = performance.now();
    const resposta = await fetch(API + caminho, { headers: { Authorization: `Bearer ${await obterToken()}` } });
    if (!resposta.ok || !resposta.body) {
      const dados = await resposta.json().catch(() => ({}));
      return mostrarResposta(resposta.status, `${Math.round(performance.now() - inicio)} ms`, dados);
    }
    resStatus.textContent = resposta.status;
    resStatus.dataset.faixa = "2";
    resCorpo.innerHTML = '<span class="narracao-viva"></span><span class="cursor"></span>';
    const alvo = $(".narracao-viva", resCorpo);
    const leitor = resposta.body.getReader();
    const decodificador = new TextDecoder();
    let resto = "";
    let pedacos = 0;
    let cache = "";
    for (;;) {
      const { value, done } = await leitor.read();
      if (done) break;
      resto += decodificador.decode(value, { stream: true });
      const blocos = resto.split("\n\n");
      resto = blocos.pop();
      for (const bloco of blocos) {
        const evento = (bloco.match(/^event: (.+)$/m) || [])[1];
        const dado = (bloco.match(/^data: (.+)$/m) || [])[1];
        if (!dado) continue;
        const json = JSON.parse(dado);
        if (evento === "inicio") cache = json.cache;
        if (evento === "texto") {
          alvo.textContent += json.texto;
          pedacos++;
          resInfo.textContent = `text/event-stream · ${pedacos} pedaços · cache: ${cache}`;
        }
        if (evento === "erro") alvo.textContent += `\n\n[erro] ${json.erro}`;
      }
    }
    $(".cursor", resCorpo)?.remove();
    ultimoTexto = alvo.textContent;
    btnCopiar.hidden = false;
    resInfo.textContent = `text/event-stream · ${pedacos} pedaços · cache: ${cache} · ${Math.round(performance.now() - inicio)} ms`;
  }

  $("#form-requisicao").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#btn-enviar");
    const caminho = $("#req-caminho").value.trim();
    if (!caminho.startsWith("/")) return recado("O caminho precisa começar com /");

    let corpo;
    if (atual.corpo) {
      try {
        corpo = JSON.parse($("#req-corpo").value);
      } catch {
        return recado("O corpo não é um JSON válido");
      }
    }

    btn.disabled = true;
    btn.textContent = "Enviando…";
    resStatus.textContent = "…";
    resStatus.dataset.faixa = "";
    resInfo.textContent = estado.online ? "Aguardando a API…" : "A API está acordando; isso pode levar até um minuto…";
    try {
      if (!estado.online && !(await acordarServidor())) throw new Error("A API não respondeu. Tente de novo em instantes.");
      if (atual.sse) {
        await executarStream(caminho);
      } else {
        const r = atual.publica
          ? await buscar(caminho, { metodo: atual.metodo, corpo })
          : await buscarAutenticado(caminho, { metodo: atual.metodo, corpo, tempo: 45000 });
        if (caminho === "/auth/login" && r.status === 200) sessionStorage.setItem(CHAVE_TOKEN, r.dados.token);
        const extras = [`${r.ms} ms`, r.headers.get("content-type")?.split(";")[0]];
        if (r.headers.get("x-cache")) extras.push(`X-Cache: ${r.headers.get("x-cache")}`);
        if (r.headers.get("location")) extras.push(`Location: ${r.headers.get("location")}`);
        mostrarResposta(r.status, extras.filter(Boolean).join(" · "), r.status === 204 ? "(sem corpo)" : r.dados);
        if (atual.caminho === "/combates" && r.status === 201) carregarLutadoresDaApi();
      }
    } catch (erro) {
      mostrarResposta(0, "falha de rede", { erro: erro.message || "Falha ao falar com a API" });
    } finally {
      btn.disabled = false;
      btn.textContent = "Enviar";
    }
  });

  /* ---------- tabela de rotas ---------- */
  const ROTAS = [
    ["Autenticação", [
      ["POST", "/auth/registro", "Público", "Cadastra um lutador com senha em hash (bcrypt)"],
      ["POST", "/auth/login", "Público", "Autentica e emite o JWT"],
      ["GET", "/auth/me", "Autenticado", "Dados do usuário e consumo de IA do dia"],
    ]],
    ["Lutadores", [
      ["GET", "/lutadores", "Autenticado", "Filtros, ordenação, paginação e cache"],
      ["GET", "/lutadores/:id", "Autenticado", "Lutador com os golpes, com cache"],
      ["GET", "/lutadores/reinos", "Autenticado", "Reinos e quantos lutadores há em cada um"],
      ["GET", "/lutadores/ranking", "Autenticado", "Ranking por poder, com vitórias e lutas"],
      ["PUT", "/lutadores/:id", "Próprio ou admin", "Atualiza o cadastro (poder só o admin)"],
      ["POST", "/lutadores/:id/imagem", "Próprio ou admin", "Upload da imagem com multer"],
      ["DELETE", "/lutadores/:id", "Admin", "Remove um lutador sem combates"],
    ]],
    ["Golpes e arenas", [
      ["GET", "/lutadores/:id/golpes", "Autenticado", "Golpes especiais de um lutador"],
      ["POST", "/golpes", "Próprio ou admin", "Cadastra um golpe especial"],
      ["GET", "/arenas", "Autenticado", "Lista as arenas"],
      ["POST", "/arenas", "Admin", "Cria, altera (PUT) e remove (DELETE) arenas"],
    ]],
    ["Combates", [
      ["GET", "/combates", "Autenticado", "Lista com os lutadores e a arena"],
      ["GET", "/combates/:id", "Autenticado", "Combate com os golpes usados"],
      ["POST", "/combates", "Autenticado", "Registra em transação e atualiza o poder do vencedor"],
      ["DELETE", "/combates/:id", "Admin", "Remove um combate"],
    ]],
    ["Inteligência artificial", [
      ["POST", "/combates/:id/narracao", "Autenticado", "Narração estruturada com ferramenta, cache e cota"],
      ["GET", "/combates/:id/narracao/stream", "Autenticado", "Narração em streaming (SSE)"],
      ["GET", "/lutadores/busca?q=", "Autenticado", "Busca semântica com pgvector"],
      ["POST", "/lutadores/pergunta", "Autenticado", "Resposta com contexto (RAG)"],
    ]],
    ["Infraestrutura", [
      ["GET", "/health", "Público", "Estado da API, do PostgreSQL e do Redis"],
      ["GET", "/api-docs", "Público", "Documentação Swagger / OpenAPI"],
    ]],
  ];
  $("#tabela-rotas").innerHTML = ROTAS.map(
    ([grupo, linhas]) =>
      `<tr class="grupo"><td colspan="3">${grupo}</td></tr>` +
      linhas
        .map(
          ([m, c, a, d]) =>
            `<tr><td><span class="metodo" data-metodo="${m}">${m}</span>${escapar(c)}</td><td><span class="acesso" data-acesso="${a}">${a}</span></td><td>${d}</td></tr>`,
        )
        .join(""),
  ).join("");

  /* ---------- início ---------- */
  carregarReserva().then(async () => {
    if (await acordarServidor()) carregarLutadoresDaApi();
  });
})();
