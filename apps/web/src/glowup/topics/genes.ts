/** Genes and DNA: a wide double helix lies on the line, and a face looks out of the window between its strands. */
import { WHITE, contrast, luminance, mix, shadingFor } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#F59AC9', dark: '#2B0F3F', night: '#2B0F3F', bright: '#E0457B', chart: '#5A2BB0', chart2: '#D6336C',
};
const LILAC = '#C6B0F0';

// ── One strand: a ribbon that follows a curve ──
//
// A place along a strand is counted in half turns of the helix: a loop has its
// middle at a whole number, and the two strands cross halfway between two loops.

type Point = readonly [x: number, y: number];
type Curve = (place: number) => Point;

export interface Strand {
  middle: Curve;
  halfWidth(place: number): number;
}

/** Two of a kind: both sides of a strand, or both strands of a helix. */
type Pair<Item> = readonly [Item, Item];

/** Where a piece of a strand is cut off: a place on its left side and one on its right side. */
type CutEnd = Pair<number>;

const printed = ([x, y]: Point) => `${round2(x)} ${round2(y)}`;

/** The direction of a curve, measured across a tiny step. */
function slope(curve: Curve, place: number): Point {
  const step = 1e-4;
  const [before, after] = [curve(place - step), curve(place + step)];
  return [(after[0] - before[0]) / (2 * step), (after[1] - before[1]) / (2 * step)];
}

/** The curve from one place to another as cubics, without its first point. Five for every half turn stay within 0.05 units of the true curve. */
function trace(curve: Curve, from: number, to: number): string {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) * 5));
  const step = (to - from) / count;
  const cubic = (_: unknown, i: number) => {
    const [start, end] = [from + i * step, from + (i + 1) * step];
    const [startPoint, endPoint] = [curve(start), curve(end)];
    const [startSlope, endSlope] = [slope(curve, start), slope(curve, end)];
    const leaving: Point = [startPoint[0] + (startSlope[0] * step) / 3, startPoint[1] + (startSlope[1] * step) / 3];
    const arriving: Point = [endPoint[0] - (endSlope[0] * step) / 3, endPoint[1] - (endSlope[1] * step) / 3];
    return `C${printed(leaving)} ${printed(arriving)} ${printed(endPoint)}`;
  };
  return Array.from({ length: count }, cubic).join('');
}

const LEFT = 1;
const RIGHT = -1;

/** One side of a strand, left or right of the direction it runs in. */
function sideOf({ middle, halfWidth }: Strand, side: typeof LEFT | typeof RIGHT): Curve {
  return (place) => {
    const [x, y] = middle(place);
    const [slopeX, slopeY] = slope(middle, place);
    const reach = (side * halfWidth(place)) / Math.hypot(slopeX, slopeY);
    return [x + reach * slopeY, y - reach * slopeX];
  };
}

/** The outline of a piece of a strand. An end is round, or cut straight from side to side. */
export function pieceOutline(strand: Strand, start: CutEnd, end: CutEnd, [roundStart, roundEnd]: Pair<boolean>): string {
  const [left, right] = [sideOf(strand, LEFT), sideOf(strand, RIGHT)];
  const roundCap = (place: number, to: Point) => {
    const radius = round2(strand.halfWidth(place) - 0.02);
    return `A${radius} ${radius} 0 0 1 ${printed(to)}`;
  };
  const endPoint = right(end[1]);
  const acrossTheEnd = roundEnd ? roundCap(end[0], endPoint) : `L${printed(endPoint)}`;
  const acrossTheStart = roundStart ? roundCap(start[0], left(start[0])) : '';
  return `M${printed(left(start[0]))}${trace(left, start[0], end[0])}${acrossTheEnd}${trace(right, end[1], start[1])}${acrossTheStart}Z`;
}

// ── Two strands, over and under each other ──

