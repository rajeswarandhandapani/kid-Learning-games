import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, shuffle } from '../math/math-helpers';
import { klgTamilWords, type TamilWordEntry } from './tamil-helpers';

type WordsMode = 'all' | 'picture' | 'meaning' | 'wordpic';

function emojiChoiceBox(emoji: string): HTMLElement {
  const box = document.createElement('div');
  box.className = 'kv-choice';
  box.innerHTML = `<span class="kv-emoji" aria-hidden="true" style="font-size:3rem">${emoji}</span>`;
  return box;
}

function pickWordAndDistractors(words: readonly TamilWordEntry[]) {
  const word = pick(words);
  const sameCat = words.filter((w) => w.cat === word.cat && w !== word);
  return { word, distractors: shuffle(sameCat).slice(0, 3) };
}

function makePictureQuestion(words: readonly TamilWordEntry[]): QuizQuestion {
  const { word, distractors } = pickWordAndDistractors(words);
  return {
    prompt: word.emoji,
    questionClass: 'quiz-question-xl',
    choicesClass: 'tamil-glyph',
    correctAnswer: word.tamil,
    choices: shuffle([word, ...distractors].map((w) => w.tamil)),
    tamilAnsweredAudio: word.tamil,
    speech: true,
  };
}

function makeMeaningQuestion(words: readonly TamilWordEntry[]): QuizQuestion {
  const { word, distractors } = pickWordAndDistractors(words);
  return {
    prompt: word.tamil,
    promptTappable: true,
    questionClass: 'tamil-word',
    choicesClass: '',
    correctAnswer: word.english,
    choices: shuffle([word, ...distractors].map((w) => w.english)),
    tamilAudio: word.tamil,
    tamilAnsweredAudio: word.tamil,
    speech: true,
  };
}

function makeWordPictureQuestion(words: readonly TamilWordEntry[]): QuizQuestion {
  const { word, distractors } = pickWordAndDistractors(words);
  const options = shuffle([word, ...distractors]);
  const choiceVisuals: Record<string, () => HTMLElement> = {};
  const choiceLabels: Record<string, string> = {};
  options.forEach((w) => {
    choiceVisuals[w.tamil] = () => emojiChoiceBox(w.emoji);
    choiceLabels[w.tamil] = w.english;
  });
  return {
    prompt: word.tamil,
    promptTappable: true,
    questionClass: 'tamil-word',
    choicesClass: '',
    correctAnswer: word.tamil,
    choices: options.map((w) => w.tamil),
    choiceVisuals,
    choiceLabels,
    noChoiceListen: true,
    tamilAudio: word.tamil,
    tamilAnsweredAudio: word.tamil,
    speech: true,
  };
}

export const tamilWordsGame: QuizGameDefinition = {
  id: 'tamil-words',
  buildConfig(params) {
    const raw = params.get('type');
    const mode: WordsMode = raw === 'picture' || raw === 'meaning' || raw === 'wordpic' ? raw : 'all';
    const words = klgTamilWords();

    const labels: Record<WordsMode, string> = {
      all: `Pictures + meanings, ${words.length} everyday words`,
      picture: 'Match the picture to the Tamil word',
      meaning: 'Match the Tamil word to its meaning',
      wordpic: 'Match the Tamil word to its picture',
    };

    const kinds =
      mode === 'picture'
        ? [() => makePictureQuestion(words)]
        : mode === 'wordpic'
          ? [() => makeWordPictureQuestion(words)]
          : mode === 'meaning'
            ? [() => makeMeaningQuestion(words)]
            : [
                () => makePictureQuestion(words),
                () => makeMeaningQuestion(words),
                () => makeWordPictureQuestion(words),
              ];

    return {
      totalQuestions: 20,
      timePerQuestion: 120,
      modeLabel: labels[mode],
      infoText: '20 questions • 2 minutes each • multiple choice',
      instructions:
        'Everyday words — animals, food, nature, body parts, family and colors. Wrong choices come from the same group, so look carefully: யானை or குதிரை?',
      finishTitle: 'Quiz Complete!',
      mascot: '🐘',
      bigChoices: false,
      bestTimeKey: `klg-tamilwords-best-ms:${mode}`,
      modeGroups: [
        {
          id: 'mode-links',
          links: [
            { label: 'Mix of both', query: '', active: mode === 'all' },
            { label: 'Picture → Word 🐘', query: 'type=picture', active: mode === 'picture' },
            { label: 'Word → Meaning 📖', query: 'type=meaning', active: mode === 'meaning' },
            { label: 'Word → Picture 🖼️', query: 'type=wordpic', active: mode === 'wordpic' },
          ],
        },
      ],
      generateQuestion: () => pick(kinds)(),
    };
  },
};
