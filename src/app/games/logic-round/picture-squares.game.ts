import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, levelParam } from '../round-helpers';

const PICTURE_SETS = [
  [['🍎', 'apple'], ['🍌', 'banana'], ['🍇', 'grapes'], ['🍊', 'orange'], ['🍉', 'watermelon']],
  [['🐘', 'elephant'], ['🦒', 'giraffe'], ['🐢', 'turtle'], ['🐠', 'fish'], ['🦋', 'butterfly']],
  [['🚗', 'car'], ['🚌', 'bus'], ['🚲', 'bicycle'], ['🚀', 'rocket'], ['⛵', 'sailboat']],
  [['☀️', 'sun'], ['🌙', 'moon'], ['⭐', 'star'], ['🌈', 'rainbow'], ['❄️', 'snowflake']],
] as const;

const BLANKS: Record<number, number> = { 3: 4, 4: 8, 5: 14 };

function shuffled<T>(list: readonly T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function finishedSquare(size: number): number[][] {
  const numbers = [...Array(size).keys()];
  const rows = shuffled(numbers);
  const cols = shuffled(numbers);
  const pics = shuffled(numbers);
  return rows.map((r) => cols.map((c) => pics[(r + c) % size]));
}

function fits(grid: Array<Array<number | null>>, r: number, c: number, pic: number): boolean {
  const size = grid.length;
  for (let i = 0; i < size; i++) {
    if (grid[r][i] === pic || grid[i][c] === pic) return false;
  }
  return true;
}

function solvesByLooking(start: Array<Array<number | null>>): boolean {
  const grid = start.map((row) => row.slice());
  const size = grid.length;
  let progress = true;
  while (progress) {
    progress = false;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== null) continue;
        const can: number[] = [];
        for (let pic = 0; pic < size; pic++) if (fits(grid, r, c, pic)) can.push(pic);
        if (can.length === 1) {
          grid[r][c] = can[0];
          progress = true;
        }
      }
    }
    for (let pic = 0; pic < size; pic++) {
      for (let line = 0; line < size; line++) {
        const inRow: number[] = [];
        const inCol: number[] = [];
        for (let i = 0; i < size; i++) {
          if (grid[line][i] === null && fits(grid, line, i, pic)) inRow.push(i);
          if (grid[i][line] === null && fits(grid, i, line, pic)) inCol.push(i);
        }
        const rowHas = grid[line].includes(pic);
        const colHas = grid.some((row) => row[line] === pic);
        if (!rowHas && inRow.length === 1) {
          grid[line][inRow[0]] = pic;
          progress = true;
        }
        if (!colHas && inCol.length === 1) {
          grid[inCol[0]][line] = pic;
          progress = true;
        }
      }
    }
  }
  return grid.every((row) => row.every((pic) => pic !== null));
}

interface SquaresPuzzle {
  size: number;
  grid: Array<Array<number | null>>;
  solution: number[][];
  pictures: Array<{ emoji: string; name: string }>;
}

function makeSquaresPuzzle(size: number): SquaresPuzzle {
  const want = BLANKS[size];
  for (;;) {
    const solution = finishedSquare(size);
    const grid: Array<Array<number | null>> = solution.map((row) => row.slice());
    let blanks = 0;
    const squares: Array<[number, number]> = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) squares.push([r, c]);
    for (const [r, c] of shuffled(squares)) {
      if (blanks === want) break;
      const keep = grid[r][c];
      grid[r][c] = null;
      if (solvesByLooking(grid)) blanks += 1;
      else grid[r][c] = keep;
    }
    if (blanks === want) {
      const set: ReadonlyArray<readonly [string, string]> =
        PICTURE_SETS[Math.floor(Math.random() * PICTURE_SETS.length)];
      const pictures = shuffled(set).slice(0, size).map(([emoji, name]) => ({ emoji, name }));
      return { size, grid, solution, pictures };
    }
  }
}

