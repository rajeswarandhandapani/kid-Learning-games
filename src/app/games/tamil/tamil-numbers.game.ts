import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, shuffle } from '../math/math-helpers';
import { klgTamil, type TamilNumberDef } from './tamil-helpers';

type NumberMode = 'count' | 'listen' | 'numerals';

const THINGS = ['🍎', '🐟', '⭐', '🌸', '🐘', '🥭', '🎈', '🐥', '🍌', '🦋'];

const FALLBACK_NUMBERS: readonly TamilNumberDef[] = [
  { value: 1, tamil: 'ஒன்று', numeral: '௧' },
  { value: 2, tamil: 'இரண்டு', numeral: '௨' },
  { value: 3, tamil: 'மூன்று', numeral: '௩' },
  { value: 4, tamil: 'நான்கு', numeral: '௪' },
  { value: 5, tamil: 'ஐந்து', numeral: '௫' },
  { value: 6, tamil: 'ஆறு', numeral: '௬' },
  { value: 7, tamil: 'ஏழு', numeral: '௭' },
  { value: 8, tamil: 'எட்டு', numeral: '௮' },
  { value: 9, tamil: 'ஒன்பது', numeral: '௯' },
  { value: 10, tamil: 'பத்து', numeral: '௰' },
];

function nearNumbers(all: readonly TamilNumberDef[], n: TamilNumberDef, count: number): TamilNumberDef[] {
  const options = all
    .filter((x) => x.value !== n.value)
    .sort((a, b) => Math.abs(a.value - n.value) - Math.abs(b.value - n.value) || Math.random() - 0.5);
  return shuffle(options.slice(0, count + 2)).slice(0, count);
}

export const tamilNumbersGame: QuizGameDefinition = {
  id: 'tamil-numbers',
  buildConfig(params) {
    const raw = params.get('mode');
    const mode: NumberMode = raw === 'listen' || raw === 'numerals' ? raw : 'count';
    const numbers = klgTamil()?.NUMBERS ?? FALLBACK_NUMBERS;

    return {
      totalQuestions: 10,
      timePerQuestion: 45,
      subtitle: 'எண்கள் · ஒன்று முதல் பத்து',
      infoText: '10 questions · no time limit in practice',
      instructions:
        'Count the pictures and choose the Tamil number word. You will hear each number after you answer.',
      voiceNote: true,
      finishTitle: 'Round Complete!',
      mascot: '🔢',
      bigChoices: true,
      questionClass: mode === 'count' ? 'tg-count-prompt tamil-glyph' : 'quiz-question-xl tamil-glyph',
      choicesClass: mode === 'count' ? 'tamil-glyph tg-word-choices' : 'tamil-glyph',
      modeGroups: [
        {
          id: 'mode-links',
          links: [
            { label: '🍎 Count', query: '', active: mode === 'count' },
            { label: '👂 Listen', query: 'mode=listen', active: mode === 'listen' },
            { label: '௧ ௨ ௩ Tamil numerals', query: 'mode=numerals', active: mode === 'numerals' },
          ],
        },
      ],
      generateQuestion(askedSet): QuizQuestion {
        const fresh = numbers.filter((n) => !askedSet.has(String(n.value)));
        const n = pick(fresh.length ? fresh : numbers);
        const options = shuffle([n, ...nearNumbers(numbers, n, 3)]);
        const base: Partial<QuizQuestion> = {
          dedupeKey: String(n.value),
          speech: true,
          promptTappable: true,
          tamilAudio: n.tamil,
          tamilAudioAuto: mode === 'listen',
          tamilAnsweredAudio: n.tamil,
          revealAfter: `${n.value} · ${n.tamil} · ${n.numeral}`,
          explanation: `${n.value} = ${n.tamil} (${n.numeral}).`,
        };
        if (mode === 'count') {
          const thing = pick(THINGS);
          return {
            ...(base as QuizQuestion),
            prompt: Array<string>(n.value).fill(thing).join(' '),
            reviewPrompt: `${n.value} ${thing}`,
            correctAnswer: n.tamil,
            choices: options.map((o) => o.tamil),
          };
        }
        return {
          ...(base as QuizQuestion),
          prompt: mode === 'listen' ? '🔊' : n.numeral,
          reviewPrompt: mode === 'listen' ? n.tamil : n.numeral,
          correctAnswer: String(n.value),
          choices: options.map((o) => String(o.value)),
        };
      },
    };
  },
};
