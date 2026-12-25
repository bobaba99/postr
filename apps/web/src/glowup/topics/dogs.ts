/** Dogs: a sitting dog with one ear up and one ear flopped, on a red leash that hangs down the sheet's margin. */
import { WHITE, alike, contrast, luminance, mix, shadingFor } from '../drawing/colors';
import { eye, eyes } from '../drawing/face';
import { relight } from '../drawing/light';
import { filled, round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, SceneryTones, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#99D43E', dark: '#2B2117', night: '#1C3E1E', bright: '#E8604C', chart: '#1F5FA8', chart2: '#A33B2E',
};

interface DogColors {
  fur: string;
  /** The chest, the muzzle and the stripe between the eyes. */
  bib: string;
  /** Pupils, nose and mouth. */
  dark: string;
  innerEar: string;
  /** Under the flopped ear. */
  fold: string;
  /** The shaded side of white parts. */
  shade: string;
  collar: string;
  /** The clasp between the leash and its hand loop. */
  clasp: string;
  /** The hole in the round tag. */
  tagHole: string;
  tongue: string;
}

/** Any coat works. Collar and leash are red, and take the main color only on a dog that is red itself. */
function dogColors({ body, colors }: DrawContext): DogColors {
  const redDog = alike(body, colors.bright);
  const collar = redDog ? colors.main : colors.bright;
  const [collarLit, collarShaded] = shadingFor(colors)(collar);
  return {
    fur: body,
    bib: WHITE,
    dark: colors.dark,
    innerEar: redDog ? mix(body, colors.dark, 0.3) : colors.bright,
    fold: mix(body, colors.dark, 0.22),
    shade: mix(WHITE, colors.dark, 0.15),
    collar,
    clasp: collarShaded ?? collarLit ?? collar,
    tagHole: contrast(WHITE, collar) > 2.6 ? WHITE : colors.dark,
    tongue: colors.bright,
  };
}

// ── Light and shade ──

const GLOSS = '#7D6B5D'; // the light on dark fur
const SMALLEST_LIT_AREA = 40; // on the sheet, whatever the scale of the drawing

/** Dark fur and the nose shine gray-brown: the topic's green mixed into them would look like moss. */
function shine({ colors, scale }: DrawContext, markup: string): string {
  const usual = shadingFor(colors);
  const lit = relight(markup, (fill) => (luminance(fill) < 0.07 ? [GLOSS, null] : usual(fill)), {
    smallestArea: SMALLEST_LIT_AREA / (scale * scale),
  });
  return `<g data-flat="1">${lit}</g>`;
}

/** A shape that gets no light or shade of its own: it is small, or it continues the shape beside it. */
const unlit = (path: string, color: string) => `<path data-flat="1" d="${path}" fill="${color}"/>`;

// ── The sitting dog ──

/** The raised ear, the skull and the cheeks in one line, so the light runs along them without a seam. */
const SKULL =
  'M-15.87-19.1C-15.6-21.8-15-23.6-15.1-26.2C-15.3-31.2-16.8-35.2-16-40.4C-15.8-41.8-14.4-42.2-13.3-41.3' +
  'C-8.8-37.6-5.5-33.1-3.7-28.7C1.6-29.1 7.8-28.6 11-27.2C15-24.8 16.4-20.4 15.8-15.6C15-10.4 11.4-7 9.6-4.4' +
  'C7.4-1.2 4.4.6 0 .6C-4.4.6-7.4-1.2-9.6-4.4C-11.4-7-15-10.4-15.8-15.6C-16-16.8-16-18-15.87-19.1Z';
const INNER_EAR = 'M-13.2-24.4C-13.8-28.8-14.3-32.8-14-36.8C-11-33.8-8.2-30.6-6.6-27.2C-9.2-26.8-11.6-25.8-13.2-24.4Z';
const FLOPPED_EAR =
  'M3.4-28.6C5.2-32.8 8.6-36.2 12.6-36.4C17.6-36.6 22-31.8 24.4-24.8C25-23 23.6-21.8 21.8-22.2' +
  'C19-23 16.4-23 14-22.2C10.2-23.4 6.4-25.8 3.4-28.6Z';
