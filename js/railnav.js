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
    <div class="rn-head mono"><button type="button" class="rn-close">[ ${en ? 'Close' : 'Kapat'} ]</button></div>
    <ol class="rn-list">${SECS.map(([id, t], i) => `<li><a href="${onPage(id) ? '' : home}#${id}" data-i="${i}"><span class="rn-t">${t}</span><span class="rn-n mono">${two(i)}</span></a></li>`).join('')}</ol>
    <ul class="rn-social mono">
      <li><a href="https://www.linkedin.com/in/%C3%B6mer-g%C3%BCnerg%C3%B6k-07a0672b4/" target="_blank" rel="noopener" lang="en">LinkedIn ↗</a></li>
      <li><a href="https://www.behance.net/merfarukgnergk" target="_blank" rel="noopener" lang="en">Behance ↗</a></li>
      <li><a href="https://www.instagram.com/omer_gunergok/" target="_blank" rel="noopener" lang="en">Instagram ↗</a></li>
    </ul>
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
  let lastFocus = null, openedAt = 0, hideT = 0;
  const isOpen = () => layer.classList.contains('on');
  const open = () => {
    if (isOpen()) return;
    clearTimeout(hideT); openedAt = performance.now();
    lastFocus = document.activeElement;
    layer.hidden = false; rail.setAttribute('aria-expanded', 'true');
    links.forEach((a, i) => a.classList.toggle('now', i === cur));
    try { const k = +(localStorage.getItem('gs-rn') || 0); layer.classList.toggle('seen', k >= 2); localStorage.setItem('gs-rn', k + 1); } catch (er) {}
    requestAnimationFrame(() => layer.classList.add('on'));
    document.documentElement.classList.add('rn-lock');
  };
  const close = (focusBack = true) => {
    if (!isOpen()) return;
    layer.classList.remove('on'); rail.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('rn-lock');
    rest(); scrubbing = false;
    clearTimeout(hideT); hideT = setTimeout(() => { if (!isOpen()) layer.hidden = true; }, calm.matches ? 0 : 420);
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

  // açılıştan hemen sonra gelen "hayalet" tıklamalar (parmak kalkınca tarayıcının ürettiği tıklama, katman açılmışken
  // parmağın altındaki öğeye düşer) yok sayılır; yoksa katman açılır açılmaz kapanır ya da istenmeyen bölüme gider
  const ghost = () => performance.now() - openedAt < 400;
  // şerit: dokun = aç; bas ve kaydır = aç + doğrudan seç
  let sx = 0, sy = 0, moved = false, pid = null;
  rail.addEventListener('pointerdown', (e) => {
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
    try { rail.setPointerCapture(pid); } catch (er) {}
    open(); scrubbing = true;
    requestAnimationFrame(() => { if (scrubbing && pid !== null) wave(e.clientY); });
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
  rail.addEventListener('pointerup', railUp);
  // dokunmatikte şeridin kendi tıklama/fare olaylarını üretmesini engelle (hayalet tıklamanın kaynağı)
  rail.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  rail.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); rail.addEventListener('pointercancel', (e) => { pid = null; scrubbing = false; rest(); });
  rail.addEventListener('click', (e) => { if (e.detail === 0) { open(); links[cur].focus(); } }); // klavye

  // katman içinde de kaydırarak seçilir
  // seçim tıklama olayını beklemeden parmak kalkınca yapılır: dalga öğeyi parmağın altında kaydırdığında
  // bazı tarayıcılar (özellikle iOS Safari) tıklamayı iptal edebiliyor
  let lp = null, lmoved = false, ly = 0, lt = 0, handled = 0;
  const pick = (x, y) => { const a = document.elementFromPoint(x, y)?.closest('.rn-list a'); return a ? +a.dataset.i : -1; };
  list.addEventListener('pointerdown', (e) => { lp = e.pointerId; ly = e.clientY; lt = performance.now(); lmoved = false; scrubbing = true; wave(e.clientY); });
  list.addEventListener('pointermove', (e) => { if (e.pointerId !== lp) return; if (Math.abs(e.clientY - ly) > 10) lmoved = true; wave(e.clientY); });
  list.addEventListener('pointerup', (e) => {
    if (e.pointerId !== lp) return; lp = null;
    const i = lmoved ? hot : (pick(e.clientX, e.clientY) >= 0 ? pick(e.clientX, e.clientY) : hot);
    if (i >= 0) { handled = performance.now(); go(i); } else { scrubbing = false; rest(); }
  });
  list.addEventListener('pointercancel', () => { lp = null; scrubbing = false; rest(); });
  // parmak kalkınca tarayıcının ayrıca ürettiği tıklama, katman kapandıktan sonra alttaki sayfaya düşüp oradaki
  // bağlantıyı/klasörü açıyordu: dokunmatikte bu tıklama hiç üretilmesin (seçim zaten pointerup'ta yapılıyor)
  list.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  links.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); if (!ghost() && performance.now() - handled > 700) go(i); })); // klavye / ekran okuyucu

  // karartılmış alan yalnızca kendisine basılıp bırakılınca kapatır (şeride dokunuşun tıklaması buraya düşmesin)
  const dim = layer.querySelector('.rn-dim'); let dimDown = false;
  dim.addEventListener('pointerdown', () => { dimDown = true; });
  dim.addEventListener('pointerup', () => { if (dimDown && !ghost()) close(); dimDown = false; });
  dim.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  const xbtn = layer.querySelector('.rn-close');
  xbtn.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); close(); }, { passive: false });
  dim.addEventListener('pointercancel', () => { dimDown = false; });
  layer.querySelector('.rn-close').addEventListener('click', () => close());
  addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') { // odak katmanda kalsın
      const f = [layer.querySelector('.rn-close'), ...links], k = f.indexOf(document.activeElement);
      if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  mq.addEventListener('change', () => { if (!mq.matches) close(false); });
})();
