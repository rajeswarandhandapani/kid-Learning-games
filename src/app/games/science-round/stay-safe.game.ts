import type { RoundGameDefinition } from '../../game/round-types';
import { buildModeGroup, klgMathVis } from '../round-helpers';

type SituationRow = readonly [string, string, string, readonly [string, string], string];

const SITUATIONS_1: readonly SituationRow[] = [
  ['🚸', 'You want to cross the road.', 'Stop, look both ways, then cross', ['Run across without looking', 'Cross behind a parked bus'], 'Stopping and looking keeps you safe from cars.'],
  ['🚦', 'The crossing light is red for walkers.', 'Wait until it turns green', ['Run across quickly', 'Walk across slowly'], 'Red means wait.'],
  ['🚲', 'You are going for a bike ride.', 'Put on your helmet first', ['Ride with no helmet', 'Hang the helmet on the handlebars'], 'A helmet protects your head if you fall.'],
  ['🚗', 'You get into the car.', 'Put on your seat belt', ['Stand up on the seat', 'Sit on the belt'], 'A seat belt holds you safe if the car stops suddenly.'],
  ['🔥', 'A stove is on and a pot is steaming.', 'Stay back and ask a grown-up', ['Touch the pot to see if it is hot', 'Climb up to look inside'], 'Stoves and pots can burn you.'],
  ['🕯️', 'You find matches on the table.', 'Leave them and tell a grown-up', ['Light one to see', 'Put them in your pocket'], 'Matches can start a fire. Grown-ups keep them safe.'],
  ['🔌', 'You see a wall socket.', 'Keep your fingers and toys away', ['Poke a pencil in it', 'Touch it with wet hands'], 'Electricity can badly hurt you.'],
  ['💊', 'You find some colorful pills.', 'Do not eat them, and tell a grown-up', ['Taste one', 'Share them with a friend'], 'Medicine is only safe when a grown-up gives it to you.'],
  ['🧴', 'There is a bottle of cleaning liquid under the sink.', 'Leave it alone', ['Smell it up close', 'Take a small sip'], 'Cleaning liquids can make you very ill.'],
  ['🌊', 'You are at the beach and the waves are big.', 'Stay near a grown-up on the sand', ['Swim out alone', 'Go in while nobody is watching'], 'Only swim when a grown-up is watching you.'],
  ['🏊', 'You want to play by the pool.', 'Wait for a grown-up to come', ['Jump in by yourself', 'Run along the wet edge'], 'Water is only safe with a grown-up watching.'],
  ['🌩️', 'There is lightning outside.', 'Go indoors', ['Stand under a tall tree', 'Fly a kite'], 'Being indoors keeps you safe in a storm.'],
  ['☀️', 'It is a very hot, sunny day.', 'Wear a hat and drink water', ['Stay out all day with no water', 'Wear a thick coat'], 'A hat and water help you stay cool and well.'],
  ['🧑', 'Someone you do not know offers you sweets.', 'Say no and go to a grown-up you trust', ['Take the sweets', 'Go with them to get more'], 'Tell a grown-up you trust. Do not go with strangers.'],
  ['🚙', 'A stranger in a car asks you to get in.', 'Say no, move away and tell a grown-up', ['Get in the car', 'Go closer to talk'], 'Never go with someone unless your family said so.'],
  ['🛍️', 'You cannot see your family in a shop.', 'Stay put and ask a shop worker for help', ['Run outside to look', 'Go home by yourself'], 'A shop worker can help find your family.'],
  ['📱', 'A game online asks for your home address.', 'Do not type it, and tell a grown-up', ['Type your address', 'Send a photo of your house'], 'Keep your name and address private online.'],
  ['🚨', 'The fire alarm rings at school.', 'Line up and follow your teacher outside', ['Hide under your desk', 'Go back for your bag'], 'Get out quickly and stay with your teacher.'],
  ['🧼', 'You just came in from playing outside.', 'Wash your hands with soap', ['Eat right away', 'Wipe your hands on your shirt'], 'Soap washes away germs you cannot see.'],
  ['🤧', 'You need to sneeze.', 'Sneeze into your elbow or a tissue', ['Sneeze on your friend', 'Sneeze into your food'], 'That keeps your germs from spreading.'],
  ['🪥', 'It is bedtime.', 'Brush your teeth', ['Eat some candy in bed', 'Skip brushing all week'], 'Brushing keeps your teeth strong and clean.'],
  ['🍎', 'You are hungry after school.', 'Eat a piece of fruit', ['Eat a whole bag of candy', 'Drink three sodas'], 'Fruit gives your body vitamins and energy.'],
  ['💧', 'You feel thirsty after running.', 'Drink some water', ['Keep running and drink nothing', 'Drink a big bottle of soda'], 'Water is the best drink for your body.'],
  ['😴', 'You feel very sleepy, but your game is not finished.', 'Stop the game and go to bed', ['Play all night', 'Hide under the blanket to keep playing'], 'Sleep helps your body and your brain grow.'],
  ['🐕', 'You see a dog you do not know.', 'Ask the owner before you touch it', ['Run up and hug it', 'Pull its tail'], 'Even friendly dogs can get scared. Ask first.'],
  ['🥄', 'Your soup has just been served and is steaming.', 'Wait, and blow on it', ['Gulp it down right now', 'Put your finger in it'], 'Hot food can burn your mouth.'],
  ['✂️', 'You need to carry scissors to the table.', 'Walk slowly with the points held down', ['Run with them', 'Wave them in the air'], 'Walking keeps you and others safe from sharp points.'],
  ['🪜', 'Your ball is on a high shelf.', 'Ask a grown-up to get it', ['Climb up the shelves', 'Stand on a wobbly chair'], 'Climbing can make you fall. A grown-up can reach it.'],
  ['😢', 'Someone at school keeps being unkind to you.', 'Tell a teacher or a grown-up you trust', ['Keep it secret', 'Hit them back'], 'Telling a grown-up is brave, and they can help.'],
  ['🍽️', 'You feel a little sick and do not want the food.', 'Tell a grown-up how you feel', ['Eat it anyway and say nothing', 'Hide it in your pocket'], 'Telling a grown-up helps them look after you.'],
];