const EAR_FOLD = 'M2.6-28C4.4-25.8 7.2-23.8 11.2-22.4L12-23.6L4-28.8Z';
const MUZZLE = 'M2.8-16.6C3.4-12.8 8.8-11.4 9-7C9-2.6 5-.2 0-.2S-9-2.6-9-7C-8.8-11.4-3.4-12.8-2.8-16.6Z';
/** The stripe between the eyes. It overlaps the muzzle, so the two read as one white patch. */
const BLAZE = 'M0-28C1.4-24 1.6-20 2.8-16.6C3.27-13.64 6.66-12.13 8.22-9.53C8.5-8.4 7.56-6.67 6.96-5.19L-2.8-16.6C-1.6-20-1.4-24 0-28Z';
const NOSE = 'M-3.9-13.4C-3.9-15.2-2-15.6 0-15.6S3.9-15.2 3.9-13.4C3.9-11 1.6-9.2 0-9.2S-3.9-11-3.9-13.4Z';
const MOUTH = 'M0-9.4V-6.6M-4.6-5.6C-3.4-4.4-.8-4.4 0-6.6C.8-4.4 3.4-4.4 4.6-5.6';

/** The head, drawn upright around the chin at (0, 0). */
function head(dog: DogColors): string {
  return `<path data-lit=".85" d="${SKULL}" fill="${dog.fur}"/>${unlit(INNER_EAR, dog.innerEar)}
  ${filled(MUZZLE, dog.bib)}${unlit(BLAZE, dog.bib)}
  ${unlit(EAR_FOLD, dog.fold)}${filled(FLOPPED_EAR, dog.fur)}
  ${eyes(0, -16.9, 9.2, 19.4, { pupil: dog.dark })}
  ${filled(NOSE, dog.dark)}
  <path d="${MOUTH}" fill="none" stroke="${dog.dark}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const TAIL = 'M-15.4-1.8C-25.4-.6-32.6-8-31.3-17.7C-31-19.4-29.8-20.3-28.3-20.2C-26.7-20.1-25.7-18.8-25.9-17.2C-26.5-11.2-22.6-7-16-7.8Z';
const TORSO =
  'M-21.4 0C-24.6-8.4-22.4-17.6-16.8-22.6C-12.9-26.1-10.9-31.4-10-37L-7-46H7L10.2-37' +
  'C11.1-31.4 13-26 16.8-22.6C22.4-17.6 24.6-8.4 21.4 0Z';
/** Covers the shade along the lower edge of the torso, where it sits on the line. */
const SEAT = 'M-20.4-3.4L-20.1-1.4L-19.85 0H17.2L18.02-2.7L18.25-3.4Z';
const CHEST = 'M-7.6-33C-9.2-28.4-9-23.4-7.2-18.4L-3.8-21.2L0-14.4L3.8-21.2L7.2-18.4C9-23.4 9.2-28.4 7.6-33Z';
const CHEST_SHADE = 'M7.6-33C9.2-28.4 9-23.4 7.2-18.4L5.8-19.6C7.2-24 7-28.8 5.4-33Z';
const FRONT_LEG = 'M1.2 0C1-3.4 1-6.4 1.3-9C2-11.6 7.2-11.8 8.4-9.4C8.6-8 9-6.8 9.8-5.8C12-4.8 12.8-2.6 12.4 0Z';

/** One front leg with two lines between its toes; `side` is 1 for the right leg and -1 for the left one. */
const frontLeg = (side: 1 | -1, dog: DogColors) =>
  `<g transform="scale(${side} 1)">${filled(FRONT_LEG, dog.bib)}<path d="M5-.5V-2.8M8.8-.5V-2.8" stroke="${dog.fur}" stroke-width=".9" stroke-linecap="round"/></g>`;

const COLLAR =
  'M-10-38C-5.4-34.2 5.4-34.2 10-38Q10.7-38 10.8-37.2L11-33.9Q11-33.2 10.5-32.9' +
  'C5.4-29.4-5.4-29.4-10.5-32.9Q-11-33.2-11-33.9L-10.8-37.2Q-10.7-38-10-38Z';

const collarWithTag = (dog: DogColors) =>
  `${filled(COLLAR, dog.collar)}<circle cx="-1" cy="-27.6" r="3.7" fill="${dog.collar}"/><circle cx="-1" cy="-28.8" r=".95" fill="${dog.tagHole}"/>`;

// ── The leash ──

/** From the collar to the paw; `rest` continues the path from there. The loop for the hand is thinner. */
const leashLines = (rest: string, handLoop: string, color: string) =>
  `<g data-flat="1" fill="none" stroke="${color}" stroke-linecap="round"><path d="M8.4-34.8C14.6-30 11.6-15.4 17.4-8.6${rest}" stroke-width="2.3"/><path d="${handLoop}" stroke-width="1.4"/></g>`;

/** The leash falls over the line and hangs down the margin at `x`, with the hand loop at its end. */
function hangingLeash(x: number, hang: number, dog: DogColors): string {
  const lowest = Math.min(39.8, hang);
  const loopSize = Math.min(1, lowest / 24); // a short margin gets a smaller loop
  const clasp = round2(lowest - 13.8 * loopSize);
  const across = (distance: number) => round2(x + distance);
  const down = (distance: number) => round2(clasp + distance * loopSize);
  const leftSide = `C${across(-1)} ${down(2.6)} ${across(-1.45)} ${down(4.8)} ${across(-1.45)} ${down(7.4)}V${down(11.6)}`;
  const rightSide = `V${down(7.4)}C${across(1.45)} ${down(4.8)} ${across(1)} ${down(2.6)} ${x} ${clasp}`;
  const handLoop = `M${x} ${clasp}${leftSide}A1.45 1.45 0 0 0 ${across(1.45)} ${down(11.6)}${rightSide}`;
  return `${leashLines(`C21-4.6 ${x}-6.4 ${x} 1V${clasp}`, handLoop, dog.collar)}<rect data-flat="1" x="${across(-1.8)}" y="${round2(clasp - 2)}" width="3.6" height="4" rx="1" fill="${dog.clasp}"/>`;
}

const FARTHEST_MARGIN = 42; // beside a logo the margin is farther away than the leash can reach

function leash({ reach, hang }: DrawContext, dog: DogColors): string {
  const x = round2(reach);
  if (x <= FARTHEST_MARGIN) return hangingLeash(x, hang, dog);
  const loopBesidePaw = 'M21.2-3.6C21.4-6.6 26.6-7.4 27-3.9C27.2-1.2 22.6-.6 21.2-3.6';
  return leashLines('C19.4-6 20.4-4.6 21.2-3.6', loopBesidePaw, dog.collar);
}

function sittingDog(context: DrawContext): string {
  const dog = dogColors(context);
  const markup = `<g>${filled(TAIL, dog.fur)}
  ${filled(TORSO, dog.fur)}${unlit(SEAT, dog.fur)}
  <g data-flat="1">${filled(CHEST, dog.bib)}${filled(CHEST_SHADE, dog.shade)}</g>
  ${frontLeg(-1, dog)}${frontLeg(1, dog)}
  ${leash(context, dog)}
  ${collarWithTag(dog)}
  <g transform="translate(-1 -37) rotate(18) scale(.92)">${head(dog)}</g></g>`;
  return shine(context, markup);
}

// ── Close-up: the face over the line, both paws on it, the tip of the tongue out ──

/** The face is drawn leaning right and then mirrored, so the raised ear stands beside the title. */
const FACE_PLACE = 'scale(-1 1) translate(-3 -3.4) rotate(13)';

const LARGE_SKULL =
  'M-36.42-17.04C-35.2-23.1-34.6-26.4-34.8-31.4C-35.1-38.6-37.8-43.6-35.8-50.4C-35-53-32.4-53.8-30.2-52' +
  'C-22.7-47.1-16.5-42.1-11.9-36.8C-.1-38.1 14.9-37.3 23-34.4C33.6-30 38-19 37-6C36 4 34 14 30 24H-30' +
  'C-34 14-36 4-37-6C-37.3-9.9-37.1-13.6-36.42-17.04Z';
const LARGE_INNER_EAR = 'M-30.6-29.4C-31.6-34.6-32.5-40-31.8-45C-27.4-41.8-23.7-38.6-20.7-35.1C-24.6-34.4-28-32.4-30.6-29.4Z';
const LARGE_BLAZE = 'M0-36.4C3.4-30 3.6-25.4 6.6-21.4L4-18H-4L-6.6-21.4C-3.6-25.4-3.4-30 0-36.4Z';
const LARGE_MUZZLE = 'M6.6-21.4C8.2-15.6 21.4-11.4 23.6-1C24.6 8 20 20 0 20S-24.6 8-23.6-1C-21.4-11.4-8.2-15.6-6.6-21.4Z';
const LARGE_FLOPPED_EAR =
  'M12.4-37.6C16-44 21.8-47.4 28.4-47C39.4-46.2 47.6-38.4 52.2-28.4C53.8-24.8 51-22 47.4-22.8' +
  'C43.4-23.8 39.8-25.8 36-27.2C27.6-30 19.6-32.4 12.4-37.6Z';
/** The lower edge of the flopped ear: a white line there sets the ear off from the face. */
const LARGE_EAR_EDGE = 'M41-25.2C39.4-25.8 37.8-26.6 36-27.2C27.6-30 19.6-32.4 12.4-37.6';
const LARGE_NOSE = 'M-9.6-16.4C-9.6-20.4-4.8-21.4 0-21.4S9.6-20.4 9.6-16.4C9.6-11 4-7.4 0-7.4S-9.6-11-9.6-16.4Z';

/** The face is mirrored, so each eye is mirrored back to look at the title. */
const largeEye = (x: number, dog: DogColors) =>
  `<g transform="translate(${x} -18.4) scale(-1 1)">${eye(0, 0, 16.2, { pupil: dog.dark, shade: dog.shade })}</g>`;

function largeFace(context: DrawContext): string {
  const dog = dogColors(context);
  const lowerEdge = round2(-0.7 / context.scale); // just under the upper side of the line, which has the same thickness at any scale
  const markup = `<g style="clip-path:path('M-99-99H99V${lowerEdge}H-99Z') view-box"><g transform="${FACE_PLACE}">
  ${filled(LARGE_SKULL, dog.fur)}${unlit(LARGE_INNER_EAR, dog.innerEar)}
  ${unlit(LARGE_BLAZE, dog.bib)}${filled(LARGE_MUZZLE, dog.bib)}
  <path data-flat="1" d="${LARGE_EAR_EDGE}" fill="none" stroke="${WHITE}" stroke-width="3.4" stroke-linecap="round"/>${filled(LARGE_FLOPPED_EAR, dog.fur)}
  ${largeEye(-24, dog)}${largeEye(23.8, dog)}
  ${filled(LARGE_NOSE, dog.dark)}</g></g>`;
  return shine(context, markup);
}

const PAW = 'M-9.6-2.1C-10.6-8.8-6.1-11.2 0-11.2S10.6-8.8 9.6-2.1C9.2 3.8 5.6 4.6 0 4.6S-9.2 3.8-9.6-2.1Z';
const LIPS = 'M-11.4-3C-8.4 1-2 .8 0-4C2 .8 8.4 1 11.4-3';
const TONGUE = 'M7.4-7L-3.4-5.4C-4-.6-3.8 5.3 1.8 5.3S8.2-1 7.4-7Z';

/** A paw with a white edge, which sets it off from the line it rests on. */
const paw = (x: number, dog: DogColors) =>
  `<g transform="translate(${x} 0)"><path data-flat="1" d="${PAW}" fill="${WHITE}" stroke="${WHITE}" stroke-width="3.2"/>${filled(PAW, dog.fur)}<path d="M-3.6 4.6V-1.6M3.6 4.6V-1.6" stroke="${WHITE}" stroke-width="1.2" stroke-linecap="round"/></g>`;

/** What lies over the line. The tongue is drawn before the lips, so its upper end stays hidden behind them. */
function tongueLipsAndPaws(context: DrawContext): string {
  const dog = dogColors(context);
  const tongue = `${filled(TONGUE, dog.tongue)}<path d="M1.9-1.2V2" stroke="${dog.dark}" stroke-width=".9" stroke-linecap="round"/>`;
  const lips = `${unlit(`${LIPS}L8-7H-8Z`, dog.bib)}${stroked(`M0-8V-4${LIPS}`, dog.dark, 2.2)}`;
  const markup = `${tongue}
  <g transform="${FACE_PLACE}">${lips}</g>${paw(-42, dog)}${paw(43, dog)}`;
  return shine(context, markup);
}

// ── Heading icon and bottom border ──

/** A bone: a bar with two knobs at each end. */
function bone(color: string): string {
  const knobs = [[-3.95, -1.7], [-3.95, 1.7], [3.95, -1.7], [3.95, 1.7]] as const;
  const circles = knobs.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.95"/>`).join('');
  return `<g transform="rotate(-38)" fill="${color}"><rect x="-4" y="-1.45" width="8" height="2.9"/>${circles}</g>`;
}

