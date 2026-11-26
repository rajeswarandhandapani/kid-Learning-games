import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis } from '../round-helpers';

type SentenceRow = readonly [string, '.' | '?' | '!', string];

const SENTENCES_1: readonly SentenceRow[] = [
  ['What is your name', '?', 'It asks something, so it needs a question mark.'],
  ['Where do you live', '?', 'It asks something, so it needs a question mark.'],
  ['How old is your sister', '?', 'It starts with “how” and asks something.'],
  ['Can you help me', '?', 'It asks for an answer.'],
  ['When does the bus come', '?', 'It starts with “when” and asks something.'],
  ['Why is the sky blue', '?', 'It starts with “why” and asks something.'],
  ['Do you like mangoes', '?', 'It asks for a yes or no answer.'],
  ['Who ate the last cookie', '?', 'It starts with “who” and asks something.'],
  ['Is it raining outside', '?', 'It asks for a yes or no answer.'],
  ['Which book did you choose', '?', 'It starts with “which” and asks something.'],
  ['The cat sleeps on the mat', '.', 'It simply tells us something, so it ends with a full stop.'],
  ['I walk to school every day', '.', 'It simply tells us something.'],
  ['My brother has a red bike', '.', 'It simply tells us something.'],
  ['We ate rice for lunch', '.', 'It simply tells us something.'],
  ['The sun rises in the east', '.', 'It tells us a fact.'],
  ['Birds build nests in trees', '.', 'It tells us a fact.'],
  ['Grandma lives near the sea', '.', 'It simply tells us something.'],
  ['The library opens at nine', '.', 'It tells us a fact.'],
  ['My shoes are by the door', '.', 'It simply tells us something.'],
  ['Please close the window', '.', 'It is a calm request, so a full stop is right.'],
  ['Wow, what a huge wave', '!', '“Wow” shows a big feeling, so it needs an exclamation mark.'],
  ['Look out, a snake', '!', 'It is an urgent warning.'],
  ['Hooray, we won the game', '!', '“Hooray” shows a big feeling.'],
  ['Help, I am stuck', '!', 'It is an urgent call for help.'],
  ['Ouch, that really hurt', '!', '“Ouch” shows a sudden feeling.'],
  ['What a beautiful rainbow', '!', 'It shows amazement. It is not asking anything.'],
  ['Stop, the road is not safe', '!', 'It is an urgent warning.'],
  ['Yay, it is my birthday', '!', '“Yay” shows a big feeling.'],
  ['Oh no, I dropped my ice cream', '!', '“Oh no” shows a sudden feeling.'],
  ['Happy birthday to you', '!', 'It is an excited greeting.'],
];

const SENTENCES_2: readonly SentenceRow[] = [
  ['Could you pass me the salt, please', '?', 'It is polite, but it still asks something.'],
  ['Have you finished all of your homework yet', '?', 'It asks for a yes or no answer.'],
  ['You are coming with us to the zoo, aren’t you', '?', 'The ending “aren’t you” turns it into a question.'],
  ['Whose muddy shoes are these by the door', '?', 'It starts with “whose” and asks something.'],
  ['If it rains tomorrow, will we still go', '?', 'The first part sets the scene, then “will we” asks something.'],
  ['How many planets go around the Sun', '?', 'It starts with “how many” and asks something.'],
  ['Would you rather have a cat or a dog', '?', 'It asks you to choose an answer.'],
  ['What time should we meet at the library', '?', 'It starts with “what time” and asks something.'],
  ['I wonder whether it will rain tomorrow', '.', 'It tells us what someone is thinking. It does not ask anyone.'],
  ['She asked me where the key was', '.', 'It reports a question, but it is telling us what happened.'],
  ['Nobody knows why the dog barked all night', '.', 'It has the word “why”, but it only tells us something.'],
  ['Tell me what you had for lunch', '.', 'It is a calm request, so a full stop is right.'],
  ['When the bell rang, we went back to class', '.', '“When” here tells us the time. It is not a question.'],
  ['The teacher wants to know who broke the window', '.', 'It tells us what the teacher wants.'],
  ['After the rain stopped, a rainbow appeared', '.', 'It simply tells us what happened.'],
  ['How the bird got into the room is a mystery', '.', 'It starts with “how”, but it is telling us something.'],
  ['What an amazing goal that was', '!', 'It starts with “what”, but it shows amazement and asks nothing.'],
  ['How tall you have grown', '!', 'It starts with “how”, but it shows surprise and asks nothing.'],
  ['Quick, the bus is about to leave', '!', 'It is urgent.'],
  ['Watch out for that falling branch', '!', 'It is an urgent warning.'],
  ['I can’t believe we won the whole tournament', '!', 'It shows great excitement.'],
  ['What a terrible storm we had last night', '!', 'It shows a strong feeling and asks nothing.'],
  ['Fire, everybody get out now', '!', 'It is an urgent warning.'],
  ['How wonderful it is to see you again', '!', 'It shows a big feeling and asks nothing.'],
];

const MARKS = [
  { mark: '.', name: 'full stop' },
  { mark: '?', name: 'question mark' },
  { mark: '!', name: 'exclamation mark' },
] as const;

export const punctuationPalsGame: RoundGameDefinition = {
  kind: 'round',
  id: 'punctuation-pals',
  buildConfig(params) {
    const V = klgMathVis();
    const BANK = params.get('level') === '2' ? SENTENCES_2 : SENTENCES_1;

    return {
      total: 8,
      subtitle: 'Which mark finishes the sentence?',
      infoText: '8 questions · no timer',
      instructions: 'Read the sentence, then tap the mark that belongs at the end.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1'],
          ['2', 'Level 2'],
        ]),
      ],
      make(i, asked) {
        const mark = MARKS[i % 3].mark;
        const pool = BANK.filter((r) => r[1] === mark && !asked.has(r[0]));
        const row: SentenceRow = V.pick(pool.length ? pool : BANK.filter((r) => r[1] === mark));
        asked.add(row[0]);
        return { sentence: row[0], mark: row[1], why: row[2] };
      },
      render(q: { sentence: string; mark: '.' | '?' | '!'; why: string }, ctx) {
        ctx.task('Which mark finishes this sentence?', 'Which mark finishes this sentence? Read it carefully.');
        const line = document.createElement('p');
        line.className = 'kv-sentence-line';
        line.dataset['mark'] = q.mark;
        const written = Object.assign(document.createElement('span'), { textContent: q.sentence });
        const gap = Object.assign(document.createElement('span'), { className: 'kv-blank', textContent: '__' });
        line.append(written, gap);

        const bar = document.createElement('div');
        bar.className = 'kv-controls kv-marks';
        const lock = () => bar.querySelectorAll('button').forEach((b) => (b.disabled = true));
        MARKS.forEach((m) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-btn kv-answer';
          b.dataset['answer'] = m.mark;
          if (m.mark === q.mark) b.dataset['right'] = '1';
          b.textContent = m.mark;
          b.setAttribute('aria-label', m.name);
          b.addEventListener('click', () => {
            if (m.mark === q.mark) {
              lock();
              gap.textContent = q.mark;
              gap.classList.remove('kv-blank');
              ctx.say(q.sentence + q.mark);
              ctx.right(q.why);
            } else {
              b.disabled = true;
              ctx.wrong(`A ${m.name} does not fit here. Is the sentence telling, asking or showing a big feeling?`);
            }
          });
          bar.appendChild(b);
        });
        ctx.stage.append(line, bar);
      },
    };
  },
};
