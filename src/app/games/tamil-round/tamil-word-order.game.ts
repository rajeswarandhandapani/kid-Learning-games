import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, klgPlayKit } from '../round-helpers';

interface SentenceItem {
  id: string;
  before: string;
  word: string;
  after: string;
  clue: string;
  emoji: string;
}

export const tamilWordOrderGame: RoundGameDefinition = {
  kind: 'round',
  id: 'tamil-word-order',
  buildConfig(params) {
    const V = klgMathVis();
    const A = (window as any).KlgTamilAudio;
    const T = (window as any).TamilSentenceData;
    const PK = klgPlayKit();
    const full = (s: SentenceItem) => (s.before + s.word + s.after).trim();
    const shortest = params.get('level') === '1';
    const BANK: SentenceItem[] = T.sentences.filter((s: SentenceItem) => {
      const words = full(s).split(/\s+/).length;
      return shortest ? words === 3 : words >= 3;
    });

    return {
      total: 8,
      subtitle: 'Tap the words in order to make the sentence.',
      infoText: '8 questions · no timer',
      instructions: 'Look at the picture and the English clue. Tap the Tamil words in order.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · 3 words'],
          ['2', 'Level 2 · all sentences'],
        ]),
      ],
      make(_i, asked) {
        let s: SentenceItem, tries = 0;
        do {
          s = V.pick(BANK);
        } while (asked.has(s.id) && ++tries < 40);
        asked.add(s.id);
        return { id: s.id, sentence: full(s), word: s.word, clue: s.clue, emoji: s.emoji };
      },
      render(q: { id: string; sentence: string; word: string; clue: string; emoji: string }, ctx) {
        ctx.task(`Put the words in order. The sentence is about: ${q.clue}.`);
        const pic = document.createElement('figure');
        pic.className = 'kv-clue';
        pic.setAttribute('role', 'img');
        pic.setAttribute('aria-label', q.clue);
        pic.dataset['sentence'] = q.sentence;
        pic.innerHTML = '<span aria-hidden="true"></span>';
        pic.firstChild!.textContent = q.emoji;
        const words = q.sentence.split(/\s+/);
        const host = document.createElement('div');
        host.className = 'tamil-glyph kv-tamil-tiles';
        const board = PK.buildFromTiles({
          host,
          tiles: words.map((w, idx) => ({ id: String(idx), text: w })),
          slots: words.length,
          joiner: ' ',
        });
        const hear = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: '🔊 ' + q.clue,
        });
        hear.addEventListener('click', () => {
          if (A) A.say(q.word);
        });
        const clear = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: 'Clear',
        });
        clear.addEventListener('click', () => board.reset());
        const check = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: 'Check',
          id: 'word-order-check',
        });
        check.addEventListener('click', () => {
          if (!board.isFull()) return ctx.hint('Use all of the words first.');
          const made = board.value();
          const lock = () => {
            check.disabled = clear.disabled = true;
          };
          if (made === q.sentence) {
            lock();
            if (A) A.say(q.word);
            ctx.right(q.sentence);
          } else if (!ctx.firstTry()) {
            lock();
            ctx.reveal('ஒரு நல்ல வாக்கியம்: ' + q.sentence);
          } else {
            ctx.wrong('Try another order. In Tamil, the doing word usually comes last.');
            board.reset();
          }
        });
        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        bar.append(hear, clear, check);
        ctx.stage.append(pic, host, bar);
      },
    };
  },
};
