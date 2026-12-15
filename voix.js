/* ==========================================================
   Mon Monde Puzzle - voix.js
   Amélioration de la synthèse vocale française :
   - choix automatique de la meilleure voix disponible sur l'appareil
   - hauteur et débit plus naturels
   - réglages parents (voix, débit, hauteur, essai) dans l'onglet « Plus »
   S'applique à toutes les paroles de l'application.
   À charger en dernier (après extras.js).
   ========================================================== */
(function (global) {
  'use strict';

  if (!('speechSynthesis' in global) || !global.SpeechSynthesisUtterance) return;

  const KEY = 'mmp-voix-v1';
  const synth = global.speechSynthesis;
  const $ = (id) => document.getElementById(id);

  /* ---------- Réglages ---------- */
  const V = { voice: 'auto', rate: 0.95, pitch: 1.0 };
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && typeof d === 'object') {
      if (typeof d.voice === 'string') V.voice = d.voice;
      if (isFinite(d.rate)) V.rate = Math.max(0.6, Math.min(1.3, Number(d.rate)));
      if (isFinite(d.pitch)) V.pitch = Math.max(0.7, Math.min(1.4, Number(d.pitch)));
    }
  } catch (e) { /* ignore */ }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(V)); } catch (e) { /* ignore */ }
  }

  /* ---------- Sélection de la meilleure voix ---------- */
  const BAD = /(eddy|flo\b|grandma|grandpa|rocko|sandy|shelley|reed|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|zarvox|albert|fred|junior|kathy|ralph|wobble)/i;

  function frVoices() {
    return (synth.getVoices() || []).filter((v) => /^fr([-_]|$)/i.test(v.lang));
  }
  function score(v) {
    const n = v.name || '';
    let s = 0;
    if (BAD.test(n)) return -1000;
    if (/premium|enhanced|améliorée|ameliore/i.test(n)) s += 80;
    if (/natural|neural|online/i.test(n)) s += 90;
    if (/siri/i.test(n)) s += 70;
    if (/google/i.test(n)) s += 45;
    if (/microsoft/i.test(n)) s += 35;
    if (/amélie|amelie|audrey|aurélie|aurelie|marie|julie|denise|vivienne|eloise|éloïse|brigitte|hortense/i.test(n)) s += 25;
    if (/compact/i.test(n)) s -= 40;
    if (/^fr[-_]fr$/i.test(v.lang)) s += 10;
    if (v.localService === false) s += 5;
    return s;
  }
  function bestVoice() {
    const list = frVoices();
    if (!list.length) return null;
    if (V.voice !== 'auto') {
      const chosen = list.filter((v) => v.name === V.voice)[0];
      if (chosen) return chosen;
    }
    return list.slice().sort((a, b) => score(b) - score(a))[0];
  }

  /* ---------- Application à chaque phrase prononcée ---------- */
  const origSpeak = global.SpeechSynthesis.prototype.speak;
  global.SpeechSynthesis.prototype.speak = function (u) {
    try {
      const v = bestVoice();
      if (v) { u.voice = v; u.lang = v.lang; }
      const base = u.rate > 0 ? u.rate / 0.88 : 1;
      u.rate = Math.max(0.6, Math.min(1.4, V.rate * base));
      u.pitch = V.pitch;
    } catch (e) { /* ignore */ }
    return origSpeak.call(this, u);
  };

  /* ==========================================================
     RÉGLAGES DANS LE COIN PARENTS
     ========================================================== */
  function labelFor(v) {
    const s = score(v);
    const tag = s >= 70 ? ' ⭐⭐' : s >= 40 ? ' ⭐' : '';
    return v.name + ' (' + v.lang + ')' + tag;
  }

  function fillSelect() {
    const sel = $('vx-select');
    if (!sel) return;
    const list = frVoices().filter((v) => score(v) > -500)
      .sort((a, b) => score(b) - score(a));
    sel.innerHTML = '';
    const auto = document.createElement('option');
    auto.value = 'auto';
    const b = bestVoice();
    auto.textContent = '✨ Automatique' + (b && V.voice === 'auto' ? ' : ' + b.name : '');
    sel.appendChild(auto);
    list.forEach((v) => {
      const o = document.createElement('option');
      o.value = v.name;
      o.textContent = labelFor(v);
      sel.appendChild(o);
    });
    sel.value = list.some((v) => v.name === V.voice) ? V.voice : 'auto';
    const info = $('vx-info');
    if (info) {
      info.textContent = list.length
        ? list.length + ' voix française(s) trouvée(s). Les voix marquées ⭐ sont les plus naturelles.'
        : 'Aucune voix française trouvée sur cet appareil. Voir le conseil d\'installation ci-dessous.';
    }
  }

  function testVoice() {
    try {
      if (global.MMAudio) global.MMAudio.unlock();
      synth.cancel();
      const u = new global.SpeechSynthesisUtterance('Bonjour ! Je suis ta nouvelle voix. Bravo, tu es formidable !');
      u.lang = 'fr-FR';
      u.rate = 0.88;
      u.pitch = 1;
      synth.speak(u);
    } catch (e) { /* ignore */ }
  }

  function buildSettings() {
    const panel = $('tab-extras');
    if (!panel || $('vx-select')) return;

    const h = document.createElement('h3');
    h.textContent = '🗣️ Voix de l\'application';

    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'La voix vient de votre appareil. Choisissez la plus naturelle (⭐), puis ajustez le débit et la hauteur.';

    const sel = document.createElement('select');
    sel.id = 'vx-select';
    sel.setAttribute('aria-label', 'Voix');
    sel.style.cssText = 'padding:11px 12px;border-radius:14px;border:2px solid rgba(0,0,0,.15);font-size:16px;background:#fff;color:#333;max-width:100%;';
    sel.addEventListener('change', () => { V.voice = sel.value; persist(); fillSelect(); testVoice(); });

    function slider(id, label, min, max, step, val, onInput) {
      const wrap = document.createElement('label');
      wrap.style.cssText = 'display:flex;align-items:center;gap:10px;font-weight:800;font-size:15px;';
      const t = document.createElement('span');
      t.textContent = label;
      t.style.minWidth = '70px';
      const r = document.createElement('input');
      r.type = 'range';
      r.id = id;
      r.min = min; r.max = max; r.step = step; r.value = val;
      r.style.flex = '1';
      const o = document.createElement('span');
      o.id = id + '-v';
      o.textContent = Number(val).toFixed(2);
      r.addEventListener('input', () => { o.textContent = Number(r.value).toFixed(2); onInput(Number(r.value)); });
      r.addEventListener('change', testVoice);
      wrap.appendChild(t); wrap.appendChild(r); wrap.appendChild(o);
      return wrap;
    }

    const rate = slider('vx-rate', 'Débit', 0.6, 1.3, 0.05, V.rate, (x) => { V.rate = x; persist(); });
    const pitch = slider('vx-pitch', 'Hauteur', 0.7, 1.4, 0.05, V.pitch, (x) => { V.pitch = x; persist(); });

    const row = document.createElement('div');
    row.className = 'ex-row';
    const test = document.createElement('button');
    test.className = 'btn-text';
    test.textContent = '🔊 Écouter';
    test.addEventListener('click', testVoice);
    const reset = document.createElement('button');
    reset.className = 'btn-text alt';
    reset.textContent = '↩️ Réglages d\'origine';
    reset.addEventListener('click', () => {
      V.voice = 'auto'; V.rate = 0.95; V.pitch = 1.0; persist();
      $('vx-rate').value = V.rate; $('vx-rate-v').textContent = V.rate.toFixed(2);
      $('vx-pitch').value = V.pitch; $('vx-pitch-v').textContent = V.pitch.toFixed(2);
      fillSelect();
      testVoice();
    });
    row.appendChild(test);
    row.appendChild(reset);

    const info = document.createElement('span');
    info.id = 'vx-info';
    info.className = 'ex-msg';

    const tip = document.createElement('p');
    tip.className = 'hint';
    tip.textContent = 'Pour une voix plus belle : sur iPad, Réglages > Accessibilité > Contenu énoncé > Voix > Français, puis téléchargez « Amélie (Premium) » ou « Audrey (améliorée) ». Sur Android, Réglages > Synthèse vocale > Google, puis installez les données vocales françaises de haute qualité. Sur PC, Edge propose des voix « Natural ». Les messages enregistrés par Papa, Maman et la Grande Sœur restent la voix la plus chaleureuse.';

    panel.appendChild(h);
    panel.appendChild(p);
    panel.appendChild(sel);
    panel.appendChild(rate);
    panel.appendChild(pitch);
    panel.appendChild(row);
    panel.appendChild(info);
    panel.appendChild(tip);
    fillSelect();
  }

  function init() {
    buildSettings();
    synth.addEventListener('voiceschanged', fillSelect);
    const pm = $('modal-parents');
    if (pm) new MutationObserver(() => { if (!pm.hidden) fillSelect(); })
      .observe(pm, { attributes: true, attributeFilter: ['hidden'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
