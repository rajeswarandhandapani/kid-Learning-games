import type { RoundGameDefinition } from '../../game/round-types';
import { blockBuilderGame } from './block-builder.game';
import { clockSetterGame } from './clock-setter.game';
import { coinShopGame } from './coin-shop.game';
import { fractionPizzaGame } from './fraction-pizza.game';
import { measureLabGame } from './measure-lab.game';
import { numberBondsGame } from './number-bonds.game';
import { pictureGraphsGame } from './picture-graphs.game';
import { shapeDetectivesGame } from './shape-detectives.game';

export const MATH_ROUND_GAMES: Readonly<Record<string, RoundGameDefinition>> = {
  'clock-setter': clockSetterGame,
  'block-builder': blockBuilderGame,
  'coin-shop': coinShopGame,
  'fraction-pizza': fractionPizzaGame,
  'number-bonds': numberBondsGame,
  'shape-detectives': shapeDetectivesGame,
  'measure-lab': measureLabGame,
  'picture-graphs': pictureGraphsGame,
};
