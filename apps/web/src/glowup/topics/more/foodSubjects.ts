/** Two more foods: a loaf of sliced bread with two ears of wheat, and a carrot with a pod of peas. */
import { mix, shadingFor, turn } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { grain } from '../food';

/** What rises behind the thick line of a close-up ends at its upper edge, so the line stays whole. */
const behindLine = (scale: number, markup: string) =>
  `<g style="clip-path:path('M-99-99H99V${round2(-0.9 / scale)}H-99Z') view-box">${markup}</g>`;

// ── The loaf of bread ──

const CRUMB = '#F8DDA8';
const WHEAT = '#E6A930';
const SHADED_WHEAT = '#C07F1F';

/** An ear of wheat: five pairs of grains and one at the tip, light on the left and shaded on the right. Its stalk ends at (0, 0). */
function earOfWheat(stalk: number): string {
  const grains = (side: 1 | -1) =>
    [0, 1, 2, 3, 4].map((i) => grain(side * 0.5, -stalk - i * 4.9, -90 + side * 36, 8.4 - i * 0.35, 2.7)).join('');
  return `${stroked(`M0 0V${-stalk - 24}`, SHADED_WHEAT, 1.7)}${filled(grains(1), SHADED_WHEAT)}${filled(grains(-1) + grain(0, -stalk - 23, -90, 9, 2.7), WHEAT)}`;
}

/** The first slice, 50 wide and 54 tall. It stands on (0, 0). */
const SLICE =
  'M-17 0Q-20.4 0-20.4-3.6V-28C-24-30.4-25.4-34-24.8-38.4C-23.4-48-13-54 0-54C13-54 23.4-48 24.8-38.4C25.4-34 24-30.4 20.4-28V-3.6Q20.4 0 17 0Z';
/** It sits a little to the right and low, so the shade fills the whole crust on the far side and below in every size. */
const CUT_SIDE =
  'M-15.1-2.7Q-17.1-2.7-17.1-4.9V-29.8C-20.5-31.6-22.1-34.6-21.5-38.2C-20.1-46-11.1-51 .3-51C11.7-51 20.7-46 22.1-38.2C22.7-34.6 21.1-31.6 17.7-29.8V-4.9Q17.7-2.7 15.7-2.7Z';
const LOAF = 'M0-54H28C38-54 45.4-48.4 46.4-39.4C46.8-34.4 45.4-30.6 42-28V-4Q42 0 38 0H0Z';

/** Where the knife went through: the right side of the first slice, `x` further back. */
const cut = (x: number) =>
  `M${round2(x + 7.44)}-53.3C${round2(x + 16.8)}-51.46 ${round2(x + 23.68)}-46.08 ${round2(x + 24.8)}-38.4C${round2(x + 25.4)}-34 ${x + 24}-30.4 ${round2(x + 20.4)}-28V0`;

function bread({ body, colors }: DrawContext): string {
  const side = mix(body, CRUMB, 0.2);
  return `<g data-flat="1"><g transform="translate(29 -40) rotate(30)">${earOfWheat(7)}</g><g transform="translate(25 -39.6) rotate(5)">${earOfWheat(6)}</g></g>
  ${filled(LOAF, body)}<g data-flat="1">${filled('M20-28H42V-4Q42 0 38 0H18Z', side)}${filled('M38.3-28H42V-4Q42 0 38 0H34.4Q38.3 0 38.3-4Z', mix(shadingFor(colors)(body)[1] ?? body, side, 0.2))}${stroked(cut(6.4) + cut(12.8), mix(body, colors.dark, 0.5), 1.3, 'butt')}</g>
  ${filled(SLICE, body)}<g data-flat="1">${filled(CUT_SIDE, CRUMB)}<g fill="${mix(CRUMB, body, 0.3)}"><ellipse cx="-14" cy="-43.6" rx="2" ry="1.2"/><ellipse cx="8.4" cy="-46.6" rx="1.5" ry="1"/><ellipse cx="14.6" cy="-42.4" rx="1.9" ry="1.2"/><ellipse cx="-13.4" cy="-11.6" rx="1.8" ry="1.2"/><ellipse cx="12" cy="-13.4" rx="1.6" ry="1.1"/></g></g>
  ${eyes(-1.6, -31, 12.6, 17.2, { pupil: colors.dark })}${smile(-2.6, -19.4, 7.4, colors.dark)}`;
}

const standingBread = (context: DrawContext) => `<g transform="translate(-10 0)">${bread(context)}</g>`;

const largeBread = (context: DrawContext) => behindLine(context.scale, `<g transform="translate(-13 9) scale(1.28)">${bread(context)}</g>`);

const loafOfBread: Subject = {
  name: 'Loaf of bread',
  coat: { onLight: '#BE6E2E', onDark: '#D08A45', closeup: '#C47632' },
  standing: { outline: [[11, -77.4, 39.2, -54], [-29.4, -54, 33, -48], [-35.2, -48, 36.8, 0]], draw: standingBread },
  closeup: { outline: [[13.6, -90.2, 50.4, -60.4], [-37.8, -60.4, 42, -52.4], [-45, -52.4, 46.8, 0]], draw: largeBread },
};

