/**
 * Names of authors: reads them as people type them, and writes them as APA 7 does.
 * A name is kept as "Last, First" or "Last, First, Jr."; a group, or somebody with one name, stands in full.
 */

import type { Reference } from '@postr/shared';
import { areTwoGroups, isGroup, isGroupTurnedAround, isLastWordOfGroup, isLegalForm, isOfCountry, withoutLegalForm } from './groups';

export const ET_AL = 'et al.';
/** "others" is how BibTeX files say it. */
const isEtAl = (name: string) => /^(?:et\.? al\.?|others)$/i.test(name);

/** Not in capitals: "Smith JR" is J. R. Smith. */
const JUNIOR = /^[JSjs]r\.?$/;
const NUMBER = /^(?:II|III|IV)$/;
const isSuffix = (word: string): boolean => JUNIOR.test(word) || NUMBER.test(word);
/** "Smith Jr." and "John Smith IV" end with one. "Ivanov IV" is I. V. Ivanov. */
const endsWithSuffix = (words: readonly string[]): boolean => JUNIOR.test(words.at(-1) ?? '') || (words.length > 2 && NUMBER.test(words.at(-1)!));
/** "J.", "J. A.", "JA", "J.-P.", "Yu. A.", and "m." for somebody who writes "mia paws". */
const INITIALS = /^(?:(?:\p{Lu}\p{Ll}?\.|\p{Lu})[ -]?){1,4}$|^\p{Ll}\.$/u;

/** What looks like initials at the end of a group's name: "Diabetes UK", "Catlab Research LLC". */
const NO_INITIALS = /^(?:UK|USA?|EU|UN|NZ|NHS|LLC|LLP|PLC|PBC)$/;

const wordsOf = (text: string): string[] => text.split(/\s+/).filter(Boolean);

interface PersonsName { last: string; given: string; suffix: string }

/** "World Bank" before a comma or initials is a group. "van der Bank" is a surname, and so is one word alone. */
const isGroupInFront = (words: string): boolean => !/^\p{Ll}/u.test(words) && isGroup(words);

/** Null for a name that stands in full. */
export function personsName(name: string): PersonsName | null {
  const [first = '', ...rest] = name.split(',').map((part) => part.trim()).filter(Boolean);
  const words = wordsOf(first);
  if (rest.length === 0 || rest.some(isLegalForm) || isGroupInFront(first)) return null;
  const isSuffixed = words.length > 1 && isSuffix(words.at(-1)!);
  // a number alone after the comma is the initials: "Ivanov, IV"
  const isLast = (part: string) => JUNIOR.test(part) || (rest.length > 1 && NUMBER.test(part));
  return {
    last: isSuffixed ? words.slice(0, -1).join(' ') : first,
    given: rest.filter((part) => !isLast(part)).join(' '),
    suffix: (isSuffixed && words.at(-1)) || rest.find(isLast) || '',
  };
}

const firstLetter = (word: string): string => /\p{L}/u.exec(word)?.[0] ?? '';

/** "John A." → "J. A.", "Jean-Paul" → "J.-P.", "JM" → "J. M."; "Maria de la" keeps its small words, "Yu." is short already. */
export function initialsOf(given: string): string {
  const words = wordsOf(given.replace(/\.(?=[^\s-])/g, '. '));
  return words
    .map((word, i) => {
      if (/^\p{Lu}{2,3}\.?$/u.test(word)) return [...word.replace('.', '')].map((letter) => `${letter}.`).join(' ');
      if (/^\p{L}{1,3}\.$/u.test(word) || (i > 0 && /^\p{Ll}{2,}$/u.test(word))) return word;
      return word.split('-').map(firstLetter).filter(Boolean).map((letter) => `${letter}.`).join('-');
    })
    .join(' ');
}

const withPeriod = (suffix: string): string => (/^[js]r$/i.test(suffix) ? `${suffix}.` : suffix);

/** "KIM J" and "J. A. KIM": where every word could be initials, the longest one is the surname, or the first of two as long. */
function inCapitals(words: readonly string[]): string | null {
  const surname = words.filter((word) => /^\p{Lu}{2,}$/u.test(word)).reduce((longest, word) => (word.length > longest.length ? word : longest), '');
  const at = words.indexOf(surname);
  return surname && words.length > 1 && !isGroup(words.join(' ')) ? `${surname}, ${words.filter((_word, i) => i !== at).join(' ')}` : null;
}

