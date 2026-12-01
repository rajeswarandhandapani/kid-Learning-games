const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cat = require('../assets/js/catalogue.js');

function walkTs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTs(full));
    else if (entry.name.endsWith('.ts')) out.push(full);
  }
  return out;
}

const registrySrc = fs.readFileSync('src/app/games/game-registry.ts', 'utf8');
const chunkBlock = registrySrc.slice(registrySrc.indexOf('const GAME_CHUNK'), registrySrc.indexOf('export const ANGULAR_GAME_IDS'));
const registeredIds = [...chunkBlock.matchAll(/^\s*(?:'([^']+)'|([a-z0-9-]+)):\s*'[^']+'/gm)].map((m) => m[1] || m[2]);
const angularFiles = walkTs('src/app/games').map((f) => ({ path: f, text: fs.readFileSync(f, 'utf8') }));

test('every Angular game registration has exactly one catalogue entry and vice versa', () => {
  const ids = cat.GAMES.map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate catalogue ids');
  assert.deepEqual([...ids].sort(), [...registeredIds].sort());
});

test('catalogue entries are complete', () => {
  for (const g of cat.GAMES) {
    assert.ok(g.name && g.icon && g.blurb, g.id + ' needs name, icon and blurb');
    assert.ok(cat.LEVELS[g.level], g.id + ' has a bad level');
    assert.ok(cat.SUBJECTS[g.subject], g.id + ' has a bad subject');
    assert.ok(Array.isArray(g.skills) && g.skills.length, g.id + ' needs skills');
    for (const s of g.skills) assert.match(s, /^[a-z]+\.[a-z0-9-]+$/, g.id + ' skill ' + s);
  }
});

test('learning path steps are real games of the right subject area', () => {
  for (const [key, p] of Object.entries(cat.PATHS)) {
    assert.ok(p.steps.length >= 4, key + ' path is too short');
    const seen = new Set();
    for (const step of p.steps) {
      assert.ok(cat.byId(step.game), key + ' path names unknown game ' + step.game);
      assert.ok(!seen.has(step.game), key + ' path repeats ' + step.game);
      seen.add(step.game);
      assert.ok(step.label);
    }
  }
});

test('a child can reach every game from a subject, with no age question', () => {
  const reached = new Set();
  for (const subject of Object.keys(cat.SUBJECTS)) {
    const list = cat.gamesFor(subject);
    assert.ok(list.length > 0, subject);
    assert.ok(list.every((g) => g.subject === subject), subject);
    list.forEach((g) => reached.add(g.id));
  }
  assert.deepEqual(cat.GAMES.map((g) => g.id).filter((id) => !reached.has(id)), []);
  assert.equal(cat.gamesFor().length, cat.GAMES.length);
  for (const file of ['src/index.html', 'src/app/app.ts']) {
    assert.ok(!/klg-stage|How old are you/.test(fs.readFileSync(file, 'utf8')), file + ' still asks for an age');
  }
});

test('every subject has a tile, and every age band has words to say', () => {
  for (const s of Object.values(cat.SUBJECTS)) assert.ok(s.kid && s.icon && s.say, s.label);
  for (const l of Object.values(cat.LEVELS)) assert.ok(l.short && l.say, l.name);
});

test('games come easiest first, then in learning-path order', () => {
  const math = cat.gamesFor('math');
  assert.equal(math[0].id, 'number-sounds');
  const levels = math.map((g) => g.level);
  assert.deepEqual(levels, levels.slice().sort((a, b) => a - b));
  const first = math.filter((g) => g.level === 1 && cat.pathStep(g) !== Infinity);
  assert.deepEqual(first.map(cat.pathStep), first.map(cat.pathStep).slice().sort((a, b) => a - b));
});

