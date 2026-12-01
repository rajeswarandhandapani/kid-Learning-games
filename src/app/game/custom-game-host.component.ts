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
  untracked,
  viewChild,
} from '@angular/core';
import { KlgCatalogueService, type KlgGame } from '../core/klg-catalogue.service';
import { KlgProgressService, type KlgRecordOutcome } from '../core/klg-progress.service';
import { KlgSoundsService } from '../core/klg-sounds.service';
import type { CustomFinishOptions, CustomGameContext, CustomGameDefinition } from './custom-types';
import { GameTopBarComponent } from './game-shell.component';

declare function confetti(options: Record<string, unknown>): void;

function starText(score: number, total: number): string {
  const pct = total ? score / total : 0;
  const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.5 ? 1 : 0;
  return '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
}

/**
 * Shared Angular container for all 12 custom/bespoke games (`CustomGameDefinition`),
 * providing scoped mount/unmount lifecycles, timer/listener cleanup, progress recording,
 * confetti/sound cheer, level selector row, and SPA navigation.
 */
@Component({
  selector: 'klg-custom-game',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameTopBarComponent],
  template: `
    <klg-game-bar [game]="game()" (goHome)="goWorld.emit($event)" />
    <div #hostEl [class]="containerClass()"></div>
  `,
})
export class CustomGameHostComponent {
  readonly game = input.required<KlgGame>();
  readonly definition = input.required<CustomGameDefinition>();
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

  private readonly hostEl = viewChild<ElementRef<HTMLElement>>('hostEl');
  private cleanups: Array<() => void> = [];
  private activeBodyClass = '';

  protected readonly containerClass = computed(() => {
    const def = this.definition();
    const shell = def.shellClass || 'quiz-shell';
    const wide = def.wide ? ' tg-wide' : '';
    return `container ${shell}${wide} pb-5`;
  });

  constructor() {
    effect(() => {
      const def = this.definition();
      const g = this.game();
      const q = this.query();
      const host = this.hostEl()?.nativeElement;
      if (!host) return;
      untracked(() => this.mountGame(host, def, g, q));
    });

    this.destroyRef.onDestroy(() => {
      this.teardown();
    });
  }

  private teardown(): void {
    const fns = this.cleanups.splice(0, this.cleanups.length);
    for (const fn of fns) {
      try {
        fn();
      } catch {
        /* ignore cleanup errors */
      }
    }
    this.sounds.cancelSpeech();
    (window as unknown as { KlgTamilAudio?: { stop(): void } }).KlgTamilAudio?.stop();
    if (this.activeBodyClass && typeof document !== 'undefined') {
      document.body.classList.remove(this.activeBodyClass);
      this.activeBodyClass = '';
    }
    this.hostEl()?.nativeElement.replaceChildren();
  }

