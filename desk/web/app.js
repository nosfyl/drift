// Drift — screensavers for your ship.
const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
// ?saver: someone else's screensaver (Vantage shows us when you're away). no controls,
// nothing saved, and the screen may go to sleep as it normally would
const SAVER = new URLSearchParams(location.search).has('saver');
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

// ---------------------------------------------------------------- noise
// classic 3D Perlin noise, -1..1
const PERM = (() => { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return Uint8Array.from([...p, ...p]); })();
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
function grad(h, x, y, z) { const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
function noise3(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z), P = PERM;
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  return lerp(lerp(lerp(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u), lerp(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u), lerp(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w);
}

// ---------------------------------------------------------------- @p syllables
const PRE = 'dozmarbinwansamlitsighidfidlissogdirwacsabwissibrigsoldopmodfoglidhopdardorlorhodfolrintogsilmirholpaslacrovlivdalsatlibtabhanticpidtorbolfosdotlosdilforpilramtirwintadbicdifrocwidbisdasmidloprilnardapmolsanlocnovsitnidtipsicropwitnatpanminritpodmottamtolsavposnapnopsomfinfonbanmorworsipronnorbotwicsocwatdolmagpicdavbidbaltimtasmalligsivtagpadsaldivdactansidfabtarmonranniswolmispallasdismaprabtobrollatlonnodnavfignomnibpagsopralbilhaddocridmocpacravripfaltodtiltinhapmicfanpattaclabmogsimsonpinlomrictapfirhasbosbatpochactidhavsaplindibhosdabbitbarracparloddosbortochilmactomdigfilfasmithobharmighinradmashalraglagfadtopmophabnilnosmilfopfamdatnoldinhatnacrisfotribhocnimlarfitwalrapsarnalmoslandondanladdovrivbacpollaptalpitnambonrostonfodponsovnocsorlavmatmipfip'.match(/.{3}/g);
const SUF = 'zodnecbudwessevpersutletfulpensytdurwepserwylsunrypsyxdyrnuphebpeglupdepdysputlughecryttyvsydnexlunmeplutseppesdelsulpedtemledtulmetwenbynhexfebpyldulhetmevruttylwydtepbesdexsefwycburderneppurrysrebdennutsubpetrulsynregtydsupsemwynrecmegnetsecmulnymtevwebsummutnyxrextebfushepbenmuswyxsymselrucdecwexsyrwetdylmynmesdetbetbeltuxtugmyrpelsyptermebsetdutdegtexsurfeltudnuxruxrenwytnubmedlytdusnebrumtynseglyxpunresredfunrevrefmectedrusbexlebduxrynnumpyxrygryxfeptyrtustyclegnemfermertenlusnussyltecmexpubrymtucfyllepdebbermughuttunbylsudpemdevlurdefbusbeprunmelpexdytbyttyplevmylwedducfurfexnulluclennerlexrupnedlecrydlydfenwelnydhusrelrudneshesfetdesretdunlernyrsebhulrylludremlysfynwerrycsugnysnyllyndyndemluxfedsedbecmunlyrtesmudnytbyrsenwegfyrmurtelreptegpecnelnevfes'.match(/.{3}/g);
const randomPlanet = () => `~${pick(PRE)}${pick(SUF)}-${pick(PRE)}${pick(SUF)}`;
function sigilImage(point, fg, bg = 'transparent', size = 256) {
  if (typeof window.urbitSigil !== 'function') return null;
  try {
    const svg = window.urbitSigil({ point, size, foreground: fg, background: bg, space: 'none' }).replace('viewbox', 'viewBox');
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return img;
  } catch { return null; }
}

// ---------------------------------------------------------------- scenes
//
// 2d scenes get s = { c: CanvasRenderingContext2D, w, h } in css pixels;
// gl scenes are a fragment shader with uniforms R (resolution) and T (time).
const SCENES = [
  {
    id: 'warp', name: 'Warp', blurb: 'hyperspace starfield',
    spawn(far) { return { x: rand(-1, 1), y: rand(-1, 1), z: far ? rand(0.05, 1) : 1, h: rand(190, 270) }; },
    init(s) { s.stars = Array.from({ length: Math.round(Math.min(2200, s.w * s.h / 900)) }, () => this.spawn(true)); s.c.fillStyle = '#000'; s.c.fillRect(0, 0, s.w, s.h); },
    frame(s, t, dt) {
      const { c, w, h } = s, ph = (t % 16) / 16;
      const surge = ph > 0.72 ? Math.sin(((ph - 0.72) / 0.28) * Math.PI) ** 2 : 0;
      const v = (0.22 + surge * 2.4) * dt;
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = `rgba(0,0,8,${0.38 - surge * 0.3})`; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, k = Math.min(w, h) * 0.55;
      c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
      for (const st of s.stars) {
        const pz = st.z; st.z -= v;
        if (st.z <= 0.02) { Object.assign(st, this.spawn(false)); continue; }
        const x0 = cx + (st.x / pz) * k, y0 = cy + (st.y / pz) * k, x1 = cx + (st.x / st.z) * k, y1 = cy + (st.y / st.z) * k;
        if (x1 < -50 || x1 > w + 50 || y1 < -50 || y1 > h + 50) { Object.assign(st, this.spawn(false)); continue; }
        const b = Math.min(1, (1 - st.z) * 1.5);
        c.strokeStyle = `hsla(${st.h + t * 4},${70 + surge * 30}%,${62 + surge * 25}%,${b})`;
        c.lineWidth = Math.max(0.6, (1 - st.z) * 2.8);
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      }
    },
  },
  {
    id: 'flow', name: 'Flow', blurb: 'particles in a churning noise field',
    init(s) {
      const n = Math.round(Math.min(6000, s.w * s.h / 260));
      s.p = Array.from({ length: n }, () => ({ x: rand(s.w), y: rand(s.h), a: rand(70) }));
      s.hue = rand(360); s.c.fillStyle = '#000'; s.c.fillRect(0, 0, s.w, s.h);
    },
    frame(s, t, dt) {
      const { c, w, h } = s, sc = 0.0018, z = t * 0.04, vel = 150 * dt, e = 0.6;
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,0.028)'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.4;
      const buckets = Array.from({ length: 6 }, () => new Path2D());
      for (const q of s.p) {
        // curl of the noise field: swirls without sinks, so particles never bunch up
        const X = q.x * sc, Y = q.y * sc, n = noise3(X, Y, z);
        const dx = (noise3(X + e * sc, Y, z) - noise3(X - e * sc, Y, z)) / (2 * e * sc);
        const dy = (noise3(X, Y + e * sc, z) - noise3(X, Y - e * sc, z)) / (2 * e * sc);
        const nx = q.x + dy * vel, ny = q.y - dx * vel;
        const b = buckets[Math.min(5, Math.floor((n + 1) * 3))];
        b.moveTo(q.x, q.y); b.lineTo(nx, ny);
        q.x = nx; q.y = ny; q.a -= dt * 10;
        if (q.x < 0 || q.x > w || q.y < 0 || q.y > h || q.a < 0) { q.x = rand(w); q.y = rand(h); q.a = rand(20, 70); }
      }
      buckets.forEach((b, i) => { c.strokeStyle = `hsla(${s.hue + i * 24 + t * 3},95%,64%,0.42)`; c.stroke(b); });
    },
  },
  {
    id: 'nebula', name: 'Nebula', blurb: 'domain-warped cosmic clouds', scale: 0.7,
    gl: `
      precision highp float; uniform vec2 R; uniform float T;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ v += a*noise(p); p = p*2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
      void main(){
        vec2 uv = gl_FragCoord.xy / R; vec2 p = (gl_FragCoord.xy - 0.5*R) / R.y; float t = T*0.045;
        vec2 q = vec2(fbm(p*1.4 + t), fbm(p*1.4 - t + 5.2));
        vec2 r = vec2(fbm(p*1.9 + 3.6*q + vec2(1.7, 9.2) + t*1.4), fbm(p*1.9 + 3.6*q + vec2(8.3, 2.8) - t));
        float f = fbm(p*2.2 + 4.0*r);
        float curtain = pow(smoothstep(0.05, 0.95, uv.y), 1.2) * (0.55 + 0.45*sin(p.x*4.0 + f*7.0 + T*0.25));
        vec3 col = vec3(0.01, 0.015, 0.05);
        col += vec3(0.05, 0.85, 0.55) * smoothstep(0.35, 0.95, f) * curtain * 1.5;
        col += vec3(0.55, 0.2, 0.95) * clamp(length(q) - 0.55, 0.0, 1.0) * curtain * 1.3;
        col += vec3(1.0, 0.75, 0.35) * pow(clamp(r.x, 0.0, 1.0), 4.0) * 0.6;
        float stars = pow(hash(floor(gl_FragCoord.xy / 1.5)), 600.0) * (1.0 - curtain*0.8);
        col += vec3(stars);
        gl_FragColor = vec4(1.0 - exp(-col*1.6), 1.0);
      }`,
  },
  {
    id: 'tunnel', name: 'Neon tunnel', blurb: 'an endless glowing grid', scale: 1,
    gl: `
      precision highp float; uniform vec2 R; uniform float T;
      float line(float x, float w){ float d = abs(fract(x + 0.5) - 0.5); return smoothstep(w, 0.0, d); }
      void main(){
        vec2 p = (gl_FragCoord.xy - 0.5*R) / R.y;
        p += 0.12*vec2(sin(T*0.31), cos(T*0.23));
        float r = length(p), a = atan(p.y, p.x) + 0.15*sin(T*0.2);
        float z = 0.42 / max(r, 0.001) + T*0.9;
        float u = a / 3.14159265 * 8.0;
        float grid = max(line(u, 0.06), line(z*1.5, 0.05));
        vec3 hue = 0.55 + 0.45*cos(6.2831*(vec3(0.0, 0.33, 0.67) + z*0.035 + T*0.02));
        float glow = line(u, 0.25)*0.25 + line(z*1.5, 0.22)*0.25;
        vec3 col = hue * (grid*1.6 + glow) * smoothstep(0.02, 0.5, r);
        col += hue * 0.08 / (r*6.0 + 0.3);
        col *= 1.0 - smoothstep(0.9, 1.4, r);
        gl_FragColor = vec4(1.0 - exp(-col*1.8), 1.0);
      }`,
  },
  {
    id: 'syllables', name: 'Syllables', blurb: '@p rain, with the odd sigil',
    init(s) {
      s.fs = Math.max(14, Math.round(Math.min(s.w, s.h) / 48)); s.cw = s.fs * 2.4; s.rh = s.fs * 1.25;
      s.cols = Array.from({ length: Math.ceil(s.w / s.cw) }, () => ({ y: rand(-40, 0), v: rand(6, 16), acc: 0 }));
      s.c.fillStyle = '#000'; s.c.fillRect(0, 0, s.w, s.h); s.bloom = null; s.nextBloom = 4;
    },
    frame(s, t, dt) {
      const { c, w, h } = s;
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,0.09)'; c.fillRect(0, 0, w, h);
      c.font = `600 ${s.fs}px ui-monospace, "SF Mono", Menlo, monospace`; c.textBaseline = 'top';
      s.cols.forEach((col, i) => {
        col.acc += col.v * dt;
        while (col.acc >= 1) {
          col.acc -= 1; col.y += 1;
          const x = i * s.cw + 4, y = col.y * s.rh, syl = pick(Math.random() < 0.5 ? PRE : SUF);
          if (col.last) { c.fillStyle = '#000'; c.fillRect(x - 2, y - s.rh, s.cw - 4, s.rh); c.fillStyle = 'rgba(255,170,40,0.9)'; c.fillText(col.last, x, y - s.rh); }
          c.fillStyle = '#000'; c.fillRect(x - 2, y, s.cw - 4, s.rh);
          c.fillStyle = '#fff3d6'; c.fillText(syl, x, y); col.last = syl;
          if (y > h + s.rh * rand(2, 14)) { col.y = rand(-8, 0); col.v = rand(7, 18); col.last = null; }
        }
      });
      // now and then a whole name assembles and its sigil blooms
      if (!s.bloom && t > s.nextBloom) {
        const point = randomPlanet();
        s.bloom = { point, t0: t, img: sigilImage(point, '#ffb428', '#000', 512) };
      }
      if (s.bloom) {
        const age = t - s.bloom.t0, life = 6, a = Math.sin(Math.min(1, age / life) * Math.PI);
        const size = Math.min(w, h) * 0.32, x = w / 2 - size / 2, y = h / 2 - size / 2 - s.fs;
        c.globalAlpha = a;
        c.fillStyle = '#000'; c.fillRect(x - 24, y - 24, size + 48, size + 48 + s.fs * 2.6);
        if (s.bloom.img?.complete) c.drawImage(s.bloom.img, x, y, size, size);
        c.font = `600 ${s.fs * 1.3}px ui-monospace, Menlo, monospace`; c.textAlign = 'center'; c.fillStyle = '#ffd890';
        c.fillText(s.bloom.point, w / 2, y + size + s.fs * 0.8); c.textAlign = 'left'; c.globalAlpha = 1;
        if (age > life) { s.bloom = null; s.nextBloom = t + rand(6, 11); }
      }
    },
  },
  {
    id: 'kaleido', name: 'Sigil kaleidoscope', blurb: 'urbit sigils, mirrored eight ways',
    layer(t) {
      const hue = rand(360), point = randomPlanet();
      return { img: sigilImage(point, `hsl(${hue},95%,62%)`, 'transparent', 256), r: rand(0.14, 0.7), size: rand(0.09, 0.22),
        a: rand(TAU), spin: rand(-0.25, 0.25), orbit: rand(-0.12, 0.12), born: t, life: rand(14, 26) };
    },
    init(s) { s.layers = Array.from({ length: 7 }, () => { const l = this.layer(0); l.born = -rand(0, l.life * 0.8); return l; }); s.c.fillStyle = '#000'; s.c.fillRect(0, 0, s.w, s.h); },
    frame(s, t, dt) {
      const { c, w, h } = s, R = Math.min(w, h) * 0.5;
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter';
      c.save(); c.translate(w / 2, h / 2); c.rotate(t * 0.03);
      for (let k = 0; k < 8; k++) {
        c.save(); c.rotate((k * TAU) / 8); if (k % 2) c.scale(1, -1);
        for (const L of s.layers) {
          if (!L.img?.complete) continue;
          const age = t - L.born, env = Math.sin(Math.max(0, Math.min(1, age / L.life)) * Math.PI);
          if (env <= 0) continue;
          c.globalAlpha = env * 0.32;
          const ang = L.a + L.orbit * t, sz = L.size * R;
          c.save(); c.translate(Math.cos(ang) * L.r * R, Math.sin(ang) * L.r * R); c.rotate(L.spin * t);
          c.drawImage(L.img, -sz / 2, -sz / 2, sz, sz); c.restore();
        }
        c.restore();
      }
      c.restore(); c.globalAlpha = 1;
      s.layers = s.layers.map((L) => (t - L.born > L.life ? this.layer(t) : L));
    },
  },
  {
    id: 'life', name: 'Life', blurb: "Conway's game, glowing by age",
    init(s) {
      s.cell = Math.max(3, Math.round(Math.min(s.w, s.h) / 220));
      s.cols = Math.ceil(s.w / s.cell); s.rows = Math.ceil(s.h / s.cell);
      s.g = new Uint8Array(s.cols * s.rows); s.age = new Float32Array(s.cols * s.rows); s.glow = new Float32Array(s.cols * s.rows);
      s.off = document.createElement('canvas'); s.off.width = s.cols; s.off.height = s.rows;
      s.octx = s.off.getContext('2d'); s.img = s.octx.createImageData(s.cols, s.rows);
      s.acc = 0; s.pop = []; s.hue = rand(360); this.seed(s, 0.22);
    },
    seed(s, d) { for (let i = 0; i < s.g.length; i++) s.g[i] = Math.random() < d ? 1 : 0; s.age.fill(0); },
    splat(s) {
      const cx = Math.floor(rand(s.cols)), cy = Math.floor(rand(s.rows)), r = Math.floor(rand(6, 18));
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r && Math.random() < 0.45) s.g[((cy + y + s.rows) % s.rows) * s.cols + ((cx + x + s.cols) % s.cols)] = 1;
    },
    step(s) {
      const { cols, rows, g } = s, n = new Uint8Array(g.length); let pop = 0;
      for (let y = 0; y < rows; y++) {
        const ym = ((y - 1 + rows) % rows) * cols, y0 = y * cols, yp = ((y + 1) % rows) * cols;
        for (let x = 0; x < cols; x++) {
          const xm = (x - 1 + cols) % cols, xp = (x + 1) % cols;
          const k = g[ym + xm] + g[ym + x] + g[ym + xp] + g[y0 + xm] + g[y0 + xp] + g[yp + xm] + g[yp + x] + g[yp + xp];
          const i = y0 + x, alive = g[i] ? k === 2 || k === 3 : k === 3;
          n[i] = alive ? 1 : 0;
          if (alive) { s.age[i] = g[i] ? s.age[i] + 1 : 0; s.glow[i] = 1; pop++; } else s.age[i] = 0;
        }
      }
      s.g = n; s.pop.push(pop); if (s.pop.length > 120) s.pop.shift();
      // stalled? splat some noise in
      if (s.pop.length === 120 && Math.abs(s.pop[119] - s.pop[0]) < s.cols * 0.02) { for (let i = 0; i < 6; i++) this.splat(s); s.pop = []; }
      if (pop < g.length * 0.01) this.seed(s, 0.2);
    },
    frame(s, t, dt) {
      s.acc += dt; let steps = 0;
      while (s.acc > 0.06 && steps < 3) { this.step(s); s.acc -= 0.06; steps++; }
      if (Math.random() < dt * 0.3) this.splat(s);
      const d = s.img.data, hue = s.hue + t * 8;
      for (let i = 0; i < s.g.length; i++) {
        let r, gg, b;
        if (s.g[i]) {
          const a = Math.min(1, s.age[i] / 40), hh = ((hue + a * 160) % 360) / 60;
          const C = 1, X = C * (1 - Math.abs((hh % 2) - 1));
          [r, gg, b] = hh < 1 ? [C, X, 0] : hh < 2 ? [X, C, 0] : hh < 3 ? [0, C, X] : hh < 4 ? [0, X, C] : hh < 5 ? [X, 0, C] : [C, 0, X];
          const L = 1 - a * 0.35; r = 255 * (r * L + (1 - L) * 0.2); gg = 255 * (gg * L + (1 - L) * 0.2); b = 255 * (b * L + (1 - L) * 0.4);
        } else {
          s.glow[i] *= 0.9; const v = s.glow[i]; r = 20 * v; gg = 70 * v; b = 110 * v;
        }
        const j = i * 4; d[j] = r; d[j + 1] = gg; d[j + 2] = b; d[j + 3] = 255;
      }
      s.octx.putImageData(s.img, 0, 0);
      s.c.imageSmoothingEnabled = false; s.c.globalCompositeOperation = 'source-over';
      s.c.drawImage(s.off, 0, 0, s.cols * s.cell, s.rows * s.cell);
    },
  },
  {
    id: 'harmonograph', name: 'Harmonograph', blurb: 'damped pendulums drawing in light',
    reset(s) {
      const base = pick([1, 2, 3]), f = () => base * pick([1, 1, 2, 3, 3, 4]) + rand(-0.012, 0.012);
      const A = Math.min(s.w, s.h) * 0.21;
      s.P = { f: [f(), f(), f(), f()], p: [rand(TAU), rand(TAU), rand(TAU), rand(TAU)], d: [rand(0.0015, 0.004), rand(0.0015, 0.004), rand(0.0015, 0.004), rand(0.0015, 0.004)], A: [A * rand(0.7, 1), A * rand(0.5, 1), A * rand(0.7, 1), A * rand(0.5, 1)] };
      s.tt = 0; s.hue = rand(360); s.prev = null; s.fadeT = 0;
      s.c.globalCompositeOperation = 'source-over'; s.c.fillStyle = '#000'; s.c.fillRect(0, 0, s.w, s.h);
    },
    at(s, tt) {
      const { f, p, d, A } = s.P, e = (i) => Math.exp(-d[i] * tt);
      return [s.w / 2 + A[0] * Math.sin(f[0] * tt * 0.1 + p[0]) * e(0) + A[1] * Math.sin(f[1] * tt * 0.1 + p[1]) * e(1),
        s.h / 2 + A[2] * Math.sin(f[2] * tt * 0.1 + p[2]) * e(2) + A[3] * Math.sin(f[3] * tt * 0.1 + p[3]) * e(3)];
    },
    init(s) { this.reset(s); },
    frame(s, t, dt) {
      const c = s.c;
      if (s.fadeT > 0) {
        s.fadeT -= dt; c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(0, 0, s.w, s.h);
        if (s.fadeT <= 0) this.reset(s);
        return;
      }
      c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.15; c.lineCap = 'round';
      for (let k = 0; k < 12; k++) {
        const pt = this.at(s, s.tt);
        if (s.prev) {
          const life = Math.exp(-0.0025 * s.tt);
          c.strokeStyle = `hsla(${s.hue + s.tt * 0.12},90%,62%,${0.22 * life + 0.03})`;
          c.beginPath(); c.moveTo(s.prev[0], s.prev[1]); c.lineTo(pt[0], pt[1]); c.stroke();
        }
        s.prev = pt; s.tt += 0.06 * dt * 60;
      }
      if (s.tt > 1500) s.fadeT = 3.5;
    },
  },
];

