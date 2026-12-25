/**
 * Where the pieces of a look go on a poster, and when one stays away. The
 * posters are made-up boxes, because a unit test has no layout; whole posters
 * are measured in a browser by scripts/glow-up-check.mjs.
 */
import { describe, expect, it } from 'vitest';
import type { PosterLook, TopicId } from '@postr/shared';
import { HEADING_RULES } from '../drawing/headingRules';
import type { DrawnLook } from '../drawing/lookLayer';
import { drawLook } from '../drawing/lookLayer';
import type { BlockBox, Sheet } from '../drawing/placement';
import type { Box } from '../drawing/types';
import { DRAWING_SIZES, TOPIC_IDS, newLook } from '../look';
import { TOPICS } from '../topics';
import { LANDSCAPE, box, posterBoxes } from './posterBoxes';

const DAY = newLook('day', 'cats');
const LOGO = 'logo';

function draw(blocks: readonly BlockBox[], look: PosterLook = DAY, sheet: Sheet = LANDSCAPE, paper = '#ffffff'): DrawnLook {
  return drawLook({ look, topics: TOPICS, blocks, sheet, paper, logoId: LOGO, clipId: 'clip' });
}

const shown = (drawn: DrawnLook) => Object.keys(drawn.pieces);
const heightOf = (boxes: readonly Box[] | undefined) => (boxes?.[0] ? boxes[0][3] - boxes[0][1] : 0);
const overlaps = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** The parts of a drawing on the right, where they were drawn: `place`, the box around all of them, also covers free corners. */
function partsOf(topic: TopicId, [left, top, , ledge]: Box): Box[] {
  const { outline } = TOPICS[topic].standing;
  const [start, height] = [Math.min(...outline.map((part) => part[0])), -Math.min(...outline.map((part) => part[1]))];
  const scale = (ledge - top) / height;
  return outline.map(([from, up, to, down]) => [left + (from - start) * scale, ledge + up * scale, left + (to - start) * scale, ledge + down * scale]);
}

