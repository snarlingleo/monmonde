/* ==========================================================
   Mon Monde Puzzle - saisons.js
   Catégorie « Saisons et fêtes » : Noël, Pâques, Halloween, Plage.
   - 4 illustrations canvas 800x800
   - puzzle de saison automatique (selon la date) mis en premier + badge
   - mélodies de fête synthétisées (Web Audio)
   - histoires et formules Alexa
   - carte d'accueil dont l'icône suit la saison
   À charger après illustrations.js, stories.js, audio.js, alphabet.js,
   ferme.js et avant app.js.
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
  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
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
  function rr(ctx, x, y, w, h, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    paint(ctx, fill, stroke, lw);
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    paint(ctx, fill, stroke, lw);
  }
  function star(ctx, x, y, R, fill, stroke, lw) {
    const r = R * 0.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const d = i % 2 ? r : R;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    paint(ctx, fill, stroke, lw);
  }
  function sh(ctx, blur, oy, col) {
    ctx.shadowColor = col || 'rgba(40,20,70,.28)';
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
  function cheek(ctx, x, y, rx) { el(ctx, x, y, rx, rx * 0.62, 'rgba(255,110,160,.55)', null, 0, 0); }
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

  /* ==========================================================
     1. NOËL
     ========================================================== */
  function gift(ctx, x, y, w, h, col, rib) {
    sh(ctx, 10, 6);
    rr(ctx, x, y, w, h, 8, col, '#fff', 3);
    nsh(ctx);
    ctx.fillStyle = rib;
    ctx.fillRect(x + w / 2 - 9, y, 18, h);
    ctx.fillRect(x, y + h / 2 - 9, w, 18);
    el(ctx, x + w / 2 - 18, y - 8, 20, 12, rib, '#fff', 2, -0.4);
    el(ctx, x + w / 2 + 18, y - 8, 20, 12, rib, '#fff', 2, 0.4);
    ci(ctx, x + w / 2, y - 3, 8, rib, '#fff', 2);
  }

  function drawNoel(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#17215e'], [0.55, '#3a4fa6'], [1, '#9cc0f2']]);
    ctx.fillRect(0, 0, S, S);
    const rnd = seeded(2512);
    for (let i = 0; i < 26; i++) sparkle(ctx, rnd() * S, rnd() * 380, 6 + rnd() * 9, 'rgba(255,248,200,.95)');
    // sol enneigé
    el(ctx, 400, 790, 560, 130, lin(ctx, 0, 660, 0, 800, [[0, '#ffffff'], [1, '#d8e6fb']]), null, 0, 0);
    el(ctx, 90, 760, 230, 80, '#f4f8ff', null, 0, 0);
    el(ctx, 720, 765, 220, 78, '#f4f8ff', null, 0, 0);
    // tronc
    rr(ctx, 365, 590, 70, 90, 8, '#8a5a3a', '#5f3b22', 3);
    // étages du sapin
    [[190, 360, 120], [290, 470, 160], [390, 600, 205]].forEach(function (t, i) {
      sh(ctx, 14, 8, 'rgba(0,10,40,.4)');
      poly(ctx, [[400, t[0]], [400 + t[2], t[1] + (i === 2 ? 0 : 0)], [400 - t[2], t[1]]].map(function (p, k) {
        return k === 0 ? p : [p[0], t[1] + 60 * (i === 2 ? 0 : 1) * 0 + (i === 2 ? 0 : 0)];
      }), lin(ctx, 0, t[0], 0, t[1], [[0, '#4cc26a'], [1, '#1f8a46']]), '#e9fff0', 4);
      nsh(ctx);
    });
    // guirlandes
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 8;
    [[300, 300, 500, 300, 70], [250, 410, 550, 410, 85], [215, 530, 585, 530, 95]].forEach(function (g) {
      ctx.beginPath(); ctx.moveTo(g[0], g[1]); ctx.quadraticCurveTo(400, g[1] + g[4], g[2], g[3]); ctx.stroke();
    });
    // boules
    [[330, 335, '#ff5d73'], [470, 335, '#4dabf7'], [400, 290, '#ffd84d'], [290, 450, '#ffd84d'],
      [510, 450, '#ff5d73'], [400, 470, '#b197fc'], [250, 565, '#4dabf7'], [550, 565, '#ffd84d'],
      [335, 575, '#ff5d73'], [465, 575, '#b197fc']].forEach(function (b) {
      sh(ctx, 8, 4);
      ci(ctx, b[0], b[1], 19, b[2], '#fff', 3);
      nsh(ctx);
      ci(ctx, b[0] - 6, b[1] - 6, 5, 'rgba(255,255,255,.8)');
    });
    // visage
    eye(ctx, 360, 395, 14);
    eye(ctx, 440, 395, 14);
    cheek(ctx, 328, 425, 18);
    cheek(ctx, 472, 425, 18);
    smile(ctx, 400, 415, 40, 5);
    // étoile
    sh(ctx, 24, 0, 'rgba(255,220,60,.95)');
    star(ctx, 400, 170, 52, lin(ctx, 360, 120, 440, 220, [[0, '#fff3a0'], [1, '#ffb703']]), '#fff', 5);
    nsh(ctx);
    // cadeaux
    gift(ctx, 160, 650, 120, 100, '#e0405a', '#ffd84d');
    gift(ctx, 295, 700, 90, 70, '#4dabf7', '#fff');
    gift(ctx, 515, 685, 115, 88, '#ffd84d', '#e0405a');
    gift(ctx, 645, 705, 85, 64, '#b197fc', '#ffd84d');
    // flocons
    for (let i = 0; i < 40; i++) ci(ctx, rnd() * S, rnd() * 640, 3 + rnd() * 4, 'rgba(255,255,255,.9)');
  }

  /* ==========================================================
     2. PÂQUES
     ========================================================== */
  function egg(ctx, x, y, s, c1, c2, kind) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    sh(ctx, 8, 5);
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 46, 0, 0, TAU);
    ctx.fillStyle = c1;
    ctx.fill();
    nsh(ctx);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 46, 0, 0, TAU);
    ctx.clip();
    ctx.fillStyle = c2;
    if (kind === 0) {
      ctx.fillRect(-40, -8, 80, 16);
    } else if (kind === 1) {
      for (let i = -3; i <= 3; i++) ci(ctx, i * 11, (i % 2) * 14, 5, c2);
    } else {
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      for (let i = -40; i <= 40; i += 10) ctx.lineTo(i, (Math.abs(i / 10) % 2) ? -12 : 4);
      ctx.lineTo(40, 20); ctx.lineTo(-40, 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 46, 0, 0, TAU);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    el(ctx, -12, -20, 6, 11, 'rgba(255,255,255,.65)', null, 0, 0.4);
    ctx.restore();
  }

  function flower(ctx, x, y, col) {
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      ci(ctx, x + Math.cos(a) * 12, y + Math.sin(a) * 12, 9, col);
    }
    ci(ctx, x, y, 7, '#ffd84d');
  }

  function drawPaques(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#ffe3f1'], [0.5, '#d6f0ff'], [1, '#f1ffd8']]);
    ctx.fillRect(0, 0, S, S);
    sh(ctx, 30, 0, 'rgba(255,200,0,.6)');
    ci(ctx, 90, 100, 52, lin(ctx, 50, 60, 130, 150, [[0, '#fff3a0'], [1, '#ffc928']]));
    nsh(ctx);
    cloud(ctx, 520, 90, 1.1);
    cloud(ctx, 250, 170, 0.7);
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(220, 470, 450, 560);
    ctx.quadraticCurveTo(640, 620, 800, 520);
    ctx.lineTo(800, 800); ctx.lineTo(0, 800); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 480, 0, 800, [[0, '#a9e68f'], [1, '#4fb86a']]);
    ctx.fill();
    // oreilles
    sh(ctx, 14, 6);
    el(ctx, 335, 195, 40, 118, '#fff', '#eadff2', 4, -0.12);
    el(ctx, 465, 195, 40, 118, '#fff', '#eadff2', 4, 0.12);
    nsh(ctx);
    el(ctx, 337, 200, 20, 90, '#ffb6c8', null, 0, -0.12);
    el(ctx, 463, 200, 20, 90, '#ffb6c8', null, 0, 0.12);
    // corps
    sh(ctx, 16, 8);
    el(ctx, 300, 748, 62, 28, '#fff', '#eadff2', 4, 0);
    el(ctx, 500, 748, 62, 28, '#fff', '#eadff2', 4, 0);
    el(ctx, 400, 645, 145, 118, lin(ctx, 0, 530, 0, 765, [[0, '#ffffff'], [1, '#efe8f7']]), '#eadff2', 4, 0);
    nsh(ctx);
    el(ctx, 400, 675, 88, 75, '#fff4f8', null, 0, 0);
    // tête
    sh(ctx, 16, 8);
    ci(ctx, 400, 405, 122, lin(ctx, 0, 285, 0, 525, [[0, '#ffffff'], [1, '#f1eaf8']]), '#eadff2', 4);
    nsh(ctx);
    eye(ctx, 358, 385, 16);
    eye(ctx, 442, 385, 16);
    cheek(ctx, 322, 430, 22);
    cheek(ctx, 478, 430, 22);
    poly(ctx, [[388, 418], [412, 418], [400, 434]], '#ff7aa2', '#ff7aa2', 3);
    ctx.strokeStyle = '#3b2a3f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(400, 434); ctx.lineTo(400, 446);
    ctx.moveTo(400, 446); ctx.quadraticCurveTo(382, 462, 365, 448);
    ctx.moveTo(400, 446); ctx.quadraticCurveTo(418, 462, 435, 448);
    ctx.stroke();
    rr(ctx, 388, 452, 11, 20, 4, '#fff', '#d9c9e6', 2);
    rr(ctx, 401, 452, 11, 20, 4, '#fff', '#d9c9e6', 2);
    // nœud papillon
    poly(ctx, [[400, 535], [352, 512], [352, 558]], '#ff6fb9', '#fff', 3);
    poly(ctx, [[400, 535], [448, 512], [448, 558]], '#ff6fb9', '#fff', 3);
    ci(ctx, 400, 535, 12, '#ffd84d', '#fff', 3);
    // œufs
    egg(ctx, 165, 705, 1.05, '#ff9fd6', '#fff', 0);
    egg(ctx, 255, 758, 0.85, '#7fd8ff', '#ffd84d', 1);
    egg(ctx, 650, 710, 1.05, '#ffd84d', '#ff6fb9', 2);
    egg(ctx, 570, 765, 0.8, '#b197fc', '#fff', 1);
    egg(ctx, 725, 775, 0.7, '#7fe08a', '#fff', 0);
    // fleurs
    flower(ctx, 70, 600, '#ff8fd0');
    flower(ctx, 735, 595, '#fff');
    flower(ctx, 120, 780, '#ffd84d');
    flower(ctx, 420, 790, '#ff8fd0');
    sparkle(ctx, 640, 230, 14, '#fff');
    sparkle(ctx, 160, 300, 10, '#fff');
  }

  /* ==========================================================
     3. HALLOWEEN (version gentille)
     ========================================================== */
  function bat(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#1d1030';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.bezierCurveTo(-20, -40, -70, -30, -90, -5);
    ctx.quadraticCurveTo(-65, -10, -55, 10);
    ctx.quadraticCurveTo(-40, 0, -28, 18);
    ctx.quadraticCurveTo(-12, 5, 0, 22);
    ctx.quadraticCurveTo(12, 5, 28, 18);
    ctx.quadraticCurveTo(40, 0, 55, 10);
    ctx.quadraticCurveTo(65, -10, 90, -5);
    ctx.bezierCurveTo(70, -30, 20, -40, 0, -10);
    ctx.closePath();
    ctx.fill();
    poly(ctx, [[-12, -14], [-8, -34], [-1, -14]], '#1d1030');
    poly(ctx, [[12, -14], [8, -34], [1, -14]], '#1d1030');
    ci(ctx, -6, -6, 4, '#ffe27a');
    ci(ctx, 6, -6, 4, '#ffe27a');
    ctx.restore();
  }

  function candy(ctx, x, y, c1, c2) {
    sh(ctx, 8, 4, 'rgba(0,0,0,.4)');
    poly(ctx, [[x - 58, y - 22], [x - 30, y], [x - 58, y + 22]], c2, '#fff', 3);
    poly(ctx, [[x + 58, y - 22], [x + 30, y], [x + 58, y + 22]], c2, '#fff', 3);
    ci(ctx, x, y, 28, c1, '#fff', 3);
    nsh(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 16, 3.6, 5.4);
    ctx.stroke();
  }

  function drawHalloween(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#24104a'], [0.55, '#6f2c8a'], [1, '#ff9a3c']]);
    ctx.fillRect(0, 0, S, S);
    const rnd = seeded(1031);
    for (let i = 0; i < 24; i++) sparkle(ctx, rnd() * S, rnd() * 360, 5 + rnd() * 8, 'rgba(255,248,200,.9)');
    // lune
    sh(ctx, 40, 0, 'rgba(255,240,170,.8)');
    ci(ctx, 640, 150, 76, lin(ctx, 580, 90, 700, 220, [[0, '#fffbd0'], [1, '#ffe27a']]));
    nsh(ctx);
    ci(ctx, 618, 130, 14, 'rgba(210,190,110,.4)');
    ci(ctx, 668, 178, 18, 'rgba(210,190,110,.4)');
    bat(ctx, 520, 90, 0.55);
    bat(ctx, 140, 160, 0.7);
    bat(ctx, 330, 250, 0.45);
    // sol
    ctx.beginPath();
    ctx.moveTo(0, 690);
    ctx.quadraticCurveTo(200, 640, 420, 690);
    ctx.quadraticCurveTo(620, 735, 800, 670);
    ctx.lineTo(800, 800); ctx.lineTo(0, 800); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 640, 0, 800, [[0, '#3b1a5a'], [1, '#1d0d33']]);
    ctx.fill();
    // citrouille
    sh(ctx, 24, 12, 'rgba(0,0,0,.45)');
    el(ctx, 270, 540, 112, 128, lin(ctx, 0, 410, 0, 670, [[0, '#ffa63d'], [1, '#e8590c']]), '#c2410c', 4, 0);
    el(ctx, 530, 540, 112, 128, lin(ctx, 0, 410, 0, 670, [[0, '#ffa63d'], [1, '#e8590c']]), '#c2410c', 4, 0);
    el(ctx, 400, 535, 150, 138, lin(ctx, 0, 395, 0, 675, [[0, '#ffb347'], [1, '#f06d12']]), '#c2410c', 4, 0);
    nsh(ctx);
    ctx.strokeStyle = 'rgba(160,50,0,.35)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(400, 535, 78, 136, 0, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(330, 540, 105, 130, 0, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(470, 540, 105, 130, 0, 0, TAU); ctx.stroke();
    // tige
    rr(ctx, 380, 355, 42, 62, 10, '#5a8a3a', '#3f6a26', 3);
    ctx.strokeStyle = '#4fae3a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(422, 395);
    ctx.bezierCurveTo(470, 380, 490, 420, 470, 440);
    ctx.stroke();
    el(ctx, 500, 400, 36, 16, '#4fae3a', '#3f6a26', 3, -0.5);
    // visage
    sh(ctx, 16, 0, 'rgba(255,230,80,.9)');
    poly(ctx, [[330, 505], [378, 505], [354, 455]], '#ffe27a');
    poly(ctx, [[422, 505], [470, 505], [446, 455]], '#ffe27a');
    poly(ctx, [[400, 525], [418, 556], [382, 556]], '#ffe27a');
    ctx.beginPath();
    ctx.moveTo(318, 578);
    ctx.quadraticCurveTo(400, 685, 482, 578);
    ctx.quadraticCurveTo(400, 618, 318, 578);
    ctx.closePath();
    ctx.fillStyle = '#ffe27a';
    ctx.fill();
    nsh(ctx);
    ci(ctx, 354, 490, 6, '#3b2a3f');
    ci(ctx, 446, 490, 6, '#3b2a3f');
    cheek(ctx, 300, 560, 22);
    cheek(ctx, 500, 560, 22);
    // bonbons
    candy(ctx, 130, 735, '#ff6fb9', '#ffd84d');
    candy(ctx, 665, 740, '#4dabf7', '#ff6fb9');
    sparkle(ctx, 740, 320, 14, '#fff6b0');
    sparkle(ctx, 80, 380, 12, '#fff6b0');
  }

  /* ==========================================================
     4. PLAGE
     ========================================================== */
  function drawPlage(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#a9defa'], [0.45, '#e6f8ff'], [1, '#fff3c4']]);
    ctx.fillRect(0, 0, S, S);
    // soleil
    sh(ctx, 36, 0, 'rgba(255,200,0,.75)');
    ci(ctx, 640, 125, 78, lin(ctx, 580, 60, 710, 200, [[0, '#fff3a0'], [1, '#ffc928']]));
    nsh(ctx);
    ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      ctx.beginPath();
      ctx.moveTo(640 + Math.cos(a) * 94, 125 + Math.sin(a) * 94);
      ctx.lineTo(640 + Math.cos(a) * 120, 125 + Math.sin(a) * 120);
      ctx.stroke();
    }
    eye(ctx, 615, 115, 9);
    eye(ctx, 665, 115, 9);
    cheek(ctx, 596, 143, 13);
    cheek(ctx, 684, 143, 13);
    smile(ctx, 640, 143, 30, 5);
    cloud(ctx, 80, 110, 1);
    cloud(ctx, 360, 190, 0.65);
    // mer
    ctx.fillStyle = lin(ctx, 0, 340, 0, 560, [[0, '#6fc8ff'], [1, '#2f86e0']]);
    ctx.fillRect(0, 340, S, 230);
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 6;
    [[40, 400], [300, 440], [560, 395], [150, 500], [470, 510], [680, 470]].forEach(function (w) {
      ctx.beginPath();
      ctx.moveTo(w[0], w[1]);
      ctx.quadraticCurveTo(w[0] + 25, w[1] - 16, w[0] + 50, w[1]);
      ctx.quadraticCurveTo(w[0] + 75, w[1] + 16, w[0] + 100, w[1]);
      ctx.stroke();
    });
    // voilier
    poly(ctx, [[520, 395], [520, 300], [590, 395]], '#fff', '#dbe9ff', 3);
    poly(ctx, [[510, 395], [510, 330], [470, 395]], '#ff6b6b', '#fff', 3);
    ctx.beginPath();
    ctx.moveTo(450, 400); ctx.lineTo(610, 400); ctx.lineTo(585, 428); ctx.lineTo(475, 428); ctx.closePath();
    ctx.fillStyle = '#ffd84d'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    // sable
    ctx.beginPath();
    ctx.moveTo(0, 540);
    ctx.quadraticCurveTo(220, 500, 420, 545);
    ctx.quadraticCurveTo(620, 590, 800, 520);
    ctx.lineTo(800, 800); ctx.lineTo(0, 800); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 500, 0, 800, [[0, '#ffe9b0'], [1, '#f2c978']]);
    ctx.fill();
    // parasol
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(215, 440); ctx.lineTo(240, 740); ctx.stroke();
    sh(ctx, 14, 8, 'rgba(60,30,0,.3)');
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(215, 440);
      ctx.arc(215, 440, 150, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff5d73';
      ctx.fill();
      nsh(ctx);
    }
    ctx.beginPath();
    ctx.arc(215, 440, 150, Math.PI, TAU);
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
    ci(ctx, 215, 288, 9, '#ffd84d', '#fff', 2);
    // château de sable
    sh(ctx, 14, 8, 'rgba(90,50,0,.35)');
    rr(ctx, 440, 625, 270, 110, 12, lin(ctx, 0, 625, 0, 735, [[0, '#f0c27a'], [1, '#d9a45a']]), '#c58f43', 3);
    rr(ctx, 430, 555, 62, 90, 8, '#f0c27a', '#c58f43', 3);
    rr(ctx, 658, 555, 62, 90, 8, '#f0c27a', '#c58f43', 3);
    rr(ctx, 520, 535, 110, 110, 8, '#f6cd86', '#c58f43', 3);
    nsh(ctx);
    [[430, 535], [466, 535], [658, 535], [694, 535], [520, 515], [554, 515], [592, 515]].forEach(function (c) {
      rr(ctx, c[0], c[1], 26, 24, 4, '#f0c27a', '#c58f43', 3);
    });
    ctx.beginPath();
    ctx.moveTo(550, 735); ctx.lineTo(550, 690);
    ctx.arc(575, 690, 25, Math.PI, 0); ctx.lineTo(600, 735); ctx.closePath();
    ctx.fillStyle = '#8a5a3a'; ctx.fill();
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(575, 515); ctx.lineTo(575, 470); ctx.stroke();
    poly(ctx, [[575, 470], [620, 485], [575, 500]], '#ff5d73', '#fff', 2);
    // seau et pelle
    sh(ctx, 10, 6, 'rgba(60,30,0,.3)');
    poly(ctx, [[300, 690], [370, 690], [358, 765], [312, 765]], '#4dabf7', '#fff', 3);
    nsh(ctx);
    el(ctx, 335, 690, 35, 9, '#2f86e0', '#fff', 3, 0);
    ctx.strokeStyle = '#2f86e0'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(335, 690, 30, Math.PI, TAU); ctx.stroke();
    ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(385, 770); ctx.lineTo(420, 700); ctx.stroke();
    el(ctx, 428, 690, 18, 22, '#ffd84d', '#fff', 3, 0.4);
    // étoile de mer et coquillage
    star(ctx, 110, 745, 38, '#ff9f43', '#fff', 4);
    ci(ctx, 110, 745, 5, '#ffe9b0');
    el(ctx, 700, 775, 28, 20, '#ffb3d9', '#fff', 3, 0);
    sparkle(ctx, 330, 100, 12, '#fff');
  }

  /* ==========================================================
     SAISON EN COURS
     ========================================================== */
  function easterDate(y) {
    const a = y % 19;
    const b = Math.floor(y / 100);
    const c = y % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  }

  function currentSeason(now) {
    const d = now || new Date();
    const day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const m = day0.getMonth();
    const n = day0.getDate();
    if (m === 11 || (m === 0 && n <= 6)) return 'noel';
    if ((m === 9 && n >= 18) || (m === 10 && n <= 2)) return 'halloween';
    const easter = easterDate(day0.getFullYear());
    const from = new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 14);
    const to = new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 7);
    if (day0 >= from && day0 <= to) return 'paques';
    if ((m === 5 && n >= 21) || m === 6 || m === 7 || (m === 8 && n <= 5)) return 'plage';
    return null;
  }

  /* ==========================================================
     MÉLODIES DE FÊTE (Web Audio dédié)
     ========================================================== */
  let ac = null;
  let out = null;
  function ctxAudio() {
    if (!ac) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      out = ac.createGain();
      out.gain.value = 0.85;
      const comp = ac.createDynamicsCompressor();
      out.connect(comp);
      comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function nightVol() { return A.isNight && A.isNight() ? 0.55 : 1; }
  function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function tn(t, f, d, o) {
    o = o || {};
    const osc = ac.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    if (o.vib) {
      const lfo = ac.createOscillator();
      const lg = ac.createGain();
      lfo.frequency.value = o.vib;
      lg.gain.value = o.vd || 8;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + d + 0.05);
    }
    const g = ac.createGain();
    const v = (o.vol || 0.2) * nightVol();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + (o.a || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + d + 0.05);
  }
  function nz(t, d, f0, f1, vol) {
    const len = Math.max(1, Math.floor(ac.sampleRate * d));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + d);
    f.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * nightVol(), t + d * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t);
  }

  const JINGLES = {
    noel: function (t) {
      const beat = 0.22;
      const seq = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4]];
      let at = t;
      seq.forEach(function (n) {
        const d = n[1] * beat;
        tn(at, midi(n[0]), d * 1.6, { type: 'triangle', vol: 0.22 });
        tn(at, midi(n[0]) * 3, d * 1.2, { type: 'sine', vol: 0.06 });
        at += d;
      });
    },
    paques: function (t) {
      [84, 88, 91, 96, 91, 96, 100].forEach(function (m, i) {
        tn(t + i * 0.16, midi(m), 0.55, { type: 'triangle', vol: 0.2 });
        tn(t + i * 0.16, midi(m) * 2, 0.4, { type: 'sine', vol: 0.06 });
      });
      tn(t + 1.3, 1400, 0.12, { type: 'sine', to: 1900, vol: 0.12 });
      tn(t + 1.5, 1400, 0.12, { type: 'sine', to: 1900, vol: 0.12 });
    },
    halloween: function (t) {
      tn(t, 440, 1.3, { type: 'sine', to: 220, vib: 6, vd: 14, vol: 0.2, a: 0.15 });
      tn(t + 0.5, 330, 1.2, { type: 'sine', to: 165, vib: 5, vd: 12, vol: 0.16, a: 0.15 });
      [64, 63, 62, 60].forEach(function (m, i) {
        tn(t + 1.1 + i * 0.28, midi(m), 0.5, { type: 'triangle', vol: 0.16 });
      });
      tn(t + 2.3, 900, 0.5, { type: 'sine', to: 1500, vol: 0.1 });
    },
    plage: function (t) {
      nz(t, 1.4, 500, 1800, 0.3);
      nz(t + 1.5, 1.4, 500, 1800, 0.26);
      [[1300, 1900, 0.3], [1900, 1100, 0.45]].forEach(function (c, i) {
        tn(t + 0.4 + i * 0.28, c[0], 0.3, { type: 'sine', to: c[1], vol: 0.1 });
      });
      [72, 76, 79, 84].forEach(function (m, i) {
        tn(t + 2.8 + i * 0.12, midi(m), 0.6, { type: 'triangle', vol: 0.14 });
      });
    }
  };

  function playJingle(key) {
    try {
      if (A.isMuted && A.isMuted()) return;
      const c = ctxAudio();
      if (!c || !JINGLES[key]) return;
      JINGLES[key](c.currentTime + 0.03);
    } catch (e) { /* ignore */ }
  }

  /* ==========================================================
     CATALOGUE
     ========================================================== */
  const SEASONS = [
    {
      key: 'noel', name: 'Le sapin de Noël', emoji: '🎄', draw: drawNoel,
      speak: 'Bravo ! Joyeux Noël !',
      alexa: 'Alexa, raconte l\'histoire du sapin de Noël !',
      story: ['Dans la maison, le grand sapin de Noël brille de mille lumières.',
        'Les boules colorées dansent, et une belle étoile dorée se tient tout en haut.',
        'Sous le sapin, les cadeaux attendent. Joyeux Noël à toute la famille !']
    },
    {
      key: 'paques', name: 'Le lapin de Pâques', emoji: '🐰', draw: drawPaques,
      speak: 'Bravo ! Joyeuses Pâques !',
      alexa: 'Alexa, raconte l\'histoire du lapin de Pâques !',
      story: ['Au petit matin de printemps, le lapin de Pâques sort de son terrier.',
        'Il cache des œufs colorés dans le jardin, sous les fleurs et dans l\'herbe.',
        'Maintenant, c\'est à toi de les chercher. Joyeuses Pâques !']
    },
    {
      key: 'halloween', name: 'La gentille citrouille', emoji: '🎃', draw: drawHalloween,
      speak: 'Bravo ! Joyeux Halloween !',
      alexa: 'Alexa, raconte l\'histoire de la gentille citrouille !',
      story: ['Une nuit d\'automne, une grosse citrouille orange s\'est mise à sourire.',
        'Elle n\'est pas méchante du tout, elle éclaire la nuit avec sa lumière douce.',
        'Les petits chauves-souris viennent danser autour d\'elle. Joyeux Halloween !']
    },
    {
      key: 'plage', name: 'La plage en été', emoji: '🏖️', draw: drawPlage,
      speak: 'Bravo ! Quelle belle plage !',
      alexa: 'Alexa, raconte l\'histoire du château de sable !',
      story: ['C\'est l\'été ! Le soleil brille sur la plage et la mer est toute bleue.',
        'Avec son seau et sa pelle, on construit un grand château de sable.',
        'Plouf ! Une petite vague arrive pour dire bonjour. Bonnes vacances !']
    }
  ];

  const BY_KEY = {};
  SEASONS.forEach(function (s) {
    const id = 'saison-' + s.key;
    BY_KEY[s.key] = id;
    const item = { id: id, cat: 'saisons', name: s.name, season: s.key, speak: s.speak, emoji: s.emoji, draw: s.draw };
    EXTRA[id] = item;
    I.LIST.push(item);
    const lines = s.story.map(function (t, i) {
      return { t: t, s: i === 0 ? 'magic' : (i === 1 ? 'ding' : 'stars'), j: i === 0 ? s.key : '' };
    });
    ST.DATA[id] = { title: s.name, sticker: s.emoji, alexa: s.alexa, lines: lines };
  });

  // Liste dynamique : la saison en cours passe en premier
  Object.defineProperty(I.CATEGORIES, 'saisons', {
    enumerable: true,
    configurable: true,
    get: function () {
      const cur = currentSeason();
      const ids = SEASONS.map(function (s) { return BY_KEY[s.key]; });
      if (cur) {
        const first = BY_KEY[cur];
        return [first].concat(ids.filter(function (x) { return x !== first; }));
      }
      return ids;
    }
  });

  /* ---------- Branchement sur Illustrations ---------- */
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

  /* ---------- Mélodies à la célébration et à l'histoire ---------- */
  const origCelebrate = A.celebrate;
  A.celebrate = async function (item) {
    if (item && item.season) {
      playJingle(item.season);
      await new Promise(function (r) { setTimeout(r, 3300); });
    }
    return origCelebrate(item);
  };

  const origPlayStory = A.playStory;
  A.playStory = function (story, onLine) {
    return origPlayStory(story, function (i, L) {
      if (L && L.j) playJingle(L.j);
      if (onLine) onLine(i, L);
    });
  };

  A.playJingle = playJingle;
  A.currentSeason = currentSeason;

  /* ==========================================================
     CARTE D'ACCUEIL + BADGE « PUZZLE DU MOMENT »
     ========================================================== */
  (function css() {
    const st = document.createElement('style');
    st.textContent = [
      '.pick-item.season-now { outline: 5px solid var(--accent); outline-offset: 3px; }',
      '.season-badge { position: absolute; top: 6px; left: 8px; font-size: 30px; pointer-events: none;',
      '  filter: drop-shadow(0 2px 4px rgba(0,0,0,.35)); animation: pulse 1.6s ease-in-out infinite; }'
    ].join('\n');
    document.head.appendChild(st);
  })();

  function seasonEmoji() {
    const cur = currentSeason();
    return cur ? SEASONS.filter(function (s) { return s.key === cur; })[0].emoji : '🌈';
  }

  function refreshCard() {
    const b = document.querySelector('[data-cat="saisons"]');
    if (!b) return;
    const ico = b.querySelector('.cat-ico');
    if (ico) ico.textContent = seasonEmoji();
    b.classList.toggle('pulse', !!currentSeason());
  }

  function addCard() {
    const box = document.getElementById('categories');
    if (!box || box.querySelector('[data-cat="saisons"]')) return;
    const b = document.createElement('button');
    b.className = 'btn card cat-card';
    b.dataset.cat = 'saisons';
    b.setAttribute('aria-label', 'Saisons et fêtes');
    b.innerHTML = '<span class="cat-ico" aria-hidden="true">' + seasonEmoji() + '</span>';
    const ann = document.getElementById('cat-anniversaire');
    box.insertBefore(b, ann && ann.parentNode === box ? ann : null);
    refreshCard();
  }

  function watchGrid() {
    const grid = document.getElementById('pick-grid');
    if (!grid) return;
    new MutationObserver(function () {
      const cur = currentSeason();
      if (!cur) return;
      const name = SEASONS.filter(function (s) { return s.key === cur; })[0].name;
      Array.prototype.forEach.call(grid.querySelectorAll('.pick-item'), function (b) {
        if (b.getAttribute('aria-label') === name && !b.classList.contains('season-now')) {
          b.classList.add('season-now');
          const badge = document.createElement('span');
          badge.className = 'season-badge';
          badge.textContent = '✨';
          b.appendChild(badge);
        }
      });
    }).observe(grid, { childList: true });
  }

  addCard();
  document.addEventListener('DOMContentLoaded', function () {
    addCard();
    refreshCard();
    watchGrid();
  });
  setInterval(refreshCard, 3600000);
})(window);
