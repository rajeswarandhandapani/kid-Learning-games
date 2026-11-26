import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, shuffle } from '../math/math-helpers';
import { klgTamil, klgTamilAudio } from './tamil-helpers';

type ShortLongMode = 'hear' | 'see' | 'pair';

interface ShortLongItem {
  tamil: string;
  short: boolean;
  pair: string | null;
}

const SHORT_LABEL = 'குறில் · short 🐜';
const LONG_LABEL = 'நெடில் · long 🐍';

export const tamilShortLongGame: QuizGameDefinition = {
  id: 'tamil-short-long',
  buildConfig(params) {
    const raw = params.get('mode');
    const mode: ShortLongMode = raw === 'see' || raw === 'pair' ? raw : 'hear';
    const kit = klgTamil();
    const audio = klgTamilAudio();

    const letters: ShortLongItem[] = [];
    if (kit) {
      const signFor = (vowel: string) => kit.VOWEL_SIGNS[kit.VOWELS.findIndex((v) => v.tamil === vowel)];
      kit.VOWELS.forEach((v) => letters.push({ tamil: v.tamil, short: v.short, pair: v.pair }));
      kit.UYIRMEI.forEach((u) => {
        const pairVowel = kit.VOWELS.find((v) => v.tamil === u.vowel)?.pair;
        letters.push({
          tamil: u.tamil,
          short: u.short,
          pair: pairVowel ? u.base + signFor(pairVowel) : null,
        });
      });
    }

    const heard = audio ? letters.filter((l) => audio.has(l.tamil)) : [];
    const pairs = audio ? heard.filter((l) => l.pair && audio.has(l.pair)) : [];
    const wanted = mode === 'see' ? letters : mode === 'pair' ? pairs : heard;
    const pool = wanted.length ? wanted : letters;
    const pairText = (item: ShortLongItem) =>
      item.short ? `${item.tamil}  ·  ${item.pair}` : `${item.pair}  ·  ${item.tamil}`;

    return {
      totalQuestions: Math.min(12, pool.length),
      timePerQuestion: 45,
      subtitle: 'குறில் · நெடில்',
      infoText: '12 questions · no time limit in practice',
      instructions:
        'குறில் letters are quick, like a little ant 🐜: அ இ உ எ ஒ. நெடில் letters are long, like a snake 🐍: ஆ ஈ ஊ ஏ ஐ ஓ ஔ.',
      voiceNote: true,
      finishTitle: 'Round Complete!',
      mascot: '🐜',
      bigChoices: true,
      questionClass: 'quiz-question-xl tamil-glyph',
      choicesClass: mode !== 'pair' ? 'tamil-glyph tg-two-choices' : 'tamil-glyph',
      modeGroups: [
        {
          id: 'mode-links',
          links: [
            { label: '👂 Hear it', query: '', active: mode === 'hear' },
            { label: '👀 See it', query: 'mode=see', active: mode === 'see' },
            { label: 'இ or ஈ? Pairs', query: 'mode=pair', active: mode === 'pair' },
          ],
        },
      ],
      generateQuestion(askedSet): QuizQuestion {
        const fresh = pool.filter((l) => !askedSet.has(l.tamil));
        const item = pick(fresh.length ? fresh : pool);
        if (mode === 'pair' && item.pair) {
          return {
            prompt: '🔊',
            promptTappable: true,
            revealBefore: pairText(item),
            reviewPrompt: pairText(item),
            dedupeKey: item.tamil,
            correctAnswer: item.tamil,
            choices: shuffle([item.tamil, item.pair]),
            explanation: `You heard ${item.tamil} — ${item.short ? 'a short sound (குறில்)' : 'a long sound (நெடில்)'}.`,
            tamilAudio: item.tamil,
            tamilAnsweredAudio: item.tamil,
            speech: true,
          };
        }
        return {
          prompt: mode === 'see' ? item.tamil : '🔊',
          promptTappable: true,
          revealAfter: mode === 'hear' ? item.tamil : undefined,
          reviewPrompt: item.tamil,
          dedupeKey: item.tamil,
          correctAnswer: item.short ? SHORT_LABEL : LONG_LABEL,
          choices: [SHORT_LABEL, LONG_LABEL],
          noChoiceListen: true,
          explanation: `${item.tamil} is ${item.short ? 'குறில் — say it quickly' : 'நெடில் — stretch it out'}.`,
          tamilAudio: item.tamil,
          tamilAnsweredAudio: item.tamil,
          speech: true,
        };
      },
    };
  },
};
