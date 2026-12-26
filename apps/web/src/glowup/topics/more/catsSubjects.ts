/** Two more cats: a calico that walks by with its tail up, and a kitten that holds on to a ball of yarn. */
import { WHITE, alike, luminance, mix, shadingFor } from '../../drawing/colors';
import { eyes } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { yarnBall } from '../cats';

const PINK = '#F08A7B';
const CREAM = '#FFF3E2';
const GINGER = '#EC8A36';

/** A patch in the coat: the same shape in another color, visible in one region only. So light and shade run on across it. */
const patch = (region: string, shape: string, color: string) => `<g style="clip-path:path('${region}') view-box">${filled(shape, color)}</g>`;

// ── The walking calico ──

const CALICO_HEAD =
  'M-17.5 1C-17.8-4-16.6-8-16.4-12C-16.3-16-17.2-20-16.6-24.4C-16.3-26.4-14.4-26.8-13-25.4C-10-22.4-7.6-19-5.6-15' +
  'C-2-15.9 2-15.9 5.6-15C7.6-19 10-22.4 13-25.4C14.4-26.8 16.3-26.4 16.6-24.4C17.2-20 16.3-16 16.4-12' +
  'C16.6-8 17.8-4 17.5 1C17 9.4 9.6 14 0 14C-9.6 14-17 9.4-17.5 1Z';

const slateOf = ({ body, colors }: DrawContext) => mix(body, colors.dark, 0.76);

function calicoHead(context: DrawContext): string {
  const { body, colors } = context;
  const ginger = alike(body, GINGER);
  const pale = luminance(body) > 0.6; // any other coat gets a white blaze, so the mouth shows
  const eye = (x: number) =>
    `<g transform="translate(${x} 0) scale(1.08)"><path d="M-4.8 .5C-3.7-4.9 3.7-4.9 4.8 .5C3.3 4.1-3.3 4.1-4.8 .5Z" fill="#DDEB8E"/><ellipse cx="-1.1" cy="-.1" rx="1.6" ry="3" fill="${colors.dark}"/><circle cx="-1.7" cy="-1.4" r=".7" fill="${WHITE}"/></g>`;
  return `${filled(CALICO_HEAD, body)}
  ${ginger ? '' : patch('M-22-30H-4.6C-2.4-20-1.8-12-3-6C-4.6 1-9 5.6-14 6.6L-22 7Z', CALICO_HEAD, GINGER)}${patch('M22-30H4.6C2.8-20 2.2-12 3.8-5.4C5.6 1 10 4 15 4.4L22 4Z', CALICO_HEAD, slateOf(context))}
  <g data-flat="1">${filled('M-13.9-14.4C-14-17.4-13.8-19.6-13.5-22C-11.4-19.8-9.6-17.4-8.2-14.8C-10.4-15-12.2-15-13.9-14.4ZM13.9-14.4C14-17.4 13.8-19.6 13.5-22C11.4-19.8 9.6-17.4 8.2-14.8C10.4-15 12.2-15 13.9-14.4Z', PINK)}
  ${pale ? '' : filled('M0-9C1.4-4 2.4 0 4.6 3C7.6 7.4 6.4 12.4 0 12.4C-6.4 12.4-7.6 7.4-4.6 3C-2.4 0-1.4-4 0-9Z', WHITE)}
  ${eye(-8)}${eye(8)}
  ${filled('M-2.3 4.4C-1.1 3.6 1.1 3.6 2.3 4.4C2.1 6.2 .9 7.1 0 7.1C-.9 7.1-2.1 6.2-2.3 4.4Z', PINK)}
  ${stroked('M0 7.1V8.6C-.9 10-2.9 10-3.7 8.8M0 8.6C.9 10 2.9 10 3.7 8.8', colors.dark, 1)}</g>`;
}

const WALKING_BODY =
  'M-20-38C-24-31-24.6-24-22-18.6C-19-13.6-13-12.6-6-13.2C-1.4-13.6 2.6-13.8 6.4-14.2C9.4-14.4 10.4-11 15.4-6.6' +
  'C14.6-4.4 12.6-3.8 10.8-3C8.8-2.2 8.8 0 10.8 0H17C18.6 0 19-1 19.2-2.4C19.6-5 20.4-6.4 21.6-8.4C24-13 29-17 29.4-26' +
  'C29.6-33 27-36.6 22-38C15-39.4 7-37.4 0-37.2H-12Z';
