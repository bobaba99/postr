/** Takes Postr's own marks out of a copy of the sheet: the small logo and the credit line at the end of the references. */
import { ACK_BLOCK_ID } from './ackBlock';

/** On the credit line in the references (blocks.tsx, RefsBlock). */
export const ACK_REFERENCE_ATTR = 'data-postr-ack-reference';

/** For a paid Glow up print. The dashboard picture and the free PDF keep the marks, so this stays out of stripEditorChrome. */
export function stripPostrMarks(copy: HTMLElement): void {
  copy.querySelectorAll(`[data-block-id="${ACK_BLOCK_ID}"], [${ACK_REFERENCE_ATTR}]`).forEach((mark) => mark.remove());
}
