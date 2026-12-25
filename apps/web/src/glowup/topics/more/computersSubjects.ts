/** Two more subjects for computers and data: a robot dog and a computer mouse. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { metal, pillow } from './computers';

// ── A robot dog ──

const BLUE = '#4A8FE0';
const FOOT = 'M5.6 0C6.8 0 7-.8 6.8-1.9C6.1-5 3.8-6.6 .4-6.6C-3.4-6.6-5.8-4.6-6.2-1.8C-6.4-.6-6 0-5 0Z';

/** One leg: its motor at the hip, the knee, the foot. All four knees bend backward, as on real robot dogs. */
const leg = (x: number, limb: string, joint: string, bolt: string | null) => `<g transform="translate(${x} 0)">
  <g data-flat="1">${stroked('M5.4-13L1-4', joint, 4.6)}</g>
  <path d="M-5.6-24.6C-5.6-28-3.2-30 0-30C3.4-30 5.4-28 6-24.6L9-14C9.6-11.6 8-9.4 5.6-9.4C3.8-9.4 2.6-10.4 1.8-12.2Z" fill="${limb}"/>${filled(FOOT, limb)}
  ${bolt ? `<g data-flat="1"><circle cx=".2" cy="-24.4" r="4.2" fill="${joint}"/><circle cx=".2" cy="-24.4" r="1.6" fill="${bolt}"/></g>` : ''}</g>`;

/** One ear stands up, the other hangs from its hinge. */
function dogHead(context: DrawContext): string {
  const { body, colors } = context;
  const eyeShade = shadingFor(colors)(WHITE)[1];
  return `${filled('M-29-62C-31.6-69.6-30.8-77-27.2-77C-22.8-77-18.4-71-16.4-63Z', colors.bright)}
  <path d="${pillow(-15, -54.6, 18, 13.4)}" fill="${body}"/>
  <path data-flat="1" d="${pillow(-17, -57.6, 14.2, 7.8, 0.86)}" fill="${colors.dark}"/>
  ${eyes(-17.4, -56.6, 11, 14.2, { pupil: colors.dark, shade: eyeShade })}
  <path d="${pillow(-23, -44.6, 11, 6.6)}" fill="${mix(body, WHITE, 0.64)}"/>
  <path data-flat="1" d="${pillow(-26, -48.4, 4, 2.6, 0.7)}" fill="${colors.dark}"/>${smile(-24.6, -43, 7, colors.dark)}
  ${filled('M-5-63.4C-5-67-2.4-69.6 1.2-69.6C8-69.6 12-63 12.4-55C12.7-48 11-42.6 7.2-42.6C3-42.6 2.8-48.4 1.2-53.4C0-57.2-5-58.6-5-63.4Z', colors.bright)}<circle data-flat="1" cx=".8" cy="-63.4" r="2.3" fill="${metal(context)}"/>`;
}

/** Three bars on its flank say how full its battery is. */
const batteryGauge = ({ colors }: DrawContext) =>
  `<g data-flat="1"><path d="${pillow(6.6, -28.6, 7.8, 4.2, 0.86)}" fill="${colors.dark}"/>${stroked('M2.6-30.2V-27M6.6-30.2V-27M10.6-30.2V-27', colors.main, 2.2)}</g>`;

/** The collar bends around the neck, its tag in front. */
const collar = ({ colors }: DrawContext) =>
  `<g data-flat="1" transform="translate(-6.8 -38.4) rotate(-15)"><path d="M-6.8-2.4C-2.4-.8 2.4-.8 6.8-2.4L7.2 1.2C2.6 3.2-2.6 3.2-7.2 1.2Z" fill="${colors.bright}"/><circle cx="-1.4" cy="4.4" r="2.7" fill="${colors.main}"/></g>`;

function standingDog(context: DrawContext): string {
  const { body, colors } = context;
  const joint = metal(context);
  const far = mix(body, colors.dark, 0.3);
  const farJoint = mix(joint, far, 0.35);
  return `<g data-flat="1">${stroked('M25-30C33-31 36.4-38 34.8-46', joint, 2.6)}</g><circle cx="34.6" cy="-48.6" r="4" fill="${colors.bright}"/>
  ${leg(-18, far, farJoint, null)}${leg(12.4, far, farJoint, null)}
  <g data-flat="1">${stroked('M-5-32L-9-46', joint, 11, 'butt')}</g>
  <path d="${pillow(5.6, -27.4, 22.4, 9.2, 0.84)}" fill="${body}"/>${batteryGauge(context)}
  ${leg(-9.4, body, joint, colors.main)}${leg(20.4, body, joint, colors.main)}
  ${collar(context)}
  <g transform="translate(0 -2) rotate(-5 -16 -52)">${dogHead(context)}</g>`;
}

