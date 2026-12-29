// Banner de Gloopy sin ropa de temporada (sirve todo el año): assets/img/apps/gloopy/feature-<idioma>.webp
// Uso, desde la carpeta del sitio:  node tools/banner-gloopy.js
// Lee la última versión del juego y la plantilla de App_Juego (no modifica nada ahí).
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const JUEGO = path.resolve(__dirname, '..', '..', 'Juego');
const OUT = path.resolve(__dirname, '..', 'assets', 'img', 'apps', 'gloopy');
const PORT = 9343, WEB = 8799;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TITULOS = JSON.parse(fs.readFileSync(path.join(JUEGO, 'store/graficos/titulos.json'), 'utf8'));
const GAME = fs.readdirSync(JUEGO).filter(f => /^Gloopy_v\d+\.html$/.test(f)).sort((a, b) => parseInt(b.slice(8)) - parseInt(a.slice(8)))[0];
let art = '{}';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  if (p.endsWith('/arte.json')) { r.setHeader('content-type', 'application/json'); return r.end(art); }
  const f = path.join(JUEGO, p);
  if (!f.startsWith(JUEGO) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(r => server.listen(WEB, '127.0.0.1', r));
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'hd-gb-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--mute-audio', '--disable-gpu', '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    let url;
    for (let i = 0; i < 50 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!url) await sleep(200); }
    const ws = new WebSocket(url); await new Promise(r => ws.addEventListener('open', r, { once: true }));
    let id = 0; const pend = new Map();
    ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
    const send = (method, params = {}) => new Promise((ok, no) => { const i = ++id; pend.set(i, m => m.error ? no(new Error(m.error.message)) : ok(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
    await send('Page.enable');
    await send('Page.navigate', { url: `http://127.0.0.1:${WEB}/${GAME}` }); await sleep(4000);
    const r = await send('Runtime.evaluate', { expression: 'JSON.stringify({mascot:mascotSVG({},false)})', returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description);
    art = r.result.value;
    await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 500, deviceScaleFactor: 1, mobile: false });
    for (const [lang, t] of Object.entries(TITULOS)) {
      await send('Page.navigate', { url: `http://127.0.0.1:${WEB}/store/graficos/destacada.html?sub=${encodeURIComponent(t.feature)}` });
      await sleep(900); await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(()=>1)', awaitPromise: true }); await sleep(200);
      const s = await send('Page.captureScreenshot', { format: 'webp', quality: 88, clip: { x: 0, y: 0, width: 1024, height: 500, scale: 1 } });
      fs.writeFileSync(path.join(OUT, `feature-${lang}.webp`), Buffer.from(s.data, 'base64')); console.log('ok', lang);
    }
    ws.close();
  } finally { proc.kill(); server.close(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