describe('the header', () => {
  it('gets the banner, the scenery and the drawing', () => {
    expect(shown(draw(posterBoxes(LANDSCAPE)))).toEqual(['banner', 'scenery', 'drawing', 'headingLines', 'headingIcons', 'bottomBorder']);
  });

  it('without a word in it, keeps the poster as it is there', () => {
    const blocks = posterBoxes(LANDSCAPE).map((block) => (['title', 'authors'].includes(block.type) ? { ...block, lines: [] } : block));
    const drawn = draw(blocks);
    expect(shown(drawn)).toEqual(['headingLines', 'headingIcons', 'bottomBorder']);
    expect(drawn.colors).not.toHaveProperty('title');
    expect(drawn.colors).not.toHaveProperty('names');
  });

  it('longer words get a smaller drawing, then none, and no word is covered', () => {
    const heights = [240, 330, 380, 410, 450].map((width) => {
      const blocks = posterBoxes(LANDSCAPE, { titleWidth: width, namesWidth: width });
      const { drawing = [] } = draw(blocks).pieces;
      const words = blocks.flatMap((block) => (block.type === 'title' || block.type === 'authors' ? block.lines : []));
      expect(drawing.some((place) => words.some((line) => overlaps(place, line)))).toBe(false);
      return heightOf(drawing);
    });
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    expect(heights[0]).toBeGreaterThan(heights[2]!);
    expect(heights[2]).toBeGreaterThan(0);
    expect(heights.at(-1)).toBe(0);
  });

  it.each(DRAWING_SIZES)('beside a logo in the corner, a drawing of size %s stays clear of it', (drawingSize) => {
    const logo: Box = [420, 10, 470, 50];
    const blocks = [...posterBoxes(LANDSCAPE, { titleWidth: 180 }), box('university', 'logo', logo)];
    const placeOf = (topic: TopicId) => draw(blocks, { ...newLook('day', topic), drawingSize }).pieces.drawing![0]!;
    const behindIt = TOPIC_IDS.filter((topic) => partsOf(topic, placeOf(topic)).some((part) => overlaps(part, logo)));
    expect(behindIt).toEqual([]);
  });

  it('moves the drawing to the other side where only that one has room', () => {
    const blocks = posterBoxes(LANDSCAPE).map((block) => {
      const onTheRight: Box = [200, block.y, 472, block.y + 14];
      return block.type === 'title' || block.type === 'authors' ? { ...block, lines: [onTheRight] } : block;
    });
    const [place] = draw(blocks).pieces.drawing ?? [];
    expect(place![2]).toBeLessThan(200);
  });

  it('in a side column becomes a panel behind the title', () => {
    const blocks = [
      box('title', 'title', [11, 12, 150, 80], [[11, 12, 140, 30], [11, 32, 130, 50]]),
      box('authors', 'authors', [11, 84, 150, 100], [[11, 84, 120, 92]]),
      box('heading', 'heading', [170, 12, 460, 28], [[170, 12, 230, 24]], [170, 27, 460, 28]),
      box('text', 'text', [170, 34, 460, 340], [[170, 34, 450, 44], [170, 326, 400, 336]]),
      box('below', 'text', [11, 130, 150, 300], [[11, 130, 140, 140]]),
    ];
    const drawn = draw(blocks);
    expect(shown(drawn)).toEqual(['banner', 'headingLines', 'headingIcons', 'bottomBorder']);
    const [panel] = drawn.pieces.banner!;
    expect(panel!.slice(0, 2)).toEqual([0, 0]);
    expect(panel![2]).toBeGreaterThan(140);
    expect(panel![2]).toBeLessThan(170);
    expect(panel![3]).toBeGreaterThan(92);
    expect(panel![3]).toBeLessThan(130);
  });

  it('with other words in it keeps no banner, and title and names keep their colors', () => {
    const intruder = box('note', 'text', [20, 20, 90, 70], [[20, 20, 90, 30], [20, 32, 90, 70]]);
    const drawn = draw([...posterBoxes(LANDSCAPE, { titleWidth: 300 }), intruder]);
    expect(shown(drawn)).toEqual(['headingLines', 'headingIcons', 'bottomBorder']);
    expect(drawn.colors).not.toHaveProperty('title');
    expect(drawn.colors).not.toHaveProperty('names');
    expect(drawn.colors).not.toHaveProperty('affiliations');
  });

  it('in a side column with other words over it gets no panel', () => {
    const blocks = [
      box('title', 'title', [11, 12, 150, 80], [[11, 12, 140, 30], [11, 60, 130, 78]]),
      box('note', 'text', [11, 34, 150, 56], [[11, 34, 140, 56]]),
      box('text', 'text', [170, 12, 460, 340], [[170, 12, 450, 24]]),
    ];
    expect(draw(blocks).pieces).not.toHaveProperty('banner');
  });

  it('with the names among other words carries the title alone', () => {
    const blocks = posterBoxes(LANDSCAPE).map((block) =>
      block.type === 'authors' ? box('authors', 'authors', [11, 120, 150, 135], [[11, 120, 100, 128]]) : block,
    );
    const { pieces, colors } = draw(blocks);
    const [[, , , bannerEnds]] = pieces.banner as [Box];
    expect(bannerEnds).toBeLessThan(86);
    expect(pieces.drawing![0]![3], 'the drawing stands on the banner’s lower edge').toBeCloseTo(bannerEnds, 0);
    expect(colors).toHaveProperty('title');
    expect(colors).not.toHaveProperty('names');
  });

  it('with text that begins a hair above the end of the names carries the title alone', () => {
    const blocks = posterBoxes(LANDSCAPE).map((block) =>
      block.type === 'heading' ? { ...block, y: 70, h: 14, lines: [[block.x, 70, block.x + 50, 81]] as const, underline: null } : block,
    );
    const { pieces, colors } = draw(blocks);
    expect(pieces.banner![0]![3]).toBeLessThan(56);
    expect(colors).not.toHaveProperty('names');
  });
});

