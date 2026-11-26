import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, levelParam, mkBtn } from '../round-helpers';

const THINGS = ['✏️', '🖍️', '🥕', '🪥', '🔑', '🍴', '🪁', '🐛'] as const;
const OBJECTS = [
  ['🍎', 'apple'],
  ['🧸', 'bear'],
  ['📖', 'book'],
  ['⚽', 'ball'],
  ['🥔', 'potato'],
  ['🍌', 'banana'],
] as const;

const bar = (...nodes: HTMLElement[]) => {
  const d = document.createElement('div');
  d.className = 'kv-controls';
  d.append(...nodes);
  return d;
};

export const measureLabGame: RoundGameDefinition = {
  kind: 'round',
  id: 'measure-lab',
  buildConfig(params) {
    const V = klgMathVis();
    const MV = (window as any).KlgMeasureVis;
    const level = levelParam(params, [1, 3], 2);

    function renderRuler(q: { len: number; emoji: string }, ctx: any) {
      ctx.task(`First guess: about how long is the ${q.emoji}?`);
      const max = level === 1 ? 11 : 17;
      const ruler = MV.ruler(q.len, {
        unit: 'cm',
        emoji: q.emoji,
        max,
        marker: true,
        label: `A ${q.emoji} lined up on a ruler. Move the marker to its end.`,
      });
      const guesses: number[] = (
        V.shuffle([...new Set([Math.max(1, Math.round(q.len / 2)), q.len, Math.round(q.len * 2)])]) as number[]
      )
        .filter((g) => g !== q.len)
        .slice(0, 2)
        .concat(q.len);
      const guessBar = bar();
      const measure = document.createElement('div');
      measure.hidden = true;
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = String(max - 1);
      slider.step = '1';
      slider.value = '0';
      slider.className = 'kv-slider';
      slider.setAttribute('aria-label', 'Marker position in centimetres');

      V.shuffle(guesses).forEach((g: number) => {
        const b = mkBtn(`${g} cm`, `About ${g} centimetres`, () => {
          guessBar.querySelectorAll('button').forEach((x) => (x.disabled = true));
          const d = Math.abs(g - q.len);
          ctx.hint(
            d === 0 ? 'A very good guess!' : 'Thanks for guessing. Now measure to find out.',
            'good',
          );
          measure.hidden = false;
          ctx.task(`Now measure it: slide the marker to the end of the ${q.emoji}.`);
          slider.focus();
        });
        b.dataset['guess'] = String(g);
        guessBar.appendChild(b);
      });

      const read = document.createElement('div');
      read.className = 'kv-readout';
      read.textContent = '0 cm';
      slider.addEventListener('input', () => {
        ruler.setMarker(Number(slider.value));
        read.textContent = slider.value + ' cm';
      });
      const check = mkBtn(
        'Check ✓',
        'Check my measurement',
        () => {
          const v = Number(slider.value);
          if (v === q.len) {
            ctx.right(`The ${q.emoji} is ${q.len} cm long.`);
            check.disabled = slider.disabled = true;
          } else if (!ctx.firstTry()) {
            slider.value = String(q.len);
            ruler.setMarker(q.len);
            read.textContent = q.len + ' cm';
            ctx.reveal(`It is ${q.len} cm: it starts at 0 and ends at ${q.len}.`);
            check.disabled = slider.disabled = true;
          } else {
            ctx.wrong(
              v < q.len
                ? 'The marker is before the end of the object. Slide it further.'
                : 'The marker is past the end. Slide it back a little.',
            );
          }
        },
        'primary',
      );
      measure.append(slider, read, bar(check));
      ctx.stage.append(ruler, guessBar, measure);
    }

    function renderBalance(q: { w: number; item: readonly [string, string] }, ctx: any) {
      ctx.task(`Add weights to balance the ${q.item[1]}.`);
      const sizes = level === 1 ? [1, 5] : level === 2 ? [1, 5, 10] : [1, 5, 10, 50];
      const added: number[] = [];
      const view = document.createElement('div');
      const total = document.createElement('div');
      total.className = 'kv-readout';
      const buttons = bar();
      let done = false;
      function paint() {
        const sum = added.reduce((a, b) => a + b, 0);
        const pic = MV.balance(q.w, sum, {
          leftEmoji: q.item[0],
          rightEmoji: '⚖️',
          label:
            sum === q.w
              ? 'The scale is balanced'
              : sum < q.w
                ? 'The scale tips down on the side with the ' + q.item[1]
                : 'The scale tips down on the weights side',
        });
        view.replaceChildren(pic);
        pic.dataset.sum = String(sum);
        total.textContent = `Weights: ${sum} g`;
        total.dataset['sum'] = String(sum);
        if (!done && sum === q.w) {
          done = true;
          ctx.right(`${q.w} g balances the ${q.item[1]}.`);
          buttons.querySelectorAll('button').forEach((b) => (b.disabled = true));
        }
      }
      sizes.forEach((g) =>
        buttons.appendChild(
          mkBtn(`+ ${g} g`, `Add a ${g} gram weight`, () => {
            if (!done) {
              added.push(g);
              paint();
            }
          }),
        ),
      );
      buttons.appendChild(
        mkBtn('↺ Undo', 'Take off the last weight', () => {
          if (!done) {
            added.pop();
            paint();
          }
        }),
      );
      const tag = document.createElement('div');
      tag.className = 'kv-readout';
      tag.textContent = `${q.item[0]} weighs ${q.w} g`;
      tag.dataset['weight'] = String(q.w);
      const help = mkBtn('Show me', 'Show me the answer', () => {
        if (done) return;
        added.length = 0;
        let rest = q.w;
        [...sizes]
          .sort((a, b) => b - a)
          .forEach((g) => {
            while (rest >= g) {
              added.push(g);
              rest -= g;
            }
          });
        done = true;
        paint();
        ctx.reveal(`${added.join(' + ')} = ${q.w} g.`);
        buttons.querySelectorAll('button').forEach((b) => (b.disabled = true));
      });
      ctx.stage.append(tag, view, total, buttons, bar(help));
      paint();
    }

    function renderJug(q: { max: number; target: number }, ctx: any) {
      ctx.task(`Pour the water to ${q.target} mL.`);
      const step = level === 1 ? 100 : 50;
      let fill = 0;
      const view = document.createElement('div');
      const read = document.createElement('div');
      read.className = 'kv-readout';
      function paint() {
        const pic = MV.jug(fill, q.max, {
          unit: 'mL',
          label: `A measuring jug filled to ${fill} mL out of ${q.max}`,
        });
        view.replaceChildren(pic);
        pic.dataset.fill = String(fill);
        read.textContent = `${fill} mL`;
      }
      const plus = mkBtn(`+ ${step} mL`, `Pour ${step} millilitres more`, () => {
        if (fill + step <= q.max) {
          fill += step;
          paint();
        }
      });
      const minus = mkBtn(`− ${step} mL`, `Pour ${step} millilitres out`, () => {
        if (fill - step >= 0) {
          fill -= step;
          paint();
        }
      });
      const check = mkBtn(
        'Check ✓',
        'Check the jug',
        () => {
          if (fill === q.target) {
            ctx.right(`The water is at ${q.target} mL.`);
            [plus, minus, check].forEach((b) => (b.disabled = true));
          } else if (!ctx.firstTry()) {
            fill = q.target;
            paint();
            ctx.reveal(`Here is ${q.target} mL.`);
            [plus, minus, check].forEach((b) => (b.disabled = true));
          } else {
            ctx.wrong(
              fill < q.target
                ? 'The water is below the line. Pour some more.'
                : 'That is too much. Pour a little out.',
            );
          }
        },
        'primary',
      );
      ctx.stage.append(view, read, bar(minus, plus, check));
      paint();
    }

    return {
      total: 6,
      subtitle: 'Estimate, then measure.',
      infoText: '6 questions · no timer',
      instructions:
        'Slide the marker to the end of the object, add weights until the scale balances, or pour the jug to the line you are asked for.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · small whole numbers'],
          ['2', 'Level 2 · bigger measures'],
          ['3', 'Level 3 · between the marks'],
        ]),
      ],
      make(_i, asked) {
        let kind: string, key: string, tries = 0, q: Record<string, unknown>;
        do {
          kind = V.pick(['ruler', 'balance', 'jug']);
          if (kind === 'ruler') {
            q = { kind, len: level === 1 ? V.rand(2, 10) : V.rand(3, 16), emoji: V.pick(THINGS) };
          } else if (kind === 'balance') {
            q = {
              kind,
              w: level === 1 ? V.rand(2, 9) : level === 2 ? V.rand(11, 47) : V.rand(30, 95),
              item: V.pick(OBJECTS),
            };
          } else {
            const max = level === 1 ? 400 : 1000;
            const marks =
              level === 3
                ? [...Array(19)].map((_, k) => (k + 1) * 50).filter((v) => v % 250 !== 0)
                : [1, 2, 3].map((k) => (k * max) / 4);
            q = { kind, max, target: V.pick(marks) };
          }
          key = JSON.stringify(q);
        } while (asked.has(key) && ++tries < 30);
        asked.add(key);
        return q;
      },
      render(q: any, ctx) {
        if (q.kind === 'ruler') return renderRuler(q, ctx);
        if (q.kind === 'balance') return renderBalance(q, ctx);
        return renderJug(q, ctx);
      },
    };
  },
};