/** Distance from a point to the painted edge of a strand near `place`, negative inside it. The strand runs from `from` to `to`. */
function distanceTo({ middle, halfWidth }: Strand, place: number, from: number, to: number): (point: Point) => number {
  const discs = Array.from({ length: 141 }, (_, i) => {
    const near = Math.max(from, Math.min(to, place - 0.7 + i / 100));
    return { center: middle(near), radius: halfWidth(near) };
  });
  return ([x, y]) => Math.min(...discs.map(({ center, radius }) => Math.hypot(center[0] - x, center[1] - y) - radius));
}

interface Stop {
  strand: Strand;
  /** The strand that passes on top. */
  over: Strand;
  /** The search runs from this place to the crossing. */
  searchFrom: number;
  crossing: number;
  /** How far before the upper strand to stop; below zero = a little under it. */
  clearance: number;
  from?: number;
  to?: number;
}

/** Where both sides of the lower strand stop along the edge of the upper one, found by halving the search range 30 times. */
function stopBeside({ strand, over, searchFrom, crossing, clearance, from = -Infinity, to = Infinity }: Stop): CutEnd {
  const distance = distanceTo(over, crossing, from, to);
  const stopOn = (side: Curve) => {
    const isClear = (place: number) => distance(side(place)) - clearance > 0;
    const clearAtStart = isClear(searchFrom);
    let [low, high] = [searchFrom, crossing];
    for (let i = 0; i < 30; i += 1) {
      const halfway = (low + high) / 2;
      if (isClear(halfway) === clearAtStart) low = halfway;
      else high = halfway;
    }
    return low;
  };
  return [stopOn(sideOf(strand, LEFT)), stopOn(sideOf(strand, RIGHT))];
}

interface Piece {
  strandIndex: 0 | 1;
  /** It lies on top of nothing, so it is painted first. */
  isFree: boolean;
  startsAt: number;
  path: string;
}

/** The pieces of one strand, cut wherever it passes under the other. `isUnder` tells which crossings those are. */
function piecesOf(strands: Pair<Strand>, strandIndex: 0 | 1, [from, to]: Pair<number>, crossings: readonly number[], mirrored: boolean): Piece[] {
  // The helix is right-handed, like real B-DNA: the strand on top falls to the right. A mirror would turn that round,
  // so a mirrored drawing swaps which strand passes on top.
  const firstOnTop = (crossing: number) => slope(strands[0].middle, crossing)[1] > 0 !== mirrored;
  const isUnder = (crossing: number) => (firstOnTop(crossing) ? 1 : 0) === strandIndex;
  const strand = strands[strandIndex];
  const over = strands[strandIndex === 0 ? 1 : 0];
  const limits = [from, ...crossings.filter(isUnder), to];
  return limits.slice(1).map((end, i) => {
    const start = limits[i]!;
    const [isFirst, isLast] = [i === 0, i === limits.length - 2];
    const isFree = !crossings.some((crossing) => crossing > start && crossing < end && !isUnder(crossing));
    const stop: CutEnd =
      isLast || isFree
        ? [end, end]
        : stopBeside({ strand, over, searchFrom: end - 0.45, crossing: end, clearance: -0.15, from, to });
    return { strandIndex, isFree, startsAt: start, path: pieceOutline(strand, [start, start], stop, [isFirst, isLast]) };
  });
}

/**
 * Both strands in painting order. First the free pieces, which run right under
 * the other strand; then the rest from right to left: the left end of a piece
 * hides under the strand above it, its right end stops along that strand.
 * So no seam shows and nothing needs a gap.
 */
function weave(strands: Pair<Strand>, from: number, to: number, mirrored: boolean): Piece[] {
  const crossings = Array.from({ length: 12 }, (_, i) => i - 6.5).filter((place) => place > from && place < to);
  const pieces = [...piecesOf(strands, 0, [from, to], crossings, mirrored), ...piecesOf(strands, 1, [from, to], crossings, mirrored)];
  return pieces.sort((a, b) => Number(b.isFree) - Number(a.isFree) || b.startsAt - a.startsAt);
}

