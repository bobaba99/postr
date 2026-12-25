/**
 * Reads the layer of a look into plain shapes: where each one lies, how it is painted, and what cuts it off. The markup
 * here is written by hand, in the forms that the drawings and glowup/drawing/lookLayer.ts use.
 */
import { describe, expect, it } from 'vitest';
import { boundsOf, pointsOf, type Outline } from '../paths';
import { readLayer, type Line, type PaintedShape } from '../readLayer';

const shapesIn = (inside: string): PaintedShape[] => readLayer(`<g data-piece="drawing" data-part="subject">${inside}</g>`).flatMap(({ shapes }) => shapes);
/** Left, top, right and bottom of what an outline covers, on tenths. */
const boxOf = (outline: Outline) => boundsOf(pointsOf(outline).flat()).map((edge) => Number(edge.toFixed(1)));

const BAR = 'd="M0 0H10V4H0Z"';
/** A line as SVG draws it when only its color is given. */
const PLAIN: Line = { color: '#112233', width: 1, cap: 'butt', join: 'miter', dashes: [] };

describe('the paint of a shape', () => {
  it.each<[string, string, Partial<PaintedShape>]>([
    ['is black, without a line, when it names no colors', `<path ${BAR}/>`, { fill: '#000000', rule: 'nonzero', line: null }],
    ['is its line alone when it has no fill', `<path ${BAR} fill="none" stroke="#112233"/>`, { fill: null, line: PLAIN }],
    ['is its fill alone when its line is switched off', `<path ${BAR} fill="#445566" stroke="none" stroke-width="3"/>`, { fill: '#445566', line: null }],
    ['has no line of width 0', `<path ${BAR} stroke="#112233" stroke-width="0"/>`, { line: null }],
    [
      'comes from the group around it',
      `<g fill="#445566" fill-rule="evenodd" stroke="#112233" stroke-width="2" stroke-linecap="round" stroke-linejoin="bevel" stroke-dasharray="3 1"><path ${BAR}/></g>`,
      { fill: '#445566', rule: 'evenodd', line: { color: '#112233', width: 2, cap: 'round', join: 'bevel', dashes: [3, 1] } },
    ],
    ['comes from the outer group where the inner one says nothing', `<g fill="#445566"><g stroke="#112233"><path ${BAR}/></g></g>`, { fill: '#445566', line: PLAIN }],
    ['is the inner group’s where both name one', `<g fill="#445566" stroke-width="7"><g fill="#778899"><path ${BAR}/></g></g>`, { fill: '#778899', line: null }],
    [
      'is its own where it names one, and the group’s for the rest',
      `<g fill="none" stroke="#112233" stroke-width="2" stroke-linecap="round"><path ${BAR} fill="#445566" stroke-width="5"/></g>`,
      { fill: '#445566', line: { ...PLAIN, width: 5, cap: 'round' } },
    ],
    ['can switch off the line of its group', `<g stroke="#112233"><path ${BAR} stroke="none"/></g>`, { line: null }],
    ['has holes by its own rule', `<path ${BAR} fill-rule="evenodd"/>`, { rule: 'evenodd' }],
    ['has a broken line with its lengths, however they are parted', `<path ${BAR} stroke="#112233" stroke-dasharray="3,1.5 2"/>`, { line: { ...PLAIN, dashes: [3, 1.5, 2] } }],
    ['has a whole line where the lengths say so', `<g stroke-dasharray="3 1"><path ${BAR} stroke="#112233" stroke-dasharray="none"/></g>`, { line: PLAIN }],
    ['has a whole line where all lengths are 0', `<path ${BAR} stroke="#112233" stroke-dasharray="0 0"/>`, { line: PLAIN }],
    ['has a whole line where a length is no number', `<path ${BAR} stroke="#112233" stroke-dasharray="3 wide"/>`, { line: PLAIN }],
    ['is not that of an empty group before it', `<g fill="#445566"/><path ${BAR}/>`, { fill: '#000000' }],
    ['is there once when its tag has an end of its own', `<path ${BAR} fill="#445566"></path>`, { fill: '#445566' }],
  ])('%s', (_name, markup, paint) => {
    expect(shapesIn(markup)).toEqual([expect.objectContaining(paint)]);
  });

  it('ends with its group', () => {
    const [inside, after] = shapesIn(`<g fill="#445566" stroke="#112233"><path ${BAR}/></g><path ${BAR}/>`);
    expect(inside).toMatchObject({ fill: '#445566', line: PLAIN });
    expect(after).toMatchObject({ fill: '#000000', line: null });
  });

  it.each<[string, string[], number, number[]]>([
    ['three times as large', ['scale(3)'], 6, [9, 3]],
    ['in a mirror', ['translate(50 0) scale(-1 1)'], 2, [3, 1]],
    ['turned', ['rotate(30)'], 2, [3, 1]],
    ['large in an inner group and small in an outer one', ['scale(0.5)', 'scale(4)'], 4, [6, 2]],
  ])('has a line that grows with the drawing: %s', (_how, transforms, width, dashes) => {
    const line = `<path ${BAR} stroke="#112233" stroke-width="2" stroke-dasharray="3 1"/>`;
    const [shape] = shapesIn(transforms.reduceRight((inside, transform) => `<g transform="${transform}">${inside}</g>`, line));
    expect(shape!.line!.width).toBeCloseTo(width);
    expect(shape!.line!.dashes.map((length) => Number(length.toFixed(3)))).toEqual(dashes);
  });

  // The reader knows solid #rrggbb colors only. everyLook.test.ts sees to it that no look has anything else.
  it('is read as solid, and with its color as it is written', () => {
    expect(shapesIn(`<path ${BAR} fill="#445566" opacity="0.5"/>`)).toEqual(shapesIn(`<path ${BAR} fill="#445566"/>`));
    expect(shapesIn(`<path ${BAR} fill="white"/>`)).toMatchObject([{ fill: 'white' }]);
  });
});

