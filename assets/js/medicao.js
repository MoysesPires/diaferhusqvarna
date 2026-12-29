/* Medição de visitas (Google Analytics 4 e Pixel da Meta) e aviso de cookies.
   Google e Meta só são carregados DEPOIS que a pessoa aceita, e só no endereço oficial:
   o site de teste mostra o aviso, mas não envia nada.
   Os códigos ficam em config.js, em "medicao". */
(function () {
  "use strict";
  const M = (window.SITE_CONFIG || {}).medicao || {};
  if (!M.ga4 && !M.pixel) return;
  // "2": o aceite antigo (dh_cookies) valia só para o Google, então pergunta de novo
  const CHAVE = "dh_cookies2";
  try { localStorage.removeItem("dh_cookies"); } catch (e) {}
  const oficial = location.hostname === M.dominio;
  let naMemoria = null, carregado = false;
  const ler = () => { try { return localStorage.getItem(CHAVE) || naMemoria; } catch (e) { return naMemoria; } };
  const gravar = (v) => { naMemoria = v; try { localStorage.setItem(CHAVE, v); } catch (e) {} };

  function ligar() {
    if (!oficial) return;
    window["ga-disable-" + M.ga4] = false;
    if (carregado) { if (window.fbq) window.fbq("consent", "grant"); return; }
    carregado = true;
    if (M.ga4) ligarGoogle();
    if (M.pixel) ligarMeta();
  }
  function ligarGoogle() {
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
  function ligarMeta() {
    const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    window._fbq = n; n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
    n.disablePushState = true;
    // sem eventos automáticos: a Meta não lê botões nem campos, só recebe o que enviamos aqui
    n("set", "autoConfig", false, M.pixel);
    n("init", M.pixel);
    n("track", "PageView");
    const s = document.createElement("script");
    s.async = true; s.src = "https://connect.facebook.net/pt_BR/fbevents.js";
    document.head.appendChild(s);
  }
  function desligar() {
    if (window.fbq) window.fbq("consent", "revoke");
    window["ga-disable-" + M.ga4] = true;
    document.cookie.split(";").forEach((c) => {
      const n = c.split("=")[0].trim();
      // a Meta grava os dela (_fbp, _fbc) no domínio principal, diafer.com.br
      if (/^(hq_|_fb[pc]$)/.test(n)) ["", "; domain=" + location.hostname, "; domain=." + location.hostname, "; domain=." + location.hostname.split(".").slice(1).join(".")].forEach((d) => { document.cookie = n + "=; max-age=0; path=/" + d; });
    });
  }

  let aviso = null;
  function mostrar() {
    if (aviso) return;
    aviso = document.createElement("section");
    aviso.className = "cookies"; aviso.setAttribute("aria-label", "Aviso de cookies");
    aviso.innerHTML = `<p>Podemos usar cookies do Google e da Meta para contar as visitas, saber quais anúncios funcionam e mostrar anúncios nossos a você? <a href="privacidade.html">Saiba mais</a></p>
      <div><button type="button" data-ck="nao">Recusar</button><button type="button" data-ck="sim">Aceitar</button></div>`;
    document.body.appendChild(aviso);
    aviso.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ck]");
      if (!b) return;
      const antes = ler();
      gravar(b.dataset.ck);
      if (b.dataset.ck === "sim") ligar(); else if (antes === "sim") desligar();
      aviso.remove(); aviso = null;
    });
  }

  if (ler() === "sim") ligar(); else if (ler() !== "nao") mostrar();

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-cookies]")) { e.preventDefault(); mostrar(); return; }
    // toque em telefone (assistência não recebe WhatsApp, só ligação)
    const t = e.target.closest('a[href^="tel:"]');
    if (t && carregado) {
      const d = { telefone: t.getAttribute("href").slice(4) };
      if (window.gtag) window.gtag("event", "clique_ligar", d);
      if (window.fbq) window.fbq("trackCustom", "CliqueLigar", d);
    }
  });
})();
