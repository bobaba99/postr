/** Cats: a cat sits on the ledge with its tail hanging down the margin; in Close-up its face and paws rise over the line. */
import { WHITE, alike, luminance, mix, shadingFor } from '../drawing/colors';
import { filled, round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

/** Deep blue goes with the ginger coat at night: black or purple beside this orange reads as Halloween. */
const COLORS: LookColors = {
  main: '#F7A440', dark: '#1B2638', night: '#12394F', bright: '#E4572E', chart: '#1F6F78', chart2: '#C2412D',
};
const BLUE_GREY = '#5A6F92';
const CREAM = '#FFDD8A';

// ── Outlines as curves, so that a lit edge can follow exactly the line it belongs to ──

type Point = readonly [x: number, y: number];
/** One Bezier curve: it leaves `start` toward the first handle and reaches `end` from the second one. */
type Curve = readonly [start: Point, firstHandle: Point, secondHandle: Point, end: Point];
/** What follows a point that is already known. */
type NextCurve = readonly [firstHandle: Point, secondHandle: Point, end: Point];
/** Curves that each begin where the one before ends. */
type Outline = readonly Curve[];

const joined = (start: Point, ...curves: NextCurve[]): Outline =>
  curves.map((curve, i): Curve => [curves[i - 1]?.[2] ?? start, ...curve]);

/** The same curve on the other side of the subject's middle. */
const flipped = ([start, first, second, end]: Curve): Curve => {
  const flip = ([x, y]: Point): Point => [-x, y];
  return [flip(start), flip(first), flip(second), flip(end)];
};

/** Flipped and drawn from its end to its start, so one half of an outline continues into the other. */
const mirrored = (curve: Curve): Curve => {
  const [start, first, second, end] = flipped(curve);
  return [end, second, first, start];
};
const mirroredAll = (outline: Outline): Outline => outline.map(mirrored).reverse();

const pointText = ([x, y]: Point) => `${round2(x)} ${round2(y)}`;
const curveText = (outline: Outline) =>
  outline.map(([, first, second, end]) => `C${pointText(first)} ${pointText(second)} ${pointText(end)}`).join('');
const openPath = (outline: Outline) => `M${pointText(outline[0]![0])}${curveText(outline)}`;
const closedPath = (outline: Outline) => `${openPath(outline)}Z`;

const between = (a: Point, b: Point, share: number): Point => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];

/** Splits a curve in two at `share` of its way (de Casteljau's method). */
function split([start, first, second, end]: Curve, share: number): [before: Curve, after: Curve] {
  const nearStart = between(start, first, share);
  const inMiddle = between(first, second, share);
  const nearEnd = between(second, end, share);
  const handleBefore = between(nearStart, inMiddle, share);
  const handleAfter = between(inMiddle, nearEnd, share);
  const cut = between(handleBefore, handleAfter, share);
  return [[start, nearStart, handleBefore, cut], [cut, handleAfter, nearEnd, end]];
}

/** The part of a curve between two shares of its way, 0 to 1. */
const partOf = (curve: Curve, from: number, to: number): Curve => split(split(curve, to)[0], from / to)[1];

// ── Light and shade along an outline ──

/** The way from an edge into the shape: edges at the upper left are lit, edges at the lower right are shaded. */
const FROM_LIGHT: Point = [0.78, 0.62];
const FROM_SHADE: Point = [-0.78, -0.62];
const FROM_LEFT: Point = [1, 0];
const FROM_RIGHT: Point = [-1, 0];

/** Light starts a hair outside the outline, so that no thread of the coat shows beyond it. */
const OVERLAP = -0.07;

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const moved = (point: Point, inward: Point, by: number) => pointText([point[0] + inward[0] * by, point[1] + inward[1] * by]);

/** About as long as the curve: the middle between its chord and the way over its handles. */
const lengthOf = ([start, first, second, end]: Curve) =>
  (distance(start, first) + distance(first, second) + distance(second, end) + distance(start, end)) / 2;

/**
 * A band between the outline and the same outline moved inward. `widths` holds its width at every joint, both ends
 * included. The width changes at an even rate, so the inner side stays as smooth as the outline and can fade to nothing.
 */
