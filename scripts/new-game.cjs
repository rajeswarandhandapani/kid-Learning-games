// Scaffolds an Angular RoundGameDefinition stub and lists it in the catalogue.
//
//   node scripts/new-game.cjs <id> "<Name>" <icon> [options]
//     --blurb "text"            card text on the home page
//     --tagline "text"          line under the title on the start screen
//     --how "text"              how-to-play paragraph
//     --level 1..4              home page level (default 2)
//     --subject math|english|tamil|science|logic   (default math)
//     --skills a.b,c.d          skill tags for the grown-up report
//     --levels "L1 label|L2 label|L3 label"   adds ?level=1|2|3 buttons
//     --modes "a:Label A|b:Label B"           adds ?mode=a buttons (first is the default)
//     --total 8                 questions per round
//
// It writes src/app/games/<subject>-round/<id>.game.ts and updates catalogue.js + src/index.html.
const fs = require('fs');
const path = require('path');

const [id, name, icon, ...rest] = process.argv.slice(2);
if (!id || !name || !icon) {
  console.error('usage: node scripts/new-game.cjs <id> "<Name>" <icon> [--blurb …] [--level 2] [--subject math] [--skills a.b] [--levels "A|B|C"] [--modes "x:X|y:Y"]');
  process.exit(1);
}
const opt = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].replace(/^--/, '')] = rest[i + 1];
const subject = opt.subject || 'math';
const dir = path.join('src', 'app', 'games', `${subject}-round`);
const outFile = path.join(dir, `${id}.game.ts`);
if (fs.existsSync(outFile)) {
  console.error(`${outFile} already exists`);
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true });

const camel = id.replace(/-([a-z])/g, (_, c) => c.toUpperCase()) + 'Game';
const levelLinks = (opt.levels || '').split('|').filter(Boolean);
const modeLinks = (opt.modes || '').split('|').filter(Boolean).map((m) => m.split(':'));

const stub = `import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, levelParam } from '../round-helpers';

export const ${camel}: RoundGameDefinition = {
  kind: 'round',
  id: '${id}',
  buildConfig(params) {
    const level = levelParam(params, [1, 2, 3], 2);
    return {
      total: ${opt.total || 8},
      tagline: ${JSON.stringify(opt.tagline || opt.blurb || name)},
      instructions: ${JSON.stringify(opt.how || 'Look at the picture, then choose or build the answer.')},
      modeGroups: [
${modeLinks.length ? `        buildModeGroup('mode-links', 'mode', ${JSON.stringify(modeLinks[0][0])}, params, ${JSON.stringify(modeLinks)}),\n` : ''}${levelLinks.length ? `        buildModeGroup('level-links', 'level', '2', params, ${JSON.stringify(levelLinks.map((l, i) => [String(i + 1), l]))}),\n` : ''}      ],
      make() {
        return { level };
      },
      render(_q, ctx) {
        ctx.task('TODO');
      },
    };
  },
};
`;
fs.writeFileSync(outFile, stub);

const catPath = 'assets/js/catalogue.js';
let cat = fs.readFileSync(catPath, 'utf8');
if (!cat.includes(`id: "${id}"`) && !cat.includes(`"id":"${id}"`)) {
  const entry = JSON.stringify({
    id,
    name,
    icon,
    blurb: opt.blurb || opt.tagline || name,
    level: Number(opt.level || 2),
    subject,
    skills: (opt.skills || `${subject}.misc`).split(','),
    isNew: true,
  });
  cat = cat.replace(/\n  \];\n\n  var PATHS/, `\n    ${entry},\n  ];\n\n  var PATHS`);
  fs.writeFileSync(catPath, cat);
}
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'sync-index.cjs')], { stdio: 'inherit' });
console.log(`Created ${outFile}, listed it in the catalogue, and updated src/index.html. Register '${id}' in src/app/games/game-registry.ts and ${dir}/index.ts, and add levels to GAME_LEVELS in catalogue.js.`);
