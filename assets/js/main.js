/* =====================================================================
   DIAFER × HUSQVARNA — interações e animações compartilhadas
   GSAP + ScrollTrigger + Lenis (via CDN)
   ===================================================================== */
(function () {
  "use strict";
  const doc = document.documentElement;
  doc.classList.remove("no-js");
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (!location.hash) window.scrollTo(0, 0);
  const REDUZ = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TOQUE = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const temGSAP = !!window.gsap;
  if (REDUZ || !temGSAP) doc.classList.add("reduced");
  if (temGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const CFG = window.SITE_CONFIG || {};

  /* ------------------------- rolagem suave ------------------------- */
  let lenis = null;
  if (!REDUZ && window.Lenis && temGSAP) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  // âncoras internas
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute("data-contato")) return;
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const alvo = document.querySelector(id);
    if (!alvo) return;
    e.preventDefault();
    document.body.classList.remove("menu-open");
    if (lenis) lenis.scrollTo(alvo, { offset: -70, duration: 1.6 });
    else alvo.scrollIntoView({ behavior: "smooth" });
  });

  /* ------------------------- texto dividido ------------------------ */
  function dividir(el) {
    if (el.dataset.dividido) return;
    el.dataset.dividido = "1";
    const nos = Array.from(el.childNodes);
    el.innerHTML = "";
    nos.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { el.appendChild(document.createTextNode(" ")); return; }
          const w = document.createElement("span");
          w.className = "split-line"; w.style.display = "inline-block";
          const i = document.createElement("span"); i.textContent = p;
          w.appendChild(i); el.appendChild(w);
        });
      } else if (n.nodeName === "BR") {
        el.appendChild(n);
      } else {
        const w = document.createElement("span");
        w.className = "split-line"; w.style.display = "inline-block";
        const i = document.createElement("span"); i.appendChild(n);
        w.appendChild(i); el.appendChild(w);
      }
    });
  }
  function entrarTexto(el, atraso) {
    dividir(el);
    if (!temGSAP || REDUZ) return;
    gsap.fromTo($$(".split-line > span", el), { yPercent: 110, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.15, ease: "expo.out", stagger: 0.045, delay: atraso || 0 });
  }

  /* --------------------------- preloader --------------------------- */
  function preloader() {
    const p = $(".preloader");
    return new Promise((ok) => {
      // link direto de um modelo (?m=...) vai direto para a ficha, sem a abertura animada
      if (!p || !temGSAP || REDUZ || new URLSearchParams(location.search).has("m")) { if (p) p.remove(); document.body.classList.remove("is-loading"); ok(); return; }
      const rapido = sessionStorage.getItem("dh_visto") === "1";
      sessionStorage.setItem("dh_visto", "1");
      const num = $(".preloader__count", p), obj = { v: 0 };
      const d = rapido ? 0.4 : 0.7;
      gsap.set(".preloader__panel--top", { yPercent: -101 });
      gsap.set(".preloader__panel--bot", { yPercent: 101 });
      const tl = gsap.timeline({ onComplete: () => { p.remove(); document.body.classList.remove("is-loading"); } });
      // 1. logo entra e o contador sobe
      tl.from(".preloader__logo", { scale: 0.55, opacity: 0, rotate: -8, duration: 0.9 * d, ease: "back.out(1.7)" })
        .to(obj, { v: 100, duration: 1.5 * d, ease: "power2.inOut", onUpdate: () => (num.textContent = Math.round(obj.v)) }, "<")
        // 2. a tela fecha em amarelo DIAFER
        .to(".preloader__panel--top", { yPercent: 0, duration: 0.6, ease: "expo.inOut" }, "-=0.25")
        .to(".preloader__panel--bot", { yPercent: 0, duration: 0.6, ease: "expo.inOut" }, "<")
        .to(".preloader__count, .preloader__tag", { opacity: 0, duration: 0.3 }, "<")
        .to(".preloader__logo", { scale: 1.08, duration: 0.75, ease: "expo.inOut" }, "<")
        .set(p, { backgroundColor: "transparent" })
        .add(ok)
        // 3. abre revelando o site
        .to(".preloader__logo", { scale: 0.9, opacity: 0, duration: 0.45, ease: "power2.in" }, "+=0.05")
        .to(".preloader__panel--top", { yPercent: -100, duration: 0.85, ease: "expo.inOut" }, "-=0.15")
        .to(".preloader__panel--bot", { yPercent: 100, duration: 0.85, ease: "expo.inOut" }, "<");
    });
  }

  /* ---------------------------- cabeçalho -------------------------- */
  function cabecalho() {
    const h = $(".header");
    if (!h) return;
    let ultimo = 0;
    const tick = (y) => {
      h.classList.toggle("is-scrolled", y > 40);
      if (!document.body.classList.contains("menu-open")) h.classList.toggle("is-hidden", y > ultimo && y > 500);
      ultimo = y;
      const on = y > window.innerHeight * 0.8;
      $$(".fab, .mbar").forEach((b) => b.classList.toggle("is-on", on));
    };
    if (lenis) lenis.on("scroll", ({ scroll }) => tick(scroll));
    else window.addEventListener("scroll", () => tick(window.scrollY), { passive: true });
    tick(window.scrollY);
    const burger = $(".burger");
    if (burger) burger.addEventListener("click", () => {
      document.body.classList.toggle("menu-open");
      burger.setAttribute("aria-expanded", document.body.classList.contains("menu-open"));
      if (lenis) document.body.classList.contains("menu-open") ? lenis.stop() : lenis.start();
    });
    $$(".mobile-menu a").forEach((a) => a.addEventListener("click", () => { document.body.classList.remove("menu-open"); if (lenis) lenis.start(); }));
  }

  /* ----------------------------- cursor ---------------------------- */
  function cursor() {
    if (TOQUE || REDUZ || !temGSAP) return;
    const c = document.createElement("div"); c.className = "cursor"; c.innerHTML = "<span></span>";
    const d = document.createElement("div"); d.className = "cursor-dot";
    document.body.append(c, d);
    const xTo = gsap.quickTo(c, "x", { duration: 0.5, ease: "power3" }), yTo = gsap.quickTo(c, "y", { duration: 0.5, ease: "power3" });
    const dx = gsap.quickTo(d, "x", { duration: 0.1 }), dy = gsap.quickTo(d, "y", { duration: 0.1 });
    window.addEventListener("pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); dx(e.clientX); dy(e.clientY); }, { passive: true });
    document.addEventListener("pointerover", (e) => {
      const l = e.target.closest("[data-cursor]");
      const h = e.target.closest("a, button, input, select, [data-tilt]");
      c.classList.toggle("is-label", !!l);
      c.classList.toggle("is-hover", !l && !!h);
      if (l) c.querySelector("span").textContent = l.dataset.cursor;
    });
  }

  /* --------------------------- magnético --------------------------- */
  function magnetico() {
    if (TOQUE || REDUZ || !temGSAP) return;
    $$("[data-magnetic]").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.35); yTo((e.clientY - r.top - r.height / 2) * 0.45);
      });
      el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }

  /* ------------------------------ tilt ----------------------------- */
  function tilt() {
    if (TOQUE || REDUZ) return;
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--ry", (x - 0.5) * 12 + "deg"); el.style.setProperty("--rx", (0.5 - y) * 10 + "deg");
        el.style.setProperty("--mx", x * 100 + "%"); el.style.setProperty("--my", y * 100 + "%");
      });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg"); });
    });
  }

  /* ---------------------------- reveals ---------------------------- */
  function reveals() {
    if (!temGSAP || REDUZ) { $$("[data-reveal]").forEach((e) => (e.style.opacity = 1)); return; }
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 88%",
      onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.09 })
    });
    $$("[data-split]").forEach((el) => {
      dividir(el);
      gsap.fromTo($$(".split-line > span", el), { yPercent: 115, rotate: 3 }, {
        yPercent: 0, rotate: 0, duration: 1.1, ease: "expo.out", stagger: 0.04,
        scrollTrigger: { trigger: el, start: "top 86%" }
      });
    });
    $$("[data-parallax]").forEach((el) => {
      const v = parseFloat(el.dataset.parallax) || 0.15;
      gsap.fromTo(el, { yPercent: -v * 50 }, { yPercent: v * 50, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
  }

  /* ---------------------------- marquee ---------------------------- */
  function marquees() {
    $$(".marquee").forEach((m) => {
      const track = $(".marquee__track", m);
      track.innerHTML += track.innerHTML; // duplica para loop
      if (!temGSAP || REDUZ) return;
      const dir = m.dataset.dir === "-1" ? -1 : 1;
      const tw = gsap.to(track, { xPercent: -50 * dir, duration: parseFloat(m.dataset.speed) || 28, ease: "none", repeat: -1 });
      if (dir < 0) gsap.set(track, { xPercent: -50 });
      if (lenis) lenis.on("scroll", ({ velocity }) => {
        const v = Math.min(5, 1 + Math.abs(velocity) * 0.12);
        gsap.to(tw, { timeScale: velocity < 0 ? -v : v, duration: 0.3, overwrite: true, onComplete: () => gsap.to(tw, { timeScale: 1, duration: 1 }) });
      });
    });
  }

  /* --------------------------- contadores -------------------------- */
  function contadores() {
    $$("[data-count]").forEach((el) => {
      const fim = parseFloat(el.dataset.count), sep = el.dataset.sep !== "no";
      const fmt = (v) => (sep ? Math.round(v).toLocaleString("pt-BR") : Math.round(v));
      if (!temGSAP || REDUZ) { el.textContent = fmt(fim); return; }
      const o = { v: parseFloat(el.dataset.from || 0) };
      el.textContent = fmt(o.v);
      ScrollTrigger.create({
        trigger: el, start: "top 90%", once: true,
        onEnter: () => gsap.to(o, { v: fim, duration: 2.2, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.v)) })
      });
    });
  }

  /* ---------------------------- manifesto -------------------------- */
  function manifesto() {
    const p = $(".manifesto p");
    if (!p) return;
    const destaque = (p.dataset.hl || "").split(",").map((s) => s.trim().toLowerCase());
    p.innerHTML = p.textContent.trim().split(/\s+/).map((w) => `<span class="w${destaque.includes(w.toLowerCase().replace(/[.,!?]/g, "")) ? " hl" : ""}">${w}</span>`).join(" ");
    const ws = $$(".w", p);
    if (!temGSAP || REDUZ) { ws.forEach((w) => (w.style.opacity = 1)); return; }
    gsap.to(ws, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: p, start: "top 80%", end: "bottom 45%", scrub: true } });
  }

  /* ------------------------ galeria horizontal --------------------- */
  function horizontal() {
    const sec = $(".hscroll");
    if (!sec || !temGSAP || REDUZ) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 761px)", () => {
      const track = $(".hscroll__track", sec);
      const dist = () => track.scrollWidth - window.innerWidth;
      const tw = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true } });
      $$(".hcard img", sec).forEach((img) => {
        gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: "none", scrollTrigger: { trigger: img.parentElement, containerAnimation: tw, start: "left right", end: "right left", scrub: true } });
      });
    });
  }

  /* ----------------------------- vídeo ----------------------------- */
  // player do YouTube (o "origin" evita o erro de configuração do player)
  function ytSrc(id) {
    return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1&origin=${encodeURIComponent(location.origin)}`;
  }

  // post do Instagram numa janela por cima da página
  function abrirInsta(url) {
    const m = url.match(/instagram\.com\/(p|reel)\/([A-Za-z0-9_-]+)/);
    if (!m || !/^https?:$/.test(location.protocol)) { window.open(url, "_blank", "noopener"); return; }
    const box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Vídeo do Instagram da DIAFER");
    box.innerHTML = `<div class="lightbox__card"><button type="button" class="lightbox__x" aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><iframe src="https://www.instagram.com/${m[1]}/${m[2]}/embed/" title="Instagram da DIAFER" allowfullscreen scrolling="no"></iframe><a href="${url}" target="_blank" rel="noopener">Abrir no Instagram</a></div>`;
    const fechar = () => { box.classList.remove("is-on"); setTimeout(() => box.remove(), 350); document.removeEventListener("keydown", esc); };
    const esc = (e) => { if (e.key === "Escape") fechar(); };
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest(".lightbox__x")) fechar(); });
    document.addEventListener("keydown", esc);
    document.body.appendChild(box);
    requestAnimationFrame(() => box.classList.add("is-on"));
    box.querySelector(".lightbox__x").focus();
  }

  function videos() {
    $$("[data-video]").forEach((v) => {
      const id = CFG.videoYoutubeId;
      const play = () => {
        if (!id) { v.querySelector(".video__tag").textContent = "Vídeo em breve"; return; }
        // aberto direto do computador (file://) o YouTube recusa o player: abre no YouTube
        if (!/^https?:$/.test(location.protocol)) { window.open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener"); return; }
        v.classList.add("is-playing");
        v.innerHTML = `<iframe src="${ytSrc(id)}" title="Sítio do Diafinho: trator x giro zero" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
      };
      v.addEventListener("click", play);
      v.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); play(); } });
      if (id && !v.dataset.capa) {
        const img = v.querySelector("img");
        if (img) { img.onerror = () => { img.onerror = null; img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; }; img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`; }
      }
    });
    // vídeos do Instagram e do YouTube que só carregam ao clicar (inclusive os do modal)
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-insta], [data-yt]");
      if (!el || el.classList.contains("is-playing")) return;
      e.preventDefault();
      if (el.dataset.insta) { abrirInsta(el.dataset.insta); return; }
      if (!/^https?:$/.test(location.protocol)) { window.open(`https://www.youtube.com/watch?v=${el.dataset.yt}`, "_blank", "noopener"); return; }
      el.classList.add("is-playing");
      el.insertAdjacentHTML("beforeend", `<iframe src="${ytSrc(el.dataset.yt)}" title="Vídeo" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`);
    });
    $$("[data-episodio]").forEach((a) => {
      if (CFG.episodioUrl) { a.href = CFG.episodioUrl; a.target = "_blank"; a.rel = "noopener"; }
      else a.addEventListener("click", (e) => { e.preventDefault(); a.querySelector("span").textContent = "Link em breve"; });
    });
  }

  /* ------------------------------ FAQ ------------------------------ */
  function faq() {
    $$(".qa").forEach((q) => {
      const b = $("button", q), a = $(".qa__a", q);
      b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", () => {
        const abrir = !q.classList.contains("is-open");
        $$(".qa.is-open").forEach((o) => { if (o !== q) { o.classList.remove("is-open"); $("button", o).setAttribute("aria-expanded", "false"); fecharEl($(".qa__a", o)); } });
        q.classList.toggle("is-open", abrir); b.setAttribute("aria-expanded", abrir);
        abrir ? abrirEl(a) : fecharEl(a);
      });
    });
    function abrirEl(a) { if (temGSAP) gsap.to(a, { height: "auto", duration: 0.6, ease: "expo.out", onComplete: () => ScrollTrigger.refresh() }); else a.style.height = "auto"; }
    function fecharEl(a) { if (temGSAP) gsap.to(a, { height: 0, duration: 0.5, ease: "expo.out", onComplete: () => ScrollTrigger.refresh() }); else a.style.height = 0; }
  }

  /* ---------------------------- folhas ----------------------------- */
  function folhas() {
    const cv = $("[data-folhas]");
    if (!cv || !window.Folhas) return;
    const mobile = window.innerWidth < 760;
    const cl = mobile ? { x: 0.5, y: 0.36, rx: 0.42, ry: 0.2 } : JSON.parse(cv.dataset.clareira || '{"x":0.62,"y":0.46,"rx":0.24,"ry":0.3}');
    const f = window.Folhas(cv, { clareira: cl, alvo: cv.closest("section"), densidade: parseFloat(cv.dataset.densidade || 1) });
    if (temGSAP && !REDUZ) {
      ScrollTrigger.create({ trigger: cv.closest("section"), start: "top top", end: "bottom top", scrub: true, onUpdate: (s) => f.espalhar(s.progress * 1.2) });
      const img = $(".hero__media img");
      if (img) gsap.to(img, { scale: 1.15, yPercent: 8, ease: "none", scrollTrigger: { trigger: cv.closest("section"), start: "top top", end: "bottom top", scrub: true } });
    }
    const hint = $(".hero__hint");
    if (hint) {
      if (TOQUE) hint.lastChild.textContent = " Deslize o dedo nas folhas";
      cv.closest("section").addEventListener("pointermove", () => temGSAP && gsap.to(hint, { opacity: 0, duration: 0.6, delay: 1.5 }), { once: true });
    }
  }

  /* -------------------------- mapa da home ------------------------- */
  function mapaHome() {
    const cv = $("[data-mapa-home]");
    if (!cv || !window.Mapa) return;
    let m = null;
    const iniciar = () => {
      if (m) return;
      m = window.Mapa(cv, { lojas: CFG.lojas, raio100: true, aoClicar: (l) => window.Contato && window.Contato.abrir({ loja: l.id }) });
      m.visaoBrasil();
      setTimeout(() => m.visaoLojas(2600), 200);
    };
    new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { iniciar(); o.disconnect(); } }, { rootMargin: "200px" }).observe(cv);
    $$("[data-loja]").forEach((b) => {
      b.addEventListener("mouseenter", () => m && m.focoLoja(b.dataset.loja));
      b.addEventListener("focus", () => m && m.focoLoja(b.dataset.loja));
    });
    const box = cv.parentElement;
    box.addEventListener("mouseleave", () => m && (m.definir({ lojaFoco: null }), m.visaoLojas(1400)));
    $(".stores__list") && $(".stores__list").addEventListener("mouseleave", () => m && (m.definir({ lojaFoco: null }), m.visaoLojas(1400)));
  }

  /* --------------------------- oferta (home) ------------------------ */
  function oferta() {
    const sec = $(".offer");
    if (!sec || !temGSAP || REDUZ) return;
    gsap.from(".offer__num", { yPercent: 30, scale: 0.8, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: sec, start: "top 70%" } });
    gsap.from(".offer__x", { xPercent: 20, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: sec, start: "top 60%" } });
    gsap.from(".offer__badges span", { y: 20, opacity: 0, stagger: 0.08, duration: 0.8, ease: "back.out(2)", scrollTrigger: { trigger: ".offer__badges", start: "top 90%" } });
  }

  /* ----------------------- destaque (home) ------------------------- */
  function destaque() {
    const f = $(".feature");
    if (!f || !temGSAP || REDUZ) return;
    gsap.fromTo(".feature__img img", { xPercent: 40, rotate: 4 }, { xPercent: 0, rotate: 0, ease: "power2.out", scrollTrigger: { trigger: f, start: "top 90%", end: "center 55%", scrub: 1 } });
    gsap.fromTo(".feature__big", { xPercent: 30 }, { xPercent: -10, ease: "none", scrollTrigger: { trigger: f, start: "top bottom", end: "bottom top", scrub: true } });
  }

  /* ------------------------------ início --------------------------- */
  function heroEntrada() {
    const t = $("[data-hero-title]");
    if (t) entrarTexto(t, 0);
    if (temGSAP && !REDUZ) {
      gsap.from(".hero__side > *, .hero__bottom, .offer-pill, .hero__hint", { y: 30, opacity: 0, duration: 1, stagger: 0.08, delay: 0.35, ease: "expo.out" });
      gsap.fromTo(".header", { yPercent: -100 }, { yPercent: 0, y: 0, duration: 1, ease: "expo.out", delay: 0.2, clearProps: "transform" });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    cabecalho(); magnetico(); tilt(); marquees(); contadores(); manifesto(); videos(); faq(); mapaHome(); oferta(); destaque();
    if (typeof window.paginaProdutos === "function") window.paginaProdutos({ dividir, entrarTexto, lenis, REDUZ, TOQUE });
    reveals();
    preloader().then(() => {
      folhas();
      heroEntrada();
      if (typeof window.paginaProdutosEntrada === "function") window.paginaProdutosEntrada();
      if (temGSAP) ScrollTrigger.refresh();
    });
    const ano = $("[data-ano]"); if (ano) ano.textContent = new Date().getFullYear();
  });
  window.addEventListener("load", () => temGSAP && ScrollTrigger.refresh());
})();
