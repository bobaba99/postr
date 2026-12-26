/** Plants: a smiling terracotta pot with a crown of broad leaves and a vine that hangs down the page margin. */
import { WHITE, luminance, mix, shadingFor, turn } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import type { EyeColors } from '../drawing/face';
import { filled, round2 } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#8FD07A', dark: '#14352A', night: '#14352A', bright: '#E07A4B', chart: '#2C7A4B', chart2: '#B5471B',
};
const TERRACOTTA = '#C2754A';

// ── Leaves: one outline that can be long, wide and bent, so that all of them look drawn by one hand ──

export interface Leaf {
  /** Where the stem joins. */
  x: number;
  y: number;
  /** Where the leaf sets out, in degrees clockwise from straight up. */
  direction?: number;
  length: number;
  width: number;
  /** How many degrees it curves on its way to the tip. */
  bend?: number;
}

/** On paper: x, y. On a leaf: across from the middle (1 = half its width) and along from stem (0) to tip (1). */
type Point = readonly [number, number];

/** One curve of an outline: the handle at its start, the handle at its end, and its end. */
type Curve = readonly [startHandle: Point, endHandle: Point, end: Point];

const STEM: Point = [0, 0];

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const print = ([x, y]: Point) => `${x} ${y}`;

/**
 * Turns points on a leaf into points on paper. A curve handle names the outline
 * point it belongs to, its `anchor`, and turns with it: so the outline of a
 * bent leaf stays free of corners.
 */
function leafToPaper({ x, y, direction = 0, length, width, bend = 0 }: Leaf): (point: Point, anchor?: Point) => Point {
  const bendPerUnit = radians(bend) / length;
  const cos = Math.cos(radians(direction));
  const sin = Math.sin(radians(direction));
  return (point, anchor = point) => {
    const angle = bendPerUnit * anchor[1] * length;
    const across = (anchor[0] * width) / 2 + ((point[0] - anchor[0]) * width) / 2;
    const along = (point[1] - anchor[1]) * length;
    const midribX = bendPerUnit ? (1 - Math.cos(angle)) / bendPerUnit : 0;
    const midribY = bendPerUnit ? -Math.sin(angle) / bendPerUnit : -anchor[1] * length;
    const uprightX = midribX + across * Math.cos(angle) + along * Math.sin(angle);
    const uprightY = midribY + across * Math.sin(angle) - along * Math.cos(angle);
    return [round2(x + uprightX * cos - uprightY * sin), round2(y + uprightX * sin + uprightY * cos)];
  };
}

/** A closed outline from its right half: up from the stem to the tip, then the same curves mirrored and backward. */
export function leafOutline(leaf: Leaf, rightHalf: readonly Curve[]): string {
  const toPaper = leafToPaper(leaf);
  const mirrored = ([across, along]: Point): Point => [-across, along];
  const right = (point: Point, anchor = point) => print(toPaper(point, anchor));
  const left = (point: Point, anchor = point) => print(toPaper(mirrored(point), mirrored(anchor)));
  const curves = rightHalf.map(([startHandle, endHandle, end], i) => {
    const start = rightHalf[i - 1]?.[2] ?? STEM;
    return {
      up: `C${right(startHandle, start)} ${right(endHandle, end)} ${right(end)}`,
      down: `C${left(endHandle, end)} ${left(startHandle, start)} ${left(start)}`,
    };
  });
  const up = curves.map((curve) => curve.up).join('');
  const down = curves.map((curve) => curve.down).reverse().join('');
  return `M${right(STEM)}${up}${down}Z`;
}

/** Round at the stem, widest low down, pointed. */
const PLAIN_LEAF: readonly Curve[] = [
  [[0.5, -0.04], [1, 0.1], [1, 0.4]],
  [[1, 0.68], [0.36, 0.86], [0, 1]],
];
/** A notch at the stem, a round lobe, a long side and the tip. */
export const HEART_LEAF: readonly Curve[] = [
  [[0.02, -0.14], [0.2, -0.28], [0.46, -0.27]],
  [[0.84, -0.25], [1.06, 0], [1, 0.25]],
  [[0.93, 0.52], [0.26, 0.75], [0, 1]],
];
/** The small leaf of the bottom border: narrow at the stem, full, pointed at the tip. */
const BORDER_LEAF: readonly Curve[] = [
  [[0.16, 0.02], [1.02, 0.12], [1.02, 0.47]],
  [[1.02, 0.74], [0.34, 0.9], [0, 1]],
];

export const plainLeaf = (leaf: Leaf) => leafOutline(leaf, PLAIN_LEAF);