const paint = (pieces: readonly Piece[], colors: Pair<string>) =>
  pieces.map(({ strandIndex, path }) => `<path d="${path}" fill="${colors[strandIndex]}"/>`).join('');

// ── The shape of a lying helix ──

/** A cosine with fuller bends, so that a thick strand turns roundly. */
const wave = (place: number) => (Math.cos(Math.PI * place) - 0.05 * Math.cos(3 * Math.PI * place)) / 0.95;

interface HelixShape {
  /** Length of the loop at place 0. */
  length: number;
  /** How far the middle of a strand swings above and below the axis there. */
  swing: number;
  halfWidth: number;
  /** Every loop is this many times larger than the one to its left, as if the helix came nearer. */
  growth?: number;
  /** Above 0, the helix is nearest at place 0 and gets smaller on either side: the more, the larger this is. */
  bend?: number;
  /** Height of the axis; left out, every loop stands on the ledge. */
  axis?: number;
}

/** Both strands; at place 0 the first one is above, the second below. */
function helix({ length, swing, halfWidth, growth = 1, bend = 0, axis }: HelixShape): Pair<Strand> {
  const size = (place: number) => growth ** place / (1 + bend * place * place);
  const widthAt = (place: number) => halfWidth * size(place) ** 0.6;
  const distanceAlong = (place: number) => {
    if (bend) return Math.atan(Math.sqrt(bend) * place) / Math.sqrt(bend);
    return growth === 1 ? place : (size(place) - 1) / Math.log(growth);
  };
  const strand = (direction: 1 | -1): Strand => ({
    halfWidth: widthAt,
    middle: (place) => {
      const axisHere = axis ?? -swing * size(place) - widthAt(place);
      return [length * distanceAlong(place), axisHere + direction * swing * size(place) * wave(place)];
    },
  });
  return [strand(-1), strand(1)];
}

/** The window between the strands around a whole number. */
function windowPane([first, second]: Pair<Strand>, place: number, fill: string): string {
  const [left, right] = [place - 0.5, place + 0.5];
  return `<path d="M${printed(first.middle(left))}${trace(first.middle, left, right)}${trace(second.middle, right, left)}Z" fill="${fill}"/>`;
}

// ── Base pairs ──

/** Four bases in two fixed pairs: A meets only T, and G only C. */
type Base = 'A' | 'T' | 'G' | 'C';
const BASE_COLOR: Record<Base, string> = { A: '#2FB3A8', T: '#F08DBE', G: '#F2C14E', C: '#D9476F' };
const PARTNER: Record<Base, Base> = { A: 'T', T: 'A', G: 'C', C: 'G' };
/** What the first strand reads. Every pair comes both ways up. */
const SEQUENCE: readonly Base[] = ['A', 'G', 'T', 'C', 'A', 'G'];

interface BasePairStyle {
  thickness: number;
  /** How far A and G, the larger bases, reach past the middle. */
  overreach?: number;
  /** The color behind the pair, and how far the bases fade toward it: that keeps them quieter than the strands. */
  ground?: string;
  fade?: number;
}

/** The base pair at one place, a bar in two colors from strand to strand. */
function basePair(strands: Pair<Strand>, index: number, place: number, style: BasePairStyle): string {
  const { thickness, overreach = 0, ground = WHITE, fade = 0 } = style;
  const base = SEQUENCE[index % SEQUENCE.length]!;
  const [x, firstY] = strands[0].middle(place);
  const secondY = strands[1].middle(place)[1];
  const isLarge = base === 'A' || base === 'G';
  const meeting = (firstY + secondY) / 2 + (isLarge ? overreach : -overreach);
  const gap = thickness * 0.1;
  const bar = (top: number, bottom: number, which: Base) => {
    if (bottom <= top) return '';
    const color = mix(BASE_COLOR[which], ground, fade);
    return `<rect x="${round2(x - thickness / 2)}" y="${round2(top)}" width="${round2(thickness)}" height="${round2(bottom - top)}" fill="${color}"/>`;
  };
  return bar(Math.min(firstY, secondY), meeting - gap, base) + bar(meeting + gap, Math.max(firstY, secondY), PARTNER[base]);
}

