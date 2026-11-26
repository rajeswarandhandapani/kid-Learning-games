import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, shuffle } from '../math/math-helpers';
import { klgTamil, klgTamilAudio, klgTamilWords, type TamilWordEntry } from './tamil-helpers';

type FirstWord = TamilWordEntry & { first: string };

function distractorsForFirst(words: readonly FirstWord[], first: string, count: number): string[] {
  const kit = klgTamil();
  if (!kit) return [];
  const soundOf = (letter: string) => kit.info(letter)?.sound || letter;
  const info = kit.info(first);
  const out: string[] = [];
  const used = new Set([soundOf(first)]);
  const add = (letter: string | null | undefined) => {
    if (letter && !used.has(soundOf(letter)) && out.length < count) {
      out.push(letter);
      used.add(soundOf(letter));
    }
  };
  if (info?.kind === 'vowel') {
    add(info.pair);
    shuffle(kit.VOWELS).forEach((v) => add(v.tamil));
  } else if (info?.kind === 'uyirmei') {
    shuffle(kit.UYIRMEI.filter((u) => u.base === info.base))
      .slice(0, 1)
      .forEach((u) => add(u.tamil));
    shuffle(kit.UYIRMEI.filter((u) => u.vowel === info.vowel))
      .slice(0, 1)
      .forEach((u) => add(u.tamil));
    shuffle(words.map((w) => w.first)).forEach(add);
  } else {
    shuffle(words.map((w) => w.first)).forEach(add);
  }
  return out;
}

export const tamilFirstLetterGame: QuizGameDefinition = {
  id: 'tamil-first-letter',
  buildConfig(params) {
    const startVowel = params.get('start') === 'vowel';
    const kit = klgTamil();
    const audio = klgTamilAudio();
    const vowelSet = new Set(kit?.VOWELS.map((v) => v.tamil) ?? []);

    const words: FirstWord[] = klgTamilWords()
      .map((w) => ({ ...w, first: kit ? kit.letters(w.tamil)[0] || '' : '' }))
      .filter((w) => w.first && Boolean(kit?.info(w.first)))
      .filter((w) => !startVowel || vowelSet.has(w.first));
    const recorded = audio ? words.filter((w) => audio.has(w.tamil)) : [];
    const pool = recorded.length >= 12 ? recorded : words;

    return {
      totalQuestions: 12,
      timePerQuestion: 60,
      subtitle: 'முதல் எழுத்து',
      infoText: '12 questions · no time limit in practice',
      instructions:
        'Look at the picture and listen to its Tamil name. Which letter does it start with? Tap the picture to hear it again.',
      voiceNote: true,
      finishTitle: 'Round Complete!',
      mascot: '🔤',
      bigChoices: true,
      questionClass: 'quiz-question-xl tamil-glyph',
      choicesClass: 'tamil-glyph',
      modeGroups: [
        {
          id: 'mode-links',
          links: [
            { label: 'All words', query: '', active: !startVowel },
            { label: 'Words starting with உயிர்', query: 'start=vowel', active: startVowel },
          ],
        },
      ],
      generateQuestion(askedSet): QuizQuestion {
        const fresh = pool.filter((w) => !askedSet.has(w.tamil));
        const word = pick(fresh.length ? fresh : pool);
        return {
          prompt: word.emoji,
          promptTappable: true,
          reviewPrompt: `${word.emoji} ${word.tamil}`,
          dedupeKey: word.tamil,
          correctAnswer: word.first,
          choices: shuffle([word.first, ...distractorsForFirst(pool, word.first, 3)]),
          explanation: `${word.tamil} (${word.english}) starts with ${word.first}.`,
          revealAfter: word.tamil,
          tamilAudio: word.tamil,
          tamilAnsweredAudio: word.tamil,
          speech: true,
        };
      },
    };
  },
};
