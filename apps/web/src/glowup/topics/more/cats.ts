/** More cats: a tabby asleep on a cushion, dreaming of fish, and a Siamese cat in a cardboard box that watches the garden. */
import { WHITE, luminance, mix, turn } from '../../drawing/colors';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject, Subject } from '../../drawing/types';
import { catsSubjects } from './catsSubjects';

const PINK = '#F08A7B';
const CREAM = '#FFF1DC';
const CARAMEL = '#D07A2E';

/** What lies on a shape and ends at its outline: stripes on a coat. */
const cutBy = (outline: string, inner: string) => `<g data-flat="1" style="clip-path:path('${outline}') view-box">${inner}</g>`;

// ── The sleeping cat ──

const SLEEPING_HEAD =
  'M-20 2.6C-20-2.4-18.6-5.6-18.2-9.4C-17.8-13.4-18.2-17-17.4-20.8C-17-22.6-15.4-22.9-14.1-21.7C-11-18.8-8.6-16-6.8-12.8' +
  'C-2.4-13.9 2.4-13.9 6.8-12.8C8.6-16 11-18.8 14.1-21.7C15.4-22.9 17-22.6 17.4-20.8C18.2-17 17.8-13.4 18.2-9.4' +
  'C18.6-5.6 20-2.4 20 2.6C20 10.4 11.4 14.4 0 14.4C-11.4 14.4-20 10.4-20 2.6Z';

/** The stripes of a tabby: caramel on a pale coat, a deeper tone of any other. */
const stripeColor = (body: string) => (luminance(body) > 0.7 ? mix(body, CARAMEL, 0.7) : turn(body, 14, -0.13));

/** Lines on the coat: the dark color, and a pale one where a person made the cat dark. */
const lineOn = (body: string, dark: string) => (luminance(body) < 0.1 ? mix(body, WHITE, 0.72) : dark);

function sleepingHead({ body, colors }: DrawContext): string {
  const stripe = stripeColor(body);
  const brow = 'M-1.5-16H1.5L1.1-8.2Q0-6.6-1.1-8.2ZM-6.4-16H-3.6L-2.9-9.6Q-3.6-8.2-4.7-9.4ZM6.4-16H3.6L2.9-9.6Q3.6-8.2 4.7-9.4Z';
  const cheeks = 'M-22 .4L-15.4 1.7Q-14.4 2.6-15.4 3.3L-22 3.6ZM22 .4L15.4 1.7Q14.4 2.6 15.4 3.3L22 3.6Z';
  return `<path d="${SLEEPING_HEAD}" fill="${body}"/>${cutBy(SLEEPING_HEAD, filled(brow + cheeks, stripe))}
  <g data-flat="1">${filled('M-15.4-10.8C-15.5-13.6-15.4-16-14.9-18.2C-12.9-16.2-11.1-14.2-9.7-12C-11.7-11.8-13.6-11.4-15.4-10.8ZM15.4-10.8C15.5-13.6 15.4-16 14.9-18.2C12.9-16.2 11.1-14.2 9.7-12C11.7-11.8 13.6-11.4 15.4-10.8Z', PINK)}
  ${filled('M0 .6C2 .6 3.2 3.4 5.8 5.2C8.8 7.4 6.8 12.8 0 12.8C-6.8 12.8-8.8 7.4-5.8 5.2C-3.2 3.4-2 .6 0 .6Z', WHITE)}
  ${stroked('M-13.4-1.4Q-9.2 3.4-5.2-.8M5.2-.8Q9.2 3.4 13.4-1.4', lineOn(body, colors.dark), 1.5)}
  ${filled('M-2.2 4C-1.1 3.2 1.1 3.2 2.2 4C2 5.7 .8 6.6 0 6.6C-.8 6.6-2 5.7-2.2 4Z', PINK)}
  ${stroked('M0 6.6V8C-.9 9.4-2.8 9.4-3.6 8.2M0 8C.9 9.4 2.8 9.4 3.6 8.2', colors.dark, 0.9)}
  </g>`;
}

