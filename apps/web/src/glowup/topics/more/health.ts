/** More drawings for health: a pair of lungs out in the fresh air, and a bottle of pills with its pharmacy. */
import { WHITE, mix, turn } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, Drawing, MoreDrawings, SceneryObject } from '../../drawing/types';
import { SMALL_HEART, gaze } from '../health';
import { healthSubjects } from './healthSubjects';

/** What `region` lets through of a drawing: a lobe painted on a round lung keeps the lung's light and shade. */
const within = (region: string, markup: string): string => `<g style="clip-path:path('${region}') view-box">${markup}</g>`;

// ── Subject: the lungs, seen from the front, so the right lung is on the left ──

const RIGHT_LUNG =
  'M-15-58C-21-58-25.6-51.6-29-43C-32.8-33.4-35.6-20-36-9C-36.2-3.4-33.8 0-30 0C-24.6 0-21-6.4-12.4-8.6C-7-10-5-12.4-4.2-16.4' +
  'C-3.2-21.4-1-24-1-29V-37C-1-41-4.4-43.4-6.6-47C-9-51-9.6-58-15-58Z';
/** The heart takes its room from the left lung: a notch with a small tongue below it. */
const LEFT_LUNG =
  'M15-58C21-58 25.6-51.6 29-43C32.8-33.4 35.6-20 36-9C36.2-3.4 33.8 0 30 0C25.4 0 22.6-5.6 16.4-7.4C12.6-8.6 9-8 8.2-10.2' +
  'C7.4-12.6 11.4-14.2 11.6-18C11.8-22.6 1-23 1-30V-37C1-41 4.4-43.4 6.6-47C9-51 9.6-58 15-58Z';
/** Three lobes on the right, two on the left. */
const MIDDLE_LOBE = 'M-40-25.6C-26-24.6-14-23.6 4-21V4H-13C-15-9-22-20-40-25.6Z';
const LOWER_RIGHT_LOBE = 'M-40-25.6C-24-20-16.6-10-14 4H-44Z';
const LOWER_LEFT_LOBE = 'M40-27.6C25-22 18-11 15.6 4H44Z';

/** Windpipe and main bronchi, open at `top`. The right bronchus is the steeper one. */
function airways(top: number, pipe: string, ring: string): string {
  const rings = [-67.4, -63, -58.6].filter((y) => y > top + 3).map((y) => `M-3.2 ${y}q3.2 1.5 6.4 0`).join('');
  return `<path d="M-3.9 ${top}V-56C-3.9-52-6-49.6-10.6-46.4L-6.6-41.4C-3-44-1-46.2 .6-48.4C2.4-46.6 5-45.2 9.4-44.2L10.8-49.6C6-51 3.9-52.6 3.9-56V${top}Z" fill="${pipe}"/>
  <g data-flat="1"><ellipse cy="${top}" rx="3.9" ry="1.6" fill="${ring}"/>${stroked(rings, ring, 1.4)}</g>`;
}

/** What lies between the lungs: the hollow the heart sits in. */
const HOLLOW = 'M0-54L-9-44L-4-30L-6-17L2-10L7-10.6L10-13L14-18L9-25L3-34L10-45Z';
/** Joins the lungs behind the smile, so that it crosses none of their edges. The seam above runs out in a point; below is an arch for the heart. */
const JOINT = 'M-4.8-41L0-33.6L4.4-41L9-30L10.4-26L11.5-18.9L10.5-20.4L9.4-21.3L8-22.2L6.4-23.1Q4-23.5 1.6-23.2Q-1-22.9-2.4-21.95L-9-22.75V-30Z';

