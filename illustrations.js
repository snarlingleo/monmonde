/* ==========================================================
   Mon Monde Puzzle - illustrations.js
   Génération canvas 800x800 : 3 catégories, 13 illustrations
   API globale : window.Illustrations
   ========================================================== */
(function (global) {
  'use strict';

  const S = 800;
  const TAU = Math.PI * 2;

  /* ---------- Utilitaires ---------- */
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
  function rad(ctx, x, y, r, c1, c2) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.08, x, y, r);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    return g;
  }
  function sh(ctx, blur, oy, col) {
    ctx.shadowColor = col || 'rgba(60,30,80,.28)';
    ctx.shadowBlur = blur == null ? 16 : blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = oy == null ? 8 : oy;
  }
  function nsh(ctx) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  function paint(ctx, fill, stroke, lw) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function ellipse(ctx, x, y, rx, ry, fill, stroke, lw, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    paint(ctx, fill, stroke, lw);
  }
  function circle(ctx, x, y, r, fill, stroke, lw) { ellipse(ctx, x, y, r, r, fill, stroke, lw); }
  function rrect(ctx, x, y, w, h, r, fill, stroke, lw) {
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
      const rr = i % 2 ? r : R;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    paint(ctx, fill, stroke, lw);
  }
  function sparkle(ctx, x, y, s, col) {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fillStyle = col || '#fff';
    ctx.fill();
  }
  function eye(ctx, x, y, r) {
    circle(ctx, x, y, r, '#3b2a3f');
    circle(ctx, x + r * 0.3, y - r * 0.35, r * 0.36, '#fff');
    circle(ctx, x - r * 0.3, y + r * 0.3, r * 0.16, '#fff');
  }
  function cheek(ctx, x, y, rx) { ellipse(ctx, x, y, rx, rx * 0.62, 'rgba(255,110,160,.55)'); }
  function smile(ctx, x, y, w, lw) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y + w * 0.6, x + w / 2, y);
    ctx.lineWidth = lw || 6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3b2a3f';
    ctx.stroke();
  }
  function cloud(ctx, x, y, s, a) {
    ctx.save();
    ctx.globalAlpha = a == null ? 0.95 : a;
    sh(ctx, 12, 4, 'rgba(80,80,160,.18)');
    [[0, 0, 48], [52, -24, 58], [112, 0, 46], [58, 10, 52]].forEach(function (c) {
      circle(ctx, x + c[0] * s, y + c[1] * s, c[2] * s, '#fff');
    });
    ctx.restore();
  }
  function arcPts(cx, cy, r, a0, a1, n) {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
      p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return p;
  }
  function ground(ctx, top, c1, c2) {
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.quadraticCurveTo(200, top - 50, 400, top - 10);
    ctx.quadraticCurveTo(600, top + 30, 800, top - 30);
    ctx.lineTo(800, 800); ctx.lineTo(0, 800); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, top - 50, 0, 800, [[0, c1], [1, c2]]);
    ctx.fill();
  }

  /* ==========================================================
     AVENTURES
     ========================================================== */
  function drawLicorne(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#ffd1ee'], [0.55, '#d6e9ff'], [1, '#fff4c8']]);
    ctx.fillRect(0, 0, S, S);
    const rnd = seeded(7);
    for (let i = 0; i < 16; i++) sparkle(ctx, rnd() * S, rnd() * 430, 8 + rnd() * 10, 'rgba(255,255,255,.95)');
    const cols = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'];
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 0.92;
    cols.forEach(function (c, i) {
      ctx.beginPath();
      ctx.arc(400, 620, 380 - i * 30, Math.PI, 0);
      ctx.lineWidth = 31;
      ctx.strokeStyle = c;
      ctx.stroke();
    });
    ctx.restore();
    cloud(ctx, 40, 620, 1.1);
    cloud(ctx, 630, 620, 1.1);
    ground(ctx, 690, '#9be28f', '#4fb86a');
    for (let i = 0; i < 14; i++) {
      const fx = 30 + rnd() * 740, fy = 720 + rnd() * 60;
      circle(ctx, fx, fy, 7, ['#ff8fd0', '#fff', '#ffd84d'][i % 3]);
    }
    // queue
    sh(ctx, 14, 8);
    [['#ff8fd0', 205, 520, 44], ['#ffd84d', 172, 568, 40], ['#7fd8ff', 190, 616, 38], ['#b197fc', 222, 655, 32]].forEach(function (t) {
      circle(ctx, t[1], t[2], t[3], t[0]);
    });
    // pattes
    [250, 312, 430, 492].forEach(function (x, i) {
      rrect(ctx, x, 600, 46, 112, 22, i % 2 ? '#fff' : '#f1ebff');
      rrect(ctx, x, 686, 46, 28, 12, '#ffb3d9');
    });
    ellipse(ctx, 380, 545, 178, 108, rad(ctx, 380, 545, 180, '#ffffff', '#e8defa'));
    ellipse(ctx, 505, 450, 62, 122, '#fff', null, 0, 0.55);
    circle(ctx, 555, 350, 92, rad(ctx, 555, 350, 95, '#ffffff', '#efe6ff'));
    ellipse(ctx, 622, 388, 52, 42, '#fff1f8');
    nsh(ctx);
    // corne
    poly(ctx, [[530, 292], [584, 280], [592, 150]], lin(ctx, 530, 280, 592, 150, [[0, '#ffe27a'], [1, '#ffb703']]), '#fff', 4);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(540, 255); ctx.lineTo(578, 240); ctx.moveTo(550, 215); ctx.lineTo(582, 205); ctx.stroke();
    poly(ctx, [[500, 292], [530, 280], [498, 226]], '#ffd9ee', '#fff', 3);
    // crinière
    [['#ff8fd0', 492, 300, 38], ['#ffd84d', 462, 352, 38], ['#7fd8ff', 438, 410, 38], ['#b197fc', 420, 468, 36]].forEach(function (m) {
      circle(ctx, m[1], m[2], m[3], m[0]);
    });
    eye(ctx, 580, 345, 15);
    cheek(ctx, 560, 392, 20);
    circle(ctx, 640, 380, 5, '#e9a2c4');
    smile(ctx, 622, 412, 30, 5);
    sparkle(ctx, 640, 200, 22, '#fff');
    sparkle(ctx, 470, 180, 16, '#fff6b0');
  }

  function drawChaton(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, S, S, [[0, '#fff1d6'], [1, '#ffd6e6']]);
    ctx.fillRect(0, 0, S, S);
    const rnd = seeded(11);
    for (let i = 0; i < 18; i++) circle(ctx, rnd() * S, rnd() * S, 6 + rnd() * 10, 'rgba(255,255,255,.55)');
    ellipse(ctx, 400, 720, 330, 60, 'rgba(255,170,120,.35)');
    sh(ctx, 20, 10);
    // queue
    ctx.beginPath();
    ctx.moveTo(250, 640);
    ctx.bezierCurveTo(110, 640, 90, 470, 190, 440);
    ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.strokeStyle = '#ff9f43'; ctx.stroke();
    // corps
    ellipse(ctx, 400, 560, 200, 160, rad(ctx, 400, 560, 210, '#ffb866', '#f08a2c'));
    ellipse(ctx, 400, 590, 120, 110, '#fff2e2');
    // tête
    poly(ctx, [[262, 260], [300, 120], [380, 215]], '#ff9f43', '#fff', 4);
    poly(ctx, [[538, 260], [500, 120], [420, 215]], '#ff9f43', '#fff', 4);
    circle(ctx, 400, 330, 150, rad(ctx, 400, 330, 160, '#ffbe73', '#f08a2c'));
    nsh(ctx);
    poly(ctx, [[290, 230], [305, 160], [352, 214]], '#ffc7d6');
    poly(ctx, [[510, 230], [495, 160], [448, 214]], '#ffc7d6');
    // rayures
    ctx.strokeStyle = '#d8741a'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    [[400, 190, 400, 235], [360, 196, 368, 232], [440, 196, 432, 232]].forEach(function (l) {
      ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); ctx.stroke();
    });
    ellipse(ctx, 400, 372, 62, 46, '#fff2e2');
    eye(ctx, 345, 325, 22);
    eye(ctx, 455, 325, 22);
    cheek(ctx, 300, 372, 26);
    cheek(ctx, 500, 372, 26);
    poly(ctx, [[386, 356], [414, 356], [400, 374]], '#ff7aa2');
    ctx.strokeStyle = '#3b2a3f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(400, 374); ctx.lineTo(400, 388);
    ctx.moveTo(400, 388); ctx.quadraticCurveTo(384, 404, 368, 390);
    ctx.moveTo(400, 388); ctx.quadraticCurveTo(416, 404, 432, 390); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,50,60,.6)'; ctx.lineWidth = 3;
    [[-1, -8], [-1, 8], [1, -8], [1, 8]].forEach(function (d) {
      ctx.beginPath(); ctx.moveTo(400 + d[0] * 70, 380 + d[1] * 0.5);
      ctx.lineTo(400 + d[0] * 140, 372 + d[1] * 3); ctx.stroke();
    });
    // pattes avant
    sh(ctx, 10, 6);
    ellipse(ctx, 330, 690, 52, 34, '#fff2e2');
    ellipse(ctx, 470, 690, 52, 34, '#fff2e2');
    // pelote
    circle(ctx, 610, 650, 92, rad(ctx, 610, 650, 100, '#ff8f9c', '#e0405a'));
    nsh(ctx);
    ctx.save();
    ctx.beginPath(); ctx.arc(610, 650, 92, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.arc(610 + i * 30, 650, 78, -1.1, 1.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(610, 650 + i * 26, 90, 3.6, 5.8); ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(530, 690);
    ctx.bezierCurveTo(500, 760, 440, 740, 470, 700);
    ctx.lineWidth = 8; ctx.strokeStyle = '#e0405a'; ctx.stroke();
    sparkle(ctx, 120, 160, 18, '#fff'); sparkle(ctx, 690, 200, 22, '#fff');
  }

  function drawFusee(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#14123f'], [0.6, '#33237a'], [1, '#6b3fa0']]);
    ctx.fillRect(0, 0, S, S);
    const rnd = seeded(23);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * S, y = rnd() * S, r = 1.5 + rnd() * 3.5;
      circle(ctx, x, y, r, 'rgba(255,248,200,' + (0.5 + rnd() * 0.5) + ')');
    }
    for (let i = 0; i < 7; i++) sparkle(ctx, rnd() * S, rnd() * S, 10 + rnd() * 12, '#fff6b0');
    // planète à anneau
    sh(ctx, 20, 8, 'rgba(0,0,0,.4)');
    circle(ctx, 630, 190, 80, rad(ctx, 630, 190, 90, '#ffb4d8', '#d9558f'));
    nsh(ctx);
    ctx.save();
    ctx.translate(630, 190); ctx.rotate(-0.35);
    ctx.beginPath(); ctx.ellipse(0, 0, 135, 28, 0, Math.PI * 0.05, Math.PI * 0.95);
    ctx.lineWidth = 14; ctx.strokeStyle = '#ffe27a'; ctx.stroke();
    ctx.restore();
    // lune
    circle(ctx, 130, 640, 90, rad(ctx, 130, 640, 100, '#f3f0ff', '#b9b2e0'));
    circle(ctx, 105, 620, 16, 'rgba(140,130,190,.5)');
    circle(ctx, 160, 670, 22, 'rgba(140,130,190,.5)');
    circle(ctx, 150, 610, 10, 'rgba(140,130,190,.5)');
    // flamme
    ctx.save();
    sh(ctx, 40, 0, 'rgba(255,170,40,.9)');
    ctx.beginPath();
    ctx.moveTo(340, 560);
    ctx.bezierCurveTo(330, 680, 390, 720, 400, 780);
    ctx.bezierCurveTo(410, 720, 470, 680, 460, 560);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 560, 0, 780, [[0, '#ffd84d'], [0.6, '#ff8a2a'], [1, '#ff4d4d']]);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(368, 560); ctx.bezierCurveTo(364, 630, 392, 650, 400, 690);
    ctx.bezierCurveTo(408, 650, 436, 630, 432, 560); ctx.closePath();
    ctx.fillStyle = '#fff6b0'; ctx.fill();
    // ailerons
    sh(ctx, 14, 6, 'rgba(0,0,0,.35)');
    poly(ctx, [[312, 450], [205, 625], [312, 568]], '#ff5d73', '#fff', 4);
    poly(ctx, [[488, 450], [595, 625], [488, 568]], '#ff5d73', '#fff', 4);
    // corps
    const body = new Path2D();
    body.moveTo(400, 100);
    body.bezierCurveTo(525, 205, 530, 430, 492, 575);
    body.lineTo(308, 575);
    body.bezierCurveTo(270, 430, 275, 205, 400, 100);
    body.closePath();
    ctx.fillStyle = lin(ctx, 280, 0, 520, 0, [[0, '#e9eefc'], [0.45, '#ffffff'], [1, '#c3cdea']]);
    ctx.fill(body);
    nsh(ctx);
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = lin(ctx, 280, 0, 520, 0, [[0, '#ff5d73'], [0.45, '#ff8fa0'], [1, '#d63a56']]);
    ctx.fillRect(250, 80, 300, 150);
    ctx.fillStyle = '#ff5d73';
    ctx.fillRect(250, 520, 300, 60);
    ctx.restore();
    ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke(body);
    // hublot
    circle(ctx, 400, 340, 66, '#6a7bd8', '#ffd84d', 10);
    circle(ctx, 400, 340, 52, rad(ctx, 400, 340, 55, '#bfe6ff', '#4a90e2'));
    eye(ctx, 382, 336, 8); eye(ctx, 418, 336, 8);
    smile(ctx, 400, 356, 22, 4);
    sparkle(ctx, 380, 318, 8, '#fff');
    // bandes
    rrect(ctx, 330, 452, 140, 18, 9, '#ffd84d');
    circle(ctx, 360, 520, 12, '#ffd84d'); circle(ctx, 440, 520, 12, '#ffd84d');
  }

  function drawDiplodocus(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#bff0ff'], [0.65, '#e9fbd7'], [1, '#fff3b8']]);
    ctx.fillRect(0, 0, S, S);
    // soleil
    sh(ctx, 30, 0, 'rgba(255,200,0,.7)');
    circle(ctx, 110, 120, 62, rad(ctx, 110, 120, 70, '#fff3a0', '#ffc928'));
    nsh(ctx);
    ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      ctx.beginPath();
      ctx.moveTo(110 + Math.cos(a) * 80, 120 + Math.sin(a) * 80);
      ctx.lineTo(110 + Math.cos(a) * 102, 120 + Math.sin(a) * 102);
      ctx.stroke();
    }
    cloud(ctx, 420, 90, 1);
    cloud(ctx, 560, 210, 0.7);
    // collines
    ctx.beginPath(); ctx.moveTo(0, 600);
    ctx.quadraticCurveTo(150, 470, 320, 600); ctx.lineTo(320, 800); ctx.lineTo(0, 800); ctx.closePath();
    ctx.fillStyle = '#b6e8a0'; ctx.fill();
    ground(ctx, 690, '#8fdc7a', '#4bb35a');
    sh(ctx, 18, 10);
    // queue
    poly(ctx, [[230, 470], [60, 650], [88, 678], [250, 590]], '#58c26b');
    // cou
    ctx.beginPath();
    ctx.moveTo(520, 500);
    ctx.bezierCurveTo(640, 470, 640, 330, 620, 215);
    ctx.lineWidth = 112; ctx.lineCap = 'round'; ctx.strokeStyle = '#6fd07f'; ctx.stroke();
    // pattes
    [[245], [315], [455], [525]].forEach(function (p, i) {
      rrect(ctx, p[0], 590, 62, 120, 26, i % 2 ? '#58c26b' : '#6fd07f');
      ellipse(ctx, p[0] + 31, 712, 40, 16, '#4aa95b');
    });
    ellipse(ctx, 390, 520, 220, 140, rad(ctx, 390, 520, 230, '#8be39a', '#4fb866'));
    nsh(ctx);
    ellipse(ctx, 390, 590, 150, 60, 'rgba(255,248,200,.65)');
    // taches
    [[300, 470, 30], [400, 440, 36], [490, 490, 26], [350, 540, 22], [440, 560, 20]].forEach(function (t) {
      circle(ctx, t[0], t[1], t[2], 'rgba(40,130,70,.38)');
    });
    // tête
    sh(ctx, 14, 8);
    ellipse(ctx, 640, 200, 84, 66, rad(ctx, 640, 200, 90, '#8be39a', '#4fb866'));
    nsh(ctx);
    eye(ctx, 650, 178, 15);
    cheek(ctx, 618, 222, 18);
    circle(ctx, 704, 196, 4, '#2d7a45');
    smile(ctx, 672, 228, 34, 5);
    // plantes
    ctx.fillStyle = '#3aa356';
    [[690, 760], [730, 780], [60, 750]].forEach(function (p) {
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 14, 40, 0.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(p[0] + 20, p[1], 14, 40, -0.4, 0, TAU); ctx.fill();
    });
    [[130, 740], [600, 770]].forEach(function (p) {
      circle(ctx, p[0], p[1], 12, '#ff8fd0'); circle(ctx, p[0], p[1], 5, '#ffe27a');
    });
  }

  function drawChateau(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#a9defa'], [0.6, '#ffd6ee'], [1, '#fff1c4']]);
    ctx.fillRect(0, 0, S, S);
    cloud(ctx, 60, 120, 1); cloud(ctx, 560, 70, 0.9);
    const rnd = seeded(31);
    for (let i = 0; i < 10; i++) sparkle(ctx, rnd() * S, rnd() * 300, 8 + rnd() * 9, '#fff');
    ground(ctx, 650, '#9be28f', '#4fb86a');
    function tower(x, y, w, h, roofCol, flagCol) {
      sh(ctx, 14, 8);
      rrect(ctx, x, y, w, h, 8, lin(ctx, x, 0, x + w, 0, [[0, '#ffd1e6'], [1, '#f3a0c9']]), '#fff', 4);
      nsh(ctx);
      poly(ctx, [[x - 14, y + 6], [x + w / 2, y - w * 0.95], [x + w + 14, y + 6]], roofCol, '#fff', 4);
      ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x + w / 2, y - w * 0.95); ctx.lineTo(x + w / 2, y - w * 0.95 - 56); ctx.stroke();
      poly(ctx, [[x + w / 2, y - w * 0.95 - 56], [x + w / 2 + 44, y - w * 0.95 - 40], [x + w / 2, y - w * 0.95 - 24]], flagCol);
      rrect(ctx, x + w / 2 - 14, y + 50, 28, 46, 14, '#7fb8ff', '#fff', 4);
    }
    tower(130, 330, 120, 330, '#b197fc', '#ff5d73');
    tower(550, 330, 120, 330, '#b197fc', '#ffd84d');
    // mur central
    sh(ctx, 16, 8);
    rrect(ctx, 230, 420, 340, 240, 10, lin(ctx, 0, 420, 0, 660, [[0, '#ffe0ef'], [1, '#f6b0d2']]), '#fff', 4);
    // donjon
    rrect(ctx, 335, 250, 130, 190, 8, lin(ctx, 335, 0, 465, 0, [[0, '#ffd1e6'], [1, '#f3a0c9']]), '#fff', 4);
    nsh(ctx);
    poly(ctx, [[318, 256], [400, 110], [482, 256]], '#ff7ab8', '#fff', 4);
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(400, 110); ctx.lineTo(400, 52); ctx.stroke();
    poly(ctx, [[400, 52], [446, 68], [400, 84]], '#ffd84d');
    circle(ctx, 400, 330, 28, '#7fb8ff', '#fff', 5);
    sparkle(ctx, 394, 322, 8, '#fff');
    // créneaux
    for (let i = 0; i < 5; i++) rrect(ctx, 236 + i * 70, 400, 40, 30, 6, '#f6b0d2', '#fff', 3);
    // porte
    ctx.beginPath();
    ctx.moveTo(350, 660); ctx.lineTo(350, 560);
    ctx.arc(400, 560, 50, Math.PI, 0); ctx.lineTo(450, 660); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 510, 0, 660, [[0, '#b5763e'], [1, '#8a5a3a']]); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
    circle(ctx, 430, 598, 6, '#ffd84d');
    [[280, 520], [520, 520]].forEach(function (w) {
      rrect(ctx, w[0] - 20, w[1] - 26, 40, 56, 20, '#7fb8ff', '#fff', 4);
    });
    // chemin et fleurs
    poly(ctx, [[360, 660], [440, 660], [520, 800], [280, 800]], 'rgba(255,230,170,.9)');
    [[90, 720], [160, 760], [650, 740], [720, 710], [210, 700]].forEach(function (f, i) {
      circle(ctx, f[0], f[1], 13, ['#ff8fd0', '#fff', '#ffd84d'][i % 3]);
      circle(ctx, f[0], f[1], 5, '#ffb703');
    });
  }

  function drawBaleine(ctx) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, S, [[0, '#c9f0ff'], [0.3, '#7fd0f5'], [1, '#2a6fc0']]);
    ctx.fillRect(0, 0, S, S);
    // rayons de lumière
    ctx.save();
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#fff';
    [[120, 90], [320, 110], [560, 80]].forEach(function (r) {
      poly(ctx, [[r[0], 0], [r[0] + r[1], 0], [r[0] + r[1] + 160, 600], [r[0] + 40, 600]], '#fff');
    });
    ctx.restore();
    // sable
    ctx.beginPath(); ctx.moveTo(0, 720);
    ctx.quadraticCurveTo(200, 680, 420, 725); ctx.quadraticCurveTo(620, 760, 800, 700);
    ctx.lineTo(800, 800); ctx.lineTo(0, 800); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 680, 0, 800, [[0, '#ffe9b0'], [1, '#f2c978']]); ctx.fill();
    // algues
    ctx.lineCap = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#37c78a';
    [[80, 730], [120, 740], [700, 730], [740, 735]].forEach(function (a) {
      ctx.beginPath(); ctx.moveTo(a[0], a[1]);
      ctx.bezierCurveTo(a[0] - 30, a[1] - 40, a[0] + 30, a[1] - 80, a[0], a[1] - 130); ctx.stroke();
    });
    // jet d'eau
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 12;
    [[-50, -90], [0, -120], [50, -90]].forEach(function (d) {
      ctx.beginPath(); ctx.moveTo(470, 270);
      ctx.quadraticCurveTo(470 + d[0] * 0.3, 270 + d[1], 470 + d[0] * 1.4, 270 + d[1] * 0.2); ctx.stroke();
    });
    // queue
    sh(ctx, 18, 10, 'rgba(0,30,90,.35)');
    ctx.beginPath();
    ctx.moveTo(190, 460);
    ctx.bezierCurveTo(100, 450, 90, 360, 120, 300);
    ctx.lineWidth = 56; ctx.lineCap = 'round'; ctx.strokeStyle = '#3f8fe8'; ctx.stroke();
    ellipse(ctx, 70, 285, 62, 30, '#3f8fe8', null, 0, -0.55);
    ellipse(ctx, 150, 265, 62, 30, '#3f8fe8', null, 0, 0.55);
    // corps
    ellipse(ctx, 400, 470, 285, 175, lin(ctx, 0, 300, 0, 650, [[0, '#5aa8f5'], [1, '#2f78d6']]));
    nsh(ctx);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(400, 470, 285, 175, 0, 0, TAU); ctx.clip();
    ellipse(ctx, 430, 640, 280, 110, '#e8f6ff');
    ctx.restore();
    // nageoire
    poly(ctx, [[360, 520], [300, 640], [420, 590]], '#3f8fe8', '#fff', 3);
    // visage
    eye(ctx, 560, 430, 18);
    cheek(ctx, 600, 490, 24);
    smile(ctx, 590, 525, 60, 7);
    // bulles
    [[690, 360, 18], [725, 300, 12], [660, 250, 10], [230, 560, 14], [200, 620, 9]].forEach(function (b) {
      circle(ctx, b[0], b[1], b[2], 'rgba(255,255,255,.35)', 'rgba(255,255,255,.9)', 3);
    });
    // petit poisson
    ellipse(ctx, 690, 600, 36, 22, '#ffb03a');
    poly(ctx, [[720, 600], [756, 578], [756, 622]], '#ff8a2a');
    eye(ctx, 674, 594, 6);
    // coquillage
    ellipse(ctx, 620, 752, 30, 22, '#ffb3d9', '#fff', 3);
    sparkle(ctx, 300, 150, 14, 'rgba(255,255,255,.9)');
  }

  /* ==========================================================
     ALPHABET & CHIFFRES
     ========================================================== */
  function letterScene(ctx, glyph, fill, bgA, bgB, pic) {
    ctx.fillStyle = lin(ctx, 0, 0, S, S, [[0, bgA], [1, bgB]]);
    ctx.fillRect(0, 0, S, S);
    const rnd = seeded(glyph.charCodeAt(0) * 13);
    for (let i = 0; i < 28; i++) sparkle(ctx, rnd() * S, rnd() * S, 7 + rnd() * 12, 'rgba(255,255,255,.85)');
    circle(ctx, 585, 610, 185, 'rgba(255,255,255,.55)');
    ctx.save();
    ctx.font = '900 500px "Arial Rounded MT Bold","Trebuchet MS",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    sh(ctx, 26, 14, 'rgba(60,30,80,.3)');
    ctx.lineWidth = 48; ctx.strokeStyle = '#fff';
    ctx.strokeText(glyph, 260, 500);
    nsh(ctx);
    ctx.fillStyle = lin(ctx, 0, 130, 0, 500, [[0, fill[0]], [1, fill[1]]]);
    ctx.fillText(glyph, 260, 500);
    ctx.restore();
    pic(ctx);
  }

  function picAbeille(ctx) {
    ctx.save();
    ctx.translate(585, 620);
    sh(ctx, 14, 8);
    ellipse(ctx, -30, -85, 50, 84, 'rgba(255,255,255,.88)', '#bfe3ff', 4, -0.5);
    ellipse(ctx, 45, -90, 50, 84, 'rgba(255,255,255,.88)', '#bfe3ff', 4, 0.5);
    ellipse(ctx, 0, 0, 120, 88, rad(ctx, 0, 0, 125, '#ffe66d', '#ffb703'));
    nsh(ctx);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 0, 120, 88, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = '#4a3a2a';
    ctx.fillRect(-62, -100, 28, 200);
    ctx.fillRect(-12, -100, 28, 200);
    ctx.restore();
    poly(ctx, [[-116, -2], [-158, 12], [-116, 22]], '#4a3a2a');
    eye(ctx, 52, -14, 11); eye(ctx, 90, -14, 11);
    cheek(ctx, 40, 14, 14); cheek(ctx, 100, 14, 14);
    smile(ctx, 70, 14, 26, 5);
    ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    [[55, -80, 40, -125], [90, -80, 108, -122]].forEach(function (a) {
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[2], a[3]); ctx.stroke();
      circle(ctx, a[2], a[3], 7, '#4a3a2a');
    });
    ctx.restore();
  }

  function picLicorne(ctx) {
    ctx.save();
    ctx.translate(585, 625);
    sh(ctx, 14, 8);
    [['#ff8fd0', -92, -40], ['#ffd84d', -108, 14], ['#7fd8ff', -96, 66], ['#b197fc', -64, 104]].forEach(function (m) {
      circle(ctx, m[1], m[2], 36, m[0]);
    });
    circle(ctx, 0, 0, 108, rad(ctx, 0, 0, 112, '#ffffff', '#efe6ff'));
    ellipse(ctx, 52, 48, 62, 48, '#fff1f8');
    nsh(ctx);
    poly(ctx, [[-22, -88], [24, -92], [14, -190]], lin(ctx, 0, -190, 0, -90, [[0, '#ffb703'], [1, '#ffe27a']]), '#fff', 3);
    poly(ctx, [[-60, -70], [-30, -90], [-70, -128]], '#ffd9ee', '#fff', 3);
    eye(ctx, 26, -14, 12);
    cheek(ctx, 6, 36, 17);
    circle(ctx, 78, 38, 4, '#e9a2c4');
    smile(ctx, 54, 62, 26, 4);
    sparkle(ctx, 90, -120, 14, '#fff6b0');
    ctx.restore();
  }

  function picMaison(ctx) {
    ctx.save();
    ctx.translate(585, 625);
    sh(ctx, 14, 8);
    rrect(ctx, 68, -120, 32, 70, 4, '#c0674a');
    rrect(ctx, -115, -25, 230, 150, 14, lin(ctx, 0, -25, 0, 125, [[0, '#fff1c4'], [1, '#ffd98a']]), '#fff', 4);
    poly(ctx, [[-145, -20], [0, -140], [145, -20]], lin(ctx, 0, -140, 0, -20, [[0, '#ff7a7a'], [1, '#e04a5a']]), '#fff', 4);
    nsh(ctx);
    rrect(ctx, -30, 45, 60, 80, 28, '#9b5f3a');
    circle(ctx, 14, 88, 5, '#ffd84d');
    [[-82, 0], [38, 0]].forEach(function (w) {
      rrect(ctx, w[0], 5, 44, 44, 8, '#9fd8ff', '#fff', 4);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w[0] + 22, 5); ctx.lineTo(w[0] + 22, 49);
      ctx.moveTo(w[0], 27); ctx.lineTo(w[0] + 44, 27); ctx.stroke();
    });
    circle(ctx, 0, -70, 20, '#fff6d6', '#fff', 3);
    sparkle(ctx, 120, -100, 14, '#fff6b0');
    ctx.restore();
  }

  function picSoleil(ctx) {
    ctx.save();
    ctx.translate(585, 610);
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 118, Math.sin(a) * 118);
      ctx.lineTo(Math.cos(a) * 156, Math.sin(a) * 156);
      ctx.stroke();
    }
    sh(ctx, 20, 6, 'rgba(255,170,0,.6)');
    circle(ctx, 0, 0, 100, rad(ctx, 0, 0, 105, '#fff3a0', '#ffc928'));
    nsh(ctx);
    eye(ctx, -34, -14, 12); eye(ctx, 34, -14, 12);
    cheek(ctx, -58, 22, 16); cheek(ctx, 58, 22, 16);
    smile(ctx, 0, 24, 48, 6);
    ctx.restore();
  }

  function apple(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    sh(ctx, 10, 6);
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.bezierCurveTo(50, -75, 100, -20, 70, 40);
    ctx.bezierCurveTo(55, 78, 20, 86, 0, 72);
    ctx.bezierCurveTo(-20, 86, -55, 78, -70, 40);
    ctx.bezierCurveTo(-100, -20, -50, -75, 0, -40);
    ctx.closePath();
    ctx.fillStyle = rad(ctx, 0, 10, 90, '#ff7b7b', '#d62839');
    ctx.fill();
    nsh(ctx);
    ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(4, -62, 16, -74); ctx.stroke();
    ellipse(ctx, 34, -66, 28, 13, '#5fcf6b', null, 0, -0.5);
    ellipse(ctx, -34, -4, 12, 22, 'rgba(255,255,255,.55)', null, 0, 0.4);
    eye(ctx, -22, 22, 7); eye(ctx, 22, 22, 7);
    smile(ctx, 0, 38, 22, 4);
    ctx.restore();
  }
  function picPommes(ctx) {
    apple(ctx, 520, 665, 0.88);
    apple(ctx, 665, 665, 0.88);
    apple(ctx, 592, 535, 0.88);
  }

  function picEtoiles(ctx) {
    [[480, 565], [595, 535], [705, 570], [530, 695], [655, 695]].forEach(function (p) {
      sh(ctx, 10, 6);
      star(ctx, p[0], p[1], 58, rad(ctx, p[0], p[1], 62, '#fff3a0', '#ffc928'), '#fff', 6);
      nsh(ctx);
      eye(ctx, p[0] - 15, p[1] + 2, 6); eye(ctx, p[0] + 15, p[1] + 2, 6);
      smile(ctx, p[0], p[1] + 14, 18, 4);
    });
  }

  function drawA(ctx) { letterScene(ctx, 'A', ['#ff8fb8', '#e8457f'], '#ffe3f1', '#fff3c4', picAbeille); }
  function drawL(ctx) { letterScene(ctx, 'L', ['#b197fc', '#7b5cd6'], '#e6dcff', '#ffe3f4', picLicorne); }
  function drawM(ctx) { letterScene(ctx, 'M', ['#6fc8ff', '#2f86e0'], '#d9f1ff', '#e8ffe0', picMaison); }
  function draw1(ctx) { letterScene(ctx, '1', ['#ffc94d', '#ff8a2a'], '#fff1c4', '#ffdcec', picSoleil); }
  function draw3(ctx) { letterScene(ctx, '3', ['#7fe08a', '#2fa84f'], '#e1ffd6', '#fff1d0', picPommes); }
  function draw5(ctx) { letterScene(ctx, '5', ['#ff9a9a', '#e0405a'], '#e6e0ff', '#ffe3ef', picEtoiles); }

  /* ---------- Tracés (coordonnées normalisées 0..1) ---------- */
  const TRACES = {
    A: [[[0.5, 0.1], [0.2, 0.9]], [[0.5, 0.1], [0.8, 0.9]], [[0.31, 0.62], [0.69, 0.62]]],
    L: [[[0.3, 0.1], [0.3, 0.9], [0.76, 0.9]]],
    M: [[[0.18, 0.9], [0.18, 0.1], [0.5, 0.58], [0.82, 0.1], [0.82, 0.9]]],
    '1': [[[0.34, 0.26], [0.56, 0.1], [0.56, 0.9]], [[0.34, 0.9], [0.78, 0.9]]],
    '3': [arcPts(0.46, 0.3, 0.2, -150, 90, 14).concat(arcPts(0.46, 0.69, 0.22, -90, 150, 16))],
    '5': [[[0.7, 0.1], [0.32, 0.1], [0.28, 0.46]].concat(arcPts(0.47, 0.66, 0.24, -125, 150, 18))]
  };

  function resample(poly, step) {
    const out = [];
    let carry = 0;
    out.push({ x: poly[0][0], y: poly[0][1] });
    for (let i = 1; i < poly.length; i++) {
      let ax = poly[i - 1][0], ay = poly[i - 1][1];
      const bx = poly[i][0], by = poly[i][1];
      const seg = Math.hypot(bx - ax, by - ay);
      if (seg === 0) continue;
      let d = step - carry;
      while (d <= seg) {
        const t = d / seg;
        out.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t });
        d += step;
      }
      carry = seg - (d - step);
    }
    return out;
  }

  /* ==========================================================
     SPÉCIAL ANNIVERSAIRE
     ========================================================== */
  const CANDLES = [
    { x: 310, y: 225 }, { x: 355, y: 225 }, { x: 400, y: 225 }, { x: 445, y: 225 }, { x: 490, y: 225 }
  ];

  function drawCake(ctx, opts) {
    opts = opts || {};
    const lit = opts.lit || [true, true, true, true, true];
    ctx.fillStyle = lin(ctx, 0, 0, S, S, [[0, '#e8dcff'], [0.5, '#ffe0f1'], [1, '#fff0c9']]);
    ctx.fillRect(0, 0, S, S);
    const rnd = seeded(99);
    const cc = ['#ff6b9d', '#ffd84d', '#4dabf7', '#69db7c', '#b197fc'];
    for (let i = 0; i < 60; i++) {
      ctx.save();
      ctx.translate(rnd() * S, rnd() * S); ctx.rotate(rnd() * 3);
      ctx.fillStyle = cc[i % 5]; ctx.globalAlpha = 0.7;
      ctx.fillRect(-7, -3, 14, 6);
      ctx.restore();
    }
    // guirlande
    ctx.strokeStyle = '#c58b5a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 60); ctx.quadraticCurveTo(400, 170, 800, 60); ctx.stroke();
    for (let i = 1; i < 11; i++) {
      const t = i / 11;
      const x = (1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * 400 + t * t * 800;
      const y = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * 170 + t * t * 60;
      poly(ctx, [[x - 20, y], [x + 20, y], [x, y + 46]], cc[i % 5], '#fff', 3);
    }
    // ballons
    [[105, 360, '#ff6b9d'], [695, 350, '#4dabf7']].forEach(function (b) {
      sh(ctx, 12, 6);
      ellipse(ctx, b[0], b[1], 52, 66, rad(ctx, b[0], b[1], 70, '#ffffff', b[2]));
      nsh(ctx);
      ellipse(ctx, b[0], b[1], 52, 66, b[2]);
      ellipse(ctx, b[0] - 16, b[1] - 24, 10, 16, 'rgba(255,255,255,.7)', null, 0, 0.5);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b[0], b[1] + 66); ctx.quadraticCurveTo(b[0] + 14, b[1] + 130, b[0], b[1] + 200); ctx.stroke();
    });
    // assiette
    sh(ctx, 20, 10);
    ellipse(ctx, 400, 715, 320, 42, '#fff', '#f1d9ea', 4);
    // gâteau
    rrect(ctx, 150, 540, 500, 170, 44, lin(ctx, 0, 540, 0, 710, [[0, '#ff9fc9'], [1, '#ef5d9d']]));
    rrect(ctx, 205, 415, 390, 140, 40, lin(ctx, 0, 415, 0, 555, [[0, '#ffe58a'], [1, '#ffc542']]));
    rrect(ctx, 270, 300, 260, 125, 36, lin(ctx, 0, 300, 0, 425, [[0, '#9ddcff'], [1, '#4fa8f0']]));
    nsh(ctx);
    // glaçage
    function icing(x, y, w, n) {
      rrect(ctx, x, y, w, 34, 17, '#fff');
      const step = (w - 40) / (n - 1);
      for (let i = 0; i < n; i++) {
        const cx = x + 20 + i * step;
        rrect(ctx, cx - 11, y + 10, 22, 22 + (i % 2) * 22, 11, '#fff');
      }
    }
    icing(150, 540, 500, 9);
    icing(205, 415, 390, 7);
    icing(270, 300, 260, 5);
    // bonbons
    const sp = seeded(5);
    for (let i = 0; i < 28; i++) {
      const tier = i % 3;
      const x0 = [170, 225, 290][tier], w0 = [460, 350, 220][tier], y0 = [620, 500, 372][tier];
      const x = x0 + sp() * w0, y = y0 + sp() * 60;
      ctx.save(); ctx.translate(x, y); ctx.rotate(sp() * 3);
      rrect(ctx, -9, -3.5, 18, 7, 3.5, cc[i % 5]);
      ctx.restore();
    }
    // bougies
    const stripe = ['#ff6b9d', '#4dabf7', '#ffd84d', '#69db7c', '#b197fc'];
    CANDLES.forEach(function (c, i) {
      rrect(ctx, c.x - 9, 248, 18, 60, 6, stripe[i], '#fff', 2);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(c.x - 9, 266); ctx.lineTo(c.x + 9, 258);
      ctx.moveTo(c.x - 9, 288); ctx.lineTo(c.x + 9, 280); ctx.stroke();
      ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(c.x, 248); ctx.lineTo(c.x, 238); ctx.stroke();
      if (lit[i]) {
        ctx.save();
        sh(ctx, 26, 0, 'rgba(255,190,40,.95)');
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - 24);
        ctx.bezierCurveTo(c.x + 17, c.y - 4, c.x + 15, c.y + 14, c.x, c.y + 14);
        ctx.bezierCurveTo(c.x - 15, c.y + 14, c.x - 17, c.y - 4, c.x, c.y - 24);
        ctx.closePath();
        ctx.fillStyle = lin(ctx, 0, c.y - 24, 0, c.y + 14, [[0, '#fff3a0'], [0.6, '#ffb703'], [1, '#ff7a2a']]);
        ctx.fill();
        ctx.restore();
        ellipse(ctx, c.x, c.y + 4, 5, 8, '#fff');
      } else {
        ctx.strokeStyle = 'rgba(120,110,130,.45)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(c.x, 236);
        ctx.bezierCurveTo(c.x - 14, 214, c.x + 14, 200, c.x, 176); ctx.stroke();
      }
    });
    // petit visage sur l'étage du milieu
    eye(ctx, 355, 480, 10); eye(ctx, 445, 480, 10);
    cheek(ctx, 322, 500, 15); cheek(ctx, 478, 500, 15);
    smile(ctx, 400, 492, 36, 5);
  }

  /* ==========================================================
     CATALOGUE
     ========================================================== */
  const LIST = [
    { id: 'licorne', cat: 'aventures', name: 'La licorne arc-en-ciel', speak: 'La licorne magique !', emoji: '🦄', draw: drawLicorne },
    { id: 'chaton', cat: 'aventures', name: 'Le chaton et sa pelote', speak: 'Le gentil chaton !', emoji: '🐱', draw: drawChaton },
    { id: 'fusee', cat: 'aventures', name: 'La fusée', speak: 'La fusée dans l\'espace !', emoji: '🚀', draw: drawFusee },
    { id: 'diplodocus', cat: 'aventures', name: 'Le gentil diplodocus', speak: 'Le gentil diplodocus !', emoji: '🦕', draw: drawDiplodocus },
    { id: 'chateau', cat: 'aventures', name: 'Le château de princesse', speak: 'Le château de la princesse !', emoji: '🏰', draw: drawChateau },
    { id: 'baleine', cat: 'aventures', name: 'La baleine', speak: 'La baleine dans l\'océan !', emoji: '🐳', draw: drawBaleine },

    { id: 'lettre-a', cat: 'alphabet', name: 'Lettre A', glyph: 'A', trace: true, speak: 'Bravo ! C\'est la lettre A, comme Abeille !', emoji: '🐝', draw: drawA },
    { id: 'lettre-l', cat: 'alphabet', name: 'Lettre L', glyph: 'L', trace: true, speak: 'Bravo ! C\'est la lettre L, comme Licorne !', emoji: '🦄', draw: drawL },
    { id: 'lettre-m', cat: 'alphabet', name: 'Lettre M', glyph: 'M', trace: true, speak: 'Bravo ! C\'est la lettre M, comme Maison !', emoji: '🏠', draw: drawM },
    { id: 'chiffre-1', cat: 'alphabet', name: 'Chiffre 1', glyph: '1', trace: true, count: 1, speak: 'Bravo ! C\'est le chiffre un, comme un soleil !', emoji: '☀️', draw: draw1 },
    { id: 'chiffre-3', cat: 'alphabet', name: 'Chiffre 3', glyph: '3', trace: true, count: 3, speak: 'Bravo ! C\'est le chiffre trois, comme trois pommes !', emoji: '🍎', draw: draw3 },
    { id: 'chiffre-5', cat: 'alphabet', name: 'Chiffre 5', glyph: '5', trace: true, count: 5, speak: 'Bravo ! C\'est le chiffre cinq, comme cinq étoiles !', emoji: '⭐', draw: draw5 },

    { id: 'gateau', cat: 'anniversaire', name: 'Le gâteau d\'anniversaire', speak: 'Joyeux anniversaire !', emoji: '🎂', draw: function (ctx) { drawCake(ctx, { lit: [true, true, true, true, true] }); } }
  ];

  const BY_ID = {};
  LIST.forEach(function (it) { BY_ID[it.id] = it; });

  const CATEGORIES = {
    aventures: LIST.filter(function (i) { return i.cat === 'aventures'; }).map(function (i) { return i.id; }),
    alphabet: LIST.filter(function (i) { return i.cat === 'alphabet'; }).map(function (i) { return i.id; }),
    anniversaire: ['gateau']
  };

  function render(id, size) {
    const it = BY_ID[id];
    const px = size || S;
    const c = document.createElement('canvas');
    c.width = px; c.height = px;
    if (!it) return c;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.scale(px / S, px / S);
    it.draw(ctx);
    ctx.restore();
    return c;
  }

  function renderCake(canvas, lit) {
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(canvas.width / S, canvas.width / S);
    drawCake(ctx, { lit: lit });
    ctx.restore();
  }

  function getTrace(id, step) {
    const it = BY_ID[id];
    if (!it || !it.trace) return null;
    const key = it.glyph;
    return TRACES[key].map(function (stroke) { return resample(stroke, step || 0.07); });
  }

  global.Illustrations = {
    SIZE: S,
    LIST: LIST,
    CATEGORIES: CATEGORIES,
    CANDLES: CANDLES,
    get: function (id) { return BY_ID[id] || null; },
    render: render,
    renderCake: renderCake,
    getTrace: getTrace
  };
})(window);
