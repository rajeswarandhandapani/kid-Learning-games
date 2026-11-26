import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, levelParam } from '../round-helpers';

const ITEMS = [
  ['🍎', 'apple'],
  ['🍪', 'cookie'],
  ['🎈', 'balloon'],
  ['🧃', 'juice'],
  ['🖍️', 'crayon'],
  ['🍦', 'ice cream'],
  ['📖', 'comic'],
  ['⚽', 'ball'],
  ['🧸', 'bear'],
  ['🥕', 'carrot'],
] as const;

export const coinShopGame: RoundGameDefinition = {
  kind: 'round',
  id: 'coin-shop',
  buildConfig(params) {
    const V = klgMathVis();
    const M = (window as any).KlgMoneyVis;
    const level = levelParam(params, [1, 3], 2);
    const DENOMS = level === 1 ? [10, 5, 1] : level === 2 ? [25, 10, 5, 1] : [500, 100, 25, 10, 5, 1];
    const TOP = level === 1 ? 50 : level === 2 ? 100 : 600;

    function fewest(cents: number): number[] {
      const out: number[] = [];
      DENOMS.slice()
        .sort((a, b) => b - a)
        .forEach((d) => {
          while (cents >= d) {
            out.push(d);
            cents -= d;
          }
        });
      return out;
    }

    return {
      total: 6,
      subtitle: 'Pay for it with just the right money.',
      infoText: '6 questions · no timer',
      instructions:
        'Tap coins and notes to put them in your payment. Make exactly the price. At higher levels, try to use the fewest coins!',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · pennies, nickels, dimes'],
          ['2', 'Level 2 · quarters too'],
          ['3', 'Level 3 · dollar notes & fewest coins'],
        ]),
      ],
      make(_i, asked) {
        let price: number, tries = 0;
        do {
          price =
            level === 3
              ? 5 * V.rand(4, TOP / 5)
              : level === 2
                ? 5 * V.rand(3, 20) - (V.rand(0, 3) === 0 ? 3 : 0)
                : V.rand(6, TOP);
        } while (asked.has(String(price)) && ++tries < 30);
        asked.add(String(price));
        const wantFewest = level === 3 || (level === 2 && V.rand(0, 2) === 0);
        return { price, wantFewest, item: V.pick(ITEMS) };
      },
      render(q: { price: number; wantFewest: boolean; item: readonly [string, string] }, ctx) {
        const best = fewest(q.price);
        ctx.task(
          q.wantFewest
            ? `Pay exactly ${M.fmt(q.price)} using the fewest coins and notes.`
            : `Pay exactly ${M.fmt(q.price)}.`,
        );
        const paid: number[] = [];
        const wallet = document.createElement('div');
        wallet.className = 'kv-wallet';
        wallet.setAttribute('role', 'group');
        wallet.setAttribute('aria-label', 'Your wallet. Tap to add money.');
        const tray = document.createElement('div');
        tray.className = 'kv-tray kv-paytray';
        tray.setAttribute('aria-live', 'polite');
        tray.setAttribute('aria-label', 'Your payment');
        const total = document.createElement('div');
        total.className = 'kv-readout';

        function paint() {
          tray.replaceChildren();
          paid
            .slice()
            .sort((a, b) => b - a)
            .forEach((c) => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'kv-piece';
              b.setAttribute('aria-label', `Take back ${M.NAME[c]}`);
              b.appendChild(M.piece(c));
              b.addEventListener('click', () => {
                paid.splice(paid.indexOf(c), 1);
                paint();
              });
              tray.appendChild(b);
            });
          if (!paid.length) tray.textContent = 'Tap coins to pay';
          total.textContent = 'You paid: ' + (paid.length ? M.fmt(M.sum(paid)) : '0¢');
          tray.dataset['total'] = String(M.sum(paid));
        }

        DENOMS.forEach((c) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-piece';
          b.setAttribute('aria-label', `Add ${M.NAME[c]}, ${M.fmt(c)}`);
          b.appendChild(M.piece(c));
          b.addEventListener('click', () => {
            if (paid.length < 24) {
              paid.push(c);
              paint();
            }
          });
          wallet.appendChild(b);
        });

        const check = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: 'Pay ✓',
        });
        check.setAttribute('aria-label', 'Pay now');
        const clear = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: 'Clear',
        });
        clear.addEventListener('click', () => {
          paid.length = 0;
          paint();
        });
        check.addEventListener('click', () => {
          const sum = M.sum(paid);
          const lock = () => {
            check.disabled = clear.disabled = true;
            wallet.querySelectorAll('button').forEach((b) => (b.disabled = true));
          };
          if (sum === q.price && (!q.wantFewest || paid.length === best.length)) {
            ctx.right(`${M.describe(paid)} is ${M.fmt(q.price)}.`);
            lock();
          } else if (!ctx.firstTry()) {
            paid.length = 0;
            paid.push(...best);
            paint();
            ctx.reveal(
              `${M.describe(best)} pays ${M.fmt(q.price)}${q.wantFewest ? ' with the fewest pieces' : ''}.`,
            );
            lock();
          } else if (sum === q.price) {
            ctx.wrong(`That is exactly ${M.fmt(q.price)}, but you can do it with fewer pieces. Which coins can you swap?`);
          } else {
            ctx.wrong(
              sum < q.price
                ? `You have paid ${M.fmt(sum)}. You need ${M.fmt(q.price - sum)} more.`
                : `You have paid ${M.fmt(sum)}. That is ${M.fmt(sum - q.price)} too much.`,
            );
          }
        });
        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        bar.append(clear, check);
        ctx.stage.append(M.tag(q.item[0], q.item[1], q.price), wallet, tray, total, bar);
        paint();
      },
    };
  },
};
