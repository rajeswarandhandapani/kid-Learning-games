import type { QuizGameDefinition, QuizQuestion } from '../../game/quiz-types';
import { pick, randomInt, shuffle } from '../math/math-helpers';
import { buildModeGroup } from '../round-helpers';

export interface SpellingQuizWord {
  word: string;
  emoji: string;
  clue: string;
}

type WordLevelsMap = Record<string, SpellingQuizWord[]>;

function getWordLevels(): WordLevelsMap {
  const q = (window as unknown as { KlgQuestions?: { WORD_LEVELS: WordLevelsMap } }).KlgQuestions;
  return q?.WORD_LEVELS || {};
}

const PHONETIC_SUBS: ReadonlyArray<readonly [string, string]> = [
  ['tion', 'shun'],
  ['sion', 'shun'],
  ['ture', 'cher'],
  ['ous', 'us'],
  ['igh', 'ie'],
  ['eau', 'ow'],
  ['ph', 'f'],
  ['kn', 'n'],
  ['wr', 'r'],
  ['qu', 'kw'],
  ['ie', 'ei'],
  ['ei', 'ie'],
  ['ea', 'ee'],
  ['ee', 'ea'],
  ['ai', 'ay'],
  ['ay', 'ai'],
  ['oa', 'ow'],
  ['ow', 'ou'],
  ['ou', 'ow'],
  ['oo', 'u'],
  ['ar', 'er'],
  ['er', 'ur'],
  ['ir', 'er'],
  ['ur', 'er'],
  ['or', 'er'],
  ['le', 'el'],
  ['el', 'le'],
  ['al', 'el'],
  ['c', 's'],
  ['c', 'k'],
  ['s', 'c'],
  ['g', 'j'],
  ['f', 'ph'],
  ['a', 'e'],
  ['e', 'a'],
  ['i', 'e'],
  ['o', 'u'],
  ['u', 'o'],
];

function isVowel(ch: string): boolean {
  return 'aeiouy'.includes(ch);
}

function misspellingTiers(word: string): string[][] {
  const soundAlike: string[] = [];
  const doubling: string[] = [];
  const swaps: string[] = [];

  for (const [from, to] of PHONETIC_SUBS) {
    let start = 0;
    while (start < word.length) {
      const idx = word.indexOf(from, start);
      if (idx === -1) break;
      soundAlike.push(word.slice(0, idx) + to + word.slice(idx + from.length));
      start = idx + 1;
    }
  }
  if (word.endsWith('e') && word.length > 3) {
    soundAlike.push(word.slice(0, -1));
  } else if (word.length > 3) {
    soundAlike.push(`${word}e`);
  }

  for (let i = 0; i < word.length - 1; i++) {
    if (word[i] === word[i + 1]) {
      doubling.push(word.slice(0, i) + word.slice(i + 1));
    }
  }
  for (let i = 1; i < word.length; i++) {
    const ch = word[i];
    if (!isVowel(ch) && ch !== word[i - 1] && ch !== word[i + 1]) {
      doubling.push(word.slice(0, i + 1) + ch + word.slice(i + 1));
    }
  }

  for (let i = 0; i < word.length - 1; i++) {
    if (word[i] !== word[i + 1]) {
      swaps.push(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2));
    }
  }

  return [soundAlike, doubling, swaps];
}

const EXTRA_REAL_WORDS: ReadonlySet<string> = new Set([
  'cock', 'pin', 'amp', 'rote', 'chip', 'act', 'coop', 'pan', 'pat', 'pot', 'pet',
  'pit', 'put', 'pun', 'tan', 'tap', 'tip', 'top', 'tub', 'ton', 'ten', 'tin',
  'net', 'not', 'nut', 'nod', 'nap', 'nip', 'nop', 'cut', 'cot', 'cop', 'cap',
  'cab', 'cob', 'cub', 'bad', 'bed', 'bid', 'bud', 'bag', 'beg', 'big', 'bog',
  'bun', 'ban', 'bin', 'bat', 'bet', 'bit', 'but', 'dam', 'dim', 'dom', 'dum',
  'did', 'dad', 'dud', 'fan', 'fin', 'fun', 'fat', 'fit', 'fot', 'far', 'for',
  'fur', 'god', 'got', 'gut', 'get', 'gas', 'gap', 'gum', 'gun', 'guy', 'had',
  'has', 'hat', 'hit', 'hot', 'hut', 'hem', 'hen', 'hip', 'hop', 'hug', 'hum',
  'lad', 'lap', 'lip', 'lop', 'lot', 'let', 'lit', 'log', 'lug', 'mad', 'man',
  'map', 'mat', 'men', 'met', 'mix', 'mob', 'mom', 'mop', 'mud', 'mug', 'mum',
  'odd', 'off', 'old', 'one', 'opt', 'orb', 'ore', 'our', 'out', 'owe', 'owl',
  'own', 'pad', 'pal', 'paw', 'pay', 'pea', 'pee', 'peg', 'pep', 'per', 'pie',
  'pig', 'pop', 'pow', 'pro', 'pry', 'pub', 'pug', 'pup', 'pus', 'rad', 'rag',
  'ram', 'ran', 'rap', 'rat', 'raw', 'ray', 'red', 'rib', 'rid', 'rig', 'rim',
  'rip', 'rob', 'rod', 'rot', 'row', 'rub', 'rug', 'rum', 'run', 'rut', 'sad',
  'sag', 'sap', 'sat', 'saw', 'say', 'sea', 'see', 'set', 'sew', 'she', 'shy',
  'sin', 'sip', 'sir', 'sit', 'six', 'ski', 'sky', 'sly', 'sob', 'sod', 'son',
  'sop', 'sow', 'soy', 'spa', 'spy', 'sty', 'sub', 'sue', 'sum', 'sun', 'sup',
  'tab', 'tad', 'tag', 'tar', 'tat', 'tax', 'tea', 'tee', 'the', 'thy', 'tic',
  'tie', 'toe', 'tog', 'too', 'tor', 'tot', 'tow', 'toy', 'try', 'tug', 'tux',
  'two', 'urn', 'use', 'van', 'vat', 'vet', 'vex', 'via', 'vie', 'vow', 'wad',
  'wag', 'wan', 'war', 'was', 'wax', 'way', 'web', 'wed', 'wee', 'wet', 'who',
  'why', 'wig', 'win', 'wit', 'woe', 'wok', 'won', 'woo', 'wow', 'wry', 'yak',
  'yam', 'yap', 'yaw', 'yea', 'yen', 'yes', 'yet', 'yew', 'yin', 'yip', 'you',
  'yow', 'zag', 'zap', 'zed', 'zee', 'zen', 'zig', 'zip', 'zit', 'zoo',
  'shit', 'fuck', 'damn', 'hell', 'crap', 'piss', 'dick', 'slut', 'whore', 'bitch', 'ass',
]);

