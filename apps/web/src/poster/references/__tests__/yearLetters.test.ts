/** Works by the same authors from one year are told apart by a letter after the year. */
import { describe, expect, it } from 'vitest';
import type { Reference } from '@postr/shared';
import { entriesOf, sortReferences, type CitationStyleKey } from '../../citations';
import { textOf } from '../apa';

const ref = (title: string, year = '2023', more: Partial<Reference> = {}): Reference =>
  ({ id: title, kind: 'whole', authors: ['Doe, Jane', 'Roe, Bob'], year, title, ...more });
const list = (refs: Reference[], style: CitationStyleKey = 'APA 7') => entriesOf(sortReferences(refs, 'alpha'), style).map(textOf);
const BY = 'Doe, J., & Roe, B.';

describe('works by the same authors from one year', () => {
  it.each<[string, Reference[], string[]]>([
    ['get letters in the order of their titles', [ref('Naps on keyboards'), ref('Boxes at night')], [`${BY} (2023a). Boxes at night.`, `${BY} (2023b). Naps on keyboards.`]],
    ['get them before the month', [ref('Yarn', '2023, May 2'), ref('Boxes', '2023, June')], [`${BY} (2023a, May 2). Yarn.`, `${BY} (2023b, June). Boxes.`]],
    ['get them without a year', [ref('Yarn', ''), ref('Boxes', 'n.d.')], [`${BY} (n.d.-a). Boxes.`, `${BY} (n.d.-b). Yarn.`]],
    ['get them in press', [ref('Yarn', 'in press'), ref('Boxes', 'in press')], [`${BY} (in press-a). Boxes.`, `${BY} (in press-b). Yarn.`]],
    ['whose names stand in two ways are told apart, too', [ref('Yarn', '2023', { authors: ['Doe, J.', 'Roe, B.'] }), ref('Boxes')], [`${BY} (2023a). Boxes.`, `${BY} (2023b). Yarn.`]],
    ['by their editors are told apart, too', [ref('Yarn', '2023', { authors: [], editors: ['Doe, J.'] }), ref('Boxes', '2023', { authors: [], editors: ['Doe, J.'] })],
      ['Doe, J. (Ed.). (2023a). Boxes.', 'Doe, J. (Ed.). (2023b). Yarn.']],
  ])('%s', (_what, refs, entries) => {
    expect(list(refs)).toEqual(entries);
  });

  it('get them in the order of their titles, also in a list that stands in another order', () => {
    expect(entriesOf([ref('Naps on keyboards'), ref('Boxes at night')], 'APA 7').map(textOf)).toEqual([`${BY} (2023b). Naps on keyboards.`, `${BY} (2023a). Boxes at night.`]);
  });

  it('get them beside an entry that was pasted in another style', () => {
    const vancouver = { id: 'p', authors: ['Doe, Jane', 'Roe, Bob'], year: '2023', title: 'Milk', rawText: 'Doe J, Roe B. Milk. Acme Press; 2023.' };
    expect(list([ref('Yarn'), ref('Boxes'), vancouver])).toEqual(expect.arrayContaining([`${BY} (2023a). Boxes.`, `${BY} (2023b). Yarn.`]));
  });

  it.each<[string, Reference[]]>([
    ['other years', [ref('Yarn', '2022'), ref('Boxes')]],
    ['other authors behind the first', [ref('Yarn'), ref('Boxes', '2023', { authors: ['Doe, Jane', 'Smith, John'] })]],
    ['letters that somebody added', [ref('Yarn', '2023b'), ref('Boxes', '2023a')]],
    ['one work that is twice in the list', [ref('Yarn'), { ...ref('Yarn'), id: 'again' }]],
    ['no author', [ref('Yarn', '2023', { authors: [] }), ref('Boxes', '2023', { authors: [] })]],
    ['a pasted entry, which keeps its words', [ref('Yarn'), { id: 'p', authors: [], rawText: `${BY} (2023). Boxes. Acme Press.` }]],
  ])('keep their years with %s', (_what, refs) => {
    const years = refs.map((r) => r.year ?? '2023');
    expect(list(refs).map((entry) => /\(([^()]+)\)\./.exec(entry)![1]).sort()).toEqual([...years].sort());
  });

  it.each(['Vancouver', 'IEEE'] as const)('keep their years in a numbered style: %s', (style) => {
    expect(list([ref('Yarn'), ref('Boxes')], style).join()).not.toMatch(/2023[ab]/);
  });
});
