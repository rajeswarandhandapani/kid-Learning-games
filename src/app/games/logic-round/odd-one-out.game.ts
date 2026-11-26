import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis } from '../round-helpers';
import { ODD_ONE_OUT_SETS, type OddSetRow } from './odd-one-out.data';

export const oddOneOutGame: RoundGameDefinition = {
  kind: 'round',
  id: 'odd-one-out',
  buildConfig(params) {
    const V = klgMathVis();
    const level: 1 | 2 = Number(params.get('level')) === 1 ? 1 : 2;
    const BANK = ODD_ONE_OUT_SETS[level];

    return {
      total: 8,
      subtitle: 'Three belong together. One does not.',
      infoText: '8 questions · no timer',
      instructions: 'Look at the four pictures. Tap the one that does not belong.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Easy'],
          ['2', 'Harder'],
        ]),
      ],
      make(_i, asked) {
        let row: OddSetRow, tries = 0;
        do {
          row = V.pick(BANK);
        } while (asked.has(row[3][1]) && ++tries < 40);
        asked.add(row[3][1]);
        const odd = row[3];
        const pictures = V.shuffle(
          [row[0], row[1], row[2], odd].map(([emoji, name]) => ({ emoji, name, odd: name === odd[1] })),
        );
        return { pictures, why: row[4] };
      },
      render(q: { pictures: Array<{ emoji: string; name: string; odd: boolean }>; why: string }, ctx) {
        ctx.task('Which one does not belong?');
        const grid = document.createElement('div');
        grid.className = 'kv-oddgrid';
        const lock = () => grid.querySelectorAll('button').forEach((b) => (b.disabled = true));
        q.pictures.forEach((p) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-oddcell kv-answer';
          b.dataset['answer'] = p.name;
          if (p.odd) b.dataset['right'] = '1';
          b.setAttribute('aria-label', p.name);
          b.innerHTML = '<span class="kv-emoji" aria-hidden="true"></span><span class="kv-choice-text"></span>';
          b.firstChild!.textContent = p.emoji;
          b.lastChild!.textContent = p.name;
          b.addEventListener('click', () => {
            if (p.odd) {
              lock();
              ctx.right(q.why);
            } else {
              b.disabled = true;
              ctx.wrong('That one belongs with some of the others. Look again.');
            }
          });
          grid.appendChild(b);
        });
        ctx.stage.append(grid);
      },
    };
  },
};
