// Mobil bölüm gezgini: sağ kenardaki ince şeride basılıp parmak yukarı aşağı kaydırıldıkça sayfa, parmağın üstündeki
// bölüme anında kayar. Açılan pencere yok: dokunulan yerde sağ kenarda yuvarlak, hafif koyu bir gölge ve bölüm adları belirir.
// Tüm etkileşim tek bir dokunuş hareketi içinde, tek bir sabit öğe üzerinde olur; tarayıcının ayrıca ürettiği tıklama kapatılır.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const en = (document.documentElement.lang || 'tr').startsWith('en');
  const home = en ? 'en.html' : 'index.html';
  const SECS = [
    ['top', en ? 'Top' : 'Başa dön'],
    ['isler', en ? 'Work' : 'İşler'],
    ['hizmetler', en ? 'Services' : 'Hizmetler'],
    ['hakkimda', en ? 'About' : 'Hakkımda'],
    ['surec', en ? 'Process' : 'Süreç'],
    ['iletisim', en ? 'Contact' : 'İletişim'],
  ];
  const two = (i) => String(i).padStart(2, '0');
  const sec = (id) => (id === 'top' ? document.body : document.getElementById(id));
  const local = SECS.some(([id]) => id !== 'top' && sec(id));

  const nav = document.createElement('nav');
  nav.className = 'rn'; nav.setAttribute('aria-label', en ? 'Sections' : 'Bölümler');
  nav.innerHTML = `<div class="rn-glow" aria-hidden="true"></div>
    <svg class="rn-venom" aria-hidden="true" focusable="false"><defs><filter id="rn-goo" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"/></filter></defs>
      <g filter="url(#rn-goo)"></g></svg>
    <div class="rn-dial" aria-hidden="true"><i class="rn-ticks"></i><i class="rn-needle"></i></div>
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
    SECS.forEach(([id], i) => { if (id === 'top') return; const s = sec(id); if (s && s.getBoundingClientRect().top + scrollY <= y) c = i; });
    cur = c; num.textContent = two(c);
    const max = document.documentElement.scrollHeight - innerHeight;
    fill.style.transform = `scaleY(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    if (!active) mark(c, false);
  };

  // ---- radyo sesi: yalnızca gezgine dokunulurken. Kısık bir parazit, kadran döndükçe ince tıkırtılar, bölüm geçişinde
  // yumuşak bir tık ve bırakınca istasyonu bulmuş gibi kısa, kısık iki nota. Çevirme hızı parazitin şiddetini belirler.
  const R = { ctx: null, out: null, hiss: null, hissG: null, tone: null, toneG: null, lastTick: 0, on: false };
  const AC = window.AudioContext || window.webkitAudioContext;
  // ortak ses tercihi: ziyaretçi sesi bilerek kapattıysa ('0') radyo da susar; hiç seçmediyse ya da açtıysa çalar
  const muted = () => { try { return localStorage.getItem('gs-snake-sound') === '0'; } catch (er) { return false; } };
  const rWake = () => {
    if (!AC || calm.matches || muted()) return null;
    try {
      if (!R.ctx) {
        const c = R.ctx = new AC();
        R.out = c.createGain(); R.out.gain.value = 0.9;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
        R.out.connect(lp); lp.connect(c.destination);
        // parazit: sürekli dönen gürültü tamponu, bant geçiren süzgeçle radyo hışırtısına benzetilir
        const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        let b = 0; for (let i = 0; i < len; i++) { b = 0.86 * b + 0.14 * (Math.random() * 2 - 1); d[i] = b * 2.2; }
        R.noise = buf;
      }
      if (R.ctx.state !== 'running') R.ctx.resume();
      return R.ctx;
    } catch (er) { return null; }
  };
  const rStart = () => {
    const c = rWake(); if (!c || R.on) return; R.on = true;
    const t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = R.noise; src.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.6;
    R.hissG = c.createGain(); R.hissG.gain.setValueAtTime(0, t); R.hissG.gain.linearRampToValueAtTime(0.010, t + 0.18);
    src.connect(bp); bp.connect(R.hissG); R.hissG.connect(R.out); src.start(t); R.hiss = src; R.bp = bp;
    // ayar ıslığı: kadran döndükçe perdesi kayan çok kısık bir ton
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 520;
    R.toneG = c.createGain(); R.toneG.gain.value = 0;
    o.connect(R.toneG); R.toneG.connect(R.out); o.start(t); R.tone = o;
  };
  const rStop = () => {
    if (!R.on || !R.ctx) return; R.on = false;
    const t = R.ctx.currentTime, h = R.hiss, o = R.tone;
    R.hissG.gain.cancelScheduledValues(t); R.hissG.gain.setTargetAtTime(0, t, 0.08);
    R.toneG.gain.cancelScheduledValues(t); R.toneG.gain.setTargetAtTime(0, t, 0.05);
    setTimeout(() => { try { h.stop(); o.stop(); } catch (er) {} }, 600);
  };
  // hız (piksel/kare) ve kadran konumu (0–1) → parazit şiddeti ve ıslık perdesi
  const rTurn = (speed, pos) => {
    if (!R.on) return; const c = R.ctx, t = c.currentTime, v = Math.min(1, speed / 28);
    R.hissG.gain.setTargetAtTime(0.010 + 0.032 * v, t, 0.05);
    R.bp.frequency.setTargetAtTime(1300 + 900 * pos, t, 0.06);
    R.tone.frequency.setTargetAtTime(380 + 520 * pos, t, 0.04);
    R.toneG.gain.setTargetAtTime(0.0045 * v, t, 0.06);
  };
  const rTick = (strong) => {
    const c = R.ctx; if (!c || !R.on) return; const t = c.currentTime;
    if (!strong && performance.now() - R.lastTick < 28) return; R.lastTick = performance.now();
    const src = c.createBufferSource(); src.buffer = R.noise;
    const hp = c.createBiquadFilter(); hp.type = strong ? 'bandpass' : 'highpass'; hp.frequency.value = strong ? 900 : 3200; if (strong) hp.Q.value = 1.4;
    const g = c.createGain(); const peak = strong ? 0.11 : 0.035;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0008, t + (strong ? 0.05 : 0.018));
    src.connect(hp); hp.connect(g); g.connect(R.out); src.start(t, Math.random()); src.stop(t + 0.07);
  };
  const rLock = () => {
    const c = R.ctx; if (!c) return; const t = c.currentTime + 0.02;
    [[660, 0], [990, 0.075]].forEach(([f, dt]) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.035, t + dt + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + dt + 0.22);
      o.connect(g); g.connect(R.out); o.start(t + dt); o.stop(t + dt + 0.25);
    });
  };

  // ---- ses düğmesi: gezgin açıkken (ve kapandıktan sonra kısa bir süre) şeridin üstünde görünür
  const sb = document.createElement('button');
  sb.type = 'button'; sb.className = 'rn-snd';
  const ICON_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg>';
  const ICON_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none"/></svg>';
  const sbUI = () => {
    const off = muted();
    sb.innerHTML = off ? ICON_OFF : ICON_ON;
    sb.setAttribute('aria-pressed', String(!off));
    sb.setAttribute('aria-label', off ? (en ? 'Sound off. Turn on' : 'Ses kapalı. Aç') : (en ? 'Sound on. Turn off' : 'Ses açık. Kapat'));
  };
  // simge kalıcıdır (şeridin parçası); gezgin açıkken belirginleşir
  const sbShow = () => { sbUI(); sb.classList.toggle('lit', active); };
  sb.addEventListener('click', () => {
    const turnOn = muted();
    if (window.__gsSetSound) window.__gsSetSound(turnOn);
    else try { localStorage.setItem('gs-snake-sound', turnOn ? '1' : '0'); } catch (er) {}
    if (!turnOn) rStop();
    sbShow();
  });
  document.body.append(sb); sbUI(); window.__gsSoundUI = sbUI;
  addEventListener('storage', (e) => { if (e.key === 'gs-snake-sound') sbUI(); });

  // ---- radyo kadranı: dokununca ölçek çizgileri belirir, ibre parmağı izler; bırakınca ibre en yakın bölüme
  // hafifçe taşıp geri gelerek oturur (istasyonu bulmuş gibi), seçilen ad kısa bir an parlar
  const dial = nav.querySelector('.rn-dial');
  const navY = (y) => y - nav.getBoundingClientRect().top;
  const needle = (y, snap) => {
    vY = snap ? null : y;
    dial.classList.toggle('snap', !!snap);
    nav.style.setProperty('--ny', `${navY(y).toFixed(1)}px`);
  };
  let tickOff = 0, lastY = null;
  const turn = (y) => {             // kadran ölçeği parmağın tersine kayar, çevirme tuşu gibi
    if (lastY !== null) {
      const before = Math.floor(tickOff / 7);
      tickOff -= (y - lastY) * 0.8; nav.style.setProperty('--tk', `${tickOff.toFixed(1)}px`);
      if (Math.floor(tickOff / 7) !== before) rTick(false);   // her ölçek çizgisi geçişinde ince tıkırtı
      const box = nav.getBoundingClientRect();
      rTurn(Math.abs(y - lastY), Math.min(1, Math.max(0, (y - box.top) / box.height)));
    }
    lastY = y;
  };
  const lock = (i) => {
    const a = items[i]; if (!a) return;
    a.classList.remove('lock'); void a.offsetWidth; a.classList.add('lock'); rLock();
    if (navigator.vibrate) try { navigator.vibrate([4, 40, 8]); } catch (er) {}
  };
  const centerOf = (i) => { const r = items[i].getBoundingClientRect(); return r.top + r.height / 2; };
  // açılış / kapanış: gölge parmağın değdiği noktadan büyür (kapanırken oraya toplanır); adlar o noktadan uzaklığına göre
  // sırayla kayarak gelir (kapanırken sırayla çekilir)
  let animT = 0;

  // ---- venom: bulanık gölge yerine kenardan sızan, canlı gibi dalgalanan siyah sıvı. Her bölüm adının arkasına
  // bir damla uzanır (yazı okunur kalır), parmağın olduğu yerde kenar şişer; kapanınca sıvı kenara geri çekilir.
  const VN = 'http://www.w3.org/2000/svg';
  const vg = nav.querySelector('.rn-venom g');
  const mk = (tag) => { const el = document.createElementNS(VN, tag); vg.appendChild(el); return el; };
  const vBase = mk('rect'), vFinger = mk('ellipse');
  const vDrops = items.map(() => ({ neck: mk('rect'), body: mk('ellipse') }));
  let vRaf = 0, vT0 = 0, vOpen = false, vY = null;
  const vEase = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
  const vFrame = (now) => {
    const nb = nav.getBoundingClientRect(), W = nb.width, still = calm.matches;
    const el = (now - vT0) / 1000, wob = (k, a) => (still ? 0 : Math.sin(now / 1000 * 2.6 + k * 1.7) * a);
    let alive = vOpen;
    const cs = centers();
    // kenar gövdesi
    const prog0 = vOpen ? vEase(el / 0.32) : 1 - vEase(el / 0.34);
    const top = cs[0] - nb.top - 26, bot = cs[cs.length - 1] - nb.top + 26;
    const bw = 16 * prog0 + wob(9, 1.2);
    vBase.setAttribute('x', W - bw); vBase.setAttribute('width', Math.max(0, bw + 20));
    vBase.setAttribute('y', top); vBase.setAttribute('height', bot - top); vBase.setAttribute('rx', 10);
    if (prog0 > 0.001) alive = true;
    // parmak şişkinliği
    const fy = (vY != null ? vY : (cs[hot >= 0 ? hot : cur])) - nb.top;
    const fr = (34 + wob(3, 2.5)) * prog0;
    vFinger.setAttribute('cx', W + 6); vFinger.setAttribute('cy', fy); vFinger.setAttribute('rx', fr); vFinger.setAttribute('ry', fr * 1.25);
    // her ada uzanan damla
    items.forEach((a, k) => {
      const d = +(a.style.getPropertyValue('--d') || 0), f = +(a.style.getPropertyValue('--f') || 0);
      const t = vOpen ? el - d * 0.045 : el - (5 - d) * 0.028;
      const p = vOpen ? vEase(t / 0.42) : 1 - vEase(t / 0.3);
      if (p > 0.001) alive = true;
      const r = a.querySelector('.rn-t').getBoundingClientRect();
      const cy = cs[k] - nb.top, halfW = (r.width / 2 + 14) * p, cx = (r.left + r.width / 2) - nb.left + (1 - p) * (W - r.left + nb.left);
      const D = vDrops[k];
      D.body.setAttribute('cx', cx); D.body.setAttribute('cy', cy + wob(k, 1.5));
      D.body.setAttribute('rx', Math.max(0, halfW + wob(k + 3, 3))); D.body.setAttribute('ry', Math.max(0, (16 + 5 * f + wob(k + 6, 1.4)) * p));
      const nh = (7 + 7 * f + wob(k + 1, 1.5)) * p;
      D.neck.setAttribute('x', cx); D.neck.setAttribute('width', Math.max(0, W - cx + 10));
      D.neck.setAttribute('y', cy - nh / 2); D.neck.setAttribute('height', Math.max(0, nh));
    });
    vRaf = alive ? requestAnimationFrame(vFrame) : 0;
  };
  const venom = (open) => {
    vOpen = open; vT0 = performance.now();
    if (!vRaf) vRaf = requestAnimationFrame(vFrame);
  };
  const stage = (y) => {
    if (y != null) nav.style.setProperty('--oy', `${navY(y).toFixed(1)}px`);
    const oy = y != null ? y : centerOf(hot >= 0 ? hot : cur);
    const cs = centers(), gap = cs.length > 1 ? (cs[cs.length - 1] - cs[0]) / (cs.length - 1) : 50;
    items.forEach((a, k) => a.style.setProperty('--d', Math.abs(cs[k] - oy) / gap));
    nav.classList.add('anim'); clearTimeout(animT); animT = setTimeout(() => nav.classList.remove('anim'), 650);
  };
  const show = (y) => {
    clearTimeout(hideT);
    if (!active) stage(y);
    if (!active) venom(true);
    active = true; nav.classList.add('on'); rail.setAttribute('aria-expanded', 'true');
    window.__gsQuiet = true;
    sbShow();
  };
  const hide = (delay = 0) => {
    clearTimeout(hideT);
    hideT = setTimeout(() => {
      stage(null); venom(false); vY = null;
      active = false; nav.classList.remove('on'); rail.setAttribute('aria-expanded', 'false'); hot = -1; mark(cur, false);
      setTimeout(() => { if (!active) window.__gsQuiet = false; }, 400);
      sbShow();
    }, delay);
  };

  // ---- akıcı kaydırma: sayfa parmağı sürekli izler (bölümler arasında da ara konumlardan geçer), yumuşak bir yayla
  // hedefe yaklaşır; bırakınca en yakın bölümün başına oturur. Ani atlama yok
  const topOf = (i) => {
    if (SECS[i][0] === 'top') return 0;
    const s = sec(SECS[i][0]); if (!s) return 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    // sabit üst menünün altında kalmasın: bölümün başlığı menünün hemen altında görünsün
    const head = document.querySelector('.nav'), hb = head ? head.getBoundingClientRect().bottom : 0;
    const pad = Math.max(hb, parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 8;
    // bölümün kendi üst boşluğu farklı olabilir: hizalama başlık satırına (■ 04 …) göre yapılır, hepsi aynı yerde durur
    // konum, beliriş animasyonunun geçici kaydırmasından etkilenmesin diye offsetTop zinciriyle ölçülür
    const k = s.querySelector('.kicker') || s;
    let y = 0; for (let el = k; el; el = el.offsetParent) y += el.offsetTop;
    return Math.min(max, Math.max(0, y - pad));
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
    if (id !== 'top' && !document.getElementById(id)) { location.href = `${home}#${id}`; return; }
    aim(topOf(i));
  };
  // parmağın yüksekliği → sürekli konum (0 = ilk bölüm, 4 = son bölüm; aradaki değerler ara konum)
  // parmağın yüksekliği → sürekli konum. Ad merkezleri sırayla bölüm başlarına karşılık gelir; listenin alt kenarı sayfanın
  // en sonuna. Böylece tek hareketle sayfanın başından sonuna kadar kaydırılabilir
  const ENDK = SECS.length;                     // sanal son nokta: sayfanın sonu
  const fracAt = (y) => {
    const cs = centers(), box = nav.querySelector('.rn-items').getBoundingClientRect();
    const pts = [...cs, Math.max(cs[cs.length - 1] + 1, box.bottom - 4)];
    if (y <= pts[0]) return 0; if (y >= pts[pts.length - 1]) return ENDK;
    for (let k = 0; k < pts.length - 1; k++) if (y <= pts[k + 1]) return k + (y - pts[k]) / (pts[k + 1] - pts[k]);
    return ENDK;
  };
  const scrollFor = (f) => { const a = Math.floor(f), b = Math.min(tops.length - 1, a + 1); return tops[a] + (tops[b] - tops[a]) * (f - a); };
  const indexAt = (y) => Math.min(SECS.length - 1, Math.round(fracAt(y)));

  // ---- tek hareket: bas, kaydır, bırak
  let pid = null, sy = 0, moved = false, onItems = false, atEnd = false;
  const down = (e) => {
    if (e.button > 0) return;
    pid = e.pointerId; sy = e.clientY; moved = false; atEnd = false; onItems = e.currentTarget !== rail;
    try { e.currentTarget.setPointerCapture(pid); } catch (er) {}
    tops = [...SECS.map((_, i) => topOf(i)), Math.max(0, document.documentElement.scrollHeight - innerHeight)];
    show(e.clientY); lastY = e.clientY; rStart();
    if (onItems) { const i = indexAt(e.clientY); hot = i; mark(i, e.clientY); needle(e.clientY, false); if (local) jump(i); }
    else { mark(cur, false); needle(centerOf(cur), true); }
  };
  const move = (e) => {
    if (e.pointerId !== pid) return;
    if (!moved && Math.abs(e.clientY - sy) < 6) return;
    moved = true;
    const f = fracAt(e.clientY), i = Math.min(SECS.length - 1, Math.round(f));
    atEnd = f > SECS.length - 0.5;
    mark(i, e.clientY); needle(e.clientY, false); turn(e.clientY);
    if (local) aim(scrollFor(f));
    if (i !== hot) { hot = i; rTick(true); if (navigator.vibrate) try { navigator.vibrate(5); } catch (er) {} }
  };
  const up = (e) => {
    if (e.pointerId !== pid) return; pid = null; lastY = null; rStop();
    if (hot >= 0 && (moved || onItems)) { needle(atEnd ? centerOf(SECS.length - 1) + 40 : centerOf(hot), true); lock(hot); }
    if (!local) { if (hot >= 0 && (moved || onItems)) jump(hot); return; }
    if (moved && hot >= 0) aim(atEnd ? tops[ENDK] : tops[hot]);      // bırakınca en yakın bölümün başına (ya da sayfanın sonuna) oturur
    else if (raf === 0 && goal === null) { /* yalnızca dokunuş */ }
    // yalnızca şeride dokunuldu: adlar 2,5 sn görünür kalır, istenen ada dokunulabilir. Kaydırıldıysa hemen söner
    hide(moved || onItems ? 450 : 2500);
  };
  for (const el of [rail, nav.querySelector('.rn-items')]) {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) { pid = null; rStop(); hide(450); } });
    // dokunmatikte ayrıca üretilen tıklama ve kaydırma olmasın (alttaki sayfaya düşmesin)
    el.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
  // klavye / ekran okuyucu
  rail.addEventListener('click', (e) => {
    if (e.detail !== 0) return;
    show(centerOf(cur)); items.forEach((a) => { a.tabIndex = 0; }); items[cur].focus();
  });
  items.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); if (e.detail === 0) { jump(i); hide(0); rail.focus(); } }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && active) { hide(0); rail.focus(); } });
  nav.addEventListener('focusout', () => setTimeout(() => {
    if (!nav.contains(document.activeElement)) { items.forEach((a) => { a.tabIndex = -1; }); if (pid === null) hide(300); }
  }, 0));

  addEventListener('scroll', track, { passive: true }); addEventListener('resize', track); track();
})();