const BOUNCE_KEEPS = 0.84; // each bounce is 84% as long as the one before
const LONGEST_BOUNCE = 84;
const BORDER_LINE = 1.4;

/** The length of the first of `count` shrinking bounces that together cover `total`. */
const firstBounce = (total: number, count: number) => (total * (1 - BOUNCE_KEEPS)) / (1 - BOUNCE_KEEPS ** count);

/** At least three bounces, and more on a wide sheet until the first is short enough. */
function bounceCount(total: number): number {
  let count = 3;
  while (count < 12 && firstBounce(total, count) > LONGEST_BOUNCE) count += 1;
  return count;
}

/** One dashed parabola. It starts and ends with a full dash. */
function bounceArc(start: number, length: number, height: number, baseline: number): string {
  const arcLength = length * (1 + (8 / 3) * (height / length) ** 2); // close enough for so flat a parabola
  const dashes = Math.max(2, Math.round((arcLength / 3.1 + 1) / 2));
  const dash = round2(arcLength / (2 * dashes - 1));
  const top = `${round2(start + length / 2)} ${round2(baseline - 2 * height)}`; // a curve's handle lies twice as high as its top
  return `<path d="M${round2(start)} ${round2(baseline)}Q${top} ${round2(start + length)} ${round2(baseline)}" stroke-dasharray="${dash} ${dash}"/>`;
}

