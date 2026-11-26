import type { RoundGameDefinition } from '../../game/round-types';
import { oddOneOutGame } from './odd-one-out.game';
import { pictureSquaresGame } from './picture-squares.game';
import { pieceTogetherGame } from './piece-together.game';
import { pipeGardenGame } from './pipe-garden.game';
import { robotPathGame } from './robot-path.game';
import { whoAmIGame } from './who-am-i.game';
import { whoLivesWhereGame } from './who-lives-where.game';

export const LOGIC_ROUND_GAMES: Readonly<Record<string, RoundGameDefinition>> = {
  'odd-one-out': oddOneOutGame,
  'who-am-i': whoAmIGame,
  'robot-path': robotPathGame,
  'piece-together': pieceTogetherGame,
  'picture-squares': pictureSquaresGame,
  'pipe-garden': pipeGardenGame,
  'who-lives-where': whoLivesWhereGame,
};
