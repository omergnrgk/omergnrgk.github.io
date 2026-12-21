// Açılış ekranı: logodaki yılan, logonun merkezinden (kuyruk) sarmal boyunca uzar; altında yüzde sayar.
// Gözler kapalı gelir (göz kapakları da aynı maskeyle açığa çıkar). Uzama bitince yılan gözlerini açar,
// bir kez kırpar; perde kalkarken logo menüdeki yerine süzülür. Tıklama / Esc / Enter / Boşluk ile atlanır.
{
  const root = document.documentElement;
  const done = () => { window.__introDone = true; window.dispatchEvent(new Event('intro-done')); };
  if (!root.classList.contains('intro-on')) { done(); }
  else {
    const intro = document.querySelector('.intro');
    const logo = intro.querySelector('.intro-logo');
    const mask = intro.querySelector('.intro-path');
    const pctEl = intro.querySelector('.intro-pct');
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const GROW = 2600;
    const timers = [], later = (fn, ms) => timers.push(setTimeout(fn, ms));
    let finished = false, raf = 0;

    logo.classList.add('shut');
    mask.style.strokeDasharray = '0.0001 2';

    const grow = () => {
      const t0 = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / GROW), e = ease(t);
        mask.style.strokeDasharray = `${Math.max(0.0001, e)} 2`;
        if (pctEl) pctEl.textContent = Math.round(e * 100) + '%';
        if (t < 1) raf = requestAnimationFrame(tick);
        else {
          later(() => logo.classList.remove('shut'), 260);          // gözlerini açar
          later(() => logo.classList.add('blink'), 1000);          // bir kez kırpar
          later(finish, 1700);
        }
      };
      raf = requestAnimationFrame(tick);
    };

    function finish() {
      if (finished) return; finished = true;
      timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      mask.style.strokeDasharray = '1 2'; logo.classList.remove('shut');
      if (pctEl) pctEl.textContent = '100%';
      const navMark = document.querySelector('.nav .logo-mark');
      const a = logo.getBoundingClientRect(), b = navMark && navMark.getBoundingClientRect();
      // perde yukarı kalkarken logo menüdeki yerine gider: perdenin hareketi telafi edilir
      if (b && a.width) logo.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top + window.innerHeight}px) scale(${b.width / a.width})`;
      intro.classList.add('out');
      window.__introLeaving = true; window.dispatchEvent(new Event('intro-leave')); // perde kalkarken sayfa girişleri başlar
      setTimeout(() => { root.classList.remove('intro-on'); done(); }, 980);
    }

    let started = false;
    const go = () => { if (!started) { started = true; later(grow, 350); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 700);
    intro.addEventListener('click', finish);
    document.addEventListener('keydown', (e) => { if (['Escape', 'Enter', ' '].includes(e.key) && !finished) finish(); });
  }
}
