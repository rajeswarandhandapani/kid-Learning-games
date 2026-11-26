import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, shuffle } from '../math/math-helpers';
import { klgTamil } from './tamil-helpers';

type OrderSet = 'vowels' | 'consonants' | 'rows';

function sequenceFor(set: OrderSet): string[] {
  const kit = klgTamil();
  if (!kit) return [];
  if (set === 'vowels') return kit.VOWELS.map((v) => v.tamil);
  if (set === 'consonants') return kit.CONSONANTS.map((c) => c.tamil);
  const base = pick(kit.CONSONANTS).base;
  return kit.UYIRMEI.filter((u) => u.base === base).map((u) => u.tamil);
}

export const tamilLetterOrderGame: QuizGameDefinition = {
  id: 'tamil-letter-order',
  buildConfig(params) {
    const raw = params.get('set');
    const set: OrderSet = raw === 'consonants' || raw === 'rows' ? raw : 'vowels';

    return {
      totalQuestions: 10,
      timePerQuestion: 60,
      subtitle: 'அடுத்த எழுத்து எது?',
      infoText: '10 questions · no time limit in practice',
      instructions:
        'Listen to the letters in order and find the missing one. Tap the letters to hear them again.',
      voiceNote: true,
      finishTitle: 'Round Complete!',
      mascot: '🚂',
      bigChoices: true,
      questionClass: 'tg-sequence-prompt tamil-glyph',
      choicesClass: 'tamil-glyph',
      modeGroups: [
        {
          id: 'mode-links',
          links: [
            { label: 'உயிர் vowels', query: '', active: set === 'vowels' },
            { label: 'மெய் consonants', query: 'set=consonants', active: set === 'consonants' },
            { label: 'க கா கி … rows', query: 'set=rows', active: set === 'rows' },
          ],
        },
      ],
      generateQuestion(askedSet): QuizQuestion {
        let list: string[] = [];
        let start = 0;
        let gap = 3;
        let key = '';
        let tries = 0;
        do {
          list = sequenceFor(set);
          start = Math.floor(Math.random() * Math.max(1, list.length - 3));
          gap = Math.random() < 0.6 ? 3 : 1 + Math.floor(Math.random() * 2);
          key = list[start + gap] || '';
          tries += 1;
        } while (askedSet.has(key) && tries < 30);

        const window4 = list.slice(start, start + 4);
        const answer = window4[gap];
        const shown = window4.map((l, i) => (i === gap ? '?' : l));
        const nearby = list
          .map((l, i) => ({ l, d: Math.abs(i - (start + gap)) }))
          .filter((x) => x.l !== answer && !window4.includes(x.l))
          .sort((a, b) => a.d - b.d || Math.random() - 0.5)
          .slice(0, 5)
          .map((x) => x.l);
        const visible = window4.filter((_, i) => i !== gap);
        const distractors = shuffle([...shuffle(nearby).slice(0, 2), pick(visible)]);
        return {
          prompt: shown.join('  '),
          answeredPrompt: window4.join('  '),
          promptTappable: true,
          dedupeKey: answer,
          correctAnswer: answer,
          choices: shuffle([answer, ...distractors]),
          explanation: `${window4.join(' ')} — ${answer} fills the gap.`,
          tamilAudio: visible,
          tamilAudioGap: 300,
          tamilAnsweredAudio: window4,
          tamilAnsweredGap: 250,
          speech: true,
        };
      },
    };
  },
};