describe('the bottom margin', () => {
  it.each<[string, number, 'full' | 'thin' | 'none']>([
    ['text that ends high up', 300, 'full'],
    ['text down to the margin', 350, 'thin'],
    ['text down to the edge', 353, 'none'],
  ])('%s', (_name, textEndsAt, expected) => {
    const { bottomBorder } = draw(posterBoxes(LANDSCAPE, { textEndsAt })).pieces;
    const height = heightOf(bottomBorder);
    expect(height > 6 ? 'full' : height > 0 ? 'thin' : 'none').toBe(expected);
    if (bottomBorder) expect(bottomBorder[0]![1]).toBeGreaterThan(textEndsAt);
  });

  it.each([
    ['on the left, where it comes', 11],
    ['in the middle', 234],
    ['on the right', 440],
    ['in the corner', 465],
  ])('runs on the longer side of Postr’s logo: %s', (_where, left) => {
    const logo = box(LOGO, 'logo', [left, 342, left + 10, 352]);
    const [border] = draw([...posterBoxes(LANDSCAPE), logo]).pieces.bottomBorder!;
    expect(overlaps(border!, [logo.x, logo.y, logo.x + logo.w, logo.y + logo.h])).toBe(false);
    expect(border![2] - border![0], 'at least half as long as the sheet is wide, or nearly').toBeGreaterThan(LANDSCAPE.width * 0.4);
  });

  it('has no object at its end where Postr’s logo stands above it', () => {
    const logo = box(LOGO, 'logo', [410, 330, 440, 346]);
    const { bottomBorder } = draw([...posterBoxes(LANDSCAPE), logo]).pieces;
    expect(overlaps(bottomBorder![0]!, [410, 330, 440, 346])).toBe(false);
  });
});

describe('another sheet', () => {
  it.each<[string, Sheet]>([
    ['upright, 24 × 36 inches', { width: 240, height: 360 }],
    ['small, 24 × 18 inches', { width: 240, height: 180 }],
    ['wide, 56 × 28 inches', { width: 560, height: 280 }],
  ])('%s: every piece stays on it', (_name, sheet) => {
    const { pieces } = draw(posterBoxes(sheet, { titleWidth: sheet.width / 3, textEndsAt: 170 }), DAY, sheet);
    expect(pieces.banner).toEqual([[0, 0, sheet.width, expect.any(Number)]]);
    for (const [left, top, right, bottom] of Object.values(pieces).flat()) {
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(sheet.width);
      expect(bottom).toBeLessThanOrEqual(sheet.height);
    }
  });
});

