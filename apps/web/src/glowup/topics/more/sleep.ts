/** More for sleep: the moon asleep on a cloud at bedtime, and a night owl that dozes in a forest full of sleepers. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { round2, stroked } from '../../drawing/svg';
import type { BorderContext, Box, DrawContext, MoreDrawings, SceneryObject } from '../../drawing/types';
import { cheek, roundEnded } from '../brainShape';
import { closedEyes } from '../sleep';
import { sleepSubjects } from './sleepSubjects';

const MOONLIGHT = '#FFD05C';

// ── The sleeping moon, standing and in Close-up ──

/** Forehead, nose and chin are on the inner side of the crescent and look left, toward the title. */
const MOON =
  'M-10.4-26A28 28 0 1 1-14 24.2C-16.8 22.6-16.8 19.4-13.8 19C-6 17.4-.6 12.4 1.8 7C2.2 5.6 1.6 5 .2 4.8C-3.8 4.4-5.2 1.2-2.6-.6C-.6-2 2-2.8 3-5.2C3.8-11.8-1.6-18.4-11.2-21.2C-14-22-13.2-24.9-10.4-26Z';
const CLOUD = 'M-28 0A6.4 6.4 0 0 1-28-12.6A9.6 9.6 0 0 1-10.6-13A8.8 8.8 0 0 1 6-12.6A9.8 9.8 0 0 1 24-13.6A7 7 0 0 1 28 0Z';
const CLOUD_UNDERSIDE = 'M-32.8-4A6.4 6.4 0 0 0-28 0H28A7.1 7.1 0 0 0 32.7-4.6C29.4-2.6 25.6-2.8 22.4-4.8C17-1.6 9-1.4 3.4-4.2C-3-1.4-11.4-1.4-17-4C-21.6-1.8-28.4-1.8-32.8-4Z';
const CLOUD_BEHIND = 'M12 0V-14A9.4 9.4 0 0 1 29.6-17.4A8.8 8.8 0 0 1 36 0Z';

function moonFace({ body, colors }: DrawContext): string {
  const crater = mix(body, shadingFor(colors)(body)[1] ?? body, 0.5);
  return `<path d="${MOON}" fill="${body}"/><g data-flat="1" fill="${crater}"><circle cx="8" cy="-19.6" r="2.8"/><circle cx="20.4" cy="7.6" r="2.2"/><circle cx="15" cy="-13" r="1.5"/></g>
  <g data-flat="1">${roundEnded('M7-4.8Q12.4 2.2 17.8-4.8', colors.dark, 2.2)}${cheek(10.4, 5.8, 3.3, colors.bright)}${roundEnded('M3 9.8Q6 13 9.8 11.8', colors.dark, 1.8)}</g>`;
}

/** The cloud is white, and pale violet where the paper itself is white. */
const cloudColor = ({ colors, banner }: DrawContext): string => (banner ? WHITE : mix(colors.main, WHITE, 0.6));

/** The cloud behind is a little darker than the banner, so that it stands out from it. */
const secondCloudColor = ({ colors, banner }: DrawContext): string => mix(colors.main, banner ? colors.chart : WHITE, banner ? 0.12 : 0.28);

const cloudBehind = (context: DrawContext): string => `<path data-flat="1" d="${CLOUD_BEHIND}" fill="${secondCloudColor(context)}"/>`;
const tiltedMoon = (context: DrawContext): string => `<g transform="translate(1 -36.4) rotate(12)">${moonFace(context)}</g>`;

/** The puffs stay flat: light and shade between them would look like teeth. */
function cloudInFront(context: DrawContext): string {
  const color = cloudColor(context);
  return `<g data-flat="1"><path d="${CLOUD}" fill="${color}"/><path d="${CLOUD_UNDERSIDE}" fill="${mix(color, context.colors.main, 0.36)}"/></g>`;
}

const moonOnCloud = (context: DrawContext): string => cloudBehind(context) + tiltedMoon(context) + cloudInFront(context);

