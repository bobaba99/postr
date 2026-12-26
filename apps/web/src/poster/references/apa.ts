/** Writes a reference as APA 7 does: author, date, title, source, link. Rules: docs/features/2026-12-25-references-in-apa-7.md. */
import type { Reference, ReferenceKind } from '@postr/shared';
import { apaAuthors, apaEditors, savedAuthors } from './names';
import { datesOf, editionOf, isArticle, issueOf, pagesOf, volumeAndIssue, volumeOf } from './numbers';

/** A run of an entry. */
export interface CitationPiece {
  text: string;
  italic: boolean;
}

/** Every line of an entry below its first one stands this far in, as a share of the letters: on the poster and in PowerPoint. */
export const HANGING_INDENT = 1.5;

export const upright = (text: string): CitationPiece => ({ text, italic: false });
export const italic = (text: string): CitationPiece => ({ text, italic: true });
export const textOf = (pieces: readonly CitationPiece[]): string => pieces.map(({ text }) => text).join('');

/** Without empty pieces, and with one piece for neighbors of one kind. */
export const joined = (pieces: readonly CitationPiece[]): CitationPiece[] =>
  pieces.reduce<CitationPiece[]>((all, piece) => {
    const before = all.at(-1);
    if (!piece.text) return all;
    return before?.italic === piece.italic ? [...all.slice(0, -1), { ...before, text: before.text + piece.text }] : [...all, piece];
  }, []);

/** A poster file that somebody edited can have a number here. */
const clean = (text: string | undefined): string => String(text ?? '').replace(/\s+/g, ' ').trim();