const BALL_SEAMS = 'M-7.6-8.8L-6.2-7.8C-1.4-4.4-1.4 4.4-6.2 7.8L-7.6 8.8M7.6-8.8L6.2-7.8C1.4-4.4 1.4 4.4 6.2 7.8L7.6 8.8';

/** The path of a bouncing ball, lower and shorter each time. The ball itself ends it where there is room. */
function bouncingBall({ colors, zone }: BorderContext): string {
  const radius = zone.tall && Math.min(8.4, zone.tall / 2);
  const baseline = zone.bottom - BORDER_LINE / 2;
  const highest = Math.min(6, zone.thin) - BORDER_LINE;
  const ballX = zone.right - radius;
  const count = bounceCount(ballX - zone.left);
  const first = firstBounce(ballX - zone.left, count);

  let start = zone.left;
  let arcs = '';
  for (let i = 0; i < count; i += 1) {
    const length = first * BOUNCE_KEEPS ** i;
    const height = Math.max(1.1, highest * BOUNCE_KEEPS ** (1.3 * i));
    arcs += bounceArc(start, length, height, baseline);
    start += length;
  }

  const path = `<g fill="none" stroke="${colors.main}" stroke-width="${BORDER_LINE}">${arcs}</g>`;
  if (!radius) return path;
  const place = `translate(${round2(ballX)} ${round2(zone.bottom - radius)}) scale(${round2(radius / 10)}) rotate(-24)`;
  return `${path}<g transform="${place}"><circle r="10" fill="${colors.main}"/><path d="${BALL_SEAMS}" fill="none" stroke="${WHITE}" stroke-width="2"/></g>`;
}

