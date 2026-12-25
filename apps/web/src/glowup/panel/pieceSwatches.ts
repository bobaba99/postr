/** The colors a piece can take with one click: four of its look, which follow the palette, and three of the poster. */
import type { LookColors, Palette, PieceId, PosterLook } from '@postr/shared';
import { READABLE, darkEnough } from '../drawing/colors';
import { colorOf, paperColors } from '../drawing/scheme';
import { readColor } from '../look';
import { isPainted } from '../lookDetails';
import type { LookDetails } from '../lookDetails';
import { TOPICS } from '../topics';
import type { SwatchChoice } from './Swatches';
import { choosePieceColor } from './clicks';
import { isSameColor } from './isSameColor';

const FROM_THE_LOOK: readonly { choice: keyof LookColors; name: string }[] = [
  { choice: 'main', name: 'Main color' },
  { choice: 'dark', name: 'Dark color' },
  { choice: 'bright', name: 'Bright color' },
  { choice: 'chart', name: 'Chart color' },
];

const FROM_THE_POSTER: readonly { from: 'primary' | 'accent' | 'accent2'; name: string }[] = [
  { from: 'primary', name: 'Poster text color' },
  { from: 'accent', name: 'Poster accent color' },
  { from: 'accent2', name: 'Poster second color' },
];

export function pieceSwatches(piece: PieceId, look: PosterLook, details: LookDetails, palette: Palette | undefined): readonly SwatchChoice[] {
  const { pieces } = details;
  // Once the charts have a color of their own, "Chart color" is that color for every other piece. For the charts
  // themselves a click on it brings the look's color back, and so the swatch shows that one.
  const colors = piece === 'chartColors' ? paperColors(look.colors ?? TOPICS[look.topic].colors) : details.colors;
  // Charts darken a color until its lines read well on paper.
  const shown = (choice: string) => {
    const color = colorOf(colors, choice) ?? choice;
    return piece === 'chartColors' ? darkEnough(color, READABLE) : color;
  };
  const ofThePoster = FROM_THE_POSTER.flatMap(({ from, name }) => {
    const choice = readColor(palette?.[from]);
    return choice ? [{ choice, name }] : [];
  });
  const own = piece === 'banner' ? look.bannerColors[look.id] : look.pieceColors[piece];
  const inUse = own ? shown(own) : pieces[piece].color;
  return [...FROM_THE_LOOK, ...ofThePoster]
    .map(({ choice, name }) => ({ name, choice, color: shown(choice) }))
    // The same color twice is one swatch, under its first name.
    .filter(({ color }, index, all) => all.findIndex((other) => isSameColor(other.color, color)) === index)
    .map(({ name, choice, color }) => ({
      name,
      color,
      // A set can be made around a painted color. A click on it then lets the piece change with the set again, so it is not marked yet.
      isOn: isSameColor(color, inUse) && !(isPainted(look, piece) && !choice.startsWith('#')),
      pick: () => choosePieceColor(piece, choice),
    }));
}