/** Ends with one period. A question mark or an exclamation point takes its place. The mark stands inside a closing quotation mark. */
function sentence(pieces: readonly CitationPiece[]): CitationPiece[] {
  const text = textOf(pieces);
  if (!text) return [];
  if (/[.?!]["'”’]?$/.test(text)) return [...pieces];
  const last = pieces.at(-1)!;
  // the second one of a pair: "A nail of 5"" has one that is no quotation mark
  const isQuoted = last.text.endsWith('”') || (last.text.endsWith('"') && text.split('"').length % 2 === 1);
  return isQuoted ? [...pieces.slice(0, -1), { ...last, text: `${last.text.slice(0, -1)}.${last.text.slice(-1)}` }] : [...pieces, upright('.')];
}

/** What stands in the place of the pages while an article waits for its issue. */
export const ONLINE_FIRST = 'Advance online publication';

/** Where in a journal: ", 14(3), 88–91". */
export interface PlaceInJournal { journal: string; volume: string; issue: string; pages: string }

/**
 * Before December 25, 2026 the journal's field was the only place for the rest: "Journal of Rest, 14(3), 88-91", or
 * "Journal of Rest, vol. 14, no. 3, pp. 88-91". A year is neither a volume nor an issue.
 */
const YEAR = String.raw`(?:19|20)\d\d\b`;
const WITH_THE_REST = new RegExp(
  String.raw`^(?<journal>.*?[^\s,\d])(?<comma>,)?\s+(?<vol>vol(?:ume|\.)?\s*)?(?<volume>(?!${YEAR})\d+[A-Z]?)` +
    String.raw`(?:\s*(?:\(|,\s*(?:no|issue)\.?\s*)(?<issue>(?!${YEAR})[^(),]*\d[^(),]*)\)?)?` +
    String.raw`(?:\s*[,:]\s*(?:pp?\.?\s*)?(?<pages>[A-Z]?\d[\w‐-―-]*))?\.?$`,
  'i',
);

export function placeInJournal(ref: Reference): PlaceInJournal {
  const [inVolume, inIssue] = volumeAndIssue(clean(ref.volume), clean(ref.issue));
  const place = { journal: clean(ref.journal), volume: inVolume, issue: inIssue, pages: clean(ref.pages) };
  const typed = place.volume || place.issue || place.pages ? null : WITH_THE_REST.exec(place.journal);
  if (!typed) return place;
  const { journal = '', comma, vol, volume = '', issue = '', pages = '' } = typed.groups!;
  // a number can belong to the name: "Advances in Neural Information Processing Systems 34", "Handbook of naps, ch. 4, 101-120"
  return issue || (pages && (comma || vol)) ? { journal, volume, issue, pages } : place;
}

function inJournal(ref: Reference): CitationPiece[] {
  const { journal, volume, issue, pages } = placeInJournal(ref);
  const isOnlineFirst = pages.toLowerCase().startsWith(ONLINE_FIRST.toLowerCase());
  const parts = [
    [italic(journal)],
    [italic(volumeOf(volume)), upright(issue && `(${issueOf(issue)})`)],
    [upright(isOnlineFirst ? '' : pagesOf(pages))],
  ].map(joined).filter((part) => part.length > 0);
  const place = sentence(parts.flatMap((part, i) => (i > 0 ? [upright(', '), ...part] : part)));
  return isOnlineFirst ? [...place, upright(` ${ONLINE_FIRST}.`)] : place;
}

/** "The sleeping cat (2nd ed.) [Poster]": the edition, the number and what the work is stand upright after its title, or in its place. */
const NUMBERED = String.raw`\barxiv:|\b(?:ed|no|vols?)\.|\bedition\b|\d(?:st|nd|rd|th) edn?\b|\b(?:version|report|paper|publication|document) [\w-]*\d`;
const AFTER_TITLE = new RegExp(String.raw`((?:\s*(?:\([^()]*(?:${NUMBERED})[^()]*\)|\[[^[\]]+\]))+)\.?$`, 'i');

export function titleAndRest(title: string): [title: string, rest: string] {
  const rest = AFTER_TITLE.exec(title);
  return rest ? [title.slice(0, rest.index), rest[1]!.trim()] : [title, ''];
}
/** "(Second Edition, Vol. 1)" → "(2nd ed., Vol. 1)". The "Ed." of "(D. Webb, Ed.)" is a person. */
const withShortEdition = (rest: string): string => rest.replace(/[^\s(),][^(),]*\s(?:edition|edn?)\b\.?/gi, editionOf);

const standsAlone = (title: string): CitationPiece[] => {
  const [name, rest] = titleAndRest(title);
  return sentence([italic(name), upright([name && rest && ' ', withShortEdition(rest)].join(''))]);
};

/** "In A. Doe & B. Roe (Eds.), *Handbook of rest* (2nd ed., pp. 101–120)." */
function inBook(ref: Reference): CitationPiece[] {
  const [book, rest] = titleAndRest(clean(ref.journal));
  if (!book) return [];
  const editors = apaEditors(ref.editors ?? []);
  const page = pagesOf(clean(ref.pages));
  const pages = isArticle(page) ? page : page && `${/[–,]/.test(page) ? 'pp.' : 'p.'} ${page}`;
  const volume = clean(ref.volume) && `Vol. ${volumeOf(clean(ref.volume))}`;
  const where = [withShortEdition(rest).replace(/^\(|\)$/g, ''), volume, pages].filter(Boolean).join(', ');
  return sentence([upright(`In ${editors && `${editors}, `}`), italic(book), upright(where && ` (${where})`)]);
}

export const DOI = /\b10\.\d{4,9}\/\S+/;

/**
 * "10.1037/x", "DOI: 10.1037/x" or "https://doi.org/10.1037/x". The address of a publisher's page is no DOI: more can stand
 * behind the one inside it, as in ".../10.3389/fcat.2020.01234/full".
 */
export const isDoi = (link: string): boolean => /^(?:https?:\/\/)?(?:dx\.|www\.)?(?:doi(?:\.org\/|:?\s*))?10\.\d{4,9}\//i.test(link);

/** A DOI as a link, or else the web address. No period follows: it would become part of the link. */
export function linkOf(ref: Reference): string {
  const [doi, url] = [clean(ref.doi), clean(ref.url)];
  const found = DOI.exec(doi) ?? (/^https?:\/\/(?:dx\.)?doi\.org\//i.test(url) ? DOI.exec(url) : null);
  if (found) return `https://doi.org/${found[0].replace(/[.,;]+$/, '')}`;
  return url || (/^https?:\/\//i.test(doi) ? doi : '');
}

/** An entry from before kinds: with a journal it is an article, and without one it stands alone. */
export const kindOf = (ref: Reference): ReferenceKind => ref.kind ?? (clean(ref.journal) ? 'article' : 'whole');

/** An edited book has its editors in the place of its authors: "Doe, A., & Roe, B. (Eds.)." */
function editorsInFront(editors: readonly string[]): string {
  const names = apaAuthors(editors);
  return names && `${names} (${editors.length > 1 ? 'Eds.' : 'Ed.'})`;
}

/** What stands before the date: the authors, or the editors of a whole book. */
export const authorsOf = (ref: Reference): string =>
  apaAuthors(savedAuthors(ref)) || (kindOf(ref) === 'chapter' ? '' : editorsInFront(ref.editors ?? []));
export const dateOf = (ref: Reference): string => datesOf(clean(ref.year)) || 'n.d.';

export function apaReference(ref: Reference): CitationPiece[] {
  const kind = kindOf(ref);
  const authors = authorsOf(ref);
  const by = sentence([upright(authors)]);
  const date = [upright(`(${dateOf(ref)}).`)];
  const title = kind === 'whole' ? standsAlone(clean(ref.title)) : sentence([upright(clean(ref.title))]);
  const publisher = clean(ref.publisher);
  const parts = [
    ...(authors || title.length === 0 ? [by, date, title] : [title, date]),
    kind === 'article' ? inJournal(ref) : kind === 'chapter' ? inBook(ref) : [],
    // named once where the publisher is the author, and left out for an article, as in APA 7
    kind === 'article' || publisher.toLowerCase() === authors.toLowerCase() ? [] : sentence([upright(publisher)]),
    [upright(linkOf(ref))],
  ].map(joined).filter((part) => part.length > 0);
  return joined(parts.flatMap((part, i) => (i > 0 ? [upright(' '), ...part] : part)));
}
