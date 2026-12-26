/** Two more dogs: a poodle that stands tall in its pompons, and a puppy that bows down to ask for a game. */
import { WHITE, luminance, mix, shadingFor } from '../../drawing/colors';
import { eye, eyes } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';

/** A patch in the coat: the same shape in another color, visible in one region only. So light and shade run on across it. */
const patch = (region: string, shape: string, color: string) => `<g style="clip-path:path('${region}') view-box">${filled(shape, color)}</g>`;

// ── The poodle ──

/** A pompon: small round curls all around an ellipse. */
function pompon(x: number, y: number, across: number, up: number, curls: number, turned = 0): string {
  const at = (i: number) => {
    const angle = turned + ((i + 0.1 * Math.sin(i * 2.4)) * 2 * Math.PI) / curls;
    return [x + across * Math.cos(angle), y + up * Math.sin(angle)] as const;
  };
  const arcs = Array.from({ length: curls }, (_, i) => {
    const [from, to] = [at(i), at(i + 1 === curls ? 0 : i + 1)];
    const r = round2(Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.56);
    return `A${r} ${r} 0 0 1 ${round2(to[0])} ${round2(to[1])}`;
  });
  const [startX, startY] = at(0);
  return `M${round2(startX)} ${round2(startY)}${arcs.join('')}Z`;
}

const POODLE_HEAD =
  'M-12-64C-18-66-24-65-27.4-61.4C-31-60.6-36.4-59.2-40-57C-42.6-55.4-42.4-52.4-39.6-51.6C-34-50-27-49.2-21-49.6C-14-50-10-54-10-59Z';
const POODLE_TORSO = 'M-6-44C2-42.4 8-42.6 14-41.6C21.6-40.4 24.6-34 23-27C21.4-21 20.6-17 20.6-11H14.6C14-17 10.4-20.6 7.4-25C2-24-2-24.4-6-26Z';

/** Neck, mane, collar, head and ears. */
function poodleFront({ body, colors }: DrawContext): string {
  const ear = mix(body, '#D29A66', 0.34);
  const mouth = luminance(body) < 0.1 ? mix(body, WHITE, 0.72) : colors.dark; // a black poodle smiles too
  return `${filled('M-21-54C-19-48-19-44-20-40H-4C-5-46-6-50-8-54Z', body)}${filled(pompon(-6.4, -35.4, 11.8, 11.4, 9, 0.2), body)}${filled(pompon(-14, -35.6, 8, 8.2, 8, 0.5), body)}
  ${filled('M-20.6-49.6C-15-46.8-9-47-4.8-49.2L-4.2-44.6C-9-42-15.4-42-20-44.8Z', colors.chart)}
  ${filled(POODLE_HEAD, body)}${filled(pompon(-17, -66, 10, 8.4, 8, 0.4), body)}${filled(pompon(-9.4, -54.4, 5.6, 9.4, 8, 0.1), ear)}
  <g data-flat="1">${filled('M-42.4-55.4C-42.4-58-40-58.6-38-58C-36-57.4-36-54.8-38-53.8C-40-52.8-42.4-53.4-42.4-55.4Z', colors.dark)}
  ${stroked('M-38.4-52.6C-35.4-50.8-31.4-51-29-53.8', mouth, 1.1)}</g>${eye(-25.4, -58.2, 7.6, { pupil: colors.dark })}`;
}

function poodle(context: DrawContext): string {
  const { body, colors } = context;
  const far = mix(body, colors.dark, 0.2);
  const foot = (x: number, color: string) =>
    `<g transform="translate(${x} 0)">${filled('M-8.4 0C-8.6-3-6-4.6-3-4.6C1-4.6 3-3 2.8 0Z', color)}${filled(pompon(0, -9.8, 4.8, 5, 6, 0.3), color)}</g>`;
  return `<g data-flat="1">${filled('M-17.8-28H-12.2V-8H-17.8ZM6.4-28H12V-8H6.4Z', far)}${foot(-15, far)}${foot(9.2, far)}
  ${stroked('M20-37C24-41 26-46 26.6-53', body, 3.6)}</g>${filled(pompon(26.8, -59.4, 6.4, 6.4, 7, 0.2), body)}
  ${filled(POODLE_TORSO, body)}<g data-flat="1">${filled('M-9.4-28H-3.8V-8H-9.4Z', body)}</g>${foot(-6.6, body)}${foot(17.6, body)}
  ${poodleFront(context)}`;
}

