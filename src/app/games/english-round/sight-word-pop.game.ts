import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis } from '../round-helpers';

const FIRST =
  'the and a to is you it in he go no up we my me big see can one play look said come red blue run jump help find here said for'.split(
    ' ',
  );
const NEXT =
  'all am are at ate be black brown but came did do eat four get good have into like must new now on our out please pretty ran ride saw say she so soon that there they this too under want was well went what white who will with yes'.split(
    ' ',
  );
const LOOK: Readonly<Record<string, readonly string[]>> = {
  was: ['saw', 'way'], saw: ['was', 'say'], on: ['no', 'or'], no: ['on', 'go'], this: ['that', 'the'],
  that: ['this', 'then'], they: ['the', 'them'], the: ['they', 'then'], went: ['want', 'when'], want: ['went', 'what'],
  what: ['want', 'with'], will: ['well', 'wall'], well: ['will', 'tell'], were: ['where', 'we'], there: ['three', 'these'],
  see: ['sea', 'she'], she: ['see', 'he'], he: ['me', 'she'], me: ['we', 'my'], we: ['me', 'he'],
  good: ['go', 'food'], out: ['our', 'but'], our: ['out', 'your'], ran: ['run', 'can'], run: ['ran', 'sun'],
  can: ['ran', 'cat'], but: ['out', 'big'], big: ['bug', 'dig'], come: ['came', 'some'], came: ['come', 'game'],
};
const HUES = [200, 160, 280, 40, 330, 100] as const;

export const sightWordPopGame: RoundGameDefinition = {
  kind: 'round',
  id: 'sight-word-pop',
  buildConfig(params) {
    const V = klgMathVis();
    const level = Number(params.get('level')) === 2 ? 2 : 1;
    const POOL = level === 1 ? [...new Set(FIRST)] : [...new Set([...FIRST, ...NEXT])];
    const canSpeak =
      typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

    return {
      total: 10,
      subtitle: 'Listen. Find the word. Pop it!',
      infoText: '10 questions · no timer',
      instructions: 'A word is spoken. Find it among the floating bubbles and tap to pop it.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1 · first words'],
          ['2', 'Level 2 · look-alike words'],
        ]),
      ],
      make(_i, asked) {
        let word: string, tries = 0;
        do {
          word = V.pick(POOL);
        } while (asked.has(word) && ++tries < 40);
        asked.add(word);
        const decoys: string[] = [];
        if (level === 2) {
          (LOOK[word] || []).forEach((w) => {
            if (w !== word && !decoys.includes(w)) decoys.push(w);
          });
        }
        V.shuffle(POOL.filter((w) => w !== word && !decoys.includes(w))).forEach((w: string) => {
          if (decoys.length < 5) decoys.push(w);
        });
        return { word, bubbles: V.shuffle([word, ...decoys.slice(0, 5)]) };
      },
      render(q: { word: string; bubbles: string[] }, ctx) {
        ctx.task(
          canSpeak ? 'Listen. Pop the bubble with the word you hear.' : `Pop the bubble that says “${q.word}”.`,
          q.word,
        );
        const sea = document.createElement('div');
        sea.className = 'kv-sea';
        sea.setAttribute('role', 'group');
        sea.setAttribute('aria-label', 'Bubbles with words');
        q.bubbles.forEach((w, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-bubble';
          b.dataset['word'] = w;
          b.textContent = w;
          b.style.setProperty('--h', String(HUES[idx % HUES.length]));
          b.style.animationDelay = idx * 0.4 + 's';
          b.addEventListener('click', () => {
            if (w === q.word) {
              b.classList.add('popped');
              ctx.say(q.word);
              ctx.right(`“${q.word}”.`);
              sea.querySelectorAll('button').forEach((x) => (x.disabled = true));
            } else {
              b.classList.add('wobble');
              setTimeout(() => b.classList.remove('wobble'), 500);
              b.disabled = true;
              ctx.wrong(`That word says “${w}”. Listen again for “${q.word}”.`);
            }
          });
          sea.appendChild(b);
        });
        ctx.stage.append(sea);
      },
    };
  },
};