// ── The helix with its face, standing and in Close-up ──

/**
 * The colors of the two strands: the body's own and white. Where one would
 * vanish on the banner, the body takes its own shade and white another color.
 * The lighter one comes first: it passes over the face, where a dark arch would look like a hood.
 */
function strandColors({ colors, body, onDark, banner }: DrawContext): Pair<string> {
  const ground = banner ?? WHITE;
  const [lit, shaded] = shadingFor(colors)(body);
  const own = contrast(body, ground) > 1.2 ? body : (shaded ?? lit ?? body);
  const pale = onDark ? mix(WHITE, colors.chart, 0.35) : WHITE;
  const isVisible = (color: string) => contrast(color, ground) > 1.25 && contrast(color, own) > 1.5;
  const other = [pale, colors.main, colors.bright].find(isVisible) ?? colors.dark;
  return luminance(other) > luminance(own) ? [other, own] : [own, other];
}

/** The window behind the face is lilac, deeper on a dark banner; pale pink where the body is as light as the lilac. */
function faceWindowColor({ colors, body, onDark }: DrawContext): string {
  const lilac = onDark ? mix(LILAC, colors.chart, 0.3) : LILAC;
  return contrast(lilac, body) > 1.25 ? lilac : mix(colors.main, WHITE, 0.6);
}

const FACE_EYE = 11.8; // width of one eye

function face(colors: LookColors, x: number, y: number): string {
  const gaze = { pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] };
  const bothEyes = eyes(x, y - FACE_EYE * 0.24, FACE_EYE, FACE_EYE * 1.36, gaze);
  return `${bothEyes}${smile(x - FACE_EYE * 0.07, y + FACE_EYE * 0.8, FACE_EYE * 0.66, colors.dark)}`;
}

/**
 * One full turn of a double helix, coming nearer from the left. The far window
 * is dark, so its base pairs shine. A face looks out of the near one, with a
 * base pair on either side, so that it sits inside the ladder.
 */
function standingHelix(context: DrawContext): string {
  const { colors, body, onDark } = context;
  const growth = 1.42;
  const strands = helix({ length: 66, swing: 26.5, halfWidth: 5.3, growth });
  const farWindow = contrast(colors.dark, body) > 1.7 ? colors.dark : colors.chart;
  const nearWindow = faceWindowColor(context);
  const basePairs = [-1.24, -1, -0.76, -0.31, 0.31].map((place, i) =>
    basePair(strands, i, place, {
      thickness: 4.9 * growth ** (place * 0.3),
      overreach: 2.6 * growth ** place,
      ground: place < -0.5 ? farWindow : nearWindow,
      fade: onDark ? 0.3 : 0.12,
    }),
  );
  const windows = `${windowPane(strands, -1, farWindow)}${windowPane(strands, 0, nearWindow)}`;
  const faceHeight = strands[0].middle(0)[1] + 26.8;
  return `<g><g data-flat="1">${windows}${basePairs.join('')}</g>${paint(weave(strands, -1.6, 0.62, context.mirrored), strandColors(context))}${face(colors, 1.1, faceHeight)}</g>`;
}

