/** Two more for brain and mind: a lab mouse on the maze it has solved, and a brain scanner with a calm patient. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eye, eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { cheek } from '../brainShape';

const gaze = ({ colors }: DrawContext) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

// ── The lab mouse ──

const PINK = '#F79BA8';
const CHEESE = '#FFC94D';
const HOLES = '#E39A2B';

const MOUSE_HEAD =
  'M8-42C8-54-2-60-11-58.6C-20-57-25-49-32.4-42.6C-34.6-40.6-34-37.4-31-36.6C-24-34.6-14-31-4-31.4C4-31.8 8-36 8-42Z';
const MOUSE_BODY = 'M-9-36C-15-26-16-9-8 0H14C24 0 29-8 27-19C25-31 14-38 4-41Z';

/** The color of the lines on its coat (thigh and arm) and of the ear behind. */
const seam = ({ body, colors }: DrawContext): string => mix(body, colors.dark, 0.28);

function mouseHead(context: DrawContext): string {
  const { body, line } = context;
  return `<ellipse data-flat="1" transform="translate(-10 -64) rotate(-18)" rx="8.6" ry="9.6" fill="${seam(context)}"/>${filled(MOUSE_HEAD, body)}
  <g transform="translate(4 -59) rotate(14)"><ellipse rx="10.4" ry="11.4" fill="${body}"/><ellipse data-flat="1" cx="-.4" cy=".8" rx="6.8" ry="7.8" fill="${PINK}"/></g>
  <g data-flat="1"><circle cx="-33" cy="-40.8" r="2.5" fill="${PINK}"/>${cheek(-13, -37.4, 2.7, PINK)}${stroked('M-30.4-38.8C-28.4-35.8-23.4-35.4-20.4-38.2', line, 1.4)}</g>${eye(-15, -46.4, 8.6, gaze(context))}`;
}

/** A wedge of cheese, 18 wide and 10 high, on (0, 0). */
const cheeseWedge = (): string =>
  `${filled('M-9 0V-4.6L6.6-10.4C8.4-8.8 9-6.8 9-4.6V0Z', CHEESE)}<g data-flat="1">${filled('M-9-4.6L6.6-10.4C8.4-8.8 9-6.8 9-4.6V-3.8H-9Z', mix(CHEESE, WHITE, 0.5))}<circle cx="-3.6" cy="-1.8" r="1.1" fill="${HOLES}"/><circle cx="3.2" cy="-2" r="1.4" fill="${HOLES}"/></g>`;

function sittingMouse(context: DrawContext): string {
  const { body } = context;
  return `${filled(MOUSE_BODY, body)}<g data-flat="1">${stroked('M-4-3C-4-14 6-20 15-16M-13.4-17.4C-9-16.2-4.4-17.4-.6-23', seam(context), 1.6)}
  <rect x="-15" y="-4.4" width="20" height="4.4" rx="2.2" fill="${PINK}"/></g><g transform="translate(-22 -21.4) scale(.95)">${cheeseWedge()}</g>
  <g data-flat="1">${stroked('M-4-25.6C-7-21.6-11.4-20.4-15.4-21', body, 5.4)}<circle cx="-17.2" cy="-21.2" r="3" fill="${PINK}"/></g>${mouseHead(context)}`;
}

// The maze: its inner walls on a grid of 10 x 3 cells, and the way through it that the mouse has found.
type Cell = readonly [column: number, row: number];
const CELL = 6.6;
const alongCells = (lines: readonly (readonly Cell[])[]): string =>
  lines.map((cells) => cells.map(([column, row], i) => `${i ? 'L' : 'M'}${round2((column - 5) * CELL)} ${round2(row * CELL - 20.4)}`).join('')).join('');
const WALLS = alongCells([
  [[1, 1], [3, 1], [3, 3]], [[0, 2], [2, 2]], [[6, 0], [6, 1], [4, 1], [4, 2], [5, 2]], [[7, 0], [7, 2]], [[6, 2], [9, 2]], [[8, 1], [10, 1]],
]);
const WAY_FOUND = alongCells([[[-1, 2.5], [2.5, 2.5], [2.5, 1.5], [0.5, 1.5], [0.5, 0.5], [3.5, 0.5], [3.5, 2.5], [5.5, 2.5], [5.5, 1.5], [6.5, 1.5], [6.5, -1]]]);

const FARTHEST_MARGIN = 50; // beside a logo the margin is farther away than the tail can reach

