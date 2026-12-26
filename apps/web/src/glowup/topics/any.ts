/** Any topic: a magnifying glass with a face that stands on the round end of its handle, a pencil beside it and a paper tag tied on. */
import { WHITE, alike, luminance, mix, shadingFor } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { filled, round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#F6D06F', dark: '#1B2440', night: '#18244F', bright: '#E4483A', chart: '#1F5FBF', chart2: '#1D7A5F',
};

// ── Colors of the parts ──

const GLASS = '#98D0F3';
const GLASS_SHADED = '#74B7E7';
const WOOD = '#FBE3BF';
const WOOD_SHADED = '#EFC68F';
const PAPER = '#F3D7A6';
const PAPER_SHADED = '#D9A968';

interface PartColors {
  /** The ring around the glass. */
  rim: string;
  grip: string;
  gripLit: string;
  gripShaded: string;
  /** Collar, pencil and cord. */
  trim: string;
  trimLit: string;
  trimShaded: string;
  /** Pale metal; the whites of the eyes are shaded with it too. */
  tin: string;
  tinShaded: string;
  steel: string;
  steelShaded: string;
  eraser: string;
  cheek: string;
  pupil: string;
}

type Surroundings = Pick<DrawContext, 'colors' | 'body' | 'onDark' | 'banner'>;

/** The grip is a deeper shade of the rim, or a lighter one when the rim is near-black. */
function gripColors(rim: string, colors: LookColors): Pick<PartColors, 'grip' | 'gripLit' | 'gripShaded'> {
  const shading = shadingFor(colors);
  const [, deeper] = shading(rim);
  if (!deeper) return { grip: mix(rim, WHITE, 0.16), gripLit: mix(rim, WHITE, 0.36), gripShaded: rim };
  const [, deepest] = shading(deeper);
  return { grip: deeper, gripLit: rim, gripShaded: deepest ?? deeper };
}

/** The rim takes any color. The trim is red, unless the rim is red itself. */
export function partColors({ colors, body, onDark, banner }: Surroundings): PartColors {
  const { dark, main, bright, chart } = colors;
  const whiteOnPaper = !banner && luminance(body) > 0.85;
  const rim = whiteOnPaper ? mix(body, dark, 0.16) : body; // pale gray stays in sight there
  const otherTrim = onDark ? main : chart;
  const trim = alike(rim, bright) ? otherTrim : bright;
  const [trimLit, trimShaded] = shadingFor(colors)(trim);
  return {
    rim,
    ...gripColors(rim, colors),
    trim,
    trimLit: trimLit ?? trim,
    trimShaded: trimShaded ?? trim,
    tin: mix(WHITE, dark, 0.15),
    tinShaded: mix(WHITE, dark, 0.34),
    steel: mix(WHITE, dark, 0.24),
    steelShaded: mix(WHITE, dark, 0.42),
    eraser: mix(bright, WHITE, 0.5),
    cheek: mix(bright, WHITE, 0.38),
    pupil: dark,
  };
}

// ── Simple shapes ──

type Point = readonly [x: number, y: number];

export const bar = (x: number, y: number, width: number, height: number, corner: number, color: string) =>
  `<rect x="${round2(x)}" y="${round2(y)}" width="${round2(width)}" height="${round2(height)}" rx="${corner}" fill="${color}"/>`;

export const dot = (x: number, y: number, radius: number, color: string) =>
  `<circle cx="${round2(x)}" cy="${round2(y)}" r="${round2(radius)}" fill="${color}"/>`;

/** Parts that get no added light: theirs is drawn in, or they are too small to need any. */
export const unlit = (markup: string) => `<g data-flat="1">${markup}</g>`;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The point of a circle around (0, 0) at an angle: 0 is right, 90 is up. */
export const onCircle = (radius: number, degrees: number) =>
  `${round2(radius * Math.cos(radians(degrees)))} ${round2(-radius * Math.sin(radians(degrees)))}`;

