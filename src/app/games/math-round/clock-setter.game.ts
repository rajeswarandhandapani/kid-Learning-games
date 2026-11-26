import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, levelParam, mkBtn } from '../round-helpers';

export const clockSetterGame: RoundGameDefinition = {
  kind: 'round',
  id: 'clock-setter',
  buildConfig(params) {
    const CK = (window as any).KlgClock;
    const V = klgMathVis();
    const level = levelParam(params, [1, 3], 2);
    const step = level === 1 ? 30 : level === 2 ? 5 : 1;
    const timeFor = () => (level === 1 ? V.pick([0, 30]) : level === 2 ? 5 * V.rand(0, 11) : V.rand(0, 59));

    return {
      total: 6,
      subtitle: 'Move the hands to show the time.',
      infoText: '6 questions · no timer',
      instructions:
        'Drag the long hand (minutes) or the short hand (hours), or use the buttons. When the clock shows the time, press Check.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Level 1 · o’clock & half past'],
          ['2', 'Level 2 · quarters & 5 minutes'],
          ['3', 'Level 3 · any minute'],
        ]),
      ],
      make(_i, asked) {
        let h: number, m: number, key: string;
        do {
          h = V.rand(1, 12);
          m = timeFor();
          key = `${h}:${m}`;
        } while (asked.has(key));
        asked.add(key);
        return { h, m };
      },
      render(q: { h: number; m: number }, ctx) {
        const words = CK.spoken(q.h, q.m);
        ctx.task(`Set the clock to ${CK.digital(q.h, q.m)}` + (words !== CK.digital(q.h, q.m) ? ` (${words}).` : '.'));
        const startHour = q.h === 6 ? 9 : 6;
        const readout = document.createElement('div');
        readout.className = 'kv-readout';
        readout.setAttribute('aria-live', 'polite');
        const clock = CK.face(startHour, 0, {
          interactive: true,
          step,
          onChange: ({ h, m }: { h: number; m: number }) => {
            readout.textContent = CK.digital(h, m);
          },
        });
        readout.textContent = CK.digital(startHour, 0);

        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        const bump = (dh: number, dm: number) => {
          const t = clock.get();
          clock.set(t.h + dh + Math.floor((t.m + dm) / 60), (t.m + dm + 600) % 60);
        };
        const check = mkBtn(
          'Check ✓',
          'Check the clock',
          () => {
            const t = clock.get();
            if (t.h === q.h && t.m === q.m) {
              ctx.right(`That is ${CK.digital(q.h, q.m)}.`);
              check.disabled = true;
              return;
            }
            let hint: string;
            if (t.m === q.m) hint = 'The long hand is right. Check the short hand.';
            else if (t.h === q.h) hint = 'The short hand is right. Check the long hand.';
            else hint = 'Not yet. The short hand shows the hour and the long hand shows the minutes.';
            if (!ctx.firstTry()) {
              ctx.reveal(`Here is ${CK.digital(q.h, q.m)}.`);
              clock.set(q.h, q.m);
              check.disabled = true;
              return;
            }
            ctx.wrong(hint);
          },
          'primary',
        );
        bar.append(
          mkBtn('− hour', 'One hour earlier', () => bump(-1, 0)),
          mkBtn('+ hour', 'One hour later', () => bump(1, 0)),
          mkBtn(`− ${step === 30 ? '30' : step} min`, `${step} minutes earlier`, () => bump(0, -step)),
          mkBtn(`+ ${step === 30 ? '30' : step} min`, `${step} minutes later`, () => bump(0, step)),
          check,
        );
        ctx.stage.append(clock, readout, bar);
      },
    };
  },
};
