/* ==========================================================
   Mon Monde Puzzle - stories.js
   Histoires courtes + « Formules Magiques » pour routines Alexa
   API globale : window.Stories
   Chaque ligne : { t: texte lu à voix haute, s: bruitage synthétisé }
   Bruitages : magic, whoosh, roar, meow, splash, wind, stars, boing, ding
   ========================================================== */
(function (global) {
  'use strict';

  const DATA = {
    licorne: {
      title: 'La licorne magique',
      sticker: '🦄',
      alexa: 'Alexa, raconte l\'histoire de la licorne magique !',
      lines: [
        { t: 'Il était une fois une licorne toute blanche, qui vivait au bout de l\'arc-en-ciel.', s: 'magic' },
        { t: 'Chaque matin, elle faisait briller sa corne dorée, et des étoiles tombaient du ciel.', s: 'stars' },
        { t: 'Un petit oiseau s\'était perdu. La licorne l\'a ramené à la maison, en galopant sur l\'arc-en-ciel.', s: 'whoosh' },
        { t: 'Depuis ce jour, ils sont les meilleurs amis du monde. Fin !', s: 'ding' }
      ]
    },
    chaton: {
      title: 'Le chaton et la pelote',
      sticker: '🐱',
      alexa: 'Alexa, raconte l\'histoire du petit chaton !',
      lines: [
        { t: 'Un petit chaton roux trouva une grosse pelote rouge au milieu du salon.', s: 'meow' },
        { t: 'Il la poussa, elle roula. Il la poussa encore, et elle roula plus loin !', s: 'boing' },
        { t: 'Le fil s\'enroula autour de ses pattes, et le chaton fit un joli tour de magie.', s: 'whoosh' },
        { t: 'Fatigué, il s\'endormit sur la pelote en ronronnant. Fin !', s: 'meow' }
      ]
    },
    fusee: {
      title: 'La fusée dans l\'espace',
      sticker: '🚀',
      alexa: 'Alexa, raconte l\'histoire de la fusée des étoiles !',
      lines: [
        { t: 'Trois, deux, un, décollage ! La petite fusée s\'envola dans le ciel.', s: 'whoosh' },
        { t: 'Elle passa devant la lune, qui lui fit un grand sourire.', s: 'magic' },
        { t: 'Puis elle dit bonjour à la planète rose et à ses anneaux brillants.', s: 'stars' },
        { t: 'Après un beau voyage, la fusée revint à la maison pour la nuit. Fin !', s: 'ding' }
      ]
    },
    diplodocus: {
      title: 'Le gentil diplodocus',
      sticker: '🦕',
      alexa: 'Alexa, raconte l\'histoire du gentil diplodocus !',
      lines: [
        { t: 'Dans une grande vallée verte, vivait un diplodocus au très long cou.', s: 'roar' },
        { t: 'Il pouvait manger les feuilles tout en haut des arbres, et les partager avec ses amis.', s: 'wind' },
        { t: 'Un petit dinosaure avait peur de l\'orage. Le diplodocus lui fit un abri avec son grand dos.', s: 'boing' },
        { t: 'Le soleil revint, et tout le monde s\'est mis à danser. Fin !', s: 'ding' }
      ]
    },
    chateau: {
      title: 'Le château de la princesse',
      sticker: '🏰',
      alexa: 'Alexa, raconte l\'histoire du château de la princesse !',
      lines: [
        { t: 'Il était une fois un château rose, avec trois grandes tours et des drapeaux qui dansent.', s: 'magic' },
        { t: 'La princesse y organisait une fête pour tous les animaux de la forêt.', s: 'ding' },
        { t: 'Il y avait des gâteaux, de la musique, et des bulles de savon partout.', s: 'boing' },
        { t: 'Quand la lune est arrivée, tout le monde a fait un gros câlin. Fin !', s: 'stars' }
      ]
    },
    baleine: {
      title: 'La baleine de l\'océan',
      sticker: '🐳',
      alexa: 'Alexa, raconte l\'histoire de la baleine bleue !',
      lines: [
        { t: 'Au fond de l\'océan, une grande baleine bleue chantait une chanson très douce.', s: 'wind' },
        { t: 'Les poissons venaient l\'écouter, et les bulles dansaient autour d\'eux.', s: 'splash' },
        { t: 'Parfois, la baleine remontait à la surface et faisait un grand jet d\'eau. Plouf !', s: 'splash' },
        { t: 'Puis elle retournait nager, en chantant pour toi. Fin !', s: 'ding' }
      ]
    },
    'lettre-a': {
      title: 'A comme Abeille',
      sticker: '🐝',
      alexa: 'Alexa, raconte l\'histoire de l\'abeille Abelle !',
      lines: [
        { t: 'La lettre A, comme Abeille. L\'abeille Abelle butine de fleur en fleur.', s: 'wind' },
        { t: 'Bzzz bzzz, elle fabrique du bon miel tout doux.', s: 'boing' },
        { t: 'A, A, A, comme Abeille. Bravo !', s: 'ding' }
      ]
    },
    'lettre-l': {
      title: 'L comme Licorne',
      sticker: '🦄',
      alexa: 'Alexa, raconte l\'histoire de la licorne Lila !',
      lines: [
        { t: 'La lettre L, comme Licorne. La licorne Lila aime les lilas et les lanternes.', s: 'magic' },
        { t: 'Elle se promène sous la lune, et sa corne brille comme une lampe.', s: 'stars' },
        { t: 'L, L, L, comme Licorne. Bravo !', s: 'ding' }
      ]
    },
    'lettre-m': {
      title: 'M comme Maison',
      sticker: '🏠',
      alexa: 'Alexa, raconte l\'histoire de la maison de Mimi !',
      lines: [
        { t: 'La lettre M, comme Maison. La maison de Mimi est toute chaude et toute douce.', s: 'wind' },
        { t: 'Maman prépare un bon goûter, et Mimi mange une mandarine.', s: 'boing' },
        { t: 'M, M, M, comme Maison. Bravo !', s: 'ding' }
      ]
    },
    'chiffre-1': {
      title: 'Un soleil',
      sticker: '☀️',
      alexa: 'Alexa, raconte l\'histoire du soleil qui compte jusqu\'à un !',
      lines: [
        { t: 'Le chiffre un, comme un soleil. Il n\'y a qu\'un seul soleil dans le ciel.', s: 'magic' },
        { t: 'Il se lève le matin, et il dit bonjour à tout le monde.', s: 'ding' },
        { t: 'Un, un, un, comme un soleil. Bravo !', s: 'stars' }
      ]
    },
    'chiffre-3': {
      title: 'Trois pommes',
      sticker: '🍎',
      alexa: 'Alexa, raconte l\'histoire des trois pommes !',
      lines: [
        { t: 'Le chiffre trois, comme trois pommes. Une pomme, deux pommes, trois pommes !', s: 'ding' },
        { t: 'Elles sont rouges, rondes et très croquantes.', s: 'boing' },
        { t: 'Trois, trois, trois, comme trois pommes. Bravo !', s: 'stars' }
      ]
    },
    'chiffre-5': {
      title: 'Cinq étoiles',
      sticker: '⭐',
      alexa: 'Alexa, raconte l\'histoire des cinq étoiles !',
      lines: [
        { t: 'Le chiffre cinq, comme cinq étoiles. Une, deux, trois, quatre, cinq étoiles !', s: 'stars' },
        { t: 'Elles brillent dans le ciel, et elles te disent bonne nuit.', s: 'magic' },
        { t: 'Cinq, cinq, cinq, comme cinq étoiles. Bravo !', s: 'ding' }
      ]
    },
    gateau: {
      title: 'Le gâteau magique',
      sticker: '🎂',
      alexa: 'Alexa, chante Joyeux Anniversaire !',
      lines: [
        { t: 'Aujourd\'hui, c\'est un jour de fête, avec un grand gâteau plein de bougies.', s: 'ding' },
        { t: 'Fais un vœu, souffle bien fort, et les étoiles le feront exister.', s: 'stars' },
        { t: 'Joyeux anniversaire ! Fin !', s: 'magic' }
      ]
    },
    photo: {
      title: 'Notre belle famille',
      sticker: '💖',
      alexa: 'Alexa, raconte l\'histoire de ma famille !',
      lines: [
        { t: 'Regarde la belle photo ! Toute ta famille est là, et elle t\'aime très fort.', s: 'magic' },
        { t: 'Avec eux, chaque jour est une aventure pleine de câlins.', s: 'boing' },
        { t: 'Bravo, tu as reconstruit ta famille ! Fin !', s: 'ding' }
      ]
    }
  };

  function get(id) {
    return DATA[id] || DATA.photo;
  }

  function magicPhrase(id) {
    return 'Dis : ' + get(id).alexa;
  }

  function all() {
    return Object.keys(DATA).filter(function (k) { return k !== 'photo'; }).map(function (k) {
      return { id: k, title: DATA[k].title, sticker: DATA[k].sticker, alexa: DATA[k].alexa };
    });
  }

  global.Stories = { DATA: DATA, get: get, magicPhrase: magicPhrase, all: all };
})(window);
