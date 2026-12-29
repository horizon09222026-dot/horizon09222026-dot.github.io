// Imagen fija de cada clip (assets/video/<app>/<idioma>.webp): se ve mientras el video carga
// o si el visitante tiene apagadas las animaciones. Uso: node tools/posters.js
const { spawn } = require('child_process'), fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', DIR = path.join(__dirname, '../assets/video'), PORT = 9521;
const SEG = { 'gloopy': .2, 'mundo-chispa': 3.4 };
const jobs = Object.keys(SEG).flatMap(a => fs.readdirSync(path.join(DIR, a)).filter(f => /-1\.webm$/.test(f)).map(f => ({ a, l: f.slice(0, 2), u: `/${a}/${f}`, t: SEG[a] })));
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'poster-'));
const srv = http.createServer((q, r) => { if (q.url === '/p') { r.setHeader('content-type', 'text/html'); return r.end('ok'); } const f = path.join(DIR, q.url); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', 'video/webm'); r.setHeader('access-control-allow-origin', '*'); r.end(fs.readFileSync(f)); });
srv.listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${srv.address().port}/p`;
  const c = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=' + PORT, '--user-data-dir=' + prof, url], { stdio: 'ignore' });
  let ws; for (let i = 0; i < 80 && !ws; i++) { await new Promise(r => setTimeout(r, 250)); try { const x = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.url === url); if (x) ws = new WebSocket(x.webSocketDebuggerUrl); } catch {} }
  await new Promise(r => ws.onopen = r);
  await new Promise(r => setTimeout(r, 800));
  const ex = `(async()=>{const o=[];for(const j of ${JSON.stringify(jobs)}){const v=document.createElement('video');v.muted=true;const b=await(await fetch('http://127.0.0.1:${srv.address().port}'+j.u)).blob();v.src=URL.createObjectURL(b);await new Promise((r,x)=>{v.onloadeddata=r;v.onerror=()=>x(new Error(j.u))});v.currentTime=j.t;await new Promise(r=>v.onseeked=r);const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);o.push(c.toDataURL('image/webp',.8))}return o})()`;
  ws.onmessage = e => { const m = JSON.parse(e.data).result; if (m.exceptionDetails) console.log('ERROR', JSON.stringify(m.exceptionDetails).slice(0, 300)); else m.result.value.forEach((d, i) => { const f = path.join(DIR, jobs[i].a, jobs[i].l + '.webp'); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(f.slice(DIR.length), fs.statSync(f).size); }); c.kill(); srv.close(); setTimeout(() => { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); process.exit(); }, 800); };
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: ex, awaitPromise: true, returnByValue: true } }));
});
