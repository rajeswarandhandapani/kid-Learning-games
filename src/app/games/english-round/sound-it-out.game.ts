import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, klgPlayKit, mkBtn } from '../round-helpers';

const WORDS_1 = [
  'cat', 'hat', 'bat', 'rat', 'can', 'man', 'pan', 'van', 'cap', 'map', 'nap', 'bag',
  'bed', 'hen', 'pen', 'net', 'pet', 'jet', 'pig', 'pin', 'lip', 'dog', 'log', 'pot',
  'mug', 'bug', 'hug', 'sun', 'run', 'bun', 'nut', 'hut',
] as const;

const WORDS_2 = [
  'frog', 'flag', 'ship', 'chip', 'drum', 'crab', 'sock', 'bell', 'ring', 'king', 'shell', 'cloud',
] as const;

const CONSONANTS = 'bcdfghjklmnprstw'.split('');
const VOWELS = 'aeiou'.split('');

function sounds(word: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < word.length; i++) {
    const pair = word.slice(i, i + 2);
    if (['sh', 'ch', 'th', 'ck', 'ng', 'll'].includes(pair)) {
      out.push(pair);
      i++;
    } else {
      out.push(word[i]);
    }
  }
  return out;
}

export const soundItOutGame: RoundGameDefinition = {
  kind: 'round',
  id: 'sound-it-out',
  buildConfig(params) {
    const V = klgMathVis();
    const P = (window as any).KlgWordPics;
    const PK = klgPlayKit();
    const level = Number(params.get('level')) === 2 ? 2 : 1;
    const WORDS: readonly string[] = level === 1 ? WORDS_1 : WORDS_2;

    return {
      total: 8,
      subtitle: 'c – a – t. What word is it?',
      infoText: '8 questions · no timer',
      instructions:
        'Sound out the letters one at a time, then find the picture. Or look at a picture and build its word from letter tiles.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1 · 3-letter words'],
          ['2', 'Level 2 · longer words'],
        ]),
      ],
      make(_i, asked) {
        let word: string, kind: 'blend' | 'build', tries = 0;
        do {
          word = V.pick(WORDS);
          kind = V.pick(['blend', 'build']);
        } while (asked.has(word) && ++tries < 30);
        asked.add(word);
        return { word, kind };
      },
      render(q: { word: string; kind: 'blend' | 'build' }, ctx) {
        const parts = sounds(q.word);
        if (q.kind === 'blend') {
          ctx.task('Sound it out. What word do the letters make?');
          const row = document.createElement('div');
          row.className = 'kv-letters';
          row.setAttribute('role', 'img');
          row.setAttribute('aria-label', 'Letters: ' + parts.join(', '));
          row.dataset['word'] = q.word;
          parts.forEach((p, idx) => {
            const s = document.createElement('span');
            s.className = 'kv-letter';
            s.textContent = p;
            s.style.animationDelay = idx * 0.35 + 's';
            row.appendChild(s);
          });
          const hear = mkBtn('🔊 Say the word', 'Hear the whole word', () => ctx.say(q.word));
          const others: string[] = V.shuffle(
            WORDS.filter((w) => w !== q.word && P.has(w) && w[0] !== q.word[0]),
          ).slice(0, 3);
          const choices: string[] = V.shuffle([q.word, ...others]);
          const bar = document.createElement('div');
          bar.className = 'kv-controls';
          choices.forEach((w) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'kv-btn kv-picbtn';
            b.dataset['word'] = w;
            b.setAttribute('aria-label', w);
            b.innerHTML = `<span style="font-size:2.6rem" aria-hidden="true">${P.pic(w)}</span>`;
            b.addEventListener('click', () => {
              if (w === q.word) {
                ctx.say(q.word);
                ctx.right(`${parts.join(' – ')} makes ${q.word}.`);
                bar.querySelectorAll('button').forEach((x) => (x.disabled = true));
              } else {
                b.disabled = true;
                ctx.wrong('Blend the sounds together, one after the other.');
              }
            });
            bar.appendChild(b);
          });
          ctx.stage.append(row, hear, bar);
        } else {
          ctx.task('Look at the picture. Spell the word with the letters.');
          const pic = document.createElement('figure');
          pic.className = 'kv-clue';
          pic.setAttribute('role', 'img');
          pic.setAttribute('aria-label', 'Picture of the word to spell');
          pic.dataset['word'] = q.word;
          pic.innerHTML = `<span aria-hidden="true">${P.pic(q.word)}</span>`;
          const spare: string =
            q.word.length < 4
              ? V.pick(VOWELS.concat(CONSONANTS).filter((c) => !q.word.includes(c)))
              : V.pick(CONSONANTS.filter((c) => !q.word.includes(c)));
          const tiles = parts.concat(spare).map((t, idx) => ({ id: String(idx), text: t }));
          const host = document.createElement('div');
          const board = PK.buildFromTiles({ host, tiles, slots: parts.length, joiner: '' });
          const hear = mkBtn('🔊 Say the word', 'Hear the word', () => ctx.say(q.word));
          const clear = mkBtn('Start again', 'Clear the letters', () => board.reset());
          const check = mkBtn(
            'Check ✓',
            'Check my word',
            () => {
              if (!board.isFull()) return ctx.hint('Fill every box with a letter.');
              if (board.value() === q.word) {
                ctx.say(q.word);
                ctx.right(`${parts.join(' – ')} spells ${q.word}.`);
                check.disabled = clear.disabled = true;
              } else if (!ctx.firstTry()) {
                ctx.reveal(`The word is ${q.word}: ${parts.join(' – ')}.`);
                check.disabled = clear.disabled = true;
              } else {
                ctx.wrong('Not yet. Say the word slowly and listen for each sound.');
                board.reset();
              }
            },
            'primary',
          );
          const bar = document.createElement('div');
          bar.className = 'kv-controls';
          bar.append(hear, clear, check);
          ctx.stage.append(pic, host, bar);
        }
      },
    };
  },
};
