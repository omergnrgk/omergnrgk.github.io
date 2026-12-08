/* Warp Weft: karakter görüntüleyici. Karakter seçilir; sürükleyerek, oklarla ya da küçük görünüşlerle çevrilir. */
(() => {
  // mod görsellerinde kamera yalnızca görsel ekrandayken gezinir
  const cams = document.querySelectorAll('.cam');
  if (cams.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('run', e.isIntersecting)), { threshold: 0.25 });
    cams.forEach((c) => io.observe(c));
  }
})();
(() => {
  const box = document.querySelector('.ww-ch');
  if (!box) return;
  const CH = ['nighwoo', 'alex', 'texnor', 'exo', 'jonas'];
  const NAME = { alex: 'Alex', exo: 'Exo', jonas: 'Jonas', nighwoo: 'Nighwoo', texnor: 'Texnor' };
  // dosya adlarındaki sağ / sol ters: 'Sağ' etiketi sol dosyasını gösterir
  const V = ['on', 'sol', 'arka', 'sag'];
  const LABEL = { tr: ['Ön', 'Sağ', 'Arka', 'Sol'], en: ['Front', 'Right', 'Back', 'Left'] };
  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'tr');
  const src = (c, v) => `img/ww/ch-${c}-${V[v]}.webp`;

  const stage = box.querySelector('.ch-stage');
  const cur = stage.querySelector('.ch-view:not(.ch-next)');
  const nxt = stage.querySelector('.ch-next');
  const side = stage.querySelector('.ch-side');
  
  const strip = [];
  const sel = box.querySelector('.ch-sel'), selImg = sel.querySelector('img');
  const tabs = [...box.querySelectorAll('.ch-tab')], hots = [...box.querySelectorAll('.ch-hot')];
  const nameEl = box.querySelector('.ch-nm'), numEl = box.querySelector('.ch-num');
  let c = 'nighwoo', v = 0, busy = 0;

  // karakterin dört görünüşünü önceden yükle: çevirirken boşluk olmasın
  const pre = (ch) => V.forEach((_, i) => { const im = new Image(); im.src = src(ch, i); });

  const label = () => {
    side.textContent = LABEL[lang()][v];
    cur.alt = `${NAME[c]}, ${LABEL[lang()][v].toLowerCase()}`;
    stage.setAttribute('aria-label', cur.alt);
    strip.forEach((b, i) => b.setAttribute('aria-pressed', String(i === v)));
  };
  // yumuşak geçiş: yeni görünüş üstte belirir, sonra alttakinin yerine geçer
  const show = (ch, view) => {
    const s = src(ch, view);
    c = ch; v = view; label();
    if (cur.getAttribute('src') === s) return;
    const id = ++busy;
    nxt.onload = () => {
      if (id !== busy) return;
      nxt.classList.add('on');
      setTimeout(() => { if (id !== busy) return; cur.src = s; nxt.classList.remove('on'); }, 400);
    };
    nxt.src = s;
  };
  const turn = (d) => show(c, (v + d + 4) % 4);

  // seçim ekranı: eskisi söner, yenisi yüklenince belirir
  const swapImg = (im, url) => {
    if (im.getAttribute('src') === url) return;
    if (!im.complete || !im.getAttribute('src')) { im.src = url; return; }
    im.classList.add('fading');
    setTimeout(() => { im.onload = () => { im.onload = null; requestAnimationFrame(() => im.classList.remove('fading')); }; im.src = url; if (im.complete) im.onload(); }, 260);
  };
  const pick = (ch) => {
    const i = CH.indexOf(ch);
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.c === ch)));
    hots.forEach((h) => h.setAttribute('aria-pressed', String(h.dataset.c === ch)));
    nameEl.textContent = NAME[ch]; numEl.textContent = `${i + 1} / 5`;
    strip.forEach((b, k) => { b.querySelector('img').src = src(ch, k); });
    swapImg(selImg, `img/ww/ch-${ch}-secim.webp`);
    selImg.alt = lang() === 'en' ? `${NAME[ch]} character select screen` : `${NAME[ch]} karakter seçim ekranı`;
    pre(ch);
    show(ch, 0);
  };
  // karakter seçilince düğmeler, sahne ve oklar birlikte ekranda kalsın
  const fit = () => {
    const r = box.getBoundingClientRect(), top = 84;
    if (r.top < top - 2 || r.bottom > innerHeight + 2) window.scrollBy({ top: r.top - top, behavior: 'smooth' });
  };

  tabs.forEach((t) => t.addEventListener('click', () => { pick(t.dataset.c); fit(); }));
  hots.forEach((h) => h.addEventListener('click', () => pick(h.dataset.c)));
  // seçim ekranında yatay kaydırma: önceki / sonraki karakter (telefonda)
  let sx = null, sy = null;
  sel.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  sel.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    const i = (CH.indexOf(c) + (dx < 0 ? 1 : -1) + CH.length) % CH.length;
    pick(CH[i]); if (tabs[i]) tabs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, { passive: true });
  box.querySelector('.ch-tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = (CH.indexOf(c) + (e.key === 'ArrowRight' ? 1 : -1) + CH.length) % CH.length;
    pick(CH[i]); tabs[i].focus();
  });
  stage.querySelector('.ch-prev').addEventListener('click', () => turn(-1));
  stage.querySelector('.ch-nxt').addEventListener('click', () => turn(1));
  strip.forEach((b, i) => b.addEventListener('click', () => show(c, i)));
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { turn(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { turn(-1); e.preventDefault(); }
  });

  // sürükleme: her 70 piksel bir çeyrek tur
  let x0 = null, moved = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    x0 = e.clientX; moved = false; stage.setPointerCapture(e.pointerId); stage.classList.add('drag');
  });
  stage.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) >= 70) { turn(dx > 0 ? -1 : 1); x0 = e.clientX; moved = true; }
  });
  const up = () => { x0 = null; stage.classList.remove('drag'); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);

  new MutationObserver(() => { label(); pick(c); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  pre('nighwoo');
  label();
})();
