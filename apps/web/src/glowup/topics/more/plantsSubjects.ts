/** Two more plants: an apple tree and a Venus flytrap. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { greensFor, leafOutline, midrib, plainLeaf } from '../plants';
import type { Leaf } from '../plants';

/** What rises behind the thick line of a close-up ends at its upper edge, so the line stays whole. */
const behindLine = (scale: number, markup: string) =>
  `<g style="clip-path:path('M-99-99H99V${round2(-0.9 / scale)}H-99Z') view-box">${markup}</g>`;

// ── The apple tree ──

const BARK = '#A8693C';
const SOIL = '#6E4426';
const APPLE = '#DB4636';

/** Seven round tufts in one outline. */
const CROWN =
  'M-18.6-67.4A14.5 14.5 0 0 1 7.4-70A13 13 0 0 1 26.3-57.1A11.5 11.5 0 0 1 23.4-34.5A10.5 10.5 0 0 1 3.7-31.2A11.1 11.1 0 0 1-17.1-32.3A12 12 0 0 1-30.8-51.7A11.2 11.2 0 0 1-18.6-67.4Z';

/** Trunk and roots in one outline: the bark runs on into the earth. */
const TRUNK =
  'M-5-36L-4.8-26C-4.6-20-6-15.5-10-12.8C-15-9.6-21-9.4-27-5.6C-28-4.8-27.4-3.8-26.2-4.2C-20-6.6-14-6.6-9-7.2C-6-7.6-3.6-8-2.4-6.6C-1-5-1.4-3.4-.8-2C-.4-1.1 .8-1.1 1-2.2C1.4-4.2 1.4-6 3.4-7' +
  'C6-8 10-7 14-6.4C19-5.8 22.6-5.4 26.4-3.4C27.6-2.8 28.2-3.8 27.4-4.8C22-9 16-9.4 11.4-12.2C7.6-14.8 6.2-19.6 6.2-26L6.6-36Z';

/** In Close-up the roots grip the thick line. */
const LARGE_TRUNK =
  'M-7.2-32L-6.8-16C-6.6-9-9-5.6-15-3.4C-21.6-1-25.6 1.6-27 6.4C-27.4 8.2-25 8.8-24 7.2C-21.6 3.4-17.6 2.8-13 2.8C-8.4 2.8-6.6 3.8-6.8 6.4C-6.9 8-7.8 9-7.2 10C-6.6 11-5.2 10.4-4.4 9.2C-3 7-3.4 2.8 4.4 2.4C11.4 2 15.4 2.6 19.6 6.4C21 7.6 22.8 6.4 22 4.6C19.4-.4 15.4-1.8 12.4-4C9.6-6.2 8.8-10 8.8-16L9.4-32Z';

const apple = (x: number, y: number, size: number, turned: number, leafColor: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turned}) scale(${size})">${filled('M0-3.6C1.6-4.8 5-4.4 5-.4C5 3 2.6 5 1.4 5C.8 5 .4 4.8 0 4.8C-.4 4.8-.8 5-1.4 5C-2.6 5-5 3-5-.4C-5-4.4-1.6-4.8 0-3.6Z', APPLE)}${filled(plainLeaf({ x: 0.4, y: -4.4, direction: 62, length: 5.4, width: 3, bend: 20 }), leafColor)}${stroked('M0-3.4Q0-5.4 1-6.6', SOIL, 1.2)}</g>`;

/** Light and shade are the same outline again, a little smaller: shifted copies would leave splinters where two tufts meet. */
function crown({ body, line, colors, onDark }: DrawContext): string {
  const [lit, shaded] = shadingFor(colors)(body);
  const leaf = onDark ? mix(colors.main, WHITE, 0.5) : colors.main;
  return `<g data-flat="1">${filled(CROWN, shaded ?? body)}<path transform="translate(-2.4 -4.62) scale(.94)" d="${CROWN}" fill="${lit ?? body}"/><path transform="translate(-.67 -5.6) scale(.9)" d="${CROWN}" fill="${body}"/></g>
  ${apple(-23, -57, 1, -8, leaf)}${apple(10, -65, 1, 6, leaf)}${apple(25, -45, 1, 4, leaf)}${apple(-21, -37.5, 1, 4, leaf)}${apple(13, -31.5, 1, -5, leaf)}
  ${eyes(-2, -51, 12.4, 17, { pupil: colors.dark })}${smile(-3, -40.6, 7.4, line)}`;
}

