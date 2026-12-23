/* =====================================================================
   Página Tratores e Giro Zero: catálogo, modal do produto, "qual máquina",
   hero com a máquina presa na rolagem e barras de produtividade.
   ===================================================================== */
(function () {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const P = window.PRODUTOS || [];
  // a busca geral pode carregar o resto da linha depois: procura na lista atual
  const porId = (id) => (window.PRODUTOS || P).find((p) => p.id === id);
  const F = window.Ferramentas;
  const CFG = window.SITE_CONFIG || {};
  const seta = '<svg viewBox="0 0 24 24"><use href="#seta"/></svg>';
  const fecharSvg = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

  const src = (g) => (g.indexOf("real:") === 0 ? `assets/img/diafer/${g.slice(5)}.jpg` : `assets/img/produtos/${g}.webp`);
  const ehFoto = (g) => g.indexOf("real:") === 0;
  const NOMES = { tratores: "Tratores", "giro-zero": "Giro Zero", robos: "Robôs" };
  const TEMOFERTA = (p) => p.cat === "tratores" || p.cat === "giro-zero";

  /* ----------------------------- catálogo ----------------------------- */
  function montarCatalogo() {
    const grid = $("[data-grid]");
    if (!grid) return;
    const tabs = $("[data-tabs]");
    // cada página mostra só as categorias que têm aba nela
    const cats = $$("button[data-tab]", tabs).map((b) => b.dataset.tab).filter((c) => c !== "todos");
    const lista = P.filter((p) => cats.includes(p.cat));
    grid.innerHTML = lista.map((p) => `
      <article class="prod" data-cat="${p.cat}">
        <div class="prod__top"><span class="prod__type">${p.tipo}</span>${p.selo ? `<span class="prod__badge">${p.selo}</span>` : TEMOFERTA(p) ? `<span class="prod__badge prod__badge--y">20% à vista</span>` : ""}</div>
        <button type="button" class="prod__img" data-abrir="${p.id}" data-cursor="Ver" aria-label="Ver detalhes do ${p.nome}"><img src="${p.img}" alt="${p.nome}" loading="lazy"></button>
        ${F.htmlCard(p)}
        <h3 data-abrir="${p.id}">${p.nome}</h3>
        <p class="prod__sum">${p.resumo}</p>
        ${p.chips && p.chips.length ? `<div class="prod__chips" style="grid-template-columns:repeat(${p.chips.length},1fr)">${p.chips.map((c) => `<div><b>${c[0]}</b><span>${c[1]}</span></div>`).join("")}</div>` : ""}
        <div class="prod__actions">
          <button type="button" class="btn btn-ghost" data-abrir="${p.id}">Ficha técnica</button>
          <button type="button" class="btn btn-primary" data-contato data-produto="${p.nome}">Quero este</button>
        </div>
      </article>`).join("");

    F.pintar();
    modoLista(grid);

    const pill = $(".tabs__pill", tabs);
    const conta = (c) => lista.filter((p) => p.cat === c).length;
    $$("button", tabs).forEach((b) => { const c = b.dataset.tab; if (c !== "todos") b.insertAdjacentHTML("beforeend", `<sup>${conta(c)}</sup>`); });

    function moverPill(b) {
      pill.style.left = b.offsetLeft + "px"; pill.style.width = b.offsetWidth + "px";
      pill.style.top = b.offsetTop + "px"; pill.style.height = b.offsetHeight + "px";
      // abas que rolam de lado (celular): deixa a escolhida à vista
      if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - 20, behavior: "smooth" });
    }
    function filtrar(cat, animar) {
      const b = $(`button[data-tab="${cat}"]`, tabs) || $("button", tabs);
      cat = b.dataset.tab;
      $$("button", tabs).forEach((x) => x.classList.toggle("is-on", x === b));
      moverPill(b);
      const cards = $$(".prod", grid);
      const aplicar = () => {
        cards.forEach((c) => c.classList.toggle("is-hidden", cat !== "todos" && c.dataset.cat !== cat));
        const vis = cards.filter((c) => !c.classList.contains("is-hidden"));
        if (window.ScrollTrigger) ScrollTrigger.refresh();
        if (animar && window.gsap) gsap.fromTo(vis, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: "expo.out", clearProps: "transform,opacity" });
      };
      if (animar && window.gsap) gsap.to(cards, { opacity: 0, y: 14, duration: 0.2, onComplete: aplicar });
      else aplicar();
    }
    tabs.addEventListener("click", (e) => { const b = e.target.closest("button[data-tab]"); if (b) filtrar(b.dataset.tab, true); });
    window.addEventListener("resize", () => moverPill($("button.is-on", tabs) || $("button", tabs)));

    const h = location.hash.replace("#catalogo-", "").replace("#", "");
    const hashCat = cats.includes(h) ? h : null;
    filtrar(hashCat || "todos", false);
    requestAnimationFrame(() => moverPill($("button.is-on", tabs)));
    if (document.fonts) document.fonts.ready.then(() => moverPill($("button.is-on", tabs)));
    window.__filtrarCatalogo = filtrar;

    // busca por modelo (página da linha completa)
    const busca = $("[data-busca]"), vazio = $("[data-busca-vazio]");
    if (busca) {
      const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s®-]+/g, "");
      const chaves = lista.map((p) => norm(p.nome + " " + p.tipo));
      let t0;
      busca.addEventListener("input", () => {
        clearTimeout(t0);
        t0 = setTimeout(() => {
          const q = norm(busca.value);
          const cards = $$(".prod", grid);
          if (!q) { tabs.classList.remove("is-off"); vazio.hidden = true; filtrar($("button.is-on", tabs).dataset.tab, false); return; }
          tabs.classList.add("is-off");
          let n = 0;
          cards.forEach((c, i) => { const ok = chaves[i].includes(q); c.classList.toggle("is-hidden", !ok); if (ok) n++; });
          vazio.hidden = n > 0;
          if (window.ScrollTrigger) ScrollTrigger.refresh();
        }, 120);
      });
      tabs.addEventListener("click", () => { if (busca.value) { busca.value = ""; tabs.classList.remove("is-off"); vazio.hidden = true; } }, true);
    }
    if (window.gsap && window.ScrollTrigger) {
      ScrollTrigger.batch($$(".prod", grid), {
        once: true, start: "top 92%",
        onEnter: (els) => gsap.fromTo(els, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: "expo.out", clearProps: "transform,opacity" })
      });
    }
  }

  /* fotos grandes ou lista compacta: a escolha fica guardada no aparelho */
  function modoLista(grid) {
    const b = document.createElement("div");
    b.className = "modo";
    b.innerHTML = '<button type="button" data-modo="fotos">Fotos</button><button type="button" data-modo="lista">Lista</button>';
    b.setAttribute("role", "group"); b.setAttribute("aria-label", "Como mostrar os modelos");
    grid.before(b);
    const por = (m) => {
      grid.classList.toggle("is-lista", m === "lista");
      $$("button", b).forEach((x) => { const on = x.dataset.modo === m; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on); });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    let m = "fotos"; try { m = localStorage.getItem("dh_modo") || m; } catch (e) {}
    por(m === "lista" ? "lista" : "fotos");
    b.addEventListener("click", (e) => { const x = e.target.closest("button"); if (!x) return; por(x.dataset.modo); try { localStorage.setItem("dh_modo", x.dataset.modo); } catch (er) {} });
  }

  /* ----------------------- vídeos de cada modelo ----------------------- */
  // yt: ID do YouTube · insta: link do post. Os primeiros são da DIAFER.
  const EPISODIO = { yt: "EMqtdHee-iY", titulo: "Sítio do Diafinho: trator x giro zero" };
  const VIDEOS = {
    ts114: [{ yt: "hAXMS44GajM", titulo: "Lançamento TS 114 · Husqvarna Brasil" }],
    ts217tm: [{ yt: "PKnROD_EQhI", titulo: "Conheça o TS 217 · Husqvarna Brasil" }, EPISODIO],
    ts219tfm: [{ yt: "rEaJz3RdD4g", titulo: "Lançamento TS 219TFm · Husqvarna Brasil" }],
    r316tx: [{ yt: "I2WId-n29kI", titulo: "Conheça o R 316TX · Husqvarna Brasil" }],
    mz54: [{ yt: "ifuSoLrXbMQ", titulo: "MZ54 · Husqvarna Brasil" }, { insta: "https://www.instagram.com/reel/DgISJi3xAoJ/", titulo: "No Sítio do Diafinho", capa: "assets/img/diafer/capa-B.jpg" }, EPISODIO],
    z460: [{ yt: "Adlya1NgjVQ", titulo: "Série Z400 · Husqvarna (em inglês)" }],
    z560xs: [{ insta: "https://www.instagram.com/p/DgaQo27v4LY/", titulo: "Posto à prova no campo pela DIAFER", capa: "assets/img/diafer/dsc02488.jpg" }, { yt: "ZflbVVwj9sg", titulo: "Z560XS em uso (em inglês)" }],
    am305: [{ yt: "_vRnem7grKQ", titulo: "Automower 305 e 315 · Husqvarna (em inglês)" }],
    am315: [{ yt: "_vRnem7grKQ", titulo: "Automower 305 e 315 · Husqvarna (em inglês)" }],
    am420: [{ yt: "9LF5RTF02-k", titulo: "Linha Automower iQ · Husqvarna (em inglês)" }],
    am440: [{ yt: "9LF5RTF02-k", titulo: "Linha Automower iQ · Husqvarna (em inglês)" }],
    am435x: [{ yt: "-VWVEK2qRO8", titulo: "435X AWD NERA · Husqvarna (em inglês)" }],
    am550: [{ yt: "KJxGfV6pkS0", titulo: "Lançamento Automower 550 · Husqvarna Brasil" }],
    am540: [{ yt: "zBbhFk0-se0", titulo: "Automower 540 EPOS · Husqvarna (em inglês)" }],
    am580: [{ yt: "I0cRGUGIRlg", titulo: "Automower 580L EPOS · Husqvarna (em inglês)" }]
  };


  function htmlVideos(p) {
    const lista = VIDEOS[p.id] || [];
    if (!lista.length) return "";
    const play = '<span class="video__play"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l14 8-14 8z"/></svg></span>';
    return `<h4>Vídeos</h4><div class="pm__vids">${lista.map((v) => v.insta
      ? `<button type="button" class="pm__vid is-insta" data-insta="${v.insta}" aria-label="${v.titulo}"><img src="${v.capa || p.img}" alt="" loading="lazy">${play}<small>${v.titulo}</small></button>`
      : `<button type="button" class="pm__vid" data-yt="${v.yt}" aria-label="${v.titulo}"><img src="https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg" alt="" loading="lazy">${play}<small>${v.titulo}</small></button>`).join("")}</div>`;
  }

  // peças da mesma família, na vitrine da página da assistência
  const PECAS_DE = { motosserras: ["motosserras", "motosserras"], podadores: ["motosserras", "podadores"], rocadeiras: ["rocadeiras", "roçadeiras"], aparadores: ["rocadeiras", "aparadores"], tratores: ["tratores", "tratores"], "giro-zero": ["tratores", "giro zero"], robos: ["robos", "robôs"] };
  function htmlRelacionados(p) {
    const todos = window.PRODUTOS || P;
    const fam = todos.filter((x) => x.cat === p.cat), i = fam.indexOf(p);
    // os vizinhos no catálogo são os modelos mais próximos em porte
    const viz = fam.filter((x) => x !== p).sort((a, b) => (a.tipo === p.tipo ? 0 : 1) - (b.tipo === p.tipo ? 0 : 1) || Math.abs(fam.indexOf(a) - i) - Math.abs(fam.indexOf(b) - i)).slice(0, 4);
    const pc = PECAS_DE[p.cat];
    return (viz.length ? `<h4>Veja também</h4><div class="pm__rel">${viz.map((x) => `<button type="button" data-abrir="${x.id}"><img src="${x.img}" alt="" loading="lazy"><b>${x.nome}</b><small>${x.chips && x.chips[0] ? x.chips[0].join(" · ") : x.tipo}</small></button>`).join("")}</div>` : "")
      + (p.acess ? `<a class="pm__pecas" href="assistencia-tecnica.html?para=${p.id}#pecas"><span><b>Acessórios para o ${p.nome}</b><small>${p.acess} ${p.acess === 1 ? "item serve" : "itens servem"} neste modelo</small></span>${seta}</a>`
        : pc ? `<a class="pm__pecas" href="assistencia-tecnica.html#pecas-${pc[0]}"><span><b>Acessórios para ${pc[1]}</b><small>Veja o que a DIAFER pode ter ou consultar para você</small></span>${seta}</a>` : "");
  }

  /* ------------------------------ modal ------------------------------ */
  let modal, aberto = false, lenis;
  function montarModal() {
    modal = document.createElement("div");
    modal.className = "modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `<div class="modal__veil"></div><div class="modal__panel" data-lenis-prevent><button class="modal__close" aria-label="Fechar">${fecharSvg}</button><div class="pm"></div></div>`;
    document.body.appendChild(modal);
    $(".modal__veil", modal).addEventListener("click", () => fechar());
    $(".modal__close", modal).addEventListener("click", () => fechar());
    window.addEventListener("popstate", () => { if (aberto && !(history.state && (history.state.ficha || history.state.contato))) fechar(true); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && aberto && !$(".contact.is-open")) fechar(); });
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-abrir]");
      if (b) { e.preventDefault(); abrir(b.dataset.abrir); }
    });
  }

  // endereço da página com (ou sem) o modelo aberto
  function endereco(id) {
    const u = new URL(location.href);
    if (id) u.searchParams.set("m", id); else u.searchParams.delete("m");
    return u.pathname + u.search + u.hash;
  }

  function abrir(id) {
    const p = porId(id);
    if (!p) return;
    // o "voltar" do celular fecha a ficha em vez de sair do site
    try {
      if (aberto) history.replaceState(history.state, "", endereco(p.id));
      else if (new URL(location.href).searchParams.get("m") === p.id) history.replaceState({ ficha: 1 }, "");
      else history.pushState({ ficha: 1, empilhada: 1 }, "", endereco(p.id));
    } catch (e) {}
    const pm = $(".pm", modal);
    const gal = p.galeria && p.galeria.length ? p.galeria : [p.img];
    const of = CFG.oferta || { desconto: 20, parcelas: 18 };
    pm.innerHTML = `
      <div class="pm__gal">
        <div class="pm__main"><img src="${src(gal[0])}" alt="${p.nome}" class="${ehFoto(gal[0]) ? "is-photo" : ""}"><button type="button" class="pm__zoom" aria-label="Ampliar a foto">${F.icones.zoom}<span>Ampliar</span></button></div>
        ${gal.length > 1 ? `<div class="pm__thumbs">${gal.map((g, i) => `<button type="button" class="${i ? "" : "is-on"}" data-g="${g}" aria-label="Imagem ${i + 1}"><img src="${src(g)}" alt="" class="${ehFoto(g) ? "is-photo" : ""}"></button>`).join("")}</div>` : ""}
      </div>
      <div class="pm__info">
        <span class="eyebrow">${p.tipo}${p.selo ? " · " + p.selo : ""}</span>
        <h2 class="display h-md">${p.nome}</h2>
        <p>${p.descricao}</p>
        ${TEMOFERTA(p) ? `<div class="pm__offer"><b>${of.desconto}%</b><span>de desconto à vista ou em até ${of.parcelas}x sem juros no cartão.*</span></div>` : p.cat === "robos" ? `<div class="pm__offer pm__offer--soft"><span>Robô Automower®: a loja DIAFER faz a visita técnica e indica o modelo certo para o seu terreno.</span></div>` : `<div class="pm__offer pm__offer--soft"><span>Original Husqvarna, com revisão e peças na assistência técnica autorizada DIAFER.</span></div>`}
        <div class="pm__ctas">
          <button type="button" class="btn btn-wa btn-lg" data-contato data-produto="${p.nome}"><svg viewBox="0 0 24 24"><use href="#wa"/></svg> Quero este modelo</button>
        </div>
        ${F.htmlFicha(p)}
        ${htmlVideos(p)}
        ${p.destaques && p.destaques.length ? `<h4>${p.destaquesTitulo || "Destaques"}</h4>
        <ul class="pm__feat">${p.destaques.map((d) => `<li>${d}</li>`).join("")}</ul>` : ""}
        ${p.specs && p.specs.length ? `<h4>Ficha técnica</h4>
        <table class="pm__specs"><tbody>${p.specs.map((s) => `<tr><td>${s[0]}</td><td>${s[1]}</td></tr>`).join("")}</tbody></table>` : ""}
        <p class="pm__src">Dados técnicos: ${p.fonte ? `<a href="${p.fonte}" target="_blank" rel="noopener">Husqvarna Brasil</a>` : "Husqvarna Brasil"}. Itens de série e disponibilidade podem variar; confirme com a loja.${TEMOFERTA(p) ? " *" + (of.aviso || "") : ""}</p>
        ${htmlRelacionados(p)}
      </div>`;

    F.pintar();
    $(".pm__main", pm).addEventListener("click", () => { const i = $(".pm__main img", pm); F.ampliar(i.src, p.nome); });
    $$(".pm__thumbs button", pm).forEach((b) => b.addEventListener("click", () => {
      $$(".pm__thumbs button", pm).forEach((x) => x.classList.toggle("is-on", x === b));
      const img = $(".pm__main img", pm);
      const trocar = () => { img.src = src(b.dataset.g); img.className = ehFoto(b.dataset.g) ? "is-photo" : ""; };
      if (window.gsap) gsap.to(img, { opacity: 0, x: -20, duration: 0.2, onComplete: () => { trocar(); gsap.fromTo(img, { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 0.5, ease: "expo.out" }); } });
      else trocar();
    }));

    modal.classList.add("is-open");
    aberto = true;
    document.documentElement.classList.add("no-scroll");
    if (lenis) lenis.stop();
    const panel = $(".modal__panel", modal);
    panel.scrollTop = 0;
    if (window.gsap) {
      gsap.to($(".modal__veil", modal), { opacity: 1, duration: 0.5 });
      gsap.fromTo(panel, { clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)", duration: 0.9, ease: "expo.inOut" });
      gsap.from($(".pm__main img", modal), { x: 120, opacity: 0, rotate: -3, duration: 1.1, delay: 0.35, ease: "expo.out" });
      gsap.from($$(".pm__info > *", modal), { y: 30, opacity: 0, duration: 0.8, stagger: 0.04, delay: 0.4, ease: "expo.out" });
    } else {
      panel.style.clipPath = "none"; $(".modal__veil", modal).style.opacity = 1;
    }
    if (window.dataLayer) window.dataLayer.push({ event: "ver_produto", produto: p.nome });
  }

  function fechar(peloVoltar) {
    if (!aberto) return;
    aberto = false;
    if (peloVoltar !== true) {
      try {
        if (history.state && history.state.empilhada) history.back();
        else history.replaceState(null, "", endereco(null));
      } catch (e) {}
    }
    const fim = () => { modal.classList.remove("is-open"); document.documentElement.classList.remove("no-scroll"); if (lenis) lenis.start(); };
    if (window.gsap) {
      gsap.to($(".modal__veil", modal), { opacity: 0, duration: 0.5 });
      gsap.to($(".modal__panel", modal), { clipPath: "inset(0 0 0 100%)", duration: 0.7, ease: "expo.inOut", onComplete: fim });
    } else fim();
  }
  window.ModalProduto = { abrir, fechar };

  /* --------------------------- qual máquina --------------------------- */
  // Tudo sai da ficha técnica (produtos.js):
  //   robôs: areaMax (m² que o fabricante indica) e rampa (inclinação máxima, %)
  //   tratores e giro zero: rende (m²/h) = largura de corte × velocidade, menos
  //   20% de sobreposição e manobras, que é como a Husqvarna calcula no giro zero.
  // É sugestão; o vendedor confirma na conversa.
  const ROTULO_CAT = { tratores: "Trator", "giro-zero": "Giro zero", robos: "Robô" };
  const HORA_IDEAL = 1.25, HORA_MAX = 2, HORA_MIN = 0.25;
  const fmtArea = (n) => n.toLocaleString("pt-BR");
  const horas = (p, a) => a / p.rende;
  // O tempo só ordena as máquinas por dentro. Não mostrar prazo na tela: na prática varia muito.
  const largura = (p) => { const s = (p.specs || []).find((x) => x[0] === "Largura de corte"); return s ? "corte de " + s[1].split(" (")[0] : ROTULO_CAT[p.cat]; };

  function sugestoes(a, terreno) {
    const morro = terreno === "morro";
    // robô: o menor que dá conta. O 435X AWD (tração nas quatro rodas) é o de morro:
    // vem primeiro acima de 1.000 m², em segundo nos terrenos pequenos.
    let robos = P.filter((p) => p.areaMax >= a && p.id !== "am435x").sort((x, y) => x.areaMax - y.areaMax);
    const awd = P.find((p) => p.id === "am435x");
    if (morro && awd && awd.areaMax >= a) robos.splice(a > 1000 ? 0 : 1, 0, awd);
    robos = robos.slice(0, 2);
    // máquina de pilotar: a que termina mais perto de 1h15, sem passar de 2h
    const serve = P.filter((p) => p.rende && (
      morro ? /^ts/.test(p.id) : terreno === "obstaculos" ? p.cat === "giro-zero" || p.id === "r316tx" : true));
    const nota = (p) => Math.abs(Math.log(horas(p, a) / HORA_IDEAL)) + (terreno === "plano" && p.id === "r316tx" ? 0.3 : 0);
    let pilotar = serve.filter((p) => horas(p, a) >= HORA_MIN && horas(p, a) <= HORA_MAX).sort((x, y) => nota(x) - nota(y));
    // área maior que qualquer uma faz em 2h: as mais rápidas
    if (!pilotar.length && serve.every((p) => horas(p, a) > HORA_MAX)) pilotar = serve.slice().sort((x, y) => y.rende - x.rende).slice(0, 2);
    const conta = {};
    pilotar = pilotar.filter((p) => (conta[p.cat] = (conta[p.cat] || 0) + 1) <= (a > 20000 ? 3 : 2));
    return a <= 2500 || (morro && robos.length) ? robos.concat(pilotar) : pilotar.concat(robos);
  }

  function explicar(lista, a, terreno) {
    const top = lista[0], outro = lista.find((p) => !p.rende !== !top.rende);
    const nome = (p) => "O " + p.nome;
    let t;
    if (top.rende) {
      t = `${nome(top)} é o mais indicado para uma área de ${fmtArea(a)} m².`;
      if (terreno === "morro") t += " Tratores trabalham em rampas de até 10° (cerca de 18%). Morro mais forte que isso, fale com o especialista.";
      else if (terreno === "obstaculos") t += top.cat === "giro-zero" ? " Gira no próprio eixo e contorna árvores e canteiros." : " A plataforma na frente alcança embaixo de galhos e em volta de canteiros.";
      else if (outro) t += ` Prefere não pilotar? ${nome(outro)} cuida de até ${fmtArea(outro.areaMax)} m² sozinho.`;
    } else {
      t = `${nome(top)} cuida de até ${fmtArea(top.areaMax)} m² sozinho, em rampas de até ${top.rampa}%.`;
      if (terreno === "morro") { if (outro) t += " Os tratores vão só até 10° (cerca de 18%)."; }
      else if (outro) t += ` Prefere pilotar? ${nome(outro)} também atende essa área.`;
    }
    return t;
  }

  function comparar(a) {
    if (a <= 2500) { const n = a / 250; return n < 0.9 ? `≈ ${Math.round(n * 10) * 10}% de um lote urbano de 250 m²` : `≈ ${n < 1.5 ? "1 lote urbano" : Math.round(n) + " lotes urbanos"} de 250 m²`; }
    const campos = a / 7140; // campo oficial, 105 × 68 m
    const c = campos < 0.95 ? `${Math.round(campos * 10) * 10}% de um campo de futebol` : `${campos.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${campos < 1.95 ? "campo" : "campos"} de futebol`;
    return a >= 10000 ? `${(a / 10000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${a < 20000 ? "hectare" : "hectares"} ≈ ${c}` : "≈ " + c;
  }

  function montarQualMaquina(ctx) {
    const box = $("[data-chooser]");
    if (!box) return;
    const r = $(".range", box), val = $("[data-area]", box), ref = $(".area-ref", box);
    const cat = $(".reco__cat", box), why = $(".reco__why", box), img = $(".reco__img img", box), mods = $(".reco__models", box);
    let terreno = "plano", ultimaChave = "", atual = null;
    // A régua tem três trechos iguais: 100 a 1 mil, 1 mil a 10 mil e 10 mil a 50 mil.
    // Assim cada marco escrito embaixo fica exatamente no seu lugar.
    const MARCOS = [100, 1000, 10000, 50000], TRECHO = 300;
    const area = () => {
      let v = +r.value;
      const perto = Math.round(v / TRECHO) * TRECHO;
      if (Math.abs(v - perto) <= 6) v = perto; // encaixa no marco
      const i = Math.min(MARCOS.length - 2, Math.floor(v / TRECHO));
      const n = MARCOS[i] * Math.pow(MARCOS[i + 1] / MARCOS[i], (v - i * TRECHO) / TRECHO);
      const passo = n < 1000 ? 50 : n < 10000 ? 250 : 1000;
      return Math.round(n / passo) * passo;
    };

    const pintar = () => {
      const { lista, titulo, texto, a } = atual;
      cat.textContent = titulo; why.textContent = texto;
      if (img.getAttribute("src") !== lista[0].img) img.src = lista[0].img;
      img.alt = lista[0].nome;
      const empurrar = terreno !== "morro" && a <= 1000 ? (a <= 500 ? ["lc140p", "LC 140P"] : ["lc151", "LC 151"]) : null;
      mods.innerHTML = lista.map((p, i) => `<button type="button" data-abrir="${p.id}"${i ? "" : ' class="is-top"'}>${p.nome}<small>${p.rende ? largura(p) : "até " + fmtArea(p.areaMax) + " m²"}</small></button>`).join("")
        + (empurrar ? `<a href="linha-completa.html?m=${empurrar[0]}">${empurrar[1]}<small>de empurrar</small></a>` : "");
    };

    function atualizar() {
      const a = area();
      r.style.setProperty("--p", r.value / r.max);
      r.setAttribute("aria-valuetext", fmtArea(a) + " metros quadrados");
      val.textContent = fmtArea(a);
      ref.textContent = comparar(a);
      const lista = sugestoes(a, terreno);
      // categorias na ordem do modelo mais indicado: "Trator, giro zero ou robô"
      const cats = [...new Set(lista.map((p) => p.cat))].map((c, i) => (i ? ROTULO_CAT[c].toLowerCase() : ROTULO_CAT[c]));
      const titulo = cats.length > 1 ? cats.slice(0, -1).join(", ") + " ou " + cats[cats.length - 1] : cats[0];
      atual = { lista, titulo, a, texto: explicar(lista, a, terreno) };
      const chave = lista.map((p) => p.id).join();
      if (chave === ultimaChave || !window.gsap || ctx.REDUZ) { ultimaChave = chave; pintar(); return; }
      ultimaChave = chave;
      gsap.killTweensOf([cat, why, mods, img]);
      gsap.timeline()
        .to([cat, why, mods], { opacity: 0, y: -10, duration: 0.15 })
        .to(img, { opacity: 0, x: -40, duration: 0.2 }, 0)
        .add(pintar)
        .fromTo([cat, why, mods], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.05, ease: "expo.out" })
        .fromTo(img, { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.6, ease: "expo.out" }, "<");
    }
    r.addEventListener("input", atualizar);
    $$("[data-marco]", box).forEach((b) => b.addEventListener("click", () => { r.value = b.dataset.marco; atualizar(); }));
    $$(".terrain button", box).forEach((b) => b.addEventListener("click", () => {
      terreno = b.dataset.t;
      $$(".terrain button", box).forEach((x) => x.classList.toggle("is-on", x === b));
      atualizar();
    }));
    $("[data-reco-contato]", box).addEventListener("click", (e) => {
      // vai o modelo mais indicado e a área escolhida
      e.currentTarget.dataset.produto = atual.lista[0].id;
      e.currentTarget.dataset.area = fmtArea(atual.a);
    });
    atualizar();
  }

  /* ------------------------ hero com a máquina ------------------------ */
  function hero(ctx) {
    const sec = $(".phero");
    if (!sec || !window.gsap || ctx.REDUZ) { $$(".chip").forEach((c) => (c.style.opacity = 1)); return; }
    const mob = window.innerWidth < 760;
    const tl = gsap.timeline({
      scrollTrigger: { trigger: sec, start: "top top", end: "bottom bottom", scrub: 1 }
    });
    tl.to(".phero__word", { xPercent: mob ? -38 : -22, ease: "none", duration: 1 }, 0)
      .fromTo(".phero__machine", { scale: 1, rotate: 0 }, { scale: mob ? 1.12 : 1.2, rotate: -2, yPercent: mob ? -16 : -14, ease: "none", duration: 1 }, 0)
      .to(".phero__shadow", { scaleX: 1.2, opacity: 0.8, duration: 1, ease: "none" }, 0)
      .to(".phero__copy", { opacity: 0, y: -40, duration: 0.25 }, 0.08)
      .to(".chip--1", { opacity: 1, x: 0, duration: 0.15 }, 0.28)
      .to(".chip--2", { opacity: 1, x: 0, duration: 0.15 }, 0.42)
      .to(".chip--3", { opacity: 1, x: 0, duration: 0.15 }, 0.56)
      .to(".phero__chips", { opacity: 0, duration: 0.12 }, 0.9);
    gsap.set(".chip--1", { x: -30 });
    gsap.set(".chip--2, .chip--3", { x: 30 });
  }

  function entradaHero() {
    // link direto de um modelo: ...html?m=z560xs
    const m = new URL(location.href).searchParams.get("m");
    if (m) abrir(m);
    if (!window.gsap || !$(".phero")) return;
    const tl = gsap.timeline();
    tl.from(".phero__word", { yPercent: 30, opacity: 0, duration: 1.4, ease: "expo.out" })
      .from(".phero__machine", { xPercent: 70, opacity: 0, duration: 1.6, ease: "expo.out" }, 0.1)
      .from(".phero__shadow", { opacity: 0, scaleX: 0.3, duration: 1.2, ease: "expo.out" }, 0.5)
      .from(".phero__copy .wrap > *", { y: 40, opacity: 0, duration: 1, stagger: 0.1, ease: "expo.out" }, 0.5);
  }

  /* ------------------------ barras de produtividade ------------------------ */
  function barras() {
    $$(".bar").forEach((b) => {
      const fill = $(".bar__fill", b), w = b.dataset.w;
      if (!window.gsap) { fill.style.width = w + "%"; return; }
      gsap.to(fill, { width: w + "%", duration: 1.8, ease: "expo.out", scrollTrigger: { trigger: b, start: "top 88%" } });
    });
  }

  /* ------------------------------ init ------------------------------ */
  function iniciar(ctx) {
    lenis = ctx.lenis;
    montarCatalogo();
    montarModal();
    montarQualMaquina(ctx);
    hero(ctx);
    barras();
    $$("[data-aviso-oferta]").forEach((p) => (p.textContent = "*" + (CFG.oferta ? CFG.oferta.aviso : "")));
    $$("[data-ir-cat]").forEach((a) => a.addEventListener("click", () => { if (window.__filtrarCatalogo) window.__filtrarCatalogo(a.dataset.irCat, true); }));
  }

  window.paginaProdutos = iniciar;
  window.paginaProdutosEntrada = entradaHero;
})();
