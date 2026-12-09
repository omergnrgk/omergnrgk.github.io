// Tasarım masası imleci: ızgara kâğıdına uygun artı imleç.
// - Kiremit renkli "+" ve içinden geçen silik kesik kılavuz çizgileri; altta sayfa koordinatı (X / Y).
// - Bağlantı, düğme ve kartların üstünde dört köşe tutamağı öğeyi çerçeveler; gerekirse kısa bir etiket çıkar.
// - Boş ızgarada tıklayıp sürükleyince ızgaraya oturan bir seçim alanı çizilir, ölçüsü yazar.
//   Seçim alanı yılanın yemini içine alırsa yem yakalanır.
// - Yalnızca fareli cihazlarda; dokunmatikte ve hareket azaltma tercihinde sistem imleci kalır.
{
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (fine && !reduce) {
    const root = document.documentElement;
    const T = (tr, en) => (root.lang === 'en' ? en : tr);
    const CELL = 26, OFF = 13; // ızgara noktaları hücre ortasında

    const ui = document.createElement('div');
    ui.className = 'cur';
    ui.setAttribute('aria-hidden', 'true');
    ui.innerHTML = '<i class="cur-gx"></i><i class="cur-gy"></i><i class="cur-dot"></i>'
      + '<span class="cur-box"><b></b><b></b><b></b><b></b></span>'
      + '<span class="cur-sel"><em class="cur-dim"></em></span>'
      + '<i class="cur-plus"></i><span class="cur-xy"></span><span class="cur-tip"></span>';
    document.body.appendChild(ui);
    const $ = (s) => ui.querySelector(s);
    const gx = $('.cur-gx'), gy = $('.cur-gy'), dot = $('.cur-dot'), plus = $('.cur-plus'), xy = $('.cur-xy');
    const box = $('.cur-box'), sel = $('.cur-sel'), dim = $('.cur-dim'), tip = $('.cur-tip');

    let mx = -100, my = -100, inside = false, target = null, label = '';
    const bx = { x: 0, y: 0, w: 0, h: 0 }; // köşe tutamaklarının yumuşak konumu
    let drag = null;

    const ACT = 'a, button, [role="tab"], .tile, .view-product, .view-inspect, summary, label[for]';
    const TEXT = 'input, textarea, select, [contenteditable="true"]';
    // sürükleyerek seçim yalnızca boş kâğıtta başlar
    const BUSY = 'a, button, input, textarea, select, label, p, h1, h2, h3, h4, li, blockquote, img, svg, canvas:not(.snake-canvas), .view, .tile, .shelf, .folders, .svc, .form, .product, .lightbox, .inspect, .intro, .nav';
    const labelOf = (el) => {
      if (el.dataset.cursor) return el.dataset.cursor;
      if (el.matches('.view-product, .view-inspect')) return T('Sürükle · çevir', 'Drag · turn');
      if (el.matches('.tile-desk')) return T(el.dataset.curTr, el.dataset.curEn);
      if (el.matches('a[target="_blank"]')) return T('Yeni sekmede aç ↗', 'Open in new tab ↗');
      return '';
    };

    const on = () => root.classList.toggle('cur-on', inside && !document.querySelector('dialog[open]'));
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY; inside = true;
      const t = e.target;
      const overText = t.closest && t.closest(TEXT);
      ui.classList.toggle('cur-hide', !!overText);
      const a = !overText && t.closest ? t.closest(ACT) : null;
      // yılanın yemi
      const food = window.gsSnake && window.gsSnake.foodAt(mx, my);
      if (food) { target = null; label = T('Yok et', 'Remove'); }
      else if (a !== target) { target = a; label = a ? labelOf(a) : ''; }
      else if (!a) label = '';
      on();
    }, { passive: true });
    document.addEventListener('pointerleave', () => { inside = false; on(); });
    window.addEventListener('blur', () => { inside = false; on(); });
    // açılan pencere (ışık kutusu) en üst katmanda: orada sistem imleci
    new MutationObserver(on).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

    // ---- ızgaraya oturan seçim alanı ----
    const snap = (v, s) => Math.round((v + s - OFF) / CELL) * CELL + OFF - s; // ızgara noktasına
    const snapLine = (v, s) => Math.round((v + s) / CELL) * CELL - s; // hücre çizgisine (yılanın kareleriyle aynı)
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest(BUSY)) return;
      if (window.gsSnake && window.gsSnake.foodAt(e.clientX, e.clientY)) return;
      e.preventDefault();
      drag = { x0: e.clientX + scrollX, y0: e.clientY + scrollY };
      blockSync();
      ui.classList.add('cur-drag'); hideHint(true);
    });
    window.addEventListener('pointerup', () => {
      if (!drag) return;
      const r = rectOf();
      if (r.w >= CELL && r.h >= CELL && window.gsSnake && window.gsSnake.catchIn(r.x + scrollX, r.y + scrollY, r.x + r.w + scrollX, r.y + r.h + scrollY)) {
        say(T('Yem yakalandı!', 'Caught it!'));
      }
      drag = null;
      if (window.gsSnake) window.gsSnake.setBlock(null);
      sel.classList.add('cur-fade');
      setTimeout(() => { sel.classList.remove('cur-fade'); ui.classList.remove('cur-drag'); }, 260);
    });
    // basılı tutulan seçim alanı yılan için duvar (blok) olur
    const blockSync = () => {
      if (!drag || !window.gsSnake || !window.gsSnake.setBlock) return;
      const r = rectOf();
      window.gsSnake.setBlock({ x0: r.x + scrollX, y0: r.y + scrollY, x1: r.x + r.w + scrollX, y1: r.y + r.h + scrollY });
    };
    const rectOf = () => {
      const x0 = snapLine(drag.x0 - scrollX, scrollX), y0 = snapLine(drag.y0 - scrollY, scrollY);
      const x1 = snapLine(mx, scrollX), y1 = snapLine(my, scrollY);
      return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
    };

    // ---- kısa bilgi kutusu: ilk ziyarette bir kez ipucu, sonra yalnızca olaylarda ----
    let tipTimer = 0;
    const say = (text, ms = 1600) => { tip.textContent = text; ui.classList.add('cur-say'); clearTimeout(tipTimer); tipTimer = setTimeout(() => ui.classList.remove('cur-say'), ms); };
    const hideHint = (done) => { if (done) { try { localStorage.setItem('gs-cursor-hint', '1'); } catch (e) {} } };
    let seen = false; try { seen = localStorage.getItem('gs-cursor-hint') === '1'; } catch (e) {}
    if (!seen) {
      let shown = false;
      const tryHint = () => {
        if (shown || !inside || target || drag) return;
        shown = true; hideHint(true);
        say(T('Izgarada basılı tutup sürükle: bir blok çizersin. Yılan çarparsa yanar, yemi içine alırsan etrafında döner, yılanı içine alırsan dışarı çıkamaz.', 'Hold and drag on the grid to draw a block. The snake burns if it hits it, circles it if the food is inside, and can’t get out if it’s trapped inside.'), 5600);
      };
      const start = () => setTimeout(() => { const iv = setInterval(() => { tryHint(); if (shown) clearInterval(iv); }, 600); }, 2500);
      if (window.__introDone) start(); else window.addEventListener('intro-done', start, { once: true });
    }

    // ---- çizim ----
    const lerp = (a, b, k) => a + (b - a) * k;
    let lastKey = '';
    const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
    const frame = () => {
      // hiçbir şey değişmediyse DOM'a dokunulmaz (boşta işlemci ve pil harcamasın)
      const key = `${mx},${my},${scrollX},${scrollY},${label},${drag},${innerWidth}`;
      if (key === lastKey && !drag) {
        if (!target) { requestAnimationFrame(frame); return; }
        const r = target.isConnected && target.getBoundingClientRect();
        if (r && Math.abs(bx.x - (r.left - 6)) < 0.3 && Math.abs(bx.y - (r.top - 6)) < 0.3 && Math.abs(bx.w - (r.width + 12)) < 0.3 && Math.abs(bx.h - (r.height + 12)) < 0.3) { requestAnimationFrame(frame); return; }
      }
      lastKey = key;
      ui.style.setProperty('--x', mx + 'px');
      ui.style.setProperty('--y', my + 'px');
      ui.classList.toggle('cur-left', mx > innerWidth - 280); ui.classList.toggle('cur-up', my > innerHeight - 120);
      // en yakın ızgara noktası
      ui.style.setProperty('--sx', snap(mx, scrollX) + 'px');
      ui.style.setProperty('--sy', snap(my, scrollY) + 'px');
      if (drag) {
        const r = rectOf();
        sel.style.transform = `translate(${r.x}px, ${r.y}px)`;
        sel.style.width = r.w + 'px'; sel.style.height = r.h + 'px';
        setText(dim, `${r.w} × ${r.h}`);
        blockSync();
        setText(xy, `W:${r.w}PX H:${r.h}PX`);
      } else {
        setText(xy, label || `X:${Math.round(mx + scrollX)}PX Y:${Math.round(my + scrollY)}PX`);
      }
      ui.classList.toggle('cur-label', !!label && !drag);
      // köşe tutamakları hedefe yumuşakça oturur
      if (target && target.isConnected) {
        const r = target.getBoundingClientRect(), p = 6;
        const k = box.classList.contains('on') ? 0.35 : 1;
        bx.x = lerp(bx.x, r.left - p, k); bx.y = lerp(bx.y, r.top - p, k);
        bx.w = lerp(bx.w, r.width + p * 2, k); bx.h = lerp(bx.h, r.height + p * 2, k);
        box.style.transform = `translate(${bx.x}px, ${bx.y}px)`;
        box.style.width = bx.w + 'px'; box.style.height = bx.h + 'px';
        if (!box.classList.contains('on')) box.classList.add('on');
      } else if (box.classList.contains('on')) box.classList.remove('on');
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
