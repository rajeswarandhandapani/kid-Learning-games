import type { CustomGameDefinition } from '../../game/custom-types';

const PICTURES: ReadonlyArray<readonly [string, string]> = [
  ['🌻', 'sunflower'], ['🦋', 'butterfly'], ['🐞', 'ladybug'], ['🌈', 'rainbow'],
  ['🍓', 'strawberry'], ['🐝', 'bee'], ['🌷', 'tulip'], ['🍄', 'mushroom'],
  ['🐢', 'turtle'], ['🍎', 'apple'], ['🌙', 'moon'], ['🦊', 'fox'],
  ['🐸', 'frog'], ['🍋', 'lemon'], ['🐳', 'whale'], ['🌵', 'cactus'],
  ['🦉', 'owl'], ['🍉', 'watermelon'], ['🐙', 'octopus'], ['🌸', 'flower'],
  ['🦀', 'crab'], ['🥕', 'carrot'], ['🐧', 'penguin'], ['🍀', 'clover'],
  ['🐬', 'dolphin'], ['🪁', 'kite'], ['🐿️', 'squirrel'], ['🌽', 'corn'],
  ['🦄', 'unicorn'], ['🍍', 'pineapple'], ['🐌', 'snail'], ['☀️', 'sun'],
];

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const memoryMatchGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'memory-match',
  mount(ctx) {
    ctx.root.innerHTML = `
      <div id="start-screen" class="card quiz-card p-4 text-center">
        <div class="card-body">
          <div class="game-card-icon mb-2">🌻</div>
          <h1 class="h3 fw-bold">Memory Garden</h1>
          <p class="text-muted" id="mode-label"></p>
          <p id="quiz-info">Turn over two cards and match the pictures. Every garden has a new mix!</p>
          <div id="level-slot"></div>
          <label class="memory-size-label" for="memory-size">Garden size
            <select id="memory-size">
              <option value="6">6 pairs · little garden</option>
              <option value="8">8 pairs · growing garden</option>
              <option value="10">10 pairs · big garden</option>
              <option value="15">15 pairs · giant garden</option>
            </select>
          </label>
          <button id="start-btn" type="button" class="btn btn-lg text-white fw-bold px-5 mt-2" style="background: var(--klg-purple);">
            Start Game
          </button>
        </div>
      </div>

      <section id="memory-screen" class="card quiz-card p-4 d-none">
        <div class="memory-toolbar"><h2>Memory Garden</h2><button id="restart-memory" type="button" class="surprise-button">New garden</button></div>
        <p id="memory-status" role="status">0 of 6 pairs found · 0 turns</p>
        <div id="memory-board" class="memory-board" aria-label="Matching cards"></div>
        <p id="memory-feedback" role="status">Choose two cards to find a pair.</p>
        <button id="memory-change-size" type="button" class="surprise-button">Change size</button>
        <a id="memory-explore-more" class="primary-link" href="#world/${ctx.game.subject}">Explore more games →</a>
      </section>
    `;

    const levelRow = ctx.renderLevelRow();
    if (levelRow) ctx.root.querySelector('#level-slot')!.appendChild(levelRow);

    const $ = <T extends HTMLElement>(sel: string) => ctx.root.querySelector<T>(sel)!;
    const startScreen = $('#start-screen');
    const memoryScreen = $('#memory-screen');
    const board = $('#memory-board');
    const status = $('#memory-status');
    const feedback = $('#memory-feedback');
    const sizeSelect = $<HTMLSelectElement>('#memory-size');

    const wantedPairs = ctx.params.get('pairs');
    if (wantedPairs && [...sizeSelect.options].some((option) => option.value === wantedPairs)) {
      sizeSelect.value = wantedPairs;
    }

    let opened: Array<{ card: HTMLButtonElement; emoji: string; index: number }> = [];
    let pairs = 0;
    let turns = 0;
    let locked = false;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    let pairCount = 6;

    ctx.onCleanup(() => {
      if (timeout !== null) clearTimeout(timeout);
    });

    function update() {
      status.textContent = `${pairs} of ${pairCount} pairs found · ${turns} turns`;
    }

    function start() {
      if (timeout !== null) clearTimeout(timeout);
      opened = [];
      pairs = 0;
      turns = 0;
      locked = false;
      pairCount = Number(sizeSelect.value);
      startScreen.classList.add('d-none');
      memoryScreen.classList.remove('d-none');
      board.replaceChildren();
      board.classList.toggle('memory-board-large', pairCount === 10);
      board.classList.toggle('memory-board-giant', pairCount === 15);
      feedback.textContent = 'Choose two cards to find a pair.';
      update();
      const selected = shuffle(PICTURES).slice(0, pairCount);
      const deck = shuffle([...selected, ...selected]);
      deck.forEach(([emoji, name], index) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'memory-card';
        card.textContent = '✦';
        card.setAttribute('aria-label', `Card ${index + 1}, face down`);
        card.addEventListener('click', () => {
          if (locked || card.disabled || opened.some((item) => item.card === card)) return;
          card.textContent = emoji;
          card.classList.add('flipped');
          card.setAttribute('aria-label', `Card ${index + 1}, ${name}`);
          opened.push({ card, emoji, index });
          if (opened.length < 2) return;
          turns++;
          if (opened[0].emoji === opened[1].emoji) {
            pairs++;
            opened.forEach((item) => {
              item.card.disabled = true;
              item.card.classList.add('matched');
            });
            opened = [];
            feedback.textContent = `A pair of ${name}! Keep exploring.`;
            ctx.sounds.correct();
            if (pairs === pairCount) {
              const reward = ctx.progress.record({
                gameId: 'memory-match',
                score: pairCount,
                total: pairCount,
                elapsedMs: 0,
                bestStreak: 0,
              });
              feedback.textContent = `You found all ${pairCount} pairs in ${turns} turns!${reward ? ` +${reward.xp} XP.` : ''} Well done!`;
              $('#restart-memory').focus();
            }
          } else {
            locked = true;
            feedback.textContent = 'Remember these pictures. Try a different pair!';
            timeout = setTimeout(() => {
              opened.forEach((item) => {
                item.card.textContent = '✦';
                item.card.classList.remove('flipped');
                item.card.setAttribute('aria-label', `Card ${item.index + 1}, face down`);
              });
              opened = [];
              locked = false;
            }, 1400);
          }
          update();
        });
        board.appendChild(card);
      });
      (board.firstElementChild as HTMLElement | null)?.focus();
    }

    $('#start-btn').addEventListener('click', start);
    $('#restart-memory').addEventListener('click', start);
    $('#memory-change-size').addEventListener('click', () => {
      if (timeout !== null) clearTimeout(timeout);
      locked = true;
      memoryScreen.classList.add('d-none');
      startScreen.classList.remove('d-none');
      const fold = sizeSelect.closest('details');
      if (fold) fold.open = true;
      sizeSelect.focus();
    });
    $('#memory-explore-more').addEventListener('click', (e) => {
      e.preventDefault();
      ctx.goWorld();
    });
  },
};
