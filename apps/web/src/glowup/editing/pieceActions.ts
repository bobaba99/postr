/** What people do with a piece on the poster: pick it, let it go, take it off. */
import type { PieceId, PosterLook } from '@postr/shared';
import { useGlowUpStore } from '../glowUpStore';
import { PIECE_NAMES } from '../look';
import { showsPiece } from '../lookDetails';
import { flipPiece } from '../panel/clicks';
import { focusInPanel } from '../panel/focusInPanel';
import { wornLook } from '../wear';

/** The panel turns to the picked piece. */
export const pick = (piece: PieceId): void => useGlowUpStore.setState({ selected: piece, tab: 'pieces' });

export const letGo = (): void => useGlowUpStore.setState({ selected: null });

/**
 * Does what the piece's switch in the panel does, so that a poster without its last piece goes on the same way.
 * False when there is nothing to take off: a piece that is off already would come back.
 */
export function takeOff(piece: PieceId): boolean {
  const look = wornLook();
  if (!look || !showsPiece(look, piece)) return false;
  flipPiece(piece);
  return true;
}

/** For people at the keyboard: the button they stood on went with the piece, and the piece's row in the panel stays. */
export const goToRow = (piece: PieceId): void => focusInPanel(`[data-postr-glow-piece="${piece}"]`);

/** Close-up has one line under the title in place of a banner. */
export const pieceName = (piece: PieceId, look: PosterLook): string =>
  piece === 'banner' && look.id === 'closeup' ? 'Title line' : PIECE_NAMES[piece];
