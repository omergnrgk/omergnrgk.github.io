// Açılış ekranı: logo önce ince çizgiyle çizilir, içi kuyruktan başa doğru yumuşakça dolar,
// bir kez göz kırpar, "günergök — studio" belirir; perde yukarı kalkarken logo menüdeki yerine süzülür.
// Tıklama / Esc / Enter / "Geç" ile atlanır. Oturumda bir kez.
{
  const root = document.documentElement;
  const done = () => { window.__introDone = true; window.dispatchEvent(new Event('intro-done')); };
  if (!root.classList.contains('intro-on')) { done(); }
  else {
    const intro = document.querySelector('.intro');
    const logo = intro.querySelector('.intro-logo');
    const mask = intro.querySelector('.intro-path');
    const bar = intro.querySelector('.intro-bar');
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let finished = false, raf = 0, timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    const fill = (dur) => {               // iç dolgu: kuyruktan başa
      const t0 = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / dur), e = ease(t);
        mask.style.strokeDasharray = `${e} 2`;
        bar.style.transform = `scaleX(${0.35 + e * 0.65})`;
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const finish = () => {
      if (finished) return; finished = true;
      timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      mask.style.strokeDasharray = '1 2'; bar.style.transform = 'scaleX(1)';
      intro.classList.add('drawn', 'filled', 'word');
      const navMark = document.querySelector('.nav .logo-mark');
      const a = logo.getBoundingClientRect(), b = navMark.getBoundingClientRect();
      // perde yukarı kalkarken logo yerinde kalıp menüye gitsin: perdenin hareketini telafi et
      const dy = b.top - a.top + window.innerHeight, dx = b.left - a.left, s = b.width / a.width;
      logo.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
      intro.classList.add('out');
      setTimeout(() => { root.classList.remove('intro-on'); done(); }, 980);
    };

    const sequence = () => {
      bar.style.transition = 'transform 1.3s cubic-bezier(.65,0,.35,1)';
      requestAnimationFrame(() => { intro.classList.add('drawn'); bar.style.transform = 'scaleX(.35)'; });  // ince çizgi
      later(() => { bar.style.transition = 'none'; fill(1100); }, 1000);          // dolgu
      later(() => intro.classList.add('filled'), 2000);
      later(() => logo.classList.add('blink'), 2150);                             // göz kırp
      later(() => intro.classList.add('word'), 2250);                             // yazı
      later(finish, 3300);                                                        // perde
    };
    let started = false;
    const go = () => { if (!started) { started = true; sequence(); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 900);

    intro.addEventListener('click', finish);
    document.addEventListener('keydown', (e) => { if (['Escape', 'Enter', ' '].includes(e.key) && !finished) finish(); });
  }
}