/** The tail falls over the end of the maze and hangs down the sheet's margin, thinner toward its tip. */
function longTail({ reach, hang }: DrawContext): string {
  const isFar = reach > FARTHEST_MARGIN;
  const x = isFar ? 37.6 : Math.max(37, reach);
  const end = isFar ? -1 : Math.min(17, hang - 2);
  const bend = Math.min(-14, end - 17);
  const at = (dx: number, y: number) => `${round2(x + dx)} ${round2(y)}`;
  const down = (dx: number, share: number) => at(dx, bend + share * (end - bend));
  return filled(
    `M15-27.6C24-31.8 ${at(2.4, -32)} ${at(2.4, bend)}C${down(2.4, 0.3)} ${down(-1.4, 0.74)} ${at(1.5, end - 0.8)}` +
      `C${at(1.6, end + 0.4)} ${at(0.2, end + 0.5)} ${at(-0.3, end - 0.4)}C${down(-3.6, 0.74)} ${down(-0.9, 0.3)} ${at(-0.9, bend)}C${at(-0.9, -27.4)} 24-27.6 15-22Z`,
    PINK,
  );
}

/** The floor of the maze, open on the left where the mouse went in, and at the top where it came out. */
const MAZE_FLOOR = 'M-32-19.4H7.6V-22H12.2V-19.4H32V-2.4H-32V-2.6H-34.4V-6H-32Z';

function mouseOnMaze(context: DrawContext): string {
  const { colors, onDark } = context;
  const wall = onDark ? colors.main : colors.chart;
  const floor = onDark ? colors.chart : mix(colors.main, WHITE, 0.72);
  return `<g data-flat="1">${longTail(context)}</g><rect x="-34.4" y="-21.8" width="68.8" height="21.8" rx="2" fill="${wall}"/>
  <g data-flat="1" style="clip-path:path('${MAZE_FLOOR}') view-box">${filled(MAZE_FLOOR, floor)}${stroked(WALLS, wall, 2)}${stroked(WAY_FOUND, colors.bright, 1.5)}</g>
  <g transform="translate(2 -21.4) scale(.765)">${sittingMouse(context)}</g>`;
}

const MOUSE_BACK = 'M-14-34C-20-20-19-6-14 8H31C35-8 32-27 19-36C13-39.6 8-41.6 2-42Z';

/** Close-up: the mouse leans over the wall of its maze, that is the line, and there is the cheese. */
const largeMouse = (context: DrawContext): string =>
  `<g transform="translate(6 34) scale(1.5)">${filled(MOUSE_BACK, context.body)}
  <g data-flat="1">${stroked('M-6-32.6C-8-30.4-9.6-28-10.4-25M9.4-34.6C7-32 5.2-29 4.4-25', seam(context), 1.6)}</g>${mouseHead(context)}</g>`;

/** Four toes: a mouse has four on each front foot, and five on each hind foot. */
const FRONT_FOOT = 'M-2.4-4L-6 2.6M-.8-4L-2.1 4.4M.8-4L2.1 4.4M2.4-4L6 2.6';

const feetAndCheese = (): string =>
  `<g transform="translate(-47 -.8) scale(1.5)">${cheeseWedge()}</g><g data-flat="1">${[-13.4, 8.6]
    .map((x) => `<g transform="translate(${x} 0)"><ellipse cy="-4" rx="5.6" ry="4.4" fill="${PINK}"/>${stroked(FRONT_FOOT, PINK, 3.2)}</g>`)
    .join('')}</g>`;

const mouse: Subject = {
  name: 'Lab mouse',
  coat: { onLight: '#8C86A6', onDark: '#D5D0E4', closeup: '#8C86A6' },
  standing: { outline: [[-13, -78, 14, -64], [-26, -64, 13, -49], [-22, -49, 23, -30], [-10, -30, 41, -22], [-35, -22, 42, 0]], draw: mouseOnMaze },
  closeup: {
    outline: [[-22, -76, 28, -49], [-33, -49, 27, -39], [-48, -39, 18, -27], [-48, -27, 43, -13], [-61, -13, 50, 0]],
    draw: largeMouse,
    drawFront: feetAndCheese,
  },
};

// ── The brain scanner ──

const SKIN = '#EBB08A';
const HAIR = '#7A4230';

const FACE = 'M-12-1C-12-9-7.6-12.4 0-12.4S12-9 12-1C12 7.6 7.4 12 0 12S-12 7.6-12-1Z';
const HAIR_CAP = 'M-12.6 .6C-14.6-9-9-14.6-.6-14.4C8.6-14.4 14-9.6 12.6 0C12-2.2 11-4.2 9.8-5.2C5.6-3.6-.8-4.4-5-7.6C-7.2-5.4-10.6-3.8-12.6 .6Z';

/** The patient's head from the front, upright around (0, 0). */
function patientsHead(context: DrawContext): string {
  const { colors } = context;
  return `<g data-flat="1"><circle cx="-12" cy="1.6" r="2.7" fill="${SKIN}"/><circle cx="12" cy="1.6" r="2.7" fill="${mix(SKIN, HAIR, 0.24)}"/></g>${filled(FACE, SKIN)}${filled(HAIR_CAP, HAIR)}
  <g data-flat="1">${cheek(-7.8, 6.2, 1.8, colors.bright)}${cheek(7.8, 6.2, 1.8, colors.bright)}</g>${eyes(0, 1.4, 7.2, 10.4, gaze(context))}${smile(0, 7.2, 5, colors.dark)}`;
}

