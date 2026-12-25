/** Penguins and polar research: a king penguin in a scarf with its woolly brown chick, and a small field camp on the ice. */
import { WHITE, luminance, mix, shadingFor } from '../drawing/colors';
import { eye } from '../drawing/face';
import { relight } from '../drawing/light';
import { filled, round2 } from '../drawing/svg';
import type { BorderContext, BorderZone, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#A3D7EE', dark: '#12263F', night: '#143152', bright: '#FF8A3D', chart: '#2C6E9E', chart2: '#C94F16',
};
export const MOONLIGHT = '#C4E8F7'; // on the edges of the birds by night
const WOOL = '#8F6243'; // the brown down of a king penguin chick

/**
 * Every color of the two birds. Penguins stay black and white on every banner:
 * by night the topic's coat is only the light around them, and the feathers
 * under it stay dark. A color that somebody picked is painted as picked.
 */
export function plumageFor({ colors, body, onDark }: Pick<DrawContext, 'colors' | 'body' | 'onDark'>) {
  const { dark, bright, main } = colors;
  const shading = shadingFor(colors);
  const coat = body === MOONLIGHT ? dark : body;
  const moonlit = onDark && luminance(coat) < 0.07;
  const [coatLit, coatShaded] = moonlit ? [MOONLIGHT, mix(dark, MOONLIGHT, 0.42)] : shading(coat);
  const [orangeLit, orangeShaded] = shading(bright);
  const [woolLit, woolShaded] = shading(WOOL);
  return {
    dark,
    coat,
    coatLit,
    coatShaded,
    /** How wide the edge on the side away from the light is. */
    shadedEdge: moonlit ? { neck: 0.9, back: 1.5 } : { neck: 1.4, back: 3 },
    /** The scarf, the bow tie and the king's marks. */
    orange: bright,
    orangeLit: orangeLit ?? bright,
    orangeShaded: orangeShaded ?? bright,
    stripe: main,
    paleGold: mix(orangeLit ?? bright, WHITE, 0.5),
    whiteShaded: shading(WHITE)[1] ?? WHITE,
    billLit: moonlit ? MOONLIGHT : mix(dark, WHITE, 0.4),
    kingFoot: mix(dark, WHITE, onDark ? 0.46 : 0.24),
    chickFoot: onDark ? mix(dark, WHITE, 0.58) : dark,
    woolLit: moonlit ? mix(woolLit ?? WOOL, MOONLIGHT, 0.3) : (woolLit ?? WOOL),
    woolShaded: woolShaded ?? WOOL,
  };
}

export type Plumage = ReturnType<typeof plumageFor>;

// ── Outlines and the light on their edges ──

type Point = readonly [x: number, y: number];
type Curve = readonly [start: Point, startHandle: Point, endHandle: Point, end: Point];
type Outline = readonly Curve[];

/** Reads path data that holds only M and C, drawn clockwise, into its curves. */
function outlineFrom(path: string): Outline {
  const numbers = path.match(/-?(?:\d+\.\d+|\.\d+|\d+)/g)!.map(Number);
  const pointAt = (i: number): Point => [numbers[2 * i]!, numbers[2 * i + 1]!];
  const count = (numbers.length / 2 - 1) / 3; // after the first point, every curve adds three
  return Array.from({ length: count }, (_, i): Curve => [pointAt(3 * i), pointAt(3 * i + 1), pointAt(3 * i + 2), pointAt(3 * i + 3)]);
}

const pointText = ([x, y]: Point) => `${round2(x)} ${round2(y)}`;

const curvesText = (curves: Outline) =>
  curves.map(([, startHandle, endHandle, end]) => `C${[startHandle, endHandle, end].map(pointText).join(' ')}`).join('');

const filledOutline = (outline: Outline, color: string) => filled(`M${pointText(outline[0]![0])}${curvesText(outline)}Z`, color);

const between = (a: Point, b: Point, share: number): Point => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];

/** Cuts a curve in two at `share` of its way (de Casteljau). */
function split([start, startHandle, endHandle, end]: Curve, share: number): [Curve, Curve] {
  const first = between(start, startHandle, share);
  const middle = between(startHandle, endHandle, share);
  const last = between(endHandle, end, share);
  const beforeCut = between(first, middle, share);
  const afterCut = between(middle, last, share);
  const cut = between(beforeCut, afterCut, share);
  return [[start, first, beforeCut, cut], [cut, afterCut, last, end]];
}

/** Curve number `index` of an outline, or the part of it from `from` to `to` (0 = its start, 1 = its end). */
function part(outline: Outline, index: number, from = 0, to = 1): Curve {
  const whole = outline[index]!;
  const upToEnd = to < 1 ? split(whole, to)[0] : whole;
  return from > 0 ? split(upToEnd, from / to)[1] : upToEnd;
}

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** The length of a curve, close enough: halfway between its straight line and the way along its handles. */
const lengthOf = ([start, startHandle, endHandle, end]: Curve) =>
  (distance(start, startHandle) + distance(startHandle, endHandle) + distance(endHandle, end) + distance(start, end)) / 2;