/** The handle of a quadratic curve from `a` to `b` that passes through `middle`. */
const handleThrough = (a: Point, b: Point, middle: Point): Point => [
  round2(2 * middle[0] - (a[0] + b[0]) / 2),
  round2(2 * middle[1] - (a[1] + b[1]) / 2),
];

/** The midrib: a thin blade that follows the leaf's bend, `from` and `to` shares of the way from stem to tip. */
export function midrib(leaf: Leaf, thickness: number, from = 0.03, to = 0.8): string {
  const toPaper = leafToPaper(leaf);
  const half = thickness / leaf.width;
  const middle = (from + to) / 2;
  const left = toPaper([-half, from]);
  const right = toPaper([half, from]);
  const tip = toPaper([0, to]);
  const leftHandle = handleThrough(left, tip, toPaper([-0.7 * half, middle]));
  const rightHandle = handleThrough(tip, right, toPaper([0.7 * half, middle]));
  const roundEnd = toPaper([0, from - 0.04]);
  return `M${print(left)}Q${print(leftHandle)} ${print(tip)}Q${print(rightHandle)} ${print(right)}Q${print(roundEnd)} ${print(left)}Z`;
}

const leafWithMidrib = (leaf: Leaf, color: string, ribColor: string, thickness: number) =>
  `${filled(plainLeaf(leaf), color)}<path data-flat="1" d="${midrib(leaf, thickness)}" fill="${ribColor}"/>`;

type Row = 'front' | 'middle' | 'back';

/** Three greens for the rows of leaves: deep on a pale banner and on paper, bright on a dark one. */
export function greensFor({ main, dark }: LookColors, onDark: boolean): Record<Row, string> {
  if (onDark) return { front: main, middle: mix(main, dark, 0.2), back: mix(main, dark, 0.34) };
  const middle = turn(main, 22, -0.38);
  return { front: turn(main, 16, -0.31), middle, back: mix(dark, middle, 0.45) };
}

// ── The pot ──

/** The pot's right side, from under the rim down to its flat foot. The left side, the light and the shade follow it. */
const SIDE: readonly [Point, Curve, Curve] = [
  [18.6, -33],
  [[18.9, -26], [18.7, -19.6], [17.9, -13.6]],
  [[17.2, -8.8], [16.6, -6], [15.6, -3]],
];

/** That side drawn downward and upward: `mirror` -1 = the left side, `shift` = moved to the right. */
function potSide(mirror: 1 | -1, shift = 0): { down: string; up: string } {
  const at = ([x, y]: Point) => `${round2(mirror * x + shift)} ${round2(y)}`;
  const [top, upper, lower] = SIDE;
  const middle = upper[2];
  const foot = lower[2];
  return {
    down: `${at(top)}C${at(upper[0])} ${at(upper[1])} ${at(middle)}C${at(lower[0])} ${at(lower[1])} ${at(foot)}`,
    up: `${at(foot)}C${at(lower[1])} ${at(lower[0])} ${at(middle)}C${at(upper[1])} ${at(upper[0])} ${at(top)}`,
  };
}

/** The whites of the eyes are tinted on a pot that is nearly white itself. */
const gaze = (body: string, colors: LookColors): EyeColors => ({
  pupil: colors.dark,
  white: luminance(body) > 0.8 ? mix(colors.main, WHITE, 0.72) : WHITE,
});

/** The pot with its face: light along its left side and shade along the right one, a thick rim, a saucer under its foot. */
function pot({ body, line, colors }: DrawContext): string {
  const [lit, shaded] = shadingFor(colors)(body);
  const strip = (mirror: 1 | -1, width: number, color: string | null) =>
    color ? filled(`M${potSide(mirror).down}L${potSide(mirror, width).up}Z`, color) : '';
  const wall = filled(`M${potSide(-1).down}L${potSide(1).up}Z`, body);
  const saucer = filled(
    'M-16.6-6.5H16.6V-4.4H18C17.8-1.6 16 0 13.4 0H-13.4C-16 0-17.8-1.6-18-4.4H-16.6Z',
    shaded ?? lit ?? body,
  );
  const saucerRim = `<rect x="-18.8" y="-5.6" width="37.6" height="2.8" rx="1.4" fill="${body}"/>`;
  const potRim = `<rect x="-20.4" y="-38.8" width="40.8" height="7.8" rx="2.6" fill="${body}"/>`;
  const face = eyes(-1.2, -20.8, 12, 16.6, gaze(body, colors)) + smile(-2.4, -10.6, 6.2, line);
  return `<g data-flat="1">${wall}${strip(-1, 1.9, lit)}${strip(1, -3.4, shaded)}
  ${saucer}${saucerRim}</g>
  ${potRim}${face}`;
}