/** Much larger, it has sunk down behind the line; the cloud stays in front of both. */
const largeMoon = (context: DrawContext): string =>
  `<g transform="translate(0 4) scale(1.2)">${cloudBehind(context)}</g><g transform="translate(-6 20.6) scale(1.7)">${tiltedMoon(context)}</g>`;
const cloudOnLine = (context: DrawContext): string => `<g transform="translate(-4.6 6) scale(1.15)">${cloudInFront(context)}</g>`;

// ── The dozing owl, standing and in Close-up ──

const OWL_BODY = 'M-19-46C-25-38-26.4-26-23.4-17C-20.4-8.4-11-5 0-5C11-5 20.4-8.4 23.4-17C26.4-26 25-38 19-46Z';
const OWL_BELLY = 'M0-38C9-38 15-31 15-21.6C15-12 9-7 0-7C-9-7-15-12-15-21.6C-15-31-9-38 0-38Z';
const OWL_WING = 'M-19.6-43C-27.4-36-29-19-21-7.4C-20.4-6.6-19.2-6.8-18.8-7.8C-15.4-17-14.4-31-19.6-43Z';
const OWL_HEAD =
  'M-19.4-69.4C-14.6-65.4-7.6-64 0-64C7.6-64 14.6-65.4 19.4-69.4C20.6-70.2 21.8-69.4 21.8-68C22-62 21.4-59 22.6-54.6C25.4-44 17-34.4 0-34.4C-17-34.4-25.4-44-22.6-54.6C-21.4-59-22-62-21.8-68C-21.8-69.4-20.6-70.2-19.4-69.4Z';
const OWL_FACE = 'M0-55.4C4-60.4 17.6-60.6 19-49.4C20-41 11-36.4 0-36.4C-11-36.4-20-41-19-49.4C-17.6-60.6-4-60.4 0-55.4Z';
const OWL_BEAK = 'M-2.8-45.6Q0-48 2.8-45.6Q2.6-40.6 0-38.8Q-2.6-40.6-2.8-45.6Z';
/** Where the small feathers on the belly are. */
const FEATHERS = [[-5.6, -28], [5.6, -28], [0, -21.6], [-10.8, -21], [10.8, -21], [-5.6, -14.6], [5.6, -14.6]] as const;
/** In Close-up its wing tips, three feathers each, lie over the line. */
const WING_OVER_LINE =
  'M-40-30C-50.4-26-56.6-13-54.4 1.4C-53.6 6.2-47.8 6.4-46.4 2.6C-45.2 6.8-39.2 6.8-38.2 2.6C-37 6.4-31.4 6-30.8 1.4C-29.8-7.6-32.4-21-40-30Z';

const AMBER = '#FFB23E';
const CREAM = '#FFF1DD';
const WOOD = '#7A4A3A';
const DARK_FEATHERS = '#4E2430';

const bothSides = (left: string): string => `${left}<g transform="scale(-1 1)">${left}</g>`;
const wingColor = ({ body }: DrawContext): string => mix(body, DARK_FEATHERS, 0.34);

function owlBody({ body }: DrawContext): string {
  const feathers = FEATHERS.map(([x, y]) => roundEnded(`M${x - 2.4} ${y}q2.4 3.4 4.8 0`, body, 1.7)).join('');
  return `<path d="${OWL_BODY}" fill="${body}"/><g data-flat="1"><path d="${OWL_BELLY}" fill="${mix(body, CREAM, 0.86)}"/>${feathers}</g>`;
}

/** It nods: the head leans a little toward the title. */
const owlHead = ({ body, colors }: DrawContext): string => `<g transform="rotate(-8 0 -40)"><path d="${OWL_HEAD}" fill="${body}"/>
  <g data-flat="1"><path d="${OWL_FACE}" fill="${mix(body, CREAM, 0.86)}"/>${closedEyes(0, -49, 10.8, 18.8, colors.dark)}
  ${cheek(-12.6, -41.4, 2.6, colors.bright)}${cheek(12.6, -41.4, 2.6, colors.bright)}<path d="${OWL_BEAK}" fill="${AMBER}"/></g></g>`;

