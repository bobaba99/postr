/** What a RIS file becomes in the reference list; italics stand between asterisks. */
import { describe, expect, it } from 'vitest';
import { parseRis } from '../ris';
import { shown } from './marked';

const entries = (file: string): string[] => parseRis(file).map(shown);

describe('a file from', () => {
  it.each([
    ['Zotero', `TY  - JOUR
TI  - Keyboard proximity in Siberian cats
AU  - Clawsworth, Mittens
AU  - Muñoz-Paw, José María
AU  - Acme Nap Consortium
T2  - Feline Behavioral Research Letters
AB  - Cats sit on keyboards.
DA  - 2021/05/01/
PY  - 2021
DO  - 10.1037/abc0000123
VL  - 14
IS  - 3
SP  - 88
EP  - 91
J2  - Fel. Behav. Res. Lett.
SN  - 1234-5678
UR  - https://acme.example/articles/1
KW  - Cats
ER  - 
`, 'Clawsworth, M., Muñoz-Paw, J. M., & Acme Nap Consortium. (2021). Keyboard proximity in Siberian cats. *Feline Behavioral Research Letters*, *14*(3), 88–91. https://doi.org/10.1037/abc0000123'],
    ['EndNote', `TY  - JOUR
AU  - Clawsworth, M.
AU  - Acme Institute,
PY  - 2021
TI  - Keyboard proximity in sibling cats
JO  - Fel. Lett.
T2  - Feline Letters
VL  - 14
IS  - 3
SP  - 88-91
DO  - 10.1037/abc0000123
ID  - 12
ER  - `, 'Clawsworth, M., & Acme Institute. (2021). Keyboard proximity in sibling cats. *Feline Letters*, *14*(3), 88–91. https://doi.org/10.1037/abc0000123'],
    ['a publisher, with the short name of the journal first', `TY  - JOUR
AU  - Clawsworth, Mittens
PY  - 2021
DA  - 2021/05/01
TI  - Keyboard proximity in sibling cats
JO  - Fel. Lett.
JF  - Feline Letters
SP  - 88
EP  - 91
VL  - 14
UR  - https://doi.org/10.1037/abc0000123
ER  -`, 'Clawsworth, M. (2021). Keyboard proximity in sibling cats. *Feline Letters*, *14*, 88–91. https://doi.org/10.1037/abc0000123'],
    ['MDPI', `TY  - EJOU
AU  - Clawsworth, Mittens
TI  - Keyboard Proximity in <i>Felis catus</i>
T2  - Naps
PY  - 2021
VL  - 11
IS  - 5
SP  - 88
SN  - 1234-5678
ER  -`, 'Clawsworth, M. (2021). Keyboard Proximity in Felis catus. *Naps*, *11*(5), 88.'],
    ['ScienceDirect, for a special issue', `TY  - JOUR
T1  - Keyboard proximity in sibling cats
AU  - Clawsworth, Mittens
JO  - Feline Letters
VL  - 14
SP  - 118001
PY  - 2021
T2  - A century of feline letters
DO  - https://doi.org/10.1037/abc0000123
UR  - https://www.sciencedirect.com/science/article/pii/S0000000021000001
ER  -`, 'Clawsworth, M. (2021). Keyboard proximity in sibling cats. *Feline Letters*, *14*, Article 118001. https://doi.org/10.1037/abc0000123'],
  ])('%s', (_program, file, entry) => {
    expect(entries(file)).toEqual([entry]);
  });
  it.each(['Fel. Lett.', 'Fln. Lttrs.', 'Fel Lett', 'FL', 'Feline Letters', 'Fel Lett (Acme City)', 'J Fel Lett', 'Lett Fel U S A'])('a program that has the short name %s beside the full one', (short) => {
    for (const tag of ['JO', 'J2', 'JA']) expect(entries(`TY  - JOUR\nTI  - Naps\n${tag}  - ${short}\nT2  - Feline Letters\nUR  - https://acme.example/naps\nER  -`)).toEqual(['Naps. (n.d.). *Feline Letters*. https://acme.example/naps']);
  });
});

