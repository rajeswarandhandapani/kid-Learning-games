import type { CustomGameDefinition } from '../../game/custom-types';
import { memoryMatchGame } from './memory-match.game';

export const CUSTOM_LOGIC_GAMES: Readonly<Record<string, CustomGameDefinition>> = {
  'memory-match': memoryMatchGame,
};