/** An owl on its perch has two toes in front; the other two hold on from behind. */
const toes = (x: number, y: number): string =>
  [-2.3, 2.3].map((side) => `<rect data-flat="1" x="${round2(x + side - 2)}" y="${y}" width="4" height="7.6" rx="2" fill="${AMBER}"/>`).join('');

const LOG = 'M-31-9.4C-20-10.4-8-8.8 4-9.4C16-10 26-10.2 33-9C37-8.2 37-.4 33 0H-31Z';

function owlOnLog(context: DrawContext): string {
  return `<path d="${LOG}" fill="${WOOD}"/><ellipse cx="-31" cy="-4.7" rx="3.4" ry="4.7" fill="${mix(WOOD, CREAM, 0.7)}"/><ellipse data-flat="1" cx="-31" cy="-4.7" rx="1.5" ry="2.2" fill="none" stroke="${WOOD}" stroke-width="1"/>
  <g transform="translate(0 -4)">${owlBody(context)}${bothSides(`<path d="${OWL_WING}" fill="${wingColor(context)}"/>`)}${owlHead(context)}</g>${toes(-8, -11.6)}${toes(8, -11.6)}`;
}

/** Larger, it has sunk down behind the line. */
const largeOwl = (context: DrawContext): string => `<g transform="translate(0 39.6) scale(1.72)">${owlBody(context)}${owlHead(context)}</g>`;
const wingsOnLine = (context: DrawContext): string => bothSides(`<path data-lit=".6" d="${WING_OVER_LINE}" fill="${wingColor(context)}"/>`);

// ── Heading icons and bottom borders ──

/** A bed from the side: headboard, mattress and foot in one piece, and on it a head and a blanket. */
const bedIcon = (color: string): string =>
  `<path d="M-6.7-4.6A.95 .95 0 0 1-4.8-4.6V1H5.7A1 1 0 0 1 6.7 2V5A.95 .95 0 0 1 4.8 5V3.9H-4.8V5A.95 .95 0 0 1-6.7 5Z" fill="${color}"/><circle cx="-1.7" cy="-2.3" r="2.1" fill="${color}"/><path d="M1.6-.3V-3.1A1.5 1.5 0 0 1 3.1-4.6C5.2-4.6 6.7-3 6.7-1V-.3Z" fill="${color}"/>`;

const CLOCK_BELL = 'M-6.4-2.4A3.3 3.3 0 0 1-2-6.2Z';

/** An alarm clock: two bells, two feet and two hands. */
const clockIcon = (color: string, hole: string): string =>
  `<circle cx="0" cy=".9" r="4.9" fill="${color}"/>${bothSides(`<path d="${CLOCK_BELL}" fill="${color}"/>${roundEnded('M-3.4 4.4L-4.5 6', color, 1.5)}`)}${roundEnded('M0-1.7V1.1L2.1 2.4', hole, 1.3)}`;

/** A sheep that jumps toward the title, 19 wide and 13 high. The origin is under its middle. */
const jumpingSheep = (wool: string, dark: string): string => `<g transform="rotate(8 0 -6)">${roundEnded('M-4.6-3.6L-7-1.4M-2.4-3L-4.2-.6M4-3.4L6.4-1.2M5.8-4.4L8.4-2.6', dark, 1.5)}
  <path d="M-4.4-2.6A3.4 3.4 0 0 1-6.6-7.6A3.5 3.5 0 0 1-2.8-11.4A4 4 0 0 1 3.4-11.4A3.6 3.6 0 0 1 7.2-7.4A3.4 3.4 0 0 1 4.8-2.6Z" fill="${wool}"/>
  <g data-flat="1"><path d="M-5.4-11.4C-7.6-12.6-10-10.6-9.8-7.6C-9.6-5.4-8-4.6-6.8-5.4C-5-6.6-4-9.6-5.4-11.4Z" fill="${dark}"/>${roundEnded('M-5.2-10.4L-3-9.4', dark, 1.5)}<circle cx="-7.5" cy="-8.6" r=".7" fill="${WHITE}"/></g></g>`;

