// Açılış ekranı: özgün çizim bir topaç %0'dan %100'e kadar döner ve yavaşlar.
// Logo baştan beri topacın üst yüzüne basılıdır; hızlı dönerken hareket bulanıklığı onu siler,
// topaç durunca (%100) logo düz ve okunur hâlde görünür. Sonra perde kalkar.
// Tıklama / Esc / Enter / Boşluk ile atlanır.
{
  const root = document.documentElement;
  const done = () => { window.__introDone = true; window.dispatchEvent(new Event('intro-done')); };
  if (!root.classList.contains('intro-on')) { done(); }
  else {
    const intro = document.querySelector('.intro');
    const cv = intro.querySelector('.top-cv'), ctx = cv.getContext('2d');
    const pctEl = intro.querySelector('.intro-pct');
    const css = getComputedStyle(root);
    const INK = css.getPropertyValue('--ink').trim() || '#111';
    const PAPER = css.getPropertyValue('--paper').trim() || '#F5F5F3';
    const GRAY = '#8C8C89';
    const LOGO = new Path2D('M829.91,313.24v-147.9H194.09v693.32h635.82v-447.98h-390.49v202.62h145.14v-54.71s97.46,0,97.46,0v152.17h-340.07v-397.52H829.91ZM547.69,202.43h73.73v73.72h-73.73V202.43ZM402.55,202.43h73.73v73.72h-73.73V202.43Z');

    const D = 4200, TURNS = 26;              // süre ve toplam tur (tam sayı: durunca logo dik kalır)
    let dpr = 1, W = 0, H = 0, R = 120, face = null, fctx = null;

    // üst yüz bir kez çizilir; dönüş sırasında yalnızca döndürülüp kopyalanır
    const buildFace = () => {
      const s = Math.ceil(R * 2 * dpr) + 4;
      face = document.createElement('canvas'); face.width = face.height = s;
      fctx = face.getContext('2d');
      const o = fctx; o.translate(s / 2, s / 2); o.scale(R * dpr, R * dpr);
      // dış saldırı halkası: üç kanat, testere dişi kenar
      o.fillStyle = INK; o.beginPath();
      for (let k = 0; k < 3; k++) {
        const a0 = (k * 2 * Math.PI) / 3;
        for (let j = 0; j <= 12; j++) {
          const a = a0 + (j / 12) * (2 * Math.PI / 3);
          const r = 0.8 + 0.2 * (j / 12);       // kanat ucuna doğru büyür
          j === 0 ? (k === 0 ? o.moveTo(Math.cos(a) * 0.8, Math.sin(a) * 0.8) : o.lineTo(Math.cos(a) * 0.8, Math.sin(a) * 0.8)) : o.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        o.lineTo(Math.cos(a0 + 2 * Math.PI / 3) * 0.8, Math.sin(a0 + 2 * Math.PI / 3) * 0.8);
      }
      o.closePath(); o.fill();
      o.fillStyle = INK; o.beginPath(); o.arc(0, 0, 0.82, 0, Math.PI * 2); o.fill();
      // ince kâğıt ayırıcı
      o.strokeStyle = PAPER; o.lineWidth = 0.025; o.beginPath(); o.arc(0, 0, 0.74, 0, Math.PI * 2); o.stroke();
      // orta halka: gri, altı kare pencere
      o.fillStyle = GRAY; o.beginPath(); o.arc(0, 0, 0.7, 0, Math.PI * 2); o.fill();
      o.fillStyle = INK;
      for (let k = 0; k < 6; k++) { o.save(); o.rotate((k * Math.PI) / 3 + Math.PI / 6); o.fillRect(0.55, -0.055, 0.11, 0.11); o.restore(); }
      // merkez plaka ve logo
      o.fillStyle = PAPER; o.beginPath(); o.arc(0, 0, 0.48, 0, Math.PI * 2); o.fill();
      o.save(); const ls = 0.58 / 694; o.scale(ls, ls); o.translate(-512, -512); o.fillStyle = INK; o.fill(LOGO); o.restore();
    };

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      R = Math.max(90, Math.min(W * 0.17, H * 0.26, 230));
      buildFace();
    };
    resize();
    addEventListener('resize', resize);

    let tmx = 0.5, tmy = 0.5, mx = 0.5, my = 0.5;
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) intro.addEventListener('pointermove', (e) => { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; });

    // açı: f(t) = 1 - (1 - t)^3 → başta çok hızlı, sonda yumuşakça durur
    const angleAt = (t) => TURNS * 2 * Math.PI * (1 - Math.pow(1 - t, 3));
    const omegaAt = (t) => (TURNS * 2 * Math.PI * 3 * Math.pow(1 - t, 2)) / (D / 1000); // rad/s

    const draw = (t) => {
      mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06;
      const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const om = omegaAt(t), ang = angleAt(t);
      const wob = Math.min(1, om / 40) * 0.035 * R;                     // hızlıyken hafif yalpalama
      const cx = W / 2 + Math.cos(ang * 0.07) * wob + (mx - 0.5) * 18;
      const cy = H / 2 - R * 0.12 + Math.sin(ang * 0.07) * wob * 0.5;
      const sq = 0.46 + (0.5 - my) * 0.1;                               // bakış açısı (üst yüz basıklığı)
      const band = R * 0.15, tip = R * 0.62;
      // zemin gölgesi
      c.fillStyle = 'rgba(17,17,17,.10)'; c.beginPath(); c.ellipse(W / 2 + (mx - 0.5) * 18, cy + band + tip + 4, R * 0.55, R * 0.55 * sq * 0.35, 0, 0, Math.PI * 2); c.fill();
      // uç (sivri alt)
      c.fillStyle = INK; c.beginPath(); c.moveTo(cx - R * 0.42, cy + band + R * 0.2); c.lineTo(cx - R * 0.07, cy + band + tip - R * 0.04); c.lineTo(cx, cy + band + tip); c.lineTo(cx + R * 0.07, cy + band + tip - R * 0.04); c.lineTo(cx + R * 0.42, cy + band + R * 0.2); c.closePath(); c.fill();
      // gövde bandı
      c.fillStyle = INK; c.beginPath(); c.ellipse(cx, cy + band, R * 0.98, R * 0.98 * sq, 0, 0, Math.PI); c.lineTo(cx - R * 0.98, cy); c.ellipse(cx, cy, R * 0.98, R * 0.98 * sq, 0, Math.PI, 0, true); c.closePath(); c.fill();
      // bant üzerinde dönüş çizgileri (hız düştükçe seyrekleşir)
      c.strokeStyle = 'rgba(245,245,243,.18)'; c.lineWidth = 1;
      for (let k = 0; k < 10; k++) {
        const a = ang * 0.5 + (k * Math.PI) / 5, x = Math.cos(a);
        if (Math.sin(a) < 0) continue;
        c.beginPath(); c.moveTo(cx + x * R * 0.98, cy + Math.sin(a) * R * 0.98 * sq); c.lineTo(cx + x * R * 0.98, cy + band + Math.sin(a) * R * 0.98 * sq); c.stroke();
      }
      // üst yüz: hareket bulanıklığı = son kare süresince dönülen açının ortalaması
      const span = Math.min(Math.PI * 2, om * 0.16);
      const n = Math.max(1, Math.min(64, Math.ceil(span / 0.06)));
      c.save(); c.translate(cx, cy); c.scale(1, sq);
      const fs = face.width / dpr;
      for (let k = 0; k < n; k++) {
        c.globalAlpha = 1 / (k + 1);                                    // eşit ağırlıklı ortalama
        c.save(); c.rotate(ang - (span * k) / n); c.drawImage(face, -fs / 2, -fs / 2, fs, fs); c.restore();
      }
      c.restore(); c.globalAlpha = 1;
    };

    let finished = false, raf = 0, t0 = 0;
    const tick = (now) => {
      if (!t0) t0 = now;
      const t = Math.min(1, (now - t0) / D);
      draw(t);
      if (pctEl) pctEl.textContent = Math.round(t * 100) + '%';
      if (t < 1) raf = requestAnimationFrame(tick);
      else setTimeout(finish, 900);                                     // durunca logo bir süre görünür
    };

    function finish() {
      if (finished) return; finished = true;
      cancelAnimationFrame(raf); draw(1);
      if (pctEl) pctEl.textContent = '100%';
      intro.classList.add('out');
      setTimeout(() => { root.classList.remove('intro-on'); removeEventListener('resize', resize); done(); }, 980);
    }

    let started = false;
    const go = () => { if (!started) { started = true; raf = requestAnimationFrame(tick); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 600);
    intro.addEventListener('click', finish);
    document.addEventListener('keydown', (e) => { if (['Escape', 'Enter', ' '].includes(e.key) && !finished) finish(); });
  }
}
