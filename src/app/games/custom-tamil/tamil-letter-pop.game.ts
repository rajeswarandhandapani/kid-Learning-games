import type { CustomGameDefinition } from '../../game/custom-types';
import { klgTamil, klgTamilAudio } from '../tamil/tamil-helpers';

const ROUND_SIZE = 10;

interface BubbleItem {
  btn: HTMLButtonElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
}

export const tamilLetterPopGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'tamil-letter-pop',
  bodyClass: 'tamil-activity',
  mount(ctx) {
    const T = klgTamil()!;
    const A = klgTamilAudio();
    const setParam = ctx.params.get('set') || 'uyir';
    const normalizedSet = setParam === 'consonants' ? 'mei' : setParam === 'words' ? 'uyirmei' : setParam;
    const active = (s: string) => (normalizedSet === s ? 'btn-secondary' : 'btn-outline-secondary');

    ctx.root.innerHTML = `
      <div id="start-screen" class="card quiz-card p-4 text-center">
        <div class="card-body">
          <div class="game-card-icon mb-2">🫧</div>
          <h1 class="h3 fw-bold">Tamil Letter Bubbles</h1>
          <p class="text-muted">Listen carefully and pop the matching Tamil letter bubble!</p>
          <div id="level-slot"></div>
          <div id="set-links" class="d-flex flex-wrap justify-content-center gap-2 mb-3">
            <a class="btn btn-sm ${active('uyir')}" href="#play/tamil-letter-pop" data-q="">Vowels · உயிர்</a>
            <a class="btn btn-sm ${active('mei')}" href="#play/tamil-letter-pop?set=mei" data-q="set=mei">Consonants · மெய்</a>
            <a class="btn btn-sm ${active('uyirmei')}" href="#play/tamil-letter-pop?set=uyirmei" data-q="set=uyirmei">Compounds · உயிர்மெய்</a>
          </div>
          <p id="quiz-info">10 bubbles to pop · tap to hear again</p>
          <button id="start-btn" type="button" class="btn btn-lg text-white fw-bold px-5 mt-2" style="background: var(--klg-purple);">
            Start Popping
          </button>
        </div>
      </div>

      <section id="pop-screen" class="card quiz-card p-3 p-md-4 d-none">
        <div class="quiz-tools"><button type="button" id="pop-exit">← Change set</button><span id="pop-score" class="quiz-score-pill">⭐ 0</span></div>
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span id="pop-count" class="quiz-progress-text">1 / 10</span>
          <button id="pop-hear" type="button" class="tg-pill">🔊 Hear letter</button>
        </div>
        <div id="pop-field" class="tg-pop-field" role="group" aria-label="Letter bubbles"></div>
        <p id="pop-feedback" class="mg-feedback mt-2 mb-0" role="status"></p>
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
    ctx.root.querySelectorAll<HTMLAnchorElement>('#set-links a').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        ctx.sounds.click();
        ctx.navigateQuery(a.dataset['q'] || '');
      });
    });

    const $ = <T extends HTMLElement>(sel: string) => ctx.root.querySelector<T>(sel)!;
    const field = $('#pop-field');
    const feedback = $('#pop-feedback');
    const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) field.classList.add('still');

    function bankForSet(): string[] {
      if (setParam === 'mei' || setParam === 'consonants') return T.CONSONANTS.map((c) => c.tamil);
      if (setParam === 'uyirmei' || setParam === 'words') {
        const recorded = T.UYIRMEI.filter((u) => A?.has(u.tamil)).map((u) => u.tamil);
        return recorded.length >= 12 ? recorded : T.UYIRMEI.slice(0, 36).map((u) => u.tamil);
      }
      return T.VOWELS.map((v) => v.tamil);
    }

    const pool = bankForSet();
    let targets: string[] = [];
    let index = 0;
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let firstTry = true;
    let locked = false;
    let bubbles: BubbleItem[] = [];
    let rafId: number | null = null;
    let nextTimer: ReturnType<typeof setTimeout> | null = null;

    function stopMotion(): void {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (nextTimer !== null) {
        clearTimeout(nextTimer);
        nextTimer = null;
      }
    }

    ctx.onCleanup(stopMotion);

    function showScreen(which: 'start' | 'pop' | 'finish'): void {
      $('#start-screen').classList.toggle('d-none', which !== 'start');
      $('#pop-screen').classList.toggle('d-none', which !== 'pop');
      $('#finish-screen').classList.toggle('d-none', which !== 'finish');
    }

    function tick(): void {
      const w = field.clientWidth || 320;
      const h = field.clientHeight || 360;
      for (const b of bubbles) {
        b.x += b.vx;
        b.y += b.vy;
        if (b.x <= 4) { b.x = 4; b.vx = Math.abs(b.vx); }
        if (b.x + b.size >= w - 4) { b.x = Math.max(4, w - 4 - b.size); b.vx = -Math.abs(b.vx); }
        if (b.y <= 4) { b.y = 4; b.vy = Math.abs(b.vy); }
        if (b.y + b.size >= h - 4) { b.y = Math.max(4, h - 4 - b.size); b.vy = -Math.abs(b.vy); }
        b.btn.style.transform = `translate3d(${b.x}px, ${b.y}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    }

    function showRound(): void {
      stopMotion();
      if (index >= targets.length) {
        showScreen('finish');
        ctx.finish({ score, total: ROUND_SIZE, bestStreak, el: $('#finish-summary') });
        $('#finish-screen').focus();
        return;
      }
      firstTry = true;
      locked = false;
      const target = targets[index];
      $('#pop-count').textContent = `${index + 1} / ${ROUND_SIZE}`;
      $('#pop-score').textContent = `⭐ ${score}`;
      feedback.textContent = 'Listen and tap the matching bubble!';

      const others = T.shuffle(pool.filter((l) => l !== target)).slice(0, 5);
      const choices = T.shuffle([target, ...others]);

      field.replaceChildren();
      bubbles = [];
      const w = Math.max(field.clientWidth || 320, 260);
      const h = Math.max(field.clientHeight || 360, 260);
      const size = w < 380 ? 68 : 78;

      choices.forEach((glyph, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tg-bubble';
        btn.setAttribute('lang', 'ta');
        btn.textContent = glyph;
        btn.style.width = `${size}px`;
        btn.style.height = `${size}px`;
        const col = i % 3;
        const row = Math.floor(i / 3);
        const x = Math.min(w - size - 8, 12 + col * ((w - size - 24) / 2.2));
        const y = Math.min(h - size - 8, 20 + row * ((h - size - 40) / 1.6));
        if (!reducedMotion) btn.style.transform = `translate3d(${x}px, ${y}px, 0)`;

        btn.addEventListener('click', () => {
          if (locked || btn.disabled) return;
          if (glyph === target) {
            locked = true;
            btn.classList.add('popped');
            if (firstTry) {
              score += 1;
              streak += 1;
              bestStreak = Math.max(bestStreak, streak);
            }
            $('#pop-score').textContent = `⭐ ${score}`;
            feedback.textContent = `Pop! That is ${target}!`;
            ctx.cheer(btn);
            nextTimer = setTimeout(() => {
              index += 1;
              showRound();
            }, 420);
          } else {
            firstTry = false;
            streak = 0;
            btn.classList.add('wrong');
            btn.disabled = true;
            feedback.textContent = `That one is ${glyph}. Listen again!`;
            ctx.oops();
          }
        });

        field.appendChild(btn);
        bubbles.push({
          btn,
          x,
          y,
          vx: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.45),
          vy: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.45),
          size,
        });
      });

      if (!reducedMotion) rafId = requestAnimationFrame(tick);
      A?.say(target);
    }

    function start(): void {
      ctx.sounds.click();
      score = 0;
      streak = 0;
      bestStreak = 0;
      index = 0;
      const bag: string[] = [];
      while (bag.length < ROUND_SIZE) bag.push(...T.shuffle(pool));
      targets = bag.slice(0, ROUND_SIZE);
      showScreen('pop');
      showRound();
    }

    $('#start-btn').addEventListener('click', start);
    $('#play-again').addEventListener('click', start);
    $('#pop-exit').addEventListener('click', () => {
      stopMotion();
      showScreen('start');
    });
    $('#pop-hear').addEventListener('click', () => {
      if (index < targets.length) A?.say(targets[index]);
    });
    $('#more-games').addEventListener('click', (e) => {
      e.preventDefault();
      ctx.goWorld();
    });
  },
};
