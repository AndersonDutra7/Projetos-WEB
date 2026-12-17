/* =========================================================
   PetLife · interações da página
   Tema, menu, seção ativa, animações, dúvidas e agendamento
   (salvo no localStorage: "petlife:agenda").
   ========================================================= */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const html = document.documentElement;
  const reduzir = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }

  /* ---------- recados do Ralph e do Teddy ---------- */
  const CAES = {
    ralph: { nome: "Ralph", img: "img/ralph.webp" },
    teddy: { nome: "Teddy", img: "img/teddy.webp" },
  };

  function recado(quem, texto) {
    const cao = CAES[quem];
    const r = el("div", "recado");
    r.setAttribute("role", "status");
    const img = el("img");
    img.src = cao.img;
    img.alt = "";
    const p = el("p");
    p.append(el("strong", null, cao.nome), document.createTextNode(texto));
    r.append(img, p);
    const caixa = $("#recados");
    caixa.append(r);
    while (caixa.children.length > 2) caixa.firstElementChild.remove();
    setTimeout(() => {
      r.classList.add("saindo");
      setTimeout(() => r.remove(), 260);
    }, 5000);
  }

  /* ---------- tema (compartilhado com o portfólio) ---------- */
  const btnTema = $("#tema");
  function pintarTema() {
    const escuro = html.getAttribute("data-theme") === "dark";
    btnTema.setAttribute("aria-pressed", String(escuro));
    btnTema.setAttribute("aria-label", escuro ? "Ativar tema claro" : "Ativar tema escuro");
    btnTema.querySelector(".bi").className = "bi " + (escuro ? "bi-sun" : "bi-moon-stars");
    $('meta[name="theme-color"]').content = escuro ? "#e0754f" : "#ff9a6c";
  }
  btnTema.addEventListener("click", () => {
    const escuro = html.getAttribute("data-theme") !== "dark";
    html.setAttribute("data-theme", escuro ? "dark" : "light");
    try {
      localStorage.setItem("tema", escuro ? "dark" : "light");
    } catch {
      /* sem armazenamento: vale só nesta visita */
    }
    pintarTema();
  });

  /* ---------- topo e menu ---------- */
  const topo = $("#topo");
  const menu = $("#menu");
  const btnMenu = $("#abrir-menu");

  const aoRolar = () => topo.classList.toggle("rolou", scrollY > 8);
  window.addEventListener("scroll", aoRolar, { passive: true });

  function abrirMenu(abrir) {
    menu.classList.toggle("aberto", abrir);
    btnMenu.setAttribute("aria-expanded", String(abrir));
    btnMenu.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
    btnMenu.querySelector(".bi").className = "bi " + (abrir ? "bi-x-lg" : "bi-list");
  }
  btnMenu.addEventListener("click", () => abrirMenu(!menu.classList.contains("aberto")));
  menu.addEventListener("click", (e) => e.target.closest("a") && abrirMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("aberto")) {
      abrirMenu(false);
      btnMenu.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (menu.classList.contains("aberto") && !topo.contains(e.target)) abrirMenu(false);
  });

  // destaca no menu a seção visível
  const links = $$(".menu a");
  const secoes = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  const visiveis = new Map();
  const observadorSecoes = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((e) => visiveis.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
      let melhor = null;
      let maior = 0;
      visiveis.forEach((v, id) => {
        if (v > maior) {
          maior = v;
          melhor = id;
        }
      });
      links.forEach((a) => {
        if (melhor && a.getAttribute("href") === "#" + melhor) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    },
    { rootMargin: "-80px 0px -40% 0px", threshold: [0, 0.15, 0.3, 0.5, 0.75] }
  );
  secoes.forEach((s) => observadorSecoes.observe(s));

  /* ---------- animação de entrada ---------- */
  if ("IntersectionObserver" in window && !reduzir()) {
    const obs = new IntersectionObserver(
      (entradas) =>
        entradas.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visivel");
            obs.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" }
    );
    $$(".revelar").forEach((r, i) => {
      r.style.transitionDelay = (i % 4) * 70 + "ms";
      obs.observe(r);
    });
  } else {
    $$(".revelar").forEach((r) => r.classList.add("visivel"));
  }

  /* ---------- dúvidas ---------- */
  $("#lista-duvidas").addEventListener("click", (e) => {
    const b = e.target.closest("button[aria-expanded]");
    if (!b) return;
    const aberta = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(aberta));
    b.closest(".duvida").classList.toggle("aberta", aberta);
  });

  /* ---------- agendamento ---------- */
  const CHAVE = "petlife:agenda";
  const form = $("#agenda");
  const campos = {
    pet: $("#pet"),
    servico: $("#servico"),
    tutor: $("#tutor"),
    telefone: $("#telefone"),
    obs: $("#obs"),
  };
  const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const HORARIOS = [];
  for (let h = 8; h < 18; h++) {
    for (const m of ["00", "30"]) {
      if (h === 12 || (h === 13 && m === "00")) continue; // almoço
      HORARIOS.push(String(h).padStart(2, "0") + ":" + m);
    }
  }

  function lerAgenda() {
    try {
      const a = JSON.parse(localStorage.getItem(CHAVE));
      return Array.isArray(a) ? a.filter((c) => c && c.id && c.data && c.hora) : [];
    } catch {
      return [];
    }
  }
  let agenda = lerAgenda();
  function salvarAgenda() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(agenda));
    } catch {
      /* sem armazenamento */
    }
  }

  const chaveData = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  function deChave(k) {
    const [a, m, d] = k.split("-").map(Number);
    return new Date(a, m - 1, d);
  }

  // horários "ocupados" por outros clientes: sorteio fixo por dia e hora
  function ocupadoPorOutro(dia, hora) {
    let h = 0;
    for (const c of dia + hora) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h % 4 === 0;
  }

  function montarDias() {
    const caixa = $("#dias");
    caixa.replaceChildren();
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    let n = 0;
    while (n < 12) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0) continue; // domingo: só emergência
      const label = el("label");
      const input = el("input");
      input.type = "radio";
      input.name = "dia";
      input.value = chaveData(d);
      const span = el("span");
      span.append(el("small", null, SEMANA[d.getDay()]), el("b", null, String(d.getDate())), el("small", null, MESES[d.getMonth()]));
      label.setAttribute("aria-label", d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }));
      label.append(input, span);
      caixa.append(label);
      n++;
    }
  }

  function montarHoras() {
    const caixa = $("#horas");
    const dia = form.querySelector('input[name="dia"]:checked');
    const escolhida = form.querySelector('input[name="hora"]:checked');
    const antes = escolhida ? escolhida.value : "";
    caixa.replaceChildren();
    if (!dia) {
      caixa.append(el("p", "dica", "Escolha um dia para ver os horários livres."));
      return;
    }
    const ocupadosAqui = new Set(agenda.filter((c) => c.data === dia.value).map((c) => c.hora));
    let livres = 0;
    HORARIOS.forEach((hora) => {
      const label = el("label");
      const input = el("input");
      input.type = "radio";
      input.name = "hora";
      input.value = hora;
      const ocupado = ocupadoPorOutro(dia.value, hora) || ocupadosAqui.has(hora);
      input.disabled = ocupado;
      if (!ocupado && hora === antes) input.checked = true;
      if (!ocupado) livres++;
      label.title = ocupado ? "Horário ocupado" : "";
      label.append(input, el("span", null, hora));
      if (ocupado) label.setAttribute("aria-label", hora + ", ocupado");
      caixa.append(label);
    });
    if (!livres) caixa.prepend(el("p", "dica", "Todos os horários deste dia estão ocupados. Escolha outro dia."));
  }

  form.addEventListener("change", (e) => {
    if (e.target.name === "dia") {
      montarHoras();
      limparErro("dia");
    }
    if (e.target.name === "hora") limparErro("hora");
    if (e.target.name === "especie") limparErro("especie");
  });

  // máscara de telefone: (48) 99999-9999
  campos.telefone.addEventListener("input", () => {
    const d = campos.telefone.value.replace(/\D/g, "").slice(0, 11);
    let v = d;
    if (d.length > 2) v = "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length > 6) v = "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4);
    campos.telefone.value = v;
  });

  Object.entries(campos).forEach(([nome, c]) => c.addEventListener("input", () => limparErro(nome)));

  function erro(nome, msg) {
    const alvo = campos[nome] || $("#" + (nome === "especie" ? "especie-rotulo" : nome === "dia" ? "dias" : "horas"));
    $("#" + nome + "-erro").textContent = msg;
    if (campos[nome]) campos[nome].setAttribute("aria-invalid", "true");
    return alvo;
  }

  function limparErro(nome) {
    const s = $("#" + nome + "-erro");
    if (s) s.textContent = "";
    if (campos[nome]) campos[nome].removeAttribute("aria-invalid");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ["pet", "servico", "especie", "dia", "hora", "tutor", "telefone"].forEach(limparErro);
    const especie = form.querySelector('input[name="especie"]:checked');
    const dia = form.querySelector('input[name="dia"]:checked');
    const hora = form.querySelector('input[name="hora"]:checked');
    const tel = campos.telefone.value.replace(/\D/g, "");
    const problemas = [];

    if (campos.pet.value.trim().length < 2) problemas.push(erro("pet", "Qual é o nome do seu pet?"));
    if (!campos.servico.value) problemas.push(erro("servico", "Escolha o serviço."));
    if (!especie) problemas.push(erro("especie", "Escolha a espécie."));
    if (!dia) problemas.push(erro("dia", "Escolha um dia."));
    if (!hora) problemas.push(erro("hora", dia ? "Escolha um horário livre." : "Escolha um dia e depois um horário."));
    if (campos.tutor.value.trim().length < 3) problemas.push(erro("tutor", "Informe seu nome."));
    if (tel.length < 10) problemas.push(erro("telefone", "Informe um WhatsApp com DDD."));

    if (problemas.length) {
      const primeiro = problemas[0];
      const foco = primeiro.matches("input, select, textarea") ? primeiro : primeiro.closest(".campo").querySelector("input:not(:disabled)");
      primeiro.closest(".campo").scrollIntoView({ behavior: reduzir() ? "auto" : "smooth", block: "center" });
      if (foco) foco.focus({ preventScroll: true });
      recado("ralph", "Quase lá! Faltam alguns dados no agendamento.");
      return;
    }

    const consulta = {
      id: "PL-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
      pet: campos.pet.value.trim(),
      especie: especie.value,
      servico: campos.servico.value,
      data: dia.value,
      hora: hora.value,
      tutor: campos.tutor.value.trim(),
      telefone: campos.telefone.value,
      obs: campos.obs.value.trim(),
      criado: Date.now(),
    };
    agenda.push(consulta);
    salvarAgenda();
    form.reset();
    montarHoras();
    desenharAgenda(consulta.id);

    const d = deChave(consulta.data);
    recado(
      consulta.servico === "Banho e tosa" ? "ralph" : "teddy",
      "Consulta de " + consulta.pet + " marcada para " + SEMANA[d.getDay()].toLowerCase() + ", " + d.getDate() + " de " + MESES[d.getMonth()] + ", às " + consulta.hora + ". Te espero lá!"
    );
    const lista = $("#lista-agenda");
    if (window.innerWidth <= 1080) lista.scrollIntoView({ behavior: reduzir() ? "auto" : "smooth", block: "center" });
  });

  function desenharAgenda(destaque) {
    const lista = $("#lista-agenda");
    const hoje = chaveData(new Date());
    // consultas passadas saem da lista
    const futuras = agenda.filter((c) => c.data >= hoje).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
    if (futuras.length !== agenda.length) {
      agenda = futuras;
      salvarAgenda();
    }
    $("#meus-vazio").hidden = futuras.length > 0;
    lista.replaceChildren(
      ...futuras.map((c) => {
        const d = deChave(c.data);
        const li = el("li", "consulta" + (c.id === destaque ? " nova" : ""));
        const data = el("div", "consulta-data");
        data.setAttribute("aria-hidden", "true");
        data.append(el("small", null, SEMANA[d.getDay()]), el("b", null, String(d.getDate())), el("small", null, MESES[d.getMonth()]));
        const acoes = el("div", "consulta-acoes");
        const cancelar = el("button", "cancelar", "Cancelar");
        cancelar.type = "button";
        cancelar.dataset.cancelar = c.id;
        cancelar.setAttribute("aria-label", "Cancelar a consulta de " + c.pet + " em " + d.toLocaleDateString("pt-BR") + " às " + c.hora);
        acoes.append(el("span", "protocolo", c.id), cancelar);
        li.append(data, el("strong", null, c.pet + " · " + c.servico), el("p", null, d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) + " às " + c.hora + " · " + c.especie), acoes);
        return li;
      })
    );
  }

  // cancelar pede confirmação no próprio botão (dois toques)
  $("#lista-agenda").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cancelar]");
    if (!b) return;
    if (!b.classList.contains("confirmando")) {
      b.classList.add("confirmando");
      b.textContent = "Confirmar?";
      setTimeout(() => {
        if (document.contains(b)) {
          b.classList.remove("confirmando");
          b.textContent = "Cancelar";
        }
      }, 3500);
      return;
    }
    const c = agenda.find((x) => x.id === b.dataset.cancelar);
    agenda = agenda.filter((x) => x.id !== b.dataset.cancelar);
    salvarAgenda();
    desenharAgenda();
    montarHoras();
    if (c) recado("ralph", "Consulta de " + c.pet + " cancelada. O horário ficou livre de novo.");
  });

  // outra aba mexeu na agenda
  window.addEventListener("storage", (e) => {
    if (e.key !== CHAVE) return;
    agenda = lerAgenda();
    desenharAgenda();
    montarHoras();
  });

  /* ---------- abertura ---------- */
  $("#ano").textContent = new Date().getFullYear();
  pintarTema();
  aoRolar();
  montarDias();
  desenharAgenda();
})();
