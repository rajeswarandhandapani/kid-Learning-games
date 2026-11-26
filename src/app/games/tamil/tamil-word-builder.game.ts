import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, randomInt, shuffle } from '../math/math-helpers';
import { klgTamilWords } from './tamil-helpers';

const TAMIL_MARK = /[ா-்]/;

function splitClusters(word: string): string[] {
  const clusters: string[] = [];
  for (const ch of word) {
    if (TAMIL_MARK.test(ch) && clusters.length) {
      clusters[clusters.length - 1] += ch;
    } else {
      clusters.push(ch);
    }
  }
  return clusters;
}

export const tamilWordBuilderGame: QuizGameDefinition = {
  id: 'tamil-word-builder',
  buildConfig(params) {
    const rawWords = klgTamilWords();
    const levelOne = params.get('level') === '1';
    const builderWords = rawWords
      .map((w) => ({ ...w, clusters: splitClusters(w.tamil) }))
      .filter((w) => w.clusters.length >= 2 && (!levelOne || w.clusters.length <= 3));
    const allClusters = [...new Set(builderWords.flatMap((w) => w.clusters))];
    const wordSet = new Set(rawWords.map((w) => w.tamil));

    return {
      totalQuestions: 20,
      timePerQuestion: 120,
      modeLabel: `Fill in the missing letter — ${builderWords.length} words to build`,
      infoText: '20 questions • 2 minutes each • multiple choice',
      instructions:
        'A word is shown with one letter missing, like யா__னை 🐘 — pick the letter that completes it. Watch the vowel signs: யா, not யி or யூ!',
      finishTitle: 'Quiz Complete!',
      mascot: '🧩',
      bigChoices: false,
      questionClass: 'tamil-word',
      choicesClass: 'tamil-glyph',
      bestTimeKey: 'klg-wordbuilder-best-ms',
      generateQuestion(): QuizQuestion {
        const word = pick(builderWords);
        const blankIndex = randomInt(0, word.clusters.length - 1);
        const answer = word.clusters[blankIndex];
        const blanked = word.clusters.map((c, i) => (i === blankIndex ? '__' : c)).join('');
        const rebuiltWith = (cluster: string) =>
          word.clusters.map((c, i) => (i === blankIndex ? cluster : c)).join('');
        const pool = allClusters.filter((c) => c !== answer && !wordSet.has(rebuiltWith(c)));
        const related = pool.filter((c) => c[0] === answer[0] || c.slice(1) === answer.slice(1));
        const wrongs = shuffle(related.length >= 3 ? related : pool).slice(0, 3);
        return {
          prompt: `${blanked} ${word.emoji}`,
          correctAnswer: answer,
          choices: shuffle([answer, ...wrongs]),
          explanation: `${word.tamil} — ${word.english}.`,
          tamilAnsweredAudio: word.tamil,
          speech: true,
        };
      },
    };
  },
};
