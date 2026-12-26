/** The comparison behind the random-click check: a hair of difference is the same drawing, anything a person could see is another. */
import { describe, expect, it } from 'vitest';
import { isSameDrawing } from '../lib/sameDrawing.mjs';

const drawing = '<g data-piece="scenery"><g transform="translate(84.3 98.8) scale(0.48 0.48)"><path d="M-8 0V-6.8L0-12.2Z" fill="#F7A440"></path></g></g><rect x="11" y="115.4" width="107.33" height="2.2" opacity=".8"></rect>';
const with_ = (from, to) => { expect(drawing).toContain(from); return drawing.replace(from, to); };

describe('isSameDrawing', () => {
  it.each([
    ['itself', drawing],
    ['a shape a tenth of a unit to the side', with_('84.3', '84.2')],
    ['a line a hundredth shorter', with_('107.33', '107.32')],
    ['a number that lost its last digit', with_('107.33', '107.3')],
  ])('takes for the same: %s', (_, other) => expect(isSameDrawing(drawing, other)).toBe(true));

  it.each([
    ['another color', with_('#F7A440', '#F7A441')],
    ['a color of other letters', with_('#F7A440', '#FFA440')],
    ['a piece a quarter of a unit away', with_('98.8', '99.05')],
    ['a drawing one size larger', with_('scale(0.48 0.48)', 'scale(0.58 0.58)')],
    ['a paler shape', with_('".8"', '".7"')],
    ['a shape less', with_('<path d="M-8 0V-6.8L0-12.2Z" fill="#F7A440"></path>', '')],
    ['another shape', with_('L0-12.2Z', 'H0Z')],
    ['no look', null],
  ])('tells apart: %s', (_, other) => {
    expect(isSameDrawing(drawing, other)).toBe(false);
    expect(isSameDrawing(other, drawing)).toBe(false);
  });

  it('takes two plain posters for the same', () => expect(isSameDrawing(null, null)).toBe(true));
});
