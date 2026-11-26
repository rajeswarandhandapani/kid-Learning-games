import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { KlgCatalogueService, type KlgGame } from '../core/klg-catalogue.service';
import { KlgProgressService, type KlgRecordOutcome, type KlgReviewItem } from '../core/klg-progress.service';
import { KlgSoundsService } from '../core/klg-sounds.service';
import { GameLevelRowComponent, GameTopBarComponent } from './game-shell.component';
import type { RoundContext, RoundGameDefinition } from './round-types';

declare function confetti(options: Record<string, unknown>): void;

type RoundPhase = 'start' | 'play' | 'finish';

interface ReviewState {
  items: KlgReviewItem[];
  right: number;
  cleared: number;
}

const REVIEW_LIMIT = 10;

function stripReviewParam(rawQuery: string): string {
  return String(rawQuery || '')
    .replace(/^\?/, '')
    .split('&')
    .filter((part) => part && !/^review=/.test(part))
    .join('&');
}

function hashText(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 33 + text.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

/**
 * Reusable Angular host component for all 33 hand-built `KlgRound` games,
 * preserving full DOM, Review My Mistakes, XP/stars/badge, and accessibility parity
 * with assets/js/round-kit.js.
 */
@Component({
  selector: 'klg-round-engine',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameTopBarComponent, GameLevelRowComponent],
  template: `
    <klg-game-bar [game]="game()" (goHome)="goWorld.emit($event)" />

    <div class="container quiz-shell pb-5">
      <!-- Start screen -->
      <div id="start-screen" class="card quiz-card p-4 text-center" [class.d-none]="phase() !== 'start'">
        <div class="card-body">
          <div class="game-card-icon mb-2">{{ game().icon }}</div>
          <h1 class="h3 fw-bold">{{ game().name }}</h1>
          @if (config().subtitle) {
            <p class="text-muted">{{ config().subtitle }}</p>
          }

          @if (reviewIntroCount() > 0) {
            <p id="klg-review-intro" class="klg-review-intro">
              🔁 Review time! {{ reviewIntroCount() }}
              {{ reviewIntroCount() === 1 ? 'tricky question' : 'tricky questions' }} to try again. No timer, no rush.
            </p>
          } @else {
            <klg-level-row
              [game]="game()"
              [query]="query()"
              (selectQuery)="onNavigateQuery($event)"
            />

            @for (group of config().modeGroups || []; track group.id) {
              <div [id]="group.id" class="d-flex flex-wrap justify-content-center gap-2 mb-3">
                @for (link of group.links; track link.query) {
                  <a
                    class="btn btn-sm"
                    [class.btn-secondary]="link.active"
                    [class.btn-outline-secondary]="!link.active"
                    [href]="hrefForQuery(link.query)"
                    (click)="onClickModeLink($event, link.query)"
                  >{{ link.label }}</a>
                }
              </div>
            }

            <p id="quiz-info">{{ config().infoText }}</p>
            <p class="text-muted mb-1"><small>{{ config().instructions }}</small></p>
          }

          <button
            id="start-btn"
            type="button"
            class="btn btn-lg text-white fw-bold px-5 mt-2"
            style="background: var(--klg-purple);"
            (click)="startRound()"
          >{{ reviewIntroCount() > 0 ? '▶ Start review' : 'Let’s play' }}</button>
        </div>
      </div>

      <!-- Play screen (kept mounted so #stage is always available synchronously inside render()) -->
      <section id="play-screen" class="card quiz-card p-3 p-md-4" [class.d-none]="phase() !== 'play'">
        <div class="quiz-tools">
          <button type="button" id="exit-btn" (click)="exitToStart()">← Change activity</button>
          <span id="score-pill" class="quiz-score-pill">⭐ {{ score() }}</span>
        </div>
        <div class="mg-toolbar">
          <span
            id="progress-text"
            class="quiz-progress-text"
            [attr.aria-label]="'Question ' + (questionIndex() + 1) + ' of ' + totalQuestions()"
          >{{ questionIndex() + 1 }} / {{ totalQuestions() }}</span>
        </div>
        <p #taskEl id="task" class="mg-task" tabindex="-1">{{ taskText() }}</p>
        <button
          id="listen-btn"
          type="button"
          class="quiz-listen"
          [hidden]="!canListenTask()"
          (click)="speakLastTask()"
        >🔊 Listen again</button>
        <div #stageEl id="stage" class="kv-stage"></div>
        <p #feedbackEl id="feedback" [class]="'mg-feedback ' + feedbackKind()" role="status">{{ feedbackText() }}</p>
        <button
          #nextBtn
          id="next-btn"
          type="button"
          class="quiz-next"
          [hidden]="!nextVisible()"
          (click)="onNextClick()"
        >{{ nextButtonLabel() }}</button>
      </section>

      <!-- Finish screen -->
      <section #finishScreen id="finish-screen" class="card results-card p-4 text-center" [class.d-none]="phase() !== 'finish'" tabindex="-1">
        <h2 class="fw-bold">{{ reviewActive() ? 'Review complete!' : (config().finishTitle || 'Round complete!') }}</h2>
        <div id="finish-summary" class="tg-finish" role="status">
          <p class="lead fw-bold mb-2" id="results-score">{{ displayedFinalScore() }} / {{ totalQuestions() }}</p>
          @if (!reviewActive()) {
            <div id="results-stars" class="results-stars mb-2">
              @for (s of starSlots(); track $index) {
                <span class="star" [class.earned]="s">{{ s ? '⭐' : '☆' }}</span>
              }
            </div>
          }
          <p class="mb-2">{{ summaryMessage() }}</p>

          @if (reward(); as rw) {
            <div id="klg-reward" class="klg-reward">
              @if (rw.rankUp) {
                <div class="klg-rank-up">{{ rw.rank.emoji }} Level up — you're a {{ rw.rank.name }}!</div>
              }
              <div class="klg-xp-line">
                +{{ rw.xp }} XP
                <span class="klg-xp-rank"> {{ rw.rank.emoji }} {{ rw.rank.name }} • {{ rw.totalXp }} XP total</span>
              </div>
              @if (rw.newBadges.length) {
                <div class="klg-new-badges">
                  @for (b of rw.newBadges; track b.id) {
                    <span class="klg-badge-pill">🏅 {{ b.emoji }} {{ b.name }}</span>
                  }
                </div>
              }
              <div class="klg-reward-meta">
                @if (rw.dayStreak > 1) {
                  🔥 {{ rw.dayStreak }}-day streak
                }
                @if (rw.toNextRank > 0) {
                  {{ rw.dayStreak > 1 ? ' • ' : '' }}{{ rw.toNextRank }} XP to {{ rw.rank.next?.name }}
                }
              </div>
            </div>
          }
        </div>

        @if (reviewActive()) {
          <div id="klg-review-links" class="klg-review-links mt-3">
            @if (nextReviewGroup(); as nextGrp) {
              <a
                id="klg-review-next"
                class="btn btn-lg btn-primary fw-bold"
                [href]="reviewNextHref(nextGrp)"
                (click)="onOpenReviewGroup($event, nextGrp)"
              >Next: {{ gameName(nextGrp.gameId) }} →</a>
            }
            <a
              id="klg-review-home"
              class="btn btn-lg btn-outline-secondary fw-bold"
              href="#home"
              (click)="onReviewHome($event)"
            >🏠 Back to all games</a>
          </div>
        } @else {
          <div class="d-flex justify-content-center flex-wrap gap-2 mt-3">
            @if (nextAfterGame(); as nextG) {
              <a
                class="kid-next-game"
                [href]="nextHref(nextG.id)"
                [attr.data-next]="nextG.id"
                (click)="onOpenNextGame($event, nextG.id)"
              >▶ Next game: {{ nextG.name }}</a>
            }
            <button
              id="play-again"
              type="button"
              class="btn btn-lg text-white fw-bold px-4"
              style="background: var(--klg-purple);"
              (click)="startRound()"
            >Play again</button>
            <a
              [href]="'#world/' + game().subject"
              class="btn btn-lg btn-outline-secondary fw-bold px-4 kid-finish-home"
              (click)="onFinishHome($event)"
            >More games</a>
          </div>
        }
      </section>
    </div>
  `,
})
export class KlgRoundEngineComponent {
  readonly game = input.required<KlgGame>();
  readonly definition = input.required<RoundGameDefinition>();
  readonly query = input<string>('');
  readonly angularGameIds = input<ReadonlySet<string>>(new Set());