// ── The plant, standing ──

interface CrownLeaf extends Leaf {
  row: Row;
}

/** Back to front: a fan that leans away from the title. */
const CROWN: readonly CrownLeaf[] = [
  { x: 6.8, y: -42, direction: 8, length: 23.4, width: 16, bend: 10, row: 'back' },
  { x: 1.4, y: -40.4, direction: -19, length: 21, width: 14.6, bend: -14, row: 'middle' },
  { x: 10.6, y: -39.6, direction: 33, length: 18.2, width: 13.4, bend: 6, row: 'middle' },
  { x: 5.6, y: -36, direction: 3, length: 18.8, width: 16.4, bend: 8, row: 'front' },
];
/** The last leaf arches over the rim. */
const ARCHING_LEAF: Leaf = { x: -9.6, y: -37.4, direction: -76, length: 17.6, width: 10.4, bend: -52 };

const crown = (leaves: readonly CrownLeaf[], greens: Record<Row, string>, ribColor: string) =>
  leaves.map((leaf) => leafWithMidrib(leaf, greens[leaf.row], ribColor, 1.2)).join('');

const leafStalk = (path: string, color: string) => `<path d="${path}" fill="none" stroke="${color}" stroke-width="1.6"/>`;

/** The vine: over the rim and down to `end`, a slender leaf on either side in turn and one leaf at its tip. */
function vine(x: number, end: number, color: string, ribColor: string): string {
  const step = 7.4;
  const leafyLength = end + 21; // side leaves reach up to just under the pot's rim
  const lastLeaf: Leaf = { x, y: end - 8, direction: 180, length: 8, width: 4.2 };
  const count = Math.floor(leafyLength / step);
  const sideLeaves = Array.from({ length: count }, (_, i) =>
    plainLeaf({ x, y: end - 14.6 - i * step, direction: i % 2 ? 162 : 198, length: 6.2, width: 2.5 }),
  );
  const stem = `<path d="M13.4-38.8C13.4-43 ${round2(x)}-43 ${round2(x)}-35V${round2(end - 6)}" fill="none" stroke="${color}" stroke-width="1.1"/>`;
  return `${stem}${filled(sideLeaves.join(''), color)}${leafWithMidrib(lastLeaf, color, ribColor, 0.8)}`;
}

/** Beyond this the page margin is too far away for the vine, which then ends beside the pot. */
const FARTHEST_MARGIN = 27;
const LONGEST_VINE = 39;

function standingPlant(context: DrawContext): string {
  const { colors, onDark, reach, hang } = context;
  const greens = greensFor(colors, onDark);
  const ribColor = onDark ? mix(colors.main, WHITE, 0.5) : colors.main;
  const hangingVine =
    reach > FARTHEST_MARGIN
      ? vine(20.2, -6.4, greens.middle, ribColor)
      : vine(reach, Math.min(LONGEST_VINE, hang), greens.middle, ribColor);
  const stalk = leafStalk('M-10-37.6C-7.4-39.6-4.4-40.4-.6-39.4', greens.front);
  return `<g>${crown(CROWN, greens, ribColor)}
  ${pot(context)}${stalk}${leafWithMidrib(ARCHING_LEAF, greens.front, ribColor, 1.1)}
  ${hangingVine}</g>`;
}

// ── Close-up: the same pot, larger, moved down until its smile stands just above the ledge ──

const CLOSEUP_SIZE = 1.25;
const CLOSEUP_DROP = 5.8;

/** A narrower crown, so that whole leaves rise beside the title. */
const CLOSEUP_CROWN: readonly CrownLeaf[] = [
  { x: 8.4, y: -39, direction: 5, length: 18, width: 14.6, bend: 8, row: 'back' },
  { x: 4.9, y: -38, direction: -21, length: 16.6, width: 12.6, bend: -10, row: 'middle' },
  { x: 11.6, y: -37.6, direction: 31, length: 15.4, width: 12.2, bend: 4, row: 'middle' },
  { x: 8, y: -34.6, direction: 3, length: 15.4, width: 14.6, bend: 8, row: 'front' },
];
const CLOSEUP_ARCHING_LEAF: Leaf = { x: -7.6, y: -34.6, direction: -84, length: 17.6, width: 10.2, bend: -44 };

