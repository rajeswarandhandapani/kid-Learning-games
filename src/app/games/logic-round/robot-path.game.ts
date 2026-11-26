import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, levelParam } from '../round-helpers';

const MOVES = {
  up: { dx: 0, dy: -1, arrow: '⬆️', word: 'up' },
  down: { dx: 0, dy: 1, arrow: '⬇️', word: 'down' },
  left: { dx: -1, dy: 0, arrow: '⬅️', word: 'left' },
  right: { dx: 1, dy: 0, arrow: '➡️', word: 'right' },
} as const;
type MoveKey = keyof typeof MOVES;

interface Point {
  x: number;
  y: number;
}

const key = (x: number, y: number) => `${x},${y}`;

function shortest(size: number, start: Point, goal: Point, rocks: Point[]): number | null {
  const blocked = new Set(rocks.map((r) => key(r.x, r.y)));
  let frontier = [start];
  let steps = 0;
  const seen = new Set([key(start.x, start.y)]);
  while (frontier.length) {
    const next: Point[] = [];
    for (const at of frontier) {
      if (at.x === goal.x && at.y === goal.y) return steps;
      for (const m of Object.values(MOVES)) {
        const to = { x: at.x + m.dx, y: at.y + m.dy };
        if (to.x < 0 || to.y < 0 || to.x >= size || to.y >= size) continue;
        if (blocked.has(key(to.x, to.y)) || seen.has(key(to.x, to.y))) continue;
        seen.add(key(to.x, to.y));
        next.push(to);
      }
    }
    frontier = next;
    steps += 1;
  }
  return null;
}

