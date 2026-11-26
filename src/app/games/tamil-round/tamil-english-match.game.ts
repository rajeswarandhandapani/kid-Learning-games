import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis } from '../round-helpers';

interface TamilWord {
  tamil: string;
  english: string;
  emoji: string;
  cat: string;
}

export const tamilEnglishMatchGame: RoundGameDefinition = {
  kind: 'round',
  id: 'tamil-english-match',
  buildConfig(params) {
    const V = klgMathVis();
    const A = (window as any).KlgTamilAudio;
    const wordsBank: TamilWord[] = (window as any).TAMIL_WORDS || [];
    const level = Number(params.get('level')) === 1 ? 1 : 2;
    const cats = [...new Set(wordsBank.map((w) => w.cat))].filter(
      (c) => wordsBank.filter((w) => w.cat === c).length >= 4,
    );
    const say = (w: string) => {
      if (A) A.say(w);
    };

    return {
      total: 5,
      subtitle: 'Tamil word ↔ picture ↔ English word.',
      infoText: '5 questions · no timer',
      instructions: 'Tap a Tamil word, then tap the picture or English word it matches. Matched pairs stay green.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · match to pictures'],
          ['2', 'Level 2 · match to English words'],
        ]),
      ],
      make(_i, asked) {
        let cat: string, tries = 0;
        do {
          cat = V.pick(cats);
        } while (asked.has(cat) && ++tries < 20 && asked.size < cats.length);
        asked.add(cat);
        const pool = wordsBank.filter((w) => w.cat === cat);
        const chosen: TamilWord[] = [];
        V.shuffle(pool.slice()).forEach((w: TamilWord) => {
          if (chosen.length < 4 && !chosen.some((c) => c.english === w.english || c.emoji === w.emoji)) {
            chosen.push(w);
          }
        });
        return { cat, words: chosen };
      },
      render(q: { cat: string; words: TamilWord[] }, ctx) {
        ctx.task('Tap a Tamil word, then tap the ' + (level === 1 ? 'picture' : 'English word') + ' that matches it.');
        let selected: TamilWord | null = null;
        let matched = 0;
        const board = document.createElement('div');
        board.className = 'kv-matchboard';
        const left = document.createElement('div');
        const right = document.createElement('div');
        left.className = right.className = 'kv-matchcol';
        left.setAttribute('role', 'group');
        left.setAttribute('aria-label', 'Tamil words');
        right.setAttribute('role', 'group');
        right.setAttribute('aria-label', level === 1 ? 'Pictures' : 'English words');

        const lefts: HTMLButtonElement[] = V.shuffle(q.words.slice()).map((w: TamilWord) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-btn kv-matchcell tamil-glyph';
          b.textContent = w.tamil;
          b.dataset['english'] = w.english;
          b.addEventListener('click', () => {
            if (b.classList.contains('done')) return;
            lefts.forEach((x) => x.classList.remove('sel'));
            selected = w;
            b.classList.add('sel');
            say(w.tamil);
          });
          left.appendChild(b);
          return b;
        });

        V.shuffle(q.words.slice()).forEach((w: TamilWord) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-btn kv-matchcell';
          b.dataset['english'] = w.english;
          if (level === 1) {
            b.innerHTML = `<span style="font-size:2.2rem" aria-hidden="true">${w.emoji}</span>`;
            b.setAttribute('aria-label', w.english);
          } else {
            b.textContent = w.english;
          }
          b.addEventListener('click', () => {
            if (b.classList.contains('done')) return;
            if (!selected) return ctx.hint('Tap a Tamil word first.');
            if (selected.english === w.english) {
              const mate = lefts.find((x) => x.dataset['english'] === w.english);
              [b, mate].forEach((x) => {
                if (!x) return;
                x.classList.remove('sel');
                x.classList.add('done');
                x.setAttribute('aria-disabled', 'true');
              });
              say(w.tamil);
              selected = null;
              matched += 1;
              if (matched === q.words.length) {
                ctx.right(q.words.map((x) => `${x.tamil} = ${x.english}`).join(', ') + '.');
              }
            } else {
              b.classList.add('pk-shake');
              setTimeout(() => b.classList.remove('pk-shake'), 400);
              ctx.wrong('Not that one. Listen to the Tamil word again, then try another.');
              lefts.forEach((x) => x.classList.remove('sel'));
              selected = null;
            }
          });
          right.appendChild(b);
        });

        board.append(left, right);
        board.dataset['pairs'] = JSON.stringify(q.words.map((w) => [w.tamil, w.english]));
        ctx.stage.append(board);
      },
    };
  },
};