/** A circle as four curves, so light can follow it. Direction -1 runs the other way round and cuts a hole. */
function circlePath(radius: number, direction: 1 | -1 = 1): string {
  const pull = round2(radius * 0.5523); // how far each curve is pulled outward to make a true circle
  const top = radius * direction;
  const side = round2(pull * direction);
  return `M${-radius} 0C${-radius} ${-side} ${-pull} ${-top} 0 ${-top}S${radius} ${-side} ${radius} 0S${pull} ${top} 0 ${top}S${-radius} ${side} ${-radius} 0Z`;
}

const ringPath = (outer: number, inner: number) => `${circlePath(outer)}${circlePath(inner, -1)}`;

// ── The magnifying glass ──

interface MagnifyingGlass {
  /** The middle of the lens. */
  x: number;
  y: number;
  /** The outer and the inner radius of the rim. */
  outer: number;
  inner: number;
  handleWidth: number;
  /** How far the handle reaches beyond the rim. */
  handleLength: number;
  /** Degrees the handle is turned to the right; below zero: to the left. */
  slant: number;
  /** How far the face lies above the middle of the lens. */
  faceRaised: number;
}

/** The lens and its rim around (0, 0). The far side of the glass is darker, and one reflection lies on the near side. */
function lens({ outer, inner }: MagnifyingGlass, parts: PartColors): string {
  const edge = round2(inner + 0.6); // the glass reaches a little under the rim
  const shadeCurve = round2(inner * 1.06);
  const reflection = round2(inner * 0.82);
  const shade = `M${onCircle(edge, 42)}A${edge} ${edge} 0 0 1 ${onCircle(edge, 228)}A${shadeCurve} ${shadeCurve} 0 0 0 ${onCircle(edge, 42)}Z`;
  const reflectionArc = `M${onCircle(reflection, 130)}A${reflection} ${reflection} 0 0 1 ${onCircle(reflection, 100)}`;
  const glass = `${dot(0, 0, edge, GLASS)}${filled(shade, GLASS_SHADED)}
  ${stroked(reflectionArc, WHITE, inner * 0.12)}<circle transform="translate(${onCircle(reflection, 85)})" r="${round2(inner * 0.06)}" fill="${WHITE}"/>`;
  return `${unlit(glass)}<path data-lit=".45" d="${ringPath(outer, inner)}" fill="${parts.rim}"/>`;
}

function face({ inner, faceRaised }: MagnifyingGlass, parts: PartColors): string {
  const eyeWidth = inner * 0.7;
  const cheek = (x: number) =>
    `<ellipse cx="${round2(x)}" cy="${round2(inner * 0.47)}" rx="${round2(inner * 0.14)}" ry="${round2(inner * 0.085)}" fill="${parts.cheek}"/>`;
  const cheeks = unlit(cheek(-inner * 0.69) + cheek(inner * 0.69));
  const bothEyes = eyes(0, inner * 0.03, eyeWidth, eyeWidth * 1.38, { pupil: parts.pupil, shade: parts.tin });
  const mouth = smile(0, inner * 0.6, eyeWidth * 0.58, parts.pupil);
  return `<g transform="translate(0 ${-faceRaised}) rotate(-5)">${cheeks}${bothEyes}${mouth}</g>`;
}

const lensWithFace = (glass: MagnifyingGlass, parts: PartColors) =>
  `<g transform="translate(${glass.x} ${glass.y})">${lens(glass, parts)}${face(glass, parts)}</g>`;

