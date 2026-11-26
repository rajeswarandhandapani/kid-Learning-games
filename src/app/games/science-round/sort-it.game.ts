import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, klgPlayKit } from '../round-helpers';

interface SortSet {
  title: string;
  bins: ReadonlyArray<{ id: string; label: string; icon: string }>;
  items: Readonly<Record<string, ReadonlyArray<readonly [string, string]>>>;
}

const SETS: Readonly<Record<1 | 2, readonly SortSet[]>> = {
  1: [
    { title: 'Living or not living?', bins: [{ id: 'living', label: 'Living', icon: '🌱' }, { id: 'not', label: 'Not living', icon: '🪨' }], items: { living: [['🐶', 'dog'], ['🌳', 'tree'], ['🐟', 'fish'], ['🌻', 'flower'], ['🐦', 'bird'], ['🐛', 'caterpillar']], not: [['🪨', 'rock'], ['⚽', 'ball'], ['🚗', 'car'], ['📖', 'book'], ['🪑', 'chair'], ['🧸', 'teddy bear']] } },
    { title: 'Does it float or sink?', bins: [{ id: 'float', label: 'Floats', icon: '🛟' }, { id: 'sink', label: 'Sinks', icon: '⚓' }], items: { float: [['🪵', 'log'], ['🛶', 'canoe'], ['🦆', 'duck'], ['🍃', 'leaf'], ['🦢', 'swan']], sink: [['🪨', 'rock'], ['🔑', 'key'], ['🪙', 'coin'], ['🧱', 'brick'], ['⚓', 'anchor']] } },
    { title: 'Day or night?', bins: [{ id: 'day', label: 'Day', icon: '🌞' }, { id: 'night', label: 'Night', icon: '🌙' }], items: { day: [['☀️', 'sun'], ['🌈', 'rainbow'], ['🏖️', 'beach'], ['🪁', 'kite'], ['🚌', 'school bus']], night: [['🌙', 'moon'], ['⭐', 'stars'], ['🦉', 'owl'], ['🛏️', 'bed'], ['🦇', 'bat']] } },
    { title: 'Hot or cold?', bins: [{ id: 'hot', label: 'Hot', icon: '🔥' }, { id: 'cold', label: 'Cold', icon: '❄️' }], items: { hot: [['🔥', 'fire'], ['☀️', 'sun'], ['🍲', 'hot soup'], ['🌋', 'volcano']], cold: [['❄️', 'snowflake'], ['🧊', 'ice'], ['🍦', 'ice cream'], ['⛄', 'snowman']] } },
    { title: 'Pet or wild animal?', bins: [{ id: 'pet', label: 'Pet', icon: '🏠' }, { id: 'wild', label: 'Wild', icon: '🌴' }], items: { pet: [['🐶', 'dog'], ['🐱', 'cat'], ['🐹', 'hamster'], ['🐠', 'goldfish']], wild: [['🦁', 'lion'], ['🐘', 'elephant'], ['🦒', 'giraffe'], ['🐅', 'tiger']] } },
    { title: 'Can you eat it?', bins: [{ id: 'food', label: 'Food', icon: '🍽️' }, { id: 'not', label: 'Not food', icon: '🚫' }], items: { food: [['🍎', 'apple'], ['🍌', 'banana'], ['🍞', 'bread'], ['🧀', 'cheese']], not: [['👟', 'shoe'], ['🔑', 'key'], ['🪑', 'chair'], ['✏️', 'pencil']] } },
    { title: 'Big or small?', bins: [{ id: 'big', label: 'Big', icon: '🐘' }, { id: 'small', label: 'Small', icon: '🐜' }], items: { big: [['🐋', 'whale'], ['🚌', 'bus'], ['🏠', 'house'], ['🦕', 'dinosaur']], small: [['🐜', 'ant'], ['🪙', 'coin'], ['🐝', 'bee'], ['🔑', 'key']] } },
    { title: 'Clothes or toys?', bins: [{ id: 'clothes', label: 'Clothes', icon: '👕' }, { id: 'toys', label: 'Toys', icon: '🧸' }], items: { clothes: [['👕', 'T-shirt'], ['🧦', 'socks'], ['🧢', 'cap'], ['👗', 'dress']], toys: [['🧸', 'teddy bear'], ['🪀', 'yo-yo'], ['🪁', 'kite'], ['🎲', 'dice']] } },
    { title: 'Hard or soft?', bins: [{ id: 'hard', label: 'Hard', icon: '🪨' }, { id: 'soft', label: 'Soft', icon: '🧸' }], items: { hard: [['🪨', 'rock'], ['🔨', 'hammer'], ['🧱', 'brick'], ['🪙', 'coin']], soft: [['🧸', 'teddy bear'], ['🧶', 'wool'], ['🧣', 'scarf'], ['🪶', 'feather']] } },
    { title: 'Can it fly?', bins: [{ id: 'fly', label: 'Can fly', icon: '🕊️' }, { id: 'not', label: 'Cannot fly', icon: '🚶' }], items: { fly: [['🐦', 'bird'], ['🐝', 'bee'], ['🦋', 'butterfly'], ['🦅', 'eagle']], not: [['🐘', 'elephant'], ['🐢', 'turtle'], ['🐄', 'cow'], ['🐧', 'penguin']] } },
    { title: 'Round or with corners?', bins: [{ id: 'round', label: 'Round', icon: '⚪' }, { id: 'corners', label: 'Has corners', icon: '🟦' }], items: { round: [['⚽', 'ball'], ['🍊', 'orange'], ['🪙', 'coin'], ['🍪', 'cookie']], corners: [['📖', 'book'], ['🧱', 'brick'], ['📦', 'box'], ['🖼️', 'picture frame']] } },
    { title: 'Summer or winter?', bins: [{ id: 'summer', label: 'Summer', icon: '🌞' }, { id: 'winter', label: 'Winter', icon: '⛄' }], items: { summer: [['🏖️', 'beach'], ['🍉', 'watermelon'], ['🩳', 'shorts'], ['🕶️', 'sunglasses']], winter: [['⛄', 'snowman'], ['🧤', 'gloves'], ['🧣', 'scarf'], ['🛷', 'sled']] } },
    { title: 'Sweet or not sweet?', bins: [{ id: 'sweet', label: 'Sweet', icon: '🍬' }, { id: 'not', label: 'Not sweet', icon: '🧂' }], items: { sweet: [['🍬', 'candy'], ['🍰', 'cake'], ['🍯', 'honey'], ['🍫', 'chocolate']], not: [['🧂', 'salt'], ['🍋', 'lemon'], ['🧅', 'onion'], ['🥒', 'cucumber']] } },
    { title: 'Loud or quiet?', bins: [{ id: 'loud', label: 'Loud', icon: '📢' }, { id: 'quiet', label: 'Quiet', icon: '🤫' }], items: { loud: [['🥁', 'drum'], ['🚨', 'siren'], ['📢', 'loudspeaker'], ['🎺', 'trumpet']], quiet: [['🪶', 'falling feather'], ['🐌', 'snail'], ['📖', 'book'], ['🦋', 'butterfly']] } },
    { title: 'On land or on water?', bins: [{ id: 'land', label: 'On land', icon: '🛣️' }, { id: 'water', label: 'On water', icon: '🌊' }], items: { land: [['🚗', 'car'], ['🚌', 'bus'], ['🚲', 'bike'], ['🚆', 'train']], water: [['⛵', 'sailboat'], ['🚢', 'ship'], ['🛶', 'canoe'], ['🚤', 'speedboat']] } },
  ],
  2: [
    { title: 'Where does it live?', bins: [{ id: 'land', label: 'Land', icon: '🌍' }, { id: 'water', label: 'Water', icon: '🌊' }, { id: 'air', label: 'Air', icon: '☁️' }], items: { land: [['🐘', 'elephant'], ['🐄', 'cow'], ['🐒', 'monkey'], ['🦒', 'giraffe']], water: [['🐟', 'fish'], ['🐬', 'dolphin'], ['🐙', 'octopus'], ['🦀', 'crab']], air: [['🐦', 'bird'], ['🦋', 'butterfly'], ['🦅', 'eagle'], ['🐝', 'bee']] } },
    { title: 'Which food group?', bins: [{ id: 'fruit', label: 'Fruit', icon: '🍎' }, { id: 'veg', label: 'Vegetables', icon: '🥕' }, { id: 'dairy', label: 'Dairy', icon: '🥛' }], items: { fruit: [['🍌', 'banana'], ['🍇', 'grapes'], ['🍓', 'strawberry'], ['🍊', 'orange']], veg: [['🥕', 'carrot'], ['🥦', 'broccoli'], ['🌽', 'corn'], ['🥬', 'lettuce']], dairy: [['🧀', 'cheese'], ['🍦', 'ice cream'], ['🥛', 'milk'], ['🧈', 'butter']] } },
    { title: 'Sky, land or sea?', bins: [{ id: 'sky', label: 'Sky', icon: '☁️' }, { id: 'land', label: 'Land', icon: '🌍' }, { id: 'sea', label: 'Sea', icon: '🌊' }], items: { sky: [['☀️', 'sun'], ['⭐', 'star'], ['☁️', 'cloud'], ['🌈', 'rainbow']], land: [['🏠', 'house'], ['🌳', 'tree'], ['🚗', 'car'], ['⛰️', 'mountain']], sea: [['🐠', 'fish'], ['🚢', 'ship'], ['🐚', 'shell'], ['🐙', 'octopus']] } },
    { title: 'Pet, farm or wild?', bins: [{ id: 'pet', label: 'Pet', icon: '🏠' }, { id: 'farm', label: 'Farm', icon: '🚜' }, { id: 'wild', label: 'Wild', icon: '🌴' }], items: { pet: [['🐱', 'cat'], ['🐹', 'hamster'], ['🐠', 'goldfish']], farm: [['🐄', 'cow'], ['🐖', 'pig'], ['🐑', 'sheep']], wild: [['🦁', 'lion'], ['🐘', 'elephant'], ['🦓', 'zebra']] } },
    { title: 'Solid, liquid or gas?', bins: [{ id: 'solid', label: 'Solid', icon: '🧱' }, { id: 'liquid', label: 'Liquid', icon: '💧' }, { id: 'gas', label: 'Gas', icon: '💨' }], items: { solid: [['🪨', 'rock'], ['🧊', 'ice'], ['🪑', 'chair']], liquid: [['💧', 'water'], ['🥛', 'milk'], ['🧃', 'juice']], gas: [['♨️', 'steam'], ['🎈', 'air in a balloon'], ['🫧', 'air in a bubble']] } },
    { title: 'What does it eat?', bins: [{ id: 'plants', label: 'Plants', icon: '🌿' }, { id: 'meat', label: 'Meat', icon: '🥩' }, { id: 'both', label: 'Both', icon: '🍽️' }], items: { plants: [['🐄', 'cow'], ['🐇', 'rabbit'], ['🦒', 'giraffe']], meat: [['🦁', 'lion'], ['🦈', 'shark'], ['🐅', 'tiger']], both: [['🐻', 'bear'], ['🐖', 'pig'], ['🦝', 'raccoon']] } },
    { title: 'Where do you wear it?', bins: [{ id: 'head', label: 'Head', icon: '🙂' }, { id: 'feet', label: 'Feet', icon: '🦶' }, { id: 'hands', label: 'Hands', icon: '✋' }], items: { head: [['🧢', 'cap'], ['🎩', 'top hat'], ['👑', 'crown']], feet: [['👟', 'shoe'], ['🧦', 'sock'], ['👢', 'boot']], hands: [['🧤', 'gloves'], ['💍', 'ring']] } },
    { title: 'How does it travel?', bins: [{ id: 'land', label: 'Land', icon: '🛣️' }, { id: 'water', label: 'Water', icon: '🌊' }, { id: 'air', label: 'Air', icon: '☁️' }], items: { land: [['🚗', 'car'], ['🚲', 'bike'], ['🚆', 'train']], water: [['⛵', 'sailboat'], ['🚢', 'ship'], ['🛶', 'canoe']], air: [['✈️', 'plane'], ['🚁', 'helicopter'], ['🪂', 'parachute']] } },
    { title: 'Insect, bird or fish?', bins: [{ id: 'insect', label: 'Insect', icon: '🐜' }, { id: 'bird', label: 'Bird', icon: '🐦' }, { id: 'fish', label: 'Fish', icon: '🐟' }], items: { insect: [['🐝', 'bee'], ['🐜', 'ant'], ['🦋', 'butterfly']], bird: [['🦉', 'owl'], ['🦆', 'duck'], ['🐧', 'penguin']], fish: [['🐠', 'clownfish'], ['🦈', 'shark'], ['🐡', 'pufferfish']] } },
    { title: 'Mammal, bird or reptile?', bins: [{ id: 'mammal', label: 'Mammal', icon: '🐄' }, { id: 'bird', label: 'Bird', icon: '🐦' }, { id: 'reptile', label: 'Reptile', icon: '🦎' }], items: { mammal: [['🐕', 'dog'], ['🐘', 'elephant'], ['🐬', 'dolphin']], bird: [['🐔', 'hen'], ['🦅', 'eagle'], ['🦜', 'parrot']], reptile: [['🐍', 'snake'], ['🐊', 'crocodile'], ['🐢', 'turtle']] } },
    { title: 'Which shape is it most like?', bins: [{ id: 'circle', label: 'Circle', icon: '⚪' }, { id: 'square', label: 'Square', icon: '🟦' }, { id: 'triangle', label: 'Triangle', icon: '🔺' }], items: { circle: [['🍪', 'cookie'], ['🪙', 'coin'], ['🕐', 'clock face']], square: [['🧇', 'waffle'], ['🟧', 'orange tile'], ['🖼️', 'picture frame']], triangle: [['🍕', 'pizza slice'], ['⚠️', 'warning sign'], ['📐', 'set square']] } },
    { title: 'Which room is it for?', bins: [{ id: 'kitchen', label: 'Kitchen', icon: '🍳' }, { id: 'bedroom', label: 'Bedroom', icon: '🛏️' }, { id: 'bathroom', label: 'Bathroom', icon: '🛁' }], items: { kitchen: [['🍳', 'frying pan'], ['🍽️', 'plate'], ['🥄', 'spoon']], bedroom: [['🛏️', 'bed'], ['🧸', 'teddy bear']], bathroom: [['🚿', 'shower'], ['🛁', 'bathtub'], ['🪥', 'toothbrush']] } },
    { title: 'Fruit, vegetable or grain?', bins: [{ id: 'fruit', label: 'Fruit', icon: '🍎' }, { id: 'veg', label: 'Vegetable', icon: '🥕' }, { id: 'grain', label: 'Grain', icon: '🌾' }], items: { fruit: [['🍐', 'pear'], ['🍇', 'grapes'], ['🍑', 'peach']], veg: [['🥔', 'potato'], ['🥦', 'broccoli'], ['🧅', 'onion']], grain: [['🍚', 'rice'], ['🌾', 'wheat'], ['🍞', 'bread']] } },
    { title: 'Made mostly of wood, metal or glass?', bins: [{ id: 'wood', label: 'Wood', icon: '🪵' }, { id: 'metal', label: 'Metal', icon: '🔩' }, { id: 'glass', label: 'Glass', icon: '🪟' }], items: { wood: [['🪵', 'log'], ['✏️', 'pencil'], ['🎻', 'violin']], metal: [['🔑', 'key'], ['🪙', 'coin'], ['⚓', 'anchor']], glass: [['🪟', 'window'], ['🪞', 'mirror'], ['🔍', 'magnifying lens']] } },
    { title: 'Ocean, jungle or polar lands?', bins: [{ id: 'ocean', label: 'Ocean', icon: '🌊' }, { id: 'jungle', label: 'Jungle', icon: '🌴' }, { id: 'polar', label: 'Polar lands', icon: '🧊' }], items: { ocean: [['🐙', 'octopus'], ['🐬', 'dolphin'], ['🦈', 'shark']], jungle: [['🦜', 'parrot'], ['🐒', 'monkey'], ['🦧', 'orangutan']], polar: [['🐧', 'penguin'], ['🐻‍❄️', 'polar bear']] } },
    { title: 'How do you play it?', bins: [{ id: 'hit', label: 'Hit it', icon: '🥁' }, { id: 'blow', label: 'Blow it', icon: '🎺' }, { id: 'strum', label: 'Pluck or bow it', icon: '🎸' }], items: { hit: [['🥁', 'drum'], ['🪘', 'long drum']], blow: [['🎺', 'trumpet'], ['🎷', 'saxophone']], strum: [['🎸', 'guitar'], ['🎻', 'violin']] } },
    { title: 'Who uses it at work?', bins: [{ id: 'doctor', label: 'Doctor', icon: '🩺' }, { id: 'farmer', label: 'Farmer', icon: '🚜' }, { id: 'cook', label: 'Cook', icon: '🍳' }], items: { doctor: [['🩺', 'stethoscope'], ['💊', 'medicine']], farmer: [['🚜', 'tractor'], ['🌾', 'wheat field']], cook: [['🍳', 'frying pan'], ['🥄', 'mixing spoon']] } },
  ],
};