/** Its head, twice as large, looks over the line … */
const largeDog = (context: DrawContext) =>
  `<g data-flat="1">${stroked('M8-22L13 2', metal(context), 26, 'butt')}${stroked('M-14-2.4C4-1.2 16-2.2 27.2-6.6', context.colors.bright, 6.4, 'butt')}</g><g transform="translate(28 75) scale(2) rotate(-7 -16 -52)">${dogHead(context)}</g>`;

/** … and both paws rest on it. */
const pawsOnTheLine = ({ body, colors }: DrawContext) =>
  [-51, 36].map((x) => `<g transform="translate(${x} -2)"><path d="${pillow(0, 0, 11, 7.6, 0.7)}" fill="${body}"/><g data-flat="1">${stroked('M-3.6 1V6.6M3.6 1V6.6', colors.dark, 1.8)}</g></g>`).join('');

const robotDog: Subject = {
  name: 'Robot dog',
  coat: { onLight: BLUE, onDark: BLUE, closeup: BLUE },
  standing: { outline: [[-32.1, -78, -22, -73.5], [-33.3, -73.5, 12.3, -53], [-33.3, -53, 38.6, -39], [-18, -39, 36.1, -30], [-24.2, -30, 29.5, 0]], draw: standingDog },
  closeup: { outline: [[-37.6, -76, -17, -68.5], [-37.6, -68.5, 46.9, -55.5], [-38.9, -55.5, 52.5, -10], [-62, -10, 47, 0]], draw: largeDog, drawFront: pawsOnTheLine },
};

// ── A computer mouse ──

const LILAC = '#B79CF0';
const MOUSE = 'M0-62C13-62 21-54.4 22.6-40C23.8-29 24.6-20.6 22.8-12.6C20.8-3.8 13 0 0 0C-13 0-20.8-3.8-22.8-12.6C-24.6-20.6-23.8-29-22.6-40C-21-54.4-13-62 0-62Z';
/** The seam between the buttons and the hand rest; its ends follow the edge. */
const SEAM = 'M-22.8-37.8C-15-34-8-32.7 0-32.7C8-32.7 15-34 22.8-37.8L23-36C15-32.4 8-31.1 0-31.1C-8-31.1-15-32.4-23-36Z';
/** Both buttons, down to the seam. */
const BUTTONS = 'M0-62C13-62 21-54.4 22.6-40L22.9-37.2C15-33.4 8-32 0-32C-8-32-15-33.4-22.9-37.2L-22.6-40C-21-54.4-13-62 0-62Z';

/** The mouse stands on its wide end, so its buttons are a cap above its face. */
function mouse(context: DrawContext): string {
  const { body, line, colors } = context;
  const seam = mix(body, colors.dark, 0.34);
  const eyeShade = shadingFor(colors)(WHITE)[1];
  return `<path data-flat="1" d="M-3.4-60.4L-2.2-65.8Q-2-66.6-1.2-66.6H1.2Q2-66.6 2.2-65.8L3.4-60.4Z" fill="${seam}"/>${filled(MOUSE, body)}${filled(BUTTONS, mix(body, WHITE, 0.62))}
  <g data-flat="1">${filled(SEAM, seam)}${stroked('M0-61.6V-32', seam, 1.5, 'butt')}<rect x="-4.8" y="-56" width="9.6" height="17" rx="4.8" fill="${colors.dark}"/><rect x="-2.6" y="-53.2" width="5.2" height="11.4" rx="2.4" fill="${colors.bright}"/>${stroked('M-1.5-49.7H1.5M-1.5-45.3H1.5', colors.dark, 1.2, 'butt')}</g>
  ${eyes(-1.6, -18.6, 13.6, 19, { pupil: colors.dark, shade: eyeShade })}${smile(-1.6, -8.4, 8, line)}`;
}

/** The end that goes into a computer, 12 units long. It points down. */
const usbPlug = ({ colors }: DrawContext, place: string, housing: string) =>
  `<g transform="${place}"><rect x="-2.6" y="5" width="5.2" height="7" rx=".5" fill="${mix(colors.dark, WHITE, 0.45)}"/><path d="M-1.9 8.6H-.7V10.2H-1.9ZM.7 8.6H1.9V10.2H.7Z" fill="${WHITE}"/><path d="M-1.6 0H1.6L3.4 2.4V6Q3.4 7 2.4 7H-2.4Q-3.4 7-3.4 6V2.4Z" fill="${housing}"/></g>`;