function standingTree(context: DrawContext): string {
  return `<path data-flat="1" d="M-32 0C-30-8-18-12.6 0-12.6C18-12.6 30-8 32 0Z" fill="${SOIL}"/>
  <g data-flat="1" fill="${mix(SOIL, BARK, 0.45)}"><ellipse cx="-23" cy="-2" rx="2" ry="1.2"/><ellipse cx="9" cy="-2.4" rx="1.8" ry="1.2"/></g>
  <g data-flat="1">${stroked('M-15-7.4C-17-5.6-16.4-3.8-18-2.2M15-7C17-5.2 16.6-3.4 18.4-1.8M-7-7.4C-8.4-5-7.6-3.2-9-1.8', BARK, 1.3)}</g>
  ${filled(TRUNK, BARK)}${crown(context)}`;
}

const largeTree = (context: DrawContext) => `${filled(LARGE_TRUNK, BARK)}<g transform="translate(0 22) scale(1.42)">${crown(context)}</g>`;

/** The lower part of the same trunk once more, in front of the line, and an apple that has fallen. */
const rootsOverLine = ({ colors }: DrawContext) =>
  `<g style="clip-path:path('M-40-8H40V14H-40Z') view-box">${filled(LARGE_TRUNK, BARK)}</g>${apple(39, -7.6, 1.85, 8, colors.main)}`;

const appleTree: Subject = {
  name: 'Apple tree',
  coat: { onLight: '#3F9440', onDark: '#7CC95C', closeup: '#46A045' },
  standing: { outline: [[-20, -77, 21.6, -68.4], [-35.2, -68.4, 34.8, -25], [-12, -25.4, 12, -12], [-32, -12.6, 32, 0]], draw: standingTree },
  closeup: { outline: [[-28.6, -87.4, 31, -75], [-46.4, -75, 38, -59], [-50, -59, 49.6, -22], [-24, -22, 52.4, 0]], draw: largeTree, drawFront: rootsOverLine },
};

// ── The Venus flytrap ──

const FLESH = '#D23B62';

/** The lobe on this side, seen from outside, and the far one, which stands open behind it. The leaf's midrib is the hinge between them. */
const NEAR_LOBE =
  'M-25-24.6C-26.6-9.4-15.4 0 0 0C15.4 0 26.6-9.4 25-24.6C24.6-26.6 21.6-25.6 18.6-24.4C8-20.4-8-20.4-18.6-24.4C-21.6-25.6-24.6-26.6-25-24.6Z';
const FAR_LOBE = 'M-24.4-23C-26-37.4-14.6-46.6 0-46.6C14.6-46.6 26-37.4 24.4-23C14.6-17-14.6-17-24.4-23Z';
const INSIDE = 'M-21.2-24C-22.4-35.8-12.4-43.2 0-43.2C12.4-43.2 22.4-35.8 21.2-24C12.4-18.6-12.4-18.6-21.2-24Z';

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** One bristle of the trap's edge: broad where it grows, round at its end. */
function bristle(x: number, y: number, degrees: number, length: number, foot: number): string {
  const [cos, sin] = [Math.cos(radians(degrees)), Math.sin(radians(degrees))];
  const at = (across: number, along: number) => `${round2(x + across * cos + along * sin)} ${round2(y + across * sin - along * cos)}`;
  const tip = foot * 0.4;
  return `M${at(-foot, 0)}Q${at(-foot * 0.55, length * 0.5)} ${at(-tip, length)}Q${at(0, length + tip * 1.4)} ${at(tip, length)}Q${at(foot * 0.55, length * 0.5)} ${at(foot, 0)}Z`;
}

