// Sade, dijital ayrıntılar: menüde harf kayması, bölüm numaraları, kaydırdıkça beliren söz.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1) Menü: üstüne gelince harfler sırayla yukarı kayar, aynısı alttan gelir
  const roll = (a) => {
    const t = a.textContent.trim();
    if (!t || a.dataset.rolled === t) return;
    a.dataset.rolled = t; a.setAttribute('aria-label', t);
    const row = (cls) => `<span class="rl ${cls}" aria-hidden="true">${[...t].map((c, i) => `<i style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</span>`;
    a.innerHTML = `<span class="roll">${row('r1')}${row('r2')}</span>`;
  };
  const rollAll = () => document.querySelectorAll('.nav-links a, .nav-cta').forEach((a) => { a.dataset.rolled = ''; roll(a); });

  // 2) Bölüm numaraları: "01 / 04" küçük başlıkların önünde
  // giriş hariç sayfadaki bölümler: 01 / 05 … 05 / 05
  const secs = ['#isler', '#hizmetler', '#hakkimda', '#surec', '#iletisim'].map((s) => document.querySelector(s)).filter(Boolean);
  secs.forEach((s, i) => {
    const k = s.querySelector('.kicker'); if (!k || k.querySelector('.sec-n')) return;
    const n = document.createElement('span'); n.className = 'sec-n'; n.setAttribute('aria-hidden', 'true');
    n.textContent = `${String(i + 1).padStart(2, '0')} / ${String(secs.length).padStart(2, '0')}`;
    k.prepend(n);
  });

  // 3) Söz: kaydırdıkça kelime kelime belirir
  const q = document.querySelector('.about .quote p');
  let words = [];
  const split = () => {
    if (!q) return;
    const t = q.textContent;
    q.setAttribute('aria-label', t);
    q.innerHTML = t.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="qw" aria-hidden="true">${w}</span>`)).join('');
    words = [...q.querySelectorAll('.qw')]; paint();
  };
  const paint = () => {
    if (!q || !words.length) return;
    if (reduce) { words.forEach((w) => w.style.opacity = 1); return; }
    const r = q.getBoundingClientRect(), vh = innerHeight;
    // söz ekranın altından %85'e girince başlar, %35'e gelince tamamlanır
    const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.5)));
    const lit = p * words.length;
    words.forEach((w, i) => { w.style.opacity = (0.16 + 0.84 * Math.min(1, Math.max(0, lit - i))).toFixed(3); });
  };
  let tk = 0;
  addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(() => { tk = 0; paint(); }); }, { passive: true });
  addEventListener('resize', paint);

  rollAll(); split();
  // dil değişince metinler yenilenir: yeniden kur
  new MutationObserver(() => { rollAll(); split(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();

// Seçili işler: üstüne gelince sütun açılır; telefonda dokununca. Açık sütunun görselleri sırayla değişir.
(() => {
  const acc = document.querySelector('.acc'); if (!acc) return;
  const cols = [...acc.querySelectorAll('.acc-col')];
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const open = (c) => {
    if (c.classList.contains('open')) return;
    cols.forEach((x) => { x.classList.toggle('open', x === c); x.querySelector('.acc-head').setAttribute('aria-expanded', String(x === c)); });
  };
  // fare bölümden çıkınca hepsi kapanır, sütunlar eşit genişliğe döner
  const closeAll = () => cols.forEach((x) => { x.classList.remove('open'); x.querySelector('.acc-head').setAttribute('aria-expanded', 'false'); });
  if (fine) acc.addEventListener('mouseleave', closeAll);
  cols.forEach((c) => {
    if (fine) c.addEventListener('mouseenter', () => open(c));
    c.querySelector('.acc-head').addEventListener('click', () => (c.classList.contains('open') && !fine ? closeAll() : open(c)));
    c.addEventListener('focusin', () => open(c));
  });
  // görseller: açık ve ekranda görünen sütunda 3,2 sn'de bir
  let vis = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(acc);
  setInterval(() => {
    if (!vis || document.hidden) return;
    const c = acc.querySelector('.acc-col.open'); if (!c) return;
    const ims = [...c.querySelectorAll('.acc-media img')]; if (ims.length < 2) return;
    const i = ims.findIndex((m) => m.classList.contains('on'));
    ims[i].classList.remove('on'); ims[(i + 1) % ims.length].classList.add('on');
    ims.forEach((m) => { if (m.loading === 'lazy') m.loading = 'eager'; });
  }, 3200);
})();

// Söz bandı: kaydırdıkça kelime kelime belirir; ortadaki kısım gri kalır
(() => {
  const sec = document.querySelector('.statement'); if (!sec) return;
  const el = sec.querySelector('.st-text');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TXT = {
    tr: [['TASARIM', 0], ['SÜS', 1], ['DEĞİL,', 1], ['MARKANIN', 0], ['SESİDİR.', 0]],
    en: [['DESIGN', 0], ['IS', 1], ['NOT', 1], ['DECORATION.', 1], ["IT'S", 0], ['THE', 0], ["BRAND'S", 0], ['VOICE.', 0]]
  };
  let ws = [];
  const build = () => {
    const l = document.documentElement.lang === 'en' ? 'en' : 'tr';
    sec.setAttribute('aria-label', TXT[l].map((w) => w[0]).join(' '));
    el.innerHTML = TXT[l].map(([w, g]) => `<span class="sw${g ? ' g' : ''}">${w}</span>`).join(' ');
    ws = [...el.querySelectorAll('.sw')]; paint();
  };
  const paint = () => {
    if (reduce) { ws.forEach((w) => w.classList.add('on')); return; }
    const r = sec.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height * 0.75)));
    const lit = p * ws.length;
    ws.forEach((w, i) => w.style.setProperty('--k', Math.min(1, Math.max(0, lit - i)).toFixed(3)));
  };
  let tk = 0;
  addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(() => { tk = 0; paint(); }); }, { passive: true });
  addEventListener('resize', paint);
  build();
  new MutationObserver(build).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();

