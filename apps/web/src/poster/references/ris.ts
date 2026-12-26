/** Reads the references of a RIS file, such as Zotero, EndNote and the sites of publishers write them. */
import type { Reference, ReferenceKind } from '@postr/shared';
import { DOI } from './apa';
import { readDate } from './dates';
import { addressOf, articleNumber, importedReference, numbered, thesisIn, versioned, type FoundWork } from './imported';
import { lastNameFirst } from './names';

/** The lines of one work, "TI  - Cats at rest" as ["TI", "Cats at rest"], in the order of the file. */
type Lines = Array<[tag: string, value: string]>;

/** A blog's entries are articles to APA 7, and a book series holds chapters. */
const ARTICLES = new Set(['JOUR', 'JFULL', 'EJOU', 'INPR', 'MGZN', 'NEWS', 'ABST', 'BLOG']);
const CHAPTERS = new Set(['CHAP', 'ECHAP', 'SER', 'ENCYC', 'DICT']);
const BOOKS = new Set(['BOOK', 'EBOOK', 'EDBOOK']);
const MEETINGS = new Set(['CONF', 'CPAPER']);
/** Works of these types name their site in T2. */
const SITES = new Set(['ELEC', 'WEB', 'GEN', 'UNPB']);
/** Kinds of works whose date has a month and a day in APA 7. */
const DATED = new Set([...SITES, 'MGZN', 'NEWS', 'BLOG', 'ENCYC']);
const IN_BRACKETS: Record<string, string> = { DATA: '[Data set]', COMP: '[Computer software]' };

/** The lines of each work, which `TY` begins. A line without a tag goes on with the one above. */
function worksIn(file: string): Lines[] {
  const works: Lines[] = [];
  for (const line of file.split(/\r\n?|\n/)) {
    const [, tag, value = ''] = /^\s*([A-Z][A-Z0-9])\s+-\s*(.*)$/.exec(line) ?? [];
    const work = works.at(-1);
    const above = work?.at(-1);
    if (tag === 'TY') works.push([[tag, value.trim()]]);
    else if (tag) work?.push([tag, value.trim()]);
    else if (above) above[1] = `${above[1]} ${line.trim()}`.trim();
  }
  return works;
}

const NAMES = ['AU', 'A1', 'A2', 'A3', 'ED'];
/** Zotero writes people as "Doe, Jane", and a group without a comma. */
const hasPeopleWithCommas = (works: readonly Lines[]): boolean => works.some((lines) => lines.some(([tag, value]) => NAMES.includes(tag) && /,\s*\S/.test(value)));

/** EndNote ends the name of a group with a comma: "Acme Institute,". */
function nameOf(name: string, peopleHaveCommas: boolean): string {
  if (/,\s*$/.test(name)) return name.replace(/[\s,]+$/, '');
  const isGroup = peopleHaveCommas && !name.includes(',') && !/^\p{Lu}\./u.test(name);
  return isGroup ? name : lastNameFirst(name);
}

function kindOf(type: string, container: string): ReferenceKind {
  if (!container) return 'whole';
  return ARTICLES.has(type) ? 'article' : CHAPTERS.has(type) || MEETINGS.has(type) ? 'chapter' : 'whole';
}

/** "Fel. Lett.", "Fel Lett" and "FL" are short for "Feline Letters". */
function isShortFor(short: string, name: string): boolean {
  const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word && !/^(?:of|the|and|for|in|on)$/.test(word));
  const [few, all] = [wordsOf(short), wordsOf(name)];
  const begins = (word: string, short: string) => word.startsWith(short.slice(0, 2));
  return short.includes('.') || few.join('') === all.map((word) => word[0]).join('') || (begins(all[0] ?? '', few[0] ?? '') && few.every((word) => all.some((full) => begins(full, word))));
}

function workOf(lines: Lines, peopleHaveCommas: boolean): FoundWork {
  const all = (...tags: string[]): string[] => lines.filter(([tag, value]) => tags.includes(tag) && value).map(([, value]) => value);
  /** By the order of the tags: the full name of a journal comes before its short one, wherever they stand in the file. */
  const first = (...tags: string[]): string => tags.flatMap((tag) => all(tag))[0] ?? '';

  const type = first('TY').toUpperCase();
  const isMeeting = MEETINGS.has(type);
  const [second, journal] = [first('T2'), first('JO', 'JA', 'J2')];
  // T2 is the full name of the journal, or the title of a special issue, whose journal ScienceDirect puts into JO
  const journalInFull = first('JF') || (second && journal && !isShortFor(journal, second) ? journal : second || journal);
  const container = ARTICLES.has(type) ? journalInFull
    : isMeeting ? first('C3', 'BT', 'T2', 'JF', 'JO')
    : CHAPTERS.has(type) ? first('BT', 'T2', 'JF', 'JO')
    : SITES.has(type) ? second : '';
  const kind = kindOf(type, container);
  const named = (name: string): string => nameOf(name, peopleHaveCommas);
  const authors = all('AU', 'A1').map(named);
  const editors = all('ED', ...(kind === 'chapter' || authors.length === 0 ? ['A2'] : [])).map(named);
  const [from, to, date] = [first('SP'), first('EP'), readDate(first('PY', 'Y1', 'DA'))];
  // the year alone stands in PY, and the day in DA
  const day = readDate(first('DA'));
  const full = day.year === date.year && day.full.length > date.full.length ? day.full : date.full;
  const [publisher, address] = [first('PB'), all('UR', 'L2', 'LK').map(addressOf).find(Boolean) ?? ''];
  const report = type === 'RPRT' ? numbered(first('M3'), first('SN', 'M1')) : '';
  // EndNote keeps the version of a program in the field of the edition
  const program = type === 'COMP' ? [versioned(first('ET')), IN_BRACKETS[type]].filter(Boolean).join(' ') : '';
  return {
    kind,
    authors: type === 'EDBOOK' ? [] : authors,
    editors: type === 'EDBOOK' ? [...authors, ...editors] : editors,
    date: DATED.has(type) || (isMeeting && kind === 'whole') ? full : date.year,
    title: first('TI', 'T1', 'CT', ...(kind === 'whole' ? ['BT'] : [])),
    afterTitle: type === 'THES' ? thesisIn(publisher, first('M3')) : report || program || IN_BRACKETS[type],
    container,
    // of a web page EndNote writes the year of the visit there
    volume: kind === 'whole' && !BOOKS.has(type) ? '' : first('VL'),
    issue: kind === 'whole' ? '' : first('IS'),
    pages: from ? [from, ...(to && to !== from ? [to] : [])].join('-') : articleNumber(first('C7', 'AR')),
    edition: type === 'COMP' ? '' : first('ET'),
    publisher: type === 'THES' ? '' : publisher,
    doi: first('DO') || (DOI.exec(first('M3'))?.[0] ?? ''),
    url: address,
  };
}

/** The works of the file in its order; those without a title are left out. */
export function parseRis(file: string): Reference[] {
  const works = worksIn(file);
  const peopleHaveCommas = hasPeopleWithCommas(works);
  return works.flatMap((lines) => importedReference(workOf(lines, peopleHaveCommas)) ?? []);
}
