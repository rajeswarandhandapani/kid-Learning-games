import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgPlayKit, levelParam } from '../round-helpers';

const ANIMALS = [
  ['🦊', 'Fox'],
  ['🐰', 'Rabbit'],
  ['🐻', 'Bear'],
  ['🐸', 'Frog'],
  ['🦉', 'Owl'],
  ['🐢', 'Turtle'],
  ['🐘', 'Elephant'],
  ['🐝', 'Bee'],
  ['🐧', 'Penguin'],
  ['🦁', 'Lion'],
] as const;

const HOUSES = [
  { name: 'Red', color: '#d64545', soft: '#ffe6e6' },
  { name: 'Blue', color: '#3a6fd8', soft: '#e4edff' },
  { name: 'Green', color: '#2f9e58', soft: '#e2f6e8' },
  { name: 'Yellow', color: '#e0a800', soft: '#fff6d6' },
  { name: 'Purple', color: '#8a4fc7', soft: '#f1e7fb' },
] as const;

const RULES: Record<number, { kinds: string[]; min: number; max: number }> = {
  3: { kinds: ['at', 'notAt', 'leftOf'], min: 2, max: 3 },
  4: { kinds: ['at', 'notAt', 'leftOf', 'nextTo', 'end'], min: 3, max: 4 },
  5: { kinds: ['at', 'notAt', 'leftOf', 'nextTo', 'notNext', 'end'], min: 4, max: 6 },
};

interface HouseClue {
  k: string;
  a: number;
  b?: number;
  h?: number;
}

interface HousePuzzle {
  animals: Array<{ emoji: string; name: string }>;
  houses: Array<{ name: string; color: string; soft: string }>;
  clues: HouseClue[];
  place: number[];
}

