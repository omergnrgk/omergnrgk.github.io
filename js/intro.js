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
    // 3D yazı halkası: büyük, sıkışık harflerden bir halka ve içinde küçük monospace halka döner; altta yüzde sayacı
    const stage = intro.querySelector('.ring-stage'), ring = stage && stage.querySelector('.ring');
    const ringA = ring && ring.querySelector('.ring-a'), ringB = ring && ring.querySelector('.ring-b');
    const pctEl = intro.querySelector('.intro-pct');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let en = false; try { en = localStorage.getItem('gs-lang') === 'en' || (!localStorage.getItem('gs-lang') && !(navigator.language || 'tr').toLowerCase().startsWith('tr')); } catch (e) {}
    const BIG = en ? 'DESIGN THAT SPEAKS · GÜNERGÖK STUDIO · ' : 'TASARIM KONUŞUR · GÜNERGÖK STUDIO · ';
    const SMALL = en ? 'BRAND IDENTITY · PACKAGING DESIGN · WEB DESIGN · SOCIAL MEDIA · GAME DESIGN · ' : 'MARKA KİMLİĞİ · AMBALAJ TASARIMI · WEB TASARIM · SOSYAL MEDYA · OYUN TASARIMI · ';
    let R = 300;
    const build = () => {
      if (!ring) return;
      // referans ölçü: halka genişliği ekranın yaklaşık %17'si (1900 px'de ~320 px), telefonda en az 230 px
      R = Math.max(115, Math.min(innerWidth * 0.085, 170));
      const fsBig = Math.round(R * 0.3), fsSm = Math.max(8, Math.round(R * 0.068));
      const fill = (el, txt, fs, cw, r) => {
        const n = Math.floor((2 * Math.PI * r) / (fs * cw));
        let str = ''; while (str.length < n) str += txt; str = [...str].slice(0, n);
        el.style.fontSize = fs + 'px';
        el.innerHTML = str.map((c, i) => `<span style="transform:translate(-50%,-50%) rotateY(${(i * 360) / n}deg) translateZ(${r}px)">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
      };
      fill(ringA, BIG, fsBig, 0.5, R);
      fill(ringB, SMALL, fsSm, 0.64, R * 0.97);
      ringB.style.setProperty('--off', (fsBig * 1.05) + 'px');
    };
    build();
    let ang = 0, rlast = performance.now(), rraf = 0, spin = 1;
    const rtick = (now) => {
      const dt = Math.min(50, now - rlast); rlast = now;
      if (!still) ang += dt * 0.028 * spin; spin += (1 - spin) * 0.04;
      const tx = (0.5 - (typeof my === 'number' ? my : 0.5)) * 16, tz = ((typeof mx === 'number' ? mx : 0.5) - 0.5) * 10;
      ring.style.transform = `rotateX(${(-24 + tx).toFixed(2)}deg) rotateZ(${(-5 + tz).toFixed(2)}deg)`;
      ringA.style.transform = `rotateY(${ang.toFixed(2)}deg)`;
      ringB.style.transform = `translateY(var(--off)) rotateY(${(-ang * 0.8).toFixed(2)}deg)`;
      if (!finished) rraf = requestAnimationFrame(rtick);
    };
    if (ring) rraf = requestAnimationFrame(rtick);
    // yüzde: 3,6 saniyede 0'dan 100'e
    const p0 = performance.now(), PD = 3600;
    const ptick = (now) => {
      const t = Math.min(1, (now - p0) / PD), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      if (pctEl) pctEl.textContent = Math.round(e * 100) + '%';
      if (t < 1 && !finished) requestAnimationFrame(ptick);
    };
    requestAnimationFrame(ptick);
    const fineP = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tmx = 0.5, tmy = 0.5, mx = 0.5, my = 0.5, mraf = 0;
    const mloop = () => {
      mx += (tmx - mx) * 0.08; my += (tmy - my) * 0.08;
      intro.style.setProperty('--mx', (mx * 100).toFixed(2) + '%'); intro.style.setProperty('--my', (my * 100).toFixed(2) + '%');
      if (!finished) center.style.transform = `perspective(900px) rotateY(${((mx - 0.5) * 22).toFixed(2)}deg) rotateX(${((0.5 - my) * 18).toFixed(2)}deg) translate3d(${((mx - 0.5) * 14).toFixed(1)}px, ${((my - 0.5) * 10).toFixed(1)}px, 0)`;
      mraf = (!finished && (Math.abs(tmx - mx) > 0.001 || Math.abs(tmy - my) > 0.001)) ? requestAnimationFrame(mloop) : 0;
    };
    if (fineP) intro.addEventListener('pointermove', (e) => { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; spin = 1 + Math.abs(e.movementX || 0) * 0.08; if (!mraf) mraf = requestAnimationFrame(mloop); });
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
      if (pctEl) pctEl.textContent = '100%';
      cancelAnimationFrame(mraf); center.style.transition = 'none'; center.style.transform = 'none'; void center.offsetWidth;
      mask.style.visibility = 'visible'; mask.style.strokeDasharray = '1 2'; bar.style.transform = 'scaleX(1)';
      dotL.classList.add('eaten'); dotR.classList.add('eaten');
      intro.classList.add('dots', 'filled', 'word');
      const navMark = document.querySelector('.nav .logo-mark');
      const a = logo.getBoundingClientRect(), b = navMark.getBoundingClientRect();
      // perde yukarı kalkarken logo yerinde kalıp menüye gitsin: perdenin hareketini telafi et
      const dy = b.top - a.top + window.innerHeight, dx = b.left - a.left, s = b.width / a.width;
      if (a.width) logo.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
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