/** A low fence, and one sheep to count. */
function sheepOverFence({ colors, zone }: BorderContext): string {
  const height = Math.min(6, zone.thin);
  const post = 1.8;
  const [first, last] = [zone.left + post / 2, zone.right - post / 2];
  const gaps = Math.max(2, Math.round((last - first) / 15));
  const posts = Array.from({ length: gaps + 1 }, (_, i) =>
    `<rect x="${round2(first + ((last - first) * i) / gaps - post / 2)}" y="${round2(zone.bottom - height)}" width="${post}" height="${height}" rx=".9" fill="${colors.main}"/>`).join('');
  const rails = [0.7, 0.3].map((share) => {
    const y = round2(zone.bottom - height * share);
    return `M${round2(first)} ${y}H${round2(last)}`;
  });
  const fence = stroked(rails.join(''), colors.main, 1.1) + posts;
  if (!zone.tall) return fence;
  const size = round2(Math.min((zone.tall - height + 0.6) / 12.6, 1.1));
  const place = `translate(${round2(zone.right - 11.5 * size - 2)} ${round2(zone.bottom - height + 0.6)}) scale(${size})`;
  return `${fence}<g transform="${place}">${jumpingSheep(mix(colors.main, WHITE, 0.38), colors.dark)}</g>`;
}

/** One stage of sleep: 0 = awake, 1 = dreaming (REM), 2 = light sleep, 3 = deep sleep; and for how long, in minutes. */
type Stage = readonly [depth: 0 | 1 | 2 | 3, minutes: number];

/** A healthy night of five rounds: most deep sleep comes early, and each time of dreaming is longer than the one before. */
const NIGHT: readonly Stage[] = [
  [0, 10], [2, 24], [3, 44], [2, 14], [1, 9], [2, 30], [3, 32], [2, 16], [1, 16],
  [2, 42], [3, 12], [2, 16], [1, 22], [2, 54], [1, 27], [2, 44], [1, 32], [0, 8],
];

/** The night as sleep researchers draw it: a bar for each stage, lower for deeper sleep. An alarm clock ends it. */
function nightInBars({ colors, zone }: BorderContext): string {
  const barHeight = 1.8;
  const clockSize = zone.tall / 13.4;
  const [start, end] = [zone.left, zone.right - (zone.tall ? 15.5 * clockSize : 0)];
  const minutes = NIGHT.reduce((sum, [, length]) => sum + length, 0);
  const x = (minute: number) => round2(start + ((end - start) * minute) / minutes);
  const y = (depth: number) => round2(zone.bottom - Math.min(6, zone.thin) + barHeight / 2 + ((Math.min(6, zone.thin) - barHeight) * depth) / 3);
  const begins = NIGHT.map((_, i) => NIGHT.slice(0, i).reduce((sum, [, length]) => sum + length, 0));

  const steps = NIGHT.slice(1).map(([depth], i) => `M${x(begins[i + 1]!)} ${y(NIGHT[i]![0])}V${y(depth)}`).join('');
  const bars = [colors.bright, colors.chart, colors.main, mix(colors.main, colors.chart, 0.5)].map((color, stage) => {
    const path = NIGHT.flatMap(([depth, length], i) =>
      depth === stage ? [`M${round2(x(begins[i]!) + barHeight / 2)} ${y(depth)}H${round2(x(begins[i]! + length) - barHeight / 2)}`] : []).join('');
    return stroked(path, color, barHeight);
  });
  const night = stroked(steps, colors.main, 0.8) + bars.join('');
  if (!zone.tall) return night;
  const place = `translate(${round2(zone.right - 6.6 * clockSize)} ${round2(zone.bottom - 6.8 * clockSize)}) scale(${round2(clockSize)})`;
  return `${night}<g transform="${place}">${bothSides(`${roundEnded('M-3.4 4.4L-4.5 6', colors.chart, 1.5)}<path d="${CLOCK_BELL}" fill="${colors.bright}"/>`)}
    <circle cx="0" cy=".9" r="4.9" fill="${colors.chart}"/><g data-flat="1"><circle cx="0" cy=".9" r="3.5" fill="${WHITE}"/>${roundEnded('M0-1.1V1.1L1.6 2', colors.dark, 0.9)}</g></g>`;
}

