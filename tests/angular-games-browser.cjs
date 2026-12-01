// End-to-end verification of the Phase 2A + 2B + 2C + 2D Angular-hosted QuizEngine suite (all 39 games)
// (#play/<id> SPA routing, lazy subject chunks, level persistence, visuals/hints, Practice/Challenge,
// live Hub progress sync, Review My Mistakes, offline ngsw play, and mobile layout).
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');

async function launchBrowser() {
  const opts = { headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) };
  return chromium
    .launch(opts)
    .catch(() => chromium.launch({ ...opts, channel: 'chrome' }))
    .catch(() => chromium.launch({ ...opts, channel: 'msedge' }));
}

(async () => {
  fs.mkdirSync('artifacts', { recursive: true });
  const server = process.env.BASE_URL ? null : await require('../scripts/serve-dist.cjs').start(4173);
  const base = (process.env.BASE_URL || 'http://127.0.0.1:4173').replace(/\/$/, '');
  const browser = await launchBrowser();
  const errors = [];
  const external = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'allow' });
    await context.addInitScript(() => {
      window.__spoken = [];
      window.SpeechSynthesisUtterance = class {
        constructor(t) { this.text = t; }
      };
      try {
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            getVoices: () => [{ name: 'test' }],
            cancel() {},
            speak(u) { window.__spoken.push(u.text); },
          },
        });
      } catch {
        /* ignore if non-configurable */
      }
    });

    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url());
    });

    // 1. Navigate from Hub Math world to Angular #play/counting with zero full-page reload
    await page.goto(`${base}/#world/math`);
    await page.locator('.game-tile[data-game="counting"] a').waitFor();
    await page.evaluate(() => { window.__ngSpaAlive = true; });
    await page.locator('.game-tile[data-game="counting"] a').click();
    await page.locator('#start-btn').waitFor();
    assert.ok(page.url().includes('#play/counting'), 'clicked math card opens #play/counting');
    assert.equal(await page.evaluate(() => window.__ngSpaAlive), true, 'opened #play/counting in SPA without page reload');

    // 2. Age-level button updates query & persists in klg-game-levels (Band 2 on Counting is max=20)
    await page.locator('.kid-level[data-band="2"]').click();
    await page.waitForFunction(() => location.hash.includes('max=20'));
    const savedLevels = await page.evaluate(() => JSON.parse(localStorage.getItem('klg-game-levels') || '{}'));
    assert.equal(savedLevels.games?.counting, 'max=20');

    // Open More ways to play and pick 1–5 mode, then play a complete 5-question round
    await page.locator('.kid-more > summary').click();
    await page.locator('#mode-links a[href*="max=5"]').click();
    await page.waitForFunction(() => location.hash.includes('max=5'));
    await page.locator('#start-btn').click();
    for (let i = 0; i < 5; i += 1) {
      await page.waitForFunction((n) => document.getElementById('question-number')?.textContent?.trim() === String(n) && !document.querySelector('.quiz-choice-btn')?.disabled, i + 1);
      const emojis = await page.locator('#question-text').textContent();
      const count = [...emojis.replace(/\s+/g, '')].length;
      await page.locator(`.quiz-choice-btn[data-answer="${count}"]`).click();
      await page.locator('.quiz-next').click();
    }
    await page.locator('#results-screen:not(.d-none)').waitFor();
    assert.equal(await page.locator('#results-score').textContent(), '5 / 5');
    assert.ok(await page.locator('.kid-next-game').isVisible(), 'results show Next game button');
    // Go back via Finish Home link without reload and verify #stars-chip & counting stars updated live
    await page.locator('.kid-finish-home').click();
    await page.locator('.game-tile[data-game="counting"] a').waitFor();
    assert.equal(await page.evaluate(() => window.__ngSpaAlive), true, 'returned to Hub without reload');
    assert.match(await page.locator('.game-tile[data-game="counting"] .klg-card-stars').getAttribute('aria-label'), /3 stars/);
    console.log('PASS SPA navigation, level persistence, counting full round & live Hub sync');

    // 4. Challenge mode & best-time key preservation (klg-counting-best-ms:5)
    await page.goto(`${base}/#play/counting?max=5`);
    await page.locator('#start-btn').waitFor();
    await page.locator('.kid-more > summary').click();
    await page.locator('[data-play-mode="challenge"]').click();
    await page.locator('#start-btn').click();
    for (let i = 0; i < 5; i += 1) {
      await page.waitForFunction((n) => document.getElementById('question-number')?.textContent?.trim() === String(n) && !document.querySelector('.quiz-choice-btn')?.disabled, i + 1);
      const emojis = await page.locator('#question-text').textContent();
      const count = [...emojis.replace(/\s+/g, '')].length;
      await page.locator(`.quiz-choice-btn[data-answer="${count}"]`).click();
    }
    await page.locator('#results-screen:not(.d-none)').waitFor();
    const bestMs = await page.evaluate(() => Number(localStorage.getItem('klg-counting-best-ms:5')));
    assert.ok(Number.isFinite(bestMs) && bestMs > 0, 'challenge perfect round persists legacy bestMs key');

    // 5. Counting ten-frame & dice visuals
    await page.goto(`${base}/#play/counting?mode=tenframe`);
    await page.locator('#start-btn').click();
    await page.locator('.quiz-visual .kv-tenframes').waitFor();
    await page.goto(`${base}/#play/counting?mode=dice`);
    await page.locator('#start-btn').click();
    await page.locator('.quiz-visual .kv-dice').waitFor();

    // 6. Addition & subtraction + visual + screenshot
    await page.goto(`${base}/#play/addition-subtraction?op=add&max=10`);
    await page.locator('#start-btn').click();
    await page.locator('.quiz-visual .kv-tenframes').waitFor();
    const addPrompt = await page.locator('#question-text').textContent();
    const [aStr, bStr] = addPrompt.split('+').map((s) => Number(s.trim()));
    await page.screenshot({ path: 'artifacts/ng-game-desktop.png' });
    await page.locator(`.quiz-choice-btn[data-answer="${aStr + bStr}"]`).click();
    await page.waitForFunction(() => /Yes! Well done/.test(document.getElementById('quiz-feedback')?.textContent || ''));
    await page.locator('.quiz-next').click();

    // 7. Number Sounds (speech output & tap to answer)
    await page.goto(`${base}/#play/number-sounds?max=5`);
    await page.evaluate(() => { window.__spoken = []; });
    await page.locator('#start-btn').click();
    await page.waitForFunction(() => (window.__spoken || []).length > 0);
    const spokenNum = await page.evaluate(() => window.__spoken.at(-1));
    await page.locator(`.quiz-choice-btn[data-answer="${spokenNum}"]`).click();
    await page.waitForFunction(() => /Yes! Well done/.test(document.getElementById('quiz-feedback')?.textContent || ''));

    // 8. Multiplication (💡 Show me array hint)
    await page.goto(`${base}/#play/multiplication?tables=2,3`);
    await page.locator('#start-btn').click();
    await page.locator('.quiz-hint-btn').click();
    await page.locator('.mv-array').waitFor();
    const multPrompt = await page.locator('#question-text').textContent();
    const [ma, mb] = multPrompt.split('×').map((s) => Number(s.trim()));
    await page.locator(`.quiz-choice-btn[data-answer="${ma * mb}"]`).click();
    await page.waitForFunction(() => /Yes! Well done/.test(document.getElementById('quiz-feedback')?.textContent || ''));

    // 9. Division levels 1 & 3
    await page.goto(`${base}/#play/division?level=1&tables=2,3`);
    await page.locator('#start-btn').click();
    await page.locator('.quiz-choice-btn').first().click();
    await page.locator('.quiz-next').click();
    await page.goto(`${base}/#play/division?level=3`);
    await page.locator('#start-btn').click();
    await page.locator('.quiz-choice-btn').first().click();
    await page.locator('.quiz-next').click();
    console.log('PASS all 5 Angular Math Quiz games (visuals, hints, speech, challenge bestMs)');

    // 9B. Phase 2B — all 12 remaining Math QuizEngine games
    const phase2bRoutes = [
      { route: 'shapes-colors', check: null },
      { route: 'comparing-numbers', check: null },
      { route: 'calendar?type=grid', check: '.quiz-visual .kv-month' },
      { route: 'multiply-pictures?mode=groups', check: '.quiz-visual > *' },
      { route: 'divide-pictures?mode=share', check: '.quiz-visual > *' },
      { route: 'fact-families', check: '.quiz-visual .mv-triangle' },
      { route: 'fractions?type=picture', check: '.quiz-choice-btn.has-visual .kv-frac', screenshot: 'artifacts/ng-phase2b-fractions.png' },
      { route: 'time', check: null },
      { route: 'money', check: null },
      { route: 'measurement?mode=read', check: '.quiz-visual > *' },
      { route: 'market-day', check: '.quiz-visual .mv-scene' },
      { route: 'rounding-place-value', check: null },
    ];
    for (const item of phase2bRoutes) {
      await page.goto(`${base}/#play/${item.route}`);
      await page.locator('#start-btn').waitFor();
      await page.locator('#start-btn').click();
      try {
        await page.waitForFunction(() => {
          const prompt = (document.getElementById('question-text')?.textContent || '').trim();
          const btns = document.querySelectorAll('.quiz-choice-btn:not([disabled])');
          return prompt.length > 0 && btns.length >= 2;
        });
      } catch (err) {
        const snap = await page.evaluate(() => ({
          hash: location.hash,
          prompt: document.getElementById('question-text')?.textContent,
          btns: document.querySelectorAll('.quiz-choice-btn').length,
          disabledBtns: document.querySelectorAll('.quiz-choice-btn[disabled]').length,
          startCls: document.getElementById('start-screen')?.className,
          quizCls: document.getElementById('quiz-screen')?.className,
        }));
        throw new Error(`Phase 2B route ${item.route} timed out: ${JSON.stringify(snap)} errors=${JSON.stringify(errors)} :: ${err.message}`);
      }
      if (item.check) {
        await page.locator(item.check).first().waitFor();
      }
      if (item.route.startsWith('fractions')) {
        const box = await page.locator('.quiz-choice-btn.has-visual .kv-frac').first().boundingBox();
        assert.ok(box && box.width >= 80 && box.height >= 30, `fraction choice visual should not collapse: ${JSON.stringify(box)}`);
      }
      if (item.screenshot) {
        await page.screenshot({ path: item.screenshot });
      }
      await page.locator('.quiz-choice-btn').first().click();
      await page.waitForFunction(() => {
        const fb = (document.getElementById('quiz-feedback')?.textContent || '').trim();
        const nextBtn = document.querySelector('.quiz-next');
        return fb.length > 0 && nextBtn && !nextBtn.closest('.d-none');
      });
      await page.locator('.quiz-next').click();
    }
    console.log('PASS all 12 Phase 2B Angular Math Quiz games');

    // 9C. Phase 2C — all 13 English, Logic & Science QuizEngine games (lazy subject chunks)
    const phase2cRoutes = [
      { route: 'picture-words', check: null },
      { route: 'english-alphabets?mode=phonics', check: null },
      { route: 'rhyming-words?mode=picture', check: '.quiz-choice-btn.has-visual .kv-choice' },
      { route: 'reading-stories', check: '.quiz-visual .kv-clue' },
      { route: 'opposites?mode=picture', check: '.quiz-choice-btn.has-visual .kv-choice' },
      { route: 'patterns?mode=skip', check: null },
      { route: 'feelings-faces', check: null },
      { route: 'everyday-tools', check: null },
      { route: 'baby-animals?mode=baby', check: '.quiz-visual .kv-clue' },
      { route: 'animal-habitats', check: '.quiz-choice-btn.has-visual .kv-scene', screenshot: 'artifacts/ng-phase2c-habitats.png' },
      { route: 'solar-system?mode=order', check: '.quiz-visual .kv-solar, .quiz-choice-btn.has-visual .kv-planet' },
      { route: 'science-quiz', check: null },
      { route: 'world-capitals?mode=flag', check: '.quiz-choice-btn.has-visual .kv-choice' },
    ];
    for (const item of phase2cRoutes) {
      await page.goto(`${base}/#play/${item.route}`);
      await page.locator('#start-btn').waitFor();
      await page.locator('#start-btn').click();
      try {
        await page.waitForFunction(() => {
          const prompt = (document.getElementById('question-text')?.textContent || '').trim();
          const btns = document.querySelectorAll('.quiz-choice-btn:not([disabled])');
          return prompt.length > 0 && btns.length >= 2;
        });
      } catch (err) {
        const snap = await page.evaluate(() => ({
          hash: location.hash,
          prompt: document.getElementById('question-text')?.textContent,
          btns: document.querySelectorAll('.quiz-choice-btn').length,
          disabledBtns: document.querySelectorAll('.quiz-choice-btn[disabled]').length,
          startCls: document.getElementById('start-screen')?.className,
          quizCls: document.getElementById('quiz-screen')?.className,
        }));
        throw new Error(`Phase 2B route ${item.route} timed out: ${JSON.stringify(snap)} errors=${JSON.stringify(errors)} :: ${err.message}`);
      }
      if (item.check) {
        await page.locator(item.check).first().waitFor();
      }
      if (item.route === 'animal-habitats') {
        const box = await page.locator('.quiz-choice-btn.has-visual .kv-scene').first().boundingBox();
        assert.ok(box && box.width >= 80 && box.height >= 60, `habitat scene visual should not collapse: ${JSON.stringify(box)}`);
      }
      if (item.screenshot) {
        await page.screenshot({ path: item.screenshot });
      }
      await page.locator('.quiz-choice-btn').first().click();
      await page.waitForFunction(() => {
        const fb = (document.getElementById('quiz-feedback')?.textContent || '').trim();
        const nextBtn = document.querySelector('.quiz-next');
        return fb.length > 0 && nextBtn && !nextBtn.closest('.d-none');
      });
      await page.locator('.quiz-next').click();
    }
    console.log('PASS all 13 Phase 2C Angular English/Logic/Science Quiz games');

    // 9D. Phase 2D — all 9 Tamil QuizEngine games (lazy tamil chunk)
    const phase2dRoutes = [
      { route: 'tamil-alphabets?mode=listen', check: null },
      { route: 'tamil-listen-find', check: '.tg-picture-choices .quiz-choice-btn', revealAfterClick: true },
      { route: 'tamil-numbers?mode=count', check: '.tg-word-choices .quiz-choice-btn' },
      { route: 'tamil-words?type=wordpic', check: '.quiz-choice-btn.has-visual .kv-choice', screenshot: 'artifacts/ng-phase2d-tamil.png' },
      { route: 'tamil-short-long?mode=pair', check: '#word-reveal' },
      { route: 'tamil-sound-blend?mode=see', check: '.tg-sequence-prompt' },
      { route: 'tamil-first-letter', check: null },
      { route: 'tamil-letter-order', check: '.tg-sequence-prompt' },
      { route: 'tamil-word-builder', check: '.tamil-word' },
    ];
    for (const item of phase2dRoutes) {
      await page.goto(`${base}/#play/${item.route}`);
      await page.locator('#start-btn').waitFor();
      await page.locator('#start-btn').click();
      try {
        await page.waitForFunction(() => {
          const prompt = (document.getElementById('question-text')?.textContent || '').trim();
          const btns = document.querySelectorAll('.quiz-choice-btn:not([disabled])');
          return prompt.length > 0 && btns.length >= 2;
        });
      } catch (err) {
        const snap = await page.evaluate(() => ({
          hash: location.hash,
          prompt: document.getElementById('question-text')?.textContent,
          btns: document.querySelectorAll('.quiz-choice-btn').length,
          disabledBtns: document.querySelectorAll('.quiz-choice-btn[disabled]').length,
          startCls: document.getElementById('start-screen')?.className,
          quizCls: document.getElementById('quiz-screen')?.className,
        }));
        throw new Error(`Phase 2B route ${item.route} timed out: ${JSON.stringify(snap)} errors=${JSON.stringify(errors)} :: ${err.message}`);
      }
      if (item.check) {
        await page.locator(item.check).first().waitFor();
      }
      if (item.screenshot) {
        await page.screenshot({ path: item.screenshot });
      }
      await page.locator('.quiz-choice-btn').first().click();
      await page.waitForFunction(() => {
        const fb = (document.getElementById('quiz-feedback')?.textContent || '').trim();
        const nextBtn = document.querySelector('.quiz-next');
        return fb.length > 0 && nextBtn && !nextBtn.closest('.d-none');
      });
      if (item.revealAfterClick) {
        const rev = await page.locator('#word-reveal').textContent();
        assert.ok(rev && rev.trim().length > 0, `expected #word-reveal after answer on ${item.route}`);
      }
      await page.locator('.quiz-next').click();
    }
    console.log('PASS all 9 Phase 2D Angular Tamil Quiz games');

    // 9E. Phase 2E — all 33 KlgRound games across 5 lazy round subject chunks
    const phase2eRoutes = [
      // Math Round (8)
      'clock-setter?level=1',
      'block-builder?level=1',
      'coin-shop?level=1',
      'fraction-pizza?level=1',
      'number-bonds?level=1',
      'shape-detectives?level=1',
      'measure-lab?level=1',
      'picture-graphs?level=1',
      // Logic Round (7)
      'odd-one-out?level=1',
      'who-am-i?level=1',
      'robot-path?level=1',
      'piece-together?level=1',
      'picture-squares?level=1',
      'pipe-garden?level=1',
      'who-lives-where?level=1',
      // English Round (7)
      'sound-it-out?level=1',
      'word-families?level=1',
      'sight-word-pop?level=1',
      'sentence-builder?level=1',
      'story-order?level=1',
      'word-detective?level=1',
      'punctuation-pals?level=1',
      // Science & World Round (6)
      'life-cycles?level=1',
      'my-body?level=1',
      'sort-it?level=1',
      'weather-wear?level=1',
      'map-explorer?level=1',
      'stay-safe?level=1',
      // Tamil Round (5)
      'tamil-days-colours?mode=days',
      'tamil-english-match?level=1',
      'tamil-picture-sentences?level=1',
      'tamil-story-time?level=1',
      'tamil-word-order?level=1',
    ];
    for (const route of phase2eRoutes) {
      await page.goto(`${base}/#play/${route}`);
      await page.locator('#start-btn').waitFor();
      await page.locator('#start-btn').click();
      await page.waitForFunction(() => {
        const play = document.getElementById('play-screen');
        const task = (document.getElementById('task')?.textContent || '').trim();
        const stage = document.getElementById('stage');
        return play && !play.classList.contains('d-none') && task.length > 0 && stage && stage.children.length > 0;
      });
      if (route.startsWith('clock-setter')) {
        await page.screenshot({ path: 'artifacts/ng-phase2e-round.png' });
      }
    }
    // Interactive gameplay check on number-bonds & odd-one-out (including miss recording)
    await page.goto(`${base}/#play/number-bonds?level=1`);
    await page.locator('#start-btn').click();
    await page.locator('#stage .kv-answer[data-right="1"]').click();
    await page.locator('#next-btn').waitFor({ state: 'visible' });
    assert.match(await page.locator('#feedback').textContent(), /Yes!/);
    await page.locator('#next-btn').click();
    await page.waitForFunction(() => (document.getElementById('progress-text')?.textContent || '').trim() === '2 / 8');

    await page.goto(`${base}/#play/odd-one-out?level=1`);
    await page.locator('#start-btn').click();
    await page.locator('#stage .kv-answer:not([data-right="1"])').first().click();
    await page.locator('#stage .kv-answer[data-right="1"]').click();
    await page.locator('#next-btn').waitFor({ state: 'visible' });
    await page.locator('#next-btn').click();
    await page.waitForFunction(() => (document.getElementById('progress-text')?.textContent || '').trim() === '2 / 8');
    console.log('PASS all 33 Phase 2E Angular KlgRound games + interactive gameplay');

    // 9F. Verify all 12 Phase 2F custom Angular games + quiz fallback
    const phase2fRoutes = [
      { route: 'memory-match?pairs=6', check: async () => { await page.locator('#start-btn').click(); await page.locator('#memory-board .memory-card').first().waitFor(); } },
      { route: 'share-fairly?level=1', check: async () => { await page.locator('#start-btn').click(); await page.locator('#share-plates button').first().waitFor(); } },
      { route: 'array-garden?level=1', check: async () => { await page.locator('#start-btn').click(); await page.locator('#garden .ag-cell').first().waitFor(); } },
      { route: 'multiples-hunt?table=2', check: async () => { await page.locator('#start-btn').click(); await page.locator('#hunt-grid button').first().waitFor(); } },
      { route: 'tamil-letter-chart', check: async () => { await page.locator('#chart-grid .tg-letter').first().waitFor(); await page.locator('#tab-uyirmei').click(); assert.equal(await page.locator('#chart-grid .tg-letter').count(), 216); } },
      { route: 'tamil-letter-pop', check: async () => { await page.locator('#start-btn').click(); await page.locator('#pop-field .tg-bubble').first().waitFor(); } },
      { route: 'tamil-tracing', check: async () => { await page.locator('#start-btn').click(); await page.locator('#trace-canvas').waitFor(); } },
      { route: 'tamil-memory', check: async () => { await page.locator('#start-btn').click(); await page.locator('#memory-board .tg-memory-card').first().waitFor(); } },
      { route: 'tamil-word-puzzle', check: async () => { await page.locator('#start-btn').click(); await page.locator('#puzzle-tiles .tg-tile').first().waitFor(); } },
      { route: 'tamil-sentence-words', check: async () => { await page.locator('#start-btn').click(); await page.locator('#tamil-answer').waitFor(); } },
      { route: 'tamil-missing-letters', check: async () => { await page.locator('#start-btn').click(); const chunks = await page.locator('#typing-sentence').evaluate((el) => [...el.childNodes].length); assert.equal(chunks, 5); } },
      { route: 'spelling-bee?focus=list', check: async () => { await page.locator('#bee-modes').waitFor(); await page.screenshot({ path: 'artifacts/ng-phase2f-bee.png' }); await page.locator('#start-btn').click(); await page.locator('#bee-body').waitFor(); } },
      { route: 'spelling-bee?level=1', check: async () => { await page.locator('#start-btn').click(); await page.locator('.quiz-choice-btn').first().waitFor(); } },
    ];
    for (const item of phase2fRoutes) {
      await page.goto(`${base}/#play/${item.route}`);
      await item.check();
    }
    console.log('PASS all 12 Phase 2F custom Angular games (84/84 migrated) + Spelling Bee quiz fallback');

    // 10. Review My Mistakes inside Angular (#play/counting?max=10&review=1)
    await page.evaluate(() => {
      localStorage.setItem('klg-review-v1', JSON.stringify({
        epoch: 1,
        cleared: 0,
        items: [
          {
            id: 'counting|max=10|x',
            gameId: 'counting',
            query: 'max=10',
            snapshot: { prompt: '🍎🍎🍎', speechPrompt: 'How many do you see?', correctAnswer: 3, choices: [2, 3, 4, 5], dedupeKey: 'x' },
            step: 0,
            due: '2000-01-01',
            misses: 1,
          },
        ],
      }));
    });
    await page.goto(`${base}/#play/counting?max=10&review=1`);
    await page.locator('#klg-review-intro').waitFor();
    await page.locator('#start-btn').click();
    await page.locator('.quiz-choice-btn[data-answer="3"]').click();
    await page.locator('.quiz-next').click();
    await page.locator('#klg-review-home').waitFor();
    const revAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('klg-review-v1')));
    assert.equal(revAfter.items[0]?.step, 1, 'review step advanced after Angular review round');
    console.log('PASS Angular Review My Mistakes round');

    // 10B. Review My Mistakes inside Angular KlgRound (#play/number-bonds?level=1&review=1)
    await page.evaluate(() => {
      localStorage.setItem('klg-review-v1', JSON.stringify({
        epoch: 1,
        cleared: 0,
        items: [
          {
            id: 'number-bonds|level=1|x',
            gameId: 'number-bonds',
            query: 'level=1',
            snapshot: { q: { whole: 7, a: 3, b: 4, hide: 'b', answer: 4, choices: [2, 3, 4, 5] } },
            step: 0,
            due: '2000-01-01',
            misses: 1,
          },
        ],
      }));
    });
    await page.goto(`${base}/#play/number-bonds?level=1&review=1`);
    await page.locator('#klg-review-intro').waitFor();
    await page.locator('#start-btn').click();
    await page.locator('#stage .kv-answer[data-right="1"]').click();
    await page.locator('#next-btn').click();
    await page.locator('#klg-review-home').waitFor();
    const roundRevAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('klg-review-v1')));
    assert.equal(roundRevAfter.items[0]?.step, 1, 'round review step advanced after Angular KlgRound review round');
    console.log('PASS Angular KlgRound Review My Mistakes round');

    // 11. Offline play of Angular game (#play/multiplication) & mobile viewport overflow check
    const expected = await page.evaluate(async () => Object.keys(JSON.parse(await (await fetch('ngsw.json')).text()).hashTable || {}).length);
    for (let i = 0; i < 120; i += 1) {
      const saved = await page.evaluate(async () => {
        const keys = (await caches.keys()).filter((k) => k.startsWith('ngsw:') && k.includes(':cache'));
        const counts = await Promise.all(keys.map(async (k) => (await (await caches.open(k)).keys()).length));
        return counts.reduce((a, b) => a + b, 0);
      });
      if (saved >= expected) break;
      await page.waitForTimeout(500);
    }
    await context.setOffline(true);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${base}/#play/multiplication?tables=2`);
    await page.locator('#start-btn').waitFor();
    await page.locator('#start-btn').click();
    await page.locator('.quiz-hint-btn').click();
    await page.locator('.mv-array').waitFor();
    await page.screenshot({ path: 'artifacts/ng-game-mobile.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no mobile overflow on Angular game');
    await page.goto(`${base}/#play/market-day?level=2`);
    await page.locator('#start-btn').waitFor();
    await page.locator('#start-btn').click();
    await page.locator('.mv-scene').waitFor();
    await page.screenshot({ path: 'artifacts/ng-phase2b-mobile.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no mobile overflow on Angular market-day');
    await page.goto(`${base}/#play/solar-system?mode=order`);
    await page.locator('#start-btn').waitFor();
    await page.locator('#start-btn').click();
    await page.locator('.quiz-visual .kv-solar, .quiz-choice-btn.has-visual .kv-planet').first().waitFor();
    await page.screenshot({ path: 'artifacts/ng-phase2c-mobile.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no mobile overflow on Angular solar-system');
    await page.goto(`${base}/#play/tamil-numbers?mode=count`);
    await page.locator('#start-btn').waitFor();
    await page.locator('#start-btn').click();
    await page.locator('.tg-word-choices .quiz-choice-btn').first().waitFor();
    await page.screenshot({ path: 'artifacts/ng-phase2d-mobile.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no mobile overflow on Angular tamil-numbers');
    await page.goto(`${base}/#play/clock-setter?level=1`);
    await page.locator('#start-btn').waitFor();
    await page.locator('#start-btn').click();
    await page.locator('#stage .kv-clock').first().waitFor();
    await page.screenshot({ path: 'artifacts/ng-phase2e-mobile.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no mobile overflow on Angular clock-setter');
    await page.goto(`${base}/#play/spelling-bee?focus=list`);
    await page.locator('#bee-modes').waitFor();
    await page.screenshot({ path: 'artifacts/ng-phase2f-mobile.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no mobile overflow on Angular spelling-bee');
    await page.goto(`${base}/#play/tamil-letter-chart`);
    await page.locator('#chart-grid .tg-letter').first().waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no mobile overflow on Angular tamil-letter-chart');
    console.log('PASS offline Angular game + mobile viewport screenshots');

    assert.deepEqual(errors, [], 'no runtime page errors');
    assert.deepEqual(external, [], 'no external requests');
  } finally {
    await browser.close();
    if (server) server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
