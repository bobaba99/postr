/**
 * Every topic in every look, with every version of its drawings, on a wide and on an upright poster: plain rules for the
 * shapes that go into a PowerPoint file. One topic: `-t cats`. Whether they look like the poster is measured in a
 * browser by scripts/glow-up-pptx-check.mjs.
 */
import { describe, expect, it, vi } from 'vitest';
import type { LookId, PosterLook, TopicId } from '@postr/shared';
import { LANDSCAPE, posterBoxes } from '@/glowup/__tests__/posterBoxes';
import { drawLook } from '@/glowup/drawing/lookLayer';
import type { Sheet } from '@/glowup/drawing/placement';
import { versionsOf } from '@/glowup/drawing/versions';
import { LOOK_IDS, PIECE_NAMES, SWAPPABLE_PIECES, TOPIC_IDS, VARIED_PIECES, newLook } from '@/glowup/look';
import { TOPICS } from '@/glowup/topics';
import { lookObjects } from '../lookObjects';
import { endingWork } from './counting';
import { readObjects } from './readBack';

vi.setConfig({ testTimeout: 60_000 }); // for a busy computer

const EMU = 91_440; // in a tenth of an inch, the unit of the sheet
const POSTERS = {
  wide: { sheet: LANDSCAPE, blocks: posterBoxes(LANDSCAPE) },
  upright: { sheet: { width: 240, height: 360 }, blocks: posterBoxes({ width: 240, height: 360 }, { titleWidth: 80, namesWidth: 80 }) },
};
type Poster = keyof typeof POSTERS;

/** What a poster with three headings has on its slide, the bottom one first. */
const HEADINGS = Array.from({ length: 3 }, () => ['Heading lines', 'Heading icons']).flat();
const OBJECTS: Record<LookId, string[]> = {
  day: ['Banner', 'Scenery', 'Drawing', ...HEADINGS, 'Bottom border'],
  night: ['Banner', 'Scenery', 'Drawing', ...HEADINGS, 'Bottom border'],
  closeup: ['Banner', 'Drawing', ...HEADINGS, 'Bottom border'],
  quiet: ['Banner', 'Heading lines', 'Heading lines', 'Heading lines'],
};

/** Every piece in the same version, and in its first one where it has fewer; the drawing stands on the left in every second look. */
const lookWith = (id: LookId, topic: TopicId, version: number): PosterLook => ({
  ...newLook(id, topic),
  versions: Object.fromEntries(VARIED_PIECES.map((piece) => [piece, version])),
  drawingSide: version % 2 ? 'left' : 'right',
});

function shapesOf(look: PosterLook, poster: Poster): { markup: string; xml: string } {
  const { sheet, blocks } = POSTERS[poster];
  const { markup } = drawLook({ look, topics: TOPICS, blocks, sheet, paper: '#ffffff', logoId: 'logo', clipId: 'clip', forOtherComputers: true });
  return { markup, xml: endingWork(() => lookObjects({ markup, nameOf: (piece) => PIECE_NAMES[piece], ...sheet, scale: 1 })) };
}

