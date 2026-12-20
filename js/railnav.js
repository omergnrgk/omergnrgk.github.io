// Mobil bölüm gezgini: sağ kenardaki ince şeride basılıp parmak yukarı aşağı kaydırıldıkça sayfa, parmağın üstündeki
// bölüme anında kayar. Açılan pencere yok: dokunulan yerde sağ kenarda yuvarlak, hafif koyu bir gölge ve bölüm adları belirir.
// Tüm etkileşim tek bir dokunuş hareketi içinde, tek bir sabit öğe üzerinde olur; tarayıcının ayrıca ürettiği tıklama kapatılır.
(() => {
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
  const sec = (id) => document.getElementById(id);
  const local = SECS.some(([id]) => sec(id));

  const nav = document.createElement('nav');
  nav.className = 'rn'; nav.setAttribute('aria-label', en ? 'Sections' : 'Bölümler');
  nav.innerHTML = `<div class="rn-glow" aria-hidden="true"></div>
    <ol class="rn-items">${SECS.map(([id, t], i) => `<li><a href="${sec(id) ? '' : home}#${id}" data-i="${i}" tabindex="-1"><span class="rn-t">${t}</span><span class="rn-n">${two(i)}</span></a></li>`).join('')}</ol>`;
  // şerit ayrı öğe: sayfanın rengine göre tersine dönebilsin (açık zeminde koyu, koyu zeminde açık)
  const rail = document.createElement('button');
  rail.type = 'button'; rail.className = 'rn-rail'; rail.setAttribute('aria-expanded', 'false');
  rail.setAttribute('aria-label', en ? 'Sections: slide your thumb up and down' : 'Bölümler: başparmağını yukarı aşağı kaydır');
  rail.innerHTML = '<span class="rn-num">01</span><span class="rn-track"><i class="rn-fill"></i></span>';
  document.body.append(nav, rail);
  const num = rail.querySelector('.rn-num'), fill = rail.querySelector('.rn-fill');
  const items = [...nav.querySelectorAll('.rn-items a')];

  let active = false, hot = -1, hideT = 0, cur = 0;
  const centers = () => items.map((a) => { const r = a.getBoundingClientRect(); return r.top + r.height / 2; });
  // dalga: parmağa yakın ad büyür ve sola taşar
  const mark = (i, waveY) => {
    const cs = centers(), gap = cs.length > 1 ? (cs[cs.length - 1] - cs[0]) / (cs.length - 1) : 50;
    items.forEach((a, k) => {
      const d = waveY === false ? (k === i ? 0 : 9) : (waveY - cs[k]) / gap;
      a.style.setProperty('--f', calm.matches ? (k === i ? 1 : 0) : Math.exp(-d * d / 0.5).toFixed(3));
      a.classList.toggle('hot', k === i);
    });
  };

  // ---- bulunulan bölüm ve ilerleme
  const track = () => {
    const y = scrollY + innerHeight * 0.4; let c = 0;
    SECS.forEach(([id], i) => { const s = sec(id); if (s && s.getBoundingClientRect().top + scrollY <= y) c = i; });
    cur = c; num.textContent = two(c);
    const max = document.documentElement.scrollHeight - innerHeight;
    fill.style.transform = `scaleY(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    if (!active) mark(c, false);
  };

  const show = () => { clearTimeout(hideT); active = true; nav.classList.add('on'); rail.setAttribute('aria-expanded', 'true'); };
  const hide = (delay = 0) => {
    clearTimeout(hideT);
    hideT = setTimeout(() => { active = false; nav.classList.remove('on'); rail.setAttribute('aria-expanded', 'false'); hot = -1; mark(cur, false); }, delay);
  };

  // ---- bölüme anında git
  const jump = (i) => {
    const [id] = SECS[i], s = sec(id);
    if (!s) { location.href = `${home}#${id}`; return; }
    const max = document.documentElement.scrollHeight - innerHeight;
    const top = Math.min(max, Math.max(0, s.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(s).scrollMarginTop) || 0)));
    slide(top);
  };
  // geçiş: sayfa gidilen yöne doğru kısa ve yumuşak kayar. Uzak bölümlerde aradaki içerik hızla akıp gözü yormasın diye
  // önce hedefe bir ekran boyu kala yere atlanır, son kısım kayarak gelir
  let raf = 0;
  const slide = (to) => {
    cancelAnimationFrame(raf);
    const from0 = scrollY, d = to - from0;
    if (calm.matches || Math.abs(d) < 2) { window.scrollTo({ top: to, behavior: 'instant' }); return; }
    const reach = Math.min(Math.abs(d), innerHeight * 0.85);
    const from = to - Math.sign(d) * reach;
    if (from !== from0) window.scrollTo({ top: from, behavior: 'instant' });
    const dur = 300, t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      window.scrollTo({ top: from + (to - from) * ease(t), behavior: 'instant' });
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const indexAt = (y) => { const cs = centers(); let b = 0; cs.forEach((c, k) => { if (Math.abs(y - c) < Math.abs(y - cs[b])) b = k; }); return b; };

  // ---- tek hareket: bas, kaydır, bırak
  let pid = null, sy = 0, moved = false, onItems = false;
  const down = (e) => {
    if (e.button > 0) return;
    pid = e.pointerId; sy = e.clientY; moved = false; onItems = e.currentTarget !== rail;
    try { e.currentTarget.setPointerCapture(pid); } catch (er) {}
    show();
    if (onItems) { const i = indexAt(e.clientY); hot = i; mark(i, e.clientY); if (local) jump(i); }
    else mark(cur, false);
  };
  const move = (e) => {
    if (e.pointerId !== pid) return;
    if (!moved && Math.abs(e.clientY - sy) < 6) return;
    moved = true;
    const i = indexAt(e.clientY);
    mark(i, e.clientY);
    if (i !== hot) {
      hot = i;
      if (local) jump(i);
      if (navigator.vibrate) try { navigator.vibrate(5); } catch (er) {}
    }
  };
  const up = (e) => {
    if (e.pointerId !== pid) return; pid = null;
    if (!local && hot >= 0 && (moved || onItems)) { jump(hot); return; }
    // yalnızca şeride dokunuldu: adlar 2,5 sn görünür kalır, istenen ada dokunulabilir. Kaydırıldıysa hemen söner
    hide(moved || onItems ? 450 : 2500);
  };
  for (const el of [rail, nav.querySelector('.rn-items')]) {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) { pid = null; hide(450); } });
    // dokunmatikte ayrıca üretilen tıklama ve kaydırma olmasın (alttaki sayfaya düşmesin)
    el.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
  // klavye / ekran okuyucu
  rail.addEventListener('click', (e) => {
    if (e.detail !== 0) return;
    show(); items.forEach((a) => { a.tabIndex = 0; }); items[cur].focus();
  });
  items.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); if (e.detail === 0) { jump(i); hide(0); rail.focus(); } }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && active) { hide(0); rail.focus(); } });
  nav.addEventListener('focusout', () => setTimeout(() => {
    if (!nav.contains(document.activeElement)) { items.forEach((a) => { a.tabIndex = -1; }); if (pid === null) hide(300); }
  }, 0));

  addEventListener('scroll', track, { passive: true }); addEventListener('resize', track); track();
})();
