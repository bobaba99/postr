/**
 * A camera saves a photo as it held it, with a note which side is up. Browsers turn the photo by that note, and so does
 * the sheet; PowerPoint shows it as it lies in the file.
 */
import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { exportPosterPptx } from '../pptx/writer';
import type { PlacesOnSheet } from '../pptx/placesOnSheet';
import { baseBlock, makeFixtureDoc } from './fixtures';
import { NOT_MEASURED } from '../pptx/placesOnSheet';
import { inches, objectsOf } from './slideObjects';

/** The first bytes of a photo: its start, a part of another program, one that begins as the camera's notes do, and those notes, the last of which tells which side is up. */
function photo(note: number, order: 'MM' | 'II' = 'MM'): Uint8Array {
  const number = (value: number, size: 2 | 4) => {
    const bytes = Array.from({ length: size }, (_, i) => (value >> (8 * (size - 1 - i))) & 255);
    return order === 'MM' ? bytes : bytes.reverse();
  };
  const text = (words: string) => [...words].map((letter) => letter.charCodeAt(0));
  const entry = (tag: number, value: number) => [...number(tag, 2), ...number(3, 2), ...number(1, 4), ...number(value, 2), 0, 0];
  const notes = [...text('Exif'), 0, 0, ...text(order), ...number(42, 2), ...number(8, 4), ...number(2, 2), ...entry(0x0106, 6), ...entry(0x0112, note), 0, 0, 0, 0];
  const part = (marker: number, content: number[]) => [0xff, marker, 0, content.length + 2, ...content];
  return Uint8Array.from([0xff, 0xd8, ...part(0xe0, text('JFIF')), ...part(0xe1, text('http://ns.adobe.com/xap/1.0/')), ...part(0xe1, notes), 0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9]);
}

/** 12 inches wide and 9 tall on the sheet, from 20 inches in and 10 down. */
const FIGURE = { body: [200, 100, 320, 190], caption: null, note: null, rows: [] } as const;

async function pictureOf(bytes: Uint8Array, rotation = 0, places: PlacesOnSheet = { ...NOT_MEASURED, figures: rotation ? {} : { photo: FIGURE } }) {
  const doc = makeFixtureDoc({ blocks: [baseBlock({ id: 'photo', type: 'image', x: 200, y: 100, w: 120, h: 90, rotation, captionPosition: 'none', imageSrc: 'data:image/jpeg;base64,photo' })] });
  const file = (await exportPosterPptx(doc, { fetcher: async () => bytes, places, attribution: { paidPlan: true } })).bytes;
  const picture = objectsOf(file).find(({ element }) => element.nodeName === 'p:pic')!;
  const frame = picture.element.getElementsByTagName('a:xfrm')[0]!;
  const [name] = Object.keys(unzipSync(file)).filter((part) => /ppt\/media\/.*\.jpe?g$/.test(part));
  return { place: picture.place, turned: Number(frame.getAttribute('rot') ?? 0) / 60_000, isMirrored: frame.getAttribute('flipH') === '1', saved: unzipSync(file)[name!]! };
}

/** The same middle, with the sides of the photo as it lies in the file. */
const LYING = [21.5, 8.5, 9, 12].map(inches);
const AS_SHOWN = [20, 10, 12, 9].map(inches);

describe('a photo in the PowerPoint file', () => {
  it.each([
    [1, 'the camera held upright', AS_SHOWN, 0, false],
    [2, 'mirrored', AS_SHOWN, 0, true],
    [3, 'upside down', AS_SHOWN, 180, false],
    [4, 'upside down and mirrored', AS_SHOWN, 180, true],
    [5, 'on its right side and mirrored', LYING, 270, true],
    [6, 'on its left side, as most phones do', LYING, 90, false],
    [7, 'on its left side and mirrored', LYING, 90, true],
    [8, 'on its right side', LYING, 270, false],
  ])('stands as on the sheet: note %d, %s', async (note, _how, place, turned, isMirrored) => {
    expect(await pictureOf(photo(note))).toMatchObject({ place, turned, isMirrored });
    expect(await pictureOf(photo(note, 'II')), 'from a camera that writes its numbers the other way around').toMatchObject({ place, turned, isMirrored });
  });

  it('turns with its block on top of that', async () => {
    expect(await pictureOf(photo(6), 30)).toMatchObject({ place: LYING, turned: 120 });
    expect(await pictureOf(photo(8), 300)).toMatchObject({ place: LYING, turned: 210 });
  });

  it('keeps every byte but its note, which says "as it lies", so that no program turns it twice', async () => {
    for (const order of ['MM', 'II'] as const) {
      const upload = photo(6, order);
      expect((await pictureOf(upload)).saved).toEqual(photo(1, order));
      expect(upload, 'the upload itself stays as it is, for the next file').toEqual(photo(6, order));
    }
  });

  it.each([
    ['has no note', Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 6, 74, 70, 73, 70, 0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9])],
    ['has a note that nobody knows', photo(9)],
    ['breaks off inside its notes', photo(6).slice(0, 74)],
    ['has pixels that look like a note', Uint8Array.from([...photo(1).slice(0, -7), 0xff, 0xda, 0, 2, ...photo(6).slice(2)])],
  ])('that %s lies as it is', async (_what, bytes) => {
    const { place, turned, isMirrored, saved } = await pictureOf(bytes);
    expect({ place, turned, isMirrored }).toEqual({ place: AS_SHOWN, turned: 0, isMirrored: false });
    expect(saved).toEqual(bytes);
  });
});
