/** The numbers of an entry as APA 7 writes them: "88–91", "Article e87445", "2nd ed.". */
import { yearFirst } from './dates';

/** One end of a range: "88", "S12", "e1", "12:25", "1246.e12", "iv". */
const END = /^(?:[A-Za-z]{0,3}\d+[A-Za-z]{0,2}(?:[.:][A-Za-z]{0,3}\d+)*|[ivxlc]+)$/;
const HYPHEN = String.raw`\s*(?:-+|[‐-―−])\s*`;
/** From the first letter of a number on: a try from every letter would take minutes for a very long one. */
const JOINED = new RegExp(String.raw`(?<![^\s,()‐-―−-])[^\s,()‐-―−-]+(?:${HYPHEN}[^\s,()‐-―−-]+)+`, 'g');

/** The second number of "783-92" is 792. */
function inFull(from: string, to: string): string {
  const whole = from.slice(0, -to.length) + to;
  return /^\d{3,}$/.test(from) && /^\d+$/.test(to) && to.length < from.length && Number(whole) > Number(from) ? whole : to;
}

/** "88--91, 95" → "88–91, 95". A hyphen between anything but two numbers belongs to a name: "6-B", "ENEURO.0123-21.2021". */
export const withDashes = (numbers: string): string =>
  numbers.replace(JOINED, (joined) => {
    const ends = joined.split(new RegExp(HYPHEN));
    if (!ends.every((end) => END.test(end))) return joined.replace(/--+/g, '-');
    return ends.length === 2 ? `${ends[0]}–${inFull(ends[0]!, ends[1]!)}` : ends.join('–');
  });

/** "e87445", "bmj.n123", "CD001234" and numbers from five digits on count the articles of a journal without pages. "S12" is a page. */
const ARTICLE_NUMBER = /^(?:(?:[a-z]+\.)?[a-z]+\d+|[A-Z]*\d{5,}|[A-Z]{2,}[.-][\w.-]*\d)$/;

/** "pp. 45--67" → "45–67"; a small "p" before a number is no part of it, a capital one is: "P542". */
export function pagesOf(pages: string): string {
  const range = withDashes(pages.replace(/^(?:[Pp]{1,2}\.\s*|pp?\s+|pp?(?=\d))/, ''));
  // Google Scholar writes a work of one page as "436--436"
  const [from = '', to, ...more] = range.split('–');
  const numbers = from === to && more.length === 0 ? from : range;
  return ARTICLE_NUMBER.test(numbers) ? `Article ${numbers}` : numbers;
}
export const isArticle = (pages: string): boolean => /^article\b/i.test(pages);

/** "Vol. 14" → "14", "No. 3" and "(3)" → "3": APA puts its own marks around them. */
export const volumeOf = (typed: string): string => withDashes(typed.replace(/^vol(?:ume|s?\.)?\s*(?=\d|[IVXLC]+$)/i, ''));
/** "Supplement_1" and "Suppl 1" → "Suppl. 1", "3_suppl" → "3 Suppl." */
const withShortSupplement = (issue: string): string =>
  /supp/i.test(issue) ? issue.replace(/_/g, ' ').replace(/\bsupp(?:l(?:ement)?)?(?![a-z])\.?\s*/i, 'Suppl. ').trim() : issue;
export const issueOf = (typed: string): string =>
  withShortSupplement(withDashes(typed.replace(/^\(([^()]*)\)$/, '$1').replace(/^(?:issue|no\.?|number)\s*(?=\d)/i, '')));

/** "14(3)" and "31 Suppl 1" in the field of the volume hold the issue as well. */
const WITH_ISSUE = /^([^\s()]+)\s*(?:\(([^()]+)\)|[\s_](supp.*))$/i;
export function volumeAndIssue(volume: string, issue: string): [volume: string, issue: string] {
  const [, number = '', inParentheses, supplement] = WITH_ISSUE.exec(volumeOf(volume)) ?? [];
  const found = inParentheses ?? supplement ?? '';
  return number && (!issue || issue === found) ? [number, found] : [volume, issue];
}

/** "2021, August 8-11" → "2021, August 8–11", "2019-2021" → "2019–2021", "June 9, 2021" → "2021, June 9", "In press" → "in press" */
export const datesOf = (date: string): string => yearFirst(date.replace(/^\(([^()]*)\)$/, '$1')).replace(/^in press$/i, 'in press').replace(/^n\.?\s?d\.?$/i, 'n.d.').replace(/^(\d{4}|.*\p{L} \d{1,2})\s*(?:-+|[‐-―−])\s*(\d{4}|(?:\p{L}+ )?\d{1,2})$/u, (all, from: string, to: string) =>
  // "2021-08" is a month
  /^\d{4}$/.test(from) === /^\d{4}$/.test(to) ? `${from}–${to}` : all);

const NUMBER_WORDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const ordinal = (n: number): string => `${n}${(n % 100 > 10 && n % 100 < 14 ? '' : ['', 'st', 'nd', 'rd'][n % 10]) || 'th'}`;

/** "2", "2nd ed", "2. Aufl." and "Second edition" → "2nd ed." */
export function editionOf(text: string): string {
  const words = text.replace(/[\s,]*\b(?:edition|edn?|aufl(?:age)?)\b\.?/i, '').trim();
  const number = NUMBER_WORDS.indexOf(words.toLowerCase()) + 1 || Number(/^(\d+)(?:st|nd|rd|th)?\.?$/i.exec(words)?.[1]);
  return words && `${number ? ordinal(number) : words.replace(/^revised$/i, 'Rev.')} ed.`;
}