function largePlant(context: DrawContext): string {
  const { colors, scale } = context;
  const greens = greensFor(colors, false);
  const cutAt = round2(-0.9 / scale); // the pot stops at the upper edge of the ledge, which stays whole
  const stalk = leafStalk('M-8-34.8C-6.2-38.2-3.2-40.2 2-39.8', greens.front);
  const archingLeaf = leafWithMidrib(CLOSEUP_ARCHING_LEAF, greens.front, colors.main, 1.1);
  const plant = `${crown(CLOSEUP_CROWN, greens, colors.main)}${pot(context)}${stalk}${archingLeaf}`;
  const place = `translate(0 ${CLOSEUP_DROP * CLOSEUP_SIZE}) scale(${CLOSEUP_SIZE})`;
  return `<g style="clip-path:path('M-60-90H60V${cutAt}H-60Z') view-box"><g transform="${place}">${plant}</g></g>`;
}

// ── Heading icon and bottom border ──

/** One heart-shaped leaf on a short stem. */
function leafIcon(color: string, hole: string): string {
  const leaf: Leaf = { x: -1.9, y: 1.8, direction: 38, length: 9.2, width: 9.6, bend: 10 };
  const stem = `<path d="M-5.2 4.9Q-4.1 2.9-1.8 1.7" fill="none" stroke="${color}" stroke-width="1.3" stroke-linecap="round"/>`;
  return `${stem}${filled(leafOutline(leaf, HEART_LEAF), color)}${filled(midrib(leaf, 1.1, 0.02, 0.76), hole)}`;
}

/** The watering can of the border. Its lower right corner is at (0, 0). */
const borderCan = (color: string, stripe: string) => `<path d="M-6-8.8C1-10 1.8-1.8-5.4-2.8M-14.9-11C-14-18.4-6.8-18.4-6.2-11" fill="none" stroke="${color}" stroke-width="1.7"/>
  <path d="M-15.6-7L-24.4-14.4L-22.8-16.2L-15.4-10.8Z" fill="${color}" stroke="${color}" stroke-width="1" stroke-linejoin="round"/><path d="M-26.2-13.2L-22-17.1" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M-15.8-11.6H-5.2L-4.2-1.2Q-4.1 0-5.4 0H-15.6Q-16.9 0-16.8-1.2Z" fill="${color}"/><path d="M-16-8.8H-5" stroke="${stripe}" stroke-width="1.1"/>`;

/** How large the can fits into its room; 0 when it would be too small to recognize. */
function borderCanSize({ zone }: BorderContext): number {
  const fitting = Math.min((zone.tall - 1.5) / 18.4, (zone.right - zone.objectLeft) / 27.5);
  return fitting > 0.4 ? fitting : 0;
}

/** Leaves along a creeping stem, a tall and a low one in turn; a watering can ends the line where there is room. */
function creepingVine(context: BorderContext): string {
  const { colors, zone } = context;
  const height = Math.min(6, zone.thin);
  const stemY = zone.bottom - 0.8;
  const canSize = borderCanSize(context);
  const firstLeaf = zone.left + 1;
  const leavesEnd = zone.right - (canSize ? 25 * canSize : 5);
  const count = Math.max(2, Math.round((leavesEnd - firstLeaf) / 7.6));
  const step = (leavesEnd - firstLeaf) / count;
  const leaves = Array.from({ length: count }, (_, i) => {
    const shape = i % 2 ? { direction: 34, length: height * 0.83, width: 2.9 } : { direction: 50, length: height * 1.1, width: 3.5 };
    return leafOutline({ x: firstLeaf + 0.6 + i * step, y: stemY, ...shape }, BORDER_LEAF);
  });
  const stem = `<path d="M${round2(zone.left + 0.8)} ${round2(stemY)}H${round2(zone.right - 0.8)}" stroke="${colors.main}" stroke-width="1.5" stroke-linecap="round"/>`;
  const line = stem + filled(leaves.join(''), colors.main);
  if (!canSize) return line;
  const place = `translate(${round2(zone.right - 0.3 * canSize)} ${round2(zone.bottom - 1.5)}) scale(${round2(canSize)})`;
  return `${line}<g transform="${place}">${borderCan(colors.bright, WHITE)}</g>`;
}

// ── The small world behind the title: a research garden ──

type SmallLeaf = readonly [x: number, y: number, direction: number, length: number, width: number];

/** Several small leaves as one path. */
const leavesPath = (leaves: readonly SmallLeaf[]) =>
  leaves.map(([x, y, direction, length, width]) => plainLeaf({ x, y, direction, length, width })).join('');

/** A plant behind glass: three leaves, the middle one `height` tall. */
const pottedLeaves = (x: number, height: number): SmallLeaf[] => [
  [x, -5, 0, height, height * 0.4],
  [x, -5, -30, height * 0.72, height * 0.34],
  [x, -5, 30, height * 0.72, height * 0.34],
];