// ── A bedroom, and a forest at night ──

/** A tall clock without numbers, with its pendulum behind glass. */
const tallClock: SceneryObject = {
  width: 15,
  height: 32,
  draw: ({ near, deep, rim, lit, warm }) => `<path d="M-4.8-21H4.8V-5H-4.8Z" fill="${near}"/><path d="M-6.8-7.6H6.8V0H-6.8Z" fill="${near}"/><path d="M-7.5-1.6H7.5V0H-7.5ZM3-7.6H6.8V-1.6H3ZM2.9-19.6H4.8V-7.6H2.9Z" fill="${deep}"/>
    <rect x="-6.6" y="-29.6" width="13.2" height="10.4" rx="1" fill="${near}"/><path d="M-7.5-28.6C-7.5-30.8-4-32 0-32C4-32 7.5-30.8 7.5-28.6Z" fill="${rim}"/><circle cx="0" cy="-24.2" r="4" fill="${lit}"/>${stroked('M0-26.4V-24.2L1.7-23.2', deep, 1)}
    <rect x="-2.9" y="-18" width="5.8" height="10" rx=".8" fill="${deep}"/>${stroked('M0-17.6L-.9-11.4', rim, 0.9)}<circle cx="-1" cy="-10.8" r="1.7" fill="${warm}"/>`,
};

/** Someone asleep in bed, under a thick blanket. */
const bed: SceneryObject = {
  width: 34,
  height: 19,
  draw: ({ near, deep, rim, lit, warm }) => `<rect x="-14" y="-7.4" width="28" height="4.4" fill="${deep}"/><rect x="-14.4" y="-9.8" width="28.8" height="4" rx="1.4" fill="${rim}"/><path d="M-13.8-10C-14.4-13.4-13-14.4-10.4-14C-7.6-13.6-5.4-12.6-5.2-10.6C-5-9-6-8.8-7-8.8H-12.6C-13.4-8.8-13.6-9.2-13.8-10Z" fill="${lit}"/>
    <circle cx="-7.4" cy="-14.2" r="3.4" fill="${mix(warm, lit, 0.5)}"/><path d="M-10.8-14.2A3.4 3.4 0 0 1-5.2-16.8C-6.6-16.4-8-15.6-8.2-13.8C-8.4-12-9.4-11.6-9.8-11.8A3.4 3.4 0 0 1-10.8-14.2Z" fill="${deep}"/>${stroked('M-7-13.8q.7.8 1.5 .1', deep, 0.7)}
    <path d="M-5.6-5.6C-6.2-10.8-3.4-14.6 1.6-14.4C8.4-14.2 13.4-12.6 14-8V-5.6Z" fill="${warm}"/><path d="M-5.6-5.6C-6.2-10.8-3.4-14.6 1.6-14.4C-1.4-13-2.4-9.6-1.8-5.6Z" fill="${lit}"/>
    <rect x="-17" y="-19" width="3.2" height="19" rx="1.4" fill="${near}"/><rect x="13.8" y="-12.4" width="3.2" height="12.4" rx="1.4" fill="${near}"/>`,
};

const teddy: SceneryObject = {
  width: 14,
  height: 14,
  draw: ({ deep, rim, lit, warm, glint }) => `<g fill="${mix(rim, lit, 0.4)}"><circle cx="-3.4" cy="-12.2" r="1.8"/><circle cx="3.4" cy="-12.2" r="1.8"/><path d="M-3.6-7.6L-6.6-5A1.2 1.2 0 0 0-5-3.1L-2.4-4.6ZM3.6-7.6L6.6-5A1.2 1.2 0 0 1 5-3.1L2.4-4.6Z"/><ellipse cx="0" cy="-4" rx="4.2" ry="4"/><circle cx="0" cy="-9.6" r="4.3"/></g>
    <ellipse cx="0" cy="-8.4" rx="2" ry="1.6" fill="${glint}"/><circle cx="0" cy="-9" r=".7" fill="${deep}"/>${stroked('M-2.8-10.4q.6.7 1.2 0M1.6-10.4q.6.7 1.2 0', deep, 0.7)}<path d="M0-5.6L-2.6-6.8V-4.4ZM0-5.6L2.6-6.8V-4.4Z" fill="${warm}"/><circle cx="-4.2" cy="-1.9" r="1.9" fill="${glint}"/><circle cx="4.2" cy="-1.9" r="1.9" fill="${glint}"/>`,
};

