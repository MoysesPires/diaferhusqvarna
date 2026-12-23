/* =====================================================================
   FERRAMENTAS DO CATÁLOGO (todas as páginas)
   - compartilhar um modelo (link com foto, WhatsApp ou PDF)
   - baixar a ficha técnica em PDF, no padrão DIAFER e sem preço
   - "Minha lista": junta vários modelos e pede tudo de uma vez
   - busca geral por modelo (botão da lupa ou tecla "/")
   - ampliar a foto do produto
   ===================================================================== */
(function () {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const CFG = window.SITE_CONFIG || {};
  const VERSAO = (document.currentScript && document.currentScript.src.split("?")[1]) || "";
  const TOQUE = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const CATS_TRATORES = ["tratores", "giro-zero", "robos"];
  const MAX_QTD = 99;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    busca: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    lista: svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>'),
    mais: svg('<path d="M12 5v14M5 12h14"/>'),
    ok: svg('<path d="M5 12l5 5L20 7"/>'),
    share: svg('<path d="M12 15V4M8 7.5L12 3.5l4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>'),
    pdf: svg('<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>'),
    link: svg('<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    lixo: svg('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>'),
    zoom: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/>'),
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#wa"/></svg>'
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[®™]/g, "");
  // letra dobrada vira uma só, para "motoserra" achar "motosserra"
  const simples = (t) => norm(t).replace(/([a-z])\1+/g, "$1");
  const colado = (t) => simples(t).replace(/[^a-z0-9]+/g, "");
  const produtos = () => window.PRODUTOS || [];
  const achar = (id) => produtos().find((p) => p.id === id) || null;
  const marcar = (evento, dados) => { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: evento }, dados)); };

  /* página do site onde a ficha abre e link curto para compartilhar */
  const paginaDe = (p) => (CATS_TRATORES.includes(p.cat) ? "tratores-e-giro-zero.html" : "linha-completa.html") + "?m=" + p.id;
  const linkDe = (p) => new URL("m/" + p.id + ".html", location.href.split(/[?#]/)[0]).href;

  function carregarScript(src) {
    return new Promise((ok, erro) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok;
      s.onerror = () => { s.remove(); erro(new Error("Falha ao carregar " + src)); };
      document.head.appendChild(s);
    });
  }

  /* os 133 modelos: Home, Tratores e Assistência só baixam o resto da linha quando precisa */
  let linhaP = null;
  function carregarLinha() {
    if (window.GRUPOS_LINHA) return Promise.resolve();
    if (!linhaP) linhaP = carregarScript("assets/js/linha.js" + (VERSAO ? "?" + VERSAO : "")).catch((e) => { linhaP = null; throw e; });
    return linhaP;
  }

  /* ------------------------------ avisos ------------------------------ */
  let avisoEl, avisoT;
  function aviso(txt, acao) {
    if (!avisoEl) {
      avisoEl = document.createElement("div");
      avisoEl.className = "fz-aviso"; avisoEl.setAttribute("role", "status");
      document.body.appendChild(avisoEl);
    }
    avisoEl.innerHTML = `<span>${esc(txt)}</span>${acao ? `<button type="button">${esc(acao.rotulo)}</button>` : ""}`;
    if (acao) $("button", avisoEl).onclick = () => { avisoEl.classList.remove("is-on"); acao.fazer(); };
    avisoEl.classList.add("is-on");
    clearTimeout(avisoT);
    avisoT = setTimeout(() => avisoEl.classList.remove("is-on"), 3800);
  }

  /* trava a rolagem da página enquanto uma camada está aberta */
  let camadas = 0;
  function travar() { if (!camadas++) { document.documentElement.classList.add("fz-trava"); if (window.__lenis) window.__lenis.stop(); } }
  function destravar() {
    camadas = Math.max(0, camadas - 1);
    if (camadas) return;
    document.documentElement.classList.remove("fz-trava");
    if (window.__lenis && !$(".modal.is-open") && !$(".contact.is-open")) window.__lenis.start();
  }

  /* camada genérica: abre, fecha com X, fundo ou Esc, e devolve o foco */
  function camada(classe, rotulo, html) {
    const el = document.createElement("div");
    el.className = "fz-camada " + classe;
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", rotulo);
    el.innerHTML = html;
    document.body.appendChild(el);
    let foco = null;
    const o = {
      el, aberta: false,
      abrir(alvo) {
        if (o.aberta) return;
        if (avisoEl) avisoEl.classList.remove("is-on");
        o.aberta = true; foco = document.activeElement; travar();
        el.classList.add("is-on");
        const f = alvo && $(alvo, el); if (f) f.focus({ preventScroll: true });
      },
      fechar() {
        if (!o.aberta) return;
        o.aberta = false; el.classList.remove("is-on"); destravar();
        if (foco && foco.focus) foco.focus({ preventScroll: true });
      }
    };
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-fz-fechar]")) o.fechar(); });
    el.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const f = $$("button, a[href], input", el).filter((x) => x.offsetParent && !x.disabled);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    pilha.push(o);
    return o;
  }
  const pilha = [];
  // Esc fecha só a camada da frente (e não a ficha que está atrás)
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const abertas = pilha.filter((o) => o.aberta).sort((a, b) => getComputedStyle(b.el).zIndex - getComputedStyle(a.el).zIndex);
    if (abertas.length) { e.stopImmediatePropagation(); abertas[0].fechar(); }
  }, true);

  /* ================================ PDF ================================ */
  const JSPDF = "https://cdn.jsdelivr.net/npm/jspdf@3.0.4/dist/jspdf.umd.min.js";
  const FONTES = [
    ["Barlow", "normal", "https://fonts.gstatic.com/s/barlow/v13/7cHpv4kjgoGqM7EPCw.ttf"],
    ["Barlow", "bold", "https://fonts.gstatic.com/s/barlow/v13/7cHqv4kjgoGqM7E3t-4c4A.ttf"],
    ["BarlowC", "bold", "https://fonts.gstatic.com/s/barlowcondensed/v13/HTxwL3I-JCGChYJ8VI-L6OO_au7B47b1_3E.ttf"]
  ];
  let baseP = null;
  function prepararPdf() {
    if (!baseP) {
      baseP = Promise.all([
        window.jspdf ? null : carregarScript(JSPDF),
        // sem a fonte da marca o PDF sai em Helvetica, mas sai
        Promise.all(FONTES.map((f) => fetch(f[2]).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(base64))).catch(() => null)
      ]).then((r) => r[1]).catch((e) => { baseP = null; throw e; });
    }
    return baseP;
  }
  function base64(buf) {
    const b = new Uint8Array(buf); let s = "";
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function imagem(src, max, tipo) {
    return new Promise((ok) => {
      const i = new Image();
      i.onload = () => {
        const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
        const x = c.getContext("2d");
        if (tipo === "JPEG") { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
        x.drawImage(i, 0, 0, c.width, c.height);
        ok({ dado: c.toDataURL("image/" + tipo.toLowerCase(), 0.9), w: c.width, h: c.height, tipo });
      };
      i.onerror = () => ok(null);
      i.src = src;
    });
  }
  const limpo = (t) => String(t).replace(/<[^>]+>/g, "").replace(/\u200b/g, "").replace(/₂/g, "2").replace(/\s+/g, " ").trim();
  const PRETO = [24, 24, 24], CINZA = [98, 98, 98], LINHA = [222, 222, 222], AMARELO = [255, 204, 0], VERMELHO = [204, 0, 0];
  const L = 210, A = 297, M = 15, FIM = A - 30;
  const fone = (n) => n.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

  async function novoPdf() {
    const [fontes, logo] = await Promise.all([prepararPdf(), imagem("assets/img/diafer/logo-diafer.png", 700, "PNG")]);
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4", compress: true });
    if (fontes) FONTES.forEach((f, i) => { const n = f[0] + f[1] + ".ttf"; doc.addFileToVFS(n, fontes[i]); doc.addFont(n, f[0], f[1]); });
    const d = { doc, y: 0 };
    d.fonte = (tam, cor, peso, titulo) => {
      doc.setFont(fontes ? (titulo ? "BarlowC" : "Barlow") : "helvetica", titulo ? "bold" : peso || "normal");
      doc.setFontSize(tam); doc.setTextColor(...cor);
    };
    d.caber = (t, larg) => doc.splitTextToSize(limpo(t), larg);
    d.topo = () => {
      doc.setFillColor(...VERMELHO); doc.rect(0, 0, L, 4, "F");
      if (logo) { const w = 40; doc.addImage(logo.dado, "PNG", L - M - w, 11, w, (w * logo.h) / logo.w, "logo", "FAST"); }
      d.y = 34;
    };
    d.espaco = (h) => { if (d.y + h > FIM) { doc.addPage(); d.topo(); return true; } return false; };
    d.secao = (t, h) => {
      d.espaco((h || 12) + 9);
      d.fonte(14, PRETO, "bold", true); doc.text(t, M, d.y);
      doc.setFillColor(...AMARELO); doc.rect(M, d.y + 2, 12, 1.1, "F");
      d.y += 9;
    };
    d.paragrafo = (t, x, larg, tam, cor) => {
      d.fonte(tam, cor);
      const alt = tam * 0.5;
      d.caber(t, larg).forEach((l) => { d.espaco(alt); d.fonte(tam, cor); doc.text(l, x, d.y); d.y += alt; });
    };
    d.rodape = (chamada, url, zap) => {
      const n = doc.getNumberOfPages(), hoje = new Date().toLocaleDateString("pt-BR");
      for (let i = 1; i <= n; i++) {
        doc.setPage(i);
        doc.setFillColor(...AMARELO); doc.rect(0, A - 22, L, 22, "F");
        d.fonte(11, PRETO, "bold"); doc.text(chamada, M, A - 13.5);
        d.fonte(9, PRETO); doc.textWithLink(url.replace(/^https?:\/\//, ""), M, A - 8, { url });
        d.fonte(11, PRETO, "bold"); doc.textWithLink("WhatsApp " + fone(zap), L - M, A - 13.5, { url: "https://wa.me/" + zap, align: "right" });
        d.fonte(8, PRETO); doc.text(`Gerado em ${hoje}${n > 1 ? ` · página ${i} de ${n}` : ""}`, L - M, A - 8, { align: "right" });
      }
    };
    d.topo();
    return d;
  }

  // tenta caber em uma página: se passar, refaz mais compacto
  async function pdfFicha(p) {
    let r = await desenharFicha(p, false);
    for (const nivel of [1, 2]) { if (r.doc.getNumberOfPages() === 1) break; r = await desenharFicha(p, nivel); }
    return r;
  }
  async function desenharFicha(p, compacto) {
    const [d, foto] = await Promise.all([novoPdf(), imagem(p.img, 1100, "JPEG")]);
    const doc = d.doc, url = linkDe(p);
    // nome do modelo
    d.y = 19;
    d.fonte(9.5, VERMELHO, "bold"); doc.text(d.caber(p.tipo, 125)[0].toUpperCase(), M, d.y);
    d.y += 11;
    d.fonte(p.nome.length > 18 ? 24 : 32, PRETO, "bold", true);
    d.caber("Husqvarna " + p.nome, 130).forEach((l, i) => { if (i) d.y += 10; doc.text(l, M, d.y); });
    d.y += 7;
    // foto à esquerda, resumo e números à direita
    const topo = d.y, cx = 88, ch = compacto === 2 ? 36 : compacto ? 50 : 66;
    doc.setDrawColor(...LINHA); doc.setLineWidth(0.3); doc.roundedRect(M, topo, cx, ch, 3, 3, "S");
    if (foto) {
      const k = Math.min((cx - 8) / foto.w, (ch - 8) / foto.h), w = foto.w * k, h = foto.h * k;
      doc.addImage(foto.dado, "JPEG", M + (cx - w) / 2, topo + (ch - h) / 2, w, h, undefined, "FAST");
    }
    const x2 = M + cx + 8, l2 = L - M - x2;
    d.fonte(11, PRETO);
    let y2 = topo + 4;
    d.caber(p.resumo, l2).slice(0, 6).forEach((l) => { doc.text(l, x2, y2); y2 += 5.3; });
    y2 += 3;
    (p.chips || []).slice(0, 3).forEach((c) => {
      if (y2 + 10 > topo + ch) return;
      d.fonte(17, PRETO, "bold", true); doc.text(limpo(c[0]), x2, y2 + 4);
      const w = doc.getTextWidth(limpo(c[0]));
      d.fonte(9.5, CINZA); doc.text(limpo(c[1]), x2 + w + 2.5, y2 + 4);
      y2 += 10;
    });
    d.y = topo + ch + (compacto ? 9 : 12);
    // ficha técnica em duas colunas
    if (p.specs && p.specs.length) {
      d.secao("Ficha técnica", 10);
      const larg = (L - 2 * M - 8) / 2, rot = 38;
      for (let i = 0; i < p.specs.length; i += 2) {
        const par = p.specs.slice(i, i + 2).map((s) => {
          d.fonte(9.5, CINZA); const a = d.caber(s[0], rot - 3);
          d.fonte(9.5, PRETO, "bold"); const b = d.caber(s[1], larg - rot);
          return { a, b, h: Math.max(a.length, b.length) * 4.2 + (compacto === 2 ? 1.1 : compacto ? 2.2 : 3.4) };
        });
        const h = Math.max(...par.map((c) => c.h));
        d.espaco(h);
        par.forEach((c, j) => {
          const x = M + j * (larg + 8);
          d.fonte(9.5, CINZA); doc.text(c.a, x, d.y);
          d.fonte(9.5, PRETO, "bold"); doc.text(c.b, x + rot, d.y);
          doc.setDrawColor(...LINHA); doc.setLineWidth(0.25); doc.line(x, d.y + h - (compacto ? 4.4 : 5), x + larg, d.y + h - (compacto ? 4.4 : 5));
        });
        d.y += h;
      }
      d.y += compacto ? 3 : 6;
    }
    if (p.destaques && p.destaques.length) {
      d.secao(p.destaquesTitulo || "Destaques", 8);
      p.destaques.forEach((t) => {
        d.fonte(10, PRETO); const ls = d.caber(t, L - 2 * M - 6);
        d.espaco(ls.length * 5);
        doc.setFillColor(...VERMELHO); doc.circle(M + 1.2, d.y - 1.2, 0.9, "F");
        d.fonte(10, PRETO); doc.text(ls, M + 5, d.y, { lineHeightFactor: 1.3 });
        d.y += ls.length * 4.6 + (compacto === 2 ? 0 : compacto ? 0.4 : 1.2);
      });
      d.y += compacto ? 3 : 6;
    }
    d.secao("Sobre a máquina", 14);
    d.paragrafo(p.descricao.replace(/: as fotos desta página são de lá/, ""), M, L - 2 * M, compacto === 2 ? 8.5 : compacto ? 9 : 10, PRETO);
    d.y += compacto ? 1 : 4;
    d.paragrafo("Dados técnicos: Husqvarna Brasil. Itens de série e disponibilidade podem variar. Preço, condição e estoque: consulte a loja DIAFER.", M, L - 2 * M, 8, CINZA);
    d.rodape("Veja fotos e fale com a DIAFER", url, p.cat === "robos" ? CFG.automower.whatsapp : CFG.vendaOnline.whatsapp);
    return { doc, nome: "Ficha DIAFER - Husqvarna " + nomeArquivo(p.nome) + ".pdf" };
  }
  const nomeArquivo = (t) => t.replace(/[®™]/g, "").replace(/[\\/:*?"<>|]+/g, "-").trim();

  async function pdfLista(itens) {
    const [d, fotos] = await Promise.all([novoPdf(), Promise.all(itens.map((i) => imagem(i.img, 420, "JPEG")))]);
    const doc = d.doc;
    d.y = 24;
    d.fonte(28, PRETO, "bold", true); doc.text("Lista de máquinas Husqvarna", M, d.y);
    d.y += 7;
    d.fonte(10, CINZA); doc.text(contagem(itens) + ". Não é um orçamento: consulte preço e estoque na loja.", M, d.y);
    d.y += 9;
    itens.forEach((i, n) => {
      const h = 30;
      d.espaco(h);
      const f = fotos[n], y = d.y;
      if (f) { const k = Math.min(38 / f.w, 25 / f.h); doc.addImage(f.dado, "JPEG", M + (38 - f.w * k) / 2, y + (25 - f.h * k) / 2, f.w * k, f.h * k, undefined, "FAST"); }
      d.fonte(16, PRETO, "bold", true); doc.text(d.caber(i.nome, 95)[0], M + 44, y + 8);
      d.fonte(9.5, CINZA); doc.text(d.caber(i.tipo, 95)[0], M + 44, y + 13.5);
      d.fonte(9.5, VERMELHO, "bold"); doc.textWithLink("Ver fotos e ficha técnica", M + 44, y + 20, { url: linkDe(i) });
      d.fonte(9, CINZA); doc.text("Quantidade", L - M, y + 7, { align: "right" });
      d.fonte(18, PRETO, "bold", true); doc.text(String(i.qtd), L - M, y + 15, { align: "right" });
      doc.setDrawColor(...LINHA); doc.setLineWidth(0.3); doc.line(M, y + h - 2, L - M, y + h - 2);
      d.y += h + 2;
    });
    d.rodape("Monte a sua lista no site da DIAFER", new URL("index.html", location.href.split(/[?#]/)[0]).href, itens.every((i) => i.cat === "robos") ? CFG.automower.whatsapp : CFG.vendaOnline.whatsapp);
    return { doc, nome: "Lista DIAFER - Husqvarna.pdf" };
  }

  const podeMandarArquivo = (() => {
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File(["x"], "x.pdf", { type: "application/pdf" })] })); } catch (e) { return false; }
  })();
  let gerando = false;
  // modo "baixar" salva o arquivo; "enviar" abre o compartilhar do aparelho
  async function entregarPdf(fazer, modo, botao) {
    if (gerando) return;
    gerando = true;
    if (botao) { botao.disabled = true; botao.classList.add("is-busy"); }
    try {
      const r = await fazer();
      if (modo === "enviar" && podeMandarArquivo) {
        const arq = new File([r.doc.output("blob")], r.nome, { type: "application/pdf" });
        try { await navigator.share({ files: [arq] }); return; }
        catch (e) { if (e && e.name === "AbortError") return; }
      }
      r.doc.save(r.nome);
      aviso("PDF baixado.");
    } catch (e) {
      console.error(e);
      aviso("Não deu para gerar o PDF. Confira a internet e tente de novo.");
    } finally {
      gerando = false;
      if (botao) { botao.disabled = false; botao.classList.remove("is-busy"); }
    }
  }
  function baixarFicha(p, botao, modo) { marcar("ficha_pdf", { produto: p.nome }); return entregarPdf(() => pdfFicha(p), modo || "baixar", botao); }

  /* =========================== compartilhar =========================== */
  let cShare, pShare;
  function compartilhar(p) {
    pShare = p;
    if (!cShare) {
      cShare = camada("fz-share", "Compartilhar modelo", `
        <div class="fz-share__box" data-lenis-prevent>
          <button type="button" class="fz-x" data-fz-fechar aria-label="Fechar">${IC.x}</button>
          <div class="fz-share__prod"></div>
          <a class="fz-op fz-op--wa" data-s="wa" target="_blank" rel="noopener">${IC.wa}<span><b>Enviar no WhatsApp</b><small>Link com a foto e a ficha</small></span></a>
          ${podeMandarArquivo ? `<button type="button" class="fz-op" data-s="pdf">${IC.pdf}<span><b>Enviar a ficha em PDF</b><small>Manda o arquivo pronto</small></span></button>` : ""}
          <button type="button" class="fz-op" data-s="copiar">${IC.link}<span><b>Copiar o link</b><small>Para colar onde quiser</small></span></button>
          ${navigator.share && TOQUE ? `<button type="button" class="fz-op" data-s="mais">${IC.share}<span><b>Outros aplicativos</b><small>Instagram, e-mail e mais</small></span></button>` : ""}
        </div>`);
      cShare.el.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-s]"); if (!b) return;
        const q = pShare, url = linkDe(q);
        marcar("compartilhar_produto", { produto: q.nome, meio: b.dataset.s });
        if (b.dataset.s === "wa") cShare.fechar();
        if (b.dataset.s === "pdf") { await baixarFicha(q, b, "enviar"); cShare.fechar(); }
        if (b.dataset.s === "copiar") { const ok = await copiar(url); cShare.fechar(); aviso(ok ? "Link copiado." : url); }
        if (b.dataset.s === "mais") { try { await navigator.share({ title: "Husqvarna " + q.nome, text: textoDe(q), url }); cShare.fechar(); } catch (err) { /* a pessoa desistiu */ } }
      });
    }
    $(".fz-share__prod", cShare.el).innerHTML = `<img src="${p.img}" alt=""><span><small>${esc(p.tipo)}</small><b>${esc(p.nome)}</b></span>`;
    $('[data-s="wa"]', cShare.el).href = "https://wa.me/?text=" + encodeURIComponent(textoDe(p) + "\n" + linkDe(p));
    if (podeMandarArquivo) prepararPdf().catch(() => {});
    cShare.abrir(".fz-x");
  }
  const textoDe = (p) => `Veja a Husqvarna ${p.nome} (${p.tipo.toLowerCase()}) no site da DIAFER, com fotos e ficha técnica:`;
  async function copiar(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const a = document.createElement("textarea");
      a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (x) {}
      a.remove(); return ok;
    }
  }

  /* =========================== minha lista ============================ */
  const CHAVE = "dh_lista";
  let memoria = null;
  function ler() {
    if (memoria) return memoria;
    try { const v = JSON.parse(localStorage.getItem(CHAVE)); memoria = Array.isArray(v) ? v.filter((i) => i && i.id && i.nome && i.img && i.qtd > 0) : []; } catch (e) { memoria = []; }
    return memoria;
  }
  function gravar(l) {
    memoria = l;
    try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) {}
    pintar();
  }
  window.addEventListener("storage", (e) => { if (e.key === CHAVE) { memoria = null; pintar(); } });
  const naLista = (id) => ler().some((i) => i.id === id);
  const total = (l) => l.reduce((s, i) => s + i.qtd, 0);
  const contagem = (l) => `${l.length} ${l.length === 1 ? "modelo" : "modelos"} · ${total(l)} ${total(l) === 1 ? "unidade" : "unidades"}`;
  function alternar(p) {
    if (naLista(p.id)) { gravar(ler().filter((i) => i.id !== p.id)); aviso(`${p.nome} saiu da lista.`); return; }
    gravar(ler().concat({ id: p.id, nome: p.nome, tipo: p.tipo, cat: p.cat, img: p.img, qtd: 1 }));
    marcar("lista_adicionar", { produto: p.nome });
    aviso(`${p.nome} entrou na lista.`, { rotulo: "Ver lista", fazer: abrirLista });
  }

  let cLista;
  function abrirLista() {
    if (!cLista) {
      cLista = camada("fz-lista", "Minha lista", `
        <div class="fz-lista__box" data-lenis-prevent>
          <div class="fz-lista__topo"><div><h2 class="display h-md">Minha lista</h2><p data-l-conta></p></div><button type="button" class="fz-x" data-fz-fechar aria-label="Fechar">${IC.x}</button></div>
          <div class="fz-lista__itens" data-l-itens></div>
          <div class="fz-lista__pe" data-l-pe></div>
        </div>`);
      cLista.el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-l]"); if (!b) return;
        const id = b.dataset.id, l = ler();
        const qtd = (n) => gravar(l.map((i) => (i.id === id ? Object.assign({}, i, { qtd: Math.max(1, Math.min(MAX_QTD, i.qtd + n)) }) : i)));
        if (b.dataset.l === "mais") qtd(1);
        if (b.dataset.l === "menos") qtd(-1);
        if (b.dataset.l === "tirar") gravar(l.filter((i) => i.id !== id));
        if (b.dataset.l === "limpar") { gravar([]); aviso("Lista limpa.", { rotulo: "Desfazer", fazer: () => gravar(l) }); }
        if (b.dataset.l === "pdf") { marcar("lista_pdf", { itens: l.length }); entregarPdf(() => pdfLista(l), TOQUE ? "enviar" : "baixar", b); }
        if (b.dataset.l === "enviar") {
          // robô tem atendimento próprio, então vai em uma conversa separada
          const robos = b.dataset.grupo === "robos";
          cLista.fechar();
          window.Contato.abrir({ lista: l.filter((i) => (i.cat === "robos") === robos) });
        }
        if (b.dataset.l === "ver") { const i = l.find((x) => x.id === id); cLista.fechar(); abrirFicha(i); }
      });
    }
    pintarLista();
    cLista.abrir(".fz-x");
  }
  function pintarLista() {
    if (!cLista) return;
    const l = ler(), robos = l.filter((i) => i.cat === "robos"), outras = l.filter((i) => i.cat !== "robos");
    $("[data-l-conta]", cLista.el).textContent = l.length ? contagem(l) : "";
    // guarda qual botão tinha o foco: a lista é redesenhada a cada toque
    const a = document.activeElement, alvo = a && a.dataset && a.dataset.l && a.dataset.id ? `[data-l="${a.dataset.l}"][data-id="${a.dataset.id}"]` : null;
    $("[data-l-itens]", cLista.el).innerHTML = l.length ? l.map((i) => `
      <div class="fz-item">
        <button type="button" class="fz-item__img" data-l="ver" data-id="${esc(i.id)}" aria-label="Ver a ficha de ${esc(i.nome)}"><img src="${esc(i.img)}" alt=""></button>
        <div class="fz-item__txt"><b>${esc(i.nome)}</b><small>${esc(i.tipo)}</small>
          <div class="fz-qtd"><button type="button" data-l="menos" data-id="${esc(i.id)}" aria-label="Diminuir"${i.qtd < 2 ? " disabled" : ""}>−</button><span>${i.qtd}</span><button type="button" data-l="mais" data-id="${esc(i.id)}" aria-label="Aumentar">+</button></div>
        </div>
        <button type="button" class="fz-item__x" data-l="tirar" data-id="${esc(i.id)}" aria-label="Tirar ${esc(i.nome)} da lista">${IC.lixo}</button>
      </div>`).join("") : `<div class="fz-vazio">${IC.lista}<p><b>Sua lista está vazia.</b><br>Toque no <b>+</b> dos modelos para juntar tudo e pedir de uma vez só.</p></div>`;
    const enviar = (g, t) => `<button type="button" class="btn btn-wa" data-l="enviar" data-grupo="${g}">${IC.wa} ${t}</button>`;
    $("[data-l-pe]", cLista.el).innerHTML = l.length ? `
      ${robos.length && outras.length ? `<p>Os robôs têm um especialista próprio, por isso são duas conversas.</p>` : ""}
      ${outras.length ? enviar("outras", robos.length ? "Pedir as máquinas" : "Pedir no WhatsApp") : ""}
      ${robos.length ? enviar("robos", outras.length ? "Pedir os robôs" : "Pedir no WhatsApp") : ""}
      <div class="fz-lista__sec"><button type="button" class="btn btn-ghost" data-l="pdf">${IC.pdf} Lista em PDF</button><button type="button" class="fz-limpar" data-l="limpar">Limpar</button></div>` : "";
    if (alvo && cLista.aberta) { const n = $(alvo, cLista.el); (n && !n.disabled ? n : $(".fz-x", cLista.el)).focus({ preventScroll: true }); }
  }
  // atualiza o contador do topo, os botões "+" dos cards e a gaveta
  function pintar() {
    const l = ler();
    $$("[data-lista-conta]").forEach((s) => { s.textContent = l.length; s.hidden = !l.length; });
    $$("[data-lista]").forEach((b) => {
      const on = naLista(b.dataset.lista);
      if (b.classList.contains("is-on") === on && b.dataset.pronto) return;
      b.dataset.pronto = "1";
      b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on);
      const t = $("span", b);
      if (t) t.textContent = on ? "Na lista" : "Pôr na lista";
      const i = $("svg", b); if (i) i.outerHTML = on ? IC.ok : IC.mais;
    });
    pintarLista();
  }

  function abrirFicha(p) {
    if (window.ModalProduto && achar(p.id)) window.ModalProduto.abrir(p.id);
    else location.href = paginaDe(p);
  }

  /* ============================ busca geral ============================ */
  let cBusca, indice = null, achados = [], sel = 0;
  function indexar() {
    const grupos = {}; (window.GRUPOS_LINHA || []).forEach((g) => (grupos[g.id] = g.nome));
    Object.assign(grupos, { tratores: "Trator", "giro-zero": "Giro zero", robos: "Robô Automower cortador de grama" });
    indice = produtos().map((p) => ({ p, nome: colado(p.nome), tudo: simples([p.nome, p.tipo, grupos[p.cat] || "", p.resumo].join(" ")), junto: colado([p.nome, p.tipo, grupos[p.cat] || ""].join(" ")) }));
  }
  function procurar(q) {
    const c = colado(q), partes = simples(q).split(/\s+/).filter((t) => t.length > 1 || /\d/.test(t));
    if (!c) return [];
    // plural simples: "roçadeiras" acha "roçadeira"
    const tem = (i, t) => i.tudo.includes(t) || i.junto.includes(colado(t)) || (t.length > 4 && t.endsWith("s") && i.tudo.includes(t.slice(0, -1)));
    return indice.map((i) => {
      let n = 0;
      if (i.nome === c) n = 100; else if (i.nome.startsWith(c)) n = 80; else if (i.nome.includes(c)) n = 60;
      else if (i.junto.includes(c)) n = 40; else if (partes.length && partes.every((t) => tem(i, t))) n = 20;
      return { p: i.p, n };
    }).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 24).map((x) => x.p);
  }
  function abrirBusca() {
    if (!cBusca) {
      cBusca = camada("fz-busca", "Buscar modelo", `
        <div class="fz-busca__box" data-lenis-prevent>
          <div class="fz-busca__campo">${IC.busca}<input type="search" placeholder="Modelo ou tipo, ex.: 143, gerador" aria-label="Buscar em toda a linha" autocomplete="off" enterkeyhint="search"><button type="button" class="fz-x" data-fz-fechar aria-label="Fechar">${IC.x}</button></div>
          <div class="fz-busca__res" aria-live="polite"></div>
        </div>`);
      const inp = $("input", cBusca.el), res = $(".fz-busca__res", cBusca.el);
      const SUG = ["Giro zero", "Trator", "Roçadeira", "Motosserra", "Soprador", "Gerador", "Robô"];
      const desenhar = () => {
        const q = inp.value.trim();
        if (!q) { achados = []; res.innerHTML = `<p class="fz-busca__dica">Procure entre os ${indice.length} modelos do site:</p><div class="fz-sug">${SUG.map((s) => `<button type="button" data-sug-b="${s}">${s}</button>`).join("")}</div>`; return; }
        achados = procurar(q); sel = 0;
        res.innerHTML = achados.length ? achados.map((p, i) => `<button type="button" class="fz-res${i ? "" : " is-sel"}" data-res="${i}"><img src="${p.img}" alt="" loading="lazy"><span><b>${esc(p.nome)}</b><small>${esc(p.tipo)}</small></span>${p.chips && p.chips[0] ? `<em>${esc(p.chips[0][0])}</em>` : ""}</button>`).join("")
          : `<p class="fz-busca__dica">Não achamos “${esc(q)}”. Confira o modelo ou <a href="#" data-contato>pergunte para a loja</a>.</p>`;
        res.scrollTop = 0;
      };
      const escolher = (p) => { marcar("busca_abrir", { produto: p.nome, busca: inp.value }); cBusca.fechar(); abrirFicha(p); };
      let t0; inp.addEventListener("input", () => { clearTimeout(t0); t0 = setTimeout(() => indice && desenhar(), 90); });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); clearTimeout(t0); if (indice) { const s = sel; desenhar(); if (achados[s]) escolher(achados[s]); } }
        if ((e.key === "ArrowDown" || e.key === "ArrowUp") && achados.length) {
          e.preventDefault();
          sel = Math.max(0, Math.min(achados.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1)));
          $$(".fz-res", res).forEach((b, i) => { b.classList.toggle("is-sel", i === sel); if (i === sel) b.scrollIntoView({ block: "nearest" }); });
        }
      });
      res.addEventListener("click", (e) => {
        const r = e.target.closest("[data-res]"), s = e.target.closest("[data-sug-b]");
        if (r) escolher(achados[+r.dataset.res]);
        if (s) { inp.value = s.dataset.sugB; desenhar(); }
        if (e.target.closest("[data-contato]")) cBusca.fechar();
      });
      cBusca.desenhar = desenhar;
    }
    cBusca.abrir("input");
    $("input", cBusca.el).select();
    if (indice) { cBusca.desenhar(); return; }
    const res = $(".fz-busca__res", cBusca.el);
    res.innerHTML = '<p class="fz-busca__dica">Carregando os modelos…</p>';
    carregarLinha().then(() => { indexar(); cBusca.desenhar(); }).catch(() => { res.innerHTML = '<p class="fz-busca__dica">Sem conexão. Feche e tente de novo.</p>'; });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || $(".contact.is-open") || pilha.some((o) => o.aberta)) return;
    e.preventDefault(); abrirBusca();
  });

  /* ============================ ampliar foto =========================== */
  let cZoom;
  function ampliar(src, alt) {
    if (!cZoom) {
      cZoom = camada("fz-zoom", "Foto ampliada", `<button type="button" class="fz-x" data-fz-fechar aria-label="Fechar">${IC.x}</button><div class="fz-zoom__area" data-lenis-prevent><img alt=""></div><p>Toque na foto para aproximar</p>`);
      const area = $(".fz-zoom__area", cZoom.el), img = $("img", area);
      img.addEventListener("click", (e) => {
        const r = img.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
        const on = area.classList.toggle("is-perto");
        if (on) { area.scrollLeft = img.offsetWidth * fx - area.clientWidth / 2; area.scrollTop = img.offsetHeight * fy - area.clientHeight / 2; }
      });
      area.addEventListener("click", (e) => { if (e.target === area) cZoom.fechar(); });
    }
    $(".fz-zoom__area", cZoom.el).classList.remove("is-perto");
    const img = $("img", cZoom.el); img.src = src; img.alt = alt || "";
    cZoom.el.classList.toggle("is-foto", /\.jpe?g/.test(src));
    cZoom.abrir(".fz-x");
  }

  /* ========================== botões no site ========================== */
  // atalhos dentro de cada card do catálogo
  const htmlCard = (p) => `<div class="prod__atalhos">
    <button type="button" data-lista="${p.id}" aria-pressed="false" aria-label="Pôr ${esc(p.nome)} na lista" title="Pôr na lista">${IC.mais}</button>
    <button type="button" data-share="${p.id}" aria-label="Compartilhar ${esc(p.nome)}" title="Compartilhar">${IC.share}</button></div>`;
  // linha de botões da ficha
  const htmlFicha = (p) => `<div class="pm__acoes">
    <button type="button" data-share="${p.id}">${IC.share}<span>Compartilhar</span></button>
    <button type="button" data-pdf="${p.id}">${IC.pdf}<b>Baixar PDF</b></button>
    <button type="button" data-lista="${p.id}" aria-pressed="false">${IC.mais}<span>Pôr na lista</span></button></div>`;

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-share], [data-pdf], [data-lista], [data-abrir-lista], [data-abrir-busca]");
    if (!b) return;
    e.preventDefault();
    if (b.hasAttribute("data-abrir-lista")) return abrirLista();
    if (b.hasAttribute("data-abrir-busca")) return abrirBusca();
    const p = achar(b.dataset.share || b.dataset.pdf || b.dataset.lista);
    if (!p) return;
    if (b.dataset.share) compartilhar(p);
    else if (b.dataset.pdf) baixarFicha(p, b);
    else alternar(p);
  });

  // lupa e lista no cabeçalho de todas as páginas
  const cab = $(".header__in");
  if (cab) {
    const h = document.createElement("div");
    h.className = "htools";
    h.innerHTML = `<button type="button" data-abrir-busca aria-label="Buscar modelo" title="Buscar modelo (tecla /)">${IC.busca}</button><button type="button" data-abrir-lista aria-label="Minha lista" title="Minha lista">${IC.lista}<i data-lista-conta hidden>0</i></button>`;
    cab.insertBefore(h, $(".btn-desk", cab) || $(".burger", cab));
    h.addEventListener("click", () => { if (document.body.classList.contains("menu-open")) $(".burger").click(); }, true);
  }
  pintar();

  window.Ferramentas = { htmlCard, htmlFicha, compartilhar, baixarFicha, abrirLista, abrirBusca, ampliar, pintar, paginaDe, linkDe, carregarLinha, icones: IC, _pdf: { ficha: pdfFicha, lista: pdfLista } };
})();
