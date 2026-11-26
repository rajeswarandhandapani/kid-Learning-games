import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, levelParam, mkBtn } from '../round-helpers';

const WORDS = { h: 'hundred flat', t: 'ten rod', o: 'one cube' } as const;
const CLASS = { h: 'kv-flat', t: 'kv-rod', o: 'kv-cube' } as const;
type PlaceKey = 'h' | 't' | 'o';

const value = (c: { h: number; t: number; o: number }) => c.h * 100 + c.t * 10 + c.o;
const parts = (n: number) => ({ h: Math.floor(n / 100), t: Math.floor(n / 10) % 10, o: n % 10 });
const same = (a: { h: number; t: number; o: number }, b: { h: number; t: number; o: number }) =>
  a.h === b.h && a.t === b.t && a.o === b.o;

export const blockBuilderGame: RoundGameDefinition = {
  kind: 'round',
  id: 'block-builder',
  buildConfig(params) {
    const V = klgMathVis();
    const KlgBlocks = (window as any).KlgBlocks;
    const level = levelParam(params, [1, 3], 2);
    const MAX = level === 1 ? 99 : 999;
    const KINDS = level === 1 ? ['build', 'build', 'read'] : level === 2 ? ['build', 'read', 'trade'] : ['build', 'trade', 'trade', 'read'];

    function workspace(counts: { h: number; t: number; o: number }, onChange: () => void) {
      const box = document.createElement('div');
      box.className = 'kv-blocks kv-work';
      box.setAttribute('aria-live', 'polite');
      function paint() {
        box.replaceChildren();
        (['h', 't', 'o'] as const).forEach((k: PlaceKey) => {
          const group = document.createElement('div');
          group.className = 'kv-bgroup kv-col-' + k;
          for (let i = 0; i < counts[k]; i++) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'kv-b ' + CLASS[k] + ' kv-removable';
            b.setAttribute('aria-label', `Take away a ${WORDS[k]}`);
            b.addEventListener('click', () => {
              counts[k] -= 1;
              paint();
              onChange();
            });
            group.appendChild(b);
          }
          box.appendChild(group);
        });
        box.dataset['h'] = String(counts.h);
        box.dataset['t'] = String(counts.t);
        box.dataset['o'] = String(counts.o);
        box.dataset['value'] = String(value(counts));
        if (!value(counts)) box.textContent = 'No blocks yet';
      }
      paint();
      return { box, paint };
    }

    function renderRead(q: { n: number }, ctx: Parameters<RoundGameDefinition['buildConfig']>[0] extends never ? never : any) {
      ctx.task('What number do the blocks show?');
      const p = parts(q.n);
      const wrong = new Set<number>();
      const cand: number[] = V.shuffle([
        p.o * 100 + p.t * 10 + p.h,
        p.t * 100 + p.h * 10 + p.o,
        q.n + 10,
        q.n - 10,
        q.n + 100,
        q.n - 100,
        q.n + 1,
        q.n - 1,
        p.h + p.t + p.o,
      ]);
      cand.forEach((v) => {
        if (v > 0 && v !== q.n && wrong.size < 3) wrong.add(v);
      });
      const choices: number[] = V.shuffle([q.n, ...wrong]);
      const blocks = KlgBlocks.blocks(q.n, { label: 'Blocks to count' });
      blocks.setAttribute('aria-label', `${p.h} hundred flats, ${p.t} ten rods and ${p.o} one cubes`);
      const bar = document.createElement('div');
      bar.className = 'kv-controls';
      choices.forEach((v) => {
        const b = mkBtn(String(v), `${v}`, () => {
          if (b.dataset['done']) return;
          if (v === q.n) {
            ctx.right(`${p.h} hundreds, ${p.t} tens and ${p.o} ones make ${q.n}.`);
            bar.querySelectorAll('button').forEach((x) => (x.disabled = true));
          } else {
            b.disabled = true;
            ctx.wrong('Count the flats, rods and cubes, then try again.');
          }
        });
        b.dataset['value'] = String(v);
        bar.appendChild(b);
      });
      ctx.stage.append(blocks, bar);
    }

    return {
      total: 8,
      subtitle: 'Build it. Trade it. Read it.',
      infoText: '8 questions · no timer',
      instructions:
        'Tap the + buttons to add blocks, tap a block to take it away. Ten ones can be traded for one ten, and ten tens for one hundred.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · tens & ones'],
          ['2', 'Level 2 · up to 999'],
          ['3', 'Level 3 · trading up'],
        ]),
      ],
      make(_i, asked) {
        const kind = V.pick(KINDS);
        let n: number, tries = 0;
        do {
          n =
            kind === 'trade'
              ? level === 3
                ? V.rand(100, 459)
                : V.rand(12, 99)
              : V.rand(level === 1 ? 11 : 101, MAX);
        } while (asked.has(kind + n) && ++tries < 30);
        asked.add(kind + n);
        return { kind, n };
      },
      render(q: { kind: string; n: number }, ctx) {
        const target = parts(q.n);
        if (q.kind === 'read') return renderRead(q, ctx);

        let counts = { h: 0, t: 0, o: 0 };
        if (q.kind === 'trade') {
          if (level === 3 && target.h >= 1) {
            const k = V.rand(0, 1);
            counts = { h: target.h - 1, t: target.t + 10 - k, o: target.o + 10 * k };
          } else {
            const k = V.rand(1, Math.min(2, target.t));
            counts = { h: target.h, t: target.t - k, o: target.o + 10 * k };
          }
        }
        ctx.task(
          q.kind === 'trade'
            ? `Trade blocks so ${q.n} uses the fewest blocks.`
            : `Build the number ${q.n} with blocks.`,
        );
        const status = document.createElement('div');
        status.className = 'kv-readout';
        const tradeOnes = mkBtn('10 ones → 1 ten', 'Trade ten ones for one ten', () => {
          if (counts.o >= 10) {
            counts.o -= 10;
            counts.t += 1;
            ws.paint();
            update();
          }
        });
        const tradeTens = mkBtn('10 tens → 1 hundred', 'Trade ten tens for one hundred', () => {
          if (counts.t >= 10) {
            counts.t -= 10;
            counts.h += 1;
            ws.paint();
            update();
          }
        });
        function update() {
          status.textContent =
            q.kind === 'trade'
              ? `${counts.h} hundreds, ${counts.t} tens, ${counts.o} ones`
              : `You have ${value(counts)}`;
          tradeOnes.disabled = counts.o < 10;
          tradeTens.disabled = counts.t < 10;
        }
        const ws = workspace(counts, update);
        const add = (k: PlaceKey) => () => {
          if (value(counts) < 1000 && counts[k] < 30) {
            counts[k] += 1;
            ws.paint();
            update();
          }
        };
        const take = (k: PlaceKey) => () => {
          if (counts[k] > 0) {
            counts[k] -= 1;
            ws.paint();
            update();
          }
        };
        const addBar = document.createElement('div');
        addBar.className = 'kv-controls';
        if (level > 1) addBar.append(mkBtn('+ 100', 'Add a hundred flat', add('h')));
        addBar.append(mkBtn('+ 10', 'Add a ten rod', add('t')), mkBtn('+ 1', 'Add a one cube', add('o')));
        if (level > 1) addBar.append(mkBtn('− 100', 'Take away a hundred flat', take('h')));
        addBar.append(mkBtn('− 10', 'Take away a ten rod', take('t')), mkBtn('− 1', 'Take away a one cube', take('o')));
        const tradeBar = document.createElement('div');
        tradeBar.className = 'kv-controls';
        tradeBar.append(tradeOnes);
        if (level > 1) tradeBar.append(tradeTens);
        const check = mkBtn(
          'Check ✓',
          'Check my blocks',
          () => {
            const fewest = same(counts, target);
            const lock = () => {
              check.disabled = true;
              ctx.stage.querySelectorAll('button').forEach((b) => {
                if (b !== check) b.disabled = true;
              });
            };
            if (fewest) {
              ctx.right(`${target.h} hundreds, ${target.t} tens and ${target.o} ones make ${q.n}.`);
              lock();
            } else if (!ctx.firstTry()) {
              Object.assign(counts, target);
              ws.paint();
              update();
              ctx.reveal(`${q.n} is ${target.h} hundreds, ${target.t} tens and ${target.o} ones.`);
              lock();
            } else if (value(counts) === q.n) {
              ctx.wrong('The number is right, but you can use fewer blocks. Trade 10 small blocks for 1 bigger block.');
            } else if (value(counts) < q.n) {
              ctx.wrong(`You have ${value(counts)}. You need ${q.n - value(counts)} more.`);
            } else {
              ctx.wrong(`You have ${value(counts)}. That is ${value(counts) - q.n} too many.`);
            }
          },
          'primary',
        );
        const row = document.createElement('div');
        row.className = 'kv-controls';
        row.append(check);
        ctx.stage.append(ws.box, status, addBar, tradeBar, row);
        update();
      },
    };
  },
};
