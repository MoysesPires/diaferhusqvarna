/* =====================================================================
   FOLHAS INTERATIVAS — copa de folhas que se abre onde o cursor passa
   e volta a fechar devagar. Canvas 2D puro, sem bibliotecas.
   ===================================================================== */
(function () {
  "use strict";

  const PALETA = [
    "#0f2412", "#14301a", "#1a3a1c", "#21451f", "#2a5224", "#335e28",
    "#3e6b2d", "#4b7a33", "#5a8838", "#6a963e", "#7ca444", "#8fb04c"
  ];
  const DESTAQUE = ["#e6b800", "#c98a12", "#a8441a"]; // folhas "outonais" raras

  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, f) {
    const [r, g, b] = hexToRgb(hex);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return `rgb(${c(r)},${c(g)},${c(b)})`;
  }

  /* Formas (desenhadas apontando para cima, comprimento 1) */
  function pathOval(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, -0.5);
    ctx.bezierCurveTo(0.34, -0.32, 0.36, 0.18, 0, 0.5);
    ctx.bezierCurveTo(-0.36, 0.18, -0.34, -0.32, 0, -0.5);
    ctx.closePath();
  }
  function pathLanca(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, -0.5);
    ctx.bezierCurveTo(0.2, -0.25, 0.2, 0.25, 0, 0.5);
    ctx.bezierCurveTo(-0.2, 0.25, -0.2, -0.25, 0, -0.5);
    ctx.closePath();
  }
  function pathCoracao(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, -0.5);
    ctx.bezierCurveTo(0.22, -0.4, 0.5, -0.05, 0.3, 0.3);
    ctx.bezierCurveTo(0.2, 0.45, 0.06, 0.45, 0, 0.5);
    ctx.bezierCurveTo(-0.06, 0.45, -0.2, 0.45, -0.3, 0.3);
    ctx.bezierCurveTo(-0.5, -0.05, -0.22, -0.4, 0, -0.5);
    ctx.closePath();
  }
  const FORMAS = [pathOval, pathOval, pathLanca, pathCoracao];

  /* Pré-renderiza cada folha num canvas pequeno (rápido de desenhar) */
  function criarSprite(forma, cor, px) {
    const c = document.createElement("canvas");
    c.width = c.height = px;
    const g = c.getContext("2d");
    g.translate(px / 2, px / 2);
    g.scale(px * 0.86, px * 0.86);
    // sombra suave para dar profundidade
    g.save();
    g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = px * 0.08; g.shadowOffsetY = px * 0.04;
    forma(g); g.fillStyle = "#000"; g.fill();
    g.restore();
    forma(g);
    const grad = g.createLinearGradient(-0.4, -0.5, 0.4, 0.5);
    grad.addColorStop(0, shade(cor, 1.28));
    grad.addColorStop(0.55, cor);
    grad.addColorStop(1, shade(cor, 0.62));
    g.fillStyle = grad;
    g.fill();
    // nervura central
    g.strokeStyle = shade(cor, 1.5);
    g.globalAlpha = 0.55;
    g.lineWidth = 0.022;
    g.beginPath();
    g.moveTo(0, -0.46);
    g.quadraticCurveTo(0.03, 0, 0, 0.5);
    g.stroke();
    // nervuras laterais
    g.globalAlpha = 0.25;
    g.lineWidth = 0.012;
    for (let i = -3; i <= 3; i++) {
      if (!i) continue;
      const y = i * 0.11;
      g.beginPath();
      g.moveTo(0.01, y);
      g.quadraticCurveTo(0.12, y - 0.06, 0.2, y - 0.13);
      g.moveTo(-0.01, y);
      g.quadraticCurveTo(-0.12, y - 0.06, -0.2, y - 0.13);
      g.stroke();
    }
    return c;
  }

  function Folhas(canvas, opts) {
    opts = Object.assign({ clareira: { x: 0.62, y: 0.5, rx: 0.26, ry: 0.3 }, densidade: 1 }, opts || {});
    const ctx = canvas.getContext("2d", { alpha: true, willReadFrequently: false });
    const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, DPR = 1, folhas = [], sprites = [], raf = 0, visivel = true, t0 = performance.now();
    let espalhar = 0; // 0..1 vindo da rolagem
    const mouse = { x: -9999, y: -9999, vx: 0, vy: 0, ativo: false, ultimo: 0 };
    const fantasma = { on: false };

    function montarSprites() {
      sprites = [];
      const todas = PALETA.concat(DESTAQUE);
      todas.forEach((cor, ci) => {
        FORMAS.forEach((f, fi) => {
          const sp = { img: criarSprite(f, cor, 96), cor: ci, forma: fi, destaque: ci >= PALETA.length };
          if (window.createImageBitmap) createImageBitmap(sp.img).then((bmp) => (sp.img = bmp)).catch(() => {});
          sprites.push(sp);
        });
      });
    }
    function spriteAleatorio(z) {
      const raro = Math.random() < 0.018;
      const pool = sprites.filter((s) => (raro ? s.destaque : !s.destaque));
      // folhas de trás mais escuras, da frente mais claras
      const alvo = Math.floor(z * (PALETA.length - 1));
      const perto = raro ? pool : pool.filter((s) => Math.abs(s.cor - alvo) <= 2);
      const arr = perto.length ? perto : pool;
      return arr[(Math.random() * arr.length) | 0];
    }

    function prob(x, y) {
      const c = opts.clareira;
      const dx = (x / W - c.x) / c.rx, dy = (y / H - c.y) / c.ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      // dentro da clareira quase sem folhas, fora bem denso
      return Math.min(1, Math.max(0.06, (d - 0.55) * 1.6));
    }

    function montar() {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      DPR = Math.min(window.devicePixelRatio || 1, W < 760 ? 1.5 : 1.25);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      const mobile = W < 760;
      const base = (mobile ? 30 : Math.max(34, Math.min(52, W / 34))) * (opts.escala || 1);
      const passo = base * 0.72 / opts.densidade;
      folhas = [];
      for (let y = -passo; y < H + passo; y += passo * 0.86) {
        for (let x = -passo; x < W + passo; x += passo) {
          const jx = x + (Math.random() - 0.5) * passo * 1.1;
          const jy = y + (Math.random() - 0.5) * passo * 1.1;
          if (Math.random() > prob(jx, jy)) continue;
          const z = Math.random();
          const tam = base * (0.62 + z * 0.75) * (0.85 + Math.random() * 0.3);
          folhas.push({
            hx: jx, hy: jy, x: jx, y: jy, vx: 0, vy: 0, z,
            s: tam, a: Math.random() * Math.PI * 2, va: 0,
            fase: Math.random() * 6.28, fase2: Math.random() * 6.28,
            sp: spriteAleatorio(z), intro: reduz ? 1 : 0,
            atraso: Math.random() * 0.9 + (1 - jy / H) * 0.35,
            sx: jx + (Math.random() - 0.5) * W * 0.4, sy: -H * (0.2 + Math.random() * 0.6)
          });
        }
      }
      folhas.sort((a, b) => a.z - b.z);
    }

    function pos(e) {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    function mover(e) {
      const [x, y] = pos(e);
      if (mouse.ativo) { mouse.vx = x - mouse.x; mouse.vy = y - mouse.y; }
      mouse.x = x; mouse.y = y; mouse.ativo = true; mouse.ultimo = performance.now();
      fantasma.on = false;
    }
    function sair() { mouse.ativo = false; mouse.x = mouse.y = -9999; }
    function rajada(x, y, forca) {
      folhas.forEach((f) => {
        const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy) || 1;
        if (d < 360) {
          const k = (1 - d / 360) * (forca || 26) * (0.5 + f.z);
          f.vx += (dx / d) * k; f.vy += (dy / d) * k; f.va += (Math.random() - 0.5) * 0.6;
        }
      });
    }

    function passo(agora) {
      raf = requestAnimationFrame(passo);
      if (!visivel) return;
      const t = (agora - t0) / 1000;

      // cursor "fantasma" quando ninguém mexe: mostra que dá para interagir
      let cx = mouse.x, cy = mouse.y, cvx = mouse.vx, cvy = mouse.vy, ativo = mouse.ativo;
      if (!reduz && agora - mouse.ultimo > 3200 && t > 2.6) {
        const tt = t * 0.42;
        const nx = W * (0.5 + 0.36 * Math.sin(tt * 1.3)), ny = H * (0.52 + 0.26 * Math.sin(tt * 2.1 + 1));
        if (fantasma.x !== undefined) { cvx = nx - fantasma.x; cvy = ny - fantasma.y; }
        fantasma.x = nx; fantasma.y = ny; cx = nx; cy = ny; ativo = true; fantasma.on = true;
      }
      mouse.vx *= 0.82; mouse.vy *= 0.82;
      const vel = Math.min(60, Math.hypot(cvx, cvy));
      const R = (W < 760 ? 110 : 150) + vel * 2.2 * (fantasma.on ? 0.4 : 1);

      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const cl = opts.clareira;
      const ccx = W * cl.x, ccy = H * cl.y;

      for (let i = 0; i < folhas.length; i++) {
        const f = folhas[i];
        let x, y;
        if (f.intro < 1) {
          const p = Math.max(0, Math.min(1, (t - f.atraso) / 1.5));
          f.intro = p;
          const e = 1 - Math.pow(1 - p, 3);
          x = f.sx + (f.hx - f.sx) * e + Math.sin(t * 2 + f.fase) * 30 * (1 - e);
          y = f.sy + (f.hy - f.sy) * e;
          f.x = x; f.y = y;
          f.a += 0.04 * (1 - e);
        } else {
          // alvo com espalhamento da rolagem (a copa abre para os lados)
          const ex = f.hx - ccx, ey = f.hy - ccy, ed = Math.hypot(ex, ey) || 1;
          const tx = f.hx + (ex / ed) * espalhar * (420 + f.z * 380);
          const ty = f.hy + (ey / ed) * espalhar * (300 + f.z * 300) - espalhar * 120 * f.z;

          f.vx += (tx - f.x) * 0.014;
          f.vy += (ty - f.y) * 0.014;

          if (ativo) {
            const dx = f.x - cx, dy = f.y - cy, d2 = dx * dx + dy * dy;
            if (d2 < R * R) {
              const d = Math.sqrt(d2) || 1, k = Math.pow(1 - d / R, 2) * (0.55 + f.z * 0.9);
              f.vx += (dx / d) * k * 9 + cvx * k * 0.16;
              f.vy += (dy / d) * k * 9 + cvy * k * 0.16;
              f.va += (dx * cvy - dy * cvx) * 0.0000045 * k * 60;
            }
          }
          // brisa
          f.vx += Math.sin(t * 0.7 + f.hy * 0.01) * 0.02;
          f.vx *= 0.86; f.vy *= 0.86; f.va *= 0.9;
          f.x += f.vx; f.y += f.vy; f.a += f.va;
          x = f.x; y = f.y;
        }

        const mov = Math.min(1, Math.hypot(f.vx, f.vy) / 14);
        const giro = f.a + Math.sin(t * 0.9 + f.fase) * 0.12;
        const flip = 0.35 + 0.65 * Math.abs(Math.cos(f.fase2 + t * (0.5 + mov * 5)));
        const s = f.s * (1 + mov * 0.12);
        const c = Math.cos(giro), sn = Math.sin(giro);
        ctx.setTransform(DPR * c * flip, DPR * sn * flip, -DPR * sn, DPR * c, x * DPR, y * DPR);
        ctx.globalAlpha = 0.9 + f.z * 0.1;
        ctx.drawImage(f.sp.img, -s / 2, -s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }

    montarSprites();
    montar();
    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        // no celular a barra de endereço muda a altura ao rolar: só remonta se a largura mudar
        const r = canvas.getBoundingClientRect();
        if (Math.abs(r.width - W) < 2) {
          H = r.height; canvas.height = Math.round(H * DPR); return;
        }
        montar(); folhas.forEach((f) => (f.intro = 1));
      }, 180);
    });
    const alvo = opts.alvo || canvas;
    alvo.addEventListener("pointermove", mover, { passive: true });
    alvo.addEventListener("pointerdown", (e) => { const [x, y] = pos(e); rajada(x, y, 22); mover(e); }, { passive: true });
    alvo.addEventListener("pointerleave", sair);
    new IntersectionObserver((en) => { visivel = en[0].isIntersecting; }).observe(canvas);
    raf = requestAnimationFrame(passo);

    return {
      espalhar(p) { espalhar = Math.max(0, Math.min(1, p)); },
      rajada,
      parar() { cancelAnimationFrame(raf); }
    };
  }

  window.Folhas = Folhas;
})();
