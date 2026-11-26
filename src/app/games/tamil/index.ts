import type { QuizGameDefinition } from '../../game/quiz-types';
import { tamilAlphabetsGame } from './tamil-alphabets.game';
import { tamilFirstLetterGame } from './tamil-first-letter.game';
import { tamilLetterOrderGame } from './tamil-letter-order.game';
import { tamilListenFindGame } from './tamil-listen-find.game';
import { tamilNumbersGame } from './tamil-numbers.game';
import { tamilShortLongGame } from './tamil-short-long.game';
import { tamilSoundBlendGame } from './tamil-sound-blend.game';
import { tamilWordBuilderGame } from './tamil-word-builder.game';
import { tamilWordsGame } from './tamil-words.game';

/** All 9 Tamil QuizEngine games lazily loaded as one subject chunk. */
export const TAMIL_QUIZ_GAMES: Readonly<Record<string, QuizGameDefinition>> = {
  [tamilAlphabetsGame.id]: tamilAlphabetsGame,
  [tamilListenFindGame.id]: tamilListenFindGame,
  [tamilNumbersGame.id]: tamilNumbersGame,
  [tamilWordsGame.id]: tamilWordsGame,
  [tamilShortLongGame.id]: tamilShortLongGame,
  [tamilSoundBlendGame.id]: tamilSoundBlendGame,
  [tamilFirstLetterGame.id]: tamilFirstLetterGame,
  [tamilLetterOrderGame.id]: tamilLetterOrderGame,
  [tamilWordBuilderGame.id]: tamilWordBuilderGame,
};