// ---------------------------------------------------------------- engine

const c2 = $('c2d'), cg = $('cgl'), ctx = c2.getContext('2d');
const gl = cg.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
const usable = SCENES.filter((s) => !s.gl || gl);
let order = usable.map((s) => s.id);
let cur = null, st = null, idx = 0, t0 = performance.now() / 1000, last = t0, sceneStart = 0;
let every = 60, playing = true, shuffled = false, clockOn = false;

function size2d() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  c2.width = Math.round(innerWidth * dpr); c2.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c: ctx, w: innerWidth, h: innerHeight };
}
// gl: one fullscreen triangle, a program per scene, compiled on first use
const programs = new Map();
function glProgram(scene) {
  if (programs.has(scene.id)) return programs.get(scene.id);
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, scene.gl));
  gl.linkProgram(p);
  const prog = { p, R: gl.getUniformLocation(p, 'R'), T: gl.getUniformLocation(p, 'T'), a: gl.getAttribLocation(p, 'a') };
  programs.set(scene.id, prog);
  return prog;
}
if (gl) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); }
function sizeGl(scene) {
  const k = Math.min(window.devicePixelRatio || 1, 1.5) * (scene.scale || 1);
  cg.width = Math.round(innerWidth * k); cg.height = Math.round(innerHeight * k);
  gl.viewport(0, 0, cg.width, cg.height);
}