export const pictureSquaresGame: RoundGameDefinition = {
  kind: 'round',
  id: 'picture-squares',
  buildConfig(params) {
    const level = levelParam(params, [1, 3], 2);
    const SIZE = ({ 1: 3, 2: 4, 3: 5 } as Record<number, number>)[level];

    return {
      total: 5,
      subtitle: 'One of each in every row and column.',
      infoText: '5 questions · no timer',
      instructions: 'Tap an empty square, then tap a picture.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', '3 by 3'],
          ['2', '4 by 4'],
          ['3', '5 by 5'],
        ]),
      ],
      make(_i, asked) {
        let q: SquaresPuzzle, tries = 0;
        do {
          q = makeSquaresPuzzle(SIZE);
        } while (asked.has(JSON.stringify(q.grid)) && ++tries < 20);
        asked.add(JSON.stringify(q.grid));
        return q;
      },
      render(q: SquaresPuzzle, ctx) {
        const names = q.pictures.map((p) => p.name);
        ctx.task(
          'Every row and column needs one of each picture.',
          `Every row and every column needs one of each picture: ${names.join(', ')}. Tap an empty square, then tap a picture.`,
        );
        const fill = q.grid.map((row) => row.slice());
        const blanks: Record<string, HTMLButtonElement> = {};
        let chosen: string | null = null;

        const board = document.createElement('div');
        board.className = 'ps-grid';
        board.style.setProperty('--n', String(q.size));
        board.dataset['puzzle'] = JSON.stringify(q);
        const key = (r: number, c: number) => `${r},${c}`;
        const label = (r: number, c: number) =>
          `Row ${r + 1}, column ${c + 1}, ` + (fill[r][c] === null ? 'empty' : q.pictures[fill[r][c]!].name);

        q.grid.forEach((row, r) =>
          row.forEach((pic, c) => {
            if (pic !== null) {
              const given = document.createElement('div');
              given.className = 'ps-cell ps-given';
              given.textContent = q.pictures[pic].emoji;
              given.setAttribute('role', 'img');
              given.setAttribute('aria-label', label(r, c));
              board.appendChild(given);
              return;
            }
            const b = Object.assign(document.createElement('button'), {
              type: 'button',
              className: 'ps-cell ps-blank',
            });
            b.dataset['square'] = key(r, c);
            b.setAttribute('aria-label', label(r, c));
            b.setAttribute('aria-pressed', 'false');
            b.addEventListener('click', () => choose(key(r, c)));
            blanks[key(r, c)] = b;
            board.appendChild(b);
          }),
        );

        function choose(id: string) {
          chosen = id;
          Object.keys(blanks).forEach((k) => blanks[k].setAttribute('aria-pressed', String(k === id)));
        }
        function clearMarks() {
          Object.values(blanks).forEach((b) => b.classList.remove('wrong'));
        }
        function put(pic: number | null) {
          if (!chosen) return ctx.hint('Tap an empty square first.');
          const [r, c] = chosen.split(',').map(Number);
          fill[r][c] = pic;
          blanks[chosen].textContent = pic === null ? '' : q.pictures[pic].emoji;
          blanks[chosen].setAttribute('aria-label', label(r, c));
          clearMarks();
          if (pic !== null) {
            const ids = Object.keys(blanks);
            const after = ids.slice(ids.indexOf(chosen) + 1).concat(ids);
            const next = after.find((k) => {
              const [nr, nc] = k.split(',').map(Number);
              return fill[nr][nc] === null;
            });
            if (next) choose(next);
          }
        }

        const picks = document.createElement('div');
        picks.className = 'kv-controls ps-picks';
        q.pictures.forEach((p, pic) => {
          const b = Object.assign(document.createElement('button'), {
            type: 'button',
            className: 'kv-btn ps-pick',
            textContent: p.emoji,
          });
          b.dataset['pick'] = String(pic);
          b.setAttribute('aria-label', p.name);
          b.addEventListener('click', () => put(pic));
          picks.appendChild(b);
        });

        const clear = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: '↩️ Clear',
        });
        clear.addEventListener('click', () => put(null));
        const check = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: '✅ Check',
          id: 'ps-check',
        });
        check.addEventListener('click', () => {
          if (fill.some((row) => row.includes(null))) return ctx.hint('Fill every empty square first.');
          const clashes = (r: number, c: number) =>
            fill.some((row, i) => (i !== r && row[c] === fill[r][c]) || (i !== c && fill[r][i] === fill[r][c]));
          clearMarks();
          const bad = Object.keys(blanks).filter((k) => {
            const [r, c] = k.split(',').map(Number);
            return clashes(r, c);
          });
          if (bad.length) {
            bad.forEach((k) => blanks[k].classList.add('wrong'));
            return ctx.wrong('The dashed squares match a picture in their row or column. Change one.');
          }
          [...(Array.from(picks.children) as HTMLButtonElement[]), clear, check, ...Object.values(blanks)].forEach(
            (b) => (b.disabled = true),
          );
          ctx.right('Every row and column has one of each.');
        });
        const tools = document.createElement('div');
        tools.className = 'kv-controls';
        tools.append(clear, check);

        choose(Object.keys(blanks)[0]);
        ctx.stage.append(board, picks, tools);
      },
    };
  },
};
