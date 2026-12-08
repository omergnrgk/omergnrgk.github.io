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
