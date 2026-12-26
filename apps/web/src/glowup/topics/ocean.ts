/** Ocean: an octopus that leans back on the ledge and waves at the title, in front of a small reef. */
import { WHITE, alike, luminance, mix, shadingFor } from '../drawing/colors';
import type { Shading } from '../drawing/colors';
import { eye, eyes, smile } from '../drawing/face';
import { filled, round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, SceneryTones, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#5CC8C8', dark: '#0E2A47', night: '#0E2A47', bright: '#FF7A59', chart: '#0B5CB4', chart2: '#C2452D',
};

/** The lit and the shaded tone of a color. The shade is calmer than the shared one, which turns coral into a loud red. */
export function calmShading(color: string, colors: LookColors): Shading {
  const [lit, shaded] = shadingFor(colors)(color);
  return [lit, shaded && mix(shaded, mix(color, colors.dark, 0.14), 0.5)];
}

interface Skin {
  body: string;
  lit: string | null;
  shaded: string | null;
  /** The suction cups. */
  cup: string;
  spot: string;
}

function cupColor(body: string, [lit, shaded]: Shading, colors: LookColors): string {
  if (luminance(body) < 0.07) return colors.main;
  return lit ? mix(body, WHITE, 0.62) : shaded ?? body;
}

/** Every tone comes from the body's color, so the octopus can wear any. Its spots are coral; on a coral skin, a deeper coral. */
function skinOf({ body, colors }: DrawContext): Skin {
  const [lit, shaded] = calmShading(body, colors);
  const spot = alike(body, colors.bright) ? shaded ?? lit ?? colors.bright : colors.bright;
  return { body, lit, shaded, cup: cupColor(body, [lit, shaded], colors), spot };
}

// ── Outlines ──
// An outline runs clockwise and is kept as a list of curves, so that light can be laid along any part of it.

type Point = readonly [x: number, y: number];
type Curve = readonly [start: Point, startHandle: Point, endHandle: Point, end: Point];

const RADIANS = Math.PI / 180; // radians in one degree

const pointText = ([x, y]: Point) => `${round2(x)} ${round2(y)}`;
const curvesText = (curves: readonly Curve[]) => curves.map(([, ...rest]) => `C${rest.map(pointText).join(' ')}`).join('');
const startText = ([first]: readonly Curve[]) => (first ? `M${pointText(first[0])}` : '');
const filledOutline = (curves: readonly Curve[], color: string) => filled(`${startText(curves)}${curvesText(curves)}Z`, color);

/** Reads a path that has one M and one long C with absolute coordinates. */
function outlineOf(path: string): Curve[] {
  const numbers = (path.match(/-?(?:\d+\.\d+|\.\d+|\d+)/g) ?? []).map(Number);
  const points = Array.from({ length: numbers.length / 2 }, (_, i): Point => [numbers[2 * i]!, numbers[2 * i + 1]!]);
  const count = (points.length - 1) / 3; // each curve begins at the end of the one before
  return Array.from({ length: count }, (_, i): Curve => [points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!, points[3 * i + 3]!]);
}

const distance = (from: Point, to: Point) => Math.hypot(to[0] - from[0], to[1] - from[1]);
const between = (from: Point, to: Point, t: number): Point => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];

/** Splits a curve in two at t (de Casteljau's method). */
function split([start, startHandle, endHandle, end]: Curve, t: number): [Curve, Curve] {
  const nearStart = between(start, startHandle, t);
  const top = between(startHandle, endHandle, t);
  const nearEnd = between(endHandle, end, t);
  const before = between(nearStart, top, t);
  const after = between(top, nearEnd, t);
  const middle = between(before, after, t);
  return [[start, nearStart, before, middle], [middle, after, nearEnd, end]];
}

/** The part of one curve between two shares of it, 0 to 1. */
function cut(curve: Curve, from: number, to: number): Curve {
  const beginning = to < 1 ? split(curve, to)[0] : curve;
  return from > 0 ? split(beginning, from / to)[1] : beginning;
}

/** One curve of an outline, by its number, or a part of it. */
const piece = (outline: readonly Curve[], index: number, from = 0, to = 1): Curve => cut(outline[index]!, from, to);

// ── Light and shade along an outline ──

const TO_SHADE: Point = [0.78, 0.62]; // the light comes from the upper left, so shade lies to the lower right
const LIT = 1;
const SHADED = -1;
type Side = typeof LIT | typeof SHADED;

/**
 * The area between an outline and the same outline pushed inward, along or against the light.
 * `widths` holds how far it is pushed at every joint, one more than there are curves; it is eased in between.
 */