function edgeBand(outline: Outline, widths: readonly number[], inward: Point = FROM_LIGHT): string {
  const last = outline.length;
  const lengths = outline.map(lengthOf);
  const growth = widths.map((_, i) => {
    const change = widths[Math.min(i + 1, last)]! - widths[Math.max(i - 1, 0)]!;
    return change / ((lengths[i - 1] ?? 0) + (lengths[i] ?? 0));
  });
  const outerSide = outline
    .map(([, first, second, end]) => `C${[first, second, end].map((point) => moved(point, inward, OVERLAP)).join(' ')}`)
    .join('');
  const innerSide = outline
    .map(([start, first, second, end], i) => {
      const atSecond = widths[i + 1]! - growth[i + 1]! * distance(second, end);
      const atFirst = widths[i]! + growth[i]! * distance(start, first);
      return `C${moved(second, inward, atSecond)} ${moved(first, inward, atFirst)} ${moved(start, inward, widths[i]!)}`;
    })
    .reverse()
    .join('');
  const outerStart = moved(outline[0]![0], inward, OVERLAP);
  const innerEnd = moved(outline[last - 1]![3], inward, widths[last]!);
  return `M${outerStart}${outerSide}L${innerEnd}${innerSide}Z`;
}

/** A thin crescent of light along one curve, widest in its middle. */
function crescent([start, first, second, end]: Curve, width: number): string {
  const outer = (handle: Point) => moved(handle, FROM_LIGHT, OVERLAP);
  const inner = (handle: Point) => moved(handle, FROM_LIGHT, width / 0.75); // a curve reaches 3/4 of the way to its handles
  return `M${pointText(start)}C${outer(first)} ${outer(second)} ${pointText(end)}C${inner(second)} ${inner(first)} ${pointText(start)}Z`;
}

/** Light or shade placed by hand. A very dark coat has no shade and a very pale one no light: their color is null. */
const lightShape = (path: string, color: string | null) => (color ? `<path data-light="1" d="${path}" fill="${color}"/>` : '');

// ── The coat ──

interface Coat {
  body: string;
  lit: string | null;
  shaded: string | null;
  /** The line between the front legs. */
  legLine: string;
  /** The lines on the white paws. */
  toeLine: string;
  /** Bib, muzzle and paws. */
  white: string;
  whiteShaded: string | null;
  iris: string;
  /** The pupils, and the mouth on the white muzzle. */
  pupil: string;
  innerEar: string;
  nose: string;
  /** Whiskers where they cross the face, and the toes of the large paws. */
  lineOnBody: string;
  /** Whiskers where they stand out beside the face. */
  lineOnBanner: string;
}

/** The cat may wear any color: ears, eyes and whiskers change where they would vanish. */
function coatFor({ colors, body, onDark }: DrawContext, banner: string | null): Coat {
  const shading = shadingFor(colors);
  const [lit, shaded] = shading(body);
  const usualIris = !lit ? colors.main : onDark ? WHITE : CREAM; // only a nearly white coat has no lit tone
  return {
    body,
    lit,
    shaded,
    legLine: shaded ?? lit ?? body,
    toeLine: lit ? body : shaded ?? body,
    white: WHITE,
    whiteShaded: shading(WHITE)[1],
    iris: lit && alike(body, usualIris, 16) ? WHITE : usualIris,
    pupil: colors.dark,
    innerEar: alike(body, colors.bright, 16) ? colors.main : colors.bright,
    nose: colors.bright,
    lineOnBody: lit ? WHITE : colors.dark,
    lineOnBanner: banner && luminance(banner) < 0.6 ? WHITE : colors.dark,
  };
}

// ── The sitting cat: its left half is drawn, the right half mirrors it ──

const EAR_SIDE = joined(
  [-17.3, -52.5], // cheek
  [[-17.3, -56.2], [-16.5, -58.4], [-16.5, -62]], // to the temple
  [[-16.5, -66], [-17, -70.8], [-15.9, -75.2]], // to the ear
);
const EAR_TIP: Curve = [[-15.9, -75.2], [-15.6, -76.4], [-14.4, -76.7], [-13.5, -75.9]];
const EAR_INNER_SIDE: Curve = [[-13.5, -75.9], [-9.6, -72.6], [-6.6, -69.2], [-4.6, -65.4]];
const BROW: Curve = [[-4.6, -65.4], [-1.6, -66.1], [1.6, -66.1], [4.6, -65.4]];
const JAW: Curve = [[0, -39.6], [-9.8, -39.6], [-17.3, -45], [-17.3, -52.5]]; // chin to cheek
const LEFT_EAR: Outline = [...EAR_SIDE, EAR_TIP, EAR_INNER_SIDE];
const HEAD: Outline = [...LEFT_EAR, BROW, ...mirroredAll(LEFT_EAR), mirrored(JAW), JAW];

