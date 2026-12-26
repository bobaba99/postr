/**
 * Citation styles and the order of the reference list.
 *
 * APA 7, the style of every list, lives in `references/`. Vancouver, IEEE and
 * Harvard are kept short: their menu is hidden (ADJUSTMENTS_ENABLED). A style
 * takes a Reference and its place in the list and returns pieces of text, each
 * upright or italic.
 *
 * Sorting is pure: sortReferences returns a new array — never
 * mutates the input.
 */
import type { Reference } from '@postr/shared';
import { apaReference, italic, joined, textOf, upright, type CitationPiece } from './references/apa';
import { apaAuthors, savedAuthors } from './references/names';
import { inApaOrder } from './references/order';
import { pastedReference } from './references/pasted';
import { withYearLetters } from './references/yearLetters';

export type { CitationPiece };

export type CitationStyleKey = 'APA 7' | 'Vancouver' | 'IEEE' | 'Harvard';

export type CitationFormatter = (ref: Reference, index: number) => CitationPiece[];

const surnames = (ref: Reference): string[] => ref.authors.slice(0, 3).map((name) => name.split(',')[0]?.trim() ?? '');

/** A pasted entry keeps its words in every style; the numbered styles put a number in front. */
const wordsOfPasted = (ref: Reference): string | null => {
  const pasted = pastedReference(ref);
  return pasted && textOf(pasted);
};

export const CITATION_STYLES: Record<CitationStyleKey, CitationFormatter> = {
  'APA 7': (r) => pastedReference(r) ?? apaReference(r),
  Vancouver: (r, i) => {
    const authors = surnames(r).join(', ') + (r.authors.length > 3 ? ', et al' : '');
    const words = wordsOfPasted(r) ?? `${authors}. ${r.title ?? ''}. ${r.journal ?? ''}. ${r.year ?? ''}.`;
    return [upright(`${i + 1}. ${words}`)];
  },
  IEEE: (r, i) => {
    const pasted = wordsOfPasted(r);
    if (pasted) return [upright(`[${i + 1}] ${pasted}`)];
    const names = r.authors.slice(0, 3).map((name) => {
      const [last = '', first] = name.split(',');
      return first === undefined ? name : `${first.trim().charAt(0)}. ${last.trim()}`;
    });
    const authors = names.join(', ') + (r.authors.length > 3 ? ', et al.' : '');
    return joined([upright(`[${i + 1}] ${authors}, "${r.title ?? ''}," `), italic(r.journal ?? ''), upright(`, ${r.year ?? ''}.`)]);
  },
  Harvard: (r) => {
    const pasted = wordsOfPasted(r);
    if (pasted) return [upright(pasted)];
    const journal = r.journal ? [upright(' '), italic(r.journal), upright('.')] : [];
    return joined([upright(`${apaAuthors(savedAuthors(r)) || 'Unknown'} (${r.year || 'n.d.'}) '${r.title ?? ''}',`), ...journal]);
  },
};

export const DEFAULT_CITATION_STYLE: CitationStyleKey = 'APA 7';

/** The entries of a list in its order, as the poster, the References tab and the files print them. */
export function entriesOf(references: readonly Reference[], style: CitationStyleKey): CitationPiece[][] {
  const isNumbered = style === 'Vancouver' || style === 'IEEE';
  return (isNumbered ? references : withYearLetters(references)).map(CITATION_STYLES[style] ?? CITATION_STYLES[DEFAULT_CITATION_STYLE]);
}

// =========================================================================
// Reference sort modes
// =========================================================================

export type SortMode = 'none' | 'alpha' | 'year' | 'year-asc';

export const SORT_MODE_LABELS: Record<SortMode, string> = {
  none: 'Manual order',
  alpha: 'Alphabetical (APA 7)',
  year: 'Year (newest first)',
  'year-asc': 'Year (oldest first)',
};

export function sortReferences(refs: Reference[], mode: SortMode): Reference[] {
  if (mode === 'none') return refs;
  if (mode === 'alpha') return inApaOrder(refs);
  const sorted = [...refs];
  if (mode === 'year') {
    sorted.sort((a, b) => (parseInt(b.year ?? '', 10) || 0) - (parseInt(a.year ?? '', 10) || 0));
  } else if (mode === 'year-asc') {
    sorted.sort((a, b) => (parseInt(a.year ?? '', 10) || 0) - (parseInt(b.year ?? '', 10) || 0));
  }
  return sorted;
}