function edgeArea(curves: readonly Curve[], widths: readonly number[], color: string, side: Side): string {
  const widthAt = (joint: number) => widths[joint]!;
  const lengths = curves.map(([start, startHandle, endHandle, end]) =>
    (distance(start, startHandle) + distance(startHandle, endHandle) + distance(endHandle, end) + distance(start, end)) / 2);
  const slopes = widths.map((_, i) => {
    const change = widthAt(Math.min(curves.length, i + 1)) - widthAt(Math.max(0, i - 1));
    return change / ((lengths[i - 1] ?? 0) + (lengths[i] ?? 0));
  });
  const pushed = ([x, y]: Point, width: number) =>
    pointText([x + TO_SHADE[0] * Math.max(0, width) * side, y + TO_SHADE[1] * Math.max(0, width) * side]);
  const wayBack = curves.map(([start, startHandle, endHandle, end], i) => {
    const endWidth = widthAt(i + 1) - slopes[i + 1]! * distance(endHandle, end);
    const startWidth = widthAt(i) + slopes[i]! * distance(start, startHandle);
    return `C${pushed(endHandle, endWidth)} ${pushed(startHandle, startWidth)} ${pushed(start, widthAt(i))}`;
  }).reverse().join('');
  const end = curves[curves.length - 1]![3];
  return filled(`${startText(curves)}${curvesText(curves)}L${pushed(end, widthAt(curves.length))}${wayBack}Z`, color);
}

/**
 * A crescent of light or shade along some curves: nothing at both ends, `width` at its widest.
 * A `skew` above 1 moves the widest place toward the end.
 */
function crescent(curves: readonly Curve[], width: number, color: string | null, side: Side, skew = 1): string {
  if (!color) return '';
  const quarters = curves.flatMap((curve) => [0, 1, 2, 3].map((i) => cut(curve, i / 4, (i + 1) / 4)));
  const lengths = quarters.map(([start, , , end]) => distance(start, end));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let share = 0;
  const widths = lengths.map((length) => {
    share += length / total;
    return width * Math.sin(Math.PI * Math.min(1, share) ** skew) ** 0.8;
  });
  return edgeArea(quarters, [0, ...widths], color, side);
}

// ── Arms: a center line with a thickness, turned into one smooth outline ──

/** A place on a center line and the direction it runs there. */
type Step = readonly [x: number, y: number, degrees: number];
/** A place on an outline and the direction it runs there. */
type Joint = readonly [x: number, y: number, radians: number];
/** A piece of a center line: its length, and how many degrees it turns per unit at its start and at its end. */
type Stretch = readonly [length: number, turnAtStart: number, turnAtEnd: number];
/** The thickness at a share of an arm's length: 0 at the shoulder, 1 at the tip. */
type Thickness = (share: number) => number;

interface ArmPiece {
  curve: Curve;
  /** Left and right as seen by someone who walks from the shoulder to the tip. */
  side: 'left' | 'tip' | 'right';
  startShare: number;
  endShare: number;
}

interface Arm {
  centerLine: readonly Step[];
  thickness: Thickness;
  /** The numbers of the steps at which the outline has a joint. */
  stops: readonly number[];
  pieces: readonly ArmPiece[];
  outline: readonly Curve[];
}

/** Walks a center line in small steps. */
function walk([startX, startY, startDegrees]: Step, stretches: readonly Stretch[], stepLength = 0.1): Step[] {
  let [x, y, degrees] = [startX, startY, startDegrees];
  const steps: Step[] = [[x, y, degrees]];
  for (const [length, turnAtStart, turnAtEnd] of stretches) {
    const count = Math.max(1, Math.ceil(length / stepLength));
    const stride = length / count;
    for (let i = 0; i < count; i += 1) {
      const turned = (turnAtStart + ((i + 0.5) / count) * (turnAtEnd - turnAtStart)) * stride;
      degrees += turned / 2;
      x += Math.cos(degrees * RADIANS) * stride;
      y += Math.sin(degrees * RADIANS) * stride;
      degrees += turned / 2;
      steps.push([x, y, degrees]);
    }
  }
  return steps;
}

/** From one thickness to another; a `power` below 1 thins the arm early. */
const taper = (from: number, to: number, power: number): Thickness => (share) => from + (to - from) * share ** power;

/** Moves a center line up or down until the lowest edge of its arm lies on y = floor. */
function settle(line: readonly Step[], thickness: Thickness, floor = 0): Step[] {
  const lowest = Math.max(...line.map(([, y], i) => y + thickness(i / (line.length - 1)) / 2));
  return line.map(([x, y, degrees]) => [x, y - lowest + floor, degrees]);
}

const mirrored = (line: readonly Step[]) => line.map(([x, y, degrees]): Step => [-x, y, 180 - degrees]);

/** A curve, close to a circle's arc, that leaves one joint and enters the next in their own directions. */
function arcBetween([x, y, heading]: Joint, [nextX, nextY, nextHeading]: Joint): Curve {
  const chord = Math.hypot(nextX - x, nextY - y);
  const turned = Math.abs(Math.atan2(Math.sin(nextHeading - heading), Math.cos(nextHeading - heading)));
  const isStraight = turned < 1e-3;
  const handle = isStraight ? chord / 3 : ((2 / 3) * Math.tan(turned / 4) * chord) / Math.sin(turned / 2);
  return [
    [x, y],
    [x + Math.cos(heading) * handle, y + Math.sin(heading) * handle],
    [nextX - Math.cos(nextHeading) * handle, nextY - Math.sin(nextHeading) * handle],
    [nextX, nextY],
  ];
}

const joined = (joints: readonly Joint[]) => joints.slice(1).map((joint, i) => arcBetween(joints[i]!, joint));

