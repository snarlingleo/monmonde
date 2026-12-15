/* ==========================================================
   Mon Monde Puzzle - alphabet.js
   Ajoute 23 lettres (B..Z hors A, L, M) et 8 chiffres (0, 2, 4, 6, 7, 8, 9, 10)
   aux modules Illustrations et Stories, avec tracés « points à relier ».
   À charger après illustrations.js, stories.js, audio.js et avant app.js.
   ========================================================== */
(function (global) {
  'use strict';

  const I = global.Illustrations;
  const ST = global.Stories;
  if (!I || !ST) return;

  const S = 800;
  const TAU = Math.PI * 2;
  const EXTRA = {};

  /* ---------- Utilitaires de dessin ---------- */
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
  function shadow(ctx, blur, oy, col) {
    ctx.shadowColor = col;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = oy;
  }
  function noShadow(ctx) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  function emoji(ctx, ch, x, y, size) {
    ctx.save();
    ctx.font = Math.round(size) + 'px ' + EMOJI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    shadow(ctx, 14, 8, 'rgba(60,30,80,.28)');
    ctx.fillStyle = '#000';
    ctx.fillText(ch, x, y);
    ctx.restore();
  }

  const PALETTE = [
    ['#ff8fb8', '#e8457f', '#ffe3f1', '#fff3c4'],
    ['#b197fc', '#7b5cd6', '#e6dcff', '#ffe3f4'],
    ['#6fc8ff', '#2f86e0', '#d9f1ff', '#e8ffe0'],
    ['#ffc94d', '#ff8a2a', '#fff1c4', '#ffdcec'],
    ['#7fe08a', '#2fa84f', '#e1ffd6', '#fff1d0'],
    ['#ff9a9a', '#e0405a', '#e6e0ff', '#ffe3ef'],
    ['#5fe0c8', '#1fa88f', '#d6fff4', '#fff0d9'],
    ['#ffa86b', '#e5682a', '#ffeedd', '#e0f0ff']
  ];

  /* ---------- Disposition des objets à compter ---------- */
  function layout(n) {
    const cols = n <= 3 ? n : n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : n === 9 ? 3 : 5;
    const rows = Math.ceil(n / cols);
    const cell = Math.min(120, 340 / cols, 340 / rows);
    const pts = [];
    for (let r = 0; r < rows; r++) {
      const inRow = Math.min(cols, n - r * cols);
      for (let c = 0; c < inRow; c++) {
        pts.push([585 + (c - (inRow - 1) / 2) * cell, 610 + (r - (rows - 1) / 2) * cell]);
      }
    }
    return { pts: pts, size: cell * 0.85 };
  }

  function makeDraw(glyph, pal, pic) {
    return function (ctx) {
      const g = ctx.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, pal[2]);
      g.addColorStop(1, pal[3]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
      const rnd = seeded(glyph.charCodeAt(0) * 13 + glyph.length);
      for (let i = 0; i < 28; i++) sparkle(ctx, rnd() * S, rnd() * S, 7 + rnd() * 12, 'rgba(255,255,255,.85)');
      ctx.beginPath();
      ctx.arc(585, 610, 185, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.fill();

      const big = glyph.length > 1;
      const px = big ? 380 : 500;
      const cx = big ? 235 : 260;
      const base = big ? 470 : 500;
      ctx.save();
      ctx.font = '900 ' + px + 'px "Arial Rounded MT Bold","Trebuchet MS",Arial,sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.lineJoin = 'round';
      shadow(ctx, 26, 14, 'rgba(60,30,80,.3)');
      ctx.lineWidth = 48;
      ctx.strokeStyle = '#fff';
      ctx.strokeText(glyph, cx, base);
      noShadow(ctx);
      const fg = ctx.createLinearGradient(0, 130, 0, base);
      fg.addColorStop(0, pal[0]);
      fg.addColorStop(1, pal[1]);
      ctx.fillStyle = fg;
      ctx.fillText(glyph, cx, base);
      ctx.restore();
      pic(ctx);
    };
  }

  /* ---------- Tracés (coordonnées normalisées 0..1) ---------- */
  function arc(cx, cy, rx, ry, a0, a1, n) {
    n = n || 20;
    const p = [];
    for (let i = 0; i <= n; i++) {
      const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
      p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return p;
  }
  const TR = {
    B: [[[0.25, 0.1], [0.25, 0.9]],
      [[0.25, 0.1], [0.5, 0.1]].concat(arc(0.5, 0.3, 0.2, 0.2, -90, 90, 12)).concat([[0.25, 0.5]]),
      [[0.25, 0.5], [0.5, 0.5]].concat(arc(0.5, 0.7, 0.24, 0.2, -90, 90, 12)).concat([[0.25, 0.9]])],
    C: [arc(0.52, 0.5, 0.32, 0.4, -40, -320, 24)],
    D: [[[0.25, 0.1], [0.25, 0.9]],
      [[0.25, 0.1], [0.42, 0.1]].concat(arc(0.42, 0.5, 0.35, 0.4, -90, 90, 16)).concat([[0.25, 0.9]])],
    E: [[[0.7, 0.1], [0.28, 0.1], [0.28, 0.9], [0.7, 0.9]], [[0.28, 0.5], [0.62, 0.5]]],
    F: [[[0.7, 0.1], [0.28, 0.1], [0.28, 0.9]], [[0.28, 0.5], [0.6, 0.5]]],
    G: [arc(0.52, 0.5, 0.32, 0.4, -40, -330, 24).concat([[0.8, 0.52], [0.55, 0.52]])],
    H: [[[0.28, 0.1], [0.28, 0.9]], [[0.72, 0.1], [0.72, 0.9]], [[0.28, 0.5], [0.72, 0.5]]],
    I: [[[0.35, 0.1], [0.65, 0.1]], [[0.5, 0.1], [0.5, 0.9]], [[0.35, 0.9], [0.65, 0.9]]],
    J: [[[0.7, 0.1]].concat(arc(0.5, 0.65, 0.2, 0.25, 0, 160, 12))],
    K: [[[0.28, 0.1], [0.28, 0.9]], [[0.72, 0.1], [0.28, 0.55]], [[0.42, 0.43], [0.74, 0.9]]],
    N: [[[0.25, 0.9], [0.25, 0.1], [0.75, 0.9], [0.75, 0.1]]],
    O: [arc(0.5, 0.5, 0.3, 0.4, -90, 270, 32)],
    P: [[[0.28, 0.9], [0.28, 0.1], [0.5, 0.1]].concat(arc(0.5, 0.3, 0.2, 0.2, -90, 90, 12)).concat([[0.28, 0.5]])],
    Q: [arc(0.5, 0.5, 0.3, 0.4, -90, 270, 32), [[0.58, 0.68], [0.76, 0.9]]],
    R: [[[0.28, 0.9], [0.28, 0.1], [0.5, 0.1]].concat(arc(0.5, 0.3, 0.2, 0.2, -90, 90, 12)).concat([[0.28, 0.5]]),
      [[0.5, 0.5], [0.74, 0.9]]],
    S: [arc(0.5, 0.3, 0.22, 0.2, -30, -270, 14).concat(arc(0.5, 0.7, 0.25, 0.2, -90, 150, 14))],
    T: [[[0.25, 0.1], [0.75, 0.1]], [[0.5, 0.1], [0.5, 0.9]]],
    U: [[[0.28, 0.1]].concat(arc(0.5, 0.62, 0.22, 0.28, 180, 0, 14)).concat([[0.72, 0.1]])],
    V: [[[0.25, 0.1], [0.5, 0.9], [0.75, 0.1]]],
    W: [[[0.12, 0.1], [0.3, 0.9], [0.5, 0.3], [0.7, 0.9], [0.88, 0.1]]],
    X: [[[0.25, 0.1], [0.75, 0.9]], [[0.75, 0.1], [0.25, 0.9]]],
    Y: [[[0.25, 0.1], [0.5, 0.5], [0.75, 0.1]], [[0.5, 0.5], [0.5, 0.9]]],
    Z: [[[0.25, 0.1], [0.75, 0.1], [0.25, 0.9], [0.75, 0.9]]],
    '0': [arc(0.5, 0.5, 0.28, 0.4, -90, 270, 32)],
    '2': [arc(0.5, 0.3, 0.24, 0.2, -160, 40, 14).concat([[0.28, 0.9], [0.74, 0.9]])],
    '4': [[[0.62, 0.9], [0.62, 0.1], [0.22, 0.62], [0.78, 0.62]]],
    '6': [[[0.66, 0.12], [0.4, 0.2], [0.3, 0.5]].concat(arc(0.5, 0.68, 0.22, 0.22, 180, 540, 24))],
    '7': [[[0.25, 0.1], [0.75, 0.1], [0.4, 0.9]]],
    '8': [arc(0.5, 0.3, 0.2, 0.19, 90, 450, 22), arc(0.5, 0.7, 0.24, 0.21, -90, 270, 24)],
    '9': [arc(0.5, 0.32, 0.22, 0.22, 0, 360, 24).concat([[0.72, 0.32], [0.65, 0.7], [0.4, 0.88]])],
    '10': [[[0.2, 0.25], [0.3, 0.1], [0.3, 0.9]], arc(0.66, 0.5, 0.2, 0.4, -90, 270, 28)]
  };

  function resample(pl, step) {
    const out = [{ x: pl[0][0], y: pl[0][1] }];
    let carry = 0;
    for (let i = 1; i < pl.length; i++) {
      const ax = pl[i - 1][0], ay = pl[i - 1][1];
      const bx = pl[i][0], by = pl[i][1];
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

  /* ---------- Données des lettres ----------
     [lettre, mot, emoji, phrase de l'histoire, sujet pour la formule Alexa] */
  const LETTERS = [
    ['B', 'Ballon', '🎈', 'Le ballon rouge monte, monte, monte vers le ciel bleu.', 'du ballon qui vole'],
    ['C', 'Chat', '🐱', 'Le chat câlin ronronne doucement sur le canapé.', 'du chat câlin'],
    ['D', 'Dauphin', '🐬', 'Le dauphin saute dans les vagues et fait des bulles.', 'du dauphin joyeux'],
    ['E', 'Éléphant', '🐘', 'L\'éléphant arrose ses amis avec sa grande trompe.', 'de l\'éléphant arroseur'],
    ['F', 'Fraise', '🍓', 'La fraise est rouge, sucrée et très très bonne.', 'de la fraise gourmande'],
    ['G', 'Gâteau', '🎂', 'Le gâteau au chocolat sent très bon dans la cuisine.', 'du gros gâteau'],
    ['H', 'Hibou', '🦉', 'Le hibou veille la nuit et dit : hou hou.', 'du hibou de la nuit'],
    ['I', 'Île', '🏝️', 'Sur l\'île, il y a du sable doux et un grand palmier.', 'de l\'île au trésor'],
    ['J', 'Jus', '🧃', 'Le jus d\'orange est frais et plein de soleil.', 'du jus magique'],
    ['K', 'Koala', '🐨', 'Le koala dort sur une branche en mangeant des feuilles.', 'du petit koala'],
    ['N', 'Nuage', '☁️', 'Le nuage voyage dans le ciel, doux comme du coton.', 'du nuage voyageur'],
    ['O', 'Orange', '🍊', 'L\'orange est ronde, juteuse et sent très bon.', 'de l\'orange rigolote'],
    ['P', 'Pomme', '🍎', 'La pomme est rouge, ronde et bien croquante.', 'de la pomme rouge'],
    ['Q', 'Quille', '🎳', 'La quille tombe quand la boule arrive. Boum !', 'de la quille qui tombe'],
    ['R', 'Robot', '🤖', 'Le robot rigolo fait bip bip et se met à danser.', 'du robot rigolo'],
    ['S', 'Soleil', '☀️', 'Le soleil se lève et réchauffe tout le monde.', 'du soleil souriant'],
    ['T', 'Tortue', '🐢', 'La tortue avance doucement, mais elle arrive toujours.', 'de la tortue tranquille'],
    ['U', 'Usine', '🏭', 'Dans l\'usine, les machines fabriquent des jouets.', 'de l\'usine à jouets'],
    ['V', 'Vache', '🐮', 'La vache mange l\'herbe verte et dit : meuh.', 'de la vache du pré'],
    ['W', 'Wagon', '🚃', 'Le wagon roule sur les rails : tchou tchou.', 'du petit wagon'],
    ['X', 'Xylophone', '🎶', 'Le xylophone chante : do, ré, mi, fa.', 'du xylophone chantant'],
    ['Y', 'Yoyo', '🪀', 'Le yoyo monte et descend, monte et descend.', 'du yoyo magique'],
    ['Z', 'Zèbre', '🦓', 'Le zèbre a de jolies rayures noires et blanches.', 'du zèbre rayé']
  ];

  /* [chiffre, mot, emoji, objets comptés, phrase, sujet Alexa] */
  const NUMBERS = [
    ['0', 'zéro', '🥣', 'zéro pomme dans le bol', 'Le bol est vide : il n\'y a aucune pomme. Zéro !', 'du bol vide'],
    ['2', 'deux', '🐱', 'deux chats', 'Un chat, deux chats ! Ils jouent ensemble.', 'des deux chats'],
    ['4', 'quatre', '🎈', 'quatre ballons', 'Un, deux, trois, quatre ballons colorés dans le ciel.', 'des quatre ballons'],
    ['6', 'six', '🐟', 'six poissons', 'Six petits poissons nagent dans l\'eau claire.', 'des six poissons'],
    ['7', 'sept', '🦋', 'sept papillons', 'Sept papillons volent de fleur en fleur.', 'des sept papillons'],
    ['8', 'huit', '🍓', 'huit fraises', 'Huit fraises rouges attendent dans le panier.', 'des huit fraises'],
    ['9', 'neuf', '🐥', 'neuf poussins', 'Neuf poussins jaunes suivent leur maman.', 'des neuf poussins'],
    ['10', 'dix', '⭐', 'dix étoiles', 'Dix étoiles brillent dans le ciel de la nuit.', 'des dix étoiles']
  ];

  const SOUNDS = ['magic', 'ding', 'stars', 'boing'];

  /* ---------- Construction des éléments ---------- */
  function add(item, story) {
    EXTRA[item.id] = item;
    I.LIST.push(item);
    ST.DATA[item.id] = story;
  }

  LETTERS.forEach(function (L, idx) {
    const ch = L[0];
    const id = 'lettre-' + ch.toLowerCase();
    const pal = PALETTE[idx % PALETTE.length];
    add({
      id: id, cat: 'alphabet', name: 'Lettre ' + ch, glyph: ch, trace: true,
      speak: 'Bravo ! C\'est la lettre ' + ch + ', comme ' + L[1] + ' !',
      emoji: L[2],
      strokes: TR[ch],
      draw: makeDraw(ch, pal, function (ctx) { emoji(ctx, L[2], 585, 610, 240); })
    }, {
      title: ch + ' comme ' + L[1],
      sticker: L[2],
      alexa: 'Alexa, raconte l\'histoire ' + L[4] + ' !',
      lines: [
        { t: 'La lettre ' + ch + ', comme ' + L[1] + '. ' + L[3], s: SOUNDS[idx % SOUNDS.length] },
        { t: ch + ', ' + ch + ', ' + ch + ', comme ' + L[1] + '.', s: 'ding' },
        { t: 'Bravo, tu connais la lettre ' + ch + ' !', s: 'stars' }
      ]
    });
  });

  NUMBERS.forEach(function (N, idx) {
    const num = N[0];
    const n = parseInt(num, 10);
    const id = 'chiffre-' + num;
    const pal = PALETTE[(idx + 3) % PALETTE.length];
    add({
      id: id, cat: 'alphabet', name: 'Chiffre ' + num, glyph: num, trace: true,
      count: n > 0 ? n : 0,
      speak: 'Bravo ! C\'est le chiffre ' + N[1] + ', comme ' + N[3] + ' !',
      emoji: N[2],
      strokes: TR[num],
      draw: makeDraw(num, pal, function (ctx) {
        if (n === 0) { emoji(ctx, N[2], 585, 610, 230); return; }
        const lay = layout(n);
        lay.pts.forEach(function (p) { emoji(ctx, N[2], p[0], p[1], lay.size); });
      })
    }, {
      title: N[1].charAt(0).toUpperCase() + N[1].slice(1) + ' : ' + N[3],
      sticker: N[2],
      alexa: 'Alexa, raconte l\'histoire ' + N[5] + ' !',
      lines: [
        { t: 'Le chiffre ' + N[1] + ', comme ' + N[3] + '. ' + N[4], s: SOUNDS[idx % SOUNDS.length] },
        { t: N[1].charAt(0).toUpperCase() + N[1].slice(1) + ', ' + N[1] + ', ' + N[1] + ', comme ' + N[3] + '.', s: 'ding' },
        { t: 'Bravo, tu connais le chiffre ' + N[1] + ' !', s: 'stars' }
      ]
    });
  });

  /* ---------- Ordre de la catégorie : A..Z puis 0..10 ---------- */
  const order = [];
  for (let c = 65; c <= 90; c++) order.push('lettre-' + String.fromCharCode(c).toLowerCase());
  for (let n = 0; n <= 10; n++) order.push('chiffre-' + n);
  I.CATEGORIES.alphabet = order;

  /* ---------- Branchement sur l'API existante ---------- */
  const origGet = I.get;
  const origRender = I.render;
  const origTrace = I.getTrace;

  I.get = function (id) { return EXTRA[id] || origGet(id); };

  I.render = function (id, size) {
    const it = EXTRA[id];
    if (!it) return origRender(id, size);
    const px = size || S;
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.scale(px / S, px / S);
    it.draw(ctx);
    ctx.restore();
    return c;
  };

  I.getTrace = function (id, step) {
    const it = EXTRA[id];
    if (!it) return origTrace(id, step);
    return it.strokes.map(function (s) { return resample(s, step || 0.07); });
  };
})(window);