/** A large helix lying on the line, the same face in its middle loop, which comes nearest. */
function largeHelix(context: DrawContext): string {
  const strands = helix({ length: 63, swing: 21.6, halfWidth: 5.4, bend: 0.7, axis: -23.4 });
  const basePairs = [-1.2, -1, -0.8, -0.32, 0.32, 0.8, 1, 1.2].map((place, i) =>
    basePair(strands, i, place, { thickness: Math.abs(place) < 0.5 ? 4.4 : 3.8, overreach: 2, fade: 0.2 }),
  );
  const faceWindow = windowPane(strands, 0, faceWindowColor(context));
  return `<g><g data-flat="1">${faceWindow}${basePairs.join('')}</g>${paint(weave(strands, -1.46, 1.46, context.mirrored), strandColors(context))}${face(context.colors, 0, -23.6)}</g>`;
}

// ── Heading icon and bottom border ──

/** A slanted helix with one crossing, open at both ends, and two rungs on each side, so the gaps stay open at heading size. */
function helixIcon(color: string, hole: string): string {
  const halfHeight = 6;
  const strandX = (y: number) => 3.1 * Math.sin((y / halfHeight) * 1.95);
  const strandPath = (direction: 1 | -1) => {
    const points = Array.from({ length: 25 }, (_, i) => {
      const y = -halfHeight + (2 * halfHeight * i) / 24;
      return `${round2(direction * strandX(y))} ${round2(y)}`;
    });
    return `M${points.join('L')}`;
  };
  const rungs = [-4.9, -2.7, 2.7, 4.9].map((y) => `M${round2(-strandX(y))} ${y}H${round2(strandX(y))}`).join('');
  const lower = stroked(strandPath(1), color, 1.7);
  const gapAtCrossing = stroked('M1-1.05L-1 1.05', hole, 3, 'butt');
  const upper = stroked(strandPath(-1), color, 1.7);
  return `<g transform="rotate(34) scale(.88)">${stroked(rungs, color, 1.05, 'butt')}${lower}${gapAtCrossing}${upper}</g>`;
}

/** A magnifier around (0, 0) with one loop of the helix in it. Its handle rises to the right as steeply as `room` above the middle allows. */
function magnifier(colors: LookColors, radius: number, room: number): { right: number; markup: string } {
  const handleHalfWidth = radius * 0.25;
  const handleEnd = radius * 2.2;
  const rise = Math.asin(Math.max(0.12, Math.min(0.7, (room - handleHalfWidth) / handleEnd)));
  const alongHandle = (distance: number) => printed([distance * Math.cos(rise), -distance * Math.sin(rise)]);
  const circle = (size: number, direction: 0 | 1) => {
    const arc = `A${round2(size)} ${round2(size)} 0 1 ${direction}`;
    return `M${round2(-size)} 0${arc} ${round2(size)} 0${arc} ${round2(-size)} 0Z`;
  };
  const strands = helix({ length: radius * 1.2, swing: radius * 0.5, halfWidth: radius * 0.13, axis: 0 });
  const basePairs = [-0.18, 0.18].map((place, i) => basePair(strands, i + 2, place, { thickness: radius * 0.19 })).join('');
  const handle = `<path d="M${alongHandle(radius * 1.06)}L${alongHandle(handleEnd)}" stroke="${colors.bright}" stroke-width="${round2(handleHalfWidth * 2)}" stroke-linecap="round"/>`;
  const loop = paint(weave(strands, -0.65, 0.65, false), [colors.chart, colors.main]);
  const rim = `<path d="${circle(radius, 1)}${circle(radius * 0.8, 0)}" fill="${colors.dark}"/>`; // the inner circle runs the other way, which cuts it out
  return {
    right: handleEnd * Math.cos(rise) + handleHalfWidth,
    markup: `<g data-flat="1"><circle r="${round2(radius + 0.8)}" fill="${WHITE}"/>${handle}${basePairs}${loop}${rim}</g>`,
  };
}