const FLANK = joined([-22, 0], [[-25.5, -13], [-20, -25], [-14, -34]], [[-11, -38.6], [-10.6, -42], [-10.6, -45]]); // hip to neck
const BIB = joined([-7.6, -42.5], [[-9.2, -33], [-8.4, -24], [-4.6, -17.5]], [[-3, -14.8], [-1.4, -13.4], [0, -13.4]]);
const MUZZLE_SIDE: Curve = [[5.6, -48.6], [8, -46.6], [5.6, -41.6], [0, -41.6]];
const CHIN_SHADOW: Curve = [[-10.7, -42.2], [-5, -36.2], [9.4, -38.4], [12.2, -34]]; // the head's shadow on neck and bib
const PAW = joined([-11.6, 0], [[-12, -4.2], [-9.4, -6.3], [-6.1, -6.3]], [[-2.8, -6.3], [-0.5, -4.2], [-0.6, 0]]);

/** How far below the ledge the tail ends when the margin has room for all of it. */
const FULL_TAIL = 40.2;
/** The widest reach to the margin that the tail bridges. */
const LONGEST_REACH = 39.5;

/** The tail comes out behind the hip, turns over the edge and hangs in one slow bend, a little thinner at its end. */
function hangingTail(coat: Coat, reach: number, hang: number): string {
  // a shorter margin gives a shorter tail: its length shrinks, its tip keeps its shape
  const shorter = Math.max(0, FULL_TAIL - hang);
  const down = (y: number) => round2(1.5 + ((y - 1.5) * (36.5 - shorter)) / 36.5);
  const tipEnd = FULL_TAIL - shorter;
  const tipSide = 39.2 - shorter;
  const top = joined([13, -7.4], [[reach - 4, -7.8], [reach + 2.1, -6], [reach + 2.1, 1.5]]);
  const rightSide: Curve = [[reach + 2.1, 1.5], [reach + 2.1, down(13)], [reach + 1, down(25)], [reach + 1.9, down(38)]];
  const tipRight: Curve = [[reach + 1.9, down(38)], [reach + 2, tipSide], [reach + 1.3, tipEnd], [reach + 0.2, tipEnd]];
  const tipLeft: Curve = [[reach + 0.2, tipEnd], [reach - 0.9, tipEnd], [reach - 1.6, tipSide], [reach - 1.5, down(38)]];
  const leftSide: Curve = [[reach - 1.5, down(38)], [reach - 2.35, down(25)], [reach - 2.1, down(12)], [reach - 2.1, 1.5]];
  const underside: Curve = [[reach - 2.1, 1.5], [reach - 2.1, -1], [reach - 3.4, -1.9], [13, -1.9]];
  const tail = filled(closedPath([...top, rightSide, tipRight, tipLeft, leftSide, underside]), coat.body);
  const light = lightShape(edgeBand([tipLeft, leftSide], [0, 1, 0], FROM_LEFT), coat.lit);
  const shade = lightShape(edgeBand([rightSide, tipRight], [0, 1.2, 0], FROM_RIGHT), coat.shaded);
  return `${tail}${light}${shade}`;
}

/** The tail stands up behind the back, as a cat's does when it says hello. */
function raisedTail({ body, lit }: Coat): string {
  const path = 'M12-3.4C22.6-3.2 25.6-9.6 23-16.4C20.8-22.2 18-27.6 21.4-32.6C22.4-34 23-34.6 23.2-35.2';
  const light = lit
    ? `<path d="${path}" transform="translate(-1.5 -.3)" fill="none" stroke="${lit}" stroke-width="1" stroke-linecap="round"/>`
    : '';
  return `<path d="${path}" fill="none" stroke="${body}" stroke-width="4.4" stroke-linecap="round"/>${light}`;
}