  readonly navigateQuery = output<string>();
  readonly goWorld = output<string>();
  readonly goHome = output<void>();
  readonly openGame = output<{ gameId: string; query?: string }>();

  protected readonly catalogue = inject(KlgCatalogueService);
  protected readonly progress = inject(KlgProgressService);
  protected readonly sounds = inject(KlgSoundsService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly stageEl = viewChild<ElementRef<HTMLElement>>('stageEl');
  private readonly feedbackEl = viewChild<ElementRef<HTMLElement>>('feedbackEl');
  private readonly nextBtn = viewChild<ElementRef<HTMLButtonElement>>('nextBtn');
  private readonly finishScreen = viewChild<ElementRef<HTMLElement>>('finishScreen');

  protected readonly phase = signal<RoundPhase>('start');
  protected readonly questionIndex = signal(0);
  protected readonly totalQuestions = signal(8);
  protected readonly score = signal(0);
  protected readonly streak = signal(0);
  protected readonly bestStreak = signal(0);
  protected readonly taskText = signal('');
  protected readonly lastSpokenTask = signal('');
  protected readonly feedbackText = signal('');
  protected readonly feedbackKind = signal<'' | 'good' | 'try'>('');
  protected readonly nextVisible = signal(false);
  protected readonly reviewActive = signal(false);
  protected readonly reward = signal<KlgRecordOutcome | null>(null);
  protected readonly reviewRightCount = signal(0);
  protected readonly reviewClearedCount = signal(0);

  private asked = new Set<string>();
  private currentQuestion: unknown = null;
  private mistakes = 0;
  private closed = false;
  private missId: string | null = null;
  private shownTask = '';
  private reviewState: ReviewState | null = null;

  protected readonly params = computed(() => new URLSearchParams(this.query()));
  protected readonly config = computed(() => this.definition().buildConfig(this.params()));
  protected readonly reviewQuery = computed(() => stripReviewParam(this.query()));

  protected readonly reviewIntroCount = computed(() => {
    this.progress.revision();
    const q = this.params();
    if (q.get('review') !== '1') return 0;
    return this.progress.reviewDueFor(this.game().id, this.reviewQuery(), REVIEW_LIMIT).length;
  });

  protected readonly canListenTask = computed(
    () => this.sounds.canSpeak() && Boolean(this.lastSpokenTask()),
  );

  protected readonly nextButtonLabel = computed(() => {
    if (this.questionIndex() + 1 < this.totalQuestions()) return 'Next →';
    return this.reviewActive() ? 'All done →' : 'See my stars →';
  });

  protected readonly displayedFinalScore = computed(() =>
    this.reviewActive() ? this.reviewRightCount() : this.score(),
  );

  protected readonly starSlots = computed(() => {
    const total = this.totalQuestions() || 1;
    const pct = this.score() / total;
    const count = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.5 ? 1 : 0;
    return [count >= 1, count >= 2, count >= 3];
  });

  protected readonly summaryMessage = computed(() => {
    if (this.reviewActive()) {
      const right = this.reviewRightCount();
      const cleared = this.reviewClearedCount();
      if (cleared) return `You mastered ${cleared} tricky ${cleared === 1 ? 'question' : 'questions'}!`;
      if (right) return 'Nice work! Tricky questions come back once more to make sure they stick.';
      return 'Good try! Tricky questions come back tomorrow.';
    }
    const total = this.totalQuestions() || 1;
    const pct = this.score() / total;
    if (pct >= 0.9) return 'Super! You got almost every one.';
    if (pct >= 0.7) return 'Nice work! Every try helps it stick.';
    return 'Good try! Play again whenever you like.';
  });

  protected readonly nextAfterGame = computed(() => {
    this.progress.revision();
    return this.catalogue.nextAfter(this.game().id, this.progress.summary().games);
  });

  protected readonly nextReviewGroup = computed(() => {
    this.progress.revision();
    return this.progress.reviewSummary().groups[0] || null;
  });

  constructor() {
    effect(() => {
      this.game().id;
      this.query();
      untracked(() => this.resetToStart());
    });

    this.destroyRef.onDestroy(() => {
      this.stopAudio();
    });
  }

  private get tamilAudio(): { stop(): void } | undefined {
    return (window as unknown as { KlgTamilAudio?: { stop(): void } }).KlgTamilAudio;
  }

  private stopAudio(): void {
    this.sounds.cancelSpeech();
    this.tamilAudio?.stop();
  }

  private resetToStart(): void {
    this.stopAudio();
    this.phase.set('start');
    this.score.set(0);
    this.streak.set(0);
    this.bestStreak.set(0);
    this.questionIndex.set(0);
    this.feedbackText.set('');
    this.feedbackKind.set('');
    this.nextVisible.set(false);
    this.reward.set(null);
    this.reviewActive.set(false);
    this.reviewState = null;
    this.stageEl()?.nativeElement.replaceChildren();
  }

  protected hrefForQuery(nextQuery: string): string {
    return `#play/${this.game().id}${nextQuery ? '?' + nextQuery : ''}`;
  }

  protected onNavigateQuery(nextQuery: string): void {
    this.navigateQuery.emit(nextQuery);
  }

  protected onClickModeLink(event: Event, nextQuery: string): void {
    event.preventDefault();
    this.sounds.click();
    this.navigateQuery.emit(nextQuery);
  }

  protected speakLastTask(): void {
    const text = this.lastSpokenTask();
    if (text) this.sounds.speak(text);
  }

  protected startRound(): void {
    this.stopAudio();
    this.sounds.click();
    const cfg = this.config();
    const g = this.game();
    const isReviewReq = this.params().get('review') === '1';
    const due = isReviewReq ? this.progress.reviewDueFor(g.id, this.reviewQuery(), REVIEW_LIMIT) : [];

    this.questionIndex.set(0);
    this.score.set(0);
    this.streak.set(0);
    this.bestStreak.set(0);
    this.asked.clear();
    this.reward.set(null);
    this.reviewRightCount.set(0);
    this.reviewClearedCount.set(0);

    if (isReviewReq && due.length > 0) {
      this.reviewState = { items: due, right: 0, cleared: 0 };
      this.reviewActive.set(true);
      this.totalQuestions.set(due.length);
    } else if (isReviewReq && due.length === 0) {
      this.reviewState = { items: [], right: 0, cleared: 0 };
      this.reviewActive.set(true);
      this.totalQuestions.set(0);
      this.finishRound();
      return;
    } else {
      this.reviewState = null;
      this.reviewActive.set(false);
      this.totalQuestions.set(cfg.total || 8);
    }

    this.phase.set('play');
    this.showQuestion();
  }

  protected exitToStart(): void {
    this.stopAudio();
    this.stageEl()?.nativeElement.replaceChildren();
    this.phase.set('start');
  }

  private saveMiss(): void {
    if (this.reviewState || this.missId) return;
    try {
      const snapshot = JSON.parse(JSON.stringify(this.currentQuestion));
      this.missId = this.progress.recordMiss({
        gameId: this.game().id,
        query: this.reviewQuery(),
        key: hashText(JSON.stringify(snapshot)),
        snapshot: { q: snapshot },
        prompt: this.shownTask,
      });
    } catch {
      /* unserializable question simply is not saved */
    }
  }

  private settle(correct: boolean, message?: string): void {
    if (this.reviewState) {
      const item = this.reviewState.items[this.questionIndex()];
      if (!item) return;
      const outcome = this.progress.recordReviewAnswer(item.id, correct);
      if (correct) {
        this.reviewState.right += 1;
        this.reviewRightCount.set(this.reviewState.right);
      }
      if (outcome === 'cleared') {
        this.reviewState.cleared += 1;
        this.reviewClearedCount.set(this.reviewState.cleared);
      }
    } else if (this.missId && message) {
      this.progress.recordReviewNote(this.missId, message);
    }
  }

  private showNext(): void {
    this.nextVisible.set(true);
    setTimeout(() => {
      this.nextBtn()?.nativeElement.focus({ preventScroll: true });
      this.feedbackEl()?.nativeElement.scrollIntoView({ block: 'nearest' });
    }, 0);
  }

  private showQuestion(): void {
    this.closed = false;
    this.mistakes = 0;
    this.missId = null;
    this.shownTask = '';
    this.nextVisible.set(false);
    this.feedbackText.set('');
    this.feedbackKind.set('');
    this.taskText.set('');
    this.lastSpokenTask.set('');

    const stage = this.stageEl()?.nativeElement;
    if (!stage) return;
    stage.replaceChildren();
    stage.className = 'kv-stage';

    const idx = this.questionIndex();
    const total = this.totalQuestions();
    const cfg = this.config();

    if (this.reviewState) {
      const snap = this.reviewState.items[idx]?.snapshot as { q?: unknown } | undefined;
      this.currentQuestion = snap && 'q' in snap ? snap.q : snap;
    } else {
      this.currentQuestion = cfg.make(idx, this.asked);
    }

    const ctx: RoundContext = {
      stage,
      total,
      index: idx,
      reviewing: !!this.reviewState,
      say: (text: string) => this.sounds.speak(text),
      firstTry: () => this.mistakes === 0,
      task: (text: string, spoken?: string) => {
        this.taskText.set(text);
        this.shownTask = text;
        const toSpeak = spoken === undefined ? text : spoken;
        this.lastSpokenTask.set(toSpeak);
        if (cfg.speak !== false && toSpeak) {
          this.sounds.speak(toSpeak);
        }
      },
      right: (msg?: string) => {
        if (this.closed) return;
        this.closed = true;
        const firstTry = this.mistakes === 0;
        if (firstTry) {
          this.score.update((s) => s + 1);
          const nextStreak = this.streak() + 1;
          this.streak.set(nextStreak);
          this.bestStreak.update((b) => Math.max(b, nextStreak));
        } else {
          this.streak.set(0);
        }
        this.settle(firstTry, msg);
        this.feedbackText.set((firstTry ? 'Yes! ' : 'You got it! ') + (msg || ''));
        this.feedbackKind.set('good');
        this.sounds.correct(this.streak());
        this.spawnSparkle();
        this.showNext();
      },
      hint: (msg: string, kind: 'good' | 'try' = 'try') => {
        if (this.closed) return;
        this.feedbackText.set(msg);
        this.feedbackKind.set(kind);
        if (msg) {
          setTimeout(() => this.feedbackEl()?.nativeElement.scrollIntoView({ block: 'nearest' }), 0);
        }
      },
      wrong: (msg?: string) => {
        if (this.closed) return;
        this.mistakes += 1;
        this.saveMiss();
        this.sounds.wrong();
        this.feedbackText.set(msg || 'Not quite. Look again and have another go.');
        this.feedbackKind.set('try');
        setTimeout(() => this.feedbackEl()?.nativeElement.scrollIntoView({ block: 'nearest' }), 0);
      },
      reveal: (msg?: string) => {
        if (this.closed) return;
        this.closed = true;
        this.mistakes += 1;
        this.streak.set(0);
        this.saveMiss();
        this.settle(false, msg);
        this.feedbackText.set(msg || '');
        this.feedbackKind.set('try');
        this.showNext();
      },
    };

    cfg.render(this.currentQuestion, ctx);
    if (typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo(0, 0);
    }
  }

  private spawnSparkle(): void {
    const btn = this.nextBtn()?.nativeElement;
    if (!btn || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = btn.getBoundingClientRect();
    const span = document.createElement('span');
    span.className = 'klg-float-emoji';
    span.textContent = '✨';
    span.style.left = `${(rect.left || innerWidth / 2) + (rect.width || 40) / 2 - 12}px`;
    span.style.top = `${Math.max(20, (rect.top || innerHeight / 2) - 10)}px`;
    document.body.appendChild(span);
    setTimeout(() => span.remove(), 900);
  }

  protected onNextClick(): void {
    this.stopAudio();
    if (this.questionIndex() + 1 >= this.totalQuestions()) {
      this.finishRound();
      return;
    }
    this.questionIndex.update((i) => i + 1);
    this.showQuestion();
  }

  private finishRound(): void {
    this.stopAudio();
    this.stageEl()?.nativeElement.replaceChildren();
    this.phase.set('finish');
    setTimeout(() => this.finishScreen()?.nativeElement.focus({ preventScroll: true }), 0);

    if (this.reviewState) {
      if (this.reviewState.right > 0) this.sounds.fanfare();
      this.reward.set(this.progress.finishReview({ right: this.reviewState.right, cleared: this.reviewState.cleared }));
      return;
    }

    const total = this.totalQuestions();
    const score = this.score();
    const pct = total > 0 ? score / total : 0;
    if (pct >= 0.7) {
      this.sounds.fanfare();
      this.launchConfetti();
    }

    const outcome = this.progress.record({
      gameId: this.game().id,
      score,
      total,
      bestStreak: this.bestStreak(),
      mode: this.reviewQuery() || 'default',
    });
    this.reward.set(outcome);
    if (outcome?.rankUp) {
      this.sounds.newRecord();
      this.launchConfetti();
    }
  }

  private launchConfetti(): void {
    if (typeof confetti !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
  }

  protected gameName(id: string): string {
    return this.catalogue.byId(id)?.name || 'another game';
  }

  protected nextHref(id: string): string {
    return this.angularGameIds().has(id) ? `#play/${id}` : `games/${id}/index.html`;
  }

  protected reviewNextHref(group: { gameId: string; query: string }): string {
    const q = group.query ? `${group.query}&review=1` : 'review=1';
    return this.angularGameIds().has(group.gameId)
      ? `#play/${group.gameId}?${q}`
      : `games/${group.gameId}/index.html?${q}`;
  }

  protected onOpenNextGame(event: Event, id: string): void {
    if (!this.angularGameIds().has(id)) return;
    event.preventDefault();
    this.sounds.click();
    this.openGame.emit({ gameId: id });
  }

  protected onOpenReviewGroup(event: Event, group: { gameId: string; query: string }): void {
    if (!this.angularGameIds().has(group.gameId)) return;
    event.preventDefault();
    this.sounds.click();
    const q = group.query ? `${group.query}&review=1` : 'review=1';
    this.openGame.emit({ gameId: group.gameId, query: q });
  }

  protected onFinishHome(event: Event): void {
    event.preventDefault();
    this.sounds.click();
    this.goWorld.emit(this.game().subject);
  }

  protected onReviewHome(event: Event): void {
    event.preventDefault();
    this.sounds.click();
    this.goHome.emit();
  }
}
