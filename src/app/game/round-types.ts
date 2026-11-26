import type { QuizModeGroup } from './quiz-types';

/** Context object passed into each KlgRound question's `render(q, ctx)` callback. */
export interface RoundContext {
  readonly stage: HTMLElement;
  total: number;
  index: number;
  readonly reviewing: boolean;
  say(text: string): void;
  firstTry(): boolean;
  task(text: string, spoken?: string): void;
  right(msg?: string): void;
  hint(msg: string, kind?: 'good' | 'try'): void;
  wrong(msg?: string): void;
  reveal(msg?: string): void;
}

/** Configuration produced by a ported KlgRound game for a given URLSearchParams. */
export interface RoundGameConfig {
  total: number;
  speak?: boolean;
  subtitle?: string;
  infoText: string;
  instructions: string;
  finishTitle?: string;
  modeGroups?: QuizModeGroup[];
  make: (index: number, asked: Set<string>) => unknown;
  render: (question: any, ctx: RoundContext) => void;
}

/** Game registry entry handled by `KlgRoundEngineComponent`. */
export interface RoundGameDefinition {
  readonly kind: 'round';
  readonly id: string;
  buildConfig: (params: URLSearchParams) => RoundGameConfig;
}