/** Close-up: head and mane. */
const largePoodle = (context: DrawContext) => `<g transform="translate(39 68) scale(2.05)">${poodleFront(context)}</g>`;

const poodleSubject: Subject = {
  name: 'Poodle',
  coat: { onLight: '#FFF7EE', onDark: '#FFF7EE', closeup: '#E3A274' },
  standing: { outline: [[-28.5, -76.5, -5, -57], [-42.5, -62.5, -2, -44], [-24, -47, 7.5, 0], [0, -44, 24, 0], [18, -67.5, 35, -36]], draw: poodle },
  closeup: { outline: [[-19.5, -88.5, 29, -49], [-48.5, -60.5, 35, -33], [-9, -34, 54, 0]], draw: largePoodle },
};

// ── The puppy that asks for a game ──

const BOWING_BODY =
  'M17-3C17-4.6 19.5-5.6 22-6C21-11 14-13 11.5-18C8-14 5-8.4 1-3.4C-.6-1.2-2.6 0-5 0H-39.6C-45 0-44.4-7.8-38-8.4C-32-9-28-9.4-24.4-9.8L-26-14' +
  'C-22-26-12-28-4-32C4-36 12-42 22-42C31-42 35-34 34-26C33.4-20 30-16 30-10C30-6 31-3 30-1Q29.6 0 28 0H18.4C17 0 16.6-1.6 17-3Z';
const WAGGING_TAIL = 'M23-37C31-39 34-46 33.6-54C33.4-57.6 37.4-58.6 38.6-55C41.4-46 37-35.6 28-32Z';

const PUPPY_HEAD = 'M-15-2.4C-15.2-10.6-9-15.4 0-15.4S15.2-10.6 15-2.4C14.8 4.6 11.2 7.4 9.2 10.4C7 13.8 3.6 14.8 0 14.8S-7 13.8-9.2 10.4C-11.2 7.4-14.8 4.6-15-2.4Z';
const PUPPY_EAR = 'M-8.4-14.6C-13.6-17.4-20.4-14-22-7C-23.2-1-22.6 4.8-19 6.4C-15.4 7.8-13.9 3-13.2-2C-12.6-5.6-11.2-8.4-8.2-11.4C-7-12.6-7.2-14-8.4-14.6Z';

const paleOf = (body: string) => mix(body, WHITE, 0.65);

function puppyHead({ body, colors }: DrawContext): string {
  const ear = mix(body, colors.dark, 0.24);
  return `${filled(PUPPY_HEAD, body)}
  <g data-flat="1">${filled('M0-1C2.4-1 3.4 1.8 6.4 4C10 7 8 13.6 0 13.6S-10 7-6.4 4C-3.4 1.8-2.4-1 0-1Z', paleOf(body))}</g>
  ${eyes(0, -2.4, 8.4, 14.6, { pupil: colors.dark })}
  <g data-flat="1">${filled('M.2 9.2C1.6 10.4 3.6 10.4 5 9C6.4 12.6 5.6 16.4 3 16.4C.4 16.4-.6 12.6 .2 9.2Z', colors.bright)}
  ${filled('M-3.6 3C-3.6 1-1.8 .6 0 .6S3.6 1 3.6 3C3.6 5.2 1.4 6.8 0 6.8S-3.6 5.2-3.6 3Z', colors.dark)}
  ${stroked('M0 6.8V8.2M-5.4 8.4C-4 10.6-1 10.4 0 8.2C1 10.4 4 10.6 5.4 8.4', colors.dark, 1.1)}</g>
  ${filled(PUPPY_EAR, ear)}<g transform="scale(-1 1)">${filled(PUPPY_EAR, ear)}</g>`;
}

