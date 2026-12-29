// Clips cortos del juego real para el catálogo: recorta la pantalla del juego de los Shorts ya
// grabados (no vuelve a grabar nada) y los deja livianos en assets/video/<app>/<idioma>-N.webm.
// Uso: node tools/clips.js [app] [idioma]     Usa el ffmpeg mínimo que trae Playwright.
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const DESK = path.join(__dirname, '..', '..');
const root = path.join(os.homedir(), 'AppData/Local/ms-playwright');
const FF = path.join(root, fs.readdirSync(root).filter(x => x.startsWith('ffmpeg-')).sort().pop(), 'ffmpeg-win64.exe');

// crop: la pantalla del teléfono dentro del video de 1080×1920 · cortes: [video, segundo, duración]
const APPS = {
  'gloopy': { src: 'Juego/store/videos/salida', vf: 'crop=664:1284:208:366,scale=384:742', cuts: [['short-1-combos', 2.6, 5.4], ['short-5-temas', 3.2, 6.4], ['short-3-vestir', 6, 5.6]] },
  'mundo-chispa': { src: 'MundoChispa/tienda/videos/salida', vf: 'crop=552:1156:264:432,scale=384:804', cuts: [['short-2-formas', 5, 5], ['short-5-logica', 6.4, 5.6], ['short-6-premios', 17, 6.4]] }
};
const [, , onlyApp, onlyLang] = process.argv;
const jobs = [];
for (const [app, c] of Object.entries(APPS)) {
  if (onlyApp && onlyApp !== app) continue;
  for (const lang of fs.readdirSync(path.join(DESK, c.src)).filter(l => /^[a-z]{2}$/.test(l) && (!onlyLang || l === onlyLang))) {
    const out = path.join(__dirname, '..', 'assets/video', app); fs.mkdirSync(out, { recursive: true });
    c.cuts.forEach(([v, t, d], i) => jobs.push([app, lang, i + 1, ['-ss', t, '-i', path.join(DESK, c.src, lang, v + '.webm'), '-t', d, '-an', '-r', 24, '-vf', c.vf, '-c:v', 'libvpx', '-b:v', '520k', '-crf', '18', '-qmin', 4, '-qmax', 46, '-g', 240, '-deadline', 'good', '-cpu-used', 3, path.join(out, `${lang}-${i + 1}.webm`)]]));
  }
}
let bad = 0;
const next = () => { const j = jobs.shift(); if (!j) return; return new Promise(r => { const p = spawn(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...j[3].map(String)], { stdio: 'inherit' }); p.on('exit', c => { if (c) { bad++; console.log('FALLÓ', j.slice(0, 3).join(' ')); } r(); }); }).then(next); };
Promise.all([1, 2, 3, 4].map(next)).then(() => { console.log(bad ? bad + ' con error' : 'Clips listos'); process.exit(bad ? 1 : 0); });