/** A small glasshouse seen from its gable: two uprights, three panes, a plant in each. */
const greenhouse: SceneryObject = {
  width: 28,
  height: 30,
  gap: 4.5,
  draw: ({ near, deep, rim, lit, warm }) => `<path d="M-12.6 0V-17L0-28.4L12.6-17V0Z" fill="${lit}"/><path d="M4.4-24.4L12.6-17V0H4.4Z" fill="${rim}"/>
  <path d="${leavesPath([...pottedLeaves(-8.2, 7), ...pottedLeaves(0, 9.8), ...pottedLeaves(8.2, 6)])}" fill="${near}"/><path d="M-10.1-5.6H-6.3L-6.8-1H-9.6ZM-2.1-5.6H2.1L1.6-1H-1.6ZM6.3-5.6H10.1L9.6-1H6.8Z" fill="${warm}"/>
  <path d="M-4.3-24.2V0M4.3-24.2V0M-12-17H12M-12 0V-16M12 0V-16M-13-.7H13" stroke="${near}" stroke-width="1.4"/><path d="M-12.8-16.6L0-28.6" stroke="${rim}" stroke-width="2.4" stroke-linecap="round"/><path d="M0-28.6L12.8-16.6" stroke="${deep}" stroke-width="2.4" stroke-linecap="round"/>`,
};

const RIGHT_SEED_LEAVES: readonly SmallLeaf[] = [[-7.1, -12, 56, 5.2, 3.3], [-0.3, -14.8, 56, 6.4, 4], [6.5, -11.2, 56, 5, 3.2]];
const LEFT_SEED_LEAVES: readonly SmallLeaf[] = [[-6.5, -12, -56, 5.6, 3.5], [0.3, -14.8, -56, 6.8, 4.2], [7.1, -11.2, -56, 5.4, 3.4]];

/** A labeled tray with three seedlings. */
const seedlingTray: SceneryObject = {
  width: 23,
  height: 19,
  gap: 4.5,
  draw: ({ far, deep, rim, lit, warm }) => `<path d="M-6.8-8V-12.6M0-8V-15.4M6.8-8V-11.8" stroke="${lit}" stroke-width="1.6"/><path d="${leavesPath(LEFT_SEED_LEAVES)}" fill="${lit}"/><path d="${leavesPath(RIGHT_SEED_LEAVES)}" fill="${rim}"/>
  <path d="M-10.4-8H10.4L9.2-.9Q9 0 8 0H-8Q-9 0-9.2-.9Z" fill="${far}"/><path d="M4.6-8H10.4L9.2-.9Q9 0 8 0H3.8Z" fill="${deep}"/><rect x="-11.4" y="-9.4" width="22.8" height="3" rx="1.3" fill="${rim}"/><rect x="-6.6" y="-4.6" width="7.4" height="2.9" rx=".8" fill="${warm}"/>`,
};

const wateringCan: SceneryObject = {
  width: 20,
  height: 14,
  draw: ({ far, near, rim, lit }) => `<path d="M-1.8-8.4C-1.6-15 10.6-14.6 8.8-6.8C8.4-4.8 7.4-3.4 6.2-2.6" fill="none" stroke="${lit}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M-3.4-.8L-8.6-8.8L-6.4-10.2L-2.4-5.6Z" fill="${rim}"/><path d="M-8.9-8.2L-5.6-10.6" stroke="${lit}" stroke-width="2.2" stroke-linecap="round"/><path d="M-3.4-9H5.6L6.6-1Q6.7 0 5.6 0H-3.4Q-4.5 0-4.4-1Z" fill="${rim}"/><path d="M2.4-9H5.6L6.6-1Q6.7 0 5.6 0H3.2Z" fill="${far}"/><path d="M-3.6-6.8H5.8" stroke="${near}" stroke-width="1.1"/>`,
};

export const plants: Topic = {
  id: 'plants',
  seed: 'plants',
  colors: COLORS,
  coat: { onLight: TERRACOTTA, onDark: TERRACOTTA, closeup: TERRACOTTA },
  standing: {
    outline: [[-9.8, -64.8, 22, -42], [-27, -42.4, 22, 0]],
    draw: standingPlant,
  },
  closeup: {
    outline: [[-5.4, -63.8, 26.6, -42.2], [-30.2, -42.2, 25.9, 0]],
    largest: 1.15,
    draw: largePlant,
  },
  scenery: {
    far: 'clouds', near: 'hills', specks: 'leaves', farHeight: 0.46, nearHeight: 0.24, objects: [greenhouse, seedlingTray, wateringCan],
  },
  headingIcon: leafIcon,
  bottomBorder: creepingVine,
};
