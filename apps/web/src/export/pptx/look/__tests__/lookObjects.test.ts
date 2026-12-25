/**
 * How the pieces of a look come onto the slide: which shapes belong together, what they are called, and what lies on
 * top. The layer here is written by hand and read back out of the slide's XML.
 */
import { describe, expect, it } from 'vitest';
import { PIECE_NAMES } from '@/glowup/look';
import { lookObjects, type LookObjectsRequest } from '../lookObjects';
import { readObjects, type ReadObject } from './readBack';

const SHEET = { width: 480, height: 360 };
const part = (piece: string, inside: string) => `<g data-piece="${piece}" data-part="made-up">${inside}</g>`;
const bar = (left: number, top: number, width: number, height: number, color: string) =>
  `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${color}"/>`;

/** A part of each kind, as lookLayer.ts lines them up: the light before the land, the disc before the subject, and each line before its icon. */
const LAYER = {
  clip: '<clipPath id="clip"><rect x="0" y="0" width="480" height="75"/></clipPath>',
  banner: part('banner', bar(0, 0, 480, 75, '#111111')),
  light: part('scenery', '<g clip-path="url(#clip)"><circle cx="420" cy="50" r="60" fill="#222222"/><circle cx="420" cy="50" r="40" fill="#333333"/></g>'),
  land: part('scenery', '<g clip-path="url(#clip)"><path d="M0 70L240 50L480 70V75H0Z" fill="#444444"/></g>'),
  disc: part('drawing', '<circle cx="420" cy="40" r="20" fill="#555555"/>'),
  subject: part('drawing', '<circle cx="420" cy="45" r="15" fill="#666666"/>'),
  paws: part('drawing', '<circle cx="420" cy="78" r="6" fill="#777777"/>'),
  firstLine: part('headingLines', bar(11, 100, 150, 2.2, '#888888')),
  firstIcon: part('headingIcons', '<circle cx="80" cy="92" r="5" fill="#999999"/><circle cx="80" cy="92" r="2" fill="#aaaaaa"/>'),
  secondLine: part('headingLines', bar(171, 100, 150, 2.2, '#888888')),
  secondIcon: part('headingIcons', '<circle cx="240" cy="92" r="5" fill="#999999"/><circle cx="240" cy="92" r="2" fill="#aaaaaa"/>'),
  border: part('bottomBorder', bar(11, 350, 440, 3, '#bbbbbb') + bar(440, 340, 10, 13, '#cccccc')),
};

const xmlOf = (layer: Partial<typeof LAYER>, more: Partial<LookObjectsRequest> = {}) =>
  lookObjects({ markup: Object.values(layer).join(''), nameOf: (piece) => PIECE_NAMES[piece], ...SHEET, scale: 1, ...more });
const colorsOf = ({ shapes }: ReadObject) => shapes.map(({ color }) => color);
const rounded = (numbers: number[]) => numbers.map((number) => Number(number.toFixed(1)));
/** Everything but the numbers that tell objects apart. */
const withoutIds = (xml: string) => xml.replace(/ id="\d+"/g, '');