// ── The small world behind the title: a park ──

const CROWN =
  'M-8-10.6A5.4 5.4 0 0 1-12-19.2A6 6 0 0 1-7.8-28A6.8 6.8 0 0 1 3.8-30.2A6.4 6.4 0 0 1 11.2-21.6' +
  'A6.2 6.2 0 0 1 7.8-10.7A5.2 5.2 0 0 1-.3-8.7A5 5 0 0 1-8-10.6Z';
const CROWN_SHADE =
  'M9.8-28.06A6.4 6.4 0 0 1 12.3-20.3A6.2 6.2 0 0 1 8.9-9.4A5.2 5.2 0 0 1 .8-7.4A5 5 0 0 1-6.9-9.3' +
  'A7 7 0 0 0 2.2-13.2A7.2 7.2 0 0 0 7.8-20A6.6 6.6 0 0 0 9.8-28.06Z';
const CROWN_GLEAMS = 'M-7.6-13.2A5.2 5.2 0 0 1-1.2-19.6A7.6 7.6 0 0 0-7.6-13.2ZM-5.4-23A4.6 4.6 0 0 1 .4-28A6.4 6.4 0 0 0-5.4-23Z';

/** On a dark banner a crown in the color of the ground would sink into the sky, so there it takes the lit tone. */
export function crownColors({ near, rim, lit, deep }: SceneryTones): { crown: string; light: string; shade: string } {
  const darkGround = luminance(near) < 0.03;
  return darkGround ? { crown: rim, light: lit, shade: near } : { crown: near, light: rim, shade: deep };
}