function lungs({ body, line, colors, mirrored }: DrawContext, windpipeTop: number): string {
  const lobe = (lung: string, region: string, color: string) => within(region, filled(lung, color));
  const lower = turn(body, 8, -0.085);
  const anatomy = `<path data-flat="1" d="${HOLLOW}" fill="${turn(body, 14, -0.2)}"/>${airways(windpipeTop, mix(body, WHITE, 0.66), mix(body, WHITE, 0.14))}
  ${filled(RIGHT_LUNG, body)}${lobe(RIGHT_LUNG, MIDDLE_LOBE, mix(body, WHITE, 0.24))}${lobe(RIGHT_LUNG, LOWER_RIGHT_LOBE, lower)}
  ${filled(LEFT_LUNG, body)}${lobe(LEFT_LUNG, LOWER_LEFT_LOBE, lower)}
  <path data-flat="1" d="${JOINT}" fill="${body}"/><path transform="translate(3.6 -13.6) rotate(-14) scale(1.24)" d="${SMALL_HEART}" fill="${colors.bright}"/>`;
  // the sheet mirrors a subject on its left side; the lungs are turned beforehand, so the notch stays on the heart's side
  return `<g${mirrored ? ' transform="scale(-1 1)"' : ''}>${anatomy}</g>${eyes(0, -36.6, 12.8, 19.4, gaze(colors))}${smile(-0.3, -27.6, 7.6, line)}`;
}

const lungsStanding: Drawing = {
  outline: [[-4.2, -73.8, 4.2, -58], [-27, -58.2, 27, -48], [-32, -48, 32, -35], [-36.2, -35, 36.2, 0]],
  draw: (context) => lungs(context, -72),
};
const lungsCloseup: Drawing = {
  outline: [[-6.4, -91.8, 6.4, -78], [-40.4, -78.4, 40.4, -63], [-48, -63, 48, -43], [-54.4, -43, 54.4, 0]],
  draw: (context) => `<g transform="translate(0 9) scale(1.5)">${lungs(context, -65.4)}</g>`,
};

// ── Subject: a bottle of pills ──

const AMBER = '#F0901F';

/** A capsule of two halves around (0, 0). */
const capsule = (place: string, left: string, right: string, length = 22, thickness = 10): string => {
  const r = round2(thickness / 2);
  const bend = round2(r - length / 2);
  const half = `M0 ${-r}H${bend}A${r} ${r} 0 0 0 ${bend} ${r}H0Z`;
  return `<g transform="${place}"><path transform="scale(-1 1)" d="${half}" fill="${right}"/><path d="${half}" fill="${left}"/></g>`;
};

function bottle({ body, colors, banner }: DrawContext): string {
  const label = mix(colors.chart, WHITE, 0.74);
  const cap = banner ? WHITE : mix(colors.chart, WHITE, 0.86);
  const [pale, paler] = [mix(body, WHITE, 0.4), mix(body, WHITE, 0.62)];
  const ridges = [-15, -9, -3, 3, 9, 15].map((x) => `M${x}-67V-59.6`).join('');
  const heap = `${capsule('translate(4.6 -50) rotate(12)', paler, pale, 14, 6.6)}${capsule('translate(-9.4 -45.6) rotate(-38)', pale, paler, 14, 6.6)}${capsule('translate(11 -43.6) rotate(-30)', pale, paler, 13, 6.6)}<circle cx=".6" cy="-43.4" r="4.2" fill="${paler}"/>`;
  return `<path d="M-19-49C-19-53.4-16.4-56-12-56H12C16.4-56 19-53.4 19-49V-5Q19 0 14 0H-14Q-19 0-19-5Z" fill="${body}"/><g data-flat="1">${heap}</g>
  <path d="M-19.2-41.4H19.2V-8H-19.2Z" fill="${label}"/><path data-flat="1" d="M-19.2-41.4H19.2V-37.4H-19.2Z" fill="${colors.bright}"/>
  <rect x="-20.6" y="-71" width="41.2" height="15.6" rx="3.4" fill="${cap}"/><g data-flat="1">${stroked(ridges, mix(cap, colors.dark, 0.15), 1.7)}</g>
  ${eyes(0, -24.6, 12.8, 17.6, gaze(colors))}${smile(-0.3, -14.2, 7.8, colors.dark)}`;
}

