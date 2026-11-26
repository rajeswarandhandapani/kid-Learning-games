import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, shuffle } from '../math/math-helpers';
import { klgTamilAudio, klgTamilWords, type TamilWordEntry } from './tamil-helpers';

const TOPICS = ['animals', 'food', 'nature', 'body', 'things', 'people'] as const;

export const tamilListenFindGame: QuizGameDefinition = {
  id: 'tamil-listen-find',
  buildConfig(params) {
    const rawCat = params.get('cat') || 'all';
    const cat = TOPICS.includes(rawCat as (typeof TOPICS)[number]) ? rawCat : 'all';
    const allWords = klgTamilWords();
    const audio = klgTamilAudio();

    const inTopic = allWords.filter(
      (w) => TOPICS.includes(w.cat as (typeof TOPICS)[number]) && (cat === 'all' || w.cat === cat)
    );
    const recorded = audio ? inTopic.filter((w) => audio.has(w.tamil)) : [];
    const pool: readonly TamilWordEntry[] = recorded.length >= 6 ? recorded : inTopic;

    return {
      totalQuestions: 10,
      timePerQuestion: 45,
      subtitle: 'கேட்டுக் கண்டுபிடி',
      infoText: '10 questions · no time limit in practice',
      instructions: 'Listen to the Tamil word, then tap its picture. Tap 🔊 to hear the word again.',
      voiceNote: true,
      finishTitle: 'Round Complete!',
      mascot: '👂',
      bigChoices: true,
      questionClass: 'quiz-question-xl tamil-glyph',
      choicesClass: 'tg-picture-choices',
      modeGroups: [
        {
          id: 'mode-links',
          links: [
            { label: 'All', query: '', active: cat === 'all' },
            { label: '🐘 Animals', query: 'cat=animals', active: cat === 'animals' },
            { label: '🥭 Food', query: 'cat=food', active: cat === 'food' },
            { label: '👂 Body', query: 'cat=body', active: cat === 'body' },
            { label: '🏠 Things', query: 'cat=things', active: cat === 'things' },
            { label: '🌳 Nature', query: 'cat=nature', active: cat === 'nature' },
            { label: '👪 People', query: 'cat=people', active: cat === 'people' },
          ],
        },
      ],
      generateQuestion(askedSet): QuizQuestion {
        const fresh = pool.filter((w) => !askedSet.has(w.tamil));
        const word = pick(fresh.length ? fresh : pool);
        const sameTopic = allWords.filter((w) => w.cat === word.cat && w.emoji !== word.emoji);
        const source = sameTopic.length >= 3 ? sameTopic : allWords.filter((w) => w.emoji !== word.emoji);
        const others = shuffle(source).slice(0, 3);
        const options = shuffle([word, ...others]);
        return {
          prompt: '🔊',
          promptTappable: true,
          reviewPrompt: word.tamil,
          dedupeKey: word.tamil,
          correctAnswer: word.english,
          choices: options.map((w) => w.english),
          choiceDisplay: Object.fromEntries(options.map((w) => [w.english, w.emoji])),
          choiceLabels: Object.fromEntries(options.map((w) => [w.english, w.english])),
          noChoiceListen: true,
          explanation: `${word.tamil} means ${word.english} ${word.emoji}.`,
          revealAfter: `${word.emoji} ${word.tamil}`,
          tamilAudio: word.tamil,
          tamilAnsweredAudio: word.tamil,
          speech: true,
        };
      },
    };
  },
};