const SITUATIONS_2: readonly SituationRow[] = [
  ['📱', 'Someone you only know from a game asks to meet you in person.', 'Say no and tell a grown-up you trust', ['Go, but only for a short time', 'Meet them without telling anyone'], 'People online may not be who they say they are.'],
  ['🔑', 'A website asks you to make up a password.', 'Ask a grown-up to help, and keep it secret', ['Use your name and tell your friends', 'Share it with everyone in your class'], 'A password only works if it is kept private.'],
  ['📷', 'A friend wants to post a photo of you in your school uniform online.', 'Ask them not to, and talk to a grown-up', ['Let them post it', 'Add your school’s address to it'], 'A uniform can show strangers where you go every day.'],
  ['💬', 'A message online says you won a prize if you click a link.', 'Do not click it, and show a grown-up', ['Click it fast before the prize is gone', 'Send it to all your friends'], 'Messages like that can be tricks to steal information.'],
  ['🚪', 'You are home alone, and someone you do not know knocks at the door.', 'Do not open it, and call a grown-up', ['Open it to see who it is', 'Tell them you are alone'], 'Keep the door shut and let a grown-up deal with it.'],
  ['📞', 'You find someone lying on the floor and they do not wake up.', 'Call for a grown-up or the emergency number', ['Leave them to sleep', 'Wait until tomorrow to tell someone'], 'Quick help can save a life. It is right to call.'],
  ['🏠', 'You smell smoke in your home at night.', 'Get out quickly and call for help from outside', ['Hide under your bed', 'Stop to pack your toys'], 'Leave first. Things can be replaced, and you cannot.'],
  ['🧯', 'There is smoke in a hallway on your way out of a building.', 'Crawl low under the smoke', ['Walk tall through the smoke', 'Go back to find your coat'], 'The cleaner air stays near the floor.'],
  ['🔥', 'Your clothes catch fire.', 'Stop, drop and roll', ['Run outside fast', 'Fan the flames with your hands'], 'Rolling smothers the flames, while running feeds them.'],
  ['🩸', 'A friend has a cut that is bleeding a lot.', 'Get a grown-up, and press a clean cloth on it', ['Wash it in the pond', 'Ignore it until after the game'], 'Pressing on a cut helps to slow the bleeding until help comes.'],
  ['🐝', 'A friend is stung by a bee, and their face starts to swell.', 'Get a grown-up right away', ['Tell them to walk it off', 'Wait to see if it gets worse'], 'Swelling can be a serious allergy and needs help at once.'],
  ['🥜', 'A classmate with a nut allergy is offered a cookie with nuts in it.', 'Warn them and tell the teacher', ['Tell them that one will not hurt', 'Eat it in front of them as a joke'], 'Even a little of the food can make someone with an allergy very ill.'],
  ['🌊', 'A friend is in trouble in the water.', 'Shout for help, and throw something that floats', ['Jump in to pull them out', 'Run away and say nothing'], 'A struggling swimmer can pull you under. Reach or throw, do not go.'],
  ['🧊', 'You see a frozen pond and want to walk on it.', 'Stay off unless a grown-up says it is safe', ['Test it by jumping in the middle', 'Slide out with a friend'], 'Ice can look thick and still break.'],
  ['⛈️', 'You are swimming outside and you hear thunder.', 'Get out of the water and go indoors', ['Keep swimming until it rains', 'Shelter under a tree'], 'Lightning can strike water and tall trees.'],
  ['🌪️', 'A tornado warning sounds at school.', 'Follow your teacher to the safe inner room', ['Run outside to watch', 'Stand by the windows'], 'Stay away from windows and follow the drill.'],
  ['🧗', 'Your friends dare you to climb onto the garage roof.', 'Say no, even if they laugh', ['Do it so they will not tease you', 'Go up when no one is looking'], 'A real friend will not ask you to risk getting hurt.'],
  ['🚲', 'You are riding at dusk and it is getting dark.', 'Use your lights and head home', ['Ride on with no lights', 'Take a shortcut on the main road'], 'Drivers need to be able to see you.'],
  ['🛹', 'You want to try a new trick on your skateboard.', 'Wear a helmet and pads, and start small', ['Try the highest ramp first', 'Do it on a busy road'], 'Protection and practice help you to stay safe while you learn.'],
  ['🚗', 'You get out of a car on a busy street.', 'Get out on the side by the sidewalk', ['Open the door on the traffic side', 'Run around the car to the road'], 'Getting out on the sidewalk side keeps you away from traffic.'],
  ['💊', 'You have a headache, and there is medicine in the cupboard.', 'Tell a grown-up, and let them decide', ['Take some by yourself', 'Take extra to make it work faster'], 'The right amount matters, and only a grown-up should choose it.'],
  ['🥤', 'You are playing sports on a hot day and you feel dizzy.', 'Stop, rest in the shade and drink water', ['Play harder to shake it off', 'Lie down in the hot sun'], 'Dizziness in the heat means your body needs a rest and water.'],
  ['😢', 'A friend tells you a secret that they are being hurt at home.', 'Tell a teacher or another grown-up you trust', ['Keep the secret forever', 'Post about it online'], 'Some secrets should not be kept. Telling can get your friend help.'],
  ['👀', 'You see someone being picked on at the playground.', 'Tell a teacher, and be kind to them', ['Join in so you will not be next', 'Film it on a phone'], 'Getting help is brave, and it can stop the bullying.'],
];

