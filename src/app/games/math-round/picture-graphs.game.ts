import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, levelParam, mkBtn } from '../round-helpers';

const SETS = [
  { title: 'Favourite fruit', items: [['🍎', 'apples'], ['🍌', 'bananas'], ['🍇', 'grapes'], ['🍓', 'strawberries']] },
  { title: 'Pets', items: [['🐶', 'dogs'], ['🐱', 'cats'], ['🐟', 'fish'], ['🐦', 'birds']] },
  { title: 'Sports', items: [['⚽', 'football'], ['🏀', 'basketball'], ['🎾', 'tennis'], ['🏐', 'volleyball']] },
  { title: 'Toys', items: [['🧸', 'bears'], ['🚗', 'cars'], ['🪁', 'kites'], ['🎈', 'balloons']] },
] as const;

interface GraphRow {
  emoji: string;
  label: string;
  count: number;
}

export const pictureGraphsGame: RoundGameDefinition = {
  kind: 'round',
  id: 'picture-graphs',
  buildConfig(params) {
    const V = klgMathVis();
    const G = (window as any).KlgPictograph;
    const level = levelParam(params, [1, 3], 2);
    const KINDS =
      level === 1 ? ['most', 'count', 'count'] : level === 2 ? ['most', 'count', 'diff', 'count'] : ['most', 'count', 'diff', 'tally'];

    function distinct(n: number, lo: number, hi: number, each: number): number[] {
      const pool: number[] = [];
      for (let v = lo; v <= hi; v += each) pool.push(v);
      return V.shuffle(pool).slice(0, n);
    }

    function renderTally(q: { ask: GraphRow[] }, ctx: any) {
      const [a] = q.ask;
      const n = Math.min(a.count, 16);
      ctx.task(`Count the ${a.emoji}. Make that many tally marks.`);
      const scene = document.createElement('figure');
      scene.className = 'kv-clue';
      scene.setAttribute('role', 'img');
      scene.setAttribute('aria-label', `${n} ${a.label}`);
      scene.dataset['count'] = String(n);
      scene.style.fontSize = '2rem';
      scene.innerHTML = `<span aria-hidden="true">${a.emoji.repeat(n)}</span>`;
      let marks = 0;
      const view = document.createElement('div');
      function paint() {
        const pic = G.tally(marks);
        view.replaceChildren(pic);
        pic.dataset.total = String(marks);
        if (!marks) pic.textContent = 'No marks yet';
      }
      const add = mkBtn('+ 1 mark', 'Add a tally mark', () => {
        if (marks < 20) {
          marks += 1;
          paint();
        }
      });
      const take = mkBtn('− 1 mark', 'Take away a tally mark', () => {
        if (marks > 0) {
          marks -= 1;
          paint();
        }
      });
      const check = mkBtn(
        'Check ✓',
        'Check my tally',
        () => {
          if (marks === n) {
            ctx.right(`${n} tally marks: ${Math.floor(n / 5)} groups of five and ${n % 5} more.`);
            [add, take, check].forEach((x) => (x.disabled = true));
          } else if (!ctx.firstTry()) {
            marks = n;
            paint();
            ctx.reveal(`There are ${n}.`);
            [add, take, check].forEach((x) => (x.disabled = true));
          } else {
            ctx.wrong(
              marks < n
                ? 'You need more tally marks. Count the pictures again.'
                : 'That is too many. Count the pictures again.',
            );
          }
        },
        'primary',
      );
      const bar = document.createElement('div');
      bar.className = 'kv-controls';
      bar.append(take, add, check);
      ctx.stage.append(scene, view, bar);
      paint();
    }

    return {
      total: 8,
      subtitle: 'Count, compare and tally.',
      infoText: '8 questions · no timer',
      instructions: 'Look at the graph and answer questions about it. You can also make your own tally marks.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · picture graphs'],
          ['2', 'Level 2 · plus bar charts'],
          ['3', 'Level 3 · bigger numbers & tallies'],
        ]),
      ],
      make() {
        const kind = V.pick(KINDS);
        const each = level === 3 ? 2 : 1;
        const set = V.pick(SETS);
        const hi = level === 1 ? 6 : level === 2 ? 9 : 16;
        const counts = distinct(4, each, hi, each);
        const rows: GraphRow[] = set.items.map(([emoji, label]: readonly [string, string], idx: number) => ({
          emoji,
          label,
          count: counts[idx],
        }));
        const style = level === 1 ? 'picto' : V.pick(['picto', 'bars']);
        return { kind, set, rows, each, style, ask: V.shuffle(rows.slice()), askMost: Math.random() < 0.5 };
      },
      render(q: { kind: string; set: { title: string }; rows: GraphRow[]; each: number; style: string; ask: GraphRow[]; askMost: boolean }, ctx) {
        const chart =
          q.kind === 'tally'
            ? null
            : q.style === 'bars'
              ? G.barChart(q.rows, { label: `Bar chart of ${q.set.title.toLowerCase()}` })
              : G.pictograph(q.rows, { each: q.each, label: `Picture graph of ${q.set.title.toLowerCase()}` });
        if (chart) {
          chart.setAttribute('aria-label', `${q.set.title}: ` + q.rows.map((r) => `${r.label} ${r.count}`).join(', '));
        }
        const [a, b] = q.ask;
        const title = document.createElement('div');
        title.className = 'kv-readout';
        title.textContent = q.set.title;
        const answerBar = document.createElement('div');
        answerBar.className = 'kv-controls';
        const lock = () => answerBar.querySelectorAll('button').forEach((x) => (x.disabled = true));
        const choose = (value: number, correct: number, why: string) => {
          const bt = mkBtn(String(value), String(value), () => {
            if (value === correct) {
              ctx.right(why);
              lock();
            } else {
              bt.disabled = true;
              ctx.wrong('Look at the graph again.');
            }
          });
          bt.dataset['value'] = String(value);
          answerBar.appendChild(bt);
        };

        if (q.kind === 'most') {
          const most = q.rows.reduce((x, y) => (y.count > x.count ? y : x));
          const fewest = q.rows.reduce((x, y) => (y.count < x.count ? y : x));
          const target = q.askMost ? most : fewest;
          ctx.task(`Which has the ${q.askMost ? 'most' : 'fewest'}?`);
          V.shuffle(q.rows.slice()).forEach((r: GraphRow) => {
            const bt = mkBtn(`${r.emoji} ${r.label}`, r.label, () => {
              if (r.label === target.label) {
                ctx.right(`${target.label} has ${target.count}, the ${q.askMost ? 'most' : 'fewest'}.`);
                lock();
              } else {
                bt.disabled = true;
                ctx.wrong('Compare the rows. Which is ' + (q.askMost ? 'longest' : 'shortest') + '?');
              }
            });
            bt.dataset['value'] = r.label;
            answerBar.appendChild(bt);
          });
          ctx.stage.append(title, chart, answerBar);
        } else if (q.kind === 'count') {
          ctx.task(`How many ${a.label}?`);
          const wrong: number[] = V.shuffle(
            [a.count + q.each, a.count - q.each, a.count + 2 * q.each, a.count + 1].filter(
              (v) => v > 0 && v !== a.count,
            ),
          ).slice(0, 3);
          V.shuffle([a.count, ...new Set(wrong)]).forEach((v: number) =>
            choose(v, a.count, `There ${a.count === 1 ? 'is' : 'are'} ${a.count} ${a.label}.`),
          );
          ctx.stage.append(title, chart, answerBar);
        } else if (q.kind === 'diff') {
          const more = a.count >= b.count ? [a, b] : [b, a];
          const gap = more[0].count - more[1].count;
          ctx.task(`How many more ${more[0].label} than ${more[1].label}?`);
          const wrong: number[] = V.shuffle(
            [gap + 1, gap - 1, more[0].count + more[1].count, gap + 2, more[0].count].filter((v) => v > 0 && v !== gap),
          ).slice(0, 3);
          V.shuffle([gap, ...new Set(wrong)]).forEach((v: number) =>
            choose(v, gap, `${more[0].count} − ${more[1].count} = ${gap}.`),
          );
          ctx.stage.append(title, chart, answerBar);
        } else {
          renderTally(q, ctx);
        }
      },
    };
  },
};
