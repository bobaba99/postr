/** The order of the list, as APA 7 has it. */
import { describe, expect, it } from 'vitest';
import type { Reference } from '@postr/shared';
import { sortReferences } from '../../citations';

const ref = (id: string, authors: string[], year: string, title = id): Reference => ({ id, authors, year, title, journal: 'Feline Letters' });
const pasted = (id: string, rawText: string): Reference => ({ id, authors: [], rawText });
/** The same with what the reader of the paste found: its authors as they stand in the text, and the year. */
const read = (id: string, authors: string[], rawText: string, year = '2021'): Reference => ({ id, authors, year, title: id, rawText });
const order = (refs: Reference[]) => sortReferences(refs, 'alpha').map(({ id }) => id);

it.each<[string, Reference[]]>([
  ['the same author alone, then with others, by the second author', [
    ref('alone', ['Doe, J.'], '2022'), ref('with Poe', ['Doe, J.', 'Poe, C.'], '2019'), ref('with Roe', ['Doe, J.', 'Roe, B.'], '2010'),
    ref('with Roe and Smith', ['Doe, J.', 'Roe, B.', 'Smith, A.'], '2005')]],
  ['the same authors by year: undated first, in press last', [
    ref('undated', ['Doe, Jane'], ''), ref('2009', ['Doe, J.'], '2009'), ref('2021', ['Doe, J.'], '2021, May 1'), ref('in press', ['Doe, J.'], 'in press')]],
  ['the same author and year by month and day', [
    ref('year', ['Doe, J.'], '2021'), ref('January', ['Doe, J.'], '2021, January 9'), ref('April', ['Doe, J.'], '2021, April'), ref('May 2', ['Doe, J.'], '2021, May 2'),
    ref('May 10', ['Doe, J.'], '2021, May 10')]],
  ['the same author and year by the letter that somebody added', [ref('a', ['Doe, J.'], '2020a', 'Yarn'), ref('b', ['Doe, J.'], '2020b', 'Boxes')]],
  ['the same authors and year by title, "The" aside', [ref('a', ['Doe, J.'], '2020', 'Boxes'), ref('b', ['Doe, J.'], '2020', 'The cat'), ref('c', ['Doe, J.'], '2020', 'Dogs')]],
  ['one surname by first name', [ref('A', ['Doe, A.'], '2024'), ref('J', ['Doe, J.'], '2001'), ref('J. P.', ['Doe, J. P.'], '1999')]],
  ['surnames letter by letter, nothing before something', [
    ref('Brown', ['Brown, Z.'], '2020'), ref('Browning', ['Browning, A.'], '2020'), ref('Dean', ['Dean, A.'], '2020'), ref('De Vries', ['De Vries, A.'], '2020'),
    ref('Ødegård', ['Odegard, A.'], '2020'), ref('Zoë', ['Zoë, A.'], '2020'), ref('Zorn', ['Zorn, A.'], '2020')]],
  ['an entry without an author by its title', [ref('Doe', ['Doe, J.'], '2020'), ref('title', [], '2020', 'A nap in the sun'), ref('Smith', ['Smith, J.'], '2020')]],
  ['a book by its editor', [ref('Doe', ['Doe, J.'], '2020'), { ...ref('Poe', [], '2020', 'Zebras'), kind: 'whole', editors: ['Poe, C.'] }, ref('Smith', ['Smith, J.'], '2020')]],
  ['pasted entries by their own first words, among the others', [
    pasted('Clawsworth', 'Clawsworth, M. (2021). Keyboards. Feline Letters, 14(3), 88–91.'), ref('Doe', ['Doe, J.'], '2020'),
    pasted('Doe 2021', 'Doe, J. (2021). Boxes. Feline Letters, 1(1), 1–2.'), pasted('Doe and Roe', 'Doe, J., & Roe, B. (2001). Yarn. Feline Letters, 1(1), 1–2.'),
    pasted('title', 'Napping. (2020). Acme Press.'), pasted('Vancouver', 'Roe B, Doe J. Cats. Feline Lett. 2020;14(3):88-91.'), ref('Smith', ['Smith, J.'], '2020')]],
  ['pasted entries by surname, then by title', [
    pasted('Brown, boxes', 'Brown, Z. (2020). The boxes. Acme Press.'), pasted('Brown, yarn', 'Brown, Z. (2020). Yarn. Acme Press.'), pasted('Browning', 'Browning, A. (2020). Cats. Acme Press.')]],
  ['a group by its first word, "The" aside, typed or pasted', [
    pasted('2019', 'The Editors of Naps. (2019). Boxes. Acme Press.'), ref('2020', ['The Editors of Naps'], '2020'), ref('Fox', ['Fox, A.'], '2020'), ref('Smith', ['Smith, J.'], '2020')]],
  ['pasted entries by a group: undated first', [pasted('n.d.', 'Acme Institute. (n.d.). Yarn.'), pasted('2020', 'Acme Institute. (2020). Boxes.'), ref('2021', ['Acme Institute'], '2021')]],
  ['pasted entries in Vancouver style by surname', [
    read('An', ['An J', 'Roe B'], 'An J, Roe B. Yarn. Feline Lett. 2021;14(3):88-91.'), read('Chen', ['Chen Y'], 'Chen Y. Fur. Feline Lett. 2021;14(3):88-91.'),
    read('Cheng', ['Cheng B'], 'Cheng B. String. Feline Lett. 2021;14(3):88-91.'), read('Dean', ['Dean A'], 'Dean A. Naps. Feline Lett. 2021;14(3):88-91.'),
    read('De Vries', ['De Vries A'], 'De Vries A. Boxes. Feline Lett. 2021;14(3):88-91.'), ref('Doe', ['Doe, J.'], '2020')]],
  ['pasted entries in Vancouver style that nobody read, by surname', [
    pasted('An', 'An J, Roe B. Yarn. Feline Lett. 2021;14(3):88-91.'), pasted('Chen', 'Chen Y. Fur. Feline Lett. 2021;14(3):88-91.'),
    pasted('Cheng', 'Cheng B. String. Feline Lett. 2021;14(3):88-91.'), ref('Doe', ['Doe, J.'], '2020')]],
  ['pasted entries in Harvard and Chicago style by surname', [
    read('Brown', ['Brown, J.'], "Brown, J. (2021) 'Boxes', Feline Letters, 14(3), pp. 88-91."), read('Browning', ['Browning, Alice'], 'Browning, Alice. 2021. "Naps." Feline Letters 14 (3): 88-91.')]],
  ['pasted entries that begin with a first name by surname', [
    read('Doe', ['Zoe Doe'], 'Zoe Doe, “Dogs,” Feline Letters, 2021.'), read('Smith', ['A. Smith'], 'A. Smith, “Cats,” Feline Letters, 2021.')]],
  ['pasted entries in another style, the same author by year', [
    read('2009', ['Doe J'], 'Doe J. Yarn. Feline Lett. 2009;2(3):88-91.', '2009'), read('2021', ['Doe J'], 'Doe J. Boxes. Feline Lett. 2021;14(3):88-91.')]],
  ['a pasted entry whose title comes first by that title, "The" aside', [
    pasted('Cats', 'The cats of Acme City. Acme Press; 2020.'), read('Dogs', ['Aardvark A'], 'Dogs of Acme City. Edited by Aardvark A. Acme Press; 2020.')]],
  ['pasted entries with numbers by their numbers', [pasted('1', '[1] Z. Smith, “Cats,” 2020.'), pasted('2', '[2] A. Doe, “Dogs,” 2020.'), pasted('10', '[10] B. Roe, “Birds,” 2020.')]],
  ['the same with their authors read', [read('1', ['Z. Smith'], '[1] Z. Smith, “Cats,” 2020.'), read('2', ['A. Doe'], '[2] A. Doe, “Dogs,” 2020.')]],
  ['entries from before kinds, names in their usual order, by surname', [ref('Doe', ['Zoe Doe'], '2020'), ref('Smith', ['Alice B. Smith', 'Bob Roe'], '2020')]],
])('%s', (_situation, refs) => {
  const ids = refs.map(({ id }) => id);
  expect(order([...refs].reverse())).toEqual(ids);
  expect(order([...refs.slice(1), refs[0]!])).toEqual(ids);
});

describe('the list itself', () => {
  it('stays as it is, and entries that nothing tells apart keep their order', () => {
    const refs = [ref('b', ['Doe, J.'], '2020', 'Naps'), ref('a', ['Doe, J.'], '2020', 'Naps')];
    expect(order(refs)).toEqual(['b', 'a']);
    expect(refs.map(({ id }) => id)).toEqual(['b', 'a']);
  });
});
