/**
 * The PowerPoint file of a poster that wears a Glow up: the pieces of the look
 * lie behind the words, and the words take its colors. Most looks here are made
 * by hand, so that every color and every place in the file is known.
 */
import { describe, expect, it } from 'vitest';
import type { PieceId, PosterLook } from '@postr/shared';
import { LANDSCAPE, posterBoxes } from '@/glowup/__tests__/posterBoxes';
import { drawLook } from '@/glowup/drawing/lookLayer';
import type { LookOnPaper } from '@/glowup/dress';
import { newLook } from '@/glowup/look';
import { TOPICS } from '@/glowup/topics';
import { parsePptx } from '@/import/pptx/parsePptx';
import { TINY_PNG_BYTES, makeFixtureDoc } from './fixtures';
import { COLORS, LOOK, PALETTE, fileOf, headingsWith, slideOf } from './posterFile';
import { colorIn, inches, letterColor, piecesOf, saying, settings } from './slideObjects';
import type { SlideObject } from './slideObjects';

/** What the letters are colored with: on a plain poster, and with LOOK. */
const TEXTS = [
  { what: 'the title', words: 'Whisker Maps & ', plain: '1A1A26', dressed: 'FFFFFF' },
  { what: 'the names', words: 'John Smith', plain: '1A1A26', dressed: 'FFEECC' },
  { what: 'the marks beside a name', words: '1,†', plain: '7C6AED', dressed: 'FFEECC' },
  { what: 'the affiliations', words: 'Sample Research Institute', plain: '6B7280', dressed: 'CCEEFF' },
  { what: 'a heading', words: 'Methods', plain: '7C6AED', dressed: '225588' },
  { what: 'the word "References"', words: 'References', plain: '7C6AED', dressed: '225588' },
  { what: 'body text', words: 'We measured ', plain: '1A1A26', dressed: '1A1A26' },
] as const;

describe('a poster without a look', () => {
  it.each([undefined, null])('has no piece of one in its file (look: %s)', async (look) => {
    expect(piecesOf(await slideOf(look))).toEqual([]);
  });

  it.each(TEXTS)('gives $what its own color', async ({ words, plain }) => {
    expect(letterColor(saying(await slideOf(), words), words)).toBe(plain);
  });
});

describe('a poster with a look', () => {
  it('has the look behind every word: its pieces are the first objects on the slide, each under its name', async () => {
    const slide = await slideOf(LOOK);
    const pieces = piecesOf(slide);
    expect(slide.slice(0, 4)).toEqual(pieces);
    expect(pieces.map(({ name, place }) => [name, place])).toEqual([
      ['Glow up: Banner', [0, 0, inches(48), inches(7.5)]],
      ['Glow up: Heading lines', [inches(2), inches(9.2), inches(15), inches(0.2)]],
      ['Glow up: Heading icons', [inches(9), inches(8.2), inches(0.8), inches(0.8)]],
      ['Glow up: Bottom border', [inches(1), inches(35), inches(44), inches(0.5)]],
    ]);
  });

  it('calls the line under the title of a Close-up "Title line", as the panel does', async () => {
    const [first] = await slideOf({ ...LOOK, look: newLook('closeup', 'cats') });
    expect(first!.name).toBe('Glow up: Title line');
  });

  it.each(TEXTS)('gives $what the color it has on the sheet', async ({ words, dressed }) => {
    expect(letterColor(saying(await slideOf(LOOK), words), words)).toBe(dressed);
  });

  it.each(['bottom', 'thick'] as const)('leaves out the poster’s own line under a heading (%s), because the look draws one there', async (border) => {
    const plain = await slideOf(null, headingsWith(border));
    const dressed = await slideOf(LOOK, headingsWith(border));
    const isOwnLine = ({ element }: SlideObject) => element.getElementsByTagName('a:prstGeom')[0]?.getAttribute('prst') === 'line';
    expect([plain, dressed].map((slide) => slide.filter(isOwnLine).length)).toEqual([1, 0]);
  });
});

describe('a word in the title that somebody colored by hand', () => {
  /** On white, #777777 has a contrast of 4.48 to 1 and #767676 one of 4.54. Words need 4.5. */
  it.each([
    ['takes the title’s color where it would vanish on the banner', '#777777', '#ffffff', '1F3A5F'],
    ['does so too when its color is saved as red, green and blue', 'rgb(250, 250, 250)', '#ffffff', '1F3A5F'],
    ['keeps its own color where that stays readable', '#767676', '#ffffff', '767676'],
    ['keeps its own color without a banner behind it', '#777777', undefined, '777777'],
  ])('%s', async (_what, color, banner, expected) => {
    const content = `Maps and <span style="color: ${color}">naps</span>`;
    const blocks = makeFixtureDoc().blocks.map((block) => (block.type === 'title' ? { ...block, content } : block));
    const slide = await slideOf({ ...LOOK, colors: { ...COLORS, banner, title: '#1f3a5f' } }, { blocks });
    expect(letterColor(saying(slide, 'Maps and '), 'naps')).toBe(expected);
  });
});

it('on a poster larger than 56 inches, which PowerPoint takes at half size, is at half size too, so that each piece stays at its words', async () => {
  const slide = await slideOf(LOOK, { widthIn: 72, heightIn: 48 });
  const [banner, line, icon] = piecesOf(slide).map(({ place }) => place);
  expect(banner).toEqual([0, 0, inches(24), inches(3.75)]);
  expect(line).toEqual([inches(1), inches(4.6), inches(7.5), inches(0.1)]);
  expect(icon).toEqual([inches(4.5), inches(4.1), inches(0.4), inches(0.4)]);
  expect(saying(slide, 'Methods').place).toEqual([1, 4, 7.5, 0.95].map(inches));
});