/** The band around the handle, from `top` down: lit on the near side and shaded on the far one. */
function collar(halfWidth: number, top: number, thickness: number, parts: PartColors): string {
  const corner = round2(thickness * 0.36);
  const bottom = top + thickness;
  const [upper, lower] = [round2(top), round2(bottom)];
  const [left, right] = [round2(-halfWidth), round2(halfWidth)];
  const [cornerTop, cornerBottom] = [round2(top + corner), round2(bottom - corner)];
  const [cornerLeft, cornerRight] = [round2(corner - halfWidth), round2(halfWidth - corner)];
  const [litEnd, shadeStart] = [round2(-halfWidth * 0.62), round2(halfWidth * 0.5)];
  const lit = `M${litEnd} ${upper}H${cornerLeft}Q${left} ${upper} ${left} ${cornerTop}V${cornerBottom}Q${left} ${lower} ${cornerLeft} ${lower}H${litEnd}Z`;
  const shaded = `M${shadeStart} ${upper}H${cornerRight}Q${right} ${upper} ${right} ${cornerTop}V${cornerBottom}Q${right} ${lower} ${cornerRight} ${lower}H${shadeStart}Z`;
  const band = bar(-halfWidth, top, 2 * halfWidth, thickness, corner, parts.trim);
  return `${band}${filled(lit, parts.trimLit)}${filled(shaded, parts.trimShaded)}`;
}

/** The short metal neck between the rim and the collar. */
function neck({ outer, handleWidth }: MagnifyingGlass, parts: PartColors): string {
  const strip = (from: number, to: number, color: string) =>
    bar(handleWidth * from, outer - 0.6, handleWidth * (to - from), handleWidth * 0.7, 0, color);
  return strip(-0.36, 0.36, parts.steel) + strip(-0.36, -0.14, parts.tin) + strip(0.14, 0.36, parts.steelShaded);
}

/** The grip widens downward and ends round. Its outline comes along, for a halo behind the whole handle. */
function grip({ outer, handleWidth, handleLength }: MagnifyingGlass, parts: PartColors): { outline: string; markup: string } {
  const halfTop = round2(handleWidth / 2);
  const halfEnd = round2(handleWidth * 0.63);
  const top = round2(outer + handleWidth * 0.6);
  const roundEnd = round2(outer + handleLength - handleWidth * 0.63);
  const middle = round2(top + (roundEnd - top) * 0.5);
  const outline =
    `M${-halfTop} ${top}Q${-halfEnd} ${middle} ${-halfEnd} ${roundEnd}` +
    `A${halfEnd} ${halfEnd} 0 0 0 ${halfEnd} ${roundEnd}Q${halfEnd} ${middle} ${halfTop} ${top}Z`;
  const edge = (side: 1 | -1, thickness: number, color: string) => {
    const outerLine = `M${round2(side * halfTop)} ${top}Q${round2(side * halfEnd)} ${middle} ${round2(side * halfEnd)} ${roundEnd}`;
    const innerLine = `Q${round2(side * (halfEnd - thickness * 1.5))} ${middle} ${round2(side * (halfTop - thickness))} ${top}Z`;
    return filled(outerLine + innerLine, color);
  };
  const edges = edge(-1, handleWidth * 0.14, parts.gripLit) + edge(1, handleWidth * 0.2, parts.gripShaded);
  return { outline, markup: filled(outline, parts.grip) + edges };
}

/** The whole handle, drawn straight down from the lens and then turned by its slant. A halo sets it off from a line behind it. */
function handle(glass: MagnifyingGlass, parts: PartColors, haloColor?: string): string {
  const { x, y, outer, handleWidth, slant } = glass;
  const { outline, markup } = grip(glass, parts);
  const halo = haloColor ? stroked(outline, haloColor, 3.2) : '';
  const band = collar(handleWidth * 0.64, outer + handleWidth * 0.38, handleWidth * 0.46, parts);
  return `<g transform="translate(${x} ${y}) rotate(${-slant})">${unlit(`${halo}${neck(glass, parts)}${markup}${band}`)}</g>`;
}

/** A point on the slanted handle: `distance` from the middle of the lens, `aside` to the right of the handle's axis. */
function alongHandle({ x, y, slant }: MagnifyingGlass, distance: number, aside: number): Point {
  const angle = radians(slant);
  return [
    round2(x + distance * Math.sin(angle) + aside * Math.cos(angle)),
    round2(y + distance * Math.cos(angle) - aside * Math.sin(angle)),
  ];
}

// ── Pencil, tag and cord ──