const CURLED_BODY = 'M-20-14C-18-30-8-46.5 12-46.5C32-46.5 44-32 42.4-14Z';
const BACK_STRIPES =
  'M5.4-50C9-44.6 10.4-38 9.8-30.6C7.4-37 3.4-42.4-3-47ZM19-51C21.6-45.6 22.4-39.6 21.4-32.6C19.2-38.6 15.6-43.6 10-48Z' +
  'M31-47C33.4-42.6 34-38 33-32.6C30.6-37.4 27.4-41.4 22.6-45Z';
const THIGH = 'M15-13C10-26 20-35.4 32-30.6';
const CURLED_TAIL = 'M41.6-26C45.4-14 42-7.6 31-6.6C20-5.6 8-7-2-6.4C-8.6-6-10-14-3-14.8C8-16 20-13 29.6-14.8C36-16 39.6-20 41.6-26Z';
const TAIL_RINGS = 'M-12-18H-4.4C-3-13-3-9-4-4H-12ZM1.6-18H5.6C7-13 7-9 6-4H2C3-9 3-13 1.6-18ZM12-18H16C17.4-13 17.4-9 16.4-4H12.4C13.4-9 13.4-13 12-18Z';

/** The curled body with its stripes and the hind leg's thigh. */
function curledBody(body: string): string {
  const stripe = stripeColor(body);
  return `${filled(CURLED_BODY, body)}${cutBy(CURLED_BODY, filled(BACK_STRIPES, stripe))}<g data-flat="1">${stroked(THIGH, mix(body, stripe, 0.6), 1.6)}</g>`;
}

const curledTail = (body: string) => `${filled(CURLED_TAIL, body)}${cutBy(CURLED_TAIL, filled(TAIL_RINGS, stripeColor(body)))}`;

function sleepingCat(context: DrawContext): string {
  const { body, colors, onDark } = context;
  const cushion = onDark ? '#FFE7C4' : colors.chart;
  const piping = onDark ? '#F2B98A' : '#57A3A0';
  const paw = filled('M0-16C-16-17.4-28-18.6-35.4-17C-42.6-15.6-42.6-8.4-36-7.8C-24-6.8-10-7.4 0-7.4Z', WHITE);
  const toes = stroked('M-39.4-11.2L-36-11.4M-38.4-14L-35.2-13.8', mix(body, stripeColor(body), 0.6), 1);
  return `${filled('M-40-15.6C-30-18.4 30-18.4 40-15.6C45.4-14 45.4-2.4 40.6-.5C30 .3-30 .3-40.6-.5C-45.4-2.4-45.4-14-40-15.6Z', cushion)}
  <g data-flat="1">${stroked('M-43.2-6.4C-30-4.4 30-4.4 43.2-6.4', piping, 1.4)}</g>
  ${paw}<g data-flat="1">${toes}</g>${curledBody(body)}${curledTail(body)}
  <g transform="translate(-18 -28.4) rotate(-8)">${sleepingHead(context)}</g>`;
}

/** Close-up: it sleeps on the line itself. */
const LARGE_BODY_PLACE = 'translate(-2.6 13.2) scale(1.48)';

const largeSleepingCat = (context: DrawContext): string =>
  `<g transform="${LARGE_BODY_PLACE}">${curledBody(context.body)}</g><g transform="translate(-22 -23) rotate(-7) scale(1.7)">${sleepingHead(context)}</g>`;

const LARGE_PAW = 'M-9.6-2C-10.4-8.6-6-10.8 0-10.8S10.4-8.6 9.6-2C9.2 4 5.6 5.6 0 5.6S-9.2 4-9.6-2Z';

/** A paw and the tail hang over the line. */
function sleepingPawAndTail({ body }: DrawContext): string {
  const toes = stroked('M-3.4 4.4V-.6M3.4 4.4V-.6', stripeColor(body), 1.4);
  const paw = `<path data-flat="1" d="${LARGE_PAW}" fill="${WHITE}" stroke="${WHITE}" stroke-width="2.6"/>${filled(LARGE_PAW, body)}<g data-flat="1">${toes}</g>`;
  return `<g transform="${LARGE_BODY_PLACE}">${curledTail(body)}</g><g transform="translate(-43 .6)">${paw}</g>`;
}