/** The look as the app draws it for a paid file, on a made-up poster of the same size. */
function drawnLook(off: PieceId[] = [], id: PosterLook['id'] = 'day'): LookOnPaper {
  const look = { ...newLook(id, 'cats'), off };
  const { markup, colors } = drawLook({
    look, topics: TOPICS, blocks: posterBoxes(LANDSCAPE), sheet: LANDSCAPE, paper: PALETTE.bg, logoId: 'logo', clipId: 'clip', forOtherComputers: true,
  });
  return { look, markup, colors };
}

describe('a look without some of its pieces', () => {
  const ALL = ['Banner', 'Scenery', 'Drawing', 'Heading lines', 'Heading icons', 'Bottom border'];
  const shortName = ({ name }: SlideObject) => name.replace('Glow up: ', '');
  const namesOn = (slide: SlideObject[]) => [...new Set(piecesOf(slide).map(shortName))];
  /** Every object has a number, and with fewer objects the numbers move. */
  const withoutNumbers = ({ element }: SlideObject) => element.outerHTML.replace(/ id="\d+"/g, '');

  // Without the scenery the drawing gets a disc behind it, and without the drawing the light in the scenery moves.
  it.each<[string, PieceId, string[], string[]]>([
    ['the banner, and the scenery that stands in it', 'banner', ['Banner', 'Scenery'], ['Drawing']],
    ['the scenery', 'scenery', ['Scenery'], ['Drawing']],
    ['the drawing', 'drawing', ['Drawing'], ['Scenery']],
    ['the heading lines', 'headingLines', ['Heading lines'], []],
    ['the heading icons', 'headingIcons', ['Heading icons'], []],
    ['the bottom border', 'bottomBorder', ['Bottom border'], []],
  ])('lacks the group of %s, and the rest stays', async (_which, off, gone, changed) => {
    const [whole, rest] = [await slideOf(drawnLook()), await slideOf(drawnLook([off]))];
    expect(namesOn(whole)).toEqual(ALL);
    expect(namesOn(rest)).toEqual(ALL.filter((name) => !gone.includes(name)));

    const others = (slide: SlideObject[]) => piecesOf(slide).filter((each) => ![...gone, ...changed].includes(shortName(each))).map(withoutNumbers);
    expect(others(rest)).toEqual(others(whole));
    const wordsOn = (slide: SlideObject[]) => slide.filter(({ words }) => words).map(({ words, place }) => [words, place]);
    expect(wordsOn(rest)).toEqual(wordsOn(whole));
  });

  it('lacks the line under the title of a Close-up', async () => {
    const whole = namesOn(await slideOf(drawnLook([], 'closeup')));
    expect(whole).toContain('Title line');
    expect(namesOn(await slideOf(drawnLook(['banner'], 'closeup')))).toEqual(whole.filter((name) => name !== 'Title line'));
  });

  // On the sheet a line under a heading is the last thing inside the frame: 1.5 units thick and pale, or 3 and in the full color.
  it.each([
    ['its own pale line', 'bottom', 0.15, '27000'],
    ['its own thick line', 'thick', 0.3, null],
  ] as const)('gives a heading %s and its color back when the heading lines are off', async (_which, border, thickness, share) => {
    const slide = await slideOf(drawnLook(['headingLines']), headingsWith(border));
    const words = saying(slide, 'Methods');
    const line = slide[slide.indexOf(words) + 1]!;
    expect(letterColor(words, 'Methods')).toBe('7C6AED');
    expect(line.place).toEqual([2.1, 8 + 1.9 - 0.1 - thickness / 2, 14.8, 0].map(inches));
    expect([settings(line, 'a:ln', 'w'), colorIn(line.element)]).toEqual([[`${inches(thickness)}`], '7C6AED']);
    expect(settings(line, 'a:alpha', 'val'), 'how much of the color').toEqual(share ? [share] : []);
  });
});

describe('the file opened in Postr again', () => {
  it.each(['bottom', 'left', 'box'] as const)('gives the words, the figure and the table back, and nothing of the look (headings: %s)', async (border) => {
    const { doc, media, title, warnings } = parsePptx((await fileOf(drawnLook(), headingsWith(border))).bytes);
    expect(title).toBe('Whisker Maps & Naps: 100% Cat Science');
    expect(doc.blocks.map(({ type }) => type), 'with a caption each for the figure and the table').toEqual([
      'title', 'text', 'heading', 'text', 'image', 'text', 'table', 'text', 'text', 'text',
    ]);
    const words = doc.blocks.map(({ content }) => content).join(' ');
    for (const each of ['John Smith', 'Methods', 'We measured', 'Nap duration by whisker length', 'Rotated aside', 'References']) expect(words).toContain(each);
    expect(words, 'white letters of a banner would be lost on white paper').not.toContain('color');
    expect(media.map(({ bytes }) => bytes)).toEqual([TINY_PNG_BYTES]);
    expect(doc.blocks.find(({ type }) => type === 'table')!.tableData!.cells).toEqual(['Group', 'Naps', 'Cats &amp; kittens', '42']);
    expect(warnings).toEqual([]);
  });
});
