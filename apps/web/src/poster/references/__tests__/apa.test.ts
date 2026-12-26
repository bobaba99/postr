/**
 * A reference as APA 7 writes it, italics between asterisks. The rules and their sources stand in
 * docs/features/2026-12-25-references-in-apa-7.md.
 */
import { describe, expect, it } from 'vitest';
import type { Reference } from '@postr/shared';
import { apaReference } from '../apa';
import { entriesOf, sortReferences } from '../../citations';
import { shown } from './marked';

type Case = [situation: string, ref: Partial<Reference>, entry: string];

const ARTICLE = { kind: 'article', authors: ['Clawsworth, Mittens'], year: '2021', title: 'Keyboard proximity in sibling cats', journal: 'Feline Letters' } as const;
const article = (more: Partial<Reference>): Partial<Reference> => ({ ...ARTICLE, authors: ['Clawsworth, Mittens'], ...more });
const BEGIN = 'Clawsworth, M. (2021). Keyboard proximity in sibling cats.';
const named = (count: number) => Array.from({ length: count }, (_, i) => `Cat${String.fromCharCode(65 + i)}, B.`);

describe('its authors', () => {
  const by = (authors: string[]) => shown({ authors, year: '2024', title: 'Naps' }).replace(' (2024). *Naps*.', '');

  it.each([
    ['two, with a comma before the ampersand', ['Smith, John', 'Doe, Alice'], 'Smith, J., & Doe, A.'],
    ['three', ['Smith, J.', 'Doe, A.', 'Roe, B.'], 'Smith, J., Doe, A., & Roe, B.'],
    ['a middle name', ['Smith, John A.'], 'Smith, J. A.'],
    ['initials without a space', ['Smith, J.M.'], 'Smith, J. M.'],
    ['initials without periods', ['Smith, JM'], 'Smith, J. M.'],
    ['a hyphen in the first name', ['Pawson, Jean-Paul'], 'Pawson, J.-P.'],
    ['an initial of two letters', ['Petrov, Yu. A.'], 'Petrov, Yu. A.'],
    ['a name in small letters', ['paws, mia'], 'paws, m.'],
    ['two surnames, and small words', ['Velasco Rodríguez, María', 'de la Cruz, Ana', 'Cruz, Ana de la'], 'Velasco Rodríguez, M., de la Cruz, A., & Cruz, A. de la.'],
    ['a "Jr." at the end', ['Smith, John, Jr.'], 'Smith, J., Jr.'],
    ['a "Jr." after the surname', ['Smith Jr., John'], 'Smith, J., Jr.'],
    ['a "Jr." before the initials', ['Smith Jr. J'], 'Smith, J., Jr.'],
    ['a number at the end', ['Smith, John, III', 'Doe IV, Alice'], 'Smith, J., III, & Doe, A., IV.'],
    ['initials that look like a "Jr." or a number', ['Smith, JR', 'Ivanov IV'], 'Smith, J. R., & Ivanov, I. V.'],
    ['a "Jr." among others', ['Evans, A. C., Jr', 'Roe, B.'], 'Evans, A. C., Jr., & Roe, B.'],
    ['a group, in full, with a period', ['World Health Organization'], 'World Health Organization.'],
    ['a group with commas', ['Department of Naps, Boxes, and Yarn'], 'Department of Naps, Boxes, and Yarn.'],
    ['a group that ends in capital letters', ['Department of Naps UK'], 'Department of Naps UK.'],
    ['a group known by its letters', ['WHO'], 'WHO.'],
    ['a company', ['Yarn & Co., Inc.', 'Catlab, LLC'], 'Yarn & Co., Inc., & Catlab, LLC.'],
    ['a group with others, who are only the way of Google Scholar', ['World Health Organization', 'et al.'], 'World Health Organization.'],
    ['a person and a group known by its letters', ['Smith, John', 'WHO'], 'Smith, J., & WHO.'],
    ['a person as typed before, and such a group', ['Smith J', 'WHO'], 'Smith, J., & WHO.'],
    ['a person among groups', ['Bank, Jane', 'World Bank'], 'Bank, J., & World Bank.'],
    ['people whose surnames have a word of groups', ['van der Bank, Jan', 'Di Sante, Jane'], 'van der Bank, J., & Di Sante, J.'],
    ['a person whose first name is a place', ['Doe Lopez, America'], 'Doe Lopez, A.'],
    ['a group whose first word is a surname, too', ['Council of Naps', 'Doe, Jane'], 'Council of Naps, & Doe, J.'],
    ['letters that have no initials', ['王, 小明', '山田 太郎'], '王, 小明, & 山田 太郎.'],
    ['one name', ['Mittens'], 'Mittens.'],
    ['two spaces inside a surname', ['Doe  Roe, Jane'], 'Doe Roe, J.'],
    ['others who are unknown', ['Smith, J.', 'et al.'], 'Smith, J., et al.'],
    ['a surname and initials, as people typed them before', ['Smith J', 'Doe AB'], 'Smith, J., & Doe, A. B.'],
    ['names that were saved in pieces before', ['Smith', 'J.', '& Doe', 'A. B.'], 'Smith, J., & Doe, A. B.'],
  ])('%s', (_situation, authors, entry) => {
    expect(by(authors)).toBe(entry);
  });

  /** Until December 25, 2026 names were saved as they stood in the form or the file; entries from then have no kind. */
  it.each([
    ['names in their usual order', ['Jane B. Smith', 'John Doe', 'Alice Roe'], 'Smith, J. B., Doe, J., & Roe, A.'],
    ['some of them in their usual order', ['Smith, Jane', 'John Doe'], 'Smith, J., & Doe, J.'],
    ['two names in one', ['Jane Smith and John Doe'], 'Smith, J., & Doe, J.'],
    ['two names with a semicolon', ['Smith J; Doe A'], 'Smith, J., & Doe, A.'],
    ['a list from Google Scholar', ['Poe, John', 'Doe, Jane', 'others'], 'Poe, J., Doe, J., et al.'],
    ['a group from EndNote', ['Acme Institute,'], 'Acme Institute.'],
    ['a group in pieces, and a person', ['World Bank', 'Smith J'], 'World Bank, & Smith, J.'],
    ['groups known by their letters', ['FAO', 'IFAD', 'UNICEF', 'WFP', 'WHO'], 'FAO, IFAD, UNICEF, WFP, & WHO.'],
    ['surnames in capital letters', ['KIM J', 'LEE S'], 'KIM, J., & LEE, S.'],
  ])('saved before kinds: %s', (_situation, authors, entry) => {
    expect(by(authors)).toBe(entry);
  });
  it('stand as they were read since then, also a group of two words', () => {
    expect(shown({ kind: 'whole', authors: ['Acme Cats', 'Doe, Jane'], year: '2024', title: 'Naps' })).toBe('Acme Cats, & Doe, J. (2024). *Naps*.');
  });

  it('are all named up to 20', () => {
    expect(by(named(20))).toBe(`${named(19).join(', ')}, & CatT, B.`);
  });
  it('are the first 19 and the last one from 21 on', () => {
    expect(by(named(21))).toBe(`${named(19).join(', ')}, . . . CatU, B.`);
  });
});