/** The strands of the border: one S-shaped link laid again and again, a loop further each time, up to the place `end`. */
function borderLinks([strand, over]: Pair<Strand>, loopLength: number, loops: number, end: number): string {
  const stopAt = (searchFrom: number, crossing: number) => stopBeside({ strand, over, searchFrom, crossing, clearance: 0.7 });
  const [linkStart, linkEnd] = [stopAt(0, -0.5), stopAt(1, 1.5)];
  const link = (_: unknown, index: number) => {
    const i = index - 1; // the first link begins one loop before the border and is cut off at its edge
    const [isFirst, isLast] = [i < 1, i > loops - 2];
    const start: CutEnd = isFirst ? [-i, -i] : linkStart;
    const stop: CutEnd = isLast ? [end - i, end - i] : linkEnd;
    return `<path transform="translate(${round2(i * loopLength)} 0)" d="${pieceOutline(strand, start, stop, [isFirst, isLast])}"/>`;
  };
  return Array.from({ length: loops + 2 }, link).join('');
}

/** Three plain rungs in every loop: the border is too small for two bases. None stands where the strands cross. */
function borderRungs(strand: Strand, loops: number): string {
  const places = Array.from({ length: loops * 4 - 1 }, (_, i) => (i + 1) / 4).filter((place) => place % 1 !== 0.5);
  const rung = ([x, y]: Point) => `M${round2(x)} ${round2(y)}V${round2(-y)}`;
  return places.map((place) => rung(strand.middle(place))).join('');
}

/** A long helix in one color. Where there is room it runs under a magnifier, whose rim meets it at the middle of a loop. */
function helixBorder({ colors, zone }: BorderContext): string {
  const usualLoop = 18; // stretched or squeezed a little, so that whole loops fill the strip
  const halfWidth = 0.68;
  const swing = Math.min(5.6, zone.thin) / 2 - halfWidth;
  const lensRadius = Math.min(6.8, zone.tall * 0.37);
  const lens = zone.tall ? magnifier(colors, lensRadius, zone.tall - lensRadius) : null;
  const lensX = lens ? Math.max(zone.objectLeft + lensRadius, zone.right - lens.right) : zone.right - halfWidth;

  const left = zone.left + halfWidth;
  const underLens = (0.8 * lensRadius) / usualLoop;
  const loops = Math.round((lensX - left) / usualLoop - underLens);
  const end = loops + underLens;
  const loopLength = (lensX - left) / end;
  const strands = helix({ length: loopLength, swing, halfWidth, axis: 0 });

  const rungs = `<path d="${borderRungs(strands[0], loops)}" stroke="${colors.main}" stroke-width=".8"/>`;
  const links = borderLinks(strands, loopLength, loops, end);
  const ribbon = `<g data-flat="1" transform="translate(${round2(left)} ${round2(zone.bottom - swing - halfWidth)})" fill="${colors.main}">${rungs}${links}</g>`;
  if (!lens) return ribbon;
  return `${ribbon}<g transform="translate(${round2(lensX)} ${round2(zone.bottom - lensRadius)})">${lens.markup}</g>`;
}

// ── The small world behind the title: a lab bench ──

/** A slanted tube over a slide, a round arm and a focus wheel. */
const microscope: SceneryObject = {
  width: 27,
  height: 32.4,
  draw: ({ rim, deep, lit, warm }) => `<path d="M-1-25C13-26 15-9 6-1.6" fill="none" stroke="${rim}" stroke-width="4.6"/><path d="M-12.6 0V-1.8A1.6 1.6 0 0 1-11-3.4H11A1.6 1.6 0 0 1 12.6-1.8V0ZM-9-11H9.4V-8.2H-9A1.4 1.4 0 0 1-9-11Z" fill="${rim}"/><path d="M-6.8-12.4H.8V-11H-6.8Z" fill="${lit}"/>
  <g transform="translate(-2.4 -20.6) rotate(-24)"><path d="M-2.6 5H2.6V8.4H-2.6Z" fill="${deep}"/><rect x="-4.7" y="-6.8" width="9.4" height="12.6" rx="1.4" fill="${lit}"/><path d="M-4.7 1H4.7V3.4H-4.7Z" fill="${warm}"/><rect x="-3.4" y="-11" width="6.8" height="4.8" rx="1.2" fill="${rim}"/></g><circle cx="10.4" cy="-14" r="3" fill="${warm}"/>`,
};

