/** Makes a reference of what a BibTeX or RIS file says about a work. */
import { nanoid } from 'nanoid';
import type { Reference, ReferenceKind } from '@postr/shared';
import { ONLINE_FIRST } from './apa';
import { withoutHtml } from './htmlText';
import { editionOf } from './numbers';
import { doiOfPreprint, preprintSiteIn, preprintSiteOf } from './preprints';

export interface FoundWork {
  kind: ReferenceKind;
  authors: string[];
  editors: string[];
  date: string;
  title: string;
  /** What APA prints upright after the title of a work that stands alone: "(Report No. 12)", "[Data set]". */
  afterTitle?: string;
  /** The journal, the book that a chapter is in, or the site of a web page. */
  container: string;
  volume: string;
  issue: string;
  pages: string;
  edition: string;
  publisher: string;
  doi: string;
  url: string;
}

/** An article that is online before its issue: SAGE writes "0", Wiley "n/a", IEEE "PP", others "ahead-of-print". */
const WAITS_FOR_ISSUE = /^(?:0|n\/a|pp|ahead.of.print|online.?first|in press|forthcoming)$/i;
/** IEEE's pages of such an article, beside an empty volume. */
const NO_PAGES_YET = /^1\s*-+\s*1$/;

const inFieldsWithoutHtml = (work: FoundWork): FoundWork => ({
  ...work, ...Object.fromEntries(Object.entries(work).map(([field, value]) => [field, Array.isArray(value) ? value.map(withoutHtml) : withoutHtml(value ?? '')])),
});

/** Without HTML, and without the words that some publishers and databases add to a number. */
function tidied(found: FoundWork): FoundWork {
  const work = inFieldsWithoutHtml(found);
  const isWaiting = WAITS_FOR_ISSUE.test(work.volume) || (!work.volume && NO_PAGES_YET.test(work.pages));
  // Google Scholar's words for a journal that it does not know
  const container = work.container.replace(/^\(no title\)$/i, '');
  return {
    ...work,
    kind: container ? work.kind : 'whole',
    container,
    // Frontiers writes "Volume 12 - 2021", and Web of Science "3, SI" and "88+"
    volume: isWaiting ? '' : work.volume.replace(/^vol(?:ume|\.)?\s*(\S+)(?:\s+-\s+\d{4})?$/i, '$1'),
    issue: isWaiting ? '' : work.issue.replace(/,?\s*\bSI$/, ''),
    pages: isWaiting && work.kind === 'article' ? ONLINE_FIRST : work.pages.replace(/\+$/, ''),
  };
}

/** A preprint stands alone, and its site is the source. APA 7 gives its year only. */
function asPreprint(work: FoundWork): FoundWork {
  const site = preprintSiteIn(work.container) ?? (work.kind === 'whole' ? (preprintSiteIn(work.publisher) ?? preprintSiteOf(work.doi)) : undefined);
  if (!site) return work;
  return {
    ...work, kind: 'whole', publisher: site, container: '', volume: '', issue: '', pages: '', edition: '',
    date: /^\d{4}/.exec(work.date)?.[0] ?? work.date,
    doi: work.doi || doiOfPreprint(site, `${work.container} ${work.volume} ${work.url}`),
  };
}

/** APA 7 leaves out the address of a database, which few readers can open. */
const DATABASE = /\/\/[^/]*\b(?:jstor|proquest|ebsco(?:host)?|ovid|webofscience|webofknowledge|scopus|pubmed|ncbi\.nlm\.nih)\./i;
/** The address of Semantic Scholar's data, which only a program can read. */
const FOR_PROGRAMS = /\/\/api\./i;

/** Null for a work without a title. */
export function importedReference(found: FoundWork): Reference | null {
  if (!found.title) return null;
  const { kind, authors, editors, volume, ...work } = asPreprint(tidied(found));
  const standsAlone = kind === 'whole';
  // a first edition is not named, and ScienceDirect repeats a later one: "Handbook of Rest (Second Edition)"
  const edition = editionOf(work.edition).replace(/^1st ed\.$/, '');
  const named = (name: string): string => (edition ? name.replace(/\s*\([^()]*\bedition\)$/i, '') : name);
  const numbers = [edition, volume && `Vol. ${volume}`].filter(Boolean).join(', ');
  const more = {
    volume: standsAlone ? '' : volume,
    issue: work.issue,
    pages: standsAlone ? '' : work.pages,
    publisher: kind === 'article' ? '' : work.publisher || (standsAlone ? work.container : ''),
    url: work.doi || (!standsAlone && DATABASE.test(work.url)) || FOR_PROGRAMS.test(work.url) ? '' : work.url,
  };
  return {
    id: nanoid(8),
    kind,
    authors,
    year: work.date,
    title: standsAlone ? [named(work.title), numbers && `(${numbers})`, work.afterTitle].filter(Boolean).join(' ') : work.title,
    journal: standsAlone ? '' : kind === 'chapter' && edition ? `${named(work.container)} (${edition})` : work.container,
    doi: work.doi,
    ...(editors.length > 0 && { editors }),
    ...Object.fromEntries(Object.entries(more).filter(([, value]) => value)),
  };
}

/** "Ph.D. thesis", "phdthesis" → "[Doctoral dissertation, Acme State University]". */
export function thesisIn(school: string, type: string): string {
  const name = /ph\.?\s?d|doctor|dissertation/i.test(type) ? 'Doctoral dissertation'
    : /master|^m\.?\s?(?:a|sc|s)\b|mathesis/i.test(type) ? "Master's thesis"
    : /bachelor|bathesis/i.test(type) ? "Bachelor's thesis"
    : `${type.charAt(0).toUpperCase()}${type.slice(1)}` || 'Thesis';
  return `[${[name, school].filter(Boolean).join(', ')}]`;
}

/** What APA prints in brackets behind the title of a poster or a talk: "[Poster presentation]". */
export const isShownAtMeeting = (type: string): boolean => /poster|presentation|talk|lecture|slides/i.test(type);

/** "(Report No. 12)", "(Working Paper No. 12)" */
export const numbered = (type: string, number: string): string => (number ? `(${/^(?:tech)?report$|^$/i.test(type) ? 'Report' : type} No. ${number})` : '');

/** "(Version 1.2.0)": Zenodo writes "v1.2.0", and R "4.3.1 (2023-06-16)". */
export const versioned = (version: string): string => (version ? `(Version ${version.replace(/^v(?=\d)/i, '').replace(/\s*\(.*$/, '')})` : '');

/** The number of an article, whose file has a place of its own for it: "1234" → "Article 1234". */
export const articleNumber = (number: string): string => (number ? `Article ${number.replace(/^(?:article|unsp)\s*(?:no\.?\s*|number\s*)?/i, '')}` : '');

/** The first web address in a text, without the marks of its sentence. */
export const addressIn = (text: string): string =>
  /\b(?:https?:\/\/|www\.)[^\s{}<>"]+/i.exec(text)?.[0].replace(/[.,;]+$/, '').replace(/^([^(]*)\)$/, '$1').replace(/^www\./i, 'https://www.') ?? '';

/** The address in a field that holds nothing else, also without its beginning: "osf.io/abcde". */
export const addressOf = (field: string): string => addressIn(field) || (/^[\w-]+(?:\.[\w-]+)+\/\S+$/.test(field) ? `https://${field}` : '');