/** "Smith J. A." → "Smith, J. A.", "Smith J Jr" → "Smith, J, Jr"; null for a name without initials at its end. */
function surnameAndInitials(name: string): string | null {
  const all = wordsOf(name);
  const suffix = endsWithSuffix(all) ? all.slice(-1) : [];
  const words = all.slice(0, all.length - suffix.length);
  if (words.every((word) => INITIALS.test(word))) return inCapitals(words);
  let given = words.length;
  while (given > 0 && INITIALS.test(words[given - 1]!) && !JUNIOR.test(words[given - 1]!)) given -= 1;
  const [surname, initials] = [words.slice(0, given).join(' '), words.slice(given).join(' ')];
  // "Bank S" is a person, and "Diabetes UK" a group
  if (given === words.length || isGroupInFront(surname) || (NO_INITIALS.test(initials) && isGroup(name))) return null;
  return [surname, initials, ...suffix].join(', ');
}

/** Initials, a "Jr." and an "Inc." belong to the name before them, which a comma split off. */
function wholeNames(parts: readonly string[]): string[] {
  return parts.reduce<string[]>((names, part) => {
    const before = names.at(-1);
    const isInitials = INITIALS.test(part) && before !== undefined && !before.includes(',') && !isGroup(before) && !surnameAndInitials(before) && !areTwoGroups(before, part);
    return before !== undefined && (isInitials || isSuffix(part) || isLegalForm(part)) ? [...names.slice(0, -1), `${before}, ${part}`] : [...names, part];
  }, []);
}

/** "Smith, John, Jr." → "Smith, J., Jr." */
function apaName(name: string): string {
  const person = personsName(name);
  if (!person) return name.trim();
  return [person.last, initialsOf(person.given), withPeriod(person.suffix)].filter(Boolean).join(', ');
}

const ALL_NAMED = 20;

/** The authors in one line, '' without any. */
export function apaAuthors(authors: readonly string[]): string {
  const names = authors.filter((name) => !isEtAl(name)).map(apaName);
  const last = names.at(-1);
  if (!last) return '';
  // "World Health Organization and others" is how Google Scholar writes one group
  if (authors.some(isEtAl) && !(names.length === 1 && isGroup(last))) return `${names.join(', ')}, ${ET_AL}`;
  if (names.length > ALL_NAMED) return `${names.slice(0, ALL_NAMED - 1).join(', ')}, . . . ${last}`;
  return names.length === 1 ? last : `${names.slice(0, -1).join(', ')}, & ${last}`;
}

/** The editors of a chapter's book, who keep their names in their usual order: "A. Doe & B. Roe (Eds.)". */
export function apaEditors(editors: readonly string[]): string {
  const names = editors.map((name) => {
    const person = personsName(name);
    return person ? [`${initialsOf(person.given)} ${person.last}`.trim(), withPeriod(person.suffix)].filter(Boolean).join(', ') : name;
  });
  const last = names.at(-1);
  if (!last) return '';
  if (names.length === 1) return `${last} (Ed.)`;
  return `${names.slice(0, -1).join(', ')}${names.length > 2 ? ',' : ''} & ${last} (Eds.)`;
}

/** "Jane van Dyke" → "van Dyke, Jane", "Smith JA" → "Smith, JA", "Team, R Core" → "R Core Team". A group, a single name, or "Smith, Jane" stays. */
export function lastNameFirst(name: string): string {
  const parts = name.split(',').map((part) => wordsOf(part).join(' '));
  if (parts.length === 2 && isGroupTurnedAround(parts[0]!, parts[1]!)) return `${parts[1]} ${parts[0]}`;
  const all = wordsOf(parts.join(' '));
  const suffix = endsWithSuffix(all) ? all.slice(-1) : [];
  // "John Smith, Jr." has its surname last, like "John Smith Jr."
  const isInUsualOrder = parts.length === 1 || (parts.length === 2 && parts[1] === suffix[0]);
  const words = all.slice(0, all.length - suffix.length);
  if (!isInUsualOrder || words.length < 2 || isEtAl(name.trim())) return parts.join(', ');
  const withInitials = surnameAndInitials(words.join(' '));
  if (withInitials) return [withInitials, ...suffix].join(', ');
  if (isGroup(words.join(' ')) || all.includes('&')) return parts.join(', ');
  const small = words.findIndex((word, i) => i > 0 && /^\p{Ll}/u.test(word));
  const last = small > 0 ? small : words.length - 1;
  return [`${words.slice(last).join(' ')}, ${words.slice(0, last).join(' ')}`, ...suffix].join(', ');
}

