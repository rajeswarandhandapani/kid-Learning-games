import type { CustomGameDefinition } from '../../game/custom-types';
import { arrayGardenGame } from './array-garden.game';
import { multiplesHuntGame } from './multiples-hunt.game';
import { shareFairlyGame } from './share-fairly.game';

export const CUSTOM_MATH_GAMES: Readonly<Record<string, CustomGameDefinition>> = {
  'share-fairly': shareFairlyGame,
  'array-garden': arrayGardenGame,
  'multiples-hunt': multiplesHuntGame,
};
