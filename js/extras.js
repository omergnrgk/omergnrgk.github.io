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

  // 2) Bölüm numaraları: "01 / 04" — ilk sayı bölümün sırası, ikincisi bölümdeki klasör/öğe sayısı (kendiliğinden sayılır).
  // Öğesi olmayan bölümde yalnızca sıra numarası görünür. Klasör eklenip çıkarılınca sayı güncellenir.
  const SECS = [['#isler', '.acc-col'], ['#hizmetler', '.svc'], ['#hakkimda', null], ['#surec', '.step'], ['#iletisim', null]]
    .map(([s, item]) => [document.querySelector(s), item]).filter(([s]) => s);
  const two = (v) => String(v).padStart(2, '0');
  const number = () => SECS.forEach(([s, item], i) => {
    const k = s.querySelector('.kicker'); if (!k) return;
    let n = k.querySelector('.sec-n');
    if (!n) { n = document.createElement('span'); n.className = 'sec-n'; n.setAttribute('aria-hidden', 'true'); k.prepend(n); }
    const box = item && (s.id === 'hakkimda' ? null : s);
    const count = box ? box.querySelectorAll(item).length : 0;
    const t = count ? `${two(i + 1)} / ${two(count)}` : two(i + 1);
    if (n.textContent !== t) n.textContent = t;
  });
  number();
  SECS.forEach(([s, item]) => { if (item) new MutationObserver(number).observe(s, { childList: true, subtree: true }); });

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
  // dar ekranda klasörler alt alta: açılıp kapanırken yükseklik yumuşakça değişir (masaüstündeki genişlik geçişi gibi)
  const stacked = matchMedia('(max-width: 900px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const animate = (change) => {
    if (!stacked.matches || calm.matches) { change(); return; }
    const before = cols.map((x) => x.getBoundingClientRect().height);
    const y0 = acc.getBoundingClientRect().top;
    change();
    const after = cols.map((x) => x.getBoundingClientRect().height);
    cols.forEach((x, i) => {
      if (Math.abs(before[i] - after[i]) < 1) return;
      x.style.transition = 'none'; x.style.height = before[i] + 'px'; x.style.overflow = 'hidden';
    });
    // klasör başlığı ekranda yerinde kalsın (üstteki klasör kapanınca sayfa zıplamasın)
    const dy = acc.getBoundingClientRect().top - y0; if (Math.abs(dy) > 1) window.scrollBy(0, dy);
    acc.offsetHeight; // geçişin başlangıç değeri uygulansın
    cols.forEach((x, i) => {
      if (!x.style.height) return;
      x.style.transition = 'height .6s cubic-bezier(.65,0,.25,1)'; x.style.height = after[i] + 'px';
      const done = (e) => { if (e && e.propertyName !== 'height') return; x.style.height = ''; x.style.transition = ''; x.style.overflow = ''; x.removeEventListener('transitionend', done); };
      x.addEventListener('transitionend', done); setTimeout(done, 700);
    });
  };
  const open = (c) => {
    if (c.classList.contains('open')) return;
    animate(() => cols.forEach((x) => { x.classList.toggle('open', x === c); x.querySelector('.acc-head').setAttribute('aria-expanded', String(x === c)); }));
  };
  // fare bölümden çıkınca hepsi kapanır, sütunlar eşit genişliğe döner
  const closeAll = () => animate(() => cols.forEach((x) => { x.classList.remove('open'); x.querySelector('.acc-head').setAttribute('aria-expanded', 'false'); }));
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
