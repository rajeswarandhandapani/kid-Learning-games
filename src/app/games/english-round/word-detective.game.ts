import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, klgPlayKit } from '../round-helpers';

const WORDS: Readonly<Record<string, readonly string[]>> = {
  naming: [
    'dog', 'school', 'apple', 'teacher', 'river', 'chair', 'mango', 'bridge', 'sister', 'pencil',
    'garden', 'elephant', 'window', 'doctor', 'mountain', 'bottle', 'farmer', 'pillow', 'tiger', 'kitchen',
  ],
  doing: [
    'eat', 'sing', 'write', 'sleep', 'drink', 'climb', 'swim', 'laugh', 'think', 'whisper',
    'catch', 'jump', 'carry', 'shout', 'build', 'hide', 'wash', 'read', 'throw', 'listen',
  ],
  describing: [
    'happy', 'tall', 'tiny', 'loud', 'brave', 'empty', 'soft', 'noisy', 'shiny', 'hungry',
    'sleepy', 'gentle', 'heavy', 'dirty', 'friendly', 'huge', 'sticky', 'clever', 'quiet', 'funny',
  ],
};

const ALL_BINS = [
  { id: 'naming', label: 'Naming word', icon: '🏷️', hint: 'a person, place or thing' },
  { id: 'doing', label: 'Doing word', icon: '🏃', hint: 'something you can do' },
  { id: 'describing', label: 'Describing word', icon: '🎨', hint: 'tells what something is like' },
] as const;

export const wordDetectiveGame: RoundGameDefinition = {
  kind: 'round',
  id: 'word-detective',
  buildConfig(params) {
    const V = klgMathVis();
    const PK = klgPlayKit();
    const level = Number(params.get('level')) === 1 ? 1 : 2;
    const BINS = ALL_BINS.slice(0, level === 1 ? 2 : 3);

    return {
      total: 6,
      subtitle: 'Every word has a job. Can you spot it?',
      infoText: '6 questions · no timer',
      instructions: 'Tap a word, then tap the group it belongs in.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '2', params, [
          ['1', 'Naming and doing'],
          ['2', 'Add describing words'],
        ]),
      ],
      make(_i, asked) {
        const each = level === 1 ? 3 : 2;
        const items: Array<{ word: string; bin: string }> = [];
        BINS.forEach((b) => {
          const fresh = WORDS[b.id].filter((w) => !asked.has(w));
          const pool = fresh.length >= each ? fresh : WORDS[b.id];
          V.shuffle(pool.slice())
            .slice(0, each)
            .forEach((word: string) => {
              asked.add(word);
              items.push({ word, bin: b.id });
            });
        });
        return { items: V.shuffle(items) };
      },
      render(q: { items: Array<{ word: string; bin: string }> }, ctx) {
        ctx.task('What job does each word do? Tap a word, then tap its group.');
        const host = document.createElement('div');
        const items = q.items.map((it) => ({
          id: it.word,
          bin: it.bin,
          label: it.word,
          node: () => Object.assign(document.createElement('span'), { className: 'kv-choice-text', textContent: it.word }),
        }));
        const kit = PK.dragToBins({
          host,
          items,
          bins: BINS.map(({ id, label, icon }) => ({ id, label, icon })),
          onPlace(item: { id: string; bin: string }, bin: { label: string }, ok: boolean) {
            if (!ok) {
              const home = BINS.find((b) => b.id === item.bin)!;
              return ctx.wrong(`"${item.id}" is not a ${bin.label.toLowerCase()}. Think: is it ${home.hint}?`);
            }
            ctx.say(item.id);
            if (kit.remaining() === 0) {
              ctx.right(
                BINS.map(
                  (b) => `${b.label}s: ${q.items.filter((x) => x.bin === b.id).map((x) => x.word).join(', ')}`,
                ).join('. ') + '.',
              );
            }
          },
        });
        ctx.stage.append(host);
      },
    };
  },
};
