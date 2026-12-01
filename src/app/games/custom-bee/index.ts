import * as rawStudy from './bee-study.js';
import * as rawWords from './bee-words.js';
import * as rawCore from './bee-core.js';
import * as rawQuestions from './questions.js';
import type { CustomGameDefinition } from '../../game/custom-types';
import { spellingBeeGame } from './spelling-bee.game';

function unwrap<T>(mod: unknown): T {
  const m = mod as { default?: T };
  return (m && 'default' in m && m.default ? m.default : m) as T;
}

const g = globalThis as Record<string, unknown>;
g['KlgBeeStudy'] ||= unwrap(rawStudy);
g['KlgBeeWords'] ||= unwrap(rawWords);
g['KlgBeeCore'] ||= unwrap(rawCore);
g['KlgQuestions'] ||= unwrap(rawQuestions);

export const CUSTOM_BEE_GAMES: Readonly<Record<string, CustomGameDefinition>> = {
  'spelling-bee': spellingBeeGame,
};
