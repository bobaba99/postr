/**
 * What every drawing of every topic keeps to, so that any of them can stand on
 * any poster: "New graphics" picks from all of them. One topic: `-t cats`.
 * To look at them: scripts/glow-up-drawings.mjs.
 */
import { describe, expect, it } from 'vitest';
import { commonArea } from '@/export/pptx/look/area';
import { areaOfLine } from '@/export/pptx/look/lines';
import { pointsOf, type Point } from '@/export/pptx/look/paths';
import { readLayer, type PaintedShape } from '@/export/pptx/look/readLayer';
import { WHITE } from '../drawing/colors';
import { paperColors, schemeFor, subjectColors, type LookStyle } from '../drawing/scheme';
import type { BorderZone, Box, DrawContext, Topic } from '../drawing/types';
import { versionOf, versionsOf } from '../drawing/versions';
import { SWAPPABLE_PIECES, TOPIC_IDS } from '../look';
import { TOPICS } from '../topics';

/** How far a shape may lean out of its box, in units: words stay 3 away from every box (OBSTACLE room in placement.ts). */
const SLACK = 2;

/** Lower than this above the ledge, a tail may leave the outline: it crosses there to hang down in the outer margin. */
const FREE_ABOVE_LEDGE = 8;

/** Everything a drawing may be made of. Patterns, masks, gradients and transparency print as pictures, or not at all, in some browsers. */
const TAGS = ['g', 'path', 'circle', 'ellipse', 'rect'];
const ATTRIBUTES = [
  'd', 'x', 'y', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'transform', 'fill', 'fill-rule', 'stroke', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'style', 'data-flat', 'data-lit', 'data-light',
];

