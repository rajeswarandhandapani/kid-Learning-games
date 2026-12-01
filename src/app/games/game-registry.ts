import type { CustomGameDefinition } from '../game/custom-types';
import type { QuizGameDefinition } from '../game/quiz-types';
import type { RoundGameDefinition } from '../game/round-types';

export type AngularGameDefinition =
  | (QuizGameDefinition & { kind?: 'quiz' })
  | RoundGameDefinition
  | CustomGameDefinition;

type GameChunkKey =
  | 'math'
  | 'english'
  | 'logic'
  | 'science'
  | 'tamil'
  | 'math-round'
  | 'english-round'
  | 'logic-round'
  | 'science-round'
  | 'tamil-round'
  | 'custom-math'
  | 'custom-logic'
  | 'custom-tamil'
  | 'custom-bee';

/**
 * Synchronous lookup table mapping all 84 migrated game IDs
 * (39 QuizEngine + 33 KlgRound + 12 Custom across Math, English, Logic, Science & World, and Tamil)
 * to their lazy subject chunk.
 */
const GAME_CHUNK: Readonly<Record<string, GameChunkKey>> = {
  // Math Quiz (17)
  'number-sounds': 'math',
  counting: 'math',
  'shapes-colors': 'math',
  'comparing-numbers': 'math',
  calendar: 'math',
  'addition-subtraction': 'math',
  'multiply-pictures': 'math',
  'divide-pictures': 'math',
  'fact-families': 'math',
  multiplication: 'math',
  division: 'math',
  fractions: 'math',
  time: 'math',
  money: 'math',
  measurement: 'math',
  'market-day': 'math',
  'rounding-place-value': 'math',
  // Math Round (8)
  'clock-setter': 'math-round',
  'block-builder': 'math-round',
  'coin-shop': 'math-round',
  'fraction-pizza': 'math-round',
  'number-bonds': 'math-round',
  'shape-detectives': 'math-round',
  'measure-lab': 'math-round',
  'picture-graphs': 'math-round',
  // English Quiz (5)
  'picture-words': 'english',
  'english-alphabets': 'english',
  'rhyming-words': 'english',
  'reading-stories': 'english',
  opposites: 'english',
  // English Round (7)
  'sound-it-out': 'english-round',
  'word-families': 'english-round',
  'sight-word-pop': 'english-round',
  'sentence-builder': 'english-round',
  'story-order': 'english-round',
  'word-detective': 'english-round',
  'punctuation-pals': 'english-round',
  // Logic Quiz (1)
  patterns: 'logic',
  // Logic Round (7)
  'odd-one-out': 'logic-round',
  'who-am-i': 'logic-round',
  'robot-path': 'logic-round',
  'piece-together': 'logic-round',
  'picture-squares': 'logic-round',
  'pipe-garden': 'logic-round',
  'who-lives-where': 'logic-round',
  // Science & World Quiz (7)
  'feelings-faces': 'science',
  'everyday-tools': 'science',
  'baby-animals': 'science',
  'animal-habitats': 'science',
  'solar-system': 'science',
  'science-quiz': 'science',
  'world-capitals': 'science',
  // Science & World Round (6)
  'life-cycles': 'science-round',
  'my-body': 'science-round',
  'sort-it': 'science-round',
  'weather-wear': 'science-round',
  'map-explorer': 'science-round',
  'stay-safe': 'science-round',
  // Tamil Quiz (9)
  'tamil-alphabets': 'tamil',
  'tamil-listen-find': 'tamil',
  'tamil-numbers': 'tamil',
  'tamil-words': 'tamil',
  'tamil-short-long': 'tamil',
  'tamil-sound-blend': 'tamil',
  'tamil-first-letter': 'tamil',
  'tamil-letter-order': 'tamil',
  'tamil-word-builder': 'tamil',
  // Tamil Round (5)
  'tamil-days-colours': 'tamil-round',
  'tamil-english-match': 'tamil-round',
  'tamil-picture-sentences': 'tamil-round',
  'tamil-story-time': 'tamil-round',
  'tamil-word-order': 'tamil-round',
  // Custom Math (3)
  'share-fairly': 'custom-math',
  'array-garden': 'custom-math',
  'multiples-hunt': 'custom-math',
  // Custom Logic (1)
  'memory-match': 'custom-logic',
  // Custom Tamil (7)
  'tamil-letter-chart': 'custom-tamil',
  'tamil-letter-pop': 'custom-tamil',
  'tamil-tracing': 'custom-tamil',
  'tamil-memory': 'custom-tamil',
  'tamil-word-puzzle': 'custom-tamil',
  'tamil-sentence-words': 'custom-tamil',
  'tamil-missing-letters': 'custom-tamil',
  // Custom English / Spelling Bee (1)
  'spelling-bee': 'custom-bee',
};