const sleeping: Subject = {
  name: 'Sleeping cat',
  coat: { onLight: CREAM, onDark: 'main', closeup: 'main' },
  standing: { outline: [[-10, -53, -2, -49], [-39, -49, 34, -39], [-39, -39, 44, -17], [-45, -17, 45, 0]], draw: sleepingCat, largest: 1.24 },
  closeup: { outline: [[-7, -65, 5, -58], [-56, -58, 42, -49], [-56, -49, 54, -36], [-56, -36, 62, 0]], draw: largeSleepingCat, drawFront: sleepingPawAndTail },
};

// ── The cat in the box ──

const KRAFT = '#BD8449';
const FLAP = '#D9A66B';
const INSIDE = '#7C5030';
const TAPE = '#EBD3A6';
const SKY = '#8AD4F5';

const ALERT_HEAD =
  'M-18.4-1C-18.6-5-17.8-8.8-17.6-12C-17.4-17-18.8-22-19-26.6C-19-28.6-17.4-29.2-16-28C-12.2-24.6-8.8-20.4-6.6-15.6' +
  'C-2.2-16.8 2.2-16.8 6.6-15.6C8.8-20.4 12.2-24.6 16-28C17.4-29.2 19-28.6 19-26.6C18.8-22 17.4-17 17.6-12' +
  'C17.8-8.8 18.6-5 18.4-1C17.6 8.4 9.4 15.4 0 15.4C-9.4 15.4-17.6 8.4-18.4-1Z';
const MASK =
  'M0-12.2C7-12.2 13.8-10 15.4-3.8C16.8 1.6 11.6 5 9.6 8.8C7.8 12.6 4.4 15.4 0 15.4C-4.4 15.4-7.8 12.6-9.6 8.8' +
  'C-11.6 5-16.8 1.6-15.4-3.8C-13.8-10-7-12.2 0-12.2Z';
const EAR_POINTS =
  'M-24-32H-4L-6.6-15.6C-10-15.8-14.4-14.4-17.6-10.6L-24-14ZM24-32H4L6.6-15.6C10-15.8 14.4-14.4 17.6-10.6L24-14Z';

/** The dark face, ears, paws and tail of a Siamese cat. */
const pointsOf = ({ body, colors }: DrawContext) => mix(body, colors.dark, 0.78);

function alertHead(context: DrawContext): string {
  const { body, colors } = context;
  const points = pointsOf(context);
  const eye = (x: number) =>
    `<g transform="translate(${x} -2) scale(1.16)"><path d="M-4.8 .5C-3.7-4.9 3.7-4.9 4.8 .5C3.3 4.1-3.3 4.1-4.8 .5Z" fill="${SKY}"/><ellipse cx="-1.1" cy="-.1" rx="1.6" ry="3" fill="${colors.dark}"/><circle cx="-1.7" cy="-1.4" r=".7" fill="${WHITE}"/></g>`;
  return `<path d="${ALERT_HEAD}" fill="${body}"/>${cutBy(ALERT_HEAD, filled(EAR_POINTS + MASK, points))}
  <g data-flat="1">${filled('M-15.4-15C-15.4-18-16-21-16.2-23.8C-13.8-21.6-11.6-18.8-10-16C-12-16-13.8-15.8-15.4-15ZM15.4-15C15.4-18 16-21 16.2-23.8C13.8-21.6 11.6-18.8 10-16C12-16 13.8-15.8 15.4-15Z', PINK)}
  ${eye(-8)}${eye(8)}
  ${filled('M-2.3 5.6C-1.1 4.8 1.1 4.8 2.3 5.6C2.1 7.4 .9 8.3 0 8.3C-.9 8.3-2.1 7.4-2.3 5.6Z', PINK)}
  ${stroked('M0 8.3V9.8C-.9 11.2-2.9 11.2-3.7 10M0 9.8C.9 11.2 2.9 11.2 3.7 10', lineOn(body, body), 1)}</g>`;
}

const boxPaw = (x: number, color: string, toe: string) =>
  `<g transform="translate(${x} -30)">${filled('M-6-1C-6.6-5.4-3.8-7.4 0-7.4S6.6-5.4 6-1C5.8 3.4 3.4 4.8 0 4.8S-5.8 3.4-6-1Z', color)}<g data-flat="1">${stroked('M-2 4V1M2 4V1', toe, 1.1)}</g></g>`;

