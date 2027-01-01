/* =========================================================
   Kortal Mombat · O Torneio (jogo de luta por turnos)
   Consome a Kortal Mombat API: lutadores, golpes, arenas,
   ranking, registro do combate e o final de cada campeão.
   Se a API estiver dormindo, joga com dados/torneio.json.
   Para testar com a API local: ?api=http://localhost:3000
   ========================================================= */
(() => {
  "use strict";

  const API = (new URLSearchParams(location.search).get("api") || "https://kortal-mombat.onrender.com").replace(/\/$/, "");
  const VISITANTE = { email: "visitante@kortal.example", senha: "torneio-aberto" };
  const CHAVE_TOKEN = "kortal:token";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));
  const escapar = (t) =>
    String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const reduzirMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const html = document.documentElement;
  const jogo = $("#jogo");
  const Silhuetas = window.KortalSilhuetas;
  const Arenas = window.KortalArenas;

  /* ---------- regras ---------- */
  const REGRAS = {
    vida: 100,
    energiaMax: 5,
    energiaInicial: 2,
    rodadasParaVencer: 2,
    soco: { nome: "Soco", dano: 7, variacao: 2, acerto: 0.92 },
    chute: { nome: "Chute", dano: 11, variacao: 3, acerto: 0.75 },
    defesa: { reducao: 0.35, reducaoEspecial: 0.6, energia: 2 },
    especial: { acerto: 0.85, variacao: 2 },
    critico: 0.1,
  };
  const DIFICULDADES = {
    facil: { danoCpu: 0.8, esperteza: 0.3 },
    normal: { danoCpu: 1, esperteza: 0.6 },
    dificil: { danoCpu: 1.15, esperteza: 0.85 },
  };

  /* ---------- torneio ---------- */
  // cada modalidade: tamanho da torre, continues, multiplicador final, dificuldade da CPU
  // e os chefes em posições fixas (posição na torre → id do lutador); o resto sai sorteado
  const MODALIDADES = {
    filhote: { nome: "Filhote", adversarios: 7, continues: 3, multiplicador: 1, cpu: "facil", chefes: { 6: 13, 7: 7 } },
    guerreiro: { nome: "Guerreiro", adversarios: 11, continues: 4, multiplicador: 1.5, cpu: "normal", chefes: { 9: 14, 10: 13, 11: 7 } },
    imperador: { nome: "Imperador", adversarios: 15, continues: 5, multiplicador: 2, cpu: "dificil", chefes: { 12: 15, 13: 14, 14: 13, 15: 7 } },
  };
  const ORDEM_MODALIDADES = ["filhote", "guerreiro", "imperador"];
  // Goro Bernardo luta sempre no Covil de Goro e Pit Kahn no Coliseu do Imperador
  const ARENA_DO_CHEFE = { 14: 4, 7: 6 };
  const PONTOS = { rodada: 100, vida: 10, acerto: 25, maxAcertos: 30, perfeito: 300, turnosRapidos: 20, rapidez: 15 };
  const CUSTO_DO_CONTINUE = 0.25;
  const SEGUNDOS_DO_CONTINUE = 10;

  const estado = {
    online: false,
    lutadores: [],
    arenas: [],
    imagens: new Set(),
    poses: {},
    dificuldade: "normal",
    // "torneio" (vale para o ranking) ou "amistosa" (contra a CPU ou com 2 jogadores no mesmo teclado)
    modo: "torneio",
    doisJogadores: false,
    torneio: null,
    rankings: {},
    passo: "p1",
    p1: null,
    p2: null,
    arena: null,
    cursor: 0,
    luta: null,
  };

  /* ---------- utilidades de interface ---------- */
  let tempoRecado;
  function recado(texto) {
    const el = $("#recado");
    el.textContent = texto;
    el.classList.add("visivel");
    clearTimeout(tempoRecado);
    tempoRecado = setTimeout(() => el.classList.remove("visivel"), 3200);
  }

  const slug = (t) =>
    String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const arquivoImagem = (l) => `${String(l.id).padStart(2, "0")}-${slug(l.nome)}.webp`;
  const corReino = (l) => `--cor: var(--${l.reino}, var(--ouro))`;

  // ilustração do lutador, se já existir; senão, a silhueta provisória
  function figura(l) {
    const arquivo = arquivoImagem(l);
    if (estado.imagens.has(arquivo)) {
      return `<img class="retrato" src="img/lutadores/${arquivo}" alt="${escapar(l.nome)}" draggable="false" />`;
    }
    return Silhuetas.svg(l);
  }

  // no palco: a ilustração mais as poses da folha de personagem (soco, chute, defesa, dano, especiais)
  // tamanho na arena em relação aos demais (1 = padrão): todos são desenhados com a mesma
  // altura, então os cães pequenos precisam de um ajuste para não parecerem gigantes
  const ESCALA_NA_LUTA = { 3: 0.84, 9: 0.88, 10: 0.9, 12: 0.84, 15: 0.78 }; // 3: Liu Pug, 9: Sonya Beagle, 10: Kanoodle, 12: Kung Tzu, 15: Quan Chihuahua
  // especial-N-golpe (opcional): 2º quadro do golpe, no impacto (ex.: a martelada do Pit Kahn)
  const POSES = ["soco", "chute", "defesa", "dano", "especial-1", "especial-1-golpe", "especial-2", "especial-2-golpe", "guarda", "vitoria", "derrotado"];
  function figuraDeLuta(l) {
    const nome = arquivoImagem(l).replace(".webp", "");
    const medidas = estado.imagens.has(`${nome}.webp`) && estado.poses[nome];
    if (!medidas || !medidas.base) return { html: figura(l), estilo: "" };
    // especial-N-pM: quadros extras de um golpe em sequência (ex.: as Quatro Patadas do Goro)
    const extras = Object.keys(medidas).filter((k) => /^especial-\d-p\d$/.test(k));
    const poses = [...POSES, ...extras]
      .filter((p) => medidas[p])
      .map((p) => {
        // sobe: golpes no ar (ex.: o Chute Voador do Liu Pug) ficam acima do chão, em alturas da pose em pé;
        //   negativo afunda a pose (a Mileenois caída, que tem o sai no chão à frente do corpo)
        // tamanho: encolhe ou aumenta só esta pose (ex.: o Rolamento Feroz da Mileenois)
        const { ar, ax, projetil, sobe = 0, tamanho = 1 } = medidas[p];
        const ph = +(medidas[p].ph * tamanho).toFixed(3);
        const vars = `--ph:${ph};--ar:${ar};--ax:${ax};--sobe:${sobe}`;
        const seq = medidas[p].sequencia ? ` data-sequencia="${medidas[p].sequencia.join(",")}"` : "";
        let html = `<img class="retrato pose" data-pose="${p}"${seq} src="img/lutadores/poses/${nome}-${p}.webp" alt="" draggable="false" style="${vars}" />`;
        if (projetil) {
          // objeto arremessado (ex.: o chapéu do Kung Tzu): sai da mão e voa até o rival
          // raio (laser): em vez de voar, estica do ponto de saída até o rival
          const dx = ((projetil.x + projetil.w / 2 - ax) * ar * ph).toFixed(3);
          const ini = ((projetil.x - ax) * ar * ph).toFixed(3);
          const raio = projetil.raio ? " raio" : projetil.volta ? " volta" : projetil.impacto ? " impacto" : "";
          html += `<img class="arremesso${raio}" data-pose="${p}" src="img/lutadores/poses/${nome}-${p}-projetil.webp" alt="" draggable="false" style="${vars};--px:${projetil.x};--pw:${projetil.w};--pb:${projetil.b};--dx:${dx};--ini:${ini};--hh:${projetil.hh || 0}" />`;
        }
        return html;
      })
      .join("");
    return { html: figura(l) + poses, estilo: `--arb:${medidas.base.ar};--axb:${medidas.base.ax}` };
  }

  // troca a figura pela pose; sem "ms", a pose fica até a próxima troca
  function posar(c, nome, ms) {
    clearTimeout(c.timerPose);
    c.poseTemporaria = Boolean(nome && ms);
    aplicarPose(c, nome);
    if (nome && ms) {
      c.timerPose = setTimeout(() => {
        c.poseTemporaria = false;
        aplicarPose(c, poseDeRepouso(c));
      }, ms);
    }
  }
  // pose parada: caído no nocaute, comemorando quem venceu a rodada, em defesa ou em guarda;
  // quem ainda não tem a folha 2 usa o dano no nocaute e a ilustração no resto
  const temPose = (c, nome) => Boolean(c.el.querySelector(`.pose[data-pose="${nome}"]`));
  function poseDeRepouso(c) {
    if (c.el.classList.contains("nocaute")) return temPose(c, "derrotado") ? "derrotado" : "dano";
    if (c.venceu && temPose(c, "vitoria")) return "vitoria";
    if (c.protegido) return "defesa";
    return temPose(c, "guarda") ? "guarda" : null;
  }
  function aplicarPose(c, nome) {
    let achou = false;
    c.el.querySelectorAll(".pose").forEach((img) => {
      const ativa = img.dataset.pose === nome;
      img.classList.toggle("ativa", ativa);
      achou ||= ativa;
    });
    c.el.classList.toggle("em-pose", achou);
  }

  // golpes especiais que levam o lutador até o rival (os demais são lançados de longe)
  const CORPO_A_CORPO = /chute|torpedo|investida|rolamento|deslize|rasteira|abra[cç]o|mordida|giro|bicicleta|bola|patadas|pis[aã]o|martelo/i;
  // corpo a corpo que já começa na pose e desliza nela até o rival
  const DESLIZANDO = /rasteira|rolamento|torpedo|bola de canh/i;
  // golpes em que o lutador pula sobre o rival e cai em cima dele (o rival vai ao chão)
  const PISAO = /pis[aã]o/i;
  const SALTO = /pis[aã]o|abra[cç]o de urso/i;

  // intervalo entre o fim da voz do locutor e a próxima fala (ex.: "Round One... Fight!")
  const PAUSA_LOCUTOR = 120;

  /* ---------- som: efeitos sintetizados + arquivos de áudio (locutor; depois música e golpes) ---------- */
  const Som = (() => {
    let ctx = null;
    let ligado = localStorage.getItem("kortal:som") !== "off";
    // cada tipo de som tem o próprio volume, todos passando por um volume geral
    const VOLUMES = { efeitos: 1, voz: 1, musica: 0.5 };
    let barramentos = null;
    const PASTA_VOZ = "audio/locutor/";
    let tempos = null; // { fala: { duracao, fimFala } }: quando a voz termina, antes da cauda do eco
    const buffers = new Map();
    const tocando = new Set();

    // o contexto de áudio só pode tocar depois de um clique; criá-lo antes só serve para decodificar
    function obterContexto() {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      return ctx;
    }
    function contexto() {
      if (!ligado) return null;
      const c = obterContexto();
      if (c.state === "suspended") c.resume();
      return c;
    }
    function saida(tipo) {
      const c = obterContexto();
      if (!barramentos) {
        const geral = c.createGain();
        geral.connect(c.destination);
        barramentos = Object.fromEntries(
          Object.entries(VOLUMES).map(([nome, vol]) => {
            const g = c.createGain();
            g.gain.value = vol;
            g.connect(geral);
            return [nome, g];
          })
        );
      }
      return barramentos[tipo];
    }

    // falas do locutor: a lista do que existe vem do tempos.json (assim não pede arquivo que não há)
    function carregarTempos() {
      tempos ??= fetch(PASTA_VOZ + "tempos.json")
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}));
      return tempos;
    }
    async function carregar(nome) {
      const lista = await carregarTempos();
      if (!lista[nome]) return null;
      if (!buffers.has(nome))
        buffers.set(
          nome,
          fetch(`${PASTA_VOZ}${nome}.wav`)
            .then((r) => r.arrayBuffer())
            .then((b) => obterContexto().decodeAudioData(b))
            .catch(() => null)
        );
      return buffers.get(nome);
    }
    // toca a fala e devolve, em ms, quando a voz termina (null se não há fala ou o som está desligado)
    async function falar(nome) {
      if (!ligado) return null;
      const buffer = await carregar(nome);
      const c = contexto();
      if (!buffer || !c) return null;
      const fonte = c.createBufferSource();
      fonte.buffer = buffer;
      fonte.connect(saida("voz"));
      fonte.onended = () => tocando.delete(fonte);
      tocando.add(fonte);
      fonte.start();
      const t = (await carregarTempos())[nome];
      return Math.round((t?.fimFala ?? buffer.duration) * 1000);
    }

    // músicas: cada tela pode ter a sua, tocando sem parar enquanto o jogador estiver nela.
    // A entrada toca uma vez e depois o trecho entre inicioLoop e fimLoop (trilhas.json) se
    // repete sem emenda; ao trocar de tela, a música some suavemente.
    const PASTA_MUSICA = "audio/musica/";
    let pontosLoop = null;
    let trilhaAtual = null; // { nome, fonte, ganho }
    let trilhaPedida = null;
    function carregarMusica(nome) {
      pontosLoop ??= fetch(PASTA_MUSICA + "trilhas.json")
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}));
      const chave = "musica:" + nome;
      if (!buffers.has(chave))
        buffers.set(
          chave,
          fetch(`${PASTA_MUSICA}${nome}.mp3`)
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
            .then((b) => obterContexto().decodeAudioData(b))
            .catch(() => null)
        );
      return buffers.get(chave);
    }
    function tocarTrilha(nome, buffer, pontos) {
      const c = contexto();
      if (!c) return;
      const ganho = c.createGain();
      ganho.gain.value = pontos?.volume ?? 1; // iguala o volume entre as faixas
      ganho.connect(saida("musica"));
      const fonte = c.createBufferSource();
      fonte.buffer = buffer;
      fonte.loop = true;
      if (pontos) {
        fonte.loopStart = pontos.inicioLoop;
        fonte.loopEnd = pontos.fimLoop;
      }
      fonte.connect(ganho);
      fonte.start();
      trilhaAtual = { nome, fonte, ganho };
    }
    function pararTrilha(fade = 0.8) {
      const a = trilhaAtual;
      if (!a) return;
      trilhaAtual = null;
      const t = ctx.currentTime;
      a.ganho.gain.setValueAtTime(a.ganho.gain.value, t);
      a.ganho.gain.linearRampToValueAtTime(0, t + fade);
      a.fonte.stop(t + fade + 0.05);
      a.fonte.onended = () => a.ganho.disconnect();
    }
    // K.O.: corta a música na hora e toca a batida final ("TUM, du-du DUM!", que acaba seco);
    // devolve em ms quando ela termina, ou null se não havia música tocando
    async function encerrarTrilha() {
      if (!trilhaAtual || !ligado) return null;
      return batida();
    }
    // a mesma batida, tocada uma vez: no K.O. e na entrada da tela de versus
    async function batida() {
      if (!ligado) return null;
      const buffer = await carregarMusica("fim");
      pararTrilha(0.04);
      trilhaPedida = null;
      const c = contexto();
      if (!buffer || !c) return null;
      const fonte = c.createBufferSource();
      fonte.buffer = buffer;
      fonte.connect(saida("musica"));
      fonte.onended = () => tocando.delete(fonte);
      tocando.add(fonte);
      fonte.start();
      return Math.round(buffer.duration * 1000);
    }
    async function trilha(nome) {
      trilhaPedida = nome;
      if (trilhaAtual?.nome === nome) return;
      pararTrilha();
      if (!nome || !ligado) return;
      const buffer = await carregarMusica(nome);
      const pontos = (await pontosLoop)[nome];
      if (buffer && ligado && trilhaPedida === nome && !trilhaAtual) tocarTrilha(nome, buffer, pontos);
    }

    function tom({ freq = 440, fim = freq, dur = 0.15, tipo = "square", vol = 0.06, atraso = 0 }) {
      const c = contexto();
      if (!c) return;
      const t = c.currentTime + atraso;
      const osc = c.createOscillator();
      const ganho = c.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, fim), t + dur);
      ganho.gain.setValueAtTime(vol, t);
      ganho.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(ganho).connect(saida("efeitos"));
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    function ruido({ dur = 0.12, vol = 0.18, corte = 1800, atraso = 0 }) {
      const c = contexto();
      if (!c) return;
      const t = c.currentTime + atraso;
      const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
      const dados = buffer.getChannelData(0);
      for (let i = 0; i < dados.length; i++) dados[i] = (Math.random() * 2 - 1) * (1 - i / dados.length);
      const fonte = c.createBufferSource();
      const filtro = c.createBiquadFilter();
      const ganho = c.createGain();
      fonte.buffer = buffer;
      filtro.type = "lowpass";
      filtro.frequency.value = corte;
      ganho.gain.setValueAtTime(vol, t);
      ganho.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      fonte.connect(filtro).connect(ganho).connect(saida("efeitos"));
      fonte.start(t);
    }

    return {
      get ligado() {
        return ligado;
      },
      alternar() {
        ligado = !ligado;
        localStorage.setItem("kortal:som", ligado ? "on" : "off");
        // desligar corta o que estiver tocando
        if (!ligado) {
          for (const f of tocando) f.stop();
          pararTrilha(0.3);
        } else if (trilhaPedida) trilha(trilhaPedida);
        return ligado;
      },
      falar,
      trilha,
      encerrarTrilha,
      batida,
      // corta a música na hora (sem o fade da troca de tela)
      cortarTrilha: () => (pararTrilha(0.04), (trilhaPedida = null)),
      // baixa e decodifica a música antes de precisar dela (decodificar não exige clique)
      prepararTrilha: (nome) => void carregarMusica(nome),
      // várias falas seguidas, cada uma entrando quando a voz da anterior termina
      async sequencia(nomes) {
        for (const n of nomes) {
          const ms = await falar(n);
          if (ms !== null) await new Promise((r) => setTimeout(r, ms + PAUSA_LOCUTOR));
        }
      },      // baixa e decodifica as falas antes da luta, para tocarem na hora certa
      preparar: (nomes) => nomes.forEach((n) => carregar(n)),
      navegar: () => tom({ freq: 660, dur: 0.05, vol: 0.03 }),
      confirmar: () => (tom({ freq: 520, fim: 1040, dur: 0.12, vol: 0.05 }), tom({ freq: 780, dur: 0.1, vol: 0.04, atraso: 0.08 })),
      golpe: () => (ruido({ dur: 0.1, corte: 1400 }), tom({ freq: 160, fim: 60, dur: 0.12, tipo: "sine", vol: 0.2 })),
      golpeForte: () => (ruido({ dur: 0.18, corte: 900, vol: 0.25 }), tom({ freq: 120, fim: 40, dur: 0.22, tipo: "sine", vol: 0.28 })),
      vento: () => ruido({ dur: 0.18, corte: 3500, vol: 0.06 }),
      especial: () => (tom({ freq: 220, fim: 880, dur: 0.3, tipo: "sawtooth", vol: 0.04 }), ruido({ dur: 0.25, corte: 2400, vol: 0.08, atraso: 0.1 })),
      defesa: () => tom({ freq: 300, fim: 420, dur: 0.18, tipo: "triangle", vol: 0.08 }),
      perigo: () => tom({ freq: 140, fim: 90, dur: 0.35, tipo: "sawtooth", vol: 0.05 }),
      cura: () => [523, 659, 784].forEach((f, i) => tom({ freq: f, dur: 0.12, tipo: "triangle", vol: 0.06, atraso: i * 0.08 })),
      nocaute: () => (tom({ freq: 400, fim: 50, dur: 0.8, tipo: "sawtooth", vol: 0.08 }), ruido({ dur: 0.5, corte: 600, vol: 0.2 })),
      gongo: () => (tom({ freq: 110, fim: 104, dur: 1.4, tipo: "sine", vol: 0.25 }), tom({ freq: 220, fim: 208, dur: 1, tipo: "sine", vol: 0.08 })),
      vitoria: () => [523, 659, 784, 1047].forEach((f, i) => tom({ freq: f, dur: 0.22, tipo: "square", vol: 0.05, atraso: i * 0.13 })),
      derrota: () => [392, 330, 262].forEach((f, i) => tom({ freq: f, dur: 0.3, tipo: "triangle", vol: 0.07, atraso: i * 0.22 })),
    };
  })();

  const btnSom = $("#btn-som");
  function rotularSom() {
    btnSom.setAttribute("aria-pressed", String(Som.ligado));
    btnSom.setAttribute("aria-label", Som.ligado ? "Som ligado: desligar" : "Som desligado: ligar");
  }
  btnSom.addEventListener("click", () => {
    Som.alternar();
    rotularSom();
    Som.confirmar();
  });
  rotularSom();

  /* ---------- tema (compartilhado com o portfólio) ---------- */
  const btnTema = $("#tema");
  function rotularTema() {
    const claro = html.getAttribute("data-theme") === "light";
    btnTema.setAttribute("aria-label", claro ? "Ativar tema escuro" : "Ativar tema claro");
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

  /* ---------- comunicação com a API ---------- */
  async function buscar(caminho, { metodo = "GET", corpo, token, tempo = 20000 } = {}) {
    const headers = {};
    if (corpo !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const resposta = await fetch(API + caminho, {
      method: metodo,
      headers,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: AbortSignal.timeout(tempo),
    });
    const tipo = resposta.headers.get("content-type") || "";
    const dados = tipo.includes("json") ? await resposta.json() : await resposta.text();
    return { status: resposta.status, dados };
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

  // se o token venceu, entra de novo e repete uma vez
  async function buscarAutenticado(caminho, opcoes = {}) {
    let r = await buscar(caminho, { ...opcoes, token: await obterToken() });
    if (r.status === 401) r = await buscar(caminho, { ...opcoes, token: await obterToken(true) });
    return r;
  }

  const status = $("#status");
  function mostrarStatus(tipo, texto) {
    status.dataset.estado = tipo;
    $(".status-texto", status).textContent = texto;
    status.title = texto;
  }

  // o plano gratuito desliga a API sem visitas: o primeiro pedido a acorda (~1 min)
  async function acordarServidor() {
    mostrarStatus("acordando", "Acordando a API…");
    const limite = Date.now() + 110000;
    while (Date.now() < limite) {
      try {
        const r = await buscar("/health", { tempo: 30000 });
        if (r.status === 200) {
          estado.online = true;
          mostrarStatus("online", "API no ar · lutas registradas");
          return true;
        }
      } catch (e) {
        /* ainda acordando ou sem rede */
      }
      await esperar(4000);
    }
    estado.online = false;
    mostrarStatus("offline", "Modo local · toque para tentar de novo");
    return false;
  }

  status.addEventListener("click", async () => {
    if (status.dataset.estado === "acordando") return;
    if (await acordarServidor()) sincronizarComApi();
  });

  /* ---------- dados ---------- */
  const ORDEM_SELECAO = [1, 5, 3, 4, 2, 6, 13, 7, 14, 10, 11, 12, 8, 9, 15];
  // onde cada cursor começa ao entrar na seleção: Sub-Husky para o jogador, Scorpermann para a CPU
  const INICIO_P1 = 1;
  const INICIO_P2 = 2;
  const indiceDe = (id) => Math.max(0, estado.lutadores.findIndex((l) => l.id === id));
  async function carregarReserva() {
    const r = await fetch("dados/torneio.json");
    const dados = await r.json();
    // ordem dos cards na seleção (5 por linha): Sub-Husky e Scorpermann nas pontas de cima,
    // Pit Kahn no centro, entre Shiba Tsung e Goro Bernardo
    const posicao = (l) => (ORDEM_SELECAO.indexOf(l.id) + 1 || 999);
    estado.lutadores = [...dados.lutadores].sort((a, b) => posicao(a) - posicao(b) || a.id - b.id);
    estado.arenas = dados.arenas;
    estado.finais = dados.finais || {};
    try {
      const imgs = await (await fetch("img/lutadores/disponiveis.json", { cache: "no-cache" })).json();
      imgs.forEach((f) => estado.imagens.add(f));
    } catch (e) {
      /* ainda sem ilustrações */
    }
    try {
      estado.poses = await (await fetch("img/lutadores/poses.json", { cache: "no-cache" })).json();
    } catch (e) {
      /* ainda sem folhas de personagem */
    }
  }

  // só atualiza os lutadores oficiais: cadastros feitos por terceiros na API não entram no jogo
  async function sincronizarComApi() {
    try {
      const r = await buscarAutenticado("/lutadores?limite=50&ordem=id");
      if (r.status === 200) {
        for (const l of r.dados.dados || []) {
          const local = estado.lutadores.find((x) => x.id === l.id);
          if (local) local.nivel_poder = l.nivel_poder;
        }
      }
      const a = await buscarAutenticado("/arenas");
      const lista = a.status === 200 ? a.dados.dados || a.dados : [];
      if (Array.isArray(lista)) {
        for (const arena of lista) {
          const local = estado.arenas.find((x) => x.id === arena.id);
          if (local) Object.assign(local, { nome: arena.nome, ambiente: arena.ambiente, nivel_perigo: arena.nivel_perigo });
        }
      }
    } catch (e) {
      /* segue com a reserva */
    }
    atualizarRankings();
    if (jogo.dataset.tela === "selecao") desenharSelecao();
  }

  async function buscarGolpes(l) {
    if (!estado.online) return;
    try {
      const r = await buscarAutenticado(`/lutadores/${l.id}/golpes`, { tempo: 8000 });
      if (r.status === 200 && r.dados.golpes?.length) l.golpes = r.dados.golpes;
    } catch (e) {
      /* usa os golpes da reserva */
    }
  }

  /* ---------- ranking do torneio ---------- */
  // cada modalidade tem o seu ranking na API (GET /pontuacoes/ranking); a tela inicial mostra
  // os 5 melhores do Imperador e o "ver completo" mostra os 10 melhores de cada uma
  const rosto = (l) => `img/rostos/${arquivoImagem(l)}`;
  const dataCurta = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
  };
  const formatarPontos = (n) => Number(n || 0).toLocaleString("pt-BR");

  async function atualizarRankings(modalidades = ORDEM_MODALIDADES) {
    if (!estado.online) return desenharRanking();
    await Promise.all(
      modalidades.map(async (m) => {
        try {
          const r = await buscarAutenticado(`/pontuacoes/ranking?modalidade=${m}&limite=10`, { tempo: 8000 });
          if (r.status === 200) estado.rankings[m] = r.dados.dados || [];
        } catch (e) {
          /* mantém o que já havia */
        }
      })
    );
    desenharRanking();
  }

  function itemDoRanking(p, destaque) {
    const l = estado.lutadores.find((x) => x.id === p.lutador?.id) || p.lutador || {};
    return `<li style="${l.reino ? corReino(l) : ""}" class="${destaque === p.id ? "destaque" : ""}">
      <span class="ranking-pos">${p.posicao}</span>
      ${l.id ? `<img class="ranking-rosto" src="${rosto(l)}" alt="" width="36" height="36" loading="lazy" />` : "<span></span>"}
      <span class="ranking-nome">${escapar(p.apelido)}<small>${escapar(l.nome || "")} · ${dataCurta(p.data)}${p.concluido ? "" : ` · ${p.adversarios_vencidos} ${p.adversarios_vencidos === 1 ? "vitória" : "vitórias"}`}</small></span>
      <span class="ranking-poder">${formatarPontos(p.pontos)}</span>
    </li>`;
  }

  function listaDoRanking(modalidade, limite, destaque) {
    const dados = estado.rankings[modalidade];
    if (!estado.online && !dados)
      return `<li class="ranking-vazio">${$("#status").dataset.estado === "acordando" ? "Acordando a API…" : "O ranking fica na API, que está dormindo agora."}</li>`;
    if (!dados) return `<li class="ranking-vazio">Carregando…</li>`;
    if (!dados.length) return `<li class="ranking-vazio">Ninguém pontuou ainda. Seja o primeiro!</li>`;
    return dados.slice(0, limite).map((p) => itemDoRanking(p, destaque)).join("");
  }

  function desenharRanking() {
    $("#ranking-lista").innerHTML = listaDoRanking("imperador", 5);
    $("#ranking-nota").textContent = estado.online
      ? "Os 5 melhores torneios na modalidade Imperador."
      : "Sem a API, o torneio roda, mas a pontuação não é gravada.";
    if ($("#modal-ranking").open) desenharRankingCompleto();
  }

  function desenharRankingCompleto() {
    $("#ranking-colunas").innerHTML = ORDEM_MODALIDADES.map(
      (m) => `<section class="ranking ranking-coluna">
        <h3>${MODALIDADES[m].nome} <small>${MODALIDADES[m].adversarios} adversários · ×${String(MODALIDADES[m].multiplicador).replace(".", ",")}</small></h3>
        <ol>${listaDoRanking(m, 10)}</ol>
      </section>`
    ).join("");
  }

  $("#btn-ranking-completo").addEventListener("click", () => {
    Som.confirmar();
    desenharRankingCompleto();
    $("#modal-ranking").showModal();
    atualizarRankings();
  });

  /* ---------- telas ---------- */
  // música de cada tela (as telas sem música ficam em silêncio); na luta, cada arena tem o seu tema
  // o tema da tela inicial também toca no resultado de cada luta, no fim do torneio e no final do personagem
  const MUSICA_DA_TELA = {
    titulo: "titulo",
    selecao: "selecao",
    arena: "selecao",
    destino: "selecao",
    resultado: "titulo",
    fim: "titulo",
    final: "titulo",
  };
  const MUSICA_DA_ARENA = { 1: "poco", 2: "templo", 3: "floresta", 4: "covil", 5: "fosso" };
  const musicaDaTela = (tela) => (tela === "luta" ? MUSICA_DA_ARENA[estado.arena?.id] : MUSICA_DA_TELA[tela]) ?? null;
  function irPara(tela) {
    jogo.dataset.tela = tela;
    Som.trilha(musicaDaTela(tela));
    $$(".tela").forEach((t) => t.classList.toggle("ativa", t.dataset.nome === tela));
    const alvo = $(`.tela[data-nome="${tela}"] [data-foco]`) || $(`.tela[data-nome="${tela}"] .btn-principal`);
    if (alvo && tela !== "luta") alvo.focus({ preventScroll: true });
  }

  function trocarFundoMenu() {
    $("#fundo-menu").innerHTML = Arenas.montar(sortear(estado.arenas).id);
  }

  /* ---------- seleção de lutadores ---------- */
  const grade = $("#grade-lutadores");

  // tamanho da palavra mais longa do nome: a fonte do card encolhe só quando ela não cabe
  const maiorPalavra = (nome) => Math.max(...nome.split(/\s+/).map((p) => p.length));

  function desenharSelecao() {
    grade.innerHTML = estado.lutadores
      .map((l, i) => {
        const marca = estado.p1?.id === l.id ? "p1" : estado.passo === "p2" && estado.p2?.id === l.id ? "p2" : "";
        return `<li role="none">
          <button class="card-lutador" role="option" type="button" style="${corReino(l)};--maior:${maiorPalavra(l.nome)}" data-i="${i}"
            aria-selected="${i === estado.cursor}" data-marca="${marca}"
            aria-label="${escapar(l.nome)}, ${escapar(l.raca)}, ${escapar(l.reino)}">
            <span class="card-figura">${figura(l)}</span>
            <span class="card-nome">${l.nome.split(/\s+/).map((p) => `<span>${escapar(p)}</span>`).join(" ")}</span>
          </button>
        </li>`;
      })
      .join("");
    const passo = estado.passo === "p1";
    const torneio = estado.modo === "torneio";
    const [r1, r2] = rotulosDaSelecao();
    $("#selecao-titulo").textContent = passo
      ? estado.doisJogadores ? "Jogador 1, escolha" : "Escolha seu lutador"
      : estado.doisJogadores ? "Jogador 2, escolha" : "Escolha o oponente";
    $("#selecao-passo").textContent = torneio ? "1 / 2" : passo ? "1 / 3" : "2 / 3";
    $("#btn-confirmar").disabled = !estado.lutadores[estado.cursor];
    desenharPrevia($("#previa-p1"), passo ? estado.lutadores[estado.cursor] : estado.p1, r1);
    desenharPrevia($("#previa-p2"), passo ? null : estado.lutadores[estado.cursor], r2);
  }

  const rotulosDaSelecao = () =>
    estado.modo === "torneio" ? ["Você", "Torre"] : estado.doisJogadores ? ["Jogador 1", "Jogador 2"] : ["Você", "Oponente"];

  function desenharPrevia(el, l, rotulo) {
    if (!l) {
      el.innerHTML = `<p class="previa-rotulo">${rotulo}</p><div class="previa-vazia" aria-hidden="true">?</div>`;
      el.removeAttribute("style");
      return;
    }
    el.setAttribute("style", corReino(l));
    el.innerHTML = `
      <p class="previa-rotulo">${rotulo}</p>
      <div class="previa-figura">${figura(l)}</div>
      <div class="previa-dados">
        <h3>${escapar(l.nome)}</h3>
        <p class="previa-raca"><span>${escapar(l.raca)}</span><span class="previa-reino">${escapar(l.reino)}</span></p>
        <div class="previa-poder" title="Nível de poder"><span style="width:${l.nivel_poder}%"></span><b>${l.nivel_poder}</b></div>
        <ul class="previa-golpes">${(l.golpes || []).map((g) => `<li><span>${escapar(g.nome)}</span><b>${g.dano}</b></li>`).join("")}</ul>
      </div>`;
  }

  function moverCursor(i) {
    const total = estado.lutadores.length;
    estado.cursor = (i + total) % total;
    desenharSelecao();
    $(`.card-lutador[data-i="${estado.cursor}"]`)?.focus({ preventScroll: true });
  }

  function confirmarLutador() {
    const l = estado.lutadores[estado.cursor];
    if (!l) return;
    Som.confirmar();
    if (estado.passo === "p1" && estado.modo === "torneio") {
      estado.p1 = l;
      abrirDestino();
    } else if (estado.passo === "p1") {
      estado.p1 = l;
      estado.passo = "p2";
      estado.cursor = indiceDe(INICIO_P2);
      desenharSelecao();
      $(`.card-lutador[data-i="${estado.cursor}"]`)?.focus({ preventScroll: true });
      if (matchMedia("(max-width: 900px)").matches) $(".tela-selecao").scrollTo({ top: 0, behavior: "smooth" });
    } else {
      estado.p2 = l;
      desenharArenas();
      irPara("arena");
    }
  }

  grade.addEventListener("click", (e) => {
    const card = e.target.closest(".card-lutador");
    if (!card || card.disabled) return;
    const i = Number(card.dataset.i);
    if (i === estado.cursor && matchMedia("(hover: hover)").matches) return confirmarLutador();
    Som.navegar();
    estado.cursor = i;
    desenharSelecao();
    $(`.card-lutador[data-i="${i}"]`)?.focus({ preventScroll: true });
  });
  grade.addEventListener("mouseover", (e) => {
    const card = e.target.closest(".card-lutador");
    if (!card || card.disabled || Number(card.dataset.i) === estado.cursor) return;
    estado.cursor = Number(card.dataset.i);
    $$(".card-lutador", grade).forEach((c) => c.setAttribute("aria-selected", String(c === card)));
    const l = estado.lutadores[estado.cursor];
    const [r1, r2] = rotulosDaSelecao();
    if (estado.passo === "p1") desenharPrevia($("#previa-p1"), l, r1);
    else desenharPrevia($("#previa-p2"), l, r2);
    $("#btn-confirmar").disabled = false;
  });

  $("#btn-confirmar").addEventListener("click", confirmarLutador);
  $("#btn-aleatorio").addEventListener("click", () => {
    const opcoes = estado.lutadores.map((_, i) => i);
    estado.cursor = sortear(opcoes);
    Som.navegar();
    desenharSelecao();
    $(`.card-lutador[data-i="${estado.cursor}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });

  function colunasDaGrade() {
    const cards = $$(".card-lutador", grade);
    if (!cards.length) return 1;
    const topo = cards[0].getBoundingClientRect().top;
    return cards.filter((c) => Math.abs(c.getBoundingClientRect().top - topo) < 4).length || 1;
  }

  /* ---------- arenas ---------- */
  function desenharArenas() {
    $("#grade-arenas").innerHTML = estado.arenas
      .map(
        (a, i) => `<li role="none">
          <button class="card-arena" role="option" type="button" data-i="${i}" ${i === 0 ? "data-foco" : ""}>
            <span class="card-arena-cena">${Arenas.montar(a.id, { animado: false })}</span>
            <span class="card-arena-info">
              <strong>${escapar(a.nome)}</strong>
              <span class="perigo" title="Perigo ${a.nivel_perigo} de 5">${"💀".repeat(a.nivel_perigo)}<span class="perigo-vazio">${"💀".repeat(5 - a.nivel_perigo)}</span></span>
              <small>${escapar(a.ambiente)}</small>
            </span>
          </button>
        </li>`
      )
      .join("");
  }

  function escolherArena(i) {
    estado.arena = estado.arenas[i];
    Som.confirmar();
    mostrarVersus();
  }

  $("#grade-arenas").addEventListener("click", (e) => {
    const card = e.target.closest(".card-arena");
    if (card) escolherArena(Number(card.dataset.i));
  });
  $("#btn-arena-aleatoria").addEventListener("click", () => escolherArena(Math.floor(Math.random() * estado.arenas.length)));

  /* ---------- torneio: destino e torre ---------- */
  const lutadorPorId = (id) => estado.lutadores.find((l) => l.id === id);
  function embaralhar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }

  // a torre vai do 1º adversário (base) ao último (topo, sempre o Pit Kahn)
  function montarTorre(chave, eu) {
    const m = MODALIDADES[chave];
    const chefes = Object.values(m.chefes);
    const torre = Array(m.adversarios).fill(null);
    for (const [pos, id] of Object.entries(m.chefes)) torre[pos - 1] = lutadorPorId(id);
    // no Imperador entram todos os 15, inclusive o próprio lutador (luta espelhada);
    // no Filhote e no Guerreiro o sorteio pula o lutador escolhido
    const sorteio = embaralhar(estado.lutadores.filter((l) => !chefes.includes(l.id) && (chave === "imperador" || l.id !== eu.id)));
    for (let i = 0; i < torre.length; i++) if (!torre[i]) torre[i] = sorteio.pop() || sortear(estado.lutadores);
    return torre;
  }

  const torres = {};
  let rostosCarregados = [];
  let destinoCursor = 2;

  function abrirDestino() {
    for (const m of ORDEM_MODALIDADES) torres[m] = montarTorre(m, estado.p1);
    // os rostos já vão baixando enquanto o jogador escolhe
    // (guardados numa lista para o navegador não descartar e pedir de novo)
    rostosCarregados = estado.lutadores.map((l) => Object.assign(new Image(), { src: rosto(l) }));
    desenharDestino();
    irPara("destino");
    focarDestino();
    if (Som.ligado) Som.prepararTrilha("torre");
  }

  function htmlTorre(lista, { vencidos = 0 } = {}) {
    // de cima para baixo: o último adversário no topo
    return lista
      .map((l, i) => ({ l, i }))
      .reverse()
      .map(
        ({ l, i }) => `<li class="torre-andar ${i < vencidos ? "vencido" : ""}" data-andar="${i}" style="${corReino(l)}" title="${i + 1}º · ${escapar(l.nome)}">
          <img src="${rosto(l)}" alt="" width="128" height="128" draggable="false" />
          <span class="andar-nome"><small>${i + 1}º</small>${escapar(l.nome)}</span>
        </li>`
      )
      .join("");
  }

  // na escolha, só os nomes das três modalidades, lado a lado; a torre só aparece depois
  function desenharDestino() {
    $("#destino-titulo").textContent = "Escolha seu destino";
    $("#destino-passo").textContent = "2 / 2";
    $("#destino-dica").hidden = false;
    $("#destino").dataset.fase = "escolha";
    $("#destino").innerHTML = ORDEM_MODALIDADES.map((chave, i) => {
      const m = MODALIDADES[chave];
      return `<button class="coluna-destino" type="button" role="option" data-i="${i}" data-modalidade="${chave}" aria-selected="${i === destinoCursor}">
        <span class="coluna-cabeca">
          <strong>${m.nome}</strong>
          <small>${m.adversarios} adversários</small>
          <small>${m.continues} continues · pontos ×${String(m.multiplicador).replace(".", ",")}</small>
        </span>
      </button>`;
    }).join("");
  }

  function focarDestino() {
    $$(".coluna-destino").forEach((c, i) => c.setAttribute("aria-selected", String(i === destinoCursor)));
    $(`.coluna-destino[data-i="${destinoCursor}"]`)?.focus({ preventScroll: true });
  }

  $("#destino").addEventListener("click", (e) => {
    const coluna = e.target.closest(".coluna-destino");
    if (!coluna || $("#destino").dataset.fase !== "escolha") return;
    destinoCursor = Number(coluna.dataset.i);
    confirmarDestino();
  });
  $("#destino").addEventListener("mouseover", (e) => {
    const coluna = e.target.closest(".coluna-destino");
    if (!coluna || $("#destino").dataset.fase !== "escolha" || Number(coluna.dataset.i) === destinoCursor) return;
    destinoCursor = Number(coluna.dataset.i);
    Som.navegar();
    focarDestino();
  });

  function confirmarDestino() {
    const chave = ORDEM_MODALIDADES[destinoCursor];
    Som.confirmar();
    estado.torneio = {
      modalidade: chave,
      regra: MODALIDADES[chave],
      torre: torres[chave],
      indice: 0,
      pontos: 0,
      continues: 0,
      lutas: [],
    };
    mostrarTorre("descida");
  }

  // a torre da modalidade escolhida, ampliada: na descida, mostra a torre inteira, aproxima no
  // último adversário e desce devagar até o primeiro, com o rosto do jogador ao lado;
  // na subida (entre as lutas), sobe um andar a cada vitória
  async function mostrarTorre(tipo) {
    const t = estado.torneio;
    const destino = $("#destino");
    destino.dataset.fase = tipo;
    $("#destino-titulo").textContent = `Torneio ${t.regra.nome}`;
    $("#destino-passo").textContent = `Luta ${t.indice + 1} de ${t.regra.adversarios}`;
    $("#destino-dica").hidden = true;
    destino.innerHTML = `<div class="torre-placa">
        <strong>${t.regra.nome}</strong>
        <small>${formatarPontos(t.pontos)} pontos · ${t.regra.continues - t.continues} continues</small>
      </div>
      <div class="torre-janela">
        <div class="torre-trilho">
          <ol class="torre">${htmlTorre(t.torre, { vencidos: t.indice })}</ol>
          <img class="torre-jogador" src="${rosto(estado.p1)}" alt="${escapar(estado.p1.nome)}" width="64" height="64" />
        </div>
      </div>`;
    if (jogo.dataset.tela !== "destino") irPara("destino");
    Som.trilha("torre"); // a torre tem música própria, tanto na descida quanto na subida entre as lutas
    const janela = $(".torre-janela", destino);
    const trilho = $(".torre-trilho", destino);
    const jogador = $(".torre-jogador", destino);
    const andar = (i) => $(`.torre-andar[data-andar="${i}"]`, destino);
    const viva = () => destino.dataset.fase === tipo && jogo.dataset.tela === "destino";
    const curva = "cubic-bezier(.45,0,.35,1)";
    // câmera: escala e deslocamento do trilho; o jogador acompanha o andar
    const camera = (escala, y, ms) => {
      trilho.style.transition = ms ? `transform ${ms}ms ${curva}` : "none";
      trilho.style.transform = `translate(-50%, ${y}px) scale(${escala})`;
    };
    const focar = (i, ms) => {
      const alvo = andar(i);
      camera(1, janela.clientHeight / 2 - (alvo.offsetTop + alvo.offsetHeight / 2), ms);
      jogador.style.transition = ms ? `transform ${ms}ms ${curva}, opacity .4s` : "opacity .4s";
      jogador.style.transform = `translate(${alvo.offsetLeft - jogador.offsetWidth - 16}px, ${alvo.offsetTop + (alvo.offsetHeight - jogador.offsetHeight) / 2}px)`;
    };
    const devagar = (ms) => (reduzirMovimento ? 0 : ms);
    // a torre só aparece com os rostos prontos (no máximo 4 s de espera)
    trilho.style.opacity = "0";
    await Promise.race([Promise.all($$("img", trilho).map((img) => img.decode().catch(() => {}))), esperar(4000)]);
    if (!viva()) return;
    trilho.style.opacity = "1";

    if (tipo === "descida") {
      // 1) a torre inteira, reduzida para caber
      const altura = trilho.offsetHeight;
      const escala = Math.min(1, (janela.clientHeight - 16) / altura);
      jogador.style.opacity = "0";
      camera(escala, Math.max(8, (janela.clientHeight - altura * escala) / 2), 0);
      await esperar(devagar(1300));
      if (!viva()) return;
      // 2) aproxima no topo (o último adversário)
      focar(t.regra.adversarios - 1, devagar(1400));
      await esperar(devagar(1500));
      if (!viva()) return;
      jogador.style.opacity = "1";
      Som.navegar();
      await esperar(devagar(500));
      if (!viva()) return;
      // 3) desce devagar, andar por andar, até o primeiro adversário
      const ms = devagar(Math.max(3000, t.regra.adversarios * 520));
      focar(t.indice, ms);
      await esperar(ms);
    } else {
      focar(Math.max(0, t.indice - 1), 0);
      await esperar(devagar(700));
      if (!viva()) return;
      focar(t.indice, devagar(1300));
      await esperar(devagar(1300));
    }
    if (!viva()) return;
    andar(t.indice)?.classList.add("proximo");
    Som.confirmar();
    await esperar(reduzirMovimento ? 500 : 1300);
    if (!viva()) return;
    proximaLutaDoTorneio();
  }

  function proximaLutaDoTorneio() {
    const t = estado.torneio;
    estado.p2 = t.torre[t.indice];
    estado.dificuldade = t.regra.cpu;
    const fixa = ARENA_DO_CHEFE[estado.p2.id];
    // fora dos chefes, a arena sai sorteada (sem repetir a anterior)
    const outras = estado.arenas.filter((a) => a.id !== estado.arena?.id);
    estado.arena = (fixa && estado.arenas.find((a) => a.id === fixa)) || sortear(outras.length ? outras : estado.arenas);
    mostrarVersus();
  }

  // pontos de uma luta vencida, no estilo arcade (as rodadas perdidas não pontuam)
  function pontuarLuta(luta) {
    const rodadas = luta.rodadasP1;
    const itens = [
      ["Rodadas vencidas", rodadas.length * PONTOS.rodada],
      ["Vida que sobrou", rodadas.reduce((s, r) => s + r.vida, 0) * PONTOS.vida],
      ["Golpes acertados", Math.min(luta.p1.stats.acertos, PONTOS.maxAcertos) * PONTOS.acerto],
      ["Perfect", rodadas.filter((r) => r.perfeito).length * PONTOS.perfeito],
      ["Rapidez", rodadas.reduce((s, r) => s + Math.max(0, PONTOS.turnosRapidos - r.turnos), 0) * PONTOS.rapidez],
    ];
    return { itens, total: itens.reduce((s, [, v]) => s + v, 0) };
  }

  const pontosFinais = (t) => Math.round(t.pontos * t.regra.multiplicador);

  let relogioContinue = null;
  function pararContinue() {
    clearInterval(relogioContinue);
    relogioContinue = null;
  }

  // depois de cada luta do torneio: soma os pontos e decide o próximo passo
  function resultadoDoTorneio(venci) {
    const t = estado.torneio;
    const luta = estado.luta;
    const placar = $("#placar-torneio");
    const botoes = { proxima: $("#btn-proxima"), continuar: $("#btn-continuar"), encerrar: $("#btn-encerrar"), desistir: $("#btn-desistir") };
    Object.values(botoes).forEach((b) => (b.hidden = true));
    placar.hidden = false;

    if (venci) {
      const { itens, total } = pontuarLuta(luta);
      t.pontos += total;
      t.lutas.push({ adversario: estado.p2.id, pontos: total });
      t.indice++;
      const campeao = t.indice >= t.regra.adversarios;
      placar.innerHTML = `
        <p class="placar-titulo">Luta ${t.indice} de ${t.regra.adversarios} · ${escapar(t.regra.nome)}</p>
        <dl class="placar-itens">${itens.map(([nome, v]) => `<div><dt>${nome}</dt><dd>${formatarPontos(v)}</dd></div>`).join("")}</dl>
        <p class="placar-total">Esta luta <b>+${formatarPontos(total)}</b> · No torneio <b>${formatarPontos(t.pontos)}</b>
          <small>(×${String(t.regra.multiplicador).replace(".", ",")} no fim = ${formatarPontos(pontosFinais(t))})</small></p>`;
      (campeao ? botoes.encerrar : botoes.proxima).hidden = false;
      (campeao ? botoes.encerrar : botoes.proxima).focus({ preventScroll: true });
      return;
    }

    const restam = t.regra.continues - t.continues;
    if (restam <= 0) {
      placar.innerHTML = `<p class="placar-titulo">Fim de jogo</p>
        <p class="placar-total">Sem continues. Você venceu <b>${t.indice}</b> de ${t.regra.adversarios} adversários e fez <b>${formatarPontos(pontosFinais(t))}</b> pontos.</p>`;
      botoes.encerrar.hidden = false;
      botoes.encerrar.focus({ preventScroll: true });
      return;
    }
    // Continue? com contagem regressiva: refaz a mesma luta, mas custa 25% dos pontos
    let segundos = SEGUNDOS_DO_CONTINUE;
    const custo = Math.round(t.pontos * CUSTO_DO_CONTINUE);
    const desenhar = () => {
      placar.innerHTML = `<p class="placar-titulo">Continue?</p>
        <p class="continue-contagem" aria-live="off">${segundos}</p>
        <p class="placar-total">${restam} ${restam === 1 ? "continue restante" : "continues restantes"} · custa <b>${formatarPontos(custo)}</b> pontos (25%)</p>`;
    };
    desenhar();
    botoes.continuar.hidden = false;
    botoes.desistir.hidden = false;
    botoes.continuar.focus({ preventScroll: true });
    pararContinue();
    relogioContinue = setInterval(() => {
      if (jogo.dataset.tela !== "resultado") return pararContinue();
      segundos--;
      if (segundos <= 0) {
        pararContinue();
        fimDoTorneio();
        return;
      }
      Som.navegar();
      desenhar();
    }, 1000);
  }

  $("#btn-proxima").addEventListener("click", () => {
    Som.confirmar();
    mostrarTorre("subida");
  });
  $("#btn-continuar").addEventListener("click", () => {
    const t = estado.torneio;
    if (!t || t.continues >= t.regra.continues) return;
    pararContinue();
    t.continues++;
    t.pontos = Math.round(t.pontos * (1 - CUSTO_DO_CONTINUE));
    Som.confirmar();
    mostrarVersus();
  });
  $("#btn-encerrar").addEventListener("click", () => {
    const t = estado.torneio;
    if (t && t.indice >= t.regra.adversarios) mostrarFinal();
    else fimDoTorneio();
  });
  $("#btn-desistir").addEventListener("click", () => {
    pararContinue();
    fimDoTorneio();
  });

  /* ---------- torneio: o final do personagem ---------- */
  // quem vence a torre inteira ganha o epílogo do lutador, como nos finais de arcade;
  // vem da API (IA ou o final escrito) e, com ela dormindo, da cópia local dos finais
  async function mostrarFinal() {
    const t = estado.torneio;
    const eu = estado.p1;
    const sessao = (t.sessaoFinal = (t.sessaoFinal || 0) + 1);
    const viva = () => estado.torneio === t && t.sessaoFinal === sessao && jogo.dataset.tela === "final";
    $(".tela-final").dataset.resultado = "vitoria";
    $("#final-figura").setAttribute("style", corReino(eu));
    $("#final-figura").innerHTML = figura(eu);
    $("#final-lutador").textContent = `O final de ${eu.nome}`;
    $("#final-fonte").textContent = "";
    $("#final-titulo").textContent = "";
    $("#final-texto").textContent = "";
    $("#final-frase").textContent = "";
    irPara("final");
    Som.vitoria();

    $("#final-texto").classList.add("digitando");
    const final = t.epilogo || (t.epilogo = await pedirFinal(t, eu));
    if (!viva()) return;
    $("#final-fonte").textContent = final.fonte;
    $("#final-titulo").textContent = final.titulo;
    await digitarFinal(final.final, viva);
    if (viva()) $("#final-frase").textContent = `“${final.frase_final}”`;
  }

  async function pedirFinal(t, eu) {
    const adversarios = t.lutas.map((l) => l.adversario);
    if (estado.online) {
      try {
        const r = await buscarAutenticado("/finais", {
          metodo: "POST",
          corpo: { lutador_id: eu.id, modalidade: t.modalidade, adversarios, continues: t.continues, pontos: pontosFinais(t) },
        });
        if (r.status === 200 && r.dados?.final) {
          const ia = r.dados.modelo !== "simulado" && !r.dados.fallback;
          return { ...r.dados, fonte: ia ? "escrito pela IA da API" : "da API" };
        }
      } catch (e) {
        /* segue com o final local */
      }
    }
    return { ...finalLocal(t, eu, adversarios), fonte: "final local" };
  }

  // o mesmo final da API, montado aqui: a abertura conta a campanha e o resto vem da cópia local
  function finalLocal(t, eu, adversarios) {
    const nomes = adversarios.map((id) => lutadorPorId(id)?.nome).filter(Boolean);
    const inicio = t.continues === 0
      ? `Sem gastar um único continue, ${eu.nome} subiu os ${adversarios.length} andares da torre ${t.regra.nome}`
      : `Com ${t.continues} ${t.continues === 1 ? "continue" : "continues"} e muita teimosia, ${eu.nome} subiu os ${adversarios.length} andares da torre ${t.regra.nome}`;
    // os chefes do caminho, na ordem da torre (o último adversário fecha a frase)
    const chefes = nomes.slice(0, -1).filter((n) => ["Shiba Tsung", "Goro Bernardo", "Quan Chihuahua"].includes(n) && n !== eu.nome);
    const pelo = chefes.length
      ? ` ${chefes.length === 1 ? chefes[0] : `${chefes.slice(0, -1).join(", ")} e ${chefes.at(-1)}`} ${chefes.length === 1 ? "ficou" : "ficaram"} pelo caminho.`
      : "";
    const fim = adversarios.at(-1) === eu.id
      ? " No último andar, o desafiante mais perigoso tinha uma cara conhecida."
      : ` No último andar, ${nomes.at(-1)} caiu de vez.`;
    const base = estado.finais?.[eu.id] || {
      titulo: `${eu.nome}, campeão do torneio`,
      paragrafos: [`${eu.nome} volta para ${eu.reino} com o troféu, e o reino inteiro late em sua homenagem.`],
      frase: "Que vença o melhor focinho!",
    };
    return {
      titulo: base.titulo,
      final: [`${inicio} e fechou o torneio com ${formatarPontos(pontosFinais(t))} pontos.${pelo}${fim}`, ...base.paragrafos].join("\n\n"),
      frase_final: base.frase,
    };
  }

  async function digitarFinal(texto, viva) {
    const alvo = $("#final-texto");
    alvo.classList.add("digitando");
    alvo.textContent = "";
    if (reduzirMovimento) alvo.textContent = texto;
    else {
      for (const palavra of texto.split(/(\s+)/)) {
        if (!viva()) return;
        // Enter ou Continuar durante a digitação mostra o texto inteiro de uma vez
        if (alvo.dataset.pular) {
          alvo.textContent = texto;
          break;
        }
        alvo.textContent += palavra;
        alvo.scrollTop = alvo.scrollHeight;
        await esperar(/\n/.test(palavra) ? 420 : 38);
      }
    }
    delete alvo.dataset.pular;
    alvo.classList.remove("digitando");
  }

  // o primeiro clique só completa o texto; o segundo segue para a gravação no ranking
  $("#btn-final-continuar").addEventListener("click", () => {
    const alvo = $("#final-texto");
    if (alvo.classList.contains("digitando") && alvo.textContent) {
      alvo.dataset.pular = "1";
      return;
    }
    Som.confirmar();
    fimDoTorneio({ semSom: true });
  });

  /* ---------- torneio: fim e gravação no ranking ---------- */
  const CHAVE_APELIDO = "kortal:apelido";
  function fimDoTorneio({ semSom = false } = {}) {
    pararContinue();
    const t = estado.torneio;
    if (!t) return voltarAoTitulo();
    const campeao = t.indice >= t.regra.adversarios;
    t.final = pontosFinais(t);
    t.gravado = false;
    $(".tela-fim").dataset.resultado = campeao ? "vitoria" : "derrota";
    $("#fim-figura").setAttribute("style", corReino(estado.p1));
    $("#fim-figura").innerHTML = figura(estado.p1);
    $("#fim-selo").textContent = campeao ? "Campeão" : "Fim do torneio";
    $("#fim-titulo").textContent = campeao
      ? `${estado.p1.nome} conquista o torneio ${t.regra.nome}!`
      : `${estado.p1.nome} cai no ${t.indice + 1}º andar da torre ${t.regra.nome}`;
    $("#fim-numeros").innerHTML = `
      <div><dt>Pontos</dt><dd>${formatarPontos(t.final)}</dd></div>
      <div><dt>Adversários vencidos</dt><dd>${t.indice} / ${t.regra.adversarios}</dd></div>
      <div><dt>Continues</dt><dd>${t.continues} / ${t.regra.continues}</dd></div>
      <div><dt>Multiplicador</dt><dd>×${String(t.regra.multiplicador).replace(".", ",")}</dd></div>`;
    const form = $("#fim-form");
    const entrada = $("#fim-apelido");
    const pode = t.indice > 0;
    form.hidden = !pode;
    entrada.disabled = false;
    $("#btn-gravar").disabled = false;
    try {
      entrada.value = localStorage.getItem(CHAVE_APELIDO) || "";
    } catch (e) {
      entrada.value = "";
    }
    $("#fim-status").textContent = !estado.online ? "A API está dormindo: tente gravar daqui a pouco." : "";
    $("#fim-status").dataset.estado = "";
    $("#fim-ranking").innerHTML = pode ? "" : `<p class="ranking-nota">Vença pelo menos uma luta para entrar no ranking.</p>`;
    irPara("fim");
    trocarFundoMenu();
    if (!semSom) (campeao ? Som.vitoria : Som.derrota)();
    if (pode) entrada.focus({ preventScroll: true });
    else $("#btn-fim-novo").focus({ preventScroll: true });
  }

  $("#fim-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const t = estado.torneio;
    const status = $("#fim-status");
    const entrada = $("#fim-apelido");
    const apelido = entrada.value.trim().replace(/\s+/g, " ");
    if (!t || t.gravado) return;
    if (!apelido || apelido.length > 20 || !/^[\p{L}\p{N} ._-]+$/u.test(apelido)) {
      status.dataset.estado = "erro";
      status.textContent = "Use de 1 a 20 caracteres: letras, números, espaço, ponto, hífen ou sublinhado.";
      entrada.focus();
      return;
    }
    if (!estado.online && !(await acordarServidor())) {
      status.dataset.estado = "erro";
      status.textContent = "A API continua dormindo. Tente de novo em instantes.";
      return;
    }
    try {
      localStorage.setItem(CHAVE_APELIDO, apelido);
    } catch (erro) {
      /* sem armazenamento local */
    }
    $("#btn-gravar").disabled = true;
    status.dataset.estado = "enviando";
    status.textContent = "Gravando no ranking…";
    try {
      const r = await buscarAutenticado("/pontuacoes", {
        metodo: "POST",
        corpo: {
          apelido,
          modalidade: t.modalidade,
          lutador_id: estado.p1.id,
          pontos: t.final,
          adversarios_vencidos: t.indice,
          continues: t.continues,
        },
      });
      if (r.status === 201) {
        t.gravado = true;
        entrada.disabled = true;
        status.dataset.estado = "ok";
        status.innerHTML = `Gravado! <b>${escapar(apelido)}</b> ficou em <b>${r.dados.posicao}º</b> no ranking ${escapar(t.regra.nome)}.`;
        await atualizarRankings([t.modalidade]);
        $("#fim-ranking").innerHTML = `<section class="ranking"><h3>Ranking ${escapar(t.regra.nome)}</h3><ol>${listaDoRanking(t.modalidade, 10, r.dados.id)}</ol></section>`;
        return;
      }
      status.dataset.estado = "erro";
      status.textContent = `A API não gravou (${r.status}): ${r.dados?.erro || "erro desconhecido"}.`;
    } catch (erro) {
      status.dataset.estado = "erro";
      status.textContent = "Não foi possível falar com a API agora. Tente de novo.";
    }
    $("#btn-gravar").disabled = false;
  });

  $("#btn-fim-menu").addEventListener("click", () => voltarAoTitulo());
  $("#btn-fim-novo").addEventListener("click", () => {
    Som.confirmar();
    abrirTorneio();
  });

  /* ---------- versus ---------- */
  async function mostrarVersus() {
    const { p1, p2, arena } = estado;
    $("#versus").innerHTML = `
      <div class="versus-lado versus-p1" style="${corReino(p1)}">
        <div class="versus-figura">${figura(p1)}</div>
        <p class="versus-nome">${escapar(p1.nome)}</p>
        <p class="versus-raca">${escapar(p1.raca)} · ${escapar(p1.reino)}</p>
      </div>
      <div class="versus-meio">
        <span class="versus-vs">VS</span>
        <span class="versus-arena">${escapar(arena.nome)}</span>
      </div>
      <div class="versus-lado versus-p2" style="${corReino(p2)}">
        <div class="versus-figura">${figura(p2)}</div>
        <p class="versus-nome">${escapar(p2.nome)}</p>
        <p class="versus-raca">${escapar(p2.raca)} · ${escapar(p2.reino)}</p>
      </div>`;
    // a música da seleção corta seco e entra a batida "TUM, du-du DUM!" (uma vez só);
    // quando ela acaba, o locutor anuncia o versus
    Som.cortarTrilha();
    irPara("versus");
    if (MUSICA_DA_ARENA[arena.id] && Som.ligado) Som.prepararTrilha(MUSICA_DA_ARENA[arena.id]);
    const anuncio = (async () => {
      const b = await Som.batida();
      if (b !== null) await esperar(b);
      const ms = await Som.falar("versus");
      if (ms === null) Som.gongo();
      else await esperar(ms);
    })();
    await Promise.all([esperar(reduzirMovimento ? 1200 : 2600), anuncio, buscarGolpes(p1), buscarGolpes(p2)]);
    iniciarLuta();
  }

  /* ---------- luta ---------- */
  const multiplicadorPoder = (l) => 0.9 + limitar((l.nivel_poder - 75) / 25, 0, 1) * 0.2;

  function criarCombatente(l, lado) {
    return {
      l,
      lado,
      el: $(`#lutador-${lado}`),
      vida: REGRAS.vida,
      energia: REGRAS.energiaInicial,
      protegido: false,
      vitorias: 0,
      golpes: (l.golpes || []).slice(0, 2).map((g) => ({ ...g, custo: g.dano >= 14 ? 3 : 2 })),
      stats: { dano: 0, acertos: 0, tentativas: 0, especiais: {} },
    };
  }

  function iniciarLuta() {
    if (Som.ligado) Som.prepararTrilha("fim");
    Som.preparar(["round-1", "round-2", "round-final", "fight", "ko", "perfect", "risada", ...[estado.p1, estado.p2].map((l) => `wins-${slug(l.nome)}`)]);
    const luta = (estado.luta = {
      p1: criarCombatente(estado.p1, "p1"),
      p2: criarCombatente(estado.p2, "p2"),
      rodada: 1,
      ocupado: true,
      fim: false,
      // com 2 jogadores ninguém tem bônus de dano: os dois lados são gente
      doisJogadores: estado.doisJogadores,
      dificuldade: estado.doisJogadores ? { danoCpu: 1, esperteza: 0 } : DIFICULDADES[estado.dificuldade],
      vez: "p1",
      turnosRodada: 0,
      // rodadas vencidas pelo jogador 1 (vida que sobrou, perfect, turnos): base dos pontos do torneio
      rodadasP1: [],
    });
    $("#cenario-luta").innerHTML = Arenas.montar(estado.arena.id);
    $("#palco").classList.remove("em-combate");
    $("#hud-arena").textContent = estado.arena.nome;
    for (const c of [luta.p1, luta.p2]) {
      c.el.className = `lutador ${c.lado}`;
      c.el.setAttribute("style", `${corReino(c.l)};--escala:${ESCALA_NA_LUTA[c.l.id] || 1}`);
      const f = figuraDeLuta(c.l);
      c.el.innerHTML = `<div class="lutador-figura" style="${f.estilo}">${f.html}</div><div class="lutador-sombra"></div>`;
      c.el.classList.toggle("com-poses", Boolean(f.estilo));
      c.el.classList.toggle("com-derrotado", temPose(c, "derrotado"));
    }
    $("#registro").innerHTML = "";
    desenharHud();
    desenharAcoes();
    irPara("luta");
    comecarRodada();
  }

  async function comecarRodada() {
    const luta = estado.luta;
    Som.trilha(musicaDaTela("luta")); // depois de um K.O. a música da arena recomeça
    luta.vez = "p1";
    luta.turnosRodada = 0;
    $("#hud-rodada").textContent = `Rodada ${luta.rodada}`;
    registrar(`<b>Rodada ${luta.rodada}</b> em ${escapar(estado.arena.nome)}.`, "sistema");
    // o locutor chama a rodada; a última (os dois a uma vitória do título) é o "Final Round"
    const final = [luta.p1, luta.p2].every((c) => c.vitorias === REGRAS.rodadasParaVencer - 1);
    const chamada = await Som.falar(final ? "round-final" : `round-${luta.rodada}`);
    if (chamada === null) Som.gongo();
    // o "Fight!" entra logo que a voz termina, por cima do eco (anunciar já soma 180 ms ao sumir)
    await anunciar(final ? "Final Round" : `Round ${luta.rodada}`, chamada === null ? 1000 : chamada + PAUSA_LOCUTOR - 180);
    if (luta !== estado.luta) return;
    const luteJa = await Som.falar("fight");
    await anunciar("Fight!", luteJa === null ? 700 : Math.max(700, luteJa + 150), "destaque");
    if (luta !== estado.luta) return;
    // com os controles liberados, os lutadores trocam a respiração pelo balanço de luta
    $("#palco").classList.add("em-combate");
    luta.ocupado = false;
    desenharAcoes();
  }

  function desenharHud() {
    const luta = estado.luta;
    for (const c of [luta.p1, luta.p2]) {
      const el = $(`#hud-${c.lado}`);
      if (!el.dataset.pronto || el.dataset.id !== String(c.l.id)) {
        el.setAttribute("style", corReino(c.l));
        el.innerHTML = `
          <div class="hud-nome"><span>${escapar(c.l.nome)}</span><span class="hud-vitorias"></span></div>
          <div class="barra-vida" role="meter" aria-label="Vida de ${escapar(c.l.nome)}" aria-valuemin="0" aria-valuemax="100">
            <span class="vida-atraso"></span><span class="vida"></span><b class="vida-numero"></b>
          </div>
          <div class="energia" aria-label="Energia"></div>`;
        el.dataset.pronto = "1";
        el.dataset.id = String(c.l.id);
      }
      const pct = (c.vida / REGRAS.vida) * 100;
      $(".vida", el).style.width = `${pct}%`;
      $(".vida-atraso", el).style.width = `${pct}%`;
      $(".vida", el).dataset.nivel = pct > 50 ? "alto" : pct > 25 ? "medio" : "baixo";
      $(".vida-numero", el).textContent = c.vida;
      $(".barra-vida", el).setAttribute("aria-valuenow", c.vida);
      $(".energia", el).innerHTML =
        Array.from({ length: REGRAS.energiaMax }, (_, i) => `<i class="${i < c.energia ? "cheio" : ""}"></i>`).join("") +
        `<span class="energia-texto">${c.energia}/${REGRAS.energiaMax}</span>`;
      $(".hud-vitorias", el).innerHTML = Array.from({ length: REGRAS.rodadasParaVencer }, (_, i) =>
        `<i class="${i < c.vitorias ? "ganha" : ""}" aria-hidden="true"></i>`
      ).join("");
      c.el.classList.toggle("protegido", c.protegido);
      if (!c.poseTemporaria) aplicarPose(c, poseDeRepouso(c));
    }
  }

  // teclas de cada jogador: o 1 usa 1 a 5; com 2 jogadores, o 2 usa 6 a 0
  const TECLAS = { p1: ["1", "2", "3", "4", "5"], p2: ["6", "7", "8", "9", "0"] };
  const quemJoga = (luta) => (luta.doisJogadores && luta.vez === "p2" ? luta.p2 : luta.p1);

  function desenharAcoes() {
    const luta = estado.luta;
    const eu = quemJoga(luta);
    const teclas = TECLAS[eu.lado];
    const travado = luta.ocupado || luta.fim;
    $("#acoes").dataset.vez = luta.doisJogadores ? eu.lado : "";
    const vez = luta.doisJogadores
      ? `<p class="acoes-vez nome-${eu.lado}" role="status">Vez do Jogador ${eu.lado === "p1" ? 1 : 2} · ${escapar(eu.l.nome)}</p>`
      : "";
    const acoes = [
      { tipo: "soco", tecla: teclas[0], nome: "Soco", detalhe: `${REGRAS.soco.dano} · +1⚡` },
      { tipo: "chute", tecla: teclas[1], nome: "Chute", detalhe: `${REGRAS.chute.dano} · +1⚡` },
      { tipo: "defesa", tecla: teclas[2], nome: "Defesa", detalhe: `+${REGRAS.defesa.energia}⚡` },
      ...eu.golpes.map((g, i) => ({
        tipo: "especial",
        indice: i,
        tecla: teclas[3 + i],
        nome: g.nome,
        detalhe: `${g.dano} · ${g.custo}⚡`,
        falta: eu.energia < g.custo,
      })),
    ];
    $("#acoes").innerHTML = vez + acoes
      .map(
        (a) => `<button class="acao acao-${a.tipo}" type="button" data-tipo="${a.tipo}" ${a.indice !== undefined ? `data-indice="${a.indice}"` : ""}
          ${travado || a.falta ? "disabled" : ""} title="${a.falta ? "Energia insuficiente" : ""}">
          <kbd>${a.tecla}</kbd><span class="acao-nome">${escapar(a.nome)}</span><span class="acao-detalhe">${a.detalhe}</span>
        </button>`
      )
      .join("");
  }

  $("#acoes").addEventListener("click", (e) => {
    const btn = e.target.closest(".acao");
    if (!btn || btn.disabled) return;
    const acao = { tipo: btn.dataset.tipo };
    if (acao.tipo === "especial") acao.golpe = quemJoga(estado.luta).golpes[Number(btn.dataset.indice)];
    jogarTurno(acao);
  });

  function registrar(texto, classe = "") {
    const lista = $("#registro");
    lista.insertAdjacentHTML("beforeend", `<li class="${classe}">${texto}</li>`);
    while (lista.children.length > 30) lista.firstElementChild.remove();
    lista.scrollTop = lista.scrollHeight;
  }

  async function anunciar(texto, ms = 1000, classe = "") {
    const el = $("#locutor");
    el.className = `locutor ${classe}`;
    el.textContent = texto;
    void el.offsetWidth;
    el.classList.add("visivel");
    await esperar(reduzirMovimento ? Math.min(ms, 700) : ms);
    el.classList.remove("visivel");
    await esperar(180);
  }

  function animar(el, classe, ms) {
    el.classList.remove(classe);
    void el.offsetWidth;
    el.classList.add(classe);
    setTimeout(() => el.classList.remove(classe), ms);
  }

  function flutuar(alvo, texto, tipo) {
    const span = document.createElement("span");
    span.className = `flutuante flutuante-${tipo}`;
    span.textContent = texto;
    alvo.el.appendChild(span);
    setTimeout(() => span.remove(), 1100);
  }

  function projetil(atacante) {
    const palco = $("#palco");
    const p = document.createElement("span");
    p.className = `projetil projetil-${atacante.lado}`;
    p.setAttribute("style", corReino(atacante.l));
    palco.appendChild(p);
    setTimeout(() => p.remove(), 600);
  }

  async function jogarTurno(acao) {
    const luta = estado.luta;
    if (!luta || luta.ocupado || luta.fim) return;
    const atacante = quemJoga(luta);
    const alvo = atacante === luta.p1 ? luta.p2 : luta.p1;
    if (acao.tipo === "especial" && (!acao.golpe || atacante.energia < acao.golpe.custo)) return;
    luta.ocupado = true;
    desenharAcoes();

    await executar(atacante, alvo, acao);
    if (luta !== estado.luta) return;
    if (atacante === luta.p1) luta.turnosRodada++;
    if (luta.doisJogadores && atacante === luta.p1 && luta.p2.vida > 0) {
      // passa a vez para o jogador 2, que responde no mesmo teclado
      luta.vez = "p2";
      luta.ocupado = false;
      desenharAcoes();
      return;
    }
    luta.vez = "p1";
    if (!luta.doisJogadores && luta.p2.vida > 0) {
      await esperar(380);
      await executar(luta.p2, luta.p1, decidirCpu());
      if (luta !== estado.luta) return;
    }
    if (luta.p1.vida > 0 && luta.p2.vida > 0) await perigoDaArena();
    if (luta !== estado.luta) return;

    if (luta.p1.vida <= 0 || luta.p2.vida <= 0) {
      await fimDaRodada();
    } else {
      luta.ocupado = false;
      desenharAcoes();
    }
  }

  async function executar(atacante, alvo, acao) {
    const nome = `<b class="nome-${atacante.lado}">${escapar(atacante.l.nome)}</b>`;
    const nomeAlvo = `<b class="nome-${alvo.lado}">${escapar(alvo.l.nome)}</b>`;

    if (acao.tipo === "defesa") {
      atacante.protegido = true;
      atacante.energia = Math.min(REGRAS.energiaMax, atacante.energia + REGRAS.defesa.energia);
      animar(atacante.el, "defendendo", 600);
      posar(atacante, "defesa");
      Som.defesa();
      flutuar(atacante, "Defesa", "defesa");
      registrar(`${nome} entra em guarda e recupera energia.`);
      desenharHud();
      await esperar(560);
      return;
    }

    atacante.protegido = false;
    const especial = acao.tipo === "especial";
    const base = especial
      ? { nome: acao.golpe.nome, dano: acao.golpe.dano, variacao: REGRAS.especial.variacao, acerto: REGRAS.especial.acerto }
      : REGRAS[acao.tipo];

    if (especial) {
      atacante.energia -= acao.golpe.custo;
      const s = (atacante.stats.especiais[acao.golpe.id] ??= { vezes: 0, acertos: 0 });
      s.vezes++;
    } else {
      atacante.energia = Math.min(REGRAS.energiaMax, atacante.energia + 1);
    }
    atacante.stats.tentativas++;
    desenharHud();

    // corpo a corpo: avança até o rival, golpeia e volta; especial à distância: lança de onde está
    const perto = !especial || CORPO_A_CORPO.test(acao.golpe.nome);
    const pose = especial ? `especial-${atacante.golpes.indexOf(acao.golpe) + 1}` : acao.tipo;
    // rasteira: já sai na pose de onde está e desliza nela até o rival
    const desliza = especial && DESLIZANDO.test(acao.golpe.nome);
    // pisão: pula por cima, cai sobre o rival (que fica no chão), pisa duas vezes e volta pulando
    const pisao = especial && SALTO.test(acao.golpe.nome);
    // sequência: chega no rival e troca de pose a cada pancada (as Quatro Patadas do Goro)
    const sequencia = especial && !pisao && atacante.el.querySelector(`.pose[data-pose="${pose}"][data-sequencia]`)?.dataset.sequencia.split(",");
    const longo = pisao || Boolean(sequencia);
    const classe = pisao ? (PISAO.test(acao.golpe.nome) ? "pisando" : "agarrando") : sequencia ? "socando" : perto ? "avancando" : "especial";
    animar(atacante.el, classe, pisao ? 1700 : sequencia ? 1800 : perto ? 820 : 620);
    if (desliza) posar(atacante, pose, 540);
    if (pisao) posar(atacante, pose, 1680);
    // cada soco aparece por pouco tempo e o braço recolhe (volta à guarda) antes do próximo
    if (sequencia) sequencia.forEach((q, i) => setTimeout(() => posar(atacante, q, 190), 200 + i * 320));
    // roubo de alma: o efeito sai do rival e volta para o atacante, então a pose dura mais
    const voo = especial && !perto && atacante.el.querySelector(`.arremesso[data-pose="${pose}"]`);
    const volta = voo && voo.classList.contains("volta");
    if (!desliza && !longo) setTimeout(() => posar(atacante, pose, perto ? 420 : volta ? 760 : 520), perto ? 200 : 60);
    // golpe em dois quadros: prepara (martelo erguido) e, no impacto, troca para o golpe
    if (perto && !desliza && !longo && temPose(atacante, `${pose}-golpe`)) setTimeout(() => posar(atacante, `${pose}-golpe`, 300), 360);
    if (especial) {
      Som.especial();
      if (voo) {
        setTimeout(() => {
          animar(voo, "voando", volta ? 700 : 460);
        }, 60);
      } else if (!perto && !atacante.el.querySelector(`.pose[data-pose="${pose}"]`)) {
        // sem folha de personagem: a bola de energia genérica; com folha, o efeito já está na pose
        setTimeout(() => projetil(atacante), 200);
      }
    } else Som.vento();
    await esperar(pisao ? 470 : sequencia ? 260 : perto ? 380 : 460);

    if (Math.random() > base.acerto) {
      flutuar(alvo, "Errou!", "erro");
      animar(alvo.el, "esquivou", 420);
      registrar(`${nome} tenta ${especial ? `<i>${escapar(base.nome)}</i>` : base.nome === "Soco" ? "um soco" : "um chute"}, mas ${nomeAlvo} desvia.`);
      await esperar(pisao ? 1240 : sequencia ? 1540 : 480);
      return;
    }

    let dano = base.dano + Math.round((Math.random() * 2 - 1) * base.variacao);
    dano *= multiplicadorPoder(atacante.l);
    if (atacante.lado === "p2") dano *= estado.luta.dificuldade.danoCpu;
    const critico = Math.random() < REGRAS.critico;
    if (critico) dano *= 1.5;
    let defendeu = false;
    if (alvo.protegido) {
      dano *= especial ? REGRAS.defesa.reducaoEspecial : REGRAS.defesa.reducao;
      alvo.protegido = false;
      defendeu = true;
    }
    dano = Math.max(1, Math.round(dano));
    alvo.vida = Math.max(0, alvo.vida - dano);
    atacante.stats.dano += dano;
    atacante.stats.acertos++;
    if (especial) atacante.stats.especiais[acao.golpe.id].acertos++;

    animar(alvo.el, defendeu ? "bloqueou" : "atingido", 480);
    if (pisao && !defendeu) {
      // o rival fica no chão enquanto leva os dois pisões
      posar(alvo, temPose(alvo, "derrotado") ? "derrotado" : "dano", 790);
      // a pancada no chão só aparece quando o pé acerta: no pouso e em cada pisão
      const impacto = atacante.el.querySelector(`.arremesso.impacto[data-pose="${pose}"]`);
      if (impacto) animar(impacto, "voando", 300);
      for (const ms of [310, 620])
        setTimeout(() => {
          if (impacto) animar(impacto, "voando", 300);
          animar($("#palco"), "tremer", 300);
          animar(alvo.el, "atingido", 300);
          Som.golpe();
        }, ms);
    } else posar(alvo, defendeu ? "defesa" : "dano", pisao ? 790 : sequencia ? 1200 : 480);
    // cada pancada da sequência sacode o rival
    if (sequencia)
      for (let i = 1; i < sequencia.length; i++)
        setTimeout(() => {
          animar(alvo.el, defendeu ? "bloqueou" : "atingido", 220);
          Som.golpe();
        }, i * 320);
    if (critico || dano >= 15) animar($("#palco"), "tremer", 400);
    (critico || especial ? Som.golpeForte : Som.golpe)();
    flutuar(alvo, `-${dano}${critico ? "!" : ""}`, critico ? "critico" : "dano");

    const verbo = especial ? `acerta <i>${escapar(base.nome)}</i>` : base.nome === "Soco" ? "acerta um soco" : "acerta um chute";
    registrar(
      `${nome} ${verbo} em ${nomeAlvo}: <b class="dano">${dano}</b> de dano${critico ? " <em>(crítico!)</em>" : ""}${defendeu ? " (a defesa segurou parte)" : ""}.`,
      critico ? "critico" : ""
    );
    desenharHud();
    await esperar(pisao ? 1240 : sequencia ? 1540 : 520);
  }

  // o oponente: quanto maior a dificuldade, mais vezes ele joga "pensando"
  function decidirCpu() {
    const { p1: eu, p2: cpu, dificuldade } = estado.luta;
    const especiais = cpu.golpes.filter((g) => g.custo <= cpu.energia);
    if (Math.random() < dificuldade.esperteza) {
      if (eu.vida <= 6) return { tipo: "soco" };
      if (eu.protegido && cpu.energia < REGRAS.energiaMax) return { tipo: "defesa" };
      if (especiais.length) return { tipo: "especial", golpe: especiais.reduce((a, b) => (b.dano > a.dano ? b : a)) };
      if (cpu.vida < 35 && cpu.energia < 2) return { tipo: "defesa" };
      return { tipo: Math.random() < 0.55 ? "chute" : "soco" };
    }
    const opcoes = [{ tipo: "soco" }, { tipo: "soco" }, { tipo: "chute" }, { tipo: "defesa" }, ...especiais.map((g) => ({ tipo: "especial", golpe: g }))];
    return sortear(opcoes);
  }

  // o cenário também joga: arenas perigosas ferem; o quintal cura
  async function perigoDaArena() {
    const luta = estado.luta;
    const arena = estado.arena;
    const regra = Arenas.info(arena.id).perigo;
    const cura = regra.tipo === "cura";
    const chance = cura ? 0.12 : arena.nivel_perigo * 0.035;
    if (Math.random() > chance) return;

    if (cura) {
      const alvo = luta.p1.vida <= luta.p2.vida ? luta.p1 : luta.p2;
      const ganho = Math.min(6, REGRAS.vida - alvo.vida);
      if (ganho <= 0) return;
      alvo.vida += ganho;
      Som.cura();
      flutuar(alvo, `+${ganho}`, "cura");
      animar(alvo.el, "curado", 700);
      registrar(`🐾 ${sortear(regra.textos).replace("{alvo}", `<b class="nome-${alvo.lado}">${escapar(alvo.l.nome)}</b>`)} <b class="cura">+${ganho}</b> de vida.`, "arena");
    } else {
      const alvo = sortear([luta.p1, luta.p2]);
      const dano = Math.min(alvo.vida - 1, 2 + arena.nivel_perigo);
      if (dano <= 0) return;
      alvo.vida -= dano;
      Som.perigo();
      animar($("#palco"), "perigo", 600);
      animar(alvo.el, "atingido", 480);
      posar(alvo, "dano", 480);
      flutuar(alvo, `-${dano}`, "arena");
      registrar(`⚠ ${sortear(regra.textos).replace("{alvo}", `<b class="nome-${alvo.lado}">${escapar(alvo.l.nome)}</b>`)} <b class="dano">${dano}</b> de dano.`, "arena");
    }
    desenharHud();
    await esperar(650);
  }

  async function fimDaRodada() {
    const luta = estado.luta;
    const vencedor = luta.p1.vida > 0 ? luta.p1 : luta.p2;
    const perdedor = vencedor === luta.p1 ? luta.p2 : luta.p1;
    vencedor.vitorias++;
    if (vencedor === luta.p1) luta.rodadasP1.push({ vida: vencedor.vida, perfeito: vencedor.vida === REGRAS.vida, turnos: luta.turnosRodada });
    $("#palco").classList.remove("em-combate");
    perdedor.el.classList.add("nocaute");
    vencedor.venceu = true;
    vencedor.el.classList.add("venceu");
    posar(perdedor, poseDeRepouso(perdedor));
    posar(vencedor, poseDeRepouso(vencedor));
    desenharHud();
    registrar(`<b class="nome-${vencedor.lado}">${escapar(vencedor.l.nome)}</b> vence a rodada ${luta.rodada}!`, "sistema");
    // a música da arena para com a batida final e o locutor anuncia o K.O. no corte seco
    const fimMusica = await Som.encerrarTrilha();
    if (fimMusica !== null) await new Promise((r) => setTimeout(r, fimMusica));
    const ko = await Som.falar("ko");
    if (ko === null) Som.nocaute();
    else Som.golpeForte();
    await anunciar("K.O.!", ko === null ? 1300 : Math.max(1300, ko + 250), "nocaute");
    if (luta !== estado.luta) return;
    // o clássico "fulano wins" a cada vitória de rodada, com o vencedor parado na pose de vitória
    const wins = await Som.falar(`wins-${slug(vencedor.l.nome)}`);
    await anunciar(`${vencedor.l.nome} wins`, wins === null ? 1600 : Math.max(1600, wins + 400), "destaque");
    if (luta !== estado.luta) return;
    // rodada vencida sem perder vida nenhuma
    if (vencedor.vida === REGRAS.vida) {
      const perfeito = await Som.falar("perfect");
      await anunciar("Perfect!", perfeito === null ? 1200 : Math.max(1200, perfeito + 300), "destaque");
      if (luta !== estado.luta) return;
    }
    // o imperador ri quando leva a luta
    if (vencedor.l.id === 7 && vencedor.vitorias >= REGRAS.rodadasParaVencer) {
      const riso = await Som.falar("risada");
      if (riso !== null) await esperar(riso + 200);
      if (luta !== estado.luta) return;
    }

    if (vencedor.vitorias >= REGRAS.rodadasParaVencer) return fimDaLuta(vencedor, perdedor);

    luta.rodada++;
    for (const c of [luta.p1, luta.p2]) {
      c.vida = REGRAS.vida;
      c.energia = REGRAS.energiaInicial;
      c.protegido = false;
      c.el.classList.remove("nocaute", "venceu");
      c.venceu = false;
      posar(c, poseDeRepouso(c));
    }
    desenharHud();
    comecarRodada();
  }

  /* ---------- resultado ---------- */
  async function fimDaLuta(vencedor, perdedor) {
    const luta = estado.luta;
    luta.fim = true;
    const torneio = estado.modo === "torneio" && estado.torneio;
    // com 2 jogadores a tela mostra quem venceu; contra a CPU, sempre o jogador 1
    const venci = vencedor === luta.p1 || luta.doisJogadores;
    const eu = luta.doisJogadores ? vencedor : luta.p1;
    const outro = eu === luta.p1 ? luta.p2 : luta.p1;
    const precisao = eu.stats.tentativas ? Math.round((eu.stats.acertos / eu.stats.tentativas) * 100) : 0;
    const especiaisAcertados = Object.values(eu.stats.especiais).reduce((s, e) => s + e.acertos, 0);

    (venci ? Som.vitoria : Som.derrota)();
    $(".tela-resultado").dataset.resultado = venci ? "vitoria" : "derrota";
    $("#resultado-figura").setAttribute("style", corReino(eu.l));
    $("#resultado-figura").innerHTML = figura(eu.l);
    $("#resultado-selo").textContent = luta.doisJogadores
      ? `Jogador ${vencedor === luta.p1 ? 1 : 2} vence`
      : venci ? "Vitória" : "Derrota";
    $("#resultado-titulo").textContent = venci
      ? `${vencedor.l.nome} vence ${perdedor.l.nome} na arena ${estado.arena.nome}`
      : `${vencedor.l.nome} derrota ${eu.l.nome} na arena ${estado.arena.nome}`;
    $("#resultado-numeros").innerHTML = `
      <div><dt>Rodadas</dt><dd>${eu.vitorias} × ${outro.vitorias}</dd></div>
      <div><dt>Dano causado</dt><dd>${eu.stats.dano}</dd></div>
      <div><dt>Precisão</dt><dd>${precisao}%</dd></div>
      <div><dt>Especiais acertados</dt><dd>${especiaisAcertados}</dd></div>`;
    // no torneio, Revanche e Trocar dão lugar a Próxima luta, Continuar ou Ver resultado
    $(".tela-resultado").dataset.modo = torneio ? "torneio" : "amistosa";
    $("#btn-revanche").hidden = Boolean(torneio);
    $("#btn-trocar").hidden = Boolean(torneio);
    $("#placar-torneio").hidden = true;
    ["#btn-proxima", "#btn-continuar", "#btn-encerrar", "#btn-desistir"].forEach((b) => ($(b).hidden = true));
    irPara("resultado");
    trocarFundoMenu();
    if (torneio) resultadoDoTorneio(vencedor === luta.p1);

    // a luta continua sendo registrada na API (o vencedor ganha poder); a narração
    // de cada luta saiu: quem vence a torre inteira ganha o final do personagem
    await registrarCombate(vencedor);
  }

  async function registrarCombate(vencedor) {
    const luta = estado.luta;
    const el = $("#resultado-api");
    if (!estado.online) {
      el.dataset.estado = "local";
      el.textContent = "Modo local: a API está dormindo, então esta luta não foi registrada.";
      return null;
    }
    if (luta.p1.l.id === luta.p2.l.id) {
      // a API só registra combates entre lutadores diferentes
      el.dataset.estado = "local";
      el.textContent = "Luta espelhada: valeu a diversão, mas a API só registra lutas entre lutadores diferentes.";
      return null;
    }
    const golpes = [luta.p1, luta.p2].flatMap((c) =>
      Object.entries(c.stats.especiais)
        .filter(([id]) => Number(id) > 0)
        .map(([id, s]) => ({ golpe_id: Number(id), vezes: Math.min(50, s.vezes), acertos: Math.min(50, s.acertos) }))
    );
    el.dataset.estado = "enviando";
    el.textContent = "Registrando a luta na API…";
    try {
      const r = await buscarAutenticado("/combates", {
        metodo: "POST",
        corpo: {
          arena_id: estado.arena.id,
          lutador1_id: luta.p1.l.id,
          lutador2_id: luta.p2.l.id,
          vencedor_id: vencedor.l.id,
          golpes,
        },
      });
      if (r.status === 201) {
        const ganho = r.dados.ganho_poder ?? 0;
        vencedor.l.nivel_poder = Math.min(100, vencedor.l.nivel_poder + ganho);
        el.dataset.estado = "ok";
        el.innerHTML = `Luta registrada na API: <b>combate #${r.dados.id}</b>.`;
        return r.dados.id;
      }
      el.dataset.estado = "erro";
      el.textContent = `A API não registrou a luta (${r.status}): ${r.dados?.erro || "erro desconhecido"}.`;
    } catch (e) {
      el.dataset.estado = "erro";
      el.textContent = "Não foi possível falar com a API agora. A luta valeu, mas não foi registrada.";
    }
    return null;
  }

  $("#btn-revanche").addEventListener("click", () => {
    Som.confirmar();
    mostrarVersus();
  });
  $("#btn-trocar").addEventListener("click", () => abrirSelecao());
  $("#btn-menu").addEventListener("click", () => voltarAoTitulo());
  $("#btn-pausa").addEventListener("click", () => {
    const aviso = estado.modo === "torneio" ? "Sair da luta? O torneio termina sem ir para o ranking." : "Sair da luta? Ela não será registrada.";
    if (confirm(aviso)) voltarAoTitulo();
  });

  /* ---------- navegação ---------- */
  function abrirSelecao(falas = ["escolha"]) {
    Som.sequencia(falas);
    estado.luta = null;
    estado.passo = "p1";
    estado.cursor = indiceDe(INICIO_P1);
    desenharSelecao();
    irPara("selecao");
    trocarFundoMenu();
    $(`.card-lutador[data-i="${estado.cursor}"]`)?.focus({ preventScroll: true });
  }

  function voltarAoTitulo() {
    tituloFalado = false;
    setTimeout(falarTitulo, 300);
    pararContinue();
    estado.luta = null;
    estado.torneio = null;
    atualizarRankings();
    irPara("titulo");
    trocarFundoMenu();
  }

  // torneio: escolhe o lutador e depois o destino (a dificuldade vem da modalidade)
  function abrirTorneio() {
    estado.modo = "torneio";
    estado.doisJogadores = false;
    estado.torneio = null;
    abrirSelecao();
  }
  $("#btn-torneio").addEventListener("click", () => {
    Som.confirmar();
    abrirTorneio();
  });

  // amistosa: contra a CPU (com dificuldade) ou 2 jogadores no mesmo teclado; não vale ranking
  const modalAmistosa = $("#modal-amistosa");
  const atualizarAmistosa = () => {
    const humano = $('input[name="oponente"]:checked', modalAmistosa).value === "humano";
    $("#amistosa-dificuldade").hidden = humano;
    $("#amistosa-2p").hidden = !humano;
  };
  modalAmistosa.addEventListener("change", atualizarAmistosa);
  $("#btn-amistosa").addEventListener("click", () => {
    Som.confirmar();
    atualizarAmistosa();
    modalAmistosa.showModal();
  });
  modalAmistosa.addEventListener("close", () => {
    if (modalAmistosa.returnValue !== "ok") return;
    estado.modo = "amistosa";
    estado.torneio = null;
    estado.doisJogadores = $('input[name="oponente"]:checked', modalAmistosa).value === "humano";
    estado.dificuldade = $('input[name="dificuldade"]:checked', modalAmistosa).value;
    Som.confirmar();
    abrirSelecao();
  });
  // "Kortal Mombat!" na tela inicial: o navegador só deixa tocar depois do primeiro clique ou tecla,
  // então a fala sai na primeira interação ali (menos o Começar, que já leva à seleção) e a cada volta
  // a música da seleção já vai baixando enquanto o jogador está no título
  // o tema do título é pedido já na abertura: com o áudio ainda bloqueado ele espera e começa no primeiro clique ou tecla
  setTimeout(() => Som.ligado && (Som.prepararTrilha("selecao"), Som.prepararTrilha("fim")), 1000);
  Som.trilha(musicaDaTela("titulo"));

  let tituloFalado = false;
  function falarTitulo(e) {
    if (tituloFalado || jogo.dataset.tela !== "titulo") return;
    if (e && (e.target.closest?.("#btn-torneio, dialog") || e.key === "Enter")) return;
    tituloFalado = true;
    Som.trilha(musicaDaTela("titulo"));
    Som.falar("titulo");
  }
  document.addEventListener("pointerdown", falarTitulo);
  document.addEventListener("keydown", falarTitulo);
  $("#btn-como-jogar").addEventListener("click", () => $("#modal-ajuda").showModal());

  $$("[data-voltar]").forEach((b) => b.addEventListener("click", voltar));
  function voltar() {
    const tela = jogo.dataset.tela;
    if (tela === "destino") {
      if ($("#destino").dataset.fase !== "escolha") return;
      estado.passo = "p1";
      estado.cursor = Math.max(0, estado.lutadores.indexOf(estado.p1));
      desenharSelecao();
      irPara("selecao");
      $(`.card-lutador[data-i="${estado.cursor}"]`)?.focus({ preventScroll: true });
    } else if (tela === "arena") {
      estado.passo = "p2";
      estado.cursor = indiceDe(INICIO_P2);
      desenharSelecao();
      irPara("selecao");
    } else if (tela === "selecao" && estado.passo === "p2") {
      estado.passo = "p1";
      estado.cursor = indiceDe(INICIO_P1);
      desenharSelecao();
      $(`.card-lutador[data-i="${estado.cursor}"]`)?.focus({ preventScroll: true });
    } else if (tela === "selecao") voltarAoTitulo();
  }

  document.addEventListener("keydown", (e) => {
    if ($$("dialog").some((d) => d.open) || e.ctrlKey || e.metaKey || e.altKey) return;
    const tela = jogo.dataset.tela;

    if (tela === "titulo" && e.key === "Enter" && !e.target.closest("a, button:not(#btn-torneio)")) {
      e.preventDefault();
      $("#btn-torneio").click();
    } else if (tela === "destino") {
      if (e.key === "Escape") return voltar();
      if ($("#destino").dataset.fase !== "escolha") return;
      const passos = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (passos[e.key]) {
        e.preventDefault();
        Som.navegar();
        destinoCursor = (destinoCursor + passos[e.key] + ORDEM_MODALIDADES.length) % ORDEM_MODALIDADES.length;
        focarDestino();
      } else if (e.key === "Enter") {
        e.preventDefault();
        confirmarDestino();
      }
    } else if (tela === "selecao") {
      const colunas = colunasDaGrade();
      const passos = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: colunas, ArrowUp: -colunas };
      if (passos[e.key]) {
        e.preventDefault();
        Som.navegar();
        moverCursor(estado.cursor + passos[e.key]);
      } else if (e.key === "Enter" && !e.target.closest("button:not(.card-lutador):not(#btn-confirmar)")) {
        e.preventDefault();
        confirmarLutador();
      } else if (e.key === "Escape") voltar();
    } else if (tela === "arena") {
      if (e.key === "Escape") voltar();
      const cards = $$(".card-arena");
      const i = cards.indexOf(document.activeElement);
      const passos = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (passos[e.key]) {
        e.preventDefault();
        Som.navegar();
        cards[(Math.max(0, i) + passos[e.key] + cards.length) % cards.length].focus();
      }
    } else if (tela === "luta") {
      // com 2 jogadores, cada um só joga com as suas teclas e na sua vez
      const luta = estado.luta;
      const vez = luta ? quemJoga(luta).lado : "p1";
      const n = TECLAS[vez].indexOf(e.key);
      if (n >= 0) {
        const btn = $$(".acao")[n];
        if (btn && !btn.disabled) {
          e.preventDefault();
          btn.click();
        }
      } else if (e.key === "Escape") $("#btn-pausa").click();
    } else if (tela === "resultado" && e.key === "Enter" && !e.target.closest("button")) {
      // Enter aciona o botão principal visível: Revanche, Próxima luta, Continuar ou Ver resultado
      const principal = $$(".tela-resultado .resultado-acoes .btn-principal").find((b) => !b.hidden);
      if (principal) {
        e.preventDefault();
        principal.click();
      }
    } else if (tela === "final" && e.key === "Enter" && !e.target.closest("button")) {
      // Enter completa o texto do final e, depois, segue para o ranking
      e.preventDefault();
      $("#btn-final-continuar").click();
    }
  });

  /* ---------- início ---------- */
  (async () => {
    await carregarReserva();
    desenharRanking();
    trocarFundoMenu();
    irPara("titulo");
    if (await acordarServidor()) sincronizarComApi();
  })();
})();
