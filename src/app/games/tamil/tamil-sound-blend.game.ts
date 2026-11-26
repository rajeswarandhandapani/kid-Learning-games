import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, shuffle } from '../math/math-helpers';
import { klgTamil, type TamilConsonantDef, type TamilUyirmeiDef, type TamilVowelDef } from './tamil-helpers';

type BlendMode = 'see' | 'listen' | 'split';

function distractors(
  pool: readonly TamilUyirmeiDef[],
  vowels: readonly TamilVowelDef[],
  answer: TamilUyirmeiDef,
  count: number
): TamilUyirmeiDef[] {
  const sameBase = pool.filter((u) => u.base === answer.base && u.sound !== answer.sound);
  const sameVowel = pool.filter((u) => u.vowel === answer.vowel && u.sound !== answer.sound);
  const partnerVowel = vowels.find((v) => v.tamil === answer.vowel)?.pair;
  const out: TamilUyirmeiDef[] = [];
  const used = new Set([answer.sound]);
  const add = (u: TamilUyirmeiDef | undefined) => {
    if (u && !used.has(u.sound) && out.length < count) {
      out.push(u);
      used.add(u.sound);
    }
  };
  add(sameBase.find((u) => u.vowel === partnerVowel));
  shuffle(sameBase).slice(0, 1).forEach(add);
  shuffle(sameVowel).slice(0, 1).forEach(add);
  shuffle(pool).forEach(add);
  return out;
}

function buildQuery(mode: BlendMode, group: string | null): string {
  const p = new URLSearchParams();
  if (mode !== 'see') p.set('mode', mode);
  if (group) p.set('group', group);
  return p.toString();
}

export const tamilSoundBlendGame: QuizGameDefinition = {
  id: 'tamil-sound-blend',
  buildConfig(params) {
    const raw = params.get('mode');
    const mode: BlendMode = raw === 'listen' || raw === 'split' ? raw : 'see';
    const rawGroup = params.get('group');
    const group: TamilConsonantDef['group'] | null =
      rawGroup === 'hard' || rawGroup === 'soft' || rawGroup === 'middle' ? rawGroup : null;

    const kit = klgTamil();
    const consonants = kit?.CONSONANTS ?? [];
    const vowels = kit?.VOWELS ?? [];
    const pool = (kit?.UYIRMEI ?? []).filter((u) => {
      const c = consonants.find((x) => x.base === u.base);
      return !group || c?.group === group;
    });

    return {
      totalQuestions: 12,
      timePerQuestion: 60,
      subtitle: 'க் + இ = கி',
      infoText: '12 questions · no time limit in practice',
      instructions:
        'A consonant (மெய்) and a vowel (உயிர்) join to make a compound letter (உயிர்மெய்): க் + இ = கி. Listen to the two sounds, then pick the letter they make.',
      voiceNote: true,
      finishTitle: 'Round Complete!',
      mascot: '🧩',
      bigChoices: true,
      questionClass: mode === 'listen' ? 'quiz-question-xl tamil-glyph' : 'tg-sequence-prompt tamil-glyph',
      choicesClass: 'tamil-glyph',
      modeGroups: [
        {
          id: 'mode-links',
          links: [
            { label: '👀 See & hear', query: buildQuery('see', group), active: mode === 'see' },
            { label: '👂 Listen only', query: buildQuery('listen', group), active: mode === 'listen' },
            { label: '✂️ Break it apart', query: buildQuery('split', group), active: mode === 'split' },
          ],
        },
      ],
      generateQuestion(askedSet): QuizQuestion {
        const fresh = pool.filter((u) => !askedSet.has(u.tamil));
        const answer = pick(fresh.length ? fresh : pool);
        const others = distractors(pool, vowels, answer, 3);
        const recipe = (u: TamilUyirmeiDef) => `${u.mei} + ${u.vowel}`;
        if (mode === 'split') {
          return {
            prompt: answer.tamil,
            promptTappable: true,
            dedupeKey: answer.tamil,
            correctAnswer: recipe(answer),
            choices: shuffle([answer, ...others].map(recipe)),
            explanation: `${answer.tamil} = ${recipe(answer)} (${answer.sound}).`,
            tamilAudio: answer.tamil,
            tamilAnsweredAudio: answer.tamil,
            speech: true,
          };
        }
        return {
          prompt: mode === 'listen' ? '🔊' : `${recipe(answer)} = ?`,
          promptTappable: true,
          reviewPrompt: recipe(answer),
          dedupeKey: answer.tamil,
          correctAnswer: answer.tamil,
          choices: shuffle([answer, ...others].map((u) => u.tamil)),
          explanation: `${recipe(answer)} = ${answer.tamil} (${answer.sound}).`,
          tamilAudio: [answer.mei, answer.vowel],
          tamilAudioGap: 450,
          tamilAnsweredAudio: answer.tamil,
          speech: true,
        };
      },
    };
  },
};
