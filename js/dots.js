// Noktalardan şekil: bir şekil (logo, yazı) kare noktalara bölünür; fare yaklaşınca noktalar dağılır,
// sonra yaylanarak yerine döner. Bölüm görünür olunca noktalar dağınık hâlden toplanır.
// Kullanım: gsDots(kapsayıcı, (ctx, w, h) => { ...şekli çiz... }, { gap, radius })
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.gsDots = (fig, drawShape, opt = {}) => {
    const cv = document.createElement('canvas'); cv.className = 'dots-cv'; cv.setAttribute('aria-hidden', 'true');
    fig.appendChild(cv);
    const ctx = cv.getContext('2d');
    let P = [], W = 0, H = 0, dpr = 1, G = 5, DOT = 3.5, raf = 0, mx = -9999, my = -9999, vis = false, shown = false;
    const R = opt.radius || 90;
    const build = () => {
      const r = fig.getBoundingClientRect(); if (!r.width || !r.height) return;
      dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      G = opt.gap ? opt.gap(W) : (W < 500 ? 4 : 5); DOT = G * 0.72;
      const oc = document.createElement('canvas'); oc.width = Math.ceil(W); oc.height = Math.ceil(H);
      const o = oc.getContext('2d'); o.fillStyle = '#000'; drawShape(o, W, H);
      const d = o.getImageData(0, 0, oc.width, oc.height).data;
      P = [];
      for (let y = G / 2; y < H; y += G) for (let x = G / 2; x < W; x += G) {
        const j = ((y | 0) * oc.width + (x | 0)) * 4;
        if (d[j + 3] > 120) P.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, c: opt.shapeColor ? `rgb(${d[j]},${d[j + 1]},${d[j + 2]})` : null });
      }
      draw();
    };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const h = DOT / 2, base = getComputedStyle(fig).color;
      if (!opt.shapeColor) { ctx.fillStyle = base; for (const p of P) ctx.fillRect(p.x - h, p.y - h, DOT, DOT); return; }
      let cur = null;
      for (const p of P) { if (p.c !== cur) { cur = p.c; ctx.fillStyle = cur; } ctx.fillRect(p.x - h, p.y - h, DOT, DOT); }
    };
    const tick = () => {
      raf = 0; let moving = false;
      for (const p of P) {
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 3; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
        p.vx += (p.hx - p.x) * 0.045; p.vy += (p.hy - p.y) * 0.045; p.vx *= 0.84; p.vy *= 0.84; p.x += p.vx; p.y += p.vy;
        if (!moving && (Math.abs(p.vx) > 0.02 || Math.abs(p.vy) > 0.02 || Math.abs(p.x - p.hx) > 0.2)) moving = true;
      }
      draw();
      if (moving && vis) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf && !reduce) raf = requestAnimationFrame(tick); };
    fig.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; kick(); });
    fig.addEventListener('pointerleave', () => { mx = my = -9999; kick(); });
    const scatterIn = () => { if (reduce) return; for (const p of P) { const a = Math.random() * 6.283, s = 60 + Math.random() * 220; p.x = p.hx + Math.cos(a) * s; p.y = p.hy + Math.sin(a) * s; } kick(); };
    const start = () => {
      build();
      if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !shown && P.length) { shown = true; scatterIn(); } else if (vis) kick(); }, { threshold: 0.3 }).observe(fig);
      else vis = true;
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 150); });
    fig.gsDotsBuild = () => { build(); if (shown) draw(); };
  };
  // logo: sitedeki kufi G işareti
  const LOGO = 'M829.91,313.24v-147.9H194.09v693.32h635.82v-447.98h-390.49v202.62h145.14v-54.71s97.46,0,97.46,0v152.17h-340.07v-397.52H829.91ZM547.69,202.43h73.73v73.72h-73.73V202.43ZM402.55,202.43h73.73v73.72h-73.73V202.43Z';
  window.gsDotsLogo = (o, w, h) => {
    const s = Math.min(w / 636, h / 694) * 0.92, path = new Path2D(LOGO);
    o.translate((w - 636 * s) / 2 - 194 * s, (h - 694 * s) / 2 - 165 * s); o.scale(s, s); o.fill(path);
  };
  document.querySelectorAll('[data-dots="logo"]').forEach((f) => window.gsDots(f, window.gsDotsLogo, { gap: (w) => (w < 500 ? 5 : 7), radius: 110 }));
  document.querySelectorAll('[data-dots="text"]').forEach((f) => window.gsDots(f, (o, w, h) => {
    const t = f.dataset.text || '404';
    let fs = h * 0.95; o.font = `800 ${fs}px "Sofia Sans Condensed", "Archivo", sans-serif`;
    const tw = o.measureText(t).width; if (tw > w * 0.94) { fs *= (w * 0.94) / tw; o.font = `800 ${fs}px "Sofia Sans Condensed", "Archivo", sans-serif`; }
    o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(t, w / 2, h * 0.53);
  }, { gap: (w) => (w < 500 ? 4 : 6), radius: 100 }));
  // söz bandı: cümle noktalardan oluşur (beyaz ve gri kelimeler), fareyle dağılır
  const st = document.querySelector('.statement .st-text');
  if (st) {
    window.gsDots(st, (o, w, h) => {
      const fr = st.getBoundingClientRect(), cs = getComputedStyle(st);
      o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; o.textBaseline = 'alphabetic'; try { o.letterSpacing = cs.letterSpacing; } catch (e) {}
      st.querySelectorAll('.sw').forEach((s) => {
        const r = s.getBoundingClientRect(), m = o.measureText(s.textContent);
        o.fillStyle = s.classList.contains('g') ? '#8C8C89' : '#F2F2F0';
        // kelimeyi DOM'daki yerine, aynı yazı tipiyle çiz
        const asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8, desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.2;
        // tuval harf aralığını (letter-spacing) her tarayıcıda uygulamaz: kelime DOM'daki genişliğine sığdırılır
        o.save(); o.translate(r.left - fr.left, r.top - fr.top + (r.height - (asc + desc)) / 2 + asc);
        o.scale(m.width ? r.width / m.width : 1, 1); o.fillText(s.textContent, 0, 0); o.restore();
      });
    }, { gap: (w) => (w < 500 ? 3 : 4), radius: 80, shapeColor: true });
    new MutationObserver(() => setTimeout(() => st.gsDotsBuild && st.gsDotsBuild(), 30)).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
})();