/** All that the reader of the drawings knows; anything else would be missing in the file, and nobody would be told. */
const KNOWN = { tags: ['g', 'path', 'circle', 'ellipse', 'rect', 'clipPath'], calls: ['translate', 'scale', 'rotate', 'path', 'url'] };
const unknownIn = (markup: string): string[] => [
  ...[...markup.matchAll(/<(\w+)/g)].flatMap(([, tag]) => (KNOWN.tags.includes(tag!) ? [] : [`<${tag}>`])),
  ...[...markup.matchAll(/(\w+)\(/g)].flatMap(([, call]) => (KNOWN.calls.includes(call!) ? [] : [`${call}()`])),
  ...(markup.match(/[\w-]*(?:opacity|filter|mask|miterlimit)="[^"]*"/g) ?? []),
];

/** Every tag is closed in its turn, and every setting stands in quotes. A real parser takes a minute for all looks, so it reads one of each topic below. */
function isWellFormed(xml: string): boolean {
  const TAG = /<(\/?)([\w:]+)(?: [\w:]+="[^"<&]*")*(\/?)>/g;
  const open: string[] = [];
  for (const [, closing, name, closesItself] of xml.matchAll(TAG)) {
    if (!closing && !closesItself) open.push(name!);
    if (closing && open.pop() !== name) return false;
  }
  return !open.length && !xml.replace(TAG, '');
}

/** The places that the frames and the lines of the shapes reach outside of the sheet. A curve's handles may lie anywhere. */
function outsideOf({ width, height }: Sheet, xml: string): string[] {
  const isOutside = (x: number, y: number) => x < 0 || y < 0 || x > width * EMU || y > height * EMU;
  const found: string[] = [];
  for (const [whole, x = '', y = '', cx = '', cy = '', path = ''] of xml.matchAll(/<a:off x="(.*?)" y="(.*?)"\/><a:ext cx="(.*?)" cy="(.*?)"\/>(?:<\/a:xfrm><a:custGeom>(.*?)<\/a:custGeom>)?/g)) {
    const [left, top] = [Number(x), Number(y)];
    const ends = [...path.matchAll(/x="(-?\d+)" y="(-?\d+)"\/><\/a:/g)].map(([, px, py]) => [left + Number(px), top + Number(py)] as const);
    if ([[left, top] as const, [left + Number(cx), top + Number(cy)] as const, ...ends].some(([px, py]) => isOutside(px, py))) found.push(whole.slice(0, 90));
  }
  return found;
}

/** Colors that the drawing does not name, and what is no color of six digits. */
function strangeColorsIn(xml: string, markup: string): string[] {
  const own = new Set([...markup.matchAll(/#([0-9a-f]{6})\b/gi)].map(([, color]) => color!.toUpperCase()));
  return [...xml.matchAll(/<a:srgbClr val="([^"]*)"/g)].map(([, color]) => color!).filter((color) => !/^[0-9A-F]{6}$/.test(color) || !own.has(color));
}

/** What breaks a rule, in words; empty is what we want. */
function problemsIn(xml: string, markup: string, sheet: Sheet): string[] {
  const ids = [...xml.matchAll(/<p:cNvPr id="(\d+)"/g)].map(([, id]) => Number(id));
  const groups = [...xml.matchAll(/<p:grpSp>(.*?)<\/p:grpSp>/g)].map(([, inside]) => inside!);
  return [
    ...unknownIn(markup).map((found) => `the drawing has ${found}`),
    ...(isWellFormed(xml) ? [] : ['the XML has a mistake']),
    ...(xml.match(/clip\w*|grad\w*|blip\w*|<p:pic|url\(/gi) ?? []).map((left) => `${left} is left`),
    ...strangeColorsIn(xml, markup).map((color) => `${color} is no color of the drawing`),
    ...outsideOf(sheet, xml).map((place) => `${place} is outside of the sheet`),
    ...groups.filter((inside) => !inside.includes('<p:sp>')).map(() => 'a group is empty'),
    ...(xml.match(/ (?:id|x|y|cx|cy|w|h)="(?!-?\d+")[^"]*"/g) ?? []).map((value) => `${value} is no whole number`),
    ...(new Set(ids).size === ids.length && ids.every((id) => id > 10_000) ? [] : ['two shapes have the same number, or a number is too low']),
    // the largest one of today has 574 KB before the file packs it, and 45 KB after
    ...(xml.length < 600 * 1024 ? [] : [`${Math.round(xml.length / 1024)} KB is too much`]),
  ];
}

const objectNames = (xml: string) => [...xml.matchAll(/name="Glow up: ([^"]*)"/g)].map(([, name]) => name);

describe.each(TOPIC_IDS)('%s', (topic) => {
  const count = Math.max(...SWAPPABLE_PIECES.map((piece) => versionsOf(TOPICS[topic], piece)));
  const looks = Array.from({ length: count }, (_, version) => LOOK_IDS.map((id) => [id, version] as const)).flat();

  it.each(looks)('in %s, version %s of its drawings, is plain shapes on the sheet', (id, version) => {
    for (const poster of ['wide', 'upright'] as const) {
      const { markup, xml } = shapesOf(lookWith(id, topic, version), poster);
      expect(objectNames(xml), poster).toEqual(OBJECTS[id]);
      expect([...new Set(problemsIn(xml, markup, POSTERS[poster].sheet))].slice(0, 8), poster).toEqual([]);
    }
  });

  it('is read by a real XML parser', () => {
    const objects = readObjects(shapesOf(lookWith('day', topic, 0), 'upright').xml);
    expect(objects.map(({ name }) => name)).toEqual(OBJECTS.day.map((name) => `Glow up: ${name}`));
    expect(objects.flatMap(({ shapes }) => shapes).length).toBeGreaterThan(30);
  });
});

describe('beside the topics', () => {
  const styles = Array.from({ length: versionsOf(TOPICS.any, 'headingLines') }, (_, style) => style);
  it.each(styles)('style %s of the heading lines is plain shapes, one object for each heading', (headingLines) => {
    const { markup, xml } = shapesOf({ ...newLook('quiet', 'any'), versions: { headingLines } }, 'wide');
    expect(objectNames(xml)).toEqual(OBJECTS.quiet);
    expect(problemsIn(xml, markup, LANDSCAPE)).toEqual([]);
  });
});
