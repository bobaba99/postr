/** What stands around a picked piece: its frames, its name, the button that takes it off, and the drawing's size handle. */
import type { CSSProperties, MouseEvent } from 'react';
import type { PieceId, PosterLook } from '@postr/shared';
import type { Box } from '../drawing/types';
import { useGlowUpStore } from '../glowUpStore';
import { pieceName } from '../look';
import { isFromKeyboard } from '../panel/focusInPanel';
import { Cross } from '../panel/icons';
import { NAME_WIDTH, frameAround, handleCorner, nameMiddle } from './aroundPiece';
import { isOnRight } from './drawingPlace';
import { goToRow, takeOff } from './pieceActions';
import { frame, nameRow, nameTag, removeButton, shiftedBy, sizeHandle, sizeSquare, unzoomed } from './styles';
import type { OnPress } from './useDrawingDrag';

interface PickedPieceProps {
  look: PosterLook;
  piece: PieceId;
  /** Where the piece is drawn, in units. */
  boxes: readonly Box[];
  width: number;
  height: number;
  zoom: number;
  onPressHandle: OnPress;
}

export function PickedPiece({ look, piece, boxes, width, height, zoom, onPressHandle }: PickedPieceProps) {
  const dragged = useGlowUpStore((state) => (piece === 'drawing' ? state.dragged : 0)) * zoom;
  const [box] = boxes;
  const frames = boxes.map((each) => frameAround(piece, each, zoom));
  const [first] = frames;
  if (!box || !first) return null;

  const isForAllHeadings = piece === 'headingLines' || piece === 'headingIcons';
  const sheetWidth = width * zoom;
  const middle = isForAllHeadings ? sheetWidth / 2 : first.left + first.width / 2;
  const nameAt = nameMiddle(middle, sheetWidth);
  const nameNow = nameMiddle(middle + dragged, sheetWidth);
  return (
    <div style={unzoomed(zoom)}>
      <div className="postr-glow-follows" style={shiftedBy(dragged)}>
        {frames.map((place, index) => (
          <span key={index} data-frame="" style={{ ...frame, ...place }} />
        ))}
        {piece === 'drawing' && look.id !== 'closeup' && (
          <SizeHandle place={handleCorner(first, isOnRight(box, width))} onPress={onPressHandle} />
        )}
      </div>
      <div className="postr-glow-follows" style={shiftedBy(nameNow - nameAt)}>
        <NameRow
          piece={piece}
          name={pieceName(piece, look)}
          middle={nameAt}
          top={piece === 'bottomBorder' ? height * zoom + BELOW_SHEET : -ABOVE_SHEET}
        />
      </div>
    </div>
  );
}

/** Pixels from the sheet's edge to the top of the name, which covers no words there. */
const ABOVE_SHEET = 32;
const BELOW_SHEET = 8;

interface NameRowProps {
  piece: PieceId;
  name: string;
  middle: number;
  top: number;
}

function NameRow({ piece, name, middle, top }: NameRowProps) {
  const remove = (click: MouseEvent) => {
    takeOff(piece);
    if (isFromKeyboard(click)) goToRow(piece);
  };
  return (
    <div className="postr-glow-name" style={{ ...nameRow, width: NAME_WIDTH, left: middle - NAME_WIDTH / 2, top }}>
      <span style={nameTag}>{name.toUpperCase()}</span>
      <button
        type="button"
        className="postr-glow-remove"
        title="Remove (Delete key)"
        aria-label="Remove this piece"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={remove}
        style={removeButton}
      >
        <Cross />
      </button>
    </div>
  );
}

interface SizeHandleProps {
  place: CSSProperties;
  onPress: OnPress;
}

/** For the pointer only: with the keyboard, people pick S, M or L in the panel. */
function SizeHandle({ place, onPress }: SizeHandleProps) {
  return (
    <button
      type="button"
      tabIndex={-1}
      title="Drag to change the size"
      aria-label="Drag to change the size"
      onPointerDown={onPress}
      style={{ ...sizeHandle, ...place }}
    >
      <span style={sizeSquare} />
    </button>
  );
}
