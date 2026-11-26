import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis } from '../round-helpers';
import { RIDDLES_1, RIDDLES_2, type RiddleItem, type RiddleRow } from './who-am-i.data';

const called = (name: string) =>
  /^[A-Z]/.test(name) ? 'the ' + name : name === 'cheese' ? name : (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name;

export const whoAmIGame: RoundGameDefinition = {
  kind: 'round',
  id: 'who-am-i',
  buildConfig(params) {
    const V = klgMathVis();
    const level = params.get('level') === '2' ? 2 : 1;
    const BANK = level === 2 ? RIDDLES_2 : RIDDLES_1;

    return {
      total: 8,
      subtitle: 'Fewer clues, sharper detective.',
      infoText: '8 questions · no timer',
      instructions: 'Read the clue. Tap the picture you think it is, or ask for another clue.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1'],
          ['2', 'Level 2'],
        ]),
      ],
      make(_i, asked) {
        let row: RiddleRow, tries = 0;
        do {
          row = V.pick(BANK);
        } while (asked.has(row[0][1]) && ++tries < 40);
        asked.add(row[0][1]);
        const [answer, clues, others] = row;
        return { answer, clues, options: V.shuffle([answer, ...others]) };
      },
      render(q: { answer: RiddleItem; clues: readonly string[]; options: RiddleItem[] }, ctx) {
        let shown = 1;
        ctx.task('Who am I? ' + q.clues[0]);
        const list = document.createElement('ol');
        list.className = 'kv-clues';
        const more = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: '🔎 Another clue',
        });
        const showClues = () => {
          list.replaceChildren(
            ...q.clues.slice(0, shown).map((text) => Object.assign(document.createElement('li'), { textContent: text })),
          );
          more.hidden = shown >= q.clues.length;
          more.style.display = more.hidden ? 'none' : '';
        };
        const nextClue = () => {
          if (shown >= q.clues.length) return;
          shown += 1;
          showClues();
          ctx.say(q.clues[shown - 1]);
        };
        more.addEventListener('click', nextClue);
        showClues();
        const grid = document.createElement('div');
        grid.className = 'kv-oddgrid';
        const lock = () => {
          grid.querySelectorAll('button').forEach((b) => (b.disabled = true));
          more.disabled = true;
        };
        q.options.forEach(([emoji, name]) => {
          const right = name === q.answer[1];
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-oddcell kv-answer';
          b.dataset['answer'] = name;
          if (right) b.dataset['right'] = '1';
          b.setAttribute('aria-label', name);
          b.innerHTML = '<span class="kv-emoji" aria-hidden="true"></span><span class="kv-choice-text"></span>';
          b.firstChild!.textContent = emoji;
          b.lastChild!.textContent = name;
          b.addEventListener('click', () => {
            if (right) {
              lock();
              shown = q.clues.length;
              showClues();
              ctx.right(`I am ${called(name)}! ${q.clues[q.clues.length - 1]}`);
            } else {
              b.disabled = true;
              nextClue();
              ctx.wrong(`I am not ${called(name)}. Read the clues again.`);
            }
          });
          grid.appendChild(b);
        });
        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        bar.append(more);
        ctx.stage.append(list, bar, grid);
      },
    };
  },
};