const bottleStanding: Drawing = {
  outline: [[-20.6, -71, 20.6, 0], [-33.6, -20, 0, 0]],
  draw: (context) => `${bottle(context)}${capsule('translate(-24.6 -9.8) rotate(-52)', context.colors.bright, WHITE)}`,
};
const bottleCloseup: Drawing = {
  outline: [[-29, -88, 29, 0], [-48.2, -14, 0, 0]],
  draw: (context) => `<g transform="translate(0 11.6) scale(1.4)">${bottle(context)}</g>${capsule('translate(-33.4 -6.8)', context.colors.bright, mix(context.colors.chart, WHITE, 0.86), 29, 13.6)}`,
};

// ── Scenery: out in the fresh air ──

/** A tree that divides as the airways do: two main branches, then three on one side and two on the other, with a round end on each. */
const airwayTree: SceneryObject = {
  width: 26,
  height: 31,
  draw: ({ deep, near, lit, warm }) => `<path d="M-2.8 0Q-1.5-1.6-1.4-5V-14H1.4V-5Q1.5-1.6 2.8 0Z" fill="${deep}"/>
  <path d="M-7-9C-11-9-13-12-13-15C-13-17.6-11.6-19.6-9.6-20.4C-10-25-6.6-27.6-3.4-27.4C-2-30-.4-31 1.4-31C5-31 7.4-28.6 7.6-25.6C10.8-25.2 13-22.4 13-19.2C13-17.6 12.6-16.4 11.8-15.4C12-11.4 9.6-9 6.4-9Z" fill="${near}"/>
  <path d="M11.8-15.4C12-11.4 9.6-9 6.4-9H-7C-8.6-9-9.9-9.5-10.9-10.3C-4-9.6 4-11 7.4-16.4C9-19 9-22.6 7.6-25.6C10.8-25.2 13-22.4 13-19.2C13-17.6 12.6-16.4 11.8-15.4Z" fill="${deep}"/>
  ${stroked('M0-6V-15M0-13.4L-4.8-17.4M0-15L3.8-19.4M-4.8-17.4L-9-16M-4.8-17.4L-6.4-22.4M-4.8-17.4L-1.6-22.6M3.8-19.4L8.4-19.4M3.8-19.4L3-25.6', lit, 1.3)}
  ${stroked('M-9.2-15.9h.01M-6.6-22.8h.01M-1.4-23h.01M8.8-19.4h.01M2.9-26h.01', warm, 3)}`,
};

const bicycle: SceneryObject = {
  width: 27,
  height: 18.4,
  draw: ({ rim, near, lit, warm }) => `<g fill="none" stroke="${near}" stroke-width="1.6"><circle cx="-7.8" cy="-5.8" r="5"/><circle cx="7.8" cy="-5.8" r="5"/></g>
  ${stroked('M-7.8-5.8L-3-12.6H5.2L-.6-5.8ZM-.6-5.8L-3.6-14.4M7.8-5.8L4.6-15.4', warm, 1.7)}${stroked('M-6-15H-1.8M4.6-15.4L4.2-16.8H7.8', rim, 1.9)}${stroked('M-.6-5.8h.01', lit, 2.8)}${stroked('M-.6-5.8L.8-2.9', lit, 1.2)}`,
};

const runningShoe: SceneryObject = {
  width: 18.4,
  height: 11,
  draw: ({ rim, deep, lit, warm }) => `<path d="M-8.6-2C-9-5-6.6-5.6-4.4-6.4C-2.4-7.2-.8-8.8 .4-10.6L2.6-9.6Q4.4-8.8 5.6-9.6L7.8-10.8Q8.8-7 8.6-2Z" fill="${warm}"/><path d="M4.6-2C4.6-5 6-6.8 8.6-6.8Q8.8-4.4 8.6-2Z" fill="${deep}"/>
  ${stroked('M-3.6-6.6L-2-4.7M-1.4-8.2L.3-6.3', lit, 1.2)}<path d="M-8.8-2.9H8.8Q9.6 0 7 0H-7Q-9.2-.2-8.8-2.9Z" fill="${lit}"/>${stroked('M-5.6-1H6.4', rim, 1)}`,
};