const FIR = 'M0-31C.8-31 1.3-30.4 1.7-29.6L6-22C6.6-20.8 6-20 4.8-20H4.2L8.4-13C9.1-11.8 8.4-11 7.2-11H6.4L10.6-4.4C11.3-3.2 10.6-2.4 9.4-2.4H-9.4C-10.6-2.4-11.3-3.2-10.6-4.4L-6.4-11H-7.2C-8.4-11-9.1-11.8-8.4-13L-4.2-20H-4.8C-6-20-6.6-20.8-6-22L-1.7-29.6C-1.3-30.4-.8-31 0-31Z';
const FIR_LIT_SIDE = 'M0-31C-.8-31-1.3-30.4-1.7-29.6L-6-22C-6.6-20.8-6-20-4.8-20H-4.2L-8.4-13C-9.1-11.8-8.4-11-7.2-11H-6.4L-10.6-4.4C-11.3-3.2-10.6-2.4-9.4-2.4H-5.4L-1.6-11H-2.6L.2-20H-.8Z';

const firs: SceneryObject = {
  width: 30,
  height: 31,
  draw: ({ near, deep, rim }) => `<g transform="translate(8.6 0) scale(.58)"><rect x="-1.8" y="-3" width="3.6" height="3" fill="${deep}"/><path d="${FIR}" fill="${deep}"/></g>
    <g transform="translate(-4 0)"><rect x="-1.4" y="-3" width="2.8" height="3" fill="${deep}"/><path d="${FIR}" fill="${near}"/><path d="${FIR_LIT_SIDE}" fill="${rim}"/></g>`,
};

/** A bear that sleeps through the winter in its den. */
const den: SceneryObject = {
  width: 32,
  height: 19,
  draw: ({ near, deep, lit, glint }) => `<path d="M-16 0C-16.6-6-12.6-9.4-9.4-12.6C-6-17-2-19 3-18.6C9-18 11-13.6 13.4-9.6C15.4-6.4 16.4-3 16 0Z" fill="${near}"/><path d="M-11.6 0C-12.4-8.4-6.6-14.4 .6-14.4C7.8-14.4 12.4-8.4 11.6 0Z" fill="${deep}"/>
    <g fill="${lit}"><path d="M-4 0C-4-6.6 .6-9.6 5-9.2C9.4-8.8 11-5 10.8 0Z"/><circle cx="-5.6" cy="-7.8" r="1.7"/><circle cx="-.8" cy="-7.8" r="1.7"/><path d="M-9.6 0C-9.8-5-7-8-3.2-8C.8-8 3.4-5 3.2 0Z"/></g>
    <ellipse cx="-4.4" cy="-1.9" rx="2.8" ry="1.9" fill="${glint}"/><ellipse cx="-4.8" cy="-2.9" rx="1.1" ry=".8" fill="${deep}"/>${stroked('M-7.9-4.6q.8.9 1.6 0M-2.1-4.6q.8.9 1.6 0', deep, 0.8)}`,
};

