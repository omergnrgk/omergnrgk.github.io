{
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hasGsap = false; // GSAP aşağıda sayfayı bekletmeden yüklenir

  /* ================= DİL (TR / EN) ================= */
  const EN = {
    nav1: 'Work', nav2: 'About', nav3: 'Services', nav4: 'Start a project',
    cta1: 'Explore the work',
    'w-title': 'Selected work',
    w1: 'Nomad Chocolate', w2: 'Nomad Portable Speaker', w3: 'Nomad Thermal Cup', w4: 'Nomad Thermal Cup · Black',
    'w4-d': 'A second box for the same thermal cup. The square letters of the tiny logo were enlarged and spread across the surface; black blocks and kraft gaps wrap the box like a maze. A diver figure carries on the line\u2019s theme of movement.', 'w4-tags': 'Concept · Product box · Typography',
    'w4-alt': 'tiny Nomad thermal cup box, black design: black blocks derived from the logo and a diver figure',
    'w1-d': 'A seven-piece chocolate made for sharing. A one-colour mountain and paraglider scene on kraft paper.',
    'w2-d': 'Shipping box for a portable speaker. A motorcycle rider and a sound wave drawn in dots.',
    'w3-d': 'Box for a thermal cup that keeps drinks hot or cold. A kayaker paddling through splashing water.',
    'w1-tags': 'Concept · Packaging · Illustration', 'w2-tags': 'Concept · Shipping box · Illustration', 'w3-tags': 'Concept · Product box · Illustration',
    'w1-alt': 'tiny Nomad chocolate wrapper: black mountain and paraglider illustration on kraft paper',
    'w2-alt': 'tiny Nomad portable speaker box: motorcycle rider and a dotted sound wave',
    'w3-alt': 'tiny Nomad thermal cup box: kayaker paddling through splashing water',
    'c1-cat': 'Packaging design', 'c1-type': 'Concept', 'c1-t': 'tiny — Nomad product line',
    'pg-back': 'All work', 'pg-d': 'Turn each of the four boxes in any direction and see how they unfold. Click a box or choose "Inspect in 3D"; use the wheel to zoom and the unfold slider to open and close it.', 'pg-d-t': 'Turn each of the four boxes in any direction and see how they unfold. Tap a box or choose "Inspect in 3D"; pinch with two fingers to zoom and use the unfold slider to open and close it.',
    'f-note': 'Your name and email are used only to reply to you and are never shared. The form is sent via Formspree.',
    'w-more': 'All work on Behance',
    's-title': 'Services',
    s1: 'Brand identity', s1p: 'Logo, logotype, colour and type system, brand guidelines.',
    s2: 'Packaging design', s2p: 'Boxes, labels and shipping packaging; print-ready files.',
    s3: 'Web design & coding', s3p: 'Designed in Figma, built fast and easy to manage with HTML/CSS/JS or WordPress.',
    s4: 'Social media & marketing', s4p: 'Post templates, campaign visuals, brochures and catalogues.',
    'a-title': 'About', 'a-role': 'Graphic Designer',
    'a-quote': '“To design is to transform prose into poetry.”',
    'a-body': 'To me, good design says what a brand wants to say in the shortest, clearest way. I strip away the excess, focus on the essence and shape it into something people remember.',
    'p-title': 'How I work',
    p1: 'Meet', p1p: 'I listen to your business, your customers and your goals. We write a short brief.',
    p2: 'Direction', p2p: 'Research and two or three design directions. We pick one together.',
    p3: 'Design', p3p: 'I develop the chosen direction in full and work through revisions.',
    p4: 'Delivery', p4p: 'Print- and web-ready files, with usage notes.',
    'c-kicker': 'Contact', 'c-title': 'Got a project?', 'c-lead': 'Fill in the form or send an email directly.', 'c-copy': 'Copy address',
    'f-consent': 'I have read the privacy notice and consent to my message being sent via Formspree (USA).', 'f-priv': 'Privacy notice', priv: 'Privacy', 'f-name': 'Your name', 'f-mail': 'Email', 'f-svc': 'Subject', 'f-other': 'Other', 'k-mk-t': 'Brand identity', 'k-mk-l1': 'Logo and logotype', 'k-mk-l2': 'Colour and type system', 'k-mk-l3': 'Brand guidelines', 'k-mk-d': 'I turn what a brand wants to say into a mark people recognise at a glance. Work for this folder is on its way.', 'k-mk-ph': 'New work on the way', 'k-mk-a': 'Start a project', 'k-am-t': 'Packaging design', 'k-am-l1': 'tiny — Nomad product series', 'k-am-l2': 'Concept · 4 boxes', 'k-am-l3': '3D view and dielines', 'k-am-d': 'A four-box product series in kraft textures and single-colour illustration. Turn each box in 3D and unfold its dieline.', 'k-am-a': 'Inspect in 3D', 'k-wb-t': 'Web design', 'k-wb-l1': 'Designed in Figma', 'k-wb-l2': 'HTML, CSS and JavaScript', 'k-wb-l3': 'WordPress', 'k-wb-d': 'Fast, manageable sites made for the brand. The site you are browsing is this folder’s first example.', 'k-wb-ph': 'New work on the way', 'k-wb-a': 'Start a project', 'k-sm-t': 'Social media', 'k-sm-l1': 'Post templates', 'k-sm-l2': 'Campaign visuals', 'k-sm-l3': 'Brochures and catalogues', 'k-sm-d': 'Visuals that stop the scroll and speak in the brand’s voice. Work for this folder is on its way.', 'k-sm-ph': 'New work on the way', 'k-sm-a': 'Start a project', 'f-when': 'When would you like to start?', 'f-w1': 'Right away', 'f-w2': 'In 1–2 months', 'f-w3': 'Just exploring ideas', 'f-msg': 'Your message', 'f-send': 'Send',
    top: 'Back to top ↑',
     'insp-k': '3D view', 'insp-photo': 'See the photo', 'insp-hint': 'Drag: turn · Wheel, + − or two fingers: zoom · Shift + wheel: open / close the box · Double-click: reset · Esc: close', 'insp-unfold': 'Dieline', 'fc-on': 'Front', 'fc-arka': 'Back', 'fc-sol': 'Left', 'fc-sag': 'Right', 'fc-ust': 'Top', 'fc-alt': 'Bottom', 'p-insp': 'Inspect in 3D', 'p-photo': 'Photo', kicker2: 'Günergök Studio', h1b: 'Graphic design', h2b: 'studio.', lead2: 'Brand identity, packaging, web and social media design. For small businesses, new brands and independent shops.', ph1: 'The snake from the logo is roaming.', ph2: 'Steer it with the arrow keys and collect the services.', ph3: 'Esc: let go', 'sn-score': 'Score', 'sn-best': 'Best', 'sn-play': 'Play',
  };
  const MSG = {
    tr: { copied: 'Adres kopyalandı.', copyFail: 'Kopyalanamadı: ', sending: 'Gönderiliyor…', sent: 'Teşekkürler, mesajın ulaştı. En kısa sürede dönüş yapacağım.', fail: 'Gönderilemedi. Lütfen grafikkomer@gmail.com adresine e-posta gönder.', langBtn: 'EN', langAria: 'Switch to English' },
    en: { copied: 'Address copied.', copyFail: 'Could not copy: ', sending: 'Sending…', sent: 'Thanks, your message arrived. I will get back to you soon.', fail: 'Could not send. Please email grafikkomer@gmail.com.', langBtn: 'TR', langAria: 'Türkçeye geç' }
  };
  // en.html önceden İngilizce üretilir; Türkçe metinler window.__TR içinde gelir
  const PRE_EN = !!window.__TR;
  const TR = window.__TR || {};
  if (!PRE_EN) {
    document.querySelectorAll('[data-i18n]').forEach((el) => { TR[el.dataset.i18n] = el.textContent; });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => { TR[el.dataset.i18nAlt] = el.alt; });
  }
  let lang = PRE_EN ? 'en' : 'tr';
  const langBtn = document.querySelector('.lang');
  const setLang = (l) => {
    lang = l;
    const d = l === 'en' ? EN : TR;
    document.documentElement.lang = l;
    document.querySelectorAll('[data-i18n]').forEach((el) => { const v = d[el.dataset.i18n]; if (v != null) el.textContent = v; });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => { const v = d[el.dataset.i18nAlt]; if (v != null) el.alt = v; });
    langBtn.textContent = MSG[l].langBtn;
    langBtn.setAttribute('aria-label', MSG[l].langAria);
    try { localStorage.setItem('gs-lang', l); } catch (e) {}
    if (hasGsap) ScrollTrigger.refresh();
  };
  langBtn.addEventListener('click', () => setLang(lang === 'tr' ? 'en' : 'tr'));
  let saved = null;
  try { saved = localStorage.getItem('gs-lang'); } catch (e) {}
  const browserEn = !(navigator.language || 'tr').toLowerCase().startsWith('tr');
  if (PRE_EN) setLang('en'); // İngilizce adreste sayfa İngilizce açılır
  else if (saved === 'en' || (!saved && browserEn)) setLang('en');

  /* ================= SAYFALAR ARASI GEÇİŞ ================= */
  // site içi bir sayfaya giderken sayfa yumuşakça solar; açılış ekranı tekrar gösterilmez
  window.goTo = (href) => {
    try { sessionStorage.setItem('gs-nav', '1'); } catch (e) {}
    if (reduce) { location.href = href; return; }
    document.documentElement.classList.add('leaving');
    setTimeout(() => { location.href = href; }, 300);
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return; // aynı sayfa içi bağlantılar normal
    if (!/\.html$|\/$/.test(url.pathname)) return;
    e.preventDefault(); window.goTo(url.href);
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) document.documentElement.classList.remove('leaving'); });

  /* ================= KÜÇÜK İŞLER ================= */
  document.getElementById('yil').textContent = new Date().getFullYear();
  document.querySelectorAll('a[href="#top"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }));
  const nav = document.querySelector('.nav');
  // sayfa kaydırılınca üst çubuk buzlu cama döner; yazılar altında bulanıklaşır
  const navGlass = () => nav.classList.toggle('solid', window.scrollY > 6);
  window.addEventListener('scroll', navGlass, { passive: true }); navGlass();

  // e-posta adresi HTML'de düz yazılmaz (spam botları toplamasın); burada birleştirilir
  const mailEl = document.querySelector('.mail[data-u]');
  const MAIL = mailEl ? mailEl.dataset.u + '@' + mailEl.dataset.d : '';
  if (mailEl) { mailEl.href = 'mailto:' + MAIL; mailEl.textContent = MAIL; }
  const copyBtn = document.querySelector('.copy');
  const copyMsg = document.querySelector('.copy-msg');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(MAIL); copyMsg.textContent = MSG[lang].copied; }
    catch (err) { copyMsg.textContent = MSG[lang].copyFail + MAIL; }
  });

  const form = document.querySelector('.form');
  const formMsg = form && form.querySelector('.form-msg');
  const sendBtn = form && form.querySelector('button[type=submit]');
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    sendBtn.disabled = true; formMsg.textContent = MSG[lang].sending;
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      form.reset(); formMsg.textContent = MSG[lang].sent;
    } catch (err) { formMsg.textContent = MSG[lang].fail; }
    finally { sendBtn.disabled = false; }
  });

  /* ================= IŞIK KUTUSU (3D galeri de kullanır) ================= */
  const imgs = [...document.querySelectorAll('.photo-src img')];
  const lb = document.querySelector('.lightbox');
  const lbImg = lb.querySelector('img');
  let cur = 0;
  const show = (i) => {
    cur = (i + imgs.length) % imgs.length;
    const next = imgs[cur];
    if (!lb.open || !lbImg.getAttribute('src')) { lbImg.src = next.src; lbImg.alt = next.alt; return; }
    // açıkken geçiş: eski görsel söner, yenisi yüklenince belirir
    lbImg.classList.add('fading');
    setTimeout(() => { lbImg.onload = () => { lbImg.onload = null; requestAnimationFrame(() => lbImg.classList.remove('fading')); }; lbImg.src = next.src; lbImg.alt = next.alt; if (lbImg.complete) lbImg.onload(); }, 220);
  };
  // yakınlaştırma: iki parmakla büyüt, tek parmakla kaydır, çift dokunuşla 2,5× / geri; masaüstünde tekerlek.
  // Yalnızca görsel büyür; arkadaki sayfa (touch-action:none) yakınlaşmaz. Büyütülmüşken düğmeler gizlenir.
  let zs = 1, zx = 0, zy = 0;
  const pts = new Map();
  let pinch = null, pan = null, lastTap = 0, swipe = null;
  const clampZ = () => {
    zs = Math.min(5, Math.max(1, zs));
    const w = lbImg.offsetWidth, h = lbImg.offsetHeight;
    const mx = (w * zs - w) / 2, my = (h * zs - h) / 2;
    zx = Math.min(mx, Math.max(-mx, zx)); zy = Math.min(my, Math.max(-my, zy));
    if (zs === 1) { zx = 0; zy = 0; }
  };
  const applyZ = (anim) => {
    clampZ();
    lbImg.style.transition = anim ? 'transform .28s cubic-bezier(.2,.7,.2,1), opacity .45s' : 'opacity .45s';
    lbImg.style.transform = zs === 1 ? '' : `translate(${zx}px, ${zy}px) scale(${zs})`;
    lb.classList.toggle('zoomed', zs > 1.01);
  };
  const resetZ = () => { zs = 1; zx = 0; zy = 0; applyZ(false); };
  // (cx, cy) ekran noktası sabit kalacak şekilde ölçek değiştir
  const zoomAt = (ns, cx, cy, anim) => {
    const r = lbImg.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    const k = Math.min(5, Math.max(1, ns)) / zs;
    zx += (cx - ox) * (1 - k); zy += (cy - oy) * (1 - k); zs *= k; applyZ(anim);
  };
  lb.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
    if (pts.size > 1) lastTap = 0;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: zs }; pan = null; swipe = null;
    } else if (pts.size === 1) {
      pan = { x: e.clientX, y: e.clientY, zx, zy }; swipe = zs === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
    }
  });
  lb.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const pp = pts.get(e.pointerId); pp.x = e.clientX; pp.y = e.clientY;
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      zoomAt(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2, false);
    } else if (pan && zs > 1) {
      zx = pan.zx + e.clientX - pan.x; zy = pan.zy + e.clientY - pan.y; applyZ(false);
    }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    const st = pts.get(e.pointerId), solo = pts.size === 1 && !pinch;
    // yalnızca kısa ve kıpırdamadan yapılan tek parmak dokunuşu "dokunma" sayılır
    const tap = solo && performance.now() - st.t0 < 250 && Math.hypot(e.clientX - st.x0, e.clientY - st.y0) < 10;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 1) { const p = [...pts.values()][0]; pan = { x: p.x, y: p.y, zx, zy }; }
    if (pts.size) return;
    pan = null;
    if (swipe) {
      const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, quick = performance.now() - swipe.t < 500;
      if (quick && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { resetZ(); show(cur + (dx < 0 ? 1 : -1)); swipe = null; return; }
    }
    swipe = null;
    if (!tap) { lastTap = 0; return; }
    if (e.pointerType !== 'mouse' && e.target === lbImg) {
      const now = performance.now();
      if (now - lastTap < 300) { if (zs > 1) { zs = 1; applyZ(true); } else zoomAt(2.5, e.clientX, e.clientY, true); lastTap = 0; }
      else lastTap = now;
    }
  };
  lb.addEventListener('pointerup', up); lb.addEventListener('pointercancel', up);
  lb.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(zs * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY, false); }, { passive: false });
  let lastPT = 'mouse';
  lb.addEventListener('pointerdown', (e) => { lastPT = e.pointerType; }, true);
  // dokunmatikte çift dokunuşu yukarıdaki işler; tarayıcının ürettiği dblclick ikinci kez çalışmasın
  lb.addEventListener('dblclick', (e) => { if (e.target !== lbImg || lastPT !== 'mouse') return; if (zs > 1) { zs = 1; applyZ(true); } else zoomAt(2.5, e.clientX, e.clientY, true); });
  lb.addEventListener('close', resetZ);
  window.openWork = (i) => { resetZ(); show(i); lb.showModal(); lb.focus({ preventScroll: true }); };
  document.querySelectorAll('.photo-open').forEach((b) => b.addEventListener('click', () => window.openWork(+b.dataset.w)));
  lb.querySelector('.lb-close').addEventListener('click', () => lb.close());
  lb.querySelector('.lb-prev').addEventListener('click', () => { resetZ(); show(cur - 1); });
  lb.querySelector('.lb-next').addEventListener('click', () => { resetZ(); show(cur + 1); });
  lb.addEventListener('click', (e) => { if (e.target === lb && zs === 1) lb.close(); });
  lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { resetZ(); show(cur - 1); } if (e.key === 'ArrowRight') { resetZ(); show(cur + 1); } });

  /* ================= YAZI ANİMASYONLARI ================= */
  // GSAP sayfayı bekletmeden site içinden yüklenir. Yüklenemezse animasyonsuz devam edilir; yazılar zaten görünür durumdadır.
  const anims = () => {
    hasGsap = true;
    gsap.registerPlugin(ScrollTrigger);
    const heroIn = () => {
      gsap.from('.hero-title .line > span', { yPercent: 110, duration: 1.1, stagger: 0.12, ease: 'power4.out' });
      gsap.from('.hero .kicker, .hero .lead, .hero .actions, .play-bar', { y: 20, opacity: 0, duration: 0.8, stagger: 0.1, delay: 0.35, ease: 'power3.out' });
      gsap.from('.nav > *:not(.logo)', { y: -16, opacity: 0, duration: 0.6, stagger: 0.05 });
    };
    // perde kalkmaya başlarken girer (perde bittikten sonra girerse görünen yazı kaybolup yeniden geliyordu)
    let heroed = false; const heroOnce = () => { if (!heroed) { heroed = true; heroIn(); } };
    if (window.__introDone || window.__introLeaving) { if (document.querySelector('.intro') && performance.now() < 2500) heroOnce(); }
    else { window.addEventListener('intro-leave', heroOnce, { once: true }); window.addEventListener('intro-done', heroOnce, { once: true }); }
    gsap.utils.toArray('.reveal, .svc, .product-text, .works-head, .case, .page-head > *').forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return; // ekranda olanı sonradan gizleme
      gsap.from(el, { y: 36, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    ScrollTrigger.refresh();
  };
  if (!reduce) {
    const t0 = performance.now();
    const load = (src) => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
    const CDN = 'vendor/gsap/'; // site içinden (dış sunucuya istek yok)
    load(CDN + 'gsap.min.js').then(() => load(CDN + 'ScrollTrigger.min.js'))
      .then(() => { if (performance.now() - t0 < 4000) anims(); })
      .catch(() => {});
  }
}

// görsel koruması: görsellerde sağ tık menüsü ve sürükleyip bırakma kapalı (kaydet / kopyala engellenir)
(() => {
  const isImg = (t) => t && (t.tagName === 'IMG' || t.tagName === 'PICTURE' || t.tagName === 'CANVAS' || (t.closest && t.closest('.lightbox, .view-product')));
  document.addEventListener('contextmenu', (e) => { if (isImg(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (isImg(e.target)) e.preventDefault(); });
  document.querySelectorAll('img').forEach((im) => im.setAttribute('draggable', 'false'));
})();

// filigran şeridi: bu görsellerin dosyasında altta %6'lık "Günergök Studio" şeridi var.
// Sitede şerit görünmez (görsel asıl oranında, üstten hizalı gösterilir); indirilen dosyada kalır.
(() => {
  const WM = /\/img\/(nomad-[a-z-]+|warp-weft-[a-z-]+|ww\/ch-[a-z]+-(on|sol|sag|arka|secim)|ww\/ui-baslik)\.webp/;
  const fit = (im) => {
    if (!WM.test(im.currentSrc || im.src) || im.classList.contains('fallback-img') || !im.naturalWidth) return;
    im.style.aspectRatio = String(im.naturalWidth / (im.naturalHeight / 1.06));
    im.style.objectFit = 'cover';
    im.style.objectPosition = '50% 0';
  };
  document.addEventListener('load', (e) => { if (e.target.tagName === 'IMG') fit(e.target); }, true);
  const all = () => document.querySelectorAll('img').forEach((im) => { if (im.complete) fit(im); });
  all(); window.addEventListener('load', all);
})();

// iPhone Safari görüntü ayarındaki yakınlaştırma yasağını yok sayar: sayfadaki iki parmak hareketini durdur, fotoğraf
// görüntüleyici ve 3D inceleme hariç
(() => {
  if (!matchMedia('(pointer:coarse)').matches) return;
  const ok = (t) => t && t.closest && t.closest('.lightbox, .inspect, .view-inspect, .insp-ui');
  ['gesturestart', 'gesturechange'].forEach((ev) => document.addEventListener(ev, (e) => { if (!ok(e.target)) e.preventDefault(); }, { passive: false }));
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && !ok(e.target) && e.cancelable) e.preventDefault(); }, { passive: false });
})();
