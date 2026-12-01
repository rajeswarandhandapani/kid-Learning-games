import type { CustomGameDefinition } from '../../game/custom-types';
import { tamilLetterChartGame } from './tamil-letter-chart.game';
import { tamilLetterPopGame } from './tamil-letter-pop.game';
import { tamilMemoryGame } from './tamil-memory.game';
import { tamilTracingGame } from './tamil-tracing.game';
import { tamilMissingLettersGame, tamilSentenceWordsGame } from './tamil-typing';
import { tamilWordPuzzleGame } from './tamil-word-puzzle.game';

export const CUSTOM_TAMIL_GAMES: Readonly<Record<string, CustomGameDefinition>> = {
  'tamil-letter-chart': tamilLetterChartGame,
  'tamil-letter-pop': tamilLetterPopGame,
  'tamil-tracing': tamilTracingGame,
  'tamil-memory': tamilMemoryGame,
  'tamil-word-puzzle': tamilWordPuzzleGame,
  'tamil-sentence-words': tamilSentenceWordsGame,
  'tamil-missing-letters': tamilMissingLettersGame,
};
