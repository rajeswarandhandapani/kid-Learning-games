export interface TamilVowelDef {
  tamil: string;
  sound: string;
  short: boolean;
  pair: string | null;
}

export interface TamilConsonantDef {
  tamil: string;
  base: string;
  sound: string;
  group: 'hard' | 'soft' | 'middle';
}

export interface TamilUyirmeiDef {
  tamil: string;
  base: string;
  mei: string;
  vowel: string;
  sound: string;
  short: boolean;
}

export interface TamilNumberDef {
  value: number;
  tamil: string;
  numeral: string;
}

export interface TamilLetterInfo {
  kind: 'vowel' | 'consonant' | 'uyirmei' | 'aytham';
  tamil: string;
  sound: string;
  base?: string;
  mei?: string;
  vowel?: string;
  short?: boolean;
  pair?: string | null;
  group?: string;
}

export interface TamilWordEntry {
  tamil: string;
  english: string;
  emoji: string;
  cat: string;
}

export interface KlgTamilGlobal {
  VOWELS: readonly TamilVowelDef[];
  CONSONANTS: readonly TamilConsonantDef[];
  AYTHAM: { tamil: string; sound: string };
  VOWEL_SIGNS: readonly string[];
  UYIRMEI: readonly TamilUyirmeiDef[];
  NUMBERS: readonly TamilNumberDef[];
  letters(word: string): string[];
  info(letter: string): TamilLetterInfo | null;
  parts(letter: string): { mei?: string; vowel?: string; single?: string } | null;
  shuffle<T>(list: readonly T[]): T[];
  pick<T>(list: readonly T[]): T;
  sample<T>(list: readonly T[], n: number): T[];
}

export interface KlgTamilAudioGlobal {
  say(text: string): Promise<boolean>;
  play(text: string): Promise<boolean>;
  blend(letter: string): Promise<boolean>;
  sequence(texts: readonly string[], gap?: number): Promise<boolean>;
  has(text: string): boolean;
  canSay(text: string): boolean;
  stop(): void;
  tamilVoice(): SpeechSynthesisVoice | null;
}

declare const TAMIL_WORDS: ReadonlyArray<TamilWordEntry> | undefined;

export function klgTamil(): KlgTamilGlobal | undefined {
  return (window as unknown as { KlgTamil?: KlgTamilGlobal }).KlgTamil;
}

export function klgTamilAudio(): KlgTamilAudioGlobal | undefined {
  return (window as unknown as { KlgTamilAudio?: KlgTamilAudioGlobal }).KlgTamilAudio;
}

export function klgTamilWords(): ReadonlyArray<TamilWordEntry> {
  return typeof TAMIL_WORDS !== 'undefined' && Array.isArray(TAMIL_WORDS) ? TAMIL_WORDS : [];
}
