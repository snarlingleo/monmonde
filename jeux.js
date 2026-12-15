/* ==========================================================
   Mon Monde Puzzle - jeux.js
   - Progression douce : proposition du niveau supérieur après 3 réussites
   - Indice adaptatif : la baguette magique s'active plus tôt si l'enfant hésite
   - Mini-jeux : Couleurs, Formes, Mémoire, Intrus (carte 🎮 sur l'accueil)
   - Réglages dans le Coin Parents (onglet « Plus »)
   À charger en dernier (après app.js et extras.js).
   ========================================================== */
(function (global) {
  'use strict';

  const A = global.MMAudio;
  if (!A) return;

  const KEY = 'mmp-jeux-v1';
  const SAVE_KEY = 'mmp-save-v1';
  const SLOW_GAP = 15000;
  const HINT_DELAYS = [0, 14, 10, 8];
  const TOTAL_ROUNDS = 5;
  const SLOW_LABELS = ['à l\'aise', 'un peu lent', 'hésite souvent', 'a besoin d\'aide'];

  const $ = (id) => document.getElementById(id);
  const qs = (s, r) => (r || document).querySelector(s);
  const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }

  /* ---------- Données ---------- */
  function fresh() {
    return { streak: { level: 0, n: 0 }, slow: 0, pending: 0, autoLevel: true, adaptive: true, played: {} };
  }
  function load() {
    const b = fresh();
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && typeof d === 'object') {
        b.streak = d.streak && typeof d.streak === 'object' ? d.streak : b.streak;
        b.slow = Math.max(0, Math.min(3, Number(d.slow) || 0));
        b.pending = Number(d.pending) || 0;
        b.autoLevel = d.autoLevel !== false;
        b.adaptive = d.adaptive !== false;
        b.played = d.played || {};
      }
    } catch (e) { /* ignore */ }
    return b;
  }
  const J = load();
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(J)); } catch (e) { /* ignore */ }
  }
  function currentLevel() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      return (s && s.prefs && s.prefs.level) || 1;
    } catch (e) { return 1; }
  }

  /* ---------- Styles ---------- */
  (function css() {
    const st = document.createElement('style');
    st.textContent = [
      '.jx-card { width: min(96vw, 780px); min-height: min(78vh, 560px); justify-content: flex-start; }',
      '.jx-bar { display: flex; align-items: center; gap: 14px; min-height: 58px; width: 100%; padding-right: 64px; }',
      '.jx-stars { font-size: 30px; letter-spacing: 2px; }',
      '.jx-stage { width: 100%; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; padding: 6px 0 10px; }',
      '.jx-menu { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }',
      '.jx-menu .btn.card { width: clamp(120px, 30vw, 200px); }',
      '.jx-ask { height: auto; padding: 10px 24px; border-radius: 32px; gap: 12px; }',
      '.jx-ask .ico { font-size: 34px; }',
      '.jx-say { font-size: 20px; font-weight: 800; color: #fff; text-shadow: 0 2px 3px rgba(0,0,0,.25); }',
      '.jx-choices { display: flex; flex-wrap: wrap; gap: 22px; justify-content: center; }',
      '.jx-choice { width: clamp(96px, 22vw, 150px); aspect-ratio: 1; border-radius: 38px; background: #fff;',
      '  display: flex; align-items: center; justify-content: center; font-size: clamp(52px, 12vw, 84px); line-height: 1;',
      '  box-shadow: 0 8px 0 var(--btn-shadow), 0 14px 22px rgba(0,0,0,.18); transition: transform .12s ease; }',
      '.jx-choice:active { transform: translateY(6px); }',
      '.jx-choice.round { border-radius: 50%; box-shadow: 0 8px 0 rgba(0,0,0,.22), 0 14px 22px rgba(0,0,0,.18), inset 0 -8px 14px rgba(0,0,0,.12); }',
      '.jx-choice svg { width: 82%; height: 82%; }',
      '.jx-choice.good { animation: jxpop .6s ease; outline: 6px solid #6ee07a; outline-offset: 4px; }',
      '.jx-choice.bad { animation: jxwob .45s ease; }',
      '.jx-choice.help { animation: pulse 1s ease-in-out infinite; outline: 6px solid var(--accent); outline-offset: 4px; }',
      '.mem-grid { display: grid; gap: 14px; justify-content: center; }',
      '.mem-card { width: clamp(70px, 18vw, 118px); aspect-ratio: 3 / 4; border-radius: 26px; font-size: clamp(36px, 9vw, 64px); line-height: 1;',
      '  background: linear-gradient(180deg, var(--btn-a), var(--btn-b)); color: #fff;',
      '  box-shadow: 0 7px 0 var(--btn-shadow), 0 12px 18px rgba(0,0,0,.18), inset 0 5px 8px rgba(255,255,255,.5);',
      '  display: flex; align-items: center; justify-content: center; }',
      '.mem-card.up { background: #fff; animation: jxflip .35s ease; }',
      '.mem-card.done { background: #eaffef; outline: 5px solid #6ee07a; animation: jxpop .5s ease; }',
      '.jx-win { display: flex; flex-direction: column; align-items: center; gap: 24px; }',
      '.jx-trophy { font-size: clamp(90px, 22vw, 160px); line-height: 1; animation: bob 2s ease-in-out infinite; }',
      '.jx-row { display: flex; gap: 22px; justify-content: center; }',
      '#jx-propose { position: fixed; inset: 0; z-index: 70; display: flex; align-items: center; justify-content: center;',
      '  background: rgba(60,30,90,.5); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: fadeIn .3s ease; }',
      '#jx-propose[hidden] { display: none !important; }',
      '.jx-pcard { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 26px 34px; border-radius: 44px;',
      '  background: var(--card); color: var(--ink); box-shadow: 0 20px 60px rgba(0,0,0,.35); animation: popIn .45s cubic-bezier(.2,1.4,.4,1); }',
      '.jx-pstars { font-size: clamp(34px, 8vw, 54px); letter-spacing: 3px; }',
      '.jx-arrow { font-size: 54px; line-height: 1; transform: rotate(90deg); }',
      '#jx-info { font-weight: 800; }',
      '@keyframes jxwob { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-12px); } 40% { transform: translateX(12px); } 60% { transform: translateX(-8px); } 80% { transform: translateX(8px); } }',
      '@keyframes jxpop { 0% { transform: scale(1); } 40% { transform: scale(1.18); } 100% { transform: scale(1); } }',
      '@keyframes jxflip { 0% { transform: scaleX(.1); } 100% { transform: scaleX(1); } }'
    ].join('\n');
    document.head.appendChild(st);
  })();

  /* ==========================================================
     1. SUIVI DE LA PARTIE : hésitations, indice adaptatif, progression
     ========================================================== */
  const g = { locked: 0, last: 0, hint: 0, gaps: 0 };
  let lastPtr = Date.now();

  document.addEventListener('pointerdown', () => { lastPtr = Date.now(); }, true);
  document.addEventListener('pointerup', () => { lastPtr = Date.now(); }, true);

  function resetGame() {
    g.locked = 0;
    g.last = Date.now();
    g.hint = 0;
    g.gaps = 0;
  }
  function anyModalOpen() {
    return qsa('.modal').some((m) => !m.hidden);
  }

  function poll() {
    if (document.hidden || document.body.dataset.screen !== 'game') return;
    const layer = $('pieces-layer');
    if (!layer) return;
    const total = qsa('.piece', layer).length;
    const locked = qsa('.piece.locked', layer).length;
    const now = Date.now();

    if (locked > g.locked) {
      if (now - g.last > SLOW_GAP) g.gaps++;
      g.last = now;
    }
    g.locked = locked;

    const delay = HINT_DELAYS[J.slow] * 1000;
    const cel = $('celebration');
    if (!J.adaptive || !delay || !total || locked >= total) return;
    if ((cel && !cel.hidden) || anyModalOpen()) return;
    if (qs('.piece.dragging', layer) || qs('.target-hint', layer)) return;
    if (now - Math.max(g.last, g.hint) < delay) return;
    if (now - lastPtr < 2500) return;
    g.hint = now;
    const wand = $('btn-wand');
    if (wand) wand.click();
  }

  function onComplete() {
    const lv = currentLevel();
    if (!J.streak || J.streak.level !== lv) J.streak = { level: lv, n: 0 };
    J.streak.n++;
    if (g.gaps >= 2) J.slow = Math.min(3, J.slow + 1);
    else if (g.gaps === 0) J.slow = Math.max(0, J.slow - 1);
    if (J.autoLevel && lv < 4 && J.streak.n >= 3 && J.slow <= 1) {
      J.pending = lv + 1;
      J.streak = { level: lv, n: 0 };
    }
    persist();
    renderInfo();
  }

  function watchCompletion() {
    const cel = $('celebration');
    const next = $('btn-celebration-next');
    if (!cel || !next) return;
    let wasHidden = cel.hidden;
    new MutationObserver(() => {
      const nowHidden = cel.hidden;
      if (wasHidden && !nowHidden && !next.hidden) onComplete();
      wasHidden = nowHidden;
    }).observe(cel, { attributes: true, attributeFilter: ['hidden'] });
  }

  /* ---------- Proposition du niveau supérieur ---------- */
  function buildPropose() {
    const o = document.createElement('div');
    o.id = 'jx-propose';
    o.hidden = true;
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', 'Niveau suivant');
    o.innerHTML =
      '<div class="jx-pcard">' +
      '<div class="jx-pstars" id="jx-pfrom"></div>' +
      '<div class="jx-arrow">➡️</div>' +
      '<div class="jx-pstars" id="jx-pto"></div>' +
      '<div class="jx-row">' +
      '<button id="jx-yes" class="btn big" aria-label="Oui"><span class="ico">✅</span></button>' +
      '<button id="jx-no" class="btn big" aria-label="Non"><span class="ico">❌</span></button>' +
      '</div></div>';
    document.body.appendChild(o);

    $('jx-yes').addEventListener('click', () => {
      const lv = J.pending;
      J.pending = 0;
      J.streak = { level: lv, n: 0 };
      persist();
      o.hidden = true;
      const b = qs('.level-btn[data-level="' + lv + '"]');
      if (b) b.click();
      A.ding(4);
      A.speak('C\'est parti !');
    });
    $('jx-no').addEventListener('click', () => {
      J.pending = 0;
      J.streak = { level: currentLevel(), n: 0 };
      persist();
      o.hidden = true;
      A.sfx('pop');
    });
  }

  function showPropose() {
    const o = $('jx-propose');
    if (!o || !o.hidden || !J.pending || !J.autoLevel) return;
    if (document.body.dataset.screen !== 'pick') return;
    const lv = currentLevel();
    if (J.pending <= lv || J.pending > 4) { J.pending = 0; persist(); return; }
    $('jx-pfrom').textContent = '⭐'.repeat(lv);
    $('jx-pto').textContent = '⭐'.repeat(J.pending);
    o.hidden = false;
    A.sfx('magic');
    A.speak('Tu veux essayer avec plus de pièces ?');
  }

  function onScreen() {
    const s = document.body.dataset.screen;
    if (s === 'game') resetGame();
    if (s === 'pick' && J.pending) setTimeout(showPropose, 500);
  }

  /* ==========================================================
     2. MINI-JEUX
     ========================================================== */
  let modal = null;
  let stage = null;
  let starsEl = null;
  let backBtn = null;
  let token = 0;
  let hintT = null;

  function live(t) { return t === token && modal && !modal.hidden; }

  function buildModal() {
    const m = document.createElement('div');
    m.id = 'modal-jeux';
    m.className = 'modal';
    m.hidden = true;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-label', 'Jeux');
    m.innerHTML =
      '<div class="modal-card jx-card">' +
      '<button id="jx-close" class="btn round modal-close" aria-label="Fermer"><span class="ico">✖️</span></button>' +
      '<div class="jx-bar">' +
      '<button id="jx-back" class="btn round" aria-label="Retour aux jeux" hidden><span class="ico">⬅️</span></button>' +
      '<span id="jx-stars" class="jx-stars"></span>' +
      '</div>' +
      '<div id="jx-stage" class="jx-stage"></div>' +
      '</div>';
    document.body.appendChild(m);
    modal = m;
    stage = $('jx-stage');
    starsEl = $('jx-stars');
    backBtn = $('jx-back');

    $('jx-close').addEventListener('click', () => { m.hidden = true; });
    backBtn.addEventListener('click', () => { A.sfx('pop'); showMenu(); });
    new MutationObserver(() => {
      if (m.hidden) {
        token++;
        clearTimeout(hintT);
        A.cancelSpeech();
      }
    }).observe(m, { attributes: true, attributeFilter: ['hidden'] });
  }

  function setStars(done, total) {
    starsEl.textContent = '⭐'.repeat(done) + '☆'.repeat(Math.max(0, total - done));
  }

  function burst(n) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement('div');
      s.className = 'fstar';
      s.textContent = '⭐';
      s.style.left = rnd(5, 90) + '%';
      s.style.top = rnd(5, 30) + '%';
      s.style.animationDelay = (i * 0.08) + 's';
      modal.appendChild(s);
      setTimeout(() => s.remove(), 2900);
    }
  }

  const GAMES = [
    { k: 'couleurs', e: '🎨', label: 'Couleurs', run: function () { choiceGame(makeColors, 'couleurs'); } },
    { k: 'formes', e: '🔺', label: 'Formes', run: function () { choiceGame(makeShapes, 'formes'); } },
    { k: 'memoire', e: '🃏', label: 'Mémoire', run: function () { runMemory(3); } },
    { k: 'intrus', e: '🔍', label: 'Intrus', run: function () { choiceGame(makeOdd, 'intrus'); } }
  ];

  function showMenu() {
    token++;
    clearTimeout(hintT);
    A.cancelSpeech();
    backBtn.hidden = true;
    starsEl.textContent = '';
    stage.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'jx-menu';
    GAMES.forEach((gm) => {
      const b = document.createElement('button');
      b.className = 'btn card';
      b.setAttribute('aria-label', gm.label);
      b.innerHTML = '<span class="cat-ico" aria-hidden="true">' + gm.e + '</span>';
      b.addEventListener('click', () => {
        A.unlock();
        A.sfx('pop');
        backBtn.hidden = false;
        gm.run();
      });
      grid.appendChild(b);
    });
    stage.appendChild(grid);
  }

  function openJeux() {
    showMenu();
    modal.hidden = false;
    A.sfx('magic');
  }

  function win(t, again) {
    if (!live(t)) return;
    clearTimeout(hintT);
    setStars(TOTAL_ROUNDS, TOTAL_ROUNDS);
    stage.innerHTML =
      '<div class="jx-win"><div class="jx-trophy">🏆</div>' +
      '<div class="jx-row">' +
      '<button id="jx-again" class="btn big" aria-label="Rejouer"><span class="ico">🔁</span></button>' +
      '<button id="jx-menu" class="btn big" aria-label="Autres jeux"><span class="ico">🎮</span></button>' +
      '</div></div>';
    $('jx-again').addEventListener('click', () => { A.sfx('pop'); again(); });
    $('jx-menu').addEventListener('click', () => { A.sfx('pop'); showMenu(); });
    A.sfx('fanfare');
    burst(10);
    A.speak('Bravo ! Tu es formidable !');
  }

  /* ---------- Moteur « Touche le bon » (couleurs, formes, intrus) ---------- */
  function choiceGame(make, key) {
    const t = ++token;
    clearTimeout(hintT);
    let round = 0;

    function next() {
      if (!live(t)) return;
      if (round >= TOTAL_ROUNDS) {
        J.played[key] = (J.played[key] || 0) + 1;
        persist();
        win(t, function () { choiceGame(make, key); });
        return;
      }
      setStars(round, TOTAL_ROUNDS);
      const r = make(round);
      let tries = 0;
      let locked = false;
      stage.innerHTML = '';

      const ask = document.createElement('button');
      ask.className = 'btn jx-ask';
      ask.setAttribute('aria-label', 'Réécouter la consigne');
      ask.innerHTML = '<span class="ico">🔊</span><span class="jx-say"></span>';
      qs('.jx-say', ask).textContent = r.say;
      ask.addEventListener('click', () => { A.unlock(); A.speak(r.say); });

      const row = document.createElement('div');
      row.className = 'jx-choices';
      r.options.forEach((o) => {
        const b = document.createElement('button');
        b.className = 'jx-choice' + (o.round ? ' round' : '');
        o.draw(b);
        o.el = b;
        b.addEventListener('click', () => {
          if (locked) return;
          A.unlock();
          if (o.ok) {
            locked = true;
            b.classList.add('good');
            A.ding(round);
            burst(6);
            round++;
            clearTimeout(hintT);
            setTimeout(next, 1200);
          } else {
            tries++;
            b.classList.remove('bad');
            void b.offsetWidth;
            b.classList.add('bad');
            A.sfx('pop');
            A.speak('Essaie encore !');
            if (tries >= 2) {
              const good = r.options.filter((x) => x.ok)[0];
              if (good && good.el) good.el.classList.add('help');
            }
          }
        });
        row.appendChild(b);
      });
      stage.appendChild(ask);
      stage.appendChild(row);
      A.speak(r.say);

      clearTimeout(hintT);
      hintT = setTimeout(() => {
        if (!live(t) || locked) return;
        const good = r.options.filter((x) => x.ok)[0];
        if (good && good.el) good.el.classList.add('help');
        A.speak(r.say);
      }, 9000);
    }
    next();
  }

  /* ---------- Couleurs ---------- */
  const COLORS = [
    { a: 'le rouge', c: '#ff4d4d' },
    { a: 'le bleu', c: '#3b82f6' },
    { a: 'le jaune', c: '#ffd23f' },
    { a: 'le vert', c: '#3ecf6b' },
    { a: 'l\'orange', c: '#ff9f1c' },
    { a: 'le rose', c: '#ff7ac8' },
    { a: 'le violet', c: '#9b6bff' }
  ];
  function makeColors(round) {
    const opts = shuffle(COLORS).slice(0, round < 2 ? 3 : 4);
    const target = pick(opts);
    return {
      say: 'Touche ' + target.a + ' !',
      options: opts.map((c) => ({
        ok: c === target,
        round: true,
        draw: function (b) { b.style.background = c.c; b.setAttribute('aria-label', c.a); }
      }))
    };
  }

  /* ---------- Formes ---------- */
  function starPoints() {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? 19 : 42;
      pts.push((50 + Math.cos(a) * r).toFixed(1) + ',' + (54 + Math.sin(a) * r).toFixed(1));
    }
    return pts.join(' ');
  }
  const SHAPES = [
    { a: 'le cercle', svg: function (c) { return '<circle cx="50" cy="50" r="40" fill="' + c + '"/>'; } },
    { a: 'le carré', svg: function (c) { return '<rect x="14" y="14" width="72" height="72" rx="8" fill="' + c + '"/>'; } },
    { a: 'le triangle', svg: function (c) { return '<polygon points="50,10 92,86 8,86" fill="' + c + '" stroke="' + c + '" stroke-width="6" stroke-linejoin="round"/>'; } },
    { a: 'l\'étoile', svg: function (c) { return '<polygon points="' + starPoints() + '" fill="' + c + '" stroke="' + c + '" stroke-width="5" stroke-linejoin="round"/>'; } },
    { a: 'le cœur', svg: function (c) { return '<path d="M50 88 C10 58 6 30 28 20 C40 15 50 24 50 32 C50 24 60 15 72 20 C94 30 90 58 50 88Z" fill="' + c + '"/>'; } },
    { a: 'le losange', svg: function (c) { return '<polygon points="50,8 90,50 50,92 10,50" fill="' + c + '" stroke="' + c + '" stroke-width="5" stroke-linejoin="round"/>'; } }
  ];
  function makeShapes(round) {
    const opts = shuffle(SHAPES).slice(0, round < 2 ? 3 : 4);
    const target = pick(opts);
    const cols = shuffle(COLORS);
    return {
      say: 'Touche ' + target.a + ' !',
      options: opts.map((s, i) => ({
        ok: s === target,
        round: false,
        draw: function (b) {
          b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + s.svg(cols[i].c) + '</svg>';
          b.setAttribute('aria-label', s.a);
        }
      }))
    };
  }

  /* ---------- Intrus ---------- */
  const ODD_SETS = [
    ['🐱', '🐶'], ['🍎', '🍌'], ['🚗', '🚀'], ['🐟', '🐦'], ['🌞', '🌙'],
    ['🍓', '🍇'], ['🐰', '🐻'], ['⭐', '❤️'], ['🌸', '🌳'], ['🎈', '🎁']
  ];
  function makeOdd(round) {
    const set = pick(ODD_SETS);
    const flip = Math.random() < 0.5;
    const common = flip ? set[0] : set[1];
    const odd = flip ? set[1] : set[0];
    const n = round < 2 ? 3 : 4;
    const arr = [];
    for (let i = 0; i < n - 1; i++) arr.push({ ok: false, e: common });
    arr.push({ ok: true, e: odd });
    return {
      say: 'Trouve celui qui est différent !',
      options: shuffle(arr).map((o) => ({
        ok: o.ok,
        round: false,
        draw: function (b) { b.textContent = o.e; }
      }))
    };
  }

  /* ---------- Mémoire ---------- */
  const MEM_EMOJIS = ['🐱', '🐶', '🐰', '🐻', '🦄', '🐟', '🍎', '🍓', '⭐', '🌞', '🎈', '🚀'];

  function runMemory(pairs) {
    const t = ++token;
    clearTimeout(hintT);
    const faces = shuffle(MEM_EMOJIS).slice(0, pairs);
    const deck = shuffle(faces.concat(faces));
    const cols = deck.length <= 6 ? 3 : 4;
    let first = null;
    let busy = false;
    let found = 0;

    stage.innerHTML = '';
    setStars(0, pairs);
    const grid = document.createElement('div');
    grid.className = 'mem-grid';
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', auto)';
    stage.appendChild(grid);
    A.speak('Trouve les paires !');

    deck.forEach((face) => {
      const b = document.createElement('button');
      b.className = 'mem-card';
      b.setAttribute('aria-label', 'Carte');
      b.textContent = '❓';
      b.addEventListener('click', () => {
        if (!live(t) || busy || b.classList.contains('up') || b.classList.contains('done')) return;
        A.unlock();
        b.classList.add('up');
        b.textContent = face;
        A.sfx('pop');
        if (!first) { first = { b: b, f: face }; return; }
        const a = first;
        first = null;
        if (a.f === face) {
          found++;
          busy = true;
          setTimeout(() => {
            if (!live(t)) return;
            a.b.classList.remove('up'); a.b.classList.add('done');
            b.classList.remove('up'); b.classList.add('done');
            A.ding(found);
            burst(4);
            setStars(found, pairs);
            busy = false;
            if (found === pairs) {
              J.played.memoire = (J.played.memoire || 0) + 1;
              persist();
              setTimeout(() => {
                win(t, function () { runMemory(Math.min(6, pairs + 1)); });
              }, 700);
            }
          }, 450);
        } else {
          busy = true;
          setTimeout(() => {
            if (!live(t)) return;
            a.b.classList.remove('up'); a.b.textContent = '❓';
            b.classList.remove('up'); b.textContent = '❓';
            busy = false;
          }, 900);
        }
      });
      grid.appendChild(b);
    });
  }

  /* ==========================================================
     3. CARTE 🎮 SUR L'ACCUEIL
     ========================================================== */
  function addCard() {
    const box = $('categories');
    if (!box || box.querySelector('[data-jeux]')) return;
    const b = document.createElement('button');
    b.className = 'btn card';
    b.dataset.jeux = '1';
    b.setAttribute('aria-label', 'Jeux');
    b.innerHTML = '<span class="cat-ico" aria-hidden="true">🎮</span>';
    b.addEventListener('click', () => { A.unlock(); openJeux(); });
    const ann = $('cat-anniversaire');
    box.insertBefore(b, ann && ann.parentNode === box ? ann : null);
  }

  /* ==========================================================
     4. RÉGLAGES PARENTS (onglet « Plus »)
     ========================================================== */
  function renderInfo() {
    const info = $('jx-info');
    if (!info) return;
    info.textContent = 'Suivi : l\'enfant ' + SLOW_LABELS[J.slow] +
      ' · série de réussites : ' + ((J.streak && J.streak.n) || 0) + '/3';
    const a = $('jx-opt-level');
    const b = $('jx-opt-hint');
    if (a) a.classList.toggle('on', !!J.autoLevel);
    if (b) b.classList.toggle('on', !!J.adaptive);
  }

  function buildSettings() {
    const panel = $('tab-extras');
    if (!panel || $('jx-info')) return;
    const h = document.createElement('h3');
    h.textContent = '🎯 Aide adaptative';
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'Le niveau supérieur est proposé après 3 puzzles réussis d\'affilée. La baguette magique se déclenche plus tôt si l\'enfant hésite.';
    const chips = document.createElement('div');
    chips.className = 'ex-chips';
    const a = document.createElement('button');
    a.id = 'jx-opt-level';
    a.className = 'ex-chip';
    a.textContent = '⭐ Proposer le niveau suivant';
    a.addEventListener('click', () => { J.autoLevel = !J.autoLevel; if (!J.autoLevel) J.pending = 0; persist(); renderInfo(); });
    const b = document.createElement('button');
    b.id = 'jx-opt-hint';
    b.className = 'ex-chip';
    b.textContent = '🪄 Indice adaptatif';
    b.addEventListener('click', () => { J.adaptive = !J.adaptive; persist(); renderInfo(); });
    chips.appendChild(a);
    chips.appendChild(b);
    const info = document.createElement('span');
    info.id = 'jx-info';
    info.className = 'ex-msg';
    panel.appendChild(h);
    panel.appendChild(p);
    panel.appendChild(chips);
    panel.appendChild(info);
    renderInfo();
  }

  /* ==========================================================
     INITIALISATION
     ========================================================== */
  function init() {
    buildModal();
    buildPropose();
    addCard();
    buildSettings();
    watchCompletion();
    new MutationObserver(onScreen).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
    setInterval(poll, 1000);
    onScreen();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
