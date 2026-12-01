import type { CustomGameDefinition } from '../../game/custom-types';
import { klgTamil, klgTamilAudio, type TamilLetterInfo } from '../tamil/tamil-helpers';

type TabKind = 'uyir' | 'mei' | 'uyirmei';

export const tamilLetterChartGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'tamil-letter-chart',
  wide: true,
  bodyClass: 'tamil-activity',
  mount(ctx) {
    const T = klgTamil()!;
    const A = klgTamilAudio();
    let activeTab: TabKind = 'uyir';
    let selectedLetter = T.VOWELS[0].tamil;

    ctx.root.innerHTML = `
      <div class="card quiz-card p-3 p-md-4">
        <div class="tg-chart-head">
          <div>
            <h1 class="h3 fw-bold mb-1">Tamil Letter Chart</h1>
            <p class="tg-subtitle mb-0" lang="ta">தமிழ் எழுத்து அட்டவணை · Tap any letter to hear it</p>
          </div>
          <p id="voice-note" class="tg-voice-note"></p>
        </div>

        <div class="tg-tabs" role="tablist" aria-label="Tamil letter sets">
          <button id="tab-uyir" type="button" role="tab" aria-selected="true">Vowels · உயிர் (12)</button>
          <button id="tab-mei" type="button" role="tab" aria-selected="false">Consonants · மெய் (19)</button>
          <button id="tab-uyirmei" type="button" role="tab" aria-selected="false">Compound · உயிர்மெய் (216)</button>
        </div>

        <div id="chart-detail" class="tg-detail" aria-live="polite"></div>
        <div id="chart-grid"></div>
      </div>
    `;

    const $ = <T extends HTMLElement>(sel: string) => ctx.root.querySelector<T>(sel)!;
    const detail = $('#chart-detail');
    const grid = $('#chart-grid');
    const voiceNoteEl = $('#voice-note');
    const refreshVoiceNote = () => {
      const tts = A?.tamilVoice();
      voiceNoteEl.textContent = tts
        ? '🎙️ Real Tamil voice recordings, plus this device’s Tamil voice for anything not recorded.'
        : '🎙️ Real Tamil voice recordings. A few rare letters are taught by blending their sounds (க் + இ → கி).';
    };
    refreshVoiceNote();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof speechSynthesis.addEventListener === 'function') {
      speechSynthesis.addEventListener('voiceschanged', refreshVoiceNote);
      ctx.onCleanup(() => speechSynthesis.removeEventListener('voiceschanged', refreshVoiceNote));
    }

    function kindLabel(info: TamilLetterInfo | null): string {
      if (!info) return 'Tamil letter';
      if (info.kind === 'vowel') return info.short ? 'Short vowel · குறில்' : 'Long vowel · நெடில்';
      if (info.kind === 'consonant') {
        const grp = info.group === 'hard' ? 'Hard · வல்லினம்' : info.group === 'soft' ? 'Soft · மெல்லினம்' : 'Middle · இடையினம்';
        return `Consonant · மெய் (${grp})`;
      }
      if (info.kind === 'aytham') return 'Aytham · ஆய்த எழுத்து';
      return `${info.mei} + ${info.vowel} · உயிர்மெய்`;
    }

    function selectLetter(letter: string, speak = true): void {
      selectedLetter = letter;
      if (speak && A) A.say(letter);
      const info = T.info(letter);
      grid.querySelectorAll('.tg-letter').forEach((b) => {
        b.classList.toggle('selected', b.textContent === letter);
      });

      detail.replaceChildren();
      const big = document.createElement('div');
      big.className = 'tg-detail-letter d-flex align-items-center justify-content-center';
      big.setAttribute('lang', 'ta');
      big.textContent = letter;

      const text = document.createElement('div');
      text.className = 'tg-detail-text';
      const soundEl = document.createElement('div');
      soundEl.className = 'tg-detail-sound';
      soundEl.textContent = info ? `"${info.sound}"` : letter;
      const kindEl = document.createElement('p');
      kindEl.className = 'tg-detail-kind';
      kindEl.textContent = kindLabel(info);

      const actions = document.createElement('div');
      actions.className = 'tg-detail-actions';

      const hearBtn = document.createElement('button');
      hearBtn.type = 'button';
      hearBtn.className = 'tg-pill';
      hearBtn.textContent = '🔊 Hear';
      hearBtn.addEventListener('click', () => A?.say(letter));
      actions.appendChild(hearBtn);

      if (info?.kind === 'uyirmei') {
        const blendBtn = document.createElement('button');
        blendBtn.type = 'button';
        blendBtn.className = 'tg-pill';
        blendBtn.textContent = `🔗 Hear parts (${info.mei} + ${info.vowel})`;
        blendBtn.addEventListener('click', () => A?.blend(letter));
        actions.appendChild(blendBtn);
      }

      if (ctx.angularGameIds.has('tamil-tracing')) {
        const traceLink = document.createElement('a');
        traceLink.className = 'tg-pill text-decoration-none';
        traceLink.href = `#play/tamil-tracing`;
        traceLink.textContent = '✍️ Trace letters';
        traceLink.addEventListener('click', (e) => {
          e.preventDefault();
          ctx.sounds.click();
          ctx.openGame('tamil-tracing');
        });
        actions.appendChild(traceLink);
      }

      text.append(soundEl, kindEl, actions);
      detail.append(big, text);
    }

    function renderGrid(): void {
      grid.replaceChildren();
      (['uyir', 'mei', 'uyirmei'] as const).forEach((tab) => {
        const el = $(`#tab-${tab}`);
        el.setAttribute('aria-selected', String(tab === activeTab));
      });

      if (activeTab === 'uyir') {
        const wrap = document.createElement('div');
        wrap.className = 'tg-chart tg-chart-12';
        for (const v of T.VOWELS) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `tg-letter ${v.short ? 'short' : 'long'}`;
          btn.setAttribute('lang', 'ta');
          btn.textContent = v.tamil;
          if (v.tamil === selectedLetter) btn.classList.add('selected');
          btn.addEventListener('click', () => selectLetter(v.tamil));
          wrap.appendChild(btn);
        }
        const legend = document.createElement('p');
        legend.className = 'tg-legend small text-muted mt-3 mb-0';
        legend.innerHTML = `<span class="tg-key short">குறில் Short</span> <span class="tg-key long">நெடில் Long</span>`;
        grid.append(wrap, legend);
      } else if (activeTab === 'mei') {
        const wrap = document.createElement('div');
        wrap.className = 'tg-chart tg-chart-6';
        for (const c of T.CONSONANTS) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `tg-letter ${c.group}`;
          btn.setAttribute('lang', 'ta');
          btn.textContent = c.tamil;
          if (c.tamil === selectedLetter) btn.classList.add('selected');
          btn.addEventListener('click', () => selectLetter(c.tamil));
          wrap.appendChild(btn);
        }
        const aythamBtn = document.createElement('button');
        aythamBtn.type = 'button';
        aythamBtn.className = 'tg-letter aytham';
        aythamBtn.setAttribute('lang', 'ta');
        aythamBtn.textContent = T.AYTHAM.tamil;
        if (T.AYTHAM.tamil === selectedLetter) aythamBtn.classList.add('selected');
        aythamBtn.addEventListener('click', () => selectLetter(T.AYTHAM.tamil));
        wrap.appendChild(aythamBtn);

        const legend = document.createElement('p');
        legend.className = 'tg-legend small text-muted mt-3 mb-0';
        legend.innerHTML = `<span class="tg-key hard">வல்லினம் Hard</span> <span class="tg-key soft">மெல்லினம் Soft</span> <span class="tg-key middle">இடையினம் Middle</span>`;
        grid.append(wrap, legend);
      } else {
        const wrap = document.createElement('div');
        wrap.className = 'tg-grid-wrap';
        const table = document.createElement('table');
        table.className = 'tg-grid';
        const cap = document.createElement('caption');
        cap.textContent = 'Tap any letter to hear it, or tap a row/column header to hear the whole series.';
        table.appendChild(cap);

        const thead = document.createElement('thead');
        const headRow = document.createElement('tr');
        const corner = document.createElement('th');
        corner.scope = 'col';
        corner.textContent = '×';
        headRow.appendChild(corner);

        T.VOWELS.forEach((v, colIndex) => {
          const th = document.createElement('th');
          th.scope = 'col';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tg-head';
          btn.setAttribute('lang', 'ta');
          btn.setAttribute('aria-label', `Play ${v.tamil} column`);
          btn.textContent = v.tamil;
          btn.addEventListener('click', () => {
            const colLetters = T.CONSONANTS.map((c) => c.base + T.VOWEL_SIGNS[colIndex]);
            A?.sequence(colLetters, 200);
          });
          th.appendChild(btn);
          headRow.appendChild(th);
        });
        thead.appendChild(headRow);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        T.CONSONANTS.forEach((c) => {
          const tr = document.createElement('tr');
          const rowTh = document.createElement('th');
          rowTh.scope = 'row';
          const rowBtn = document.createElement('button');
          rowBtn.type = 'button';
          rowBtn.className = 'tg-head';
          rowBtn.setAttribute('lang', 'ta');
          rowBtn.setAttribute('aria-label', `Play ${c.tamil} row`);
          rowBtn.textContent = c.tamil;
          rowBtn.addEventListener('click', () => {
            const rowLetters = T.VOWELS.map((_, idx) => c.base + T.VOWEL_SIGNS[idx]);
            A?.sequence(rowLetters, 200);
          });
          rowTh.appendChild(rowBtn);
          tr.appendChild(rowTh);

          T.VOWELS.forEach((_, idx) => {
            const glyph = c.base + T.VOWEL_SIGNS[idx];
            const td = document.createElement('td');
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = `tg-letter${A?.has(glyph) ? ' recorded' : ''}`;
            cell.setAttribute('lang', 'ta');
            cell.textContent = glyph;
            if (glyph === selectedLetter) cell.classList.add('selected');
            cell.addEventListener('click', () => selectLetter(glyph));
            td.appendChild(cell);
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        wrap.appendChild(table);
        grid.appendChild(wrap);
      }
    }

    (['uyir', 'mei', 'uyirmei'] as const).forEach((tab) => {
      $(`#tab-${tab}`).addEventListener('click', () => {
        activeTab = tab;
        ctx.sounds.click();
        renderGrid();
        const first = tab === 'uyir' ? T.VOWELS[0].tamil : tab === 'mei' ? T.CONSONANTS[0].tamil : T.UYIRMEI[0].tamil;
        selectLetter(first, false);
      });
    });

    renderGrid();
    selectLetter(selectedLetter, false);
  },
};