const walkedBack = (joints: readonly Joint[]) => joints.map(([x, y, heading]): Joint => [x, y, heading + Math.PI]).reverse();

/** Chooses the steps for the outline's joints. They lie closer together where the line turns, so tight curls stay round. */
function stopsAlong(line: readonly Step[]): number[] {
  const last = line.length - 1;
  const efforts = [0]; // length and turning, added up from the shoulder to each step
  let total = 0;
  for (let i = 1; i <= last; i += 1) {
    const [x, y, degrees] = line[i]!;
    const [previousX, previousY, previousDegrees] = line[i - 1]!;
    total = total + Math.hypot(x - previousX, y - previousY) / 10 + Math.abs(degrees - previousDegrees) / 36;
    efforts.push(total);
  }
  const count = Math.max(6, Math.ceil(total * 1.6));
  return Array.from({ length: count + 1 }, (_, i) => {
    const step = efforts.findIndex((effort) => effort >= (total * i) / count - 1e-9);
    return step < 0 ? last : step;
  });
}

type ArmLine = Pick<Arm, 'centerLine' | 'thickness' | 'stops'>;

/** The point beside one step of the center line: offset -1 is the arm's left edge, 0 its middle, 1 its right edge. */
function pointBeside({ centerLine, thickness }: ArmLine, step: number, offset: number): Point {
  const [x, y, degrees] = centerLine[step]!;
  const away = (offset * thickness(step / (centerLine.length - 1))) / 2;
  return [x - Math.sin(degrees * RADIANS) * away, y + Math.cos(degrees * RADIANS) * away];
}

/** The joints of a line beside the center line; `offsetAt` gives its offset at a share of the length. */
function jointsBeside(arm: ArmLine, offsetAt: (share: number) => number): Joint[] {
  const last = arm.centerLine.length - 1;
  const at = (step: number) => pointBeside(arm, step, offsetAt(step / last));
  return arm.stops.map((step) => {
    const before = at(Math.max(0, step - 1));
    const after = at(Math.min(last, step + 1));
    const [x, y] = at(step);
    return [x, y, Math.atan2(after[1] - before[1], after[0] - before[0])];
  });
}

const leftJoints = (arm: ArmLine) => jointsBeside(arm, () => -1);

function roundTip({ centerLine, thickness }: ArmLine): Joint {
  const [x, y, degrees] = centerLine[centerLine.length - 1]!;
  const radius = thickness(1) / 2;
  const heading = degrees * RADIANS;
  return [x + Math.cos(heading) * radius, y + Math.sin(heading) * radius, heading + Math.PI / 2];
}

/** A tapering arm: its outline runs along the left edge, around the tip and back along the right edge. */
function armAlong(centerLine: readonly Step[], thickness: Thickness): Arm {
  const last = centerLine.length - 1;
  const stops = stopsAlong(centerLine);
  const line: ArmLine = { centerLine, thickness, stops };
  const outline = joined([...leftJoints(line), roundTip(line), ...walkedBack(jointsBeside(line, () => 1))]);
  const shares = [...stops, last, ...[...stops].reverse()].map((step) => step / last);
  const tipStart = stops.length - 1; // two curves go around the tip
  const pieces = outline.map((curve, i): ArmPiece => ({
    curve,
    side: i < tipStart ? 'left' : i > tipStart + 1 ? 'right' : 'tip',
    startShare: shares[i]!,
    endShare: shares[i + 1]!,
  }));
  return { ...line, pieces, outline };
}

interface ArmLight {
  on: 'left' | 'right';
  side: Side;
  /** The widest place of a crescent, as a share of the arm's thickness there. */
  width: number;
  color: string | null;
  /** The part of the arm that takes it, in shares of its length. */
  from?: number;
  to?: number;
}

/** Light or shade along one side of an arm: a crescent wherever that side faces the light, or faces away from it. */
function armLight({ pieces, thickness }: Arm, { on, side, width, color, from = 0.2, to = 0.95 }: ArmLight): string {
  const takesLight = ({ curve: [start, , , end], ...arm }: ArmPiece) => {
    const [x, y] = [end[0] - start[0], end[1] - start[1]];
    const isInside = Math.min(arm.startShare, arm.endShare) >= from && Math.max(arm.startShare, arm.endShare) <= to;
    return arm.side === on && isInside && side * (x * TO_SHADE[1] - y * TO_SHADE[0]) > 0;
  };
  const runs: ArmPiece[][] = [[]]; // neighbors that take the light share one crescent
  for (const armPiece of pieces) {
    if (takesLight(armPiece)) runs[runs.length - 1]!.push(armPiece);
    else runs.push([]);
  }
  return runs
    .filter((run) => run.length > 2)
    .map((run) => {
      const middle = run[run.length >> 1]!;
      return crescent(run.map(({ curve }) => curve), width * thickness(middle.startShare), color, side);
    })
    .join('');
}