/** A kite with its tail, flying toward the title. */
const kite: SceneryObject = {
  width: 17,
  height: 20,
  draw: ({ rim, near, lit, warm }) => `<g transform="rotate(24) translate(0 -1)">${stroked('M0 3C-3.4 5.6 3 7.6 0 11', rim, 1.1)}<path d="M0-9.6L-5.4-4.2H0Z" fill="${lit}"/><path d="M0-9.6L5.4-4.2H0Z" fill="${warm}"/><path d="M-5.4-4.2L0 3.4V-4.2Z" fill="${warm}"/><path d="M5.4-4.2L0 3.4V-4.2Z" fill="${near}"/>
  <path d="M-.2 6.8L-2.8 5.4V8.2ZM-.2 6.8L2.4 5.4V8.2ZM0 11.2L-2.4 9.9V12.5ZM0 11.2L2.4 9.9V12.5Z" fill="${lit}"/></g>`,
};

// ── Scenery: the pharmacy ──

/** A drip on its stand, with the pump that sets its pace. */
const dripStand: SceneryObject = {
  width: 20,
  height: 32,
  draw: ({ rim, deep, near, lit, warm }) => `${stroked('M-8.2-1.9L0-5L8.2-1.9M0-31V-2M-6.4-29.4V-31H6.4V-29.4', rim, 1.7)}${stroked('M-8.2-1.3h.01M0-1.3h.01M8.2-1.3h.01', deep, 2.5)}
  <path d="M-8.2-29.4H-4.6Q-2.8-29.4-2.8-27.6V-19.8Q-2.8-18-4.6-18H-8.2Q-10-18-10-19.8V-27.6Q-10-29.4-8.2-29.4Z" fill="${lit}"/>${stroked('M-8-26.2H-4.8M-8-23.7H-6.4M-8-21.2H-4.8', near, 1.1)}
  ${stroked('M-6.4-14.4C-6.4-5 4.4-6 4.4-11.6', lit, 1.1)}<rect x="-7.4" y="-18" width="2" height="4" rx=".8" fill="${rim}"/><rect x="-1.4" y="-21" width="10.4" height="9" rx="1.6" fill="${near}"/><path d="M6.4-21H7.4Q9-21 9-19.4V-13.6Q9-12 7.4-12H6.4Z" fill="${deep}"/><rect x=".2" y="-19.4" width="4.8" height="3" rx=".7" fill="${lit}"/>${stroked('M1-14h.01M4-14h.01', warm, 1.7)}`,
};

const mortar: SceneryObject = {
  width: 20,
  height: 19.6,
  draw: ({ rim, deep, near, lit, warm }) => `${stroked('M.6-9L7-17.6', lit, 3.2)}<path d="M-4.6-12C-8-13.6-8.8-17-7.4-19.4C-4.4-18.4-3-15-4.6-12Z" fill="${warm}"/>
  <path d="M-9.6-12.2H9.6C9.6-6.4 6.4-3.6 3.2-2.9V-1.8H4.6Q6.2-1.8 6.2 0H-6.2Q-6.2-1.8-4.6-1.8H-3.2V-2.9C-6.4-3.6-9.6-6.4-9.6-12.2Z" fill="${near}"/><path d="M5.6-12.2H9.6C9.6-6.4 6.4-3.6 3.2-2.9V-1.8H4.6Q6.2-1.8 6.2 0H1V-2.9C4-4 6-7.4 5.6-12.2Z" fill="${deep}"/>${stroked('M-8.9-12.2H8.9', rim, 2.2)}`,
};

