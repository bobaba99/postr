/** Two more subjects for genes and DNA: a bacteriophage that stands on its six tail fibers, and Mendel's peas in their pod. */
import { WHITE, mix, shadingFor, turn } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Drawing, Subject } from '../../drawing/types';
import type { LookColors } from '@postr/shared';

const GOLD = '#F2C14E';
const SUNLIGHT_HUE = 48;

const gaze = (colors: LookColors) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

/** What `region` lets through of a drawing: the flat faces of the head end at its round corners. */
const within = (region: string, markup: string): string => `<g style="clip-path:path('${region}') view-box">${markup}</g>`;

// ── Subject: a bacteriophage ──

/** The head around (0, 0): an icosahedron, stretched along the tail. */
const HEAD =
  'M-2.4-20.6Q0-22 2.4-20.6L15.6-12.9Q18-11.5 18-8.7V5.2Q18 8 15.8 9.7L2.2 19.8Q0 21.5-2.2 19.8L-15.8 9.7Q-18 8-18 5.2V-8.7Q-18-11.5-15.6-12.9Z';
/** Ten of its twenty faces are in sight. These nine lie around the middle one; the number says how much lighter each is. */
const FACES: readonly (readonly [path: string, lighter: number])[] = [
  ['M0-23L-19-12L0-8Z', 0.13], ['M0-23L19-12L0-8Z', 0.06],
  ['M-19-12L0-8L-10.6 11Z', 0.07], ['M19-12L0-8L10.6 11Z', -0.045], ['M-19-12V8.6L-10.6 11Z', 0.015], ['M19-12V8.6L10.6 11Z', -0.1],
  ['M-10.6 11L-19 8L0 23Z', -0.035], ['M-10.6 11H10.6L0 23Z', -0.08], ['M10.6 11L19 8L0 23Z', -0.14],
];

function phageHead(body: string): string {
  const faces = FACES.map(([path, lighter]) => filled(path, turn(body, 9, lighter, lighter > 0 ? SUNLIGHT_HUE : undefined)));
  return `<g data-flat="1">${filled(HEAD, body)}${within(HEAD, faces.join(''))}</g>`;
}

/** The rings of the sheath around the tail, from `top` down. */
const sheath = (top: number, count: number, halfWidth: number, height: number): string =>
  Array.from({ length: count }, (_, i) => {
    const [y, r] = [round2(top + i * (height + 0.7)), height / 2];
    const x = round2(halfWidth - r);
    return `M${-x} ${y}H${x}A${r} ${r} 0 0 1 ${x} ${round2(y + height)}H${-x}A${r} ${r} 0 0 1 ${-x} ${y}Z`;
  }).join('');

/** The base plate, seen from the side. */
const PLATE = 'M-8-17H8Q9-17 9.6-16.2L11.4-13.9Q12-13.2 11.5-12.4L10-10.1Q9.4-9.2 8.4-9.2H-8.4Q-9.4-9.2-10-10.1L-11.5-12.4Q-12-13.2-11.4-13.9L-9.6-16.2Q-9-17-8-17Z';

/** Four fibers stand in front; the two behind fade toward the background. */
function fiberColors({ body, colors, onDark, behind }: DrawContext): { near: string; far: string } {
  const near = onDark ? mix(body, WHITE, 0.62) : mix(body, colors.dark, 0.66);
  return { near, far: mix(near, behind, 0.46) };
}

function standingPhage(context: DrawContext): string {
  const { body, line, colors } = context;
  const { near, far } = fiberColors(context);
  return `<g data-flat="1">${stroked('M-4-13L-10.8-25.4L-11.6-1.5M4-13L10.8-25.4L11.6-1.5', far, 3)}
  ${stroked('M-5-12L-20-17.8L-22.6-1.6M5-12L20-17.8L22.6-1.6M-5-13L-25-33L-33.4-1.6M5-13L25-33L33.4-1.6', near, 3.2)}</g>
  ${filled('M-4.4-34H4.4V-14H-4.4Z', mix(body, colors.dark, 0.25))}${filled(sheath(-33.2, 4, 6, 3.6), mix(body, WHITE, 0.72))}
  <g data-flat="1">${filled('M-2.4-10H2.4L0-3.8ZM-8-10H-4.4L-6.2-6ZM8-10H4.4L6.2-6Z', near)}</g>${filled(PLATE, GOLD)}<rect x="-7.6" y="-37" width="15.2" height="4" rx="2" fill="${GOLD}"/>
  <g transform="translate(0 -56.4)">${phageHead(body)}</g>${eyes(0, -57.4, 11.8, 16.4, gaze(colors))}${smile(-0.2, -49.2, 7, line)}`;
}

const phageStanding: Drawing = {
  outline: [[-9.8, -78, 9.8, -72.6], [-18.2, -72.6, 18.2, -34.6], [-30.2, -34.6, 30.2, -20], [-35.2, -20, 35.2, 0]],
  draw: standingPhage,
};

/** It has landed: the sheath is contracted and the plate sits on the line. */
const landedPhage = ({ body, line, colors }: DrawContext): string =>
  `${filled('M-8-26H8V-4H-8Z', mix(body, colors.dark, 0.25))}${filled(sheath(-20.2, 2, 11.4, 5.2), mix(body, WHITE, 0.72))}<rect x="-12.6" y="-26.6" width="25.2" height="6" rx="3" fill="${GOLD}"/>
  <g transform="translate(0 -56.4) scale(1.5)">${phageHead(body)}</g>${eyes(0, -57.8, 17.6, 24.6, gaze(colors))}${smile(-0.4, -45.4, 10.6, line)}`;

