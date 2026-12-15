/* ==========================================================
   Mon Monde Puzzle - extras.js
   - Onglet « Plus » dans le Coin Parents
   - Statistiques simples (puzzles, temps de jeu, niveau préféré)
   - Limite de temps de jeu quotidienne + écran de pause
   - Export / import de sauvegarde (JSON) : gommettes, préférences,
     anniversaires, photos et messages vocaux
   Dépend de : MMAudio, MMDB (chargés avant)
   ========================================================== */
(function () {
  'use strict';

  const KEY = 'mmp-extras-v1';
  const SAVE_KEY = 'mmp-save-v1';
  const APP_TAG = 'mon-monde-puzzle';
  const LIMITS = [0, 10, 15, 20, 30, 45];
  const IDLE_CUT = 60;     // secondes sans toucher : le temps ne compte plus
  const EXTRA_SEC = 300;   // prolongation accordée par un parent (5 min)
  const HOLD_MS = 2500;

  const $ = (id) => document.getElementById(id);
  const qs = (s, r) => (r || document).querySelector(s);
  const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const p2 = (n) => (n < 10 ? '0' : '') + n;

  /* ---------- Données ---------- */
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  function fresh() {
    return { days: {}, levels: { 1: 0, 2: 0, 3: 0, 4: 0 }, limitMin: 0, extra: { day: '', sec: 0 } };
  }
  function load() {
    const base = fresh();
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && typeof d === 'object') {
        base.days = d.days || {};
        base.levels = Object.assign(base.levels, d.levels || {});
        base.limitMin = Number(d.limitMin) || 0;
        base.extra = d.extra && d.extra.day ? d.extra : base.extra;
      }
    } catch (e) { /* ignore */ }
    return base;
  }
  const X = load();
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(X)); } catch (e) { /* ignore */ }
  }
  function today() {
    const k = dayKey();
    if (!X.days[k]) X.days[k] = { puzzles: 0, sec: 0 };
    return X.days[k];
  }
  function extraSec() { return X.extra.day === dayKey() ? X.extra.sec : 0; }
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
      '#tab-extras h3 { margin: 6px 0 2px; font-size: 18px; }',
      '.ex-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }',
      '.ex-stat { padding: 10px 8px; border-radius: 18px; background: rgba(255,255,255,.6); text-align: center; }',
      '.ex-stat b { display: block; font-size: 26px; }',
      '.ex-stat span { font-size: 13px; opacity: .8; }',
      '.ex-bars { display: flex; align-items: flex-end; gap: 8px; height: 96px; padding: 8px 10px 0; border-radius: 18px; background: rgba(255,255,255,.5); }',
      '.ex-col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; font-size: 11px; }',
      '.ex-bar { width: 100%; max-width: 34px; min-height: 3px; border-radius: 8px 8px 0 0; background: linear-gradient(180deg, var(--btn-a), var(--btn-b)); }',
      '.ex-chips { display: flex; flex-wrap: wrap; gap: 8px; }',
      '.ex-chip { padding: 10px 16px; border-radius: 18px; font-weight: 800; font-size: 15px; background: rgba(0,0,0,.08); }',
      '.ex-chip.on { background: var(--btn-b); color: #fff; box-shadow: 0 4px 0 var(--btn-shadow); }',
      '.ex-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }',
      '.ex-msg { font-weight: 800; font-size: 14px; }',
      '#pause-overlay { position: fixed; inset: 0; z-index: 200; display: flex; align-items: center; justify-content: center;',
      '  background: radial-gradient(circle at 50% 30%, #3a3f8f, #181a45); }',
      '#pause-overlay[hidden] { display: none !important; }',
      '.pz-card { display: flex; flex-direction: column; align-items: center; gap: 22px; }',
      '.pz-ico { font-size: clamp(90px, 22vw, 180px); line-height: 1; animation: bob 3s ease-in-out infinite; }',
      '.pz-ico.small { font-size: clamp(40px, 9vw, 70px); animation: none; }',
      '.pz-zzz { color: #f1ecff; font-size: 26px; opacity: .8; }'
    ].join('\n');
    document.head.appendChild(st);
  })();

  /* ==========================================================
     STATISTIQUES : détection des puzzles terminés + temps de jeu
     ========================================================== */
  let lastActive = Date.now();
  document.addEventListener('pointerdown', () => { lastActive = Date.now(); }, true);

  function watchCompletion() {
    const cel = $('celebration');
    const next = $('btn-celebration-next');
    if (!cel || !next) return;
    let wasHidden = cel.hidden;
    new MutationObserver(() => {
      const nowHidden = cel.hidden;
      // Célébration de puzzle = visible ET bouton « suite » affiché
      if (wasHidden && !nowHidden && !next.hidden) {
        today().puzzles++;
        const lv = currentLevel();
        X.levels[lv] = (X.levels[lv] || 0) + 1;
        persist();
        renderStats();
      }
      wasHidden = nowHidden;
    }).observe(cel, { attributes: true, attributeFilter: ['hidden'] });
  }

  function tick() {
    const overlay = $('pause-overlay');
    if (document.hidden || (overlay && !overlay.hidden)) return;
    if ((Date.now() - lastActive) / 1000 > IDLE_CUT) return;
    const t = today();
    t.sec++;
    if (t.sec % 10 === 0) persist();
    if (X.limitMin > 0 && t.sec >= X.limitMin * 60 + extraSec()) showPause();
  }

  /* ==========================================================
     ÉCRAN DE PAUSE (verrou parental : appui long)
     ========================================================== */
  function buildPause() {
    const o = document.createElement('div');
    o.id = 'pause-overlay';
    o.hidden = true;
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', 'Pause');
    o.innerHTML =
      '<div class="pz-card">' +
      '<div class="pz-ico">😴</div>' +
      '<div class="pz-ico small">🌙 ⭐ 💤</div>' +
      '<div class="pz-zzz">Pause</div>' +
      '<button id="pz-hold" class="btn big hold-btn" aria-label="Parent : appui long pour continuer">' +
      '<span class="ico">🔒</span>' +
      '<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" pathLength="100"/></svg>' +
      '</button>' +
      '</div>';
    document.body.appendChild(o);

    const btn = $('pz-hold');
    btn.style.setProperty('--hold-ms', HOLD_MS + 'ms');
    let timer = null;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      btn.classList.remove('done', 'holding');
      void btn.offsetWidth;
      btn.classList.add('holding');
      timer = setTimeout(() => {
        timer = null;
        btn.classList.remove('holding');
        btn.classList.add('done');
        X.extra = { day: dayKey(), sec: extraSec() + EXTRA_SEC };
        persist();
        setTimeout(() => {
          btn.classList.remove('done');
          o.hidden = true;
          lastActive = Date.now();
        }, 400);
      }, HOLD_MS);
    });
    function cancel() {
      if (timer) { clearTimeout(timer); timer = null; }
      btn.classList.remove('holding');
    }
    btn.addEventListener('pointerup', cancel);
    btn.addEventListener('pointercancel', cancel);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function showPause() {
    const o = $('pause-overlay');
    if (!o || !o.hidden) return;
    persist();
    o.hidden = false;
    try {
      MMAudio.stopStory();
      MMAudio.stopVoice();
      MMAudio.stopBirthday();
      MMAudio.speak('C\'est l\'heure de faire une pause ! À bientôt !');
    } catch (e) { /* ignore */ }
  }

  /* ==========================================================
     EXPORT / IMPORT DE SAUVEGARDE
     ========================================================== */
  async function buildBackup() {
    let save = null;
    try { save = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* ignore */ }
    const photos = await MMDB.all('photos');
    const voices = await MMDB.all('voices');
    return {
      app: APP_TAG,
      version: 1,
      exportedAt: new Date().toISOString(),
      save: save,
      extras: X,
      photos: photos,
      voices: voices
    };
  }

  async function exportBackup() {
    const msg = $('ex-msg');
    msg.textContent = '⏳ Préparation…';
    try {
      const data = await buildBackup();
      const json = JSON.stringify(data);
      const name = 'mon-monde-puzzle-sauvegarde-' + dayKey() + '.json';
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        try {
          await navigator.share({ files: [file], title: 'Sauvegarde Mon Monde Puzzle' });
          msg.textContent = '✔ Sauvegarde partagée';
          return;
        } catch (e) {
          if (e && e.name === 'AbortError') { msg.textContent = ''; return; }
        }
      }
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      msg.textContent = '✔ Fichier téléchargé : ' + name;
    } catch (e) {
      msg.textContent = '⚠️ Export impossible';
    }
  }

  async function importBackup(file) {
    const msg = $('ex-msg');
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.app !== APP_TAG || data.version !== 1) {
        msg.textContent = '⚠️ Ce fichier n\'est pas une sauvegarde Mon Monde Puzzle';
        return;
      }
      const np = (data.photos || []).length;
      const nv = (data.voices || []).length;
      const ok = window.confirm(
        'Remplacer les données de cet appareil par la sauvegarde ?\n' +
        '(' + np + ' photo(s), ' + nv + ' message(s) vocal(aux))'
      );
      if (!ok) { msg.textContent = ''; return; }
      msg.textContent = '⏳ Restauration…';

      for (const r of await MMDB.all('photos')) await MMDB.del('photos', r.id);
      for (const r of await MMDB.all('voices')) await MMDB.del('voices', r.id);
      for (const r of (data.photos || [])) if (r && r.id != null) await MMDB.put('photos', r);
      for (const r of (data.voices || [])) if (r && r.id != null) await MMDB.put('voices', r);
      if (data.save) localStorage.setItem(SAVE_KEY, JSON.stringify(data.save));
      if (data.extras) localStorage.setItem(KEY, JSON.stringify(data.extras));
      msg.textContent = '✔ Sauvegarde restaurée, redémarrage…';
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      msg.textContent = '⚠️ Fichier illisible';
    }
  }

  /* ==========================================================
     ONGLET « PLUS » DANS LE COIN PARENTS
     ========================================================== */
  function buildTab() {
    const nav = qs('#modal-parents .tabs');
    const card = qs('#modal-parents .parents-card');
    if (!nav || !card) return;

    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.dataset.tab = 'tab-extras';
    tab.setAttribute('role', 'tab');
    tab.textContent = '📊 Plus';
    nav.appendChild(tab);

    const panel = document.createElement('div');
    panel.id = 'tab-extras';
    panel.className = 'tab-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.innerHTML =
      '<h3>📊 Statistiques</h3>' +
      '<div class="ex-grid">' +
      '<div class="ex-stat"><b id="st-today-p">0</b><span>puzzles aujourd\'hui</span></div>' +
      '<div class="ex-stat"><b id="st-today-m">0</b><span>min aujourd\'hui</span></div>' +
      '<div class="ex-stat"><b id="st-total">0</b><span>puzzles au total</span></div>' +
      '<div class="ex-stat"><b id="st-week-m">0</b><span>min sur 7 jours</span></div>' +
      '<div class="ex-stat"><b id="st-level">–</b><span>niveau préféré</span></div>' +
      '<div class="ex-stat"><b id="st-streak">0</b><span>jours de suite</span></div>' +
      '</div>' +
      '<div id="ex-bars" class="ex-bars" aria-label="Puzzles des 7 derniers jours"></div>' +
      '<div class="ex-row"><button id="btn-reset-stats" class="btn-text alt">🧹 Remettre à zéro</button></div>' +

      '<h3>⏳ Limite de temps par jour</h3>' +
      '<p class="hint">À la fin du temps, une pause douce s\'affiche. Un appui long de 2,5 s sur le cadenas accorde 5 minutes de plus.</p>' +
      '<div id="ex-chips" class="ex-chips"></div>' +

      '<h3>💾 Sauvegarde</h3>' +
      '<p class="hint">Exportez un fichier contenant gommettes, préférences, anniversaires, photos et messages vocaux. Importez-le sur une autre tablette pour tout retrouver.</p>' +
      '<div class="ex-row">' +
      '<button id="btn-export" class="btn-text">⬆️ Exporter</button>' +
      '<button id="btn-import" class="btn-text alt">⬇️ Importer</button>' +
      '<input id="import-input" type="file" accept="application/json,.json" hidden>' +
      '</div>' +
      '<span id="ex-msg" class="ex-msg"></span>';
    card.appendChild(panel);

    tab.addEventListener('click', () => {
      qsa('.tab').forEach((x) => x.classList.toggle('active', x === tab));
      qsa('.tab-panel').forEach((p) => p.classList.toggle('active', p === panel));
      renderStats();
    });

    // Pastilles de limite
    const chips = $('ex-chips');
    LIMITS.forEach((m) => {
      const b = document.createElement('button');
      b.className = 'ex-chip';
      b.dataset.min = String(m);
      b.textContent = m === 0 ? '∞ Aucune' : m + ' min';
      b.addEventListener('click', () => {
        X.limitMin = m;
        persist();
        renderChips();
      });
      chips.appendChild(b);
    });

    $('btn-export').addEventListener('click', exportBackup);
    $('btn-import').addEventListener('click', () => { $('import-input').value = ''; $('import-input').click(); });
    $('import-input').addEventListener('change', () => importBackup($('import-input').files[0]));
    $('btn-reset-stats').addEventListener('click', () => {
      if (!window.confirm('Remettre les statistiques à zéro ?')) return;
      X.days = {};
      X.levels = { 1: 0, 2: 0, 3: 0, 4: 0 };
      persist();
      renderStats();
    });

    // Rafraîchir quand le Coin Parents s'ouvre
    new MutationObserver(() => {
      if (!$('modal-parents').hidden) { renderStats(); renderChips(); }
    }).observe($('modal-parents'), { attributes: true, attributeFilter: ['hidden'] });
  }

  function renderChips() {
    qsa('.ex-chip').forEach((b) => b.classList.toggle('on', Number(b.dataset.min) === X.limitMin));
  }

  function renderStats() {
    if (!$('st-total')) return;
    const names = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
    const now = new Date();
    const keys = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      keys.push({ k: dayKey(d), n: names[d.getDay()] });
    }
    const t = X.days[dayKey()] || { puzzles: 0, sec: 0 };
    let total = 0;
    Object.keys(X.days).forEach((k) => { total += X.days[k].puzzles || 0; });
    let weekSec = 0;
    let max = 1;
    keys.forEach((o) => {
      const d = X.days[o.k];
      if (d) { weekSec += d.sec || 0; max = Math.max(max, d.puzzles || 0); }
    });
    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const r = X.days[dayKey(d)];
      if (r && (r.puzzles > 0 || r.sec > 0)) streak++;
      else if (i === 0) continue;
      else break;
    }
    let best = 0;
    let bestN = 0;
    [1, 2, 3, 4].forEach((l) => { if ((X.levels[l] || 0) > bestN) { bestN = X.levels[l]; best = l; } });

    $('st-today-p').textContent = t.puzzles;
    $('st-today-m').textContent = Math.floor(t.sec / 60);
    $('st-total').textContent = total;
    $('st-week-m').textContent = Math.floor(weekSec / 60);
    $('st-level').textContent = best ? '⭐'.repeat(best) : '–';
    $('st-streak').textContent = streak;

    const bars = $('ex-bars');
    bars.innerHTML = '';
    keys.forEach((o) => {
      const n = (X.days[o.k] && X.days[o.k].puzzles) || 0;
      const col = document.createElement('div');
      col.className = 'ex-col';
      const num = document.createElement('span');
      num.textContent = n;
      const bar = document.createElement('div');
      bar.className = 'ex-bar';
      bar.style.height = Math.max(3, Math.round((n / max) * 56)) + 'px';
      const lab = document.createElement('span');
      lab.textContent = o.n;
      col.appendChild(num);
      col.appendChild(bar);
      col.appendChild(lab);
      bars.appendChild(col);
    });
  }

  /* ==========================================================
     INITIALISATION
     ========================================================== */
  function init() {
    buildPause();
    buildTab();
    renderChips();
    renderStats();
    watchCompletion();
    setInterval(tick, 1000);
    window.addEventListener('pagehide', persist);
    document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
