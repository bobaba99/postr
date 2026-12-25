/**
 * What the app makes of a look it finds in a poster's saved JSON. An older or a
 * newer app may have written it, or a person, and the drawings end up as markup:
 * whatever is unknown takes its default, and the rest is kept.
 */
import { describe, expect, it } from 'vitest';
import type { LookColors, PosterLook } from '@postr/shared';
import { newLook, readLook } from '../look';

const COLORS: LookColors = { main: '#f7a440', dark: '#2a1a33', night: '#0f3440', bright: '#ff8fb1', chart: '#1f6f78', chart2: '#f7a440' };

/** Everything a person can change, changed. */
const CHANGED: PosterLook = {
  ...newLook('night', 'ocean', false),
  colorSet: 'Forest',
  colors: COLORS,
  keptColors: ['main', 'chart'],
  off: ['scenery', 'chartColors'],
  offInQuiet: ['drawing'],
  onePiece: true,
  pieceColors: { drawing: '#ff8800', headingLines: 'bright' },
  bannerColors: { night: 'dark', day: '#abcdef' },
  swaps: { drawing: 'cats', bottomBorder: 'any' },
  versions: { scenery: 472, drawing: 2, headingLines: 4 },
  drawingSide: 'left',
  drawingSize: 0.62,
};

const asSaved = (look: unknown) => readLook(JSON.parse(JSON.stringify(look)));
const MARKUP = '#fff"/><script>alert(1)</script>';

describe('a look from a saved poster', () => {
  it.each([
    ['as it comes', newLook('day', 'cats')],
    ['with everything changed', CHANGED],
  ])('comes back the same: %s', (_name, look) => {
    expect(asSaved(look)).toEqual(look);
  });

  it.each([
    ['a poster from before Glow up', undefined],
    ['null', null],
    ['a word', 'day'],
    ['a list', ['day']],
  ])('is no look at all: %s', (_name, saved) => {
    expect(readLook(saved)).toBeNull();
  });

  it.each<[string, Record<string, unknown>, Partial<PosterLook>]>([
    ['a look this app does not know', { id: 'neon' }, { id: 'day' }],
    ['a topic this app does not know', { topic: 'volcanoes' }, { topic: 'any' }],
    ['pieces it does not know, and in another order', { off: ['chartColors', 'confetti', 'scenery'] }, { off: ['scenery', 'chartColors'] }],
    ['a list of pieces that is no list', { off: 'scenery' }, { off: [] }],
    ['a piece color in another notation', { pieceColors: { drawing: 'red', headingLines: '#FF8800' } }, { pieceColors: { headingLines: '#ff8800' } }],
    ['markup in a piece color', { pieceColors: { drawing: MARKUP } }, { pieceColors: {} }],
    ['markup in a banner color', { bannerColors: { night: MARKUP, day: '#ABCDEF' } }, { bannerColors: { day: '#abcdef' } }],
    ['a banner color among the piece colors', { pieceColors: { banner: '#ff8800' } }, { pieceColors: {} }],
    ['a drawing from a topic it does not know', { swaps: { drawing: 'volcanoes', scenery: 'space' } }, { swaps: { scenery: 'space' } }],
    ['a swap of a piece that has none', { swaps: { banner: 'space' } }, { swaps: {} }],
    ['markup in one of the six colors', { colors: { ...COLORS, main: MARKUP } }, { colors: null, colorSet: 'topic' }],
    ['five of the six colors', { colors: { ...COLORS, chart2: undefined } }, { colors: null, colorSet: 'topic' }],
    ['colors without the name of their set', { colorSet: undefined }, { colorSet: 'own' }],
    ['a size between two sizes', { drawingSize: 0.7 }, { drawingSize: 0.62 }],
    ['a size that is no number', { drawingSize: 'huge' }, { drawingSize: 1 }],
    ['a side that is no side', { drawingSide: -1 }, { drawingSide: 'right' }],
    ['places in the lists that are none', { versions: { drawing: -1, scenery: 2.5, headingIcons: '3', bottomBorder: 10_000, headingLines: 2, banner: 1 } }, { versions: { headingLines: 2 } }],
    ['versions that are no record', { versions: [1, 2] }, { versions: {} }],
    ['kept colors in another order, with one it does not know', { keptColors: ['chart', 'neon', 'main', 'chart'] }, { keptColors: ['main', 'chart'] }],
    ['kept colors that are no list', { keptColors: 'main' }, { keptColors: [] }],
  ])('gives %s its default and keeps the rest', (_name, broken, expected) => {
    expect(asSaved({ ...CHANGED, ...broken })).toEqual({ ...CHANGED, ...expected });
  });

  it('from before there were more drawings and kept colors wears the first drawings, and keeps none', () => {
    const { versions: _versions, keptColors: _kept, ...older } = newLook('day', 'cats');
    expect(asSaved(older)).toEqual(newLook('day', 'cats'));
  });
});
