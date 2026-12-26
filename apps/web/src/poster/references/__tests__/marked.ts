/** Italic pieces of an entry between asterisks, so that a test reads like the reference list. */
import type { Reference } from '@postr/shared';
import { CITATION_STYLES } from '../../citations';

export const shown = (ref: Partial<Reference>): string =>
  CITATION_STYLES['APA 7']({ id: 'r1', authors: [], ...ref }, 0).map(({ text, italic }) => (italic ? `*${text}*` : text)).join('');
