/* =====================================================================
   CONTATO — escolhe a cidade, voa no mapa até ela e abre o WhatsApp
   certo, conforme as regras de "atendimento" do config.js:
   tratores e giro zero a até 150 km de uma loja -> loja;
   outras máquinas a até 100 km -> loja; mais longe ou fora de SP/PR -> site.
   O estado é descoberto pela cidade escolhida.
   O visitante não vê qual unidade vai atender.
   ===================================================================== */
(function () {
  "use strict";
  // "Minha lista": vários modelos num pedido só
  const listaDe = (i) => (i && i.lista && i.lista.length ? i.lista : null);
  // aceita o id ("z560xs") ou o nome ("Z560XS"); texto livre volta null
  function acharProduto(v) {
    if (!v) return null;
    const k = String(v).toLowerCase().replace(/\s+/g, "");
    return (window.PRODUTOS || []).find((x) => x.id === k || x.nome.toLowerCase().replace(/\s+/g, "") === k) || null;
  }
  const CFG = window.SITE_CONFIG;
  const LOJAS = CFG.lojas;

  const UFS = [
    ["AC", "Acre", -9.0, -70.5], ["AL", "Alagoas", -9.6, -36.6], ["AP", "Amapá", 1.4, -51.8], ["AM", "Amazonas", -4.2, -64.6],
    ["BA", "Bahia", -12.5, -41.7], ["CE", "Ceará", -5.2, -39.5], ["DF", "Distrito Federal", -15.8, -47.9], ["ES", "Espírito Santo", -19.6, -40.6],
    ["GO", "Goiás", -15.9, -49.6], ["MA", "Maranhão", -5.0, -45.3], ["MT", "Mato Grosso", -12.9, -55.9], ["MS", "Mato Grosso do Sul", -20.5, -54.6],
    ["MG", "Minas Gerais", -18.5, -44.6], ["PA", "Pará", -3.8, -52.5], ["PB", "Paraíba", -7.2, -36.6], ["PE", "Pernambuco", -8.4, -37.9],
    ["PI", "Piauí", -7.7, -42.7], ["RJ", "Rio de Janeiro", -22.3, -42.6], ["RN", "Rio Grande do Norte", -5.8, -36.6], ["RS", "Rio Grande do Sul", -29.7, -53.3],
    ["RO", "Rondônia", -10.9, -62.8], ["RR", "Roraima", 2.1, -61.4], ["SC", "Santa Catarina", -27.3, -50.4], ["SE", "Sergipe", -10.6, -37.4],
    ["TO", "Tocantins", -10.2, -48.3]
  ];

  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const ICON = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.04 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 1 1 8 4.42m8.02-17.45A11.27 11.27 0 0 0 12.04.75 11.33 11.33 0 0 0 2.23 17.7L.62 23.6l6.04-1.58a11.3 11.3 0 0 0 5.38 1.37h.01A11.33 11.33 0 0 0 20.06 4.05"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/></svg>',
    seta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>'
  };

  let el, mapa, aberto = false, interesse = null, cidadeSel = null, ufSel = null, lojaSel = null, ultimoFoco = null, sugestoes = [], idxSug = -1;

  function montar() {
    el = document.createElement("div");
    el.className = "contact";
    el.setAttribute("data-lenis-prevent", "");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Fale com a DIAFER");
    el.innerHTML = `
      <div class="contact__side">
        <div class="contact__head">
          <img src="assets/img/diafer/logo-diafer.png" alt="DIAFER">
          <button class="contact__close" data-fechar aria-label="Fechar">${ICON.x}</button>
        </div>

        <div class="contact__step is-on" data-passo="1">
          <span class="eyebrow">Fale com a DIAFER</span>
          <h2 class="display h-md">Onde você <span class="yellow">está?</span></h2>
          <p class="lead">Escolha sua cidade e a gente te conecta com um especialista DIAFER.</p>
          <div class="interest" hidden></div>
          <div class="int-pick" data-int-pick hidden>
            <label>O que você procura?</label>
            <div class="terrain" role="group" aria-label="O que você procura">
              <button type="button" data-int="maquina">Trator ou giro zero</button>
              <button type="button" data-int="robo">Robô cortador</button>
              <button type="button" data-int="outra">Outras máquinas</button>
            </div>
          </div>
          <div class="field" data-campo-cidade>
            <label for="c-cidade">Sua cidade</label>
            <input id="c-cidade" type="text" autocomplete="off" placeholder="Digite o nome da sua cidade" aria-autocomplete="list" aria-controls="c-sug">
            <div class="suggest" id="c-sug" role="listbox"></div>
          </div>
          <div class="field" data-campo-uf hidden>
            <label for="c-uf">Seu estado</label>
            <select id="c-uf"><option value="">Selecione</option>${UFS.map((u) => `<option value="${u[0]}">${u[1]}</option>`).join("")}</select>
          </div>
          <div class="c-links">
            <button type="button" class="geo-btn" data-geo>${ICON.pin} Usar minha localização</button>
            <button type="button" class="geo-btn" data-outro>Moro fora de SP e PR</button>
          </div>
          <p class="c-dica">Ou toque na sua cidade no mapa.</p>
        </div>

        <div class="contact__step" data-passo="2">
          <span class="eyebrow" data-r-eyebrow>Tudo pronto</span>
          <div class="result" style="margin-top:18px">
            <small data-r-small>Seu atendimento</small>
            <h3 data-r-nome>Especialista DIAFER</h3>
            <p data-r-end></p>
            <div class="result__dist" data-r-dist></div>
          </div>
          <div class="field">
            <label for="c-nome">Seu nome (opcional)</label>
            <input id="c-nome" type="text" autocomplete="given-name" placeholder="Como podemos te chamar?">
          </div>
          <div class="msg-preview">
            <small>Mensagem que vai pronta no WhatsApp</small>
            <p data-msg></p>
          </div>
          <a class="btn btn-wa btn-lg" data-wa href="#" target="_blank" rel="noopener">${ICON.wa}<span>Chamar no WhatsApp</span></a>
          <p class="contact__note">Você fala direto com um especialista DIAFER pelo WhatsApp. Oferta: ${CFG.oferta.desconto}% à vista ou ${CFG.oferta.parcelas}x sem juros em ${CFG.oferta.linhas}.</p>
          <button type="button" class="back-link" data-voltar>${ICON.seta} Trocar cidade</button>
        </div>
      </div>
      <div class="contact__map">
        <canvas aria-hidden="true"></canvas>
        <div class="map-overlay"><span>Lojas DIAFER em SP e PR</span><span data-map-status>Escolha sua cidade</span></div>
      </div>`;
    document.body.appendChild(el);

    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-fechar]")) fechar();
      if (e.target.closest("[data-outro]")) mostrarEstados();
      if (e.target.closest("[data-voltar]")) voltar();
      if (e.target.closest("[data-geo]")) usarLocalizacao();
      const s = e.target.closest("[data-sug]");
      if (s) escolherCidade(sugestoes[+s.dataset.sug]);
      const wa = e.target.closest("[data-wa]");
      if (wa) {
        rastrear();
        // O nome da pessoa não fica no link, porque o Analytics lê o endereço dos links
        // clicados. Ele entra só aqui, na hora de abrir o WhatsApp.
        if (lojaSel && el.querySelector("#c-nome").value.trim()) {
          e.preventDefault();
          const u = linkWa(mensagem()), w = window.open(u, "_blank");
          if (w) { try { w.opener = null; } catch (x) {} } else location.href = u;
        }
      }
      const ib = e.target.closest("[data-int]");
      if (ib) {
        interesse = Object.assign({}, interesse, { escolha: ib.dataset.int });
        el.querySelectorAll("[data-int]").forEach((b) => b.classList.toggle("is-on", b === ib));
      }
    });
    const inp = el.querySelector("#c-cidade");
    inp.addEventListener("input", () => sugerir(inp.value));
    inp.addEventListener("keydown", (e) => {
      const box = el.querySelector(".suggest");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        idxSug = Math.max(0, Math.min(sugestoes.length - 1, idxSug + (e.key === "ArrowDown" ? 1 : -1)));
        box.querySelectorAll("button").forEach((b, i) => b.classList.toggle("is-active", i === idxSug));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (sugestoes.length) escolherCidade(sugestoes[Math.max(0, idxSug)]);
      }
    });
    el.querySelector("#c-uf").addEventListener("change", (e) => e.target.value && escolherOutroEstado(e.target.value));
    el.querySelector("#c-nome").addEventListener("input", atualizarLink);
    // botão "voltar" do celular fecha o contato em vez de sair do site
    window.addEventListener("popstate", () => { if (aberto) fechar(true); });
    inp.addEventListener("focus", () => sugerir(inp.value));
    document.addEventListener("keydown", (e) => { if (aberto && e.key === "Escape") fechar(); });

    mapa = window.Mapa(el.querySelector("canvas"), { lojas: LOJAS, raio100: false, aoClicar: escolherCidadeDaLoja });
  }

  function abrir(dados) {
    if (!el) montar();
    interesse = dados || null;
    ultimoFoco = document.activeElement;
    aberto = true;
    try { history.pushState({ contato: 1 }, ""); } catch (e) {}
    el.classList.add("is-open");
    el.scrollTop = 0;
    document.documentElement.style.overflow = "hidden";
    if (window.__lenis) window.__lenis.stop();
    const box = el.querySelector(".interest");
    const temInteresse = !!(interesse && (interesse.produto || interesse.categoria || listaDe(interesse)));
    el.querySelector("[data-int-pick]").hidden = temInteresse;
    el.querySelectorAll("[data-int]").forEach((b) => b.classList.remove("is-on"));
    if (temInteresse) {
      const p = acharProduto(interesse.produto), li = listaDe(interesse);
      box.hidden = false;
      box.innerHTML = li ? `<img src="${li[0].img}" alt="">Sua lista: <b>${li.length} ${li.length === 1 ? "item" : "itens"}</b>` : p ? `<img src="${p.img}" alt="">Interesse: <b>Husqvarna ${p.nome}</b>${interesse.area ? " · " + interesse.area + " m²" : ""}` : `Interesse: <b>${interesse.produto || interesse.categoria}</b>`;
    } else box.hidden = true;
    mapa.redimensionar();
    const lojaPedida = dados && dados.loja && LOJAS.find((l) => l.id === dados.loja);
    if (lojaPedida && cidadeDaLoja(lojaPedida)) {
      mapa.limpar();
      mapa.visaoLojas(0);
      setTimeout(() => escolherCidade(cidadeDaLoja(lojaPedida)), 500);
    } else if (cidadeSel) {
      // já escolheu a cidade antes: refaz o resultado com o novo interesse
      if (cidadeSel.soEstado) { lojaSel = ehRobo() ? automower() : site(); mostrarResultado({ atende: lojaSel, motivo: ehRobo() ? "robo" : "estado" }); }
      else { const r = destino(cidadeSel); lojaSel = r.atende; mostrarResultado(r); }
    } else {
      mapa.limpar();
      mapa.visaoBrasil();
      setTimeout(() => mapa.visaoLojas(2600), 250);
    }
    if (window.gsap) {
      gsap.fromTo(el, { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(150% at 50% 50%)", duration: 1, ease: "power3.inOut", clearProps: "clipPath" });
      gsap.from(el.querySelectorAll(".contact__step.is-on > *"), { y: 30, opacity: 0, duration: 0.8, stagger: 0.06, delay: 0.35, ease: "power3.out" });
    }
    setTimeout(() => el.querySelector(".contact__close").focus(), 50);
  }

  function fechar(peloVoltar) {
    if (!aberto) return;
    aberto = false;
    if (peloVoltar !== true && history.state && history.state.contato) { try { history.back(); } catch (e) {} }
    const fim = () => {
      el.classList.remove("is-open");
      document.documentElement.style.overflow = "";
      if (window.__lenis) window.__lenis.start();
      if (ultimoFoco) ultimoFoco.focus();
    };
    if (window.gsap) gsap.to(el, { clipPath: "circle(0% at 50% 50%)", duration: 0.7, ease: "power3.inOut", onComplete: () => { fim(); gsap.set(el, { clearProps: "clipPath" }); } });
    else fim();
  }

  function passo(n) {
    el.querySelectorAll(".contact__step").forEach((s) => s.classList.toggle("is-on", s.dataset.passo == n));
    // no celular, rola até o resultado e o botão do WhatsApp
    if (window.innerWidth <= 900 && n == 2) {
      const side = el.querySelector(".contact__side");
      el.scrollTo({ top: side.offsetTop - 10, behavior: "smooth" });
    }
    if (window.gsap) gsap.from(el.querySelectorAll(`.contact__step[data-passo="${n}"] > *`), { y: 26, opacity: 0, duration: 0.7, stagger: 0.06, ease: "power3.out" });
  }

  // cidade fora de SP e PR: escolhe só o estado
  function mostrarEstados() {
    const campoU = el.querySelector("[data-campo-uf]");
    campoU.hidden = false;
    el.querySelector(".suggest").classList.remove("is-on");
    el.querySelector("#c-uf").focus();
    mapa.limpar(); mapa.voarUF("BR", { lat: -15.5, lng: -50 }, 1800);
    status("Escolha seu estado");
  }

  function sugerir(q) {
    const box = el.querySelector(".suggest");
    const nq = norm(q);
    const base = window.GEO_CIDADES || [];
    let lista;
    if (!nq) {
      const nomes = [...new Set(LOJAS.map((l) => norm(l.cidade) + "|" + l.uf))];
      lista = base.filter((c) => nomes.includes(norm(c[0]) + "|" + c[1]));
    } else {
      const comeca = [], contem = [];
      base.forEach((c) => { const n = norm(c[0]); if (n.startsWith(nq)) comeca.push(c); else if (n.includes(nq)) contem.push(c); });
      lista = comeca.concat(contem);
    }
    sugestoes = lista.slice(0, 8);
    idxSug = -1;
    box.innerHTML = sugestoes.map((c, i) => `<button type="button" role="option" data-sug="${i}">${c[0]}<span>${c[1]}</span></button>`).join("") ||
      (nq ? `<button type="button" data-outro>Não achamos em SP e PR. Escolher outro estado<span>›</span></button>` : "");
    box.classList.toggle("is-on", !!box.innerHTML);
  }

  /* ----------------------------- regras ----------------------------- */
  // o interesse é de trator ou giro zero? (só essas linhas vão para as lojas)
  function ehLinhaLoja() {
    const A = CFG.atendimento;
    if (!interesse) return true;
    if (listaDe(interesse)) return interesse.lista.some((i) => A.categoriasLoja.includes(i.cat));
    if (interesse.escolha) return interesse.escolha === "maquina";
    const p = acharProduto(interesse.produto);
    if (p) return A.categoriasLoja.includes(p.cat);
    const txt = interesse.produto || interesse.categoria;
    if (txt) return /trator|giro/i.test(txt);
    return true;
  }

  // o interesse é de robô Automower? (vai sempre para o especialista em robôs)
  function ehRobo() {
    if (!interesse || !CFG.automower) return false;
    if (listaDe(interesse)) return interesse.lista.every((i) => i.cat === "robos");
    if (interesse.escolha) return interesse.escolha === "robo";
    const p = acharProduto(interesse.produto);
    if (p) return p.cat === "robos";
    return /rob[oô]|automower/i.test(interesse.produto || interesse.categoria || "");
  }
  function automower() {
    return Object.assign({}, CFG.automower, { id: "automower", lat: LOJAS[0].lat, lng: LOJAS[0].lng, cidade: "Itapeva" });
  }

  // Matriz x DIAFER Pro: divide os leads entre as duas
  function dividir(l) {
    const D = CFG.divisaoItapeva;
    if (!D || !D.lojas.includes(l.id)) return l;
    const porId = (id) => LOJAS.find((x) => x.id === id) || l;
    const p = acharProduto(interesse && interesse.produto);
    if (D.modo === "perfil" && p) return porId(D.profissionais.includes(p.id) ? D.paraProfissional : D.paraDemais);
    // sorteio meio a meio; o mesmo visitante cai sempre na mesma unidade
    let id = null;
    try { id = localStorage.getItem("dh_divisao"); } catch (e) {}
    if (!D.lojas.includes(id)) {
      id = D.lojas[Math.random() < 0.5 ? 0 : 1];
      try { localStorage.setItem("dh_divisao", id); } catch (e) {}
    }
    return porId(id);
  }

  function site() {
    return Object.assign({}, CFG.vendaOnline, { id: "site", lat: LOJAS[0].lat, lng: LOJAS[0].lng, cidade: "Itapeva" });
  }

  // decide quem atende a cidade escolhida
  function destino(cidade) {
    const A = CFG.atendimento;
    if (ehRobo()) return { atende: automower(), motivo: "robo" };
    // só lojas com WhatsApp recebem leads; SP fica em SP e PR fica em PR
    const candidatas = LOJAS.filter((l) => l.whatsapp && (!A.mesmoEstado.includes(cidade.uf) || l.uf === cidade.uf));
    const perto = candidatas.map((l) => ({ l, d: window.Mapa.distKm(cidade, l) })).sort((a, b) => a.d - b.d)[0];
    const raio = ehLinhaLoja() ? A.raioKm : (A.raioKmOutras || 100);
    if (!perto || perto.d > raio) return { atende: site(), motivo: "raio", perto };
    return { atende: dividir(perto.l), motivo: "loja", perto };
  }

  async function escolherCidade(c) {
    if (!c) return;
    if (document.activeElement) document.activeElement.blur();
    el.querySelector(".suggest").classList.remove("is-on");
    const inp = el.querySelector("#c-cidade");
    inp.value = c[0]; inp.blur();
    cidadeSel = { nome: c[0], uf: c[1], lat: c[2], lng: c[3], cod: c[4] };
    const r = destino(cidadeSel);
    lojaSel = r.atende;
    await window.Mapa.carregarMunicipios();
    mapa.definir({ uf: c[1], mun: c[4], usuario: { lat: c[2], lng: c[3], nome: c[0] }, loja: null, lojaFoco: null });
    status(`${c[0]} / ${c[1]}`);
    await mapa.voarCidade(cidadeSel, 2300);
    await espera(350);
    // mostra a cidade junto das unidades da região, sem apontar qual vai atender
    if (r.perto && r.perto.d < 260) mapa.enquadrar([cidadeSel, r.perto.l], 1500);
    mostrarResultado(r);
  }

  // clique numa cidade (ou no ícone) do mapa: escolhe aquela cidade
  function cidadeDaLoja(l) {
    return (window.GEO_CIDADES || []).find((c) => c[0] === l.cidade && c[1] === l.uf) || null;
  }
  function escolherCidadeDaLoja(l) {
    const c = l && cidadeDaLoja(l);
    if (!c) return;
    el.querySelector("[data-campo-uf]").hidden = true;
    passo(1);
    escolherCidade(c);
  }

  function escolherOutroEstado(sigla) {
    const u = UFS.find((x) => x[0] === sigla);
    ufSel = sigla; cidadeSel = { nome: u[1], uf: sigla, lat: u[2], lng: u[3], soEstado: true };
    lojaSel = ehRobo() ? automower() : site();
    mapa.limpar();
    mapa.definir({ uf: sigla, usuario: { lat: u[2], lng: u[3], nome: u[1] } });
    status(u[1]);
    mapa.voarUF(sigla, { lat: u[2], lng: u[3] }, 2000).then(async () => {
      await espera(300);
      mapa.enquadrar([{ lat: u[2], lng: u[3] }, LOJAS[0]], 1500);
      mostrarResultado({ atende: lojaSel, motivo: ehRobo() ? "robo" : "estado" });
    });
  }

  function mostrarResultado(r) {
    const q = (sel) => el.querySelector(sel);
    const oferta = ehLinhaLoja();
    q("[data-r-eyebrow]").textContent = "Tudo pronto";
    q("[data-r-small]").textContent = "Seu atendimento";
    q("[data-r-nome]").textContent = "Especialista DIAFER";
    q("[data-r-end]").textContent = r.motivo === "robo"
      ? "Um especialista DIAFER em robôs Automower® vai falar com você pelo WhatsApp e indicar o modelo certo para o seu terreno."
      : r.motivo === "loja"
      ? "Um especialista DIAFER que atende a sua região vai falar com você pelo WhatsApp."
      : "Um especialista DIAFER vai falar com você pelo WhatsApp e tirar todas as suas dúvidas.";
    const blocos = [];
    if (r.motivo === "loja" && oferta) {
      const d = r.perto ? r.perto.d : 999;
      blocos.push(`<div><b>${d <= 100 ? "No raio" : "Consulte"}</b><span>${d <= 100 ? "da entrega técnica (100 km)" : "a entrega técnica"}</span></div>`);
    }
    if (oferta) {
      if (r.motivo !== "loja") blocos.push(`<div><b>${CFG.oferta.desconto}%</b><span>de desconto à vista</span></div>`);
      blocos.push(`<div><b>${CFG.oferta.parcelas}x</b><span>sem juros no cartão</span></div>`);
    } else {
      blocos.push(`<div><b>Original</b><span>revenda autorizada Husqvarna</span></div>`, `<div><b>1989</b><span>DIAFER desde</span></div>`);
    }
    q("[data-r-dist]").innerHTML = blocos.join("");
    q(".contact__note").textContent = "Você fala direto com um especialista DIAFER pelo WhatsApp." + (oferta ? ` Oferta: ${CFG.oferta.desconto}% à vista ou ${CFG.oferta.parcelas}x sem juros em ${CFG.oferta.linhas}.` : "");
    atualizarLink();
    setTimeout(() => passo(2), 200);
  }

  // mensagem pronta do WhatsApp: cita o modelo quando a pessoa já escolheu um
  const linkWa = (msg) => `https://wa.me/${lojaSel.whatsapp}?text=${encodeURIComponent(msg)}`;
  function mensagem(semNome) {
    if (!cidadeSel) return "";
    const nome = semNome ? "" : el.querySelector("#c-nome").value.trim();
    const onde = cidadeSel.soEstado ? `do estado de ${cidadeSel.nome}` : `de ${cidadeSel.nome}/${cidadeSel.uf}`;
    const p = acharProduto(interesse && interesse.produto);
    const ESC = { maquina: "tratores e cortadores giro zero Husqvarna", robo: "robôs cortadores de grama Husqvarna", outra: "máquinas Husqvarna" };
    let txt = `Olá!${nome ? " Meu nome é " + nome + "." : ""} `;
    const li = listaDe(interesse);
    if (li) {
      txt += `Montei uma lista no site da DIAFER e quero um orçamento:\n${li.map((i) => `• ${i.qtd}x ${/husqvarna/i.test(i.nome) ? "" : "Husqvarna "}${i.nome} (${i.tipo.toLowerCase()}${i.cod ? ", cód. " + i.cod : ""})`).join("\n")}\n`;
    } else if (p) {
      txt += `Vi o Husqvarna ${p.nome} (${p.tipo.toLowerCase()}) no site da DIAFER e quero saber mais sobre ele.`;
      if (interesse.area) txt += ` É para uma área de ${interesse.area} m².`;
    } else {
      const item = interesse && interesse.produto ? interesse.produto
        : interesse && interesse.categoria ? `${interesse.categoria.toLowerCase()} Husqvarna`
        : ESC[(interesse && interesse.escolha) || "maquina"];
      txt += `Vim pelo site da DIAFER e tenho interesse em ${item}.`;
    }
    txt += `${li ? "" : " "}Sou ${onde}.`;
    if (li && ehLinhaLoja() && !li.every((i) => CFG.atendimento.categoriasLoja.includes(i.cat))) txt += ` Quero saber da condição de ${CFG.oferta.desconto}% à vista ou ${CFG.oferta.parcelas}x sem juros em ${CFG.oferta.linhas}.`;
    else if (ehLinhaLoja()) txt += ` Quero saber da condição de ${CFG.oferta.desconto}% à vista ou ${CFG.oferta.parcelas}x sem juros.`;
    return txt;
  }

  function atualizarLink() {
    if (!lojaSel || !cidadeSel) return;
    const msg = mensagem();
    el.querySelector("[data-msg]").textContent = msg;
    el.querySelector("[data-wa]").href = linkWa(mensagem(true));
  }

  function rastrear() {
    const dados = { atendimento: lojaSel && lojaSel.id, cidade: cidadeSel && cidadeSel.nome, uf: cidadeSel && cidadeSel.uf, produto: interesse && (listaDe(interesse) ? interesse.lista.map((i) => i.nome).join(", ").slice(0, 100) : interesse.produto || interesse.categoria) };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: "lead_whatsapp" }, dados));
    if (typeof window.fbq === "function") window.fbq("track", "Contact", dados);
    if (typeof window.gtag === "function") window.gtag("event", "generate_lead", dados);
  }

  function voltar() {
    cidadeSel = null; lojaSel = null; ufSel = null;
    passo(1);
    mapa.limpar();
    el.querySelector("[data-campo-uf]").hidden = true;
    el.querySelector("#c-uf").value = "";
    const inp = el.querySelector("#c-cidade");
    inp.value = ""; setTimeout(() => inp.focus(), 300);
    status("Escolha sua cidade");
    mapa.visaoLojas(1600);
  }

  function usarLocalizacao() {
    if (!navigator.geolocation) return;
    status("Localizando…");
    navigator.geolocation.getCurrentPosition((pos) => {
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      let melhor = null, md = Infinity;
      (window.GEO_CIDADES || []).forEach((c) => { const d = window.Mapa.distKm(p, { lat: c[2], lng: c[3] }); if (d < md) { md = d; melhor = c; } });
      if (melhor && md < 40) escolherCidade(melhor);
      else { mostrarEstados(); status("Você está fora de SP e PR"); }
    }, () => status("Não foi possível localizar"), { enableHighAccuracy: false, timeout: 8000 });
  }

  const status = (t) => { const s = el.querySelector("[data-map-status]"); if (s) s.textContent = t; };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  // qualquer elemento com data-contato abre o fluxo
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-contato]");
    if (!b) return;
    e.preventDefault();
    abrir({ produto: b.dataset.produto || null, categoria: b.dataset.categoria || null, area: b.dataset.area || null, loja: b.dataset.loja || null });
  });

  window.Contato = { abrir, fechar };
})();
