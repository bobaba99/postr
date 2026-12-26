/**
 * An entry that somebody pasted keeps every word. When it is written in APA style, its journal and its volume become
 * italic, or the title of a work that stands alone: a paste brings the words without them. Whatever the words leave open
 * stays upright, since the reader of the paste may take a publisher for a journal.
 */
import type { Reference } from '@postr/shared';
import { italic, joined, ONLINE_FIRST, titleAndRest, upright, type CitationPiece } from './apa';
import { PREPRINT_SITES } from './preprints';

type Span = [from: number, to: number];

/** "(2024).", "(2024, May 1).", "(n.d.).": the period after it is APA's own. */
const DATE = /\((\d{4}[a-z]?(?:[,/–-][^()]*)?|n\.d\.(?:-[a-z])?|in press(?:-[a-z])?)\)\. ?/;
/**
 * From the volume to the end: ", 14(3), 88–91. https://doi.org/…". In "Res. 14, 88–91" another style put the volume before,
 * and a year alone is none: "Estimates for adults, 2019."
 */
const FROM_VOLUME =
  /(?<!\d), (?!(?:19|20)\d\d\.?(?: |$))(\d+[A-Za-z]?|\d+[–-]\d+(?=[ ,(]))(?: ?\([^()]+\))?(?:, (?:Article |pp?\. ?)?[A-Za-z]{0,4}\d[\w.‐-―−-]*(?:, ?\d[\w‐-―−-]*)*)?\.?(?: (?:https?:|doi|10\.\d|Retrieved |[[(]).*)?$/i;

const SENTENCE_END = /[.?!]["'”’)\]]? /g;
/** Up to three words, each with a capital letter, as "Front.", "Lancet Infect." or "of the Natl." in the short name of a journal. */
const isPartOfShortName = (words: string): boolean => /^(?:(?:\p{Lu}\S*|of|the|and|&|in|for|on|de) ){0,2}\p{Lu}[^\s?!"”’)\]]*\. $/u.test(words);
/** "Psychol." ends with a period, and "B" or "of Sleep" are no name in themselves. */
const isUnfinished = (words: string): boolean => /\.$|^\p{Ll}|^\p{Lu}$/u.test(words);

/** Small letters, without the marks at its end. */
const bare = (text: string): string => text.toLowerCase().replace(/[.?!\s]+$/, '');

/** Where the journal's name begins in "Cats at rest. Front. Psychol.": behind the title, which the reader of the paste may know. */
function beginOfJournal(source: string, ref: Reference): number {
  const [text, title, journal] = [bare(source), bare(ref.title ?? ''), bare(ref.journal ?? '')];
  if (journal && text.endsWith(journal)) return text.length - journal.length;
  const begins = [0, ...[...source.matchAll(SENTENCE_END)].map((end) => end.index + end[0].length)];
  const behindTitle = title && text.startsWith(title) ? begins.find((begin) => begin > title.length) : undefined;
  let last = begins.length - 1;
  // a short name goes on to the left, sentence by sentence
  const goesOn = () => last > 0 && isPartOfShortName(source.slice(begins[last - 1], begins[last]));
  const isShort = isUnfinished(source.slice(begins[last])) || (goesOn() && !source.slice(begins[last - 1], begins[last]).trim().includes(' '));
  while (isShort && goesOn() && begins[last] !== behindTitle) last -= 1;
  // the title looks like a part of the name: nobody can tell where it ends
  return last > 0 ? begins[last]! : -1;
}

/** "In A. Doe & B. Roe (Eds.), Handbook of rest (2nd ed., pp. 101–120)." */
const IN_BOOK = /[.?!]["'”’)\]]? In (?:.+? (\(Eds?\.)[^()]*\), )?/;
const WITH_PAGES = / \([^()]*\bpp?\. ?[A-Za-z]?\d/;
const WITH_EDITION = / \([^()]*\b(?:ed|Vols?)\./;

function bookOfChapter(rest: string, known: string): Span | null {
  const chapter = IN_BOOK.exec(rest);
  if (!chapter) return null;
  const from = chapter.index + chapter[0].length;
  const words = rest.slice(from);
  const isKnown = known !== '' && words.toLowerCase().startsWith(known.toLowerCase());
  // "Naps. In search of sleep. Acme Press." has a title of two sentences
  const end = WITH_PAGES.exec(words) ?? (chapter[1] ? (WITH_EDITION.exec(words) ?? /(?<!\b(?:Vol|No))\.(?: |$)/.exec(words)) : null);
  return end ? [from, from + end.index] : isKnown ? [from, from + known.length] : null;
}

/** "Naps in cats. bioRxiv.", "Naps in cats [Doctoral dissertation, Acme State University].", "Naps in cats (2nd ed.).": the title. */
const STANDS_ALONE = [
  new RegExp(String.raw`^(.+?)(?: (?:\([^()]*\)|\[[^[\]]*\]))*(?:\.|(?<=[?!])) (?:${PREPRINT_SITES.map((site) => site.replace('.', '\\.')).join('|')})\b`),
  /^(.+?)(?: \([^()]*\))* \[[^[\]]*\b(?:dissertation|thesis|data ?set|software|app|poster|presentation|paper|film|video|podcast)\b[^[\]]*\]/i,
  /^(.+?) \([^()]*(?:\b(?:ed|No|Vols?)\.|\bVersion \d)[^()]*\)\. /,
];

/** Which letters of the words after the date are italic. */
function italicsIn(rest: string, date: string, ref: Reference): Span[] {
  const [title, journal] = [ref.title?.trim() ?? '', ref.journal?.trim() ?? ''];
  const book = bookOfChapter(rest, journal);
  if (book) return [book];

  const volume = FROM_VOLUME.exec(rest);
  if (volume) {
    const from = beginOfJournal(rest.slice(0, volume.index), ref);
    const number = volume.index + ', '.length;
    return from < 0 ? [] : [[from, volume.index], [number, number + volume[1]!.length]];
  }

  const online = rest.indexOf(`. ${ONLINE_FIRST}`);
  const end = online < 0 && /in press/.test(date) && journal ? rest.toLowerCase().lastIndexOf(`${journal.toLowerCase()}.`) + journal.length : online;
  if (end > journal.length) {
    const from = beginOfJournal(rest.slice(0, end), ref);
    return from < 0 ? [] : [[from, end]];
  }

  if (IN_BOOK.test(rest)) return [];
  const alone = STANDS_ALONE.map((pattern) => pattern.exec(rest)?.[1]).find(Boolean);
  if (alone) return [[0, alone.length]];
  // the reader of the paste found a title and no journal
  const [name] = titleAndRest(title);
  return name && !journal && rest.toLowerCase().startsWith(name.toLowerCase()) ? [[0, name.length]] : [];
}

/** Null for an entry that nobody pasted. */
export function pastedReference(ref: Reference): CitationPiece[] | null {
  const text = ref.rawText?.replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const date = DATE.exec(text);
  const begin = date ? date.index + date[0].length : text.length;
  const rest = text.slice(begin);
  const slanted = date ? italicsIn(rest, date[1]!, ref) : [];
  const ends = [0, ...slanted.map(([, to]) => to)];
  return joined([
    upright(text.slice(0, begin)),
    ...slanted.flatMap(([from, to], i) => [upright(rest.slice(ends[i], from)), italic(rest.slice(from, to))]),
    upright(rest.slice(ends.at(-1))),
  ]);
}

/** The words before the date, the date, and the words after it, for the order of the list. */
export function partsOfPasted(text: string): { authors: string; year: string; title: string } | null {
  const date = DATE.exec(text);
  return date && { authors: text.slice(0, date.index).trim(), year: date[1]!, title: text.slice(date.index + date[0].length) };
}
