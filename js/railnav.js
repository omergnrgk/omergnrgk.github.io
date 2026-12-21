// Mobil bölüm gezgini: sağ kenardaki ince şeride basılıp parmak yukarı aşağı kaydırıldıkça sayfa, parmağın üstündeki
// bölüme anında kayar. Açılan pencere yok: dokunulan yerde sağ kenarda yuvarlak, hafif koyu bir gölge ve bölüm adları belirir.
// Tüm etkileşim tek bir dokunuş hareketi içinde, tek bir sabit öğe üzerinde olur; tarayıcının ayrıca ürettiği tıklama kapatılır.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const en = (document.documentElement.lang || 'tr').startsWith('en');
  const home = en ? 'en.html' : 'index.html';
  // ambalaj sayfasında bölümler ürünlerdir (01–04); ana sayfada sayfanın bölümleri
  const pack = !!document.getElementById('k0');
  const SECS = pack ? [
    ['top', en ? 'Top' : 'Başa dön'],
    ['k0', en ? 'Chocolate' : 'Çikolata'],
    ['k1', en ? 'Speaker' : 'Hoparlör'],
    ['k2', en ? 'Thermal cup' : 'Termos'],
    ['k3', en ? 'Thermal cup · Black' : 'Termos · Siyah'],
  ] : [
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
  // bölümlerin sayfadaki yerleri yalnızca düzen değişince ölçülür; kaydırırken ölçüm yapılmaz, yalnızca değişen yazılır
  let secTops = [], maxS = 1, lastC = -1, lastF = '';
  const remeasure = () => {
    secTops = SECS.map(([id]) => { if (id === 'top') return 0; const s = sec(id); return s ? s.getBoundingClientRect().top + scrollY : Infinity; });
    maxS = document.documentElement.scrollHeight - innerHeight; lastC = -1; paintTrack();
  };
  const paintTrack = () => {
    const y = scrollY + innerHeight * 0.4; let c = 0;
    secTops.forEach((t, i) => { if (i && t <= y) c = i; });
    cur = c;
    if (c !== lastC) { lastC = c; num.textContent = two(c); if (!active) mark(c, false); }
    const f = `scaleY(${maxS > 0 ? Math.min(1, scrollY / maxS).toFixed(4) : 0})`;
    if (f !== lastF) { lastF = f; fill.style.transform = f; }
  };
  let tr = 0;
  const track = () => { if (!tr) tr = requestAnimationFrame(() => { tr = 0; paintTrack(); }); };
  let rmT = 0; const reTrack = () => { cancelAnimationFrame(rmT); rmT = requestAnimationFrame(remeasure); };
  if ('ResizeObserver' in window) new ResizeObserver(reTrack).observe(document.body);
  addEventListener('load', reTrack);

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
  // Tarayıcılar sesi ancak bir dokunuş bittikten sonra açar (basılı tutmak sayılmaz). Ses bağlamı henüz açılmamışsa
  // bu dokunuşta hiç ses planlanmaz: aksi hâlde biriken sesler parmak kalkınca bir anda patlar.
  const rStart = () => {
    const c = rWake(); R.live = false; if (!c || R.on || c.state !== 'running') return; R.on = true; R.live = true;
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
    const c = R.ctx; if (!c || !R.live || c.state !== 'running') return; const t = c.currentTime + 0.02;
    [[660, 0], [990, 0.075]].forEach(([f, dt]) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.035, t + dt + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + dt + 0.22);
      o.connect(g); g.connect(R.out); o.start(t + dt); o.stop(t + dt + 0.25);
    });
  };

  // sayfadaki ilk dokunuş / tık / tuşta ses bağlamı sessizce açılır; böylece gezgine ilk basışta da ses hazır olur
  const unlock = () => { if (rWake() && R.ctx.state === 'running') ['pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => removeEventListener(ev, unlock, true)); };
  ['pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => addEventListener(ev, unlock, { capture: true, passive: true }));

  // koyu gölge üstteki buzlu menünün altına taşmasın: iki bulanıklık (backdrop-filter) üst üste binince hızlı kaydırmada
  // menünün içinde beyaz bir kenar çizgisi beliriyordu. Gölge, menünün alt kenarında kesilir.
  const glow = nav.querySelector('.rn-glow');
  const clipGlow = () => {
    const head = document.querySelector('.nav'), hb = head ? head.getBoundingClientRect().bottom : 0;
    const gt = nav.getBoundingClientRect().top + glow.offsetTop;
    glow.style.clipPath = hb > gt ? `inset(${Math.ceil(hb - gt)}px 0 0 0)` : '';
  };
  addEventListener('resize', clipGlow, { passive: true });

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
  // gölge merkezi parmağa yumuşakça kayar (her karede hedefe doğru yaklaşır; ani sıçrama yok)
  let gyCur = null, gyGoal = 0, gyRaf = 0, gyLast = 0;
  const gyStep = (now) => {
    const dt = Math.min(64, now - (gyLast || now)); gyLast = now;
    gyCur += (gyGoal - gyCur) * (calm.matches ? 1 : 1 - Math.exp(-dt / 130));
    if (Math.abs(gyGoal - gyCur) < 0.3) gyCur = gyGoal;
    nav.style.setProperty('--gy', `${gyCur.toFixed(1)}px`);
    gyRaf = gyCur !== gyGoal ? requestAnimationFrame(gyStep) : 0;
  };
  const glide = (to) => {
    gyGoal = to;
    if (gyCur === null || !active) { gyCur = to; nav.style.setProperty('--gy', `${to.toFixed(1)}px`); return; }
    if (!gyRaf) { gyLast = 0; gyRaf = requestAnimationFrame(gyStep); }
  };
  const needle = (y, snap) => {
    dial.classList.toggle('snap', !!snap);
    nav.style.setProperty('--ny', `${navY(y).toFixed(1)}px`);
    glide(navY(y) + 110);                                              // koyu gölgenin merkezi başparmağı izler
  };
  // ölçek çizgileri: her biri, birbirine yayla bağlı küçük bir dil (tel) gibi davranır. İbre bir çizginin üstünden geçince
  // o çizgi çekilip bırakılmış gibi titreşir, titreşim komşularına dalga olarak yayılır ve sürtünmeyle söner (sönümlü yay).
  // Rastgele kıpırtı yok: hareket yalnızca dokunuştan doğar. Android'de her çekişte çok kısa bir dokunsal titreşim de var.
  const tickBox = dial.querySelector('.rn-ticks'), TG = 7;
  let ticks = [], U = [], V = [], tickOff = 0, lastY = null, tRaf = 0, tLast = 0, prevNeedle = null, lastBuzz = 0, lastStrong = 0;
  const buzz = (ms) => { if (!navigator.vibrate || calm.matches) return; lastBuzz = performance.now(); try { navigator.vibrate(ms); } catch (er) {} };
  // güçlü titreşim: ibre bir bölüm (bağlantı) çizgisine geldiğinde; çizgiler de daha sert çekilir
  const strongHit = () => { lastStrong = performance.now(); buzz(22); tickWake(420); };
  const K = 2600, C = 1400, DMP = 7.5;                              // sertlik, komşu bağı, sönüm
  const buildTicks = () => {
    const h = tickBox.clientHeight || 300, n = Math.ceil(h / TG) + 2;
    if (ticks.length === n) return;
    tickBox.innerHTML = ''; ticks = []; U = new Float32Array(n); V = new Float32Array(n);
    for (let k = 0; k < n; k++) { const t = document.createElement('b'); t.style.top = `${(k - 1) * TG}px`; tickBox.appendChild(t); ticks.push(t); }
  };
  const needleInBox = () => {
    const ny = parseFloat(nav.style.getPropertyValue('--ny')) || 0;
    return nav.getBoundingClientRect().top + ny - tickBox.getBoundingClientRect().top;
  };
  const pluck = (k, amt) => { if (k >= 0 && k < V.length) V[k] += amt; };
  const strike = (amt) => {                                         // ibrenin olduğu yere vuruş (açılış, istasyon bulma)
    const off = ((tickOff % TG) + TG) % TG, k = Math.round((needleInBox() - off) / TG) + 1;
    pluck(k, amt); pluck(k - 1, amt * 0.6); pluck(k + 1, amt * 0.6);
  };
  const tickFrame = (now) => {
    const dt = Math.min(1 / 30, (now - (tLast || now)) / 1000 || 1 / 60); tLast = now;
    const off = ((tickOff % TG) + TG) % TG, nY = needleInBox(), n = ticks.length;
    // ibre bir çizginin üstünden geçtiyse o çizgiyi çek (hız kadar)
    if (prevNeedle !== null && Math.abs(nY - prevNeedle) > 0.5) {
      const lo = Math.min(nY, prevNeedle), hi = Math.max(nY, prevNeedle), sp = Math.min(1, Math.abs(nY - prevNeedle) / 18);
      let crossed = false;
      for (let k = 0; k < n; k++) { const y = (k - 1) * TG + off; if (y >= lo && y < hi) { pluck(k, 150 * sp * (nY > prevNeedle ? 1 : -1)); crossed = true; } }
      // zayıf titreşim: sıradan radyo çizgisi geçişi (bölüm geçişindeki güçlü titreşimle çakışmasın)
      if (crossed && pid !== null && now - lastBuzz > 45 && now - lastStrong > 120) buzz(4);
    }
    prevNeedle = nY;
    // yay zinciri (iki alt adım: kararlı kalsın)
    let energy = 0;
    for (let sub = 0; sub < 2; sub++) {
      const h = dt / 2;
      for (let k = 0; k < n; k++) {
        const l = k > 0 ? U[k - 1] : 0, r = k < n - 1 ? U[k + 1] : 0;
        V[k] += (-K * U[k] + C * (l + r - 2 * U[k]) - DMP * V[k]) * h;
      }
      for (let k = 0; k < n; k++) { U[k] += V[k] * h; }
    }
    for (let k = 0; k < n; k++) {
      energy += Math.abs(U[k]) + Math.abs(V[k]) * 0.01;
      const y = (k - 1) * TG + off, d = (y - nY) / 40, near = Math.exp(-d * d);
      const len = 5 + near * 3 + (calm.matches ? 0 : U[k]);      // çizgi boyu: taban + ibre yakını + titreşim
      ticks[k].style.transform = `translateY(${off.toFixed(1)}px) scaleX(${Math.max(0.25, len / 9).toFixed(3)})`;
      ticks[k].style.opacity = (0.45 + 0.55 * Math.min(1, near + Math.abs(U[k]) / 6)).toFixed(2);
    }
    tRaf = (active || energy > 0.05) ? requestAnimationFrame(tickFrame) : 0;
    if (!tRaf) { prevNeedle = null; tLast = 0; }
  };
  const tickWake = (hit = 0) => { buildTicks(); if (hit) strike(hit); if (!tRaf) { tLast = 0; tRaf = requestAnimationFrame(tickFrame); } };
  const turn = (y) => {             // kadran ölçeği parmağın tersine kayar, çevirme tuşu gibi
    if (lastY !== null) {
      const before = Math.floor(tickOff / 7);
      tickOff -= (y - lastY) * 0.8;
      tickWake(0);
      if (Math.floor(tickOff / 7) !== before) rTick(false);   // her ölçek çizgisi geçişinde ince tıkırtı
      const box = nav.getBoundingClientRect();
      rTurn(Math.abs(y - lastY), Math.min(1, Math.max(0, (y - box.top) / box.height)));
    }
    lastY = y;
  };
  const lock = (i) => {
    const a = items[i]; if (!a) return;
    a.classList.remove('lock'); void a.offsetWidth; a.classList.add('lock'); rLock(); tickWake(260);
    if (navigator.vibrate) try { navigator.vibrate([4, 40, 8]); } catch (er) {}
  };
  const centerOf = (i) => { const r = items[i].getBoundingClientRect(); return r.top + r.height / 2; };
  // açılış / kapanış: gölge parmağın değdiği noktadan büyür (kapanırken oraya toplanır); adlar o noktadan uzaklığına göre
  // sırayla kayarak gelir (kapanırken sırayla çekilir)
  let animT = 0;
  const stage = (y) => {
    if (y != null) nav.style.setProperty('--oy', `${navY(y).toFixed(1)}px`);
    const oy = y != null ? y : centerOf(hot >= 0 ? hot : cur);
    const cs = centers(), gap = cs.length > 1 ? (cs[cs.length - 1] - cs[0]) / (cs.length - 1) : 50;
    items.forEach((a, k) => a.style.setProperty('--d', Math.abs(cs[k] - oy) / gap));
    nav.classList.add('anim'); clearTimeout(animT); animT = setTimeout(() => nav.classList.remove('anim'), 650);
  };
  const show = (y) => {
    clearTimeout(hideT);
    if (!active) { stage(y); gyCur = null; }
    requestAnimationFrame(() => tickWake(120));
    clipGlow();
    active = true; nav.classList.add('on'); rail.setAttribute('aria-expanded', 'true');
    window.__gsQuiet = true;
    sbShow();
  };
  const hide = (delay = 0) => {
    clearTimeout(hideT);
    hideT = setTimeout(() => {
      stage(null);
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
    if (i !== hot) { hot = i; rTick(true); strongHit(); }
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

  addEventListener('scroll', track, { passive: true }); addEventListener('resize', reTrack); remeasure();
})();