/** A fox curled up, with its head on the tip of its tail. */
const fox: SceneryObject = {
  width: 23,
  height: 12,
  draw: ({ deep, lit, warm }) => `<path d="M-6 0C-7-6-2-11 4-10.8C9-10.6 11.4-6.4 11.4-3.4C11.4-1.2 10 0 7.6 0Z" fill="${mix(warm, deep, 0.2)}"/><path d="M11.4-3.6C11.5-1.2 10 0 7.6 0H-2C-1-3.4 5-5 11.4-3.6Z" fill="${warm}"/><path d="M-2 0C-1.4-1.9 .2-3.2 2.4-3.9C1.6-2.6 1.6-1.2 2.4 0Z" fill="${lit}"/>
    <path d="M-10.9-6.2L-10.7-11.4C-10.6-12-10-12.2-9.6-11.8L-6.4-8.8H-4.4L-1.2-11.8C-.8-12.2-.2-12-.1-11.4L.1-6.2C.2-3-2.6-.2-5.4-.2C-8.2-.2-11-3-10.9-6.2Z" fill="${warm}"/>
    <path d="M-10.8-5C-8.4-5.2-6.4-4-5.4-1.8C-4.4-4-2.4-5.2 0-5C-.6-2.3-3-.2-5.4-.2C-7.8-.2-10.2-2.3-10.8-5Z" fill="${lit}"/><circle cx="-5.4" cy="-1.2" r="1" fill="${deep}"/>${stroked('M-8.9-6.2q.8.9 1.7 0M-3.6-6.2q.8.9 1.7 0', deep, 0.8)}`,
};

const fullMoon: SceneryObject = {
  width: 14,
  height: 14,
  draw: ({ rim, lit }) => `<circle cx="0" cy="-7" r="7" fill="${lit}"/><circle cx="-2.2" cy="-9" r="1.7" fill="${rim}"/><circle cx="2.8" cy="-6" r="1.2" fill="${rim}"/><circle cx="-1" cy="-3.8" r="1" fill="${rim}"/>`,
};

// ── Where the words of the header stay out ──

const MOON_BOXES: readonly Box[] = [
  [-7, -64.6, 19.6, -57.4], [-2.2, -57.4, 24.7, -51.4], [3.4, -51.4, 29, -39.4],
  [-3.7, -39.4, 29.1, -24.4], [-19.3, -24.4, 29.1, -18.4], [-33.4, -18.4, 42.2, 0],
];
const LARGE_MOON_BOXES: readonly Box[] = [
  [-17.8, -89.1, 27, -77.4], [-10.3, -77.4, 36.1, -66.9], [-0.3, -66.9, 43.3, -46.4],
  [-11.7, -46.4, 43.6, -21.4], [-21.7, -21.4, 44.5, -16.4], [-43.1, -16.4, 50.7, 0],
];
const OWL_BOXES: readonly Box[] = [
  [7.8, -76.4, 18.5, -70.7], [-25.6, -70.7, 20, -62.7], [-24.7, -62.7, 21.9, -45.2],
  [-26.3, -45.2, 26.4, -16.2], [-23.7, -16.2, 23.9, -9.7], [-34.5, -9.7, 36.1, 0],
];
const LARGE_OWL_BOXES: readonly Box[] = [
  [13.5, -84.9, 31.6, -75.2], [-44, -75.2, 34.4, -61.2], [-42.5, -61.2, 37.2, -30.4], [-55, -30.4, 55, 0],
];

export const sleepMore: MoreDrawings = {
  subjects: [
    {
      name: 'Sleeping moon',
      coat: { onLight: MOONLIGHT, onDark: MOONLIGHT, closeup: MOONLIGHT },
      standing: { outline: MOON_BOXES, draw: moonOnCloud },
      closeup: { outline: LARGE_MOON_BOXES, draw: largeMoon, drawFront: cloudOnLine },
    },
    {
      name: 'Dozing owl',
      coat: { onLight: '#A0603C', onDark: '#D39A62', closeup: '#A0603C' },
      standing: { outline: OWL_BOXES, draw: owlOnLog },
      closeup: { outline: LARGE_OWL_BOXES, draw: largeOwl, drawFront: wingsOnLine },
    },
    ...sleepSubjects,
  ],
  sceneries: [
    { far: 'roofs', near: 'hills', specks: 'dots', farHeight: 0.52, nearHeight: 0.14, objects: [tallClock, bed, teddy] },
    { far: 'peaks', near: 'clouds', specks: 'leaves', farHeight: 0.6, nearHeight: 0.18, objects: [firs, den, fox], inTheAir: fullMoon },
  ],
  headingIcons: [bedIcon, clockIcon],
  bottomBorders: [sheepOverFence, nightInBars],
  doubles: [[1, 0], [1, 2], [4, 0]], // the moon twice, the alarm clock
};
