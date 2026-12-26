/**
 * A camera saves a photo as it held it, with a note which side is up. Browsers turn the photo by that note, and so does
 * the sheet. PowerPoint does so only while somebody inserts a photo: it turns the frame. Here the frame is turned, too.
 */
import type { ResolvedAsset } from '../resolveAssets';
import type { SubBox } from './shapeKit';

/** What the frame does to its picture: it mirrors it first and turns it then, clockwise, around its middle. */
interface Turn {
  degrees: 0 | 90 | 180 | 270;
  isMirrored: boolean;
}

const AS_IT_LIES: Turn = { degrees: 0, isMirrored: false };
/** By the number of the note, from 1 on (Exif 2.32, tag 0x0112). */
const TURNS: readonly Turn[] = [
  AS_IT_LIES, { degrees: 0, isMirrored: true }, { degrees: 180, isMirrored: false }, { degrees: 180, isMirrored: true },
  { degrees: 270, isMirrored: true }, { degrees: 90, isMirrored: false }, { degrees: 90, isMirrored: true }, { degrees: 270, isMirrored: false },
];

const NOTES = 0xe1;
const PIXELS = 0xda;
const WHICH_SIDE_IS_UP = 0x0112;

/** Where the number of the note stands in a JPEG file, and how the camera wrote its numbers. Null without a note, and in a file of another kind. */
function noteIn(file: DataView): { at: number; isLittleEndian: boolean } | null {
  // The file is a row of parts: 0xff, what the part is, its length with these two bytes, and its content.
  for (let at = 2; at + 4 <= file.byteLength && file.getUint8(at) === 0xff && file.getUint8(at + 1) !== PIXELS; at += 2 + file.getUint16(at + 2)) {
    if (file.getUint8(at + 1) !== NOTES || file.getUint32(at + 4) !== 0x45786966 /* "Exif" */) continue;
    const start = at + 10;
    const isLittleEndian = file.getUint16(start) === 0x4949; // "II"
    const list = start + file.getUint32(start + 4, isLittleEndian);
    for (let entry = 0; entry < file.getUint16(list, isLittleEndian); entry += 1) {
      const line = list + 2 + entry * 12;
      if (file.getUint16(line, isLittleEndian) === WHICH_SIDE_IS_UP) return { at: line + 8, isLittleEndian };
    }
  }
  return null;
}

/** A photo as it lies, and how to turn it. Its note then says "as it lies", for programs that read notes in finished files. */
export function photoToTurn(asset: ResolvedAsset): { asset: ResolvedAsset; turn: Turn } {
  try {
    const bytes = asset.bytes.slice();
    const file = new DataView(bytes.buffer);
    const note = noteIn(file);
    const turn = note && TURNS[file.getUint16(note.at, note.isLittleEndian) - 1];
    if (!note || !turn || turn === AS_IT_LIES) return { asset, turn: AS_IT_LIES };
    file.setUint16(note.at, 1, note.isLittleEndian);
    return { asset: { ...asset, bytes }, turn };
  } catch {
    return { asset, turn: AS_IT_LIES }; // the notes end in the middle: a browser shows such a photo as it lies
  }
}

/** The frame that shows the photo in this box once it is turned: a photo on its side has a frame on its side, with the same middle. */
export const frameBefore = ({ degrees }: Turn, box: SubBox): SubBox =>
  degrees % 180 === 0 ? box : { x: box.x + (box.w - box.h) / 2, y: box.y + (box.h - box.w) / 2, w: box.h, h: box.w };
