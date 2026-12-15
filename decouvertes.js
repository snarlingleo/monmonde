/* ==========================================================
   Mon Monde Puzzle - decouvertes.js
   4 catégories : Véhicules, Métiers, Émotions, Corps (6 puzzles chacune)
   - illustrations canvas 800x800 (grand emoji sur un décor)
   - histoires courtes et formules Alexa
   - 4 cartes sur l'accueil
   À charger après saisons.js et avant app.js.
   ========================================================== */
(function (global) {
  'use strict';

  const I = global.Illustrations;
  const ST = global.Stories;
  if (!I || !ST) return;

  const S = 800;
  const TAU = Math.PI * 2;
  const EXTRA = {};
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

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
  function disc(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = fill;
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

  /* ---------- Décors par catégorie ---------- */
  const PALETTES = {
    v: [['#bfe9ff', '#fff3c4'], ['#ffd6e6', '#d6f0ff'], ['#d6ffe6', '#fff0c9'], ['#e6dcff', '#ffe3f4'], ['#c9f0ff', '#e8ffe0'], ['#ffe9c9', '#e0f0ff']],
    m: [['#ffe3b0', '#ffd1e6'], ['#d9f1ff', '#ffe9b8'], ['#e8ffd6', '#ffd9ec'], ['#d6dcff', '#ffe9f8'], ['#ffd6c9', '#fff3c4'], ['#d6fff0', '#ffe3d6']],
    e: [['#fff3a0', '#ffd6e6'], ['#bfe0ff', '#e6e0ff'], ['#ffc9c9', '#ffe3b8'], ['#e6dcff', '#fff3c4'], ['#c9d6ff', '#e8dcff'], ['#ffd1e6', '#ffe3ef']],
    c: [['#ffe3f1', '#fff3c4'], ['#d9f1ff', '#e8ffe0'], ['#e6dcff', '#ffe3f4'], ['#ffe9c9', '#ffd6e6'], ['#d6fff4', '#fff0d9'], ['#fff1c4', '#ffdcec']]
  };

  function scene(ctx, kind, pal, seed) {
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, pal[0]);
    g.addColorStop(1, pal[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    const rnd = seeded(seed);

    if (kind === 'm') {
      ctx.save();
      ctx.translate(400, 400);
      for (let i = 0; i < 16; i++) {
        if (i % 2) continue;
        const a0 = i * TAU / 16;
        const a1 = (i + 1) * TAU / 16;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * 700, Math.sin(a0) * 700);
        ctx.lineTo(Math.cos(a1) * 700, Math.sin(a1) * 700);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,.28)';
        ctx.fill();
      }
      ctx.restore();
    } else if (kind === 'e') {
      for (let i = 0; i < 34; i++) disc(ctx, rnd() * S, rnd() * S, 8 + rnd() * 22, 'rgba(255,255,255,' + (0.25 + rnd() * 0.3) + ')');
    } else if (kind === 'c') {
      [330, 270, 210].forEach(function (r, i) { disc(ctx, 400, 400, r + 90, 'rgba(255,255,255,' + (0.14 + i * 0.05) + ')'); });
    } else if (kind === 'v') {
      // herbe et route
      ctx.beginPath();
      ctx.moveTo(0, 600);
      ctx.quadraticCurveTo(200, 560, 420, 600);
      ctx.quadraticCurveTo(620, 635, 800, 585);
      ctx.lineTo(800, 800); ctx.lineTo(0, 800); ctx.closePath();
      const gg = ctx.createLinearGradient(0, 560, 0, 800);
      gg.addColorStop(0, '#9be28f');
      gg.addColorStop(1, '#4fb86a');
      ctx.fillStyle = gg;
      ctx.fill();
      ctx.fillStyle = '#6b6b85';
      ctx.fillRect(0, 660, S, 110);
      ctx.fillStyle = '#fff';
      for (let x = 20; x < S; x += 130) ctx.fillRect(x, 710, 70, 10);
    }

    for (let i = 0; i < 20; i++) sparkle(ctx, rnd() * S, rnd() * 520, 6 + rnd() * 10, 'rgba(255,255,255,.9)');
  }

  function makeDraw(kind, pal, emoji, seed) {
    return function (ctx) {
      scene(ctx, kind, pal, seed);
      const cy = kind === 'v' ? 380 : 400;
      disc(ctx, 400, cy, 290, 'rgba(255,255,255,.55)');
      shadow(ctx, 30, 16, 'rgba(60,30,80,.35)');
      ctx.save();
      ctx.font = '440px ' + EMOJI_FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000';
      ctx.fillText(emoji, 400, cy + 10);
      ctx.restore();
      noShadow(ctx);
    };
  }

  /* ==========================================================
     DONNÉES
     [clé, nom, emoji, phrase de félicitations, sujet Alexa, [3 phrases]]
     ========================================================== */
  const SFX = {
    v: ['whoosh', 'boing', 'ding'],
    m: ['magic', 'ding', 'stars'],
    e: ['magic', 'ding', 'stars'],
    c: ['boing', 'ding', 'stars']
  };

  const CATS = [
    {
      kind: 'v', cat: 'vehicules', icon: '🚗', label: 'Véhicules', prefix: 'vehicule-',
      items: [
        ['voiture', 'La voiture', '🚗', 'Bravo ! C\'est la voiture !', 'de la petite voiture', [
          'La petite voiture roule sur la route, vroum vroum.',
          'Elle s\'arrête au feu rouge, et repart quand il devient vert.',
          'Elle emmène toute la famille au parc. Bravo !']],
        ['pompiers', 'Le camion de pompiers', '🚒', 'Bravo ! C\'est le camion de pompiers !', 'du camion de pompiers', [
          'Le camion de pompiers sort de la caserne, pin pon pin pon !',
          'Il roule vite pour aider les gens, avec sa grande échelle.',
          'Mission réussie ! Merci les pompiers !']],
        ['train', 'Le train', '🚂', 'Bravo ! C\'est le train !', 'du petit train', [
          'Le petit train siffle : tchou tchou !',
          'Il traverse les champs et les tunnels.',
          'Tout le monde descend à la gare. Bravo !']],
        ['avion', 'L\'avion', '✈️', 'Bravo ! C\'est l\'avion !', 'de l\'avion qui vole', [
          'L\'avion décolle et monte dans le ciel.',
          'Il passe au-dessus des nuages blancs et des montagnes.',
          'Puis il se pose doucement sur la piste. Bravo !']],
        ['bateau', 'Le bateau', '⛵', 'Bravo ! C\'est le bateau !', 'du bateau à voile', [
          'Le bateau à voile glisse sur la mer bleue.',
          'Le vent gonfle sa grande voile blanche.',
          'Les mouettes l\'accompagnent jusqu\'au port. Bravo !']],
        ['tracteur', 'Le tracteur', '🚜', 'Bravo ! C\'est le tracteur !', 'du gros tracteur', [
          'Le tracteur part travailler dans le champ.',
          'Il tire une grosse remorque pleine de foin.',
          'Le soir, il rentre à la ferme. Bravo !']]
      ]
    },
    {
      kind: 'm', cat: 'metiers', icon: '🧑‍🚒', label: 'Métiers', prefix: 'metier-',
      items: [
        ['pompier', 'Le pompier', '🧑‍🚒', 'Bravo ! C\'est le pompier !', 'du courageux pompier', [
          'Le pompier porte un casque et un habit qui le protège.',
          'Il éteint le feu avec une grande lance à eau.',
          'Il aide tout le monde. Merci, pompier !']],
        ['docteur', 'Le docteur', '🧑‍⚕️', 'Bravo ! C\'est le docteur !', 'du gentil docteur', [
          'Le docteur écoute le cœur avec son stéthoscope.',
          'Il est doux et il rassure les enfants.',
          'Il aide les gens à rester en bonne santé. Merci, docteur !']],
        ['cuisinier', 'Le cuisinier', '🧑‍🍳', 'Bravo ! C\'est le cuisinier !', 'du cuisinier gourmand', [
          'Le cuisinier met son grand chapeau blanc.',
          'Il prépare une bonne soupe et un gâteau.',
          'Miam, c\'est délicieux ! Merci, cuisinier !']],
        ['astronaute', 'L\'astronaute', '🧑‍🚀', 'Bravo ! C\'est l\'astronaute !', 'de l\'astronaute', [
          'L\'astronaute enfile sa combinaison et monte dans la fusée.',
          'Dans l\'espace, il flotte parmi les étoiles.',
          'Il revient sur la Terre. Bravo, astronaute !']],
        ['fermier', 'Le fermier', '🧑‍🌾', 'Bravo ! C\'est le fermier !', 'du fermier', [
          'Le fermier se lève tôt pour s\'occuper des animaux.',
          'Il donne à manger aux poules et aux vaches.',
          'Il récolte aussi les légumes du potager. Merci, fermier !']],
        ['maitresse', 'La maîtresse', '🧑‍🏫', 'Bravo ! C\'est la maîtresse !', 'de la maîtresse d\'école', [
          'La maîtresse accueille les enfants à l\'école.',
          'Elle raconte des histoires et apprend les lettres.',
          'Tous ensemble, ils chantent une chanson. Merci, maîtresse !']]
      ]
    },
    {
      kind: 'e', cat: 'emotions', icon: '😀', label: 'Émotions', prefix: 'emotion-',
      items: [
        ['joie', 'La joie', '😀', 'Bravo ! C\'est la joie !', 'de la joie', [
          'Aujourd\'hui, Léo est très content : il sourit et il rit.',
          'La joie, c\'est quand on a envie de danser.',
          'Et toi, quand es-tu content ? Bravo !']],
        ['tristesse', 'La tristesse', '😢', 'Bravo ! C\'est la tristesse !', 'de la petite tristesse', [
          'Parfois, on est triste, et une petite larme coule.',
          'Quand on est triste, un gros câlin fait du bien.',
          'Ensuite, le sourire revient. Bravo !']],
        ['colere', 'La colère', '😠', 'Bravo ! C\'est la colère !', 'de la colère qui s\'en va', [
          'Quand on est en colère, on a le visage tout rouge.',
          'On peut respirer fort : un, deux, trois.',
          'Et la colère s\'en va doucement. Bravo !']],
        ['surprise', 'La surprise', '😮', 'Bravo ! C\'est la surprise !', 'de la belle surprise', [
          'Oh ! Quelle surprise ! Les yeux sont grands ouverts.',
          'Un cadeau se cache derrière la porte.',
          'Quelle belle surprise. Bravo !']],
        ['sommeil', 'Le sommeil', '😴', 'Bravo ! C\'est le sommeil !', 'du petit sommeil', [
          'Le soir, on est fatigué et on bâille.',
          'On met son pyjama et on se brosse les dents.',
          'On ferme les yeux. Bonne nuit, fais de beaux rêves !']],
        ['amour', 'L\'amour', '🥰', 'Bravo ! C\'est l\'amour !', 'du grand amour', [
          'Avec un grand cœur, on dit : je t\'aime.',
          'On fait des câlins à papa, à maman et à toute la famille.',
          'L\'amour rend tout le monde heureux. Bravo !']]
      ]
    },
    {
      kind: 'c', cat: 'corps', icon: '🖐️', label: 'Corps', prefix: 'corps-',
      items: [
        ['yeux', 'Les yeux', '👀', 'Bravo ! Ce sont les yeux !', 'des yeux qui regardent', [
          'Avec les yeux, on voit les couleurs et les images.',
          'On peut les ouvrir, et on peut les fermer.',
          'Clin d\'œil ! Bravo !']],
        ['oreille', 'L\'oreille', '👂', 'Bravo ! C\'est l\'oreille !', 'de la petite oreille', [
          'Avec les oreilles, on entend la musique.',
          'On entend aussi les oiseaux et la voix de maman.',
          'Écoute bien ! Bravo !']],
        ['nez', 'Le nez', '👃', 'Bravo ! C\'est le nez !', 'du nez qui sent bon', [
          'Avec le nez, on sent les fleurs et le gâteau.',
          'Il y a deux petits trous pour respirer.',
          'Atchoum ! Bravo !']],
        ['bouche', 'La bouche', '👄', 'Bravo ! C\'est la bouche !', 'de la bouche qui chante', [
          'Avec la bouche, on mange et on boit.',
          'On parle, on chante et on sourit.',
          'Miam miam ! Bravo !']],
        ['main', 'La main', '✋', 'Bravo ! C\'est la main !', 'de la main qui dit bonjour', [
          'Avec les mains, on dessine et on joue.',
          'Il y a cinq doigts sur chaque main.',
          'Tape, tape dans les mains ! Bravo !']],
        ['pied', 'Le pied', '🦶', 'Bravo ! C\'est le pied !', 'du petit pied', [
          'Avec les pieds, on marche et on court.',
          'On met des chaussettes et des chaussures.',
          'Un, deux, un, deux, en avant ! Bravo !']]
      ]
    }
  ];

  /* ---------- Construction du catalogue ---------- */
  CATS.forEach(function (C, ci) {
    const ids = [];
    C.items.forEach(function (it, idx) {
      const id = C.prefix + it[0];
      ids.push(id);
      const pal = PALETTES[C.kind][idx % PALETTES[C.kind].length];
      const item = {
        id: id, cat: C.cat, name: it[1], speak: it[3], emoji: it[2],
        draw: makeDraw(C.kind, pal, it[2], 5000 + ci * 100 + idx)
      };
      EXTRA[id] = item;
      I.LIST.push(item);
      ST.DATA[id] = {
        title: it[1],
        sticker: it[2],
        alexa: 'Alexa, raconte l\'histoire ' + it[4] + ' !',
        lines: it[5].map(function (t, i) { return { t: t, s: SFX[C.kind][i] }; })
      };
    });
    I.CATEGORIES[C.cat] = ids;
  });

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

  /* ---------- Cartes sur l'accueil ---------- */
  function addCards() {
    const box = document.getElementById('categories');
    if (!box) return;
    const ann = document.getElementById('cat-anniversaire');
    CATS.forEach(function (C) {
      if (box.querySelector('[data-cat="' + C.cat + '"]')) return;
      const b = document.createElement('button');
      b.className = 'btn card cat-card';
      b.dataset.cat = C.cat;
      b.setAttribute('aria-label', C.label);
      b.innerHTML = '<span class="cat-ico" aria-hidden="true">' + C.icon + '</span>';
      box.insertBefore(b, ann && ann.parentNode === box ? ann : null);
    });
  }
  // Appel immédiat : les cartes doivent exister avant l'initialisation de app.js
  addCards();
  document.addEventListener('DOMContentLoaded', addCards);
})(window);
