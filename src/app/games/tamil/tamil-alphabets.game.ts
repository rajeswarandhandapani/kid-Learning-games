import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, randomInt, shuffle } from '../math/math-helpers';
import { klgTamil, klgTamilAudio, klgTamilWords } from './tamil-helpers';

type LetterGroup = 'all' | 'vowels' | 'consonants' | 'uyirmei';

interface TamilLetterDef {
  tamil: string;
  sound: string;
  type: 'vowels' | 'consonants' | 'uyirmei';
  base?: string;
  vowelSound?: string;
}

const TAMIL_LETTERS: readonly TamilLetterDef[] = [
  { tamil: 'அ', sound: 'a', type: 'vowels' },
  { tamil: 'ஆ', sound: 'aa', type: 'vowels' },
  { tamil: 'இ', sound: 'i', type: 'vowels' },
  { tamil: 'ஈ', sound: 'ee', type: 'vowels' },
  { tamil: 'உ', sound: 'u', type: 'vowels' },
  { tamil: 'ஊ', sound: 'oo', type: 'vowels' },
  { tamil: 'எ', sound: 'e', type: 'vowels' },
  { tamil: 'ஏ', sound: 'ay', type: 'vowels' },
  { tamil: 'ஐ', sound: 'ai', type: 'vowels' },
  { tamil: 'ஒ', sound: 'o', type: 'vowels' },
  { tamil: 'ஓ', sound: 'oh', type: 'vowels' },
  { tamil: 'ஔ', sound: 'ow', type: 'vowels' },
  { tamil: 'க்', sound: 'k', type: 'consonants' },
  { tamil: 'ங்', sound: 'ng', type: 'consonants' },
  { tamil: 'ச்', sound: 'ch', type: 'consonants' },
  { tamil: 'ஞ்', sound: 'nj', type: 'consonants' },
  { tamil: 'ட்', sound: 't', type: 'consonants' },
  { tamil: 'ண்', sound: 'N', type: 'consonants' },
  { tamil: 'த்', sound: 'th', type: 'consonants' },
  { tamil: 'ந்', sound: 'n', type: 'consonants' },
  { tamil: 'ப்', sound: 'p', type: 'consonants' },
  { tamil: 'ம்', sound: 'm', type: 'consonants' },
  { tamil: 'ய்', sound: 'y', type: 'consonants' },
  { tamil: 'ர்', sound: 'r', type: 'consonants' },
  { tamil: 'ல்', sound: 'l', type: 'consonants' },
  { tamil: 'வ்', sound: 'v', type: 'consonants' },
  { tamil: 'ழ்', sound: 'zh', type: 'consonants' },
  { tamil: 'ள்', sound: 'L', type: 'consonants' },
  { tamil: 'ற்', sound: 'R', type: 'consonants' },
  { tamil: 'ன்', sound: 'n', type: 'consonants' },
];

const VOWEL_SIGNS: ReadonlyArray<{ sign: string; sound: string }> = [
  { sign: '', sound: 'a' },
  { sign: 'ா', sound: 'aa' },
  { sign: 'ி', sound: 'i' },
  { sign: 'ீ', sound: 'ee' },
  { sign: 'ு', sound: 'u' },
  { sign: 'ூ', sound: 'oo' },
  { sign: 'ெ', sound: 'e' },
  { sign: 'ே', sound: 'ay' },
  { sign: 'ை', sound: 'ai' },
  { sign: 'ொ', sound: 'o' },
  { sign: 'ோ', sound: 'oh' },
  { sign: 'ௌ', sound: 'ow' },
];

const CONSONANT_BASES: ReadonlyArray<{ tamil: string; sound: string }> = [
  { tamil: 'க', sound: 'k' },
  { tamil: 'ங', sound: 'ng' },
  { tamil: 'ச', sound: 'ch' },
  { tamil: 'ஞ', sound: 'nj' },
  { tamil: 'ட', sound: 't' },
  { tamil: 'ண', sound: 'N' },
  { tamil: 'த', sound: 'th' },
  { tamil: 'ந', sound: 'n' },
  { tamil: 'ப', sound: 'p' },
  { tamil: 'ம', sound: 'm' },
  { tamil: 'ய', sound: 'y' },
  { tamil: 'ர', sound: 'r' },
  { tamil: 'ல', sound: 'l' },
  { tamil: 'வ', sound: 'v' },
  { tamil: 'ழ', sound: 'zh' },
  { tamil: 'ள', sound: 'L' },
  { tamil: 'ற', sound: 'R' },
  { tamil: 'ன', sound: 'n' },
];