  private mountGame(host: HTMLElement, def: CustomGameDefinition, g: KlgGame, rawQuery: string): void {
    this.teardown();
    if (def.bodyClass && typeof document !== 'undefined') {
      document.body.classList.add(def.bodyClass);
      this.activeBodyClass = def.bodyClass;
    }

    const params = new URLSearchParams(rawQuery);
    const angularIds = this.angularGameIds();

    const ctx: CustomGameContext = {
      root: host,
      game: g,
      params,
      angularGameIds: angularIds,
      catalogue: this.catalogue,
      progress: this.progress,
      sounds: this.sounds,
      navigateQuery: (nextQ: string) => this.navigateQuery.emit(nextQ),
      goWorld: (subject?: string) => this.goWorld.emit(subject ?? g.subject),
      goHome: () => this.goHome.emit(),
      openGame: (gameId: string, q?: string) => this.openGame.emit({ gameId, query: q }),
      cheer: (anchor?: HTMLElement | null) => {
        this.sounds.correct();
        if (anchor && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const rect = anchor.getBoundingClientRect();
          const span = document.createElement('span');
          span.className = 'klg-float-emoji';
          span.textContent = '✨';
          span.style.left = `${(rect.left || innerWidth / 2) + (rect.width || 40) / 2 - 12}px`;
          span.style.top = `${Math.max(20, (rect.top || innerHeight / 2) - 10)}px`;
          document.body.appendChild(span);
          setTimeout(() => span.remove(), 900);
        }
      },
      oops: () => this.sounds.wrong(),
      finish: (opts: CustomFinishOptions): KlgRecordOutcome | null => {
        const { score, total, bestStreak = 0, el, mode, beeChampion, message } = opts;
        const pct = total ? score / total : 0;
        if (pct >= 0.7) {
          this.sounds.fanfare();
          if (typeof confetti === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
          }
        }
        const outcome = this.progress.record({
          gameId: g.id,
          score,
          total,
          elapsedMs: 0,
          bestStreak,
          mode: mode || rawQuery || 'default',
          ...(beeChampion ? { beeChampion: true } : {}),
        });
        if (outcome?.rankUp) this.sounds.newRecord();

        el.replaceChildren();
        const lead = document.createElement('p');
        lead.className = 'lead fw-bold mb-1 tg-finish-score';
        lead.textContent = `${score} / ${total}`;
        const stars = document.createElement('div');
        stars.className = 'results-stars mb-2';
        stars.textContent = starText(score, total);
        const msg = document.createElement('p');
        msg.className = 'mb-2 tg-finish-note';
        msg.textContent =
          message ||
          (pct >= 0.9
            ? 'Super! You got almost every one.'
            : pct >= 0.7
              ? 'Nice work! Every try helps it stick.'
              : 'Good try! Play again whenever you like.');
        el.append(lead, stars, msg);

        if (outcome) {
          const rw = document.createElement('div');
          rw.id = 'klg-reward';
          rw.className = 'klg-reward';
          if (outcome.rankUp) {
            const ru = document.createElement('div');
            ru.className = 'klg-rank-up';
            ru.textContent = `${outcome.rank.emoji} Level up — you're a ${outcome.rank.name}!`;
            rw.appendChild(ru);
          }
          const xp = document.createElement('div');
          xp.className = 'klg-xp-line';
          xp.innerHTML = `+${outcome.xp} XP <span class="klg-xp-rank">${outcome.rank.emoji} ${outcome.rank.name} • ${outcome.totalXp} XP total</span>`;
          rw.appendChild(xp);
          if (outcome.newBadges.length) {
            const bw = document.createElement('div');
            bw.className = 'klg-new-badges';
            for (const b of outcome.newBadges) {
              const pill = document.createElement('span');
              pill.className = 'klg-badge-pill';
              pill.textContent = `🏅 ${b.emoji} ${b.name}`;
              bw.appendChild(pill);
            }
            rw.appendChild(bw);
          }
          el.appendChild(rw);
        }

        const nextG = this.catalogue.nextAfter(g.id, this.progress.summary().games);
        if (nextG) {
          const nextLink = document.createElement('a');
          nextLink.className = 'kid-next-game mt-2';
          nextLink.href = `#play/${nextG.id}`;
          nextLink.dataset['next'] = nextG.id;
          nextLink.textContent = `▶ Next game: ${nextG.name}`;
          nextLink.addEventListener('click', (e) => {
            e.preventDefault();
            this.sounds.click();
            this.openGame.emit({ gameId: nextG.id });
          });
          el.appendChild(nextLink);
        }

        return outcome;
      },
      renderLevelRow: () => {
        if (g.levels.length < 2) return null;
        const defs = this.catalogue.levelsMap();
        const keys = new Set<string>();
        for (const lvl of g.levels) {
          for (const [k] of new URLSearchParams(lvl.query).entries()) keys.add(k);
        }
        const keyList = [...keys];
        const activeLevel =
          g.levels.find((lvl) => {
            const wanted = [...new URLSearchParams(lvl.query).entries()];
            return (
              wanted.every(([k, v]) => params.get(k) === v) &&
              keyList.every((k) => wanted.some(([wk]) => wk === k) || !params.has(k))
            );
          }) ||
          g.levels.find((lvl) => lvl.band === g.level) ||
          null;

        const nav = document.createElement('nav');
        nav.className = 'kid-levels';
        nav.setAttribute('aria-label', 'Choose a level');
        const label = document.createElement('span');
        label.className = 'kid-levels-label';
        label.textContent = 'Age';
        nav.appendChild(label);

        for (const lvl of g.levels) {
          const info = defs[lvl.band] || { ages: '', emoji: '', short: String(lvl.band) };
          const nextP = new URLSearchParams(rawQuery);
          nextP.delete('review');
          keyList.forEach((k) => nextP.delete(k));
          for (const [k, v] of new URLSearchParams(lvl.query).entries()) nextP.set(k, v);
          const nextQ = nextP.toString();

          const a = document.createElement('a');
          a.className = 'kid-level';
          a.href = `#play/${g.id}${nextQ ? '?' + nextQ : ''}`;
          a.dataset['band'] = String(lvl.band);
          a.setAttribute('aria-label', info.ages);
          if (lvl === activeLevel) a.setAttribute('aria-current', 'true');
          a.innerHTML = `<span class="kid-level-pic"></span><b></b>`;
          a.querySelector('.kid-level-pic')!.textContent = info.emoji;
          a.querySelector('b')!.textContent = info.short;
          a.addEventListener('click', (e) => {
            e.preventDefault();
            this.sounds.click();
            this.progress.saveLevel(g.id, lvl.band, lvl.query);
            this.navigateQuery.emit(nextQ);
          });
          nav.appendChild(a);
        }
        return nav;
      },
      onCleanup: (fn: () => void) => {
        this.cleanups.push(fn);
      },
    };

    const ret = def.mount(ctx);
    if (typeof ret === 'function') this.cleanups.push(ret);
  }
}
