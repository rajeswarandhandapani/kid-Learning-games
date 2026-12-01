import type { CustomGameDefinition } from '../../game/custom-types';
import { klgMathVis, levelParam } from '../round-helpers';

const TREATS = ['🍪', '🍬', '🍓', '🥟', '🍩', '🧁', '🍎', '🎈'] as const;
const FRIENDS = ['🐻', '🐰', '🐼', '🦊', '🐯', '🐨'] as const;
const ROUND = 6;

interface Story {
  people: number;
  each: number;
  left: number;
  total: number;
  emoji: string;
}

export const shareFairlyGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'share-fairly',
  mount(ctx) {
    const V = klgMathVis();
    const level = levelParam(ctx.params, [1, 3], 2);
    const active = (val: string) => (String(level) === val ? 'btn-secondary' : 'btn-outline-secondary');

    ctx.root.innerHTML = `
      <div id="start-screen" class="card quiz-card p-4 text-center">
        <div class="card-body">
          <div class="game-card-icon mb-2">🧺</div>
          <h1 class="h3 fw-bold">Share It Fairly</h1>
          <p class="text-muted">Deal the treats onto the plates — is it fair?</p>
          <div id="level-slot"></div>
          <div id="level-links" class="d-flex flex-wrap justify-content-center gap-2 mb-3">
            <a class="btn btn-sm ${active('1')}" href="#play/share-fairly?level=1" data-q="level=1">Level 1 · no leftovers</a>
            <a class="btn btn-sm ${active('2')}" href="#play/share-fairly" data-q="">Level 2 · some leftovers</a>
            <a class="btn btn-sm ${active('3')}" href="#play/share-fairly?level=3" data-q="level=3">Level 3 · bigger shares</a>
          </div>
          <p id="quiz-info">6 sharing stories · no timer</p>
          <p class="text-muted mb-1"><small>Tap a plate to give that friend one treat, or give everyone one at a time. When it's fair, say how many each friend got and how many are left over.</small></p>
          <button id="start-btn" type="button" class="btn btn-lg text-white fw-bold px-5 mt-2" style="background: var(--klg-purple);">
            Let’s play
          </button>
        </div>
      </div>

      <section id="share-screen" class="card quiz-card p-3 p-md-4 d-none">
        <div class="quiz-tools"><button type="button" id="share-exit">← Change activity</button><span id="share-score" class="quiz-score-pill">⭐ 0</span></div>
        <div class="mg-toolbar"><span id="share-count" class="quiz-progress-text">Story 1 / 6</span></div>
        <p id="share-task" class="mg-task"></p>
        <div id="share-pile" class="sf-pile" role="img"></div>
        <div id="share-plates" class="sf-plates" role="group" aria-label="Friends' plates"></div>
        <div class="mg-actions">
          <button id="share-deal" type="button" class="mg-pill">🔁 Give everyone one</button>
          <button id="share-undo" type="button" class="mg-pill">↺ Undo</button>
          <button id="share-done" type="button" class="quiz-next m-0">✓ It's fair!</button>
        </div>
        <p id="share-feedback" class="mg-feedback" role="status"></p>
        <div id="share-question"></div>
        <button id="share-next" type="button" class="quiz-next" hidden>Next story →</button>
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
    let stories: Story[] = [];
    let index = 0;
    let score = 0;
    let story!: Story;
    let plates: number[] = [];
    let pile = 0;
    let history: number[][] = [];
    let phase: 'deal' | 'ask-each' = 'deal';
    let firstTry = true;
    let askTimer: ReturnType<typeof setTimeout> | null = null;

    ctx.onCleanup(() => {
      if (askTimer !== null) clearTimeout(askTimer);
    });

    function makeStory(): Story {
      const people = V.rand(2, level === 1 ? 4 : level === 2 ? 5 : 6);
      const each = V.rand(2, level === 3 ? 7 : 5);
      const leftoverChance = level === 1 ? 0 : level === 2 ? 0.4 : 0.7;
      const left = Math.random() < leftoverChance ? V.rand(1, people - 1) : 0;
      return { people, each, left, total: people * each + left, emoji: V.pick(TREATS) };
    }

    function draw() {
      const pileBox = $('#share-pile');
      pileBox.replaceChildren();
      for (let i = 0; i < pile; i++) {
        const s = document.createElement('span');
        s.className = 'mv-item';
        s.textContent = story.emoji;
        pileBox.appendChild(s);
      }
      if (!pile) pileBox.textContent = 'The pile is empty!';
      pileBox.setAttribute('aria-label', `${pile} ${story.emoji} left in the pile`);

      const box = $('#share-plates');
      box.replaceChildren();
      plates.forEach((n, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sf-plate';
        b.disabled = phase !== 'deal' || !pile;
        b.setAttribute('aria-label', `${FRIENDS[i]} friend ${i + 1}: ${n} ${story.emoji}. Tap to give one more.`);
        const who = document.createElement('span');
        who.className = 'sf-who';
        who.textContent = FRIENDS[i];
        const count = document.createElement('span');
        count.className = 'sf-count';
        count.textContent = String(n);
        b.append(
          who,
          ...Array.from({ length: n }, () => Object.assign(document.createElement('span'), { textContent: story.emoji })),
          count,
        );
        b.addEventListener('click', () => give(i));
        box.appendChild(b);
      });
      $<HTMLButtonElement>('#share-deal').disabled = phase !== 'deal' || pile < story.people;
      $<HTMLButtonElement>('#share-undo').disabled = phase !== 'deal' || !history.length;
    }

    function give(i: number) {
      if (!pile || phase !== 'deal') return;
      plates[i] += 1;
      pile -= 1;
      history.push([i]);
      ctx.sounds.click();
      draw();
    }

    function dealRound() {
      if (pile < story.people) return;
      plates = plates.map((n) => n + 1);
      pile -= story.people;
      history.push(plates.map((_, i) => i));
      draw();
    }

    function undo() {
      const last = history.pop();
      if (!last) return;
      last.forEach((i) => {
        plates[i] -= 1;
        pile += 1;
      });
      draw();
    }

    function ask(text: string, answer: number, mistakes: number[], then: () => void, includeZero?: boolean) {
      const q = $('#share-question');
      q.replaceChildren();
      const p = document.createElement('p');
      p.className = 'mg-task mb-1';
      p.textContent = text;
      const row = document.createElement('div');
      row.className = 'sf-answer';
      const options: number[] = includeZero
        ? V.shuffle([answer, ...[...new Set(mistakes)].filter((v) => v >= 0 && v !== answer).slice(0, 3)]).sort(
            (x: number, y: number) => x - y,
          )
        : V.numberChoices(answer, mistakes).sort((x: number, y: number) => x - y);
      options.forEach((v) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = String(v);
        b.addEventListener('click', () => {
          if (v === answer) {
            b.classList.add('correct');
            row.querySelectorAll('button').forEach((x) => (x.disabled = true));
            ctx.cheer(b);
            askTimer = setTimeout(then, 500);
          } else {
            firstTry = false;
            b.classList.add('incorrect');
            b.disabled = true;
            ctx.oops();
            $('#share-feedback').textContent = 'Look at the plates again and count one plate.';
          }
        });
        row.appendChild(b);
      });
      q.append(p, row);
      row.querySelector('button')?.focus();
    }

    function finishStory() {
      if (firstTry) score += 1;
      $('#share-score').textContent = `⭐ ${score}`;
      const s = story;
      $('#share-question').replaceChildren(
        Object.assign(document.createElement('p'), {
          className: 'mg-task',
          textContent: s.left
            ? `${s.total} ÷ ${s.people} = ${s.each} remainder ${s.left}`
            : `${s.total} ÷ ${s.people} = ${s.each}`,
        }),
      );
      $('#share-feedback').textContent = s.left
        ? `Each friend gets ${s.each}, and ${s.left} ${s.left === 1 ? 'is' : 'are'} left over.`
        : `Each friend gets ${s.each}. Nothing is left over!`;
      const nextBtn = $('#share-next');
      nextBtn.hidden = false;
      nextBtn.focus();
    }

    function done() {
      const most = Math.max(...plates);
      const least = Math.min(...plates);
      if (most !== least) {
        ctx.oops();
        $('#share-feedback').textContent =
          `Not fair yet — one friend has ${most} and another has ${least}. Even them out (↺ Undo helps).`;
        ctx.root.querySelectorAll('.sf-plate').forEach((p, i) => p.classList.toggle('uneven', plates[i] !== least));
        return;
      }
      if (pile >= story.people) {
        ctx.oops();
        $('#share-feedback').textContent = `There are still ${pile} in the pile — enough to give everyone one more!`;
        return;
      }
      phase = 'ask-each';
      ['#share-deal', '#share-undo', '#share-done'].forEach((sel) => ($(sel).hidden = true));
      draw();
      ctx.cheer($('#share-plates'));
      $('#share-feedback').textContent = pile
        ? `Fair! ${pile} can't be shared without someone getting more.`
        : 'Fair! Everyone has the same.';
      ask(
        `How many ${story.emoji} does each friend get?`,
        story.each,
        [story.people, story.each + 1, story.each - 1, story.total - story.people],
        () => {
          if (story.left || level > 1) {
            ask(
              'How many are left over?',
              story.left,
              [0, 1, 2, 3, story.people].filter((v) => v !== story.left),
              finishStory,
              true,
            );
          } else {
            finishStory();
          }
        },
      );
    }

    function show() {
      story = stories[index];
      plates = Array(story.people).fill(0);
      pile = story.total;
      history = [];
      phase = 'deal';
      firstTry = true;
      $('#share-count').textContent = `Story ${index + 1} / ${stories.length}`;
      $('#share-score').textContent = `⭐ ${score}`;
      $('#share-task').textContent = `Share ${story.total} ${story.emoji} fairly between ${story.people} friends.`;
      $('#share-feedback').textContent = 'Tap a plate to give it one treat.';
      $('#share-question').replaceChildren();
      $('#share-next').hidden = true;
      ['#share-deal', '#share-undo', '#share-done'].forEach((sel) => ($(sel).hidden = false));
      draw();
    }

    function start() {
      stories = Array.from({ length: ROUND }, makeStory);
      index = 0;
      score = 0;
      $('#start-screen').classList.add('d-none');
      $('#finish-screen').classList.add('d-none');
      $('#share-screen').classList.remove('d-none');
      show();
    }

    function next() {
      index += 1;
      if (index < stories.length) return show();
      $('#share-screen').classList.add('d-none');
      $('#finish-screen').classList.remove('d-none');
      ctx.finish({ score, total: stories.length, el: $('#finish-summary') });
      $('#play-again').focus();
    }

    $('#start-btn').addEventListener('click', start);
    $('#play-again').addEventListener('click', start);
    $('#share-deal').addEventListener('click', dealRound);
    $('#share-undo').addEventListener('click', undo);
    $('#share-done').addEventListener('click', done);
    $('#share-next').addEventListener('click', next);
    $('#share-exit').addEventListener('click', () => {
      if (askTimer !== null) clearTimeout(askTimer);
      $('#share-screen').classList.add('d-none');
      $('#start-screen').classList.remove('d-none');
      $('#start-btn').focus();
    });
    $('#more-games').addEventListener('click', (e) => {
      e.preventDefault();
      ctx.goWorld();
    });
  },
};