export const sortItGame: RoundGameDefinition = {
  kind: 'round',
  id: 'sort-it',
  buildConfig(params) {
    const V = klgMathVis();
    const PK = klgPlayKit();
    const level: 1 | 2 = Number(params.get('level')) === 2 ? 2 : 1;
    const bank = SETS[level];

    return {
      total: 5,
      subtitle: 'Which group does it belong to?',
      infoText: '5 questions · no timer',
      instructions: 'Tap a picture, then tap the group where it belongs.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1 · two groups'],
          ['2', 'Level 2 · three groups'],
        ]),
      ],
      make(_i, asked) {
        let set: SortSet, tries = 0;
        do {
          set = V.pick(bank);
        } while (asked.has(set.title) && ++tries < 30);
        asked.add(set.title);
        const items: Array<{ id: string; emoji: string; bin: string }> = [];
        set.bins.forEach((b) =>
          V.shuffle(set.items[b.id].slice())
            .slice(0, level === 1 ? 3 : 2)
            .forEach(([emoji, name]: readonly [string, string]) => items.push({ id: name, emoji, bin: b.id })),
        );
        return { set, items };
      },
      render(q: { set: SortSet; items: Array<{ id: string; emoji: string; bin: string }> }, ctx) {
        ctx.task(`${q.set.title} Tap a picture, then tap its group.`);
        const host = document.createElement('div');
        const items = q.items.map((it) => ({
          id: it.id,
          bin: it.bin,
          label: it.id,
          node: () => {
            const box = document.createElement('span');
            box.className = 'kv-wordcard';
            box.innerHTML = `<span class="kv-emoji" aria-hidden="true">${it.emoji}</span><span class="kv-choice-text">${it.id}</span>`;
            return box;
          },
        }));
        const kit = PK.dragToBins({
          host,
          items,
          bins: q.set.bins,
          onPlace(item: { id: string }, bin: { label: string }, ok: boolean) {
            if (!ok) {
              return ctx.wrong(`The ${item.id} does not go in “${bin.label}”. Think about it and try another group.`);
            }
            if (kit.remaining() === 0) {
              ctx.right(
                q.set.bins
                  .map((b) => `${b.label}: ${q.items.filter((x) => x.bin === b.id).map((x) => x.id).join(', ')}`)
                  .join(' · '),
              );
            }
          },
        });
        ctx.stage.append(host);
      },
    };
  },
};