/** A sample tube with its cap, filled up to the height `level`. */
function sampleTube(x: number, level: number, glass: string, sample: string): string {
  const pointedEnd = `V-6.6L${x + 1.2}-2H${x - 1.2}L${x - 2.4}-6.6Z`;
  return `<path d="M${x - 2.4}-17H${x + 2.4}${pointedEnd}" fill="${glass}"/><path d="M${x - 2.4} ${level}H${x + 2.4}${pointedEnd}" fill="${sample}"/><rect x="${x - 3}" y="-19.8" width="6" height="3.2" rx="1.1" fill="${sample}"/>`;
}

/** Three sample tubes in a rack, each filled a little less. */
const tubeRack: SceneryObject = {
  width: 24,
  height: 20,
  draw: ({ rim, deep, lit, warm }) => {
    const tubes = `${sampleTube(-6.6, -9.8, lit, warm)}${sampleTube(0, -8.2, lit, warm)}${sampleTube(6.6, -6.7, lit, warm)}`;
    return `<path d="M-11.4-12H-9.2V0H-11.4ZM9.2-12H11.4V0H9.2Z" fill="${deep}"/>${tubes}<path d="M-10.6-14H10.6A1.6 1.6 0 0 1 10.6-10.8H-10.6A1.6 1.6 0 0 1-10.6-14ZM-12 0V-1.2A1 1 0 0 1-11-2.2H11A1 1 0 0 1 12-1.2V0Z" fill="${rim}"/>`;
  },
};

/** A petri dish with colonies. */
const petriDish: SceneryObject = {
  width: 19.6,
  height: 10.8,
  draw: ({ rim, deep, lit, warm }) => `<path d="M-9.8-6.6V-3.6C-9.8-1.4-5.4 0 0 0S9.8-1.4 9.8-3.6V-6.6Z" fill="${rim}"/><ellipse cy="-6.6" rx="9.8" ry="4" fill="${lit}"/><ellipse cy="-6.4" rx="8.1" ry="3" fill="${deep}"/><path d="M-4.6-7.3h.01M-.4-5.4h.01M4.6-6.6h.01" stroke="${warm}" stroke-width="2.3" stroke-linecap="round"/><path d="M-1-8h.01M2-7.7h.01M-4-5.1h.01" stroke="${lit}" stroke-width="1.6" stroke-linecap="round"/>`,
};

// The helix is wide and low: where words leave little room it prints small instead of being left out.
const SMALLEST = 0.32;

export const genes: Topic = {
  id: 'genes',
  seed: 'dna',
  colors: COLORS,
  coat: { onLight: 'chart', onDark: '#7A56C6', closeup: 'chart' },
  standing: {
    outline: [
      [-9.2, -65, 23.2, -60], [-22.6, -60, 51.8, -47], [-67, -47, 49.5, -40],
      [-75.2, -40, 49.1, -30], [-84.6, -30, 51.8, 0],
    ],
    smallest: SMALLEST,
    draw: standingHelix,
  },
  closeup: {
    outline: [[-20.8, -50, 20.8, -41.4], [-60.9, -41.4, 60.9, -36], [-65.1, -36, 65.1, -32], [-69.8, -32, 69.8, 0]],
    largest: 1.15,
    smallest: SMALLEST,
    draw: largeHelix,
  },
  scenery: { far: 'hills', near: 'hills', specks: 'dots', farHeight: 0.54, nearHeight: 0.24, objects: [microscope, tubeRack, petriDish] },
  headingIcon: helixIcon,
  bottomBorder: helixBorder,
};
