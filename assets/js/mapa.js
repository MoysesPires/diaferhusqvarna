/* =====================================================================
   MAPA DIAFER — mapa próprio em canvas (contornos IBGE), com voo de
   câmera até a cidade do cliente e rota até a loja mais próxima.
   Sem Google Maps, sem chave de API, sem custo.
   ===================================================================== */
(function () {
  "use strict";
  const K = Math.cos((24 * Math.PI) / 180); // correção de longitude na latitude da região
  const toX = (lng) => lng * K;
  const toY = (lat) => -lat;

  let munPromise = null;
  function carregarMunicipios() {
    if (window.GEO_MUN) return Promise.resolve();
    if (!munPromise) {
      munPromise = new Promise((ok) => {
        const s = document.createElement("script");
        s.src = "assets/js/geo-municipios.js";
        s.onload = ok; s.onerror = ok;
        document.head.appendChild(s);
      });
    }
    return munPromise;
  }

  function pathDeAneis(aneis) {
    const p = new Path2D();
    aneis.forEach((r) => {
      p.moveTo(toX(r[0]), toY(r[1]));
      for (let i = 2; i < r.length; i += 2) p.lineTo(toX(r[i]), toY(r[i + 1]));
      p.closePath();
    });
    return p;
  }

  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function distKm(a, b) {
    const R = 6371, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function Mapa(canvas, opts) {
    opts = Object.assign({ lojas: [], raio100: false, rotulos: true }, opts || {});
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, DPR = 1, visivel = true;
    const cam = { x: toX(-49.3), y: toY(-24.2), s: 60 }; // s = pixels por grau
    let tween = null;
    let alvos = []; // áreas clicáveis (ícone e nome de cada loja)
    const estado = { uf: null, mun: null, usuario: null, loja: null, rotaP: 0, rotaT0: 0, lojaFoco: null };

    // caminhos em coordenadas do "mundo"
    const ufs = (window.GEO_UFS || []).map(([sigla, aneis]) => ({ sigla, path: pathDeAneis(aneis) }));
    const regiao = ufs.filter((u) => u.sigla === "SP" || u.sigla === "PR");
    let munPaths = null, munTodos = null;
    carregarMunicipios().then(() => {
      if (!window.GEO_MUN) return;
      munPaths = {};
      munTodos = new Path2D();
      Object.keys(window.GEO_MUN).forEach((cod) => {
        const p = pathDeAneis(window.GEO_MUN[cod]);
        munPaths[cod] = p; munTodos.addPath(p);
      });
    });
    const cidades = window.GEO_CIDADES || [];

    function tamanho() {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(W * DPR));
      canvas.height = Math.max(1, Math.round(H * DPR));
    }

    function tela(lat, lng) {
      return [(toX(lng) - cam.x) * cam.s + W / 2, (toY(lat) - cam.y) * cam.s + H / 2];
    }

    function enquadrar(pontos, pad) {
      pad = pad == null ? 90 : pad;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      pontos.forEach((p) => {
        const x = toX(p.lng), y = toY(p.lat);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      });
      const w = Math.max(0.05, x1 - x0), h = Math.max(0.05, y1 - y0);
      // margem lateral maior para caber o nome da cidade ao lado do marcador
      const padX = Math.min(pad + 130, W * 0.38);
      const s = Math.min(Math.max(60, W - padX * 2) / w, Math.max(60, H - pad * 2) / h);
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.min(s, 2600) };
    }

    function voar(alvo, dur) {
      return new Promise((ok) => {
        const de = { x: cam.x, y: cam.y, s: cam.s };
        const dist = Math.hypot(alvo.x - de.x, alvo.y - de.y);
        const mergulho = Math.min(0.75, dist * Math.max(de.s, alvo.s) / Math.max(W, 1) * 0.35);
        dur = dur || 1800;
        tween = { de, alvo, t0: performance.now(), dur, mergulho, ok };
      });
    }

    function atualizarTween(agora) {
      if (!tween) return;
      const p = Math.min(1, (agora - tween.t0) / tween.dur);
      const e = easeInOut(p);
      cam.x = tween.de.x + (tween.alvo.x - tween.de.x) * e;
      cam.y = tween.de.y + (tween.alvo.y - tween.de.y) * e;
      const ls = Math.log(tween.de.s) + (Math.log(tween.alvo.s) - Math.log(tween.de.s)) * e;
      cam.s = Math.exp(ls) * (1 - tween.mergulho * Math.sin(Math.PI * p));
      if (p >= 1) { const ok = tween.ok; tween = null; ok(); }
    }

    function desenhar(agora) {
      requestAnimationFrame(desenhar);
      if (!visivel || !W) return;
      atualizarTween(agora);
      const t = agora / 1000;

      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      // fundo
      const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
      g.addColorStop(0, "#10140d"); g.addColorStop(1, "#060705");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // grade de latitude/longitude
      ctx.strokeStyle = "rgba(255,255,255,0.035)"; ctx.lineWidth = 1;
      const passoG = cam.s > 400 ? 0.25 : cam.s > 120 ? 1 : 5;
      const lngMin = (cam.x - W / 2 / cam.s) / K, lngMax = (cam.x + W / 2 / cam.s) / K;
      const latMax = -(cam.y - H / 2 / cam.s), latMin = -(cam.y + H / 2 / cam.s);
      ctx.beginPath();
      for (let l = Math.ceil(lngMin / passoG) * passoG; l < lngMax; l += passoG) { const [x] = tela(0, l); ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let l = Math.ceil(latMin / passoG) * passoG; l < latMax; l += passoG) { const [, y] = tela(l, 0); ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();

      // mundo -> tela
      const tx = W / 2 - cam.x * cam.s, ty = H / 2 - cam.y * cam.s;
      ctx.setTransform(DPR * cam.s, 0, 0, DPR * cam.s, DPR * tx, DPR * ty);
      const lw = 1 / cam.s;

      ufs.forEach((u) => {
        const reg = u.sigla === "SP" || u.sigla === "PR";
        ctx.fillStyle = reg ? "#151b11" : "#0d100b";
        ctx.fill(u.path);
      });
      if (munTodos && cam.s > 70) {
        ctx.strokeStyle = `rgba(200,215,170,${Math.min(0.11, (cam.s - 70) / 1400)})`;
        ctx.lineWidth = lw; ctx.stroke(munTodos);
      }
      ufs.forEach((u) => {
        ctx.strokeStyle = "rgba(220,230,200,0.16)"; ctx.lineWidth = lw * 1.1; ctx.stroke(u.path);
      });
      regiao.forEach((u) => { ctx.strokeStyle = "rgba(255,204,0,0.32)"; ctx.lineWidth = lw * 1.4; ctx.stroke(u.path); });

      if (estado.uf) {
        const u = ufs.find((x) => x.sigla === estado.uf);
        if (u) {
          ctx.fillStyle = `rgba(255,204,0,${0.08 + 0.04 * Math.sin(t * 2)})`; ctx.fill(u.path);
          ctx.strokeStyle = "#ffcc00"; ctx.lineWidth = lw * 2; ctx.stroke(u.path);
        }
      }
      if (estado.mun && munPaths && munPaths[estado.mun]) {
        const p = munPaths[estado.mun];
        ctx.fillStyle = `rgba(204,0,0,${0.22 + 0.08 * Math.sin(t * 3)})`; ctx.fill(p);
        ctx.strokeStyle = "#ff3b3b"; ctx.lineWidth = lw * 2; ctx.stroke(p);
      }

      // volta para coordenadas de tela
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

      // pontos de todas as cidades (constelação)
      if (cam.s > 30) {
        ctx.fillStyle = `rgba(225,232,205,${Math.min(0.32, cam.s / 600)})`;
        const r = Math.min(2, 0.6 + cam.s / 900);
        for (let i = 0; i < cidades.length; i++) {
          const [x, y] = tela(cidades[i][2], cidades[i][3]);
          if (x < -5 || y < -5 || x > W + 5 || y > H + 5) continue;
          ctx.fillRect(x - r / 2, y - r / 2, r, r);
        }
      }

      // raio de 100 km (entrega técnica)
      if (opts.raio100) {
        opts.lojas.forEach((l, i) => {
          const [x, y] = tela(l.lat, l.lng);
          const rpx = (100 / 111) * cam.s;
          ctx.beginPath(); ctx.arc(x, y, rpx, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,204,0,0.035)"; ctx.fill();
          ctx.setLineDash([4, 6]); ctx.lineDashOffset = -t * 8 - i * 3;
          ctx.strokeStyle = "rgba(255,204,0,0.28)"; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
        });
      }

      // rota animada
      if (estado.usuario && estado.loja && estado.rotaP > 0) {
        const p = Math.min(1, estado.rotaP);
        const [ax, ay] = tela(estado.usuario.lat, estado.usuario.lng);
        const [bx, by] = tela(estado.loja.lat, estado.loja.lng);
        const mx = (ax + bx) / 2, my = (ay + by) / 2, d = Math.hypot(bx - ax, by - ay);
        const cx = mx, cy = my - d * 0.28;
        ctx.save();
        ctx.beginPath();
        const N = 60;
        for (let i = 0; i <= N * p; i++) {
          const u = i / N, x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * cx + u * u * bx;
          const y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * cy + u * u * by;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.shadowColor = "rgba(255,204,0,.8)"; ctx.shadowBlur = 14;
        ctx.strokeStyle = "#ffcc00"; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 40;
        ctx.stroke(); ctx.restore();
      }

      // lojas (a loja em foco vem primeiro para reservar o lugar do rótulo)
      const rotulosUsados = [];
      alvos = [];
      const emFoco = (l) => estado.lojaFoco === l.id || (estado.loja && estado.loja.id === l.id);
      opts.lojas.map((l, i) => [l, i]).sort((a, b) => emFoco(b[0]) - emFoco(a[0])).forEach(([l, i]) => {
        let [x, y] = tela(l.lat, l.lng);
        if (l.ajusteMapa) { x += l.ajusteMapa[0]; y += l.ajusteMapa[1]; }
        if (x < -60 || y < -60 || x > W + 60 || y > H + 60) return;
        alvos.push({ l, caixa: [x - 18, y - 18, 36, 36] });
        const foco = estado.lojaFoco === l.id || (estado.loja && estado.loja.id === l.id);
        const pul = (t * 0.8 + i * 0.17) % 1;
        ctx.beginPath(); ctx.arc(x, y, 8 + pul * (foco ? 38 : 22), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,204,0,${(1 - pul) * 0.7})`; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, foco ? 9 : 6, 0, Math.PI * 2);
        ctx.fillStyle = "#ffcc00"; ctx.shadowColor = "rgba(255,204,0,.9)"; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(x, y, foco ? 3.5 : 2.5, 0, Math.PI * 2); ctx.fillStyle = "#181818"; ctx.fill();
        if (opts.rotulos) {
          ctx.font = `800 ${foco ? 22 : 15}px "Barlow Condensed", sans-serif`;
          ctx.fillStyle = foco ? "#ffcc00" : "rgba(243,241,234,.85)";
          ctx.textBaseline = "middle";
          // evita rótulos sobrepostos: tenta à direita, depois à esquerda, senão omite
          const txt = l.cidade.toUpperCase(), tw = ctx.measureText(txt).width, th = foco ? 22 : 16;
          const gap = foco ? 16 : 12, cy = y - (foco ? 2 : 1);
          const caixas = [[x + gap, cy - th / 2, tw, th], [x - gap - tw, cy - th / 2, tw, th]];
          const bate = (c) => rotulosUsados.some((r) => c[0] < r[0] + r[2] + 4 && c[0] + c[2] + 4 > r[0] && c[1] < r[1] + r[3] && c[1] + c[3] > r[1]);
          // uma etiqueta por cidade (Matriz e DIAFER Pro ficam em Itapeva)
          if (rotulosUsados.some((r) => r[4] === txt)) return;
          const ok = foco ? caixas[0] : caixas.find((c) => !bate(c));
          if (ok) ok[4] = txt;
          if (ok) { rotulosUsados.push(ok); ctx.fillText(txt, ok[0], cy); alvos.push({ l, caixa: [ok[0] - 6, ok[1] - 8, ok[2] + 12, ok[3] + 16] }); }
        }
      });

      // usuário
      if (estado.usuario) {
        const [x, y] = tela(estado.usuario.lat, estado.usuario.lng);
        for (let k = 0; k < 2; k++) {
          const pul = (t * 0.9 + k * 0.5) % 1;
          ctx.beginPath(); ctx.arc(x, y, 6 + pul * 40, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,59,59,${(1 - pul) * 0.8})`; ctx.lineWidth = 2; ctx.stroke();
        }
        // pino
        ctx.save(); ctx.translate(x, y);
        ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-14, -18, -14, -38, 0, -38); ctx.bezierCurveTo(14, -38, 14, -18, 0, 0);
        ctx.fillStyle = "#e01b1b"; ctx.fill(); ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(0, -26, 5, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
        ctx.restore();
        if (estado.usuario.nome) {
          ctx.font = '800 20px "Barlow Condensed", sans-serif';
          const txt = estado.usuario.nome.toUpperCase();
          const w = ctx.measureText(txt).width;
          ctx.fillStyle = "rgba(10,12,9,.82)";
          const bx = x - w / 2 - 12, by = y - 76;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w + 24, 30, 15) : ctx.rect(bx, by, w + 24, 30); ctx.fill();
          ctx.fillStyle = "#f3f1ea"; ctx.textBaseline = "middle"; ctx.fillText(txt, x - w / 2, by + 16);
        }
      }

      if (estado.rotaT0) estado.rotaP = Math.min(1, (agora - estado.rotaT0) / 1400);
    }

    tamanho();
    window.addEventListener("resize", tamanho);
    // cidades e ícones das lojas clicáveis
    if (opts.aoClicar) {
      const acha = (e) => {
        const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        const a = alvos.find((o) => px >= o.caixa[0] && px <= o.caixa[0] + o.caixa[2] && py >= o.caixa[1] && py <= o.caixa[1] + o.caixa[3]);
        return a && a.l;
      };
      canvas.addEventListener("mousemove", (e) => { canvas.style.cursor = acha(e) ? "pointer" : ""; });
      canvas.addEventListener("click", (e) => { const l = acha(e); if (l) opts.aoClicar(l); });
    }
    new IntersectionObserver((en) => { visivel = en[0].isIntersecting; }).observe(canvas);
    requestAnimationFrame(desenhar);

    const api = {
      redimensionar: tamanho,
      visaoBrasil() { const v = { x: toX(-52), y: toY(-16), s: Math.min(W / 46, H / 40) }; Object.assign(cam, v); },
      visaoLojas(dur) { return voar(enquadrar(opts.lojas, Math.min(W, H) * 0.14), dur); },
      voarCidade(c, dur) { return voar({ x: toX(c.lng), y: toY(c.lat), s: Math.min(1400, Math.min(W, H) * 3.2) }, dur || 2400); },
      voarUF(sigla, latlng, dur) { return voar({ x: toX(latlng.lng), y: toY(latlng.lat), s: Math.min(W, H) / 14 }, dur || 2000); },
      enquadrar(pontos, dur) { return voar(enquadrar(pontos, Math.min(W, H) * 0.18), dur || 1600); },
      definir(o) { Object.assign(estado, o); },
      rota(usuario, loja) { estado.usuario = usuario; estado.loja = loja; estado.rotaP = 0; estado.rotaT0 = performance.now(); },
      limpar() { Object.assign(estado, { uf: null, mun: null, usuario: null, loja: null, rotaP: 0, rotaT0: 0, lojaFoco: null }); },
      focoLoja(id) { estado.lojaFoco = id; const l = opts.lojas.find((x) => x.id === id); if (l) return voar({ x: toX(l.lng), y: toY(l.lat), s: Math.min(W, H) * 1.1 }, 1400); },
      camera: cam
    };
    return api;
  }

  Mapa.distKm = distKm;
  Mapa.carregarMunicipios = carregarMunicipios;
  window.Mapa = Mapa;
})();