/** "Smith, John, Jr.", "de la Cruz, Maria", "Velasco Rodríguez, María L.". "Smith J, Doe A" and "Jane Smith, John Doe" are two people. */
const isOnePerson = (list: string): boolean => {
  const [last = '', given = '', ...more] = list.split(',').map((part) => part.trim()).filter((part, i) => !JUNIOR.test(part) && (i < 2 || !NUMBER.test(part)));
  if (!given || more.length > 0 || areTwoGroups(last, given)) return false;
  // "Smith III, John" has a number where "Ivanov IV, Doe A" has initials
  const words = wordsOf(last);
  const surname = words.length > 1 && isSuffix(words.at(-1)!) && !surnameAndInitials(given) ? words.slice(0, -1).join(' ') : last;
  if (surnameAndInitials(surname)) return false;
  if (wordsOf(surname).length === 1 || /^\p{Ll}/u.test(surname)) return true;
  return !isGroup(surname) && wordsOf(given).slice(1).every((word) => INITIALS.test(word));
};

/** "and" as a word of its own: the names Andújar and Andò go on with a letter that `\b` takes for a mark. */
const AND_WORD = String.raw`(?:&|and(?!\p{L}))`;
const AND = new RegExp(String.raw`\s*,\s*${AND_WORD}\s*|\s+${AND_WORD}\s*|\s*&\s+`, 'iu');
const COMMA_AND = new RegExp(String.raw`,\s*${AND_WORD}`, 'iu');
const AND_IN_FRONT = new RegExp(String.raw`^\s*${AND_WORD}`, 'iu');

/** One group, whose name has an "and" or commas: "Johnson & Johnson", "National Academies of Sciences, Engineering, and Medicine". */
function isOneGroup(text: string): boolean {
  const name = withoutLegalForm(text);
  const parts = name.split(AND).flatMap((part) => part.split(',')).map((part) => part.trim()).filter(Boolean);
  const isWord = (part: string) => !part.includes(' ');
  // "WHO and UNICEF" are two
  if (parts.some((part) => INITIALS.test(part) || /^\p{Lu}{3,}$/u.test(part) || surnameAndInitials(part))) return false;
  if (parts.length === 1) return name !== text || isGroup(name);
  if (name.includes(',')) return isGroup(parts[0]!) && parts.slice(1).every(isWord) && COMMA_AND.test(name);
  // "World Health Organization and World Bank" are two: the first name has an end of its own
  if (parts.length === 2 && parts.every((part) => !isWord(part) && isGroup(part)) && isLastWordOfGroup(wordsOf(parts[0]!).at(-1)!)) return false;
  // "Ministry of Health and Long-Term Care" and "U.S. Food and Drug Administration" go on
  if (isOfCountry(name) && isGroup(parts.at(-1)!)) return true;
  return parts.every(isWord) || (isGroup(parts[0]!) && /\s(?:of|for)\s/i.test(parts[0]!)) || (parts.some(isGroup) && parts.every((part) => isWord(part) || isGroup(part)));
}

/** "Doe, A. (Ed.)", "Doe, A., & Roe, B. (Eds.)": the people in front are the editors. */
const EDITORS = /[\s,]*\(eds?\.?\)[\s.,]*$/i;
export const areEditors = (typed: string): boolean => EDITORS.test(typed);

/**
 * The authors in a line that somebody typed: "Smith J, Doe A", "Smith, J., & Doe, A.", "Jane Smith and John Doe",
 * "Smith, John; Doe, Alice", or the name of one group.
 */
export function namesIn(typed: string): string[] {
  const text = typed.replace(/\s+/g, ' ').replace(EDITORS, '').trim();
  if (!text) return [];
  if (text.includes(';')) return text.split(';').map((name) => name.replace(AND_IN_FRONT, '').trim()).filter(Boolean).map(lastNameFirst);
  if (isOneGroup(text)) return [text];
  const lists = text.split(AND).filter(Boolean);
  // "Doe, Jane and WHO"
  const standsAlone = (list: string) => !list.includes(',') && (isGroup(list) || areTwoGroups(list, ''));
  const areOnePersonEach = lists.every((list) => isOnePerson(list) || standsAlone(list));
  const namesOf = (list: string) => (areOnePersonEach ? [list] : wholeNames(list.split(',').map((part) => part.trim()).filter(Boolean)));
  return lists.flatMap(namesOf).map(lastNameFirst);
}

/**
 * The authors of a saved reference. One without a kind is from before December 25, 2026, or from the reader of a paste: its
 * names stand as somebody typed them, and the old form had made a new name at every comma: "Smith", "J.", "& Doe", "A.".
 */
export function savedAuthors({ kind, authors }: Pick<Reference, 'kind' | 'authors'>): readonly string[] {
  // a poster file that somebody edited can have anything here
  const saved = (Array.isArray(authors) ? authors : []).filter((name) => typeof name === 'string');
  if (kind) return saved;
  const names = saved.map((name) => name.replace(/[ ,]+$/, '')).filter(Boolean);
  return names.some((name) => name.includes(',')) ? names.map(lastNameFirst) : namesIn(names.join(', '));
}