describe('where a shape lies', () => {
  it.each([
    ['a path', '<path d="M1 2H11V8H1Z"/>', [1, 2, 11, 8]],
    ['a circle', '<circle cx="10" cy="20" r="5"/>', [5, 15, 15, 25]],
    ['a circle without a middle lies around 0, 0', '<circle r="5"/>', [-5, -5, 5, 5]],
    ['an ellipse', '<ellipse cx="10" cy="20" rx="5" ry="2"/>', [5, 18, 15, 22]],
    ['a rectangle', '<rect x="3" y="4" width="10" height="6"/>', [3, 4, 13, 10]],
    ['a rectangle with round corners', '<rect x="3" y="4" width="10" height="6" rx="2"/>', [3, 4, 13, 10]],
    ['with a transform of its own', '<rect transform="translate(100 0)" width="10" height="6"/>', [100, 0, 110, 6]],
    ['in a moved group', '<g transform="translate(100 50)"><rect width="10" height="6"/></g>', [100, 50, 110, 56]],
    ['in groups inside each other, the inner one first', '<g transform="translate(100 50)"><g transform="scale(-2 2)"><rect transform="translate(1 1)" width="10" height="6"/></g></g>', [78, 52, 98, 64]],
    ['after a moved group that ended', '<g transform="translate(100 50)"><circle r="1"/></g><rect width="10" height="6"/>', [0, 0, 10, 6]],
  ])('%s', (_name, markup, box) => {
    expect(boxOf(shapesIn(markup).at(-1)!.outline)).toEqual(box);
  });

  it('has corners that are cut round', () => {
    const [plain, round] = shapesIn('<rect width="10" height="6"/><rect width="10" height="6" rx="2"/>');
    expect(plain!.outline[0]!.segments.some(({ handles }) => handles)).toBe(false);
    expect(round!.outline[0]!.segments.filter(({ handles }) => handles)).toHaveLength(4);
  });
});

