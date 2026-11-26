import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis } from '../round-helpers';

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

export const tamilPictureSentencesGame: RoundGameDefinition = {
  kind: 'round',
  id: 'tamil-picture-sentences',
  buildConfig(params) {
    const V = klgMathVis();
    const A = (window as any).KlgTamilAudio;
    const T = (window as any).TamilSentenceData;
    const level = Number(params.get('level')) === 1 ? 1 : 2;
    const BANK: SentenceEntry[] = T.sentences.filter(
      (s: SentenceEntry) => level === 2 || s.category === 'animals' || s.category === 'nature',
    );
    const full = (s: SentenceEntry) => s.before + s.word + s.after;

    function mentions(sentence: SentenceEntry, other: SentenceEntry): boolean {
      const letters: string[] = T.letters(other.word);
      const stem = letters.slice(0, Math.max(2, letters.length - 1)).join('');
      return (
        full(sentence).normalize('NFC').includes(stem.normalize('NFC')) ||
        (other.alternatives || []).some((a) => full(sentence).includes(a))
      );
    }

    return {
      total: 8,
      subtitle: 'Read the sentence. Find its picture.',
      infoText: '8 questions · no timer',
      instructions: 'Read the Tamil sentence. Tap the glowing word to hear it. Then choose the picture the sentence is about.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · animals & nature'],
          ['2', 'Level 2 · everything'],
        ]),
      ],
      make(_i, asked) {
        let s: SentenceEntry, tries = 0;
        do {
          s = V.pick(BANK);
        } while (asked.has(s.id) && ++tries < 40);
        asked.add(s.id);
        const pool = BANK.filter((o) => o.id !== s.id && !mentions(s, o));
        const same: SentenceEntry[] = V.shuffle(pool.filter((o) => o.category === s.category));
        const rest: SentenceEntry[] = V.shuffle(pool.filter((o) => o.category !== s.category));
        const wrongs = [...same, ...rest]
          .filter((o, idx, all) => all.findIndex((x) => x.emoji === o.emoji) === idx && o.emoji !== s.emoji)
          .slice(0, 3);
        return { s, options: V.shuffle([s, ...wrongs]) };
      },
      render(q: { s: SentenceEntry; options: SentenceEntry[] }, ctx) {
        const { s } = q;
        ctx.task('Read the sentence. Which picture does it tell about? · படம் எது?', '');
        const sentence = document.createElement('p');
        sentence.className = 'kv-tamil-sentence tamil-glyph';
        sentence.dataset['id'] = s.id;
        const speak = (text: string) => {
          if (A) A.say(text);
        };
        const add = (text: string, key: boolean) => {
          text.split(/(\s+)/).forEach((tok) => {
            if (!tok.trim()) {
              sentence.appendChild(document.createTextNode(tok));
              return;
            }
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'kv-tword' + (key ? ' key' : '');
            b.textContent = tok;
            b.addEventListener('click', () => speak(key ? s.word : tok.replace(/[.,“”!?]/g, '')));
            sentence.appendChild(b);
          });
        };
        add(s.before, false);
        add(s.word, true);
        add(s.after, false);

        const hearAll = document.createElement('button');
        hearAll.type = 'button';
        hearAll.className = 'kv-btn';
        hearAll.textContent = '🔊 Hear the word';
        hearAll.setAttribute('aria-label', 'Hear the key word');
        hearAll.addEventListener('click', () => speak(s.word));

        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        q.options.forEach((o) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-btn kv-picbtn';
          b.dataset['id'] = o.id;
          b.setAttribute('aria-label', o.clue);
          b.innerHTML = `<span style="font-size:2.6rem" aria-hidden="true">${o.emoji}</span>`;
          b.addEventListener('click', () => {
            if (o.id === s.id) {
              speak(s.word);
              ctx.right(`${s.word} — ${s.clue}.`);
              bar.querySelectorAll('button').forEach((x) => (x.disabled = true));
            } else {
              b.disabled = true;
              ctx.wrong('Read the sentence again. Which word tells you the picture?');
            }
          });
          bar.appendChild(b);
        });
        ctx.stage.append(sentence, hearAll, bar);
      },
    };
  },
};
