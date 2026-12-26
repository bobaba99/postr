import { describe, it, expect } from 'vitest';
import { CITATION_STYLES, sortReferences, type CitationStyleKey } from '../citations';
import type { Reference } from '@postr/shared';

/** Italics between asterisks. APA 7 has its own tests in references/__tests__/. */
const entry = (style: CitationStyleKey, reference: Reference, index = 0) =>
  CITATION_STYLES[style](reference, index).map(({ text, italic }) => (italic ? `*${text}*` : text)).join('');

const ref = (overrides: Partial<Reference> = {}): Reference => ({
  id: 'r1',
  authors: ['Smith, John'],
  year: '2024',
  title: 'A study',
  journal: 'Journal',
  doi: '',
  ...overrides,
});

describe('CITATION_STYLES', () => {
  const four = ref({ authors: ['Smith, John', 'Doe, Alice', 'Roe, Bob', 'Poe, Carl'] });

  it.each<[string, CitationStyleKey, Reference, string]>([
    ['APA 7', 'APA 7', ref(), 'Smith, J. (2024). A study. *Journal*.'],
    ['Vancouver, with the place in the list', 'Vancouver', ref(), '5. Smith. A study. Journal. 2024.'],
    ['Vancouver with four authors', 'Vancouver', four, '5. Smith, Doe, Roe, et al. A study. Journal. 2024.'],
    ['IEEE', 'IEEE', ref(), '[5] J. Smith, "A study," *Journal*, 2024.'],
    ['IEEE with four authors, one of them a group', 'IEEE', { ...four, authors: ['Acme Institute', ...four.authors.slice(1)] }, '[5] Acme Institute, A. Doe, B. Roe, et al., "A study," *Journal*, 2024.'],
    ['Harvard', 'Harvard', ref(), "Smith, J. (2024) 'A study', *Journal*."],
    ['Harvard without an author, a year or a journal', 'Harvard', ref({ authors: [], year: '', journal: '' }), "Unknown (n.d.) 'A study',"],
  ])('writes %s', (_what, style, reference, expected) => {
    expect(entry(style, reference, 4)).toBe(expected);
  });

  it.each<[CitationStyleKey, string]>([['Vancouver', '3. '], ['IEEE', '[3] '], ['Harvard', '']])('%s keeps the words of a pasted entry', (style, number) => {
    const rawText = 'Smith, J. (2024). A study. Journal, 3(1), 1–9.';
    expect(entry(style, ref({ rawText }), 2)).toBe(`${number}${rawText}`);
  });
});

describe('sortReferences', () => {
  const refs: Reference[] = [
    ref({ id: 'a', authors: ['Charlie, A'], year: '2021' }),
    ref({ id: 'b', authors: ['Alpha, B'], year: '2024' }),
    ref({ id: 'c', authors: ['Bravo, C'], year: '2023' }),
  ];

  it('returns the input unchanged for "none"', () => {
    expect(sortReferences(refs, 'none').map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });

  it('sorts alphabetically by first author', () => {
    expect(sortReferences(refs, 'alpha').map((r) => r.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts by year descending', () => {
    expect(sortReferences(refs, 'year').map((r) => r.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts by year ascending', () => {
    expect(sortReferences(refs, 'year-asc').map((r) => r.id)).toEqual(['a', 'c', 'b']);
  });

  it('does not mutate the input', () => {
    const before = refs.map((r) => r.id);
    sortReferences(refs, 'alpha');
    expect(refs.map((r) => r.id)).toEqual(before);
  });
});