/** The body up to the neck, with the shadow that the head throws on it. */
function sittingBody(coat: Coat): string[] {
  const rightFlank = mirroredAll(FLANK);
  const body = filled(`${openPath(FLANK)}H10.6${curveText(rightFlank)}Z`, coat.body);
  const shade = lightShape(edgeBand(rightFlank, [0.4, 2.9, 2.6], FROM_RIGHT), coat.shaded);
  const light = lightShape(edgeBand(FLANK, [1.8, 2.1, 0.5], FROM_LEFT), coat.lit);
  const headShadow = `M-10.6-45L${pointText(CHIN_SHADOW[0])}${curveText([CHIN_SHADOW])}C11.2-37.6 10.6-41.6 10.6-45Z`;
  return [`${body}${shade}${light}`, lightShape(headShadow, coat.shaded)];
}

function whiteBib(coat: Coat): string {
  const rightSide = mirroredAll(BIB);
  const shadowOnBib = partOf(CHIN_SHADOW, 0.136, 0.753); // as much of the head's shadow as falls between the bib's sides
  const headShadow = `M-7.6-42.5L${pointText(shadowOnBib[0])}${curveText([shadowOnBib])}L7.6-42.5Z`;
  return (
    filled(closedPath([...BIB, ...rightSide]), coat.white) +
    lightShape(edgeBand(rightSide, [0, 1.1, 1.7], FROM_SHADE), coat.whiteShaded) +
    lightShape(headShadow, coat.whiteShaded)
  );
}

function whitePaws(coat: Coat): string {
  const paw = (outline: Outline) =>
    filled(closedPath(outline), coat.white) + lightShape(edgeBand([outline[1]!], [0, 1.5], FROM_RIGHT), coat.whiteShaded);
  return paw(PAW) + paw(mirroredAll(PAW));
}

/** The head with its lit left side, and the pink of the ears. */
function sittingHead(coat: Coat): string[] {
  const rightSide = [...mirroredAll(EAR_SIDE), partOf(mirrored(JAW), 0, 0.66)];
  const leftSide = [partOf(JAW, 0.4, 1), ...EAR_SIDE, EAR_TIP];
  const head = filled(closedPath(HEAD), coat.body);
  const shade = lightShape(edgeBand(rightSide, [0, 2.2, 2.9, 0], FROM_SHADE), coat.shaded);
  const light = lightShape(edgeBand(leftSide, [0, 1.9, 2.1, 1.9, 0]), coat.lit);
  const lightOnRightEar = lightShape(crescent(mirrored(EAR_INNER_SIDE), 1.35), coat.lit);
  const leftInnerEar = filled('M-14.4-63.2C-14.7-66.6-14.6-69.4-14.1-71.7C-11.9-69.6-10-67.4-8.7-65.2C-11-64.6-12.8-64-14.4-63.2Z', coat.innerEar);
  const rightInnerEar = filled('M14.4-63.2C14.7-66.6 14.6-69.4 14.1-71.7C11.9-69.6 10-67.4 8.7-65.2C11-64.6 12.8-64 14.4-63.2Z', coat.innerEar);
  return [`${head}${shade}`, `${light}${lightOnRightEar}`, `${leftInnerEar}${rightInnerEar}`];
}

/** Muzzle, eyes, nose, mouth and the whiskers where they cross the face. */
function sittingFace(coat: Coat): string[] {
  const eye = (x: number) =>
    `<g transform="translate(${x} -53.5)"><path d="M-4.8 .5C-3.7-4.9 3.7-4.9 4.8 .5C3.3 4.1-3.3 4.1-4.8 .5Z" fill="${coat.iris}"/><ellipse cx="-1.1" cy="-.1" rx="1.5" ry="3" fill="${coat.pupil}"/><circle cx="-1.6" cy="-1.4" r=".62" fill="${WHITE}"/></g>`;
  const muzzle = filled('M0-52.6C1.7-52.6 3-50.6 5.6-48.6C8-46.6 5.6-41.6 0-41.6C-5.6-41.6-8-46.6-5.6-48.6C-3-50.6-1.7-52.6 0-52.6Z', coat.white);
  const muzzleEdge = [MUZZLE_SIDE, partOf(mirrored(MUZZLE_SIDE), 0, 0.45)];
  const muzzleShade = lightShape(edgeBand(muzzleEdge, [0, 1.6, 0], FROM_SHADE), coat.whiteShaded);
  return [
    `${muzzle}${muzzleShade}`,
    `${eye(-7.7)}${eye(7.7)}`,
    filled('M-1.9-49.2C-1-49.9 1-49.9 1.9-49.2C1.7-47.7 .7-46.9 0-46.9C-.7-46.9-1.7-47.7-1.9-49.2Z', coat.nose),
    `<path d="M0-46.9V-45.7M0-45.7C-.8-44.5-2.4-44.5-3.1-45.4M0-45.7C.8-44.5 2.4-44.5 3.1-45.4" fill="none" stroke="${coat.pupil}" stroke-width=".6" stroke-linecap="round"/>`,
    `<path d="M-9.5-47.6L-16.4-48.83M-9.5-46L-14.6-45.6M9.5-47.6L16.4-48.83M9.5-46L14.6-45.6" stroke="${coat.lineOnBody}" stroke-width=".55" stroke-linecap="round"/>`,
  ];
}