describe('the pieces of a look on the slide', () => {
  it('are one object each, called after the piece, the bottom one first', () => {
    const objects = readObjects(xmlOf(LAYER));
    expect(objects.map((object) => [object.name, ...colorsOf(object)])).toEqual([
      ['Glow up: Banner', '111111'],
      ['Glow up: Scenery', '222222', '333333', '444444'],
      ['Glow up: Drawing', '555555', '666666', '777777'],
      ['Glow up: Heading lines', '888888'],
      ['Glow up: Heading icons', '999999', 'AAAAAA'],
      ['Glow up: Heading lines', '888888'],
      ['Glow up: Heading icons', '999999', 'AAAAAA'],
      ['Glow up: Bottom border', 'BBBBBB', 'CCCCCC'],
    ]);
    expect(objects.filter(({ isGroup }) => isGroup).map(({ name }) => name)).toEqual(
      ['Scenery', 'Drawing', 'Heading icons', 'Heading icons', 'Bottom border'].map((name) => `Glow up: ${name}`),
    );
  });

  it('stay apart for each heading, so that its line and its icon can move along with it', () => {
    // two lines without an icon between them, and one that is made of two bars
    const { firstLine, secondLine } = LAYER;
    const third = part('headingLines', bar(331, 100, 150, 1, '#888888') + bar(331, 100, 40, 2.2, '#888888'));
    const objects = readObjects(xmlOf({ firstLine, secondLine, border: third }));
    expect(objects.map(({ isGroup, shapes }) => [isGroup, shapes.length])).toEqual([[false, 1], [false, 1], [true, 2]]);
    const icons = readObjects(xmlOf({ firstIcon: LAYER.firstIcon, secondIcon: LAYER.secondIcon }));
    expect(icons.map(({ isGroup, shapes }) => [isGroup, shapes.length])).toEqual([[true, 2], [true, 2]]);
  });

  it('have a frame that goes around all of their shapes', () => {
    const [banner, scenery, drawing] = readObjects(xmlOf(LAYER));
    expect(rounded(banner!.frame)).toEqual([0, 0, 480, 75]);
    expect(rounded(scenery!.frame)).toEqual([0, 0, 480, 75]);
    expect(rounded(drawing!.frame)).toEqual([400, 20, 440, 84]);
  });

  it('have each shape where the poster has it, in a group and alone', () => {
    const boxesOf = ({ shapes }: ReadObject) => shapes.map(({ polygons }) => {
      const [across, down] = [polygons.flat().map(([x]) => x), polygons.flat().map(([, y]) => y)];
      return rounded([Math.min(...across), Math.min(...down), Math.max(...across), Math.max(...down)]);
    });
    const [banner, , drawing, firstLine, firstIcon] = readObjects(xmlOf(LAYER));
    expect(boxesOf(banner!)).toEqual([[0, 0, 480, 75]]);
    expect(boxesOf(drawing!)).toEqual([[400, 20, 440, 60], [405, 30, 435, 60], [414, 72, 426, 84]]);
    expect(boxesOf(firstLine!)).toEqual([[11, 100, 161, 102.2]]);
    expect(boxesOf(firstIcon!)).toEqual([[75, 87, 85, 97], [78, 90, 82, 94]]);
  });

  it.each([
    ['the banner', ['banner'], 'Banner'],
    ['the scenery', ['light', 'land'], 'Scenery'],
    ['the drawing', ['disc', 'subject', 'paws'], 'Drawing'],
    ['the heading lines', ['firstLine', 'secondLine'], 'Heading lines'],
    ['the heading icons', ['firstIcon', 'secondIcon'], 'Heading icons'],
    ['the bottom border', ['border'], 'Bottom border'],
  ])('without %s are the others, unchanged', (_name, parts, name) => {
    const others = Object.fromEntries(Object.entries(LAYER).filter(([key]) => !parts.includes(key)));
    const [all, found] = [readObjects(xmlOf(LAYER)), readObjects(xmlOf(others))];
    const wanted = all.filter((object) => object.name !== `Glow up: ${name}`);
    expect(wanted.length).toBeLessThan(all.length);
    const withoutNumbers = (objects: ReadObject[]) => JSON.stringify(objects, (key, value) => (key === 'id' ? undefined : value));
    expect(withoutNumbers(found)).toBe(withoutNumbers(wanted));
  });

  it('with nothing left inside the sheet have no group', () => {
    const outside = part('drawing', '<circle cx="-50" cy="40" r="20"/><circle cx="600" cy="40" r="20"/>');
    expect(readObjects(xmlOf({ banner: LAYER.banner, subject: outside, border: LAYER.border })).map(({ name }) => name)).toEqual(['Glow up: Banner', 'Glow up: Bottom border']);
    expect(xmlOf({ subject: outside })).toBe('');
    expect(xmlOf({})).toBe('');
  });

  it('with one shape left inside the sheet are that shape', () => {
    const halfOutside = part('drawing', '<circle cx="-50" cy="40" r="20"/><circle cx="50" cy="40" r="20" fill="#666666"/>');
    const [drawing, ...others] = readObjects(xmlOf({ subject: halfOutside }));
    expect(others).toEqual([]);
    expect([drawing!.name, drawing!.isGroup, ...colorsOf(drawing!)]).toEqual(['Glow up: Drawing', false, '666666']);
  });

  it('have numbers of their own, far above those of the words and figures', () => {
    const ids = [...xmlOf(LAYER).matchAll(/<p:cNvPr id="(\d+)"/g)].map(([, id]) => Number(id));
    expect(ids, 'eight objects, and the shapes inside five of them').toHaveLength(8 + 3 + 3 + 2 + 2 + 2);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Math.min(...ids)).toBeGreaterThan(10_000);
  });

  it('are marked as decoration, and have no line around them; one that somebody adds goes all the way around', () => {
    const slide = xmlOf(LAYER);
    const count = (text: string) => slide.split(text).length - 1;
    expect(count('<adec:decorative ')).toBe(count('<p:cNvPr '));
    expect(count('<a:ln><a:noFill/></a:ln>')).toBe(count('<p:sp>'));
    expect(count('<a:close/>')).toBe(count('<a:moveTo>'));
  });
});

describe('a poster larger than PowerPoint takes', () => {
  it('has a look with every place and size half as large', () => {
    const numbers = (xml: string) => [...xml.matchAll(/ (?:x|y|cx|cy|w|h)="(-?\d+)"/g)].map(([, value]) => Number(value));
    const [whole, half] = [numbers(xmlOf(LAYER)), numbers(xmlOf(LAYER, { scale: 0.5 }))];
    expect(whole.length).toBeGreaterThan(200);
    expect(half).toHaveLength(whole.length);
    const wrong = half.filter((value, i) => Math.abs(value - whole[i]! / 2) > 2); // two of 914,400 in an inch, from rounding
    expect(wrong).toEqual([]);
    expect(withoutIds(xmlOf(LAYER, { scale: 0.5 })).replace(/-?\d+/g, '')).toBe(withoutIds(xmlOf(LAYER)).replace(/-?\d+/g, ''));
  });

  it('has its banner across the whole slide', () => {
    const wide = lookObjects({ markup: part('banner', bar(0, 0, 720, 90, '#111111')), nameOf: () => 'Banner', width: 720, height: 480, scale: 0.5 });
    // 36 by 4.5 inches on a slide of 36 by 24, for a poster of 72 by 48
    expect(wide).toContain('<a:off x="0" y="0"/><a:ext cx="32918400" cy="4114800"/>');
  });
});
