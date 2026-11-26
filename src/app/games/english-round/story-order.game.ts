import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis, klgPlayKit } from '../round-helpers';

const STORIES: ReadonlyArray<{ name: string; steps: ReadonlyArray<readonly [string, string]> }> = [
  { name: 'A seed grows', steps: [['🌱', 'Plant the seed'], ['💧', 'Water it'], ['🌿', 'It grows'], ['🌼', 'It makes a bud'], ['🌻', 'A flower!']] },
  { name: 'Getting ready', steps: [['⏰', 'Wake up'], ['🪥', 'Brush your teeth'], ['👕', 'Get dressed'], ['🥣', 'Eat breakfast'], ['🚌', 'Go to school']] },
  { name: 'A butterfly', steps: [['🥚', 'An egg'], ['🐛', 'A caterpillar'], ['🍃', 'It eats leaves'], ['🦋', 'A butterfly']] },
  { name: 'A chick', steps: [['🥚', 'An egg'], ['🐣', 'A chick hatches'], ['🐥', 'The chick grows'], ['🐔', 'A hen']] },
  { name: 'A rainy day', steps: [['☁️', 'Clouds gather'], ['🌧️', 'It rains'], ['☔', 'We use an umbrella'], ['🌈', 'A rainbow shows']] },
  { name: 'Ice cream', steps: [['🍦', 'A new ice cream'], ['☀️', 'The sun shines'], ['💧', 'It starts to melt'], ['🫠', 'It is all melted']] },
  { name: 'A birthday', steps: [['🎈', 'The party starts'], ['🎶', 'We sing'], ['🎂', 'Blow out the candles'], ['🎁', 'Open the presents']] },
  { name: 'A day', steps: [['🌅', 'Sunrise'], ['☀️', 'Midday'], ['🌇', 'Sunset'], ['🌙', 'Night']] },
  { name: 'Baking cookies', steps: [['🥣', 'Mix the dough'], ['🍪', 'Shape the cookies'], ['🔥', 'Bake them'], ['😋', 'Eat them!']] },
  { name: 'Washing hands', steps: [['🚰', 'Wet your hands'], ['🧼', 'Add soap'], ['👐', 'Scrub well'], ['🧻', 'Rinse and dry']] },
  { name: 'A snowman', steps: [['❄️', 'Snow falls'], ['⛄', 'Roll big snowballs'], ['🥕', 'Add a carrot nose'], ['🧣', 'Add a scarf']] },
  { name: 'A trip to the park', steps: [['🎒', 'Pack a bag'], ['🚶', 'Walk to the park'], ['🛝', 'Play on the slide'], ['🏠', 'Go home']] },
  { name: 'Planting a tree', steps: [['🕳️', 'Dig a hole'], ['🌰', 'Drop in the seed'], ['🪏', 'Cover it with soil'], ['💧', 'Water it'], ['🌳', 'A tree grows']] },
  { name: 'Making a sandwich', steps: [['🍞', 'Take the bread'], ['🧈', 'Spread the butter'], ['🧀', 'Add the cheese'], ['🥪', 'Close the sandwich'], ['😋', 'Eat it up']] },
  { name: 'Going to bed', steps: [['🛁', 'Have a bath'], ['🪥', 'Brush your teeth'], ['📖', 'Read a story'], ['😴', 'Fall asleep']] },
  { name: 'A letter', steps: [['✏️', 'Write the letter'], ['✉️', 'Put it in an envelope'], ['📮', 'Post it'], ['📬', 'It reaches the mailbox'], ['😊', 'Your friend reads it']] },
  { name: 'A frog', steps: [['🫧', 'Frog eggs float'], ['🐟', 'A tadpole swims'], ['🦵', 'It grows legs'], ['🐸', 'A frog hops out']] },
  { name: 'Doing the washing', steps: [['🧺', 'Collect the dirty clothes'], ['🫧', 'Wash them'], ['☀️', 'Hang them in the sun'], ['👕', 'Wear them again']] },
  { name: 'Crossing the road', steps: [['🛑', 'Stop at the curb'], ['👀', 'Look both ways'], ['🚶', 'Walk across'], ['✅', 'You are safe on the other side']] },
  { name: 'Building a sandcastle', steps: [['🪣', 'Fill a bucket with sand'], ['🔄', 'Turn it upside down'], ['🏰', 'Lift it off'], ['🌊', 'A wave washes it away']] },
  { name: 'Growing up', steps: [['👶', 'A baby is born'], ['🧒', 'The child goes to school'], ['🧑', 'The child becomes an adult'], ['🧓', 'The adult grows old']] },
  { name: 'A campfire', steps: [['🪵', 'Gather the wood'], ['🔥', 'Light the fire'], ['🍡', 'Toast a snack'], ['💧', 'Put out the fire']] },
  { name: 'A trip by plane', steps: [['🧳', 'Pack your bag'], ['🛫', 'The plane takes off'], ['☁️', 'Fly above the clouds'], ['🛬', 'The plane lands'], ['🤗', 'Hug your family']] },
  { name: 'Making a mango drink', steps: [['🥭', 'Pick a ripe mango'], ['🔪', 'A grown-up cuts it'], ['🥤', 'Blend it with milk'], ['😋', 'Drink it cold']] },
];

