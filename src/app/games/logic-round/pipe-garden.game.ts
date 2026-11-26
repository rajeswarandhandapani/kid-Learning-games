import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, levelParam } from '../round-helpers';

const DX = [0, 1, 0, -1] as const;
const DY = [-1, 0, 1, 0] as const;
const SIDE_NAMES = ['top', 'right', 'bottom', 'left'] as const;
type PipeType = 'I' | 'L' | 'T';
const OPEN: Record<PipeType, readonly number[]> = { I: [0, 2], L: [0, 1], T: [0, 1, 3] };
const ROUTE: Record<number, readonly [number, number]> = { 3: [4, 7], 4: [6, 11], 5: [9, 17] };
const SHAPES: Record<PipeType, string> = { I: 'M50 0V100', L: 'M50 0V50H100', T: 'M50 0V50M0 50H100' };

const opens = (tile: { t: PipeType; r: number }) => OPEN[tile.t].map((side) => (side + tile.r) % 4);

function shuffled<T>(list: readonly T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function flow(size: number, start: number, goal: number, turns: number[], tiles: Array<{ t: PipeType; r: number }>) {
  const at = (x: number, y: number) => ({ t: tiles[y * size + x].t, r: turns[y * size + x] });
  const wet = new Set<number>();
  if (!opens(at(start, 0)).includes(0)) return { wet: [] as number[], reached: false };
  const frontier: Array<[number, number]> = [[start, 0]];
  wet.add(start);
  while (frontier.length) {
    const [x, y] = frontier.pop()!;
    for (const side of opens(at(x, y))) {
      const nx = x + DX[side];
      const ny = y + DY[side];
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const index = ny * size + nx;
      if (wet.has(index) || !opens(at(nx, ny)).includes((side + 2) % 4)) continue;
      wet.add(index);
      frontier.push([nx, ny]);
    }
  }
  const goalIndex = (size - 1) * size + goal;
  return { wet: [...wet], reached: wet.has(goalIndex) && opens(at(goal, size - 1)).includes(2) };
}

function walk(size: number, start: number, goal: number): Array<[number, number]> {
  const seen = new Set<number>();
  const route: Array<[number, number]> = [];
  function step(x: number, y: number): boolean {
    seen.add(y * size + x);
    route.push([x, y]);
    if (x === goal && y === size - 1) return true;
    for (const side of shuffled([0, 1, 2, 3])) {
      const nx = x + DX[side];
      const ny = y + DY[side];
      if (nx < 0 || ny < 0 || nx >= size || ny >= size || seen.has(ny * size + nx)) continue;
      if (step(nx, ny)) return true;
    }
    route.pop();
    return false;
  }
  step(start, 0);
  return route;
}

function pipeFor(a: number, b: number): { t: PipeType; r: number } {
  if ((a + 2) % 4 === b) return { t: 'I', r: a % 2 };
  return { t: 'L', r: (a + 1) % 4 === b ? a : b };
}

interface PipePuzzle {
  size: number;
  start: number;
  goal: number;
  tiles: Array<{ t: PipeType; r: number }>;
  answer: number[];
}

function makePipePuzzle(size: number): PipePuzzle {
  const [shortest, longest] = ROUTE[size];
  for (;;) {
    const start = Math.floor(Math.random() * size);
    const goal = Math.floor(Math.random() * size);
    const route = walk(size, start, goal);
    if (route.length < shortest || route.length > longest) continue;
    const spare: PipeType[] = size === 5 ? ['I', 'L', 'T'] : ['I', 'L'];
    const tiles: Array<{ t: PipeType; r: number }> = [];
    for (let i = 0; i < size * size; i++) {
      tiles.push({ t: spare[Math.floor(Math.random() * spare.length)], r: Math.floor(Math.random() * 4) });
    }
    route.forEach(([x, y], i) => {
      const prev = route[i - 1];
      const next = route[i + 1];
      const sideTo = ([ox, oy]: [number, number]) => DX.findIndex((dx, side) => dx === ox - x && DY[side] === oy - y);
      tiles[y * size + x] = pipeFor(prev ? sideTo(prev) : 0, next ? sideTo(next) : 2);
    });
    const answer = tiles.map((tile) => tile.r);
    const turns = tiles.map(() => Math.floor(Math.random() * 4));
    const off = route.filter(([x, y]) => {
      const i = y * size + x;
      return opens({ t: tiles[i].t, r: turns[i] }).sort().join() !== opens(tiles[i]).sort().join();
    }).length;
    if (flow(size, start, goal, turns, tiles).reached || off * 2 < route.length) continue;
    return { size, start, goal, tiles: tiles.map((tile, i) => ({ t: tile.t, r: turns[i] })), answer };
  }
}

function pipeSvg(type: PipeType): string {
  const d = SHAPES[type];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="pg-outer" d="${d}"/><path class="pg-inner" d="${d}"/></svg>`;
}

function signRow(size: number, column: number, text: string, name: string) {
  const row = document.createElement('div');
  row.className = 'pg-signs';
  let activeCell: HTMLSpanElement | null = null;
  for (let x = 0; x < size; x++) {
    const cell = document.createElement('span');
    if (x === column) {
      cell.textContent = text;
      cell.id = name;
      activeCell = cell;
    }
    row.appendChild(cell);
  }
  return { row, activeCell };
}

export const pipeGardenGame: RoundGameDefinition = {
  kind: 'round',
  id: 'pipe-garden',
  buildConfig(params) {
    const level = levelParam(params, [1, 3], 2);
    const SIZE = ({ 1: 3, 2: 4, 3: 5 } as Record<number, number>)[level];

    return {
      total: 5,
      subtitle: 'Join the pipes to water the flower.',
      infoText: '5 questions · no timer',
      instructions: 'Tap a pipe to turn it, then turn on the water.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Small garden'],
          ['2', 'Bigger garden'],
          ['3', 'Biggest garden'],
        ]),
      ],
      make(_i, asked) {
        let q: PipePuzzle, tries = 0;
        do {
          q = makePipePuzzle(SIZE);
        } while (asked.has(JSON.stringify(q)) && ++tries < 20);
        asked.add(JSON.stringify(q));
        return q;
      },
      render(q: PipePuzzle, ctx) {
        ctx.task(
          'Turn the pipes, then turn on the water.',
          'Tap a pipe to turn it. Join the pipes from the tap to the flower, then turn on the water.',
        );
        const turns = q.tiles.map((tile) => tile.r);
        const spins = turns.slice();
        const buttons: HTMLButtonElement[] = [];

        const board = document.createElement('div');
        board.className = 'pg-board';
        board.style.setProperty('--n', String(q.size));
        board.dataset['puzzle'] = JSON.stringify(q);
        const grid = document.createElement('div');
        grid.className = 'pg-grid';
        const tapSign = signRow(q.size, q.start, '🚰', 'pg-tap');
        const flowerSign = signRow(q.size, q.goal, '🌱', 'pg-flower');

        function describe(i: number, wet: boolean) {
          const sides = opens({ t: q.tiles[i].t, r: turns[i] })
            .sort()
            .map((side) => SIDE_NAMES[side]);
          return `Row ${Math.floor(i / q.size) + 1}, column ${(i % q.size) + 1}. Pipe joins ${sides.join(' and ')}.${wet ? ' It has water.' : ''} Tap to turn.`;
        }
        function paint(i: number, wet: boolean) {
          const b = buttons[i];
          b.dataset['rot'] = String(turns[i]);
          (b.firstElementChild as SVGElement).style.transform = `rotate(${spins[i] * 90}deg)`;
          b.classList.toggle('wet', !!wet);
          b.setAttribute('aria-label', describe(i, wet));
        }
        q.tiles.forEach((tile, i) => {
          const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pg-tile' });
          b.innerHTML = pipeSvg(tile.t);
          b.dataset['tile'] = String(i);
          b.addEventListener('click', () => {
            turns[i] = (turns[i] + 1) % 4;
            spins[i] += 1;
            const snd = (window as any).KlgSounds;
            if (snd) snd.click();
            buttons.forEach((_btn, n) => paint(n, false));
          });
          buttons.push(b);
          grid.appendChild(b);
          paint(i, false);
        });
        board.append(tapSign.row, grid, flowerSign.row);

        const go = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: '💧 Turn on the water',
          id: 'pg-go',
        });
        go.addEventListener('click', () => {
          const { wet, reached } = flow(q.size, q.start, q.goal, turns, q.tiles);
          buttons.forEach((_btn, n) => paint(n, wet.includes(n)));
          if (!reached) {
            return ctx.wrong(
              wet.length
                ? 'The water stopped. Look where the blue ends and turn a pipe.'
                : 'The water cannot get in. Turn the pipe under the tap.',
            );
          }
          if (flowerSign.activeCell) flowerSign.activeCell.textContent = '🌻';
          [...buttons, go].forEach((b) => (b.disabled = true));
          ctx.right('The water reached the flower!');
        });

        ctx.stage.append(board, go);
      },
    };
  },
};