// Hakkımda portresi: fotoğraf binlerce noktadan kurulur; fare yaklaşınca noktalar dağılır, sonra yerine döner
(() => {
  const fig = document.querySelector('.portrait'); if (!fig) return;
  const cv = fig.querySelector('.pt-cv'), src = fig.querySelector('.pt-src'), ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let DOT = 1.7, P = [], W = 0, H = 0, dpr = 1, raf = 0, mx = -9999, my = -9999, vis = false, settled = 0;
  const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#111';
  const build = () => {
    const r = fig.getBoundingClientRect(); if (!r.width || !src.naturalWidth) return;
    dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    // Floyd–Steinberg titreştirme (dithering): her ızgara hücresi için nokta var/yok; yüz hatları net çıkar
    const sw = src.naturalWidth, sh = src.naturalHeight;
    const sc = Math.min(W / sw, H / sh), dw = sw * sc, dh = sh * sc, ox = (W - dw) / 2, oy = (H - dh) / 2;
    const G = W < 420 ? 1.7 : 1.9; // ekranda hücre aralığı (px): sık ızgara = net yüz
    const cols = Math.round(dw / G), rows = Math.round(dh / G);
    const oc = document.createElement('canvas'); oc.width = cols; oc.height = rows;
    const o = oc.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(src, 0, 0, cols, rows);
    const d = o.getImageData(0, 0, cols, rows).data, v = new Float32Array(cols * rows);
    for (let i = 0; i < v.length; i++) {
      const y = Math.floor(i / cols) / rows, x = (i % cols) / cols;
      // yumuşak maske: kenarlara doğru noktalar seyrelir; köşeler yuvarlak, alt kenar daha uzun söner
      const sm = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
      const fade = sm(x / 0.34) * sm((1 - x) / 0.16) * sm(y / 0.08) * sm((1 - y) / 0.34) * (0.35 + 0.65 * sm((x + (1 - y)) / 0.9));
      v[i] = 1 - (1 - d[i * 4] / 255) * fade; // 0 = siyah, 1 = beyaz
    }
    P = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, old = v[i], nw = old < 0.5 ? 0 : 1, e = old - nw;
      if (x + 1 < cols) v[i + 1] += e * 7 / 16;
      if (y + 1 < rows) { if (x > 0) v[i + cols - 1] += e * 3 / 16; v[i + cols] += e * 5 / 16; if (x + 1 < cols) v[i + cols + 1] += e / 16; }
      if (!nw) { const hx = ox + x * G + G / 2, hy = oy + y * G + G / 2; P.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0 }); }
    }
    DOT = G * 0.78;
    settled = 0; draw();
  };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = ink();
    const h = DOT / 2;
    for (const p of P) ctx.fillRect(p.x - h, p.y - h, DOT, DOT); // kare noktalar: logodaki piksel dili
  };
  const R = 70;
  const tick = () => {
    raf = 0; let moving = false;
    for (const p of P) {
      const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 2.6; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      p.vx += (p.hx - p.x) * 0.045; p.vy += (p.hy - p.y) * 0.045;
      p.vx *= 0.84; p.vy *= 0.84; p.x += p.vx; p.y += p.vy;
      if (!moving && (Math.abs(p.vx) > 0.02 || Math.abs(p.vy) > 0.02 || Math.abs(p.x - p.hx) > 0.2)) moving = true;
    }
    draw();
    if (moving && vis) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf && !reduce) raf = requestAnimationFrame(tick); };
  fig.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; kick(); });
  fig.addEventListener('pointerleave', () => { mx = my = -9999; kick(); });
  // açılışta noktalar dağınık gelip yüzü kurar
  const scatterIn = () => { if (reduce) return; for (const p of P) { const a = Math.random() * 6.28, s = 40 + Math.random() * 160; p.x = p.hx + Math.cos(a) * s; p.y = p.hy + Math.sin(a) * s; } kick(); };
  let shown = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !shown && P.length) { shown = true; scatterIn(); } else if (vis) kick(); }, { threshold: 0.25 }).observe(fig);
  else vis = true;
  const start = () => { build(); if (vis && !shown) { shown = true; scatterIn(); } };
  if (src.complete && src.naturalWidth) start(); else src.addEventListener('load', start);
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 150); });
})();
