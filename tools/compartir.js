// Enlaces para compartir: ver/<app>/<idioma>/ con la imagen, el nombre y el texto de cada app en ese idioma.
// WhatsApp y las redes leen esa página; a las personas las lleva al catálogo completo, ubicado en la app.
// La imagen (1200x630) es el mismo "mundo" del catálogo. Volver a correrlo si cambian textos, capturas o apps.
// Uso (desde la carpeta del sitio):  node tools/compartir.js [app]
const { spawn } = require('child_process'), fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', ROOT = path.resolve(__dirname, '..'), PORT = 9523;
const SITE = 'https://horizon09222026-dot.github.io/';
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apps.json'), 'utf8')), all = Array.isArray(data) ? data : data.apps;
const apps = all.filter(a => !process.argv[2] || a.id === process.argv[2]);
const LANGS = ['es', 'en', 'pt', 'fr', 'de', 'it', 'ja'], LOCALE = { es: 'es_ES', en: 'en_US', pt: 'pt_BR', fr: 'fr_FR', de: 'de_DE', it: 'it_IT', ja: 'ja_JP' };
const OPEN = { es: 'Ver las apps', en: 'See the apps', pt: 'Ver os apps', fr: 'Voir les applis', de: 'Apps ansehen', it: 'Vedi le app', ja: 'アプリを見る' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));

const page = (a, l, v) => {
  const x = a.i18n[l] || a.i18n.en, url = `${SITE}ver/${a.id}/${l}/`, to = `/?lang=${l}#app-${a.id}`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(a.name)} · horizonDevelopment</title>
<meta name="description" content="${esc(x.tagline)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="website">
<meta property="og:site_name" content="horizonDevelopment">
<meta property="og:locale" content="${LOCALE[l]}">
<meta property="og:title" content="${esc(a.name)}">
<meta property="og:description" content="${esc(x.tagline)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}imagen.jpg?v=${v}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(a.name)}: ${esc(x.tagline)}">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace(${JSON.stringify(to)});</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0B0B1E;font:600 18px system-ui,sans-serif}a{color:#fff;padding:14px}</style>
</head>
<body><a href="${to}">${OPEN[l]}</a></body>
</html>
`;
};
// Deja solo el mundo de la app, a pantalla completa y sin botones
const css = id => `body>*:not(main),main>*:not(#apps),#apps .section__head,.world:not(#app-${id}),.world__actions,.world__links,.world__meta,.phone__play{display:none!important}
html,body{overflow:hidden!important;background:none!important}*{animation:none!important;transition:none!important}.reveal{opacity:1!important;transform:none!important}
#app-${id}{position:fixed!important;inset:0;z-index:99;border-radius:0!important;min-height:0!important;padding:0 84px!important;gap:40px!important;grid-template-columns:1fr 262px!important}
#app-${id} .phone{order:2!important;width:${id === 'glucodiario' ? 262 : 232}px!important;align-self:end!important;margin:0 0 ${id === 'glucodiario' ? 42 : 26}px!important}
#app-${id} .world__copy{order:1!important;padding:0 0 60px!important}
#app-${id} h3{font-size:92px!important;margin-bottom:20px!important}#app-${id} .world__tagline{font-size:34px!important;margin:0!important}
#app-${id} .world__kicker{font-size:23px!important}#app-${id} .world__head{margin-bottom:22px!important}#app-${id} .world__head img{width:76px!important;height:76px!important;border-radius:21px!important}
#app-${id} .f1,#app-${id} .f3{display:none!important}#app-${id} .pile{clip-path:inset(-21px 0 0 0)}#app-${id} .f2{right:330px!important;width:110px!important;transform:translateY(34px)!important}
.marca{position:absolute;left:84px;top:34px;font:700 23px/1 var(--font-body);opacity:.85}`;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f));
});
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`, prof = fs.mkdtempSync(path.join(os.tmpdir(), 'ver-'));
  const c = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-prefers-reduced-motion', '--remote-debugging-port=' + PORT, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
  try {
    let ws; for (let i = 0; i < 80 && !ws; i++) { await sleep(250); try { const x = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page'); if (x) ws = new WebSocket(x.webSocketDebuggerUrl); } catch {} }
    await new Promise(r => ws.onopen = r);
    let id = 0; const wait = {}; ws.onmessage = e => { const m = JSON.parse(e.data); if (wait[m.id]) { wait[m.id](m.result || m); delete wait[m.id]; } };
    const send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    for (const a of apps) for (const l of LANGS) {
      await send('Page.navigate', { url: `${base}?lang=${l}&x=${a.id}` });
      const ex = `(async()=>{for(let i=0;i<80&&(!location.search.includes('x=${a.id}')||!location.search.includes('lang=${l}&')||!document.querySelector('#app-${a.id}'));i++)await new Promise(r=>setTimeout(r,100));
        const s=document.createElement('style');s.textContent=${JSON.stringify(css(a.id))};document.head.append(s);
        const w=document.querySelector('#app-${a.id}');w.insertAdjacentHTML('beforeend','<div class="marca">horizonDevelopment</div>');
        for(const i of w.querySelectorAll('img')){i.loading='eager';await i.decode().catch(()=>{})}await document.fonts.ready;await new Promise(r=>setTimeout(r,250));
        const h=w.querySelector('h3'),g=w.querySelector('.world__tagline');return [h.scrollWidth<=h.clientWidth&&g.scrollHeight<=150,[...w.querySelectorAll('img')].every(i=>i.naturalWidth>0)].join()})()`;
      const ok = (await send('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true })).result?.value;
      const jpg = Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 84 })).data, 'base64');
      const dir = path.join(ROOT, 'ver', a.id, l); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'imagen.jpg'), jpg);
      fs.writeFileSync(path.join(dir, 'index.html'), page(a, l, require('crypto').createHash('md5').update(jpg).digest('hex').slice(0, 6)));
      console.log(a.id, l, Math.round(jpg.length / 1024) + ' KB', ok);
    }
  } finally { c.kill(); srv.close(); await sleep(700); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); process.exit(); }
});
