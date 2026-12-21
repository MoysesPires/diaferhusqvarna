/* Monta as partes da Home que vêm dos dados (categorias e lojas). */
(function () {
  "use strict";
  const CFG = window.SITE_CONFIG;
  const seta = '<svg viewBox="0 0 24 24"><use href="#seta-d"/></svg>';

  const cats = document.querySelector("[data-cats]");
  if (cats) {
    cats.innerHTML = (window.CATEGORIAS || []).map((c, i) => {
      const larga = c.larga === "full" ? " cat--full" : i < 2 ? " cat--wide" : "";
      const n = String(i + 1).padStart(2, "0");
      const corpo = `<span class="cat__n">${n}</span><span class="cat__go">${seta}</span>
        <span class="cat__img"><img src="${c.img}" alt="" loading="lazy"></span>
        <h3>${c.nome}</h3><p>${c.texto}</p>`;
      return c.link
        ? `<a class="cat${larga}" href="${c.link}" data-tilt data-reveal data-cursor="Ver">${corpo}</a>`
        : `<button type="button" class="cat${larga}" data-tilt data-reveal data-contato data-categoria="${c.nome}" data-cursor="Consultar">${corpo}</button>`;
    }).join("");
  }

  const lista = document.querySelector("[data-lojas]");
  if (lista) {
    lista.innerHTML = CFG.lojas.map((l) => `
      <button type="button" class="store-row" data-loja="${l.id}" data-contato>
        <i></i><span><b>${l.rotulo || l.cidade}</b><small>${l.destaque ? l.destaque + " · " : ""}${l.endereco}</small></span><span>${l.uf}</span>
      </button>`).join("");
  }
  const rod = document.querySelector("[data-lojas-rodape]");
  if (rod) rod.innerHTML = CFG.lojas.map((l) => `<li>${l.rotulo || l.cidade + "/" + l.uf}${l.telefoneLoja ? " · " + l.telefoneLoja : ""}</li>`).join("");

  document.querySelectorAll("[data-aviso-oferta]").forEach((p) => (p.textContent = "*" + CFG.oferta.aviso));
})();
