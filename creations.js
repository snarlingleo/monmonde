/* ==========================================================
   Mon Monde Puzzle - creations.js
   1. Niveaux 5 (16 pièces) et 6 (20 pièces) : boutons ajoutés au sélecteur
      (nécessite LEVELS étendu dans app.js)
   2. Photos de famille : prénom saisi par les parents, prononcé au jeu
   3. Coloriage libre : couleurs, gomme, tailles, annuler, galerie de 12 dessins
   À charger après decouvertes.js et AVANT app.js.
   ========================================================== */
(function (global) {
  'use strict';

  const A = global.MMAudio;
  if (!A) return;

  const $ = (id) => document.getElementById(id);
  const qs = (s, r) => (r || document).querySelector(s);
  const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ==========================================================
     1. NIVEAUX 16 ET 20 PIÈCES
     ========================================================== */
  function addLevels() {
    const btns = qsa('.level-btn');
    if (!btns.length || qs('.level-btn[data-level="5"]')) return;
    const last = btns[btns.length - 1];
    [[5, '💎', '16 pièces'], [6, '👑', '20 pièces']].forEach(function (L) {
      const c = last.cloneNode(false);
      c.className = last.className.replace(/\bon\b/, '').trim();
      c.dataset.level = String(L[0]);
      c.setAttribute('aria-label', L[2]);
      c.innerHTML = '<span class="ico" aria-hidden="true"></span>';
      c.firstChild.textContent = L[1];
      last.parentNode.appendChild(c);
    });
  }

  /* ==========================================================
     2. PRÉNOMS DES PHOTOS DE FAMILLE
     ========================================================== */
  const NK = 'mmp-noms-v1';
  let N = {};
  try { N = JSON.parse(global.localStorage.getItem(NK)) || {}; } catch (e) { N = {}; }
  function saveNames() {
    try { global.localStorage.setItem(NK, JSON.stringify(N)); } catch (e) { /* ignore */ }
  }
  function nameOf(slot) { return String(N[String(slot)] || '').trim(); }

  let curPhoto = null;

  // Quelle photo l'enfant vient-il de toucher ? (phase de capture : avant app.js)
  document.addEventListener('click', function (e) {
    const b = e.target && e.target.closest ? e.target.closest('#pick-grid .pick-item') : null;
    if (!b) return;
    if (!b.querySelector('img')) { curPhoto = null; return; }
    const kids = Array.prototype.slice.call($('pick-grid').children);
    const idx = kids.indexOf(b);
    const slots = qsa('.photo-slot.filled').map(function (s) { return s.dataset.slot; }).sort();
    curPhoto = idx >= 0 && idx < slots.length ? slots[idx] : null;
  }, true);

  const origSpeak = A.speak;
  A.speak = function (text) {
    const args = Array.prototype.slice.call(arguments);
    if (curPhoto !== null && text === 'Notre famille') {
      const n = nameOf(curPhoto);
      if (n) args[0] = 'C\'est ' + n + ' !';
    }
    return origSpeak.apply(A, args);
  };

  const origCelebrate = A.celebrate;
  A.celebrate = function (item) {
    if (item && /^photo-/.test(String(item.id))) {
      const n = nameOf(String(item.id).slice(6));
      if (n) item = Object.assign({}, item, { speak: 'Bravo ! C\'est ' + n + ' !' });
    }
    return origCelebrate.call(A, item);
  };

  function buildNameInputs() {
    qsa('.photo-slot').forEach(function (sl) {
      if (qs('.cr-name', sl)) return;
      const i = sl.dataset.slot;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'cr-name';
      inp.maxLength = 20;
      inp.placeholder = 'Prénom (ex. Mamie)';
      inp.setAttribute('aria-label', 'Prénom de la personne sur la photo');
      inp.value = nameOf(i);
      inp.addEventListener('change', function () {
        N[String(i)] = inp.value.trim();
        saveNames();
      });
      sl.appendChild(inp);
    });
  }

  /* ==========================================================
     3. COLORIAGE LIBRE
     ========================================================== */
  const COLORS = ['#ff4d4d', '#ff9f1c', '#ffd23f', '#3ecf6b', '#3b82f6', '#9b6bff', '#ff7ac8', '#8b5a2b', '#222222'];
  const SIZES = [10, 26, 54];
  const MAX_UNDO = 8;
  const MAX_SAVED = 12;
  const DB_NAME = 'mmp-dessins-db';
  const STORE = 'd';

  (function css() {
    const st = document.createElement('style');
    st.textContent = [
      '#level-picker { flex-wrap: wrap; justify-content: center; }',
      '.cr-name { width: 100%; box-sizing: border-box; margin-top: 6px; padding: 8px 10px; border-radius: 12px; border: 2px solid rgba(0,0,0,.15); font-size: 14px; background: #fff; color: #333; }',
      '.cr-card { width: min(96vw, 720px); justify-content: flex-start; gap: 10px; }',
      '.cr-tools { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; width: 100%; padding-right: 60px; box-sizing: border-box; }',
      '.cr-sw { width: 44px; height: 44px; border-radius: 50%; border: 4px solid #fff; box-shadow: 0 3px 0 rgba(0,0,0,.25); font-size: 22px; line-height: 1; display: flex; align-items: center; justify-content: center; background: #fff; }',
      '.cr-sw.on { outline: 5px solid var(--accent); outline-offset: 2px; transform: scale(1.12); }',
      '.cr-size { width: 44px; height: 44px; border-radius: 50%; background: #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 0 rgba(0,0,0,.25); }',
      '.cr-size i { display: block; border-radius: 50%; background: #444; }',
      '.cr-size.on { outline: 5px solid var(--accent); outline-offset: 2px; }',
      '.cr-act { width: 52px; height: 52px; font-size: 26px; }',
      '#cr-cv { width: min(92vw, calc(100vh - 250px), 640px); aspect-ratio: 1; border-radius: 24px; background: #fff; touch-action: none; box-shadow: 0 8px 24px rgba(0,0,0,.2); cursor: crosshair; }',
      '#cr-gal { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; width: 100%; padding: 8px; box-sizing: border-box; overflow-y: auto; max-height: min(66vh, 480px); }',
      '#cr-gal[hidden], #cr-paint[hidden] { display: none !important; }',
      '#cr-paint { display: flex; flex-direction: column; align-items: center; gap: 10px; width: 100%; }',
      '.cr-thumb { padding: 0; border-radius: 18px; overflow: hidden; aspect-ratio: 1; background: #fff; box-shadow: 0 5px 0 var(--btn-shadow), 0 8px 14px rgba(0,0,0,.18); }',
      '.cr-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }',
      '.cr-empty { grid-column: 1 / -1; text-align: center; font-size: 60px; padding: 30px 0; }'
    ].join('\n');
    document.head.appendChild(st);
  })();

  /* ---------- Base dédiée aux dessins ---------- */
  const memStore = [];
  let dbP = null;
  function openDB() {
    if (dbP) return dbP;
    dbP = new Promise(function (resolve) {
      if (!global.indexedDB) { resolve(null); return; }
      try {
        const rq = global.indexedDB.open(DB_NAME, 1);
        rq.onupgradeneeded = function () {
          if (!rq.result.objectStoreNames.contains(STORE)) rq.result.createObjectStore(STORE, { keyPath: 'id' });
        };
        rq.onsuccess = function () { resolve(rq.result); };
        rq.onerror = function () { resolve(null); };
        rq.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return dbP;
  }
  function dbAll() {
    return openDB().then(function (db) {
      if (!db) return memStore.slice();
      return new Promise(function (res, rej) {
        const t = db.transaction(STORE, 'readonly');
        const rq = t.objectStore(STORE).getAll();
        t.oncomplete = function () { res(rq.result || []); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  function dbPut(obj) {
    return openDB().then(function (db) {
      if (!db) { memStore.push(obj); return obj; }
      return new Promise(function (res, rej) {
        const t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).put(obj);
        t.oncomplete = function () { res(obj); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error); };
      });
    });
  }
  function dbDel(id) {
    return openDB().then(function (db) {
      if (!db) {
        const k = memStore.findIndex(function (r) { return r.id === id; });
        if (k >= 0) memStore.splice(k, 1);
        return true;
      }
      return new Promise(function (res, rej) {
        const t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).delete(id);
        t.oncomplete = function () { res(true); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }

  /* ---------- Fenêtre de coloriage ---------- */
  let modal = null;
  let cv = null;
  let cx = null;
  let color = COLORS[0];
  let size = SIZES[1];
  let erase = false;
  let undo = [];
  let drawing = false;
  let last = null;

  function buildModal() {
    const m = document.createElement('div');
    m.id = 'modal-coloriage';
    m.className = 'modal';
    m.hidden = true;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-label', 'Coloriage');
    m.innerHTML =
      '<div class="modal-card cr-card">' +
      '<button id="cr-close" class="btn round modal-close" aria-label="Fermer"><span class="ico">✖️</span></button>' +
      '<div id="cr-paint">' +
      '<div class="cr-tools" id="cr-colors"></div>' +
      '<div class="cr-tools" id="cr-sizes"></div>' +
      '<canvas id="cr-cv" width="800" height="800" aria-label="Zone de dessin"></canvas>' +
      '<div class="cr-tools">' +
      '<button id="cr-undo" class="btn round cr-act" aria-label="Annuler"><span class="ico">↩️</span></button>' +
      '<button id="cr-clear" class="btn round cr-act" aria-label="Tout effacer"><span class="ico">🗑️</span></button>' +
      '<button id="cr-save" class="btn round cr-act" aria-label="Enregistrer"><span class="ico">💾</span></button>' +
      '<button id="cr-open" class="btn round cr-act" aria-label="Mes dessins"><span class="ico">🖼️</span></button>' +
      '</div></div>' +
      '<div id="cr-gal" hidden></div>' +
      '</div>';
    document.body.appendChild(m);
    modal = m;
    cv = $('cr-cv');
    cx = cv.getContext('2d');
    cx.lineCap = 'round';
    cx.lineJoin = 'round';
    blank();

    const colors = $('cr-colors');
    COLORS.forEach(function (c, i) {
      const b = document.createElement('button');
      b.className = 'cr-sw' + (i === 0 ? ' on' : '');
      b.style.background = c;
      b.dataset.c = c;
      b.setAttribute('aria-label', 'Couleur');
      b.addEventListener('click', function () {
        color = c; erase = false;
        setOn();
        A.sfx('pop');
      });
      colors.appendChild(b);
    });
    const er = document.createElement('button');
    er.className = 'cr-sw';
    er.id = 'cr-erase';
    er.textContent = '🧽';
    er.setAttribute('aria-label', 'Gomme');
    er.addEventListener('click', function () { erase = true; setOn(); A.sfx('pop'); });
    colors.appendChild(er);

    const sizes = $('cr-sizes');
    SIZES.forEach(function (s, i) {
      const b = document.createElement('button');
      b.className = 'cr-size' + (i === 1 ? ' on' : '');
      b.dataset.s = String(s);
      b.setAttribute('aria-label', 'Taille');
      const dot = document.createElement('i');
      const d = 8 + i * 9;
      dot.style.width = d + 'px';
      dot.style.height = d + 'px';
      b.appendChild(dot);
      b.addEventListener('click', function () { size = s; setOn(); A.sfx('pop'); });
      sizes.appendChild(b);
    });

    $('cr-close').addEventListener('click', function () { m.hidden = true; });
    $('cr-undo').addEventListener('click', doUndo);
    $('cr-clear').addEventListener('click', function () { push(); blank(); A.sfx('pop'); });
    $('cr-save').addEventListener('click', saveDrawing);
    $('cr-open').addEventListener('click', showGallery);

    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function setOn() {
    qsa('#cr-colors .cr-sw').forEach(function (b) {
      b.classList.toggle('on', !erase && b.dataset.c === color);
    });
    $('cr-erase').classList.toggle('on', erase);
    qsa('#cr-sizes .cr-size').forEach(function (b) {
      b.classList.toggle('on', Number(b.dataset.s) === size);
    });
  }

  function blank() {
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, 800, 800);
  }
  function push() {
    try {
      undo.push(cx.getImageData(0, 0, 800, 800));
      if (undo.length > MAX_UNDO) undo.shift();
    } catch (e) { /* ignore */ }
  }
  function doUndo() {
    const s = undo.pop();
    if (s) { cx.putImageData(s, 0, 0); A.sfx('pop'); }
  }
  function pt(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * 800 / r.width, y: (e.clientY - r.top) * 800 / r.height };
  }
  function pen() {
    cx.strokeStyle = erase ? '#ffffff' : color;
    cx.fillStyle = erase ? '#ffffff' : color;
    cx.lineWidth = erase ? size * 1.4 : size;
  }
  function down(e) {
    e.preventDefault();
    A.unlock();
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    push();
    drawing = true;
    last = pt(e);
    pen();
    cx.beginPath();
    cx.arc(last.x, last.y, cx.lineWidth / 2, 0, Math.PI * 2);
    cx.fill();
  }
  function move(e) {
    if (!drawing) return;
    e.preventDefault();
    const p = pt(e);
    pen();
    cx.beginPath();
    cx.moveTo(last.x, last.y);
    cx.lineTo(p.x, p.y);
    cx.stroke();
    last = p;
  }
  function up() { drawing = false; last = null; }

  function saveDrawing() {
    const data = cv.toDataURL('image/jpeg', 0.8);
    dbPut({ id: Date.now(), data: data }).then(function () {
      return dbAll();
    }).then(function (list) {
      list.sort(function (a, b) { return a.id - b.id; });
      const extra = list.slice(0, Math.max(0, list.length - MAX_SAVED));
      return Promise.all(extra.map(function (r) { return dbDel(r.id); }));
    }).then(function () {
      A.sfx('stars');
      A.ding(5);
    }).catch(function () { /* ignore */ });
  }

  function showPaint() {
    $('cr-gal').hidden = true;
    $('cr-paint').hidden = false;
  }
  function showGallery() {
    A.sfx('pop');
    dbAll().then(function (list) {
      list.sort(function (a, b) { return b.id - a.id; });
      const g = $('cr-gal');
      g.innerHTML = '';
      const back = document.createElement('button');
      back.className = 'btn round cr-act';
      back.setAttribute('aria-label', 'Retour au dessin');
      back.innerHTML = '<span class="ico">🎨</span>';
      back.addEventListener('click', function () { A.sfx('pop'); showPaint(); });
      g.appendChild(back);
      if (!list.length) {
        const e = document.createElement('div');
        e.className = 'cr-empty';
        e.textContent = '🖼️';
        g.appendChild(e);
      }
      list.forEach(function (r) {
        const b = document.createElement('button');
        b.className = 'cr-thumb';
        b.setAttribute('aria-label', 'Ouvrir ce dessin');
        const img = document.createElement('img');
        img.alt = '';
        img.src = r.data;
        b.appendChild(img);
        b.addEventListener('click', function () {
          const im = new Image();
          im.onload = function () {
            undo = [];
            cx.drawImage(im, 0, 0, 800, 800);
            showPaint();
            A.sfx('magic');
          };
          im.src = r.data;
        });
        g.appendChild(b);
      });
      $('cr-paint').hidden = true;
      g.hidden = false;
    }).catch(function () { /* ignore */ });
  }

  function openColoriage() {
    showPaint();
    modal.hidden = false;
    A.sfx('magic');
    A.speak('Dessine avec ton doigt !');
  }

  function addCard() {
    const box = $('categories');
    if (!box || box.querySelector('[data-coloriage]')) return;
    const b = document.createElement('button');
    b.className = 'btn card';
    b.dataset.coloriage = '1';
    b.setAttribute('aria-label', 'Coloriage');
    b.innerHTML = '<span class="cat-ico" aria-hidden="true">🖍️</span>';
    b.addEventListener('click', function () { A.unlock(); openColoriage(); });
    const ann = $('cat-anniversaire');
    box.insertBefore(b, ann && ann.parentNode === box ? ann : null);
  }

  /* ==========================================================
     INITIALISATION
     ========================================================== */
  function early() {
    addLevels();
    addCard();
  }
  function late() {
    early();
    if (!modal) buildModal();
    buildNameInputs();
    const pm = $('modal-parents');
    if (pm) {
      new MutationObserver(function () { if (!pm.hidden) buildNameInputs(); })
        .observe(pm, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  early();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', late);
  else late();
})(window);