const FAR_HIND_LEG =
  'M27-24C30-19 34-14.6 37.2-11.2C38.4-9.8 38-8.6 37.2-7.4C36-5.2 35.6-3 35.4-1.4Q35.2 0 33.8 0H27.4C25.8 0 25.8-2.2 27.2-2.9' +
  'C29.4-4 31-5.4 31.6-7.4C28-9.6 20-12 15-17Z';
const FAR_FRONT_LEG = 'M-16-16C-15.6-10-15.4-7-15.8-3.8C-17.6-3.6-19.2-2-18.6-.8Q-18.2 0-17.2 0H-9.4Q-8.4 0-8.4-1.2C-8.6-6-7.6-10-6-15Z';
const RAISED_LEG =
  'M-26-31C-26.2-27-26.6-24.2-29-22.6C-31.4-21.2-34-20.6-35.4-18.2C-37.4-15-38.2-12.2-37.8-9.4C-37.3-6.4-32.8-6-31.8-8.6' +
  'C-31.2-10.4-30.8-12.2-29.2-13.6C-24.8-12.8-18.6-12.8-14.4-16.4C-11-19.6-9.6-25-9.6-31Z';
const QUESTION_TAIL =
  'M27.6-32C27.6-38.6 28.4-43 31.4-47C35.4-52.6 37-58 35.4-63.6C33.4-70 27.6-73.2 21.6-72.2C17-71.4 14.6-68 15.6-64.8' +
  'C16.4-62.6 19.6-62.4 20.6-64.4C21.6-66.4 23.2-67.2 25-66.8C28.4-66 30.6-62.4 29.4-58.4C28.2-54.4 24.4-51 22.8-46C21.6-42 21.4-39 21-34Z';

function walkingBody(context: DrawContext): string {
  const { body } = context;
  const slate = slateOf(context);
  return `${filled(QUESTION_TAIL, slate)}${filled(WALKING_BODY, body)}
  ${patch('M-3-45C-3-34 2-27 9-28C15.6-29 16.6-35 16-45Z', WALKING_BODY, alike(body, GINGER) ? slate : GINGER)}${patch('M20.4-45C18.6-36 20.6-29.4 25-27C28-25.4 31-25 34-25V-45Z', WALKING_BODY, slate)}`;
}

/** The leg that swings forward. */
function raisedLeg({ body, colors }: DrawContext): string {
  return `${filled(RAISED_LEG, body)}<g data-flat="1">${stroked('M-35.8-7.6L-35.6-9.8M-33.4-7.4L-33.2-9.5', mix(body, colors.dark, 0.34), 1)}</g>`;
}

const headInPlace = (context: DrawContext) => `<g transform="translate(-19 -42)">${calicoHead(context)}</g>`;

function walkingCat(context: DrawContext): string {
  const far = mix(context.body, context.colors.dark, 0.2);
  return `<g data-flat="1">${filled(FAR_HIND_LEG, far)}${filled(FAR_FRONT_LEG, far)}</g>${walkingBody(context)}${raisedLeg(context)}${headInPlace(context)}`;
}

/** Close-up: it rests a leg on the line, and the paw hangs over it with a white rim. */
const LARGE_WALK = 'transform="translate(0 29) scale(1.6)"';
const LARGE_LEG =
  'M-38-26C-38.4-16-41-12.8-47-11C-52.6-9.2-57-6.2-58.4-1.4C-59.6 2.8-57.4 6.6-52.4 6.6C-47.6 6.6-46.6 3-45.4 0H-20C-15-3.4-13-14-13.6-26Z';

const largeWalkingCat = (context: DrawContext) => `<g ${LARGE_WALK}>${walkingBody(context)}</g>`;

function largeCalicoFront(context: DrawContext): string {
  const { body, colors } = context;
  const rim = `<g data-flat="1" style="clip-path:path('M-70-2.4H-44.3V12H-70Z') view-box"><path d="${LARGE_LEG}" fill="${WHITE}" stroke="${WHITE}" stroke-width="3.2"/></g>`;
  const toes = `<g data-flat="1">${stroked('M-54.8 5.4V2.2M-50.8 5.4V2.2', mix(body, colors.dark, 0.4), 1.4)}</g>`;
  return `${rim}${filled(LARGE_LEG, body)}${toes}<g ${LARGE_WALK}>${headInPlace(context)}</g>`;
}