/** The machine: a deep ring that stands on the line, and the lit opening in its front. */
const HOUSING = 'M16-69.6H26C36.6-69.6 45.4-54 45.4-34.6S36.6 .4 26 .4H16Z';

function gantry({ body, colors }: DrawContext): string {
  const deep = mix(body, colors.dark, 0.52);
  return `<g style="clip-path:path('M-90-90H90V0H-90Z') view-box">${filled(HOUSING, body)}<ellipse cx="16" cy="-34" rx="20" ry="35.6" fill="${body}"/>
  <ellipse cx="16.6" cy="-34" rx="17" ry="32.2" fill="${mix(body, WHITE, 0.86)}"/><g data-flat="1"><ellipse cx="17.4" cy="-38" rx="13.6" ry="22.4" fill="${colors.bright}"/><ellipse cx="17.8" cy="-38" rx="12.2" ry="20.8" fill="${deep}"/></g></g>`;
}

/** The patient under a blanket, on a table whose top is at y = -27.6; `feet` = where they end on the left, `hem` = the blanket's lower edge from there. */
function patient(context: DrawContext, feet: number, hem = ''): string {
  const { colors } = context;
  const at = (x: number, y: number) => `${round2(feet + x)} ${y}`;
  const blanket = `M9-27.6V-35C9-38.6 5-39.6 0-40.2C-9-41.4 ${at(21, -38.4)} ${at(14.4, -37.6)}C${at(10.4, -37.2)} ${at(9.4, -42)} ${at(4.6, -41.6)}C${at(0.2, -41.2)} ${at(-0.6, -34.6)} ${at(0.4, -27.6)}${hem}Z`;
  return `${filled('M8.6-27H25C30-29 30.4-41 27-45.4C23.6-49 10-40 8.6-27Z', WHITE)}${filled(blanket, colors.bright)}
  <g data-flat="1">${stroked('M8-31.4C0-29.4-7-30.6-13.4-34.2', mix(colors.main, WHITE, 0.55), 5.4)}<ellipse transform="translate(-16.4 -35.8) rotate(28)" rx="3.3" ry="2.6" fill="${SKIN}"/></g>
  <g transform="translate(12.4 -42) rotate(21)">${patientsHead(context)}</g>`;
}

/** Left of the ring's middle, and through its opening: the table goes in, and the far side of the ring hides its end. */
const THROUGH_THE_RING = 'M-90-90H17.8V0H-90ZM5.6-38A12.2 20.8 0 1 1 30-38A12.2 20.8 0 1 1 5.6-38Z';

const FOOT_OF_TABLE = 'M-30-25H-15C-15.6-15-13.4-7.6-9.4-2H-35.6C-31.6-7.6-29.4-15-30-25Z';

function scannerWithPatient(context: DrawContext): string {
  const { body, colors } = context;
  return `${gantry(context)}${filled(FOOT_OF_TABLE, body)}
  <rect data-flat="1" x="-38.4" y="-4" width="31.8" height="4" rx="2" fill="${mix(body, colors.dark, 0.42)}"/>
  <g style="clip-path:path('${THROUGH_THE_RING}') view-box"><rect x="-46" y="-28" width="80" height="5.4" rx="2.7" fill="${mix(body, WHITE, 0.86)}"/></g>${patient(context, -44)}`;
}

/** Close-up: the line is the table, and the ring rises behind it. */
const enlarged = (markup: string): string => `<g transform="translate(-8 42.8) scale(1.55)">${markup}</g>`;
/** There the blanket hangs over the edge of the table. */
const HEM = 'C-31-25-30.6-23.2-28-23.4C-23-23.8-21-25.2-16.6-24.4C-12-23.6-9-25-4.6-24.2C-.8-23.6 4-23 6.6-23.4C9-23.8 9.4-25.6 9-27.6';

const scanner: Subject = {
  name: 'Brain scanner',
  coat: { onLight: '#3F78D8', onDark: '#7FB0F5', closeup: '#3F78D8' },
  standing: { outline: [[2, -70, 39, -60], [-4, -60, 45, -43], [-46, -43, 46, -22], [-39, -22, 44, 0]], draw: scannerWithPatient },
  closeup: {
    outline: [[2, -65, 46, -59], [-4, -59, 53, -51], [-9, -51, 58, -40], [-14, -40, 62, -24], [-57, -24, 63, 0]],
    draw: (context) => enlarged(gantry(context)),
    drawFront: (context) => enlarged(patient(context, -31, HEM)),
  },
};

export const brainSubjects: readonly Subject[] = [mouse, scanner];