/** `count` bristles, evenly placed from `-to` to `to`. */
const evenly = (count: number, to: number, draw: (place: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(-to + (2 * to * i) / (count - 1))).join('');

interface Bristles {
  far: number;
  near: number;
  foot: number;
}

function openTrap({ body }: DrawContext, { far, near, foot }: Bristles): string {
  const farBristles = evenly(far, 80, (angle) => bristle(24 * Math.sin(radians(angle)), -23.4 - 22.2 * Math.cos(radians(angle)), angle, 8, foot));
  const nearBristles = evenly(near, 15.6, (x) => bristle(x, -20.6 - 0.006 * x * x, x * 1.1, 7.5, foot * 0.94));
  return `<path data-flat="1" d="${farBristles}" fill="${body}"/>${filled(FAR_LOBE, body)}${filled(INSIDE, FLESH)}
  <path data-flat="1" d="${nearBristles}" fill="${body}"/>${filled(NEAR_LOBE, body)}`;
}

const smallTrap = (context: DrawContext, x: number, y: number, turned: number, size: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turned}) scale(${size})">${openTrap(context, { far: 7, near: 5, foot: 2.4 })}</g>`;

const trapWithFace = (context: DrawContext) =>
  `${openTrap(context, { far: 11, near: 7, foot: 1.5 })}${eyes(-1.4, -12, 11.6, 15.8, { pupil: context.colors.dark })}${smile(-2.2, -5.4, 6.2, context.line)}`;

/** The leaf below a trap: its stalk is a wing, broadest near the trap. */
function wing({ colors, onDark }: DrawContext, leaf: Leaf, row: 'front' | 'middle'): string {
  const outline = leafOutline(leaf, [[[0.3, 0], [0.5, 0.24], [0.84, 0.48]], [[1.2, 0.74], [1, 0.94], [0, 1]]]);
  return `${filled(outline, greensFor(colors, onDark)[row])}<path data-flat="1" d="${midrib(leaf, 1.3, 0.02, 0.9)}" fill="${onDark ? mix(colors.main, WHITE, 0.5) : colors.main}"/>`;
}

/** Every wing joins its trap at one end of the hinge, as in the living plant. */
const standingFlytrap = (context: DrawContext) =>
  `${wing(context, { x: 1, y: -2, direction: -52, length: 25, width: 12, bend: -26 }, 'middle')}${wing(context, { x: 8, y: -2, direction: 56, length: 24, width: 11, bend: 26 }, 'middle')}
  ${wing(context, { x: 3, y: -1, direction: 52, length: 38, width: 13, bend: -88 }, 'front')}${smallTrap(context, -23, -5, 8, 0.46)}${smallTrap(context, 29, -7, -10, 0.4)}
  <g transform="translate(-2 -23.4)">${trapWithFace(context)}</g>${filled('M-14 0C-11-3.4-4-4.4 5-4.4C14-4.4 19-3.2 22 0Z', SOIL)}`;

const largeFlytrap = (context: DrawContext) =>
  behindLine(context.scale, `${wing(context, { x: 14, y: 2, direction: 66, length: 34, width: 18, bend: 18 }, 'middle')}${smallTrap(context, 40, -5, -8, 0.62)}<g transform="translate(-10 1) scale(1.44)">${trapWithFace(context)}</g>`);

const venusFlytrap: Subject = {
  name: 'Venus flytrap',
  coat: { onLight: '#6BAE35', onDark: '#A3D45E', closeup: '#6BAE35' },
  standing: { outline: [[-19.6, -77.4, 15.6, -67.4], [-34, -67.4, 30, -49.4], [-27.2, -49.4, 23.4, -28], [-35.8, -28.4, 39.8, 0]], draw: standingFlytrap },
  closeup: { outline: [[-35.4, -77, 15.4, -62.4], [-52.4, -62.4, 32.4, -41.4], [-56, -41.4, 45.2, -33.4], [-46.4, -33.4, 57.4, 0]], draw: largeFlytrap },
};

export const plantsSubjects: readonly Subject[] = [appleTree, venusFlytrap];
