import type { KlgCatalogueService, KlgGame } from '../core/klg-catalogue.service';
import type { KlgProgressService, KlgRecordOutcome } from '../core/klg-progress.service';
import type { KlgSoundsService } from '../core/klg-sounds.service';
import type { QuizGameDefinition } from './quiz-types';

export interface CustomFinishOptions {
  score: number;
  total: number;
  bestStreak?: number;
  el: HTMLElement;
  mode?: string;
  beeChampion?: boolean;
  message?: string;
}

export interface CustomGameContext {
  readonly root: HTMLElement;
  readonly game: KlgGame;
  readonly params: URLSearchParams;
  readonly angularGameIds: ReadonlySet<string>;
  readonly catalogue: KlgCatalogueService;
  readonly progress: KlgProgressService;
  readonly sounds: KlgSoundsService;
  navigateQuery(query: string): void;
  goWorld(subject?: string): void;
  goHome(): void;
  openGame(gameId: string, query?: string): void;
  cheer(anchor?: HTMLElement | null): void;
  oops(): void;
  finish(opts: CustomFinishOptions): KlgRecordOutcome | null;
  renderLevelRow(): HTMLElement | null;
  onCleanup(fn: () => void): void;
}

export interface CustomGameDefinition {
  readonly kind: 'custom';
  readonly id: string;
  readonly bodyClass?: string;
  readonly wide?: boolean;
  readonly shellClass?: string;
  readonly quizFallback?: QuizGameDefinition;
  mount(ctx: CustomGameContext): void | (() => void);
}
