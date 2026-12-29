// Portada "amanecer": cielo, sol y mar dibujados con un shader propio (sin librerías).
// El sol sube al bajar la página. Gloopy, Chispi y la línea de pulso actúan las tres
// palabras del título: jugar, aprender, cuidarte. Sin WebGL queda el degradado del CSS.
const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT, uDpr, uHy, uR, uP, uNight;
uniform vec2 uSun; uniform vec4 uText; uniform vec3 uSky[4]; uniform vec3 uSea, uBg;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
float capsule(vec2 p, float w, float t){ return length(vec2(max(abs(p.x)-w, 0.), p.y)) - t; }
vec3 sky(float s, float warm){
  vec3 low = mix(uSky[2], uSky[1], 1.-warm), hor = mix(uSky[3], uSky[2], (1.-warm)*.75);
  vec3 c = mix(hor, low, smoothstep(0., .2, s));
  c = mix(c, uSky[1], smoothstep(.12, .55, s));
  return mix(c, uSky[0], smoothstep(.42, 1., s));
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;   // px CSS, origen arriba
  float W = uRes.x/uDpr, H = uRes.y/uDpr, dx = p.x - uSun.x, px = 1./uDpr;
  float warm = exp(-pow(abs(dx)/(uR*3.4), 2.));
  vec3 c;
  if (p.y < uHy) {
    float s = (uHy - p.y)/uHy;
    c = sky(s, warm);
    // estrellas (solo de noche)
    vec2 g = p/38.; vec2 id = floor(g); float r = h1(id);
    vec2 o = vec2(h1(id+3.7), h1(id+9.1))*.7+.15;
    float tw = .55+.45*sin(uT*(.6+r*1.6)+r*40.);
    float star = smoothstep(1.5*r+.35, 0., length((fract(g)-o)*38.))*step(.62, r)*tw;
    vec2 q = max(uText.xy - p, p - uText.zw); star *= smoothstep(0., 40., max(q.x, q.y));   // sin puntos detrás del texto
    c += star*uNight*(1.-uP)*smoothstep(.22, .6, s)*vec3(1.,.95,.9);
    // resplandor y disco
    float d = length(p - uSun);
    vec3 glow = mix(uSky[3], uSky[2], .35);
    float gl = exp(-max(d-uR,0.)/(uR*.75));
    c = uNight > .5 ? c + glow*gl*.56 : mix(c, vec3(1.,.95,.80), gl*.62);
    vec3 disc = mix(vec3(1.,.93,.70), vec3(1.,.71,.28), smoothstep(-1., .15, (p.y-uSun.y)/uR));
    disc = mix(disc, vec3(1.,.42,.46), smoothstep(-.1, 1.05, (p.y-uSun.y)/uR)*(1.-.45*uP));
    c = mix(c, disc, smoothstep(px, -px, d-uR));
    // nubes bajas, finas
    float band = smoothstep(.03, .12, s)*smoothstep(.62, .2, s);
    float cl = band > 0. ? smoothstep(.54, .78, fbm(vec2(p.x/360.+uT*.012, p.y/34.)))*band : 0.;
    c = mix(c, mix(uSky[3], vec3(1.), .25*(1.-uNight)), cl*(.10+.42*warm));
  } else {
    float d = clamp((p.y-uHy)/(H-uHy), 0., 1.);
    vec3 top = mix(uSea, uSky[2], .55*warm);
    c = mix(top, uSea, smoothstep(0., .4, d));
    c = mix(c, uBg, smoothstep(.45, 1., d));
    // destellos sueltos en el agua
    float v = pow(d, .6)*15.; float row = floor(v);
    float cell = 90.+row*16.; float gx = p.x/cell + h1(vec2(row,2.))*9. + uT*(.012+.01*h1(vec2(row,5.)));
    float k = h1(vec2(floor(gx), row)); float on = step(.72, k)*(.5+.5*sin(uT*1.1+k*60.));
    float dash = smoothstep(.36, .30, abs(fract(gx)-.5)*(1.4+k))*smoothstep(.17, .10, abs(fract(v)-.5));
    c = mix(c, uSky[3], dash*on*(1.-d)*(.12+.38*warm));
    // reflejo del sol: las barras del logo, una debajo de otra y cada vez más cortas
    for (int i=0;i<9;i++){
      float f = float(i)/8.; float yi = uHy + (H-uHy)*(.045 + .80*pow(f, 1.35));
      float t = 2.2 + 5.2*f; float sway = sin(uT*1.15 + float(i)*1.9)*(3.+13.*f);
      float w = uR*(1.12*pow(1.-f*.88, 1.15))*(1.+.09*sin(uT*.9+float(i)*2.7));
      float a = capsule(vec2(dx - sway, p.y - yi - sin(p.x*.018+uT*1.4+float(i))*1.4), w, t);
      vec3 rc = mix(vec3(1.,.86,.55), vec3(1.,.47,.50), f*(1.-.3*uP));
      c = mix(c, rc, smoothstep(px, -px, a)*(1.-f*.62)*.94);
    }
    c += uSky[3]*exp(-(p.y-uHy)/5.)*.22*warm;
  }
  c += (h1(gl_FragCoord.xy+fract(uT))-.5)/160.;   // grano mínimo: evita bandas en el degradado
  gl_FragColor = vec4(c, 1.);
}`;

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// De arriba hacia el horizonte: [antes del amanecer, con el sol arriba]
const SKY = {
  dark: [['#0A0B20', '#25297A'], ['#2A1A5C', '#7E48B0'], ['#C2406F', '#FF7E80'], ['#FF9E57', '#FFD88F']],
  light: [['#A9D6FF', '#7CC4FF'], ['#D5EAFF', '#BFE4FF'], ['#FFDCC9', '#FFEFD6'], ['#FFCB8B', '#FFE59E']]
};
const SEA = { dark: ['#341C5E', '#5A2F86'], light: ['#A6DCF0', '#8FD6F2'] };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

export function initDawn() {
  const root = $('#dawn'), stage = $('.dawn__stage'), copy = $('.dawn__copy'), cv = $('#dawnSky');
  const gloopy = $('#dGloopy'), chispi = $('#dChispi'), pulse = $('#dPulse'), path = $('#dPulse path');
  let quality = 1, text = [0, 0, 0, 0], W = 0, H = 0, hy = 0, sx = 0, R = 0, travel = 1, p = 0, visible = true, intro = reduced ? 1 : 0;

  /* ---- Composición: el sol a la derecha en pantallas anchas, centrado en el teléfono ---- */
  function layout() {
    W = root.clientWidth; const vh = innerHeight, wide = W > 860;
    const copyEnd = copy.offsetTop + copy.offsetHeight;
    H = Math.max(vh, wide ? Math.max(620, copyEnd + 90) : copyEnd + 250);
    if (wide) { hy = H * .735; sx = W * (W > 1100 ? .725 : .76); R = Math.min(W * .165, H * .30); }
    else { R = Math.min(W * .27, 150); hy = Math.max(H * .80, copyEnd + R * .95 + 20); hy = Math.min(hy, H - 118); sx = W * .5; }
    const cb = copy.getBoundingClientRect(), left = cb.left - root.getBoundingClientRect().left;
    text = [left, copy.offsetTop, left + cb.width, copyEnd];
    travel = vh * (wide ? .62 : .42);
    stage.style.height = H + 'px'; stage.style.top = Math.min(0, vh - H) + 'px';
    root.style.height = H + travel + 'px';
    const st = stage.style;
    st.setProperty('--hy', hy + 'px'); st.setProperty('--sx', sx + 'px'); st.setProperty('--r', R + 'px'); st.setProperty('--sea', H - hy + 'px');
    // Línea del pulso: plana, con un latido a cada lado del sol
    const beat = x => `L${x} 40l9 0 7-9 7 9 8 0 7 11 11-44 11 52 7-19 9 0 7-7 8 7`;
    const x1 = wide ? sx - R * 2.05 : W * .06, x2 = wide ? sx + R * 1.12 : W * .72;
    pulse.setAttribute('viewBox', `0 0 ${W} 80`); path.setAttribute('d', `M0 40${beat(x1)}${beat(x2)}L${W} 40`);
    pulse.style.setProperty('--len', path.getTotalLength());
    size();
    onScroll(); draw(performance.now());
  }

  function size() {
    if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, W > 860 ? 1.5 : 2) * quality;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv._dpr = dpr;
    gl.viewport(0, 0, cv.width, cv.height);
  }

  /* ---- WebGL ---- */
  let gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }), U = {};
  function setup() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uRes', 'uT', 'uDpr', 'uHy', 'uR', 'uP', 'uNight', 'uSun', 'uText', 'uSky', 'uSea', 'uBg']) U[n] = gl.getUniformLocation(pr, n);
  }
  try { if (gl) setup(); } catch (e) { console.warn('Portada sin WebGL:', e.message); gl = null; }
  if (!gl) root.classList.add('no-gl');
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); visible = false; });
  cv.addEventListener('webglcontextrestored', () => { setup(); visible = true; layout(); loop(); });

  function draw(now) {
    if (!gl || !W) return;
    const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', q = ease(p);
    const rise = mix(mix(-1.05, .22, 1 - Math.pow(1 - intro, 3)), Math.min(1.5, Math.max(1.06, (hy - 92) / R - 1)), q);   // sin meterse bajo el menú
    gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform1f(U.uDpr, cv._dpr);
    gl.uniform1f(U.uT, reduced ? 4 : (now / 1000) % 3600); gl.uniform1f(U.uHy, hy); gl.uniform1f(U.uR, R);
    gl.uniform1f(U.uP, q); gl.uniform1f(U.uNight, theme === 'dark' ? 1 : 0); gl.uniform2f(U.uSun, sx, hy - R * rise);
    gl.uniform4f(U.uText, ...text);
    gl.uniform3fv(U.uSky, SKY[theme].flatMap(([a, b]) => mix3(rgb(a), rgb(b), q)));
    gl.uniform3fv(U.uSea, mix3(rgb(SEA[theme][0]), rgb(SEA[theme][1]), q));
    gl.uniform3fv(U.uBg, rgb(theme === 'dark' ? '#0B0B1E' : '#FFF8F3'));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Se adapta al equipo: primero baja la resolución del cielo; si ni así llega (sin tarjeta
  // gráfica), el cielo queda quieto y nítido, y solo se redibuja al bajar la página.
  let raf = 0, t0 = 0, last = 0, sum = 0, frames = 0, still = false, idle = 0;
  function goStill() { still = true; intro = 1; quality = 1; size(); document.documentElement.classList.add('lite'); }
  // Sin tarjeta gráfica el navegador lo avisa: se entra directo al modo liviano
  if (!reduced && !document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true })) goStill();
  function measure(dt) {
    if (dt > 1500) return;                       // volvió de otra pestaña
    sum += dt; frames++;
    if (sum < 700 || frames < 3) return;
    const avg = sum / frames; sum = frames = 0;
    if (avg < 30) return;
    if (quality <= .4) { if (avg > 45) goStill(); return; }
    quality = Math.max(.4, avg > 80 ? .4 : quality * .7); size();
  }
  function loop(now = performance.now()) {
    cancelAnimationFrame(raf);
    if (!visible || document.hidden) { last = 0; return; }
    if (!t0) t0 = now;
    if (intro < 1) intro = Math.min(1, (now - t0) / 2000);
    if (last) measure(now - last);
    last = now; draw(now);
    if (!reduced && !still) raf = requestAnimationFrame(loop);
  }

  function onScroll() {
    p = Math.min(1, Math.max(0, scrollY / travel));
    stage.style.setProperty('--p', p.toFixed(4));
    copy.style.opacity = (1 - ease((p - .3) / .5)).toFixed(3);
    copy.style.visibility = p > .82 ? 'hidden' : '';
    if (still) {
      if (quality === 1) { quality = .4; size(); }
      draw(t0); clearTimeout(idle); idle = setTimeout(() => { quality = 1; size(); draw(t0); }, 180);
    } else if (reduced) draw(0);
  }

  /* ---- Las tres palabras y sus personajes ---- */
  const words = () => [...document.querySelectorAll('.dawn__title .grad')];
  const replay = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
  let act = -1, timer = 0;
  function perform(i) {
    act = i; words().forEach((w, k) => w.classList.toggle('is-on', k === i));
    if (reduced) return;
    replay([gloopy, chispi, pulse][i], 'is-acting');
    look(i === 1 ? chispi : null);
  }
  function schedule(ms) { clearTimeout(timer); if (!reduced) timer = setTimeout(() => { if (visible && !still && !document.hidden && p < .5) perform((act + 1) % 3); schedule(3400); }, ms); }
  copy.addEventListener('pointerover', e => { const i = words().indexOf(e.target.closest('.grad')); if (i >= 0 && (i !== act || e.pointerType === 'mouse')) { perform(i); schedule(4200); } });
  gloopy.addEventListener('click', () => { perform(0); schedule(4200); });
  chispi.addEventListener('click', () => { perform(1); schedule(4200); });

  // Gloopy sigue el puntero (o a Chispi) con la mirada
  const pupils = $('#dPupils');
  function lookAt(x, y) {
    const r = gloopy.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .4), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * 3.6;
    pupils.style.transform = `translate(${dx / d * k}px, ${dy / d * k}px)`;
  }
  function look(el) { if (!el) return; const r = el.getBoundingClientRect(); lookAt(r.left + r.width / 2, r.top + r.height / 2); }
  if (!reduced) addEventListener('pointermove', e => { if (visible && e.pointerType === 'mouse') lookAt(e.clientX, e.clientY); }, { passive: true });

  addEventListener('scroll', onScroll, { passive: true });
  new ResizeObserver(layout).observe(copy); addEventListener('resize', layout);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });
  new MutationObserver(() => draw(performance.now())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts?.ready.then(layout);
  layout(); loop(); schedule(1700);
  if (reduced) perform(0);
}
