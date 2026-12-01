import type { CustomGameDefinition } from '../../game/custom-types';
import { klgTamil, klgTamilAudio } from '../tamil/tamil-helpers';

const ROUND_SIZE = 8;

export const tamilTracingGame: CustomGameDefinition = {
  kind: 'custom',
  id: 'tamil-tracing',
  bodyClass: 'tamil-activity',
  mount(ctx) {
    const T = klgTamil()!;
    const A = klgTamilAudio();

    ctx.root.innerHTML = `
      <div id="start-screen" class="card quiz-card p-4 text-center">
        <div class="card-body">
          <div class="game-card-icon mb-2">✍️</div>
          <h1 class="h3 fw-bold">Trace Tamil Letters</h1>
          <p class="text-muted">Trace over the Tamil letter with your finger or mouse!</p>
          <div id="level-slot"></div>
          <p id="quiz-info">8 letters · trace along the guide lines</p>
          <button id="start-btn" type="button" class="btn btn-lg text-white fw-bold px-5 mt-2" style="background: var(--klg-purple);">
            Start Tracing
          </button>
        </div>
      </div>

      <section id="trace-screen" class="card quiz-card p-3 p-md-4 d-none">
        <div class="quiz-tools"><button type="button" id="trace-exit">← Back</button><span id="trace-score" class="quiz-score-pill">⭐ 0</span></div>
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span id="trace-count" class="quiz-progress-text">1 / 8</span>
          <div class="d-flex align-items-center gap-2">
            <span id="trace-letter-label" class="fw-bold fs-4" lang="ta"></span>
            <button id="trace-hear" type="button" class="tg-pill">🔊 Hear</button>
          </div>
        </div>
        <div class="tg-trace-wrap">
          <canvas id="trace-canvas" class="tg-trace-canvas" aria-label="Letter tracing canvas"></canvas>
        </div>
        <div class="mg-actions mt-3">
          <button id="trace-clear" type="button" class="mg-pill">🧽 Clear</button>
          <button id="trace-check" type="button" class="quiz-next m-0">✓ Check trace</button>
          <button id="trace-next" type="button" class="quiz-next m-0" hidden>Next letter →</button>
        </div>
        <p id="trace-feedback" class="mg-feedback mt-2 mb-0" role="status"></p>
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
    const canvas = $<HTMLCanvasElement>('#trace-canvas');
    const c2d = canvas.getContext('2d', { willReadFrequently: true })!;
    const feedback = $('#trace-feedback');
    const nextBtn = $<HTMLButtonElement>('#trace-next');
    const checkBtn = $<HTMLButtonElement>('#trace-check');

    let letters: string[] = [];
    let index = 0;
    let score = 0;
    let completed = false;
    let drawing = false;
    let lastPt: { x: number; y: number } | null = null;
    let guideMask: Uint8Array | null = null;
    let guideNearMask: Uint8Array | null = null;
    let guideTotal = 0;
    let canvasW = 0;
    let canvasH = 0;

    function buildGuideMask(): void {
      const img = c2d.getImageData(0, 0, canvasW, canvasH).data;
      guideMask = new Uint8Array(canvasW * canvasH);
      guideNearMask = new Uint8Array(canvasW * canvasH);
      let count = 0;
      const r = Math.max(8, Math.round(canvasW * 0.032));
      for (let y = 0; y < canvasH; y++) {
        for (let x = 0; x < canvasW; x++) {
          const k = (y * canvasW + x) * 4;
          if (img[k + 3] > 0 && img[k] < 245) {
            guideMask[y * canvasW + x] = 1;
            count += 1;
          }
        }
      }
      // Mark tolerance band around guide pixels for kid-friendly stroke checking
      const step = 3;
      for (let y = 0; y < canvasH; y += step) {
        for (let x = 0; x < canvasW; x += step) {
          if (!guideMask[y * canvasW + x]) continue;
          const y0 = Math.max(0, y - r);
          const y1 = Math.min(canvasH - 1, y + r);
          const x0 = Math.max(0, x - r);
          const x1 = Math.min(canvasW - 1, x + r);
          for (let yy = y0; yy <= y1; yy++) {
            const row = yy * canvasW;
            for (let xx = x0; xx <= x1; xx++) {
              guideNearMask[row + xx] = 1;
            }
          }
        }
      }
      guideTotal = count;
    }

    function drawGuide(): void {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasW = Math.max(240, Math.round((rect.width || 320) * dpr));
      canvasH = Math.max(220, Math.round((rect.height || 300) * dpr));
      canvas.width = canvasW;
      canvas.height = canvasH;

      c2d.clearRect(0, 0, canvasW, canvasH);
      const glyph = letters[index];
      const fontSize = Math.round(Math.min(canvasW * 0.62, canvasH * 0.68));
      c2d.font = `700 ${fontSize}px "Noto Sans Tamil", sans-serif`;
      c2d.textAlign = 'center';
      c2d.textBaseline = 'middle';
      c2d.fillStyle = '#dbe4ee';
      c2d.fillText(glyph, canvasW / 2, canvasH / 2 + fontSize * 0.04);
      buildGuideMask();
    }

    function canvasPoint(e: PointerEvent): { x: number; y: number } {
      const rect = canvas.getBoundingClientRect();
      const sx = canvasW / (rect.width || 1);
      const sy = canvasH / (rect.height || 1);
      return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
    }

    function dabDot(x: number, y: number): void {
      const radius = Math.max(7, Math.min(canvasW, canvasH) * 0.032);
      c2d.fillStyle = '#214d49';
      c2d.beginPath();
      c2d.arc(x, y, radius, 0, Math.PI * 2);
      c2d.fill();
    }

    function strokeSegment(a: { x: number; y: number }, b: { x: number; y: number }): void {
      const width = Math.max(14, Math.min(canvasW, canvasH) * 0.064);
      c2d.strokeStyle = '#214d49';
      c2d.lineWidth = width;
      c2d.lineCap = 'round';
      c2d.lineJoin = 'round';
      c2d.beginPath();
      c2d.moveTo(a.x, a.y);
      c2d.lineTo(b.x, b.y);
      c2d.stroke();
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (completed) return;
      drawing = true;
      canvas.setPointerCapture?.(e.pointerId);
      const pt = canvasPoint(e);
      dabDot(pt.x, pt.y);
      lastPt = pt;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drawing || completed) return;
      const pt = canvasPoint(e);
      if (lastPt) strokeSegment(lastPt, pt);
      else dabDot(pt.x, pt.y);
      lastPt = pt;
    });
    const endStroke = () => {
      drawing = false;
      lastPt = null;
    };
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);

    function checkTrace(): void {
      if (completed || !guideMask || !guideNearMask) return;
      const data = c2d.getImageData(0, 0, canvasW, canvasH).data;
      let inkCount = 0;
      let onNearCount = 0;
      let coveredGuide = 0;

      for (let i = 0; i < canvasW * canvasH; i++) {
        const k = i * 4;
        const isInk = data[k + 3] > 180 && data[k] < 100 && data[k + 1] < 130;
        if (isInk) {
          inkCount += 1;
          if (guideNearMask[i]) onNearCount += 1;
          if (guideMask[i]) coveredGuide += 1;
        }
      }

      if (inkCount === 0) {
        feedback.textContent = 'Draw over the letter first!';
        return;
      }

      const onTargetRatio = onNearCount / inkCount;
      const coverage = guideTotal ? coveredGuide / guideTotal : 0;
      if (onTargetRatio < 0.45 || coverage < 0.2) {
        feedback.textContent = 'Nearly! Try to stay on the letter lines.';
        ctx.oops();
        return;
      }

      completed = true;
      score += 1;
      $('#trace-score').textContent = `⭐ ${score}`;
      feedback.textContent = `Lovely tracing of ${letters[index]}!`;
      checkBtn.hidden = true;
      nextBtn.hidden = false;
      nextBtn.textContent = index + 1 >= letters.length ? 'See results →' : 'Next letter →';
      ctx.cheer(nextBtn);
      A?.say(letters[index]);
    }

    function showLetter(): void {
      if (index >= letters.length) {
        showScreen('finish');
        ctx.finish({ score, total: ROUND_SIZE, el: $('#finish-summary') });
        $('#finish-screen').focus();
        return;
      }
      completed = false;
      $('#trace-count').textContent = `${index + 1} / ${ROUND_SIZE}`;
      $('#trace-letter-label').textContent = letters[index];
      $('#trace-score').textContent = `⭐ ${score}`;
      feedback.textContent = 'Trace inside the shaded letter.';
      checkBtn.hidden = false;
      nextBtn.hidden = true;
      requestAnimationFrame(() => drawGuide());
      A?.say(letters[index]);
    }

    function showScreen(which: 'start' | 'trace' | 'finish'): void {
      $('#start-screen').classList.toggle('d-none', which !== 'start');
      $('#trace-screen').classList.toggle('d-none', which !== 'trace');
      $('#finish-screen').classList.toggle('d-none', which !== 'finish');
    }

    function start(): void {
      ctx.sounds.click();
      score = 0;
      index = 0;
      const set = ctx.params.get('set');
      const recorded = T.UYIRMEI.filter((u) => A?.has(u.tamil)).map((u) => u.tamil);
      const bank =
        set === 'consonants'
          ? T.CONSONANTS.map((c) => c.tamil)
          : set === 'uyirmei'
            ? (recorded.length >= ROUND_SIZE ? recorded : T.UYIRMEI.slice(0, 36).map((u) => u.tamil))
            : T.VOWELS.map((v) => v.tamil);
      letters = T.sample(bank, ROUND_SIZE);
      showScreen('trace');
      showLetter();
    }

    const onResize = () => {
      if (!$('#trace-screen').classList.contains('d-none') && !completed) drawGuide();
    };
    window.addEventListener('resize', onResize);
    ctx.onCleanup(() => window.removeEventListener('resize', onResize));

    $('#start-btn').addEventListener('click', start);
    $('#play-again').addEventListener('click', start);
    $('#trace-clear').addEventListener('click', () => {
      if (!completed) drawGuide();
      feedback.textContent = 'Cleared! Try again.';
    });
    $('#trace-check').addEventListener('click', checkTrace);
    $('#trace-next').addEventListener('click', () => {
      index += 1;
      showLetter();
    });
    $('#trace-hear').addEventListener('click', () => {
      if (index < letters.length) A?.say(letters[index]);
    });
    $('#trace-exit').addEventListener('click', () => showScreen('start'));
    $('#more-games').addEventListener('click', (e) => {
      e.preventDefault();
      ctx.goWorld();
    });
  },
};