/** A first-aid bag; a heart is its sign. */
const firstAidBag: SceneryObject = {
  width: 19.4,
  height: 14.4,
  draw: ({ rim, deep, lit, warm }) => `${stroked('M-3.2-11V-13.4H3.2V-11', rim, 1.7)}<rect x="-9.6" y="-11.4" width="19.2" height="11.4" rx="2.4" fill="${warm}"/><path d="M6-11.4H7.2Q9.6-11.4 9.6-9V-2.4Q9.6 0 7.2 0H6Z" fill="${deep}"/>
  <circle cx="-1.8" cy="-5.7" r="4.1" fill="${lit}"/><path transform="translate(-1.8 -5.5) scale(.44)" d="${SMALL_HEART}" fill="${warm}"/>`,
};

/** Aspirin as a model of balls and sticks, without its hydrogens: nine carbons and four oxygens. */
const aspirin: SceneryObject = {
  width: 17,
  height: 17,
  draw: ({ rim, lit, warm }) => {
    const bond = 3.1;
    const at = ([x, y]: readonly [number, number]) => `${round2((x - 0.434) * bond)} ${round2((1.25 - y) * bond)}`;
    const ring = [[0, 1], [0.866, 0.5], [0.866, -0.5], [0, -1], [-0.866, -0.5], [-0.866, 0.5]] as const;
    const [acid, bridge, acetyl, methyl] = [[1.732, 1], [0, 2], [-0.866, 2.5], [-1.732, 2]] as const;
    const oxygens = [[1.732, 2], [2.598, 0.5], bridge, [-0.866, 3.5]] as const;
    const dots = (places: readonly (readonly [number, number])[]) => places.map((place) => `M${at(place)}h.01`).join('');
    const bonds = `M${ring.map(at).join('L')}ZM${at(ring[1])}L${at(acid)}L${at(oxygens[0])}M${at(acid)}L${at(oxygens[1])}M${at(ring[0])}L${at(bridge)}L${at(acetyl)}L${at(methyl)}M${at(acetyl)}L${at(oxygens[3])}`;
    return `${stroked(bonds, rim, 1)}${stroked(dots([...ring, acid, acetyl, methyl]), lit, 2.4)}${stroked(dots(oxygens), warm, 2.8)}`;
  },
};

// ── Heading icons ──

/** A windpipe and two lungs; the one on the right gives way to the heart. */
const lungsIcon = (color: string): string =>
  `<path d="M-1.2 .2V3C-1.2 4.2-2 4.4-3 4.7C-4.4 5.2-6.2 6.2-6.2 4C-6.2 .4-4.8-4.4-3.2-4.4C-1.6-4.4-1.2-1.8-1.2 .2ZM1.2 .2C1.2-1.8 1.6-4.4 3.2-4.4C4.8-4.4 6.2 .4 6.2 4C6.2 6.2 4.6 5.4 3.6 4.9C2.6 4.4 3.2 3.4 2.6 2.4C2.2 1.6 1.2 1.4 1.2 .2Z" fill="${color}"/>${stroked('M0-5.4V-2.4M-2.2-.2L0-2.2L2.2-.2', color, 1.7)}`;

/** A capsule: one half full, the other open. */
const capsuleIcon = (color: string, hole: string): string =>
  `<g transform="rotate(-45)"><rect x="-6.8" y="-3.3" width="13.6" height="6.6" rx="3.3" fill="${color}"/><path d="M.7-1.8H3.5A1.8 1.8 0 0 1 3.5 1.8H.7Z" fill="${hole}"/></g>`;

// ── Bottom borders ──

/** One breath in six is a sigh. */
const EVERY = 6;

