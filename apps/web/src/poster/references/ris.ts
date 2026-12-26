/** Reads the references of a RIS file, such as Zotero, EndNote and the sites of publishers write them. */
import type { Reference, ReferenceKind } from '@postr/shared';
import { DOI } from './apa';
import { readDate } from './dates';
import { addressOf, articleNumber, importedReference, isShownAtMeeting, numbered, thesisIn, versioned, type FoundWork } from './imported';
import { isGroup } from './groups';
import { lastNameFirst, personsName } from './names';

/** The lines of one work, "TI  - Cats at rest" as ["TI", "Cats at rest"], in the order of the file. */
type Lines = Array<[tag: string, value: string]>;

/** A blog's entries are articles to APA 7, and a book series holds chapters. */
const ARTICLES = new Set(['JOUR', 'JFULL', 'EJOUR', 'EJOU', 'INPR', 'MGZN', 'NEWS', 'ABST', 'BLOG']);
const CHAPTERS = new Set(['CHAP', 'ECHAP', 'SER', 'ENCYC', 'DICT']);
const BOOKS = new Set(['BOOK', 'EBOOK', 'EDBOOK']);
const MEETINGS = new Set(['CONF', 'CPAPER']);
/** Works of these types name their site in T2. */
const SITES = new Set(['ELEC', 'WEB', 'GEN', 'UNPB']);
/** Kinds of works whose date has a month and a day in APA 7. */
const DATED = new Set([...SITES, 'MGZN', 'NEWS', 'BLOG', 'ENCYC']);
const SOFTWARE = '[Computer software]';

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
const namesOf = (lines: Lines): string[] => lines.filter(([tag, value]) => NAMES.includes(tag) && value).map(([, value]) => value);
/** Zotero writes people as "Doe, Jane", and a group without a comma. */
const hasPeopleWithCommas = (names: readonly string[]): boolean => names.some((name) => name.includes(',') && personsName(name) !== null);
/** A file that somebody put together can hold the works of a program that writes "Jane Doe", too. */
const hasPeopleWithoutCommas = (names: readonly string[]): boolean => names.length > 1 && names.every((name) => !name.includes(',') && !isGroup(name));

/** EndNote ends the name of a group with a comma: "Acme Institute,". */
function nameOf(name: string, peopleHaveCommas: boolean): string {
  if (/,\s*$/.test(name)) return name.replace(/[\s,]+$/, '');
  const standsInFull = peopleHaveCommas && !name.includes(',') && !/^\p{Lu}\./u.test(name);
  return standsInFull ? name : lastNameFirst(name);
}

function kindOf(type: string, container: string): ReferenceKind {
  if (!container) return 'whole';
  return ARTICLES.has(type) ? 'article' : CHAPTERS.has(type) || MEETINGS.has(type) ? 'chapter' : 'whole';
}

function workOf(lines: Lines, peopleHaveCommas: boolean): FoundWork {
  const all = (...tags: string[]): string[] => lines.filter(([tag, value]) => tags.includes(tag) && value).map(([, value]) => value);
  /** By the order of the tags: the full name of a journal comes before its short one, wherever they stand in the file. */
  const first = (...tags: string[]): string => tags.flatMap((tag) => all(tag))[0] ?? '';

  const type = first('TY').toUpperCase();
  // a poster or a talk stands alone, and its meeting is the source
  const isShown = type === 'SLIDE' || (MEETINGS.has(type) && isShownAtMeeting(first('M3')));
  const isMeeting = MEETINGS.has(type) && !isShown;
  const second = first('T2');
  // T2 is the full name of the journal. For ScienceDirect it is the title of a special issue, and the journal stands in JO
  const isSpecialIssue = all('UR').some((address) => address.includes('sciencedirect.com')) && first('JO');
  const journalInFull = first('JF') || (isSpecialIssue ? first('JO') : second || first('JO', 'JA', 'J2'));
  const container = ARTICLES.has(type) ? journalInFull
    : isMeeting ? first('C3', 'BT', 'T2', 'JF', 'JO')
    : CHAPTERS.has(type) ? first('BT', 'T2', 'JF', 'JO')
    : SITES.has(type) ? second : '';
  const kind = kindOf(type, container);
  const named = (name: string): string => nameOf(name, peopleHaveCommas);
  const authors = all('AU', 'A1').map(named);
  // of a book by its editors Zotero writes the editor of the series into A2
  const editorsToo = BOOKS.has(type) && first('A3') ? 'A3' : 'A2';
  const editors = all('ED', ...(kind === 'chapter' || authors.length === 0 ? [editorsToo] : [])).map(named);
  const [from, to, date] = [first('SP'), first('EP'), readDate(first('PY', 'Y1', 'DA'))];
  // the year alone stands in PY, and the day in DA; EndNote writes "June 9" there
  const written = first('DA');
  const day = readDate(/\d{4}/.test(written) ? written : `${written} ${date.year}`);
  const full = day.year === date.year && day.full.length > date.full.length ? day.full : date.full;
  const [publisher, address] = [first('PB'), all('UR', 'L2', 'LK').map(addressOf).find(Boolean) ?? ''];
  const report = type === 'RPRT' ? numbered(first('M3'), first('SN', 'M1')) : '';
  // EndNote keeps the version of a program in the field of the edition
  const isDigital = type === 'COMP' || type === 'DATA';
  const program = isDigital ? [versioned(first('ET')), type === 'COMP' ? SOFTWARE : '[Data set]'].filter(Boolean).join(' ') : '';
  const presentation = isShown && first('M3') ? `[${first('M3')}]` : '';
  return {
    kind,
    authors: type === 'EDBOOK' ? [] : authors,
    editors: type === 'EDBOOK' ? [...authors, ...editors] : editors,
    date: DATED.has(type) || isShown || (isMeeting && kind === 'whole') ? full : date.year,
    title: first('TI', 'T1', 'CT', ...(kind === 'whole' ? ['BT'] : [])),
    afterTitle: type === 'THES' ? thesisIn(publisher, first('M3')) : report || program || presentation,
    container,
    // of a web page EndNote writes the year of the visit there
    volume: kind === 'whole' && !BOOKS.has(type) ? '' : first('VL'),
    issue: kind === 'whole' ? '' : first('IS'),
    pages: from ? [from, ...(to && to !== from ? [to] : [])].join('-') : articleNumber(first('C7', 'AR')),
    edition: isDigital ? '' : first('ET'),
    publisher: type === 'THES' ? '' : isShown ? [second || publisher, first('CY')].filter(Boolean).join(', ') : publisher,
    doi: first('DO') || (DOI.exec(first('M3'))?.[0] ?? ''),
    url: address,
  };
}

/** The works of the file in its order; those without a title are left out. */
export function parseRis(file: string): Reference[] {
  const works = worksIn(file);
  const peopleHaveCommas = hasPeopleWithCommas(works.flatMap(namesOf));
  return works.flatMap((lines) => importedReference(workOf(lines, peopleHaveCommas && !hasPeopleWithoutCommas(namesOf(lines)))) ?? []);
}