function shuffled<T>(list: readonly T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function placements(n: number): number[][] {
  if (n === 0) return [[]];
  const out: number[][] = [];
  placements(n - 1).forEach((p) => {
    for (let at = 0; at < n; at++) out.push([...p.slice(0, at), n - 1, ...p.slice(at)]);
  });
  return out;
}

function holds(clue: HouseClue, place: number[]): boolean {
  const a = place[clue.a];
  const b = clue.b !== undefined ? place[clue.b] : 0;
  switch (clue.k) {
    case 'at':
      return a === clue.h;
    case 'notAt':
      return a !== clue.h;
    case 'leftOf':
      return a < b;
    case 'nextTo':
      return Math.abs(a - b) === 1;
    case 'notNext':
      return Math.abs(a - b) !== 1;
    case 'end':
      return a === 0 || a === place.length - 1;
    default:
      return false;
  }
}

function trueClues(place: number[], kinds: string[]): HouseClue[] {
  const n = place.length;
  const all: HouseClue[] = [];
  for (let a = 0; a < n; a++) {
    all.push({ k: 'at', a, h: place[a] });
    for (let h = 0; h < n; h++) if (h !== place[a]) all.push({ k: 'notAt', a, h });
    if (place[a] === 0 || place[a] === n - 1) all.push({ k: 'end', a });
    for (let b = 0; b < n; b++) {
      if (a === b) continue;
      if (place[a] < place[b]) all.push({ k: 'leftOf', a, b });
      if (a < b) all.push({ k: Math.abs(place[a] - place[b]) === 1 ? 'nextTo' : 'notNext', a, b });
    }
  }
  return all.filter((clue) => kinds.includes(clue.k));
}

function answers(n: number, clues: HouseClue[]): number {
  return placements(n).filter((place) => clues.every((clue) => holds(clue, place))).length;
}

function makeHousePuzzle(n: number): HousePuzzle {
  const rule = RULES[n];
  for (;;) {
    const place = shuffled([...Array(n).keys()]);
    let left = placements(n);
    let clues: HouseClue[] = [];
    for (const clue of shuffled(trueClues(place, rule.kinds))) {
      const narrower = left.filter((p) => holds(clue, p));
      if (narrower.length === left.length) continue;
      left = narrower;
      clues.push(clue);
      if (left.length === 1) break;
    }
    for (const clue of shuffled(clues)) {
      const without = clues.filter((other) => other !== clue);
      if (answers(n, without) === 1) clues = without;
    }
    const direct = clues.filter((clue) => clue.k === 'at').length;
    if (clues.length < rule.min || clues.length > rule.max || direct > 1) continue;
    return {
      animals: shuffled(ANIMALS).slice(0, n).map(([emoji, name]) => ({ emoji, name })),
      houses: shuffled(HOUSES).slice(0, n),
      clues,
      place,
    };
  }
}

function clueText(clue: HouseClue, q: HousePuzzle): string {
  const who = (i: number) => `${q.animals[i].emoji} ${q.animals[i].name}`;
  switch (clue.k) {
    case 'at':
      return `${who(clue.a)} lives in the ${q.houses[clue.h!].name} house.`;
    case 'notAt':
      return `${who(clue.a)} does not live in the ${q.houses[clue.h!].name} house.`;
    case 'leftOf':
      return `${who(clue.a)} lives somewhere left of ${who(clue.b!)}.`;
    case 'nextTo':
      return `${who(clue.a)} lives next door to ${who(clue.b!)}.`;
    case 'notNext':
      return `${who(clue.a)} does not live next door to ${who(clue.b!)}.`;
    case 'end':
      return `${who(clue.a)} lives at one end of the row.`;
    default:
      return '';
  }
}

export const whoLivesWhereGame: RoundGameDefinition = {
  kind: 'round',
  id: 'who-lives-where',
  buildConfig(params) {
    const PK = klgPlayKit();
    const level = levelParam(params, [1, 3], 2);
    const HOUSES_COUNT = ({ 1: 3, 2: 4, 3: 5 } as Record<number, number>)[level];

    return {
      total: 5,
      subtitle: "Read the clues. Find each animal's house.",
      infoText: '5 questions · no timer',
      instructions: 'Pick an animal, then tap its house.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', '3 houses'],
          ['2', '4 houses'],
          ['3', '5 houses'],
        ]),
      ],
      make(_i, asked) {
        let q: HousePuzzle, tries = 0;
        do {
          q = makeHousePuzzle(HOUSES_COUNT);
        } while (asked.has(JSON.stringify(q.clues)) && ++tries < 20);
        asked.add(JSON.stringify(q.clues));
        return q;
      },
      render(q: HousePuzzle, ctx) {
        const sentences = q.clues.map((clue) => clueText(clue, q));
        ctx.task('Use the clues. Who lives in each house?', `Who lives in each house? ${sentences.join(' ')}`);
        const n = q.animals.length;
        const inHouse: Array<number | null> = Array(n).fill(null);
        let selected: number | null = null;

        const list = document.createElement('ol');
        list.className = 'kv-clues wl-clues';
        sentences.forEach((text) => {
          const li = document.createElement('li');
          li.textContent = text;
          list.appendChild(li);
        });

        const row = document.createElement('div');
        row.className = 'wl-row';
        row.style.setProperty('--n', String(n));
        row.dataset['puzzle'] = JSON.stringify(q);
        const tray = document.createElement('div');
        tray.className = 'wl-tray';
        tray.setAttribute('aria-label', 'Animals to place');

        let animalEls: HTMLButtonElement[] = [];
        let houseEls: HTMLButtonElement[] = [];

        function select(a: number | null) {
          selected = a;
          animalEls.forEach((el, i) => el.setAttribute('aria-pressed', String(i === a)));
        }
        function setHouse(h: number, a: number | null) {
          inHouse[h] = a;
          const body = houseEls[h].querySelector('.wl-body')!;
          body.textContent = a === null ? '' : q.animals[a].emoji;
          houseEls[h].dataset['holds'] = a === null ? '' : String(a);
        }
        function paint() {
          houseEls.forEach((el, h) => {
            const who =
              inHouse[h] === null
                ? 'empty'
                : `${q.animals[inHouse[h]!].name} lives here. Tap to take back`;
            el.setAttribute('aria-label', `${q.houses[h].name} house, number ${h + 1} from the left: ${who}`);
          });
          animalEls.forEach((el, a) => {
            el.style.visibility = inHouse.includes(a) ? 'hidden' : '';
          });
          list.querySelectorAll('li').forEach((li) => li.classList.remove('wl-bad'));
        }
        function place(h: number) {
          const a = selected;
          if (a === null) return;
          const from = inHouse.indexOf(a);
          if (from >= 0) setHouse(from, null);
          setHouse(h, a);
          const next = animalEls.findIndex((_el, i) => !inHouse.includes(i));
          select(next < 0 ? null : next);
          paint();
        }

        animalEls = q.animals.map((animal, a) => {
          const b = Object.assign(document.createElement('button'), {
            type: 'button',
            className: 'pk-item wl-animal',
            textContent: animal.emoji,
          });
          b.dataset['animal'] = String(a);
          b.setAttribute('aria-label', animal.name);
          b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', () => select(a));
          PK.dragTo(b, '.wl-house', (houseEl: HTMLElement) => {
            select(a);
            place(Number(houseEl.dataset['house']));
          });
          return b;
        });
        PK.shuffled(animalEls).forEach((el: HTMLButtonElement) => tray.appendChild(el));

        houseEls = q.houses.map((house, h) => {
          const b = Object.assign(document.createElement('button'), { type: 'button', className: 'wl-house' });
          b.dataset['house'] = String(h);
          b.style.setProperty('--c', house.color);
          b.style.setProperty('--soft', house.soft);
          const roof = Object.assign(document.createElement('span'), { className: 'wl-roof' });
          const body = Object.assign(document.createElement('span'), { className: 'wl-body' });
          const name = Object.assign(document.createElement('span'), {
            className: 'wl-name',
            textContent: house.name,
          });
          b.append(roof, body, name);
          b.addEventListener('click', () => {
            if (selected !== null) place(h);
            else if (inHouse[h] !== null) {
              setHouse(h, null);
              paint();
            } else {
              ctx.hint('Pick an animal first.');
            }
          });
          row.appendChild(b);
          return b;
        });

        const check = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: '✅ Check',
          id: 'wl-check',
        });
        check.addEventListener('click', () => {
          if (inHouse.includes(null)) return ctx.hint('Every animal needs a house first.');
          const placement: number[] = [];
          inHouse.forEach((a, h) => {
            if (a !== null) placement[a] = h;
          });
          const broken = q.clues.findIndex((clue) => !holds(clue, placement));
          if (broken >= 0) {
            list.children[broken].classList.add('wl-bad');
            return ctx.wrong(`Look again at clue ${broken + 1}.`);
          }
          [...houseEls, check].forEach((b) => (b.disabled = true));
          ctx.right(inHouse.map((a, h) => `${q.animals[a!].name} lives in the ${q.houses[h].name} house.`).join(' '));
        });

        paint();
        select(0);
        ctx.stage.append(list, row, tray, check);
      },
    };
  },
};
