import type { RoundGameDefinition } from '../../game/round-types';
import { tamilDaysColoursGame } from './tamil-days-colours.game';
import { tamilEnglishMatchGame } from './tamil-english-match.game';
import { tamilPictureSentencesGame } from './tamil-picture-sentences.game';
import { tamilStoryTimeGame } from './tamil-story-time.game';
import { tamilWordOrderGame } from './tamil-word-order.game';

export const TAMIL_ROUND_GAMES: Readonly<Record<string, RoundGameDefinition>> = {
  'tamil-days-colours': tamilDaysColoursGame,
  'tamil-picture-sentences': tamilPictureSentencesGame,
  'tamil-english-match': tamilEnglishMatchGame,
  'tamil-story-time': tamilStoryTimeGame,
  'tamil-word-order': tamilWordOrderGame,
};
