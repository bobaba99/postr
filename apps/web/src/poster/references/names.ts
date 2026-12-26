/**
 * Names of authors: reads them as people type them, and writes them as APA 7 does.
 * A name is kept as "Last, First" or "Last, First, Jr."; a group, or somebody with one name, stands in full.
 */

import type { Reference } from '@postr/shared';
import { areGroupsOfTheirOwn, areTwoGroups, canGoOn, isGroup, isGroupTurnedAround, isLegalForm, isOfCountry, withoutLegalForm } from './groups';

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

/** Small words that begin a surname. Many families write them with a capital letter: "Maria Da Silva", "Eva Van Damme". */
const SMALL = /^\p{Ll}/u;
const SMALL_IN_CAPITALS = /^(?:D(?:a|e|el|ella|i|os|u)|El|Al|L[ae]|V[ao]n|Ó|Ní)$/;
/** In Vietnam "Van" and "Le" are middle names: "Anh Van Nguyen". */
const OF_VIETNAM = /^(?:nguyen|tran|pham|hoang|huynh|phan|vu|vo|dang|bui|ngo|duong|dinh|truong|trinh|le|ly|do|ho)$/;
const plainLetters = (word: string): string => word.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/\p{M}/gu, '');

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
  const isOfVietnam = OF_VIETNAM.test(plainLetters(words.at(-1)!));
  const small = words.findIndex((word, i) => i > 0 && (SMALL.test(word) || (!isOfVietnam && SMALL_IN_CAPITALS.test(word))));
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

const partsOf = (list: string): string[] => list.split(',').map((part) => part.trim()).filter(Boolean);
const isWord = (part: string): boolean => !part.includes(' ');

/** One group, whose name has an "and" or commas: "Johnson & Johnson", "National Academies of Sciences, Engineering, and Medicine". */
export function isOneGroup(text: string): boolean {
  const name = withoutLegalForm(text);
  const lists = name.split(AND);
  const parts = lists.flatMap(partsOf);
  const [first = '', last = ''] = [parts[0], parts.at(-1)];
  // "WHO and UNICEF" are two
  if (parts.some((part) => INITIALS.test(part) || /^\p{Lu}{3,}$/u.test(part) || surnameAndInitials(part))) return false;
  if (parts.length === 1) return name !== text || isGroup(name);
  if (areGroupsOfTheirOwn(first, last)) return false;
  if (name.includes(',')) {
    // in "Department of Health and Doe, Jane" the comma comes behind the "and"
    const isList = lists.length === 2 && partsOf(lists[1]!).length === 1 && (canGoOn(first) || COMMA_AND.test(name));
    return isList && isGroup(first) && parts.slice(1, -1).every(isWord) && (isWord(last) || isGroup(last));
  }
  // "Ministry of Health and Long-Term Care" and "U.S. Food and Drug Administration" go on
  return (isOfCountry(name) && isGroup(last)) || parts.every(isWord) || canGoOn(first) || (parts.some(isGroup) && parts.every((part) => isWord(part) || isGroup(part)));
}

/** "Doe, A. (Ed.)", "Doe, A., & Roe, B. (Eds.)": the people in front are the editors. */
const EDITORS = /[\s,]*\(eds?\.?\)[\s.,]*$/i;
export const areEditors = (typed: string): boolean => EDITORS.test(typed);

/** "Doe, Jane and WHO" */
const standsAlone = (list: string): boolean => !list.includes(',') && (isGroup(list) || areTwoGroups(list, ''));

/** "Doe, Jane, Smith, John, & Roe, Bob": every surname stands first, as the last person shows. Null for any other list. */
function allTurnedAround(lists: readonly string[]): string[] | null {
  const people = lists.map((list) => {
    // "Smith, John and Sutopo and Doe, Jane": an "and" between each
    if (isOnePerson(list) || standsAlone(list) || (lists.length > 2 && isWord(list))) return [list];
    const parts = partsOf(list);
    // initials show by themselves where a name ends, also beside "III" and single names
    const areWords = parts.every((part) => !INITIALS.test(wordsOf(part)[0]!));
    const pairs = parts.flatMap((part, i) => (i % 2 ? [`${parts[i - 1]}, ${part}`] : []));
    return lists.length > 1 && parts.length % 2 === 0 && areWords && pairs.every(isOnePerson) ? pairs : [];
  });
  return people.every((list) => list.length > 0) ? people.flat() : null;
}

/** MLA and Chicago turn around the first person alone: "Doe, Jane A., John Smith, and Bob Roe". Null for any other list. */
function firstTurnedAround(lists: readonly string[]): string[] | null {
  const [last = '', given = '', ...others] = lists.flatMap(partsOf);
  const [name = '', ...more] = wordsOf(given);
  const isInUsualOrder = (other: string) => wordsOf(other).length > 1 && !surnameAndInitials(other);
  // "Catlab, Jane Doe, and Bob Roe" begins with a company, and "Jane Doe, Catlab, and Bob Roe" has one behind a person
  const isTurned = !INITIALS.test(name) && more.every((word) => INITIALS.test(word)) && (isWord(last) || SMALL.test(last) || more.length > 0);
  const isFirst = lists[0]!.includes(',') && isTurned && isOnePerson(`${last}, ${given}`);
  return isFirst && others.every(isInUsualOrder) ? [`${last}, ${given}`, ...others] : null;
}

const AND_OTHERS = /[\s,]+et\.? al\.?$/i;

/**
 * The authors in a line that somebody typed: "Smith J, Doe A", "Smith, J., & Doe, A.", "Jane Smith and John Doe",
 * "Smith, John; Doe, Alice", or the name of one group.
 */
export function namesIn(typed: string): string[] {
  const text = typed.replace(/\s+/g, ' ').replace(EDITORS, '').trim();
  if (!text) return [];
  if (text.includes(';')) return text.split(';').map((name) => name.replace(AND_IN_FRONT, '').trim()).filter(Boolean).map(lastNameFirst);
  if (AND_OTHERS.test(text)) return [...namesIn(text.replace(AND_OTHERS, '')), ET_AL];
  if (isOneGroup(text)) return [text];
  const lists = text.split(AND).filter(Boolean);
  const names = allTurnedAround(lists) ?? firstTurnedAround(lists) ?? lists.flatMap((list) => wholeNames(partsOf(list)));
  return names.map(lastNameFirst);
}

/**
 * The authors of a saved reference. One without a kind is from before December 25, 2026, or from the reader of a paste: its
 * names stand as somebody typed them, and the old form had made a new name at every comma: "Smith", "J.", "& Doe", "A.".
 */
export function savedAuthors({ kind, authors }: Pick<Reference, 'kind' | 'authors'>): readonly string[] {
  // a poster file that somebody edited can have anything here
  const saved = (Array.isArray(authors) ? authors : []).filter((name) => typeof name === 'string').map((name) => wordsOf(name).join(' '));
  if (kind) return saved;
  const names = saved.map((name) => name.replace(/[ ,]+$/, '')).filter(Boolean);
  return names.some((name) => name.includes(',')) ? names.map(lastNameFirst) : namesIn(names.join(', '));
}