/** All six fibers stand on the line, and the tube of the tail reaches through it, as it does through the wall of a cell. */
function landedFibers(context: DrawContext): string {
  const { near, far } = fiberColors(context);
  return `<g data-flat="1">${filled('M-3.6 0H3.6L.8 6.4Q0 7.4-.8 6.4Z', near)}${stroked('M-14-5L-21.4-26L-23 .6M14-5L21.4-26L23 .6', far, 4.4)}
  ${stroked('M-10-4L-33-14.4L-38 .5M10-4L33-14.4L38 .5M-10-6L-43-42L-54.6 .5M10-6L43-42L54.6 .5', near, 4.8)}</g><g transform="translate(0 15.6) scale(1.5)">${filled(PLATE, GOLD)}</g>`;
}

const phageCloseup: Drawing = {
  outline: [[-15.6, -88.6, 15.6, -80.2], [-27.2, -80.2, 27.2, -44.2], [-49, -44.2, 49, -29.2], [-57.2, -29.2, 57.2, 0]],
  draw: landedPhage,
  drawFront: landedFibers,
};

// ── Subject: peas in a pod ──

const YELLOW = '#F6C945';
const GREEN = '#A5D455';

/** The half of the pod in front of the peas, and the one behind them. */
const FRONT = 'M-45.4-38.8C-46.2-39.8-44.8-40.8-44-39.8C-33-22.6-16-15-1-15C14-15 29-21 40-35.4C41-13 24 0 0 0C-24 0-43.4-13-45.4-38.8Z';
const BACK = 'M-44.6-39C-30-28-15-24.6 0-24.6C15-24.6 28-27.6 40-35.4C36-14 18-6 0-6C-18-6-36-14-44.6-39Z';
const CALYX = 'M39.6-38.6C33.4-38.4 28-34.2 26.4-28.4C29.8-28.6 32.4-29.8 34.2-31.4C33.2-27.2 33.8-23.2 35.8-20C38.4-22.8 39.8-26.2 39.8-29.8C41.2-28 43-27 44.8-26.6C45.2-31.2 43.2-36 39.6-38.6Z';
const LEAFLET = 'M43-51.6C41.6-59 46-65.4 54-67C56-59.8 51.6-53 43-51.6Z';
const STALK = 'M36-38.4C40.4-41 42.4-46 41.4-52.2Q42.6-53.4 43.8-52.2C45.6-44.6 43.4-38.6 38.6-35Z';
const TENDRIL = 'M42.6-51.4C40.6-58.6 34.4-63.6 28.4-61.4C23-59.4 23.4-52.6 28-52C31.6-51.6 32.6-55.8 29.8-56.8';

const leafGreen = (body: string) => turn(body, 16, 0.09, 80);

/** The pod was picked with the leaf it grew beside, which ends in a tendril. */
const podBehind = (body: string): string =>
  `<g data-flat="1">${stroked(TENDRIL, body, 1.6)}${filled(STALK, body)}</g>${filled(LEAFLET, leafGreen(body))}${filled(BACK, turn(body, 10, -0.1, 170))}`;
const podInFront = (body: string): string => `${filled(FRONT, body)}${filled(CALYX, leafGreen(body))}`;

type Pea = readonly [x: number, y: number, radius: number, color: string];
const peas = (list: readonly Pea[]): string => list.map(([x, y, radius, color]) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`).join('');

/** Three yellow peas and a green one, as Mendel counted them in the second generation. The green one has the face. */
const standingPod = ({ body, colors }: DrawContext): string =>
  `${podBehind(body)}${peas([[32.2, -32.6, 8, YELLOW], [-28, -30, 10.4, YELLOW], [19.4, -30.6, 11.8, YELLOW], [-4.6, -34.8, 19, GREEN]])}${podInFront(body)}
  ${eyes(-5.2, -37.4, 12.4, 17, gaze(colors))}${smile(-5.6, -26.6, 7.2, colors.dark)}`;

const podStanding: Drawing = {
  outline: [[23.4, -67.2, 54.7, -53.8], [-23, -53.8, 49.4, -40.4], [-45.8, -40.4, 45, -20], [-39.8, -20, 37.6, 0]],
  draw: standingPod,
};

const larger = (markup: string): string => `<g transform="translate(-2 5.6) scale(1.16)">${markup}</g>`;

/** The same pod with larger peas; its front half lies over the line. */
const largePod = ({ body, colors }: DrawContext): string =>
  `${larger(podBehind(body))}${peas([[36, -33.4, 11, YELLOW], [-34.4, -30.4, 13.4, YELLOW], [22.6, -32, 15.8, YELLOW], [-7, -38.8, 25.4, GREEN]])}
  ${eyes(-8, -42, 16.8, 23, gaze(colors))}${smile(-8.6, -27.4, 9.8, colors.dark)}`;

const podCloseup: Drawing = {
  outline: [[27.4, -72.2, 61.4, -64.4], [-27, -64.4, 61, -54.4], [-32, -54.4, 50.2, -43.8], [-55.2, -43.8, 50.2, -14], [-46, -14, 39.8, 0]],
  draw: largePod,
  drawFront: ({ body }) => larger(podInFront(body)),
};

export const genesSubjects: readonly Subject[] = [
  { name: 'Bacteriophage', coat: { onLight: '#2E78DB', onDark: '#5AA0F5', closeup: '#2E78DB' }, standing: phageStanding, closeup: phageCloseup },
  { name: 'Pea pod', coat: { onLight: '#3A9848', onDark: '#55B65C', closeup: '#3A9848' }, standing: podStanding, closeup: podCloseup },
];