function sittingCat(context: DrawContext): string {
  const { banner, reach, hang } = context;
  const coat = coatFor(context, banner);
  const partsFromBackToFront = [
    reach > LONGEST_REACH ? raisedTail(coat) : hangingTail(coat, reach, hang), // beside a logo the margin is far away
    ...sittingBody(coat),
    whiteBib(coat),
    `<path d="M0-12V-.8" stroke="${coat.legLine}" stroke-width=".8" stroke-linecap="round"/>`,
    whitePaws(coat),
    `<path d="M-7.9-.4V-2.5M-4.6-.4V-2.5M7.9-.4V-2.5M4.6-.4V-2.5" stroke="${coat.toeLine}" stroke-width=".7" stroke-linecap="round"/>`,
    `<path d="M-12-48L-23-50M-12-45.8L-22.4-45M12-48L23-50M12-45.8L22.4-45" stroke="${coat.lineOnBanner}" stroke-width=".55" stroke-linecap="round"/>`,
    ...sittingHead(coat),
    ...sittingFace(coat),
  ];
  return `<g data-flat="1">\n  ${partsFromBackToFront.join('\n  ')}\n</g>`;
}

// ── Close-up: the same face rises over the line under the title ──

const LARGE_EAR_SIDE: Curve = [[-46, 12], [-49.8, -6], [-49.4, -35], [-45.6, -55.4]]; // cheek and ear, cut off by the line
const LARGE_EAR_TIP: Curve = [[-45.6, -55.4], [-45, -58.8], [-41.2, -59.8], [-38.4, -57.6]];
const LARGE_EAR_INNER_SIDE: Curve = [[-38.4, -57.6], [-28.4, -50.8], [-20, -43.4], [-14, -35.6]];
const LARGE_BROW: Curve = [[-14, -35.6], [-5, -37.4], [5, -37.4], [14, -35.6]];
const LARGE_LEFT_EAR: Outline = [LARGE_EAR_SIDE, LARGE_EAR_TIP, LARGE_EAR_INNER_SIDE];
const LARGE_HEAD: Outline = [...LARGE_LEFT_EAR, LARGE_BROW, ...mirroredAll(LARGE_LEFT_EAR)];
/** From the brow to the cheek. */
const LARGE_MUZZLE_SIDE = joined([0, -18.8], [[4.6, -18.8], [7.8, -14], [12.8, -10.4]], [[17.8, -6.8], [17.2, 1], [11, 8]]);

function largeHead(coat: Coat): string[] {
  const rightSide = [partOf(LARGE_EAR_SIDE, 0, 0.6), partOf(LARGE_EAR_SIDE, 0.6, 1)].map(flipped);
  const leftEdge = coat.lit ?? coat.shaded; // a white cat on white paper still shows its near side
  const head = filled(closedPath(LARGE_HEAD), coat.body);
  const shade = lightShape(edgeBand(rightSide, [2.6, 2.9, 0], FROM_SHADE), coat.shaded);
  const light = lightShape(edgeBand([LARGE_EAR_SIDE, LARGE_EAR_TIP], [2.6, 2.9, 0]), leftEdge);
  const lightOnRightEar = lightShape(crescent(mirrored(LARGE_EAR_INNER_SIDE), 2.1), leftEdge);
  const leftInnerEar = filled('M-41.8-32.4C-42-38.6-41.4-44.4-40.2-49C-34.8-44.4-30-39.6-26.6-34.8C-32-34-37.2-33.4-41.8-32.4Z', coat.innerEar);
  const rightInnerEar = filled('M41.8-32.4C42-38.6 41.4-44.4 40.2-49C34.8-44.4 30-39.6 26.6-34.8C32-34 37.2-33.4 41.8-32.4Z', coat.innerEar);
  return [`${head}${shade}${light}${lightOnRightEar}`, `${leftInnerEar}${rightInnerEar}`];
}