/** A pencil that stands on its point at (0, 0). */
export function pencil(width: number, length: number, parts: PartColors): string {
  const half = width / 2;
  const coneTop = -width * 1.4;
  const facet = round2(half * 0.36); // half the width of the middle one of its three visible sides
  const top = round2(-length + width * 0.62);
  const cone = filled(`M0 0L${-half} ${round2(coneTop)}H${half}Z`, WOOD) + filled(`M0 0L${facet} ${round2(coneTop)}H${half}Z`, WOOD_SHADED);
  const point = filled(`M0 .2L${round2(-half * 0.42)} ${round2(coneTop * 0.4)}H${round2(half * 0.42)}Z`, parts.trim);
  const side = (from: number, to: number, color: string) => {
    const scallop = `Q${round2((from + to) / 2)} ${round2(coneTop + width * 0.28)} ${to} ${round2(coneTop)}`;
    return filled(`M${from} ${round2(coneTop)}${scallop}V${top}H${from}Z`, color);
  };
  const sides = side(-facet, facet, parts.trim) + side(-half, -facet, parts.trimLit) + side(facet, half, parts.trimShaded);
  const eraser = bar(-half, -length, width, width * 0.5, round2(width * 0.22), parts.eraser);
  const bandTop = -length + width * 0.32;
  const band =
    bar(-half - 0.2, bandTop, width + 0.4, width * 0.46, 0.4, parts.tin) +
    bar(facet, bandTop, half - facet + 0.2, width * 0.46, 0.4, parts.tinShaded);
  return unlit(`${cone}${point}
  ${sides}${eraser}${band}`);
}

/** A blank paper tag that hangs from its hole at (x, y): two corners cut, a white ring around the hole. */
function paperTag(x: number, y: number): string {
  const sheet = (right: number, bottom: number) =>
    `M${round2(x - 0.9)} ${round2(y - 1.6)}H${round2(x + 0.9)}L${round2(x + right)} ${round2(y - 0.1)}` +
    `V${round2(y + bottom)}H${round2(x - 2.1)}V${round2(y - 0.1)}Z`;
  return `${filled(sheet(2.1, 6.4), PAPER_SHADED)}${filled(sheet(1.6, 5.9), PAPER)}${dot(x, y + 0.1, 1, WHITE)}`;
}

const CORD_WIDTH = 1.2;

/** The cord leaves the handle at `knot`, falls straight at `x` and carries the tag at `end`. */
function cordWithTag([knotX, knotY]: Point, x: number, end: number, color: string): string {
  const path = `M${knotX} ${knotY}C${x} ${knotY} ${x} ${knotY + 2} ${x} ${round2(knotY + 5)}V${round2(end)}`;
  return unlit(`${paperTag(x, end)}${stroked(path, color, CORD_WIDTH)}`);
}

/** One turn of the cord across the handle. */
function cordTurn(glass: MagnifyingGlass, distance: number, halfWidth: number): string {
  const start = alongHandle(glass, distance, -halfWidth);
  const end = alongHandle(glass, distance + 0.5, halfWidth);
  return `M${start.join(' ')}L${end.join(' ')}`;
}

// ── Standing and Close-up ──

const STANDING: MagnifyingGlass = {
  x: -3.4, y: -42.3, outer: 24, inner: 18.4, handleWidth: 8.6, handleLength: 24, slant: 30, faceRaised: 0,
};
const NECK = STANDING.outer + 1.2; // where the cord is tied when the tag hangs from the neck
const FARTHEST_MARGIN = 36; // the cord reaches a margin up to here

