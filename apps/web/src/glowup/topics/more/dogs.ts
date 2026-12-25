/** More dogs: a dachshund on its walk through town, and a husky in the mountains with a stick in its mouth. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eye, eyes } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { LookColors } from '@postr/shared';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject, Subject } from '../../drawing/types';
import { bowl, crownColors } from '../dogs';
import { dogsSubjects } from './dogsSubjects';

/** What lies on a shape and ends at its outline: a pale muzzle, the dots of a cloth. */
const cutBy = (outline: string, inner: string) => `<g data-flat="1" style="clip-path:path('${outline}') view-box">${inner}</g>`;

// ── The dachshund ──

/** Chest, back, rump and the two near legs in one line, so light and shade run along them without a seam. */
const LONG_BODY =
  'M-28-37C-30.4-30-32.4-25-31.8-19.8C-31.4-16.6-28-13.4-25.4-10.4C-24-8.6-23.4-6.8-23.4-4.8C-27-4.6-29-2.4-28.8 0H-16.2' +
  'C-15.6-4.4-14.2-7.8-11-9.4C-2-9.9 8-10 16-9.8C20.6-9.4 23.4-7.8 23.8-4.8C20.4-4.6 18.4-2.4 18.8 0H31.2C32.4-5 36.4-10 36.4-18.4' +
  'C36.6-27.4 30-32 22-31.6C10-31 4-30-3-31C-9-32-11.6-36-11.6-42Z';
const PROFILE =
  'M-11.6-46C-11.4-53.6-17.4-58-24.6-58C-30-58-33.6-55.4-36-52C-40.4-50.4-46.4-49.2-50.4-47.2C-53.2-45.6-53.4-41.6-50.6-40' +
  'C-44-36.4-35-35.4-27.4-35.4C-18-35.4-11.8-39.4-11.6-46Z';
const PALE_JAW = 'M-56-43.6C-48-46-40-45-35-41.4C-31.6-39-29-36.6-27.4-34H-56Z';
const LONG_EAR =
  'M-22.4-53.4C-17.4-57.4-10.8-53-8.6-46C-6.2-39-5.8-31.8-9.6-28.8C-13.8-25.6-20.6-29.4-22.4-36C-23.6-41-25-50.8-22.4-53.4Z';
const RAISED_TAIL = 'M27.6-30.6C36.4-31 40-38 39.8-47C39.8-50.2 43.8-50.4 44.2-47.2C45.2-36.4 42-24 32.6-20.6Z';
const NECKERCHIEF =
  'M-31.4-31.6C-24-27-14-26.4-5.2-31.2L-4-27.2C-6.4-25-9.6-23.6-12.4-22.8L-18.4-11.8Q-19.6-10.2-20.6-11.9L-26-23.6C-28.6-24.6-31-26-32.6-27.4Z';

const FAR_LEGS =
  'M-28.6-17L-30.8-4.6C-34.4-4.4-36.2-2.2-36 0H-24L-20-15ZM10.6-13L13.4-4.8C10-4.6 8.4-2.2 8.8 0H20L23-13Z';

const tanOf = (body: string) => mix(body, '#FFD39A', 0.55);

/** The head from the side, without its ear. */
const profileHead = ({ body, colors }: DrawContext) => `${filled(PROFILE, body)}${cutBy(PROFILE, filled(PALE_JAW, tanOf(body)))}
  <g data-flat="1">${filled('M-52.2-46.2C-49-49.4-44.6-48.2-45-45.2C-45.4-42.4-49-41.6-52-42.4C-53.6-43-53.4-45.2-52.2-46.2Z', colors.dark)}
  ${stroked('M-48.4-41.2C-44-39-38.6-39.4-35.2-42.6', colors.dark, 1.3)}</g>
  ${eye(-30.6, -48.6, 8.4, { pupil: colors.dark })}`;

