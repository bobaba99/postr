/** Two more sleepers: a sloth that hangs asleep from its tree, and an alarm clock that has dozed off itself. */
import { mix } from '../../drawing/colors';
import { smile } from '../../drawing/face';
import { filled, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { cheek } from '../brainShape';
import { closedEyes } from '../sleep';

// ── The sleeping sloth ──

const CREAM = '#FFF1DD';
const BARK = '#7A4A3A';
const DARK_FUR = '#4E3430';
const LEAF = '#4FA66A';

const TREE =
  'M27 6C31-12 33.4-28 33-43C32.8-55 27.6-62.4 16-63C0-63.8-18-62.4-33.6-65.4C-36.8-66.2-36.4-70.6-33.2-70.4C-18-68.4-2-70.2 18-70C34.6-69.8 43-60 44-44C45-28 43.4-12 47 6Z';
/** The near arm, the back that sags like a hammock, and the near leg. */
const BODY =
  'M-31.4-68C-29-56-24-47-18-40C-19-24-12-8.4 6-8C22-7.6 31-20 29.6-38C29-48 27-58 25.4-68H16.6C18-56 19.6-46 15.6-41.4' +
  'C10.4-36.4 0-36.4-5-41.4C-12-47-19.6-56-22.6-68Z';
const FAR_LIMBS = 'M-14.8-68C-13-56-10-46-12-32H16C10-46 10.6-56 11.4-68H3.6C3-58 2-50-1.2-44C-5-50-6.4-58-7-68Z';
const HEAD = 'M-38-30C-38-40.5-31-47-21-47C-11-47-4-40.5-4-30C-4-20.5-11-15.5-21-15.5C-31-15.5-38-20.5-38-30Z';
const MASK = 'M-21-41C-17-44.8-7-41.6-7-31C-7-22.4-13-17.4-21-17.4C-29-17.4-35-22.4-35-31C-35-41.6-25-44.8-21-41Z';
const PATCH = 'M-23.6-35.4C-28-38.4-34-34-36-25.2C-32-24.4-25.6-26.6-23.2-30.6C-22.2-32.4-22.2-34.4-23.6-35.4Z';
const CLAW = 'M-1.3 0C-2 3.4-1.8 6.6-.3 9.2C0 9.8 .9 9.7 .9 8.9C.8 6 .9 3 1.3 0Z';
const LEAF_SHAPE = 'M0 0C2.6-4.6 8.6-5.4 14 0C8.6 5 2.6 4.2 0 0Z';

/** A hand hooks over the branch with three long claws. */
const hand = (fur: string, claw: string): string =>
  `<g data-flat="1">${[-3.1, 0, 3.1].map((x) => `<path transform="translate(${x} 0)" d="${CLAW}" fill="${claw}"/>`).join('')}</g>${filled('M-4.8 .6C-5.4-3.6-3.4-5 0-5S5.4-3.6 4.8 .6C4.6 2.6 3.2 3 2.6 1.8Q1.6 3.4 .4 1.8Q-1 3.4-2 1.8C-3 3.2-4.6 2.6-4.8 .6Z', fur)}`;
const handOnBranch = (x: number, fur: string): string => `<g data-flat="1" transform="translate(${x} -70)">${hand(fur, CREAM)}</g>`;

const leaf = (x: number, y: number, turned: number, size: number): string =>
  `<path transform="translate(${x} ${y}) rotate(${turned}) scale(${size})" d="${LEAF_SHAPE}" fill="${LEAF}"/>`;

function slothHead({ body, colors }: DrawContext): string {
  const patch = mix(body, DARK_FUR, 0.5);
  return `${filled(HEAD, body)}<g data-flat="1">${filled(MASK, mix(body, CREAM, 0.84))}${filled(PATCH, patch)}<path transform="translate(-42 0) scale(-1 1)" d="${PATCH}" fill="${patch}"/>
  ${closedEyes(-21, -32.4, 7.6, 14.4, colors.dark)}${cheek(-28.9, -22, 2.1, colors.bright)}${cheek(-13.1, -22, 2.1, colors.bright)}<ellipse cx="-21" cy="-27.4" rx="3.4" ry="2.3" fill="${colors.dark}"/>${smile(-21, -23.2, 7.6, colors.dark)}</g>`;
}

const FUR_MARKS = 'M2-27.4Q4.6-24.6 7.6-26.4M11.6-20.4Q14.2-17.6 17.2-19.4M.4-16.4Q3-13.6 6-15.4';

function hangingSloth(context: DrawContext): string {
  const { body } = context;
  const far = mix(body, DARK_FUR, 0.36);
  return `<g data-flat="1">${filled(FAR_LIMBS, far)}</g>${filled(BODY, body)}<g data-flat="1">${stroked(FUR_MARKS, mix(body, DARK_FUR, 0.3), 1.5)}</g>
  ${leaf(-32.6, -67.4, 116, 1)}${leaf(-33.6, -68, 178, 0.8)}${leaf(36, -61.6, -66, 1)}${leaf(38.4, -59.4, -14, 0.8)}
  <g style="clip-path:path('M-90-90H90V0H-90Z') view-box">${filled(TREE, BARK)}</g>${handOnBranch(-26.4, body)}${handOnBranch(-10.8, far)}${handOnBranch(7.4, far)}${handOnBranch(21, body)}
  <g transform="rotate(-10 -21 -31)">${slothHead(context)}</g>`;
}

const LARGE_BACK = 'M-14 8C-20-40 14-58 36-48C51-41 58.8-27 59.4-11L48 8Z';
const LARGE_ARM =
  'M33-32C46-34 58-22 60.4-9C61.6-1 56.6 2.8 48 2.8H-38C-46 2.8-51.4-1-51.4-6.4C-51.4-12.6-46-15.4-38-14.4C-22-12.6 6-11.8 20-15.4C27-17.4 30.4-23 33-32Z';

/** Close-up: it sleeps on the line itself, its head on one arm. */
const largeSloth = (context: DrawContext): string =>
  `${filled(LARGE_BACK, context.body)}<g transform="translate(-9 -38) rotate(-8) scale(2) translate(21 31)">${slothHead(context)}</g>`;

const armOnLine = ({ body }: DrawContext): string =>
  `${filled(LARGE_ARM, body)}<g data-lit=".7" transform="translate(-45 -7.4) scale(1.42)">${hand(body, mix(CREAM, DARK_FUR, 0.4))}</g>`;

const sloth: Subject = {
  name: 'Sleeping sloth',
  coat: { onLight: '#B0906E', onDark: '#CDB08C', closeup: '#B0906E' },
  standing: { outline: [[-45, -75, 43, -64], [-40, -64, 49, -54], [-38, -54, 45, -15], [-11, -15, 46, 0]], draw: hangingSloth },
  closeup: {
    outline: [[-30, -70, 13, -63], [-40, -63, 22, -51], [-43, -51, 49, -39], [-43, -39, 59, -15], [-52, -15, 61, 0]],
    draw: largeSloth,
    drawFront: armOnLine,
  },
};

// ── The alarm clock that has dozed off ──

const DIAL = '#FFF8EC';
const BRASS = '#F2B441';

const BELL = 'M-10.4 0C-10.4-7.8-6-11.6 0-11.6S10.4-7.8 10.4 0Q10.4 1.4 9 1.4H-9Q-10.4 1.4-10.4 0Z';

/** One of the two bells on its post, `turned` away from the top of the case. */
const bellOnPost = (turned: number, color: string): string =>
  `<g transform="rotate(${turned}) translate(0 -29.4)"><rect data-flat="1" x="-1.7" y="0" width="3.4" height="5" fill="${BRASS}"/>${filled(BELL, color)}</g>`;

/** The whole clock without its feet, around the middle of its dial. It is eleven at night, or one o'clock in a mirror. */
function clock({ body, colors }: DrawContext): string {
  const bells = colors.bright;
  const tick = mix(DIAL, colors.main, 0.75);
  return `${stroked('M0-25V-34', BRASS, 2.6)}<rect x="-5.4" y="-37" width="10.8" height="6" rx="2.8" fill="${BRASS}"/>
  ${bellOnPost(-35, bells)}${bellOnPost(35, bells)}
  <circle r="26.4" fill="${body}"/><circle data-flat="1" r="21" fill="${mix(body, colors.dark, 0.34)}"/><circle data-flat="1" r="19.8" fill="${DIAL}"/>
  <g data-flat="1">${stroked('M0-17.4V-16M17.4 0H15.6M-17.4 0H-15.6M0 17.4V15.6', tick, 2.2)}
  ${stroked('M0 0V-13.4', colors.dark, 2)}${stroked('M0 0L-4.6-8', colors.dark, 2.8)}<circle r="2.1" fill="${colors.bright}"/>
  ${closedEyes(0, 3.6, 9.6, 17, colors.dark)}${cheek(-12.2, 10.4, 2.5, colors.bright)}${cheek(12.2, 10.4, 2.5, colors.bright)}${smile(0, 10, 6.8, colors.dark)}</g>`;
}

const foot = (x: number, turned: number): string =>
  `<g transform="translate(${x} -.4) rotate(${turned})">${filled('M-3-14V-3C-3-1.2-1.6 0 0 0S3-1.2 3-3V-14Z', BRASS)}</g>`;

const standingClock = (context: DrawContext): string =>
  `${foot(-20.4, 30)}${foot(20.4, -30)}<g transform="translate(0 -33) rotate(-7) scale(1.04)">${clock(context)}</g>`;

const largeClock = (context: DrawContext): string => `<g transform="translate(0 -31) rotate(-7) scale(1.5)">${clock(context)}</g>`;

const alarmClock: Subject = {
  name: 'Sleepy alarm clock',
  coat: { onLight: '#1FA79B', onDark: '#4FD1C0', closeup: '#1FA79B' },
  standing: { outline: [[-10, -72, 24, -68], [-33, -68, 26, -48], [-28, -48, 28, -22], [-25, -22, 25, 0]], draw: standingClock },
  closeup: { outline: [[-15, -87, 34, -81], [-47, -81, 38, -52], [-40, -52, 40, -14], [-36, -14, 36, 0]], draw: largeClock },
};

export const sleepSubjects: readonly Subject[] = [sloth, alarmClock];