function largeFeatures(coat: Coat): string[] {
  const eye = (x: number) =>
    `<g transform="translate(${x} -23)"><path d="M-12.2 1.4C-9.2-12 9.2-12 12.2 1.4C8.4 10.2-8.4 10.2-12.2 1.4Z" fill="${coat.iris}"/><ellipse cx="-2.8" cy="-.6" rx="3.7" ry="7.4" fill="${coat.pupil}"/><circle cx="-4" cy="-3.7" r="1.5" fill="${WHITE}"/></g>`;
  const muzzle = filled(`${openPath(LARGE_MUZZLE_SIDE)}H-11${curveText(mirroredAll(LARGE_MUZZLE_SIDE))}Z`, coat.white);
  const muzzleShade = lightShape(edgeBand(LARGE_MUZZLE_SIDE, [0, 2.4, 2.8], FROM_SHADE), coat.whiteShaded);
  return [
    `${muzzle}${muzzleShade}`,
    `${eye(-20.8)}${eye(20.8)}`,
    filled('M-5-14.2C-2.6-15.9 2.6-15.9 5-14.2C4.5-10.4 1.9-8.4 0-8.4C-1.9-8.4-4.5-10.4-5-14.2Z', coat.nose),
    `<path d="M0-8.4V-6.2M0-6.2C-2-3-6-3-7.8-5.4M0-6.2C2-3 6-3 7.8-5.4" fill="none" stroke="${coat.pupil}" stroke-width="1.4" stroke-linecap="round"/>`,
  ];
}

function largeFace(context: DrawContext): string {
  const coat = coatFor(context, null);
  const lineTop = round2(-0.7 / context.scale); // the face ends just under the upper side of the line, at every scale
  const partsFromBackToFront = [
    `<path d="M-46.6-7.4L-61.2-9.2M-46-3.6L-60.4-3M46.6-7.4L61.2-9.2M46-3.6L60.4-3" stroke="${coat.pupil}" stroke-width="1.1" stroke-linecap="round"/>`,
    ...largeHead(coat),
    ...largeFeatures(coat),
  ];
  return `<g style="clip-path:path('M-99-99H99V${lineTop}H-99Z') view-box"><g data-flat="1">\n  ${partsFromBackToFront.join('\n  ')}</g></g>`;
}

const PAW_LEFT_SIDE: Curve = [[-10.4, -2], [-11.4, -9.4], [-6.6, -12], [0, -12]];
const PAW_RIGHT_SIDE: Curve = [[0, -12], [6.6, -12], [11.4, -9.4], [10.4, -2]];
const PAW_LOWER_RIGHT: Curve = [[10.4, -2], [10, 4.4], [6, 5.6], [0, 5.6]];
const PAW_LOWER_LEFT: Curve = [[0, 5.6], [-6, 5.6], [-10, 4.4], [-10.4, -2]];

/** Both paws lie over the line. A white rim, equally wide all round, keeps them apart from the face. */
function largePaws(context: DrawContext): string {
  const coat = coatFor(context, null);
  const outline = closedPath([PAW_LEFT_SIDE, PAW_RIGHT_SIDE, PAW_LOWER_RIGHT, PAW_LOWER_LEFT]);
  const litSide = [partOf(PAW_LOWER_LEFT, 0.35, 1), PAW_LEFT_SIDE, partOf(PAW_RIGHT_SIDE, 0, 0.55)];
  const light = lightShape(edgeBand(litSide, [0, 1.6, 1.5, 0]), coat.lit ?? coat.shaded);
  const whiteRim = `<path d="${outline}" fill="${WHITE}" stroke="${WHITE}" stroke-width="2.2"/>`;
  const toes = `<path d="M-3.6 4.2V-.8M3.6 4.2V-.8" stroke="${coat.lineOnBody}" stroke-width="1.2" stroke-linecap="round"/>`;
  const paw = (x: number) => `<g transform="translate(${x} .9)">${whiteRim}${filled(outline, coat.body)}${light}${toes}</g>`;
  return `<g data-flat="1">${paw(-33)}${paw(33)}</g>`;
}

