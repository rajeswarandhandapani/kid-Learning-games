import type { CustomGameDefinition } from '../../game/custom-types';

interface SentenceEntry {
  id: string;
  category: string;
  before: string;
  word: string;
  after: string;
  clue: string;
  emoji: string;
  alternatives?: string[];
}

interface TamilSentenceDataGlobal {
  sentences: SentenceEntry[];
  normalize(v: string): string;
  letters(v: string): string[];
  vowels: string[];
  consonants: string[];
  signs: string[];
}

const ROUND_SIZE = 10;

function sentenceData(): TamilSentenceDataGlobal {
  return (window as unknown as { TamilSentenceData: TamilSentenceDataGlobal }).TamilSentenceData;
}

function shuffle<T>(list: readonly T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function chooseBlankLetter(word: string, data: TamilSentenceDataGlobal): { prefix: string; letter: string; suffix: string } {
  const parts = data.letters(word);
  if (parts.length <= 1) return { prefix: '', letter: parts[0] || word, suffix: '' };
  const idx = Math.floor(Math.random() * parts.length);
  return {
    prefix: parts.slice(0, idx).join(''),
    letter: parts[idx],
    suffix: parts.slice(idx + 1).join(''),
  };
}

function makeTypingGame(mode: 'word' | 'letters'): CustomGameDefinition {
  const isWord = mode === 'word';
  return {
    kind: 'custom',
    id: isWord ? 'tamil-sentence-words' : 'tamil-missing-letters',
    bodyClass: 'tamil-typing-page',
    shellClass: 'typing-shell',
    mount(ctx) {
      const data = sentenceData();
      const altId = isWord ? 'tamil-missing-letters' : 'tamil-sentence-words';
      const altLabel = isWord ? 'Try missing letters instead →' : 'Try whole words instead →';

      ctx.root.innerHTML = `
        <section id="start-screen" class="card quiz-card p-4 text-center">
          <div class="typing-emblem" aria-hidden="true" lang="ta">${isWord ? 'சொல்' : 'அ'}</div>
          <p class="eyebrow">TAMIL · TYPE & LEARN</p>
          <h1 class="tamil-text" lang="ta">${isWord ? 'சொல்லைத் தட்டச்சு செய்வோம்' : 'எழுத்தை நிரப்புவோம்'}</h1>
          <h2 class="h4">${isWord ? 'Tamil Sentence Typing' : 'Tamil Missing Letters'}</h2>
          <p>${
            isWord
              ? 'Read the sentence and type the missing Tamil word that matches the clue.'
              : 'Read the sentence and type only the missing Tamil letter, including its vowel sign.'
          }</p>
          <p class="text-muted">Use your device’s Tamil keyboard, or tap letters on the keyboard below each question. No timer. Try as often as you like.</p>
          <div id="level-slot"></div>
          <details class="kid-more">
            <summary>More options</summary>
            <label class="typing-category" for="sentence-category">Choose your sentences
              <select id="sentence-category">
                <option value="all">All topics</option>
                <option value="animals">Animals · விலங்குகள்</option>
                <option value="nature">Nature · இயற்கை</option>
                <option value="everyday">Everyday life · அன்றாட வாழ்க்கை</option>
              </select>
            </label>
          </details>
          <button id="start-btn" class="quiz-next" type="button">Let’s type →</button>
          <a id="typing-alt-link" class="typing-other" href="#play/${altId}">${altLabel}</a>
        </section>

        <section id="typing-screen" class="card quiz-card p-4 d-none" aria-label="Tamil typing activity">
          <div class="typing-toolbar"><button id="typing-exit" class="surprise-button" type="button">← Change topic</button><span id="typing-counter"></span><span class="untimed-label">No timer</span></div>
          <progress id="typing-progress" value="0" max="10" aria-label="Completed sentences"></progress>
          <div class="typing-clue"><span id="clue-emoji" aria-hidden="true"></span><span><span class="small text-muted">WORD CLUE</span><strong id="clue-word"></strong></span></div>
          <p id="typing-instruction">${
            isWord
              ? 'Type the missing Tamil word in the box below.'
              : 'Read the sentence and type only the missing Tamil letter, including its vowel sign.'
          }</p>
          <p id="typing-sentence" class="tamil-text" lang="ta" tabindex="-1"></p>
          <form id="typing-form" novalidate>
            <label id="answer-label" for="tamil-answer">${isWord ? 'Type the missing Tamil word' : 'Type only the missing Tamil letter'}</label>
            <div class="typing-answer-row"><input id="tamil-answer" class="tamil-text" lang="ta" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" aria-describedby="typing-sentence typing-instruction clue-word keyboard-note typing-feedback"><button id="check-answer" class="quiz-next" type="submit">Check answer ✓</button></div>
          </form>
          <div class="typing-help-row"><button id="show-answer" type="button">Show answer</button><span id="answer-length" class="small text-muted"></span></div>
          <p id="typing-feedback" role="status" aria-live="polite"></p>
          <button id="typing-next" class="quiz-next" type="button" hidden>Next sentence →</button>
          <details id="tamil-keyboard" open><summary>Tamil keyboard <span lang="ta">தமிழ் விசைப்பலகை</span></summary>
            <div class="keyboard-composer"><div><span class="small text-muted">Your answer</span><span id="keyboard-preview" class="tamil-text" lang="ta">…</span></div><button id="keyboard-check" type="button">Check ✓</button></div>
            <p id="keyboard-note">Tap a vowel. For a consonant, choose it first, then tap its form. You can also type with your device’s Tamil keyboard.</p>
            <div class="keyboard-top"><span class="keyboard-label">Vowels · <span lang="ta">உயிர்</span></span><div><button id="keyboard-backspace" type="button" aria-label="Delete previous Tamil letter">⌫ Delete letter</button><button id="keyboard-clear" type="button">Clear</button></div></div>
            <div id="vowel-keys" class="tamil-key-grid" role="group" aria-label="Tamil vowels"></div>
            <p class="keyboard-label">1. Choose a consonant · <span lang="ta">மெய்</span></p>
            <div id="consonant-keys" class="tamil-key-grid" role="group" aria-label="Choose a Tamil consonant"></div>
            <p class="keyboard-label">2. Tap its form · <span lang="ta">உயிர்மெய்</span></p>
            <div id="form-keys" class="tamil-key-grid" role="group" aria-label="Consonant vowel forms"></div>
          </details>
        </section>

        <section id="typing-results" class="card results-card p-4 d-none" tabindex="-1">
          <div class="typing-emblem" aria-hidden="true">🌟</div><h2 lang="ta" class="tamil-text">நன்றாகச் செய்தாய்!</h2><h3>You practiced Tamil!</h3><p id="typing-result-summary"></p><p id="typing-reward" class="fw-bold"></p>
          <h4 class="h5 text-start">Your completed sentences</h4><ol id="typing-review" class="text-start"></ol>
          <div class="typing-result-actions"><button id="play-again-btn" class="quiz-next" type="button">Play again →</button><button id="results-topic" class="surprise-button" type="button">Choose a topic</button><a id="typing-more-games" href="#world/${ctx.game.subject}">More games</a></div>
        </section>
      `;

      const levelRow = ctx.renderLevelRow();
      if (levelRow) ctx.root.querySelector('#level-slot')!.appendChild(levelRow);

      const $ = <T extends HTMLElement>(sel: string) => ctx.root.querySelector<T>(sel)!;
      const startScreen = $('#start-screen');
      const typingScreen = $('#typing-screen');
      const resultsScreen = $('#typing-results');
      const categorySelect = $<HTMLSelectElement>('#sentence-category');
      const input = $<HTMLInputElement>('#tamil-answer');
      const progress = $<HTMLProgressElement>('#typing-progress');
      const feedback = $('#typing-feedback');
      const sentenceEl = $('#typing-sentence');
      const nextBtn = $<HTMLButtonElement>('#typing-next');
      const previewEl = $('#keyboard-preview');
      const vowelGrid = $('#vowel-keys');
      const consonantGrid = $('#consonant-keys');
      const formGrid = $('#form-keys');

      let queue: SentenceEntry[] = [];
      let index = 0;
      let firstTryScore = 0;
      let showedAnswer = false;
      let completed = false;
      let composing = false;
      let activeBlank: { prefix: string; letter: string; suffix: string } | null = null;
      let activeConsonant = data.consonants[0];
      let reviewItems: Array<{ row: SentenceEntry; usedHelp: boolean }> = [];

      function showScreen(which: 'start' | 'typing' | 'results'): void {
        startScreen.classList.toggle('d-none', which !== 'start');
        typingScreen.classList.toggle('d-none', which !== 'typing');
        resultsScreen.classList.toggle('d-none', which !== 'results');
      }

      function syncPreview(): void {
        const val = input.value.trim();
        previewEl.textContent = val || '…';
      }

      function renderForms(base: string): void {
        activeConsonant = base;
        consonantGrid.querySelectorAll('button').forEach((b) => {
          b.setAttribute('aria-pressed', String(b.dataset['base'] === base));
        });
        formGrid.replaceChildren();
        for (const sign of data.signs) {
          const glyph = base + sign;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tamil-key tamil-text';
          btn.setAttribute('lang', 'ta');
          btn.textContent = glyph;
          btn.addEventListener('click', () => {
            if (completed) return;
            input.value += glyph;
            syncPreview();
            input.focus();
          });
          formGrid.appendChild(btn);
        }
      }

      function buildKeyboard(): void {
        vowelGrid.replaceChildren();
        for (const v of data.vowels) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tamil-key tamil-text';
          btn.setAttribute('lang', 'ta');
          btn.textContent = v;
          btn.addEventListener('click', () => {
            if (completed) return;
            input.value += v;
            syncPreview();
            input.focus();
          });
          vowelGrid.appendChild(btn);
        }

        consonantGrid.replaceChildren();
        for (const c of data.consonants) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tamil-key tamil-text';
          btn.setAttribute('lang', 'ta');
          btn.dataset['base'] = c;
          btn.textContent = c + '்';
          btn.setAttribute('aria-pressed', String(c === activeConsonant));
          btn.addEventListener('click', () => renderForms(c));
          consonantGrid.appendChild(btn);
        }
        renderForms(activeConsonant);
      }

      function expectedDisplay(row: SentenceEntry): string {
        return isWord ? row.word : activeBlank!.letter;
      }

      function showQuestion(): void {
        if (index >= queue.length) {
          ctx.progress.record({ gameId: ctx.game.id, score: firstTryScore, total: queue.length });
          showScreen('results');
          $('#typing-result-summary').textContent = `You completed ${queue.length} sentences — ${firstTryScore} without showing the answer!`;
          $('#typing-reward').textContent = firstTryScore >= 8 ? 'அருமை! Fantastic Tamil typing!' : 'நன்று! Great Tamil practice!';
          const ol = $('#typing-review');
          ol.replaceChildren();
          for (const item of reviewItems) {
            const li = document.createElement('li');
            const p = document.createElement('p');
            p.className = 'tamil-text';
            p.setAttribute('lang', 'ta');
            p.textContent = `${item.row.before}${item.row.word}${item.row.after}`;
            const sub = document.createElement('small');
            sub.className = 'text-muted';
            sub.textContent = `${item.row.emoji} ${item.row.clue}${item.usedHelp ? ' (shown)' : ''}`;
            li.append(p, sub);
            ol.appendChild(li);
          }
          resultsScreen.focus();
          return;
        }

        const row = queue[index];
        showedAnswer = false;
        completed = false;
        activeBlank = isWord ? null : chooseBlankLetter(row.word, data);

        $('#typing-counter').textContent = `Sentence ${index + 1} / ${queue.length}`;
        progress.value = index;
        progress.max = queue.length;
        $('#clue-emoji').textContent = row.emoji;
        $('#clue-word').textContent = row.clue;

        sentenceEl.replaceChildren();
        const blank = document.createElement('span');
        blank.className = 'sentence-blank';
        blank.textContent = '_____';

        if (isWord) {
          sentenceEl.append(
            document.createTextNode(row.before),
            blank,
            document.createTextNode(row.after),
          );
          $('#answer-length').textContent = `${data.letters(row.word).length} Tamil letters`;
        } else {
          // Preserve exact 5 child nodes: [before, prefix, blank, suffix, after]
          sentenceEl.append(
            document.createTextNode(row.before),
            document.createTextNode(activeBlank!.prefix),
            blank,
            document.createTextNode(activeBlank!.suffix),
            document.createTextNode(row.after),
          );
          $('#answer-length').textContent = '1 Tamil letter';
        }

        input.disabled = false;
        input.value = '';
        input.removeAttribute('aria-invalid');
        syncPreview();
        feedback.textContent = '';
        feedback.className = '';
        nextBtn.hidden = true;
        input.focus();
      }

      function checkSubmission(): void {
        if (completed || composing) return;
        const row = queue[index];
        const raw = data.normalize(input.value);
        if (!raw) {
          feedback.textContent = 'Type your answer in Tamil first.';
          feedback.className = 'try-again';
          input.setAttribute('aria-invalid', 'true');
          return;
        }

        let isCorrect = false;
        if (isWord) {
          const accepted = [row.word, ...(row.alternatives || [])].map((w) => data.normalize(w));
          isCorrect = accepted.includes(raw);
        } else {
          isCorrect = raw === data.normalize(activeBlank!.letter);
          if (!isCorrect && raw === data.normalize(row.word)) {
            feedback.textContent = 'Type only the missing letter, not the whole word.';
            feedback.className = 'try-again';
            input.setAttribute('aria-invalid', 'true');
            ctx.oops();
            return;
          }
        }

        if (isCorrect) {
          completed = true;
          input.disabled = true;
          input.removeAttribute('aria-invalid');
          sentenceEl.textContent = `${row.before}${row.word}${row.after}`;
          feedback.textContent = `அருமை! Correct: ${row.word}`;
          feedback.className = 'answer-correct';
          progress.value = index + 1;
          if (!showedAnswer) firstTryScore += 1;
          reviewItems.push({ row, usedHelp: showedAnswer });
          nextBtn.hidden = false;
          nextBtn.textContent = index + 1 >= queue.length ? 'See results →' : 'Next sentence →';
          ctx.cheer(nextBtn);
        } else {
          input.setAttribute('aria-invalid', 'true');
          feedback.textContent = 'Good try! Check the letters and try again.';
          feedback.className = 'try-again';
          ctx.oops();
        }
      }

      function startRound(): void {
        ctx.sounds.click();
        const cat = categorySelect.value;
        const level = ctx.params.get('level');
        const filtered = cat === 'all' ? data.sentences : data.sentences.filter((s) => s.category === cat);
        const byLevel = level === '1' ? filtered.filter((s) => data.letters(s.word).length <= 3) : filtered;
        const pool = byLevel.length >= ROUND_SIZE ? byLevel : filtered.length >= ROUND_SIZE ? filtered : data.sentences;
        queue = shuffle(pool).slice(0, ROUND_SIZE);
        index = 0;
        firstTryScore = 0;
        reviewItems = [];
        buildKeyboard();
        showScreen('typing');
        showQuestion();
      }

      input.addEventListener('compositionstart', () => { composing = true; });
      input.addEventListener('compositionend', () => { composing = false; syncPreview(); });
      input.addEventListener('input', () => syncPreview());

      $('#typing-form').addEventListener('submit', (e) => {
        e.preventDefault();
        checkSubmission();
      });
      $('#keyboard-check').addEventListener('click', checkSubmission);
      $('#keyboard-backspace').addEventListener('click', () => {
        if (completed) return;
        const parts = data.letters(input.value);
        parts.pop();
        input.value = parts.join('');
        syncPreview();
        input.focus();
      });
      $('#keyboard-clear').addEventListener('click', () => {
        if (completed) return;
        input.value = '';
        syncPreview();
        input.focus();
      });
      $('#show-answer').addEventListener('click', () => {
        if (completed) return;
        showedAnswer = true;
        feedback.textContent = `Answer: ${expectedDisplay(queue[index])}`;
        feedback.className = '';
      });
      nextBtn.addEventListener('click', () => {
        index += 1;
        showQuestion();
      });
      $('#start-btn').addEventListener('click', startRound);
      $('#play-again-btn').addEventListener('click', startRound);
      $('#typing-exit').addEventListener('click', () => showScreen('start'));
      $('#results-topic').addEventListener('click', () => showScreen('start'));
      $('#typing-alt-link').addEventListener('click', (e) => {
        e.preventDefault();
        ctx.sounds.click();
        ctx.openGame(altId);
      });
      $('#typing-more-games').addEventListener('click', (e) => {
        e.preventDefault();
        ctx.goWorld();
      });
    },
  };
}

export const tamilSentenceWordsGame = makeTypingGame('word');
export const tamilMissingLettersGame = makeTypingGame('letters');
