/** The order of an APA 7 list: by author, letter by letter, then by year, then by title. */
import type { Reference } from '@postr/shared';
import { dateOf } from './apa';
import { MONTHS } from './dates';
import { initialsOf, namesIn, personsName, savedAuthors } from './names';
import { partsOfPasted } from './pasted';

const LETTERS = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/** Spaces and marks do not count: "De Vries" stands after "Dean". */
const letters = (text: string): string => text.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();

interface Place {
  /** Surname and initials of each author, the title of an entry without one, or the words of a pasted entry in another style. */
  begin: readonly string[];
  year: string;
  title: string;
}

/** "A nap in the sun" stands at its nap, and "The Editors of Naps" at their first word. "An J, Roe B" are two people. */
const withoutArticle = (text: string): string => text.replace(/^\W*(?:a|an|the)\s+(?!\p{Lu}[\p{Lu}-]{0,2}[,.])/iu, '');
const titleKey = (title: string): string => letters(withoutArticle(title));

/** The surname counts before the initials: "Brown, J." stands before "Browning, A.". */
function nameKeys(name: string): string[] {
  const person = personsName(name);
  return person ? [letters(person.last), letters(initialsOf(person.given))] : [titleKey(name), ''];
}

const beginKeys = (names: readonly string[], title: string): string[] => (names.length > 0 ? names.flatMap(nameKeys) : [titleKey(title), '']);

/** A pasted entry stands where its own first words put it, since these are what people see. */
function placeOf(ref: Reference): Place {
  const text = ref.rawText?.trim() ?? '';
  const pasted = partsOfPasted(text);
  const authors = savedAuthors(ref);
  const place = { year: (pasted?.year ?? dateOf(ref)).toLowerCase(), title: titleKey(pasted?.title ?? ref.title ?? '') };
  if (pasted) return { ...place, begin: beginKeys(pasted.authors.includes(',') ? namesIn(pasted.authors) : [], pasted.authors || pasted.title) };
  // in another style it begins with the authors, as the reader of the paste found them, or with a number or a title
  const first = letters(ref.authors?.[0] ?? '');
  const isByOthers = text && !(first && letters(text).startsWith(first));
  if (isByOthers) return { ...place, begin: withoutArticle(text).split(/\s+/).map(letters).filter(Boolean) };
  return { ...place, begin: beginKeys(authors.length > 0 ? authors : (ref.editors ?? []), ref.title ?? '') };
}

const monthNumber = (name: string): number => MONTHS.findIndex((month) => month.toLowerCase() === name) + 1;

/** "2021, May 1" → 202105, and "2021" → 202100. Undated entries come first, and entries in press last. */
function dateKey(date: string): number {
  if (/in press/.test(date)) return Infinity;
  const [, year, month = ''] = /(\d{4})[a-z]?(?:, (\p{L}+))?/u.exec(date) ?? [];
  return year ? Number(year) * 100 + monthNumber(month) : -Infinity;
}

function compare(a: Place, b: Place): number {
  for (let i = 0; i < Math.min(a.begin.length, b.begin.length); i += 1) {
    const order = LETTERS.compare(a.begin[i]!, b.begin[i]!);
    if (order) return order;
  }
  // nothing comes before something: one author alone stands before the same author with others
  if (a.begin.length !== b.begin.length) return a.begin.length - b.begin.length;
  const [from, to] = [dateKey(a.year), dateKey(b.year)];
  if (from !== to) return from < to ? -1 : 1;
  // the same month: "May 2" before "May 10", and "2020a" before "2020b"; or else by title
  return LETTERS.compare(a.year, b.year) || LETTERS.compare(a.title, b.title);
}

/** A new list; entries that nothing tells apart keep their order. */
export function inApaOrder<T extends Reference>(references: readonly T[]): T[] {
  return references.map((ref) => ({ ref, place: placeOf(ref) })).sort((a, b) => compare(a.place, b.place)).map(({ ref }) => ref);
}
