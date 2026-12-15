/* ==========================================================
   Mon Monde Puzzle - diag.js
   - Capture des erreurs JavaScript (window.onerror, promesses rejetées,
     console.error) et des fichiers qui ne se chargent pas
   - Onglet « 🛠️ Diag » dans le Coin Parents : état des modules,
     version du cache, liste des erreurs, copier / partager / effacer
   - Bandeau « Nouvelle version disponible » (rechargement par appui long)
   À charger EN PREMIER, avant tous les autres scripts.
   ========================================================== */
(function (global) {
  'use strict';

  const KEY = 'mmp-diag-v1';
  const MAX = 60;
  const HOLD_MS = 2500;
  const MODULES = ['Illustrations', 'Stories', 'MMAudio', 'MMDB'];

  /* ---------- Journal ---------- */
  let log = [];
  try {
    const d = JSON.parse(global.localStorage.getItem(KEY));
    if (Array.isArray(d)) log = d.slice(-MAX);
  } catch (e) { /* ignore */ }

  function save() {
    try { global.localStorage.setItem(KEY, JSON.stringify(log.slice(-MAX))); } catch (e) { /* ignore */ }
  }
  function stamp() {
    const d = new Date();
    const p = (n) => (n < 10 ? '0' : '') + n;
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  function add(type, msg, where, stack) {
    const last = log[log.length - 1];
    const text = String(msg || '').slice(0, 400);
    if (last && last.type === type && last.msg === text && last.where === (where || '')) {
      last.n = (last.n || 1) + 1;
      last.t = stamp();
    } else {
      log.push({
        t: stamp(), type: type, msg: text, where: where || '',
        stack: stack ? String(stack).slice(0, 500) : '', n: 1
      });
      if (log.length > MAX) log.shift();
    }
    save();
    refreshBadge();
    renderList();
  }

  global.addEventListener('error', function (e) {
    if (e && e.target && e.target !== global && (e.target.src || e.target.href)) {
      add('chargement', 'Fichier introuvable : ' + (e.target.src || e.target.href), '', '');
      return;
    }
    const where = (e.filename || '').split('/').pop() + (e.lineno ? ':' + e.lineno + ':' + (e.colno || 0) : '');
    add('erreur', e.message || 'Erreur inconnue', where, e.error && e.error.stack);
  }, true);

  global.addEventListener('unhandledrejection', function (e) {
    const r = e && e.reason;
    add('promesse', (r && r.message) || String(r), '', r && r.stack);
  });

  const origErr = global.console && global.console.error;
  if (origErr) {
    global.console.error = function () {
      try {
        add('console', Array.prototype.map.call(arguments, function (a) {
          return a && a.message ? a.message : String(a);
        }).join(' '), '', '');
      } catch (e) { /* ignore */ }
      return origErr.apply(this, arguments);
    };
  }

  /* ==========================================================
     INTERFACE (créée une fois la page prête)
     ========================================================== */
  const $ = (id) => document.getElementById(id);
  const qs = (s, r) => (r || document).querySelector(s);
  const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));

  let panel = null;
  let tabBtn = null;
  let cacheName = '–';

  function css() {
    const st = document.createElement('style');
    st.textContent = [
      '#tab-diag h3 { margin: 6px 0 2px; font-size: 18px; }',
      '.dg-state { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }',
      '.dg-pill { padding: 8px 12px; border-radius: 16px; background: rgba(255,255,255,.6); font-size: 14px; font-weight: 800; }',
      '.dg-ok { color: #2f9a4a; }',
      '.dg-ko { color: #d63a56; }',
      '#dg-list { display: flex; flex-direction: column; gap: 8px; max-height: 260px; overflow-y: auto; touch-action: pan-y; }',
      '.dg-item { padding: 8px 12px; border-radius: 14px; background: rgba(255,255,255,.6); font-size: 13px; line-height: 1.35; word-break: break-word; }',
      '.dg-item b { display: block; font-size: 12px; opacity: .75; }',
      '.dg-empty { font-weight: 800; color: #2f9a4a; }',
      '#dg-text { width: 100%; height: 90px; font-size: 12px; border-radius: 12px; border: 2px solid rgba(0,0,0,.15); padding: 8px; background: #fff; color: #333; }',
      '#update-banner { position: fixed; left: 50%; top: calc(var(--safe-t, 0px) + 12px); transform: translateX(-50%); z-index: 150;',
      '  display: flex; align-items: center; gap: 14px; padding: 8px 16px 8px 22px; border-radius: 50px;',
      '  background: linear-gradient(90deg, #ffd84d, #ff9fd6); box-shadow: 0 8px 24px rgba(0,0,0,.3); animation: popIn .45s cubic-bezier(.2,1.4,.4,1); }',
      '#update-banner[hidden] { display: none !important; }',
      '#update-banner .ub-ico { font-size: 34px; line-height: 1; }',
      '#ub-hold { width: 64px; height: 64px; font-size: 30px; }',
      '#tab-diag-badge { display: inline-block; min-width: 20px; padding: 0 6px; margin-left: 6px; border-radius: 10px; background: #d63a56; color: #fff; font-size: 12px; }'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- État des modules ---------- */
  function stateHtml() {
    const rows = [];
    MODULES.forEach(function (m) {
      const ok = !!global[m];
      rows.push('<div class="dg-pill ' + (ok ? 'dg-ok' : 'dg-ko') + '">' + (ok ? '✔ ' : '✖ ') + m + '</div>');
    });
    const extra = [
      ['Service Worker', 'serviceWorker' in navigator && !!navigator.serviceWorker.controller],
      ['IndexedDB', !!global.indexedDB],
      ['Micro (MediaRecorder)', !!global.MediaRecorder],
      ['Voix (speechSynthesis)', 'speechSynthesis' in global],
      ['HTTPS', global.isSecureContext]
    ];
    extra.forEach(function (x) {
      rows.push('<div class="dg-pill ' + (x[1] ? 'dg-ok' : 'dg-ko') + '">' + (x[1] ? '✔ ' : '✖ ') + x[0] + '</div>');
    });
    rows.push('<div class="dg-pill">Cache : ' + cacheName + '</div>');
    rows.push('<div class="dg-pill">Écran : ' + global.innerWidth + '×' + global.innerHeight + '</div>');
    return rows.join('');
  }

  function readCache() {
    if (!global.caches) return;
    global.caches.keys().then(function (keys) {
      const mine = keys.filter(function (k) { return k.indexOf('mon-monde-puzzle') === 0; });
      cacheName = mine.length ? mine[mine.length - 1] : 'aucun';
      renderState();
    }).catch(function () { /* ignore */ });
  }

  function renderState() {
    const box = $('dg-state');
    if (box) box.innerHTML = stateHtml();
  }

  /* ---------- Liste des erreurs ---------- */
  function reportText() {
    const head = [
      'Mon Monde Puzzle - rapport de diagnostic',
      'Date : ' + stamp(),
      'Cache : ' + cacheName,
      'Navigateur : ' + navigator.userAgent,
      'Écran : ' + global.innerWidth + 'x' + global.innerHeight + ' (ratio ' + (global.devicePixelRatio || 1) + ')',
      'Modules : ' + MODULES.map(function (m) { return m + '=' + (global[m] ? 'ok' : 'ABSENT'); }).join(', '),
      'Erreurs : ' + log.length,
      ''
    ];
    log.forEach(function (l, i) {
      head.push((i + 1) + '. [' + l.t + '] ' + l.type + (l.n > 1 ? ' x' + l.n : '') + ' : ' + l.msg +
        (l.where ? ' (' + l.where + ')' : ''));
      if (l.stack) head.push('   ' + l.stack.replace(/\n/g, '\n   '));
    });
    return head.join('\n');
  }

  function renderList() {
    const box = $('dg-list');
    if (!box) return;
    box.innerHTML = '';
    if (!log.length) {
      const e = document.createElement('div');
      e.className = 'dg-empty';
      e.textContent = '✔ Aucune erreur enregistrée';
      box.appendChild(e);
      return;
    }
    log.slice().reverse().forEach(function (l) {
      const d = document.createElement('div');
      d.className = 'dg-item';
      const b = document.createElement('b');
      b.textContent = l.t + ' · ' + l.type + (l.n > 1 ? ' ×' + l.n : '') + (l.where ? ' · ' + l.where : '');
      const s = document.createElement('span');
      s.textContent = l.msg;
      d.appendChild(b);
      d.appendChild(s);
      box.appendChild(d);
    });
  }

  function refreshBadge() {
    if (!tabBtn) return;
    let b = qs('#tab-diag-badge', tabBtn);
    if (!log.length) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('span');
      b.id = 'tab-diag-badge';
      tabBtn.appendChild(b);
    }
    b.textContent = String(log.length);
  }

  function setMsg(t) {
    const m = $('dg-msg');
    if (m) { m.textContent = t; setTimeout(function () { if (m.textContent === t) m.textContent = ''; }, 3000); }
  }

  async function copyReport() {
    const text = reportText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setMsg('✔ Rapport copié : collez-le dans votre message');
        return;
      }
    } catch (e) { /* repli ci-dessous */ }
    const ta = $('dg-text');
    ta.hidden = false;
    ta.value = text;
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); setMsg('✔ Rapport copié'); }
    catch (e) { setMsg('Sélectionnez le texte puis copiez-le'); }
  }

  async function shareReport() {
    const text = reportText();
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Diagnostic Mon Monde Puzzle', text: text });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    const file = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mon-monde-puzzle-diagnostic.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    setMsg('✔ Fichier téléchargé');
  }

  function clearLog() {
    log = [];
    save();
    refreshBadge();
    renderList();
    const ta = $('dg-text');
    if (ta) { ta.hidden = true; ta.value = ''; }
  }

  /* ---------- Onglet dans le Coin Parents ---------- */
  function buildTab() {
    const nav = qs('#modal-parents .tabs');
    const card = qs('#modal-parents .parents-card');
    if (!nav || !card || $('tab-diag')) return;

    tabBtn = document.createElement('button');
    tabBtn.className = 'tab';
    tabBtn.dataset.tab = 'tab-diag';
    tabBtn.setAttribute('role', 'tab');
    tabBtn.textContent = '🛠️ Diag';
    nav.appendChild(tabBtn);

    panel = document.createElement('div');
    panel.id = 'tab-diag';
    panel.className = 'tab-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.innerHTML =
      '<h3>🛠️ Diagnostic</h3>' +
      '<p class="hint">En cas de comportement étrange, copiez le rapport ci-dessous et envoyez-le pour une correction précise.</p>' +
      '<div id="dg-state" class="dg-state"></div>' +
      '<h3>Erreurs enregistrées</h3>' +
      '<div id="dg-list"></div>' +
      '<div class="ex-row">' +
      '<button id="dg-copy" class="btn-text">📋 Copier le rapport</button>' +
      '<button id="dg-share" class="btn-text alt">📤 Partager</button>' +
      '<button id="dg-clear" class="btn-text alt">🧹 Effacer</button>' +
      '</div>' +
      '<textarea id="dg-text" hidden readonly aria-label="Rapport"></textarea>' +
      '<span id="dg-msg" class="ex-msg"></span>';
    card.appendChild(panel);

    tabBtn.addEventListener('click', function () {
      qsa('.tab').forEach(function (x) { x.classList.toggle('active', x === tabBtn); });
      qsa('.tab-panel').forEach(function (p) { p.classList.toggle('active', p === panel); });
      readCache();
      renderState();
      renderList();
    });
    $('dg-copy').addEventListener('click', copyReport);
    $('dg-share').addEventListener('click', shareReport);
    $('dg-clear').addEventListener('click', clearLog);

    refreshBadge();
    renderState();
    renderList();
  }

  /* ---------- Bandeau « Nouvelle version » ---------- */
  let banner = null;

  function buildBanner() {
    if (banner) return;
    banner = document.createElement('div');
    banner.id = 'update-banner';
    banner.hidden = true;
    banner.setAttribute('role', 'status');
    banner.innerHTML =
      '<span class="ub-ico" aria-hidden="true">🎁</span>' +
      '<button id="ub-hold" class="btn round hold-btn" aria-label="Parent : appui long pour mettre à jour">' +
      '<span class="ico">🔄</span>' +
      '<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" pathLength="100"/></svg>' +
      '</button>';
    document.body.appendChild(banner);

    const btn = $('ub-hold');
    btn.style.setProperty('--hold-ms', HOLD_MS + 'ms');
    let timer = null;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      btn.classList.remove('done', 'holding');
      void btn.offsetWidth;
      btn.classList.add('holding');
      timer = setTimeout(function () {
        timer = null;
        btn.classList.remove('holding');
        btn.classList.add('done');
        setTimeout(function () { global.location.reload(); }, 300);
      }, HOLD_MS);
    });
    function cancel() {
      if (timer) { clearTimeout(timer); timer = null; }
      btn.classList.remove('holding');
    }
    btn.addEventListener('pointerup', cancel);
    btn.addEventListener('pointercancel', cancel);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function showBanner() {
    buildBanner();
    banner.hidden = false;
  }

  function watchUpdates() {
    if (!('serviceWorker' in navigator)) return;
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController) showBanner();
    });
  }

  /* ---------- Initialisation ---------- */
  function init() {
    css();
    buildTab();
    readCache();
    const pm = $('modal-parents');
    if (pm) {
      new MutationObserver(function () {
        if (!pm.hidden) { readCache(); renderState(); renderList(); }
      }).observe(pm, { attributes: true, attributeFilter: ['hidden'] });
    }
    // Vérifie quelques secondes après le chargement que tous les modules sont là
    setTimeout(function () {
      MODULES.forEach(function (m) {
        if (!global[m]) add('module', 'Module absent : ' + m + ' (fichier non chargé ou erreur avant son exécution)', '', '');
      });
    }, 3000);
  }

  watchUpdates();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.MMDiag = { add: add, report: reportText };
})(window);