/** The cord falls over the ledge and hangs in the margin. Where that margin is far away, the tag hangs from the neck. */
function standingGlass(context: DrawContext): string {
  const parts = partColors(context);
  const { reach, hang } = context;
  const lying = `<g transform="translate(-29.6 -3) rotate(90)">${pencil(6, 25, parts)}</g>`;
  const glass = handle(STANDING, parts) + lensWithFace(STANDING, parts);
  const turns = (path: string) => unlit(stroked(path, parts.trim, CORD_WIDTH));

  if (reach > FARTHEST_MARGIN) {
    const knot = alongHandle(STANDING, NECK, -3.2);
    const cord = cordWithTag(knot, knot[0], knot[1] + 5, parts.trim);
    return `${lying}${glass}${turns(cordTurn(STANDING, NECK, 3.2))}${cord}`;
  }
  const knot = alongHandle(STANDING, 39.6, 5);
  const cord = cordWithTag(knot, round2(reach), Math.min(26, hang) - 6.4, parts.trim);
  return `${lying}${cord}${glass}${turns(cordTurn(STANDING, 38.8, 5.5) + cordTurn(STANDING, 40.5, 5.5))}`;
}

const CLOSEUP: MagnifyingGlass = {
  x: 17, y: -18.6, outer: 38, inner: 29.4, handleWidth: 13.8, handleLength: 39, slant: -81, faceRaised: 5.2,
};

/** The same glass, larger, rises behind the line, so it is cut off just inside the line's upper edge. */
function risingGlass(context: DrawContext): string {
  const cut = round2(-0.85 / context.scale); // the line has the same thickness at any scale
  return `<g style="clip-path:path('M-90-90H90V${cut}H-90Z') view-box">${lensWithFace(CLOSEUP, partColors(context))}</g>`;
}

/** Its handle rests on the line, on the title's side: there it takes no room from the glass. */
const restingHandle = (context: DrawContext) => handle(CLOSEUP, partColors(context), WHITE);

// ── Heading icon and bottom border ──

const glassIcon = (color: string) =>
  `<path d="${ringPath(4.4, 2.35)}" transform="translate(-1.4 -1.4)" fill="${color}"/>${stroked('M2.5 2.5L4.6 4.6', color, 2.7)}`;

/** A ruler's edge. Where there is room, a pencil at its end draws it. */
function rulerEdge(context: BorderContext): string {
  const { colors, zone } = context;
  const lineWidth = 1.4;
  const y = round2(zone.bottom - lineWidth / 2);
  const pencilScale = Math.min(zone.tall / 18, (zone.right - zone.objectLeft) / 25);
  const end = zone.tall ? zone.right - 25 * pencilScale : zone.right;
  const tickHeight = Math.min(6, zone.thin) - lineWidth;

  const longTicks = Math.max(1, Math.round((end - zone.left) / 40));
  const tickCount = longTicks * 5; // every fifth tick is a long one
  const gap = (end - zone.left - 3) / tickCount;
  const tick = (i: number) => {
    const height = tickHeight * (i % 5 ? 0.5 : 1);
    return `M${round2(zone.left + 0.7 + gap * i)} ${y}v${round2(-height)}`;
  };
  const ticks = Array.from({ length: tickCount }, (_, i) => tick(i)).join('');

  const edge = stroked(`M${round2(zone.left + 0.7)} ${y}H${round2(end - 0.7)}`, colors.main, lineWidth);
  const ruler = unlit(`${edge}${stroked(ticks, colors.main, 1.1)}`);
  if (!zone.tall) return ruler;
  const place = `translate(${round2(end)} ${round2(zone.bottom - 0.6)}) rotate(58) scale(${round2(pencilScale)})`;
  return `${ruler}<g transform="${place}">${pencil(6.4, 27, partColors(context))}</g>`;
}

// ── The small world behind the title: things every study needs ──

/** A bar chart on an easel. */
const barChart: SceneryObject = {
  width: 27.2,
  height: 32.6,
  gap: 4,
  draw: ({ rim, lit, near, warm }) => {
    const easel = stroked('M-6.4-12L-10.4-1M6.4-12L10.4-1M0-12V-3', rim, 2);
    const board = bar(-12.6, -30.4, 25.2, 20.8, 1.2, lit);
    const chartBar = (x: number, height: number, color: string) => bar(x, -12 - height, 3.8, height, 0.5, color);
    const bars = chartBar(-9.4, 5, near) + chartBar(-4.4, 8, near) + chartBar(0.6, 10.6, near) + chartBar(5.6, 14, warm);
    return `${easel}${board}${bars}${bar(-13.6, -32.6, 27.2, 3, 1.5, rim)}`;
  },
};

