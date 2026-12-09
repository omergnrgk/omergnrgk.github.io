// Açılış ekranı: önce yalnızca logonun iki kare gözü (siyah noktalar) belirir.
// Sonra yılan, logonun merkezinden (kuyruk) sarmal boyunca uzar; başı noktalara ulaşınca
// onları yer ve noktaların yeri yılanın gözleri olur. Bir kez göz kırpar, "günergök — studio" belirir;
// perde yukarı kalkarken logo menüdeki yerine süzülür. Tıklama / Esc / Enter ile atlanır.
{
  const root = document.documentElement;
  const done = () => { window.__introDone = true; window.dispatchEvent(new Event('intro-done')); };
  if (!root.classList.contains('intro-on')) { done(); }
  else {
    const intro = document.querySelector('.intro');
    const logo = intro.querySelector('.intro-logo');
    const mask = intro.querySelector('.intro-path');
    const bar = intro.querySelector('.intro-bar');
    const dotL = intro.querySelector('.intro-dots .d-l'), dotR = intro.querySelector('.intro-dots .d-r');
    // sarmal yol uzunlukları: 116 + 245 + 301 + 488 + 546 + 562 = 2258; başın gözlerin ortasına vardığı oranlar
    const EAT_L = 1867 / 2258, EAT_R = 2012 / 2258;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let finished = false, raf = 0, timers = [];
    // fare etkileşimi: logo imlece doğru hafifçe eğilir, kehribar ışık imleci izler
    const center = intro.querySelector('.intro-center');
    const fineP = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tmx = 0.5, tmy = 0.5, mx = 0.5, my = 0.5, mraf = 0;
    const mloop = () => {
      mx += (tmx - mx) * 0.08; my += (tmy - my) * 0.08;
      intro.style.setProperty('--mx', (mx * 100).toFixed(2) + '%'); intro.style.setProperty('--my', (my * 100).toFixed(2) + '%');
      if (!finished) center.style.transform = `perspective(900px) rotateY(${((mx - 0.5) * 22).toFixed(2)}deg) rotateX(${((0.5 - my) * 18).toFixed(2)}deg) translate3d(${((mx - 0.5) * 14).toFixed(1)}px, ${((my - 0.5) * 10).toFixed(1)}px, 0)`;
      mraf = (!finished && (Math.abs(tmx - mx) > 0.001 || Math.abs(tmy - my) > 0.001)) ? requestAnimationFrame(mloop) : 0;
    };
    if (fineP) intro.addEventListener('pointermove', (e) => { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; if (!mraf) mraf = requestAnimationFrame(mloop); });
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    mask.style.visibility = 'hidden';

    const grow = (dur) => {               // yılan merkezden uzar
      const t0 = performance.now();
      mask.style.visibility = 'visible';
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / dur), e = ease(t);
        mask.style.strokeDasharray = `${Math.max(0.0001, e)} 2`;
        bar.style.transform = `scaleX(${0.15 + e * 0.85})`;
        if (e >= EAT_L) dotL.classList.add('eaten');
        if (e >= EAT_R) dotR.classList.add('eaten');
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const finish = () => {
      if (finished) return; finished = true;
      timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      cancelAnimationFrame(mraf); center.style.transition = 'none'; center.style.transform = 'none'; void center.offsetWidth;
      mask.style.visibility = 'visible'; mask.style.strokeDasharray = '1 2'; bar.style.transform = 'scaleX(1)';
      dotL.classList.add('eaten'); dotR.classList.add('eaten');
      intro.classList.add('dots', 'filled', 'word');
      const navMark = document.querySelector('.nav .logo-mark');
      const a = logo.getBoundingClientRect(), b = navMark.getBoundingClientRect();
      // perde yukarı kalkarken logo yerinde kalıp menüye gitsin: perdenin hareketini telafi et
      const dy = b.top - a.top + window.innerHeight, dx = b.left - a.left, s = b.width / a.width;
      logo.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
      intro.classList.add('out');
      setTimeout(() => { root.classList.remove('intro-on'); done(); }, 980);
    };

    const sequence = () => {
      requestAnimationFrame(() => { intro.classList.add('dots'); bar.style.transform = 'scaleX(.15)'; }); // yalnızca gözler
      later(() => grow(1700), 800);                                               // yılan uzar, gözleri yer
      later(() => intro.classList.add('filled'), 2550);
      later(() => logo.classList.add('blink'), 2700);                             // göz kırp
      later(() => intro.classList.add('word'), 2800);                             // yazı
      later(finish, 3850);                                                        // perde
    };
    let started = false;
    const go = () => { if (!started) { started = true; sequence(); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 900);

    intro.addEventListener('click', finish);
    document.addEventListener('keydown', (e) => { if (['Escape', 'Enter', ' '].includes(e.key) && !finished) finish(); });
  }
}
