/* ==========================================================
   Mon Monde Puzzle - app.js
   Moteur principal : pièces à encoches (Bézier), Pointer Events,
   aimantation, baguette magique, mascotte, célébration, ballons,
   tracé au doigt, histoires/Alexa, Coin Parents, anniversaires.
   Dépend de : Illustrations, Stories, MMAudio, MMDB
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Raccourcis ---------- */
  const $ = (id) => document.getElementById(id);
  const qs = (s, r) => (r || document).querySelector(s);
  const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const vibrate = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } };

  /* ---------- Constantes ---------- */
  const SAVE_KEY = 'mmp-save-v1';
   const LEVELS = { 1: [2, 2], 2: [2, 3], 3: [3, 3], 4: [3, 4], 5: [4, 4], 6: [4, 5] }; // [colonnes, lignes]
  const SNAP = 38;          // tolérance d'aimantation (px)
  const IDLE_MS = 20000;    // inactivité avant l'indice automatique
  const THEMES = ['feerique', 'foret', 'ocean'];
  const BALLOON_COLORS = ['#ff6fb9', '#ffd84d', '#4dabf7', '#69db7c', '#b197fc', '#ff8a5c'];
  const CONFETTI_COLORS = ['#ff6b9d', '#ffd84d', '#4dabf7', '#69db7c', '#b197fc', '#ff8a5c', '#ffffff'];

  /* ---------- Correctifs CSS injectés ---------- */
  (function injectCSS() {
    const st = document.createElement('style');
    st.textContent = [
      '#screens, .screen { pointer-events: none; }',
      '.screen button, .pick-grid, #level-picker { pointer-events: auto; }',
      '#screen-game.active { animation: none; }',
      '.trace-card { width: min(94vw, calc(94vh - 20px), 640px); }',
      'body[data-screen="game"] #mascot { z-index: 4; pointer-events: none; top: calc(var(--topbar-h) + var(--safe-t) + 8px); bottom: auto; }'
    ].join('\n');
    document.head.appendChild(st);
  })();

  /* ==========================================================
     SAUVEGARDE LOCALE
     ========================================================== */
  function defaults() {
    return {
      stickers: {},
      birthdays: {},
      prefs: { theme: 'feerique', muted: false, ghost: true, shape: 'curved', level: 1 }
    };
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const b = defaults();
        return {
          stickers: d.stickers || {},
          birthdays: d.birthdays || {},
          prefs: Object.assign(b.prefs, d.prefs || {})
        };
      }
    } catch (e) { /* ignore */ }
    return defaults();
  }
  const save = loadSave();
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  /* ---------- État global ---------- */
  const state = {
    screen: 'home',
    cat: null,
    game: null,
    photos: {},
    bday: null,
    testBday: false,
    nightOverride: null,
    unlocked: false,
    lastNight: null,
    art: null,
    recWho: null,
    pendingSlot: null
  };

  /* ==========================================================
     ÉCRANS & MODALES
     ========================================================== */
  function showScreen(name) {
    state.screen = name;
    document.body.dataset.screen = name;
    qsa('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
  }

  const modalHooks = {};
  function openModal(id) { $(id).hidden = false; }
  function closeModal(id) {
    const m = $(id);
    if (!m || m.hidden) return;
    m.hidden = true;
    if (id === 'modal-parents' && MMAudio.isRecording) {
      const who = state.recWho;
      MMAudio.stopRecording().then((ok) => endRec(who, ok));
    }
    if (id === 'modal-story') MMAudio.stopStory();
    if (id === 'modal-birthday') { MMAudio.stopBirthday(); MMAudio.cancelSpeech(); }
    const h = modalHooks[id];
    if (h) { delete modalHooks[id]; h(); }
  }

  /* ==========================================================
     MASCOTTE
     ========================================================== */
  const mascot = (function () {
    const el = $('mascot');
    const bubble = $('mascot-bubble');
    let bubbleTimer = null;

    function restart(cls, ms) {
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), ms);
    }
    function happy(ms) {
      el.classList.add('happy');
      setTimeout(() => el.classList.remove('happy'), ms || 1600);
    }
    function say(txt, ms) {
      bubble.textContent = txt;
      bubble.hidden = false;
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => { bubble.hidden = true; }, ms || 2200);
    }
    const api = {
      jump: function () { restart('jump', 750); happy(1400); },
      spin: function () { restart('spin', 1050); happy(1800); },
      point: function (on) { el.classList.toggle('point', !!on); },
      happy: happy,
      say: say
    };
    (function blinkLoop() {
      setTimeout(() => {
        el.classList.add('blink');
        setTimeout(() => el.classList.remove('blink'), 170);
        blinkLoop();
      }, rnd(3000, 6000));
    })();
    el.addEventListener('click', () => {
      api.spin();
      MMAudio.ding(Math.floor(Math.random() * 8));
      const faces = ['😊', '⭐', '💖', '✨', '🎈', '🌈'];
      say(faces[Math.floor(Math.random() * faces.length)], 1400);
    });
    return api;
  })();

  /* ==========================================================
     THÈMES, MODE NUIT AUTOMATIQUE, SON
     ========================================================== */
  function autoNight() {
    const h = new Date().getHours();
    return h >= 20 || h < 7;
  }
  function isNightNow() {
    return state.nightOverride === 'on' || (state.nightOverride === null && autoNight());
  }
  function applyTheme() {
    const night = isNightNow();
    const name = night ? 'nuit' : save.prefs.theme;
    ['feerique', 'foret', 'ocean', 'nuit'].forEach((t) => document.body.classList.remove('theme-' + t));
    document.body.classList.add('theme-' + name);
    qsa('.theme-btn').forEach((b) => b.classList.toggle('on', !night && b.dataset.theme === save.prefs.theme));
    const moon = $('btn-moon');
    moon.classList.toggle('on', night);
    qs('.ico', moon).textContent = night ? '☀️' : '🌙';
    if (state.unlocked && state.lastNight !== night) {
      state.lastNight = night;
      MMAudio.setNight(night);
    }
  }
  function updateSoundIcon() {
    qs('.ico', $('btn-sound')).textContent = save.prefs.muted ? '🔇' : '🔊';
  }

  /* ==========================================================
     APPUI LONG (verrou parental)
     ========================================================== */
  function setupHold(btn, action) {
    const ms = parseInt(btn.dataset.hold, 10) || 2500;
    btn.style.setProperty('--hold-ms', ms + 'ms');
    let timer = null;
    let fired = false;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      fired = false;
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      btn.classList.remove('done', 'holding');
      void btn.offsetWidth;
      btn.classList.add('holding');
      timer = setTimeout(() => {
        fired = true;
        timer = null;
        btn.classList.remove('holding');
        btn.classList.add('done');
        vibrate(40);
        action();
        setTimeout(() => btn.classList.remove('done'), 700);
      }, ms);
    });
    function cancel() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (!fired) {
        const wasHolding = btn.classList.contains('holding');
        btn.classList.remove('holding');
        if (wasHolding) mascot.say('✋⏳', 1600);
      }
    }
    btn.addEventListener('pointerup', cancel);
    btn.addEventListener('pointercancel', cancel);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* ==========================================================
     DÉCOR VIVANT
     ========================================================== */
  function buildNightStars() {
    const box = $('night-stars');
    for (let i = 0; i < 45; i++) {
      const s = document.createElement('div');
      s.className = 'nstar';
      s.style.left = rnd(0, 100) + '%';
      s.style.top = rnd(0, 100) + '%';
      s.style.animationDelay = rnd(0, 3) + 's';
      s.style.transform = 'scale(' + rnd(0.6, 1.3) + ')';
      box.appendChild(s);
    }
  }
  function spawnStarsFrom(el) {
    const r = el.getBoundingClientRect();
    const box = $('falling-stars');
    MMAudio.sfx('stars');
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('div');
      s.className = 'fstar';
      s.textContent = '⭐';
      s.style.left = (r.left + rnd(0.1, 0.9) * r.width) + 'px';
      s.style.top = (r.bottom - 24) + 'px';
      s.style.animationDelay = (i * 0.12) + 's';
      box.appendChild(s);
      setTimeout(() => s.remove(), 2900);
    }
  }
  function setupDecor() {
    buildNightStars();
    $('sun').addEventListener('click', () => {
      const sun = $('sun');
      sun.classList.add('happy');
      MMAudio.sfx('magic');
      setTimeout(() => sun.classList.remove('happy'), 2600);
    });
    ['cloud-1', 'cloud-2'].forEach((id) => {
      $(id).addEventListener('click', () => spawnStarsFrom($(id)));
    });
  }

  /* ==========================================================
     CONFETTIS
     ========================================================== */
  const confetti = (function () {
    const cv = $('confetti');
    const cx = cv.getContext('2d');
    let parts = [];
    let until = 0;
    let raf = 0;
    let W = 0;
    let H = 0;
    function resize() {
      const d = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * d; cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
    }
    function spawn(n) {
      for (let i = 0; i < n; i++) {
        parts.push({
          x: Math.random() * W, y: -20 - Math.random() * 80,
          vx: rnd(-1.5, 1.5), vy: rnd(2, 5), r: Math.random() * 6.28, vr: rnd(-0.3, 0.3),
          w: rnd(8, 16), h: rnd(5, 11),
          c: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]
        });
      }
    }
    function frame(t) {
      cx.clearRect(0, 0, W, H);
      if (t < until) spawn(4);
      parts.forEach((p) => {
        p.x += p.vx + Math.sin(p.y / 40) * 0.8;
        p.y += p.vy;
        p.vy += 0.02;
        p.r += p.vr;
        cx.save();
        cx.translate(p.x, p.y);
        cx.rotate(p.r);
        cx.fillStyle = p.c;
        cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cx.restore();
      });
      parts = parts.filter((p) => p.y < H + 30);
      if (parts.length || t < until) raf = requestAnimationFrame(frame);
      else { raf = 0; cx.clearRect(0, 0, W, H); }
    }
    return {
      start: function (ms) {
        resize();
        until = performance.now() + ms;
        spawn(70);
        if (!raf) raf = requestAnimationFrame(frame);
      },
      stop: function () {
        until = 0; parts = [];
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        cx.clearRect(0, 0, W, H);
      }
    };
  })();

  /* ==========================================================
     CÉLÉBRATION + BALLONS
     ========================================================== */
  const celeb = { timer: null, popped: 0, spawned: 0, overlayTimer: null };

  function spawnBalloon() {
    const layer = $('balloons-layer');
    const b = document.createElement('div');
    b.className = 'balloon';
    b.style.left = rnd(4, 88) + '%';
    b.style.setProperty('--bc', BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)]);
    b.style.setProperty('--dur', rnd(7, 11) + 's');
    b.style.setProperty('--sway', rnd(-50, 50) + 'px');
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (b.classList.contains('pop')) return;
      b.classList.add('pop');
      MMAudio.balloonPop();
      vibrate(20);
      celeb.popped++;
      if (celeb.popped % 5 === 0) mascot.jump();
    });
    b.addEventListener('animationend', () => b.remove());
    layer.appendChild(b);
  }

  function showCelebration(mode) {
    const el = $('celebration');
    clearInterval(celeb.timer);
    clearTimeout(celeb.overlayTimer);
    celeb.popped = 0;
    celeb.spawned = 0;
    el.hidden = false;
    el.style.zIndex = mode === 'overlay' ? '60' : '';
    $('btn-celebration-next').hidden = mode === 'overlay';
    if (mode === 'overlay') {
      confetti.start(3500);
      celeb.overlayTimer = setTimeout(hideCelebration, 4200);
    } else {
      confetti.start(6000);
      for (let i = 0; i < 6; i++) setTimeout(spawnBalloon, i * 250);
      celeb.timer = setInterval(() => {
        spawnBalloon();
        celeb.spawned++;
        if (celeb.spawned > 28) clearInterval(celeb.timer);
      }, 700);
    }
  }
  function hideCelebration() {
    clearInterval(celeb.timer);
    clearTimeout(celeb.overlayTimer);
    $('celebration').hidden = true;
    $('balloons-layer').innerHTML = '';
    confetti.stop();
  }

  /* ==========================================================
     PHOTOS DE FAMILLE (IndexedDB)
     ========================================================== */
  function photoItems() {
    return Object.keys(state.photos).sort().map((i) => ({
      id: 'photo-' + i,
      cat: 'famille',
      name: 'Notre famille',
      speak: 'Bravo ! Quelle belle famille !',
      emoji: '💖',
      photoUrl: state.photos[i]
    }));
  }
  function loadPhotos() {
    return MMDB.all('photos').then((rows) => {
      state.photos = {};
      rows.forEach((r) => { state.photos[r.id] = r.data; });
      refreshSlots();
    }).catch(() => { /* ignore */ });
  }
  function imageToCanvas(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = 800; cv.height = 800;
        const cx = cv.getContext('2d');
        const s = Math.min(img.width, img.height);
        const sx = (img.width - s) / 2;
        const sy = (img.height - s) / 2;
        cx.drawImage(img, sx, sy, s, s, 0, 0, 800, 800);
        resolve(cv);
      };
      img.onerror = reject;
      img.src = src;
    });
  }
  async function handlePhotoFile(file, slot) {
    if (!file || slot === null) return;
    const url = URL.createObjectURL(file);
    try {
      const cv = await imageToCanvas(url);
      const data = cv.toDataURL('image/jpeg', 0.85);
      await MMDB.put('photos', { id: String(slot), data: data, ts: Date.now() });
      state.photos[String(slot)] = data;
      refreshSlots();
    } catch (e) { /* ignore */ }
    URL.revokeObjectURL(url);
  }
  function refreshSlots() {
    qsa('.photo-slot').forEach((sl) => {
      const i = sl.dataset.slot;
      const img = qs('img', sl);
      const del = qs('.slot-del', sl);
      const d = state.photos[i];
      if (d) {
        img.src = d; img.hidden = false; del.hidden = false; sl.classList.add('filled');
      } else {
        img.removeAttribute('src'); img.hidden = true; del.hidden = true; sl.classList.remove('filled');
      }
    });
  }

  /* ==========================================================
     CHOIX DU PUZZLE
     ========================================================== */
  const thumbCache = new Map();
  function thumbFor(item) {
    if (item.photoUrl) {
      const img = document.createElement('img');
      img.src = item.photoUrl;
      img.alt = '';
      return img;
    }
    if (!thumbCache.has(item.id)) thumbCache.set(item.id, Illustrations.render(item.id, 300));
    return thumbCache.get(item.id);
  }
  function itemsFor(cat) {
    if (cat === 'famille') return photoItems();
    return (Illustrations.CATEGORIES[cat] || []).map((id) => Illustrations.get(id));
  }
  function updateLevelButtons() {
    qsa('.level-btn').forEach((b) => b.classList.toggle('on', parseInt(b.dataset.level, 10) === save.prefs.level));
  }
  function goPick(cat) {
    cleanupGame();
    state.cat = cat;
    const grid = $('pick-grid');
    grid.innerHTML = '';
    itemsFor(cat).forEach((item) => {
      const b = document.createElement('button');
      b.className = 'pick-item';
      b.setAttribute('role', 'listitem');
      b.setAttribute('aria-label', item.name);
      b.appendChild(thumbFor(item));
      if (save.stickers[item.id]) {
        const badge = document.createElement('span');
        badge.className = 'done-badge';
        badge.textContent = '⭐';
        b.appendChild(badge);
      }
      b.addEventListener('click', () => startGame(item));
      grid.appendChild(b);
    });
    updateLevelButtons();
    showScreen('pick');
  }

  /* ==========================================================
     GÉOMÉTRIE DES PIÈCES (courbes de Bézier)
     ========================================================== */
  // dir : 0 plat, +1 tenon vers l'extérieur, -1 encoche vers l'intérieur
  function addEdge(path, x0, y0, x1, y1, dir) {
    if (!dir) { path.lineTo(x1, y1); return; }
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const nx = uy;
    const ny = -ux;
    function P(s, h) {
      return [x0 + ux * s * len + nx * h * len * dir, y0 + uy * s * len + ny * h * len * dir];
    }
    let a;
    let b;
    let c;
    a = P(0.38, 0); path.lineTo(a[0], a[1]);
    a = P(0.44, 0); b = P(0.44, 0.06); c = P(0.43, 0.10);
    path.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
    a = P(0.34, 0.14); b = P(0.34, 0.26); c = P(0.50, 0.26);
    path.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
    a = P(0.66, 0.26); b = P(0.66, 0.14); c = P(0.57, 0.10);
    path.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
    a = P(0.56, 0.06); b = P(0.56, 0); c = P(0.62, 0);
    path.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
    path.lineTo(x1, y1);
  }
  function makePath(dirs, cw, ch, pad) {
    const p = new Path2D();
    const x = pad;
    const y = pad;
    p.moveTo(x, y);
    addEdge(p, x, y, x + cw, y, dirs.top);
    addEdge(p, x + cw, y, x + cw, y + ch, dirs.right);
    addEdge(p, x + cw, y + ch, x, y + ch, dirs.bottom);
    addEdge(p, x, y + ch, x, y, dirs.left);
    p.closePath();
    return p;
  }
  function dirsFor(g, r, c) {
    if (!g.curved) return { top: 0, right: 0, bottom: 0, left: 0 };
    return {
      top: r === 0 ? 0 : -g.hE[r][c],
      bottom: r === g.rows - 1 ? 0 : g.hE[r + 1][c],
      left: c === 0 ? 0 : -g.vE[r][c],
      right: c === g.cols - 1 ? 0 : g.vE[r][c + 1]
    };
  }

  /* ==========================================================
     JEU
     ========================================================== */
  const playArea = $('play-area');
  const frameEl = $('frame');
  const layer = $('pieces-layer');

  function cleanupGame() {
    const g = state.game;
    if (g) {
      clearTimeout(g.idle);
      clearTimeout(g.hintTimer);
    }
    layer.innerHTML = '';
    $('progress').textContent = '';
    mascot.point(false);
    state.game = null;
  }

  function updateToolButtons() {
    $('btn-eye').classList.toggle('on', !!save.prefs.ghost);
    $('ghost').classList.toggle('off', !save.prefs.ghost);
    $('btn-shape').classList.toggle('on', save.prefs.shape === 'square');
  }

  async function startGame(item) {
    MMAudio.unlock();
    const level = save.prefs.level;
    const dims = LEVELS[level] || LEVELS[1];
    let img;
    try {
      img = item.photoUrl ? await imageToCanvas(item.photoUrl) : Illustrations.render(item.id, 800);
    } catch (e) { return; }
    cleanupGame();
    const g = {
      item: item, level: level, cols: dims[0], rows: dims[1], img: img,
      curved: save.prefs.shape !== 'square',
      pieces: [], placed: new Set(), finished: false, drag: null,
      idle: null, hintPiece: null, hintEl: null, hintTimer: null, hE: [], vE: []
    };
    for (let r = 0; r <= g.rows; r++) {
      g.hE[r] = [];
      for (let c = 0; c < g.cols; c++) g.hE[r][c] = Math.random() < 0.5 ? 1 : -1;
    }
    for (let r = 0; r < g.rows; r++) {
      g.vE[r] = [];
      for (let c = 0; c <= g.cols; c++) g.vE[r][c] = Math.random() < 0.5 ? 1 : -1;
    }
    state.game = g;
    state.art = img;
    showScreen('game');
    updateToolButtons();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (state.game !== g) return;
      buildGame();
      MMAudio.speak(item.name);
      resetIdle();
    }));
  }

  function relRect(el, pa) {
    const r = el.getBoundingClientRect();
    return { x: r.left - pa.left, y: r.top - pa.top, w: r.width, h: r.height };
  }

  function renderPieceCanvas(g, p, dpr) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(2, Math.round(g.W * dpr));
    cv.height = Math.max(2, Math.round(g.H * dpr));
    const cx = cv.getContext('2d');
    const sx = cv.width / (g.cw + 2 * g.pad);
    const sy = cv.height / (g.ch + 2 * g.pad);
    cx.scale(sx, sy);
    const path = makePath(p.dirs, g.cw, g.ch, g.pad);
    cx.save();
    cx.clip(path);
    cx.drawImage(g.img, g.pad - p.c * g.cw, g.pad - p.r * g.ch, 800, 800);
    cx.restore();
    cx.lineJoin = 'round';
    cx.lineWidth = 5;
    cx.strokeStyle = 'rgba(255,255,255,.85)';
    cx.stroke(path);
    cx.lineWidth = 1.6;
    cx.strokeStyle = 'rgba(70,30,90,.28)';
    cx.stroke(path);
    return cv;
  }

  function setBox(g, p, cx, cy, s) {
    const w = g.W * s;
    const h = g.H * s;
    p.el.style.width = w + 'px';
    p.el.style.height = h + 'px';
    p.el.style.left = (cx - w / 2) + 'px';
    p.el.style.top = (cy - h / 2) + 'px';
  }
  function placeLocked(g, p) {
    p.locked = true;
    p.el.style.width = g.W + 'px';
    p.el.style.height = g.H + 'px';
    p.el.style.left = p.tx + 'px';
    p.el.style.top = p.ty + 'px';
    p.el.classList.add('locked');
  }

  function fitScale(g, trays, counts) {
    for (let s = 1.0; s >= 0.2; s -= 0.05) {
      const stepW = g.W * s * 0.78;
      const stepH = g.H * s * 0.78;
      let ok = true;
      for (let i = 0; i < trays.length; i++) {
        const cols = Math.floor(trays[i].w / stepW);
        const rows = Math.floor(trays[i].h / stepH);
        if (cols < 1 || rows < 1 || cols * rows < counts[i]) { ok = false; break; }
      }
      if (ok) return s;
    }
    return 0.2;
  }

  function buildGame() {
    const g = state.game;
    if (!g) return;
    clearTimeout(g.hintTimer);
    g.hintEl = null; g.hintPiece = null; g.drag = null;
    layer.innerHTML = '';
    g.pieces = [];

    const pa = playArea.getBoundingClientRect();
    const fr = frameEl.getBoundingClientRect();
    g.pa = pa;
    g.size = frameEl.clientWidth;
    g.k = g.size / 800;
    g.ox = fr.left - pa.left + frameEl.clientLeft;
    g.oy = fr.top - pa.top + frameEl.clientTop;
    g.cw = 800 / g.cols;
    g.ch = 800 / g.rows;
    g.pad = g.curved ? 0.27 * Math.max(g.cw, g.ch) : 6;
    g.W = (g.cw + 2 * g.pad) * g.k;
    g.H = (g.ch + 2 * g.pad) * g.k;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    // Image modèle + traits de découpe
    const gh = $('ghost').getContext('2d');
    gh.clearRect(0, 0, 800, 800);
    gh.drawImage(g.img, 0, 0, 800, 800);
    const gl = $('grid-lines').getContext('2d');
    gl.clearRect(0, 0, 800, 800);
    gl.lineWidth = 3;
    gl.lineJoin = 'round';
    gl.strokeStyle = 'rgba(255,255,255,.95)';
    gl.setLineDash([10, 8]);

    // Création des pièces
    for (let r = 0; r < g.rows; r++) {
      for (let c = 0; c < g.cols; c++) {
        const p = { i: r * g.cols + c, r: r, c: c, locked: false, dirs: dirsFor(g, r, c) };
        p.tx = g.ox + (c * g.cw - g.pad) * g.k;
        p.ty = g.oy + (r * g.ch - g.pad) * g.k;
        const path = makePath(p.dirs, g.cw, g.ch, g.pad);
        gl.save();
        gl.translate(c * g.cw - g.pad, r * g.ch - g.pad);
        gl.stroke(path);
        gl.restore();
        p.el = renderPieceCanvas(g, p, dpr);
        p.el.className = 'piece';
        attachPieceEvents(p);
        layer.appendChild(p.el);
        g.pieces.push(p);
      }
    }
    gl.setLineDash([]);

    // Pièces déjà posées (reconstruction après rotation d'écran)
    g.pieces.forEach((p) => { if (g.placed.has(p.i)) placeLocked(g, p); });

    // Pioche
    const free = g.pieces.filter((p) => !p.locked);
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = free[i]; free[i] = free[j]; free[j] = t;
    }
    const ra = relRect($('tray-a'), pa);
    const rb = relRect($('tray-b'), pa);
    const trays = [];
    const lists = [];
    if (rb.w > 10) {
      const n1 = Math.ceil(free.length / 2);
      trays.push(ra, rb);
      lists.push(free.slice(0, n1), free.slice(n1));
    } else {
      trays.push(ra);
      lists.push(free);
    }
    const s = fitScale(g, trays, lists.map((l) => l.length));
    const stepW = g.W * s * 0.78;
    const stepH = g.H * s * 0.78;
    trays.forEach((r, ti) => {
      const L = lists[ti];
      if (!L.length) return;
      const cols = Math.max(1, Math.min(L.length, Math.floor(r.w / stepW)));
      const rows = Math.ceil(L.length / cols);
      const cellW = Math.min(r.w / cols, stepW * 1.7);
      const cellH = Math.min(r.h / rows, stepH * 1.7);
      const x0 = r.x + (r.w - cellW * cols) / 2;
      const y0 = r.y + (r.h - cellH * rows) / 2;
      L.forEach((p, i) => {
        p.hx = x0 + cellW * ((i % cols) + 0.5);
        p.hy = y0 + cellH * (Math.floor(i / cols) + 0.5);
        p.hs = s;
        setBox(g, p, p.hx, p.hy, s);
      });
    });
    updateProgress();
  }

  function updateProgress() {
    const g = state.game;
    if (!g) return;
    const n = g.placed.size;
    $('progress').textContent = '⭐'.repeat(n) + '☆'.repeat(g.pieces.length - n);
  }

  /* ---------- Pointer Events sur les pièces ---------- */
  function attachPieceEvents(p) {
    const el = p.el;
    el.addEventListener('pointerdown', (e) => {
      const g = state.game;
      if (!g || p.locked || g.finished || g.drag) return;
      e.preventDefault();
      MMAudio.unlock();
      clearHint();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const r = el.getBoundingClientRect();
      const fx = r.width ? (e.clientX - r.left) / r.width : 0.5;
      const fy = r.height ? (e.clientY - r.top) / r.height : 0.5;
      g.pa = playArea.getBoundingClientRect();
      g.drag = { p: p, id: e.pointerId, fx: fx, fy: fy };
      el.style.transition = 'none';
      el.classList.add('dragging');
      el.style.width = g.W + 'px';
      el.style.height = g.H + 'px';
      el.style.left = (e.clientX - g.pa.left - fx * g.W) + 'px';
      el.style.top = (e.clientY - g.pa.top - fy * g.H) + 'px';
      MMAudio.pop();
      resetIdle();
    });
    el.addEventListener('pointermove', (e) => {
      const g = state.game;
      if (!g || !g.drag || g.drag.p !== p || e.pointerId !== g.drag.id) return;
      e.preventDefault();
      el.style.left = (e.clientX - g.pa.left - g.drag.fx * g.W) + 'px';
      el.style.top = (e.clientY - g.pa.top - g.drag.fy * g.H) + 'px';
    });
    function up(e) {
      const g = state.game;
      if (!g || !g.drag || g.drag.p !== p || e.pointerId !== g.drag.id) return;
      g.drag = null;
      el.classList.remove('dragging');
      try { el.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const L = parseFloat(el.style.left);
      const T = parseFloat(el.style.top);
      if (Math.hypot(L - p.tx, T - p.ty) <= SNAP) {
        lockPiece(p, false);
      } else {
        returnHome(p);
      }
      resetIdle();
    }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  function returnHome(p) {
    const g = state.game;
    if (!g) return;
    p.el.style.transition = 'left .28s ease, top .28s ease, width .28s ease, height .28s ease';
    setBox(g, p, p.hx, p.hy, p.hs);
    setTimeout(() => { p.el.style.transition = ''; }, 320);
  }

  function lockPiece(p, auto) {
    const g = state.game;
    if (!g || p.locked) return;
    const el = p.el;
    el.classList.remove('dragging', 'hint');
    el.style.transition = auto
      ? 'left .5s ease, top .5s ease, width .5s ease, height .5s ease'
      : 'left .12s ease, top .12s ease, width .12s ease, height .12s ease';
    placeLocked(g, p);
    g.placed.add(p.i);
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 700);
    setTimeout(() => { el.style.transition = ''; }, 650);

    MMAudio.ding(g.placed.size - 1);
    vibrate(30);
    mascot.jump();
    updateProgress();
    if (g.item.count) MMAudio.countPiece(g.placed.size);

    if (g.placed.size === g.pieces.length) {
      g.finished = true;
      clearTimeout(g.idle);
      clearHint();
      setTimeout(() => finishPuzzle(g), 1000);
    }
  }

  function finishPuzzle(g) {
    if (state.game !== g) return;
    save.stickers[g.item.id] = (save.stickers[g.item.id] || 0) + 1;
    persist();
    showCelebration('puzzle');
    MMAudio.celebrate(g.item);
    mascot.spin();
  }

  /* ---------- Baguette magique & inactivité ---------- */
  function clearHint() {
    const g = state.game;
    if (!g) return;
    clearTimeout(g.hintTimer);
    if (g.hintEl) { g.hintEl.remove(); g.hintEl = null; }
    if (g.hintPiece) g.hintPiece.el.classList.remove('hint');
    g.hintPiece = null;
    mascot.point(false);
  }
  function showHint(auto) {
    const g = state.game;
    if (!g || g.finished || g.drag) return;
    const left = g.pieces.filter((p) => !p.locked);
    if (!left.length) return;
    if (!auto && g.hintPiece && !g.hintPiece.locked) {
      const hp = g.hintPiece;
      clearHint();
      lockPiece(hp, true);
      return;
    }
    clearHint();
    const p = left[Math.floor(Math.random() * left.length)];
    g.hintPiece = p;
    p.el.classList.add('hint');
    const t = document.createElement('div');
    t.className = 'target-hint';
    t.style.left = (p.tx + g.pad * g.k) + 'px';
    t.style.top = (p.ty + g.pad * g.k) + 'px';
    t.style.width = (g.cw * g.k) + 'px';
    t.style.height = (g.ch * g.k) + 'px';
    layer.appendChild(t);
    g.hintEl = t;
    mascot.point(true);
    MMAudio.sfx('magic');
    g.hintTimer = setTimeout(clearHint, 3400);
  }
  function resetIdle() {
    const g = state.game;
    if (!g || g.finished) return;
    clearTimeout(g.idle);
    g.idle = setTimeout(() => {
      if (state.game === g && !g.finished && !g.drag) showHint(true);
      resetIdle();
    }, IDLE_MS);
  }

  /* ==========================================================
     TRACÉ AU DOIGT
     ========================================================== */
  function starPath(cx, x, y, R) {
    const r = R * 0.5;
    cx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 ? r : R;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i) cx.lineTo(px, py); else cx.moveTo(px, py);
    }
    cx.closePath();
  }

  function openTrace(item, onDone) {
    const strokes = Illustrations.getTrace(item.id, 0.09);
    if (!strokes) { onDone(); return; }
    const cv = $('trace-canvas');
    const cx = cv.getContext('2d');
    const stars = [];
    strokes.forEach((s) => s.forEach((pt) => {
      const x = pt.x * 800;
      const y = pt.y * 800;
      if (!stars.some((o) => Math.hypot(o.x - x, o.y - y) < 34)) stars.push({ x: x, y: y, lit: false });
    }));
    let trail = [];
    let lit = 0;
    let down = false;
    let finished = false;

    function draw() {
      cx.clearRect(0, 0, 800, 800);
      const bg = cx.createRadialGradient(400, 360, 40, 400, 400, 560);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(1, '#efe3ff');
      cx.fillStyle = bg;
      cx.fillRect(0, 0, 800, 800);
      cx.lineCap = 'round';
      cx.lineJoin = 'round';
      cx.lineWidth = 56;
      cx.strokeStyle = 'rgba(177,151,252,.22)';
      strokes.forEach((s) => {
        cx.beginPath();
        s.forEach((pt, i) => { if (i) cx.lineTo(pt.x * 800, pt.y * 800); else cx.moveTo(pt.x * 800, pt.y * 800); });
        cx.stroke();
      });
      if (trail.length > 1) {
        cx.lineWidth = 14;
        cx.strokeStyle = 'rgba(255,184,3,.55)';
        cx.beginPath();
        trail.forEach((pt, i) => { if (i) cx.lineTo(pt.x, pt.y); else cx.moveTo(pt.x, pt.y); });
        cx.stroke();
      }
      stars.forEach((s) => {
        cx.save();
        if (s.lit) {
          cx.shadowColor = 'rgba(255,200,0,.95)';
          cx.shadowBlur = 24;
          starPath(cx, s.x, s.y, 30);
          cx.fillStyle = '#ffd84d';
          cx.fill();
          cx.lineWidth = 4; cx.strokeStyle = '#fff'; cx.stroke();
        } else {
          starPath(cx, s.x, s.y, 24);
          cx.fillStyle = 'rgba(190,180,215,.55)';
          cx.fill();
          cx.lineWidth = 3; cx.strokeStyle = '#fff'; cx.stroke();
        }
        cx.restore();
      });
    }

    function handle(e) {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) * 800 / r.width;
      const y = (e.clientY - r.top) * 800 / r.height;
      trail.push({ x: x, y: y });
      if (trail.length > 50) trail.shift();
      stars.forEach((s) => {
        if (!s.lit && Math.hypot(s.x - x, s.y - y) < 50) {
          s.lit = true;
          lit++;
          MMAudio.ding(lit);
          vibrate(15);
        }
      });
      draw();
      if (!finished && lit === stars.length) {
        finished = true;
        MMAudio.sfx('fanfare');
        mascot.spin();
        MMAudio.speak('Bravo !', { queue: true });
        setTimeout(() => closeModal('modal-trace'), 1900);
      }
    }

    cv.onpointerdown = (e) => {
      e.preventDefault();
      MMAudio.unlock();
      down = true;
      trail = [];
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      handle(e);
    };
    cv.onpointermove = (e) => { if (down && !finished) { e.preventDefault(); handle(e); } };
    cv.onpointerup = () => { down = false; trail = []; draw(); };
    cv.onpointercancel = cv.onpointerup;

    modalHooks['modal-trace'] = onDone;
    draw();
    openModal('modal-trace');
    MMAudio.speak('Trace avec ton doigt !');
  }

  /* ==========================================================
     HISTOIRE & FORMULE MAGIQUE ALEXA
     ========================================================== */
  function openStory(item) {
    const story = Stories.get(item.id);
    $('story-title').textContent = story.title;
    $('story-text').textContent = story.lines.map((l) => l.t).join(' ');
    const phrase = Stories.magicPhrase(item.id);
    $('magic-phrase').textContent = phrase;

    const cv = $('story-canvas');
    const cx = cv.getContext('2d');
    cx.clearRect(0, 0, cv.width, cv.height);
    if (state.art) cx.drawImage(state.art, 0, 0, cv.width, cv.height);

    modalHooks['modal-story'] = () => { goPick(state.cat || item.cat || 'aventures'); };
    openModal('modal-story');
    playStoryFlow(item);
  }
  function playStoryFlow(item) {
    const story = Stories.get(item.id);
    const phrase = Stories.magicPhrase(item.id);
    MMAudio.stopStory();
    MMAudio.stopVoice();
    MMAudio.playStory(story, (i, line) => { $('story-text').textContent = line.t; }).then((ok) => {
      if (ok) {
        $('story-text').textContent = story.lines.map((l) => l.t).join(' ');
        MMAudio.speak(phrase);
      }
    });
  }

  /* ==========================================================
     ALBUM DE GOMMETTES
     ========================================================== */
  function openAlbum() {
    const grid = $('album-grid');
    grid.innerHTML = '';
    let idx = 0;
    function add(emoji, count) {
      const s = document.createElement('div');
      s.className = 'sticker' + (count ? '' : ' locked');
      s.textContent = emoji;
      s.style.animationDelay = (idx++ * 0.04) + 's';
      grid.appendChild(s);
    }
    Illustrations.LIST.forEach((it) => add(it.emoji, save.stickers[it.id]));
    for (let i = 0; i < 4; i++) add('💖', save.stickers['photo-' + i]);
    openModal('modal-album');
    MMAudio.sfx('magic');
  }

  /* ==========================================================
     ANNIVERSAIRES
     ========================================================== */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function checkBirthday() {
    const d = new Date();
    const md = pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    let found = null;
    Object.keys(save.birthdays).forEach((who) => {
      const b = save.birthdays[who];
      if (!found && b && b.date && b.date.slice(5) === md) found = { who: who, name: b.name || '' };
    });
    if (!found && state.testBday) {
      let nm = '';
      Object.keys(save.birthdays).forEach((who) => {
        const b = save.birthdays[who];
        if (!nm && b && b.name) nm = b.name;
      });
      found = { who: 'test', name: nm || 'toi' };
    }
    state.bday = found;
    $('birthday-banner').hidden = !found;
    $('cat-anniversaire').hidden = !found;
    $('birthday-name').textContent = found ? found.name : '';
    if (found && state.screen === 'home') mascot.say('🎂', 2500);
  }

  function openBirthday() {
    const b = state.bday;
    if (!b) return;
    const lit = [true, true, true, true, true];
    state.lit = lit;
    $('birthday-title').textContent = 'Joyeux anniversaire ' + (b.name || '') + ' !';
    Illustrations.renderCake($('cake-canvas'), lit);
    openModal('modal-birthday');
    MMAudio.playBirthday().then((ok) => {
      if (ok) MMAudio.speak('Joyeux anniversaire ' + (b.name || '') + ' !');
    });
  }
  function setupCake() {
    const cv = $('cake-canvas');
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      MMAudio.unlock();
      const lit = state.lit;
      if (!lit) return;
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) * 800 / r.width;
      const y = (e.clientY - r.top) * 800 / r.height;
      let changed = false;
      Illustrations.CANDLES.forEach((c, i) => {
        if (lit[i] && Math.abs(x - c.x) < 34 && y > 170 && y < 320) {
          lit[i] = false;
          changed = true;
        }
      });
      if (!changed) return;
      MMAudio.sfx('pop');
      vibrate(20);
      Illustrations.renderCake(cv, lit);
      if (lit.every((v) => !v)) {
        MMAudio.sfx('fanfare');
        mascot.spin();
        showCelebration('overlay');
        MMAudio.speak('Bravo ! Tu as soufflé toutes les bougies !', { queue: true });
      }
    });
    $('btn-birthday-puzzle').addEventListener('click', () => {
      const item = Illustrations.get('gateau');
      state.cat = 'anniversaire';
      closeModal('modal-birthday');
      startGame(item);
    });
  }

  /* ==========================================================
     COIN PARENTS
     ========================================================== */
  function openParents() {
    MMAudio.preload().then(refreshVoices);
    refreshSlots();
    fillBirthdayForm();
    openModal('modal-parents');
  }

  function setupTabs() {
    qsa('.tab').forEach((t) => {
      t.addEventListener('click', () => {
        qsa('.tab').forEach((x) => x.classList.toggle('active', x === t));
        qsa('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === t.dataset.tab));
      });
    });
  }

  function setupPhotos() {
    const input = $('photo-input');
    qsa('.photo-slot').forEach((sl) => {
      const i = sl.dataset.slot;
      qs('.slot-add', sl).addEventListener('click', () => {
        state.pendingSlot = i;
        input.value = '';
        input.click();
      });
      qs('.slot-del', sl).addEventListener('click', async () => {
        await MMDB.del('photos', String(i));
        delete state.photos[i];
        refreshSlots();
      });
    });
    input.addEventListener('change', () => {
      const f = input.files && input.files[0];
      handlePhotoFile(f, state.pendingSlot);
    });
  }

  function refreshVoices() {
    qsa('.voice-row').forEach((row) => {
      const who = row.dataset.who;
      const has = MMAudio.hasVoice(who);
      const recording = MMAudio.isRecording && state.recWho === who;
      qs('.v-play', row).disabled = !has || recording;
      qs('.v-del', row).disabled = !has || recording;
      const rec = qs('.v-rec', row);
      rec.classList.toggle('recording', recording);
      rec.textContent = recording ? '⏹️' : '⏺️';
      if (!recording) qs('.v-state', row).textContent = has ? '✔ Message enregistré' : '';
    });
  }
  function endRec(who, ok) {
    state.recWho = null;
    refreshVoices();
    const row = qs('.voice-row[data-who="' + who + '"]');
    if (row) qs('.v-state', row).textContent = ok ? '✔ Message enregistré' : '⚠️ Enregistrement impossible';
  }
  function setupVoices() {
    MMAudio.onRecordingEnd = (who, ok) => endRec(who, ok);
    qsa('.voice-row').forEach((row) => {
      const who = row.dataset.who;
      qs('.v-rec', row).addEventListener('click', async () => {
        if (MMAudio.isRecording) {
          const w = state.recWho;
          const ok = await MMAudio.stopRecording();
          endRec(w, ok);
          if (w === who) return;
        }
        const ok = await MMAudio.startRecording(who);
        if (ok) {
          state.recWho = who;
          refreshVoices();
          qs('.v-state', row).textContent = '🔴 Enregistrement… appuyez sur ⏹️ pour terminer (20 s max)';
        } else {
          qs('.v-state', row).textContent = '⚠️ Micro indisponible ou refusé (HTTPS et autorisation requis)';
        }
      });
      qs('.v-play', row).addEventListener('click', () => { MMAudio.playVoice(who); });
      qs('.v-del', row).addEventListener('click', async () => {
        await MMAudio.deleteVoice(who);
        refreshVoices();
      });
    });
  }

  function fillBirthdayForm() {
    qsa('.bd-row').forEach((row) => {
      const b = save.birthdays[row.dataset.who] || {};
      qs('.bd-name', row).value = b.name || '';
      qs('.bd-date', row).value = b.date || '';
    });
  }
  function setupBirthdayForm() {
    $('birthday-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const out = {};
      qsa('.bd-row').forEach((row) => {
        const name = qs('.bd-name', row).value.trim();
        const date = qs('.bd-date', row).value;
        if (name || date) out[row.dataset.who] = { name: name, date: date };
      });
      save.birthdays = out;
      persist();
      checkBirthday();
      const note = $('birthday-saved');
      note.hidden = false;
      setTimeout(() => { note.hidden = true; }, 2200);
    });
    $('btn-test-birthday').addEventListener('click', () => {
      state.testBday = true;
      checkBirthday();
      closeModal('modal-parents');
      goHome();
    });
  }

  function fillAlexaList() {
    const ul = $('alexa-list');
    ul.innerHTML = '';
    Stories.all().forEach((s) => {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = s.sticker + ' ' + s.title;
      const p = document.createElement('span');
      p.textContent = '« ' + s.alexa + ' »';
      li.appendChild(b);
      li.appendChild(p);
      ul.appendChild(li);
    });
  }

  /* ==========================================================
     NAVIGATION
     ========================================================== */
  function goHome() {
    cleanupGame();
    hideCelebration();
    qsa('.modal').forEach((m) => { if (!m.hidden) { delete modalHooks[m.id]; closeModal(m.id); } });
    MMAudio.stopStory();
    MMAudio.cancelSpeech();
    MMAudio.stopVoice();
    showScreen('home');
  }

  /* ==========================================================
     INITIALISATION
     ========================================================== */
  function init() {
    setupDecor();
    setupCake();
    setupTabs();
    setupPhotos();
    setupVoices();
    setupBirthdayForm();
    fillAlexaList();

    MMAudio.setMuted(!!save.prefs.muted);
    updateSoundIcon();
    applyTheme();
    setInterval(applyTheme, 60000);
    setInterval(checkBirthday, 60000);

    // Déblocage audio au premier toucher (iOS / Android)
    document.addEventListener('pointerdown', () => {
      MMAudio.unlock();
      if (!state.unlocked) {
        state.unlocked = true;
        state.lastNight = null;
        applyTheme();
      }
      const g = state.game;
      if (g && !g.finished) resetIdle();
    }, true);

    // Barre supérieure
    setupHold($('btn-home'), goHome);
    setupHold($('btn-parents'), openParents);
    qsa('.theme-btn').forEach((b) => {
      b.addEventListener('click', () => {
        save.prefs.theme = b.dataset.theme;
        state.nightOverride = 'off';
        persist();
        applyTheme();
        MMAudio.sfx('magic');
      });
    });
    $('btn-moon').addEventListener('click', () => {
      state.nightOverride = isNightNow() ? 'off' : 'on';
      applyTheme();
      MMAudio.sfx('stars');
    });
    $('btn-sound').addEventListener('click', () => {
      save.prefs.muted = !save.prefs.muted;
      MMAudio.setMuted(save.prefs.muted);
      if (!save.prefs.muted) { MMAudio.unlock(); MMAudio.setNight(isNightNow()); }
      updateSoundIcon();
      persist();
    });

    // Accueil
    qsa('.cat-card').forEach((b) => {
      b.addEventListener('click', () => {
        MMAudio.unlock();
        const cat = b.dataset.cat;
        if (cat === 'famille' && !photoItems().length) {
          mascot.say('📷❓', 2600);
          MMAudio.speak('Demande à papa ou maman d\'ajouter des photos !');
          return;
        }
        MMAudio.sfx('pop');
        goPick(cat);
      });
    });
    $('btn-album').addEventListener('click', openAlbum);
    $('btn-birthday').addEventListener('click', openBirthday);

    // Niveaux
    qsa('.level-btn').forEach((b) => {
      b.addEventListener('click', () => {
        save.prefs.level = parseInt(b.dataset.level, 10);
        persist();
        updateLevelButtons();
        MMAudio.sfx('pop');
      });
    });

    // Outils de jeu
    $('btn-eye').addEventListener('click', () => {
      save.prefs.ghost = !save.prefs.ghost;
      persist();
      updateToolButtons();
    });
    $('btn-wand').addEventListener('click', () => { MMAudio.unlock(); showHint(false); });
    $('btn-shape').addEventListener('click', () => {
      save.prefs.shape = save.prefs.shape === 'square' ? 'curved' : 'square';
      persist();
      const g = state.game;
      if (g && !g.finished) { g.curved = save.prefs.shape !== 'square'; buildGame(); }
      updateToolButtons();
    });

    // Célébration -> tracé (si lettre/chiffre) -> histoire
    $('btn-celebration-next').addEventListener('click', () => {
      const g = state.game;
      if (!g) { hideCelebration(); return; }
      hideCelebration();
      MMAudio.cancelSpeech();
      MMAudio.stopVoice();
      const item = g.item;
      const next = () => openStory(item);
      if (item.trace) openTrace(item, next); else next();
    });

    // Histoire
    $('btn-story-play').addEventListener('click', () => {
      const g = state.game;
      const id = g ? g.item.id : null;
      if (id) playStoryFlow(g.item);
    });
    $('btn-story-stop').addEventListener('click', () => MMAudio.stopStory());

    // Fermeture générique des modales
    qsa('[data-close]').forEach((b) => {
      b.addEventListener('click', () => closeModal(b.dataset.close));
    });

    // Rotation / redimensionnement
    let rz = null;
    function onResize() {
      clearTimeout(rz);
      rz = setTimeout(() => {
        const g = state.game;
        if (state.screen === 'game' && g && !g.finished && !g.drag) buildGame();
      }, 250);
    }
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    // Données persistantes
    MMAudio.preload();
    loadPhotos().then(() => { checkBirthday(); });
    checkBirthday();
    showScreen('home');

    // PWA hors-ligne
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => { /* ignore */ });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
