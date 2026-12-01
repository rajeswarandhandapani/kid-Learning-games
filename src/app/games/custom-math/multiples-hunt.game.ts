import type { CustomGameDefinition } from '../../game/custom-types';
import { klgMathVis, levelParam } from '../round-helpers';

const PATTERNS: Readonly<Record<number, string>> = {
  2: 'Multiples of 2 are the even numbers: they end in 0, 2, 4, 6 or 8 — five straight columns!',
  3: 'Multiples of 3 make slanting lines. Their digits add up to 3, 6 or 9 (like 2 + 7 = 9 for 27).',
  4: "Multiples of 4 are every other multiple of 2 — they're all even.",
  5: 'Multiples of 5 always end in 5 or 0 — two straight columns.',
  6: 'Multiples of 6 are even AND multiples of 3.',
  7: 'Multiples of 7 step down-and-left like stairs. 7 × 7 = 49 is in the middle.',
  8: 'Multiples of 8 are every other multiple of 4, and every one is even.',
  9: 'Multiples of 9 make a diagonal. The digits add up to 9: 18, 27, 36, 45…',
  10: 'Multiples of 10 all end in 0 — one straight column on the right.',
  11: 'Multiples of 11 below 100 have two matching digits: 11, 22, 33…',
  12: 'Multiples of 12 are multiples of 3 and of 4.',
};

const ROUND = 3;

