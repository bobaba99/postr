/**
 * Finds what a poster is about in the words of its title: a title about cats gets the cats. The words are listed in
 * topicWords.ts.
 *
 * 1. Whole words count, in the singular or the plural. A hyphen is a space, and accents make no difference.
 * 2. The longest phrase takes its words first, and each word of the title counts once: "solar cell" is physics, so its
 *    "cell" is no cell under a microscope. "Root cause" is a misleading phrase, so its "root" is no plant.
 * 3. A word typed in capitals is an abbreviation: a CAT scan is no cat, and DNA is found in capitals only. A title or a
 *    part of it that is typed in capitals from end to end says nothing about that, so there every word counts.
 * 4. A subject gets 3 points for each strong word and 1 for each hint. The most points win; a tie goes to the subject
 *    that is listed first.
 */
import type { TopicId } from '@postr/shared';
import { GRAVE_WORDS, HARMLESS_PHRASES, MISLEADING_PHRASES, SUBJECTS } from './topicWords';
import type { Subject } from './topicWords';

const STRONG_POINTS = 3;
const HINT_POINTS = 1;

/** Above this share of capitals the whole title was typed in capitals; "mRNA" may still bring a small letter in. */
const MOSTLY_CAPITALS = 0.8;

/** So was a row of three words when one of them is long. "NASA NSIDC DAAC" is a row of abbreviations: all short. */
const WORDS_IN_A_ROW = 3;
const LONG_WORD = /\p{Lu}{6}/u;

const ALL_SUBJECTS = Object.values(SUBJECTS);

/** Made on first use and kept: reading the lists takes about a hundred times as long as reading a title. */
let subjectWords: WordIndex | undefined;
let graveWords: WordIndex | undefined;

/** The topic a title is about; 'any' when it names none that has a drawing. */
export function topicFromTitle(title: string): TopicId {
  const read = readTitle(title);
  const subject = subjectOf(read);
  const part = subject?.narrower?.find(({ words }) => words.test(read.text));
  return part?.topic ?? subject?.topic ?? 'any';
}

/** True for a title about grave illness, death or violence: such a poster opens on the Quiet look. */
export function isGraveTitle(title: string): boolean {
  graveWords ??= makeIndex([HARMLESS_PHRASES, GRAVE_WORDS]);
  return keywordsIn(readTitle(title), graveWords).some(({ list }) => list === GRAVE_WORDS);
}

/** The subject with the most points; undefined when the title names none. */
function subjectOf(title: Title): Subject | undefined {
  subjectWords ??= makeIndex([MISLEADING_PHRASES, ...ALL_SUBJECTS.flatMap(({ strong, hints }) => [strong, hints])]);
  const named = keywordsIn(title, subjectWords);
  const wordsFrom = (list: string) => named.filter((keyword) => keyword.list === list).length;
  const points = ALL_SUBJECTS.map(
    ({ strong, hints }) => STRONG_POINTS * wordsFrom(strong) + HINT_POINTS * wordsFrom(hints),
  );
  const most = Math.max(...points);
  return most > 0 ? ALL_SUBJECTS[points.indexOf(most)] : undefined;
}

// ── Reading a title ──

/** Where a word or a phrase stands in a title. */
interface Place {
  start: number;
  end: number;
}

interface Title {
  /** As `plain` writes it. */
  text: string;
  words: readonly Place[];
  /** The parts typed in capitals from end to end: the whole title, a few rows of words, or none. */
  inCapitals: readonly Place[];
}

interface Found extends Place {
  keyword: Keyword;
}

/** One way of writing for titles and lists: no accents, straight quotes, one space for any row of spaces and dashes. */
const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\s\-\u2010-\u2014\u2212]+/g, ' ');

const wordsIn = (text: string) => [...text.matchAll(/[\p{L}\p{N}]+/gu)];

const placeOf = (found: RegExpExecArray): Place => ({ start: found.index, end: found.index + found[0].length });

function readTitle(title: string): Title {
  const text = plain(title);
  return { text, words: wordsIn(text).map(placeOf), inCapitals: partsInCapitals(text) };
}