/** Suction cups along an arm, at shares of its length; `size` is their radius as a share of the thickness. */
function cups(arm: Arm, offset: number, shares: readonly number[], size: number, color: string): string {
  const circles = shares.map((share) => {
    const [x, y] = pointBeside(arm, Math.round(share * (arm.centerLine.length - 1)), offset);
    return `<circle cx="${round2(x)}" cy="${round2(y)}" r="${round2(size * arm.thickness(share))}"/>`;
  });
  return `<g fill="${color}">${circles.join('')}</g>`;
}

const spot = (x: number, y: number, radiusX: number, radiusY: number, turned: number, color: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${radiusX}" ry="${radiusY}" transform="rotate(${turned} ${x} ${y})" fill="${color}"/>`;

// ── The octopus on the ledge ──
// Each arm does something else: that keeps the outline an octopus, whatever its color.

/** Its curves: 0 crown, 1 back of the head, 2 nape, 3 far foot, 4 the ledge, 5 near foot, 6 shoulder, 7 cheek, 8 brow. */
const BODY = outlineOf(
  'M8.4-63.4C21.4-63.4 28.7-56 28.7-46.6C28.7-38.6 22-36 19-30.6C16.4-25.8 16.8-20 18.8-14.6C20.6-9.8 22.6-5 25.6 0' +
  'C12 0-4 0-15 0C-16-6-19-13.4-16.8-20C-15.8-23-17.2-25.2-17.6-28.4C-18.2-33.6-15.2-36.6-14-41.4C-12.2-49.4-6.8-63.4 8.4-63.4',
);

const THICK = taper(9.4, 2.7, 0.85);
const THIN = taper(7.4, 2.4, 0.85);

/** Up to the eyes, its tip rolled outward. */
const WAVING_ARM = armAlong(
  walk([-4, -12.6, 178], [[9.5, 0.4, 2.4], [14, 3.6, 6.4], [7.4, 0.6, -2.6], [14.4, -8, -13], [7, -14.5, -20]]),
  THICK,
);
/** Along the ledge toward the title. */
const FLAT_ARM = armAlong(settle(walk([2, -10, 146], [[12, 2.8, 2.07], [21.4, 0.03, 0.03], [7.5, 13, 37]]), THICK), THICK);
/** Curled up at the back. */
const CURLED_ARM = armAlong(settle(walk([5, -12, 52], [[13, -4, -3], [10.6, -3, -8], [10, -11, -16]]), THICK), THICK);
/** Two more tips behind the body: an octopus has eight arms, and a marine biologist counts. */
const ARMS_BEHIND = [
  walk([7.9, -9, -8], [[9, -3, -5], [8, -4, -2], [6.4, 8, 16], [5.6, 22, 30]]),
  settle(walk([-10, -7, 178], [[9, 0, 1.5], [6.6, 5, 9], [6.6, 16, 26]]), THIN),
].map((line) => armAlong(line, THIN));

const FULL_HANG = 32.5; // a margin at least this long takes the whole hanging arm
const FARTHEST_REACH = 43; // beside a logo the margin is farther away than this; the other arms are enough there

/**
 * A fourth arm comes out from under the curled one, lies on the ledge and turns down at its edge. Below the ledge it
 * stays within 2.3 of the margin's middle. Everything is measured from its bend, so it looks the same however far away
 * the margin is.
 */
function hangingArm({ reach, hang }: DrawContext, { body, lit, shaded, cup }: Skin): string {
  if (reach > FARTHEST_REACH) return '';
  const halfDrop = 15 - Math.max(0, FULL_HANG - hang) / 2; // a shorter margin gives a shorter arm
  const alongLedge = Math.max(1, reach - 16.7);
  const bend = 4.08;
  const length = alongLedge + 9.1 + 2 * halfDrop;
  const pastLedge = (distanceFromBend: number) => (alongLedge + distanceFromBend) / length;
  const centerLine = walk([14, -2.1, 0], [
    [alongLedge, 0, 0], [bend, 22.05, 22.05], [halfDrop, -0.305, -0.305], [halfDrop, 0.305, 0.305], [5, 45, 50],
  ]);
  const arm = armAlong(centerLine, (share) => 4.2 - 2.6 * Math.max(0, (share * length - alongLedge - bend) / (2 * halfDrop + 5)));
  const shade = armLight(arm, { on: 'left', side: SHADED, width: 0.34, color: shaded, from: pastLedge(3), to: 0.96 });
  const light = armLight(arm, { on: 'right', side: LIT, width: 0.3, color: lit, from: pastLedge(4), to: 0.9 });
  const cupPlaces = [9, 14.6, 19.8, 24.6, 29].filter((place) => place < 2 * halfDrop + 1).map(pastLedge);
  return `${filledOutline(arm.outline, body)}${shade}${light}${cups(arm, 0.1, cupPlaces, 0.24, cup)}`;
}

/** An arm with shade and then light on its sides; each begins at its own share of the length, clear of the body. */
function shadedArm(
  arm: Arm,
  { body, lit, shaded }: Skin,
  litFrom: number,
  shadedFrom: number,
  shadedSides: ReadonlyArray<'left' | 'right'>,
): string {
  const shade = shadedSides.map((on) => armLight(arm, { on, side: SHADED, width: 0.28, color: shaded, from: shadedFrom }));
  const light = (['left', 'right'] as const).map((on) => armLight(arm, { on, side: LIT, width: 0.28, color: lit, from: litFrom }));
  return `${filledOutline(arm.outline, body)}${shade.join('')}${light.join('')}`;
}

function standingBody({ body, lit, shaded }: Skin): string {
  const back = [piece(BODY, 0, 0.45, 1), piece(BODY, 1), piece(BODY, 2, 0, 0.8)];
  const front = [piece(BODY, 6, 0.4, 1), piece(BODY, 7), piece(BODY, 8), piece(BODY, 0, 0, 0.45)];
  return `${filledOutline(BODY, body)}${crescent(back, 3.6, shaded, SHADED)}${crescent(front, 2.9, lit, LIT, 1.2)}`;
}

function standingOctopus(context: DrawContext): string {
  const skin = skinOf(context);
  const armsBehind = ARMS_BEHIND.map(({ outline }) => filledOutline(outline, skin.shaded ?? skin.body)).join('');
  const wavingCups = cups(WAVING_ARM, -0.28, [0.36, 0.46, 0.56, 0.66, 0.76, 0.85, 0.93], 0.2, skin.cup);
  const flatCups = cups(FLAT_ARM, -0.16, [0.24, 0.35, 0.46, 0.58, 0.7, 0.81, 0.91], 0.2, skin.cup);
  const curledCups = cups(CURLED_ARM, 0.16, [0.3, 0.43, 0.56, 0.68, 0.79, 0.89], 0.2, skin.cup);
  const largeSpots = `${spot(16, -52.8, 3.8, 2.8, 40, skin.spot)}${spot(21.6, -43.8, 2.6, 1.9, 66, skin.spot)}`;
  const smallSpots =
    `${spot(7.8, -56.9, 2.4, 1.7, 6, skin.spot)}${spot(0.2, -51.6, 1.6, 1.2, -30, skin.spot)}` +
    spot(15.6, -44.4, 1.5, 1.1, 40, skin.spot);
  return `<g data-flat="1">${armsBehind}${hangingArm(context, skin)}
  ${shadedArm(WAVING_ARM, skin, 0.3, 0.2, ['left', 'right'])}
  ${standingBody(skin)}
  ${shadedArm(FLAT_ARM, skin, 0.08, 0.3, ['left'])}${shadedArm(CURLED_ARM, skin, 0.1, 0.2, ['left', 'right'])}
  ${wavingCups}${flatCups}${curledCups}
  ${largeSpots}${smallSpots}
  ${eyes(0.6, -30.6, 12, 16, { pupil: context.colors.dark })}${smile(-0.4, -21.4, 6, context.line)}</g>`;
}

// ── Close-up: the head rises over the line under the title ──
// Both arms lie along the line, tips rolled up. The shoulders are drawn behind the line; from the point where an arm
// passes it, the arm is drawn again in front, with a white rim. The eyes come last, so they stay clear of the arms.

const LARGE = taper(15.5, 3.6, 0.8);
const LARGE_LINE = settle(walk([-16, -10, 164], [[25, 0, 0.9], [35, 2.8, 7.7], [19.4, 7.7, 11.4]]), LARGE, 4.4);
const LARGE_END = LARGE_LINE.length - 1;
/** The first step at which the arm's lower edge has passed the line under the title. */
const PASSES_AT = LARGE_LINE.findIndex(([, y, degrees], i) => y - (Math.cos(degrees * RADIANS) * LARGE(i / LARGE_END)) / 2 > 0.88);
const LARGE_ARMS = [LARGE_LINE, mirrored(LARGE_LINE)].map((line) => armAlong(line, LARGE));

const FRONT_LINE = LARGE_LINE.slice(PASSES_AT);
/** The front part is as thick as the same place on the whole arm. */
const FRONT_THICKNESS: Thickness = (share) => LARGE((PASSES_AT + share * (LARGE_END - PASSES_AT)) / LARGE_END);
const LEFT_FRONT_ARM = armAlong(FRONT_LINE, FRONT_THICKNESS);
const RIGHT_FRONT_ARM = armAlong(mirrored(FRONT_LINE), FRONT_THICKNESS);

/** Its curves: 0 crown, 1 right side, 2 the lower edge, 3 left side, 4 brow. */
const HEAD = outlineOf(
  'M2.8-58.4C26-58.4 39.2-49.4 39.2-33.8C39.2-16 25-6 24 6C12 6-12 6-24 6C-25-6-35.4-15-35.4-32C-35.4-48-20.6-58.4 2.8-58.4',
);

function largeHead(context: DrawContext): string {
  const skin = skinOf(context);
  const arms = LARGE_ARMS.map(({ outline }) => filledOutline(outline, skin.body)).join('');
  const light = crescent([piece(HEAD, 3, 0.3, 1), piece(HEAD, 4), piece(HEAD, 0, 0, 0.5)], 3.2, skin.lit, LIT);
  const spots =
    `${spot(19, -46, 6, 4, 30, skin.spot)}${spot(29.8, -35.8, 4.2, 2.8, 60, skin.spot)}` +
    spot(6.6, -51.6, 3.4, 2.2, 5, skin.spot);
  return `<g data-flat="1">${arms}${filledOutline(HEAD, skin.body)}${light}
  ${spots}</g>`;
}

/** One arm in front of the line. `lowerSide` is its lower side as seen from the shoulder; the white rim runs along it. */
function frontArm(arm: Arm, lowerSide: 'left' | 'right', { body, lit, cup }: Skin): string {
  const { outline } = arm;
  const middle = outline.length / 2;
  const lowerEdge = lowerSide === 'left' ? outline.slice(1, middle) : outline.slice(middle + 1, -1);
  const rim = `<path d="${startText(lowerEdge)}${curvesText(lowerEdge)}" fill="none" stroke="${WHITE}" stroke-width="3.6"/>`;
  const light = armLight(arm, { on: lowerSide, side: LIT, width: 0.3, color: lit, from: 0.3 });
  const cupOffset = lowerSide === 'left' ? -0.36 : 0.36;
  return `${rim}${filledOutline(outline, body)}${light}${cups(arm, cupOffset, [0.1, 0.27, 0.44, 0.6, 0.74, 0.86], 0.2, cup)}`;
}

function largeArmsAndFace(context: DrawContext): string {
  const { body, line, colors } = context;
  const skin = skinOf(context);
  const chin = filled('M-26-6V1.6L-20 2.1C-16 1.5-10 1.4 0 1.4S16 1.5 20 2.1L26 1.6V-6Z', body);
  const arms = `${frontArm(LEFT_FRONT_ARM, 'left', skin)}${frontArm(RIGHT_FRONT_ARM, 'right', skin)}`;
  const gaze = { pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] };
  return `<g data-flat="1">${chin}${arms}${eyes(0.6, -17.6, 22, 29.8, gaze)}${smile(0.6, -4.4, 8, line)}</g>`;
}