describe('an article', () => {
  it.each<Case>([
    ['with everything', article({ volume: '14', issue: '3', pages: '88-91', doi: '10.1037/abc0000123' }), `${BEGIN} *Feline Letters*, *14*(3), 88–91. https://doi.org/10.1037/abc0000123`],
    ['without an issue', article({ volume: '72', pages: '67--78' }), `${BEGIN} *Feline Letters*, *72*, 67–78.`],
    ['with an issue and no volume', article({ issue: '249', pages: '30 – 33' }), `${BEGIN} *Feline Letters*, (249), 30–33.`],
    ['on one page', article({ volume: '9', pages: 'p. 45' }), `${BEGIN} *Feline Letters*, *9*, 45.`],
    ['with letters in its page numbers', article({ volume: '9', issue: 'Suppl. 1', pages: 'S12-S19' }), `${BEGIN} *Feline Letters*, *9*(Suppl. 1), S12–S19.`],
    ['in a double issue of a double volume', article({ volume: '12-13', issue: '3-4', pages: '1-9' }), `${BEGIN} *Feline Letters*, *12–13*(3–4), 1–9.`],
    ['in an issue with a letter', article({ volume: '45', issue: '6-B', pages: '1-9' }), `${BEGIN} *Feline Letters*, *45*(6-B), 1–9.`],
    ['online before its issue', article({ pages: 'Advance online publication', doi: '10.1037/x1' }), `${BEGIN} *Feline Letters*. Advance online publication. https://doi.org/10.1037/x1`],
    ['by its editors', article({ authors: [], editors: ['Doe, Jane', 'Roe, Bob'], title: 'Naps [Special issue]' }), 'Doe, J., & Roe, B. (Eds.). (2021). Naps [Special issue]. *Feline Letters*.'],
    ['on days that a hyphen joins', article({ year: '2021, August 8-11' }), 'Clawsworth, M. (2021, August 8–11). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['on days of two months', article({ year: '2021, April 30 - May 2' }), 'Clawsworth, M. (2021, April 30–May 2). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['in two years', article({ year: '2019-2021' }), 'Clawsworth, M. (2019–2021). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['in a month that is a number', article({ year: '2021-08' }), 'Clawsworth, M. (2021-08). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['with its journal only', article({}), `${BEGIN} *Feline Letters*.`],
    ['in a journal that ends with a period', article({ journal: 'J. Sample Res.' }), `${BEGIN} *J. Sample Res.*`],
    ['in an abbreviated journal, with pages', article({ journal: 'J. Sample Res.', volume: '2', pages: '1-9' }), `${BEGIN} *J. Sample Res.*, *2*, 1–9.`],
    ['with its year in parentheses', article({ year: '(2020)' }), 'Clawsworth, M. (2020). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['with words before its numbers', article({ volume: 'Vol. 14', issue: 'No. 3', pages: 'pp. 88-91' }), `${BEGIN} *Feline Letters*, *14*(3), 88–91.`],
    ['with whole words before its numbers', article({ volume: 'Volume 14', issue: 'Issue 3' }), `${BEGIN} *Feline Letters*, *14*(3).`],
    ['in a supplement', article({ volume: '4', issue: 'Supplement_1', pages: 'S12-S19' }), `${BEGIN} *Feline Letters*, *4*(Suppl. 1), S12–S19.`],
    ['in a supplement without a period', article({ volume: '66', issue: 'Suppl 2' }), `${BEGIN} *Feline Letters*, *66*(Suppl. 2).`],
    ['in a supplement without a space', article({ volume: '66', issue: 'Suppl.2' }), `${BEGIN} *Feline Letters*, *66*(Suppl. 2).`],
    ['in a supplement without a space or a period', article({ volume: '66', issue: 'Suppl2' }), `${BEGIN} *Feline Letters*, *66*(Suppl. 2).`],
    ['in the supplement of an issue', article({ volume: '9', issue: '3_suppl' }), `${BEGIN} *Feline Letters*, *9*(3 Suppl.).`],
    ['with a supplement in the field of the volume', article({ volume: '31 Suppl 1', pages: 'S12-S19' }), `${BEGIN} *Feline Letters*, *31*(Suppl. 1), S12–S19.`],
    ['with its issue in the field of the volume', article({ volume: '14(3)', pages: '88-91' }), `${BEGIN} *Feline Letters*, *14*(3), 88–91.`],
    ['with its issue in both fields', article({ volume: 'Vol. 14(3)', issue: '3' }), `${BEGIN} *Feline Letters*, *14*(3).`],
    ['with another issue in the field of the volume', article({ volume: '14(3)', issue: '4' }), `${BEGIN} *Feline Letters*, *14(3)*(4).`],
    ['with a volume in Roman numerals', article({ volume: 'Vol. XIV' }), `${BEGIN} *Feline Letters*, *XIV*.`],
    ['with its issue in parentheses', article({ volume: '14', issue: '(3)' }), `${BEGIN} *Feline Letters*, *14*(3).`],
    ['with an underscore in its DOI', article({ doi: '10.1162/jocn_a_01234' }), `${BEGIN} *Feline Letters*. https://doi.org/10.1162/jocn_a_01234`],
    ['with a publisher in the file', article({ publisher: 'Acme Press' }), `${BEGIN} *Feline Letters*.`],
    ['with a question as its title', article({ title: 'What are we missing?' }), 'Clawsworth, M. (2021). What are we missing? *Feline Letters*.'],
    ['with a period after its title', article({ title: 'Cats at rest.' }), 'Clawsworth, M. (2021). Cats at rest. *Feline Letters*.'],
    ['with a quotation at the end of its title', article({ title: 'A study of “Meow!”' }), 'Clawsworth, M. (2021). A study of “Meow!” *Feline Letters*.'],
    ['with a quoted word at the end of its title', article({ title: 'What cats call “rest”' }), 'Clawsworth, M. (2021). What cats call “rest.” *Feline Letters*.'],
    ['with straight quotation marks', article({ title: 'What cats call "rest"' }), 'Clawsworth, M. (2021). What cats call "rest." *Feline Letters*.'],
    ['with inches at the end of its title', article({ title: 'A box of 5"' }), 'Clawsworth, M. (2021). A box of 5". *Feline Letters*.'],
    ['with underscores in its title', article({ title: 'The _nap_ gene' }), 'Clawsworth, M. (2021). The _nap_ gene. *Feline Letters*.'],
    ['in press', article({ year: 'in press' }), 'Clawsworth, M. (in press). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['in press, with a capital letter', article({ year: 'In press' }), 'Clawsworth, M. (in press). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['on a day, with its year last', article({ year: 'June 9, 2021' }), 'Clawsworth, M. (2021, June 9). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['on a day, with the day first', article({ year: '9 Jun. 2021' }), 'Clawsworth, M. (2021, June 9). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['in a month, with its year last', article({ year: 'June 2021' }), 'Clawsworth, M. (2021, June). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['in a season', article({ year: 'Spring 2021' }), 'Clawsworth, M. (Spring 2021). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['with "N.D." as its year', article({ year: 'N.D.' }), 'Clawsworth, M. (n.d.). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['without a year', article({ year: '' }), 'Clawsworth, M. (n.d.). Keyboard proximity in sibling cats. *Feline Letters*.'],
    ['without an author', article({ authors: [] }), 'Keyboard proximity in sibling cats. (2021). *Feline Letters*.'],
    ['without an author or a year', article({ authors: [], year: '' }), 'Keyboard proximity in sibling cats. (n.d.). *Feline Letters*.'],
    ['without a title', article({ title: '' }), 'Clawsworth, M. (2021). *Feline Letters*.'],
    ['with numbers in the name of its journal, and a volume', article({ journal: 'Catcon 12(4)', volume: '3' }), `${BEGIN} *Catcon 12(4)*, *3*.`],
  ])('%s', (_situation, ref, entry) => {
    expect(shown(ref)).toBe(entry);
  });

  it.each([
    ['1233--1246.e12', '1233–1246.e12'], ['30-33, 38', '30–33, 38'], ['12:1--12:25', '12:1–12:25'], ['e1-e9', 'e1–e9'], ['ii-iv', 'ii–iv'], ['123-130.e1-e3', '123–130.e1–e3'],
    ['783-92', '783–792'], ['1047-35', '1047–35'], ['1047–56', '1047–1056'], ['12-5', '12–5'], ['pp. 88-91', '88–91'], ['p45', '45'], ['P542-P543', 'P542–P543'], ['S12', 'S12'], ['A45', 'A45'],
    ['1234', '1234'], ['12345', 'Article 12345'], ['Article 1234', 'Article 1234'], ['n123', 'Article n123'], ['bmj.n123', 'Article bmj.n123'], ['CD001234', 'Article CD001234'],
    ['ENEURO.0123--21.2021', 'Article ENEURO.0123-21.2021'], ['436--436', '436'], ['1-1--1-12', '1–1–1–12'], ['e87445-e87445', 'Article e87445'],
  ])('with the pages %s', (pages, printed) => {
    expect(shown(article({ volume: '9', pages }))).toBe(`${BEGIN} *Feline Letters*, *9*, ${printed}.`);
  });

  it('comes in one piece for each change between upright and italic', () => {
    expect(apaReference({ id: 'r1', authors: [], ...article({ volume: '14', issue: '3', pages: '88-91' }) })).toEqual([
      { text: `${BEGIN} `, italic: false }, { text: 'Feline Letters', italic: true }, { text: ', ', italic: false },
      { text: '14', italic: true }, { text: '(3), 88–91.', italic: false },
    ]);
  });
});

/** Until December 25, 2026 the form had no other place for them. */
describe('volume and pages in the field of the journal', () => {
  it.each([
    ['Feline Letters, 14(3), 88-91', '*Feline Letters*, *14*(3), 88–91.'],
    ['Feline Letters 14 (3): 88–91.', '*Feline Letters*, *14*(3), 88–91.'],
    ['Feline Letters, 14, 88-91', '*Feline Letters*, *14*, 88–91.'],
    ['Feline Letters 14(3)', '*Feline Letters*, *14*(3).'],
    ['Studies 2 Go, 14, pp. 88-91', '*Studies 2 Go*, *14*, 88–91.'],
    ['Advances in Nap Processing Systems 34', '*Advances in Nap Processing Systems 34*.'],
    ['Proceedings of Catcon 2020, 1-10', '*Proceedings of Catcon 2020, 1-10*.'],
    ['Feline Letters, vol. 14, no. 3, pp. 88-91', '*Feline Letters*, *14*(3), 88–91.'],
    ['Feline Letters, Volume 14, Issue 3', '*Feline Letters*, *14*(3).'],
    ['Feline Letters, vol 14, pp 88-91', '*Feline Letters*, *14*, 88–91.'],
    ['PLoS ONE 14(9): e0222224', '*PLoS ONE*, *14*(9), Article e0222224.'],
    ['Dissertation Abstracts, 45(6-B), 1890', '*Dissertation Abstracts*, *45*(6-B), 1890.'],
    ['Feline Letters, 2017, 14(3), 88-91', '*Feline Letters, 2017, 14(3), 88-91*.'],
    ['Feline Letters 12 (2021)', '*Feline Letters 12 (2021)*.'],
    ['Route 66 (Acme City)', '*Route 66 (Acme City)*.'],
    ['Handbook of naps, ch. 4, 101-120', '*Handbook of naps, ch. 4, 101-120*.'],
    ['Acme State University, Room 4, 12', '*Acme State University, Room 4, 12*.'],
  ])('%s', (journal, entry) => {
    expect(shown(article({ kind: undefined, journal }))).toBe(`${BEGIN} ${entry}`);
  });
});

describe('its link', () => {
  const link = (ref: Partial<Reference>) => shown(article(ref)).split('*Feline Letters*.')[1]!.trim();
  it.each<Case>([
    ['a DOI alone', { doi: '10.1037/x1' }, 'https://doi.org/10.1037/x1'],
    ['a DOI with its name', { doi: 'doi:10.1037/x1' }, 'https://doi.org/10.1037/x1'],
    ['an old DOI address', { doi: 'http://dx.doi.org/10.1037/x1' }, 'https://doi.org/10.1037/x1'],
    ['a DOI that ends a sentence', { doi: '10.1037/x1.' }, 'https://doi.org/10.1037/x1'],
    ['a DOI with parentheses', { doi: '10.1016/S0140-6736(05)12345-6' }, 'https://doi.org/10.1016/S0140-6736(05)12345-6'],
    ['a DOI and a web address', { doi: '10.1037/x1', url: 'https://acme.example/naps' }, 'https://doi.org/10.1037/x1'],
    ['a DOI as the web address', { url: 'http://dx.doi.org/10.1037/x1' }, 'https://doi.org/10.1037/x1'],
    ['a web address', { url: 'https://acme.example/naps' }, 'https://acme.example/naps'],
    ['a web address in the field for both', { doi: 'https://acme.example/naps' }, 'https://acme.example/naps'],
    ['an address without its beginning', { url: 'acme.example/naps' }, 'acme.example/naps'],
    ['a number that is no DOI', { doi: 'PMID 1234' }, ''],
    ['none', {}, ''],
  ])('%s', (_situation, ref, entry) => {
    expect(link(ref)).toBe(entry);
  });
});

describe('a work that stands alone', () => {
  const whole = (more: Partial<Reference>): Partial<Reference> => ({ kind: 'whole', authors: ['Doe, Jane'], year: '2020', title: 'The sleeping cat', ...more });
  it.each<Case>([
    ['a book', whole({ publisher: 'Acme Press' }), 'Doe, J. (2020). *The sleeping cat*. Acme Press.'],
    ['a book with an edition', whole({ title: 'The sleeping cat (2nd ed., Vol. 1)', publisher: 'Acme Press' }), 'Doe, J. (2020). *The sleeping cat* (2nd ed., Vol. 1). Acme Press.'],
    ['a title with parentheses of its own', whole({ title: 'The sleeping cat (and dog)' }), 'Doe, J. (2020). *The sleeping cat (and dog)*.'],
    ['a title with a short name in parentheses', whole({ title: 'The cat in the emergency department (ED)' }), 'Doe, J. (2020). *The cat in the emergency department (ED)*.'],
    ['a book with an edition in words', whole({ title: 'The sleeping cat (Second Edition)' }), 'Doe, J. (2020). *The sleeping cat* (2nd ed.).'],
    ['a book with an edition without a period', whole({ title: 'The sleeping cat (3rd ed, Vol. 1)' }), 'Doe, J. (2020). *The sleeping cat* (3rd ed., Vol. 1).'],
    ['a book in an edition with a name', whole({ title: 'The sleeping cat (50th anniversary ed.)' }), 'Doe, J. (2020). *The sleeping cat* (50th anniversary ed.).'],
    ['a book in its first edition', whole({ title: 'The sleeping cat (1st ed.)' }), 'Doe, J. (2020). *The sleeping cat* (1st ed.).'],
    ['an old book with its editor', whole({ title: 'The sleeping cat (B. Roe, Ed.)' }), 'Doe, J. (2020). *The sleeping cat* (B. Roe, Ed.).'],
    ['a report with a number', whole({ title: 'The sleeping cat (Working Paper 24231)' }), 'Doe, J. (2020). *The sleeping cat* (Working Paper 24231).'],
    ['a description in place of a title', whole({ title: '[Photograph of a sleeping cat]' }), 'Doe, J. (2020). [Photograph of a sleeping cat].'],
    ['a report', whole({ authors: ['Acme Institute'], title: 'World nap report (Report No. 12)', publisher: 'Acme Press' }), 'Acme Institute. (2020). *World nap report* (Report No. 12). Acme Press.'],
    ['a thesis', whole({ title: 'Naps in cats [Doctoral dissertation, Acme State University]' }), 'Doe, J. (2020). *Naps in cats* [Doctoral dissertation, Acme State University].'],
    ['a web page', whole({ year: '2024, May 1', publisher: 'Acme News', url: 'https://acme.example/naps' }), 'Doe, J. (2024, May 1). *The sleeping cat*. Acme News. https://acme.example/naps'],
    ['a web page of its publisher', whole({ authors: ['Acme Institute'], publisher: 'Acme Institute', url: 'https://acme.example/naps' }), 'Acme Institute. (2020). *The sleeping cat*. https://acme.example/naps'],
    ['a preprint', whole({ publisher: 'bioRxiv', doi: '10.1101/2020.01.01' }), 'Doe, J. (2020). *The sleeping cat*. bioRxiv. https://doi.org/10.1101/2020.01.01'],
    ['a book by its editors', whole({ authors: [], editors: ['Doe, Jane', 'Roe, Bob'], publisher: 'Acme Press' }), 'Doe, J., & Roe, B. (Eds.). (2020). *The sleeping cat*. Acme Press.'],
    ['a book by one editor', whole({ authors: [], editors: ['Doe, Jane'] }), 'Doe, J. (Ed.). (2020). *The sleeping cat*.'],
    ['a book without an author', whole({ authors: [], publisher: 'Acme Press' }), '*The sleeping cat*. (2020). Acme Press.'],
    ['an entry saved before kinds, without a journal', { authors: ['Doe, Jane'], year: '2020', title: 'The sleeping cat' }, 'Doe, J. (2020). *The sleeping cat*.'],
  ])('%s', (_situation, ref, entry) => {
    expect(shown(ref)).toBe(entry);
  });
});

describe('a chapter', () => {
  const chapter = (more: Partial<Reference>): Partial<Reference> => ({ kind: 'chapter', authors: ['Doe, J.'], year: '2020', title: 'Napping in boxes', journal: 'Handbook of rest', publisher: 'Acme Press', ...more });
  it.each<Case>([
    ['with two editors', chapter({ editors: ['Smith, John A.', 'Roe, Bob'], pages: '101-120' }), 'Doe, J. (2020). Napping in boxes. In J. A. Smith & B. Roe (Eds.), *Handbook of rest* (pp. 101–120). Acme Press.'],
    ['with three editors', chapter({ editors: ['Smith, J.', 'Roe, B.', 'Poe, C.'] }), 'Doe, J. (2020). Napping in boxes. In J. Smith, B. Roe, & C. Poe (Eds.), *Handbook of rest*. Acme Press.'],
    ['with one editor, on one page, in a later edition', chapter({ editors: ['Smith, J.'], journal: 'Handbook of rest (2nd ed.)', pages: '7' }), 'Doe, J. (2020). Napping in boxes. In J. Smith (Ed.), *Handbook of rest* (2nd ed., p. 7). Acme Press.'],
    ['with an article number', chapter({ pages: 'Article 123' }), 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (Article 123). Acme Press.'],
    ['on two pages', chapter({ pages: '30, 38' }), 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (pp. 30, 38). Acme Press.'],
    ['on one page with a letter', chapter({ pages: '88.e5' }), 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (p. 88.e5). Acme Press.'],
    ['in an edition in words', chapter({ journal: 'Handbook of rest (Second Edition)', pages: '7-9' }), 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (2nd ed., pp. 7–9). Acme Press.'],
    ['without editors, in a volume', chapter({ volume: '3', pages: '101-120' }), 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (Vol. 3, pp. 101–120). Acme Press.'],
    ['in a volume with its word', chapter({ volume: 'Vol. 3' }), 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (Vol. 3). Acme Press.'],
    ['without a book', chapter({ journal: '' }), 'Doe, J. (2020). Napping in boxes. Acme Press.'],
  ])('%s', (_situation, ref, entry) => {
    expect(shown(ref)).toBe(entry);
  });
});

/** A poster file that somebody edited by hand: the poster opens, and the entry can be taken out. */
it.each<[string, object, string]>([
  ['no list of authors', { title: 'Naps', year: '2020' }, '*Naps*. (2020).'],
  ['nobody as its authors', { authors: null, title: 'Naps', year: '2020' }, '*Naps*. (2020).'],
  ['nobody in its list of authors', { authors: [null], title: 'Naps', year: '2020' }, '*Naps*. (2020).'],
  ['a number as its year', { authors: ['Doe, Jane'], title: 'Naps', year: 2020 }, 'Doe, J. (2020). *Naps*.'],
  ['pasted words and no list of authors', { rawText: 'Doe J. Naps. Feline Lett. 2020;14:1.' }, 'Doe J. Naps. Feline Lett. 2020;14:1.'],
])('a damaged entry with %s is shown in the list', (_situation, damaged, entry) => {
  const refs = [{ id: 'damaged', ...damaged } as Reference, { id: 'whole', authors: ['Zorn, A.'], title: 'Yarn', year: '2021' }];
  const lines = entriesOf(sortReferences(refs, 'alpha'), 'APA 7').map((pieces) => pieces.map(({ text, italic }) => (italic ? `*${text}*` : text)).join(''));
  expect(lines).toContain(entry);
  expect(lines).toHaveLength(2);
});

it('numbers of 100,000 letters are written at once', () => {
  const long = 'a'.repeat(100_000);
  const from = performance.now();
  expect(shown(article({ volume: long, issue: long, pages: long }))).toContain(long);
  expect(shown({ authors: [`Doe${' '.repeat(200_000)}Roe, J.`], title: 'Naps' })).toBe('Doe Roe, J. (n.d.). *Naps*.');
  expect(performance.now() - from).toBeLessThan(2000);
});
