/* ==========================================================
   Mon Monde Puzzle - phrases.js
   - Phrases enregistrées par un parent : remplacent la voix de synthèse
     dès que le texte prononcé correspond à une phrase enregistrée
   - Trois volumes séparés : effets, voix, musique
   - Musique d'ambiance synthétisée : Rêverie, Boîte à musique, Pluie douce
   - Onglet « 🎙️ Son » dans le Coin Parents
   Stockage : base IndexedDB dédiée (n'interfère pas avec les messages
   familiaux ni les photos).
   À charger en dernier (après voix.js).
   ========================================================== */
(function (global) {
  'use strict';

  const A = global.MMAudio;
  if (!A) return;

  const AC = global.AudioContext || global.webkitAudioContext;
  const KEY = 'mmp-son-v1';
  const DB_NAME = 'mmp-phrases-db';
  const STORE = 'p';
  const REC_MAX = 8000;

  const $ = (id) => document.getElementById(id);
  const qs = (s, r) => (r || document).querySelector(s);
  const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));
  function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------- Réglages ---------- */
  const V = { eff: 1, voice: 1, music: 0.35, track: 'off' };
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && typeof d === 'object') {
      ['eff', 'voice', 'music'].forEach((k) => {
        if (isFinite(d[k])) V[k] = Math.max(0, Math.min(1, Number(d[k])));
      });
      if (['off', 'reverie', 'boite', 'pluie'].indexOf(d.track) >= 0) V.track = d.track;
    }
  } catch (e) { /* ignore */ }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(V)); } catch (e) { /* ignore */ }
  }
  function nightF() {
    try { return A.isNight && A.isNight() ? 0.6 : 1; } catch (e) { return 1; }
  }

  /* ==========================================================
     CATALOGUE DES PHRASES
     ========================================================== */
  const GROUPS = [];
  const BY_TEXT = {};
  const ALL = [];

  function norm(t) {
    return String(t || '').replace(/[\u2018\u2019]/g, '\'').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function group(title, items) {
    const g = { title: title, items: items.map((x) => ({ id: x[0], text: x[1] })) };
    g.items.forEach((it) => { BY_TEXT[norm(it.text)] = it.id; ALL.push(it); });
    GROUPS.push(g);
  }

  group('⭐ Félicitations', [
    ['bravo', 'Bravo !'],
    ['champion', 'Bravo ! Tu es un champion !'],
    ['formidable', 'Bravo ! Tu es formidable !'],
    ['beau', 'Super ! Quel beau puzzle !'],
    ['magnifique', 'Magnifique ! Tu es formidable !'],
    ['hourra', 'Hourra ! Tu as réussi !'],
    ['genial', 'Génial ! Tu es très fort !'],
    ['bougies', 'Bravo ! Tu as soufflé toutes les bougies !']
  ]);
  group('💬 Consignes', [
    ['encore', 'Essaie encore !'],
    ['parti', 'C\'est parti !'],
    ['trace', 'Trace avec ton doigt !'],
    ['paires', 'Trouve les paires !'],
    ['different', 'Trouve celui qui est différent !'],
    ['plus', 'Tu veux essayer avec plus de pièces ?'],
    ['pause', 'C\'est l\'heure de faire une pause ! À bientôt !'],
    ['photos', 'Demande à papa ou maman d\'ajouter des photos !']
  ]);
  group('🔢 Nombres', [
    ['n1', 'un'], ['n2', 'deux'], ['n3', 'trois'], ['n4', 'quatre'], ['n5', 'cinq'], ['n6', 'six'],
    ['n7', 'sept'], ['n8', 'huit'], ['n9', 'neuf'], ['n10', 'dix'], ['n11', 'onze'], ['n12', 'douze']
  ]);
  group('🎨 Couleurs', [
    ['c1', 'Touche le rouge !'], ['c2', 'Touche le bleu !'], ['c3', 'Touche le jaune !'],
    ['c4', 'Touche le vert !'], ['c5', 'Touche l\'orange !'], ['c6', 'Touche le rose !'],
    ['c7', 'Touche le violet !']
  ]);
  group('🔺 Formes', [
    ['s1', 'Touche le cercle !'], ['s2', 'Touche le carré !'], ['s3', 'Touche le triangle !'],
    ['s4', 'Touche l\'étoile !'], ['s5', 'Touche le cœur !'], ['s6', 'Touche le losange !']
  ]);

  /* ==========================================================
     BASE DE DONNÉES DÉDIÉE
     ========================================================== */
  const mem = new Map();
  let dbP = null;
  function openDB() {
    if (dbP) return dbP;
    dbP = new Promise((resolve) => {
      if (!global.indexedDB) { resolve(null); return; }
      try {
        const rq = global.indexedDB.open(DB_NAME, 1);
        rq.onupgradeneeded = () => {
          if (!rq.result.objectStoreNames.contains(STORE)) rq.result.createObjectStore(STORE, { keyPath: 'id' });
        };
        rq.onsuccess = () => resolve(rq.result);
        rq.onerror = () => resolve(null);
        rq.onblocked = () => resolve(null);
      } catch (e) { resolve(null); }
    });
    return dbP;
  }
  function dbAll() {
    return openDB().then((db) => {
      if (!db) return Array.from(mem.values());
      return new Promise((res, rej) => {
        const t = db.transaction(STORE, 'readonly');
        const rq = t.objectStore(STORE).getAll();
        t.oncomplete = () => res(rq.result || []);
        t.onerror = () => rej(t.error);
      });
    });
  }
  function dbPut(obj) {
    return openDB().then((db) => {
      if (!db) { mem.set(obj.id, obj); return obj; }
      return new Promise((res, rej) => {
        const t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).put(obj);
        t.oncomplete = () => res(obj);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error);
      });
    });
  }
  function dbDel(id) {
    return openDB().then((db) => {
      if (!db) { mem.delete(id); return true; }
      return new Promise((res, rej) => {
        const t = db.transaction(STORE, 'readwrite');
        t.objectStore(STORE).delete(id);
        t.oncomplete = () => res(true);
        t.onerror = () => rej(t.error);
      });
    });
  }

  const recs = {};   // id -> { id, mime, data, ts }
  const bufs = {};   // id -> AudioBuffer décodé

  /* ==========================================================
     VOLUME DES EFFETS : redirection de tout ce qui va vers la sortie
     ========================================================== */
  const origConnect = AudioNode.prototype.connect;
  const sfxGains = [];
  const seen = [];

  function sfxFor(ctx) {
    if (!ctx.__mmSfx) {
      const g = ctx.createGain();
      g.gain.value = V.eff;
      origConnect.call(g, ctx.destination);
      ctx.__mmSfx = g;
      sfxGains.push(g);
      seen.push(ctx);
    }
    return ctx.__mmSfx;
  }
  if (typeof AudioDestinationNode !== 'undefined') {
    AudioNode.prototype.connect = function (dest, a, b) {
      try {
        if (dest instanceof AudioDestinationNode && this.context) {
          origConnect.call(this, sfxFor(this.context), a, b);
          return dest;
        }
      } catch (e) { /* repli ci-dessous */ }
      return origConnect.apply(this, arguments);
    };
  }

  /* ==========================================================
     CONTEXTE PARTAGÉ : musique + lecture des phrases
     ========================================================== */
  let mc = null;
  let musicGain = null;
  let voiceGain = null;
  let duckUntil = 0;
  let unlocked = false;

  function getMC() {
    if (!AC) return null;
    if (!mc) {
      mc = seen[0] || new AC();
      musicGain = mc.createGain();
      musicGain.gain.value = 0;
      voiceGain = mc.createGain();
      voiceGain.gain.value = V.voice * 1.2 * nightF();
      origConnect.call(musicGain, mc.destination);
      origConnect.call(voiceGain, mc.destination);
    }
    if (mc.state === 'suspended') { try { mc.resume(); } catch (e) { /* ignore */ } }
    return mc;
  }

  function applyGains() {
    sfxGains.forEach((g) => {
      try { g.gain.setTargetAtTime(V.eff, g.context.currentTime, 0.05); } catch (e) { /* ignore */ }
    });
    if (!mc) return;
    const t = mc.currentTime;
    const duck = Date.now() < duckUntil ? 0.35 : 1;
    voiceGain.gain.setTargetAtTime(V.voice * 1.2 * nightF(), t, 0.05);
    musicGain.gain.setTargetAtTime(curName ? V.music * 0.9 * nightF() * duck : 0, t, 0.4);
  }

  /* ==========================================================
     MUSIQUE D'AMBIANCE
     ========================================================== */
  let curName = null;
  let bus = null;
  let timer = null;
  let rainSrc = null;
  let nextT = 0;

  function pad(b, t, f, d, vol) {
    [0, 4].forEach((cents) => {
      const o = mc.createOscillator();
      const g = mc.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      o.detune.value = cents;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 2.2);
      g.gain.linearRampToValueAtTime(vol * 0.8, t + d);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.6);
      o.connect(g);
      g.connect(b);
      o.start(t);
      o.stop(t + d + 1.7);
    });
  }
  function bell(b, t, f, vol) {
    [[1, 1, 1.8], [2, 0.25, 1.1]].forEach((p) => {
      const o = mc.createOscillator();
      const g = mc.createGain();
      o.type = 'sine';
      o.frequency.value = f * p[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * p[1], t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      o.connect(g);
      g.connect(b);
      o.start(t);
      o.stop(t + p[2] + 0.05);
    });
  }
  function drop(b, t, f, vol) {
    const o = mc.createOscillator();
    const g = mc.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g);
    g.connect(b);
    o.start(t);
    o.stop(t + 0.15);
  }

  const CHORDS = [[48, 55, 64, 67], [45, 52, 60, 64], [41, 48, 57, 65], [43, 50, 59, 62]];
  const NOTES = [0, 2, 4, 7, 9, 12, 14];
  const GENS = {
    reverie: function (b, t, st) {
      CHORDS[st.i++ % CHORDS.length].forEach((m, k) => pad(b, t + k * 0.15, midi(m), 7.5, 0.05));
      return 8;
    },
    boite: function (b, t) {
      const m = 72 + NOTES[Math.floor(Math.random() * NOTES.length)];
      bell(b, t, midi(m), 0.1);
      if (Math.random() < 0.3) bell(b, t + 0.35, midi(m + (Math.random() < 0.5 ? -5 : 7)), 0.07);
      return 0.7 + Math.random() * 1.1;
    },
    pluie: function (b, t) {
      drop(b, t, 1000 + Math.random() * 1500, 0.035);
      return 0.15 + Math.random() * 0.5;
    }
  };

  function startRain(b) {
    const len = mc.sampleRate * 2;
    const buf = mc.createBuffer(1, len, mc.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = mc.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = mc.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1100;
    f.Q.value = 0.5;
    const g = mc.createGain();
    g.gain.value = 0.35;
    src.connect(f);
    f.connect(g);
    g.connect(b);
    src.start();
    rainSrc = src;
  }

  function stopTrack() {
    if (timer) { clearInterval(timer); timer = null; }
    const old = bus;
    const oldRain = rainSrc;
    bus = null;
    rainSrc = null;
    curName = null;
    if (old && mc) {
      try { old.gain.setTargetAtTime(0, mc.currentTime, 0.3); } catch (e) { /* ignore */ }
      setTimeout(() => {
        try { if (oldRain) oldRain.stop(); } catch (e) { /* ignore */ }
        try { old.disconnect(); } catch (e) { /* ignore */ }
      }, 2000);
    }
    applyGains();
  }

  function startTrack(name) {
    stopTrack();
    const c = getMC();
    if (!c || !GENS[name]) return;
    curName = name;
    bus = c.createGain();
    bus.gain.value = 1;
    bus.connect(musicGain);
    const st = { i: 0 };
    nextT = c.currentTime + 0.3;
    if (name === 'pluie') startRain(bus);
    const b = bus;
    timer = setInterval(() => {
      if (!curName || b !== bus) return;
      while (nextT < c.currentTime + 2) nextT += GENS[name](b, nextT, st);
    }, 400);
    applyGains();
  }

  function tickMusic() {
    let muted = false;
    try { muted = !!(A.isMuted && A.isMuted()); } catch (e) { /* ignore */ }
    const want = V.track !== 'off' && V.music > 0.01 && unlocked && !document.hidden && !muted;
    if (want && curName !== V.track) startTrack(V.track);
    else if (!want && curName) stopTrack();
    else applyGains();
  }

  /* ==========================================================
     LECTURE DES PHRASES ENREGISTRÉES
     ========================================================== */
  let curSrc = null;

  function dataToBuffer(data) {
    const b64 = String(data).split(',')[1] || '';
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }
  function decode(id) {
    if (bufs[id]) return Promise.resolve(bufs[id]);
    const r = recs[id];
    const c = getMC();
    if (!r || !c) return Promise.reject(new Error('indisponible'));
    return new Promise((res, rej) => {
      try {
        const p = c.decodeAudioData(dataToBuffer(r.data), res, rej);
        if (p && p.then) p.then(res, rej);
      } catch (e) { rej(e); }
    }).then((b) => { bufs[id] = b; return b; });
  }
  function stopPlayback() {
    const s = curSrc;
    curSrc = null;
    if (s) {
      try { s.onended = null; s.stop(); } catch (e) { /* ignore */ }
    }
  }
  function startBuf(buf, onEnd) {
    const c = getMC();
    const s = c.createBufferSource();
    s.buffer = buf;
    s.connect(voiceGain);
    curSrc = s;
    s.onended = () => { if (curSrc === s) curSrc = null; if (onEnd) onEnd(); };
    s.start();
  }

  /* ---------- Interception de la synthèse vocale ---------- */
  let tok = 0;
  const SS = global.SpeechSynthesis;

  function plain(self, u, prev) {
    try { u.volume = Math.max(0, Math.min(1, (u.volume == null ? 1 : u.volume) * V.voice)); } catch (e) { /* ignore */ }
    duckUntil = Date.now() + 9000;
    applyGains();
    const oe = u.onend;
    const er = u.onerror;
    u.onend = function (e) { duckUntil = 0; applyGains(); if (oe) return oe.call(this, e); return undefined; };
    u.onerror = function (e) { duckUntil = 0; applyGains(); if (er) return er.call(this, e); return undefined; };
    return prev.call(self, u);
  }

  if (SS) {
    const prevSpeak = SS.prototype.speak;
    const prevCancel = SS.prototype.cancel;

    SS.prototype.cancel = function () {
      tok++;
      stopPlayback();
      duckUntil = 0;
      applyGains();
      return prevCancel.apply(this, arguments);
    };

    SS.prototype.speak = function (u) {
      const my = ++tok;
      const self = this;
      let id = null;
      try { id = BY_TEXT[norm(u.text)]; } catch (e) { id = null; }
      if (!id || !recs[id]) return plain(self, u, prevSpeak);

      stopPlayback();
      duckUntil = Date.now() + 9000;
      applyGains();
      decode(id).then((buf) => {
        if (my !== tok) return;
        startBuf(buf, () => {
          if (my !== tok) return;
          duckUntil = 0;
          applyGains();
          try { if (u.onend) u.onend({ type: 'end' }); } catch (e) { /* ignore */ }
        });
      }).catch(() => {
        if (my === tok) plain(self, u, prevSpeak);
      });
      return undefined;
    };
  }

  /* ---------- Voix familiale jouée par un élément <audio> ---------- */
  if (global.HTMLMediaElement) {
    const origPlay = global.HTMLMediaElement.prototype.play;
    global.HTMLMediaElement.prototype.play = function () {
      try { this.volume = Math.max(0, Math.min(1, V.voice * nightF())); } catch (e) { /* ignore */ }
      return origPlay.apply(this, arguments);
    };
  }

  /* ==========================================================
     ENREGISTREMENT D'UNE PHRASE
     ========================================================== */
  let recorder = null;
  let recStream = null;
  let recChunks = [];
  let recId = null;
  let recTimer = null;

  function pickMime() {
    if (!global.MediaRecorder || !global.MediaRecorder.isTypeSupported) return '';
    const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (let i = 0; i < list.length; i++) if (global.MediaRecorder.isTypeSupported(list[i])) return list[i];
    return '';
  }
  function blobToDataURL(blob) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = () => rej(fr.error);
      fr.readAsDataURL(blob);
    });
  }

  async function startRec(id) {
    if (recorder) return false;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !global.MediaRecorder) return false;
    try {
      A.cancelSpeech();
      stopPlayback();
      recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime();
      recorder = mime ? new global.MediaRecorder(recStream, { mimeType: mime }) : new global.MediaRecorder(recStream);
      recChunks = [];
      recId = id;
      recorder.ondataavailable = (e) => { if (e.data && e.data.size) recChunks.push(e.data); };
      recorder.start();
      recTimer = setTimeout(() => { stopRec().then(() => refreshAll()); }, REC_MAX);
      return true;
    } catch (e) {
      if (recStream) recStream.getTracks().forEach((t) => t.stop());
      recorder = null; recStream = null; recId = null;
      return false;
    }
  }

  function stopRec() {
    return new Promise((resolve) => {
      if (!recorder) { resolve(false); return; }
      if (recTimer) { clearTimeout(recTimer); recTimer = null; }
      const rec = recorder;
      const id = recId;
      rec.onstop = async () => {
        try {
          const type = rec.mimeType || 'audio/webm';
          const blob = new Blob(recChunks, { type: type });
          if (recStream) recStream.getTracks().forEach((t) => t.stop());
          const data = await blobToDataURL(blob);
          const row = { id: id, mime: type, data: data, ts: Date.now() };
          await dbPut(row);
          recs[id] = row;
          delete bufs[id];
          decode(id).catch(() => { /* ignore */ });
          resolve(true);
        } catch (e) {
          resolve(false);
        } finally {
          recorder = null; recStream = null; recChunks = []; recId = null;
        }
      };
      try { rec.stop(); } catch (e) { recorder = null; recId = null; resolve(false); }
    });
  }

  /* ==========================================================
     EXPORT / IMPORT DES PHRASES
     ========================================================== */
  async function exportPhrases() {
    const msg = $('sn-msg');
    const items = Object.keys(recs).map((k) => recs[k]);
    if (!items.length) { msg.textContent = 'Aucune phrase à exporter'; return; }
    const json = JSON.stringify({ app: 'mon-monde-puzzle', kind: 'phrases', version: 1, items: items });
    const name = 'mon-monde-puzzle-phrases.json';
    try {
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        try { await navigator.share({ files: [file], title: 'Phrases Mon Monde Puzzle' }); msg.textContent = '✔ Phrases partagées'; return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      msg.textContent = '✔ Fichier téléchargé';
    } catch (e) { msg.textContent = '⚠️ Export impossible'; }
  }

  async function importPhrases(file) {
    const msg = $('sn-msg');
    if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (!d || d.app !== 'mon-monde-puzzle' || d.kind !== 'phrases' || !Array.isArray(d.items)) {
        msg.textContent = '⚠️ Ce fichier n\'est pas une sauvegarde de phrases';
        return;
      }
      let n = 0;
      for (const r of d.items) {
        if (r && r.id && r.data && ALL.some((x) => x.id === r.id)) {
          await dbPut({ id: r.id, mime: r.mime || 'audio/webm', data: r.data, ts: r.ts || Date.now() });
          recs[r.id] = { id: r.id, mime: r.mime, data: r.data, ts: r.ts };
          delete bufs[r.id];
          n++;
        }
      }
      msg.textContent = '✔ ' + n + ' phrase(s) importée(s)';
      refreshAll();
    } catch (e) { msg.textContent = '⚠️ Fichier illisible'; }
  }

  /* ==========================================================
     INTERFACE : onglet « Son » du Coin Parents
     ========================================================== */
  (function css() {
    const st = document.createElement('style');
    st.textContent = [
      '#tab-son h3 { margin: 6px 0 2px; font-size: 18px; }',
      '.sn-sec > summary { font-weight: 800; font-size: 16px; padding: 10px 14px; border-radius: 16px; background: rgba(255,255,255,.55); cursor: pointer; }',
      '.sn-list { display: flex; flex-direction: column; gap: 8px; padding: 8px 0; }',
      '.sn-row { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 18px; background: rgba(255,255,255,.55); }',
      '.sn-name { flex: 1; min-width: 0; font-weight: 800; font-size: 15px; }',
      '.sn-name small { display: block; font-size: 12px; opacity: .8; font-weight: 700; }',
      '.sn-name .sn-ok { color: #2f9a4a; }',
      '.sn-btn { width: 46px; height: 46px; border-radius: 50%; font-size: 21px; background: #fff; box-shadow: 0 4px 0 var(--btn-shadow), 0 6px 10px rgba(0,0,0,.15); }',
      '.sn-btn:disabled { opacity: .35; }',
      '.sn-btn.recording { background: #ff6b6b; animation: pulse 1s ease-in-out infinite; }',
      '.sn-slider { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 15px; }',
      '.sn-slider span:first-child { min-width: 80px; }',
      '.sn-slider input { flex: 1; }'
    ].join('\n');
    document.head.appendChild(st);
  })();

  const rows = {};
  const sums = [];
  let panel = null;
  let busyId = null;

  function slider(label, val, onInput, onDone) {
    const w = document.createElement('label');
    w.className = 'sn-slider';
    const t = document.createElement('span');
    t.textContent = label;
    const r = document.createElement('input');
    r.type = 'range'; r.min = '0'; r.max = '1'; r.step = '0.05'; r.value = String(val);
    const o = document.createElement('span');
    o.textContent = Math.round(val * 100) + ' %';
    r.addEventListener('input', () => { o.textContent = Math.round(r.value * 100) + ' %'; onInput(Number(r.value)); });
    r.addEventListener('change', () => onDone());
    w.appendChild(t); w.appendChild(r); w.appendChild(o);
    return w;
  }

  function buildTab() {
    const nav = qs('#modal-parents .tabs');
    const card = qs('#modal-parents .parents-card');
    if (!nav || !card || $('tab-son')) return;

    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.dataset.tab = 'tab-son';
    tab.setAttribute('role', 'tab');
    tab.textContent = '🎙️ Son';
    nav.appendChild(tab);

    panel = document.createElement('div');
    panel.id = 'tab-son';
    panel.className = 'tab-panel';
    panel.setAttribute('role', 'tabpanel');
    card.appendChild(panel);

    /* Volumes */
    const h1 = document.createElement('h3');
    h1.textContent = '🔊 Volumes';
    panel.appendChild(h1);
    panel.appendChild(slider('Effets', V.eff, (x) => { V.eff = x; persist(); applyGains(); }, () => A.ding(2)));
    panel.appendChild(slider('Voix', V.voice, (x) => { V.voice = x; persist(); applyGains(); }, () => A.speak('Bravo !')));
    panel.appendChild(slider('Musique', V.music, (x) => { V.music = x; persist(); tickMusic(); }, () => { /* écoute directe */ }));

    /* Musique */
    const h2 = document.createElement('h3');
    h2.textContent = '🎵 Musique d\'ambiance';
    panel.appendChild(h2);
    const chips = document.createElement('div');
    chips.className = 'ex-chips';
    [['off', '🔇 Aucune'], ['reverie', '🌙 Rêverie'], ['boite', '🎁 Boîte à musique'], ['pluie', '🌧️ Pluie douce']].forEach((o) => {
      const b = document.createElement('button');
      b.className = 'ex-chip';
      b.dataset.track = o[0];
      b.textContent = o[1];
      b.addEventListener('click', () => {
        V.track = o[0];
        persist();
        unlocked = true;
        getMC();
        renderChips();
        tickMusic();
      });
      chips.appendChild(b);
    });
    panel.appendChild(chips);

    /* Phrases */
    const h3 = document.createElement('h3');
    h3.textContent = '🎙️ Mes phrases';
    panel.appendChild(h3);
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'Touchez ⏺️, dites la phrase, puis touchez ⏹️ (8 secondes maximum). Votre voix remplace alors la voix de l\'appareil pour cette phrase. Parlez près du micro, dans un endroit calme.';
    panel.appendChild(p);
    const total = document.createElement('span');
    total.id = 'sn-total';
    total.className = 'ex-msg';
    panel.appendChild(total);

    GROUPS.forEach((g, gi) => {
      const det = document.createElement('details');
      det.className = 'sn-sec';
      if (gi === 0) det.open = true;
      const sum = document.createElement('summary');
      det.appendChild(sum);
      sums.push({ el: sum, g: g });
      const list = document.createElement('div');
      list.className = 'sn-list';
      g.items.forEach((it) => {
        const row = document.createElement('div');
        row.className = 'sn-row';
        const name = document.createElement('div');
        name.className = 'sn-name';
        const rec = document.createElement('button');
        rec.className = 'sn-btn';
        rec.setAttribute('aria-label', 'Enregistrer');
        const play = document.createElement('button');
        play.className = 'sn-btn';
        play.textContent = '▶️';
        play.setAttribute('aria-label', 'Écouter');
        const del = document.createElement('button');
        del.className = 'sn-btn';
        del.textContent = '🗑️';
        del.setAttribute('aria-label', 'Supprimer');
        row.appendChild(name); row.appendChild(rec); row.appendChild(play); row.appendChild(del);
        list.appendChild(row);
        rows[it.id] = { name: name, rec: rec, play: play, del: del, text: it.text };

        rec.addEventListener('click', async () => {
          if (recorder) {
            const same = recId === it.id;
            await stopRec();
            refreshAll();
            if (same) return;
          }
          const ok = await startRec(it.id);
          busyId = ok ? it.id : null;
          refreshAll();
          if (!ok) $('sn-msg').textContent = '⚠️ Micro indisponible ou refusé (HTTPS et autorisation requis)';
          else $('sn-msg').textContent = '';
        });
        play.addEventListener('click', () => {
          A.unlock();
          stopPlayback();
          decode(it.id).then((buf) => startBuf(buf, null)).catch(() => { $('sn-msg').textContent = '⚠️ Lecture impossible'; });
        });
        del.addEventListener('click', async () => {
          await dbDel(it.id);
          delete recs[it.id];
          delete bufs[it.id];
          refreshAll();
        });
      });
      det.appendChild(list);
      panel.appendChild(det);
    });

    const row = document.createElement('div');
    row.className = 'ex-row';
    const ex = document.createElement('button');
    ex.className = 'btn-text';
    ex.textContent = '⬆️ Exporter les phrases';
    ex.addEventListener('click', exportPhrases);
    const im = document.createElement('button');
    im.className = 'btn-text alt';
    im.textContent = '⬇️ Importer';
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'application/json,.json';
    inp.hidden = true;
    im.addEventListener('click', () => { inp.value = ''; inp.click(); });
    inp.addEventListener('change', () => importPhrases(inp.files[0]));
    row.appendChild(ex); row.appendChild(im); row.appendChild(inp);
    panel.appendChild(row);

    const msg = document.createElement('span');
    msg.id = 'sn-msg';
    msg.className = 'ex-msg';
    panel.appendChild(msg);

    tab.addEventListener('click', () => {
      qsa('.tab').forEach((x) => x.classList.toggle('active', x === tab));
      qsa('.tab-panel').forEach((q) => q.classList.toggle('active', q === panel));
      refreshAll();
    });

    renderChips();
    refreshAll();
  }

  function renderChips() {
    qsa('#tab-son .ex-chip').forEach((b) => b.classList.toggle('on', b.dataset.track === V.track));
  }

  function refreshAll() {
    let n = 0;
    ALL.forEach((it) => {
      const r = rows[it.id];
      if (!r) return;
      const has = !!recs[it.id];
      const recording = !!recorder && recId === it.id;
      if (has) n++;
      r.name.innerHTML = '';
      const t = document.createElement('span');
      t.textContent = it.text;
      const s = document.createElement('small');
      s.className = has ? 'sn-ok' : '';
      s.textContent = recording ? '🔴 Enregistrement…' : (has ? '✔ Ma voix' : 'Voix de l\'appareil');
      r.name.appendChild(t);
      r.name.appendChild(s);
      r.rec.textContent = recording ? '⏹️' : '⏺️';
      r.rec.classList.toggle('recording', recording);
      r.play.disabled = !has || recording;
      r.del.disabled = !has || recording;
    });
    sums.forEach((s) => {
      const k = s.g.items.filter((it) => recs[it.id]).length;
      s.el.textContent = s.g.title + '  (' + k + '/' + s.g.items.length + ')';
    });
    const tt = $('sn-total');
    if (tt) tt.textContent = n + ' phrase(s) enregistrée(s) sur ' + ALL.length;
  }

  /* ==========================================================
     INITIALISATION
     ========================================================== */
  function init() {
    buildTab();
    dbAll().then((list) => {
      list.forEach((r) => { if (r && r.id && r.data) recs[r.id] = r; });
      refreshAll();
    }).catch(() => { /* ignore */ });

    const pm = $('modal-parents');
    if (pm) {
      new MutationObserver(() => {
        if (pm.hidden && recorder) stopRec().then(refreshAll);
        else if (!pm.hidden) refreshAll();
      }).observe(pm, { attributes: true, attributeFilter: ['hidden'] });
    }

    document.addEventListener('pointerdown', () => {
      unlocked = true;
      if (mc && mc.state === 'suspended') { try { mc.resume(); } catch (e) { /* ignore */ } }
    }, true);
    document.addEventListener('visibilitychange', tickMusic);
    setInterval(tickMusic, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
