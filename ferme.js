/* ==========================================================
   Mon Monde Puzzle - ferme.js
   Catégorie « Animaux de la ferme » : 6 illustrations, cris synthétisés,
   histoires, formules Alexa et carte d'accueil.
   À charger après illustrations.js, stories.js, audio.js, alphabet.js
   et avant app.js.
   ========================================================== */
(function (global) {
  'use strict';

  const I = global.Illustrations;
  const ST = global.Stories;
  const A = global.MMAudio;
  if (!I || !ST || !A) return;

  const S = 800;
  const TAU = Math.PI * 2;
  const EXTRA = {};

  /* ==========================================================
     UTILITAIRES DE DESSIN
     ========================================================== */
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  function paint(ctx, fill, stroke, lw) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function el(ctx, x, y, rx, ry, fill, stroke, lw, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    paint(ctx, fill, stroke, lw);
  }
  function ci(ctx, x, y, r, fill, stroke, lw) { el(ctx, x, y, r, r, fill, stroke, lw, 0); }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    paint(ctx, fill, stroke, lw);
  }
  function sh(ctx, blur, oy, col) {
    ctx.shadowColor = col || 'rgba(60,30,80,.25)';
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = oy;
  }
  function nsh(ctx) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  function eye(ctx, x, y, r) {
    ci(ctx, x, y, r, '#3b2a3f');
    ci(ctx, x + r * 0.3, y - r * 0.35, r * 0.36, '#fff');
    ci(ctx, x - r * 0.3, y + r * 0.3, r * 0.16, '#fff');
  }
  function cheek(ctx, x, y, rx) { el(ctx, x, y, rx, rx * 0.62, 'rgba(255,110,160,.5)', null, 0, 0); }
  function smile(ctx, x, y, w, lw) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y + w * 0.6, x + w / 2, y);
    ctx.lineWidth = lw || 6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3b2a3f';
    ctx.stroke();
  }
  function sparkle(ctx, x, y, s, col) {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fillStyle = col;
    ctx.fill();
  }
  function cloud(ctx, x, y, s) {
    ctx.save();
    ctx.globalAlpha = 0.95;
    [[0, 0, 40], [44, -20, 50], [96, 0, 38], [50, 8, 44]].forEach(function (c) {
      ci(ctx, x + c[0] * s, y + c[1] * s, c[2] * s, '#fff');
    });
    ctx.restore();
  }

  /* Décor de prairie commun */
  function scene(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#bfe9ff'], [0.55, '#e6f8d8'], [1, '#fff3c4']]);
    ctx.fillRect(0, 0, S, S);
    sh(ctx, 30, 0, 'rgba(255,200,0,.6)');
    ci(ctx, 690, 110, 58, lin(ctx, 650, 60, 730, 160, [[0, '#fff3a0'], [1, '#ffc928']]));
    nsh(ctx);
    cloud(ctx, 70, 110, 1.1);
    cloud(ctx, 400, 70, 0.8);
    // colline lointaine
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(220, 400, 460, 500);
    ctx.quadraticCurveTo(650, 570, 800, 470);
    ctx.lineTo(800, 800); ctx.lineTo(0, 800); ctx.closePath();
    ctx.fillStyle = '#b9e8a0';
    ctx.fill();
    // barrière
    ctx.fillStyle = '#d9a066';
    for (let i = 0; i < 9; i++) {
      const x = 20 + i * 92;
      ctx.beginPath(); ctx.rect(x, 440, 20, 130); ctx.fill();
    }
    ctx.fillStyle = '#e8b57a';
    ctx.fillRect(0, 468, 800, 18);
    ctx.fillRect(0, 520, 800, 18);
    // sol
    ctx.beginPath();
    ctx.moveTo(0, 610);
    ctx.quadraticCurveTo(200, 570, 420, 610);
    ctx.quadraticCurveTo(620, 645, 800, 595);
    ctx.lineTo(800, 800); ctx.lineTo(0, 800); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 580, 0, 800, [[0, '#9be28f'], [1, '#4fb86a']]);
    ctx.fill();
    // fleurs
    [[60, 700, '#ff8fd0'], [130, 770, '#fff'], [700, 720, '#ffd84d'], [750, 775, '#ff8fd0'], [40, 640, '#fff'], [760, 650, '#fff']].forEach(function (f) {
      ci(ctx, f[0], f[1], 11, f[2]);
      ci(ctx, f[0], f[1], 4.5, '#ffb703');
    });
    sparkle(ctx, 560, 190, 14, '#fff');
    sparkle(ctx, 200, 230, 10, '#fff');
  }

  function groundShadow(ctx) {
    el(ctx, 400, 745, 250, 28, 'rgba(40,90,50,.28)', null, 0, 0);
  }

  /* ==========================================================
     LES 6 ANIMAUX
     ========================================================== */
  function drawVache(ctx) {
    scene(ctx);
    groundShadow(ctx);
    sh(ctx, 16, 8);
    el(ctx, 290, 705, 38, 70, '#fff', '#eadff2', 4, 0);
    el(ctx, 510, 705, 38, 70, '#fff', '#eadff2', 4, 0);
    el(ctx, 400, 620, 230, 150, lin(ctx, 0, 470, 0, 770, [[0, '#ffffff'], [1, '#efe8f7']]), '#eadff2', 4, 0);
    nsh(ctx);
    el(ctx, 290, 770, 40, 15, '#3b3340', null, 0, 0);
    el(ctx, 510, 770, 40, 15, '#3b3340', null, 0, 0);
    el(ctx, 295, 600, 52, 40, '#3b3340', null, 0, 0.3);
    el(ctx, 490, 660, 62, 42, '#3b3340', null, 0, -0.2);
    el(ctx, 535, 565, 36, 30, '#3b3340', null, 0, 0);
    // cornes
    poly(ctx, [[318, 240], [296, 165], [355, 228]], '#f5deb3', '#fff', 3);
    poly(ctx, [[482, 240], [504, 165], [445, 228]], '#f5deb3', '#fff', 3);
    // oreilles
    sh(ctx, 10, 5);
    el(ctx, 238, 305, 58, 28, '#fff', '#eadff2', 3, -0.35);
    el(ctx, 562, 305, 58, 28, '#fff', '#eadff2', 3, 0.35);
    nsh(ctx);
    el(ctx, 242, 305, 34, 15, '#ffb6c8', null, 0, -0.35);
    el(ctx, 558, 305, 34, 15, '#ffb6c8', null, 0, 0.35);
    // tête
    sh(ctx, 16, 8);
    el(ctx, 400, 350, 150, 135, lin(ctx, 0, 215, 0, 485, [[0, '#ffffff'], [1, '#f1eaf8']]), '#eadff2', 4, 0);
    nsh(ctx);
    el(ctx, 330, 285, 42, 32, '#3b3340', null, 0, 0.3);
    el(ctx, 400, 428, 95, 64, '#ffb6c8', '#ff9db8', 4, 0);
    el(ctx, 368, 428, 10, 15, '#d9788f', null, 0, 0);
    el(ctx, 432, 428, 10, 15, '#d9788f', null, 0, 0);
    eye(ctx, 345, 340, 17);
    eye(ctx, 455, 340, 17);
    cheek(ctx, 305, 395, 24);
    cheek(ctx, 495, 395, 24);
    smile(ctx, 400, 462, 44, 5);
    // collier et clochette
    ctx.beginPath();
    ctx.moveTo(300, 478);
    ctx.quadraticCurveTo(400, 530, 500, 478);
    ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.strokeStyle = '#e0405a'; ctx.stroke();
    sh(ctx, 8, 4);
    ci(ctx, 400, 520, 24, lin(ctx, 380, 496, 420, 544, [[0, '#fff3a0'], [1, '#ffb703']]), '#fff', 3);
    nsh(ctx);
    ci(ctx, 400, 530, 5, '#8a5a00');
  }

  function drawCochon(ctx) {
    scene(ctx);
    groundShadow(ctx);
    // queue en tire-bouchon
    ctx.beginPath();
    ctx.moveTo(612, 600);
    ctx.bezierCurveTo(680, 580, 690, 640, 650, 640);
    ctx.bezierCurveTo(620, 640, 640, 600, 668, 610);
    ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.strokeStyle = '#ff9db8'; ctx.stroke();
    sh(ctx, 16, 8);
    el(ctx, 300, 710, 40, 62, '#ff9db8', null, 0, 0);
    el(ctx, 500, 710, 40, 62, '#ff9db8', null, 0, 0);
    el(ctx, 400, 625, 222, 148, lin(ctx, 0, 480, 0, 770, [[0, '#ffc2d2'], [1, '#ff9db8']]), '#ffb0c4', 4, 0);
    nsh(ctx);
    el(ctx, 300, 765, 40, 14, '#c4607d', null, 0, 0);
    el(ctx, 500, 765, 40, 14, '#c4607d', null, 0, 0);
    // oreilles
    sh(ctx, 10, 5);
    poly(ctx, [[282, 280], [236, 170], [352, 232]], '#ff9db8', '#ffb0c4', 4);
    poly(ctx, [[518, 280], [564, 170], [448, 232]], '#ff9db8', '#ffb0c4', 4);
    nsh(ctx);
    poly(ctx, [[286, 252], [258, 200], [326, 236]], '#ffc2d2');
    poly(ctx, [[514, 252], [542, 200], [474, 236]], '#ffc2d2');
    // tête
    sh(ctx, 16, 8);
    el(ctx, 400, 370, 168, 142, lin(ctx, 0, 230, 0, 510, [[0, '#ffd0de'], [1, '#ffb0c4']]), '#ffb0c4', 4, 0);
    nsh(ctx);
    el(ctx, 400, 418, 84, 58, '#ff9db8', '#f283a4', 4, 0);
    el(ctx, 373, 418, 12, 19, '#c4607d', null, 0, 0);
    el(ctx, 427, 418, 12, 19, '#c4607d', null, 0, 0);
    eye(ctx, 335, 345, 18);
    eye(ctx, 465, 345, 18);
    cheek(ctx, 285, 405, 26);
    cheek(ctx, 515, 405, 26);
    smile(ctx, 400, 480, 56, 5);
  }

  function drawPoule(ctx) {
    scene(ctx);
    groundShadow(ctx);
    // plumes de la queue
    el(ctx, 585, 470, 40, 110, '#f6b26b', '#fff', 3, 0.55);
    el(ctx, 620, 520, 36, 100, '#e0405a', '#fff', 3, 0.85);
    el(ctx, 550, 440, 34, 96, '#ffd84d', '#fff', 3, 0.3);
    // pattes
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffa31a'; ctx.lineWidth = 14;
    [[355, 735], [450, 735]].forEach(function (p) {
      ctx.beginPath(); ctx.moveTo(p[0], p[1] - 40); ctx.lineTo(p[0], p[1]); ctx.stroke();
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(p[0] - 30, p[1] + 20); ctx.lineTo(p[0], p[1]); ctx.lineTo(p[0] + 30, p[1] + 20);
      ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] + 24);
      ctx.stroke();
      ctx.lineWidth = 14;
    });
    sh(ctx, 16, 8);
    el(ctx, 400, 590, 200, 170, lin(ctx, 0, 420, 0, 760, [[0, '#ffffff'], [1, '#eee8de']]), '#ece3d4', 4, 0);
    nsh(ctx);
    el(ctx, 330, 610, 80, 105, '#f6efe3', '#e3d8c4', 4, 0.3);
    // tête
    sh(ctx, 14, 6);
    ci(ctx, 430, 330, 112, lin(ctx, 0, 220, 0, 440, [[0, '#ffffff'], [1, '#f1ece2']]), '#ece3d4', 4);
    // crête
    ci(ctx, 395, 232, 28, '#e0405a', '#fff', 3);
    ci(ctx, 435, 214, 33, '#e0405a', '#fff', 3);
    ci(ctx, 477, 234, 27, '#e0405a', '#fff', 3);
    nsh(ctx);
    // bec et barbillon
    poly(ctx, [[488, 322], [572, 348], [488, 378]], lin(ctx, 488, 322, 572, 378, [[0, '#ffd84d'], [1, '#ff9f1c']]), '#fff', 3);
    el(ctx, 492, 405, 20, 32, '#e0405a', '#fff', 3, 0);
    eye(ctx, 452, 312, 16);
    cheek(ctx, 410, 365, 22);
    // œuf
    sh(ctx, 10, 6);
    el(ctx, 660, 725, 38, 50, '#ffe9c9', '#f3d3a4', 4, 0);
    nsh(ctx);
    el(ctx, 646, 706, 8, 14, 'rgba(255,255,255,.75)', null, 0, 0.3);
  }

  function drawMouton(ctx) {
    scene(ctx);
    groundShadow(ctx);
    sh(ctx, 14, 8);
    el(ctx, 320, 725, 22, 52, '#4a3f4f', null, 0, 0);
    el(ctx, 480, 725, 22, 52, '#4a3f4f', null, 0, 0);
    nsh(ctx);
    // laine du corps
    sh(ctx, 16, 8);
    [[240, 610, 85], [320, 690, 88], [420, 705, 88], [510, 670, 88], [565, 590, 84], [520, 510, 88], [400, 490, 90], [290, 515, 84], [400, 600, 112]].forEach(function (w) {
      ci(ctx, w[0], w[1], w[2], '#fffaf0', '#efe6d2', 3);
    });
    nsh(ctx);
    // oreilles
    el(ctx, 290, 385, 50, 24, '#e9b99a', '#d9a283', 3, 0.35);
    el(ctx, 510, 385, 50, 24, '#e9b99a', '#d9a283', 3, -0.35);
    // visage
    sh(ctx, 12, 6);
    el(ctx, 400, 385, 96, 112, lin(ctx, 0, 270, 0, 500, [[0, '#f7dcc6'], [1, '#e8b99a']]), '#d9a283', 4, 0);
    nsh(ctx);
    // toison du front
    [[345, 285, 52], [400, 270, 58], [455, 285, 52], [370, 300, 40], [430, 300, 40]].forEach(function (w) {
      ci(ctx, w[0], w[1], w[2], '#fffaf0', '#efe6d2', 3);
    });
    eye(ctx, 360, 385, 15);
    eye(ctx, 440, 385, 15);
    cheek(ctx, 328, 428, 20);
    cheek(ctx, 472, 428, 20);
    el(ctx, 400, 425, 24, 16, '#e58f9a', null, 0, 0);
    smile(ctx, 400, 447, 36, 5);
  }

  function drawCheval(ctx) {
    scene(ctx);
    groundShadow(ctx);
    // queue
    el(ctx, 170, 650, 32, 100, '#5a3418', '#7a4a28', 3, 0.35);
    sh(ctx, 16, 8);
    el(ctx, 310, 715, 34, 62, '#a9622e', null, 0, 0);
    el(ctx, 490, 715, 34, 62, '#a9622e', null, 0, 0);
    el(ctx, 400, 635, 230, 140, lin(ctx, 0, 495, 0, 775, [[0, '#c98a50'], [1, '#a9622e']]), '#b87438', 4, 0);
    nsh(ctx);
    el(ctx, 310, 772, 36, 14, '#3b3340', null, 0, 0);
    el(ctx, 490, 772, 36, 14, '#3b3340', null, 0, 0);
    // crinière derrière la tête
    el(ctx, 318, 320, 44, 150, '#5a3418', '#7a4a28', 3, 0.15);
    el(ctx, 482, 320, 44, 150, '#5a3418', '#7a4a28', 3, -0.15);
    // oreilles
    poly(ctx, [[330, 215], [316, 118], [382, 185]], '#c98a50', '#b87438', 3);
    poly(ctx, [[470, 215], [484, 118], [418, 185]], '#c98a50', '#b87438', 3);
    poly(ctx, [[335, 195], [326, 144], [366, 182]], '#ffc2a0');
    poly(ctx, [[465, 195], [474, 144], [434, 182]], '#ffc2a0');
    // tête
    sh(ctx, 16, 8);
    el(ctx, 400, 335, 108, 172, lin(ctx, 0, 165, 0, 505, [[0, '#d99a5e'], [1, '#bd7a40']]), '#b87438', 4, 0);
    nsh(ctx);
    el(ctx, 400, 300, 24, 105, '#fff6e8', null, 0, 0);
    el(ctx, 400, 195, 56, 34, '#5a3418', '#7a4a28', 3, 0);
    el(ctx, 400, 455, 82, 52, '#ecc9a4', '#d9ab84', 4, 0);
    el(ctx, 372, 458, 9, 14, '#7a4a28', null, 0, 0);
    el(ctx, 428, 458, 9, 14, '#7a4a28', null, 0, 0);
    eye(ctx, 340, 320, 17);
    eye(ctx, 460, 320, 17);
    cheek(ctx, 312, 385, 22);
    cheek(ctx, 488, 385, 22);
    smile(ctx, 400, 490, 38, 5);
  }

  function drawCanard(ctx) {
    scene(ctx);
    // mare
    el(ctx, 400, 700, 340, 74, lin(ctx, 0, 630, 0, 780, [[0, '#9fdcff'], [1, '#4fa8f0']]), '#d4efff', 4, 0);
    el(ctx, 160, 700, 60, 10, 'rgba(255,255,255,.55)', null, 0, 0);
    el(ctx, 650, 725, 50, 8, 'rgba(255,255,255,.55)', null, 0, 0);
    // corps
    sh(ctx, 16, 8);
    el(ctx, 400, 590, 212, 140, lin(ctx, 0, 450, 0, 730, [[0, '#fff08a'], [1, '#ffd23a']]), '#f5c518', 4, 0);
    // queue
    poly(ctx, [[590, 560], [680, 500], [640, 620]], '#ffd23a', '#f5c518', 4);
    nsh(ctx);
    el(ctx, 330, 600, 92, 62, '#ffc928', '#f0b400', 4, 0.25);
    // eau devant le corps
    el(ctx, 400, 700, 300, 46, 'rgba(120,200,250,.78)', null, 0, 0);
    // tête
    sh(ctx, 14, 6);
    ci(ctx, 400, 360, 126, lin(ctx, 0, 235, 0, 485, [[0, '#fff08a'], [1, '#ffd23a']]), '#f5c518', 4);
    nsh(ctx);
    el(ctx, 400, 235, 14, 34, '#ffd23a', '#f5c518', 3, 0);
    el(ctx, 372, 242, 12, 28, '#ffd23a', '#f5c518', 3, -0.4);
    el(ctx, 428, 242, 12, 28, '#ffd23a', '#f5c518', 3, 0.4);
    // bec
    sh(ctx, 8, 5);
    el(ctx, 400, 418, 88, 38, lin(ctx, 0, 380, 0, 456, [[0, '#ffb347'], [1, '#ff8a1c']]), '#fff', 3, 0);
    nsh(ctx);
    ctx.beginPath(); ctx.moveTo(325, 418); ctx.lineTo(475, 418);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(160,70,0,.5)'; ctx.stroke();
    el(ctx, 378, 406, 6, 5, 'rgba(160,70,0,.6)', null, 0, 0);
    el(ctx, 422, 406, 6, 5, 'rgba(160,70,0,.6)', null, 0, 0);
    eye(ctx, 345, 345, 17);
    eye(ctx, 455, 345, 17);
    cheek(ctx, 295, 400, 22);
    cheek(ctx, 505, 400, 22);
    // bulles
    [[650, 640, 12], [690, 600, 8], [110, 650, 10]].forEach(function (b) {
      ci(ctx, b[0], b[1], b[2], 'rgba(255,255,255,.4)', 'rgba(255,255,255,.9)', 3);
    });
  }

  /* ==========================================================
     CRIS D'ANIMAUX (Web Audio dédié)
     ========================================================== */
  let ac = null;
  let out = null;
  function ctxAudio() {
    if (!ac) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      out = ac.createGain();
      out.gain.value = 0.9;
      const comp = ac.createDynamicsCompressor();
      out.connect(comp);
      comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function voice(t, d, o) {
    const c = ac;
    const osc = c.createOscillator();
    osc.type = o.type || 'sawtooth';
    osc.frequency.setValueAtTime(o.f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1 || o.f0), t + d);
    if (o.vib) {
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = o.vib;
      lg.gain.value = o.vd || 10;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + d + 0.05);
    }
    const f = c.createBiquadFilter();
    f.type = o.ft || 'bandpass';
    f.frequency.value = o.ff || 900;
    f.Q.value = o.fq || 1.5;
    const g = c.createGain();
    const v = (o.vol || 0.25) * (A.isNight && A.isNight() ? 0.55 : 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + (o.a || 0.03));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(f);
    f.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + d + 0.06);
  }

  const CRIES = {
    vache: function (t) {
      voice(t, 0.4, { f0: 90, f1: 150, ff: 650, fq: 2, vol: 0.4, a: 0.06 });
      voice(t + 0.35, 1.0, { f0: 150, f1: 78, vib: 5, vd: 6, ff: 600, fq: 2, vol: 0.4, a: 0.05 });
    },
    cochon: function (t) {
      for (let i = 0; i < 3; i++) {
        voice(t + i * 0.3, 0.22, { f0: 230, f1: 140, vib: 32, vd: 30, ff: 900, fq: 2, vol: 0.32, a: 0.02 });
      }
    },
    poule: function (t) {
      for (let i = 0; i < 4; i++) {
        voice(t + i * 0.14, 0.09, { f0: 720 + i * 40, f1: 460, type: 'square', ff: 1800, fq: 1.2, vol: 0.14, a: 0.01 });
      }
      voice(t + 0.7, 0.45, { f0: 520, f1: 900, type: 'square', vib: 14, vd: 40, ff: 1700, fq: 1.2, vol: 0.12, a: 0.03 });
    },
    mouton: function (t) {
      voice(t, 1.0, { f0: 380, f1: 300, vib: 28, vd: 32, ff: 1200, fq: 3, vol: 0.28, a: 0.05 });
    },
    cheval: function (t) {
      voice(t, 0.35, { f0: 420, f1: 1000, ff: 1400, fq: 1.5, vol: 0.28, a: 0.03 });
      voice(t + 0.3, 1.0, { f0: 1000, f1: 340, vib: 14, vd: 40, ff: 1300, fq: 1.5, vol: 0.28, a: 0.02 });
    },
    canard: function (t) {
      for (let i = 0; i < 2; i++) {
        voice(t + i * 0.3, 0.22, { f0: 540, f1: 380, type: 'square', ff: 1400, fq: 4, vol: 0.2, a: 0.02 });
      }
    }
  };

  function playAnimal(name) {
    try {
      if (A.isMuted && A.isMuted()) return;
      const c = ctxAudio();
      if (!c || !CRIES[name]) return;
      CRIES[name](c.currentTime + 0.02);
    } catch (e) { /* ignore */ }
  }

  /* ==========================================================
     CATALOGUE : illustrations, histoires, formules Alexa
     ========================================================== */
  const ANIMALS = [
    {
      key: 'vache', name: 'La vache', cap: 'La vache', emoji: '🐮', cri: 'meuh', draw: drawVache,
      alexa: 'Alexa, raconte l\'histoire de la vache Marguerite !',
      story: ['Dans le grand pré vert, la vache Marguerite mange de l\'herbe tendre.',
        'Elle porte une jolie clochette qui fait ding dong.',
        'Chaque matin, elle donne du bon lait pour le petit déjeuner. Meuh !']
    },
    {
      key: 'cochon', name: 'Le cochon', cap: 'Le cochon', emoji: '🐷', cri: 'groin groin', draw: drawCochon,
      alexa: 'Alexa, raconte l\'histoire du petit cochon rose !',
      story: ['Le petit cochon rose adore jouer dans la boue de la ferme.',
        'Il court partout, et sa queue en tire-bouchon tourne et tourne.',
        'Après le bain, il est tout propre et tout content. Groin groin !']
    },
    {
      key: 'poule', name: 'La poule', cap: 'La poule', emoji: '🐔', cri: 'cot cot', draw: drawPoule,
      alexa: 'Alexa, raconte l\'histoire de la poule Cocotte !',
      story: ['La poule Cocotte se promène dans la cour de la ferme.',
        'Elle gratte la terre pour trouver des graines.',
        'Surprise ! Elle a pondu un bel œuf tout chaud. Cot cot cot !']
    },
    {
      key: 'mouton', name: 'Le mouton', cap: 'Le mouton', emoji: '🐑', cri: 'bêêê', draw: drawMouton,
      alexa: 'Alexa, raconte l\'histoire du mouton tout doux !',
      story: ['Le mouton a un gros manteau de laine, doux comme un nuage.',
        'Quand arrive l\'été, le fermier lui enlève sa laine pour qu\'il n\'ait pas chaud.',
        'Avec la laine, on tricote un pull bien chaud pour l\'hiver. Bêêê !']
    },
    {
      key: 'cheval', name: 'Le cheval', cap: 'Le cheval', emoji: '🐴', cri: 'hiii', draw: drawCheval,
      alexa: 'Alexa, raconte l\'histoire du cheval Tonnerre !',
      story: ['Le cheval Tonnerre galope dans le grand champ, la crinière au vent.',
        'Il adore les carottes et les câlins sur le nez.',
        'Le soir, il rentre à l\'écurie et s\'endort tout doucement. Hiii !']
    },
    {
      key: 'canard', name: 'Le canard', cap: 'Le canard', emoji: '🦆', cri: 'coin coin', draw: drawCanard,
      alexa: 'Alexa, raconte l\'histoire du canard Coin-Coin !',
      story: ['Le canard Coin-Coin nage sur la mare, plouf plouf plouf.',
        'Il fait de grands ronds dans l\'eau avec ses pattes palmées.',
        'Ses plumes sont si bien huilées que l\'eau glisse dessus. Coin coin !']
    }
  ];

  const ids = [];
  ANIMALS.forEach(function (an) {
    const id = 'ferme-' + an.key;
    ids.push(id);
    const item = {
      id: id, cat: 'ferme', name: an.name, animal: an.key,
      speak: 'Bravo ! ' + an.cap + ' fait ' + an.cri + ' !',
      emoji: an.emoji,
      draw: an.draw
    };
    EXTRA[id] = item;
    I.LIST.push(item);
    const lines = an.story.map(function (t, i) {
      const last = i === an.story.length - 1;
      return { t: t, s: last ? '' : (i === 0 ? 'magic' : 'ding'), a: (i === 0 || last) ? an.key : '' };
    });
    ST.DATA[id] = { title: an.name + ' de la ferme', sticker: an.emoji, alexa: an.alexa, lines: lines };
  });
  I.CATEGORIES.ferme = ids;

  /* ---------- Branchement sur l'API Illustrations ---------- */
  const origGet = I.get;
  const origRender = I.render;
  I.get = function (id) { return EXTRA[id] || origGet(id); };
  I.render = function (id, size) {
    const it = EXTRA[id];
    if (!it) return origRender(id, size);
    const px = size || S;
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    const cx = c.getContext('2d');
    cx.save();
    cx.scale(px / S, px / S);
    it.draw(cx);
    cx.restore();
    return c;
  };

  /* ---------- Cris pendant la célébration et les histoires ---------- */
  const origCelebrate = A.celebrate;
  A.celebrate = async function (item) {
    if (item && item.animal) {
      playAnimal(item.animal);
      await new Promise(function (r) { setTimeout(r, 1400); });
    }
    return origCelebrate(item);
  };

  const origPlayStory = A.playStory;
  A.playStory = function (story, onLine) {
    return origPlayStory(story, function (i, L) {
      if (L && L.a) playAnimal(L.a);
      if (onLine) onLine(i, L);
    });
  };

  A.playAnimal = playAnimal;

  /* ==========================================================
     CARTE « FERME » SUR L'ACCUEIL
     ========================================================== */
  function addCard() {
    const box = document.getElementById('categories');
    if (!box || box.querySelector('[data-cat="ferme"]')) return;
    const b = document.createElement('button');
    b.className = 'btn card cat-card';
    b.dataset.cat = 'ferme';
    b.setAttribute('aria-label', 'Animaux de la ferme');
    b.innerHTML = '<span class="cat-ico" aria-hidden="true">🐮</span>';
    const ann = document.getElementById('cat-anniversaire');
    box.insertBefore(b, ann && ann.parentNode === box ? ann : null);
  }
  addCard();
  document.addEventListener('DOMContentLoaded', addCard);
})(window);