// ── Heading icon and bottom border ──

/** A plump fish that swims toward the heading. */
const fishIcon = (color: string, hole: string) =>
  `<path d="M-6 .5C-4.8-2.9-2.2-4.8 .1-4.8C1.9-4.8 3-3 3.5-1.2C4.1-2.6 5-3.8 6-4.6C5.2-1.8 5.2 2.2 6 5C5 4.2 4.1 3 3.5 1.6C3 3.4 1.9 5.2 .1 5.2C-2.2 5.2-4.8 3.7-6 .5Z" fill="${color}"/>` +
  `<circle cx="-3" cy="-.8" r="1.05" fill="${hole}"/>` +
  `<path d="M-.6-2.8C.7-1 .7 1.6-.6 3.4" fill="none" stroke="${hole}" stroke-width="1.05" stroke-linecap="round"/>`;

const SHELL = outlineOf('M-8.4-5C-8.4-8.6-5-10.6 0-10.6C5-10.6 8.4-8.6 8.4-5C8.4-2.6 6-1.8 0-1.8C-6-1.8-8.4-2.6-8.4-5');
/** Its curves: 0 and 1 the outer side, 2 and 3 the bite, 4 the inner side. */
const LARGE_CLAW = outlineOf(
  'M-8.6-7.6C-11.6-6.4-14.6-8.8-14.6-12.4C-14.6-14.6-13.6-16-12-16.4C-11.9-15.1-11.7-13.7-11.6-12.4' +
  'C-10.9-13.5-10.1-14.5-9.4-15.6C-7.4-13.6-6.8-9.4-8.6-7.6',
);
const SMALL_CLAW = 'M8.7-6.6C8-8.4 8.6-10 9.8-10.6L10.2-8.8L11.4-10C12.4-8.6 12-6.6 10.6-6.2C9.8-6 9-6.1 8.7-6.6Z';

