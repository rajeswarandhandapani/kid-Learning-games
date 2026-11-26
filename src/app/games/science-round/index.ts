import type { RoundGameDefinition } from '../../game/round-types';
import { lifeCyclesGame } from './life-cycles.game';
import { mapExplorerGame } from './map-explorer.game';
import { myBodyGame } from './my-body.game';
import { sortItGame } from './sort-it.game';
import { staySafeGame } from './stay-safe.game';
import { weatherWearGame } from './weather-wear.game';

export const SCIENCE_ROUND_GAMES: Readonly<Record<string, RoundGameDefinition>> = {
  'life-cycles': lifeCyclesGame,
  'my-body': myBodyGame,
  'sort-it': sortItGame,
  'weather-wear': weatherWearGame,
  'map-explorer': mapExplorerGame,
  'stay-safe': staySafeGame,
};
