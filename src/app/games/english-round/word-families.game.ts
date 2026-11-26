import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, klgPlayKit } from '../round-helpers';

const FAMILIES: Readonly<Record<string, readonly string[]>> = {
  at: ['cat', 'hat', 'bat', 'rat'],
  an: ['can', 'man', 'pan', 'van'],
  ap: ['cap', 'map', 'nap'],
  en: ['hen', 'pen', 'ten'],
  et: ['net', 'pet', 'jet'],
  og: ['dog', 'frog', 'log'],
  ug: ['bug', 'mug', 'hug'],
  un: ['sun', 'run', 'bun'],
  ot: ['pot', 'dot', 'hot'],
  ip: ['ship', 'lip', 'chip'],
  ake: ['cake', 'lake', 'snake'],
  all: ['ball', 'wall', 'tall'],
  ed: ['bed', 'red', 'sled'],
  ock: ['clock', 'lock', 'rock', 'sock'],
  ing: ['king', 'ring', 'wing'],
  ar: ['car', 'jar', 'star'],
  ee: ['bee', 'tree', 'knee'],
  oat: ['boat', 'goat', 'coat'],
  ain: ['rain', 'train', 'chain'],
};

const FIRST_FAMILIES = ['at', 'an', 'ap', 'en', 'et', 'og', 'ug', 'un', 'ot', 'ip'] as const;

export const wordFamiliesGame: RoundGameDefinition = {
  kind: 'round',
  id: 'word-families',
  buildConfig(params) {
    const V = klgMathVis();
    const P = (window as any).KlgWordPics;
    const PK = klgPlayKit();
    const level = Number(params.get('level')) === 2 ? 2 : 1;

    return {
      total: 5,
      subtitle: 'cat, hat, bat — they all live in -at.',
      infoText: '5 questions · no timer',
      instructions: 'Tap a picture, then tap the house where it belongs. Words that end the same way live together.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1 · two houses'],
          ['2', 'Level 2 · three houses'],
        ]),
      ],
      make(_i, asked) {
        let keys: string[], tries = 0;
        do {
          keys = V.shuffle(level === 1 ? [...FIRST_FAMILIES] : Object.keys(FAMILIES)).slice(
            0,
            level === 1 ? 2 : 3,
          );
        } while (asked.has(keys.slice().sort().join()) && ++tries < 30);
        asked.add(keys.slice().sort().join());
        const items: Array<{ word: string; family: string }> = [];
        keys.forEach((k) =>
          V.shuffle([...FAMILIES[k]])
            .slice(0, level === 1 ? 2 : V.rand(2, 3))
            .forEach((w: string) => items.push({ word: w, family: k })),
        );
        return { keys, items };
      },
      render(q: { keys: string[]; items: Array<{ word: string; family: string }> }, ctx) {
        ctx.task('Which house does each picture live in? Tap a picture, then tap its house.');
        const host = document.createElement('div');
        const items = q.items.map((it) => ({
          id: it.word,
          bin: it.family,
          label: it.word,
          node: () => {
            const box = document.createElement('span');
            box.className = 'kv-wordcard';
            box.innerHTML = `<span class="kv-emoji" aria-hidden="true">${P.pic(it.word)}</span><span class="kv-choice-text">${it.word}</span>`;
            return box;
          },
        }));
        const bins = q.keys.map((k) => ({ id: k, label: '-' + k, icon: '🏠' }));
        const kit = PK.dragToBins({
          host,
          items,
          bins,
          onPlace(item: { id: string }, bin: { id: string }, ok: boolean) {
            if (!ok) return ctx.wrong(`${item.id} does not end in -${bin.id}. Say the word and listen to the end.`);
            ctx.say(item.id);
            if (kit.remaining() === 0) ctx.right(`Every picture is home: ${q.keys.map((k) => '-' + k).join(', ')}.`);
          },
        });
        ctx.stage.append(host);
      },
    };
  },
};