// ── Heading icon and bottom border ──

const pawPrint = (color: string) =>
  `<g fill="${color}"><path d="M0-.6C2.3-.6 4.3 1.3 4.3 3.4C4.3 5.2 2.9 5.7 1.7 5.4C.6 5.1-.6 5.1-1.7 5.4C-2.9 5.7-4.3 5.2-4.3 3.4C-4.3 1.3-2.3-.6 0-.6Z"/><ellipse cx="-4.5" cy="-1.2" rx="1.35" ry="1.9" transform="rotate(-28 -4.5 -1.2)"/><ellipse cx="-1.75" cy="-3.7" rx="1.4" ry="2.05" transform="rotate(-8 -1.75 -3.7)"/><ellipse cx="1.75" cy="-3.7" rx="1.4" ry="2.05" transform="rotate(8 1.75 -3.7)"/><ellipse cx="4.5" cy="-1.2" rx="1.35" ry="1.9" transform="rotate(28 4.5 -1.2)"/></g>`;

/** A ball of yarn, 15 units in radius around (0, 0). */
export function yarnBall(color: string): string {
  const strands = mix(color, WHITE, 0.66);
  return `<circle r="15" fill="${color}"/>
  <g fill="none" stroke="${strands}" stroke-width="1.5" stroke-linecap="round"><path d="M-13.4 3.2C-10.6-5.6-3.6-11.8 5.8-13.2M-11.8 7.6C-8.4-2.4-.6-9.2 9.8-10.8M-8.8 11.2C-5.4 1.2 2.4-5.8 12.4-7.4"/><path d="M-1.6-1.6C4.2 .4 9 5 11.2 9M-4.6 2C1.4 4 5.8 8.4 7.8 12M-7 6.2C-2.2 7.8 1.4 11 3.2 14"/></g>`;
}

/** A thread of yarn in even waves along the bottom margin. Where there is room it runs into a ball. */
function yarn({ colors, zone }: BorderContext): string {
  const { left, right, bottom, thin, tall } = zone;
  const radius = Math.min(8.6, tall / 2);
  const height = Math.min(6, thin);
  const start = left + 0.8;
  const end = tall ? right - radius * 1.6 : right - 0.8;
  const count = Math.max(1, Math.round((end - start) / 26));
  const length = (end - start) / count;
  // counted from the end, so that the last wave always meets the ball from the same side
  const wave = (i: number) => {
    const bend = (count - i) % 2 ? height - 1.5 : 1.5 - height;
    return `q${round2(length / 2)} ${round2(bend)} ${round2(length)} 0`;
  };
  const waves = Array.from({ length: count }, (_, i) => wave(i)).join('');
  const thread = stroked(`M${round2(start)} ${round2(bottom - height / 2)}${waves}`, colors.main, 1.5);
  if (!tall) return thread;
  const place = `translate(${round2(right - radius)} ${round2(bottom - radius)}) scale(${round2(radius / 15)})`;
  return `${thread}<g transform="${place}">${yarnBall(colors.main)}</g>`;
}

// ── The village behind the title ──