const CRAB_LEGS = [
  { hip: 6.4, height: 4.2, knee: 9.8, shin: 11.2, foot: 11 },
  { hip: 5.6, height: 3.4, knee: 7.9, shin: 8.9, foot: 8.6 },
  { hip: 4.4, height: 2.8, knee: 5.9, shin: 6.5, foot: 6.2 },
  { hip: 2.8, height: 2.6, knee: 3.6, shin: 4, foot: 3.8 },
];

/** The four legs on one side of the crab: -1 left, 1 right. */
const crabLegs = (side: -1 | 1) => CRAB_LEGS.map(({ hip, height, knee, shin, foot }) =>
  `M${side * hip}-${height}C${side * knee}-${height} ${side * shin}-${round2(height * 0.62)} ${side * foot}-.7`).join('');

/** A fiddler crab: one claw is much bigger than the other. */
function crab(colors: LookColors): string {
  const color = colors.bright;
  const [lit, shaded] = calmShading(color, colors);
  const eyeOnStalk = (x: number) => `<circle cx="${x}" cy="-13" r="2.6" fill="${color}"/>${eye(x, -12.5, 3.9, { pupil: colors.dark })}`;
  const legs = stroked(`${crabLegs(-1)}${crabLegs(1)}`, color, 1.2);
  const clawArms = `${stroked('M-7-5.4C-9.4-5.6-10.4-6.4-10.6-8', color, 2)}${stroked('M7-5.4C9-5.4 9.8-6 10-7', color, 1.7)}`;
  const clawShade = crescent([piece(LARGE_CLAW, 4), piece(LARGE_CLAW, 0, 0, 0.5)], 1.5, shaded, SHADED);
  const clawLight = crescent([piece(LARGE_CLAW, 0, 0.5, 1), piece(LARGE_CLAW, 1)], 1.1, lit, LIT);
  const shellShade = crescent([piece(SHELL, 1, 0.4, 1), piece(SHELL, 2), piece(SHELL, 3, 0, 0.6)], 1.8, shaded, SHADED);
  const shellLight = crescent([piece(SHELL, 3, 0.6, 1), piece(SHELL, 0), piece(SHELL, 1, 0, 0.4)], 1.4, lit, LIT);
  const stalks = `<path d="M-3-9.4V-12.6M3-9.4V-12.6" stroke="${color}" stroke-width="1.7"/>`;
  return `<g data-flat="1">${legs}
  ${clawArms}
  ${filledOutline(LARGE_CLAW, color)}${clawShade}${clawLight}${filled(SMALL_CLAW, color)}
  ${stalks}${filledOutline(SHELL, color)}${shellShade}${shellLight}${eyeOnStalk(-3)}${eyeOnStalk(3)}${smile(-0.6, -5.8, 3.2, WHITE)}</g>`;
}

