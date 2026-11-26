import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, klgPlayKit, levelParam } from '../round-helpers';

const ORDER_POOL = [
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [3, 4],
  [1, 6],
  [5, 6],
  [3, 8],
  [5, 8],
  [1, 8],
  [2, 5],
  [3, 5],
] as const;

export const fractionPizzaGame: RoundGameDefinition = {
  kind: 'round',
  id: 'fraction-pizza',
  buildConfig(params) {
    const V = klgMathVis();
    const F = (window as any).KlgFracVis;
    const PK = klgPlayKit();
    const level = levelParam(params, [1, 3], 2);
    const DENOMS = level === 1 ? [2, 4] : level === 2 ? [2, 3, 4, 6, 8] : [3, 4, 5, 6, 8, 10, 12];
    const KINDS = level === 1 ? ['shade'] : level === 2 ? ['shade', 'shade', 'equal'] : ['shade', 'equal', 'order'];

    const pizza = (fig: HTMLElement) => {
      fig.classList.add('kv-pizza');
      return fig;
    };
    const word = (n: number, d: number) => F.say(n, d);

    function makeOrder() {
      for (;;) {
        const picks: Array<readonly [number, number]> = V.shuffle([...ORDER_POOL]).slice(0, 3);
        const values = picks.map(([n, d]) => n / d);
        if (new Set(values.map((v) => v.toFixed(4))).size === 3) return picks;
      }
    }

    function renderOrder(q: { items: Array<[number, number]> }, ctx: any) {
      ctx.task('Put the pizzas in order, smallest to biggest. Tap them one by one.');
      const host = document.createElement('div');
      const cards = q.items.map(([n, d], idx) => ({
        id: String(idx),
        node: () => pizza(F.pie(n, d, { label: `A pizza with ${n} of ${d} slices shaded` })),
        label: `Pizza with ${n} of ${d} slices shaded`,
      }));
      const order = q.items
        .map((_v, idx) => idx)
        .sort((a, b) => q.items[a][0] / q.items[a][1] - q.items[b][0] / q.items[b][1])
        .map(String);
      const board = PK.orderCards({ host, cards, order });
      const bar = document.createElement('div');
      bar.className = 'kv-controls';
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
      check.setAttribute('aria-label', 'Check the order');
      check.addEventListener('click', () => {
        if (!board.isFull()) return ctx.hint('Put all three pizzas in the boxes first.');
        if (board.check()) {
          ctx.right('Smallest to biggest: ' + order.map((id) => q.items[Number(id)].join('/')).join(' < ') + '.');
          check.disabled = clear.disabled = true;
        } else if (!ctx.firstTry()) {
          ctx.reveal('The right order is ' + order.map((id) => q.items[Number(id)].join('/')).join(' < ') + '.');
          check.disabled = clear.disabled = true;
        } else {
          ctx.wrong('Not quite. Look at how much of each pizza is shaded.');
        }
      });
      bar.append(clear, check);
      ctx.stage.append(host, bar);
    }

    return {
      total: 6,
      subtitle: 'Cut it, shade it, compare it.',
      infoText: '6 questions · no timer',
      instructions:
        'Tap pizza slices to shade the fraction you are asked for. Later, find an equal fraction and put pizzas in order from smallest to biggest.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · halves & quarters'],
          ['2', 'Level 2 · shade & match'],
          ['3', 'Level 3 · shade, match & order'],
        ]),
      ],
      make(_i, asked) {
        const kind = V.pick(KINDS);
        if (kind === 'order') return { kind, items: makeOrder() };
        let d: number, n: number, k = 1, key: string, tries = 0;
        do {
          d = V.pick(kind === 'equal' ? [2, 3, 4].filter((x) => DENOMS.includes(x) || level >= 2) : DENOMS);
          n = V.rand(1, d - 1);
          k = kind === 'equal' ? V.pick(d <= 3 ? [2, 3, 4] : [2]) : 1;
          key = `${kind}:${n}/${d}x${k}`;
        } while (asked.has(key) && ++tries < 40);
        asked.add(key);
        return { kind, n, d, k };
      },
      render(q: any, ctx) {
        if (q.kind === 'order') return renderOrder(q, ctx);
        const slices = q.d * q.k;
        const need = q.n * q.k;
        const live = pizza(F.shadeable(slices)) as HTMLElement & { clear(): void; shaded(): number };
        if (q.kind === 'equal') {
          ctx.task(`Shade the same amount of pizza as ${word(q.n, q.d)}.`);
          ctx.stage.append(pizza(F.pie(q.n, q.d, { label: `A pizza with ${q.n} of ${q.d} slices shaded` })));
        } else {
          ctx.task(`Shade ${q.n}/${q.d} of the pizza (${word(q.n, q.d)}).`);
        }
        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        const clear = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: 'Clear',
        });
        clear.addEventListener('click', () => live.clear());
        const check = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: 'Check ✓',
        });
        check.setAttribute('aria-label', 'Check my pizza');
        check.addEventListener('click', () => {
          const shaded = live.shaded();
          if (shaded * q.d === q.n * slices) {
            ctx.right(
              `${shaded} of ${slices} slices is ${q.kind === 'equal' ? 'the same as ' + q.n + '/' + q.d : q.n + '/' + q.d}.`,
            );
            check.disabled = clear.disabled = true;
          } else if (!ctx.firstTry()) {
            const sliceEls = live.querySelectorAll('.kv-slice');
            for (let s = 0; s < need; s++) sliceEls[s]?.classList.add('on');
            ctx.reveal(
              `${need} of ${slices} slices makes ${q.kind === 'equal' ? 'the same amount as ' : ''}${q.n}/${q.d}.`,
            );
            check.disabled = clear.disabled = true;
          } else {
            ctx.wrong(
              shaded === 0
                ? 'Tap the slices to shade them.'
                : shaded * q.d > q.n * slices
                  ? 'That is too much. Take a slice away.'
                  : 'A little more. Shade another slice.',
            );
          }
        });
        bar.append(clear, check);
        ctx.stage.append(live, bar);
      },
    };
  },
};
