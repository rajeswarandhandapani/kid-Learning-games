import type { CustomGameDefinition } from '../../game/custom-types';
import { klgMathVis, levelParam } from '../round-helpers';

const N = 10;
const PLANTS = ['🌻', '🌷', '🥕', '🌽', '🍓', '🌼'] as const;
const ROUND = 6;

type GardenTask =
  | { kind: 'build'; rows: number; cols: number; plant: string }
  | { kind: 'ways'; total: number; plant: string; targets: Array<[number, number]>; found: Array<[number, number]> };

const fits = (r: number, c: number) => r >= 1 && c >= 1 && r <= N && c <= N;
function waysFor(total: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = 1; r <= N; r++) if (total % r === 0 && fits(r, total / r)) out.push([r, total / r]);
  return out;
}

export const arrayGardenGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'array-garden',
  mount(ctx) {
    const V = klgMathVis();
    const level = levelParam(ctx.params, [1, 3], 2);
    const MAX = level === 1 ? 5 : level === 2 ? 8 : 10;
    const WAYS_TOTALS = level === 1 ? [6, 8, 9, 10] : level === 2 ? [12, 16, 18, 20] : [24, 30, 36, 40, 18];
    const active = (val: string) => (String(level) === val ? 'btn-secondary' : 'btn-outline-secondary');

    ctx.root.innerHTML = `
      <div id="start-screen" class="card quiz-card p-4 text-center">
        <div class="card-body">
          <div class="game-card-icon mb-2">🌻</div>
          <h1 class="h3 fw-bold">Array Garden</h1>
          <p class="text-muted">Plant rows and columns. Find every way.</p>
          <div id="level-slot"></div>
          <div id="level-links" class="d-flex flex-wrap justify-content-center gap-2 mb-3">
            <a class="btn btn-sm ${active('1')}" href="#play/array-garden?level=1" data-q="level=1">Level 1 · up to 5 × 5</a>
            <a class="btn btn-sm ${active('2')}" href="#play/array-garden" data-q="">Level 2 · up to 8 × 8</a>
            <a class="btn btn-sm ${active('3')}" href="#play/array-garden?level=3" data-q="level=3">Level 3 · up to 10 × 10</a>
          </div>
          <p id="quiz-info">6 garden tasks · no timer</p>
          <p class="text-muted mb-1"><small>Drag from the top-left corner of the soil to plant a rectangle. Rows go across. Some tasks ask for every way to plant a number — like 12 = 3 × 4 = 2 × 6.</small></p>
          <button id="start-btn" type="button" class="btn btn-lg text-white fw-bold px-5 mt-2" style="background: var(--klg-purple);">
            Let’s play
          </button>
        </div>
      </div>

      <section id="garden-screen" class="card quiz-card p-3 p-md-4 d-none">
        <div class="quiz-tools"><button type="button" id="garden-exit">← Change activity</button><span id="garden-score" class="quiz-score-pill">⭐ 0</span></div>
        <div class="mg-toolbar"><span id="garden-count" class="quiz-progress-text">Task 1 / 6</span></div>
        <p id="garden-task" class="mg-task"></p>
        <div id="garden-size" class="ag-size" aria-live="polite"></div>
        <div class="ag-wrap"><div id="garden" class="ag-grid" role="group"></div></div>
        <div id="garden-found" class="ag-found" aria-label="Ways found"></div>
        <p id="garden-feedback" class="mg-feedback" role="status"></p>
        <div class="mg-actions">
          <button id="garden-clear" type="button" class="mg-pill">↺ Clear</button>
          <button id="garden-help" type="button" class="mg-pill">💡 Show me</button>
          <button id="garden-check" type="button" class="quiz-next m-0">✓ Check</button>
          <button id="garden-next" type="button" class="quiz-next m-0" hidden>Next task →</button>
        </div>
      </section>

      <section id="finish-screen" class="card results-card p-4 text-center d-none" tabindex="-1">
        <h2 class="fw-bold">Round complete!</h2>
        <div id="finish-summary" class="tg-finish" role="status"></div>
        <div class="d-flex justify-content-center flex-wrap gap-2 mt-3">
          <button id="play-again" type="button" class="btn btn-lg text-white fw-bold px-4" style="background: var(--klg-purple);">Play again</button>
          <a id="more-games" href="#world/${ctx.game.subject}" class="btn btn-lg btn-outline-secondary fw-bold px-4">More games</a>
        </div>
      </section>
    `;

    const levelRow = ctx.renderLevelRow();
    if (levelRow) ctx.root.querySelector('#level-slot')!.appendChild(levelRow);
    ctx.root.querySelectorAll<HTMLAnchorElement>('#level-links a').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        ctx.sounds.click();
        ctx.navigateQuery(a.dataset['q'] || '');
      });
    });

    const $ = <T extends HTMLElement>(sel: string) => ctx.root.querySelector<T>(sel)!;
    let tasks: GardenTask[] = [];
    let index = 0;
    let score = 0;
    let task!: GardenTask;
    let sel: [number, number] = [0, 0];
    let dragging = false;
    let cells: HTMLButtonElement[] = [];
    let helped = false;

    function makeTasks(): GardenTask[] {
      const list: GardenTask[] = [];
      const ways: number[] = V.shuffle(WAYS_TOTALS).slice(0, 2);
      for (let i = 0; i < ROUND; i++) {
        const plant: string = V.pick(PLANTS);
        if (i === 2 || i === 5) {
          const total = ways.pop()!;
          list.push({ kind: 'ways', total, plant, targets: waysFor(total), found: [] });
        } else {
          list.push({ kind: 'build', rows: V.rand(2, MAX), cols: V.rand(2, MAX), plant });
        }
      }
      return list;
    }

    function paint() {
      const [rows, cols] = sel;
      cells.forEach((b) => {
        const on = Number(b.dataset['r']) <= rows && Number(b.dataset['c']) <= cols;
        b.classList.toggle('on', on);
        b.textContent = on ? task.plant : '';
      });
      $('#garden-size').textContent = rows && cols ? `${rows} row${rows > 1 ? 's' : ''} × ${cols} = ${rows * cols}` : '';
      $('#garden').setAttribute('aria-label', `Garden: ${rows} rows of ${cols} planted, ${rows * cols} plants`);
    }

    function setSel(p: [number, number]) {
      sel = p;
      paint();
    }

    function renderFound() {
      const box = $('#garden-found');
      box.replaceChildren();
      if (task.kind !== 'ways') return;
      task.found.forEach(([r, c]) =>
        box.appendChild(Object.assign(document.createElement('span'), { textContent: `${r} × ${c}` })),
      );
    }

    function complete(message: string) {
      if (!helped) score += 1;
      ctx.cheer($('#garden'));
      $('#garden-feedback').textContent = message;
      $('#garden-score').textContent = `⭐ ${score}`;
      $('#garden-check').hidden = true;
      $('#garden-help').hidden = true;
      const nextBtn = $('#garden-next');
      nextBtn.hidden = false;
      nextBtn.focus();
    }

    function check() {
      const [r, c] = sel;
      if (!r) {
        $('#garden-feedback').textContent = 'Plant something first 🌱';
        return;
      }
      if (task.kind === 'build') {
        if (r === task.rows && c === task.cols) {
          return complete(`${task.rows} rows of ${task.cols} = ${task.rows * task.cols} ${task.plant}. Lovely garden!`);
        }
        ctx.oops();
        $('#garden-feedback').textContent =
          r === task.cols && c === task.rows
            ? `That's ${r} rows of ${c} — turned around! Rows go across. Try ${task.rows} rows.`
            : `You planted ${r} × ${c} = ${r * c}. We need ${task.rows} rows of ${task.cols}.`;
        return;
      }
      if (r * c !== task.total) {
        ctx.oops();
        $('#garden-feedback').textContent = `${r} × ${c} = ${r * c}, not ${task.total}. Try another shape.`;
        return;
      }
      if (task.found.some(([fr, fc]) => fr === r && fc === c)) {
        $('#garden-feedback').textContent = `You already found ${r} × ${c}. Look for a different shape!`;
        return;
      }
      task.found.push([r, c]);
      renderFound();
      ctx.cheer($('#garden-size'));
      const twin = task.found.some(([fr, fc]) => fr === c && fc === r) && r !== c;
      if (task.found.length === task.targets.length) {
        return complete(
          `All ${task.targets.length} ways to plant ${task.total}! ${task.targets.map(([a, b]) => `${a} × ${b}`).join(', ')}.`,
        );
      }
      $('#garden-feedback').textContent =
        (twin
          ? `${r} × ${c} is the turn-around of ${c} × ${r} — same total! `
          : `${r} × ${c} = ${task.total} ✓ `) + `${task.targets.length - task.found.length} more to find.`;
    }

    function buildGrid() {
      const grid = $('#garden');
      grid.style.setProperty('--n', String(N));
      grid.replaceChildren();
      cells = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ag-cell';
          b.dataset['r'] = String(r + 1);
          b.dataset['c'] = String(c + 1);
          b.setAttribute('aria-label', `Plant ${r + 1} rows by ${c + 1} columns`);
          b.tabIndex = r === 0 && c === 0 ? 0 : -1;
          grid.appendChild(b);
          cells.push(b);
        }
      }
      const at = (e: PointerEvent): [number, number] | null => {
        const t = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
        return t && t.classList.contains('ag-cell') ? [Number(t.dataset['r']), Number(t.dataset['c'])] : null;
      };
      grid.addEventListener('pointerdown', (e) => {
        const p = at(e);
        if (!p) return;
        e.preventDefault();
        dragging = true;
        grid.setPointerCapture(e.pointerId);
        setSel(p);
      });
      grid.addEventListener('pointermove', (e) => {
        if (dragging) {
          const p = at(e);
          if (p) setSel(p);
        }
      });
      const stop = () => {
        dragging = false;
      };
      grid.addEventListener('pointerup', stop);
      grid.addEventListener('pointercancel', stop);
      grid.addEventListener('keydown', (e) => {
        const [r, c] = sel;
        const moves: Record<string, [number, number]> = {
          ArrowDown: [r + 1, c],
          ArrowUp: [r - 1, c],
          ArrowRight: [r, c + 1],
          ArrowLeft: [r, c - 1],
        };
        if (moves[e.key]) {
          e.preventDefault();
          const [nr, nc] = moves[e.key];
          setSel([Math.max(1, Math.min(N, nr)), Math.max(1, Math.min(N, nc))]);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          check();
        }
      });
    }

    function show() {
      task = tasks[index];
      helped = false;
      sel = [0, 0];
      $('#garden-count').textContent = `Task ${index + 1} / ${tasks.length}`;
      $('#garden-score').textContent = `⭐ ${score}`;
      $('#garden-task').textContent =
        task.kind === 'build'
          ? `Plant ${task.rows} rows of ${task.cols} ${task.plant}`
          : `Plant ${task.total} ${task.plant} in equal rows. Find every way! (${task.targets.length} ways fit)`;
      $('#garden-feedback').textContent = 'Drag from the top-left corner to plant.';
      $('#garden-next').hidden = true;
      $('#garden-check').hidden = false;
      $('#garden-help').hidden = false;
      renderFound();
      paint();
    }

    function showMe() {
      helped = true;
      if (task.kind === 'build') {
        setSel([task.rows, task.cols]);
        return check();
      }
      const cur = task;
      const missing = cur.targets.find(([r, c]) => !cur.found.some(([fr, fc]) => fr === r && fc === c));
      if (missing) setSel(missing);
      check();
    }

    function start() {
      tasks = makeTasks();
      index = 0;
      score = 0;
      $('#start-screen').classList.add('d-none');
      $('#finish-screen').classList.add('d-none');
      $('#garden-screen').classList.remove('d-none');
      show();
    }

    function next() {
      index += 1;
      if (index < tasks.length) return show();
      $('#garden-screen').classList.add('d-none');
      $('#finish-screen').classList.remove('d-none');
      ctx.finish({ score, total: tasks.length, el: $('#finish-summary') });
      $('#play-again').focus();
    }

    buildGrid();
    $('#start-btn').addEventListener('click', start);
    $('#play-again').addEventListener('click', start);
    $('#garden-check').addEventListener('click', check);
    $('#garden-clear').addEventListener('click', () => setSel([0, 0]));
    $('#garden-help').addEventListener('click', showMe);
    $('#garden-next').addEventListener('click', next);
    $('#garden-exit').addEventListener('click', () => {
      $('#garden-screen').classList.add('d-none');
      $('#start-screen').classList.remove('d-none');
      $('#start-btn').focus();
    });
    $('#more-games').addEventListener('click', (e) => {
      e.preventDefault();
      ctx.goWorld();
    });
  },
};
