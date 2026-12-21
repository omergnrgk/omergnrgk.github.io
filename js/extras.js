// Sade, dijital ayrıntılar: menüde harf kayması, bölüm numaraları, kaydırdıkça beliren söz.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1) Menü: üstüne gelince harfler sırayla yukarı kayar, aynısı alttan gelir
  const roll = (a) => {
    const r1 = a.querySelector('.roll .r1'), t = (r1 ? r1.textContent.replace(/\u00a0/g, ' ') : a.textContent).trim();
    if (!t || a.dataset.rolled === t) return;
    a.dataset.rolled = t; a.setAttribute('aria-label', t);
    const row = (cls) => `<span class="rl ${cls}" aria-hidden="true">${[...t].map((c, i) => `<i style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</span>`;
    a.innerHTML = `<span class="roll">${row('r1')}${row('r2')}</span>`;
  };
  const rollAll = () => document.querySelectorAll('.nav-links a, .nav-cta, .socials a').forEach((a) => { a.dataset.rolled = ''; roll(a); });

  // 2) Bölüm numaraları: 01, 02, 03… bölümün sırası (mobil gezgindeki numaralarla aynı)
  const SECS = ['#isler', '#hizmetler', '#hakkimda', '#surec', '#iletisim'].map((s) => document.querySelector(s)).filter(Boolean);
  const two = (v) => String(v).padStart(2, '0');
  SECS.forEach((s, i) => {
    const k = s.querySelector('.kicker'); if (!k) return;
    let n = k.querySelector('.sec-n');
    if (!n) { n = document.createElement('span'); n.className = 'sec-n'; n.setAttribute('aria-hidden', 'true'); k.prepend(n); }
    n.textContent = two(i + 1);
  });

  // 3) Söz: kaydırdıkça kelime kelime belirir
  const q = document.querySelector('.about .quote p');
  let words = [];
  const split = () => {
    if (!q) return;
    const t = q.textContent;
    q.setAttribute('aria-label', t);
    q.innerHTML = t.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="qw" aria-hidden="true">${w}</span>`)).join('');
    words = [...q.querySelectorAll('.qw')]; remeasure();
  };
  // Kaydırırken her karede sayfa ölçülmez (eskiden her karede ölçüp tüm kelimelere yazıyordu: telefonda parmak
  // ekrandayken yılan dahil her şey takılıyordu). Sözün sayfadaki yeri yalnızca düzen değişince ölçülür; kelimelere
  // yalnızca değeri değişince yazılır; söz ekrandan uzaktayken hiçbir şey yapılmaz.
  let absTop = 0, lastP = -1;
  const remeasure = () => { if (q) { absTop = q.getBoundingClientRect().top + scrollY; lastP = -1; paint(); } };
  const paint = () => {
    if (!q || !words.length) return;
    if (reduce) { words.forEach((w) => w.style.opacity = 1); return; }
    const top = absTop - scrollY, vh = innerHeight;
    // söz ekranın altından %85'e girince başlar, %35'e gelince tamamlanır
    const p = Math.min(1, Math.max(0, (vh * 0.85 - top) / (vh * 0.5)));
    if (p === lastP) return;
    lastP = p;
    const lit = p * words.length;
    words.forEach((w, i) => {
      const v = (0.16 + 0.84 * Math.min(1, Math.max(0, lit - i))).toFixed(3);
      if (w._o !== v) { w._o = v; w.style.opacity = v; }
    });
  };
  let tk = 0;
  addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(() => { tk = 0; paint(); }); }, { passive: true });
  let rm = 0; const soon = () => { cancelAnimationFrame(rm); rm = requestAnimationFrame(remeasure); };
  addEventListener('resize', soon);
  if ('ResizeObserver' in window) new ResizeObserver(soon).observe(document.body);
  addEventListener('load', soon);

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
  // fare kenardan bir piksel taşınca hemen kapanmaz (alt/üst çizgide gidip gelince sütunlar titremesin)
  let shut = 0;
  if (fine) {
    acc.addEventListener('mouseleave', () => { clearTimeout(shut); shut = setTimeout(closeAll, 380); });
    acc.addEventListener('mouseenter', () => clearTimeout(shut));
  }
  cols.forEach((c) => {
    if (fine) c.addEventListener('mouseenter', () => { clearTimeout(shut); open(c); });
    c.querySelector('.acc-head').addEventListener('click', () => (c.classList.contains('open') && !fine ? closeAll() : open(c)));
    c.addEventListener('focusin', () => open(c));
    // telefonda: açık klasörün numarasına ya da adına dokununca klasör kapanır
    const top = c.querySelector('.acc-top');
    if (!fine && top) top.addEventListener('click', () => { if (!c.classList.contains('open')) return; closeAll(); if (document.activeElement && c.contains(document.activeElement)) document.activeElement.blur(); });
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
    ws = [...el.querySelectorAll('.sw')]; remeasure();
  };
  // (söz bölümündeki gibi: kaydırırken ölçüm yok, yalnızca değişen değer yazılır)
  let absTop = 0, hgt = 1, lastP = -1;
  const paint = () => {
    if (reduce) { ws.forEach((w) => w.classList.add('on')); return; }
    const top = absTop - scrollY, vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.8 - top) / (hgt * 0.75)));
    if (p === lastP) return;
    lastP = p;
    const lit = p * ws.length;
    ws.forEach((w, i) => {
      const v = Math.min(1, Math.max(0, lit - i)).toFixed(3);
      if (w._k !== v) { w._k = v; w.style.setProperty('--k', v); }
    });
  };
  const remeasure = () => { const r = sec.getBoundingClientRect(); absTop = r.top + scrollY; hgt = r.height || 1; lastP = -1; paint(); };
  let tk = 0;
  addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(() => { tk = 0; paint(); }); }, { passive: true });
  let rm = 0; const soon = () => { cancelAnimationFrame(rm); rm = requestAnimationFrame(remeasure); };
  addEventListener('resize', soon);
  if ('ResizeObserver' in window) new ResizeObserver(soon).observe(document.body);
  addEventListener('load', soon);
  build();
  new MutationObserver(build).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