const LIGHT_DIRECTION: Point = [0.78, 0.62]; // from the upper left to the lower right

/**
 * The lit or the shaded edge along some curves of an outline: the area between
 * the curves and the same curves pushed inward. `widths` holds the width at
 * every joint, first and last end included, and is eased in between; 0 makes
 * the edge fade out where the shape turns away or two parts of a body join.
 */
function edge(curves: Outline, widths: readonly number[], color: string | null, side: 'lit' | 'shaded' = 'lit'): string {
  if (!color) return '';
  const inward = side === 'lit' ? 1 : -1;
  const pushed = ([x, y]: Point, width: number) => {
    const push = Math.max(0, width);
    return pointText([x + LIGHT_DIRECTION[0] * push * inward, y + LIGHT_DIRECTION[1] * push * inward]);
  };
  const lengths = curves.map(lengthOf);
  const joints = widths.map((width, i) => {
    const change = (widths[i + 1] ?? width) - (widths[i - 1] ?? width);
    return { width, slope: change / ((lengths[i - 1] ?? 0) + (lengths[i] ?? 0)) };
  });
  const wayBack = curves.map(([start, startHandle, endHandle, end], i) => {
    const [first, last] = [joints[i]!, joints[i + 1]!];
    const nearEnd = pushed(endHandle, last.width - last.slope * distance(endHandle, end));
    const nearStart = pushed(startHandle, first.width + first.slope * distance(start, startHandle));
    return `C${nearEnd} ${nearStart} ${pushed(start, first.width)}`;
  });
  const turningPoint = pushed(curves[curves.length - 1]![3], widths[curves.length]!);
  return filled(`M${pointText(curves[0]![0])}${curvesText(curves)}L${turningPoint}${[...wayBack].reverse().join('')}Z`, color);
}

// ── What both birds have: bill and feet ──

const BILL_STREAK = 'M.9 .4C-3-.2-6.2 0-9.4 1.2C-6.6 2.7-2.8 3.2-.2 2.9C1 2.7 1.5 1.3 .9 .4Z';
/** The same streak, running on into the cheek as a smile. */
const SMILING_STREAK = 'M-9 1C-6 .2-3 .2 .8 .5L1.3 .9C2.3 .9 3 .5 3.5-.4C4-1.2 5-.8 4.8 .1C4.3 1.7 2.7 2.5 .6 2.6C-2.8 2.8-6.2 2.3-9 1Z';

/** The bill grows out of the head at (x, y) and points left: dark, with a streak along its lower half. */
export function bill(x: number, y: number, size: number, { dark, billLit }: Plumage, streakColor: string, streak = BILL_STREAK): string {
  const horn = filled('M1.2-2.8C-3-3.2-7.4-1.8-11.2 .8C-12.1 1.5-11.7 2.4-10.7 2.2C-7 1.2-3 .7 1.3 .9C1.9-.3 1.9-1.6 1.2-2.8Z', dark);
  const ridge = filled('M1.1-2.8C-3-3.2-7.5-1.7-11.2 .8C-7.6-.7-3.6-1.9 1.1-2.8Z', billLit);
  return `<g transform="translate(${x} ${y}) scale(${size})">${filled(streak, streakColor)}${horn}${ridge}</g>`;
}

/** A webbed foot from the front, with three round toes. */
export const webbedFoot = (x: number, size: number, color: string) =>
  `<path transform="translate(${x} 0) scale(${size})" d="M-1.9-5.5C-3.3-4.7-5-3.3-5.5-1.8C-6-.2-4.8 .3-3.6 .3C-2.7 .3-2-.2-1.8-1.1C-1.5-.1-.9 .3 0 .3S1.5-.1 1.8-1.1C2-.2 2.7 .3 3.6 .3C4.8 .3 6-.2 5.5-1.8C5-3.3 3.3-4.7 1.9-5.5C.8-6.1-.8-6.1-1.9-5.5Z" fill="${color}"/>`;

// ── The chick ──