/** The cable falls behind the mouse and hangs down the sheet's margin. */
function standingMouse(context: DrawContext): string {
  const { colors, reach, hang } = context;
  // Beside a logo the margin is too far away: there the cable ends on the ledge, and its plug has to stand out from the banner.
  const nearMargin = reach <= 44;
  const x = nearMargin ? Math.max(34, reach) : 36;
  const end = nearMargin ? Math.min(12, hang - 12) : -12;
  const cable = `M-6.8-64C-7.6-72-1-76.4 7-75.4C24-73 22-54 28-41C32-32 ${x}-26 ${x}-14V${end}`;
  return `<g data-flat="1">${stroked(cable, colors.bright, 2.8)}${usbPlug(context, `translate(${x} ${end})`, nearMargin ? colors.dark : metal(context))}</g><g transform="rotate(-6)">${mouse(context)}</g>`;
}

/** In the Close-up it is seen from behind and below: a dome with the buttons on its crest. */
const DOME = 'M0-68C23-68 36-58 40.4-42C43.6-30 45-13 44 8H-44C-45-13-43.6-30-40.4-42C-36-58-23-68 0-68Z';
const DOME_BUTTONS = 'M0-68C23-68 36-58 40.4-42L41-39.6C28-35.4 14-33.6 0-33.6C-14-33.6-28-35.4-41-39.6L-40.4-42C-36-58-23-68 0-68Z';
const DOME_SEAM = 'M-40.8-40.4C-28-36.2-14-34.4 0-34.4C14-34.4 28-36.2 40.8-40.4L41.4-38C28-33.8 14-32 0-32C-14-32-28-33.8-41.4-38Z';

function largeMouse(context: DrawContext): string {
  const { body, line, colors } = context;
  const seam = mix(body, colors.dark, 0.34);
  const eyeShade = shadingFor(colors)(WHITE)[1];
  return `<g data-flat="1">${stroked('M-8-64C-8-74 2-77.6 14-75.4C36-71.4 42-54 47.4-40C52-28 60-21 57-10.6C55-4.6 51-3.4 47-3.4', colors.bright, 4)}</g>
  <g transform="rotate(-4)">${filled(DOME, body)}${filled(DOME_BUTTONS, mix(body, WHITE, 0.62))}
  <g data-flat="1">${filled(DOME_SEAM, seam)}${stroked('M0-67.6V-33', seam, 2.4, 'butt')}<rect x="-8" y="-63" width="16" height="23" rx="8" fill="${colors.dark}"/><rect x="-4.4" y="-59" width="8.8" height="15" rx="4" fill="${colors.bright}"/>${stroked('M-2.6-54.2H2.6M-2.6-48.8H2.6', colors.dark, 1.9, 'butt')}</g>
  ${eyes(-2.4, -18, 21.4, 32, { pupil: colors.dark, shade: eyeShade })}${smile(-2.6, -8, 11, line)}</g>`;
}

/** Its cable comes around and lies along the line like a tail. */
const cableOnTheLine = (context: DrawContext) =>
  `<g data-flat="1">${stroked('M47-3.4H38C20-3.4 10 2.4-7 2.4C-24 2.4-30-3-44-3', context.colors.bright, 4)}${usbPlug(context, 'translate(-42 -3) rotate(90) scale(1.3)', context.colors.dark)}</g>`;

const computerMouse: Subject = {
  name: 'Computer mouse',
  coat: { onLight: 'chart', onDark: LILAC, closeup: 'chart' },
  standing: { outline: [[-6.3, -77, 17.7, -71.5], [-10.1, -71.5, 23.5, -61], [-24.7, -61, 26.8, -48.5], [-26.7, -48.5, 32.6, -35.5], [-26.7, -35.5, 41.4, 0]], draw: standingMouse },
  closeup: { outline: [[-9.5, -78.5, 34.1, -67.5], [-34.5, -67.5, 42.6, -56], [-43.4, -56, 50.3, -38], [-45.1, -38, 59.6, -7.5], [-57.6, -7.5, 57.8, 0]], draw: largeMouse, drawFront: cableOnTheLine },
};

export const computersSubjects: readonly Subject[] = [robotDog, computerMouse];
