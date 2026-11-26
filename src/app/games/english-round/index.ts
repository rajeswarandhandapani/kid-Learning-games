import type { RoundGameDefinition } from '../../game/round-types';
import { punctuationPalsGame } from './punctuation-pals.game';
import { sentenceBuilderGame } from './sentence-builder.game';
import { sightWordPopGame } from './sight-word-pop.game';
import { soundItOutGame } from './sound-it-out.game';
import { storyOrderGame } from './story-order.game';
import { wordDetectiveGame } from './word-detective.game';
import { wordFamiliesGame } from './word-families.game';

export const ENGLISH_ROUND_GAMES: Readonly<Record<string, RoundGameDefinition>> = {
  'sound-it-out': soundItOutGame,
  'word-families': wordFamiliesGame,
  'sight-word-pop': sightWordPopGame,
  'sentence-builder': sentenceBuilderGame,
  'story-order': storyOrderGame,
  'word-detective': wordDetectiveGame,
  'punctuation-pals': punctuationPalsGame,
};
