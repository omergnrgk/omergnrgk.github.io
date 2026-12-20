// Mobil bölüm menüsü: sağ kenarda ince şerit; dokununca ya da üzerinde kaydırınca sağdan siyah bir katman açılır.
// Başparmak numara şeridinde kaydıkça en yakın bölüm dalga gibi sola taşar; parmak bırakılınca o bölüme gidilir.
(() => {
  const mq = matchMedia('(max-width: 880px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const en = (document.documentElement.lang || 'tr').startsWith('en');
  const home = en ? 'en.html' : 'index.html';
  const SECS = [
    ['isler', en ? 'Work' : 'İşler'],
    ['hizmetler', en ? 'Services' : 'Hizmetler'],
    ['hakkimda', en ? 'About' : 'Hakkımda'],
    ['surec', en ? 'Process' : 'Süreç'],
    ['iletisim', en ? 'Contact' : 'İletişim'],
  ];
  const two = (i) => String(i + 1).padStart(2, '0');
  const onPage = (id) => document.getElementById(id);

  // ---- şerit (kapalı hâl)
  const rail = document.createElement('button');
  rail.type = 'button'; rail.className = 'rn-rail';
  rail.setAttribute('aria-label', en ? 'Open section menu' : 'Bölüm menüsünü aç');
  rail.setAttribute('aria-expanded', 'false'); rail.setAttribute('aria-controls', 'rn-layer');
  rail.innerHTML = '<span class="rn-track"><i class="rn-fill"></i></span><span class="rn-num">01</span>';
  const fill = rail.querySelector('.rn-fill'), num = rail.querySelector('.rn-num');

  // ---- katman
  const layer = document.createElement('div');
  layer.className = 'rn-layer'; layer.id = 'rn-layer'; layer.hidden = true;
  layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-label', en ? 'Sections' : 'Bölümler');
  layer.innerHTML = `<div class="rn-dim"></div>
  <nav class="rn-panel">
    <div class="rn-head mono"><span>${en ? 'Sections' : 'Bölümler'}</span><button type="button" class="rn-close">[ ${en ? 'Close' : 'Kapat'} ]</button></div>
    <ol class="rn-list">${SECS.map(([id, t], i) => `<li><a href="${onPage(id) ? '' : home}#${id}" data-i="${i}"><span class="rn-t">${t}</span><span class="rn-n mono">${two(i)}</span></a></li>`).join('')}</ol>
    <p class="rn-hint mono">${en ? 'Slide your thumb along the numbers' : 'Başparmağını numaralarda kaydır'}</p>
  </nav>`;
  const panel = layer.querySelector('.rn-panel'), list = layer.querySelector('.rn-list');
  const links = [...layer.querySelectorAll('.rn-list a')];
  document.body.append(rail, layer);

  // ---- bulunulan bölüm ve ilerleme
  let cur = 0;
  const track = () => {
    const y = scrollY + innerHeight * 0.4;
    let c = 0;
    SECS.forEach(([id], i) => { const s = onPage(id); if (s && s.getBoundingClientRect().top + scrollY <= y) c = i; });
    cur = c; num.textContent = two(c);
    const max = document.documentElement.scrollHeight - innerHeight;
    fill.style.transform = `scaleY(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener('scroll', track, { passive: true }); addEventListener('resize', track); track();

  // ---- dalga
  let hot = -1, scrubbing = false;
  const centers = () => links.map((a) => { const r = a.getBoundingClientRect(); return r.top + r.height / 2; });
  const wave = (y) => {
    const cs = centers(), gap = cs.length > 1 ? (cs[cs.length - 1] - cs[0]) / (cs.length - 1) : 60;
    let best = 0, bd = 1e9;
    links.forEach((a, i) => {
      const d = (y - cs[i]) / gap, f = Math.exp(-d * d / 0.55);
      if (Math.abs(y - cs[i]) < bd) { bd = Math.abs(y - cs[i]); best = i; }
      a.style.setProperty('--f', calm.matches ? 0 : f.toFixed(3));
    });
    if (best !== hot) {
      hot = best;
      links.forEach((a, i) => a.classList.toggle('hot', i === hot));
      if (navigator.vibrate && scrubbing) try { navigator.vibrate(6); } catch (e) {}
    }
  };
  const rest = () => { hot = -1; links.forEach((a) => { a.style.setProperty('--f', 0); a.classList.remove('hot'); }); };

  // ---- aç / kapat / git
  let lastFocus = null;
  const open = () => {
    if (!layer.hidden) return;
    lastFocus = document.activeElement;
    layer.hidden = false; rail.setAttribute('aria-expanded', 'true');
    links.forEach((a, i) => a.classList.toggle('now', i === cur));
    requestAnimationFrame(() => layer.classList.add('on'));
    document.documentElement.classList.add('rn-lock');
  };
  const close = (focusBack = true) => {
    if (layer.hidden) return;
    layer.classList.remove('on'); rail.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('rn-lock');
    rest(); scrubbing = false;
    setTimeout(() => { if (!layer.classList.contains('on')) layer.hidden = true; }, calm.matches ? 0 : 420);
    if (focusBack && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  const go = (i) => {
    const [id] = SECS[i], s = onPage(id);
    close(false);
    if (!s) { location.href = `${home}#${id}`; return; }
    setTimeout(() => {
      s.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', `#${id}`);
      s.setAttribute('tabindex', '-1'); s.focus({ preventScroll: true });
    }, calm.matches ? 0 : 180);
  };

  // şerit: dokun = aç; bas ve kaydır = aç + doğrudan seç
  let sx = 0, sy = 0, moved = false, pid = null;
  rail.addEventListener('pointerdown', (e) => {
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
    try { rail.setPointerCapture(pid); } catch (er) {}
    open(); scrubbing = true;
    requestAnimationFrame(() => wave(e.clientY));
  });
  rail.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid || !scrubbing) return;
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) moved = true;
    wave(e.clientY);
  });
  const railUp = (e) => {
    if (e.pointerId !== pid) return; pid = null;
    if (moved && hot >= 0) go(hot); else { scrubbing = false; rest(); links[cur].focus({ preventScroll: true }); }
  };
  rail.addEventListener('pointerup', railUp); rail.addEventListener('pointercancel', (e) => { pid = null; scrubbing = false; rest(); });
  rail.addEventListener('click', (e) => { if (e.detail === 0) { open(); links[cur].focus(); } }); // klavye

  // katman içinde de kaydırarak seçilir
  let lp = null, lmoved = false, ly = 0;
  list.addEventListener('pointerdown', (e) => { lp = e.pointerId; ly = e.clientY; lmoved = false; scrubbing = true; wave(e.clientY); });
  list.addEventListener('pointermove', (e) => { if (e.pointerId !== lp) return; if (Math.abs(e.clientY - ly) > 10) lmoved = true; wave(e.clientY); });
  list.addEventListener('pointerup', (e) => { if (e.pointerId !== lp) return; lp = null; if (lmoved && hot >= 0) { e.preventDefault(); go(hot); } });
  list.addEventListener('pointercancel', () => { lp = null; scrubbing = false; rest(); });
  links.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); if (!lmoved) go(i); lmoved = false; }));

  layer.querySelector('.rn-dim').addEventListener('click', () => close());
  layer.querySelector('.rn-close').addEventListener('click', () => close());
  addEventListener('keydown', (e) => {
    if (layer.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') { // odak katmanda kalsın
      const f = [layer.querySelector('.rn-close'), ...links], k = f.indexOf(document.activeElement);
      if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  mq.addEventListener('change', () => { if (!mq.matches) close(false); });
})();
