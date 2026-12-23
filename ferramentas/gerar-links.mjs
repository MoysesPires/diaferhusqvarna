/* Gera uma página curta por modelo (pasta m/) com a foto que aparece na prévia do WhatsApp.
   Rode depois de incluir, tirar ou renomear um modelo:  node ferramentas/gerar-links.mjs
   Precisa do Node 22+ e do Google Chrome. Não precisa subir esta pasta para a Hostgator. */
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process"; import { pathToFileURL } from "node:url";
const RAIZ = path.resolve(import.meta.dirname, ".."), SITE = "https://husqvarna.diafer.com.br/";
globalThis.window = {};
for (const f of ["produtos", "linha"]) (0, eval)(fs.readFileSync(`${RAIZ}/assets/js/${f}.js`, "utf8"));
const P = window.PRODUTOS, esc = (t) => String(t).replace(/\u200b/g, "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
fs.mkdirSync(`${RAIZ}/m/img`, { recursive: true });

const url = (f) => pathToFileURL(`${RAIZ}/${f}`).href;
const arte = (p) => `<!DOCTYPE html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@800;900&family=Barlow:wght@500;700&display=block" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#fff;position:relative;overflow:hidden;font-family:Barlow;color:#181818}
.f{position:absolute;right:40px;top:30px;width:640px;height:490px;display:grid;place-items:center}.f img{width:100%;height:100%;object-fit:contain}
.l{position:absolute;left:56px;top:48px;width:230px}.t{position:absolute;left:56px;top:190px;width:500px;height:330px;display:flex;flex-direction:column;justify-content:center}
small{font:700 24px/1.2 Barlow;color:#c00;text-transform:uppercase;letter-spacing:.04em}h1{font:900 104px/.92 "Barlow Condensed";text-transform:uppercase;margin:12px 0 16px}p{font:500 27px/1.3 Barlow}
.b{position:absolute;left:0;right:0;bottom:0;height:76px;background:#fc0;display:flex;align-items:center;justify-content:space-between;padding:0 56px;font:800 32px "Barlow Condensed";text-transform:uppercase}</style>
<div class="f"><img src="${url(p.img)}"></div><img class="l" src="${url("assets/img/diafer/logo-diafer.png")}">
<div class="t"><small>${esc(p.tipo)}</small><h1>${esc(p.nome)}</h1><p>${(p.chips || []).slice(0, 2).map((c) => `<b>${esc(c[0])}</b> ${esc(c[1])}`).join(" · ")}</p></div>
<div class="b"><span>Fotos e ficha técnica no site</span><span>Revenda autorizada Husqvarna</span></div>`;

const pagina = (p) => {
  const alvo = `../${["tratores", "giro-zero", "robos"].includes(p.cat) ? "tratores-e-giro-zero" : "linha-completa"}.html?m=${p.id}`;
  const t = esc(`Husqvarna ${p.nome} | DIAFER`), d = esc(p.resumo), img = `${SITE}m/img/${p.id}.jpg`;
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title><meta name="description" content="${d}"><meta name="robots" content="noindex">
<meta property="og:type" content="website"><meta property="og:site_name" content="DIAFER × Husqvarna"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}">
<meta property="og:url" content="${SITE}m/${p.id}.html"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<script>location.replace("${alvo}")</script><noscript><meta http-equiv="refresh" content="0;url=${alvo}"></noscript>
<style>body{background:#0b0d0a;color:#f3f1ea;font:18px sans-serif;padding:40px}a{color:#fc0}</style></head>
<body><a href="${alvo}">Abrir Husqvarna ${esc(p.nome)}</a></body></html>
`;
};
for (const p of P) fs.writeFileSync(`${RAIZ}/m/${p.id}.html`, pagina(p));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "links-"));
const ch = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${tmp}/perfil`, "--no-first-run", "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });
let porta; for (let i = 0; i < 100 && !porta; i++) { await new Promise((r) => setTimeout(r, 100)); try { porta = fs.readFileSync(`${tmp}/perfil/DevToolsActivePort`, "utf8").split("\n")[0]; } catch {} }
const fila = P.slice(); let feitas = 0;
async function aba(n) {
  const a = await (await fetch(`http://127.0.0.1:${porta}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(a.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const esp = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (esp[d.id]) { esp[d.id](d.result); delete esp[d.id]; } };
  const c = (method, params = {}) => new Promise((r) => { esp[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  await c("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  for (let p; (p = fila.shift()); ) {
    const f = `${tmp}/${n}-${p.id}.html`; fs.writeFileSync(f, arte(p));
    await c("Page.navigate", { url: pathToFileURL(f).href });
    const r = await c("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async()=>{for(let i=0;i<100&&!(document.readyState==="complete"&&document.querySelector("h1")&&location.href.includes("${n}-${p.id}.html"));i++)await new Promise(r=>setTimeout(r,40));await document.fonts.ready;const h=document.querySelector("h1"),t=document.querySelector(".t");let s=104;while(s>48&&(h.scrollWidth>500||t.scrollHeight>330)){s-=4;h.style.fontSize=s+"px"}return [...document.images].every(i=>i.naturalWidth>0)&&document.fonts.check('900 50px "Barlow Condensed"')})()` });
    if (!r.result.value) { console.log("ERRO na arte de", p.id); process.exitCode = 1; }
    const s = await c("Page.captureScreenshot", { format: "jpeg", quality: 82 });
    fs.writeFileSync(`${RAIZ}/m/img/${p.id}.jpg`, Buffer.from(s.data, "base64")); feitas++;
  }
}
await Promise.all([0, 1, 2, 3].map(aba)); ch.kill();
// avisa se sobrou página de modelo que não existe mais
const ids = new Set(P.map((p) => p.id)); const sobra = fs.readdirSync(`${RAIZ}/m`).filter((f) => f.endsWith(".html") && !ids.has(f.slice(0, -5)));
console.log(`${feitas} links gerados em m/.`, sobra.length ? "Apague os que saíram do catálogo: " + sobra.join(", ") : "");
process.exit();