export const staySafeGame: RoundGameDefinition = {
  kind: 'round',
  id: 'stay-safe',
  buildConfig(params) {
    const V = klgMathVis();
    const BANK = params.get('level') === '2' ? SITUATIONS_2 : SITUATIONS_1;

    return {
      total: 8,
      subtitle: 'Good choices keep you well.',
      infoText: '8 questions · no timer',
      instructions: 'Read the little story. Tap what you should do.',
      modeGroups: [
        buildModeGroup('level-links', 'level', '1', params, [
          ['1', 'Level 1'],
          ['2', 'Level 2'],
        ]),
      ],
      make(_i, asked) {
        let row: SituationRow, tries = 0;
        do {
          row = V.pick(BANK);
        } while (asked.has(row[1]) && ++tries < 40);
        asked.add(row[1]);
        const [emoji, story, safe, unsafe, why] = row;
        return { emoji, story, safe, why, options: V.shuffle([safe, ...unsafe]) };
      },
      render(q: { emoji: string; story: string; safe: string; why: string; options: string[] }, ctx) {
        ctx.task(q.story + ' What should you do?');
        const pic = document.createElement('figure');
        pic.className = 'kv-clue';
        pic.setAttribute('role', 'img');
        pic.setAttribute('aria-label', 'A picture for the story');
        pic.innerHTML = '<span aria-hidden="true"></span>';
        pic.firstChild!.textContent = q.emoji;

        const bar = document.createElement('div');
        bar.className = 'kv-controls kv-long-answers';
        const lock = () => bar.querySelectorAll('button').forEach((b) => (b.disabled = true));
        q.options.forEach((text) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kv-btn kv-answer';
          b.dataset['answer'] = text;
          if (text === q.safe) b.dataset['right'] = '1';
          b.textContent = text;
          b.addEventListener('click', () => {
            if (text === q.safe) {
              lock();
              ctx.right(q.why);
            } else {
              b.disabled = true;
              ctx.wrong('That would not be safe or healthy. Which choice looks after you?');
            }
          });
          bar.appendChild(b);
        });
        ctx.stage.append(pic, bar);
      },
    };
  },
};
