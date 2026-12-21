// Bloklar: yılanın dağılma efektinin kardeşi.
// - Hizmet ikonları ızgara karelerinden çizilir ve görünürken yerine oturur.
// - Giriş sorusu harf harf yazılır; yılan üstünden geçince harfler dağılır.
{
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    let lastHitSnd = 0;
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
          // oynarken harfin üstünden geçince ses (ses düğmesi açıksa; en sık 90 ms'de bir)
          if (!c.classList.contains('hit') && now - lastHitSnd > 90 && window.gsSound) { lastHitSnd = now; window.gsSound.play('nibble'); }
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
