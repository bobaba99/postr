/** Tells works by the same authors from one year apart, as APA 7 does: "2023a", "2023b", "n.d.-a". */
import type { Reference } from '@postr/shared';
import { authorsOf, dateOf } from './apa';
import { inApaOrder } from './order';
import { partsOfPasted } from './pasted';

/** Without a letter of its own; a month can follow. */
const PLAIN_YEAR = /^(\d{4}|n\.d\.|in press)(?=$|,)/;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

const isPasted = (ref: Reference): boolean => Boolean(ref.rawText?.trim());

/** What two such works have in common, as the list prints it; '' for a work that needs no letter. */
function authorsAndYear(ref: Reference): string {
  const pasted = isPasted(ref) ? partsOfPasted(ref.rawText!) : null;
  if (isPasted(ref) && !pasted) return '';
  const authors = pasted ? pasted.authors : authorsOf(ref);
  const year = PLAIN_YEAR.exec(pasted ? pasted.year : dateOf(ref))?.[1];
  return authors && year ? `${authors.replace(/\.$/, '')} ${year}` : '';
}

/** The same list; a pasted entry keeps its words, and so do the works beside it. */
export function withYearLetters<T extends Reference>(references: readonly T[]): T[] {
  const groups = references.reduce((all, ref) => {
    const key = authorsAndYear(ref);
    return all.set(key, [...(all.get(key) ?? []), ref]);
  }, new Map<string, T[]>());
  const lettered = [...groups].flatMap(([key, group]) => {
    if (!key || group.length < 2 || group.some(isPasted)) return [];
    // a work that is twice in the list has one letter
    const titles = [...new Set(inApaOrder(group).map(({ title }) => title))];
    if (titles.length < 2) return [];
    return group.map((ref): [T, T] => {
      const letter = LETTERS[titles.indexOf(ref.title)] ?? '';
      return [ref, { ...ref, year: dateOf(ref).replace(PLAIN_YEAR, (year) => `${year}${/\d/.test(year) ? '' : '-'}${letter}`) }];
    });
  });
  const withLetter = new Map(lettered);
  return references.map((ref) => withLetter.get(ref) ?? ref);
}