/** A calm wave along the bottom margin and, where there is room, a crab at the end of it. */
function shore({ colors, zone }: BorderContext): string {
  const crabScale = Math.min(1.08, zone.tall / 16.6);
  const crabX = zone.right - 12 * crabScale;
  const start = zone.left + 0.9;
  const end = zone.tall ? crabX - 12.6 * crabScale : zone.right - 0.8;
  const height = Math.min(5.5, zone.thin) - 1.6;
  const count = Math.max(1, Math.round((end - zone.left) / 19));
  const length = (end - zone.left - 0.9) / count;
  const swell = `q${round2(length / 2)} ${round2(2 * height)} ${round2(length)} 0`;
  const wave = stroked(`M${round2(start)} ${round2(zone.bottom - height - 0.9)}${swell.repeat(count)}`, colors.main, 1.6);
  if (!zone.tall) return wave;
  return `${wave}<g transform="translate(${round2(crabX)} ${round2(zone.bottom)}) scale(${round2(crabScale)})">${crab(colors)}</g>`;
}

// ── The small world behind the title: a reef ──

/** Round dots of one size as a single path. */
const dots = (radius: number, centers: readonly Point[]) => centers.map(([x, y]) =>
  `M${round2(x - radius)} ${y}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0-${2 * radius} 0Z`).join('');

interface Ribbon {
  x: number;
  /** How many degrees it leans to the side at its foot. */
  lean: number;
  length: number;
  width: number;
  /** How strongly it sways, in degrees per unit. */
  sway: number;
}

const KELP_RIBBONS: readonly Ribbon[] = [
  { x: -8, lean: -9, length: 18, width: 6, sway: 6 },
  { x: 7.8, lean: 9, length: 23, width: 6.2, sway: -5 },
  { x: -0.4, lean: -2, length: 31, width: 7, sway: 4.4 },
];

/** One ribbon of kelp, grown upward from the ground; its left half, toward the light, is brighter. */
function kelpRibbon({ x, lean, length, width, sway }: Ribbon, { near, rim }: SceneryTones): string {
  const centerLine = walk([x, 0, -90], [
    [3, lean / 1.5, 0], [length * 0.3, sway, -sway], [length * 0.33, -sway, sway], [length * 0.29, sway, -sway],
  ], 0.25);
  const bulge = (share: number) => 0.62 + 0.6 * Math.sin(Math.PI * Math.min(1, share * 1.05 + 0.1));
  const ribbon = armAlong(centerLine, (share) => bulge(share) * width * (1 - share ** 4) + 0.9);
  const midrib = jointsBeside(ribbon, (share) => 0.3 - 0.5 * share);
  const litHalf = joined([...leftJoints(ribbon), ...walkedBack(midrib)]);
  return `${filledOutline(ribbon.outline, near)}${filledOutline(litHalf, rim)}`;
}

/** Tall kelp: three broad ribbons. */
const kelp: SceneryObject = {
  width: 28,
  height: 32,
  gap: 1,
  draw: (tones) => {
    const ribbons = KELP_RIBBONS.map((ribbon) => kelpRibbon(ribbon, tones)).join('');
    const floats = filled(dots(1.4, [[-8, -23.4], [9, -28.8]]), tones.lit);
    return `${ribbons}${floats}`;
  },
};

const CORAL_BRANCHES =
  'M0 0V-6M0-4C-4.6-5-7.4-7.6-7.6-15.4M-7-9.4C-9-9.4-10.4-10-10.8-11.8M0-5C.6-9 1.4-12-.4-18.6' +
  'M.9-11.4C-.8-12.4-2.6-13-3.4-15M.2-4.6C4.6-5 7-7.6 6.6-16M6.7-10.2C8.8-10.2 10-10.8 10.4-12.4';