describe('headings', () => {
  it('with a line get it thicker, and it stops above the text', () => {
    const [line] = draw(posterBoxes(LANDSCAPE)).pieces.headingLines!;
    expect(line![1]).toBe(100);
    expect(heightOf([line!])).toBeCloseTo(2.2);
    expect(line![3]).toBeLessThan(106);
  });

  it('with text close below them get a line that is only as thick as fits', () => {
    const blocks = posterBoxes(LANDSCAPE).map((block) => (block.type === 'text' ? { ...block, y: 103, lines: [[block.x, 103, block.x + 90, 111]] as const } : block));
    const [line] = draw(blocks).pieces.headingLines!;
    expect(line![1]).toBe(100);
    expect(heightOf([line!])).toBeCloseTo(1.8);
  });

  it('get the look’s line where their own one was, which takes no color meanwhile', () => {
    const underline: Box = [165.33, 169.47, 314.67, 170.47];
    const blocks = posterBoxes(LANDSCAPE).map((block) => (block.id === 'heading-0' ? { ...block, underline } : block));
    const [line] = draw(blocks.filter((block) => block.type !== 'text')).pieces.headingLines!;
    [165.33, 169.47, 314.67, 171.67].forEach((edge, i) => expect(line![i]).toBeCloseTo(edge));
  });

  describe('come with lines in five styles', () => {
    const LINES = HEADING_RULES.map(({ name }, version) => [name, version] as const);
    /** The rectangles of the first heading's line, from left to right. */
    const partsOfLine = (look: PosterLook, words: Box = [11, 86, 61, 97]) => {
      const blocks = posterBoxes(LANDSCAPE).map((block) => (block.id === 'heading-0' ? { ...block, lines: [words] } : block));
      const { markup } = draw(blocks, look);
      const [first] = markup.match(/<g data-piece="headingLines"[^>]*>.*?<\/g>/)!;
      return [...first.matchAll(/x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
        .map(([, ...edges]) => edges.map(Number))
        .sort((a, b) => a[0]! - b[0]!);
    };
    const [LEFT, RIGHT] = [11, 11 + 440 / 3];

    it.each(LINES)('%s fills the same strip as the others, between the heading and its text', (_name, version) => {
      const parts = partsOfLine({ ...DAY, versions: { headingLines: version } });
      for (const [x, y, width, height] of parts) {
        expect(x).toBeGreaterThanOrEqual(LEFT - 0.01);
        expect(x! + width!).toBeLessThanOrEqual(RIGHT + 0.01);
        expect(y).toBeGreaterThanOrEqual(100);
        expect(y! + height!).toBeLessThanOrEqual(102.21);
      }
    });

    it('that differ from each other', () => {
      const drawn = LINES.map(([, version]) => JSON.stringify(partsOfLine({ ...DAY, versions: { headingLines: version } })));
      expect(new Set(drawn).size).toBe(5);
    });

    it('that begin where the words begin', () => {
      const shortBar = { ...DAY, versions: { headingLines: 1 } };
      const thick = (parts: number[][]) => parts.find(([, , , height]) => height! > 1)!;
      const [left, middle, right] = [[11, 86, 61, 97], [59, 86, 109, 97], [107, 86, 157, 97]].map((words) => thick(partsOfLine(shortBar, words as unknown as Box)));
      expect(left![0]).toBeCloseTo(LEFT, 1);
      expect(middle![0]! + middle![2]! / 2).toBeCloseTo((LEFT + RIGHT) / 2, 1);
      expect(right![0]! + right![2]!).toBeCloseTo(RIGHT, 1);
    });

    it('and Close-up keeps the plain one as thin as the heading’s own', () => {
      const closeup = newLook('closeup', 'cats');
      expect(partsOfLine(closeup)).toEqual([[LEFT, 100, expect.closeTo(RIGHT - LEFT, 1), 1]]);
      expect(partsOfLine({ ...closeup, versions: { headingLines: 3 } })[0]![3]).toBeCloseTo(2.2);
    });

    it('and one that this app does not know is the first', () => {
      expect(partsOfLine({ ...DAY, versions: { headingLines: 77 } })).toEqual(partsOfLine(DAY));
    });
  });

  it('without a line get none, and their own style takes the color', () => {
    const { pieces, colors } = draw(posterBoxes(LANDSCAPE, { headingHasLine: false }));
    expect(pieces).not.toHaveProperty('headingLines');
    expect(colors).toHaveProperty('headingLine');
  });

  it('have no icon where it would stand on other words', () => {
    const [first, ...rest] = posterBoxes(LANDSCAPE).filter((block) => block.type === 'heading');
    const beside = box('beside', 'text', [60, 86, 90, 97], [[60, 86, 90, 97]]);
    const others = posterBoxes(LANDSCAPE).filter((block) => block.type !== 'heading');
    expect(draw([...others, first!, ...rest, beside]).pieces.headingIcons).toHaveLength(2);
  });
});

describe('a dark sheet', () => {
  it('keeps the poster’s own colors where the look’s would be hard to read', () => {
    const blocks = posterBoxes(LANDSCAPE);
    expect(draw(blocks).colors).toMatchObject({ headingWords: expect.any(String), chart: expect.any(String) });
    const darkChart = { ...DAY, pieceColors: { chartColors: '#123456' } };
    expect(draw(blocks, darkChart).colors).toHaveProperty('chart', '#123456');
    const { colors } = draw(blocks, darkChart, LANDSCAPE, '#101820');
    expect(colors).not.toHaveProperty('headingWords');
    expect(colors).not.toHaveProperty('chart');
    expect(colors, 'words on the banner still take its colors').toHaveProperty('title');
    expect(draw(blocks, newLook('closeup', 'cats'), LANDSCAPE, '#101820').colors).not.toHaveProperty('title');
  });
});

describe('one piece fewer', () => {
  it.each(['scenery', 'drawing', 'headingLines', 'headingIcons', 'bottomBorder'] as const)('without %s the others stay where they are', (piece) => {
    const blocks = posterBoxes(LANDSCAPE);
    const { [piece]: gone, ...others } = draw(blocks).pieces;
    expect(gone).toBeDefined();
    expect(draw(blocks, { ...DAY, off: [piece] }).pieces).toEqual(others);
  });
});
