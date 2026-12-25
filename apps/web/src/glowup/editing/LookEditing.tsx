/** The pieces of the look on the poster: a click picks one, the drawing can be dragged and resized, and a button takes a piece off. */
import type { LookEditingProps } from '../LookEditingSlot';
import { useGlowUpStore } from '../glowUpStore';
import { useWornLook } from '../wear';
import { PickedPiece } from './PickedPiece';
import { PieceShapes } from './PieceShapes';
import './editing.css';
import { useDrawingDrag } from './useDrawingDrag';
import { usePickedPiece } from './usePickedPiece';

export function LookEditing({ width, height, zoom, onPick }: LookEditingProps) {
  const look = useWornLook();
  const drawn = useGlowUpStore((state) => state.drawn);
  const picked = useGlowUpStore((state) => state.selected);
  const { pressDrawing, pressHandle, stop } = useDrawingDrag(width, zoom);
  usePickedPiece(picked, { stopDrag: stop, onPick });
  if (!look || !drawn) return null;

  const sheet = { width, height };
  const boxes = picked && drawn.pieces[picked];
  return (
    // The first mark tells dress.ts that nothing on the poster changed; the second keeps this out of every copy of the sheet.
    <div data-postr-look-editing="" data-postr-editor-ui="">
      <PieceShapes {...sheet} zoom={zoom} look={look} markup={drawn.markup} picked={picked} onPressDrawing={pressDrawing} />
      {picked && boxes && (
        <PickedPiece key={picked} {...sheet} look={look} piece={picked} boxes={boxes} zoom={zoom} onPressHandle={pressHandle} />
      )}
    </div>
  );
}