export const multiplesHuntGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'multiples-hunt',
  mount(ctx) {
    const V = klgMathVis();
    const level = levelParam(ctx.params, [1, 3], 2);
    const fixed = Number(ctx.params.get('n') || ctx.params.get('table'));
    const TABLES =
      fixed >= 2 && fixed <= 12
        ? [fixed]
        : level === 1
          ? [2, 5, 10]
          : level === 2
            ? [2, 3, 4, 5, 6]
            : [3, 4, 6, 7, 8, 9];
    const MAX = level === 1 ? 50 : 100;
    const active = (val: string) => (String(level) === val ? 'btn-secondary' : 'btn-outline-secondary');

    ctx.root.innerHTML = `
      <div id="start-screen" class="card quiz-card p-4 text-center">
        <div class="card-body">
          <div class="game-card-icon mb-2">🔎</div>
          <h1 class="h3 fw-bold">Multiples Hunt</h1>
          <p class="text-muted">Find the times table hiding in the hundred square.</p>
          <div id="level-slot"></div>
          <div id="level-links" class="d-flex flex-wrap justify-content-center gap-2 mb-3">
            <a class="btn btn-sm ${active('1')}" href="#play/multiples-hunt?level=1" data-q="level=1">Level 1 · 2, 5, 10 to 50</a>
            <a class="btn btn-sm ${active('2')}" href="#play/multiples-hunt" data-q="">Level 2 · 2–6</a>
            <a class="btn btn-sm ${active('3')}" href="#play/multiples-hunt?level=3" data-q="level=3">Level 3 · 3–9</a>
          </div>
          <p id="quiz-info">3 hunts · no timer</p>
          <p class="text-muted mb-1"><small>Tap every number in the times table. Watch the pattern appear — then read what makes that table special.</small></p>
          <button id="start-btn" type="button" class="btn btn-lg text-white fw-bold px-5 mt-2" style="background: var(--klg-purple);">
            Let’s play
          </button>
        </div>
      </div>

      <section id="hunt-screen" class="card quiz-card p-3 p-md-4 d-none">
        <div class="quiz-tools"><button type="button" id="hunt-exit">← Change activity</button><span id="hunt-score" class="quiz-score-pill">⭐ 0</span></div>
        <div class="mg-toolbar"><span id="hunt-count" class="quiz-progress-text">Hunt 1 / 3</span></div>
        <p id="hunt-task" class="mg-task"></p>
        <div id="hunt-grid" class="mh-grid" role="group" aria-label="Hundred square"></div>
        <p id="hunt-table" class="mh-legend mt-2" aria-live="polite"></p>
        <p id="hunt-feedback" class="mg-feedback" role="status"></p>
        <div class="mg-actions">
          <button id="hunt-done" type="button" class="quiz-next m-0">✓ I found them all</button>
          <button id="hunt-next" type="button" class="quiz-next m-0" hidden>Next hunt →</button>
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
    let hunts: number[] = [];
    let index = 0;
    let score = 0;
    let n = 2;
    let found = new Set<number>();
    let wrong = 0;
    let done = false;

    const targets = () => Array.from({ length: Math.floor(MAX / n) }, (_, i) => (i + 1) * n);

    function finishHunt() {
      done = true;
      const missing = targets().filter((v) => !found.has(v));
      missing.forEach((v) => ctx.root.querySelector(`.mh-cell[data-v="${v}"]`)?.classList.add('missed'));
      const good = !missing.length && wrong <= 2;
      if (good) {
        score += 1;
        ctx.cheer($('#hunt-grid'));
      }
      $('#hunt-score').textContent = `⭐ ${score}`;
      $('#hunt-feedback').textContent =
        (missing.length
          ? `You missed ${missing.length}: ${missing.join(', ')} (dashed). `
          : `You found all ${targets().length}! `) + (PATTERNS[n] || '');
      $('#hunt-done').hidden = true;
      const nextBtn = $('#hunt-next');
      nextBtn.hidden = false;
      nextBtn.focus();
    }

    function tap(b: HTMLButtonElement, v: number) {
      if (done || found.has(v)) return;
      if (v % n === 0) {
        found.add(v);
        b.classList.add('found');
        b.setAttribute('aria-pressed', 'true');
        ctx.sounds.correct();
        const list = [...found].sort((x, y) => x - y);
        $('#hunt-table').textContent = list.join(', ');
        $('#hunt-feedback').textContent = `${v / n} × ${n} = ${v} ✓ · ${targets().length - found.size} to go`;
        if (found.size === targets().length) finishHunt();
      } else {
        wrong += 1;
        ctx.oops();
        b.classList.add('miss');
        setTimeout(() => b.classList.remove('miss'), 700);
        const below = Math.floor(v / n) * n;
        $('#hunt-feedback').textContent =
          `${v} is not in the ${n} times table (${below ? below + ' and ' : ''}${below + n} are).`;
      }
    }

    function grid() {
      const box = $('#hunt-grid');
      box.replaceChildren();
      for (let v = 1; v <= MAX; v++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mh-cell';
        b.textContent = String(v);
        b.dataset['v'] = String(v);
        b.addEventListener('click', () => tap(b, v));
        box.appendChild(b);
      }
    }

    function show() {
      n = hunts[index];
      found = new Set();
      wrong = 0;
      done = false;
      grid();
      $('#hunt-count').textContent = `Hunt ${index + 1} / ${hunts.length}`;
      $('#hunt-score').textContent = `⭐ ${score}`;
      $('#hunt-task').textContent = `Tap every multiple of ${n} up to ${MAX}.`;
      $('#hunt-feedback').textContent = `Start with ${n}, then keep adding ${n}.`;
      $('#hunt-table').textContent = '';
      $('#hunt-done').hidden = false;
      $('#hunt-next').hidden = true;
    }

    function start() {
      hunts = TABLES.length === 1 ? [TABLES[0]] : V.shuffle(TABLES).slice(0, ROUND);
      index = 0;
      score = 0;
      $('#start-screen').classList.add('d-none');
      $('#finish-screen').classList.add('d-none');
      $('#hunt-screen').classList.remove('d-none');
      show();
    }

    function next() {
      index += 1;
      if (index < hunts.length) return show();
      $('#hunt-screen').classList.add('d-none');
      $('#finish-screen').classList.remove('d-none');
      ctx.finish({ score, total: hunts.length, el: $('#finish-summary') });
      $('#play-again').focus();
    }

    $('#start-btn').addEventListener('click', start);
    $('#play-again').addEventListener('click', start);
    $('#hunt-done').addEventListener('click', finishHunt);
    $('#hunt-next').addEventListener('click', next);
    $('#hunt-exit').addEventListener('click', () => {
      $('#hunt-screen').classList.add('d-none');
      $('#start-screen').classList.remove('d-none');
      $('#start-btn').focus();
    });
    $('#more-games').addEventListener('click', (e) => {
      e.preventDefault();
      ctx.goWorld();
    });
  },
};
