/* ==========================================================
   Mon Monde Puzzle - profils.js
   Profils enfants multiples (jusqu'à 4).
   - Par profil : gommettes, préférences, statistiques, aide adaptative
   - Communs à tous : photos, messages vocaux (IndexedDB), anniversaires,
     limite de temps de jeu
   - Bouton d'avatar sur l'accueil (visible dès 2 profils)
   - Onglet « Profils » dans le Coin Parents
   Principe : les données du profil actif restent dans les clés habituelles ;
   au changement de profil, elles sont rangées sous « mmp-prof-<id>-<clé> »
   et celles du nouveau profil sont rechargées, puis la page redémarre.
   À charger en dernier (après app.js, extras.js et jeux.js).
   ========================================================== */
(function (global) {
  'use strict';

  const META = 'mmp-profiles-v1';
  const KEYS = ['mmp-save-v1', 'mmp-extras-v1', 'mmp-jeux-v1'];
  const PREFIX = 'mmp-prof-';
  const MAX = 4;
  const AVATARS = ['🦁', '🐰', '🦄', '🐼', '🐱', '🐸', '🐵', '🦊'];

  const $ = (id) => document.getElementById(id);
  const qs = (s, r) => (r || document).querySelector(s);
  const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- Accès localStorage protégé pendant un changement ---------- */
  const rawSet = Storage.prototype.setItem;
  let switching = false;
  Storage.prototype.setItem = function (k, v) {
    if (switching && this === global.localStorage && KEYS.indexOf(k) >= 0) return;
    return rawSet.call(this, k, v);
  };
  function put(k, v) { rawSet.call(global.localStorage, k, v); }
  function get(k) { try { return global.localStorage.getItem(k); } catch (e) { return null; } }
  function parse(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  /* ---------- Données des profils ---------- */
  function defaults() {
    return { active: 'p1', list: [{ id: 'p1', name: 'Enfant 1', avatar: AVATARS[0] }] };
  }
  function loadMeta() {
    const d = parse(get(META));
    if (d && Array.isArray(d.list) && d.list.length && d.list.some((p) => p.id === d.active)) {
      d.list = d.list.slice(0, MAX).filter((p) => p && p.id);
      return d;
    }
    return defaults();
  }
  const M = loadMeta();
  function saveMeta() { put(META, JSON.stringify(M)); }
  function activeProfile() { return M.list.filter((p) => p.id === M.active)[0] || M.list[0]; }
  if (!get(META)) saveMeta();

  /* ---------- Changement de profil ---------- */
  function switchTo(id) {
    if (id === M.active || !M.list.some((p) => p.id === id)) return;
    try { global.dispatchEvent(new Event('pagehide')); } catch (e) { /* ignore */ }

    // 1. Ranger les données du profil courant
    const cur = M.active;
    const shared = { birthdays: null, limitMin: null, extra: null };
    const saveNow = parse(get(KEYS[0]));
    const extrasNow = parse(get(KEYS[1]));
    if (saveNow && saveNow.birthdays) shared.birthdays = saveNow.birthdays;
    if (extrasNow) { shared.limitMin = extrasNow.limitMin; shared.extra = extrasNow.extra; }
    KEYS.forEach((k) => {
      const v = get(k);
      if (v === null) global.localStorage.removeItem(PREFIX + cur + '-' + k);
      else put(PREFIX + cur + '-' + k, v);
    });

    // 2. Charger celles du nouveau profil
    switching = true;
    KEYS.forEach((k) => {
      const v = get(PREFIX + id + '-' + k);
      if (v === null) global.localStorage.removeItem(k);
      else put(k, v);
    });

    // 3. Réinjecter ce qui est commun à tous les profils
    const s = parse(get(KEYS[0])) || {};
    if (shared.birthdays) s.birthdays = shared.birthdays;
    put(KEYS[0], JSON.stringify(s));
    const e = parse(get(KEYS[1])) || {};
    if (shared.limitMin != null) e.limitMin = shared.limitMin;
    if (shared.extra) e.extra = shared.extra;
    put(KEYS[1], JSON.stringify(e));

    M.active = id;
    saveMeta();
    global.location.reload();
  }

  function addProfile() {
    if (M.list.length >= MAX) return;
    const used = M.list.map((p) => p.avatar);
    const free = AVATARS.filter((a) => used.indexOf(a) < 0)[0] || AVATARS[M.list.length % AVATARS.length];
    M.list.push({
      id: 'p' + Date.now().toString(36),
      name: 'Enfant ' + (M.list.length + 1),
      avatar: free
    });
    saveMeta();
    refresh();
  }

  function deleteProfile(id) {
    if (id === M.active || M.list.length <= 1) return;
    if (!global.confirm('Supprimer ce profil et toutes ses gommettes ?')) return;
    M.list = M.list.filter((p) => p.id !== id);
    KEYS.forEach((k) => global.localStorage.removeItem(PREFIX + id + '-' + k));
    saveMeta();
    refresh();
  }

  /* ---------- Styles ---------- */
  (function css() {
    const st = document.createElement('style');
    st.textContent = [
      '#btn-profile { font-size: 38px; width: 72px; height: 72px; z-index: 6; }',
      '#modal-profils .modal-card { width: min(94vw, 560px); }',
      '.pf-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; padding: 8px; }',
      '.pf-grid .btn.card { width: clamp(120px, 30vw, 190px); }',
      '.pf-grid .btn.card.pf-on { outline: 6px solid var(--accent); outline-offset: 5px; }',
      '#tab-profils h3 { margin: 6px 0 2px; font-size: 18px; }',
      '.pf-row { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 22px; background: rgba(255,255,255,.55); flex-wrap: wrap; }',
      '.pf-av { width: 56px; height: 56px; border-radius: 50%; font-size: 32px; background: #fff; box-shadow: 0 4px 0 var(--btn-shadow), 0 6px 10px rgba(0,0,0,.15); }',
      '.pf-name { flex: 1; min-width: 120px; padding: 11px 12px; border-radius: 14px; border: 2px solid rgba(0,0,0,.15); font-size: 16px; background: #fff; color: #333; }',
      '.pf-tag { font-weight: 800; font-size: 13px; color: #2f9a4a; }',
      '.pf-small { padding: 9px 14px; font-size: 14px; border-radius: 18px; }',
      '.pf-small:disabled { opacity: .35; }'
    ].join('\n');
    document.head.appendChild(st);
  })();

  /* ==========================================================
     SÉLECTEUR POUR L'ENFANT
     ========================================================== */
  let modal = null;
  let homeBtn = null;

  function buildModal() {
    const m = document.createElement('div');
    m.id = 'modal-profils';
    m.className = 'modal';
    m.hidden = true;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-label', 'Qui joue ?');
    m.innerHTML =
      '<div class="modal-card">' +
      '<button id="pf-close" class="btn round modal-close" aria-label="Fermer"><span class="ico">✖️</span></button>' +
      '<div class="modal-title" aria-hidden="true">🙋</div>' +
      '<div id="pf-grid" class="pf-grid"></div>' +
      '</div>';
    document.body.appendChild(m);
    modal = m;
    $('pf-close').addEventListener('click', () => { m.hidden = true; });
  }

  function renderPicker() {
    const grid = $('pf-grid');
    grid.innerHTML = '';
    M.list.forEach((p) => {
      const b = document.createElement('button');
      b.className = 'btn card' + (p.id === M.active ? ' pf-on' : '');
      b.setAttribute('aria-label', p.name);
      b.innerHTML = '<span class="cat-ico" aria-hidden="true"></span>';
      qs('.cat-ico', b).textContent = p.avatar;
      b.addEventListener('click', () => {
        if (global.MMAudio) { global.MMAudio.unlock(); global.MMAudio.sfx(p.id === M.active ? 'pop' : 'magic'); }
        if (p.id === M.active) { modal.hidden = true; return; }
        switchTo(p.id);
      });
      grid.appendChild(b);
    });
  }

  function buildHomeButton() {
    if (homeBtn) return;
    const box = $('home-actions') || $('categories');
    if (!box) return;
    homeBtn = document.createElement('button');
    homeBtn.id = 'btn-profile';
    homeBtn.className = 'btn round';
    homeBtn.setAttribute('aria-label', 'Qui joue ?');
    homeBtn.innerHTML = '<span class="ico" aria-hidden="true"></span>';
    homeBtn.addEventListener('click', () => {
      if (global.MMAudio) { global.MMAudio.unlock(); global.MMAudio.sfx('pop'); }
      renderPicker();
      modal.hidden = false;
    });
    box.insertBefore(homeBtn, box.firstChild);
  }

  function refreshHomeButton() {
    if (!homeBtn) return;
    homeBtn.hidden = M.list.length < 2;
    qs('.ico', homeBtn).textContent = activeProfile().avatar;
  }

  /* ==========================================================
     ONGLET « PROFILS » DU COIN PARENTS
     ========================================================== */
  let panel = null;

  function buildTab() {
    const nav = qs('#modal-parents .tabs');
    const card = qs('#modal-parents .parents-card');
    if (!nav || !card) return;

    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.dataset.tab = 'tab-profils';
    tab.setAttribute('role', 'tab');
    tab.textContent = '👨‍👩‍👧 Profils';
    nav.appendChild(tab);

    panel = document.createElement('div');
    panel.id = 'tab-profils';
    panel.className = 'tab-panel';
    panel.setAttribute('role', 'tabpanel');
    card.appendChild(panel);

    tab.addEventListener('click', () => {
      qsa('.tab').forEach((x) => x.classList.toggle('active', x === tab));
      qsa('.tab-panel').forEach((p) => p.classList.toggle('active', p === panel));
      renderPanel();
    });
  }

  function renderPanel() {
    if (!panel) return;
    panel.innerHTML = '';

    const h = document.createElement('h3');
    h.textContent = '👨‍👩‍👧 Profils enfants';
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'Chaque profil garde ses gommettes, son niveau et ses statistiques. Les photos de famille, les messages vocaux, les anniversaires et la limite de temps sont communs. Activer un autre profil redémarre l\'application.';
    panel.appendChild(h);
    panel.appendChild(p);

    M.list.forEach((pr) => {
      const row = document.createElement('div');
      row.className = 'pf-row';

      const av = document.createElement('button');
      av.className = 'pf-av';
      av.setAttribute('aria-label', 'Changer l\'avatar');
      av.textContent = pr.avatar;
      av.addEventListener('click', () => {
        const i = AVATARS.indexOf(pr.avatar);
        pr.avatar = AVATARS[(i + 1) % AVATARS.length];
        saveMeta();
        refresh();
      });

      const input = document.createElement('input');
      input.className = 'pf-name';
      input.type = 'text';
      input.maxLength = 20;
      input.value = pr.name;
      input.setAttribute('aria-label', 'Prénom');
      input.addEventListener('change', () => {
        pr.name = input.value.trim() || pr.name;
        input.value = pr.name;
        saveMeta();
      });

      row.appendChild(av);
      row.appendChild(input);

      if (pr.id === M.active) {
        const tag = document.createElement('span');
        tag.className = 'pf-tag';
        tag.textContent = '✔ Actif';
        row.appendChild(tag);
      } else {
        const on = document.createElement('button');
        on.className = 'btn-text pf-small';
        on.textContent = '▶️ Activer';
        on.addEventListener('click', () => switchTo(pr.id));
        row.appendChild(on);
      }

      const del = document.createElement('button');
      del.className = 'btn-text alt pf-small';
      del.textContent = '🗑️';
      del.setAttribute('aria-label', 'Supprimer');
      del.disabled = pr.id === M.active || M.list.length <= 1;
      del.addEventListener('click', () => deleteProfile(pr.id));
      row.appendChild(del);

      panel.appendChild(row);
    });

    const add = document.createElement('button');
    add.className = 'btn-text';
    add.textContent = '➕ Ajouter un profil';
    add.disabled = M.list.length >= MAX;
    add.addEventListener('click', addProfile);
    panel.appendChild(add);

    const note = document.createElement('p');
    note.className = 'hint';
    note.textContent = 'Maximum ' + MAX + ' profils. L\'export de sauvegarde contient le profil actif, les photos et les messages vocaux : exportez chaque profil après l\'avoir activé.';
    panel.appendChild(note);
  }

  function refresh() {
    refreshHomeButton();
    renderPanel();
    if (modal && !modal.hidden) renderPicker();
  }

  /* ==========================================================
     INITIALISATION
     ========================================================== */
  function init() {
    buildModal();
    buildHomeButton();
    buildTab();
    refresh();
    const pm = $('modal-parents');
    if (pm) {
      new MutationObserver(() => { if (!pm.hidden) renderPanel(); })
        .observe(pm, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
