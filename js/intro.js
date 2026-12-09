// Açılış ekranı: kare hücreli yılan "GÜNERGÖK" yazısının altından soldan sağa geçer.
// Başı bir harfin altına varınca o harf, menü bağlantılarındaki gibi aşağıdan kayarak belirir.
// Yüzde yılanın ilerleyişidir. Sonra "[ STUDIO ]" harf harf kayar; kısa bekleyişten sonra
// harfler yukarı kayıp çıkar ve perde kalkar. Tıklama / Esc / Enter / Boşluk ile atlanır.
{
  const root = document.documentElement;
  const done = () => { window.__introDone = true; window.dispatchEvent(new Event('intro-done')); };
  if (!root.classList.contains('intro-on')) { done(); }
  else {
    const intro = document.querySelector('.intro');
    const big = intro.querySelector('.ix-big'), small = intro.querySelector('.ix-small');
    const cv = intro.querySelector('.ix-snake'), ctx = cv.getContext('2d');
    const pctEl = intro.querySelector('.intro-pct');
    const cs = getComputedStyle(root);
    const INK = cs.getPropertyValue('--ink').trim() || '#111', PAPER = cs.getPropertyValue('--paper').trim() || '#F5F5F3';

    const chars = (el, txt, br) => {
      el.innerHTML = [...txt].map((c) => `<span class="ix-c${br && '[]'.includes(c) ? ' br' : ''}"><i>${c === ' ' ? '&nbsp;' : c}</i></span>`).join('');
      return [...el.children];
    };
    const B = chars(big, 'günergök'), S = chars(small, '[ studio ]', true);

    const LEN = 7, D = 2600;                 // yılan boyu (hücre) ve geçiş süresi
    let dpr = 1, W = 0, CELL = 12, centers = [];
    const layout = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const fr = big.getBoundingClientRect();
      W = Math.round(fr.width);
      CELL = Math.max(8, Math.round(parseFloat(getComputedStyle(big).fontSize) * 0.11));
      cv.style.width = W + 'px'; cv.style.height = CELL + 'px';
      cv.width = Math.round(W * dpr); cv.height = Math.round(CELL * dpr);
      centers = B.map((c) => { const r = c.getBoundingClientRect(); return r.left - fr.left + r.width / 2; });
    };
    layout();
    addEventListener('resize', layout);

    // baş soldaki gizli başlangıçtan sağa, gövde tamamen çıkana kadar ilerler
    const headAt = (t) => -CELL + t * (W + LEN * CELL + CELL);
    const draw = (t) => {
      const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, CELL);
      const hx = headAt(t);
      c.fillStyle = INK; c.fillRect(Math.round(hx - LEN * CELL), 0, LEN * CELL, CELL);
      // ince hücre çizgileri: gövde kare parçalardan oluşur
      c.fillStyle = PAPER;
      for (let k = 1; k < LEN; k++) c.fillRect(Math.round(hx - k * CELL) - 0.5, 0, 1, CELL);
      // baş: logodaki gibi iki kare göz, gidiş yönünde
      const e = Math.max(2, Math.round(CELL * 0.22)), m = Math.max(2, Math.round(CELL * 0.18));
      c.fillRect(Math.round(hx) - m - e, m, e, e); c.fillRect(Math.round(hx) - m - e, CELL - m - e, e, e);
    };

    const timers = [], later = (fn, ms) => timers.push(setTimeout(fn, ms));
    let finished = false, raf = 0, t0 = 0;
    const tick = (now) => {
      if (!t0) t0 = now;
      const t = Math.min(1, (now - t0) / D);
      draw(t);
      const hx = headAt(t);
      B.forEach((c, i) => { if (hx >= centers[i]) c.classList.add('on'); });
      if (pctEl) pctEl.textContent = Math.round(t * 100) + '%';
      if (t < 1) raf = requestAnimationFrame(tick);
      else outro();
    };
    const outro = () => {
      S.forEach((c, i) => later(() => c.classList.add('on'), 60 + i * 45));
      later(() => [...B, ...S].forEach((c, i) => later(() => c.classList.add('off'), i * 28)), 1300);
      later(finish, 1950);
    };

    function finish() {
      if (finished) return; finished = true;
      cancelAnimationFrame(raf); timers.forEach(clearTimeout);
      if (pctEl) pctEl.textContent = '100%';
      intro.classList.add('out');
      setTimeout(() => { root.classList.remove('intro-on'); removeEventListener('resize', layout); done(); }, 980);
    }

    let started = false;
    const go = () => { if (!started) { started = true; layout(); raf = requestAnimationFrame(tick); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 700);
    intro.addEventListener('click', finish);
    document.addEventListener('keydown', (e) => { if (['Escape', 'Enter', ' '].includes(e.key) && !finished) finish(); });
  }
}
