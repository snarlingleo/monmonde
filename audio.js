/* ==========================================================
   Mon Monde Puzzle - audio.js
   - Synthétiseur Web Audio (aucun fichier mp3)
   - Synthèse vocale française (Web Speech API)
   - Enregistreur vocal familial (MediaRecorder -> Base64 -> IndexedDB)
   - Accès IndexedDB partagé (window.MMDB) : stores 'voices' et 'photos'
   API globales : window.MMAudio, window.MMDB
   ========================================================== */
(function (global) {
  'use strict';

  /* ==================== IndexedDB ==================== */
  const DB_NAME = 'mon-monde-puzzle-db';
  const DB_VER = 1;
  const STORES = ['voices', 'photos'];
  const mem = { voices: new Map(), photos: new Map() };
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      if (!global.indexedDB) { resolve(null); return; }
      try {
        const rq = global.indexedDB.open(DB_NAME, DB_VER);
        rq.onupgradeneeded = function () {
          const db = rq.result;
          STORES.forEach(function (s) {
            if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
          });
        };
        rq.onsuccess = function () { resolve(rq.result); };
        rq.onerror = function () { resolve(null); };
        rq.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return dbPromise;
  }

  const MMDB = {
    put: function (store, obj) {
      return openDB().then(function (db) {
        if (!db) { mem[store].set(obj.id, obj); return obj; }
        return new Promise(function (res, rej) {
          const t = db.transaction(store, 'readwrite');
          t.objectStore(store).put(obj);
          t.oncomplete = function () { res(obj); };
          t.onerror = function () { rej(t.error); };
          t.onabort = function () { rej(t.error); };
        });
      });
    },
    get: function (store, id) {
      return openDB().then(function (db) {
        if (!db) return mem[store].get(id) || null;
        return new Promise(function (res, rej) {
          const t = db.transaction(store, 'readonly');
          const rq = t.objectStore(store).get(id);
          t.oncomplete = function () { res(rq.result || null); };
          t.onerror = function () { rej(t.error); };
        });
      });
    },
    del: function (store, id) {
      return openDB().then(function (db) {
        if (!db) { mem[store].delete(id); return true; }
        return new Promise(function (res, rej) {
          const t = db.transaction(store, 'readwrite');
          t.objectStore(store).delete(id);
          t.oncomplete = function () { res(true); };
          t.onerror = function () { rej(t.error); };
        });
      });
    },
    all: function (store) {
      return openDB().then(function (db) {
        if (!db) return Array.from(mem[store].values());
        return new Promise(function (res, rej) {
          const t = db.transaction(store, 'readonly');
          const rq = t.objectStore(store).getAll();
          t.oncomplete = function () { res(rq.result || []); };
          t.onerror = function () { rej(t.error); };
        });
      });
    }
  };
  global.MMDB = MMDB;

  /* ==================== Moteur audio ==================== */
  let ctx = null;
  let master = null;
  let muted = false;
  let night = false;

  function ensure() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function vf() { return night ? 0.55 : 1; }
  function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function tone(f, t0, d, o) {
    const c = ensure();
    if (!c) return;
    o = o || {};
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + d);
    const v = (o.vol || 0.25) * vf();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + (o.a || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + d + 0.05);
  }

  function noise(t0, d, o) {
    const c = ensure();
    if (!c) return;
    o = o || {};
    const len = Math.max(1, Math.floor(c.sampleRate * d));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t0 + d);
    f.Q.value = o.q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime((o.vol || 0.3) * vf(), t0 + d * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  /* ---------- Effets ---------- */
  const SFX = {
    pop: function () {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      tone(520, t, 0.13, { type: 'sine', to: 200, vol: 0.3 });
    },
    ding: function (i) {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      const f = PENTA[(i || 0) % PENTA.length];
      tone(f, t, 0.7, { type: 'sine', vol: 0.26 });
      tone(f * 2, t, 0.5, { type: 'triangle', vol: 0.1 });
      tone(f * 1.5, t + 0.09, 0.6, { type: 'sine', vol: 0.14 });
    },
    magic: function () {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      for (let i = 0; i < 7; i++) tone(PENTA[i % PENTA.length] * (i > 4 ? 2 : 1), t + i * 0.07, 0.45, { type: 'sine', vol: 0.15 });
    },
    stars: function () {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      [1318, 1568, 1760, 2093, 1568].forEach(function (f, i) { tone(f, t + i * 0.1, 0.35, { vol: 0.1 }); });
    },
    whoosh: function () {
      const c = ensure(); if (!c) return;
      noise(c.currentTime, 0.9, { f0: 300, f1: 3200, q: 1.2, vol: 0.35 });
    },
    wind: function () {
      const c = ensure(); if (!c) return;
      noise(c.currentTime, 1.4, { type: 'lowpass', f0: 500, f1: 900, q: 0.7, vol: 0.28 });
    },
    splash: function () {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      noise(t, 0.6, { f0: 1800, f1: 500, q: 0.8, vol: 0.4 });
      tone(300, t, 0.25, { type: 'sine', to: 120, vol: 0.2 });
    },
    roar: function () {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      tone(95, t, 0.9, { type: 'sawtooth', to: 60, vol: 0.16, a: 0.08 });
      noise(t, 0.8, { type: 'lowpass', f0: 400, q: 1, vol: 0.2 });
    },
    meow: function () {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      tone(560, t, 0.22, { type: 'triangle', to: 900, vol: 0.22, a: 0.04 });
      tone(900, t + 0.2, 0.3, { type: 'triangle', to: 480, vol: 0.2, a: 0.02 });
    },
    boing: function () {
      const c = ensure(); if (!c) return;
      tone(180, c.currentTime, 0.4, { type: 'sine', to: 640, vol: 0.28 });
    },
    balloon: function () {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      noise(t, 0.12, { type: 'highpass', f0: 1500, q: 0.7, vol: 0.5 });
      tone(160, t, 0.12, { type: 'square', to: 60, vol: 0.18 });
    },
    fanfare: function () {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      [[72, 0, 0.2], [76, 0.2, 0.2], [79, 0.4, 0.2], [84, 0.6, 0.5]].forEach(function (n) {
        tone(midi(n[0]), t + n[1], n[2] + 0.2, { type: 'triangle', vol: 0.3 });
        tone(midi(n[0] - 12), t + n[1], n[2] + 0.2, { type: 'sine', vol: 0.15 });
      });
      [72, 76, 79, 84].forEach(function (m) { tone(midi(m), t + 1.15, 1.1, { type: 'triangle', vol: 0.16 }); });
      for (let i = 0; i < 8; i++) tone(PENTA[i % 8] * 2, t + 1.2 + i * 0.07, 0.3, { vol: 0.07 });
    }
  };

  function sfx(name, arg) {
    try { if (!muted && SFX[name]) SFX[name](arg); } catch (e) { /* ignore */ }
  }

  /* ---------- Joyeux Anniversaire ---------- */
  const BDAY = [
    [72, 0.75], [72, 0.25], [74, 1], [72, 1], [77, 1], [76, 2],
    [72, 0.75], [72, 0.25], [74, 1], [72, 1], [79, 1], [77, 2],
    [72, 0.75], [72, 0.25], [84, 1], [81, 1], [77, 1], [76, 1], [74, 2],
    [82, 0.75], [82, 0.25], [81, 1], [77, 1], [79, 1], [77, 2]
  ];
  let bdayToken = 0;
  function playBirthday() {
    const c = ensure();
    if (!c || muted) return Promise.resolve();
    const my = ++bdayToken;
    const beat = 0.46;
    let t = c.currentTime + 0.1;
    const start = t;
    BDAY.forEach(function (n) {
      const d = n[1] * beat;
      tone(midi(n[0]), t, d * 1.5, { type: 'triangle', vol: 0.26 });
      tone(midi(n[0]) * 2, t, d * 1.2, { type: 'sine', vol: 0.07 });
      t += d;
    });
    return wait((t - start) * 1000 + 300).then(function () { return my === bdayToken; });
  }
  function stopBirthday() { bdayToken++; }

  /* ---------- Berceuse (mode Nuit) ---------- */
  const LULL = [
    [64, 1], [64, 1], [67, 2], [64, 1], [64, 1], [67, 2],
    [64, 1], [67, 1], [72, 1.5], [71, 0.5], [69, 1], [69, 1], [67, 2],
    [62, 1], [64, 1], [65, 1.5], [62, 0.5], [64, 2], [60, 2]
  ];
  let lullOn = false;
  let lullTimer = null;
  function startLullaby() {
    if (lullOn || muted) return;
    const c = ensure();
    if (!c) return;
    lullOn = true;
    (function loop() {
      if (!lullOn) return;
      const start = c.currentTime + 0.1;
      let t = start;
      LULL.forEach(function (n) {
        const d = n[1] * 0.72;
        tone(midi(n[0]), t, d * 1.5, { type: 'sine', vol: 0.09, a: 0.09 });
        tone(midi(n[0]) * 2, t, d, { type: 'sine', vol: 0.025, a: 0.1 });
        t += d;
      });
      lullTimer = setTimeout(loop, (t - start) * 1000 + 900);
    })();
  }
  function stopLullaby() {
    lullOn = false;
    if (lullTimer) { clearTimeout(lullTimer); lullTimer = null; }
  }

  /* ==================== Synthèse vocale FR ==================== */
  let frVoice = null;
  function loadVoices() {
    if (!('speechSynthesis' in global)) return;
    const vs = global.speechSynthesis.getVoices();
    if (!vs || !vs.length) return;
    const fr = vs.filter(function (v) { return /^fr([-_]|$)/i.test(v.lang); });
    const pref = ['Amélie', 'Amelie', 'Audrey', 'Aurelie', 'Marie', 'Google français', 'Julie', 'Hortense', 'Thomas'];
    frVoice = null;
    for (let i = 0; i < pref.length && !frVoice; i++) {
      frVoice = fr.find(function (v) { return v.name.indexOf(pref[i]) >= 0; }) || null;
    }
    if (!frVoice) frVoice = fr[0] || null;
  }
  if ('speechSynthesis' in global) {
    loadVoices();
    global.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function cancelSpeech() {
    if ('speechSynthesis' in global) global.speechSynthesis.cancel();
  }

  function speak(text, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      if (!('speechSynthesis' in global) || muted || !text) { resolve(); return; }
      if (!frVoice) loadVoices();
      const u = new global.SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      if (frVoice) u.voice = frVoice;
      u.rate = opts.rate || 0.88;
      u.pitch = opts.pitch || 1.15;
      u.volume = night ? 0.6 : 1;
      let done = false;
      let to = null;
      function fin() {
        if (done) return;
        done = true;
        if (to) clearTimeout(to);
        resolve();
      }
      u.onend = fin;
      u.onerror = fin;
      to = setTimeout(fin, Math.max(2500, text.length * 120 + 1500));
      if (!opts.queue) global.speechSynthesis.cancel();
      global.speechSynthesis.speak(u);
    });
  }

  const WORDS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'];
  function countPiece(n) { return speak(WORDS[n] || String(n), { rate: 0.8, pitch: 1.25 }); }

  const CHEERS = [
    'Bravo ! Tu es un champion !', 'Super ! Quel beau puzzle !', 'Magnifique ! Tu es formidable !',
    'Hourra ! Tu as réussi !', 'Génial ! Tu es très fort !'
  ];
  function cheer() { return speak(CHEERS[Math.floor(Math.random() * CHEERS.length)]); }

  /* ---------- Lecture d'une histoire ---------- */
  let storyToken = 0;
  function playStory(story, onLine) {
    const my = ++storyToken;
    return (async function () {
      for (let i = 0; i < story.lines.length; i++) {
        if (my !== storyToken) return false;
        const L = story.lines[i];
        if (onLine) onLine(i, L);
        if (L.s) sfx(L.s);
        await speak(L.t, { queue: true });
        await wait(280);
      }
      return my === storyToken;
    })();
  }
  function stopStory() { storyToken++; cancelSpeech(); }

  /* ==================== Messages vocaux familiaux ==================== */
  const known = {};
  let curVoice = null;
  let recorder = null;
  let recStream = null;
  let recChunks = [];
  let recWho = null;
  let recTimer = null;

  function blobToDataURL(blob) {
    return new Promise(function (res, rej) {
      const fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = function () { rej(fr.error); };
      fr.readAsDataURL(blob);
    });
  }
  function pickMime() {
    if (!global.MediaRecorder || !global.MediaRecorder.isTypeSupported) return '';
    const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (let i = 0; i < list.length; i++) if (global.MediaRecorder.isTypeSupported(list[i])) return list[i];
    return '';
  }

  function preload() {
    return MMDB.all('voices').then(function (rows) {
      Object.keys(known).forEach(function (k) { delete known[k]; });
      rows.forEach(function (r) { known[r.id] = r.data; });
      return Object.keys(known);
    }).catch(function () { return []; });
  }
  function hasVoice(who) { return !!known[who]; }

  function stopVoice() {
    if (curVoice) {
      try { curVoice.a.pause(); } catch (e) { /* ignore */ }
      const r = curVoice.res;
      curVoice = null;
      r(false);
    }
  }
  function playData(data) {
    return new Promise(function (res) {
      if (muted || !data) { res(false); return; }
      stopVoice();
      const a = new global.Audio(data);
      a.volume = 1;
      curVoice = { a: a, res: res };
      a.onended = function () { curVoice = null; res(true); };
      a.onerror = function () { curVoice = null; res(false); };
      const p = a.play();
      if (p && p.catch) p.catch(function () { curVoice = null; res(false); });
    });
  }
  function playVoice(who) { return playData(known[who]); }
  function playFamilyVoice() {
    const keys = Object.keys(known);
    if (!keys.length) return Promise.resolve(false);
    return playData(known[keys[Math.floor(Math.random() * keys.length)]]);
  }
  function deleteVoice(who) {
    delete known[who];
    return MMDB.del('voices', who);
  }

  const MMAudio = {
    onRecordingEnd: null,
    isRecording: false,

    unlock: function () { ensure(); },
    setMuted: function (m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 0.85;
      if (muted) { cancelSpeech(); stopVoice(); stopLullaby(); }
    },
    isMuted: function () { return muted; },
    toggleMute: function () { MMAudio.setMuted(!muted); return muted; },
    setNight: function (on) {
      night = !!on;
      if (night) startLullaby(); else stopLullaby();
    },
    isNight: function () { return night; },

    sfx: sfx,
    pop: function () { sfx('pop'); },
    ding: function (i) { sfx('ding', i); },
    fanfare: function () { sfx('fanfare'); },
    balloonPop: function () { sfx('balloon'); },
    playBirthday: playBirthday,
    stopBirthday: stopBirthday,
    startLullaby: startLullaby,
    stopLullaby: stopLullaby,

    speak: speak,
    cancelSpeech: cancelSpeech,
    countPiece: countPiece,
    cheer: cheer,
    playStory: playStory,
    stopStory: stopStory,

    /* Célébration : fanfare, puis voix familiale ou félicitations vocales */
    celebrate: async function (item) {
      sfx('fanfare');
      await wait(1500);
      const ok = await playFamilyVoice();
      if (!ok) {
        if (item && item.speak) await speak(item.speak);
        else await cheer();
      }
    },

    preload: preload,
    hasVoice: hasVoice,
    playVoice: playVoice,
    playFamilyVoice: playFamilyVoice,
    deleteVoice: deleteVoice,
    stopVoice: stopVoice,

    startRecording: async function (who) {
      if (MMAudio.isRecording) return false;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !global.MediaRecorder) return false;
      try {
        stopVoice();
        cancelSpeech();
        recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mime = pickMime();
        recorder = mime ? new global.MediaRecorder(recStream, { mimeType: mime }) : new global.MediaRecorder(recStream);
        recChunks = [];
        recWho = who;
        recorder.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
        recorder.start();
        MMAudio.isRecording = true;
        recTimer = setTimeout(function () {
          MMAudio.stopRecording().then(function (ok) {
            if (typeof MMAudio.onRecordingEnd === 'function') MMAudio.onRecordingEnd(who, ok);
          });
        }, 20000);
        return true;
      } catch (e) {
        MMAudio.isRecording = false;
        if (recStream) recStream.getTracks().forEach(function (t) { t.stop(); });
        return false;
      }
    },

    stopRecording: function () {
      return new Promise(function (resolve) {
        if (!recorder || !MMAudio.isRecording) { resolve(false); return; }
        if (recTimer) { clearTimeout(recTimer); recTimer = null; }
        const rec = recorder;
        const who = recWho;
        rec.onstop = async function () {
          try {
            const type = rec.mimeType || 'audio/webm';
            const blob = new Blob(recChunks, { type: type });
            if (recStream) recStream.getTracks().forEach(function (t) { t.stop(); });
            const data = await blobToDataURL(blob);
            await MMDB.put('voices', { id: who, mime: type, data: data, ts: Date.now() });
            known[who] = data;
            resolve(true);
          } catch (e) {
            resolve(false);
          } finally {
            recorder = null; recStream = null; recChunks = []; MMAudio.isRecording = false;
          }
        };
        try { rec.stop(); } catch (e) { MMAudio.isRecording = false; resolve(false); }
      });
    }
  };

  global.MMAudio = MMAudio;
})(window);