const CORAL_TIPS = 'M-7.6-14.6V-15.4M-10.7-11.4L-10.8-11.8M-.2-17.8L-.4-18.6M-3.2-14.6L-3.4-15M6.6-15.2V-16M10.3-12L10.4-12.4';

/** A branching coral with pale growing tips. */
const coral: SceneryObject = {
  width: 24.4,
  height: 20.6,
  draw: ({ deep, warm, glint }) => {
    const pen = (color: string, width: number) => `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"`;
    const shade = `<path d="${CORAL_BRANCHES}" transform="translate(.5 .3)" ${pen(deep, 3.7)}/>`;
    const foot = filled('M-5.4 0C-4.4-2.4-2.4-3.2 0-3.2S4.4-2.4 5.4 0Z', warm);
    return `${shade}${foot}<path d="${CORAL_BRANCHES}" ${pen(warm, 3)}/><path d="${CORAL_TIPS}" ${pen(glint, 3)}/>`;
  },
};

const STARFISH_ARMS = [0, 72, 144, 216, 288]; // degrees, clockwise from the top

/** The point at a distance from the starfish's middle, in a direction in degrees. */
const starPoint = (radius: number, degrees: number): Point =>
  [round2(radius * Math.sin(degrees * RADIANS)), round2(-radius * Math.cos(degrees * RADIANS))];

/** A starfish that rests on a rock. */
const starfish: SceneryObject = {
  width: 19,
  height: 13.8,
  draw: ({ rim, near, deep, warm, lit }) => {
    const rockTop = filled('M-9.6 0L-8.6-4.4Q-8.2-5.6-7-6.2L-3.4-7.8H3.4L7.4-5.4Q8.4-4.8 8.8-3.6L9.8 0Z', rim);
    const rockFront = filled('M-9.6 0L-8.83-3.4L-3.6-3L3.8-4.2L8.9-3.2L9.8 0Z', near);
    const rockSide = filled('M3.8-4.2L8.9-3.2L9.8 0H2.6Z', deep);
    const star = STARFISH_ARMS.map((degrees) => `${pointText(starPoint(5.3, degrees))}L${pointText(starPoint(2.3, degrees + 36))}`).join('L');
    const pattern = dots(0.55, [[0, 0], ...STARFISH_ARMS.map((degrees) => starPoint(2.9, degrees))]);
    return `${rockTop}${rockFront}${rockSide}
  <g transform="translate(-.6 -7) rotate(-14)"><path d="M${star}Z" fill="${warm}" stroke="${warm}" stroke-width="2.2" stroke-linejoin="round"/>${filled(pattern, lit)}</g>`;
  },
};

/** One small fish on its way to the title. */
const passingFish: SceneryObject = {
  width: 15,
  height: 10,
  draw: ({ lit, rim, near }) => {
    const body = filled('M7 .2C5.2-3 2.6-4.6-.4-4.6C-2.6-4.6-4.2-2.8-4.8-1.2L-7.4-3.6C-6.8-1.4-6.8 1.6-7.4 3.8L-4.8 1.4C-4.2 3.2-2.6 4.8-.4 4.8C2.6 4.8 5.2 3.4 7 .2Z', lit);
    const belly = filled('M7 .2C5.2 3.4 2.6 4.8-.4 4.8C-2.6 4.8-4.2 3.2-4.8 1.4L-7.4 3.8C-7.1 2.6-6.9 1.4-6.9 .2C-3 2 3 2.4 7 .2Z', rim);
    const gill = `<path d="M.4-3.4C-1.2-1.6-1.2 1.8 .4 3.6" fill="none" stroke="${near}" stroke-width="1.1" stroke-linecap="round"/>`;
    return `${body}${belly}${gill}<circle cx="3.6" cy="-.9" r=".9" fill="${near}"/>`;
  },
};

export const ocean: Topic = {
  id: 'ocean',
  seed: 'ocean',
  colors: COLORS,
  coat: { onLight: '#FF7A59', onDark: '#B79CF5', closeup: '#FF7A59' },
  standing: {
    outline: [
      [-2.9, -63.5, 21.3, -60.4], [-6.1, -60.4, 24.7, -57.4], [-9.1, -57.4, 27.1, -54], [-10.8, -54, 28.4, -50.6],
      [-12.5, -50.6, 28.8, -47], [-13.7, -47, 28.8, -43], [-15.2, -43, 28.3, -38.4], [-36.8, -38.4, 25.8, -25],
      [-34.5, -25, 28.2, -22.6], [-26.3, -22.6, 28.7, -14], [-27.3, -14, 28.9, -7.9], [-35.5, -7.9, 28.9, 0],
    ],
    largest: 1.13,
    draw: standingOctopus,
  },
  closeup: {
    outline: [[-24, -58.6, 30, -53], [-35.5, -54, 39.3, -26], [-61.8, -28, 61.8, 2]],
    largest: 1.15,
    draw: largeHead,
    drawFront: largeArmsAndFace,
  },
  scenery: {
    far: 'clouds', near: 'hills', specks: 'bubbles', farHeight: 0.42, nearHeight: 0.2,
    objects: [kelp, coral, starfish],
    inTheAir: passingFish,
  },
  headingIcon: fishIcon,
  bottomBorder: shore,
};