export const ANGULAR_GAME_IDS: ReadonlySet<string> = new Set(Object.keys(GAME_CHUNK));

const loadedChunks: Partial<Record<GameChunkKey, Promise<Readonly<Record<string, AngularGameDefinition>>>>> = {};

function loadChunk(chunkKey: GameChunkKey): Promise<Readonly<Record<string, AngularGameDefinition>>> {
  if (!loadedChunks[chunkKey]) {
    if (chunkKey === 'math') {
      loadedChunks[chunkKey] = import('./math').then((m) => m.MATH_QUIZ_GAMES);
    } else if (chunkKey === 'math-round') {
      loadedChunks[chunkKey] = import('./math-round').then((m) => m.MATH_ROUND_GAMES);
    } else if (chunkKey === 'english') {
      loadedChunks[chunkKey] = import('./english').then((m) => m.ENGLISH_QUIZ_GAMES);
    } else if (chunkKey === 'english-round') {
      loadedChunks[chunkKey] = import('./english-round').then((m) => m.ENGLISH_ROUND_GAMES);
    } else if (chunkKey === 'logic') {
      loadedChunks[chunkKey] = import('./logic').then((m) => m.LOGIC_QUIZ_GAMES);
    } else if (chunkKey === 'logic-round') {
      loadedChunks[chunkKey] = import('./logic-round').then((m) => m.LOGIC_ROUND_GAMES);
    } else if (chunkKey === 'science') {
      loadedChunks[chunkKey] = import('./science').then((m) => m.SCIENCE_QUIZ_GAMES);
    } else if (chunkKey === 'science-round') {
      loadedChunks[chunkKey] = import('./science-round').then((m) => m.SCIENCE_ROUND_GAMES);
    } else if (chunkKey === 'tamil') {
      loadedChunks[chunkKey] = import('./tamil').then((m) => m.TAMIL_QUIZ_GAMES);
    } else if (chunkKey === 'tamil-round') {
      loadedChunks[chunkKey] = import('./tamil-round').then((m) => m.TAMIL_ROUND_GAMES);
    } else if (chunkKey === 'custom-math') {
      loadedChunks[chunkKey] = import('./custom-math').then((m) => m.CUSTOM_MATH_GAMES);
    } else if (chunkKey === 'custom-logic') {
      loadedChunks[chunkKey] = import('./custom-logic').then((m) => m.CUSTOM_LOGIC_GAMES);
    } else if (chunkKey === 'custom-tamil') {
      loadedChunks[chunkKey] = import('./custom-tamil').then((m) => m.CUSTOM_TAMIL_GAMES);
    } else {
      loadedChunks[chunkKey] = import('./custom-bee').then((m) => m.CUSTOM_BEE_GAMES);
    }
  }
  return loadedChunks[chunkKey]!;
}

export function isAngularGame(id: string | null | undefined): id is string {
  return !!id && Object.prototype.hasOwnProperty.call(GAME_CHUNK, id);
}

/** Lazy-loads the subject chunk for `id` (cached after first load) and returns its Angular game definition. */
export async function loadAngularGame(id: string | null | undefined): Promise<AngularGameDefinition | null> {
  if (!isAngularGame(id)) return null;
  const chunk = await loadChunk(GAME_CHUNK[id]);
  return chunk[id] || null;
}