/** Quiet breaths as a spirometer draws them, with a sigh now and then: a breath more than twice as deep. Where there is room, lungs end the line. */
function breathing({ colors, zone }: BorderContext): string {
  const size = Math.min(1.36, (zone.tall - 0.4) / 12);
  const end = zone.tall ? zone.right - 12.6 * size - 5 : zone.right;
  const height = Math.min(6, zone.thin);
  const count = Math.max(EVERY, Math.round((end - zone.left) / 9 / EVERY) * EVERY);
  const step = (end - zone.left) / count;
  const y = (share: number) => round2(zone.bottom - 0.5 - share * (height - 0.5));
  const curve = Array.from({ length: count }, (_, i) => {
    const top = y(i % EVERY === 3 ? 1 : 0.42);
    const x = (share: number) => round2(zone.left + (i + share) * step);
    return `C${x(0.2)} ${y(0)} ${x(0.24)} ${top} ${x(0.46)} ${top}S${x(0.76)} ${y(0)} ${x(1)} ${y(0)}`;
  }).join('');
  const line = `<path data-flat="1" d="M${zone.left} ${round2(zone.bottom)}V${y(0)}${curve}V${round2(zone.bottom)}Z" fill="${colors.main}"/>`;
  if (!zone.tall) return line;
  return `${line}<g transform="translate(${round2(zone.right - 6.3 * size)} ${round2(zone.bottom - 5.7 * size)}) scale(${round2(size)})">${lungsIcon(colors.chart)}</g>`;
}

/** Capsules and tablets in turn, one dose after the other; where there is room, a glass of water stands at the end. */
function doses({ colors, zone }: BorderContext): string {
  const size = Math.min(1, (zone.tall - 0.4) / 17);
  const end = zone.tall ? zone.right - 12.4 * size - 5 : zone.right;
  const height = Math.min(4, zone.thin - 0.3);
  const [long, gap] = [height * 2.6, height * 0.95];
  const pair = long + height + 2 * gap;
  const count = Math.floor((end - zone.left + gap) / pair);
  const step = (end - zone.left + gap) / count;
  const middle = round2(zone.bottom - height / 2);
  const pale = mix(colors.main, WHITE, 0.5);
  const pills = Array.from({ length: count }, (_, i) => {
    const x = zone.left + i * step;
    const tablet = x + long + (step - long) / 2;
    return `${capsule(`translate(${round2(x + long / 2)} ${middle})`, colors.main, pale, round2(long), round2(height))}<circle cx="${round2(tablet)}" cy="${middle}" r="${round2(height / 2)}" fill="${colors.main}"/>`;
  }).join('');
  const glass = `<g transform="translate(${round2(zone.right - 6.2 * size)} ${round2(zone.bottom)}) scale(${round2(size)})"><path d="M-6-17H6L4.8-1.4Q4.7 0 3.3 0H-3.3Q-4.7 0-4.8-1.4Z" fill="${mix(colors.chart, WHITE, 0.78)}"/><path d="M-4.7-12H4.7L3.9-2.2Q3.8-1.4 3-1.4H-3Q-3.8-1.4-3.9-2.2Z" fill="${mix(colors.chart, WHITE, 0.3)}"/><circle cy="-4" r="2.4" fill="${WHITE}"/>${stroked('M-1.8-8h.01M1.4-9.6h.01', WHITE, 1.3)}</g>`;
  return `<g data-flat="1">${pills}</g>${zone.tall ? glass : ''}`;
}

export const healthMore: MoreDrawings = {
  subjects: [
    { name: 'Lungs', coat: { onLight: '#2E7FD0', onDark: '#4A97E0', closeup: '#2E7FD0' }, standing: lungsStanding, closeup: lungsCloseup },
    { name: 'Pill bottle', coat: { onLight: AMBER, onDark: AMBER, closeup: AMBER }, standing: bottleStanding, closeup: bottleCloseup },
    ...healthSubjects,
  ],
  sceneries: [
    { far: 'hills', near: 'clouds', specks: 'leaves', farHeight: 0.6, nearHeight: 0.18, objects: [airwayTree, bicycle, runningShoe], inTheAir: kite },
    { far: 'roofs', near: 'hills', specks: 'bubbles', farHeight: 0.5, nearHeight: 0.27, objects: [dripStand, mortar, firstAidBag], inTheAir: aspirin },
  ],
  headingIcons: [lungsIcon, capsuleIcon],
  bottomBorders: [breathing, doses],
};