const WORDS = ['First', 'Next', 'Then', 'Then', 'Last'] as const;

export const storyOrderGame: RoundGameDefinition = {
  kind: 'round',
  id: 'story-order',
  buildConfig(params) {
    const V = klgMathVis();
    const PK = klgPlayKit();
    const level = Number(params.get('level')) === 2 ? 2 : 1;

    return {
      total: 6,
      subtitle: 'What happens first? What happens next?',
      infoText: '6 questions · no timer',
      instructions: 'Tap the pictures in the order things happen. Then retell the story.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1 · three pictures'],
          ['2', 'Level 2 · four or five pictures'],
        ]),
      ],
      make(_i, asked) {
        let story: (typeof STORIES)[number], tries = 0;
        do {
          story = V.pick(STORIES);
        } while (asked.has(story.name) && ++tries < 30);
        asked.add(story.name);
        const steps = level === 1 ? story.steps.slice(0, 3) : story.steps.slice(0, V.rand(4, 5));
        return { name: story.name, steps };
      },
      render(q: { name: string; steps: Array<[string, string]> }, ctx) {
        ctx.task(`“${q.name}”: put the pictures in order. What happens first?`, `${q.name}. Put the pictures in order. What happens first?`);
        const host = document.createElement('div');
        const cards = q.steps.map(([emoji, caption], idx) => ({
          id: String(idx),
          label: caption,
          node: () => {
            const box = document.createElement('span');
            box.className = 'kv-storycard';
            box.innerHTML = `<span class="kv-emoji" aria-hidden="true" style="font-size:2.2rem">${emoji}</span><span class="kv-caption">${caption}</span>`;
            return box;
          },
        }));
        const order = q.steps.map((_s, idx) => String(idx));
        const board = PK.orderCards({ host, cards, order });
        const clear = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn',
          textContent: 'Start again',
        });
        clear.addEventListener('click', () => board.reset());
        const check = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'kv-btn primary',
          textContent: 'Check ✓',
        });
        check.setAttribute('aria-label', 'Check the order');
        const retell = () =>
          q.steps
            .map(([, c], idx) => `${idx === q.steps.length - 1 ? 'Last' : WORDS[idx] || 'Then'}: ${c}.`)
            .join(' ');
        check.addEventListener('click', () => {
          if (!board.isFull()) return ctx.hint('Put every picture in a box first.');
          if (board.check()) {
            ctx.right(retell());
            check.disabled = clear.disabled = true;
          } else if (!ctx.firstTry()) {
            board.reset();
            order.forEach((id) => host.querySelector<HTMLButtonElement>(`.pk-card[data-id="${id}"]`)?.click());
            board.check();
            ctx.reveal(retell());
            check.disabled = clear.disabled = true;
          } else {
            ctx.wrong('Some are in the wrong box (red). Think: what happens first?');
          }
        });
        const bar = document.createElement('div');
        bar.className = 'kv-controls';
        bar.append(clear, check);
        ctx.stage.append(host, bar);
      },
    };
  },
};