const walking: Subject = {
  name: 'Walking cat',
  coat: { onLight: '#FFF9F0', onDark: '#FFF9F0', closeup: 'main' },
  standing: { outline: [[-36.5, -68.5, -1.5, -28], [15, -72.5, 36, -36], [-28, -39, 30, -12], [-38, -24, -20, -6], [-19, -20, 38, 0]], draw: walkingCat },
  closeup: { outline: [[-58.5, -81, -2, -15], [24, -87.5, 58, -29], [-44, -34, 48, 0], [-59.5, -16, -14, 0]], draw: largeWalkingCat, drawFront: largeCalicoFront },
};

// ── The kitten with the ball of yarn ──

const KITTEN_HEAD =
  'M-19 2.4C-19.4-3-17.6-6.8-17.2-10.4C-17-13.6-17.8-16.6-17.4-20C-17.1-22-15.2-22.4-13.8-21.4C-10.8-19.2-8-16.6-5.6-13.4' +
  'C-2-14.4 2-14.4 5.6-13.4C8-16.6 10.8-19.2 13.8-21.4C15.2-22.4 17.1-22 17.4-20C17.8-16.6 17-13.6 17.2-10.4' +
  'C17.6-6.8 19.4-3 19 2.4C18.4 10.4 10 14 0 14C-10 14-18.4 10.4-19 2.4Z';

const yarnColor = ({ onDark, colors }: DrawContext) => (onDark ? colors.bright : colors.chart);

function kittenHead({ body, colors }: DrawContext): string {
  return `${filled(KITTEN_HEAD, body)}<g data-flat="1">
  ${filled('M-14.6-10.6C-14.8-13.2-14.8-15.4-14.4-17.6C-12.2-15.8-10.2-13.8-8.6-11.6C-10.8-11.6-12.8-11.4-14.6-10.6ZM14.6-10.6C14.8-13.2 14.8-15.4 14.4-17.6C12.2-15.8 10.2-13.8 8.6-11.6C10.8-11.6 12.8-11.4 14.6-10.6Z', PINK)}
  ${filled('M0 3.2C2 3.2 3.2 5 5.4 6.4C8 8.2 6.2 12.4 0 12.4C-6.2 12.4-8 8.2-5.4 6.4C-3.2 5-2 3.2 0 3.2Z', CREAM)}
  ${eyes(0, 1.4, 11, 19, { pupil: colors.dark, white: '#FFE08F' })}
  ${filled('M-2 5.4C-1 4.6 1 4.6 2 5.4C1.8 7 .7 7.8 0 7.8C-.7 7.8-1.8 7-2 5.4Z', PINK)}
  ${stroked('M0 7.8V8.8C-.8 10-2.4 10-3.2 9M0 8.8C.8 10 2.4 10 3.2 9', colors.dark, 1)}</g>`;
}

const KITTEN_BODY = 'M10-34C18-29 27-21 27.6-10C27.8-3.4 26 0 21.6 0H-6C-9-8-9-20-6-34Z';
const KITTEN_TAIL = 'M23-8C28-8.4 31-11 30.4-15.4C30-19 27.4-22 28.4-26.4C29.2-29.4 32.6-29.2 32.8-26.2C33-22.8 36-20 36-14.6C36-6.6 30-1.4 22-1Z';
const NEAR_ARM = 'M13-33C15-24 11-16.6 4-14.6C-1-13.2-5-12.6-8.6-13C-13.4-13.6-14-20.2-9-21C-5-21.6-1.4-22.2 0-33Z';
const FAR_ARM = 'M-2-35C-12-35-19-34-24.6-31.4C-29.4-29-28.4-23.6-23.4-24C-17-24.6-10-24-2-20Z';

const FARTHEST_MARGIN = 48; // beside a logo the margin is farther away than the thread should run

/** The thread runs on behind the kitten and falls down the margin. */
function thread(context: DrawContext): string {
  const { reach, hang } = context;
  const color = yarnColor(context);
  if (reach > FARTHEST_MARGIN) return stroked('M-16-.9H31C37-.9 38-6 34.4-6S32-.9 37.6-.9H42', color, 1.7);
  const at = (across: number, down: number) => `${round2(reach + across)} ${round2(down * hang)}`;
  const bends = `C${at(0.4, 0.42)} ${at(-1.8, 0.42)} ${at(-1.8, 0.58)}S${at(0.6, 0.8)} ${at(0.2, 0.95)}`;
  return stroked(`M-16-.9H${round2(reach - 5)}C${round2(reach - 1.6)}-.9 ${round2(reach + 0.4)} .4 ${at(0.4, 0.22)}${bends}`, color, 1.7);
}

