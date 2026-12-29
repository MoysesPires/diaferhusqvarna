/* Medição de visitas (Google Analytics 4) e aviso de cookies.
   O Google só é carregado DEPOIS que a pessoa aceita, e só no endereço oficial:
   o site de teste mostra o aviso, mas não envia nada.
   O código do Analytics fica em config.js, em "medicao". */
(function () {
  "use strict";
  const M = (window.SITE_CONFIG || {}).medicao || {};
  if (!M.ga4) return;
  const CHAVE = "dh_cookies";
  const oficial = location.hostname === M.dominio;
  let naMemoria = null, carregado = false;
  const ler = () => { try { return localStorage.getItem(CHAVE) || naMemoria; } catch (e) { return naMemoria; } };
  const gravar = (v) => { naMemoria = v; try { localStorage.setItem(CHAVE, v); } catch (e) {} };

  function ligar() {
    if (!oficial) return;
    window["ga-disable-" + M.ga4] = false;
    if (carregado) return;
    carregado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // aceita medir visitas e anúncios; não monta público para anúncio personalizado
    window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "granted", ad_user_data: "granted", ad_personalization: "denied" });
    window.gtag("js", new Date());
    window.gtag("config", M.ga4, { cookie_domain: M.dominio, cookie_prefix: "hq", allow_google_signals: false });
    const s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(M.ga4);
    document.head.appendChild(s);
  }
  function desligar() {
    window["ga-disable-" + M.ga4] = true;
    document.cookie.split(";").forEach((c) => {
      const n = c.split("=")[0].trim();
      if (/^hq_/.test(n)) ["", "; domain=" + location.hostname, "; domain=." + location.hostname].forEach((d) => { document.cookie = n + "=; max-age=0; path=/" + d; });
    });
  }

  let aviso = null;
  function mostrar() {
    if (aviso) return;
    aviso = document.createElement("section");
    aviso.className = "cookies"; aviso.setAttribute("aria-label", "Aviso de cookies");
    aviso.innerHTML = `<p>Podemos usar cookies do Google para contar as visitas e saber quais anúncios funcionam? <a href="privacidade.html">Saiba mais</a></p>
      <div><button type="button" data-ck="nao">Recusar</button><button type="button" data-ck="sim">Aceitar</button></div>`;
    document.body.appendChild(aviso);
    aviso.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ck]");
      if (!b) return;
      gravar(b.dataset.ck);
      if (b.dataset.ck === "sim") ligar(); else desligar();
      aviso.remove(); aviso = null;
    });
  }

  if (ler() === "sim") ligar(); else if (ler() !== "nao") mostrar();

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-cookies]")) { e.preventDefault(); mostrar(); return; }
    // toque em telefone (assistência não recebe WhatsApp, só ligação)
    const t = e.target.closest('a[href^="tel:"]');
    if (t && carregado) window.gtag("event", "clique_ligar", { telefone: t.getAttribute("href").slice(4) });
  });
})();