const windowPane = (x: number, y: number, width: number, height: number, color: string) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx=".8" fill="${color}"/>`;

/** A tall house: a round window under the gable, a cat at the window, and a fish that shows the wind. */
const tallHouse: SceneryObject = {
  width: 31,
  height: 35,
  draw: ({ rim, deep, near, lit, warm }) => `<path d="M-12 0V-17L0-26.4L12-17V0ZM5.6-18V-25.4H9.2V-18Z" fill="${near}"/><path d="M0-26.4L12-17V0H4.6V-22.8Z" fill="${deep}"/>
  <path d="M0-26V-32" stroke="${rim}" stroke-width=".9" stroke-linecap="round"/><path d="M-5-32.1C-3.2-34.5 .8-34.7 2.6-32.6L5.2-34.4V-29.8L2.6-31.6C.8-29.5-3.2-29.7-5-32.1ZM-2.7-33A.5 .5 0 1 0-2.7-32A.5 .5 0 1 0-2.7-33Z" fill="${lit}" fill-rule="evenodd"/>
  ${stroked('M-14-15.3L0-26.4L14-15.3M5.3-25.4H9.5', rim, 1.9)}
  <circle cx="0" cy="-18.3" r="2.8" fill="${lit}"/>${windowPane(-8.8, -12.4, 5.4, 6.4, lit)}${windowPane(-1.2, -12.4, 4.4, 6.4, warm)}
  <path transform="translate(-6.1 -6.2) scale(.78) translate(6.1 5.9)" d="M-8.5-5.9C-8.5-7.3-8-7.9-7.5-8.2C-8-9-8-9.9-7.8-11L-6.8-10.2C-6.3-10.35-5.9-10.35-5.4-10.2L-4.4-11C-4.2-9.9-4.2-9-4.7-8.2C-4.2-7.9-3.7-7.3-3.7-5.9Z" fill="${near}"/><path d="M-9.4-5.8H-2.8" stroke="${rim}" stroke-width="1.3" stroke-linecap="round"/>`,
};

/** A long house with a roof that slopes on every side. */
const longHouse: SceneryObject = {
  width: 27,
  height: 22,
  draw: ({ rim, deep, near, lit, warm }) => `<path d="M-11 0V-12H11V0ZM-6.8-16V-20.6H-3.2V-16Z" fill="${near}"/><path d="M5.4-12H11V0H5.4Z" fill="${deep}"/>
  <path d="M-13.4-11L-9.6-17.6H9.6L13.4-11Z" fill="${rim}"/><path d="M-7.2-20.6H-2.8" stroke="${rim}" stroke-width="1.6" stroke-linecap="round"/><path d="M9.2-17.2L5.8-11.4" stroke="${near}" stroke-width=".8" stroke-linecap="round"/>
  ${windowPane(-7.8, -8.8, 4.6, 5, warm)}${windowPane(-1, -8.8, 4.6, 5, lit)}`,
};

/** A cottage with its door open. */
const cottage: SceneryObject = {
  width: 21,
  height: 13.2,
  draw: ({ rim, deep, near, lit }) => `<path d="M-8 0V-6.8L0-12.2L8-6.8V0Z" fill="${near}"/><path d="M0-12.2L8-6.8V0H2.8V-10.3Z" fill="${deep}"/>
  ${stroked('M-9.4-5.8L0-12.2L9.4-5.8', rim, 1.7)}
  <path d="M-5.2 0V-3.7C-5.2-6.3-1.2-6.3-1.2-3.7V0Z" fill="${lit}"/>`,
};

/** A small cloud over the village; its near side catches the light. */
const cloud: SceneryObject = {
  width: 18,
  height: 8,
  draw: ({ rim, glint }) =>
    filled('M-8 3C-9.4-.2-6.4-1.6-4.6-1C-4-4.2 1.8-4.6 3-1.4C5.8-2.6 9.2-.6 8 3Z', rim) +
    filled('M-8 3C-9.4-.2-6.4-1.6-4.6-1C-4-4.2 1.8-4.6 3-1.4C1.4-4-2.8-3.6-3.6 .1C-5.8-.6-8-.1-8 3Z', glint),
};

export const cats: Topic = {
  id: 'cats',
  seed: 'cats',
  colors: COLORS,
  coat: { onLight: BLUE_GREY, onDark: 'main', closeup: BLUE_GREY },
  standing: {
    outline: [[-17.5, -76.5, 17.5, -39], [-23, -51, 23, -44], [-25.5, -39, 25.5, 0]],
    draw: sittingCat,
  },
  closeup: {
    outline: [[-49, -59, -19, -30], [19, -59, 49, -30], [-50, -40, 50, 0], [-62, -10, 62, 2]],
    largest: 1.15,
    draw: largeFace,
    drawFront: largePaws,
  },
  scenery: { far: 'roofs', near: 'hills', specks: 'stars', farHeight: 0.5, objects: [tallHouse, longHouse, cottage], inTheAir: cloud },
  headingIcon: pawPrint,
  bottomBorder: yarn,
};
