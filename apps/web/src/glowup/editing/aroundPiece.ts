/** Where the frames, the name and the size handle of a picked piece go, in pixels on screen from the sheet's corner. */
import type { PieceId } from '@postr/shared';
import type { Box } from '../drawing/types';

export interface Frame {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The room between a piece and its frame, and the least a frame measures: a thin line has to be seen inside its own. */
const ROOM: Readonly<Record<PieceId, { beside: number; above: number; least: number }>> = {
  banner: { beside: 0, above: 0, least: 16 },
  scenery: { beside: 0, above: 0, least: 0 },
  drawing: { beside: 3, above: 3, least: 0 },
  headingLines: { beside: 0, above: 4, least: 0 },
  headingIcons: { beside: 2, above: 2, least: 24 },
  bottomBorder: { beside: 3, above: 3, least: 0 },
  chartColors: { beside: 0, above: 0, least: 0 },
};

/** `box` is in units, the frame in pixels. */
export function frameAround(piece: PieceId, box: Box, zoom: number): Frame {
  const [left, top, right, bottom] = box;
  const [width, height] = [(right - left) * zoom, (bottom - top) * zoom];
  const { least, ...room } = ROOM[piece];
  const beside = Math.max(room.beside, (least - width) / 2);
  const above = Math.max(room.above, (least - height) / 2);
  return { left: left * zoom - beside, top: top * zoom - above, width: width + 2 * beside, height: height + 2 * above };
}

interface Corner {
  left: number;
  top: number;
  cursor: 'nwse-resize' | 'nesw-resize';
}

/** The upper corner toward the sheet's middle, on the middle of the frame's 2 pixel line. */
export const handleCorner = ({ left, top, width }: Frame, isOnRight: boolean): Corner =>
  isOnRight
    ? { left: left + 1, top: top + 1, cursor: 'nwse-resize' }
    : { left: left + width - 1, top: top + 1, cursor: 'nesw-resize' };

/** Wide enough for the longest name with its button. */
export const NAME_WIDTH = 260;

/** Centered over `middle`, and inside the sheet's width; over the middle of a sheet that is narrower than the name. */
export function nameMiddle(middle: number, sheetWidth: number): number {
  const half = Math.min(NAME_WIDTH, sheetWidth) / 2;
  return Math.max(half, Math.min(middle, sheetWidth - half));
}