function neckerchief({ colors }: DrawContext): string {
  const dots = [[-28.6, -27.6], [-21, -24.6], [-12.8, -25.6], [-19.4, -17.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3"/>`).join('');
  return `${filled(NECKERCHIEF, colors.chart)}<g data-flat="1" fill="${WHITE}">${dots}</g>`;
}

const longEar = ({ body, colors }: DrawContext) => filled(LONG_EAR, mix(body, colors.dark, 0.24));

function dachshund(context: DrawContext): string {
  const { body, colors } = context;
  return `<g data-flat="1">${filled(FAR_LEGS, mix(body, colors.dark, 0.32))}</g>${filled(RAISED_TAIL, body)}${filled(LONG_BODY, body)}
  ${cutBy(LONG_BODY, filled('M-30-4.8H-14V1H-30ZM17-4.8H33V1H17Z', tanOf(body)))}
  ${neckerchief(context)}${profileHead(context)}${longEar(context)}`;
}

/** Close-up: head and chest, almost twice as large. The tip of its neckerchief hangs over the line. */
const LARGE = 'transform="translate(43 24) scale(1.85)"';
const LARGE_CHEST = 'M-28-37C-30.4-30-32.8-24-32.4-18C-32.2-15-31.8-13-31.2-10H9.4C7.4-20 1.6-26.6-5-30.6C-9.4-33.4-11.6-38-11.6-44Z';

const dachshundBust = (context: DrawContext) => `<g ${LARGE}>${filled(LARGE_CHEST, context.body)}${profileHead(context)}</g>`;
const clothAndEar = (context: DrawContext) => `<g ${LARGE}>${neckerchief(context)}${longEar(context)}</g>`;

const dachshundSubject: Subject = {
  name: 'Dachshund',
  coat: { onLight: '#8E4A2A', onDark: '#CC8046', closeup: '#9A5230' },
  standing: { outline: [[-43, -58, -10, -50], [-54, -50, 45, -35], [-33, -35, 44, -23], [-32, -23, 37, -5], [-37, -5, 33, 0]], draw: dachshund, largest: 1.2 },
  closeup: { outline: [[-26, -84, 22, -71], [-56, -71, 31, -41], [-18, -41, 48, -20], [-17, -20, 59, 0]], draw: dachshundBust, drawFront: clothAndEar },
};

// ── The husky ──

const ICE = '#A5DBF5';
const BARK = '#8A5636';
const CUT_WOOD = '#EBC894';

const HUSKY_FUR =
  'M-16.4-9.6C-16.8-14.6-16.4-20-15-24.4C-14.6-26-13-26.2-12-24.8C-9.4-21.6-6.8-18.2-5-14.6C-1.8-15.6 1.8-15.6 5-14.6' +
  'C6.8-18.2 9.4-21.6 12-24.8C13-26.2 14.6-26 15-24.4C16.4-20 16.8-14.6 16.4-9.6C18.6-6 20.2-2 23 4C21.4 3.8 20.6 4 20 4.6' +
  'C20.4 8 21.2 10.8 22.8 14C20.4 13.6 18.4 14 16.6 15L10 19H-10L-16.6 15C-18.4 14-20.4 13.6-22.8 14' +
  'C-21.2 10.8-20.4 8-20 4.6C-20.6 4-21.4 3.8-23 4C-20.2-2-18.6-6-16.4-9.6Z';
const HUSKY_FACE =
  'M0-1C1.6-5.6 4-10.2 8.6-10.4C13.8-10.6 16-5.4 15.4-.4C15 3.4 17.8 7.4 17.2 13C16.8 17 15.6 19.4 13.6 21.6C9 23 4.6 23.4 0 23.4' +
  'C-4.6 23.4-9 23-13.6 21.6C-15.6 19.4-16.8 17-17.2 13C-17.8 7.4-15 3.4-15.4-.4C-16-5.4-13.8-10.6-8.6-10.4C-4-10.2-1.6-5.6 0-1Z';
const INNER_EARS =
  'M-13.8-13.6C-13.9-16.6-13.7-19.2-13.2-21.6C-11.2-19-9.4-16.4-8-13.8C-10-14.2-12-14.2-13.8-13.6ZM13.8-13.6C13.9-16.6 13.7-19.2 13.2-21.6' +
  'C11.2-19 9.4-16.4 8-13.8C10-14.2 12-14.2 13.8-13.6Z';
const LIPS =
  'M0 7.4C-2-.4-9.4 6.6-9.2 12C-9 15.4-5.4 17-2.8 16.2C-1 15.6-.3 14.6 0 13.6C.3 14.6 1 15.6 2.8 16.2C5.4 17 9 15.4 9.2 12C9.4 6.6 2-.4 0 7.4Z';

const huskyHead = ({ body, colors }: DrawContext) =>
  `${filled(HUSKY_FUR, body)}<g data-flat="1">${filled(HUSKY_FACE, WHITE)}${filled(INNER_EARS, mix(body, WHITE, 0.62))}</g>
  ${eyes(0, -1.6, 9, 16.4, { pupil: colors.dark, white: ICE })}`;

/** The stick, the lips that hold it and the nose. */
function stickInMouth({ colors }: DrawContext): string {
  const stick = `${stroked('M20.4 10L23.4 5.4', BARK, 3)}${filled('M-28 11.6L27 8.2Q29.2 8.2 29.2 10.4Q29.2 12.4 27 12.6L-28 16Z', BARK)}`;
  return `${stick}<g data-flat="1"><ellipse cx="-28" cy="13.8" rx="1.6" ry="2.25" fill="${CUT_WOOD}"/>
  ${filled(LIPS, WHITE)}${stroked('M0 8V13.6M-8.4 14.4C-6.6 17.4-1.4 17.4 0 13.6C1.4 17.4 6.6 17.4 8.4 14.4', colors.dark, 1.1)}
  ${filled('M-4 4.6C-4 2.6-2 2.2 0 2.2S4 2.6 4 4.6C4 7 1.6 8.8 0 8.8S-4 7-4 4.6Z', colors.dark)}</g>`;
}

const LYING_BODY = 'M-20-30C-12-44 6-44 18-38C32-32 42-22 41-8C40.8-3 39-1 36 0H-22C-30-8-28-20-20-30Z';
const PLUME = 'M30-16C40-18 45.6-27 43.6-37C42-46 33-50.6 25.4-47C28.8-45.8 30.4-44 30.4-41.6C26.6-42.4 23.6-41 21.8-38C27-37.2 29-33 28.6-28C28.2-24 27-20 30-16Z';
const RUFF = 'M-34-26C-34.6-14-30-8-26 0H-4C2-8 6-16 6-26Z';

function lyingHusky(context: DrawContext): string {
  const { body, colors } = context;
  const shadeOf = (color: string) => shadingFor(colors)(color)[1] ?? color;
  const paw = (x: number) => `<g transform="translate(${x} 0)">${filled('M-8.4 0C-9.4-5.4-6-8.4 0-8.4S9.4-5.4 8.4 0Z', WHITE)}<g data-flat="1">${stroked('M-2.8-.8V-3.6M2.8-.8V-3.6', mix(mix(body, colors.dark, 0.35), WHITE, 0.4), 1.1)}</g></g>`;
  return `${filled(PLUME, body)}${filled(LYING_BODY, body)}<g data-flat="1">${stroked('M21-6C17-20 26-28.6 34.6-24.4', shadeOf(body), 1.6)}</g>${filled(RUFF, WHITE)}
  ${cutBy(RUFF, filled('M-36-24C-26-10-2-10 9-24V-30H-36Z', shadeOf(WHITE)))}
  ${paw(30)}${paw(-23.6)}${paw(-7.4)}
  <g transform="translate(-14 -38)">${huskyHead(context)}${stickInMouth(context)}</g>`;
}

const LARGE_HEAD = 'transform="translate(0 -25.8) rotate(3.5) scale(1.95)"';
const largeHusky = (context: DrawContext) => `<g ${LARGE_HEAD}>${huskyHead(context)}</g>`;
const largeStick = (context: DrawContext) => `<g ${LARGE_HEAD}>${stickInMouth(context)}</g>`;

const husky: Subject = {
  name: 'Husky',
  coat: { onLight: '#5F7186', onDark: '#A9B9C8', closeup: '#66798E' },
  standing: { outline: [[-31, -64, 3, -49], [-33, -49, 41, -44], [-37, -44, 44, -27], [-44, -27, 43, -21], [-34, -21, 41, 0]], draw: lyingHusky },
  closeup: { outline: [[-31, -78, 34, -47], [-40, -47, 38, -32], [-46, -32, 48, -8], [-60, -8, 56, 0]], draw: largeHusky, drawFront: largeStick },
};

// ── A street in town ──

const streetLamp: SceneryObject = {
  width: 14,
  height: 33,
  draw: ({ rim, near, lit, deep }) => `${filled('M-4.8 0C-4.8-1.8-3.2-2.6-2-3.2L-1.2-6.4V-21.4H1.2V-6.4L2-3.2C3.2-2.6 4.8-1.8 4.8 0Z', near)}${stroked('M-3.8-18.4H3.8', near, 1.5)}
  ${filled('M-3.1-21.2L-4.8-28H4.8L3.1-21.2Z', lit)}${stroked('M-3.1-21.4L-4.4-27M3.1-21.4L4.4-27M0-21.4V-27M-3.6-21.2H3.6', near, 1.1)}
  ${filled('M-6.2-27.6C-3.6-28.8-2-30.2-1.3-31.8H1.3C2-30.2 3.6-28.8 6.2-27.6Z', rim)}<circle cy="-32" r="1.2" fill="${rim}"/>${filled('M.2-20.6H1.2V-6.4L2-3.2C3.2-2.6 4.8-1.8 4.8 0H.2Z', deep)}`,
};

const parkBench: SceneryObject = {
  width: 29,
  height: 18,
  draw: ({ rim, near, lit, deep }) => `${stroked('M-9.6-16.6V-1M9.6-16.6V-1', deep, 2)}${stroked('M-9.6-6.4L-12-1M9.6-6.4L12-1', near, 2)}
  <rect x="-13.6" y="-17.6" width="27.2" height="3.4" rx="1.4" fill="${rim}"/><rect x="-13.6" y="-13" width="27.2" height="3.4" rx="1.4" fill="${rim}"/><rect x="-14.2" y="-8.2" width="28.4" height="3" rx="1.4" fill="${lit}"/>`,
};

const hydrant: SceneryObject = {
  width: 15,
  height: 16,
  draw: ({ lit, deep, warm }) => `<rect x="-6.8" y="-9.2" width="13.6" height="4.2" rx="1.2" fill="${warm}"/>${filled('M-4.2-1.8V-11.4C-4.2-13.4-2.8-14.4-1.2-14.6V-16H1.2V-14.6C2.8-14.4 4.2-13.4 4.2-11.4V-1.8Z', warm)}
  ${filled('M2.6-11V-1.8H4.2V-11Z', deep)}<rect x="-5.2" y="-12" width="10.4" height="2" rx="1" fill="${lit}"/><rect x="-5.8" y="-2.2" width="11.6" height="2.2" rx=".9" fill="${lit}"/><circle cx="-.6" cy="-6.9" r="2" fill="${lit}"/>`,
};

const balloon: SceneryObject = {
  width: 15,
  height: 21,
  draw: ({ lit, deep, warm }) => `${filled('M0-10.4C6-10.4 8-6 7.2-2C6.4 1.8 3.4 3.8 2.2 5.8H-2.2C-3.4 3.8-6.4 1.8-7.2-2C-8-6-6-10.4 0-10.4Z', warm)}${filled('M0-10.4C3.6-8.4 3.8-2 1.1 5.8H-1.1C-3.8-2-3.6-8.4 0-10.4Z', lit)}
  ${stroked('M-1.7 5.8L-1.4 8M1.7 5.8L1.4 8', deep, 0.8)}<rect x="-2" y="7.6" width="4" height="2.8" rx=".8" fill="${deep}"/>`,
};

// ── A camp in the mountains ──

/** The three tiers of a fir from the lowest to the top: the whole tier, its lit left edge and its shaded right half. */
const FIR_TIERS = [
  ['M-2-14.4H2C3.4-11 6-7.4 10.2-4C4-2.6-4-2.6-10.2-4C-6-7.4-3.4-11-2-14.4Z', 'M-2-14.4C-3.4-11-6-7.4-10.2-4L-7.4-3.5C-4.4-6.8-1.8-10.4-.6-14.4Z', 'M0-14.4H2C3.4-11 6-7.4 10.2-4C7-3.3 3.6-2.9 0-2.9Z'],
  ['M-1.4-21.4H1.4C2.4-18 4.8-14.8 8.2-11.8C3-10.4-3-10.4-8.2-11.8C-4.8-14.8-2.4-18-1.4-21.4Z', 'M-1.4-21.4C-2.4-18-4.8-14.8-8.2-11.8L-5.8-11.3C-3.4-14.2-1.2-17.6-.2-21.4Z', 'M0-21.4H1.4C2.4-18 4.8-14.8 8.2-11.8C5.6-11.1 2.8-10.75 0-10.75Z'],
  ['M0-32.4C1.4-27 3.4-22.4 6.2-19.4C2-18.2-2-18.2-6.2-19.4C-3.4-22.4-1.4-27 0-32.4Z', 'M0-32.4C-1.4-27-3.4-22.4-6.2-19.4L-4.2-18.95C-2-22.4-.6-27 0-32.4Z', 'M0-32.4C1.4-27 3.4-22.4 6.2-19.4C4.2-18.8 2.1-18.5 0-18.5Z'],
];

const fir: SceneryObject = {
  width: 21,
  height: 33,
  draw: (tones) => {
    const { crown, light, shade } = crownColors(tones);
    const tiers = FIR_TIERS.map(([whole = '', lit = '', shaded = '']) => filled(whole, crown) + filled(lit, light) + filled(shaded, shade)).join('');
    return `${filled('M-1.7-4H1.7V0H-1.7Z', tones.deep)}${tiers}`;
  },
};

const tent: SceneryObject = {
  width: 28,
  height: 20,
  draw: ({ rim, near, lit, deep, warm }) => `${filled('M-3-17.6L6.4-15.2L13.4 0H7Z', near)}${filled('M-13 0L-3-17.6L7 0Z', rim)}${filled('M-3-12.4L-8.4 0H2.4Z', deep)}
  ${filled('M-3-12.4L2.4 0H-.6C-1.8-3.6-2.6-8-3-12.4Z', lit)}${stroked('M-13 0L-1.7-19.8M-4.3-19.8L7 0', warm, 1.4)}`,
};

const campfire: SceneryObject = {
  width: 17,
  height: 15,
  draw: ({ rim, lit, deep, warm }) => `${filled('M.4-14.6C1-11.2 5-9.4 5-5.6C5-3 2.8-1.8 0-1.8S-5-3-5-5.8C-5-7.8-3.9-9-3.1-10.4C-2.6-9.2-2-8.7-1.2-8.5C-1.5-10.8-.8-13 .4-14.6Z', warm)}
  ${filled('M.3-8.8C.7-7 2.5-6.2 2.5-4.4C2.5-2.8 1.4-2.2 0-2.2S-2.5-2.9-2.5-4.3C-2.5-6-.4-6.8 .3-8.8Z', lit)}${stroked('M-6.6-3.6L6.8-1.3', deep, 2.5)}${stroked('M6.6-3.6L-6.8-1.3', rim, 2.5)}`,
};

/** Two birds that glide past. */
const birds: SceneryObject = {
  width: 18,
  height: 11,
  draw: ({ rim, lit }) => {
    const bird = 'M-7-1.8C-4.6-3.8-1.8-3 0-.8C1.8-3 4.6-3.8 7-1.8C4.4-1.8 2.6-.6 1.2 1.4C.6 2.2-.6 2.2-1.2 1.4C-2.6-.6-4.4-1.8-7-1.8Z';
    return `<path transform="translate(-1.8 -1.6)" d="${bird}" fill="${lit}"/><path transform="translate(5 3.8) scale(.52)" d="${bird}" fill="${rim}"/>`;
  },
};

// ── Heading icons ──

/** A dog's face between two hanging ears. */
const dogHeadIcon = (color: string, hole: string) =>
  `${filled('M0-5.6C2.2-5.6 3.6-5.3 4.6-4.6C6.8-4 7.1-1 6.9 1.4C6.7 3.7 4.9 3.9 4.7 2C4.6 .4 4.6-.8 4.1-2.2C3.4-.8 3.4 .8 3.6 1.9C4.1 4.5 2.4 6 0 6S-4.1 4.5-3.6 1.9C-3.4 .8-3.4-.8-4.1-2.2C-4.6-.8-4.6 .4-4.7 2C-4.9 3.9-6.7 3.7-6.9 1.4C-7.1-1-6.8-4-4.6-4.6C-3.6-5.3-2.2-5.6 0-5.6Z', color)}
  <g fill="${hole}"><circle cx="-1.6" cy="-1.3" r=".8"/><circle cx="1.6" cy="-1.3" r=".8"/><path d="M-1.4 1.5C-1.4 .7-.7 .5 0 .5S1.4 .7 1.4 1.5C1.4 2.4 .6 3 0 3S-1.4 2.4-1.4 1.5Z"/></g>`;

/** A dog's print is longer than a cat's, and its claws show. */
const dogPrintIcon = (color: string) => {
  const toe = 'M0-3.4C.5-2.8 .6-2.3 .8-1.9C1.4-1.4 1.5-.6 1.5 .1C1.5 1.3 .9 2.1 0 2.1S-1.5 1.3-1.5 .1C-1.5-.6-1.4-1.4-.8-1.9C-.6-2.3-.5-2.8 0-3.4Z';
  const toes = [[-1.9, -3.2, -6], [1.9, -3.2, 6], [-4.4, -.2, -24], [4.4, -.2, 24]].map(([x, y, turned]) => `<path transform="translate(${x} ${y}) rotate(${turned})" d="${toe}"/>`).join('');
  return `<g fill="${color}">${toes}<path d="M0-.2C1.4-.2 2 .9 2.8 1.9C3.8 3 4.2 4 3.7 5C3.1 6.2 1.9 6 1 5.6C.3 5.3-.3 5.3-1 5.6C-1.9 6-3.1 6.2-3.7 5C-4.2 4-3.8 3-2.8 1.9C-2 .9-1.4-.2 0-.2Z"/></g>`;
};

// ── Bottom borders ──

/** The dachshund again, 60 units high, in few colors. */
const smallDachshund = ({ dark, bright }: LookColors) => `<g data-flat="1">${filled(FAR_LEGS, dark)}${filled(RAISED_TAIL, dark)}${filled(LONG_BODY, dark)}${filled(NECKERCHIEF, bright)}
  ${filled(PROFILE, dark)}${filled(LONG_EAR, mix(dark, WHITE, 0.3))}<circle cx="-31.4" cy="-48.6" r="2.6" fill="${WHITE}"/></g>`;

/** A leash along the bottom, from the loop for the hand to the dog that brings it: time for a walk. */
function broughtLeash({ colors, zone }: BorderContext): string {
  const { left, right, bottom, thin, tall } = zone;
  const width = 1.6;
  const line = round2(bottom - width / 2);
  const rise = round2(Math.min(6, thin) - width);
  const size = tall / 60;
  const dogX = right - 45 * size;
  const end = tall ? dogX - 66 * size : right;
  const count = Math.max(1, Math.round((end - left) / 66));
  const curl = `c7.4 0 9.6 ${-rise} 4 ${-rise}s-3.4 ${rise} 4 ${rise}`;
  const curls = Array.from({ length: count }, (_, i) => `H${round2(left + ((end - left) * (i + 0.72)) / count - 4)}${curl}`).join('');
  const top = round2(line - rise);
  const hand = `M${left + 15} ${line}C${left + 11} ${top} ${left + 8} ${top} ${left + 4.4} ${top}C${round2(left - 0.4)} ${top} ${round2(left - 0.4)} ${line} ${left + 4.4} ${line}`;
  if (!tall) return stroked(`${hand}${curls}H${right - width / 2}`, colors.main, width);
  const [mouthX, mouthY] = [dogX - 43 * size, bottom - 40.6 * size];
  const toMouth = `H${round2(end)}C${round2(end + 14 * size)} ${line} ${round2(mouthX - 1 * size)} ${round2(mouthY + 26 * size)} ${round2(mouthX)} ${round2(mouthY)}`;
  return `<g transform="translate(${round2(dogX)} ${bottom}) scale(${round2(size)})">${smallDachshund(colors)}</g>${stroked(`${hand}${curls}${toMouth}`, colors.main, width)}`;
}

/** A bone, 12 units long and 6.5 high. */
const LYING_BONE = 'M-2.6-1.3H2.6A1.7 1.7 0 1 1 5 0A1.7 1.7 0 1 1 2.6 1.3H-2.6A1.7 1.7 0 1 1-5 0A1.7 1.7 0 1 1-2.6-1.3Z';

/** A row of bones that ends at a full bowl. */
function boneRow({ colors, zone }: BorderContext): string {
  const { left, right, bottom, thin, tall } = zone;
  const size = Math.min(6, thin) / 6.5;
  const bowlSize = Math.min(1.36, tall / 12);
  const half = 6 * size;
  const end = (tall ? right - 24 * bowlSize : right) - half;
  const count = Math.round((end - left - half) / 26);
  const y = round2(bottom - 3.25 * size);
  const bones = Array.from({ length: count + 1 }, (_, i) =>
    `<path transform="translate(${round2(left + half + ((end - left - half) * i) / count)} ${y}) scale(${round2(size)})" d="${LYING_BONE}"/>`).join('');
  const row = `<g data-flat="1" fill="${colors.main}">${bones}</g>`;
  if (!tall) return row;
  const { main, bright, dark } = colors;
  const shaded = shadingFor(colors)(main)[1] ?? main;
  const tones = { rim: main, far: shaded, near: shaded, deep: dark, warm: bright, lit: main, glint: mix(main, WHITE, 0.6), banner: WHITE, dark };
  return `${row}<g data-flat="1" transform="translate(${round2(right - 9.8 * bowlSize)} ${bottom}) scale(${round2(bowlSize)})">${bowl.draw(tones)}</g>`;
}

export const dogsMore: MoreDrawings = {
  subjects: [dachshundSubject, husky, ...dogsSubjects],
  sceneries: [
    { far: 'roofs', near: 'hills', specks: 'leaves', farHeight: 0.46, nearHeight: 0.2, objects: [streetLamp, parkBench, hydrant], inTheAir: balloon },
    { far: 'peaks', near: 'hills', specks: 'stars', farHeight: 0.62, nearHeight: 0.28, objects: [fir, tent, campfire], inTheAir: birds },
  ],
  headingIcons: [dogHeadIcon, dogPrintIcon],
  bottomBorders: [broughtLeash, boneRow],
};
