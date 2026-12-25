/* =========================================================
   Kortal Mombat · arenas em SVG + CSS
   Cada arena é uma ilustração (img/arenas) encaixada numa cena
   1600x900 com o piso em y = 740; a cena vetorial fica como
   reserva para arenas sem ilustração. O piso fica em y = 740,
   onde os lutadores pisam. As animações (lanternas, tochas,
   olhos das árvores, torcida…) ficam no style.css; as
   partículas e a névoa são camadas por cima do SVG.
   ========================================================= */
(() => {
  "use strict";

  const repetir = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const aleatorio = (() => {
    // sequência fixa: a mesma arena sai sempre igual
    let s = 7;
    return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  })();

  /* ---------- 1 · O Poço ---------- */
  const poco = () => `
    <defs>
      <linearGradient id="poco-ceu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0d0418"/><stop offset=".55" stop-color="#36124f"/><stop offset="1" stop-color="#6d2162"/>
      </linearGradient>
      <radialGradient id="poco-lua"><stop offset=".6" stop-color="#f7e6c0"/><stop offset="1" stop-color="#f7e6c0" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#poco-ceu)"/>
    <g class="estrelas" fill="#fff">${repetir(40, () => `<circle cx="${Math.round(aleatorio() * 1600)}" cy="${Math.round(aleatorio() * 380)}" r="${(aleatorio() * 1.8 + 0.6).toFixed(1)}" style="--a:${(aleatorio() * 3).toFixed(1)}s"/>`)}</g>
    <circle cx="1240" cy="170" r="120" fill="url(#poco-lua)" opacity=".5"/>
    <circle cx="1240" cy="170" r="84" fill="#f4dfb4"/>
    <circle cx="1214" cy="150" r="14" fill="#e3c894"/><circle cx="1262" cy="196" r="9" fill="#e3c894"/>
    <circle cx="1090" cy="110" r="34" fill="#d06a5e"/>
    <path fill="#260f37" d="M0 600L130 460L240 560L370 390L480 540L620 420L770 580L910 440L1050 560L1190 410L1330 540L1470 450L1600 560V900H0Z"/>
    <path fill="#1a0a26" d="M0 680L180 590L330 650L520 560L700 660L880 590L1060 670L1260 580L1440 650L1600 600V900H0Z"/>
    ${[90, 340, 1190, 1440].map((x) => `
      <rect x="${x}" y="400" width="74" height="340" fill="#2c1b38"/>
      <rect x="${x - 10}" y="384" width="94" height="22" fill="#3b2649"/>
      <path d="M${x + 37} 384q-14-20 0-46q14 26 0 46Z" class="chama" fill="#b46cff"/>
      <circle cx="${x + 37}" cy="356" r="46" class="brilho-luz" fill="#b46cff" opacity=".18"/>`).join("")}
    <rect y="780" width="1600" height="120" fill="#090310"/>
    <path fill="#5a4a63" d="M0 900${repetir(54, (i) => `L${i * 30 + 15} ${808 + (i % 3) * 14}L${i * 30 + 30} 900`)}Z"/>
    <path fill="#8d7a96" opacity=".6" d="M0 900${repetir(54, (i) => `L${i * 30 + 15} ${808 + (i % 3) * 14}L${i * 30 + 19} 900`)}Z"/>
    <rect y="736" width="1600" height="46" fill="#58444f"/>
    <rect y="736" width="1600" height="7" fill="#806671"/>
    <path stroke="#3a2b33" stroke-width="3" d="${repetir(20, (i) => `M${i * 84 + 40} 744V782`)}"/>`;

  /* ---------- 2 · Templo Shaolin ---------- */
  const pagode = (x, espelho) => `
    <g transform="translate(${x} 0)${espelho ? " scale(-1 1)" : ""}">
      <rect x="-70" y="470" width="140" height="270" fill="#6b1d1d"/>
      <rect x="-50" y="560" width="100" height="180" fill="#3a0f0f"/>
      ${[[470, 190], [370, 160], [280, 130]].map(([y, w]) => `
        <path fill="#8e1b1b" d="M${-w} ${y}Q0 ${y - 70} ${w} ${y}Q${w * 0.55} ${y - 22} 0 ${y - 40}Q${-w * 0.55} ${y - 22} ${-w} ${y}Z"/>
        <rect x="${-w * 0.42}" y="${y}" width="${w * 0.84}" height="${y === 470 ? 0 : 100}" fill="#6b1d1d"/>`).join("")}
      <path d="M0 220v-50" stroke="#c99a3a" stroke-width="6"/>
    </g>`;

  const templo = () => `
    <defs>
      <linearGradient id="templo-ceu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f08a52"/><stop offset=".5" stop-color="#ffc98a"/><stop offset="1" stop-color="#fde6bf"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#templo-ceu)"/>
    <circle cx="800" cy="430" r="150" fill="#fff3cf" opacity=".85"/>
    <path fill="#c98a92" opacity=".75" d="M0 560L160 380L300 470L470 300L640 470L800 340L960 480L1130 320L1300 470L1450 380L1600 500V900H0Z"/>
    <path fill="#9b6177" d="M0 620L210 500L380 580L560 470L760 600L980 500L1180 590L1380 490L1600 590V900H0Z"/>
    ${pagode(180)}${pagode(1420, true)}
    <path d="M0 120Q800 300 1600 120" stroke="#3a1d10" stroke-width="3" fill="none"/>
    ${[220, 420, 620, 800, 980, 1180, 1380].map((x, i) => {
      const y = 120 + Math.sin((x / 1600) * Math.PI) * 90;
      return `<g transform="translate(${x} ${y.toFixed(0)})"><g class="lanterna" style="--a:${(i * 0.37).toFixed(2)}s">
        <path d="M0 0v22" stroke="#3a1d10" stroke-width="2"/>
        <circle cy="52" r="46" fill="#ffb347" opacity=".25" class="brilho-luz"/>
        <ellipse cy="52" rx="24" ry="30" fill="${i % 2 ? "#e0412b" : "#f0732b"}"/>
        <rect x="-12" y="20" width="24" height="6" fill="#3a1d10"/><rect x="-12" y="79" width="24" height="6" fill="#3a1d10"/>
      </g></g>`;
    }).join("")}
    ${[520, 1080].map((x) => `
      <rect x="${x - 40}" y="650" width="80" height="90" fill="#8a7a6a"/>
      <rect x="${x - 52}" y="640" width="104" height="16" fill="#a3927f"/>
      <path fill="#6f6255" d="M${x - 30} 640q-6-60 30-70q40 6 30 70Z"/>
      <circle cx="${x + 14}" cy="586" r="5" fill="#2b241e"/>`).join("")}
    <rect y="740" width="1600" height="160" fill="#b88a5e"/>
    <rect y="740" width="1600" height="8" fill="#d6a978"/>
    <path stroke="#9a6f48" stroke-width="3" d="M0 800H1600M0 860H1600${repetir(17, (i) => `M${i * 100 - 40} 748L${i * 130 - 260} 900`)}"/>`;

  /* ---------- 3 · Floresta Viva ---------- */
  const arvore = (x, larg, olhos) => `
    <g transform="translate(${x} 0)">
      <path fill="#1f150d" d="M${-larg} 740Q${-larg * 0.6} 500 ${-larg * 0.5} 300Q-40 200 -${larg * 1.8} 120L-${larg * 1.6} 100Q-20 170 0 240Q30 150 ${larg * 1.9} 80L${larg * 2} 110Q40 200 ${larg * 0.5} 300Q${larg * 0.6} 500 ${larg} 740Z"/>
      ${olhos ? `
        <g class="olho-arvore" style="--a:${(x % 7) * 0.5}s">
          <ellipse cx="-22" cy="430" rx="13" ry="8" fill="#ffd23f"/><ellipse cx="24" cy="430" rx="13" ry="8" fill="#ffd23f"/>
        </g>
        <path fill="#0a0604" d="M-34 500Q0 470 34 500Q30 560 0 566Q-30 560 -34 500Z"/>
        <path fill="#d8cfa8" d="M-24 500l6 14 6-14 6 14 6-14 6 14 6-14"/>` : ""}
    </g>`;

  const floresta = () => `
    <defs>
      <linearGradient id="flor-ceu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#050f0b"/><stop offset="1" stop-color="#173b28"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#flor-ceu)"/>
    <circle cx="820" cy="150" r="70" fill="#d9e8c4" opacity=".5"/>
    ${repetir(12, (i) => `<path fill="#10281b" d="M${i * 140 - 30} 740L${i * 140 + 10} ${300 + (i % 3) * 60}L${i * 140 + 50} 740Z"/>`)}
    ${arvore(130, 60, true)}${arvore(470, 40, false)}${arvore(1130, 45, false)}${arvore(1460, 62, true)}
    <rect y="740" width="1600" height="160" fill="#1b2b17"/>
    <rect y="740" width="1600" height="8" fill="#2c4424"/>
    <path stroke="#14200f" stroke-width="10" fill="none" stroke-linecap="round" d="M60 760Q160 800 260 770M1340 770Q1440 810 1560 765M700 820Q800 850 900 815"/>`;

  /* ---------- 4 · Covil de Goro ---------- */
  const osso = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})" fill="#d9ccb0">
      <rect x="-26" y="-5" width="52" height="10" rx="5"/><circle cx="-26" cy="-5" r="7"/><circle cx="-26" cy="5" r="7"/><circle cx="26" cy="-5" r="7"/><circle cx="26" cy="5" r="7"/></g>`;
  const cranio = (x, y) => `<g transform="translate(${x} ${y})" fill="#e3d6ba">
      <circle r="22"/><rect x="-13" y="12" width="26" height="16" rx="4"/>
      <circle cx="-8" cy="-2" r="6" fill="#2a1a10"/><circle cx="8" cy="-2" r="6" fill="#2a1a10"/></g>`;

  const covil = () => `
    <rect width="1600" height="900" fill="#120a06"/>
    <path fill="#2a1a11" d="M0 0H1600V900H0Z"/>
    <path fill="#1a0f09" d="M120 740Q140 200 800 150Q1460 200 1480 740Z"/>
    <path fill="#3a2516" d="M0 0H1600V90${repetir(20, (i) => `L${1600 - i * 80 - 40} ${110 + (i % 3) * 40}L${1600 - i * 80 - 80} 90`)}H0Z"/>
    <path fill="#4a2f1c" opacity=".6" d="M0 0H1600V60${repetir(16, (i) => `L${1600 - i * 100 - 50} ${80 + (i % 2) * 50}L${1600 - i * 100 - 100} 60`)}H0Z"/>
    ${[260, 1340].map((x) => `
      <circle cx="${x}" cy="380" r="160" class="brilho-luz" fill="#ff8c2a" opacity=".16"/>
      <path d="M${x} 470v-70" stroke="#4a3020" stroke-width="12"/>
      <path d="M${x - 16} 404h32l-6 14h-20Z" fill="#6b4a30"/>
      <path class="chama" fill="#ff9a2a" d="M${x} 404q-26-26 0-74q26 48 0 74Z"/>
      <path class="chama atraso" fill="#ffe27a" d="M${x} 404q-12-16 0-40q12 24 0 40Z"/>`).join("")}
    <path d="M520 0v200M1080 0v160" stroke="#5a4535" stroke-width="6" stroke-dasharray="14 6"/>
    <rect y="740" width="1600" height="160" fill="#3b2618"/>
    <rect y="740" width="1600" height="8" fill="#55392a"/>
    ${osso(110, 790, 20)}${osso(250, 840, -30)}${cranio(180, 760)}${osso(1400, 800, -15)}${cranio(1490, 770)}${osso(1290, 850, 35)}
    ${cranio(420, 720)}${osso(1180, 724, 10)}`;

  /* ---------- 5 · Fosso de Ácido ---------- */
  const acido = () => `
    <defs>
      <linearGradient id="acido-fundo" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#03100a"/><stop offset="1" stop-color="#0f3a1a"/>
      </linearGradient>
      <linearGradient id="acido-lago" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#9dff5a"/><stop offset="1" stop-color="#1e9e2e"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#acido-fundo)"/>
    <g fill="#24332b" stroke="#16211b" stroke-width="4">
      <rect x="0" y="180" width="1600" height="44"/><rect x="0" y="420" width="1600" height="30"/>
      <rect x="230" y="0" width="50" height="740"/><rect x="1310" y="0" width="50" height="740"/><rect x="760" y="0" width="34" height="420"/>
    </g>
    <g fill="#3d5246">${repetir(16, (i) => `<circle cx="${i * 100 + 50}" cy="202" r="6"/>`)}</g>
    <path d="M480 0v300M1100 0v240" stroke="#4b5a52" stroke-width="7" stroke-dasharray="16 7"/>
    <rect x="1088" y="236" width="24" height="30" fill="#4b5a52"/>
    <rect y="610" width="1600" height="290" fill="#39ff6a" opacity=".08" class="brilho-luz"/>
    <path d="M0 700H1600M0 660H1600" stroke="#55626b" stroke-width="8"/>
    <path stroke="#55626b" stroke-width="8" d="${repetir(17, (i) => `M${i * 100} 640V740`)}"/>
    <rect y="736" width="1600" height="52" fill="#4a5560"/>
    <rect y="736" width="1600" height="7" fill="#7a8794"/>
    <path stroke="#333c44" stroke-width="3" d="${repetir(32, (i) => `M${i * 50 + 25} 746l20 36`)}"/>
    <rect y="790" width="1600" height="110" fill="url(#acido-lago)"/>
    <path class="onda" fill="#c8ff8a" opacity=".6" d="M0 796${repetir(17, (i) => `Q${i * 100 + 50} ${786 + (i % 2) * 18} ${i * 100 + 100} 796`)}V808H0Z"/>`;

  /* ---------- 6 · Coliseu do Imperador ---------- */
  const coliseu = () => `
    <defs>
      <linearGradient id="col-ceu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a0707"/><stop offset=".55" stop-color="#9b2a18"/><stop offset="1" stop-color="#e88a3e"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#col-ceu)"/>
    <rect y="300" width="1600" height="440" fill="#5c3a28"/>
    <rect y="292" width="1600" height="16" fill="#7a5038"/>
    ${[330, 520].map((y) => repetir(16, (i) => `
      <path fill="#26140c" d="M${i * 100 + 18} ${y + 160}V${y + 40}Q${i * 100 + 50} ${y} ${i * 100 + 82} ${y + 40}V${y + 160}Z"/>
      <g class="torcida" style="--a:${((i * 0.29 + y / 400) % 1.4).toFixed(2)}s" fill="#120804">
        <circle cx="${i * 100 + 36}" cy="${y + 118}" r="11"/><circle cx="${i * 100 + 64}" cy="${y + 112}" r="11"/>
        <rect x="${i * 100 + 24}" y="${y + 126}" width="52" height="40" rx="14"/>
      </g>`)).join("")}
    <rect x="610" y="170" width="380" height="130" fill="#4a2a1a"/>
    <rect x="590" y="160" width="420" height="20" fill="#7a5038"/>
    <path fill="#d4a63a" d="M760 300V150Q800 70 840 150V300Z"/>
    <path fill="#8a1f2a" d="M774 300V170Q800 120 826 170V300Z"/>
    <circle cx="800" cy="112" r="10" fill="#ffe08a"/>
    ${[460, 1140].map((x, i) => `
      <g class="bandeira" style="--a:${i * 0.6}s">
        <path fill="${i ? "#5b2a8a" : "#a11d2a"}" d="M${x - 36} 300H${x + 36}V440L${x} 410L${x - 36} 440Z"/>
        <circle cx="${x}" cy="350" r="16" fill="none" stroke="#e8c26a" stroke-width="4"/>
      </g>`).join("")}
    <rect y="740" width="1600" height="160" fill="#c8955a"/>
    <rect y="740" width="1600" height="8" fill="#e0b078"/>
    <path stroke="#a87a45" stroke-width="3" fill="none" d="M100 820q80 20 180 0M1200 860q90 20 200 0M600 880q60 10 130 0"/>`;

  /* ---------- 7 · Quintal de Ralph & Teddy ---------- */
  const nuvem = (x, y, e, a) =>
    `<g class="nuvem" style="--a:${a}s"><g transform="translate(${x} ${y}) scale(${e})" fill="#fff">
      <ellipse cx="0" cy="0" rx="70" ry="34"/><ellipse cx="50" cy="-18" rx="50" ry="36"/><ellipse cx="100" cy="2" rx="60" ry="30"/></g></g>`;
  const rosto = (href, x, id, atraso) => `
    <g class="espiar" style="--a:${atraso}s">
      <clipPath id="${id}"><circle cx="${x}" cy="560" r="52"/></clipPath>
      <circle cx="${x}" cy="560" r="56" fill="#fff"/>
      <image href="${href}" x="${x - 52}" y="508" width="104" height="104" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/>
    </g>`;

  const quintal = () => `
    <defs>
      <linearGradient id="q-ceu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5fb8ff"/><stop offset="1" stop-color="#d6f0ff"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#q-ceu)"/>
    <g class="sol" transform="translate(190 150)">
      <g class="sol-raios" stroke="#ffd84a" stroke-width="10" stroke-linecap="round">${repetir(12, (i) => `<path d="M0 -96V-128" transform="rotate(${i * 30})"/>`)}</g>
      <circle r="74" fill="#ffd84a"/>
    </g>
    ${nuvem(520, 140, 1, 0)}${nuvem(1040, 210, 0.8, -14)}${nuvem(1350, 110, 1.1, -26)}
    ${[60, 1540].map((x) => `
      <rect x="${x - 22}" y="380" width="44" height="200" fill="#7a4f2e"/>
      <circle cx="${x}" cy="350" r="110" fill="#3f9a3a"/><circle cx="${x - 70}" cy="400" r="70" fill="#4fae44"/><circle cx="${x + 70}" cy="400" r="70" fill="#4fae44"/>`).join("")}
    ${rosto("../imagens/ralph-rosto.webp", 640, "q-ralph", 0)}
    ${rosto("../imagens/teddy-rosto.webp", 790, "q-teddy", 1.3)}
    <rect y="610" width="1600" height="16" fill="#e8dccb"/>
    <rect y="680" width="1600" height="16" fill="#e8dccb"/>
    ${repetir(33, (i) => `<path fill="#f7efe2" stroke="#d2c3ad" stroke-width="2" d="M${i * 50 + 6} 740V594L${i * 50 + 24} 574L${i * 50 + 42} 594V740Z"/>`)}
    <g transform="translate(1240 0)">
      <path fill="#c0392b" d="M-120 740V560H120V740Z"/>
      <path fill="#7a2a1e" d="M-150 572L0 450L150 572Z"/>
      <path fill="#2a1410" d="M-48 740V640Q0 590 48 640V740Z"/>
      <rect x="-40" y="520" width="80" height="22" rx="4" fill="#f2e3c8"/>
    </g>
    <rect y="740" width="1600" height="160" fill="#67b843"/>
    <path fill="#5aa83a" d="${repetir(16, (i) => `M${i * 100} 740h50v160h-50Z`)}"/>
    <rect y="740" width="1600" height="8" fill="#86d35c"/>
    <g transform="translate(360 790)"><ellipse rx="44" ry="16" fill="#9aa3ad"/><ellipse cy="-6" rx="36" ry="10" fill="#b87a3a"/></g>
    <circle cx="1010" cy="800" r="22" fill="#ff5a5a"/><path d="M990 800q20-14 40 0" stroke="#fff" stroke-width="4" fill="none"/>
    <path d="M500 860q30-20 60 0t60 0" stroke="#e0b25a" stroke-width="10" fill="none" stroke-linecap="round"/>`;

  /* ---------- catálogo ---------- */
  const ARENAS = {
    1: {
      slug: "poco", cena: poco, imagem: "arena-01-o-poco", piso: 700, nevoa: "rgba(170, 120, 230, .35)",
      particulas: { tipo: "brasa", qtd: 18, cor: "#c792ff" },
      perigo: { tipo: "dano", textos: ["Uma estaca do fosso raspa em {alvo}!", "A ponte balança e {alvo} quase cai no poço!"] },
    },
    2: {
      slug: "templo", cena: templo, imagem: "arena-02-templo-shaolin", piso: 705, nevoa: "rgba(255, 230, 200, .25)",
      particulas: { tipo: "petala", qtd: 22, cor: "#ffb3c7" },
      perigo: { tipo: "dano", textos: ["Uma lanterna despenca em cima de {alvo}!"] },
    },
    3: {
      slug: "floresta", cena: floresta, imagem: "arena-03-floresta-viva", piso: 712, nevoa: "rgba(120, 200, 140, .3)",
      particulas: { tipo: "vagalume", qtd: 16, cor: "#e8ff7a" },
      perigo: { tipo: "dano", textos: ["Uma árvore morde a cauda de {alvo}!", "Um galho chicoteia {alvo}!"] },
    },
    4: {
      slug: "covil", cena: covil, imagem: "arena-04-covil-de-goro", piso: 702, nevoa: "rgba(120, 70, 40, .3)",
      particulas: { tipo: "brasa", qtd: 20, cor: "#ffa040" },
      perigo: { tipo: "dano", textos: ["{alvo} tropeça nos ossos do covil!", "Uma estalactite cai em {alvo}!"] },
    },
    5: {
      slug: "acido", cena: acido, imagem: "arena-05-fosso-de-acido", piso: 690, nevoa: "rgba(140, 255, 120, .22)",
      particulas: { tipo: "bolha", qtd: 18, cor: "#b6ff7a" },
      perigo: { tipo: "dano", textos: ["O lago respinga ácido em {alvo}!"] },
    },
    6: {
      slug: "coliseu", cena: coliseu, imagem: "arena-06-coliseu-do-imperador", piso: 700, nevoa: "rgba(255, 170, 110, .2)",
      particulas: { tipo: "poeira", qtd: 14, cor: "#ffd9a0" },
      perigo: { tipo: "dano", textos: ["A torcida arremessa um osso em {alvo}!"] },
    },
    7: {
      slug: "quintal", cena: quintal, imagem: "arena-07-quintal-de-ralph-e-teddy", piso: 700, nevoa: null,
      particulas: { tipo: "folha", qtd: 12, cor: "#8fdc5a" },
      perigo: { tipo: "cura", textos: ["Ralph & Teddy trazem um petisco para {alvo}!"] },
    },
  };

  let copias = 0;

  function info(id) {
    return ARENAS[id] || ARENAS[6];
  }

  // monta a cena; com animado=false (miniaturas) fica sem partículas nem névoa e usa a imagem reduzida
  function montar(id, { animado = true } = {}) {
    const a = info(id);
    // ids únicos por cópia: gradientes de uma cópia oculta não pintam as outras
    const n = ++copias;
    // ilustração da arena: escalada para que o piso da imagem (a.piso, em px de 941) caia no y = 740 da cena
    const cena = a.imagem
      ? (() => {
          const alt = 990;
          const larg = Math.round((alt * 1672) / 941);
          const y = Math.min(0, Math.round(740 - (a.piso * alt) / 941));
          return `<rect width="1600" height="900" fill="#000"/><image href="img/arenas/${animado ? "" : "mini/"}${a.imagem}.webp" x="${Math.round((1600 - larg) / 2)}" y="${y}" width="${larg}" height="${alt}" preserveAspectRatio="xMidYMid slice"/>`;
        })()
      : a.cena().replace(/id="([\w-]+)"/g, `id="$1-${n}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${n})`);
    let partes = `<svg class="cena" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${cena}</svg>`;
    if (animado) {
      if (a.nevoa) partes += `<div class="nevoa" style="--nevoa:${a.nevoa}"></div>`;
      const p = a.particulas;
      partes += `<div class="particulas particulas-${p.tipo}" style="--p:${p.cor}">${repetir(p.qtd, () => {
        const esq = (Math.random() * 100).toFixed(1);
        const dur = (6 + Math.random() * 8).toFixed(1);
        const atraso = (-Math.random() * 14).toFixed(1);
        const tam = (3 + Math.random() * 5).toFixed(1);
        return `<i style="left:${esq}%;--d:${dur}s;--t:${atraso}s;--s:${tam}px"></i>`;
      })}</div>`;
    }
    return `<div class="cenario arena--${a.slug}">${partes}</div>`;
  }

  // pré-carrega as miniaturas (leves) para a tela de escolha da arena não abrir com cards vazios
  Object.values(ARENAS).forEach((a) => {
    if (a.imagem) new Image().src = `img/arenas/mini/${a.imagem}.webp`;
  });

  window.KortalArenas = { info, montar };
})();
