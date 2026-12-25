/** Two more subjects for the topic `learning`: a mouse that reads and a globe on its stand. */
import { WHITE, alike, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import type { LookColors } from '@postr/shared';

const gaze = (colors: LookColors) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

// ── The globe ──

const [MEADOW, SAND, ICE] = ['#9BD483', '#FFDFA3', '#F2F8FF'];

// The coasts as they look from high above the Atlantic, on the equator at 29 degrees west, on a ball with a radius of 26. North is up.
const AMERICAS =
  'M-11.4-23.3Q-13.7-20.8-13.3-20.5Q-13-20.3-10.4-21.9Q-7.8-23.6-7-23.5Q-6.2-23.4-5.8-21.9Q-5.5-20.5-7.8-19.3Q-10.2-18.1-11.9-17.6' +
  'Q-13.6-17.1-15-15.6Q-16.5-14.2-17.1-12.2Q-17.8-10.2-18.6-11.3Q-19.4-12.4-20.3-12.5Q-21.2-12.6-22.2-10.3Q-23.1-8-22.1-7.8' +
  'Q-21.1-7.6-20.9-5.8Q-20.8-4.1-19.7-5Q-18.5-5.8-16.2-5.8Q-13.8-5.8-12-4.3Q-10.1-2.7-6.6-1.4Q-3.2 0-2 1.8Q-.9 3.6-2.4 5' +
  'Q-3.9 6.3-4.3 8.2Q-4.6 10.2-6.4 11.2Q-8.2 12.2-8.8 14.1Q-9.3 16-10.4 16.9Q-11.4 17.7-10 19.6Q-8.5 21.6-9.5 21.7Q-10.4 21.8-12.1 19.9' +
  'Q-13.9 18.1-14.7 15.5Q-15.5 13-15.9 10.5Q-16.2 8-17.9 6.7Q-19.5 5.4-20.5 3.4Q-21.5 1.4-20.8-.2Q-20.2-1.8-21.5-3Q-22.9-4.2-23.4-6' +
  'Q-24-7.7-23.8-9.1Q-23.6-10.5-21.4-14.7A26 26 0 0 1-11.4-23.3Z';
const OLD_WORLD =
  'M7.6-24.9Q4.9-25.2 5.3-24.6Q5.7-23.9 6.5-23Q7.3-22 8.7-21.7Q10.2-21.3 9.2-20.5Q8.2-19.8 6.4-19.4Q4.6-19 5.1-17.6Q5.6-16.2 7.7-16.3' +
  'Q9.8-16.4 10-17.6Q10.3-18.9 11.9-18.5Q13.5-18.1 15.2-16.9Q16.9-15.8 17.7-15.9Q18.4-16 19.2-14.5Q20.1-13 18.5-12.8Q16.9-12.6 15.3-13' +
  'Q13.7-13.4 13-14.5Q12.2-15.6 9.8-15.2Q7.3-14.7 5.8-11.8Q4.2-8.9 4.3-6.9Q4.4-5 6.4-3.2Q8.5-1.4 11.3-1.8Q14.1-2.3 15.4-2' +
  'Q16.7-1.8 16.1-.2Q15.6 1.4 16.6 3.4Q17.7 5.4 16.7 7.1Q15.7 8.9 15.5 11.7Q15.2 14.5 15.9 15.1Q16.6 15.6 18.3 14.1Q20.1 12.6 22.1 9' +
  'Q24.2 5.2 25.7 4A26 26 0 0 0 7.6-24.9Z';
const ICE_SHEETS =
  'M-1.6-25.6Q.8-25.8 1.3-25.4Q1.9-25-.8-23.4Q-3.4-21.8-4.3-22.8Q-5.2-23.8-4.5-24.6Q-3.9-25.4-1.6-25.6ZM-9.3 24.3Q-6.6 24.3-6.3 23.5' +
  'Q-6.1 22.7-4.4 23.8Q-2.7 24.9-1.4 24.9Q-.1 25 1.7 24.5Q3.5 24.1 10.8 23.6A26 26 0 0 1-9.3 24.3Z';

/** The Earth leans by 23.4 degrees. On the left side of a sheet everything is mirrored, so there the map is mirrored once more and stays true. */
function earth({ body, mirrored }: DrawContext): string {
  const land = alike(body, MEADOW, 40) ? SAND : MEADOW;
  return `<circle r="26" fill="${body}"/><g transform="rotate(23.4)${mirrored ? ' scale(-1 1)' : ''}">${filled(AMERICAS, land)}${filled(OLD_WORLD, land)}<g data-flat="1">${filled(ICE_SHEETS, ICE)}</g></g>`;
}

/** The arm holds the ball at both poles; (0, 0) is the middle of the Earth. */
const arm = (metal: string) =>
  `<g data-flat="1">${stroked('M11.9-27.5A30 30 0 0 1-11.9 27.5', metal, 3, 'butt')}${stroked('M9.9-22.9L12.7-29.4M-9.9 22.9L-12.3 28.4', metal, 3)}<circle cx="13" cy="-30" r="2.4" fill="${metal}"/></g>`;

const metalColor = ({ colors, onDark }: DrawContext) => (onDark ? colors.main : colors.dark);

/** Eyes and mouth. The mouth keeps to the Atlantic, which lies further left when the map is mirrored: on green land a white smile would be lost. */
const globeFace = ({ colors, line, mirrored }: DrawContext, y: number) =>
  `${eyes(-1.2, y, 12, 16.4, gaze(colors))}${smile(mirrored ? -3.7 : -1.6, y + 10.4, mirrored ? 6.2 : 7, line)}`;

function standingGlobe(context: DrawContext): string {
  const metal = metalColor(context);
  return `<g transform="translate(-2.6 -38.4)">${arm(metal)}<path data-flat="1" d="M-2.6 30H2.6V35H-2.6Z" fill="${metal}"/>${filled('M-15.4 37.2C-15.4 34-8.6 32.6 0 32.6S15.4 34 15.4 37.2Q15.4 38.4 14.2 38.4H-14.2Q-15.4 38.4-15.4 37.2Z', metal)}
  ${earth(context)}${globeFace(context, -2.8)}</g>`;
}

/** The Earth rises over the line. */
const largeGlobe = (context: DrawContext) =>
  `<g transform="translate(-4 -29) scale(1.72)">${arm(metalColor(context))}${earth(context)}${globeFace(context, -4)}</g>`;

const globe: Subject = {
  name: 'Globe',
  coat: { onLight: 'bright', onDark: '#5E9BE0', closeup: 'bright' },
  standing: { outline: [[6.9, -70.9, 14.7, -64.4], [-21.8, -64.4, 22.6, -56], [-28.6, -56, 27.6, -24], [-24.3, -24, 23.8, -12], [-18, -12, 13, 0]], draw: standingGlobe },
  closeup: { outline: [[12.5, -84.8, 25.6, -74], [-30.3, -74, 34.8, -65], [-41.4, -65, 42.4, -53.6], [-48.8, -53.6, 48, 0]], draw: largeGlobe },
};

// ── The mouse ──

const [PINK, NOSE] = ['#F2919F', '#E0607A'];

const HEAD =
  'M0-61C8.8-61 15.6-57 17.2-50C18.4-44.4 14.8-39.4 10.6-35.4C7.6-32.4 4-30.2 0-30.2S-7.6-32.4-10.6-35.4C-14.8-39.4-18.4-44.4-17.2-50C-15.6-57-8.8-61 0-61Z';

/** The ears stand at the sides of the head and lean out, as a real mouse's do. */
const ear = (side: 1 | -1, fur: string) =>
  `<g transform="translate(${18.6 * side} -53.4) scale(${side} 1) rotate(30)">${filled('M-5 11C-12.4 7-13.6-2-10.6-7.8C-7.4-13.4-.4-14.6 5-11.6C11-8.2 12.8 0 9.6 7C6.6 13 0 13.8-5 11Z', fur)}<path data-flat="1" d="M-5 9C-9.4 6-9.6-.6-7-4.8C-4.6-8.4 .4-9.2 3.8-6.6C7.6-3.6 7.6 2.4 5 6.6C2.4 10.4-1.8 11-5 9Z" fill="${PINK}"/></g>`;

function mouseHead({ body, colors, onDark }: DrawContext): string {
  const pale = mix(body, WHITE, 0.7);
  const whiskers = stroked('M-9-38.4C-14-40.8-19-42-24.4-41.4M-9-36.2C-14-37.4-19-37.8-24-36.6M8-37.6C13-39.6 18-40.4 23.4-39.4M8-35.4C13-36.2 18-36 22.6-34.4', onDark ? pale : mix(body, colors.dark, 0.6), 1);
  return `<g transform="rotate(-5 0 -34)">${ear(-1, body)}${ear(1, body)}${filled(HEAD, body)}
  <g data-flat="1">${whiskers}<ellipse cx="-.6" cy="-35.8" rx="7.6" ry="5.2" fill="${pale}"/><ellipse cx="-1" cy="-40" rx="2.8" ry="2.1" fill="${NOSE}"/></g>${eyes(-0.8, -47.4, 10.4, 14.4, gaze(colors))}${smile(-1, -35.8, 5, colors.dark)}</g>`;
}

/** The book from outside: two boards, the spine between them and the pages above. (0, 0) is the lower end of the spine. */
function heldBook({ colors, banner }: DrawContext): string {
  const cover = colors.chart2;
  const pages = banner ? WHITE : mix(colors.main, WHITE, 0.62); // white pages would vanish on white paper
  const half = (side: 1 | -1) =>
    `<g transform="scale(${side} 1)"><path data-flat="1" d="M-.3-21.6L21.2-25V-28.2C14-28.4 5-27.4-.3-24.6Z" fill="${pages}"/>${filled('M0 0L22-3Q23-3.2 23-4.2V-25.4Q23-26.4 22-26.2L0-23Z', cover)}<path data-flat="1" d="M12-18.6L15.6-14L12-8.6L8.4-13Z" fill="${WHITE}"/></g>`;
  return `${half(-1)}${half(1)}<path data-flat="1" d="M-2-23.3H2V.2H-2Z" fill="${mix(cover, colors.dark, 0.3)}"/>`;
}

/** A mouse has four fingers on a front paw; they come around the boards. */
const fingers = () =>
  `<g data-flat="1" fill="${PINK}">${[-24.6, 18.8].map((x) => [-19.2, -16.1, -13, -9.9].map((y) => `<rect x="${x}" y="${y}" width="5.8" height="2.7" rx="1.35"/>`).join('')).join('')}</g>`;

/** Its back and shoulders, a little darker than the head in front of them. */
const mouseBody = ({ body, colors }: DrawContext) =>
  filled('M0-41C13-41 21.6-27 21.6-10C21.6-3 18 0 12 0H-12C-18 0-21.6-3-21.6-10C-21.6-27-13-41 0-41Z', mix(body, colors.dark, 0.14));

function standingMouse(context: DrawContext): string {
  const toes = [-1, 1].flatMap((side) => [-7.1, -4.2, -1.3, 1.6, 4.5].map((x) => `<rect x="${round2(10.6 * side + x)}" y="-4" width="2.6" height="4" rx="1.3"/>`)); // and five toes on a hind foot
  return `${stroked('M14-3C25-1.6 31-5 30.6-12.4C30.2-19.6 25.4-22.6 28.8-30', PINK, 2.6)}${mouseBody(context)}
  <g data-flat="1" fill="${PINK}">${toes.join('')}</g>${mouseHead(context)}<g transform="translate(0 -5.6)">${heldBook(context)}${fingers()}</g>`;
}

const LARGE_PLACE = '<g transform="translate(-3 13.2) scale(1.52)">';

const largeMouse = (context: DrawContext) =>
  `${LARGE_PLACE}<g data-flat="1">${stroked('M31-6C33-14 25.4-22 29.8-30.6', PINK, 2.6)}</g>${mouseBody(context)}${mouseHead(context)}</g>`;

/** Its book stands on the line. */
const largeBook = (context: DrawContext) => `${LARGE_PLACE}<g transform="translate(0 -5.6)">${heldBook(context)}${fingers()}</g></g>`;

const mouse: Subject = {
  name: 'Reading mouse',
  coat: { onLight: '#7F8DAE', onDark: '#A9B5D0', closeup: '#8E9BBB' },
  standing: { outline: [[9, -68.6, 24.7, -65.2], [-32.2, -65.2, 28.5, -45.3], [-29.4, -45.3, 23.4, -41], [-25.6, -41, 23, -31.3], [-24.7, -31.3, 32, 0]], draw: standingMouse },
  closeup: { outline: [[10.7, -91, 34.5, -86], [-51.9, -86, 40.3, -55.8], [-47.8, -55.8, 32.7, -44], [-41, -44, 32, -35], [-40.5, -35, 46.7, 0]], draw: largeMouse, drawFront: largeBook },
};

/** After the last subject comes the topic's first, the bookworm. The globe goes last, so the two readers never follow each other. */
export const learningSubjects: readonly Subject[] = [mouse, globe];