/** An open cardboard box with a cat in it; `headY` is how high its eyes are. */
function boxWithCat(context: DrawContext, headY: number, pawsAt: readonly [left: number, right: number]): string {
  const { body } = context;
  const points = pointsOf(context);
  return `<g data-flat="1">${filled('M-28.6-30.4L-25.6-38H25.6L28.6-30.4Z', INSIDE)}</g>
  <path transform="translate(0 ${round2((headY + 48.4) * 0.35)})" d="M21-33C21-46 32.6-45 31.8-57C31.4-63 35.6-66.6 39-62.8" fill="none" stroke="${points}" stroke-width="6" stroke-linecap="round"/>
  ${filled('M-28.4-30.6L-25-38L-39-43.4L-43.4-35.6ZM28.4-30.6L25-38L39-43.4L43.4-35.6Z', FLAP)}
  ${filled('M-15-30C-15-38-12-42-8-46H6C10-42 13-38 13-30Z', body)}
  <g transform="translate(-2 ${headY}) scale(.94)">${alertHead(context)}</g>
  ${filled('M-28-31H28L27.2-1.4Q27.2 0 25.8 0H-25.8Q-27.2 0-27.2-1.4Z', KRAFT)}
  <g data-flat="1">${filled('M-4-22H4V-11.4H-4Z', TAPE)}${stroked('M11.6-8V-15.4M8.8-13L11.6-15.8L14.4-13M19.4-8V-15.4M16.6-13L19.4-15.8L22.2-13', INSIDE, 1.5)}</g>
  ${filled('M-28.4-31H28.4L30.6-21.6H-30.6Z', FLAP)}
  ${pawsAt.map((x) => boxPaw(x, points, lineOn(body, body))).join('')}`;
}

const catInBox = (context: DrawContext) => boxWithCat(context, -48.4, [-17, 13]);

/** Close-up: only its eyes look over the edge of the box. */
const hidingCat = (context: DrawContext) => `<g transform="translate(0 8) scale(1.36)">${boxWithCat(context, -38, [-22, 18])}</g>`;

const inTheBox: Subject = {
  name: 'Cat in a box',
  coat: { onLight: CREAM, onDark: CREAM, closeup: CREAM },
  standing: { outline: [[-20, -76, 16, -67], [-20, -67, 42, -43], [-44, -43, 44, -31], [-31, -31, 31, 0]], draw: catInBox },
  closeup: { outline: [[-27, -81, 58, -68], [-26, -68, 48, -51], [-59, -51, 59, -34], [-42, -34, 42, 0]], draw: hidingCat },
};

// ── What a cat dreams of ──

/** A fish that swims to the left, 13 units long. */
const FISH = 'M-6.5 .1C-4.9-3.9-1.2-5.2 1.8-3.3C2.8-2.6 3.5-1.7 4.1-.9L6.6-3.9C5.9-1.3 5.9 1.4 6.6 4L4.1 1C3.5 1.9 2.8 2.8 1.8 3.4C-1.2 5.3-4.9 4.1-6.5 .1Z';

/** A scratching tree: a rope post, a cave with a round door, a ball on a string and a cat in the basket on top. */
const scratchingTree: SceneryObject = {
  width: 25,
  height: 33,
  draw: ({ rim, deep, near, lit, warm }) => `${filled('M-9.8-28.4C-9.8-30-9.4-31-9.6-33L-7.4-31.4H-4.4L-2.2-33C-2.4-31-2-30-2-28.4Z', deep)}${filled('M-8.4-26H-3.6V-2.4H-8.4Z', lit)}
  ${stroked('M-8-21.6L-4-22.6M-8-18L-4-19M-8-14.4L-4-15.4M-8-10.8L-4-11.8M-8-7.2L-4-8.2', near, 1.1)}<rect x="-12" y="-28.6" width="14" height="4.4" rx="2.2" fill="${rim}"/>
  ${stroked('M-.2-24.4V-19.4', rim, 0.9)}<circle cx="-.2" cy="-18.2" r="2" fill="${warm}"/>
  <rect x="-.6" y="-14.6" width="12" height="13" rx="1.4" fill="${near}"/><circle cx="5.4" cy="-7.4" r="3.6" fill="${deep}"/><rect x="-2" y="-16.4" width="14.4" height="2.8" rx="1.4" fill="${rim}"/>
  <rect x="-12" y="-2.6" width="24" height="2.6" rx="1.2" fill="${deep}"/>`,
};

