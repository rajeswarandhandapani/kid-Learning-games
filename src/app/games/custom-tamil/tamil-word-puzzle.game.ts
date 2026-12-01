import type { CustomGameDefinition } from '../../game/custom-types';
import { klgTamil, klgTamilAudio, klgTamilWords, type TamilWordEntry } from '../tamil/tamil-helpers';

const ROUND_SIZE = 8;

export const tamilWordPuzzleGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'tamil-word-puzzle',
  bodyClass: 'tamil-activity',
  mount(ctx) {
    const T = klgTamil()!;
    const A = klgTamilAudio();
    const allWords = klgTamilWords();

    ctx.root.innerHTML = `
      <div id="start-screen" class="card quiz-card p-4 text-center">
        <div class="card-body">
          <div class="game-card-icon mb-2">🧩</div>
          <h1 class="h3 fw-bold">Tamil Word Puzzle</h1>
          <p class="text-muted">Tap the Tamil letter tiles in order to spell the picture word!</p>
          <div id="level-slot"></div>
          <p id="quiz-info">8 picture words · no timer</p>
          <button id="start-btn" type="button" class="btn btn-lg text-white fw-bold px-5 mt-2" style="background: var(--klg-purple);">
            Start Puzzle
          </button>
        </div>
      </div>

      <section id="puzzle-screen" class="card quiz-card p-3 p-md-4 d-none text-center">
        <div class="quiz-tools"><button type="button" id="puzzle-exit">← Back</button><span id="puzzle-score" class="quiz-score-pill">⭐ 0</span></div>
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span id="puzzle-count" class="quiz-progress-text">1 / 8</span>
          <button id="puzzle-help" type="button" class="tg-pill">💡 Show me</button>
        </div>
        <button id="puzzle-picture" type="button" class="tg-picture"></button>
        <p id="puzzle-meaning" class="tg-subtitle mb-2"></p>
        <div id="puzzle-slots" class="tg-slots" role="group" aria-label="Word slots"></div>
        <div id="puzzle-tiles" class="tg-tiles" role="group" aria-label="Letter tiles"></div>
        <p id="puzzle-feedback" class="mg-feedback mt-2 mb-0" role="status"></p>
        <button id="puzzle-next" type="button" class="quiz-next mt-3" hidden>Next word →</button>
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

    const $ = <T extends HTMLElement>(sel: string) => ctx.root.querySelector<T>(sel)!;
    const slotsEl = $('#puzzle-slots');
    const tilesEl = $('#puzzle-tiles');
    const feedback = $('#puzzle-feedback');
    const nextBtn = $<HTMLButtonElement>('#puzzle-next');
    const helpBtn = $<HTMLButtonElement>('#puzzle-help');
    const picBtn = $<HTMLButtonElement>('#puzzle-picture');

    let roundWords: TamilWordEntry[] = [];
    let index = 0;
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let targetLetters: string[] = [];
    let slotTileIndex: Array<number | null> = [];
    let tileButtons: HTMLButtonElement[] = [];
    let tileLetters: string[] = [];
    let helped = false;
    let locked = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    ctx.onCleanup(() => {
      if (retryTimer !== null) clearTimeout(retryTimer);
    });

    function showScreen(which: 'start' | 'puzzle' | 'finish'): void {
      $('#start-screen').classList.toggle('d-none', which !== 'start');
      $('#puzzle-screen').classList.toggle('d-none', which !== 'puzzle');
      $('#finish-screen').classList.toggle('d-none', which !== 'finish');
    }

    function syncSlots(): void {
      const slotButtons = slotsEl.querySelectorAll<HTMLButtonElement>('.tg-slot');
      slotButtons.forEach((slotBtn, i) => {
        const ti = slotTileIndex[i];
        slotBtn.textContent = ti !== null ? tileLetters[ti] : '';
      });
    }

    function checkComplete(): void {
      if (slotTileIndex.some((t) => t === null)) return;
      const word = roundWords[index];
      const built = slotTileIndex.map((ti) => tileLetters[ti!]).join('');
      const slotButtons = slotsEl.querySelectorAll<HTMLButtonElement>('.tg-slot');

      if (built === word.tamil) {
        locked = true;
        slotButtons.forEach((b) => {
          b.classList.add('right');
          b.disabled = true;
        });
        if (!helped) {
          score += 1;
          streak += 1;
          bestStreak = Math.max(bestStreak, streak);
        } else {
          streak = 0;
        }
        $('#puzzle-score').textContent = `⭐ ${score}`;
        feedback.textContent = helped ? `Here is ${word.tamil}!` : `Great! ${word.tamil} = ${word.english}`;
        helpBtn.disabled = true;
        nextBtn.hidden = false;
        nextBtn.textContent = index + 1 >= roundWords.length ? 'See results →' : 'Next word →';
        ctx.cheer(nextBtn);
        A?.say(word.tamil);
      } else {
        ctx.oops();
        feedback.textContent = 'Not quite! Tap a slot to change a letter.';
        slotButtons.forEach((b) => b.classList.add('wrong'));
        retryTimer = setTimeout(() => {
          slotButtons.forEach((b) => b.classList.remove('wrong'));
        }, 500);
      }
    }

    function renderWord(): void {
      if (retryTimer !== null) clearTimeout(retryTimer);
      if (index >= roundWords.length) {
        showScreen('finish');
        ctx.finish({ score, total: ROUND_SIZE, bestStreak, el: $('#finish-summary') });
        $('#finish-screen').focus();
        return;
      }

      const word = roundWords[index];
      targetLetters = T.letters(word.tamil);
      slotTileIndex = Array(targetLetters.length).fill(null);
      helped = false;
      locked = false;
      helpBtn.disabled = false;
      nextBtn.hidden = true;

      $('#puzzle-count').textContent = `${index + 1} / ${ROUND_SIZE}`;
      $('#puzzle-score').textContent = `⭐ ${score}`;
      picBtn.textContent = word.emoji;
      picBtn.setAttribute('aria-label', `Picture: ${word.english}. Tap to hear.`);
      $('#puzzle-meaning').textContent = word.english;
      feedback.textContent = 'Tap letters below to build the word.';

      const decoyPool = T.shuffle(
        [...new Set([...T.VOWELS.map((v) => v.tamil), ...T.CONSONANTS.map((c) => c.tamil)])].filter(
          (l) => !targetLetters.includes(l),
        ),
      ).slice(0, Math.min(4, Math.max(2, 8 - targetLetters.length)));
      tileLetters = T.shuffle([...targetLetters, ...decoyPool]);

      slotsEl.replaceChildren();
      targetLetters.forEach((_, sIdx) => {
        const slot = document.createElement('button');
        slot.type = 'button';
        slot.className = 'tg-slot';
        slot.setAttribute('lang', 'ta');
        slot.setAttribute('aria-label', `Letter slot ${sIdx + 1}`);
        slot.addEventListener('click', () => {
          if (locked) return;
          const ti = slotTileIndex[sIdx];
          if (ti === null) return;
          slotTileIndex[sIdx] = null;
          tileButtons[ti].disabled = false;
          slot.classList.remove('wrong');
          syncSlots();
        });
        slotsEl.appendChild(slot);
      });

      tilesEl.replaceChildren();
      tileButtons = [];
      tileLetters.forEach((glyph, tIdx) => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'tg-tile';
        tile.setAttribute('lang', 'ta');
        tile.textContent = glyph;
        tile.addEventListener('click', () => {
          if (locked || tile.disabled) return;
          const emptyIdx = slotTileIndex.indexOf(null);
          if (emptyIdx === -1) return;
          ctx.sounds.click();
          slotTileIndex[emptyIdx] = tIdx;
          tile.disabled = true;
          syncSlots();
          checkComplete();
        });
        tileButtons.push(tile);
        tilesEl.appendChild(tile);
      });

      A?.say(word.tamil);
    }

    function solveWithHelp(): void {
      if (locked) return;
      helped = true;
      streak = 0;
      tileButtons.forEach((b) => { b.disabled = false; });
      const used = new Set<number>();
      slotTileIndex = targetLetters.map((need) => {
        const found = tileLetters.findIndex((g, idx) => g === need && !used.has(idx));
        used.add(found);
        tileButtons[found].disabled = true;
        return found;
      });
      syncSlots();
      checkComplete();
    }

    function start(): void {
      ctx.sounds.click();
      score = 0;
      streak = 0;
      bestStreak = 0;
      index = 0;
      const level = Number(ctx.params.get('level') || 1);
      const minLen = level >= 3 ? 3 : 2;
      const maxLen = level >= 3 ? 99 : level === 2 ? 5 : 4;
      const filteredWords = allWords.filter((w) => {
        const len = T.letters(w.tamil).length;
        return len >= minLen && len <= maxLen;
      });
      roundWords = T.sample(filteredWords.length >= ROUND_SIZE ? filteredWords : allWords, ROUND_SIZE);
      showScreen('puzzle');
      renderWord();
    }

    $('#start-btn').addEventListener('click', start);
    $('#play-again').addEventListener('click', start);
    $('#puzzle-exit').addEventListener('click', () => showScreen('start'));
    picBtn.addEventListener('click', () => {
      if (index < roundWords.length) A?.say(roundWords[index].tamil);
    });
    helpBtn.addEventListener('click', solveWithHelp);
    nextBtn.addEventListener('click', () => {
      index += 1;
      renderWord();
    });
    $('#more-games').addEventListener('click', (e) => {
      e.preventDefault();
      ctx.goWorld();
    });
  },
};