function start(scene) {
  cur = scene; sceneStart = now();
  c2.style.visibility = scene.gl ? 'hidden' : 'visible';
  cg.style.visibility = scene.gl ? 'visible' : 'hidden';
  if (scene.gl) { sizeGl(scene); st = { prog: glProgram(scene) }; }
  else { st = size2d(); scene.init(st); }
  $('name').textContent = scene.name; $('blurb').textContent = scene.blurb;
  renderDots();
}
const now = () => performance.now() / 1000 - t0;

let switching = false;
function go(i) {
  if (switching) return;
  switching = true;
  idx = (i + order.length) % order.length;
  $('fade').style.opacity = 1;
  setTimeout(() => {
    try { start(usable.find((s) => s.id === order[idx])); } catch (e) { console.error(e); }
    $('fade').style.opacity = 0; switching = false; save();
  }, 900);
}

function loop() {
  requestAnimationFrame(loop);
  const t = now(), dt = Math.min(0.05, t - last); last = t;
  if (!cur) return;
  const lt = t - sceneStart;
  try {
    if (cur.gl) {
      const { prog } = st; gl.useProgram(prog.p);
      gl.enableVertexAttribArray(prog.a); gl.vertexAttribPointer(prog.a, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(prog.R, cg.width, cg.height); gl.uniform1f(prog.T, lt + 20);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else cur.frame(st, lt, dt);
  } catch (e) { console.error(e); }
  if (playing && every && lt > every && !switching) go(idx + 1);
}

addEventListener('resize', () => { if (!cur) return; if (cur.gl) sizeGl(cur); else { st = size2d(); cur.init(st); } });

// ---------------------------------------------------------------- controls

function renderDots() {
  $('dots').innerHTML = order.map((id, i) => `<button class="${i === idx ? 'on' : ''}" data-i="${i}" title="${usable.find((s) => s.id === id).name}" aria-label="${usable.find((s) => s.id === id).name}"></button>`).join('');
}
$('dots').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };
$('prev').onclick = () => go(idx - 1);
$('next').onclick = () => go(idx + 1);
function setPlay(p) { playing = p; $('play').textContent = p ? 'pause' : 'play'; $('play').classList.toggle('on', !p); }
$('play').onclick = () => { setPlay(!playing); save(); };
$('every').onchange = (e) => { every = +e.target.value; save(); };
function setShuffle(on) {
  shuffled = on; $('shuffle').classList.toggle('on', on);
  const curId = order[idx];
  order = usable.map((s) => s.id);
  if (on) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  idx = Math.max(0, order.indexOf(curId)); renderDots();
}
$('shuffle').onclick = () => { setShuffle(!shuffled); save(); };
function setClock(on) { clockOn = on; $('clock').hidden = !on; $('clockbtn').classList.toggle('on', on); }
$('clockbtn').onclick = () => { setClock(!clockOn); save(); };
function toggleFull() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
$('full').onclick = toggleFull;

addEventListener('keydown', (e) => {
  if (SAVER) return;
  if (e.target.closest('select')) return;
  if (e.key === 'ArrowRight') go(idx + 1);
  else if (e.key === 'ArrowLeft') go(idx - 1);
  else if (e.key === ' ') { e.preventDefault(); setPlay(!playing); save(); }
  else if (e.key === 'f') toggleFull();
  else if (e.key === 'c') { setClock(!clockOn); save(); }
  else if (e.key === 'h') document.body.classList.toggle('hideui');
  else return;
  wake();
});

// hide the cursor and controls when nothing's moving
let idleT = 0;
function wake() { if (SAVER) return document.body.classList.add('idle'); document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('idle'), 3000); }
['mousemove', 'pointerdown', 'touchstart'].forEach((ev) => addEventListener(ev, wake, { passive: true }));

