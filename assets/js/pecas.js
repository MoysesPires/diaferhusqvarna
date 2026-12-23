/* Página da assistência: vitrine de peças e acessórios (possíveis produtos). */
(function () {
  "use strict";
  const grid = document.querySelector("[data-pecas]");
  const tabs = document.querySelector("[data-pecas-tabs]");
  if (!grid || !tabs || !window.PECAS) return;
  const P = window.PECAS, G = window.PECAS_GRUPOS || [];

  tabs.innerHTML = '<span class="tabs__pill"></span>' + G.map((g, i) =>
    `<button type="button" data-tab="${g.id}" class="${i ? "" : "is-on"}">${g.nome}<sup>${P.filter((p) => p.g === g.id).length}</sup></button>`).join("");
  grid.innerHTML = P.map((p) => `
    <figure class="peca" data-g="${p.g}">
      <div class="peca__img"><img src="${p.img}" alt="${p.nome}" loading="lazy"></div>
      <figcaption><small>${p.tipo}</small><span>${p.nome}</span></figcaption>
    </figure>`).join("");

  const pill = tabs.querySelector(".tabs__pill");
  function moverPill(b) {
    pill.style.left = b.offsetLeft + "px"; pill.style.width = b.offsetWidth + "px";
    pill.style.top = b.offsetTop + "px"; pill.style.height = b.offsetHeight + "px";
    if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - 20, behavior: "smooth" });
  }
  function filtrar(id, animar) {
    const b = tabs.querySelector(`button[data-tab="${id}"]`);
    tabs.querySelectorAll("button").forEach((x) => x.classList.toggle("is-on", x === b));
    moverPill(b);
    const cards = Array.from(grid.children);
    cards.forEach((c) => c.classList.toggle("is-hidden", c.dataset.g !== id));
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    if (animar && window.gsap) gsap.fromTo(cards.filter((c) => c.dataset.g === id), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.03, ease: "expo.out", clearProps: "transform,opacity" });
  }
  tabs.addEventListener("click", (e) => { const b = e.target.closest("button[data-tab]"); if (b) filtrar(b.dataset.tab, true); });
  window.addEventListener("resize", () => moverPill(tabs.querySelector("button.is-on")));
  // link direto para um grupo: assistencia-tecnica.html#pecas-rocadeiras
  const doLink = () => { const h = location.hash.replace("#pecas-", ""); return G.some((g) => g.id === h) ? h : null; };
  const inicial = doLink();
  filtrar(inicial || G[0].id, false);
  const rolar = () => { const y = document.getElementById("pecas").getBoundingClientRect().top + window.scrollY - 70; if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); };
  if (inicial) window.addEventListener("load", () => setTimeout(rolar, 300));
  requestAnimationFrame(() => moverPill(tabs.querySelector("button.is-on")));
  if (document.fonts) document.fonts.ready.then(() => moverPill(tabs.querySelector("button.is-on")));
})();