describe('the names in', () => {
  it.each([
    ['a file whose people have commas', ['Doe, Jane', 'Acme Catlab'], ['Doe, Jane', 'Acme Catlab']],
    ['a file whose people have none', ['Jane Doe', 'Bob A. Roe'], ['Doe, Jane', 'Roe, Bob A.']],
    ['a file with both, and initials first', ['Doe, Jane', 'B. A. Roe'], ['Doe, Jane', 'Roe, B. A.']],
    ['a file of EndNote', ['Doe, Jane', 'Acme Catlab,'], ['Doe, Jane', 'Acme Catlab']],
    ['a file with short surnames in capital letters', ['KIM J', 'LEE S'], ['KIM, J', 'LEE, S']],
    ['a file whose only comma belongs to a company', ['Jane Doe', 'Bob Roe', 'Yarn & Co., Inc.'], ['Doe, Jane', 'Roe, Bob', 'Yarn & Co., Inc.']],
  ])('%s', (_file, authors, names) => {
    expect(parseRis(['TY  - BOOK', 'TI  - Naps', ...authors.map((author) => `AU  - ${author}`), 'ER  - '].join('\n'))[0]?.authors).toEqual(names);
  });
});

it('people in their usual order keep their surnames beside another program’s works in one file', () => {
  const work = (...authors: string[]) => ['TY  - BOOK', 'TI  - Naps', ...authors.map((author) => `AU  - ${author}`), 'ER  - '].join('\n');
  expect(parseRis([work('Doe, Jane'), work('Ada Roe', 'Bob A. Poe'), work('Acme Catlab'), work('Acme Catlab', 'Nap Institute')].join('\n')).map(({ authors }) => authors))
    .toEqual([['Doe, Jane'], ['Roe, Ada', 'Poe, Bob A.'], ['Acme Catlab'], ['Acme Catlab', 'Nap Institute']]);
});