const kittenBody = ({ body, colors }: DrawContext) => `${filled(KITTEN_TAIL, body)}${filled(KITTEN_BODY, body)}
  <g data-flat="1">${stroked('M5.8-2V-6C5-14.6 12-21 20-18.6', shadingFor(colors)(body)[1] ?? body, 1.6)}</g>`;

/** The ball, both arms around it and the head. */
function ballAndFace(context: DrawContext): string {
  const { body } = context;
  const paw = (region: string, arm: string) => patch(region, arm, CREAM);
  return `<g transform="translate(-19.5 -15)">${yarnBall(yarnColor(context))}</g>
  ${filled(FAR_ARM, body)}${paw('M-40-40H-20.4C-18.4-32-18.4-28-20-20H-40Z', FAR_ARM)}
  ${filled('M-10-34C-11-28-10.4-23.4-7.4-20.6C-2-18 4-23 4-34Z', CREAM)}
  ${filled(NEAR_ARM, body)}${paw('M-20-26H-5.6C-3.8-19-4-14-5.4-8H-20Z', NEAR_ARM)}
  <g data-flat="1">${stroked('M-11.7-18.4H-9.6M-11.4-15.8H-9.4M-26.6-28.8L-24.6-29M-26.4-26.4L-24.4-26.6', mix(body, CREAM, 0.35), 1)}</g>
  <g transform="translate(-1 -42)">${kittenHead(context)}</g>`;
}

const kittenWithYarn = (context: DrawContext) =>
  `${thread(context)}${kittenBody(context)}${filled('M0-1.2C-.6-4.6 2-6.2 5.4-6.2H13C16.4-6.2 17.4 0 13 0H1.4Q.2 0 0-1.2Z', CREAM)}${ballAndFace(context)}`;

/** Close-up: it crouches behind the line, and the ball it holds hangs over it with a white rim. */
const CROUCHING_BODY = 'M6-44C24-50 43-45 49-27C52-17 51-5 48 8H-24V-30Z';
const TAIL_UP = 'M36-38C44-43 47.4-51 46-61C45.4-67 51.6-69 53.6-63.6C57.4-51 55-37 44-27Z';
const LARGE_FAR_ARM = 'M-14-36C-28-38-40-37.4-47-34C-54.4-30.4-52.8-21.4-45-22C-35-22.8-26-22-14-16Z';
const LARGE_NEAR_ARM = 'M14-22C15-9 5-2-8-.7C-14-.1-20 .1-25-.1C-33.6-.7-34.2-12-26-13.2C-21-14-17-16-15-24Z';

const crouchingKitten = ({ body }: DrawContext) => `${filled(TAIL_UP, body)}${filled(CROUCHING_BODY, body)}`;

function largeBallAndFace(context: DrawContext): string {
  const { body } = context;
  const toes = stroked('M-49.6-30.8L-46-31.2M-49-26.6L-45.6-27M-30.6-8H-27M-30-4.2H-26.6', mix(body, CREAM, 0.35), 1.6);
  return `<circle data-flat="1" cx="-38" cy="-12.6" r="20.8" fill="${WHITE}"/><g transform="translate(-38 -12.6) scale(1.27)">${yarnBall(yarnColor(context))}</g>
  ${filled(LARGE_FAR_ARM, body)}${patch('M-60-44H-38.6C-35.6-34-36-26-38-14H-60Z', LARGE_FAR_ARM, CREAM)}
  ${filled(LARGE_NEAR_ARM, body)}${patch('M-40-20H-20.6C-18-12-18.4-6-20 6H-40Z', LARGE_NEAR_ARM, CREAM)}<g data-flat="1">${toes}</g>
  <g transform="translate(4 -37) scale(1.9)">${kittenHead(context)}</g>`;
}

const kitten: Subject = {
  name: 'Kitten with yarn',
  coat: { onLight: '#7D4E38', onDark: '#C7D1DC', closeup: '#8A5A42' },
  standing: { outline: [[-20.5, -64, 18.5, -28], [-35, -34, 0, 0], [-10, -34, 28, 0], [22, -29.5, 36.5, 0]], draw: kittenWithYarn },
  closeup: { outline: [[-32.5, -79, 40.5, -10], [-57.5, -38, -14, 0], [-14, -47, 51.5, 0], [42, -67.5, 55.5, -25]], draw: crouchingKitten, drawFront: largeBallAndFace },
};

export const catsSubjects: readonly Subject[] = [walking, kitten];
