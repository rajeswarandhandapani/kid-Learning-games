import type { CustomGameDefinition } from '../../game/custom-types';
import { klgTamil, klgTamilAudio, klgTamilWords } from '../tamil/tamil-helpers';

const PAIR_COUNT = 6;

interface MemoryCard {
  id: number;
  speak: string;
  matchText: string;
  display: string;
  isTamil: boolean;
}

export const tamilMemoryGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'tamil-memory',
  bodyClass: 'tamil-activity',
  mount(ctx) {
    const T = klgTamil()!;
    const A = klgTamilAudio();
    const words = klgTamilWords();
    const isSignsMode = ctx.params.get('mode') === 'signs';

    ctx.root.innerHTML = `
      <div id="start-screen" class="card quiz-card p-4 text-center">
        <div class="card-body">
          <div class="game-card-icon mb-2">🃏</div>
          <h1 class="h3 fw-bold">Tamil Memory Match</h1>
          <p class="text-muted">${
            isSignsMode
              ? 'Match every vowel card to its க consonant-vowel form!'
              : 'Match every picture card to its Tamil word!'
          }</p>
          <div id="level-slot"></div>
          <p id="quiz-info">${isSignsMode ? '6 vowel-sign pairs · tap cards to turn them over' : '6 pairs · tap cards to turn them over'}</p>
          <button id="start-btn" type="button" class="btn btn-lg text-white fw-bold px-5 mt-2" style="background: var(--klg-purple);">
            Start Matching
          </button>
        </div>
      </div>

      <section id="memory-screen" class="card quiz-card p-3 p-md-4 d-none">
        <div class="memory-toolbar">
          <span id="memory-status" class="quiz-progress-text" role="status">0 / 6 pairs</span>
          <button id="memory-exit" type="button" class="surprise-button">New mix</button>
        </div>
        <div id="memory-board" class="memory-board" aria-label="Tamil memory cards"></div>
        <p id="memory-feedback" class="mg-feedback mt-2 mb-0" role="status">Turn over two cards to find a match.</p>
      </section>

      <section id="finish-screen" class="card results-card p-4 text-center d-none" tabindex="-1">
        <h2 class="fw-bold">Well done!</h2>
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
    const board = $('#memory-board');
    const feedback = $('#memory-feedback');
    let opened: Array<{ btn: HTMLButtonElement; card: MemoryCard }> = [];
    let matched = 0;
    let locked = false;
    let flipTimer: ReturnType<typeof setTimeout> | null = null;

    ctx.onCleanup(() => {
      if (flipTimer !== null) clearTimeout(flipTimer);
    });

    function showScreen(which: 'start' | 'memory' | 'finish'): void {
      $('#start-screen').classList.toggle('d-none', which !== 'start');
      $('#memory-screen').classList.toggle('d-none', which !== 'memory');
      $('#finish-screen').classList.toggle('d-none', which !== 'finish');
    }

    function start(): void {
      if (flipTimer !== null) clearTimeout(flipTimer);
      ctx.sounds.click();
      opened = [];
      matched = 0;
      locked = false;
      const deck: MemoryCard[] = isSignsMode
        ? T.shuffle(
            T.sample(
              T.VOWELS.map((v, idx) => ({ vowel: v.tamil, sign: T.VOWEL_SIGNS[idx] })).filter((x) => Boolean(x.sign)),
              PAIR_COUNT,
            ).flatMap((item, i) => {
              const signed = `க${item.sign}`;
              const matchText = `${item.vowel} → ${signed}`;
              return [
                { id: i, display: item.vowel, isTamil: true, speak: item.vowel, matchText },
                { id: i, display: signed, isTamil: true, speak: signed, matchText },
              ];
            }),
          )
        : T.shuffle(
            T.sample(words, PAIR_COUNT).flatMap((word, i) => {
              const matchText = `${word.tamil} = ${word.english}`;
              return [
                { id: i, display: word.emoji, isTamil: false, speak: word.tamil, matchText },
                { id: i, display: word.tamil, isTamil: true, speak: word.tamil, matchText },
              ];
            }),
          );

      board.replaceChildren();
      $('#memory-status').textContent = `0 / ${PAIR_COUNT} pairs`;
      feedback.textContent = 'Turn over two cards to find a match.';
      showScreen('memory');

      deck.forEach((card) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'memory-card tg-memory-card';
        btn.setAttribute('aria-label', card.isTamil ? 'Tamil letter or word card' : 'Picture card');
        btn.textContent = '❓';

        btn.addEventListener('click', () => {
          if (locked || btn.disabled || opened.some((o) => o.btn === btn)) return;
          ctx.sounds.click();
          btn.textContent = card.display;
          btn.classList.add('flipped');
          if (card.isTamil) {
            btn.classList.add('tamil-glyph');
            btn.setAttribute('lang', 'ta');
            A?.say(card.speak);
          }
          opened.push({ btn, card });

          if (opened.length === 2) {
            const [first, second] = opened;
            if (first.card.id === second.card.id) {
              first.btn.disabled = true;
              second.btn.disabled = true;
              first.btn.classList.add('matched');
              second.btn.classList.add('matched');
              matched += 1;
              opened = [];
              $('#memory-status').textContent = `${matched} / ${PAIR_COUNT} pairs`;
              feedback.textContent = `Match! ${first.card.matchText}`;
              ctx.cheer(second.btn);
              A?.say(first.card.speak);
              if (matched === PAIR_COUNT) {
                flipTimer = setTimeout(() => {
                  showScreen('finish');
                  ctx.finish({
                    score: PAIR_COUNT,
                    total: PAIR_COUNT,
                    el: $('#finish-summary'),
                    message: `All ${PAIR_COUNT} pairs matched!`,
                  });
                  $('#finish-screen').focus();
                }, 400);
              }
            } else {
              locked = true;
              feedback.textContent = 'Try another pair!';
              ctx.oops();
              flipTimer = setTimeout(() => {
                for (const item of [first, second]) {
                  item.btn.textContent = '❓';
                  item.btn.classList.remove('flipped', 'tamil-glyph');
                  item.btn.removeAttribute('lang');
                }
                opened = [];
                locked = false;
              }, 850);
            }
          }
        });

        board.appendChild(btn);
      });
    }

    $('#start-btn').addEventListener('click', start);
    $('#play-again').addEventListener('click', start);
    $('#memory-exit').addEventListener('click', start);
    $('#more-games').addEventListener('click', (e) => {
      e.preventDefault();
      ctx.goWorld();
    });
  },
};
