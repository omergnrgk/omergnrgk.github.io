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
  // üst menü butonlarındaki harf kayması: seçilen adın harfleri sırayla yukarı kayar, aynısı alttan gelir
  const roll = (t) => {
    const row = (c) => `<span class="rl ${c}" aria-hidden="true">${[...t].map((ch, i) => `<i style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</i>`).join('')}</span>`;
    return `<span class="roll">${row('r1')}${row('r2')}</span>`;
  };
  const sec = (id) => document.getElementById(id);
  const local = SECS.some(([id]) => sec(id));

  const nav = document.createElement('nav');
  nav.className = 'rn'; nav.setAttribute('aria-label', en ? 'Sections' : 'Bölümler');
  nav.innerHTML = `<div class="rn-glow" aria-hidden="true"></div>
    <ol class="rn-items">${SECS.map(([id, t], i) => `<li><a href="${sec(id) ? '' : home}#${id}" data-i="${i}" tabindex="-1"><span class="rn-t" aria-label="${t}">${roll(t)}</span><span class="rn-n">${two(i)}</span></a></li>`).join('')}</ol>`;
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

  // ---- akıcı kaydırma: sayfa parmağı sürekli izler (bölümler arasında da ara konumlardan geçer), yumuşak bir yayla
  // hedefe yaklaşır; bırakınca en yakın bölümün başına oturur. Ani atlama yok
  const topOf = (i) => {
    const s = sec(SECS[i][0]); if (!s) return 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    return Math.min(max, Math.max(0, s.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(s).scrollMarginTop) || 0)));
  };
  let tops = [], goal = null, pos = 0, raf = 0, last = 0, veilA = 0;
  const veil = document.createElement('div'); veil.className = 'rn-veil'; veil.setAttribute('aria-hidden', 'true'); document.body.append(veil);
  const loop = (now) => {
    const dt = Math.min(64, now - (last || now)); last = now;
    const k = 1 - Math.exp(-dt / 110);          // ~110 ms zaman sabiti: akıcı ama gecikmesiz
    const prev = pos;
    pos += (goal - pos) * k;
    if (Math.abs(goal - pos) < 0.5) pos = goal;
    window.scrollTo({ top: pos, behavior: 'instant' });
    // hızlı geçişte siyah ve beyaz bantlar gözü yormasın: hızla orantılı, nötr gri bir perde karşıtlığı yumuşatır
    const v = Math.abs(pos - prev) * (16 / Math.max(dt, 1));
    veilA += (Math.min(0.62, Math.max(0, (v - 25) / 260)) - veilA) * (v > 25 ? 0.5 : 0.18);
    veil.style.opacity = veilA.toFixed(3);
    if (pos !== goal || pid !== null || veilA > 0.01) raf = requestAnimationFrame(loop); else { raf = 0; goal = null; veil.style.opacity = 0; veilA = 0; }
  };
  const aim = (to) => {
    if (calm.matches) { window.scrollTo({ top: to, behavior: 'instant' }); return; }
    if (goal === null) pos = scrollY;
    goal = to;
    if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
  };
  // kullanıcı sayfayı kendisi kaydırırsa animasyon bırakılır
  const stopAim = () => { if (raf && pid === null) { cancelAnimationFrame(raf); raf = 0; goal = null; veilA = 0; veil.style.opacity = 0; } };
  addEventListener('wheel', stopAim, { passive: true });
  document.addEventListener('touchstart', (e) => { if (!e.target.closest('.rn, .rn-rail')) stopAim(); }, { passive: true });

  const jump = (i) => {
    const [id] = SECS[i];
    if (!sec(id)) { location.href = `${home}#${id}`; return; }
    aim(topOf(i));
  };
  // parmağın yüksekliği → sürekli konum (0 = ilk bölüm, 4 = son bölüm; aradaki değerler ara konum)
  const fracAt = (y) => {
    const cs = centers(); if (y <= cs[0]) return 0; if (y >= cs[cs.length - 1]) return cs.length - 1;
    for (let k = 0; k < cs.length - 1; k++) if (y <= cs[k + 1]) return k + (y - cs[k]) / (cs[k + 1] - cs[k]);
    return cs.length - 1;
  };
  const scrollFor = (f) => { const a = Math.floor(f), b = Math.min(tops.length - 1, a + 1); return tops[a] + (tops[b] - tops[a]) * (f - a); };
  const indexAt = (y) => Math.round(fracAt(y));

  // ---- tek hareket: bas, kaydır, bırak
  let pid = null, sy = 0, moved = false, onItems = false;
  const down = (e) => {
    if (e.button > 0) return;
    pid = e.pointerId; sy = e.clientY; moved = false; onItems = e.currentTarget !== rail;
    try { e.currentTarget.setPointerCapture(pid); } catch (er) {}
    tops = SECS.map((_, i) => topOf(i));
    show();
    if (onItems) { const i = indexAt(e.clientY); hot = i; mark(i, e.clientY); if (local) jump(i); }
    else mark(cur, false);
  };
  const move = (e) => {
    if (e.pointerId !== pid) return;
    if (!moved && Math.abs(e.clientY - sy) < 6) return;
    moved = true;
    const f = fracAt(e.clientY), i = Math.round(f);
    mark(i, e.clientY);
    if (local) aim(scrollFor(f));
    if (i !== hot) { hot = i; if (navigator.vibrate) try { navigator.vibrate(5); } catch (er) {} }
  };
  const up = (e) => {
    if (e.pointerId !== pid) return; pid = null;
    if (!local) { if (hot >= 0 && (moved || onItems)) jump(hot); return; }
    if (moved && hot >= 0) aim(tops[hot]);      // bırakınca en yakın bölümün başına yumuşakça oturur
    else if (raf === 0 && goal === null) { /* yalnızca dokunuş */ }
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
