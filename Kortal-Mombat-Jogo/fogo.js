/* =========================================================
   Fogo da tela inicial: chamas que nascem no "MOMBAT",
   sobem por trás do "KORTAL" e se estreitam até envolver a moeda.
   Canvas com partículas em modo aditivo; pausa fora do título
   e não roda para quem pede menos movimento.
   ========================================================= */
(() => {
  const canvas = document.getElementById("fogo-titulo");
  if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  const jogo = document.getElementById("jogo");
  const marca = canvas.parentElement;
  const letreiro = marca.querySelector(".logo span + span"); // MOMBAT
  const moeda = marca.querySelector(".moeda");

  // manchas de luz pré-desenhadas, do miolo amarelo à fumaça vermelha
  const CORES = [
    [255, 214, 120],
    [255, 165, 55],
    [255, 105, 22],
    [205, 48, 10],
    [95, 16, 5],
  ];
  const sprites = CORES.map(([r, g, b]) => {
    const s = document.createElement("canvas");
    s.width = s.height = 64;
    const c = s.getContext("2d");
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grad.addColorStop(0.4, `rgba(${r},${g},${b},0.45)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
    return s;
  });

  let largura = 0;
  let altura = 0;
  let escala = 1;
  let base = { x0: 0, x1: 0, y: 0 }; // faixa onde as chamas nascem (o MOMBAT)
  let alvo = { x: 0, y: 0, r: 0 }; // a moeda
  let tamanho = 1; // acompanha o tamanho do letreiro
  let densidade = 1;

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const caixa = canvas.getBoundingClientRect();
    largura = caixa.width;
    altura = caixa.height;
    escala = dpr;
    const w = Math.round(largura * dpr);
    const h = Math.round(altura * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const l = letreiro.getBoundingClientRect();
    const m = moeda.getBoundingClientRect();
    base = { x0: l.left - caixa.left + l.width * 0.06, x1: l.right - caixa.left - l.width * 0.04, y: l.top - caixa.top + l.height * 0.45 };
    alvo = { x: m.left - caixa.left + m.width / 2, y: m.top - caixa.top + m.height / 2, r: m.width / 2 };
    tamanho = Math.max(0.75, l.height / 95);
    densidade = Math.min(1, Math.max(0.5, largura / 700)); // menos partículas em telas estreitas
  }

  const particulas = [];
  // todas sobem na mesma velocidade, mas vivem tempos diferentes: a maioria morre
  // baixa e só as línguas mais longas chegam à moeda (o desenho afunila como chama)
  const VIDA_LONGA = 110;
  function nascer() {
    const x = base.x0 + Math.random() * (base.x1 - base.x0);
    const subida = base.y - (alvo.y - alvo.r * 0.9);
    const vida = 35 + Math.random() ** 0.7 * (VIDA_LONGA + 20 - 35);
    particulas.push({
      x,
      y: base.y + (Math.random() - 0.5) * 10 * tamanho,
      x0: x,
      vy: (subida / VIDA_LONGA) * (0.85 + Math.random() * 0.3),
      vida,
      idade: 0,
      r: (9 + Math.random() * 10) * tamanho,
      fase: Math.random() * Math.PI * 2,
      onda: 0.8 + Math.random() * 1.6,
    });
  }

  let rodando = false;
  let ultimo = 0;
  let proximaMedida = 0;
  function quadro(t) {
    if (!rodando) return;
    const dt = Math.min(2.5, (t - (ultimo || t)) / 16.67); // em quadros de 60 fps
    ultimo = t;
    // remede a cada meio segundo: a tela entra animada, a fonte carrega depois, o celular gira
    if (t >= proximaMedida) {
      medir();
      proximaMedida = t + 500;
    }
    for (let i = 0; i < 13 * densidade * dt; i++) nascer();

    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    ctx.clearRect(0, 0, largura, altura);
    ctx.globalCompositeOperation = "lighter";
    for (let i = particulas.length - 1; i >= 0; i--) {
      const p = particulas[i];
      p.idade += dt;
      const k = p.idade / p.vida; // 0 → 1 ao longo da vida
      if (k >= 1) {
        particulas.splice(i, 1);
        continue;
      }
      p.y -= p.vy * dt;
      // quanto mais alto, mais perto do centro da moeda e mais tremulante
      const altura01 = Math.min(1, p.idade / VIDA_LONGA);
      const rumo = p.x0 + (alvo.x - p.x0) * Math.min(1, altura01 * 1.25);
      p.x = rumo + Math.sin(p.fase + p.idade * 0.11 * p.onda) * 7 * tamanho * (0.3 + altura01);
      const raio = p.r * (k < 0.15 ? 0.5 + k * 3.3 : 1 - (k - 0.15) * 0.8);
      const cor = Math.min(CORES.length - 1, Math.floor((altura01 * 0.6 + k * 0.4) * CORES.length));
      ctx.globalAlpha = (k < 0.12 ? k / 0.12 : 1 - k) * 0.34;
      ctx.drawImage(sprites[cor], p.x - raio * 0.8, p.y - raio * 1.6, raio * 1.6, raio * 3.2);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(quadro);
  }

  function ligar() {
    if (rodando) return;
    rodando = true;
    ultimo = 0;
    medir();
    requestAnimationFrame(quadro);
  }
  function desligar() {
    rodando = false;
    particulas.length = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  // só na tela inicial e com a aba visível
  const atualizar = () => (jogo.dataset.tela === "titulo" && !document.hidden ? ligar() : desligar());
  new MutationObserver(atualizar).observe(jogo, { attributes: true, attributeFilter: ["data-tela"] });
  document.addEventListener("visibilitychange", atualizar);
  new ResizeObserver(() => rodando && medir()).observe(marca);
  document.fonts?.ready.then(() => rodando && medir());
  atualizar();
})();