const fishBowl: SceneryObject = {
  width: 22,
  height: 19,
  draw: ({ rim, deep, near, lit, warm, glint }) => `${filled('M-6.4-17.4C-12.4-14-12.6-3.4-6.6 0H6.6C12.6-3.4 12.4-14 6.4-17.4Z', lit)}${filled('M-10.3-12.4H10.3C11.4-8 10.6-2.4 6.6 0H-6.6C-10.6-2.4-11.4-8-10.3-12.4Z', rim)}
  ${filled('M-9-2.6C-5-3.8 5-3.8 9-2.6C8.4-1.6 7.6-.6 6.6 0H-6.6C-7.6-.6-8.4-1.6-9-2.6Z', deep)}${stroked('M6-3.4C4.8-5.4 7.4-7 6.2-9.4', near, 1.4)}
  <path transform="translate(-1.6 -7.2) scale(.72)" d="${FISH}" fill="${warm}"/><circle cx="-7.6" cy="-10" r=".7" fill="${glint}"/>${stroked('M-6.8-18H6.8', near, 1.8)}`,
};

const toyMouse: SceneryObject = {
  width: 21,
  height: 11,
  draw: ({ rim, deep, near, lit, warm }) => `${stroked('M8-1C11.4-1 11.2-5.4 8.6-6.6', rim, 1.3)}<circle cx="2.2" cy="-8.2" r="2.4" fill="${deep}"/>
  ${filled('M-9.6-1.6C-7.8-5-3.6-8.8 1.4-8.8C6.4-8.8 9.2-5 8.8-1.4C8.7-.4 8 0 7 0H-8.2C-9.6 0-10.2-.6-9.6-1.6Z', near)}<circle cx="-1.8" cy="-7.8" r="3" fill="${rim}"/>
  <circle cx="-5.6" cy="-3.8" r=".9" fill="${lit}"/><circle cx="-9.2" cy="-1.3" r="1.2" fill="${warm}"/>`,
};

const dreamFish: SceneryObject = {
  width: 17,
  height: 9,
  draw: ({ rim, lit, deep }) => `<path transform="scale(1.24)" d="${FISH}" fill="${lit}"/><circle cx="-4.6" cy="-1" r=".9" fill="${deep}"/>${stroked('M-1.8-3Q-.2 .2-1.8 3.4', rim, 1.2)}`,
};

// ── The garden the other cat looks at ──

const birdHouse: SceneryObject = {
  width: 16,
  height: 31,
  draw: ({ rim, deep, near, lit, warm }) => `${filled('M-1.5-17H1.5V0H-1.5Z', deep)}${filled('M-5.6-16.4V-25L0-29.8L5.6-25V-16.4Z', near)}${filled('M0-29.8L5.6-25V-16.4H3V-27.2Z', deep)}
  <circle cy="-22.6" r="2.3" fill="${lit}"/>${stroked('M0-18.6V-18.5', warm, 1.8)}${stroked('M-7-23.4L0-29.6L7-23.4M-5.8-16.4H5.8', rim, 2)}`,
};

/** A garden fence with a small bird on it. */
const fence: SceneryObject = {
  width: 28,
  height: 20,
  draw: ({ rim, deep, near, lit, warm }) => {
    const pickets = [-10.2, -3.4, 3.4, 10.2].map((x) => `M${x - 2.4} 0V-10.8L${x}-13.6L${x + 2.4}-10.8V0Z`).join('');
    const bird = `${filled('M-4.4-1.8C-4.2-4.4-1.6-5.6 .4-4.6C1.6-4 2-2.8 3-2.4L6.4-2.6L4.4-.6C3.4 .6 1.6 1.4-.4 1.2C-2.4 1-3.6 0-3.8-1.2L-5.8-1.4Z', warm)}<circle cx="-2" cy="-2.8" r=".6" fill="${deep}"/>`;
    return `${filled('M-13.6-9.6H13.6V-7.4H-13.6ZM-13.6-4.8H13.6V-2.6H-13.6Z', near)}${filled(pickets, rim)}${filled('M-12.6-10.8L-10.2-13.6V0H-12.6ZM-5.8-10.8L-3.4-13.6V0H-5.8ZM1-10.8L3.4-13.6V0H1ZM7.8-10.8L10.2-13.6V0H7.8Z', lit)}<g transform="translate(3.6 -14.6)">${bird}</g>`;
  },
};