/** A round head on a pear of wool, with soft tufts that hang down. */
const CHICK_BODY =
  'M-.8-36.2C4.6-36.2 8.9-32 8.9-26.6C8.9-24.6 9.4-23 10.6-21.4C11.1-20.6 10.4-20 9.4-20.4C11.4-18.4 12.7-16 13.5-13.4C13.8-12.5 13-12 12.1-12.5' +
  'C13.1-10.4 13.6-8.2 13.6-6C13.6-5 12.7-4.8 12-5.5C11.8-3.6 10.9-1.9 9.4-.8C8.6-.3 7.8-.9 7.8-1.8C5.9-.9 3.9-.4 1.6-.4C.7-.4 .3-1 .5-1.7' +
  'C-1.7-.8-4-.6-6-.6C-7-.6-7.4-1.2-7.3-1.9C-8.2-1.1-9.2-.7-10.2-.8C-11-.9-11.4-1.6-11.2-2.4C-11.9-3.4-12.3-4.4-12.5-5.6C-13.2-5-14-5.3-14.1-6.2' +
  'C-14.2-8.6-13.7-10.6-12.8-12.6C-13.6-12.2-14.3-12.6-14-13.5C-13.1-16.2-11.7-18.5-9.9-20.4C-10.8-20.1-11.5-20.7-11-21.4C-10.1-23-10.4-24.6-10.4-26.6C-10.4-32-6.2-36.2-.8-36.2Z';
const CHICK_WINGS = [
  'M-8.6-20.6C-12-19.6-15-17-16.2-13.4C-16.6-12.2-15.6-11.5-14.6-12.1C-12.6-13.2-10.4-14.2-8.6-15Z',
  'M8.6-20.4C12-18.8 15.2-15.4 16.4-11.6C16.7-10.4 15.8-9.8 14.9-10.4C12.8-11.8 10.6-13.4 8.6-15.4Z',
];
const TUFT_ON_HEAD = 'M-1.4-35.8C-2-37.2-1.6-38.2-.6-38.9M.6-35.8C.6-37 1.4-37.8 2.6-38';
const LOCKS_IN_LIGHT = 'M-8.6-12.2q.1 1.9 1.6 2.9M-5-8q.1 1.9 1.6 2.9';
const LOCKS_IN_SHADE = 'M.4-11q.1 1.9 1.6 2.9M4.8-8.6q.1 1.9 1.5 2.9M-.6-5.4q.1 1.7 1.6 2.6';