const UYIRMEI_LETTERS: readonly TamilLetterDef[] = CONSONANT_BASES.flatMap((c) =>
  VOWEL_SIGNS.map((v) => ({
    tamil: c.tamil + v.sign,
    sound: c.sound + v.sound,
    type: 'uyirmei' as const,
    base: c.tamil,
    vowelSound: v.sound,
  }))
);

const VOWEL_PAIRS: Record<string, string> = {
  a: 'aa', aa: 'a', i: 'ee', ee: 'i', u: 'oo', oo: 'u',
  e: 'ay', ay: 'e', o: 'oh', oh: 'o',
};

function exampleWordFor(letter: string) {
  const kit = klgTamil();
  const words = klgTamilWords();
  if (!kit || !words.length) return null;
  const parsed = words.map((w) => ({ ...w, parts: kit.letters(w.tamil) }));
  return parsed.find((w) => w.parts[0] === letter) || parsed.find((w) => w.parts.includes(letter)) || null;
}

function lengthPartner(letter: TamilLetterDef, pool: readonly TamilLetterDef[]): TamilLetterDef | null {
  if (letter.base && letter.vowelSound) {
    const paired = VOWEL_PAIRS[letter.vowelSound];
    return paired ? pool.find((l) => l.base === letter.base && l.vowelSound === paired) || null : null;
  }
  const paired = VOWEL_PAIRS[letter.sound];
  return paired ? pool.find((l) => l.type === letter.type && l.sound === paired) || null : null;
}

function makeReadQuestion(letters: readonly TamilLetterDef[], askedSet: Set<string | number>): QuizQuestion {
  const remaining = letters.filter((l) => !askedSet.has(l.tamil));
  const letter = pick(remaining.length ? remaining : letters);
  const correctAnswer = letter.sound;
  let distractorPool = letters.filter((l) => l.sound !== correctAnswer);
  if (letter.base) {
    const related = distractorPool.filter((l) => l.base === letter.base || l.vowelSound === letter.vowelSound);
    if (new Set(related.map((l) => l.sound)).size >= 3) distractorPool = related;
  }
  const uniqueSounds = new Set(distractorPool.map((l) => l.sound));
  const choices = new Set<string>([correctAnswer]);
  while (choices.size < 4 && choices.size < uniqueSounds.size + 1) {
    choices.add(pick(distractorPool).sound);
  }
  const example = exampleWordFor(letter.tamil);
  return {
    prompt: letter.tamil,
    correctAnswer,
    choices: shuffle([...choices]),
    explanation: example ? `Example: ${example.emoji} ${example.tamil} (${example.english}).` : undefined,
    tamilAnsweredAudio: letter.tamil,
    speech: true,
  };
}

function makeListenQuestion(letters: readonly TamilLetterDef[], askedSet: Set<string | number>): QuizQuestion {
  const remaining = letters.filter((l) => !askedSet.has(l.tamil));
  const letter = pick(remaining.length ? remaining : letters);
  let distractorPool = letters.filter((l) => l.sound !== letter.sound);
  if (letter.base) {
    const related = distractorPool.filter((l) => l.base === letter.base || l.vowelSound === letter.vowelSound);
    if (new Set(related.map((l) => l.sound)).size >= 3) distractorPool = related;
  }
  const chosen: TamilLetterDef[] = [letter];
  const chosenSounds = new Set([letter.sound]);
  const partner = lengthPartner(letter, distractorPool);
  if (partner) {
    chosen.push(partner);
    chosenSounds.add(partner.sound);
  }
  const uniqueSounds = new Set(distractorPool.map((l) => l.sound));
  while (chosen.length < 4 && chosen.length < uniqueSounds.size + 1) {
    const candidate = distractorPool[randomInt(0, distractorPool.length - 1)];
    if (!chosenSounds.has(candidate.sound)) {
      chosen.push(candidate);
      chosenSounds.add(candidate.sound);
    }
  }
  const canSpeak = Boolean(klgTamilAudio()?.canSay(letter.tamil));
  const example = exampleWordFor(letter.tamil);
  return {
    prompt: canSpeak ? '🔊' : letter.sound,
    promptTappable: true,
    dedupeKey: letter.tamil,
    correctAnswer: letter.tamil,
    choices: shuffle(chosen.map((l) => l.tamil)),
    explanation: example ? `Example: ${example.emoji} ${example.tamil} (${example.english}).` : undefined,
    tamilAudio: letter.tamil,
    tamilAnsweredAudio: letter.tamil,
    speech: true,
  };
}