describe('a work of the type', () => {
  const BASE = ['AU  - Doe, Jane', 'TI  - Napping in boxes', 'PY  - 2020', 'DA  - 2020/05/02/'];
  const file = (type: string, lines: string[]) => [`TY  - ${type}`, ...BASE, ...lines, 'ER  - '].join('\n');
  it.each([
    ['CHAP', ['T2  - Handbook of rest', 'A2  - Smith, John A.', 'A2  - Roe, Bob', 'ET  - 2nd', 'SP  - 101', 'EP  - 120', 'PB  - Acme Press', 'CY  - Acme City'],
      'Doe, J. (2020). Napping in boxes. In J. A. Smith & B. Roe (Eds.), *Handbook of rest* (2nd ed., pp. 101–120). Acme Press.'],
    ['CPAPER', ['T2  - Acme Nap Conference', 'C3  - Proceedings of the Acme Nap Conference', 'SP  - 1', 'EP  - 10'],
      'Doe, J. (2020). Napping in boxes. In *Proceedings of the Acme Nap Conference* (pp. 1–10).'],
    ['CONF', ['PB  - Acme Nap Conference'], 'Doe, J. (2020, May 2). *Napping in boxes*. Acme Nap Conference.'],
    ['CPAPER', ['T2  - Acme Nap Meeting', 'M3  - Poster presentation', 'CY  - Acme City'], 'Doe, J. (2020, May 2). *Napping in boxes* [Poster presentation]. Acme Nap Meeting, Acme City.'],
    ['SLIDE', ['T2  - Acme Nap Meeting', 'M3  - Invited talk'], 'Doe, J. (2020, May 2). *Napping in boxes* [Invited talk]. Acme Nap Meeting.'],
    ['SLIDE', ['T2  - Acme Nap Meeting', 'CY  - Acme City'], 'Doe, J. (2020, May 2). *Napping in boxes*. Acme Nap Meeting, Acme City.'],
    ['CHAP', ['T2  - Handbook of rest', 'A2  - Smith, John', 'A3  - Poe, Ada'], 'Doe, J. (2020). Napping in boxes. In J. Smith (Ed.), *Handbook of rest*.'],
    ['BOOK', ['ET  - Third edition', 'PB  - Acme Press', 'SP  - 300', 'SN  - 123'], 'Doe, J. (2020). *Napping in boxes* (3rd ed.). Acme Press.'],
    ['EDBOOK', ['PB  - Acme Press'], 'Doe, J. (Ed.). (2020). *Napping in boxes*. Acme Press.'],
    ['THES', ['PB  - Acme State University', 'M3  - Ph.D. thesis'], 'Doe, J. (2020). *Napping in boxes* [Doctoral dissertation, Acme State University].'],
    ['RPRT', ['SN  - 12', 'PB  - Acme Institute'], 'Doe, J. (2020). *Napping in boxes* (Report No. 12). Acme Institute.'],
    ['ELEC', ['PB  - Acme News', 'UR  - https://acme.example/naps'], 'Doe, J. (2020, May 2). *Napping in boxes*. Acme News. https://acme.example/naps'],
    ['NEWS', ['T2  - Acme Times', 'UR  - https://acme.example/naps'], 'Doe, J. (2020, May 2). Napping in boxes. *Acme Times*. https://acme.example/naps'],
    ['DATA', ['PB  - Acme Data'], 'Doe, J. (2020). *Napping in boxes* [Data set]. Acme Data.'],
    ['DATA', ['ET  - 2', 'PB  - Acme Data'], 'Doe, J. (2020). *Napping in boxes* (Version 2) [Data set]. Acme Data.'],
    ['JOUR', [], 'Doe, J. (2020). *Napping in boxes*.'],
    ['EJOUR', ['T2  - Feline Letters', 'VL  - 9', 'SP  - 45'], 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*, 45.'],
    ['JOUR', ['JA  - Fel. Lett.', 'C7  - e87445', 'VL  - 9'], 'Doe, J. (2020). Napping in boxes. *Fel. Lett.*, *9*, Article e87445.'],
    ['JOUR', ['T2  - Feline Letters', 'SP  - 45', 'EP  - 45', 'VL  - 9', 'UR  - https://www.jstor.org/stable/1'], 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*, 45.'],
    ['JOUR', ['T2  - Feline Letters', 'M3  - doi: 10.1037/abc0000123'], 'Doe, J. (2020). Napping in boxes. *Feline Letters*. https://doi.org/10.1037/abc0000123'],
    ['JOUR', ['JO  - bioRxiv', 'SP  - 2020.01.01.123456', 'DO  - 10.1101/2020.01.01.123456'], 'Doe, J. (2020). *Napping in boxes*. bioRxiv. https://doi.org/10.1101/2020.01.01.123456'],
    ['GEN', ['T2  - arXiv', 'UR  - http://arxiv.org/abs/2301.12345'], 'Doe, J. (2020). *Napping in boxes*. arXiv. https://doi.org/10.48550/arXiv.2301.12345'],
    ['UNPB', ['PB  - PsyArXiv', 'DO  - 10.31234/osf.io/abcde'], 'Doe, J. (2020). *Napping in boxes*. PsyArXiv. https://doi.org/10.31234/osf.io/abcde'],
    ['ELEC', ['T2  - Acme News', 'VL  - 2024', 'UR  - https://acme.example/naps'], 'Doe, J. (2020, May 2). *Napping in boxes*. Acme News. https://acme.example/naps'],
    ['BLOG', ['T2  - Acme Blog', 'UR  - https://acme.example/naps'], 'Doe, J. (2020, May 2). Napping in boxes. *Acme Blog*. https://acme.example/naps'],
    ['SER', ['T2  - Handbook of rest', 'VL  - 3', 'SP  - 101', 'EP  - 120', 'PB  - Acme Press'], 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (Vol. 3, pp. 101–120). Acme Press.'],
    ['ENCYC', ['T2  - Encyclopedia of rest', 'PB  - Acme Press'], 'Doe, J. (2020, May 2). Napping in boxes. In *Encyclopedia of rest*. Acme Press.'],
    ['COMP', ['ET  - v29.0', 'PB  - Acme Press'], 'Doe, J. (2020). *Napping in boxes* (Version 29.0) [Computer software]. Acme Press.'],
    ['RPRT', ['M3  - Working Paper', 'SN  - 12', 'PB  - Acme Institute'], 'Doe, J. (2020). *Napping in boxes* (Working Paper No. 12). Acme Institute.'],
    ['INPR', ['T2  - Feline Letters'], 'Doe, J. (2020). Napping in boxes. *Feline Letters*.'],
    ['JOUR', ['T2  - Feline Letters', 'VL  - 9', 'C7  - 12'], 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*, Article 12.'],
    ['JOUR', ['T2  - Feline Letters', 'VL  - n/a', 'IS  - n/a', 'SP  - n/a'], 'Doe, J. (2020). Napping in boxes. *Feline Letters*. Advance online publication.'],
  ])('%s with %j', (type, lines, entry) => {
    expect(entries(file(type, lines))).toEqual([entry]);
  });
  it('BOOK by its editors, with its title in BT', () => {
    expect(entries('TY  - BOOK\nED  - Smith, John\nA2  - Roe, Bob\nBT  - Handbook of rest\nPY  - 2020\nER  - ')).toEqual(['Smith, J., & Roe, B. (Eds.). (2020). *Handbook of rest*.']);
  });
});

it('BOOK by its editors, as Zotero writes them, beside the editor of its series', () => {
  expect(entries('TY  - BOOK\nTI  - Handbook of rest\nA2  - Poe, Ada\nA3  - Smith, John\nA3  - Roe, Bob\nPY  - 2020\nPB  - Acme Press\nER  - ')).toEqual(['Smith, J., & Roe, B. (Eds.). (2020). *Handbook of rest*. Acme Press.']);
});

it.each([['June 9', '2020, June 9'], ['9 June', '2020, June 9'], ['Jun 9, 2020', '2020, June 9'], ['June 9, 2019', '2020'], ['Spring', '2020']])('a web page of EndNote with the day %s', (day, date) => {
  expect(entries(`TY  - ELEC\nAU  - Acme Institute,\nTI  - Naps\nPY  - 2020\nDA  - ${day}\nUR  - https://acme.example/naps\nER  - `)).toEqual([`Acme Institute. (${date}). *Naps*. https://acme.example/naps`]);
});

describe('a file with', () => {
  it('Windows lines, a mark at its beginning, and one space after the tags', () => {
    expect(entries('\uFEFFTY - JOUR\r\nAU - Doe, Jane\r\nTI - Naps\r\nT2 - Feline Letters\r\nPY - 2020\r\nER - \r\n')).toEqual(['Doe, J. (2020). Naps. *Feline Letters*.']);
  });
  it('a title on two lines', () => {
    expect(entries('TY  - JOUR\nAU  - Doe, Jane\nTI  - Naps in\n  boxes\nPY  - 2020\nT2  - Feline Letters\nER  - ')).toEqual(['Doe, J. (2020). Naps in boxes. *Feline Letters*.']);
  });
  it('works that never end', () => {
    expect(parseRis('TY  - JOUR\nTI  - Naps\nTY  - JOUR\nTI  - Boxes').map(({ title }) => title)).toEqual(['Naps', 'Boxes']);
  });
  it.each([['PY  - 2024/05/01', '2024'], ['PY  - 2024a', '2024a'], ['Y1  - 2024///', '2024'], ['DA  - 2024-05-01', '2024'], ['PY  - in press', 'in press'], ['', '']])('the date %s', (line, year) => {
    expect(parseRis(`TY  - JOUR\nTI  - Naps\nT2  - Feline Letters\n${line}\nER  - `)[0]?.year).toBe(year);
  });
  it.each(['', '  \n', 'Smith, J. (2020). Naps.', '%0 Journal Article\n%T Naps\n%A Doe, Jane', '@article{a, title = {Naps}}', 'TI  - Naps'])('nothing to read gives no entry: %j', (file) => {
    expect(parseRis(file)).toEqual([]);
  });
  it('HTML signs in its links, numbers and names', () => {
    const file = (...lines: string[]) => ['TY  - JOUR', 'AU  - Doe, Jane', 'TI  - Naps', 'T2  - Feline Letters', 'PY  - 2020', ...lines, 'ER  - '].join('\n');
    expect(entries(file('VL  - 5&ndash;6', 'SP  - 5&ndash;9', 'DO  - 10.1002/(SICI)1097-4679(199901)55:1&lt;1::AID-FRL1&gt;3.0.CO;2-U')))
      .toEqual(['Doe, J. (2020). Naps. *Feline Letters*, *5–6*, 5–9. https://doi.org/10.1002/(SICI)1097-4679(199901)55:1<1::AID-FRL1>3.0.CO;2-U']);
    expect(entries('TY  - BOOK\nAU  - Yarn &amp; Co., Inc.\nTI  - Naps\nPY  - 2020\nER  - ')).toEqual(['Yarn & Co., Inc. (2020). *Naps*.']);
    expect(entries(file('UR  - https://acme.example/naps?id=1&amp;page=2'))).toEqual(['Doe, J. (2020). Naps. *Feline Letters*. https://acme.example/naps?id=1&page=2']);
  });
  it('5,000 works is read at once', () => {
    const many = Array.from({ length: 5000 }, (_, i) => `TY  - JOUR\nAU  - Doe, Jane\nTI  - Naps ${i}\nAB  - ${'Cats sleep a lot. '.repeat(40)}\nPY  - 2020\nER  - `).join('\n');
    const from = performance.now();
    expect(parseRis(many)).toHaveLength(5000);
    expect(performance.now() - from).toBeLessThan(5000);
  });
});