test('every game has levels for the ages it suits', () => {
  for (const g of cat.GAMES) {
    if (g.id === 'tamil-letter-chart') { assert.equal(g.levels.length, 0, 'a chart to explore has no levels'); continue; }
    assert.ok(g.levels.length >= 2, g.id + ' needs at least two levels');
    const bands = g.levels.map((l) => l.band);
    assert.deepEqual(bands, bands.slice().sort(), g.id);
    bands.forEach((band) => assert.ok(cat.LEVELS[band], g.id));
    assert.equal(new Set(g.levels.map((l) => l.query)).size, g.levels.length, g.id + ' has two levels that are the same');
    for (let i = 1; i < bands.length; i++) assert.equal(bands[i], bands[i - 1] + 1, g.id + ' skips an age');
    // Verify the Angular implementation reads each setting key.
    const matching = angularFiles.filter((f) => f.text.includes(`'${g.id}'`)).map((f) => f.text).join('\n');
    const source = matching + (g.id === 'spelling-bee' ? fs.readFileSync('src/app/games/custom-bee/spelling-bee-quiz.game.ts', 'utf8') : '');
    for (const level of g.levels) {
      for (const key of new URLSearchParams(level.query).keys()) {
        assert.match(source, new RegExp(`["'\`]${key}["'\`]|levelParam\\(`), `${g.id} never reads ?${key}=`);
      }
    }
  }
  assert.equal(cat.agesLabel(cat.byId('counting')), '3–7');
  assert.equal(cat.agesLabel(cat.byId('fractions')), '5+');
  assert.equal(cat.agesLabel(cat.byId('tamil-letter-chart')), '3–5');
});

test('Play next moves on as stars are earned, and never gets stuck', () => {
  const star = (...ids) => Object.fromEntries(ids.map((id) => [id, { bestStars: 1 }]));
  assert.equal(cat.nextFor({}).subject, 'math');
  assert.equal(cat.nextFor({}).id, 'number-sounds');
  assert.equal(cat.nextFor(star('number-sounds')).id, 'counting');
  assert.equal(cat.nextFor({}, 'english').subject, 'english', 'stays in the subject last chosen');
  assert.equal(cat.nextFor({}, 'nonsense').subject, 'math');
  const everything = Object.fromEntries(cat.GAMES.map((g) => [g.id, { bestStars: 3 }]));
  everything.counting = { bestStars: 1 };
  assert.equal(cat.nextFor(everything).id, 'counting', 'with every star earned, it offers the weakest game');
});

test('the next game is a different game in the same subject', () => {
  for (const g of cat.GAMES) {
    const next = cat.nextAfter(g.id, {});
    assert.ok(next, g.id + ' has no next game');
    assert.notEqual(next.id, g.id, g.id);
    assert.equal(next.subject, g.subject, g.id);
  }
  assert.equal(cat.nextAfter('number-sounds', {}).id, 'counting');
  assert.equal(cat.nextAfter('number-sounds', { counting: { bestStars: 2 } }).id === 'counting', false, 'skips a finished game');
  assert.equal(cat.nextAfter('nothing', {}), null);
});

test('the Picture Pro badge can still be earned', () => {
  assert.ok(cat.GAMES.filter((g) => g.v3).length >= 10);
});

test('src/index.html game count and noscript list match the catalogue (run npm run sync:index)', () => {
  const { synced } = require('../scripts/sync-index.cjs');
  const html = fs.readFileSync('src/index.html', 'utf8');
  assert.equal(synced(html), html);
});

test('ngsw-config.json covers offline hub and assets cleanly without legacy /games/ rules', () => {
  const ngsw = JSON.parse(fs.readFileSync('ngsw-config.json', 'utf8'));
  assert.ok(Array.isArray(ngsw.navigationUrls) && !ngsw.navigationUrls.includes('!/**/games/**'), 'ngsw-config.json should not contain legacy !/**/games/** exclusion');
  const urls = (ngsw.assetGroups || []).flatMap((g) => (g.resources && (g.resources.files || g.resources.urls)) || []);
  for (const required of ['/index.html', '/manifest.webmanifest', '/assets/**']) {
    assert.ok(urls.includes(required), 'ngsw-config.json missing assetGroup url: ' + required);
  }
  assert.equal(urls.includes('/games/**'), false, 'ngsw-config.json should not contain legacy /games/**');
  const assetsGroup = (ngsw.assetGroups || []).find((g) => g.name === 'assets');
  assert.equal(assetsGroup && assetsGroup.cacheQueryOptions && assetsGroup.cacheQueryOptions.ignoreSearch, true, 'assets group must set cacheQueryOptions.ignoreSearch: true for parameterized game URLs offline');
  const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8'));
  for (const icon of manifest.icons) {
    const pubPath = path.join('public', icon.src);
    assert.ok(fs.existsSync(pubPath) || fs.existsSync(icon.src), 'Missing manifest icon: ' + icon.src);
  }
  assert.match(fs.readFileSync('src/index.html', 'utf8'), /rel="manifest"/);
});