const strands = (path: string, color: string) =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="1.2" stroke-linecap="round"/>`;

const bowTie = ({ orange, orangeShaded }: Plumage) =>
  `<g transform="translate(-0.6 -17.8) scale(0.8)"><path d="M0 0C-2-1.4-4-2.6-5.6-2.8C-6.4-1-6.4 1-5.6 2.8C-4 2.6-2 1.4 0 0C2 1.4 4 2.6 5.6 2.8C6.4 1 6.4-1 5.6-2.8C4-2.6 2-1.4 0 0Z" fill="${orange}"/><circle r="1.5" fill="${orangeShaded}"/></g>`;

/** The chick with its feet at (x, 0). */
function chick(x: number, size: number, plumage: Plumage): string {
  const { dark, woolLit, woolShaded, chickFoot } = plumage;
  // The wings are small, so shapes from 9 square units on get their light and shade.
  const woolly = (path: string) => relight(filled(path, WOOL), () => [woolLit, woolShaded], { smallestArea: 9 });
  const wool = `${strands(TUFT_ON_HEAD, woolLit)}${CHICK_WINGS.map(woolly).join('')}${woolly(CHICK_BODY)}`;
  const locks = `${strands(LOCKS_IN_LIGHT, woolLit)}${strands(LOCKS_IN_SHADE, woolShaded)}`;
  const face = `${bill(-9.4, -25.6, 0.54, plumage, dark)}${eye(-3.2, -26.2, 8, { pupil: dark })}`;
  const feet = `${webbedFoot(-5.2, 0.66, chickFoot)}${webbedFoot(4.6, 0.66, chickFoot)}`;
  return `<g transform="translate(${x} 0) scale(${size})">${wool}
  ${locks}${face}${bowTie(plumage)}${feet}</g>`;
}

// ── The scarf ──

const SCARF = outlineFrom(
  'M-8.4-41.8C-2-37.6 13-37.6 19.4-41.8C20.4-42.4 21.2-42 21.5-41C21.9-39.4 22.4-37.6 22.7-36C22.9-35 22.5-34.2 21.7-33.7' +
    'C17.5-31.3 11.5-30.1 5.5-30.1C-.5-30.1-6.5-31.3-10.7-33.7C-11.5-34.2-11.9-35-11.7-36C-11.4-37.6-10.9-39.4-10.5-41C-10.2-42-9.4-42.4-8.4-41.8',
);
const SCARF_STRIPE = outlineFrom(
  'M-11-38.9C-2.4-33.5 13.4-33.5 22-38.9C22.2-38.2 22.3-37.6 22.5-36.9C13.6-31.5-2.6-31.5-11.5-36.9C-11.3-37.6-11.2-38.2-11-38.9',
);

/** The scarf around the neck. */
function scarf({ orange, orangeLit, orangeShaded, stripe }: Plumage): string {
  const lowerEdge = edge(SCARF.slice(2, 6), [0, 1.6, 1.6, 1.8, 0], orangeShaded, 'shaded');
  const upperEdge = edge([part(SCARF, 0, 0, 0.45), part(SCARF, 0, 0.45, 1)], [0, 1.1, 0], orangeLit);
  return `${filledOutline(SCARF, orange)}${lowerEdge}${filledOutline(SCARF_STRIPE, stripe)}${upperEdge}`;
}

/** Where the loose end of the scarf hangs: its middle, its lower end and its width. */
interface ScarfEnd {
  onChest: boolean;
  x: number;
  bottom: number;
  width: number;
}

const FARTHEST_MARGIN = 40.8; // the scarf reaches a margin up to this far from the bird

/** The loose end hangs down the sheet's outer margin; where that is too far away, it lies on the chest. */
function placeScarfEnd({ reach, scale, hang }: DrawContext): ScarfEnd {
  if (reach > FARTHEST_MARGIN) return { onChest: true, x: 11.4, bottom: -14.6, width: 5.6 };
  const fringe = 5.6;
  const width = round2(Math.min(4.4, 4.7 / scale)); // narrow enough for the margin at any scale
  return { onChest: false, x: round2(reach), bottom: round2(Math.min(36, hang - fringe)), width };
}

function scarfEnd({ onChest, x, bottom, width }: ScarfEnd, { orange }: Plumage): string {
  const fall = onChest
    ? `M15.4-35C16-29.6 ${x}-28 ${x}-22V${bottom}`
    : `M18.4-37C20.6-32 21.8-26 21.8-20V-16C21.8-4 ${x}-3 ${x} 6V${bottom}`;
  return `<path d="${fall}" fill="none" stroke="${orange}" stroke-width="${width}"/>`;
}

/** The stripes and the fringe of the loose end. */
function scarfEndDetails({ onChest, x, bottom, width }: ScarfEnd, { orange, stripe }: Plumage): string {
  const across = (y: number) => `M${round2(x - width / 2)} ${round2(y)}h${width}`;
  const straightFrom = 5; // stripes go only where the scarf hangs straight
  const stripeHeights = onChest ? [bottom - 4.8] : [bottom - 10.6, bottom - 5.4].filter((y) => y >= straightFrom);
  const size = width / 5.8; // the fringe is drawn for a scarf 5.8 wide
  const fringe =
    `M${round2(x - 2.42 * size)} ${round2(bottom - 0.4)}v5.2m${round2(1.61 * size)}-5.2v5.8` +
    `m${round2(1.62 * size)}-5.8v5.8m${round2(1.61 * size)}-5.8v5.2`;
  return `<path d="${stripeHeights.map(across).join('')}" stroke="${stripe}" stroke-width="2.4"/><path d="${across(bottom - 0.7)}" stroke="${orange}" stroke-width="3"/>
  <path d="${fringe}" stroke="${orange}" stroke-width="${round2(0.95 * size)}" stroke-linecap="round"/>`;
}

// ── The king penguin and its chick, standing ──

const KING_BODY = outlineFrom(
  'M5.4-62C12-62 16.8-57.4 16.8-50.6C16.8-46 17.6-42.4 19.6-38C22.8-30.6 24.8-25 24.8-18.6C24.8-9.6 21.8-2.6 15-2.6C10-2.6 2.4-2.6-2.6-2.6' +
    'C-9.4-2.6-12.4-9.6-12.4-18.6C-12.4-25-10.4-30.6-7.6-37C-5.6-41.4-6-46-6-50.6C-6-57.4-1.2-62 5.4-62',
);
/** Which curve of KING_BODY is which part of the bird. */
const KING = { backOfHead: 0, neck: 1, back: 2, lowerBack: 3, belly: 5, chest: 6, throat: 7, forehead: 8 };

const WHITE_FRONT = outlineFrom(
  'M5.8-37C12.8-37 17.4-28.6 17.4-19C17.4-10 12.8-4.8 6-4.8C-.8-4.8-5.4-10-5.4-19C-5.4-28.6-1.2-37 5.8-37',
);
const GOLDEN_BREAST = 'M-2.4-31.6C-3.3-30-4-28.6-4.4-27C-1-24.6 2.2-23.6 5.8-23.6S13-24.6 16.3-27C15.8-28.6 15.1-30.1 14.2-31.6Z';
const EAR_PATCH = outlineFrom('M8.4-49.4C10.4-52.4 14-51.2 14-47.4C14-43.4 11.4-40.6 7-38.4C8.8-42 6.4-46 8.4-49.4');
/** Curves 0 and 1 are the outer side of the flipper, 2 and 3 the inner side. */
const FLIPPER = outlineFrom(
  'M17-36.6C21.8-33.6 25.4-26.4 26.4-18.2C26.8-15.2 24.8-14 22.6-15.8C18.4-19 15-24.2 13.8-31C13.2-34.8 14.8-38 17-36.6',
);

/** The dark body: the light runs from the belly over the crown, the shade down the back. */
function kingBody({ coat, coatLit, coatShaded, shadedEdge }: Plumage): string {
  const backSide = [
    part(KING_BODY, KING.backOfHead, 0.42, 1),
    part(KING_BODY, KING.neck),
    part(KING_BODY, KING.back),
    part(KING_BODY, KING.lowerBack, 0, 0.6),
  ];
  const frontSide = [
    part(KING_BODY, KING.belly, 0.4, 1),
    part(KING_BODY, KING.chest),
    part(KING_BODY, KING.throat),
    part(KING_BODY, KING.forehead),
    part(KING_BODY, KING.backOfHead, 0, 0.5),
  ];
  const shade = edge(backSide, [0, shadedEdge.neck, shadedEdge.neck, shadedEdge.back, 0], coatShaded, 'shaded');
  const light = edge(frontSide, [0, 1.2, 1.6, 2.5, 1.9, 0], coatLit);
  return `${filledOutline(KING_BODY, coat)}${shade}${light}`;
}

function whiteFront({ whiteShaded }: Plumage): string {
  const shadedSide = [part(WHITE_FRONT, 0, 0.4, 1), part(WHITE_FRONT, 1, 0, 0.8)];
  return `${filledOutline(WHITE_FRONT, WHITE)}${edge(shadedSide, [0, 2.4, 0], whiteShaded, 'shaded')}`;
}

function flipper({ coat, coatLit, coatShaded }: Plumage): string {
  const light = edge([part(FLIPPER, 2), part(FLIPPER, 3)], [0, 1.3, 0], coatLit);
  const shade = edge([part(FLIPPER, 0), part(FLIPPER, 1)], [0, 1.4, 0], coatShaded, 'shaded');
  return `${filledOutline(FLIPPER, coat)}${light}${shade}`;
}

function kingAndChick(context: DrawContext): string {
  const plumage = plumageFor(context);
  const { dark, orange, orangeLit, paleGold, kingFoot } = plumage;
  const looseEnd = placeScarfEnd(context);
  const face = `${filledOutline(EAR_PATCH, orangeLit)}${bill(-5, -50.4, 1, plumage, orange)}${eye(2.6, -50.6, 9, { pupil: dark })}`;
  const feet = `${webbedFoot(-0.4, 0.98, kingFoot)}${webbedFoot(13.2, 0.98, kingFoot)}`;
  return `<g data-flat="1">${kingBody(plumage)}${whiteFront(plumage)}${filled(GOLDEN_BREAST, paleGold)}
  ${face}</g>
  ${scarfEnd(looseEnd, plumage)}<g data-flat="1">
  ${scarfEndDetails(looseEnd, plumage)}
  ${flipper(plumage)}
  ${scarf(plumage)}${feet}
  ${chick(-19.2, 1, plumage)}</g>`;
}

// ── Close-up: the king penguin alone, larger, with its flippers over the line ──

const BUST =
  'M0-57C12.8-57 21.6-48.4 21.6-36.4C21.6-30.6 22.6-26.4 25-21.6C27.8-16 29-8 29 8H-29C-29-8-27.8-16-25-21.6' +
  'C-22.6-26.4-21.6-30.6-21.6-36.4C-21.6-48.4-12.8-57 0-57Z';
const BUST_WHITE_FRONT = 'M-20.4 8C-20.4-5-17.6-13-12-18H12C17.6-13 20.4-5 20.4 8Z';
const BUST_GOLDEN_BREAST =
  'M-18.2-8.2C-16.8-12.4-14.7-15.6-12-18H12C14.7-15.6 16.8-12.4 18.2-8.2C12.8-5.8 6.6-4.8 0-4.8S-12.8-5.8-18.2-8.2Z';

/** The bird ends at the upper edge of the thick line, so the line stays whole. */
function kingBust(context: DrawContext): string {
  const plumage = plumageFor(context);
  const { dark, coat, orange, orangeLit, paleGold, whiteShaded } = plumage;
  const lineTop = round2(-0.9 / context.scale);
  const face = `${bill(-20, -32, 1.85, plumage, orange, SMILING_STREAK)}${eye(-4.2, -39.2, 18, { pupil: dark, shade: whiteShaded })}`;
  return `<g style="clip-path:path('M-90-90H90V${lineTop}H-90Z') view-box">
  <path d="${BUST}" fill="${coat}" data-lit=".75"/>
  <g data-flat="1">${filled(BUST_WHITE_FRONT, WHITE)}${filled(BUST_GOLDEN_BREAST, paleGold)}
  <g transform="translate(-9.7 53.6) scale(1.8)">${filledOutline(EAR_PATCH, orangeLit)}</g>
  ${face}</g></g>`;
}

/** From the shoulder to the thin tip. Curves 0 and 1 are the outer side, 2 the tip, 3 and 4 the inner side, 5 the root inside the body. */
const RIGHT_FLIPPER = outlineFrom(
  'M26.8-15.4C32-13.7 36-8.7 38-2.8C39.2 .6 40 4.2 39.7 6.4C39.4 7.9 38 8 36.8 6.8C34.2 4 31.8 .8 30.2-2.5C28.8-5.4 28-8.5 26-11.1C25-12.5 25.4-14.7 26.8-15.4',
);
const FLIPPER_UNDERSIDE = 'M39.7 6.4C39.4 7.9 38 8 36.8 6.8C34.2 4 31.8 .8 30.2-2.5C29.8-3.4 29.5-4.2 29.2-5.1C31.4-1.8 35.2 2.8 39.7 6.4Z';
const FLIPPER_TIP = 'M30.3-2.4C31.8 .8 34.2 4 36.8 6.8C38 8 39.4 7.9 39.7 6.4C40 4.2 39.2 .6 38.1-2.6';

const mirroredPoint = ([x, y]: Point): Point => [-x, y];
const LEFT_FLIPPER = RIGHT_FLIPPER.map(([start, startHandle, endHandle, end]): Curve => [
  mirroredPoint(start), mirroredPoint(startHandle), mirroredPoint(endHandle), mirroredPoint(end),
]);

const onBothSides = (markup: string) => `<g>${markup}</g><g transform="scale(-1 1)">${markup}</g>`;

/** The flippers come out from under the scarf and lie over the line; the white around them lets the line pass behind. */
function flippersOverLine(context: DrawContext): string {
  const plumage = plumageFor(context);
  const { coat, coatLit, coatShaded, whiteShaded } = plumage;
  const whiteGap = `<path d="${FLIPPER_TIP}" fill="none" stroke="${WHITE}" stroke-width="3.2" stroke-linejoin="round"/>`;
  const flippers = `${filledOutline(RIGHT_FLIPPER, coat)}${filledOutline(LEFT_FLIPPER, coat)}`;
  const leftLight = edge([part(LEFT_FLIPPER, 0), part(LEFT_FLIPPER, 1)], [0, 1.7, 0.4], coatLit);
  const rightLight = edge([part(RIGHT_FLIPPER, 4)], [0, 1.1], coatLit);
  const rightShade = edge([part(RIGHT_FLIPPER, 0), part(RIGHT_FLIPPER, 1)], [0, 1.7, 0.4], coatShaded, 'shaded');
  return `<g data-flat="1">${onBothSides(whiteGap)}${flippers}${onBothSides(filled(FLIPPER_UNDERSIDE, whiteShaded))}
  ${leftLight}${rightLight}${rightShade}<g transform="translate(-8.6 32.8) scale(1.56 1.36)">${scarf(plumage)}</g></g>`;
}

// ── Heading icon and bottom border ──

/** A standing penguin; eyes, bill and belly are cut out. */
const penguinIcon = (color: string, hole: string) =>
  `<path d="M0-6C2.3-6 3.6-4.6 3.6-2.5C3.6-1.4 4-.6 4.6 .5C5.4 1.8 5.9 3 5.9 4.2C5.3 4.4 4.8 4.1 4.3 3.6C4.1 5.2 3.2 6 1.8 6H-1.8C-3.2 6-4.1 5.2-4.3 3.6C-4.8 4.1-5.3 4.4-5.9 4.2C-5.9 3-5.4 1.8-4.6 .5C-4-.6-3.6-1.4-3.6-2.5C-3.6-4.6-2.3-6 0-6Z" fill="${color}"/>
  <path d="M0-.8C2-.8 2.8 .9 2.8 2.5C2.8 4.3 1.7 5 0 5S-2.8 4.3-2.8 2.5C-2.8 .9-2-.8 0-.8ZM-1-2.8H1L0-1.5Z" fill="${hole}"/><circle cx="-1.4" cy="-3.6" r=".68" fill="${hole}"/><circle cx="1.4" cy="-3.6" r=".68" fill="${hole}"/>`;

const SMALL_PENGUIN_HEIGHT = 16.5;

/** One penguin of the row, feet at (0, 0): 10.3 units wide with its bill. */
function smallPenguin({ dark, coat, orange, orangeLit, kingFoot }: Plumage): string {
  const feet = filled('M-3.6 0C-3.8-1.6-2.6-2-1.8-2S-.2-1.6-.4 0ZM.4 0C.2-1.6 1.4-2 2.2-2S3.8-1.6 3.6 0Z', kingFoot);
  const streak = filled('M-2.4-13C-3.6-13-4.6-12.8-5.2-12.3C-4.4-11.9-3.4-11.8-2.4-11.9Z', orange);
  const body = filled(
    'M.2-16.5C2-16.5 3.2-15.2 3.2-13.4C3.2-12 3.35-11.25 3.8-10.2C4.4-8.8 4.7-7.4 4.7-5.6C4.7-2.8 3.8-1 2.2-1H-2C-3.6-1-4.5-2.8-4.5-5.6C-4.5-7.4-4.2-8.8-3.6-10.2C-3.15-11.25-2.8-12-2.8-13.4C-2.8-15.2-1.6-16.5.2-16.5Z',
    coat,
  );
  const horn = filled('M-2.4-14.3C-3.8-14.1-5-13.5-5.8-12.5C-5.4-12.1-5-12.2-4.6-12.5C-3.8-13-3-13.1-2.4-13Z', dark);
  const belly = filled('M-.3-10.4C1.6-10.4 2.7-8.2 2.7-5.8C2.7-3.4 1.6-1.9-.3-1.9S-3.2-3.4-3.2-5.8C-3.2-8.2-2.1-10.4-.3-10.4Z', WHITE);
  const ear = filled('M1.2-13.9C2-14.5 2.6-13.8 2.5-12.8C2.4-11.9 1.7-11.2 .8-10.7C1.1-11.8 .6-13 1.2-13.9Z', orangeLit);
  return `${feet}${streak}
  ${body}${horn}
  ${belly}${eye(-0.6, -13.6, 2.4, { pupil: dark })}${ear}`;
}

const ICE_THICKNESS = 1.5; // the line of ice along the bottom of the sheet

/** The penguins at the right end of the ice, as many as fit, and the width they take. */
function penguinRow(zone: BorderZone, iceTop: number, right: number): { markup: string; width: number } {
  // The birds keep their own colors; only the ice wears the poster's.
  const plumage = plumageFor({ colors: COLORS, body: COLORS.dark, onDark: false });
  const size = ((zone.tall - ICE_THICKNESS) / SMALL_PENGUIN_HEIGHT) * 0.93;
  const spacing = 11.7 * size;
  const count = zone.tall ? Math.min(6, Math.floor((right - zone.objectLeft + 1.4 * size) / spacing)) : 0;
  const birds = Array.from({ length: count }, (_, i) => {
    const x = round2(right - 4.7 * size - (count - 1 - i) * spacing);
    const isChick = i === count - 2; // the last but one
    const bird = isChick ? `<g data-flat="1">${chick(0.6, 0.29, plumage)}</g>` : smallPenguin(plumage);
    return `<g transform="translate(${x} ${iceTop}) scale(${round2(size)})">${bird}</g>`;
  });
  return { markup: birds.join(''), width: count * spacing };
}

/** Ice floes drift up to `end`: a large one, then a small one. Returns the path of the floes and that of the cracks in the large ones. */
function iceFloes(zone: BorderZone, iceTop: number, end: number): { floes: string; cracks: string } {
  const largeSize = (Math.min(6, zone.thin) - ICE_THICKNESS) / 4.5; // a floe is drawn 4.5 high
  const floeWidth = 12;
  let floes = '';
  let cracks = '';
  let large = true;
  let x = zone.left + 8;
  while (x < end - floeWidth) {
    const [left, size] = [x, largeSize * (large ? 1 : 0.58)];
    const at = (right: number, up: number) => `${round2(left + right * size)} ${round2(iceTop - up * size)}`;
    floes += `M${at(0, -0.4)}L${at(0, 0)}L${at(2.4, 2.9)}L${at(4.8, 2.5)}L${at(7.5, 4.5)}L${at(9.5, 3.5)}L${at(12.4, 0)}L${at(12.4, -0.4)}Z`;
    if (large) cracks += `M${at(7.7, 4.8)}L${at(5, -0.3)}`;
    x += large ? 27 : 15;
    large = !large;
  }
  return { floes, cracks };
}

/** A line of ice with drifting floes; where there is room, a row of penguins stands at its right end. */
function penguinsOnIce({ colors, zone }: BorderContext): string {
  const iceTop = round2(zone.bottom - ICE_THICKNESS);
  const right = zone.right - 0.6;
  const row = penguinRow(zone, iceTop, right);
  const { floes, cracks } = iceFloes(zone, iceTop, right - row.width - 8);
  const iceLine = `M${round2(zone.left + 0.8)} ${round2(zone.bottom - ICE_THICKNESS / 2)}H${round2(zone.right - 0.8)}`;
  return `${filled(floes, colors.main)}<path d="${cracks}" fill="none" stroke="${WHITE}" stroke-width=".7"/><path d="${iceLine}" stroke="${colors.main}" stroke-width="${ICE_THICKNESS}" stroke-linecap="round"/>${row.markup}`;
}

// ── The small world behind the title: a field camp on the ice ──

/** One bright block with a lit side, a snowy top and a low shoulder in the shade. */
const iceberg: SceneryObject = {
  width: 28,
  height: 31,
  draw: ({ rim, lit, glint, deep }) => `<path d="M-14 0L-13.2-7.6L-9.8-14L-8.6-23L-3-31L2.2-28L5-17.8L9-15.6L13.6-5.6L14 0Z" fill="${rim}"/><path d="M-14 0L-13.2-7.6L-9.8-14L-8.6-23L-3-31L-3.4-19.4L-6.2-8.4L-5.2 0Z" fill="${lit}"/>
  <path d="M-8.6-23L-3-31L2.2-28L3.6-23L-3.4-19.4Z" fill="${glint}"/><path d="M5-17.8L9-15.6L11-11.2L6.4-9.6Z" fill="${lit}"/><path d="M6.4-9.6L11-11.2L13.6-5.6L14 0H7.4Z" fill="${deep}"/>`,
};

/** An expedition tent with its flag, snow banked against it. */
const tent: SceneryObject = {
  width: 24,
  height: 22,
  draw: ({ rim, lit, warm, glint }) => `<path d="M-4-16V-21.4" stroke="${lit}" stroke-width="1.2" stroke-linecap="round"/><path d="M-4-22L4-19.5L-4-17Z" fill="${warm}"/><path d="M-4-16.6L7-15.2L11.4 0H4Z" fill="${rim}"/><path d="M-11.6 0L-4-16.6L4 0Z" fill="${lit}"/>
  <path d="M-7.4 0L-4-10.8L-.6 0Z" fill="${warm}"/><path d="M-12 0C-11.6-1.8-8.6-2.4-7-1.2L-6.4 0ZM-1.4 0C.6-2.4 4-2.4 5.6-1.6C8-2.8 11.4-2 12 0Z" fill="${glint}"/>`,
};

/** A sled with a planked crate and a duffel bag. */
const sled: SceneryObject = {
  width: 20,
  height: 13.6,
  draw: ({ near, deep, rim, lit, warm, glint }) => `<path d="M-7.6-1.6V-5M-1.2-1.6V-5M5-1.6V-5" stroke="${rim}" stroke-width="1.6"/><path d="M-9-1.1H4.5C8.4-1.1 9.8-4.4 8.4-7.6" fill="none" stroke="${lit}" stroke-width="2" stroke-linecap="round"/><path d="M-9.1-5.4H6.3" stroke="${lit}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M-8.2-13.6H.8V-6.2H-8.2Z" fill="${rim}"/><path d="M-1.4-13.6H.8V-6.2H-1.4Z" fill="${deep}"/><path d="M-8.2-13.6H.8V-12.1H-8.2Z" fill="${glint}"/><path d="M-8.2-9.2H-1.4" stroke="${near}" stroke-width=".9"/><rect x="1.2" y="-10.8" width="6" height="4.7" rx="2.35" fill="${warm}"/>`,
};

/** A small cloud with a little snow falling from it, centered on (0, 0). */
const snowCloud: SceneryObject = {
  width: 16,
  height: 11,
  draw: ({ rim, lit, glint }) => `<path d="M-5.6 1.2C-8.4 1.2-8.6-2.4-6-2.8C-5.8-5.4-1.8-6-.8-3.8C1.2-5 3.8-4 3.8-2.2C7-2.8 7.8 1.2 4.8 1.2Z" fill="${rim}"/><path d="M-7.6-.6C-7.6-1.8-7-2.6-6-2.8C-5.8-5.4-1.8-6-.8-3.8C-.2-4.2 .6-4.3 1.4-4.2C-2.6-3.6-3.6-1.4-7.6-.6Z" fill="${lit}"/>
  <g fill="${glint}"><circle cx="-4.4" cy="3.3" r=".8"/><circle cx="-.4" cy="4.6" r=".8"/><circle cx="3.4" cy="3.1" r=".8"/></g>`,
};

export const penguins: Topic = {
  id: 'penguins',
  seed: 'birds',
  colors: COLORS,
  coat: { onDark: MOONLIGHT },
  standing: {
    outline: [[-5.7, -62.2, 16.6, -54], [-17.2, -54, 17.6, -44], [-21.8, -44, 23, -36], [-35.6, -36.4, 26.8, 0]],
    largest: 1.2,
    draw: kingAndChick,
  },
  closeup: {
    outline: [
      [-15.6, -57.2, 15.6, -50], [-21.8, -51, 21.8, -24], [-41, -38.4, -20, -25.6],
      [-27.4, -26, 27.4, -14], [-40.2, -16, 40.2, 0],
    ],
    largest: 1.15,
    draw: kingBust,
    drawFront: flippersOverLine,
  },
  scenery: {
    far: 'peaks',
    near: 'hills',
    specks: 'dots',
    farHeight: 0.42,
    nearHeight: 0.2,
    objects: [iceberg, tent, sled],
    inTheAir: snowCloud,
  },
  headingIcon: penguinIcon,
  bottomBorder: penguinsOnIce,
};
