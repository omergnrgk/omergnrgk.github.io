// Logodaki yılan — sayfanın nokta ızgarasında yaşar.
// Kimse dokunmazken kendi kendine dolaşır ve ziyaretçiyi takip eder: yem her zaman ekranın
// görünen kısmına düşer, sayfa kaydırılınca yılan da o bölüme gelir.
// Sayfadaki tüm yazılar, görseller, düğmeler ve kartlar her durumda duvardır.
// Oyun (ok tuşu / WASD, telefonda "Oyna") yalnızca ilk bölümde başlar ve o bölümle sınırlıdır.
{
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (tr, en) => (document.documentElement.lang === 'en' ? en : tr);
  // ana sayfa dışında giriş bölümü yok: yılan dolaşır ama oyun başlamaz (sayfaya eklenmeyen boş bir yer tutucu)
  const hero = document.querySelector('.grid-hero') || Object.assign(document.createElement('section'), {
    innerHTML: '<canvas class="hero-canvas"></canvas><div class="bites"></div><div class="play-score" hidden><b class="sc"></b><b class="hi"></b></div><div class="snake-pad" hidden></div><button class="play-btn"></button>'
  });
  const cv = hero.querySelector('.hero-canvas');
  const bites = hero.querySelector('.bites');
  const scoreBox = hero.querySelector('.play-score');
  const scEl = scoreBox.querySelector('.sc'), hiEl = scoreBox.querySelector('.hi');
  const pad = hero.querySelector('.snake-pad');
  const nav = document.querySelector('.nav');
  // tuval ve etiketler tüm sayfayı kapsasın
  // tuvaller sayfa boyunca kırpan bir kabın içinde: sayfa kısalınca (ör. klasör kapanınca) tuval sayfayı uzatmasın
  const snakeWrap = document.createElement('div'); snakeWrap.className = 'snake-layer'; snakeWrap.setAttribute('aria-hidden', 'true');
  document.body.appendChild(snakeWrap);
  cv.classList.add('snake-canvas'); snakeWrap.appendChild(cv);
  bites.classList.add('page-bites'); document.body.appendChild(bites);
  const ctx = cv.getContext('2d');
  // üst katman: yılan yalnızca soru satırının alanında yazıların üstünde görünür
  const topCv = document.createElement('canvas');
  topCv.className = 'snake-top'; topCv.setAttribute('aria-hidden', 'true');
  snakeWrap.appendChild(topCv);
  const tctx = topCv.getContext('2d');
  // görünür alanın belge koordinatında dikdörtgeni (kenarlarda bir hücre pay)
  const viewRect = () => [window.scrollX, window.scrollY - 64, window.innerWidth, window.innerHeight + 128];
  const clearView = (c, prev) => {
    const cur = viewRect();
    for (const r of [prev, cur]) if (r) c.clearRect(Math.floor(r[0] * dpr), Math.floor((r[1] - bandY) * dpr), Math.ceil(r[2] * dpr) + 2, Math.ceil(r[3] * dpr) + 2);
  };
  let basePrev = null, topPrev = null;
  const drawTop = () => {
    if (topCv.width !== cv.width || topCv.height !== cv.height) { topCv.width = cv.width; topCv.height = cv.height; }
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    // tuval sayfaya bağlı (kaydırmayla birlikte hareket eder): yalnızca önceki ve şimdiki görünür alan temizlenir
    clearView(tctx, topPrev); topPrev = viewRect();
    if (document.documentElement.classList.contains('inspecting')) return;
    const sx = 0, sy = 0, SX = window.scrollX, SY = window.scrollY;
    document.querySelectorAll('.q-kicker').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return;
      // alan hücre çizgilerine oturur: kare yarıda kesilmez (belge koordinatı)
      const x0 = Math.floor((r.left + SX) / CELL) * CELL - sx, y0 = Math.floor((r.top + SY) / CELL) * CELL - sy;
      const x1 = Math.ceil((r.right + SX) / CELL) * CELL - sx, y1 = Math.ceil((r.bottom + SY) / CELL) * CELL - sy;
      const X = Math.max(0, Math.round(x0 * dpr)), Y = Math.max(0, Math.round((y0 - bandY) * dpr));
      const w = Math.min(cv.width, Math.round(x1 * dpr)) - X, h = Math.min(cv.height, Math.round((y1 - bandY) * dpr)) - Y;
      if (w > 0 && h > 0) tctx.drawImage(cv, X, Y, w, h, X, Y, w, h);
    });
  };

  // kare boyu: masaüstünde ızgarayla aynı (26 px); telefonda yarısı (13 px) — dar ekranda yılan daha ince ve zarif
  const cellFor = () => (window.matchMedia('(max-width: 720px)').matches ? 13 : 26);
  let CELL = cellFor();
  const COL = {
    light: { body: '#2A2522', eye: '#ECE7E1' },
    dark: { body: '#F2F2F0', eye: '#111111', calm: '#6E6E6B', food: '#F2F2F0', foodIn: '#8C8C89' },
    food: '#A6654E', foodIn: '#D9B48F', dead: '#A6654E'
  };
  // renkler temadan okunur (açık / koyu)
  const readTheme = () => {
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    COL.light.body = v('--ink'); COL.light.eye = v('--paper');
    // kendi kendine dolaşırken adaçayı (başlıkla yarışmasın); oyunda koyu mürekkep
    COL.calm = v('--sage') || '#9FAA9C';
    COL.food = v('--pen') || v('--clay'); COL.foodIn = v('--food-in'); COL.dead = v('--clay');
  };
  readTheme();
  window.addEventListener('themechange', readTheme);
  const FOODS = [
    ['Marka kimliği', 'Brand identity'], ['Ambalaj', 'Packaging'], ['Web tasarım', 'Web design'], ['Logo', 'Logo'],
    ['Sosyal medya', 'Social media'], ['Kodlama', 'Coding'], ['Pazarlama', 'Marketing'], ['İllüstrasyon', 'Illustration']
  ];
  // ---- ses: yalnızca oyunda ve yem tıklamada; varsayılan kapalı, tercih hatırlanır ----
  // Dosya yok: kare dalgalı 8-bit tınılar Web Audio ile üretilir.
  let soundOn = false, actx = null, master = null;
  try { soundOn = localStorage.getItem('gs-snake-sound') === '1'; } catch (e) {}
  // Tarayıcılar sesi ancak bir tıklama/tuşla açar: ses bağlamı her etkileşimde uyandırılır.
  const ensureCtx = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx) {
      try { actx = new AC(); } catch (e) { return null; }
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; // telefon hoparlöründe sert olmasın
      master = actx.createGain(); master.gain.value = 0.22;
      master.connect(lp); lp.connect(actx.destination);
    }
    if (actx.state !== 'running') {
      actx.resume().catch(() => {});
      // bazı tarayıcılar (iOS Safari) sessiz bir tamponla açılır
      try { const b = actx.createBuffer(1, 1, 22050), src = actx.createBufferSource(); src.buffer = b; src.connect(actx.destination); src.start(0); } catch (e) {}
    }
    return actx;
  };
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => { if (soundOn) ensureCtx(); }, { capture: true, passive: true }));
  // mobil gezgin (radyo kadranı) kullanılırken yılan sesleri susar: window.__gsQuiet
  // 3D inceleme ya da fotoğraf görüntüleyici açıkken de susar
  const busy = () => window.__gsQuiet || document.documentElement.classList.contains('inspecting') || !!document.querySelector('.lightbox[open]');
  const audio = () => (soundOn && !busy() ? ensureCtx() : null);
  const tone = (f, dur, { type = 'square', to = 0, at = 0, vol = 1 } = {}) => {
    const a = audio(); if (!a) return;
    const play = () => {
      const t = a.currentTime + 0.01 + at, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
    };
    if (a.state === 'running') play(); else a.resume().then(play).catch(() => {});
  };
  const crackle = (dur) => {
    const a = audio(); if (!a) return;
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2) * (i % 6 < 3 ? 1 : 0.3);
    const go = () => { const src = a.createBufferSource(), g = a.createGain(); g.gain.value = 0.45; src.buffer = buf; src.connect(g); g.connect(master); src.start(); };
    if (a.state === 'running') go(); else a.resume().then(go).catch(() => {});
  };
  const SFX = {
    start: () => tone(660, 0.09),
    eat: () => tone(880, 0.07, { to: 1320 }),
    die: () => { crackle(0.4); tone(420, 0.45, { to: 70, vol: 0.8 }); },
    level: () => { tone(523, 0.08); tone(659, 0.08, { at: 0.09 }); tone(784, 0.14, { at: 0.18 }); },
    pop: () => tone(1250, 0.035, { type: 'triangle', vol: 0.7 }),
    // ses açıkken kendi kendine yerken: daha yumuşak ve seyrek
    munch: () => tone(980, 0.04, { type: 'triangle', to: 1240, vol: 0.35 }),
    nibble: () => tone(700 + Math.random() * 260, 0.03, { type: 'triangle', vol: 0.3 })
  };
  let lastNib = 0;
  // ses düğmeleri: masaüstünde oyun çubuğunda, telefonda oyun penceresinde. Hepsi aynı ayarı paylaşır.
  const sndBtns = () => [...document.querySelectorAll('.sound-btn')];
  const sndUI = () => sndBtns().forEach((b) => {
    b.setAttribute('aria-pressed', String(soundOn));
    b.querySelector('.sound-lbl').textContent = soundOn ? T('Ses açık', 'Sound on') : T('Ses kapalı', 'Sound off');
  });
  const toggleSound = () => {
    soundOn = !soundOn;
    try { localStorage.setItem('gs-snake-sound', soundOn ? '1' : '0'); } catch (e) {}
    sndUI(); if (window.__gsSoundUI) window.__gsSoundUI();
    if (soundOn) {
      SFX.start();
      // bulunduğu ortam sesi engelliyorsa düğmede belirt
      setTimeout(() => { if (soundOn && (!actx || actx.state !== 'running')) sndBtns().forEach((b) => { b.querySelector('.sound-lbl').textContent = T('Ses engellendi', 'Sound blocked'); }); }, 600);
    }
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('.sound-btn'); if (b) toggleSound(); });
  // ortak ses tercihi dışarıdan (mobil gezginin ses düğmesi) değiştirilebilsin
  window.__gsSetSound = (v) => {
    soundOn = !!v;
    try { localStorage.setItem('gs-snake-sound', soundOn ? '1' : '0'); } catch (e) {}
    sndUI();
  };
  sndUI();
  new MutationObserver(sndUI).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // mobil oyun penceresi (minigame.js) için
  window.gsSound = { play: (n) => SFX[n] && SFX[n](), refresh: sndUI };

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const DLIST = [DIRS.up, DIRS.right, DIRS.down, DIRS.left];
  // duvar sayılmayacak yerler
  // imleç katmanı (koordinat, ölçü, ipucu yazıları) ve ekran okuyucuya özel gizli yazılar da duvar değildir
  const SKIP = '.intro, .nav, .page-bites, .cur, .sr-only, .hp, .q-kicker, .inspect, .insp-ui, .lightbox, .photo-src, script, style, noscript, template';
  // metin dışındaki dolu öğeler
  // biçimi duvar olan öğeler: dolu zeminliler tüm (yuvarlak köşeli) gövdesiyle, yalnızca kenarlıklı olanlar sadece çizgisiyle
  // duvar sayılan öğeler. Bölümün tamamını kesen ince çizgiler (hizmet ve süreç kenarlıkları, klasör çizgileri) duvar değildir:
  // yoksa yılan özellikle telefonda dar şeritlere hapsolur. Hizmet ikonları (.pix) ve boş klasör kutuları (.acc-ph) duvardır.
  const BLOCKS = 'img, video, button, input, textarea, select, kbd, .btn, .view, .form, .pix, .acc-ph, .works-3d .product';

  let bandY = 0, bandH = 0, pageW = 0, pageH = 0;
  let cols = 0, rows = 0, dpr = 1, solid = new Uint8Array(0), dark = new Uint8Array(0), soft = new Uint8Array(0);
  // soru satırı ziyareti: yılan ~30–40 sn'de bir bilerek sorunun üstünden geçer ("çözüm bizde")
  let qCells = [], visit = null;
  // baskın: yem kalkar, yılan soru satırına saldırıp harfleri tek tek yer
  let raid = false, raidAt = performance.now() + 12000 + Math.random() * 8000, raidSteps = 0, raidEaten = 0;
  const endRaid = () => {
    if (!raid) return;
    raid = false; raidEaten = 0;
    if (window.gsQuestion) window.gsQuestion.end();
    raidAt = performance.now() + 25000 + Math.random() * 15000;
    if (mode === 'auto') { placeFood(); if (snake.length >= autoMax) seekWall = true; }
  };
  // hedefler: kalan her harfin ortasındaki kare
  const raidGoals = () => {
    const g = new Set();
    for (const [x0, y0, x1, y1] of window.gsQuestion.targets()) {
      const x = Math.floor((x0 + x1) / 2 / CELL), y = Math.floor((y0 + y1) / 2 / CELL);
      if (inside(x, y) && open(x, y)) g.add(idx(x, y));
    }
    return g;
  };
  let heroY0 = 0, heroY1 = 0, navH = 64;
  let farSince = 0, lostFood = 0;
  let snake = [], dir = DIRS.left, queue = [], food = null, noPath = 0, lastTail = null, level = 1, shed = [];
  let mode = 'auto'; // auto | play | over
  let score = 0, best = 0, eaten = 0, acc = 0, last = 0, raf = 0, playSince = 0, smooth = 1;
  try { best = +localStorage.getItem('gs-snake-best') || 0; } catch (e) {}
  hiEl.textContent = best;

  const idx = (x, y) => y * cols + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  // görünen alanın satırları (menü çubuğunun altı)
  const view = () => {
    const top = Math.ceil((window.scrollY + navH + 4) / CELL);
    const bot = Math.floor((window.scrollY + window.innerHeight) / CELL) - 1;
    return mode === 'auto' ? [top, bot] : [Math.max(top, heroY0), Math.min(bot, heroY1)];
  };
  const underNav = (y) => y * CELL < window.scrollY + navH;
  // sınırsız evren: soldan çıkan sağdan girer (her zaman); oyunda alttan çıkan üstten girer.
  // Duvar yalnızca sayfadaki öğeler (yazılar, ikonlar, kartlar, düğmeler).
  const playTop = () => Math.max(heroY0, Math.ceil((window.scrollY + navH) / CELL));
  const nb = (x, y, d) => {
    const nx = (x + d[0] + cols) % cols;
    let ny = y + d[1];
    if (mode !== 'auto') { const t = playTop(), b = heroY1; if (ny < t) ny = b; else if (ny > b) ny = t; }
    return [nx, ny];
  };
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const open = (x, y) => {
    if (!inside(x, y) || solid[idx(x, y)]) return false;
    // oyunda: ilk bölümle ve menünün altıyla sınırlı. Kendi kendine dolaşırken ekran kenarı duvar değildir.
    if (mode !== 'auto' && (y < heroY0 || y > heroY1 || underNav(y))) return false;
    return true;
  };
  const onSnake = (x, y, skipTail = false) => {
    const n = skipTail ? snake.length - 1 : snake.length;
    for (let i = 0; i < n; i++) if (snake[i][0] === x && snake[i][1] === y) return true;
    return false;
  };

  // görünür mü: gizli (visibility) ya da kalıcı olarak saydam öğeler duvar sayılmaz.
  // Kaydırınca beliren (animasyonla geçici saydam) öğeler duvar kalır.
  let visCache = new Map();
  const visibleEl = (el) => {
    if (visCache.has(el)) return visCache.get(el);
    let ok = true;
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none' || (cs.opacity === '0' && !e.style.opacity && !e.style.transform)) { ok = false; break; }
    }
    visCache.set(el, ok); return ok;
  };
  // ---- harf anatomisi: her yazı düğümü gizli bir tuvale kendi yazı tipiyle çizilir,
  //      mürekkep düşen ızgara kareleri duvar olur. Sonuç düğüm değişmedikçe saklanır. ----
  const inkCv = document.createElement('canvas');
  const ink = inkCv.getContext('2d', { willReadFrequently: true });
  const glyphCache = new Map();
  const charRange = document.createRange();
  const STRETCH = (p) => (p <= 56 ? 'ultra-condensed' : p <= 68 ? 'extra-condensed' : p <= 81 ? 'condensed' : p <= 93 ? 'semi-condensed' : 'normal');
  // taşan içeriği gizleyen ya da kaydıran kapsayıcılar (ör. yatay kayan klasör sekmeleri): görünmeyen kısım duvar değildir
  let clipCache = new Map();
  const clipOf = (el, sx, sy) => {
    if (clipCache.has(el)) return clipCache.get(el);
    let c = [-1e9, -1e9, 1e9, 1e9];
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        const r = e.getBoundingClientRect();
        c = [Math.max(c[0], r.left + sx), Math.max(c[1], r.top + sy), Math.min(c[2], r.right + sx), Math.min(c[3], r.bottom + sy)];
      }
    }
    clipCache.set(el, c); return c;
  };
  const glyphCells = (n, sx, sy) => {
    const el = n.parentElement, cs = getComputedStyle(el);
    charRange.selectNodeContents(n);
    const b = charRange.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) return [];
    const L = Math.floor(b.left + sx) - 3, T = Math.floor(b.top + sy) - 3;
    const W = Math.ceil(b.width) + 6, H = Math.ceil(b.height) + 6;
    const clip = clipOf(el, sx, sy);
    const sig = [L, T, W, H, cols, n.nodeValue, cs.font, cs.letterSpacing, cs.textTransform, clip.map(Math.round)].join('|');
    const hit = glyphCache.get(n);
    if (hit && hit.sig === sig) return hit.cells;
    if (W * H > 4e6) return []; // aşırı büyük düğüm (olmamalı)
    inkCv.width = W; inkCv.height = H;
    ink.clearRect(0, 0, W, H);
    // yazı tipini parça parça kur (genişlik yüzdesi ayrı ayarlanır; kısaltma bazı tarayıcılarda geçersiz olur)
    ink.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('fontStretch' in ink) { const p = parseFloat(cs.fontStretch) || 100; ink.fontStretch = STRETCH(p); }
    ink.textBaseline = 'alphabetic'; ink.fillStyle = '#000';
    const fm = ink.measureText('Hg');
    const asc = fm.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8, desc = fm.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.2;
    const up = cs.textTransform === 'uppercase', text = n.nodeValue;
    for (let i = 0; i < text.length; i++) {
      let ch = text[i];
      if (ch === ' ' || ch === '\n' || ch === '\t' || ch === ' ') continue;
      if (up) ch = ch.toLocaleUpperCase(document.documentElement.lang === 'en' ? 'en' : 'tr');
      charRange.setStart(n, i); charRange.setEnd(n, i + 1);
      const r = charRange.getClientRects()[0];
      if (!r || r.width < 0.5) continue;
      const base = r.top + sy - T + (r.height - (asc + desc)) / 2 + asc;
      ink.fillText(ch, r.left + sx - L, base);
    }
    const data = ink.getImageData(0, 0, W, H).data, cells = [];
    const cx0 = Math.max(0, Math.floor(L / CELL)), cx1 = Math.min(cols - 1, Math.floor((L + W) / CELL));
    const cy0 = Math.max(0, Math.floor(T / CELL)), cy1 = Math.min(rows - 1, Math.floor((T + H) / CELL));
    for (let gy = cy0; gy <= cy1; gy++) for (let gx = cx0; gx <= cx1; gx++) {
      const px0 = Math.max(0, gx * CELL - L), px1 = Math.min(W, gx * CELL + CELL - L);
      const py0 = Math.max(0, gy * CELL - T), py1 = Math.min(H, gy * CELL + CELL - T);
      // karede gerçekten mürekkep var mı (harfin taşma payı gibi birkaç piksel sayılmaz)
      let count = 0;
      for (let y = py0; y < py1 && count < 6; y += 2) for (let x = px0; x < px1; x += 2) { if (data[(y * W + x) * 4 + 3] > 80 && ++count >= 6) break; }
      const ccx = gx * CELL + CELL / 2, ccy = gy * CELL + CELL / 2;
      if (count >= 6 && ccx >= clip[0] && ccx <= clip[2] && ccy >= clip[1] && ccy <= clip[3]) cells.push(idx(gx, gy));
    }
    glyphCache.set(n, { sig, cells });
    return cells;
  };
  // öğe biçimi: dolu zemin ya da görsel → yuvarlak köşeli gövdenin tamamı; yalnızca kenarlık → sadece kenarlık çizgisi
  const alpha = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const markShape = (el, sx, sy) => {
    const cs = getComputedStyle(el);
    const media = /^(IMG|VIDEO|CANVAS|INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.classList.contains('view') || el.classList.contains('pix');
    const filled = media || alpha(cs.backgroundColor) > 0.05 || cs.backgroundImage !== 'none';
    const bw = ['Top', 'Right', 'Bottom', 'Left'].map((k) => (cs['border' + k + 'Style'] !== 'none' && alpha(cs['border' + k + 'Color']) > 0.05 ? parseFloat(cs['border' + k + 'Width']) || 0 : 0));
    if (!filled && !bw.some((w) => w > 0)) return;
    const clip = clipOf(el, sx, sy);
    for (const r of el.getClientRects()) {
      if (r.width < 1 || r.height < 1) continue;
      const x0 = r.left + sx, y0 = r.top + sy, w = r.width, h = r.height;
      const inClip = (gx, gy) => { const cx = gx * CELL + CELL / 2, cy = gy * CELL + CELL / 2; return cx >= clip[0] && cx <= clip[2] && cy >= clip[1] && cy <= clip[3]; };
      const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2);
      const inRound = (px, py, ix, iy, iw, ih, rr) => {
        if (px < ix || py < iy || px > ix + iw || py > iy + ih) return false;
        const cx = Math.min(Math.max(px, ix + rr), ix + iw - rr), cy = Math.min(Math.max(py, iy + rr), iy + ih - rr);
        return (px - cx) ** 2 + (py - cy) ** 2 <= rr * rr + 0.5;
      };
      const pad = 1.5;
      if (!filled) {
        // yalnızca kenarlık: kenarlık çizgilerinin değdiği kareler (köşe yuvarlaklığı payı ile)
        const k = rad * 0.3;
        const sides = [
          bw[0] && [x0 + k, y0, x0 + w - k, y0 + bw[0]], bw[2] && [x0 + k, y0 + h - bw[2], x0 + w - k, y0 + h],
          bw[3] && [x0, y0 + k, x0 + bw[3], y0 + h - k], bw[1] && [x0 + w - bw[1], y0 + k, x0 + w, y0 + h - k]
        ].filter(Boolean);
        for (const [a1, b1, a2, b2] of sides) {
          // çizginin gerçekten geçtiği kareler (kareye 1 pikselden az değen sayılmaz)
          for (let gy = Math.max(0, Math.floor((b1 + 1) / CELL)); gy <= Math.min(rows - 1, Math.floor((b2 - 1) / CELL)); gy++)
            for (let gx = Math.max(0, Math.floor((a1 + 1) / CELL)); gx <= Math.min(cols - 1, Math.floor((a2 - 1) / CELL)); gx++) if (inClip(gx, gy)) solid[idx(gx, gy)] = 1;
        }
        continue;
      }
      const gx0 = Math.max(0, Math.floor(x0 / CELL)), gx1 = Math.min(cols - 1, Math.floor((x0 + w) / CELL));
      const gy0 = Math.max(0, Math.floor(y0 / CELL)), gy1 = Math.min(rows - 1, Math.floor((y0 + h) / CELL));
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
        // karenin içinden 4×4 örnek nokta; karenin en az yarısı gövdenin içindeyse kare duvardır
        let hits = 0;
        for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) {
          const px = gx * CELL + 3 + c * 6.67, py = gy * CELL + 3 + a * 6.67;
          if (inRound(px, py, x0, y0, w, h, rad)) hits++;
        }
        if (hits >= 8 && inClip(gx, gy)) solid[idx(gx, gy)] = 1;
      }
    }
  };

  // ---- duvarlar: sayfadaki yazılar ve dolu öğeler ----
  const measure = () => {
    if (document.documentElement.classList.contains('intro-on')) return; // açılış bitince ölçülür
    const nc = cellFor();
    if (nc !== CELL) { CELL = nc; snake = []; food = null; glyphCache.clear(); }
    const de = document.documentElement;
    const W = de.clientWidth, H = Math.max(de.scrollHeight, document.body.scrollHeight);
    const sx = window.scrollX, sy = window.scrollY;
    visCache = new Map(); clipCache = new Map();
    cols = Math.floor(W / CELL); rows = Math.floor(H / CELL);
    solid = new Uint8Array(cols * rows); dark = new Uint8Array(rows); soft = new Uint8Array(cols * rows);
    // soru satırı: yılan üstünden geçer (harfler dağılır), yem oraya düşmez
    qCells = [];
    document.querySelectorAll('.q-kicker .q').forEach((el) => {
      const r = el.getBoundingClientRect(); if (r.width < 40) return;
      const y = Math.floor((r.top + r.height / 2 + sy) / CELL);
      for (let x = Math.floor((r.left + sx + 30) / CELL); x <= Math.floor((r.right + sx - 30) / CELL); x++) if (x >= 0 && x < cols && y >= 0 && y < rows) qCells.push([x, y]);
    });
    document.querySelectorAll('.q-kicker').forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width) return;
      for (let y = Math.max(0, Math.floor((r.top + sy) / CELL) - 1); y <= Math.min(rows - 1, Math.floor((r.bottom + sy) / CELL) + 1); y++)
        for (let x = Math.max(0, Math.floor((r.left + sx) / CELL) - 1); x <= Math.min(cols - 1, Math.floor((r.right + sx + 200) / CELL)); x++) soft[y * cols + x] = 1;
    });
    navH = nav.getBoundingClientRect().height;
    // yazılar: kutusu değil, harflerin kendisi (anatomisi) duvardır
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (!n.nodeValue.trim() || !n.parentElement || n.parentElement.closest(SKIP))
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const seenNodes = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!visibleEl(n.parentElement)) continue;
      seenNodes.add(n);
      for (const c of glyphCells(n, sx, sy)) solid[c] = 1;
    }
    for (const k of glyphCache.keys()) if (!seenNodes.has(k)) glyphCache.delete(k);
    // öğeler: gerçek biçimleri
    document.querySelectorAll(BLOCKS).forEach((el) => {
      if (el.closest(SKIP) || !visibleEl(el)) return;
      markShape(el, sx, sy);
    });
    // koyu bantlar: yılan orada açık renkte çizilir
    document.querySelectorAll('.band, .statement, .foot').forEach((el) => {
      const r = el.getBoundingClientRect(), bg = getComputedStyle(el).backgroundColor.match(/\d+/g);
      if (!bg || (+bg[0] + +bg[1] + +bg[2]) / 3 > 90 || (bg[3] !== undefined && +bg[3] === 0)) return; // yalnızca gerçekten koyu zeminler
      for (let y = Math.max(0, Math.floor((r.top + sy) / CELL)); y <= Math.min(rows - 1, Math.floor((r.bottom + sy - 1) / CELL)); y++) dark[y] = 1;
    });
    const h = hero.getBoundingClientRect();
    heroY0 = Math.floor((h.top + sy) / CELL); heroY1 = Math.floor((h.bottom + sy) / CELL) - 1;

    // tuval tüm sayfa boyunda ve sayfaya bağlı: kaydırırken yılan ve yem sayfayla tam birlikte hareket eder.
    // Bellek sınırı için en fazla ~8 milyon piksel; kareler image-rendering:pixelated ile keskin kalır.
    // Tuval tüm sayfa boyunda değil, görünen alanın çevresinde bir şerit: sayfayla birlikte kayar (yılan sayfaya bağlı
    // kalır) ama boyu ekran kartının sınırını aşmaz. Eskiden ana sayfada tuval ~11.000 piksel boyundaydı; bu sınırı
    // aştığı için telefon onu ekran kartında tutamıyor, parmakla kaydırırken yılan takılıyordu.
    dpr = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2));
    pageW = W; pageH = H;
    bandH = Math.min(H, Math.max(window.innerHeight + 400, Math.floor(Math.min(window.innerHeight * 2.4, 4000 / dpr))));
    const cw = Math.round(W * dpr), ch = Math.round(bandH * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; basePrev = topPrev = null; }
    cv.style.width = W + 'px'; cv.style.height = bandH + 'px'; topCv.style.width = W + 'px'; topCv.style.height = bandH + 'px';
    placeBand(true);
    if (!snake.length) resetSnake();
    if (!raid && (!food || solid[idx(food[0], food[1])])) placeFood();
  };

  let shedAt = 0, tickNow = 95, noLerp = false, burst = [], burstAt = 0, hit = null;
  // uzunluk sınırı: ilk bölümdeki boş hücrelerin ~%7'si, 16–30 arası
  const maxLen = () => {
    let free = 0;
    for (let y = Math.max(0, heroY0); y <= Math.min(rows - 1, heroY1); y++) for (let x = 0; x < cols; x++) if (!solid[idx(x, y)]) free++;
    return Math.max(16, Math.min(30, Math.round(free * 0.07)));
  };
  // kendi kendine dolaşırken her hayatta 24–30 kare arası bir boy hedefi; o boya gelince
  // en yakın duvarı (yazı, ikon, kart) bulur ve ona çarparak yanar
  let autoMax = 24 + Math.floor(Math.random() * 7), seekWall = false;
  // fareyle çizilen blok (cursor.js): basılı tutulduğu sürece duvardır, çarpan yılan yanar.
  // Yem bloğun içindeyse yılan bloğun çevresinde tur atar.
  let block = null;
  const inBlock = (x, y) => !!block && x >= block.x0 && x <= block.x1 && y >= block.y0 && y <= block.y1;
  const foodBlocked = () => !!(block && food && inBlock(food[0], food[1]));
  const orbitDir = () => {
    const L = block.x0 - 1, R = block.x1 + 1, Tp = block.y0 - 1, B = block.y1 + 1;
    const [hx, hy] = snake[0];
    const onRing = (x, y) => ((x >= L && x <= R && (y === Tp || y === B)) || (y >= Tp && y <= B && (x === L || x === R)));
    const next = (x, y) => (y === Tp && x < R ? [x + 1, y] : x === R && y < B ? [x, y + 1] : y === B && x > L ? [x - 1, y] : [x, y - 1]);
    const ok = (x, y) => open(x, y) && !inBlock(x, y) && !onSnake(x, y, true);
    if (onRing(hx, hy)) {
      const [nx, ny] = next(hx, hy), d = DLIST.find((e) => e[0] === nx - hx && e[1] === ny - hy);
      if (d && ok(nx, ny)) return d;
    }
    // çembere en yakın boş hücreye git
    const N = cols * rows, prev = new Int32Array(N).fill(-1), seen = new Uint8Array(N);
    const start = idx(hx, hy), q = [start]; seen[start] = 1;
    for (let qi = 0; qi < q.length && qi < 6000; qi++) {
      const c = q[qi], cx = c % cols, cy = (c / cols) | 0;
      for (const d of DLIST) {
        const [nx, ny] = nb(cx, cy, d);
        if (!inside(nx, ny)) continue;
        const ni = idx(nx, ny);
        if (seen[ni] || !ok(nx, ny)) continue;
        seen[ni] = 1; prev[ni] = c; q.push(ni);
        if (onRing(nx, ny)) {
          let k = ni; while (prev[k] !== start) k = prev[k];
          const to = [k % cols, (k / cols) | 0];
          return DLIST.find((e) => same(nb(hx, hy, e), to));
        }
      }
    }
    return null;
  };
  const isWall = (x, y) => inside(x, y) && solid[idx(x, y)] === 1;
  const wallDir = () => {
    const [hx, hy] = snake[0];
    // yanı başında duvar varsa (geri dönmeden) doğrudan ona
    for (const d of DLIST) {
      if (d[0] === -dir[0] && d[1] === -dir[1]) continue;
      const [nx, ny] = nb(hx, hy, d);
      if (isWall(nx, ny)) return d;
    }
    // yoksa duvara komşu en yakın boş hücreye git (BFS)
    const N = cols * rows, prev = new Int32Array(N).fill(-1), seen = new Uint8Array(N);
    const start = idx(hx, hy), q = [start]; seen[start] = 1;
    for (let qi = 0; qi < q.length && qi < 6000; qi++) {
      const c = q[qi], cx = c % cols, cy = (c / cols) | 0;
      for (const d of DLIST) {
        const [nx, ny] = nb(cx, cy, d);
        if (!inside(nx, ny)) continue;
        const ni = idx(nx, ny);
        if (seen[ni] || !open(nx, ny) || onSnake(nx, ny, true)) continue;
        seen[ni] = 1; prev[ni] = c; q.push(ni);
        if (DLIST.some((e) => { const [ax, ay] = nb(nx, ny, e); return isWall(ax, ay); })) {
          let k = ni; while (prev[k] !== start) k = prev[k];
          const to = [k % cols, (k / cols) | 0];
          return DLIST.find((e) => same(nb(hx, hy, e), to));
        }
      }
    }
    return null;
  };
  const placeFood = () => {
    const [y0, y1] = view(), out = [];
    for (let y = y0 + 1; y <= y1 - 1; y++) for (let x = 1; x < cols - 1; x++) if (open(x, y) && open(x + 1, y) && open(x - 1, y) && open(x, y + 1) && open(x, y - 1) && !onSnake(x, y) && !inBlock(x, y) && !soft[idx(x, y)]) out.push([x, y]);
    food = out.length ? out[Math.floor(Math.random() * out.length)] : null;
    noPath = 0;
  };
  const resetSnake = (len = 6) => {
    // görünen alanın altından yukarı, yatayda yeterli boş yer olan ilk satır
    const [y0, y1] = view();
    snake = [];
    for (let y = y1 - 2; y > y0 && !snake.length; y--) {
      for (let x = cols - 3; x >= len + 1; x--) {
        let ok = true;
        for (let k = -1; k < len; k++) if (!open(x + k - len + 1, y)) { ok = false; break; }
        if (ok) { for (let k = 0; k < len; k++) snake.push([x - len + 1 + k, y]); break; }
      }
    }
    if (!snake.length) {
      for (let y = y0; y <= y1 && !snake.length; y++) for (let x = 0; x < cols; x++) if (open(x, y)) { snake = [[x, y]]; break; }
    }
    dir = DIRS.left; queue = [];
    seekWall = false; autoMax = 24 + Math.floor(Math.random() * 7);
  };

  // ---- kendi kendine sürüş: yeme en kısa yol (BFS), yoksa en geniş boş alana ----
  const autoDir = () => {
    const cage = !!block && inBlock(snake[0][0], snake[0][1]); // yılan bloğun içinde kapana kısıldı
    if (!cage && foodBlocked()) { noPath = 0; const d = orbitDir(); if (d) return d; }
    if (seekWall && !cage) { const d = wallDir(); if (d) return d; }
    const [hx, hy] = snake[0];
    const N = cols * rows, prev = new Int32Array(N).fill(-1), seen = new Uint8Array(N);
    const blocked = (x, y) => !open(x, y) || onSnake(x, y, true) || (cage && !inBlock(x, y));
    const start = idx(hx, hy), q = [start]; seen[start] = 1;
    let found = -1;
    // baskın zamanı geldiyse yem kalkar, hedef soru satırındaki harfler olur
    const Qz = window.gsQuestion;
    if (!raid && !seekWall && !cage && performance.now() > raidAt) {
      const [y0, y1] = view();
      if (Qz && Qz.ready() && hy >= y0 - 2 && hy <= y1 + 2) { raid = true; raidSteps = 0; raidEaten = 0; food = null; Qz.begin(); }
      else raidAt = performance.now() + 4000;
    }
    let goals = null;
    if (raid) { goals = Qz ? raidGoals() : new Set(); if (!goals.size || ++raidSteps > 500 || cage) { endRaid(); goals = null; } }
    const goal = food;
    if (goals || goal) for (let qi = 0; qi < q.length && found < 0; qi++) {
      const c = q[qi], cx = c % cols, cy = (c / cols) | 0;
      for (const d of DLIST) {
        const [nx, ny] = nb(cx, cy, d);
        if (!inside(nx, ny)) continue;
        const ni = idx(nx, ny);
        if (seen[ni] || blocked(nx, ny)) continue;
        seen[ni] = 1; prev[ni] = c; q.push(ni);
        if (goals ? goals.has(ni) : (nx === goal[0] && ny === goal[1])) { found = ni; break; }
      }
    }
    if (found >= 0) {
      noPath = 0;
      let c = found;
      while (prev[c] !== start) c = prev[c];
      const to = [c % cols, (c / cols) | 0];
      return DLIST.find((d) => same(nb(hx, hy, d), to));
    }
    if (raid) { if (++noPath > 40) endRaid(); } // gövde yolu geçici kapatmış olabilir: dolaşıp yeniden dener, uzun sürerse baskın biter
    else if (++noPath > 30) { // ulaşılamayan yem: yenisini at; üst üste olursa yılan kapalı bir bölgede kalmıştır, görünen alanda yeniden doğar
      if (++lostFood > 3) { lostFood = 0; resetSnake(); }
      placeFood();
    }
    let bestD = null, bestN = -1;
    for (const d of DLIST) {
      const [nx, ny] = nb(hx, hy, d);
      if (blocked(nx, ny)) continue;
      const s2 = new Uint8Array(N), st = [idx(nx, ny)]; s2[st[0]] = 1; let n = 0;
      while (st.length && n < 200) {
        const c = st.pop(); n++;
        const cx = c % cols, cy = (c / cols) | 0;
        for (const e of DLIST) { const [ax, ay] = nb(cx, cy, e); if (inside(ax, ay) && !s2[idx(ax, ay)] && !blocked(ax, ay)) { s2[idx(ax, ay)] = 1; st.push(idx(ax, ay)); } }
      }
      if (n > bestN) { bestN = n; bestD = d; }
    }
    return bestD || dir;
  };

  // hizmet etiketi: yalnızca ilk bölümde (diğer bölümlerde okumayı bölmesin)
  const bite = (x, y, text) => {
    if (y < heroY0 || y > heroY1) return;
    const b = document.createElement('span');
    b.className = 'bite'; b.textContent = text;
    const w = document.documentElement.clientWidth;
    b.style.left = Math.min(w - 90, Math.max(90, x * CELL + CELL / 2)) + 'px';
    b.style.top = Math.max(window.scrollY + navH + 30, y * CELL - 4) + 'px';
    bites.appendChild(b);
    setTimeout(() => b.remove(), 1700);
  };

  // ölüm: çarpma noktasında ince bir kare halka açılır, gövde baştan kuyruğa
  // dörder küçük kareye bölünüp dağılarak söner
  const die = () => {
    if (!snake.length) { toAuto(); return; }
    const wasPlay = mode === 'play';
    if (raid) { raid = false; raidEaten = 0; if (window.gsQuestion) window.gsQuestion.end(); raidAt = performance.now() + 25000 + Math.random() * 15000; }
    mode = 'over';
    const now = performance.now();
    hit = nb(snake[0][0], snake[0][1], dir);
    burst = [];
    snake.forEach(([x, y], i) => {
      const c = dark[y] ? (wasPlay ? COL.dark.body : COL.dark.calm) : (wasPlay ? COL.light.body : COL.calm), h = CELL / 2;
      for (const [qx, qy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const ang = Math.atan2(qy - 0.5, qx - 0.5) + (Math.random() - 0.5) * 0.9;
        const sp = 10 + Math.random() * 22;
        burst.push({ x: x * CELL + qx * h, y: y * CELL + qy * h, vx: Math.cos(ang) * sp - dir[0] * 8, vy: Math.sin(ang) * sp - dir[1] * 8, d: i * 45, c });
      }
    });
    burstAt = now;
    if (wasPlay && score > best) { best = score; hiEl.textContent = best; try { localStorage.setItem('gs-snake-best', best); } catch (e) {} }
    const [hx, hy] = snake[0];
    if (wasPlay) SFX.die();
    if (wasPlay) bite(hx, hy, T(`Oyun bitti · Skor ${score}`, `Game over · Score ${score}`));
    setTimeout(() => toAuto(), Math.max(1500, snake.length * 45 + 850));
  };

  const step = () => {
    if (!snake.length) { resetSnake(); if (!snake.length) return; }
    if (mode === 'auto') dir = autoDir();
    else if (queue.length) dir = queue.shift();
    const head = nb(snake[0][0], snake[0][1], dir);
    const eat = food && head[0] === food[0] && head[1] === food[1];
    if (eat) lostFood = 0;
    const hitSelf = snake.slice(0, eat ? snake.length : -1).some((s) => s[0] === head[0] && s[1] === head[1]);
    const crossBlock = block && inBlock(head[0], head[1]) !== inBlock(snake[0][0], snake[0][1]);
    if (!open(head[0], head[1]) || hitSelf || crossBlock) {
      if (mode === 'play') { die(); return; }
      // otomatik sürüşte sıkışırsa o da yanar; ardından görünen alanda yeniden doğar
      die(); return;
    }
    snake.unshift(head); noLerp = false;
    // soru satırındaki harfler yem gibi yenir; her dört harfte bir kare uzar
    let grow = false;
    if (mode === 'auto' && window.gsQuestion) {
      // etki alanı başın çevresine genişler: büyük harf ve küçük harf aynı geçişte yenir
      const px = CELL * 0.5, py = CELL;
      const n = window.gsQuestion.eatRect(head[0] * CELL - px, head[1] * CELL - py, head[0] * CELL + CELL + px, head[1] * CELL + CELL + py);
      if (n) {
        if (!raid) { raid = true; raidSteps = 0; raidEaten = 0; food = null; }
        pops.push({ x: head[0], y: head[1], t: performance.now() });
        // ses düğmesi açıksa harf yerken hafif çıtırtı (en sık 90 ms'de bir); kapalıysa sessiz
        if (performance.now() - lastNib > 90) { lastNib = performance.now(); SFX.nibble(); }
        for (let k = 0; k < n; k++) if (++raidEaten % 4 === 0) grow = true;
        if (!window.gsQuestion.left()) endRaid();
      }
    }
    if (eat) {
      const f = FOODS[eaten++ % FOODS.length];
      bite(head[0], head[1], (mode === 'play' ? '+1 ' : '') + T(f[0], f[1]));
      if (mode === 'play') { score++; scEl.textContent = score; SFX.eat(); } else SFX.munch();
      lastTail = null;
      // kendi kendine dolaşırken uzar; belli bir uzunluğa gelince yanar ve küçük olarak yeniden doğar
      if (mode === 'auto' && snake.length >= autoMax) seekWall = true;
      // çok uzarsa deri değiştirir: kuyruk geride kabuk olarak solar, yılan kısalır, seviye artar
      if (mode === 'play' && snake.length >= maxLen()) {
        shed = snake.splice(6).map((c) => [c[0], c[1]]); shedAt = performance.now();
        level++; SFX.level();
        bite(head[0], head[1], T(`Deri değiştirdi · Seviye ${level}`, `Shed skin · Level ${level}`));
      }
      placeFood();
    } else if (grow) lastTail = null;
    else lastTail = snake.pop();
  };

  // yeme tıklanınca yok olur, hemen başka bir boş yere düşer (her sayfada)
  let pops = [];
  // reach: yemin çevresinde dokunulabilir ek pay (px). Fareyle tam kare; parmakla en az 48 px'lik alan
  const foodAt = (cx, cy, reach = 0) => {
    if (!food) return false;
    const px = cx + window.scrollX, py = cy + window.scrollY;
    const fx = food[0] * CELL + CELL / 2, fy = food[1] * CELL + CELL / 2, half = CELL / 2 + reach;
    return Math.abs(px - fx) <= half && Math.abs(py - fy) <= half;
  };
  const TOUCH_REACH = () => Math.max(0, 24 - CELL / 2) + 4;
  document.addEventListener('pointerdown', (e) => {
    const reach = e.pointerType === 'mouse' ? 0 : TOUCH_REACH();
    if (!foodAt(e.clientX, e.clientY, reach) || e.target.closest('a, button, input, textarea, select, label')) return;
    e.preventDefault();
    pops.push({ x: food[0], y: food[1], t: performance.now() }); SFX.pop();
    placeFood(); noPath = 0;
    document.documentElement.classList.remove('on-food');
  });
  // imleç (cursor.js) için: yem burada mı, seçim alanı yemi içine aldı mı
  // geliştirme: duvar haritasını görmek için (window.__gsDebug tanımlıysa)
  if (window.__gsDebug) window.__gsDebug.map = () => ({ solid, soft, cols, rows, CELL });
  window.gsSnake = {
    foodAt,
    // yılanın bir karesi bu dikdörtgene (sayfa koordinatı) değiyor mu
    hitsRect(x0, y0, x1, y1) {
      if (mode === 'over') return false;
      for (const [x, y] of snake) { const l = x * CELL, t = y * CELL; if (l < x1 && l + CELL > x0 && t < y1 && t + CELL > y0) return true; }
      return false;
    },
    // r: sayfa koordinatında dikdörtgen ya da null (blok kalktı)
    setBlock(r) {
      if (!r) { block = null; return; }
      // blok hücre çizgilerine oturur: içinde kalan kareler duvardır (basıldığı anda en az bir kare)
      const x0 = Math.floor(r.x0 / CELL + 0.01), y0 = Math.floor(r.y0 / CELL + 0.01);
      block = { x0, y0, x1: Math.max(x0, Math.ceil(r.x1 / CELL - 0.01) - 1), y1: Math.max(y0, Math.ceil(r.y1 / CELL - 0.01) - 1) };
    },
    catchIn(x0, y0, x1, y1) {
      if (!food) return false;
      const cx = food[0] * CELL + CELL / 2, cy = food[1] * CELL + CELL / 2;
      if (cx < x0 || cx > x1 || cy < y0 || cy > y1) return false;
      pops.push({ x: food[0], y: food[1], t: performance.now() }); SFX.pop();
      placeFood(); noPath = 0; return true;
    }
  };
  document.addEventListener('pointermove', (e) => {
    document.documentElement.classList.toggle('on-food', foodAt(e.clientX, e.clientY) && !e.target.closest('a, button, input, textarea, select'));
  }, { passive: true });

  const drawBase = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    clearView(ctx, basePrev); basePrev = viewRect();
    ctx.setTransform(dpr, 0, 0, dpr, 0, -bandY * dpr);
    const vy0 = Math.floor(window.scrollY / CELL) - 1, vy1 = vy0 + Math.ceil(window.innerHeight / CELL) + 2;
    if (food && food[1] >= vy0 && food[1] <= vy1) {
      const [fx, fy] = food, p = CELL * 0.2, q = CELL * 0.35;
      const dk = dark[fy];
      ctx.fillStyle = dk ? COL.dark.food : COL.food; ctx.fillRect(fx * CELL + p, fy * CELL + p, CELL - p * 2, CELL - p * 2);
      ctx.fillStyle = dk ? COL.dark.foodIn : COL.foodIn; ctx.fillRect(fx * CELL + q, fy * CELL + q, CELL - q * 2, CELL - q * 2);
    }
    // tıklanan yem: kare halka açılıp söner, küçük kareler dağılır
    if (pops.length) {
      const now2 = performance.now();
      pops = pops.filter((p) => now2 - p.t < 520);
      for (const p of pops) {
        const k = (now2 - p.t) / 520, e2 = 1 - Math.pow(1 - k, 3), cx = p.x * CELL + CELL / 2, cy = p.y * CELL + CELL / 2;
        ctx.globalAlpha = 1 - k; const pc = dark[p.y] ? COL.dark.food : COL.food; ctx.strokeStyle = pc; ctx.lineWidth = 1.5;
        const sz = CELL * (0.6 + e2 * 1.2); ctx.strokeRect(cx - sz / 2, cy - sz / 2, sz, sz);
        ctx.fillStyle = pc;
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = 5 * (1 - k * 0.6); ctx.fillRect(cx + dx * e2 * 18 - q / 2, cy + dy * e2 * 18 - q / 2, q, q); }
      }
      ctx.globalAlpha = 1;
    }
    // deri değiştirme kabuğu: ince çizgili kareler olarak solar
    if (shed.length) {
      const a = 1 - (performance.now() - shedAt) / 1400;
      if (a <= 0) shed = [];
      else {
        ctx.globalAlpha = a * 0.7; ctx.lineWidth = 1.2;
        for (const [x, y] of shed) { ctx.strokeStyle = (dark[y] ? COL.dark : COL.light).body; ctx.strokeRect(x * CELL + 3.5, y * CELL + 3.5, CELL - 7, CELL - 7); }
        ctx.globalAlpha = 1;
      }
    }
    if (mode === 'over') {
      const el = performance.now() - burstAt, h = CELL / 2;
      if (hit) {
        const k = Math.min(1, el / 650), e2 = 1 - Math.pow(1 - k, 3), sz = CELL * (1 + e2 * 1.6);
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = dark[hit[1]] ? COL.dark.food : COL.food; ctx.lineWidth = 1.5;
        ctx.strokeRect(hit[0] * CELL + CELL / 2 - sz / 2, hit[1] * CELL + CELL / 2 - sz / 2, sz, sz);
      }
      for (const b of burst) {
        const k = Math.max(0, Math.min(1, (el - b.d) / 750)), e2 = 1 - Math.pow(1 - k, 3), s2 = h * (1 - k * 0.6);
        ctx.globalAlpha = 1 - k; ctx.fillStyle = b.c;
        ctx.fillRect(b.x + b.vx * e2 + (h - s2) / 2, b.y + b.vy * e2 + (h - s2) / 2, s2, s2);
      }
      ctx.globalAlpha = 1;
      return;
    }
    // siyah bantlarda (hizmetler, söz, iletişim) açık renk kullanılır; yoksa yılan zeminde kaybolur
    const col = (y) => (dark[y] ? (mode === 'auto' ? COL.dark.calm : COL.dark.body) : (mode === 'auto' ? COL.calm : COL.light.body));
    const t = noLerp ? 1 : smooth;
    // gövde (baş hariç) tam hücre; kuyruk eski yerinden yenisine kayar; baş bir önceki hücreden ileri kayar
    for (let i = 1; i < snake.length; i++) {
      const [x, y] = snake[i];
      if (y < vy0 || y > vy1) continue;
      ctx.fillStyle = col(y); ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
    if (lastTail && snake.length > 1 && t < 1 && Math.abs(snake[snake.length - 1][0] - lastTail[0]) + Math.abs(snake[snake.length - 1][1] - lastTail[1]) === 1) {
      const [tx, ty] = snake[snake.length - 1];
      ctx.fillStyle = col(ty);
      ctx.fillRect((lastTail[0] + (tx - lastTail[0]) * t) * CELL, (lastTail[1] + (ty - lastTail[1]) * t) * CELL, CELL, CELL);
    }
    if (snake.length) {
      // baş: logodaki gibi iki kare göz, gidiş yönünde
      const [hx0, hy] = snake[0], prevH = snake[1] || snake[0];
      // kenardan sarınca kaydırma yok (ekranın öbür ucuna atlar)
      const th = Math.abs(hx0 - prevH[0]) + Math.abs(hy - prevH[1]) > 1 ? 1 : t;
      const fx2 = prevH[0] + (hx0 - prevH[0]) * th, fy2 = prevH[1] + (hy - prevH[1]) * th;
      ctx.fillStyle = col(hy); ctx.fillRect(fx2 * CELL, fy2 * CELL, CELL, CELL);
      const e = Math.max(3, Math.round(CELL * 0.2)), m = Math.max(2, Math.round(CELL * 0.19)), px = fx2 * CELL, py = fy2 * CELL;
      const E = dir === DIRS.right ? [[px + CELL - m - e, py + m], [px + CELL - m - e, py + CELL - m - e]]
        : dir === DIRS.left ? [[px + m, py + m], [px + m, py + CELL - m - e]]
        : dir === DIRS.up ? [[px + m, py + m], [px + CELL - m - e, py + m]]
        : [[px + m, py + CELL - m - e], [px + CELL - m - e, py + CELL - m - e]];
      ctx.fillStyle = (dark[hy] ? COL.dark : COL.light).eye; E.forEach(([x, y]) => ctx.fillRect(x, y, e, e));
    }
  };

  // şerit görünen alanı (kenar payıyla) artık kapsamıyorsa ekranın çevresine yeniden yerleşir ve temizlenir
  function placeBand(force) {
    if (!bandH) return;
    const vy = window.scrollY, vh = window.innerHeight;
    if (!force && vy - 64 >= bandY && vy + vh + 64 <= bandY + bandH) return;
    const ny = Math.max(0, Math.min(pageH - bandH, Math.round(vy - (bandH - vh) / 2)));
    if (!force && ny === bandY) return;
    bandY = ny;
    cv.style.transform = topCv.style.transform = `translate3d(0,${bandY}px,0)`;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, topCv.width, topCv.height);
    basePrev = topPrev = null;
  }
  const draw = () => { placeBand(false); drawBase(); drawTop(); };

  const loop = (now) => {
    raf = 0;
    if (document.hidden) return;
    let tick;
    if (mode === 'play') {
      // oyuncu kontrolü aldığında ilk 3 saniye yavaş başlar, sonra skorla hızlanır
      const warm = Math.max(0, 1 - (now - playSince) / 3000);
      tick = Math.max(55, 115 - score * 2.2 - (level - 1) * 6) + warm * 55;
      // yön tuşu basılı tutulursa (o yöne gidiyorsa) hızlanır; bırakınca yumuşakça normale döner
      const want = (held && held === dir) ? 1 : 0;
      boost += (want - boost) * (want ? 0.12 : 0.08);
      tick = tick * (1 - boost * 0.55);
    } else {
      // takip: yem ekranın dışında kalırsa yenisini görünen alana at
      const [y0, y1] = view();
      if (mode === 'auto' && !raid && (!food || food[1] < y0 || food[1] > y1)) placeFood();
      // yılan ekranın dışındaysa ölmeden, sayfanın içinden yol bularak hızlanıp yetişir
      const hy = snake.length ? snake[0][1] : y0;
      const far = hy < y0 ? y0 - hy : hy > y1 ? hy - y1 : 0;
      // yılan uzun süre ekrana yetişemiyorsa (duvarla ayrılmış bir bölgede kalmış olabilir) görünen alanda yeniden doğar
      if (far > 2 && mode === 'auto' && !raid) { if (!farSince) farSince = now; else if (now - farSince > 4500) { resetSnake(); placeFood(); farSince = 0; } }
      else farSince = 0;
      const base = CELL < 20 ? 62 : 95;
      const target = far > 2 ? Math.max(CELL < 20 ? 24 : 34, base * 0.74 - far * 0.8) : base;
      tick = tickNow += (target - tickNow) * 0.08; // hız yumuşak değişir
    }
    acc += Math.min(now - last, 250); last = now;
    if (!(reduce && mode === 'auto')) { let n = 0; while (acc >= tick && n++ < 12) { acc -= tick; if (mode !== 'over') step(); } if (n >= 12) acc = 0; }
    else acc = 0;
    smooth = (reduce || mode === 'over') ? 1 : Math.min(1, acc / tick);
    draw();
    raf = requestAnimationFrame(loop);
  };
  // açılış ekranı sürerken yılan çizilmez: arkadaki tam ekran çizim, açılış logosunun akıcılığını bozuyordu
  const run = () => { if (!raf && !document.hidden && !document.documentElement.classList.contains('intro-on')) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  // ---- ziyaretçi kontrolü: yalnızca ilk bölümdeyken ----
  const heroInView = () => hero.getBoundingClientRect().bottom > window.innerHeight * 0.6;
  const toPlay = () => {
    if (mode === 'play' || !heroInView()) return;
    SFX.start();
    mode = 'play'; score = 0; level = 1; scEl.textContent = 0; playSince = performance.now();
    hero.classList.add('playing'); scoreBox.hidden = false;
    if (window.matchMedia('(hover: none)').matches) { pad.hidden = false; hero.style.touchAction = 'none'; }
    measure();
    // yılan ilk bölümün dışındaysa ya da bölüm sınırındaysa orada yeniden başlat
    if (snake.some(([x, y]) => !open(x, y))) resetSnake(4); else snake = snake.slice(0, 4);
    placeFood(); run();
  };
  const toAuto = () => {
    mode = 'auto'; hero.classList.remove('playing'); scoreBox.hidden = true;
    pad.hidden = true; hero.style.touchAction = '';
    measure(); resetSnake(); placeFood(); run();
  };
  const turn = (d) => {
    const ref = queue.length ? queue[queue.length - 1] : dir;
    if ((d[0] === -ref[0] && d[1] === -ref[1]) || d === ref) return;
    if (queue.length < 3) queue.push(d);
  };
  // basılı tutma hızlandırması: yalnızca fiziksel klavyeli bilgisayarda
  const fineDesk = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let held = null, heldKey = null, boost = 0;
  document.addEventListener('keyup', (e) => { if (e.key === heldKey || (heldKey && e.key.toLowerCase() === heldKey.toLowerCase())) { held = null; heldKey = null; } });
  window.addEventListener('blur', () => { held = null; heldKey = null; });
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.querySelector('.inspect:not([hidden])') || document.querySelector('.lightbox[open]')) return;
    if (e.key === 'Escape' && mode === 'play') { toAuto(); return; }
    const k = KEYS[e.key];
    if (!k) return;
    // harf tuşları yalnızca oyun sırasında; ok tuşları oyunu yalnızca ilk bölümde başlatır,
    // diğer bölümlerde sayfayı normal kaydırır
    if (mode !== 'play' && (!e.key.startsWith('Arrow') || !heroInView())) return;
    e.preventDefault();
    if (mode === 'over') return;
    toPlay(); turn(DIRS[k]);
    // tuş basılı kalırsa (tekrar olayı geldiyse) o yönde hızlan
    if (fineDesk && e.repeat) { held = DIRS[k]; heldKey = e.key; }
    else if (!e.repeat) { held = null; heldKey = e.key; }
  });
  // telefonda sayfa dar: oyun ayrı, boş bir tam ekran pencerede açılır (minigame.js)
  const smallScreen = () => window.matchMedia('(max-width: 720px), (hover: none) and (pointer: coarse)').matches;
  hero.querySelector('.play-btn').addEventListener('click', () => {
    if (smallScreen() && window.gsMiniGame) { window.gsMiniGame.open(); return; }
    toPlay();
  });
  pad.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (mode !== 'play') toPlay(); turn(DIRS[b.dataset.dir]); }));
  let sw = null;
  hero.addEventListener('pointerdown', (e) => { if (mode === 'play') sw = { x: e.clientX, y: e.clientY }; });
  hero.addEventListener('pointerup', (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : (dy > 0 ? DIRS.down : DIRS.up));
  });

  // kaydırma: oyundan çıkınca oyun biter; durunca duvarlar yeniden ölçülür
  // Ölçüm ağır bir iş: parmak ekrandayken (kaydırma duraklasa da) yapılmaz, parmak kalkınca boş bir anda yapılır.
  // (Eskiden parmak basılıyken kaydırma 220 ms durunca ölçülüyor, yılan o an takılıyordu.)
  let st = 0, touching = false;
  const measureSoon = () => { clearTimeout(st); if (touching) return; st = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(measure, { timeout: 700 }) : measure()), 220); };
  addEventListener('touchstart', () => { touching = true; clearTimeout(st); }, { passive: true, capture: true });
  const lift = (e) => { if (!e.touches || !e.touches.length) { touching = false; measureSoon(); } };
  addEventListener('touchend', lift, { passive: true, capture: true });
  addEventListener('touchcancel', lift, { passive: true, capture: true });
  window.addEventListener('scroll', () => {
    if (mode === 'play' && !heroInView()) toAuto();
    measureSoon();
  }, { passive: true });
  document.addEventListener('visibilitychange', run);
  let rt = 0; const soon = () => { clearTimeout(rt); rt = setTimeout(measure, 150); };
  new ResizeObserver(soon).observe(document.body);
  window.addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', measure);
  // giriş ve yazı animasyonları bitince duvarları yeniden ölç
  // açılıştan sonra yazı girişleri bitince başlar (ölçüm ağır bir iş; girişleri takıltmasın)
  const afterIntro = () => setTimeout(() => { measure(); resetSnake(); placeFood(); run(); setTimeout(measure, 1100); }, 550);
  if (window.__introDone) afterIntro(); else window.addEventListener('intro-done', afterIntro, { once: true });
  // sayfada sınıf ya da öğe değişirse (beliren yazılar, açılan klasörler) duvarlar yeniden ölçülür; değişiklik yoksa ölçülmez
  let dirty = false;
  // (kaydırmayla beliren yazıların stil değişimi de sayılır; imleç katmanı sayılmaz)
  new MutationObserver((ms) => { if (ms.some((m) => !(m.target.closest && m.target.closest('canvas, .q, .intro, .caret, .cur')))) dirty = true; })
    .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'style'] });
  setInterval(() => { if (dirty && !touching && !document.hidden && !document.documentElement.classList.contains('intro-on')) { dirty = false; measure(); } }, 2000);
  measure(); run();
}