export function pickWrongSpellings(word: string, realWords: ReadonlySet<string>): string[] {
  const seen = new Set([word]);
  const wrongs: string[] = [];
  for (const tier of misspellingTiers(word)) {
    for (const cand of shuffle(tier)) {
      if (wrongs.length === 3) return wrongs;
      if (cand.length < 3 || seen.has(cand) || realWords.has(cand) || EXTRA_REAL_WORDS.has(cand)) continue;
      seen.add(cand);
      wrongs.push(cand);
    }
  }
  // Fallback safety if a very short word ran short of decoys
  for (let i = 0; wrongs.length < 3 && i < word.length; i++) {
    for (const v of ['a', 'e', 'i', 'o', 'u']) {
      if (wrongs.length === 3) break;
      const cand = word.slice(0, i) + v + word.slice(i + 1);
      if (cand.length >= 3 && !seen.has(cand) && !realWords.has(cand) && !EXTRA_REAL_WORDS.has(cand)) {
        seen.add(cand);
        wrongs.push(cand);
      }
    }
  }
  return wrongs;
}

function spellingPicture(emoji: string): HTMLElement {
  const f = document.createElement('figure');
  f.className = 'kv-clue';
  f.setAttribute('role', 'img');
  f.setAttribute('aria-label', 'A picture of the word to spell');
  f.innerHTML = `<span aria-hidden="true">${emoji.replace(/[\u20E3\uFE0F]/g, '')}</span>`;
  return f;
}

export const spellingBeeQuizGame: QuizGameDefinition = {
  id: 'spelling-bee',
  buildConfig(params) {
    const levels = getWordLevels();
    const rawLevel = params.get('level') || '1';
    const level = levels[rawLevel] ? rawLevel : '1';
    const words = levels[level] || [];
    const realWords = new Set(Object.values(levels).flat().map((w) => w.word));
    const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
    const tierNames: Record<string, string> = { '1': 'Starter', '2': 'Explorer', '3': 'Champion' };

    return {
      totalQuestions: 15,
      timePerQuestion: 20,
      mascot: '🐝',
      finishTitle: 'Quiz Complete!',
      bestTimeKey: `klg-spelling-bee-best-ms:${level}`,
      modeLabel: `Level ${level} · ${tierNames[level] || 'Starter'}`,
      infoText: `15 spelling words · Level ${level} · 20s per word`,
      instructions: hasSpeech
        ? 'Tap the speaker to hear the word, look at the picture, and choose the right spelling!'
        : 'Look at the picture clue and choose the right spelling!',
      spokenInstructions: 'Listen to the word and choose the right spelling.',
      modeGroups: [
        buildModeGroup('mode-links', 'level', '', params, [
          ['1', 'Level 1 · Starter'],
          ['2', 'Level 2 · Explorer'],
          ['3', 'Level 3 · Champion'],
        ]),
      ],
      generateQuestion(askedSet): QuizQuestion {
        const remaining = words.filter((w) => !askedSet.has(w.word));
        const pool = remaining.length ? remaining : words;
        const entry = pool[randomInt(0, pool.length - 1)] || pick(words);
        const wrongs = pickWrongSpellings(entry.word, realWords);
        return {
          visual: spellingPicture(entry.emoji),
          prompt: hasSpeech ? '🔊 Tap to hear the word' : entry.clue.charAt(0).toUpperCase() + entry.clue.slice(1),
          reviewPrompt: `${entry.emoji} ${entry.clue}`,
          explanation: `${entry.word} is spelled ${entry.word.split('').join('-')}.`,
          dedupeKey: entry.word,
          correctAnswer: entry.word,
          choices: shuffle([entry.word, ...wrongs]),
          speech: entry.word,
        };
      },
    };
  },
};