describe('what cuts a shape off', () => {
  const BANNER = '<clipPath id="banner"><rect x="0" y="0" width="480" height="75"/></clipPath>';
  const WINDOW = `style="clip-path:path('M0 0H20V10H0Z') view-box"`;
  const clipsOf = (markup: string) => shapesIn(markup).map(({ clips }) => clips.map(boxOf));

  it.each<[string, string, number[][]]>([
    ['nothing by itself', `<path ${BAR}/>`, []],
    ['the banner, by its name', `${BANNER}<g clip-path="url(#banner)"><path ${BAR}/></g>`, [[0, 0, 480, 75]]],
    ['the banner, named by the shape itself', `${BANNER}<path ${BAR} clip-path="url(#banner)"/>`, [[0, 0, 480, 75]]],
    ['an outline that its group brings along', `<g ${WINDOW}><path ${BAR}/></g>`, [[0, 0, 20, 10]]],
    ['an outline that moves with the group around it', `<g transform="translate(100 50) scale(2)"><g ${WINDOW}><path ${BAR}/></g></g>`, [[100, 50, 140, 70]]],
    ['an outline that moves with its own group', `<g ${WINDOW} transform="translate(100 50)"><path ${BAR}/></g>`, [[100, 50, 120, 60]]],
    ['the banner’s outline moved along with the group that names it', `${BANNER}<g transform="translate(0 100)" clip-path="url(#banner)"><path ${BAR}/></g>`, [[0, 100, 480, 175]]],
    ['two outlines, one inside the other', `${BANNER}<g clip-path="url(#banner)"><g transform="translate(470 70)"><g ${WINDOW}><path ${BAR}/></g></g></g>`, [[0, 0, 480, 75], [470, 70, 490, 80]]],
  ])('%s', (_name, markup, boxes) => {
    expect(clipsOf(markup)).toEqual([boxes]);
  });

  it('stays where it is when the shape inside it moves', () => {
    const [shape] = shapesIn(`<g ${WINDOW}><path transform="translate(5 3)" ${BAR}/></g>`);
    expect(shape!.clips.map(boxOf)).toEqual([[0, 0, 20, 10]]);
    expect(boxOf(shape!.outline)).toEqual([5, 3, 15, 7]);
  });

  it('ends with its group, and is no shape itself', () => {
    expect(clipsOf(`${BANNER}<g clip-path="url(#banner)"><path ${BAR}/></g><path ${BAR}/>`)).toEqual([[[0, 0, 480, 75]], []]);
  });
});

describe('the pieces of a layer', () => {
  const piece = (id: string, inside: string) => `<g data-piece="${id}" data-part="any">${inside}</g>`;

  it('come in their order, the bottom one first, each with its own shapes', () => {
    const parts = readLayer([
      piece('banner', '<rect width="480" height="75" fill="#111111"/>'),
      piece('drawing', '<g><circle r="5" fill="#222222"/></g><circle r="2" fill="#333333"/>'),
      piece('headingIcons', '<circle r="3" fill="#444444"/>'),
      piece('headingIcons', '<circle r="3" fill="#555555"/>'),
    ].join(''));
    expect(parts.map(({ piece: id, shapes }) => [id, ...shapes.map(({ fill }) => fill)])).toEqual([
      ['banner', '#111111'], ['drawing', '#222222', '#333333'], ['headingIcons', '#444444'], ['headingIcons', '#555555'],
    ]);
  });

  it('without a shape are left out, and so is what belongs to no piece', () => {
    const parts = readLayer(`<circle r="9"/>${piece('scenery', '<g fill="#111111"></g>')}${piece('banner', '<circle r="5"/>')}`);
    expect(parts.map(({ piece: id, shapes }) => [id, shapes.length])).toEqual([['banner', 1]]);
  });

  it('leave out an element that no drawing uses, and keep the shapes around it', () => {
    const markup = '<circle r="1"/><text x="1" y="2">Meow</text><line x1="0" y1="0" x2="5" y2="5"/><polygon points="0,0 5,5 0,5"/><rect width="2" height="2"/>';
    expect(shapesIn(markup).map(({ outline }) => boxOf(outline))).toEqual([[-1, -1, 1, 1], [0, 0, 2, 2]]);
  });
});
