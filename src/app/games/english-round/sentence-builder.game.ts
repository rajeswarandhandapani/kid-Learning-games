import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, klgPlayKit } from '../round-helpers';

const SHORT: ReadonlyArray<readonly [string, string]> = [
  ['🐱', 'The cat sat.'], ['🐶', 'The dog ran.'], ['🐸', 'The frog jumps.'], ['🌞', 'The sun is hot.'],
  ['🐦', 'A bird can fly.'], ['🐟', 'Fish can swim.'], ['🍎', 'I eat an apple.'], ['🌧️', 'It is raining.'],
  ['🚗', 'The car is red.'], ['🐷', 'The pig is big.'], ['🐝', 'A bee can buzz.'], ['🦆', 'The duck swims.'],
  ['⚽', 'I kick the ball.'], ['📖', 'I read a book.'], ['🌙', 'The moon is up.'], ['🐔', 'The hen sat.'],
  ['🦋', 'A butterfly can fly.'], ['🐰', 'The rabbit hops.'], ['🍌', 'I like bananas.'], ['🛏️', 'I go to bed.'],
  ['🏠', 'This is my home.'], ['🐄', 'The cow eats grass.'], ['🌳', 'The tree is tall.'], ['👋', 'I wave to you.'],
  ['🥛', 'We drink milk.'], ['⭐', 'The star is bright.'], ['🚌', 'The bus is big.'], ['🐢', 'The turtle is slow.'],
  ['🎈', 'My balloon is red.'], ['🧦', 'I lost a sock.'],
];

const LONG: ReadonlyArray<readonly [string, string]> = [
  ['🐱', 'The cat sat on the mat.'], ['🐶', 'The dog ran to the park.'], ['🐸', 'The frog jumps into the pond.'],
  ['🐦', 'The bird sings in the tree.'], ['🚲', 'The boy rides his red bike.'], ['🍏', 'The girl eats a big apple.'],
  ['☔', 'We use an umbrella when it rains.'], ['🐢', 'The slow turtle walks to the lake.'],
  ['🐘', 'The big elephant drinks water.'], ['🚌', 'The bus takes us to school.'],
  ['🍰', 'We eat cake on my birthday.'], ['🏊', 'She swims in the pool.'],
  ['🌻', 'The flower grows in the garden.'], ['🐝', 'The bee flies to a flower.'],
  ['🐄', 'The cow gives us fresh milk.'], ['🧒', 'The boy kicks the ball high.'],
  ['🌧️', 'Rain falls from the dark clouds.'], ['🐒', 'A monkey climbs up the tree.'],
  ['🍌', 'She peels a yellow banana slowly.'], ['📚', 'We read books at the library.'],
  ['🐟', 'The small fish swims in the pond.'], ['🚂', 'The long train stops at the station.'],
  ['🍕', 'My sister eats a slice of pizza.'], ['🌞', 'The sun rises in the morning.'],
  ['🐶', 'My dog sleeps under the table.'], ['🦉', 'An owl hunts late at night.'],
  ['🧹', 'Dad sweeps the kitchen floor clean.'], ['🚲', 'I ride my bike to school.'],
  ['🪁', 'The kite flies above the houses.'], ['🦷', 'I brush my teeth every night.'],
];

export const sentenceBuilderGame: RoundGameDefinition = {
  kind: 'round',
  id: 'sentence-builder',
  buildConfig(params) {
    const V = klgMathVis();
    const PK = klgPlayKit();
    const level = Number(params.get('level')) === 2 ? 2 : 1;
    const BANK = level === 1 ? SHORT : LONG;

    return {
      total: 6,
      subtitle: 'Words in order make a sentence.',
      infoText: '6 questions · no timer',
      instructions:
        'Look at the picture. Tap the words in the right order. Start with the capital letter and finish with the full stop.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1 · short sentences'],
          ['2', 'Level 2 · longer sentences'],
        ]),
      ],
      make(_i, asked) {
        let item: readonly [string, string], tries = 0;
        do {
          item = V.pick(BANK);
        } while (asked.has(item[1]) && ++tries < 30);
        asked.add(item[1]);
        return { emoji: item[0], sentence: item[1], words: item[1].split(' ') };
      },
      render(q: { emoji: string; sentence: string; words: string[] }, ctx) {
        ctx.task('Put the words in order to make a sentence about the picture.');
        const pic = document.createElement('figure');
        pic.className = 'kv-clue';
        pic.setAttribute('role', 'img');
        pic.setAttribute('aria-label', 'A picture for the sentence');
        pic.dataset['sentence'] = q.sentence;
        pic.innerHTML = `<span aria-hidden="true">${q.emoji}</span>`;
        const host = document.createElement('div');
        const tiles = q.words.map((w, idx) => ({ id: String(idx), text: w }));
        const board = PK.buildFromTiles({ host, tiles, slots: q.words.length, joiner: ' ' });
        const hear = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: '🔊 Hear my sentence',
        });
        hear.setAttribute('aria-label', 'Hear my sentence');
        hear.addEventListener('click', () => ctx.say(board.value()));
        const clear = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: 'Start again',
        });
        clear.addEventListener('click', () => board.reset());
        const check = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: 'Check ✓',
        });
        check.setAttribute('aria-label', 'Check my sentence');
        check.addEventListener('click', () => {
          if (!board.isFull()) return ctx.hint('Use every word tile.');
          if (board.value() === q.sentence) {
            ctx.say(q.sentence);
            ctx.right(`“${q.sentence}” It starts with a capital letter and ends with a full stop.`);
            check.disabled = clear.disabled = true;
          } else if (!ctx.firstTry()) {
            ctx.reveal(`The sentence is: “${q.sentence}”`);
            check.disabled = clear.disabled = true;
          } else {
            ctx.wrong(
              'Read it aloud. Does it sound right? Remember the capital letter comes first and the full stop comes last.',
            );
            board.reset();
          }
        });
        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        bar.append(hear, clear, check);
        ctx.stage.append(pic, host, bar);
      },
    };
  },
};