const headInPlace = (context: DrawContext) => `<g transform="translate(-20.4 -25.8) rotate(-6)">${puppyHead(context)}</g>`;

function bowingBody({ body, colors }: DrawContext): string {
  const far = mix(body, colors.dark, 0.24);
  const pale = paleOf(body);
  return `<g data-flat="1">${filled('M8-20C10-14 13-11 13-6C10.4-5.6 8.4-4.4 8.4-3C8-1.4 8.6 0 10 0H17.6C20-3 23-6 23-9L24-16Z', far)}${filled('M-12-10C-20-11-28-11.4-33-11C-39.4-10.4-40-3-34.6-3H-12Z', far)}</g>
  ${filled(WAGGING_TAIL, body)}${patch('M28-62H44V-48C39-46 35-47.4 30-50Z', WAGGING_TAIL, pale)}${filled(BOWING_BODY, body)}${patch('M-50-12H-34C-32.4-8-32.4-4-34 2H-50Z', BOWING_BODY, pale)}
  <g data-flat="1">${stroked('M-42-3.1H-39.4M-41.4-5.7L-38.8-5.9', far, 1)}</g>`;
}

const bowingPuppy = (context: DrawContext) => bowingBody(context) + headInPlace(context);

/** Close-up: the face comes near, rump and tail stay up behind it, and both paws hang over the line with a white rim. */
const LARGE_BACK = 'M-10-36C4-44 18-62 36-62C50-62 57-50 56-36C55.4-24 50-14 51 8H-48C-46-8-40-18-30-26Z';
const LARGE_TAIL = 'M34-57C45-59 49.4-66 48.6-74C48.2-80 54.8-81.4 56.6-76C60-64 54-51 42-46Z';
const LARGE_PAW = 'M-10-2C-10.8-9-6.4-11.6 0-11.6S10.8-9 10-2C9.6 4.8 5.8 6 0 6S-9.6 4.8-10-2Z';

const largeRump = ({ body, colors }: DrawContext) =>
  `${filled(LARGE_TAIL, body)}${patch('M44-84H64V-69C58-66.4 51-67 44-70Z', LARGE_TAIL, paleOf(body))}${filled(LARGE_BACK, body)}
  <g data-flat="1">${stroked('M34 8C30.6-11 36-29.6 48.6-28.4', shadingFor(colors)(body)[1] ?? body, 2)}</g>`;

function largePuppyFront(context: DrawContext): string {
  const { body, colors } = context;
  const pale = paleOf(body);
  const paw = (x: number) => `<g transform="translate(${x} 0)"><path data-flat="1" d="${LARGE_PAW}" fill="${WHITE}" stroke="${WHITE}" stroke-width="3.2"/>${filled(LARGE_PAW, pale)}
  <g data-flat="1">${stroked('M-3.6 4.6V.6M3.6 4.6V.6', mix(body, colors.dark, 0.24), 1.4)}</g></g>`;
  return `${paw(-46)}${paw(12)}<g transform="translate(-18 -28.4) rotate(-6) scale(1.8)">${puppyHead(context)}</g>`;
}

const puppy: Subject = {
  name: 'Playful puppy',
  coat: { onLight: '#E39A3E', onDark: '#F0B45E', closeup: '#DE9440' },
  standing: { outline: [[-43.5, -43.5, 3, -9], [23, -58, 40, -32], [-4, -43, 34.5, 0], [-44, -13, 10, 0]], draw: bowingPuppy, largest: 1.24 },
  closeup: { outline: [[-58.5, -56.5, 31, 0], [22, -63, 56.5, 0], [42, -80, 58, -45]], draw: largeRump, drawFront: largePuppyFront },
};

export const dogsSubjects: readonly Subject[] = [poodleSubject, puppy];
