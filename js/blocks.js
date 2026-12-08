// Bloklar: yılanın dağılma efektinin kardeşi.
// - Çalışma görselleri ekrana gelince küçük karelerden birleşir; tıklanınca karelere ayrılıp dağılır.
// - Klasörler: alanlara göre süzme; her klasörün sonunda yeni işler için boş alan.
// - Hizmet ikonları ızgara karelerinden çizilir ve görünürken yerine oturur.
{
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const B = 22; // kare boyu (px)

  // ---------- görsel bloklarla birleşir / dağılır ----------
  const anim = new WeakMap();
  const setup = (box) => {
    const img = box.querySelector('img');
    let cv = box.querySelector('canvas.px');
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'px'; box.appendChild(cv); }
    const r = { width: box.offsetWidth, height: box.offsetHeight }, dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = Math.ceil(r.width / B), rows = Math.ceil(r.height / B);
    // görselin kutudaki yeri (kapla: oran aynı olduğundan tam kadraj)
    const iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(r.width / iw, r.height / ih);
    const ox = (r.width - iw * s) / 2, oy = (r.height - ih * s) / 2;
    const blocks = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const ang = Math.random() * Math.PI * 2, dist = 30 + Math.random() * 60;
      blocks.push({ x: x * B, y: y * B, dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist,
        d: (x + y) * 18 + Math.random() * 140 });
    }
    return { img, cv, ctx, w: r.width, h: r.height, blocks, s, ox, oy };
  };
  const drawBlock = (st, b, px, py, k, a) => {
    const size = B * k;
    st.ctx.globalAlpha = a;
    st.ctx.drawImage(st.img, (b.x - st.ox) / st.s, (b.y - st.oy) / st.s, B / st.s, B / st.s,
      px + (B - size) / 2, py + (B - size) / 2, size, size);
  };
  const ready = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((res) => { img.onload = res; img.onerror = res; }));

  const assemble = async (box) => {
    const img = box.querySelector('img.on') || box.querySelector('img');
    if (!img) return;
    if (reduce) { box.classList.remove('px-wait'); return; }
    await ready(img);
    if (!img.naturalWidth) { box.classList.remove('px-wait'); return; }
    cancelAnimationFrame(anim.get(box));
    const st = setup(box), t0 = performance.now(), DUR = 620;
    const last = Math.max(...st.blocks.map((b) => b.d)) + DUR;
    box.classList.add('px-run'); box.classList.remove('px-wait');
    const frame = (now) => {
      const el = now - t0;
      st.ctx.clearRect(0, 0, st.w, st.h);
      for (const b of st.blocks) {
        const k = Math.max(0, Math.min(1, (el - b.d) / DUR)); if (!k) continue;
        const e = ease(k);
        drawBlock(st, b, b.x + b.dx * (1 - e), b.y + b.dy * (1 - e), 0.35 + 0.65 * e, e);
      }
      if (el < last) anim.set(box, requestAnimationFrame(frame));
      else { st.ctx.clearRect(0, 0, st.w, st.h); box.classList.remove('px-run'); }
    };
    anim.set(box, requestAnimationFrame(frame));
  };

  const disperse = async (box, cx, cy, done) => {
    const img = box.querySelector('img.on') || box.querySelector('img');
    if (reduce || !img || !img.naturalWidth) { done(); return; }
    cancelAnimationFrame(anim.get(box));
    const st = setup(box), t0 = performance.now(), DUR = 560;
    // tıklanan noktadan dışa doğru, yakındaki kareler önce
    st.blocks.forEach((b) => {
      const vx = b.x + B / 2 - cx, vy = b.y + B / 2 - cy, l = Math.hypot(vx, vy) || 1;
      const sp = 40 + Math.random() * 70;
      b.dx = (vx / l) * sp; b.dy = (vy / l) * sp; b.d = l * 0.9 + Math.random() * 60;
    });
    const last = Math.max(...st.blocks.map((b) => b.d)) + DUR;
    box.classList.add('px-run', 'px-out');
    const frame = (now) => {
      const el = now - t0;
      st.ctx.clearRect(0, 0, st.w, st.h);
      for (const b of st.blocks) {
        const k = Math.max(0, Math.min(1, (el - b.d) / DUR)), e = ease(k);
        if (k >= 1) continue;
        drawBlock(st, b, b.x + b.dx * e, b.y + b.dy * e, 1 - 0.6 * e, 1 - k);
      }
      if (el < Math.min(last, 1100)) anim.set(box, requestAnimationFrame(frame));
      else done();
    };
    anim.set(box, requestAnimationFrame(frame));
  };

  // ---------- klasörler ----------
  const shelf = document.querySelector('.shelf');
  if (shelf) {
    const tiles = [...shelf.querySelectorAll('.tile:not(.tile-empty)')];
    const empty = shelf.querySelector('.tile-empty');
    // masa kartları blok efektine girmez: görseller her zaman açıkta, slayt engellenmez
    const boxes = tiles.flatMap((t) => (t.classList.contains('tile-desk') ? [] : [...t.querySelectorAll('.tile-img')]));
    if (!reduce) boxes.forEach((b) => b.classList.add('px-wait'));

    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting && en.target.classList.contains('px-wait')) assemble(en.target);
    }), { threshold: 0.3 });
    const io2 = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      io2.unobserve(en.target);
      en.target.querySelectorAll('.tile-img.px-wait').forEach((b, k) => setTimeout(() => assemble(b), k * 140));
    }), { threshold: 0.3 });
    tiles.forEach((t) => io2.observe(t));

    const folders = [...document.querySelectorAll('.folder')];
    const show = (f) => {
      folders.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.f === f)));
      let n = 0;
      tiles.forEach((t) => {
        const on = f === 'all' || t.dataset.cat === f;
        t.hidden = !on;
        if (on) { n++; if (!reduce && !t.classList.contains('tile-desk')) t.querySelectorAll('.tile-img').forEach((b, k) => { b.classList.add('px-wait'); setTimeout(() => assemble(b), k * 140); }); }
      });
      empty.classList.toggle('only', n === 0); // boş klasörde boş alan geniş durur
      empty.classList.toggle('solo', n === 1); // tek proje: yeni iş alanı yanında durur
    };
    folders.forEach((b) => b.addEventListener('click', () => show(b.dataset.f)));
    // ok tuşlarıyla klasörler arası (sekme listesi)
    document.querySelector('.folders').addEventListener('keydown', (e) => {
      const i = folders.indexOf(document.activeElement);
      if (i < 0 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + folders.length) % folders.length;
      folders[j].focus(); show(folders[j].dataset.f);
    });

    // masa kartları: masaüstünde fare üstüne gelince, telefonda/dar ekranda kart göründükçe
    // projenin görselleri sırayla açılır; telefonda kaydırarak da değiştirilebilir
    // kartlar aynı anda değişmez: ekrandaki kartlar sırayla, tek tek döner (göz yormaz)
    const GAP = 3600, deck = [];
    let rr = 0, clock = 0;
    const tick = () => {
      const on = deck.filter((d) => d.live);
      if (!on.length) { clearTimeout(clock); clock = 0; return; }
      on[rr++ % on.length].step();
      clock = setTimeout(tick, Math.max(1800, GAP / on.length));
    };
    const wake = () => { if (!clock) clock = setTimeout(tick, 1400); };
    tiles.forEach((t) => {
      const ims = [...t.querySelectorAll('.tile-img img')], num = t.querySelector('.desk-n b'), desk = t.querySelector('.desk');
      if (ims.length < 2 || !desk) return;
      // altta küçük görseller: hangisinin açık olduğunu gösterir, tıklanınca o görsel açılır
      const bar = document.createElement('span'); bar.className = 'thumbs'; bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = ims.map((m) => `<span class="th"><img src="${m.getAttribute('src')}" alt="" loading="lazy" decoding="async"></span>`).join('');
      desk.appendChild(bar);
      const ds = [...bar.children];
      ds.forEach((th, k) => th.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); set(k); }));
      let i = 0;
      const set = (k) => {
        ims[i].classList.remove('on'); ds[i].classList.remove('on');
        i = (k + ims.length) % ims.length;
        ims[i].classList.add('on'); ds[i].classList.add('on');
        if (num) num.textContent = String(i + 1).padStart(2, '0');
      };
      set(0);
      const d = { live: false, step: () => set(i + 1) };
      // fare üstüne gelince sıradaki görsel hemen açılır
      t.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) set(i + 1); });
      deck.push(d);
      const eager = () => ims.forEach((m) => { if (m.loading === 'lazy') m.loading = 'eager'; });
      t.classList.add('auto');
      if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => { d.live = e.isIntersecting && !t.hidden; if (d.live) { eager(); wake(); } }), { threshold: 0.35 }).observe(t);
      else { d.live = true; eager(); wake(); }
      // parmakla sağa/sola kaydırınca görsel değişir; kaydırma sayfayı açmaz
      let x0 = null, y0 = 0;
      desk.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      desk.addEventListener('touchend', (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { t.dataset.swiped = '1'; set(i + (dx < 0 ? 1 : -1)); }
      });
    });

    // tıklayınca dağıl, sonra aç
    tiles.forEach((t) => t.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      if (t.dataset.swiped) { delete t.dataset.swiped; return; }
      if (t.classList.contains('tile-desk')) { window.goTo ? window.goTo(t.href) : (window.location.href = t.href); return; }
      // kartın tüm görselleri ortadan dışa dağılır, sonra sayfa açılır
      const all = [...t.querySelectorAll('.tile-img')];
      let left = all.length;
      all.forEach((box) => disperse(box, box.offsetWidth / 2, box.offsetHeight / 2, () => { if (--left === 0) (window.goTo ? window.goTo(t.href) : (window.location.href = t.href)); }));
    }));
    // geri tuşuyla dönünce görseller yeniden görünür olsun
    window.addEventListener('pageshow', (e) => { if (e.persisted) boxes.forEach((b) => { b.classList.remove('px-run', 'px-out'); assemble(b); }); });
  }

  // ---------- hizmet ikonları: ızgara kareleri ----------
  // # mürekkep, o kiremit, s adaçayı
  const ICONS = {
    marka: [
      '...........',
      '.#########.',
      '.#.......#.',
      '.#.#####.#.',
      '.#.#.....#.',
      '.#.#.###.#.',
      '.#.#...#.#.',
      '.#.#####.#.',
      '.#.......#.',
      '.#########.',
      '...oo.ss...'
    ],
    ambalaj: [
      '##.......##',
      '.##.....##.',
      '..#######..',
      '.#########.',
      '.#ooooooo#.',
      '.#ooo#ooo#.',
      '.#ooo#ooo#.',
      '.#ooooooo#.',
      '.#oo...oo#.',
      '.#########.',
      '...........'
    ],
    web: [
      '###########',
      '#.o.s.....#',
      '###########',
      '#.........#',
      '#.####.ooo#',
      '#.........#',
      '#.###..ooo#',
      '#.........#',
      '#.#####sss#',
      '#.........#',
      '###########'
    ],
    sosyal: [
      '..#######..',
      '..#.....#..',
      '..#.o.o.#..',
      '..#ooooo#..',
      '..#ooooo#..',
      '..#.ooo.#..',
      '..#..o..#..',
      '..#.....#..',
      '..#.sss.#..',
      '..#.....#..',
      '..#######..'
    ]
  };
  const FILL = { '#': 'var(--ink)', o: 'var(--clay)', s: 'var(--sage)' };
  const NS = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('svg.pix[data-ico]').forEach((svg) => {
    const rows = ICONS[svg.dataset.ico]; if (!rows) return;
    svg.setAttribute('viewBox', `0 0 ${rows[0].length} ${rows.length}`);
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (!FILL[ch]) return;
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', 1); r.setAttribute('height', 1);
      r.style.fill = FILL[ch];
      const ang = Math.random() * Math.PI * 2, dist = 1.5 + Math.random() * 3;
      r.style.setProperty('--tx', (Math.cos(ang) * dist).toFixed(2) + 'px');
      r.style.setProperty('--ty', (Math.sin(ang) * dist).toFixed(2) + 'px');
      r.style.transitionDelay = ((x + y) * 22 + Math.random() * 120).toFixed(0) + 'ms';
      svg.appendChild(r);
    }));
  });
  const icoIO = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); icoIO.unobserve(en.target); }
  }), { threshold: 0.4 });
  document.querySelectorAll('svg.pix').forEach((s) => (reduce ? s.classList.add('in') : icoIO.observe(s)));

  // ---------- giriş: müşterinin sorunu olan sorular sırayla yazılır ----------
  const qEl = document.querySelector('.q-kicker .q');
  if (qEl) {
    const Q = {
      tr: ['Logon markanı anlatıyor mu?', 'Ürünün rafta fark ediliyor mu?', 'Web siten müşteri getiriyor mu?',
        'Paylaşımların akılda kalıyor mu?', 'Markan her yerde aynı mı görünüyor?'],
      en: ['Does your logo tell your story?', 'Does your product stand out on the shelf?', 'Does your website bring in customers?',
        'Do your posts stick in people’s minds?', 'Does your brand look the same everywhere?']
    };
    // yılan bir soruyu dağıtınca yerine çözümü yazılır: "çözüm bizde"
    const A = {
      tr: ['Marka kimliği.', 'Ambalaj tasarımı.', 'Web tasarım ve kodlama.', 'Sosyal medya tasarımı.', 'Marka rehberi.'],
      en: ['Brand identity.', 'Packaging design.', 'Web design and code.', 'Social media design.', 'Brand guidelines.']
    };
    const answers = () => A[document.documentElement.lang === 'en' ? 'en' : 'tr'];
    let phase = 'q', solved = false, wake = null, full = false, raiding = false;
    const list = () => Q[document.documentElement.lang === 'en' ? 'en' : 'tr'];
    let qi = 0, timer = 0;
    // bekleme: soru çözülürse erken biter
    const wait = (ms) => new Promise((r) => { wake = r; timer = setTimeout(r, ms); });
    // her harf ayrı bir parça: yılan üstünden geçerken harfler küçük karelere dağılır, geçince yerine döner
    let chars = [];
    const build = (text) => {
      qEl.textContent = '';
      chars = [];
      // kelimeler bölünmeden alt satıra geçebilsin diye her kelime kendi kutusunda; boşluklar kırılma noktası
      let word = null;
      for (const ch of text) {
        const sp = document.createElement('span');
        if (ch === ' ') { sp.className = 'ch sp off'; sp.textContent = ' '; qEl.appendChild(sp); word = null; chars.push(sp); continue; }
        if (!word) { word = document.createElement('span'); word.className = 'w'; qEl.appendChild(word); }
        sp.className = 'ch off'; sp.textContent = ch;
        const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 10;
        sp.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
        sp.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
        sp.style.setProperty('--r', (Math.random() * 60 - 30).toFixed(0) + 'deg');
        word.appendChild(sp); chars.push(sp);
      }
    };
    // satır sayısı değişince alttaki başlık zıplamasın: en uzun soru/cevabın yüksekliği baştan ayrılır
    const kick = qEl.closest('.q-kicker');
    const reserve = () => {
      const keep = [...qEl.childNodes];
      kick.style.minHeight = '';
      let h = 0;
      for (const t of [...list(), ...answers().map((x) => '→ ' + x)]) {
        build(t); chars.forEach((c) => c.classList.remove('off'));
        h = Math.max(h, kick.getBoundingClientRect().height);
      }
      qEl.replaceChildren(...keep); chars = [...qEl.querySelectorAll('.ch')];
      kick.style.minHeight = Math.ceil(h) + 'px';
    };
    let rz = 0;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(reserve, 150); });
    new MutationObserver(reserve).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve);
    const show = (n) => chars.forEach((c, k) => c.classList.toggle('off', k >= n));
    const run = async () => {
      for (;;) {
        const k = qi % list().length;
        phase = 'q'; solved = false; qEl.classList.remove('ans');
        build(list()[k]);
        if (reduce) { show(chars.length); await wait(3600); }
        else {
          for (let i = 1; i <= chars.length && !solved; i++) { show(i); await wait(42); }
          full = !solved;
          if (!solved) await wait(2600);
          // yılan harfleri yerken soru silinmez; bitince çözüm yazılır
          while (raiding) await wait(120);
          full = false;
          if (!solved) { for (let i = chars.length; i >= 0 && !solved; i--) { show(i); await wait(16); } }
        }
        if (solved) {
          // yılan geçene kadar bekle, sonra çözümü yaz
          phase = 'wait';
          let calm = 0;
          while (calm < 6) { await wait(60); calm = qEl.querySelector('.ch.hit') ? 0 : calm + 1; }
          phase = 'a'; qEl.classList.add('ans');
          build('→ ' + answers()[k]);
          for (let i = 1; i <= chars.length; i++) { show(i); await wait(reduce ? 0 : 30); }
          await wait(2800);
          for (let i = chars.length; i >= 0; i--) { show(i); await wait(reduce ? 0 : 14); }
        }
        await wait(280);
        qi++;
      }
    };
    // yılan harfin üstündeyse dağıt; ayrıldıktan 450 ms sonra harf geri gelir
    const hitAt = new WeakMap();
    setInterval(() => {
      const g = window.gsSnake;
      if (!g || !g.hitsRect || !chars.length || document.hidden) return;
      const now = performance.now(), sx = window.scrollX, sy = window.scrollY;
      const box = qEl.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      if (!g.hitsRect(box.left + sx - 26, box.top + sy - 26, box.right + sx + 26, box.bottom + sy + 26)) {
        chars.forEach((c) => { if (c.classList.contains('hit') && now - (hitAt.get(c) || 0) > 450) c.classList.remove('hit'); });
        return;
      }
      for (const c of chars) {
        if (c.classList.contains('off') || c.classList.contains('eaten')) continue;
        const r = c.getBoundingClientRect();
        if (g.hitsRect(r.left + sx, r.top + sy, r.right + sx, r.bottom + sy)) {
          hitAt.set(c, now); c.classList.add('hit');
          if (phase === 'q' && !solved) { solved = true; clearTimeout(timer); if (wake) wake(); }
        }
        else if (c.classList.contains('hit') && now - (hitAt.get(c) || 0) > 450) c.classList.remove('hit');
      }
    }, 50);
    // yılanın baskını için: kalan harfler, yeme ve bitiş
    let lineTop = null; // yenmekte olan satırın sayfadaki üst kenarı
    const sameLine = (c, top) => Math.abs(c.getBoundingClientRect().top + window.scrollY - top) < 4;
    const alive = () => chars.filter((c) => !c.classList.contains('off') && !c.classList.contains('eaten') && !c.classList.contains('sp'));
    window.gsQuestion = {
      ready() {
        if (phase !== 'q' || !full || solved || document.hidden || !alive().length) return false;
        const b = qEl.getBoundingClientRect();
        return b.bottom > 0 && b.top < innerHeight;
      },
      begin() { raiding = true; },
      targets() {
        const sx = window.scrollX, sy = window.scrollY;
        let list = alive();
        // iki satır varsa önce yemeye başladığı satırı bitirir
        if (lineTop !== null) { const cur = list.filter((c) => sameLine(c, lineTop)); if (cur.length) list = cur; else lineTop = null; }
        return list.map((c) => { const r = c.getBoundingClientRect(); return [r.left + sx, r.top + sy, r.right + sx, r.bottom + sy]; });
      },
      // kutusu bu alana değen harfler yenir; yalnızca tek satırda
      eatRect(x0, y0, x1, y1) {
        if (phase !== 'q' || !full) return 0;
        const sx = window.scrollX, sy = window.scrollY, my = (y0 + y1) / 2 - sy;
        const hit = alive().filter((c) => { const r = c.getBoundingClientRect(); return r.left + sx < x1 && r.right + sx > x0 && r.top + sy < y1 && r.bottom + sy > y0; });
        if (!hit.length) return 0;
        if (lineTop !== null && !alive().some((c) => sameLine(c, lineTop))) lineTop = null;
        if (lineTop === null) {
          // başın ortasına en yakın satır seçilir
          let best = hit[0], bd = Infinity;
          for (const c of hit) { const r = c.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - my); if (d < bd) { bd = d; best = c; } }
          lineTop = best.getBoundingClientRect().top + sy;
        }
        let n = 0;
        for (const c of hit) if (sameLine(c, lineTop)) { c.classList.remove('hit'); c.classList.add('eaten'); n++; }
        if (n) raiding = true;
        return n;
      },
      left() { return alive().length; },
      end() {
        if (!raiding) return;
        raiding = false; lineTop = null;
        if (chars.some((c) => c.classList.contains('eaten'))) solved = true;
        clearTimeout(timer); if (wake) wake();
      }
    };
    const start = () => run();
    if (window.__introDone) start(); else window.addEventListener('intro-done', start, { once: true });
  }
}

// Hakkımda görseli: ekrana girince soldan sağa açılır
(() => {
  const f = document.querySelector('.about-shot');
  if (!f || !('IntersectionObserver' in window)) return;
  f.classList.add('js-shot');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { f.classList.add('in'); io.disconnect(); } }), { threshold: 0.3 });
  io.observe(f);
})();