function problemsIn(markup: string): string[] {
  const problems: string[] = [];
  for (const [, tag = '', list = ''] of markup.matchAll(/<([a-zA-Z]+)([^>]*?)\/?>/g)) {
    if (!TAGS.includes(tag)) problems.push(`<${tag}>`);
    for (const [, name = '', value = ''] of list.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) {
      if (!ATTRIBUTES.includes(name)) problems.push(name);
      if (/^(fill|stroke)$/.test(name) && value !== 'none' && !/^#[0-9a-f]{6}$/i.test(value)) problems.push(`${name}="${value}"`);
      if (name === 'style' && !/^clip-path:path\('[^']+'\) view-box$/.test(value)) problems.push(value.slice(0, 40));
      if (/NaN|undefined|Infinity/.test(value)) problems.push(`${name}="${value.slice(0, 60)}"`);
    }
  }
  return [...new Set(problems)];
}

const shapesOf = (markup: string): PaintedShape[] => readLayer(`<g data-piece="x">${markup}</g>`).flatMap(({ shapes }) => shapes);

/** Where a shape paints: the points around it and beside its line, or around what its clips leave of it. */
function paintedPoints({ outline, clips, rule, line, fill }: PaintedShape): Point[] {
  const tracks = pointsOf(outline, 0.2);
  if (!clips.length) return line ? tracks.flat().flatMap((point) => around(point, line.width / 2)) : tracks.flat();
  const cuts = clips.map((clip) => ({ polygons: pointsOf(clip, 0.2), rule: 'nonzero' as const }));
  const drawn = line ? tracks.flatMap((points, i) => areaOfLine({ points, closed: outline[i]!.closed }, line)) : [];
  return [
    ...(fill ? commonArea([{ polygons: tracks, rule }, ...cuts]) : []),
    ...(drawn.length ? commonArea([{ polygons: drawn, rule: 'nonzero' }, ...cuts]) : []),
  ].flat();
}

const around = ([x, y]: Point, reach: number): Point[] =>
  Array.from({ length: 8 }, (_, i): Point => [x + reach * Math.cos((i * Math.PI) / 4), y + reach * Math.sin((i * Math.PI) / 4)]);

/** The painted points that no box covers, rounded; empty is what we want. */
function outside(markup: string, boxes: readonly Box[], isChecked: (point: Point) => boolean = () => true): string[] {
  const isIn = ([x, y]: Point, [left, top, right, bottom]: Box) =>
    x >= left - SLACK && x <= right + SLACK && y >= top - SLACK && y <= bottom + SLACK;
  const found = shapesOf(markup).flatMap(paintedPoints).filter((point) => isChecked(point) && !boxes.some((box) => isIn(point, box)));
  return [...new Set(found.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`))].slice(0, 6);
}

function contextFor(topic: Topic, style: LookStyle, mirrored = false): DrawContext {
  const colors = paperColors(topic.colors);
  const scheme = schemeFor({ colors, style, own: {}, hasBanner: true, hasScenery: true });
  return {
    ...subjectColors(topic, colors, style, scheme.banner, undefined), colors, banner: scheme.banner,
    behind: scheme.scenery?.glow[2] ?? scheme.banner ?? WHITE, scale: 1, mirrored, reach: 40, hang: 20,
  };
}

const ROOMY: BorderZone = { left: 10, right: 451, bottom: 356.8, thin: 6, tall: 18, objectLeft: 421 };
const ZONES: [string, BorderZone][] = [
  ['with room for its object', ROOMY],
  ['thin', { ...ROOMY, thin: 4.5, tall: 0 }],
  ['on a narrow sheet', { ...ROOMY, right: 200, tall: 11, objectLeft: 170 }],
];

describe.each(TOPIC_IDS)('%s', (id) => {
  const topic = TOPICS[id];
  const versions = (piece: (typeof SWAPPABLE_PIECES)[number]) => Array.from({ length: versionsOf(topic, piece) }, (_, i) => i);
  const styles: LookStyle[] = ['day', 'night', 'closeup'];

  it.each(versions('drawing'))('subject %s is plain shapes inside its outline, also in a mirror', (version) => {
    const shown = versionOf(topic, 'drawing', version);
    for (const style of styles) for (const mirrored of [false, true]) {
      const { outline, draw, drawFront } = shown[style === 'closeup' ? 'closeup' : 'standing'];
      const context = contextFor(shown, style, mirrored);
      const body = draw(context);
      const front = drawFront?.(context) ?? '';
      expect(problemsIn(body + front), style).toEqual([]);
      expect(outside(body, outline, ([, y]) => y < -FREE_ABOVE_LEDGE), style).toEqual([]);
      const top = Math.min(...outline.map((box) => box[1]));
      const across = Math.max(...outline.map((box) => box[2])) - Math.min(...outline.map((box) => box[0]));
      expect(-top, `${style}: height`).toBeGreaterThan(40);
      expect(-top, `${style}: height`).toBeLessThan(style === 'closeup' ? 100 : 82);
      expect(across, `${style}: width`).toBeLessThan(140);
      expect(shapesOf(body + front).length, `${style}: shapes`).toBeLessThan(90);
    }
  });

  it.each(versions('headingIcons'))('heading icon %s fits its circle', (version) => {
    const { headingIcon } = versionOf(topic, 'headingIcons', version);
    const icon = headingIcon('#123456', '#fedcba');
    expect(problemsIn(icon)).toEqual([]);
    expect(outside(icon, [[-7, -7, 7, 7]])).toEqual([]);
    expect(new Set(icon.match(/#[0-9a-f]{6}/gi))).toEqual(new Set(icon.includes('#fedcba') ? ['#123456', '#fedcba'] : ['#123456']));
  });

  it.each(versions('bottomBorder'))('bottom border %s stays in its strip', (version) => {
    const { bottomBorder } = versionOf(topic, 'bottomBorder', version);
    const { colors, body, line, onDark, banner } = contextFor(topic, 'day');
    for (const [name, zone] of ZONES) {
      const border = bottomBorder({ colors, body, line, onDark, banner, zone });
      const strip: Box = [zone.left, zone.bottom - Math.min(6, zone.thin), zone.right, zone.bottom];
      const object: Box = [zone.objectLeft, zone.bottom - zone.tall, zone.right, zone.bottom];
      expect(problemsIn(border), name).toEqual([]);
      expect(outside(border, zone.tall ? [strip, object] : [strip]), name).toEqual([]);
    }
  });

  it.each(versions('scenery'))('scenery %s has objects that fit their size', (version) => {
    const { scenery } = versionOf(topic, 'scenery', version);
    const { scheme, colors } = { colors: paperColors(topic.colors), scheme: schemeFor({ colors: paperColors(topic.colors), style: 'day', own: {}, hasBanner: true, hasScenery: true }) };
    expect(scenery.objects).toHaveLength(3);
    for (const object of [...scenery.objects, ...(scenery.inTheAir ? [scenery.inTheAir] : [])]) {
      const drawn = object.draw({ ...scheme.scenery!, banner: scheme.banner!, dark: colors.dark });
      expect(problemsIn(drawn)).toEqual([]);
      const box: Box = object === scenery.inTheAir
        ? [-object.width / 2, -object.height, object.width / 2, object.height]
        : [-object.width / 2, -object.height, object.width / 2, 2]; // it stands in the land
      expect(outside(drawn, [box]), `${object.width} × ${object.height}`).toEqual([]);
    }
  });
});