/** "SLEEP AND MEMORY: a diary study" has one such part. */
function partsInCapitals(text: string): Place[] {
  const count = (pattern: RegExp) => text.match(pattern)?.length ?? 0;
  if (count(/\p{Lu}/gu) > MOSTLY_CAPITALS * count(/\p{L}/gu)) return [{ start: 0, end: text.length }];
  return [...text.matchAll(/[^\p{Ll}]+/gu)].filter(([row]) => isTypedInCapitals(row)).map(placeOf);
}

function isTypedInCapitals(row: string): boolean {
  const words = wordsIn(row).filter(([word]) => /\p{Lu}{2}/u.test(word));
  return words.length >= WORDS_IN_A_ROW && LONG_WORD.test(row);
}

/** The different keywords of a title, each word of it taken by the longest phrase it belongs to. */
function keywordsIn(title: Title, index: WordIndex): Keyword[] {
  const taken: Found[] = [];
  for (const next of candidatesIn(title, index).sort(longestFirst)) {
    if (taken.every((other) => next.end <= other.start || next.start >= other.end)) taken.push(next);
  }
  return [...new Set(taken.map(({ keyword }) => keyword))];
}

/** More words, then more letters. The alphabet settles the rest, so that a title always gets the same answer. */
function longestFirst(one: Found, other: Found): number {
  const [a, b] = [one.keyword.text, other.keyword.text];
  return b.split(' ').length - a.split(' ').length || b.length - a.length || Number(a > b) - Number(a < b);
}

/** Every keyword in a title, also one that shares a word with another. */
function candidatesIn({ text, words, inCapitals }: Title, { bySpelling, longest }: WordIndex): Found[] {
  return words.flatMap(({ start }, first) =>
    words.slice(first, first + longest).flatMap((last) => {
      const typed = text.slice(start, last.end);
      const everyWordCounts = inCapitals.some((part) => part.start <= start && last.end <= part.end);
      return asListed(typed, last.start - start)
        .flatMap((spelling) => bySpelling.get(spelling) ?? [])
        .filter((keyword) => everyWordCounts || capitalsFit(typed, keyword.text))
        .map((keyword) => ({ keyword, start, end: last.end }));
    }),
  );
}

/** How the lists may write what was typed: in full, or cut short with a star anywhere in its last word. */
function asListed(typed: string, lastWord: number): string[] {
  const small = typed.toLowerCase();
  const cuts = Array.from({ length: small.length - lastWord + 1 }, (_, letters) => lastWord + letters);
  return [small, ...cuts.map((cut) => `${small.slice(0, cut)}*`)];
}

/** "DNA" is found in capitals only; "cat" is found in "Cat", and not in "CAT" or "CATs". */
function capitalsFit(typed: string, keyword: string): boolean {
  if (keyword === keyword.toLowerCase()) return /[a-z]/.test(typed.replace(/s+$/, ''));
  return [...keyword].every((letter, i) => letter === letter.toLowerCase() || letter === typed[i]);
}

// ── Reading the lists ──

interface Keyword {
  text: string;
  /** The list it stands in. */
  list: string;
}

interface WordIndex {
  /** Keywords by every spelling they are found in, in small letters. */
  bySpelling: ReadonlyMap<string, readonly Keyword[]>;
  /** The number of words in the longest phrase, counted the way a title's words are. */
  longest: number;
}

function makeIndex(lists: readonly string[]): WordIndex {
  const keywords = lists.flatMap(keywordsOf);
  const bySpelling = new Map<string, Keyword[]>();
  for (const keyword of keywords) {
    for (const spelling of spellingsOf(keyword.text)) {
      bySpelling.set(spelling, [...(bySpelling.get(spelling) ?? []), keyword]);
    }
  }
  return { bySpelling, longest: Math.max(...keywords.map(({ text }) => wordsIn(text).length)) };
}

function keywordsOf(list: string): Keyword[] {
  const texts = plain(list.replace(/\n/g, '|')).split('|').map((text) => text.trim());
  return texts.filter(Boolean).map((text) => ({ text, list }));
}

/** The singular and the plural; a word that ends in s, a digit or a star is found as it stands. */
function spellingsOf(keyword: string): string[] {
  const small = keyword.toLowerCase();
  if (/[s\d*]$/.test(keyword)) return [small];
  if (/[^aeiou]y$/.test(keyword)) return [small, `${small.slice(0, -1)}ies`];
  return [small, `${small}s`, `${small}es`];
}