const tulips: SceneryObject = {
  width: 17,
  height: 15,
  draw: ({ rim, near, warm }) => {
    const head = (x: number, y: number) => `<path transform="translate(${x} ${y})" d="M-2.5-3.4L-1.2-2.2L0-3.8L1.2-2.2L2.5-3.4C3 .2 1.8 2 0 2S-3 .2-2.5-3.4Z" fill="${warm}"/>`;
    return `${stroked('M0 0V-10M-1 0C-1.4-4-3-5.6-5.4-7M1 0C1.4-3.4 3-5 5.6-6', near, 1.4)}${filled('M-.6 0C-3.6 .2-7.4-1.4-8-4.6C-4.6-4.6-1.4-3-.6 0ZM.6 0C3.4 .2 7.2-.6 8-3.8C4.8-4 1.6-2.8 .6 0Z', rim)}${head(0, -11)}${head(-5.8, -8)}${head(6, -7)}`;
  },
};

const butterfly: SceneryObject = {
  width: 14,
  height: 11,
  draw: ({ lit, warm, deep }) => `<g transform="rotate(-14)">${filled('M0-.4C-1-5-5.4-6.4-6.6-4.6C-7.6-2.8-4.6 .6 0 .4C4.6 .6 7.6-2.8 6.6-4.6C5.4-6.4 1-5 0-.4Z', lit)}${filled('M0 .4C-3 .4-5.4 1.6-4.6 3.8C-3.8 5.6-.8 4.4 0 1.4C.8 4.4 3.8 5.6 4.6 3.8C5.4 1.6 3 .4 0 .4Z', warm)}${stroked('M0-1.6V2.6', deep, 1.3)}</g>`,
};

// ── Heading icons ──

const fishIcon = (color: string, hole: string) =>
  `${filled(FISH, color)}<circle cx="-3.6" cy="-.9" r=".85" fill="${hole}"/>${stroked('M-1.2-2.5Q0 .1-1.2 2.7', hole, 1.2)}`;

const catHeadIcon = (color: string, hole: string) =>
  `${filled('M-5.9 .5C-5.9-.6-5.5-1.4-5.5-2.4V-5.7C-5.5-6.6-4.5-6.9-3.9-6.2L-1.9-4.1C-.7-4.4 .7-4.4 1.9-4.1L3.9-6.2C4.5-6.9 5.5-6.6 5.5-5.7V-2.4C5.5-1.4 5.9-.6 5.9 .5C5.9 3.7 3 5.5 0 5.5S-5.9 3.7-5.9 .5Z', color)}<g fill="${hole}"><ellipse cx="-2.5" cy=".4" rx=".9" ry="1.3"/><ellipse cx="2.5" cy=".4" rx=".9" ry="1.3"/></g>`;

// ── Bottom borders ──

/** A cat seen from behind, 18 units high. */
const BACK_VIEW =
  'M-6.8 0C-8.8-3.6-7.2-7-4.5-8.7C-5.9-9.9-6.3-11.5-6-13.1L-5.7-16.8C-5.6-17.9-4.8-18.2-4.1-17.5L-2-15.6C-.7-15.9 .7-15.9 2-15.6' +
  'L4.1-17.5C4.8-18.2 5.6-17.9 5.7-16.8L6-13.1C6.3-11.5 5.9-9.9 4.5-8.7C7.2-7 8.8-3.6 6.8 0Z';
const FLANK_STRIPES = 'M-9-7.4L-3.4-6.2L-9-5ZM9-7.4L3.4-6.2L9-5ZM-9.4-4.2L-3-2.8L-9.4-1.6ZM9.4-4.2L3-2.8L9.4-1.6ZM-1.1-17H1.1L0-11.6Z';

