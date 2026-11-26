import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, levelParam } from '../round-helpers';

function counters(n: number, emoji: string): HTMLElement {
  const box = document.createElement('span');
  box.className = 'nb-counters';
  box.textContent = emoji.repeat(n);
  return box;
}

export const numberBondsGame: RoundGameDefinition = {
  kind: 'round',
  id: 'number-bonds',
  buildConfig(params) {
    const V = klgMathVis();
    const level = levelParam(params, [1, 3], 2);

    return {
      total: 8,
      subtitle: 'Two parts make a whole.',
      infoText: '8 questions · no timer',
      instructions: 'Look at the whole and the part. Tap the missing part.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Up to 10'],
          ['2', 'Up to 20'],
          ['3', 'Tens to 100'],
        ]),
      ],
      make(_i, asked) {
        let whole: number, a: number, b: number, hide: 'b' | 'whole', tries = 0;
        do {
          if (level === 3) {
            whole = V.rand(3, 10) * 10;
            a = V.rand(1, whole / 10 - 1) * 10;
          } else {
            whole = level === 1 ? V.rand(3, 10) : V.rand(11, 20);
            a = V.rand(1, whole - 1);
          }
          b = whole - a;
          hide = V.pick(['b', 'b', 'b', 'whole']);
        } while (asked.has(whole + '-' + a + hide) && ++tries < 40);
        asked.add(whole + '-' + a + hide);
        const answer = hide === 'whole' ? whole : b;
        const step = level === 3 ? 10 : 1;
        const wrong = new Set<number>();
        for (const c of V.shuffle([answer + step, answer - step, answer + 2 * step, answer - 2 * step, answer + 3 * step, a])) {
          if (c > 0 && c !== answer && wrong.size < 3) wrong.add(c);
        }
        return { whole, a, b, hide, answer, choices: V.shuffle([answer, ...wrong]) };
      },
      render(q: { whole: number; a: number; b: number; hide: 'b' | 'whole'; answer: number; choices: number[] }, ctx) {
        ctx.task(q.hide === 'whole' ? `${q.a} and ${q.b} make what?` : `${q.a} and what make ${q.whole}?`);
        const bond = document.createElement('figure');
        bond.className = 'nb-bond';
        bond.setAttribute('role', 'img');
        bond.setAttribute(
          'aria-label',
          q.hide === 'whole'
            ? `A number bond. The parts are ${q.a} and ${q.b}. The whole is hidden.`
            : `A number bond. The whole is ${q.whole}. One part is ${q.a}. The other part is hidden.`,
        );
        bond.dataset['whole'] = String(q.whole);
        bond.dataset['a'] = String(q.a);
        bond.dataset['b'] = String(q.b);
        const circle = (text: string, cls: string, emoji?: string, n?: number) => {
          const c = document.createElement('div');
          c.className = 'nb-circle ' + cls;
          c.append(Object.assign(document.createElement('b'), { textContent: text }));
          if (emoji && level < 3 && n) c.append(counters(n, emoji));
          return c;
        };
        const hiddenWhole = q.hide === 'whole';
        const hiddenB = q.hide === 'b';
        const top = circle(hiddenWhole ? '?' : String(q.whole), 'nb-whole');
        const left = circle(String(q.a), 'nb-part', '🔵', q.a);
        const right = circle(hiddenB ? '?' : String(q.b), 'nb-part', hiddenB ? '' : '🟠', q.b);
        const parts = document.createElement('div');
        parts.className = 'nb-parts';
        parts.append(left, right);
        bond.append(top, parts);

        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        const lock = () => bar.querySelectorAll('button').forEach((b) => (b.disabled = true));
        q.choices.forEach((c) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-btn kv-answer';
          b.dataset['answer'] = String(c);
          if (c === q.answer) b.dataset['right'] = '1';
          b.textContent = String(c);
          b.addEventListener('click', () => {
            if (c === q.answer) {
              lock();
              ctx.right(`${q.a} + ${q.b} = ${q.whole}.`);
            } else {
              b.disabled = true;
              ctx.wrong(
                level < 3
                  ? 'Count the counters, then count on to the whole.'
                  : 'Think in tens: how many more tens make the whole?',
              );
            }
          });
          bar.appendChild(b);
        });
        ctx.stage.append(bond, bar);
      },
    };
  },
};