// ── The carrot ──

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Narrow where it grows, round at its end. */
function leaflet(y: number, degrees: number, length: number): string {
  const [cos, sin] = [Math.cos(radians(degrees)), Math.sin(radians(degrees))];
  const at = (across: number, along: number) => `${round2(across * cos + along * sin)} ${round2(y + across * sin - along * cos)}`;
  return `M${at(0, 0)}C${at(2, length * 0.25)} ${at(3.3, length)} ${at(0, length)}C${at(-3.3, length)} ${at(-2, length * 0.25)} ${at(0, 0)}Z`;
}

/** Four pairs of leaflets: where they grow, how far they lean out, and how long they are. */
const PAIRS = [[-5.6, 60, 8.4], [-10, 56, 9.4], [-14.4, 50, 8.8], [-18.6, 44, 7]] as const;

/** A feathery leaf, light on the left and shaded on the right. */
function frond(color: string, turned: number, size: number): string {
  const shaded = turn(color, 16, -0.09);
  const leaflets = (side: 1 | -1) => PAIRS.map(([y, degrees, length]) => leaflet(y, side * degrees, length)).join('');
  return `<g transform="translate(0 -49) rotate(${turned}) scale(${size})">${stroked('M0 0V-22', shaded, 1.5)}${filled(leaflets(1), shaded)}${filled(leaflets(-1) + leaflet(-21.6, 0, 7), color)}</g>`;
}

const ROOT =
  'M-1.7-.8C-8-9-18.6-28-18.4-41C-18.2-49-11.8-52.4-5.6-51.8C-3-51.6-1.6-50.6 0-50.4C1.6-50.6 3-51.6 5.6-51.8C11.8-52.4 18.2-49 18.4-41C18.6-28 8-9 1.7-.8C.8 .3-.8 .3-1.7-.8Z';

function carrot({ body, line, colors, onDark }: DrawContext): string {
  const [near, far] = onDark ? ['#86C355', '#5FA244'] : ['#58A03E', '#3F8637'];
  const rings = 'M13.6-23.6C11.6-22.4 9.4-22 7.4-22.2M-11.2-19.7C-9.5-18.8-7.7-18.6-5.8-18.9M8.2-12.2C6.6-11.4 5-11.2 3.4-11.4M-5.6-8.8C-4.4-8.2-3.2-8-1.8-8.2';
  return `<g data-flat="1">${frond(far, -40, 0.9)}${frond(far, 38, 0.9)}${frond(near, 1, 1)}</g>${filled(ROOT, body)}
  <g data-flat="1">${stroked(rings, turn(body, 14, -0.13, 0), 1.5)}</g>${eyes(-1.2, -38, 11.6, 15.6, { pupil: colors.dark })}${smile(-2, -27.6, 6.8, line)}`;
}

/** An open pod with five peas. It lies on (0, 0). */
const podOfPeas = () =>
  `${filled('M-17-9.4C-9-12.6 8-13.4 17-12C14 .4-12 1.4-17-9.4Z', '#437C2E')}<g data-flat="1" fill="#B4D858"><circle cx="-10" cy="-6.6" r="2.8"/><circle cx="-4.8" cy="-5.6" r="3.2"/><circle cx=".8" cy="-5.4" r="3.4"/><circle cx="6.4" cy="-6.2" r="3.2"/><circle cx="11.4" cy="-8" r="2.7"/></g>
  ${filled('M-17-9.4C-11-2.8 9-2.6 17-12C15.4-2.4 7 0 0 0C-7 0-14.6-2.4-17-9.4Z', '#6DAF45')}${stroked('M17-12C18.4-13 19-14.4 19-16', '#437C2E', 1.6)}`;

const standingCarrot = (context: DrawContext) =>
  `<g transform="rotate(-8)">${carrot(context)}</g><g transform="translate(17.4 0) scale(.88)">${podOfPeas()}</g>`;

const largeCarrot = (context: DrawContext) => behindLine(context.scale, `<g transform="translate(0 20) scale(1.36) rotate(-8)">${carrot(context)}</g>`);

const peasBeforeLine = () => `<g transform="translate(28 4) scale(1.2)">${podOfPeas()}</g>`;

const carrotWithPeas: Subject = {
  name: 'Carrot',
  coat: { onLight: '#F0822C', onDark: '#F58B35', closeup: '#F0822C' },
  standing: { outline: [[-14.8, -77, -4, -71.4], [-26.8, -71.4, 8, -51], [-24.4, -51, 13.2, -15], [-14, -15, 35, 0]], draw: standingCarrot },
  closeup: { outline: [[-22.6, -84.8, 9.6, -70.4], [-36, -70.4, 10.8, -49.4], [-33, -49.4, 17.8, -16.4], [-28, -16.4, 52, 0]], draw: largeCarrot, drawFront: peasBeforeLine },
};

export const foodSubjects: readonly Subject[] = [loafOfBread, carrotWithPeas];
