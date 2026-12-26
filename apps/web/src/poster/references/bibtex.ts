/** Reads the references of a BibTeX or BibLaTeX file, such as Zotero, Google Scholar and R write them. */
import type { Reference, ReferenceKind } from '@postr/shared';
import { JOURNAL_COMMANDS } from './astronomy';
import { dateFrom, readDate } from './dates';
import { addressIn, addressOf, articleNumber, importedReference, isShownAtMeeting, numbered, thesisIn, versioned, type FoundWork } from './imported';
import { asWritten, textOfLatex } from './latexText';
import { isGroup } from './groups';
import { ET_AL, isOneGroup, lastNameFirst } from './names';
import { preprintSiteIn } from './preprints';

type Fields = Map<string, string>;

/** Where each entry begins. An entry without its last brace ends where the next one begins. */
const ENTRY = /(?:^|[\n})])[ \t]*@[ \t]*([a-z][\w-]*)\s*[{(]/gi;
const FIELD = /([a-z][\w:.+-]*)\s*=\s*/iy;
const WORD = /[^\s,#{}"()]+/y;
const GAP = /\s*/y;

/** What a sticky pattern finds at a place. */
function foundAt(pattern: RegExp, text: string, at: number): RegExpExecArray | null {
  const here = new RegExp(pattern);
  here.lastIndex = at;
  return here.exec(text);
}
const afterGap = (text: string, at: number): number => at + (foundAt(GAP, text, at)?.[0].length ?? 0);

/** The place of the brace or the quotation mark that ends the value which begins at `from`. */
function endOfValue(text: string, from: number): number {
  const isQuoted = text[from] === '"';
  let depth = 0;
  for (let at = from + 1; at < text.length; at += 1) {
    const mark = text[at];
    if (mark === '\\') at += 1;
    else if (mark === '{') depth += 1;
    else if (depth === 0 && mark === (isQuoted ? '"' : '}')) return at;
    else if (mark === '}') depth -= 1;
  }
  return text.length;
}

/** {Cats}, "Cats", 2024, or a short name of the file, several of them joined with "#". */
function valueAt(text: string, from: number, shortNames: Fields): [value: string, end: number] {
  let value = '';
  let at = from;
  for (;;) {
    if (text[at] === '{' || text[at] === '"') {
      const end = endOfValue(text, at);
      value += text.slice(at + 1, end);
      at = end + 1;
    } else {
      const word = foundAt(WORD, text, at)?.[0] ?? '';
      value += shortNames.get(word.toLowerCase()) ?? word;
      at += word.length;
    }
    at = afterGap(text, at);
    if (text[at] !== '#') return [value, at];
    at = afterGap(text, at + 1);
  }
}

function fieldsOf(entry: string, shortNames: Fields): Fields {
  const fields: Fields = new Map();
  let at = 0;
  while (at < entry.length) {
    const field = foundAt(FIELD, entry, at);
    if (field) {
      const [value, end] = valueAt(entry, at + field[0].length, shortNames);
      if (!fields.has(field[1]!.toLowerCase())) fields.set(field[1]!.toLowerCase(), value.trim());
      at = end;
      // the comma between two fields is missing
      if (foundAt(FIELD, entry, at)) continue;
    }
    // to the next field: over the key of the entry, or over what nobody can read
    const comma = entry.indexOf(',', at);
    at = comma < 0 ? entry.length : afterGap(entry, comma + 1);
  }
  return fields;
}

const isOthers = (name: string): boolean => /^others$/i.test(name);

/** Many programs leave out the braces around a group. The "and" in "Centers for Nap Control and Prevention" goes on with its name. */
const withWholeGroups = (names: readonly string[]): string[] =>
  names.reduce<string[]>((whole, name) => {
    const before = whole.at(-1) ?? '';
    const isGoingOn = before && !/[{}]/.test(before + name) && !isOthers(name) && (isGroup(before) || isGroup(name)) && isOneGroup(`${before} and ${name}`.replace(/,$/, ''));
    return isGoingOn ? [...whole.slice(0, -1), `${before} and ${name}`] : [...whole, name];
  }, []);

/** "Smith, John and {Centers for Naps and Yarn} and others": an "and" inside braces belongs to a name. */
function namesOf(list: string): string[] {
  const names: string[] = [];
  let depth = 0;
  let from = 0;
  for (const { 0: mark, index } of list.matchAll(/\\.|[{}]|\s+and\s+/gis)) {
    if (mark === '{') depth += 1;
    else if (mark === '}') depth -= 1;
    else if (mark[0] !== '\\' && depth === 0) {
      names.push(list.slice(from, index));
      from = index + mark.length;
    }
  }
  const all = withWholeGroups([...names, list.slice(from)].map((name) => name.trim()).filter(Boolean));
  // J-STAGE writes "Taro YAMADA and Ken ITO"; no one has initials of four letters
  const surnamesAreInCapitals = all.some((name) => /^[^{,]+\s\p{Lu}{4,}$/u.test(name));
  return all.map((name) => (surnamesAreInCapitals ? name.replace(/^([^{,]+)\s(\p{Lu}{2,})$/u, '$2, $1') : name)).map(nameOf);
}

/** The parts of a name in BibLaTeX: "family=Berg, given=Jan, prefix=van den, useprefix=true". */
function nameOfParts(name: string): string {
  const part = (key: string): string => new RegExp(`(?:^|,)\\s*${key}\\s*=\\s*(\\{[^{}]*\\}|[^,]*)`, 'i').exec(name)?.[1]?.trim() ?? '';
  // "van den" is a word of its own, and "al-" is not
  const family = [part('prefix'), part('family')].filter(Boolean).join(' ').replace(/([-'’])\s/, '$1');
  return [family, part('given'), part('suffix')].filter(Boolean).join(', ');
}

/** A name in braces is the name of a group, and stands in full; EndNote ends such a name with a comma. */
function nameOf(name: string): string {
  if (isOthers(name)) return ET_AL;
  if (/(?:^|,)\s*family\s*=/i.test(name)) return textOfLatex(nameOfParts(name));
  if (/^[^{]+,$/.test(name)) return textOfLatex(name.slice(0, -1));
  const isInBraces = name.startsWith('{') && endOfValue(name, 0) === name.length - 1;
  if (isInBraces) return textOfLatex(name);
  // ScienceDirect marks a surname of two words: "Alejandro {Muestra Arrieta}"
  const [, first, last] = /^([^{},]+)\s\{([^{}]+\s[^{}]+)\}$/.exec(name) ?? [];
  return lastNameFirst(textOfLatex(last && !isGroup(last) ? `${last}, ${first}` : name));
}

const CHAPTERS = new Set(['incollection', 'inbook', 'inproceedings', 'conference', 'inreference', 'suppbook', 'suppcollection']);
const MEETINGS = new Set(['inproceedings', 'conference']);
const THESES = new Set(['phdthesis', 'mastersthesis', 'thesis']);
const REPORTS = new Set(['techreport', 'report']);
const BOOKS = new Set(['book', 'mvbook', 'collection', 'mvcollection', 'proceedings', 'reference']);
/** Kinds of works whose date has a month and a day in APA 7. */
const DATED = new Set(['misc', 'online', 'electronic', 'www', 'webpage', 'unpublished']);
/** Data and programs have their year alone, and these sites hold little else. */
const REPOSITORY = /^(?:(?:zenodo|figshare|dryad|mendeley data|harvard dataverse|github)\b|osf$)/i;
const SOFTWARE = '[Computer software]';
const IN_BRACKETS = new Map([['dataset', '[Data set]'], ['data', '[Data set]'], ['software', SOFTWARE]]);

/** An article without a journal stands alone. A book with a journal is how Scopus writes a chapter. */
function kindOf(type: string, container: string): ReferenceKind {
  if (!container) return 'whole';
  return type.endsWith('article') ? 'article' : CHAPTERS.has(type) || type === 'book' ? 'chapter' : 'whole';
}

/** "(Report No. 12)", "[Doctoral dissertation, Acme State University]", "(R package version 1.1-35) [Computer software]". */
function afterTitle(type: string, text: (name: string) => string): string {
  if (THESES.has(type)) return thesisIn(text('school') || text('institution') || text('university'), text('type') || type);
  if (REPORTS.has(type)) return numbered(text('type'), text('number'));
  const isPackage = /^R package version [\d.-]+/.exec(text('note'));
  if (isPackage) return `(${isPackage[0]}) ${SOFTWARE}`;
  const shownAt = isShownAtMeeting(text('type')) ? `[${text('type')}]` : '';
  return [versioned(text('version')), IN_BRACKETS.get(type) ?? shownAt].filter(Boolean).join(' ');
}

/** Pages, or the number that publishers give to an article without pages, each under its own name. */
function pagesOf(raw: (name: string) => string): string {
  const pages = asWritten(raw('pages'));
  const number = asWritten(['eid', 'articleno', 'article-number', 'art_number', 'elocation-id'].map(raw).find(Boolean) ?? '');
  // article 12 has the pages 12:1 to 12:25, or 1 to 13
  return number && (!pages || pages === number || /^(?:\w+:)?1\s*[-–]/.test(pages)) ? articleNumber(number) : pages;
}

function workOf(type: string, fields: Fields): FoundWork {
  const raw = (name: string): string => fields.get(name) ?? '';
  const text = (name: string): string => textOfLatex(raw(name));
  const first = (...names: string[]): string => names.map(text).find(Boolean) ?? '';
  const titled = (title: string, subtitle: string): string => (title && subtitle ? `${title}${/[.:?!]$/.test(title) ? '' : ':'} ${subtitle}` : title);

  const isOnArxiv = /^arxiv$/i.test(first('eprinttype', 'archiveprefix')) || /^arxiv:/i.test(text('eprint'));
  const preprintSite = isOnArxiv ? `arXiv:${text('eprint')}` : (preprintSiteIn(first('eprinttype', 'archiveprefix')) ?? '');
  const book = titled(text('booktitle'), text('booksubtitle'));
  const journalName = raw('journal') || raw('journaltitle');
  const journal = JOURNAL_COMMANDS.get(journalName.replace(/^\\/, '')) ?? (textOfLatex(journalName) || journalName.replace(/^\\/, ''));
  const container = (CHAPTERS.has(type) ? book || journal : journal || book)
    || preprintSite
    || (DATED.has(type) ? text('titleaddon') : '');
  const kind = kindOf(type, container);
  const source = text('howpublished');
  const meeting = kind === 'whole' ? [text('eventtitle'), text('venue')].filter(Boolean).join(', ') : '';
  const publisher = first('publisher', 'organization', THESES.has(type) ? '' : 'institution') || (addressIn(source) ? '' : source) || meeting;
  const isDated = (DATED.has(type) && !REPOSITORY.test(publisher)) || (kind === 'whole' && MEETINGS.has(type)) || /^(?:newspaper|magazine)$/i.test(text('entrysubtype'));
  const isInPress = [text('pubstate'), text('note')].some((words) => /^in ?press$/i.test(words));
  const date = raw('date') ? readDate(text('date')) : dateFrom(text('year') || (isInPress ? 'in press' : ''), text('month'), text('day'));
  return {
    kind,
    authors: namesOf(raw('author')),
    editors: namesOf(raw('editor')),
    date: isDated ? date.full : date.year,
    title: titled(text('title'), text('subtitle')),
    afterTitle: afterTitle(type, text),
    container,
    volume: kind === 'whole' && !BOOKS.has(type) ? '' : text('volume'),
    issue: REPORTS.has(type) ? '' : first('number', 'issue'),
    pages: pagesOf(raw),
    edition: text('edition'),
    publisher,
    doi: asWritten(raw('doi')),
    url: addressOf(asWritten(raw('url'))) || addressIn(asWritten(raw('howpublished'))) || addressIn(asWritten(raw('note'))),
  };
}

const SKIPPED = new Set(['comment', 'preamble']);

/** The works of the file in its order; those without a title are left out. */
export function parseBibtex(file: string): Reference[] {
  const text = file.replace(/\r\n?/g, '\n');
  // Mendeley writes "web_page"
  const begins = [...text.matchAll(ENTRY)].map((entry) => ({ type: entry[1]!.toLowerCase().replace(/[_-]/g, ''), at: entry.index, from: entry.index + entry[0].length }));
  const shortNames: Fields = new Map();
  const references: Reference[] = [];
  begins.forEach(({ type, from }, i) => {
    if (SKIPPED.has(type)) return;
    const fields = fieldsOf(text.slice(from, begins[i + 1]?.at), shortNames);
    if (type === 'string') fields.forEach((value, name) => shortNames.set(name, value));
    const reference = type === 'string' ? null : importedReference(workOf(type, fields));
    if (reference) references.push(reference);
  });
  return references;
}