function buildQuery(type: LetterGroup, isListen: boolean, base: string | null): string {
  const p = new URLSearchParams();
  if (type !== 'all') p.set('type', type);
  if (type === 'uyirmei' && base) p.set('base', base);
  if (isListen) p.set('mode', 'listen');
  return p.toString();
}

export const tamilAlphabetsGame: QuizGameDefinition = {
  id: 'tamil-alphabets',
  buildConfig(params) {
    const rawType = params.get('type');
    const type: LetterGroup =
      rawType === 'vowels' || rawType === 'consonants' || rawType === 'uyirmei' ? rawType : 'all';
    const base = params.get('base');
    const isListen = params.get('mode') === 'listen';

    let letters: readonly TamilLetterDef[];
    if (type === 'vowels' || type === 'consonants') {
      letters = TAMIL_LETTERS.filter((l) => l.type === type);
    } else if (type === 'uyirmei') {
      const row = base ? UYIRMEI_LETTERS.filter((l) => l.base === base) : [];
      letters = row.length ? row : UYIRMEI_LETTERS;
    } else {
      letters = TAMIL_LETTERS;
    }

    const modeLabel =
      type === 'vowels'
        ? 'Vowels (உயிர் எழுத்துக்கள்)'
        : type === 'consonants'
          ? 'Consonants (மெய் எழுத்துக்கள்)'
          : type === 'uyirmei'
            ? base && letters[0]?.base === base
              ? `Compound letters (உயிர்மெய்) — the ${base} row`
              : 'Compound letters (உயிர்மெய் எழுத்துக்கள்)'
            : 'All letters (உயிர் + மெய்)';

    const totalQuestions = Math.min(letters.length, isListen ? 15 : 30);
    const countLabel =
      totalQuestions < letters.length ? `${totalQuestions} random letters out of ${letters.length}` : 'One question per letter';

    return {
      totalQuestions,
      timePerQuestion: 120,
      modeLabel,
      infoText: `${countLabel} • 2 minutes each • multiple choice`,
      instructions: isListen
        ? 'Listen 👂 — a Tamil letter is said out loud. Tap the 🔊 any time to hear it again, then tap the matching letter. Turn your sound on!'
        : 'மெய் letters carry the dot (புள்ளி), so they make the pure sound: க் = "k" — but உயிர்மெய் letters blend it with a vowel: க = "ka", கி = "ki", கூ = "koo". CAPITAL sounds (N, L, R) mean curl your tongue back!',
      voiceNote: true,
      finishTitle: 'Quiz Complete!',
      mascot: 'அ',
      bigChoices: isListen,
      questionClass: isListen ? 'quiz-question-xl tamil-glyph' : 'tamil-glyph',
      choicesClass: isListen ? 'tamil-glyph' : '',
      modeGroups: [
        {
          id: 'sound-mode-links',
          links: [
            { label: '📖 Read & Match', query: buildQuery(type, false, base), active: !isListen },
            { label: '🔊 Listen & Find', query: buildQuery(type, true, base), active: isListen },
          ],
        },
        {
          id: 'mode-links',
          links: [
            { label: 'All (உயிர் + மெய்)', query: buildQuery('all', isListen, null), active: type === 'all' },
            { label: 'Vowels (உயிர்)', query: buildQuery('vowels', isListen, null), active: type === 'vowels' },
            { label: 'Consonants (மெய்)', query: buildQuery('consonants', isListen, null), active: type === 'consonants' },
            { label: 'Compound (உயிர்மெய்)', query: buildQuery('uyirmei', isListen, base), active: type === 'uyirmei' },
          ],
        },
      ],
      generateQuestion: (askedSet) =>
        isListen ? makeListenQuestion(letters, askedSet) : makeReadQuestion(letters, askedSet),
    };
  },
};