/** An open notebook with a ring binding, and a pencil at work on it. */
const notebook: SceneryObject = {
  width: 24,
  height: 19,
  gap: 4,
  draw: ({ deep, lit, near, rim, warm, glint }) => {
    const cover = filled('M-12-18L-1-15.6L10-18V-1.6L-1 0L-12-1.6Z', deep);
    const pages = filled('M-10.9-18.4L-1-16V-1.4L-10.9-3.4ZM8.9-18.4L-1-16V-1.4L8.9-3.4Z', lit);
    const writing = stroked('M-8.9-14.2L-3.6-12.9M-8.9-10.6L-3.6-9.3M-8.9-7L-3.6-5.7M1.6-12.9L4.8-13.6', near, 1.3);
    const rings = stroked('M-2.4-13.4H.4M-2.4-10H.4M-2.4-6.6H.4M-2.4-3.2H.4', rim, 1.2);
    const pencilBody = filled('M0 0L-1.7-3.6V-14H1.7V-3.6Z', warm);
    const pencilPoint = filled('M0 0L-1.7-3.6H1.7Z', glint) + filled('M0 .2L-.8-1.6H.8Z', deep);
    return `${cover}${pages}${writing}${rings}<g transform="translate(2.4 -5.4) rotate(36)">${pencilBody}${pencilPoint}</g>`;
  },
};

const speechBubbles: SceneryObject = {
  width: 19.2,
  height: 14,
  draw: ({ warm, lit, near }) => {
    const back = filled('M-.4-14H7.4Q9.6-14 9.6-11.8V-7.4Q9.6-5.2 7.4-5.2L7.8-1.4L3.4-5.2H-.4Z', warm);
    const front = filled(
      'M-7.4-11.4H2.4Q4.8-11.4 4.8-9V-5.2Q4.8-2.8 2.4-2.8H-2.6L-7 0L-6.4-2.8H-7.4Q-9.6-2.8-9.6-5.2V-9Q-9.6-11.4-7.4-11.4Z',
      lit,
    );
    const dots = [-6, -2.4, 1.2].map((x) => dot(x, -7.1, 1.1, near)).join('');
    return `${back}${front}${dots}`;
  },
};

/** A pie chart with one slice pulled out, high up like a sun. */
const pieChart: SceneryObject = {
  width: 14.8,
  height: 14.8,
  draw: ({ lit, warm }) =>
    filled('M-.6 .6V-6.2A6.8 6.8 0 1 0 6.2 .6Z', lit) + filled('M1-1V-7.4A6.4 6.4 0 0 1 7.4-1Z', warm),
};

export const any: Topic = {
  id: 'any',
  seed: 'shapes',
  colors: COLORS,
  coat: { onLight: 'chart', onDark: 'main', closeup: 'chart' },
  standing: {
    outline: [
      [-16.5, -66.3, 9.8, -62.4], [-22.9, -62.4, 16.1, -56.4], [-27.4, -56.4, 20.6, -28.9],
      [-23.4, -28.9, 17, -17.9], [4, -17.9, 22.8, -6.4], [-29.6, -6.4, 22.8, 0],
    ],
    largest: 1.18,
    draw: standingGlass,
  },
  closeup: {
    outline: [
      [-2.2, -56.6, 36.3, -51.5], [-11.4, -51.5, 45.4, -44], [-17.4, -44, 51.4, -35],
      [-20.7, -35, 54.6, -24], [-59.9, -24, 55, -17], [-61.6, -17, 55, 0],
    ],
    largest: 1.15,
    draw: risingGlass,
    drawFront: restingHandle,
  },
  scenery: {
    far: 'hills', near: 'hills', specks: 'dots', farHeight: 0.5, nearHeight: 0.13,
    objects: [barChart, notebook, speechBubbles],
    inTheAir: pieChart,
  },
  headingIcon: glassIcon,
  bottomBorder: rulerEdge,
};
