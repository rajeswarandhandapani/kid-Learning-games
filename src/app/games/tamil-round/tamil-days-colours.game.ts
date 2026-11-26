import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis } from '../round-helpers';

const ABBR = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

interface DayItem {
  tamil: string;
  english: string;
  day?: number;
  month?: number;
  css?: string;
}

export const tamilDaysColoursGame: RoundGameDefinition = {
  kind: 'round',
  id: 'tamil-days-colours',
  buildConfig(params) {
    const V = klgMathVis();
    const A = (window as any).KlgTamilAudio;
    const D = (window as any).TamilDaysData;
    const rawMode = params.get('mode') || 'days';
    const mode: 'days' | 'months' | 'colours' =
      rawMode === 'months' || rawMode === 'colours' ? rawMode : 'days';
    const ITEMS: DayItem[] = mode === 'days' ? D.DAYS : mode === 'months' ? D.MONTHS : D.COLOURS;
    const GROUP = {
      days: ['day', 'இது எந்த கிழமை?'],
      months: ['month', 'இது எந்த மாதம்?'],
      colours: ['colour', 'இது என்ன நிறம்?'],
    }[mode];

    return {
      total: 8,
      subtitle: 'Learn the Tamil names for days, months and colours.',
      infoText: '8 questions · no timer',
      instructions:
        'Look at the calendar or the colour and pick its Tamil name. Or read and hear a Tamil name and tap the picture.',
      modeGroups: [
        buildModeGroup('mode-links', 'mode', 'days', params, [
          ['days', '📅 Days'],
          ['months', '🗓️ Months'],
          ['colours', '🎨 Colours'],
        ]),
      ],
      make(_i, asked) {
        let item: DayItem, kind: 'see' | 'hear', tries = 0;
        do {
          item = V.pick(ITEMS);
          kind = V.pick(['see', 'hear']);
        } while (asked.has(kind + item.english) && ++tries < 30);
        asked.add(kind + item.english);
        return { item, kind };
      },
      render(q: { item: DayItem; kind: 'see' | 'hear' }, ctx) {
        const say = (word: string) => {
          if (A && A.canSay(word)) A.say(word);
          else ctx.say(word);
        };
        const { item } = q;

        function picture(targetOrList: DayItem | DayItem[], onPick?: (it: DayItem, el: HTMLButtonElement) => void) {
          if (mode === 'colours') {
            const wrap = document.createElement('div');
            wrap.className = 'kv-swatches';
            const list = Array.isArray(targetOrList) ? targetOrList : [targetOrList];
            list.forEach((c) => {
              const el = document.createElement(onPick ? 'button' : 'span');
              el.className = 'kv-swatch';
              el.style.background = c.css || '';
              el.dataset['english'] = c.english;
              if (onPick && el instanceof HTMLButtonElement) {
                el.type = 'button';
                el.setAttribute('aria-label', c.english);
                el.addEventListener('click', () => onPick(c, el));
              } else {
                wrap.setAttribute('role', 'img');
                wrap.setAttribute('aria-label', `A ${c.english} colour swatch`);
                wrap.dataset['english'] = c.english;
              }
              wrap.appendChild(el);
            });
            return wrap;
          }
          const one = Array.isArray(targetOrList) ? targetOrList[0] : targetOrList;
          const fig = document.createElement(onPick ? 'div' : 'figure');
          fig.className = 'kv-' + (mode === 'days' ? 'week' : 'year');
          const list = mode === 'days' ? (D.DAYS as DayItem[]) : (D.MONTHS as DayItem[]);
          if (!onPick) {
            fig.setAttribute('role', 'img');
            fig.setAttribute(
              'aria-label',
              mode === 'days' ? `A week with ${one.english} lit up` : `A year with month ${one.month} lit up`,
            );
            fig.dataset['english'] = one.english;
          } else {
            fig.setAttribute('role', 'group');
            fig.setAttribute('aria-label', mode === 'days' ? 'The days of the week' : 'The months of the year');
          }
          list.forEach((it) => {
            const cell = document.createElement(onPick ? 'button' : 'span');
            cell.className = 'kv-cell2' + (!onPick && it.english === one.english ? ' lit' : '');
            cell.textContent = mode === 'days' ? ABBR[it.day!] : String(it.month);
            cell.dataset['english'] = it.english;
            if (onPick && cell instanceof HTMLButtonElement) {
              cell.type = 'button';
              cell.setAttribute('aria-label', it.english);
              cell.addEventListener('click', () => onPick(it, cell));
            }
            fig.appendChild(cell);
          });
          return fig;
        }

        const textButton = (it: DayItem, fn: (picked: DayItem, btn: HTMLButtonElement) => void) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-btn tamil-glyph';
          b.textContent = it.tamil;
          b.dataset['english'] = it.english;
          b.setAttribute('aria-label', it.tamil);
          b.addEventListener('click', () => fn(it, b));
          return b;
        };

        if (q.kind === 'see') {
          ctx.task(`What is this ${GROUP[0]} called in Tamil? · ${GROUP[1]}`, '');
          const wrongs: DayItem[] = V.shuffle(ITEMS.filter((x) => x.english !== item.english)).slice(0, 3);
          const bar = document.createElement('div');
          bar.className = 'kv-controls';
          V.shuffle([item, ...wrongs]).forEach((it: DayItem) =>
            bar.appendChild(
              textButton(it, (picked, b) => {
                if (picked.english === item.english) {
                  say(item.tamil);
                  ctx.right(`${item.tamil} is ${item.english}.`);
                  bar.querySelectorAll('button').forEach((x) => (x.disabled = true));
                } else {
                  b.disabled = true;
                  ctx.wrong('Look at the picture again and try another name.');
                }
              }),
            ),
          );
          ctx.stage.append(picture(item), bar);
        } else {
          ctx.task(`Tap ${mode === 'colours' ? 'the colour' : 'the ' + GROUP[0]}: “${item.tamil}”`, '');
          say(item.tamil);
          const hear = document.createElement('button');
          hear.type = 'button';
          hear.className = 'kv-btn tamil-glyph';
          hear.textContent = `🔊 ${item.tamil}`;
          hear.setAttribute('aria-label', `Hear ${item.tamil}`);
          hear.addEventListener('click', () => say(item.tamil));
          const choose =
            mode === 'colours'
              ? V.shuffle([item, ...V.shuffle(ITEMS.filter((x) => x.english !== item.english)).slice(0, 3)])
              : ITEMS;
          let done = false;
          const pic = picture(choose, (picked, el) => {
            if (done) return;
            if (picked.english === item.english) {
              done = true;
              say(item.tamil);
              ctx.right(`${item.tamil} is ${item.english}.`);
              pic.querySelectorAll('button').forEach((x) => (x.disabled = true));
            } else {
              el.disabled = true;
              ctx.wrong(`That is ${picked.english}. Listen again.`);
            }
          });
          pic.dataset['target'] = item.english;
          ctx.stage.append(hear, pic);
        }
      },
    };
  },
};
