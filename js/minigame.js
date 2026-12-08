// Mobil oyun penceresi: telefonda sayfa dar olduğu için yılan oyunu ayrı, boş bir tam ekran pencerede açılır.
// Pencerenin kenarları duvardır; yılan kenara ya da kendine çarparsa yanar.
// Yem yedikçe uzar ve hızlanır, 20 kareye gelince deri değiştirip seviye atlar. Parmakla kaydırarak oynanır.
{
  const root = document.documentElement;
  const T = (tr, en) => (root.lang === 'en' ? en : tr);
  const FOODS = [['Marka kimliği', 'Brand identity'], ['Ambalaj', 'Packaging'], ['Web tasarım', 'Web design'], ['Logo', 'Logo'],
    ['Sosyal medya', 'Social media'], ['Kodlama', 'Coding'], ['Pazarlama', 'Marketing'], ['İllüstrasyon', 'Illustration']];
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  let box = null, cv, ctx, scoreEl, bestEl, msgEl, cols = 14, rows = 20, cell = 24, dpr = 1;
  let snake = [], dir = DIRS.right, queue = [], food = null, score = 0, level = 1, eaten = 0;
  let best = 0, state = 'idle', raf = 0, last = 0, acc = 0, startAt = 0, burst = [], burstAt = 0, labels = [];
  let lastTail = null, tick = 150;
  const sfx = (n) => window.gsSound && window.gsSound.play(n);

  const css = (n) => getComputedStyle(root).getPropertyValue(n).trim();
  const build = () => {
    box = document.createElement('div');
    box.className = 'mg';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', T('Yılan oyunu', 'Snake game'));
    box.innerHTML = `
      <div class="mg-top">
        <p class="mg-score mono"><span>${T('Skor', 'Score')}</span> <b class="mg-sc">0</b> <span class="mg-sep">·</span> <span>${T('En iyi', 'Best')}</span> <b class="mg-hi">0</b></p>
        <div class="mg-tools">
          <button class="sound-btn mono" type="button" aria-pressed="false"><svg viewBox="0 0 9 8" aria-hidden="true"><rect x="0" y="3" width="2" height="2"/><rect x="2" y="2" width="1" height="4"/><rect x="3" y="1" width="1" height="6"/><rect x="4" y="0" width="1" height="8"/><g class="wave"><rect x="6" y="2" width="1" height="4"/><rect x="8" y="1" width="1" height="6"/></g><g class="mute"><rect x="6" y="2" width="1" height="1"/><rect x="7" y="3" width="1" height="2"/><rect x="8" y="5" width="1" height="1"/><rect x="8" y="2" width="1" height="1"/><rect x="6" y="5" width="1" height="1"/></g></svg><span class="sound-lbl"></span></button>
          <button class="mg-close" type="button" aria-label="${T('Oyunu kapat', 'Close game')}">✕</button>
        </div>
      </div>
      <div class="mg-field"><canvas class="mg-cv"></canvas><p class="mg-msg mono"></p></div>
      <p class="mg-hint mono">${T('Kaydırarak yönlendir · Kenarlar duvar', 'Swipe to steer · Edges are walls')}</p>
`;
    document.body.appendChild(box);
    if (window.gsSound) window.gsSound.refresh();
    cv = box.querySelector('.mg-cv'); ctx = cv.getContext('2d');
    scoreEl = box.querySelector('.mg-sc'); bestEl = box.querySelector('.mg-hi'); msgEl = box.querySelector('.mg-msg');
    box.querySelector('.mg-close').addEventListener('click', close);
    // kaydırma
    let sw = null;
    const field = box.querySelector('.mg-field');
    field.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; if (state === 'over') restart(); });
    field.addEventListener('pointermove', (e) => {
      if (!sw) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : (dy > 0 ? DIRS.down : DIRS.up));
      sw = { x: e.clientX, y: e.clientY };
    });
    field.addEventListener('pointerup', () => { sw = null; });
    field.addEventListener('pointercancel', () => { sw = null; });
    document.addEventListener('keydown', (e) => {
      if (!box.classList.contains('on')) return;
      if (e.key === 'Escape') { close(); return; }
      const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
      if (k) { e.preventDefault(); turn(DIRS[k]); }
    });
    window.addEventListener('resize', () => { if (box.classList.contains('on')) size(); });
  };

  const size = () => {
    const f = box.querySelector('.mg-field').getBoundingClientRect(), fw = f.width - 4, fh = f.height - 4; // 2 px duvar çizgisi
    cols = Math.max(12, Math.floor(fw / 18)); cell = Math.floor(fw / cols); // ince, zarif kareler (~18 px)
    rows = Math.max(12, Math.floor(fh / cell));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = cols * cell * dpr; cv.height = rows * cell * dpr;
    cv.style.width = cols * cell + 'px'; cv.style.height = rows * cell + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const onSnake = (x, y) => snake.some(([a, b]) => a === x && b === y);
  const placeFood = () => {
    const free = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!onSnake(x, y)) free.push([x, y]);
    food = free[(Math.random() * free.length) | 0];
  };
  const turn = (d) => {
    if (state === 'ready') { // ilk kaydırma oyunu başlatır
      state = 'play'; startAt = performance.now(); acc = 0; say('');
      if (d[0] === -dir[0] && d[1] === -dir[1]) return;
      if (d !== dir) queue.push(d);
      return;
    }
    if (state !== 'play') return;
    const ref = queue.length ? queue[queue.length - 1] : dir;
    if ((d[0] === -ref[0] && d[1] === -ref[1]) || d === ref) return;
    if (queue.length < 3) queue.push(d);
  };
  const say = (t) => { msgEl.textContent = t; msgEl.classList.toggle('on', !!t); };

  const restart = () => {
    const cy = (rows / 2) | 0, cx = (cols / 2) | 0;
    snake = [[cx, cy], [cx - 1, cy], [cx - 2, cy], [cx - 3, cy]];
    dir = DIRS.right; queue = []; score = 0; level = 1; burst = []; labels = [];
    scoreEl.textContent = 0; placeFood(); say('');
    state = 'ready'; acc = 0; lastTail = null;
    say(T('Başlamak için parmağını kaydır', 'Swipe to start'));
    sfx('start');
  };

  const die = () => {
    state = 'over'; sfx('die');
    if (score > best) { best = score; bestEl.textContent = best; try { localStorage.setItem('gs-snake-best', best); } catch (e) {} }
    const h = cell / 2;
    burst = [];
    snake.forEach(([x, y], i) => {
      for (const [qx, qy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const a = Math.atan2(qy - 0.5, qx - 0.5) + (Math.random() - 0.5) * 0.9, sp = 10 + Math.random() * 20;
        burst.push({ x: x * cell + qx * h, y: y * cell + qy * h, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, d: i * 40 });
      }
    });
    burstAt = performance.now();
    setTimeout(() => { if (state === 'over') say(T(`Skor ${score} · Yeniden oynamak için dokun`, `Score ${score} · Tap to play again`)); }, 700);
  };

  const step = () => {
    if (queue.length) dir = queue.shift();
    let [x, y] = snake[0];
    x += dir[0]; y += dir[1];
    if (x < 0 || y < 0 || x >= cols || y >= rows) { die(); return; } // pencere kenarları duvar
    const eat = food && x === food[0] && y === food[1];
    if (snake.slice(0, eat ? snake.length : -1).some(([a, b]) => a === x && b === y)) { die(); return; }
    snake.unshift([x, y]);
    if (eat) {
      score++; scoreEl.textContent = score; sfx('eat'); lastTail = null;
      const f = FOODS[eaten++ % FOODS.length];
      labels.push({ x, y, t: performance.now(), text: '+1 ' + T(f[0], f[1]) });
      if (snake.length >= 20) { snake.length = 6; level++; sfx('level'); labels.push({ x, y: y - 1, t: performance.now(), text: T(`Deri değiştirdi · Seviye ${level}`, `Shed skin · Level ${level}`) }); }
      placeFood();
    } else lastTail = snake.pop();
  };

  const draw = (now) => {
    const ink = css('--ink'), paper = css('--paper'), clay = css('--clay'), fin = css('--food-in');
    ctx.clearRect(0, 0, cols * cell, rows * cell);
    // ızgara noktaları
    ctx.fillStyle = 'rgba(' + css('--ink-rgb') + ',.14)';
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) ctx.fillRect(x * cell + cell / 2 - 1, y * cell + cell / 2 - 1, 2, 2);
    if (food) {
      const p = cell * 0.2, q = cell * 0.35;
      ctx.fillStyle = clay; ctx.fillRect(food[0] * cell + p, food[1] * cell + p, cell - p * 2, cell - p * 2);
      ctx.fillStyle = fin; ctx.fillRect(food[0] * cell + q, food[1] * cell + q, cell - q * 2, cell - q * 2);
    }
    if (state === 'over') {
      const el = now - burstAt, h = cell / 2;
      for (const b of burst) {
        const k = Math.max(0, Math.min(1, (el - b.d) / 700)), e = 1 - Math.pow(1 - k, 3), s = h * (1 - k * 0.6);
        ctx.globalAlpha = 1 - k; ctx.fillStyle = ink;
        ctx.fillRect(b.x + b.vx * e + (h - s) / 2, b.y + b.vy * e + (h - s) / 2, s, s);
      }
      ctx.globalAlpha = 1;
    } else if (snake.length) {
      // akıcı ilerleme: gövde kareleri sabit, baş bir önceki kareden ileri, kuyruk eski yerinden kayar
      const t = state === 'play' ? Math.min(1, acc / tick) : 1;
      ctx.fillStyle = ink;
      for (let i = 1; i < snake.length; i++) ctx.fillRect(snake[i][0] * cell, snake[i][1] * cell, cell, cell);
      if (lastTail && snake.length > 1 && t < 1) {
        const [tx, ty] = snake[snake.length - 1];
        ctx.fillRect((lastTail[0] + (tx - lastTail[0]) * t) * cell, (lastTail[1] + (ty - lastTail[1]) * t) * cell, cell, cell);
      }
      const pv = snake[1] || snake[0];
      const fx = pv[0] + (snake[0][0] - pv[0]) * t, fy = pv[1] + (snake[0][1] - pv[1]) * t;
      ctx.fillRect(fx * cell, fy * cell, cell, cell);
      const e = Math.max(3, cell * 0.2), m = cell * 0.2, px = fx * cell, py = fy * cell;
      const E = dir === DIRS.right ? [[px + cell - m - e, py + m], [px + cell - m - e, py + cell - m - e]]
        : dir === DIRS.left ? [[px + m, py + m], [px + m, py + cell - m - e]]
        : dir === DIRS.up ? [[px + m, py + m], [px + cell - m - e, py + m]]
        : [[px + m, py + cell - m - e], [px + cell - m - e, py + cell - m - e]];
      ctx.fillStyle = paper; E.forEach(([x, y]) => ctx.fillRect(x, y, e, e));
    }
    // etiketler
    labels = labels.filter((l) => now - l.t < 1300);
    ctx.font = `500 11px ${css('--mono') || 'monospace'}`; ctx.textAlign = 'center';
    for (const l of labels) {
      const k = (now - l.t) / 1300, w = ctx.measureText(l.text).width + 14;
      const x = Math.min(cols * cell - w / 2 - 2, Math.max(w / 2 + 2, l.x * cell + cell / 2)), y = l.y * cell - 8 - k * 16;
      ctx.globalAlpha = 1 - k * k; ctx.fillStyle = ink; ctx.fillRect(x - w / 2, y - 13, w, 19);
      ctx.fillStyle = paper; ctx.fillText(l.text, x, y + 1); ctx.globalAlpha = 1;
    }
  };

  const loop = (now) => {
    if (!box.classList.contains('on')) { raf = 0; return; }
    if (state === 'play') {
      const warm = Math.max(0, 1 - (now - startAt) / 2500);
      tick = Math.max(70, 150 - score * 3 - (level - 1) * 8) + warm * 60;
      acc += Math.min(now - last, 250);
      while (acc >= tick && state === 'play') { acc -= tick; step(); }
    }
    last = now; draw(now);
    raf = requestAnimationFrame(loop);
  };

  function open() {
    if (!box) build();
    try { best = +localStorage.getItem('gs-snake-best') || 0; } catch (e) {}
    bestEl.textContent = best;
    box.classList.add('on'); root.classList.add('mg-open');
    size(); restart();
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(loop);
    box.querySelector('.mg-close').focus();
  }
  function close() {
    if (!box) return;
    box.classList.remove('on'); root.classList.remove('mg-open'); state = 'idle';
    const btn = document.querySelector('.play-btn'); if (btn) btn.focus();
  }
  window.gsMiniGame = { open, close };
}
