/* Página da assistência: catálogo de acessórios, lubrificantes e ferramentas
   (possíveis produtos, sem preço). Dados em pecas-dados.js.
   Links diretos: #pecas-rocadeiras abre um grupo; ?para=143rs mostra o que serve
   em um modelo; ?q=fio busca. */
(function () {
  "use strict";
  const sec = document.getElementById("pecas");
  const grid = document.querySelector("[data-pecas]"), tabs = document.querySelector("[data-pecas-tabs]");
  if (!sec || !grid || !tabs || !window.PECAS || !window.Ferramentas) return;
  const F = window.Ferramentas, P = F.pecas(), G = window.PECAS_GRUPOS || [];
  const $ = (s) => sec.querySelector(s);
  const inp = $("[data-pecas-q]"), chips = $("[data-pecas-tipos]"), conta = $("[data-pecas-conta]"), mais = $("[data-pecas-mais]"), filtro = $("[data-pecas-para]");
  const POR_VEZ = 24;
  const url = new URL(location.href);
  const APELIDO = { outros: "robos" };
  const doLink = () => { const h = location.hash.replace("#pecas-", ""), g = APELIDO[h] || h; return G.some((x) => x.id === g) ? g : null; };
  let grupo = doLink() || G[0].id, tipo = "", limite = POR_VEZ;
  let para = url.searchParams.get("para") || "", nomePara = "";
  if (para && !P.some((p) => p.m && p.m.includes(para))) para = "";
  inp.value = url.searchParams.get("q") || "";

  tabs.innerHTML = '<span class="tabs__pill"></span>' + G.map((g) =>
    `<button type="button" data-tab="${g.id}">${g.nome}<sup>${P.filter((p) => p.g === g.id).length}</sup></button>`).join("");
  const pill = tabs.querySelector(".tabs__pill");
  function moverPill() {
    const b = tabs.querySelector("button.is-on");
    pill.style.opacity = b ? 1 : 0;
    if (!b) return;
    pill.style.left = b.offsetLeft + "px"; pill.style.width = b.offsetWidth + "px";
    pill.style.top = b.offsetTop + "px"; pill.style.height = b.offsetHeight + "px";
    if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - 20, behavior: "smooth" });
  }

  const card = (p) => `
    <article class="peca">
      <div class="peca__img">${p.i ? `<img src="${p.img}" alt="" loading="lazy">` : F.iconePeca(p.g)}</div>
      <div class="peca__txt"><small>${F.esc(p.t)}</small><b>${F.esc(p.n)}</b>${p.a ? `<p title="${F.esc(p.a)}">Serve em: ${F.esc(p.a)}</p>` : ""}${p.c ? `<i>Cód. ${p.c}</i>` : ""}</div>
      <button type="button" class="peca__mais" data-lista="${p.id}" aria-pressed="false" aria-label="Pôr ${F.esc(p.n)} na lista" title="Pôr na lista">${F.icones.mais}</button>
    </article>`;

  function desenhar(animar) {
    const q = inp.value.trim(), geral = !!(q || para);
    let l = para ? P.filter((p) => p.m && p.m.includes(para)) : P;
    if (q) l = F.procurarPecas(q, l);
    if (!geral) l = l.filter((p) => p.g === grupo);
    // tipos dentro do que está na tela
    const tipos = [...new Set(l.map((p) => p.t))];
    if (!tipos.includes(tipo)) tipo = "";
    chips.innerHTML = tipos.length > 1 ? `<button type="button" data-tipo="" class="${tipo ? "" : "is-on"}">Todos</button>` + tipos.map((t) => `<button type="button" data-tipo="${t}" class="${t === tipo ? "is-on" : ""}">${t} <sup>${l.filter((p) => p.t === t).length}</sup></button>`).join("") : "";
    if (tipo) l = l.filter((p) => p.t === tipo);
    tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("is-on", !geral && b.dataset.tab === grupo));
    moverPill();
    filtro.hidden = !para;
    if (para) filtro.innerHTML = `<span>Itens que servem no <b>${F.esc(nomePara || para.toUpperCase())}</b></span><button type="button" data-pecas-limpar>Ver todos</button>`;
    conta.textContent = l.length ? `${l.length} ${l.length === 1 ? "item" : "itens"}` : "";
    grid.innerHTML = l.length ? l.slice(0, limite).map(card).join("") : `<p class="pecas__vazio">Não achamos esse item aqui. Ligue para a assistência no (15) 99640-4279 que a gente consulta para você.</p>`;
    mais.hidden = l.length <= limite;
    if (!mais.hidden) mais.querySelector("span").textContent = `Mostrar mais (${l.length - limite})`;
    F.pintar();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    if (animar && window.gsap && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(grid.querySelectorAll(".peca"), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.015, ease: "expo.out", clearProps: "transform,opacity" });
  }
  const soltarPara = () => { para = ""; url.searchParams.delete("para"); url.searchParams.delete("q"); history.replaceState(history.state, "", url.pathname + url.search); };

  tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (!b) return; grupo = b.dataset.tab; tipo = ""; limite = POR_VEZ; inp.value = ""; if (para) soltarPara(); desenhar(true); });
  chips.addEventListener("click", (e) => { const b = e.target.closest("[data-tipo]"); if (!b) return; tipo = b.dataset.tipo; limite = POR_VEZ; desenhar(true); });
  filtro.addEventListener("click", (e) => { if (e.target.closest("[data-pecas-limpar]")) { soltarPara(); tipo = ""; limite = POR_VEZ; desenhar(true); } });
  mais.addEventListener("click", () => { limite += POR_VEZ * 2; desenhar(false); });
  let t0; inp.addEventListener("input", () => { clearTimeout(t0); t0 = setTimeout(() => { tipo = ""; limite = POR_VEZ; desenhar(false); }, 120); });
  window.addEventListener("resize", moverPill);

  desenhar(false);
  const rolar = () => { const y = sec.getBoundingClientRect().top + window.scrollY - ((document.querySelector(".header") || {}).offsetHeight || 70) + 20; if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); };
  if (para || inp.value || doLink()) window.addEventListener("load", () => setTimeout(rolar, 300));
  window.addEventListener("hashchange", () => { const g = doLink(); if (g) { grupo = g; tipo = ""; inp.value = ""; if (para) soltarPara(); desenhar(false); rolar(); } });
  requestAnimationFrame(moverPill);
  if (document.fonts) document.fonts.ready.then(moverPill);
  // nome bonito do modelo: vem da linha completa, que só é baixada quando precisa
  if (para) F.carregarLinha().then(() => { const p = (window.PRODUTOS || []).find((x) => x.id === para); if (p) { nomePara = p.nome; desenhar(false); } }).catch(() => {});
})();