// clock
setInterval(() => { if (clockOn) $('time').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }, 1000);
fetch('/~/host', { credentials: 'include' }).then((r) => r.text()).then((p) => { $('ship').textContent = p.startsWith('~') ? p : '~' + p; }).catch(() => {});

// keep the screen awake while a screensaver is showing
let lock = null;
async function keepAwake() { if (SAVER) return; try { if (!lock && !document.hidden && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => (lock = null)); } } catch {} }
document.addEventListener('visibilitychange', keepAwake);

// ---------------------------------------------------------------- settings (kept on your ship)

let saveT = 0;
function save() {
  if (SAVER) return;
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const body = JSON.stringify({ scene: order[idx], every, playing, shuffled, clockOn });
    fetch('/apps/drift/api/settings', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body }).catch(() => {});
  }, 800);
}

(async () => {
  let saved = null;
  try { saved = await (await fetch('/apps/drift/api/settings', { credentials: 'include' })).json(); } catch {}
  if (saved) {
    every = saved.every ?? every; $('every').value = String(every);
    setPlay(saved.playing ?? true); setShuffle(!!saved.shuffled); setClock(!!saved.clockOn);
    const i = order.indexOf(saved.scene); if (i >= 0) idx = i;
  } else $('every').value = '60';
  if (SAVER) { setPlay(true); if (every) idx = Math.floor(Math.random() * order.length); } // unless they chose to stay on one
  start(usable.find((s) => s.id === order[idx]));
  $('fade').style.opacity = 0;
  wake(); keepAwake(); loop();
})();

window.__drift = { go, SCENES: usable.map((s) => s.id) };
