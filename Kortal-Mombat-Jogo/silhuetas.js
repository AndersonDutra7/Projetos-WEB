/* =========================================================
   Kortal Mombat · silhuetas provisórias dos lutadores
   Enquanto as ilustrações não chegam, cada lutador vira uma
   silhueta em SVG com a cara da raça: orelhas, focinho, porte,
   cauda e um acessório. O olho e o contorno brilham na cor do reino.
   Todas olham para a direita; o jogo espelha o lado do oponente.
   ========================================================= */
(() => {
  "use strict";

  // orelha: pontuda | grande | curta | caida | longa
  // focinho: curto | medio | longo · cauda: enrolada | reta | curta
  const FORMAS = {
    1: { orelha: "pontuda", focinho: "medio", cauda: "enrolada", porte: 1, extras: ["mascara"] },
    2: { orelha: "curta", focinho: "curto", cauda: "enrolada", porte: 0.86, extras: ["corrente"] },
    3: { orelha: "caida", focinho: "medio", cauda: "reta", porte: 1.06, extras: ["faixa"] },
    4: { orelha: "caida", focinho: "longo", cauda: "reta", porte: 1.02, extras: ["chapeu", "raios"] },
    5: { orelha: "pontuda", focinho: "medio", cauda: "enrolada", porte: 0.95, extras: ["leques"] },
    6: { orelha: "pontuda", focinho: "longo", cauda: "reta", porte: 0.97, extras: ["sais"] },
    7: { orelha: "longa", focinho: "curto", cauda: "enrolada", porte: 0.78, extras: ["chifres", "martelo"] },
    8: { orelha: "caida", focinho: "medio", cauda: "reta", porte: 1.1, extras: ["punhos"] },
    9: { orelha: "caida", focinho: "medio", cauda: "reta", porte: 0.92, extras: ["anel"] },
    10: { orelha: "caida", focinho: "longo", cauda: "curta", porte: 0.95, extras: ["topete", "laser"] },
    11: { orelha: "curta", focinho: "medio", cauda: "curta", porte: 1.08, extras: ["acido"] },
    12: { orelha: "longa", focinho: "curto", cauda: "enrolada", porte: 0.86, extras: ["chapeu", "lamina"] },
    13: { orelha: "pontuda", focinho: "medio", cauda: "enrolada", porte: 0.93, extras: ["cranio"] },
    14: { orelha: "caida", focinho: "medio", cauda: "reta", porte: 1.16, extras: ["quatroBracos", "barril"] },
    15: { orelha: "grande", focinho: "curto", cauda: "curta", porte: 0.72, extras: ["capuz", "caveiras"] },
  };
  const PADRAO = { orelha: "caida", focinho: "medio", cauda: "reta", porte: 1, extras: [] };

  let contador = 0;

  function orelhas(tipo) {
    switch (tipo) {
      case "pontuda":
        return '<polygon points="98,66 104,22 122,56"/><polygon points="114,56 128,24 138,62"/>';
      case "grande":
        return '<polygon points="94,70 90,12 124,52"/><polygon points="116,54 146,14 142,66"/>';
      case "curta":
        return '<polygon points="100,62 108,42 122,56"/><polygon points="118,56 130,40 136,60"/>';
      case "longa":
        return '<ellipse cx="100" cy="98" rx="11" ry="32" transform="rotate(12 100 98)"/>';
      default:
        return '<ellipse cx="102" cy="88" rx="10" ry="22" transform="rotate(16 102 88)"/>';
    }
  }

  function focinho(tipo) {
    const f = { curto: [141, 87, 12, 11], medio: [147, 87, 19, 11], longo: [153, 88, 25, 10] }[tipo] || [147, 87, 19, 11];
    const [cx, cy, rx, ry] = f;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/><circle cx="${cx + rx - 3}" cy="${cy - 4}" r="5.5"/>`;
  }

  function cauda(tipo) {
    if (tipo === "enrolada") return '<path class="traco" stroke-width="12" d="M80 170C46 162 46 118 74 126c16 5 10 24-2 20"/>';
    if (tipo === "curta") return '<path class="traco" stroke-width="13" d="M80 172q-16-2-22-16"/>';
    return '<path class="traco" stroke-width="11" d="M80 172Q46 170 28 140"/>';
  }

  // acessórios desenhados atrás do corpo
  function extrasAtras(extras) {
    let s = "";
    if (extras.includes("quatroBracos")) {
      s += '<path class="traco" stroke-width="17" d="M96 114Q78 74 94 44"/><circle cx="94" cy="40" r="11"/>';
      s += '<path class="traco" stroke-width="17" d="M120 112Q152 78 142 40"/><circle cx="142" cy="36" r="11"/>';
    }
    if (extras.includes("faixa")) {
      s += '<path class="brilho-traco" stroke-width="5" d="M95 64Q78 70 66 88M95 64Q80 80 74 100"/>';
    }
    return s;
  }

  // acessórios desenhados na frente do corpo
  function extrasFrente(extras) {
    let s = "";
    if (extras.includes("faixa")) s += '<path class="brilho-traco" stroke-width="7" d="M93 66Q118 56 144 64"/>';
    if (extras.includes("mascara")) s += '<path class="brilho-traco" stroke-width="9" d="M128 92Q148 100 168 90"/>';
    if (extras.includes("chapeu")) {
      s += '<path d="M70 60L119 26L170 60Q120 70 70 60Z"/>';
      if (extras.includes("lamina")) s += '<path class="brilho-traco" stroke-width="3" d="M70 60Q120 70 170 60"/>';
    }
    if (extras.includes("chifres")) {
      s += '<path class="traco" stroke-width="7" d="M104 56Q90 30 104 14"/><path class="traco" stroke-width="7" d="M130 54Q148 30 138 12"/>';
    }
    if (extras.includes("topete")) s += '<circle cx="110" cy="52" r="13"/><circle cx="125" cy="48" r="12"/><circle cx="98" cy="58" r="10"/>';
    if (extras.includes("capuz")) {
      s += '<path d="M86 96Q86 38 122 40Q156 42 152 78L142 76Q140 58 121 58Q102 60 102 98Z"/>';
    }
    if (extras.includes("barril")) {
      s += '<rect x="108" y="106" width="24" height="18" rx="5"/><path class="brilho-traco" stroke-width="2" d="M114 106v18M126 106v18"/>';
    }
    if (extras.includes("martelo")) {
      s += '<path class="traco" stroke-width="7" d="M162 112L180 6"/><rect x="156" y="-10" width="50" height="30" rx="5" transform="rotate(10 181 5)"/>';
      s += '<path class="brilho-traco" stroke-width="2" d="M160 2l44 8" transform="rotate(10 181 5)"/>';
    }
    if (extras.includes("leques")) {
      s += '<path class="leque" d="M161 106L198 80A44 44 0 0 1 194 132Z"/><path class="brilho-traco" stroke-width="1.5" d="M161 106l36-24M161 106l40-6M161 106l36 22"/>';
    }
    if (extras.includes("sais")) {
      s += '<path class="brilho-traco" stroke-width="4" d="M162 106L190 66M134 122L156 88"/>';
    }
    if (extras.includes("corrente")) {
      s += '<path class="brilho-traco corrente" stroke-width="3.5" d="M162 106Q186 126 196 94"/><polygon class="brilho" points="196,82 204,98 190,96"/>';
    }
    if (extras.includes("raios")) {
      s += '<path class="brilho-traco raio" stroke-width="3" d="M168 100l12-14-8 2 12-16M140 124l14 4-6 4 14 6"/>';
    }
    if (extras.includes("anel")) s += '<circle class="brilho-traco" stroke-width="4" cx="180" cy="98" r="12"/>';
    if (extras.includes("laser")) s += '<path class="laser" stroke-width="3" d="M132 72L200 64"/>';
    if (extras.includes("acido")) s += '<path class="brilho" d="M160 96q4 8 0 14q-4-6 0-14Z"/><circle class="brilho" cx="166" cy="116" r="2.5"/>';
    if (extras.includes("cranio")) {
      s += '<path class="brilho" d="M176 74q10 6 6 18q8-12 0-24q-2 8-6 6Z"/><circle class="brilho" cx="178" cy="98" r="10"/>';
      s += '<circle cx="174" cy="96" r="2.2"/><circle cx="182" cy="96" r="2.2"/>';
    }
    if (extras.includes("caveiras")) {
      s += '<circle class="brilho flutua" cx="176" cy="92" r="8"/><circle class="brilho flutua atraso" cx="34" cy="120" r="6"/>';
    }
    return s;
  }

  function svg(lutador = {}) {
    const forma = FORMAS[lutador.id] || PADRAO;
    const id = `sil-${++contador}`;
    const punho = forma.extras.includes("punhos") ? 15 : 11.5;
    const corOlho = forma.extras.includes("laser") ? "#ff3b3b" : "var(--cor-clara, #fff)";
    const escala = forma.porte;

    return `<svg class="silhueta" viewBox="0 -14 210 314" role="img" aria-label="Silhueta de ${lutador.nome || "lutador"}">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style="stop-color: color-mix(in srgb, var(--cor, #f2c14e) 42%, #0c0707)"/>
          <stop offset="0.55" style="stop-color: color-mix(in srgb, var(--cor, #f2c14e) 16%, #080404)"/>
          <stop offset="1" style="stop-color: #050303"/>
        </linearGradient>
      </defs>
      <g class="silhueta-corpo" fill="url(#${id})" stroke="url(#${id})" transform="translate(${100 - 100 * escala} ${294 - 294 * escala}) scale(${escala})">
        ${cauda(forma.cauda)}
        ${extrasAtras(forma.extras)}
        <path class="traco" stroke-width="24" d="M92 184Q78 230 66 284"/>
        <ellipse cx="60" cy="288" rx="15" ry="6.5"/>
        <path class="traco" stroke-width="17" d="M92 118Q108 150 132 124"/>
        <circle cx="134" cy="122" r="${punho}"/>
        <ellipse cx="103" cy="146" rx="31" ry="46" transform="rotate(8 103 146)"/>
        <path class="traco" stroke-width="24" d="M106 184Q128 228 138 284"/>
        <ellipse cx="146" cy="288" rx="15" ry="6.5"/>
        ${forma.extras.includes("capuz") ? "" : orelhas(forma.orelha)}
        <circle cx="118" cy="78" r="27"/>
        ${focinho(forma.focinho)}
        <path class="traco" stroke-width="19" d="M116 116Q150 146 160 110"/>
        <circle cx="161" cy="106" r="${punho + 0.5}"/>
        ${extrasFrente(forma.extras)}
        <ellipse class="olho" cx="128" cy="72" rx="4.6" ry="2.8" style="fill: ${corOlho}"/>
      </g>
    </svg>`;
  }

  window.KortalSilhuetas = { svg };
})();