export const robotPathGame: RoundGameDefinition = {
  kind: 'round',
  id: 'robot-path',
  buildConfig(params) {
    const V = klgMathVis();
    const level = levelParam(params, [1, 3], 2);
    const SIZE = ({ 1: 3, 2: 4, 3: 5 } as Record<number, number>)[level];
    const ROCKS = ({ 1: 0, 2: 3, 3: 6 } as Record<number, number>)[level];

    function makePuzzle() {
      const cells: Point[] = [];
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) cells.push({ x, y });
      for (;;) {
        const [start, goal, ...rest] = V.shuffle(cells.slice());
        const rocks = rest.slice(0, ROCKS);
        const best = shortest(SIZE, start, goal, rocks);
        if (best !== null && best >= SIZE - 1) return { size: SIZE, start, goal, rocks, best };
      }
    }

    return {
      total: 6,
      subtitle: 'Plan your steps, then press Go.',
      infoText: '6 questions · no timer',
      instructions: 'Tap the arrows to plan a path. Press Go to watch the robot follow it.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Small grid'],
          ['2', 'With rocks'],
          ['3', 'Bigger maze'],
        ]),
      ],
      make(_i, asked) {
        let q: ReturnType<typeof makePuzzle>, tries = 0;
        do {
          q = makePuzzle();
        } while (asked.has(JSON.stringify(q)) && ++tries < 20);
        asked.add(JSON.stringify(q));
        return q;
      },
      render(q: ReturnType<typeof makePuzzle>, ctx) {
        ctx.task('Plan a path to the star. Then press Go.');
        const limit = q.best + 6;
        const rockSet = new Set(q.rocks.map((r: Point) => key(r.x, r.y)));
        const plan: MoveKey[] = [];

        const grid = document.createElement('div');
        grid.className = 'rp-grid';
        grid.style.setProperty('--rp-size', String(q.size));
        grid.setAttribute('role', 'img');
        grid.dataset['puzzle'] = JSON.stringify(q);
        const describe = (robot: Point) =>
          `A grid ${q.size} squares wide. The robot is at column ${robot.x + 1}, row ${robot.y + 1}. The star is at column ${q.goal.x + 1}, row ${q.goal.y + 1}.` +
          (q.rocks.length
            ? ' Rocks at ' + q.rocks.map((r: Point) => `column ${r.x + 1} row ${r.y + 1}`).join(', ') + '.'
            : '');
        function draw(robot: Point, trail?: Point[]) {
          grid.setAttribute('aria-label', describe(robot));
          grid.dataset['robot'] = key(robot.x, robot.y);
          const path = new Set((trail || []).map((t) => key(t.x, t.y)));
          grid.replaceChildren();
          for (let y = 0; y < q.size; y++) {
            for (let x = 0; x < q.size; x++) {
              const cell = document.createElement('div');
              cell.className = 'rp-cell' + (path.has(key(x, y)) ? ' rp-trail' : '');
              if (x === robot.x && y === robot.y) cell.textContent = '🤖';
              else if (x === q.goal.x && y === q.goal.y) cell.textContent = '⭐';
              else if (rockSet.has(key(x, y))) cell.textContent = '🪨';
              grid.appendChild(cell);
            }
          }
        }
        draw(q.start);

        const planRow = document.createElement('div');
        planRow.className = 'rp-plan';
        planRow.setAttribute('aria-live', 'polite');
        planRow.setAttribute('aria-label', 'Your plan');

        const arrows = document.createElement('div');
        arrows.className = 'kv-controls rp-arrows';
        const undo = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: '↩️ Undo',
        });
        const go = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: '▶️ Go',
          id: 'rp-go',
        });

        const paintPlan = () => {
          planRow.replaceChildren(
            ...plan.map((name) => Object.assign(document.createElement('span'), { textContent: MOVES[name].arrow })),
          );
          if (!plan.length) planRow.textContent = 'Your plan will appear here.';
          planRow.dataset['plan'] = plan.join(',');
          go.disabled = !plan.length;
          undo.disabled = !plan.length;
        };

        (Object.keys(MOVES) as MoveKey[]).forEach((name) => {
          const b = Object.assign(document.createElement('button'), {
            type: 'button',
            className: 'kv-btn',
            textContent: MOVES[name].arrow,
          });
          b.dataset['move'] = name;
          b.setAttribute('aria-label', 'Add a step ' + MOVES[name].word);
          b.addEventListener('click', () => {
            if (plan.length >= limit) return ctx.hint(`That is a long plan. The star can be reached in ${q.best} steps.`);
            plan.push(name);
            paintPlan();
          });
          arrows.appendChild(b);
        });

        const lock = () => [...arrows.children, undo, go].forEach((b) => ((b as HTMLButtonElement).disabled = true));
        undo.addEventListener('click', () => {
          plan.pop();
          paintPlan();
        });
        go.addEventListener('click', () => {
          let at = { ...q.start };
          const trail: Point[] = [at];
          let trouble = '';
          for (const name of plan) {
            const to = { x: at.x + MOVES[name].dx, y: at.y + MOVES[name].dy };
            if (to.x < 0 || to.y < 0 || to.x >= q.size || to.y >= q.size) {
              trouble = 'The robot bumped into the wall.';
              break;
            }
            if (rockSet.has(key(to.x, to.y))) {
              trouble = 'The robot bumped into a rock.';
              break;
            }
            at = to;
            trail.push(at);
            if (at.x === q.goal.x && at.y === q.goal.y) break;
          }
          draw(at, trail);
          if (at.x === q.goal.x && at.y === q.goal.y) {
            lock();
            const steps = trail.length - 1;
            ctx.right(
              steps === q.best
                ? `${steps} steps, the shortest path there is!`
                : `${steps} steps. It can be done in ${q.best}.`,
            );
          } else if (trouble) {
            ctx.wrong(trouble + ' Change your plan and try again.');
          } else {
            ctx.wrong('The robot stopped before the star. Add more steps or change your plan.');
          }
        });
        const tools = document.createElement('div');
        tools.className = 'kv-controls';
        tools.append(undo, go);
        paintPlan();
        ctx.stage.append(grid, planRow, arrows, tools);
      },
    };
  },
};