const tree: SceneryObject = {
  width: 28,
  height: 33,
  draw: (tones) => {
    const { crown, light, shade } = crownColors(tones);
    const trunk = filled('M-4 0C-2.5-2.4-2.3-5-2.3-10H2.3C2.3-5 2.5-2.4 4 0Z', tones.deep);
    return `<g transform="translate(-.7 0)">${trunk}${filled(CROWN, light)}<path transform="translate(1.1 1.3)" d="${CROWN}" fill="${crown}"/>${filled(CROWN_SHADE, shade)}
  ${filled(CROWN_GLEAMS, light)}</g>`;
  },
};

/** A kennel with a red roof, a dark doorway and a bone over it. */
const kennel: SceneryObject = {
  width: 25,
  height: 21,
  draw: ({ rim, far, deep, warm }) => {
    const walls = filled('M-9.4 0V-12L0-19.6L9.4-12V0Z', rim) + filled('M0-19.6L9.4-12V0H5.6V-15Z', far);
    const doorway = filled('M-5 0V-6.4A5 5 0 0 1 5-6.4V0Z', deep);
    const roof = stroked('M-11.2-10.6L0-19.8L11.2-10.6', warm, 2.6);
    return `${walls}${doorway}${roof}<g transform="translate(0 -14) scale(.5) rotate(38)">${bone(deep)}</g>`;
  },
};

/** A full food bowl with a bone on its side. */
export const bowl: SceneryObject = {
  width: 20,
  height: 11.8,
  draw: ({ warm, rim, far, glint, deep }) => {
    const food = filled('M-6.6-7.4C-6.4-9.4-4.6-10.6-3-10.2C-2-11.8 1.6-11.8 2.6-10.4C4.6-10.8 6.4-9.4 6.6-7.4Z', warm);
    const side = filled('M-9.6-1.1L-7.6-7.6H7.6L9.6-1.1Q9.8 0 8.8 0H-8.8Q-9.8 0-9.6-1.1Z', rim);
    const shade = filled('M4.8-7.6H7.6L9.6-1.1Q9.8 0 8.8 0H6.2Z', far);
    const edge = `<path d="M-7.6-7.6H7.6" stroke="${glint}" stroke-width="1.7" stroke-linecap="round"/>`;
    return `${food}${side}${shade}${edge}<g transform="translate(-.8 -3.3) scale(.66) rotate(38)">${bone(deep)}</g>`;
  },
};

const TENNIS_YELLOW = '#E6EE4E';
const TENNIS_SHADE = '#B9CB2A';

/** A tennis ball on its way to the title. */
const flyingBall: SceneryObject = {
  width: 16,
  height: 10,
  draw: ({ rim }) => {
    const speedLines = `<path d="M-3.4-2.8H-6M-3.8 0H-7.4M-3.4 2.8H-5.6" stroke="${rim}" stroke-width="1.1" stroke-linecap="round"/>`;
    const shade = filled('M6.9-2.9A4.7 4.7 0 1 1-.4 3A5.4 5.4 0 0 0 6.9-2.9Z', TENNIS_SHADE);
    const seams = `<path d="M.9-4.1C2.9-2.2 2.9 2.2 .9 4.1M6-3.75C4.6-1.8 4.6 1.8 6 3.75" fill="none" stroke="${WHITE}" stroke-width="1"/>`;
    return `${speedLines}<circle cx="3.2" r="4.7" fill="${TENNIS_YELLOW}"/>${shade}${seams}`;
  },
};

export const dogs: Topic = {
  id: 'dogs',
  seed: 'dogs',
  colors: COLORS,
  coat: { onDark: '#E9B06E' },
  standing: {
    outline: [[-31.6, -22.4, 28, 0], [-17.6, -46, 18, -22], [-10.8, -66, 27.4, -45.6], [-6.6, -78, 3.8, -65.6]],
    draw: sittingDog,
  },
  closeup: {
    outline: [
      [-53.4, -13, 55.4, 0], [-55.4, -36, 38.8, -10], [-49, -42, 32, -36],
      [-40, -46.4, 30, -42], [8.6, -63, 29.5, -46],
    ],
    largest: 1.15,
    draw: largeFace,
    drawFront: tongueLipsAndPaws,
  },
  scenery: {
    far: 'hills', near: 'hills', specks: 'dots', farHeight: 0.52, nearHeight: 0.25,
    objects: [tree, kennel, bowl],
    inTheAir: flyingBall,
  },
  headingIcon: bone,
  bottomBorder: bouncingBall,
};