/** One very long tail along the whole poster; its cat sits at the right end and looks away. */
function longTail({ colors, zone }: BorderContext): string {
  const { left, right, bottom, thin, tall } = zone;
  const width = 2.2;
  const line = round2(bottom - width / 2);
  const rise = Math.min(6, thin) - width; // the tip stands up as high as the strip allows
  const size = tall / 18;
  const catX = round2(right - 8 * size);
  const stripe = stripeColor(colors.main);
  const path = `M${left + 1.4} ${round2(line - rise)}C${left + 1.2} ${round2(line - rise * 0.3)} ${left + 4} ${line} ${left + 9} ${line}`;
  const tail = `${stroked(`${path}H${tall ? catX : right - width / 2}`, colors.main, width)}<path d="${path}h12" fill="none" stroke="${stripe}" stroke-width="${width}" stroke-dasharray="2.4 2.6 2.4 2.6 2.4 2.6 2.4 99"/>`;
  if (!tall) return tail;
  return `${tail}<g transform="translate(${catX} ${bottom}) scale(${round2(size)})">${filled(BACK_VIEW, colors.main)}${cutBy(BACK_VIEW, filled(FLANK_STRIPES, stripe))}</g>`;
}

/** The print of a cat's paw that walks to the right: a cat keeps its claws in. */
const PRINT =
  'M.4 0C.4-1.4-.6-2.5-1.8-2.5C-2.8-2.5-3-1.6-2.8-1C-2.7-.4-2.7 .4-2.8 1C-3 1.6-2.8 2.5-1.8 2.5C-.6 2.5 .4 1.4 .4 0Z' +
  'M-.2-2.7a1.15 .8 0 1 0 2.3 0a1.15 .8 0 1 0-2.3 0ZM1.1-1a1.2 .82 0 1 0 2.4 0a1.2 .82 0 1 0-2.4 0Z' +
  'M1.1 1a1.2 .82 0 1 0 2.4 0a1.2 .82 0 1 0-2.4 0ZM-.2 2.7a1.15 .8 0 1 0 2.3 0a1.15 .8 0 1 0-2.3 0Z';

/** Paw prints along the bottom, and the mouse they were after. */
function pawTrail({ colors, zone }: BorderContext): string {
  const { left, right, bottom, thin, tall } = zone;
  const height = Math.min(6, thin);
  const size = (height - 0.4) / 7;
  const mouseSize = Math.min(1.3, tall / 9.4);
  const start = left + 3 * size;
  const end = tall ? right - 28 * mouseSize : right - 3.6 * size;
  const count = Math.round((end - start) / 24);
  const prints = Array.from({ length: count + 1 }, (_, i) => {
    const place = `translate(${round2(start + ((end - start) * i) / count)} ${round2(bottom - height / 2)})`;
    return `<path transform="${place} rotate(${i % 2 ? 9 : -9}) scale(${round2(size)})" d="${PRINT}"/>`; // left foot, right foot, almost in one line, as cats walk
  }).join('');
  const trail = `<g data-flat="1" fill="${colors.main}">${prints}</g>`;
  if (!tall) return trail;
  const mouse = `${stroked('M-6-1.2C-9.4-.4-9.4-4-13-3', colors.main, 1.3)}${filled('M7.4-1.8C5.8-4.6 2.4-7.4-1.6-7C-5.2-6.6-7-3.6-6.4-1C-6.2-.3-5.6 0-5 0H6.4C7.6 0 8-.8 7.4-1.8Z', colors.main)}
  <g data-flat="1"><circle cx=".6" cy="-6.4" r="2.8" fill="${colors.main}"/><circle cx=".6" cy="-6.4" r="1.6" fill="${stripeColor(colors.main)}"/><circle cx="4.2" cy="-3" r=".85" fill="${colors.dark}"/></g>`;
  return `${trail}<g transform="translate(${round2(right - 7.8 * mouseSize)} ${bottom}) scale(${round2(mouseSize)})">${mouse}</g>`;
}

export const catsMore: MoreDrawings = {
  subjects: [sleeping, inTheBox, ...catsSubjects],
  sceneries: [
    { far: 'clouds', near: 'clouds', specks: 'bubbles', farHeight: 0.56, nearHeight: 0.22, objects: [scratchingTree, fishBowl, toyMouse], inTheAir: dreamFish },
    { far: 'hills', near: 'hills', specks: 'leaves', farHeight: 0.42, nearHeight: 0.26, objects: [birdHouse, fence, tulips], inTheAir: butterfly },
  ],
  headingIcons: [fishIcon, catHeadIcon],
  bottomBorders: [longTail, pawTrail],
};
