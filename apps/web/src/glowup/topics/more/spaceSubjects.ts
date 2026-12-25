/** Two more subjects for space: a rover that drills into a rock, and a satellite with its solar wings. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { LILAC } from './space';

const PALE = '#E6E1FA';
/** Solar cells are blue; on a dark banner a lighter blue. */
const cells = ({ onDark }: DrawContext) => (onDark ? '#6A86F2' : '#3F5BD6');
const seams = (color: string) => mix(color, WHITE, 0.62);

/** Frames, masts and other metal parts: the look's dark, or lilac on a dark banner. */
const metal = ({ onDark, colors }: DrawContext) => (onDark ? LILAC : colors.dark);

const gaze = ({ colors }: DrawContext) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

/** A box with rounded corners. */
const slab = (left: number, top: number, right: number, bottom: number, corner: number) =>
  `M${left + corner} ${top}H${right - corner}Q${right} ${top} ${right} ${top + corner}V${bottom - corner}Q${right} ${bottom} ${right - corner} ${bottom}H${left + corner}Q${left} ${bottom} ${left} ${bottom - corner}V${top + corner}Q${left} ${top} ${left + corner} ${top}Z`;

/** A bowl that listens upward, its receiver in front of it. */
const dish = (place: string, frame: string, receiver: string) =>
  `<g transform="${place}"><path d="M-11-3C-9.4 4.4-4.6 6.4 0 6.4C4.6 6.4 9.4 4.4 11-3Z" fill="${LILAC}"/><g data-flat="1"><ellipse cy="-3" rx="11" ry="3" fill="${LILAC}"/><ellipse cy="-3" rx="9.4" ry="1.9" fill="${PALE}"/>${stroked('M0-2.8V-8.6', frame, 1.7)}<circle cy="-10" r="2.2" fill="${receiver}"/></g></g>`;

// ── A rover ──

const TEAL = '#1E9C9A';
const ROCK = '#C25A3C';

const wheel = (place: string, tire: string) =>
  `<g data-flat="1" transform="${place}"><circle r="8.4" fill="${tire}"/><circle r="4.7" fill="${PALE}"/><circle r="1.9" fill="${tire}"/></g>`;

/** The camera head on its mast. It leans toward the title. */
const roverHead = (context: DrawContext, tilt: number) => `<g transform="rotate(${tilt} -13 -40)"><g data-flat="1">${filled('M-20-52.6H-6L-9.6-46V-39.4H-16.4V-46Z', metal(context))}</g>
  <path d="${slab(-33, -75, 5, -51, 7.6)}" fill="${context.body}"/>${eyes(-15, -63.8, 12.8, 17.4, gaze(context))}${smile(-15.2, -55.8, 7, context.line)}</g>`;

/** The deck on top of the body, covered with solar cells. */
const deck = (color: string) =>
  `<g data-flat="1"><path d="${slab(-26, -40.4, 30, -36, 1.6)}" fill="${color}"/>${stroked('M-16.7-40.4V-36M-7.4-40.4V-36M2-40.4V-36M11.4-40.4V-36M20.7-40.4V-36', seams(color), 1.1, 'butt')}</g>`;

/** Three wheels on each side. The front one hangs on the rocker, the other two on the bogie behind it. */
function standingRover(context: DrawContext): string {
  const { body, colors, onDark } = context;
  const frame = metal(context);
  const tire = onDark ? '#8C82D0' : colors.dark;
  const near = [-18, 2, 22];
  return `<g data-flat="1" fill="${onDark ? '#6A62A8' : '#5A5A8C'}">${near.map((x) => `<circle cx="${x + 5.8}" cy="-9.2" r="7.8"/>`).join('')}</g>
  <path d="${slab(-21, -38, 25, -19, 4.4)}" fill="${body}"/><g data-flat="1"><path d="${slab(6, -33, 20, -26.4, 2)}" fill="${PALE}"/><circle cx="10.4" cy="-29.7" r="1.5" fill="${colors.bright}"/><circle cx="15.6" cy="-29.7" r="1.5" fill="${colors.chart}"/></g>
  <g data-flat="1">${stroked('M17.6-39L21-46', frame, 2.8)}</g>${dish('translate(22 -48.6) rotate(28)', frame, colors.bright)}${roverHead(context, -4)}${deck(cells(context))}
  ${filled('M-43.6 0C-44-2.6-42.8-6-40.4-6.8L-34.6-8Q-32.8-8.2-31.8-6.8C-30.2-4.6-29.2-2-28.8 0Z', ROCK)}
  <g data-flat="1">${stroked('M-19.4-28L-35-32.4L-36.4-17', frame, 3.2)}<circle cx="-35" cy="-32.4" r="3" fill="${colors.bright}"/><circle cx="-36.4" cy="-16.4" r="4" fill="${frame}"/>${filled('M-38.8-13.4H-34L-35.8-6.8H-37Z', frame)}</g>
  <g data-flat="1">${stroked('M-18-8.4L-6-21.4L12-15M2-8.4L12-15L22-8.4', frame, 3.3)}<circle cx="-6" cy="-21.4" r="3.3" fill="${frame}"/><circle cx="12" cy="-15" r="2.5" fill="${frame}"/></g>
  ${near.map((x) => wheel(`translate(${x} -8.4)`, tire)).join('')}`;
}

/** The same rover, twice as large, comes up from behind the line … */
function largeRover(context: DrawContext): string {
  const { body, colors } = context;
  const frame = metal(context);
  return `<g transform="translate(8 48) scale(1.82) rotate(4 0 -36)"><path d="${slab(-21, -38, 25, -9, 4.4)}" fill="${body}"/><g data-flat="1">${stroked('M13.6-39L17-46', frame, 2.8)}</g>
  ${dish('translate(17 -48.6) rotate(28)', frame, colors.bright)}<g transform="translate(-1 2.8)">${roverHead(context, -8)}</g>${deck(cells(context))}</g>
  <g data-flat="1">${stroked('M-39-9L-2-9.6L34 9', frame, 6)}<circle cx="-2" cy="-9.6" r="5.8" fill="${frame}"/></g>`;
}

/** … and its front wheel climbs over it. */
const wheelOverTheLine = ({ colors }: DrawContext) => wheel('translate(-41 -8.6) scale(1.9)', colors.dark);

const rover: Subject = {
  name: 'Rover',
  coat: { onLight: TEAL, onDark: TEAL, closeup: TEAL },
  standing: { outline: [[-34.9, -76, 3.6, -60], [-34.4, -60, 30.6, -50], [-26, -50, 33.2, -35.5], [-40.3, -35.5, 25, -17], [-43.7, -17, 35.6, 0]], draw: standingRover },
  closeup: { outline: [[-57.1, -86.5, 13, -58], [-56.3, -58, 56.5, -39.5], [-29, -39.5, 60.6, -29], [-57, -29, 62.8, 0]], draw: largeRover, drawFront: wheelOverTheLine },
};

// ── A satellite ──

/** A wing on its strut, with two rows of solar cells. */
function wing(context: DrawContext, side: 1 | -1, columns: number, cell: number): string {
  const color = cells(context);
  const end = 19 + columns * cell;
  const across = Array.from({ length: columns - 1 }, (_, i) => `M${19 + (i + 1) * cell}-12V12`).join('');
  return `<g transform="scale(${side} 1)"><g data-flat="1">${stroked('M14.9 0H20', metal(context), 2.8, 'butt')}</g><path d="${slab(19, -12, end, 12, 1.4)}" fill="${color}"/><g data-flat="1">${stroked(`${across}M19 0H${end}`, seams(color), 1.2, 'butt')}</g></g>`;
}

/** The box with the face, down to `bottom`, and an antenna `mast` units long. */
function satelliteBox(context: DrawContext, bottom: number, mast: number): string {
  const { body, line, colors } = context;
  return `<g data-flat="1">${stroked(`M5-18V${-19 - mast}`, metal(context), 2.2)}</g><circle cx="5" cy="${-21 - mast}" r="3.1" fill="${body}"/>
  <path d="${slab(-15, -19, 15, bottom, 5)}" fill="${body}"/><path data-flat="1" d="M-15 9.6H15V12.8H-15Z" fill="${colors.main}"/>
  ${eyes(-.3, -5.2, 10.8, 14.4, gaze(context))}${smile(-.5, 2.8, 6.8, line)}`;
}

/** It floats above the ledge; its dish listens down to the Earth. */
const floatingSatellite = (context: DrawContext) =>
  `<g transform="translate(0 -40) rotate(-18)"><g data-flat="1">${stroked('M0 16V23', metal(context), 3.4, 'butt')}</g>${dish('translate(0 25) rotate(180)', metal(context), context.colors.bright)}
  ${wing(context, -1, 3, 8.4)}${wing(context, 1, 3, 8.4)}${satelliteBox(context, 18, 5.4)}</g>`;

const LARGE_SATELLITE = 'translate(1 -26) scale(1.8) rotate(-10)';
/** Its box and one wing, nearly twice as large, come up from behind the line … */
const largeSatellite = (context: DrawContext) => `<g transform="${LARGE_SATELLITE}">${wing(context, 1, 2, 6.2)}${satelliteBox(context, 30, 2.6)}</g>`;

/** … and the other wing lies over it. */
const wingOverTheLine = (context: DrawContext) => `<g transform="${LARGE_SATELLITE}">${wing(context, -1, 2, 6.2)}</g>`;

const satellite: Subject = {
  name: 'Satellite',
  coat: { onLight: 'bright', onDark: 'bright', closeup: 'bright' },
  standing: { outline: [[-6.6, -70, 0, -65], [-19, -65, 44.6, -45.5], [-45.4, -45.5, 45.4, -34.5], [-44.6, -34.5, 19.1, -15], [-2, -15, 18.1, 0]], draw: floatingSatellite },
  closeup: { outline: [[-3, -75, 8, -63.5], [-20, -63.5, 22.8, -57], [-30.2, -57, 55.7, -41], [-58, -41, 60, -11], [-53.7, -11, 33, 0]], draw: largeSatellite, drawFront: wingOverTheLine },
};

export const spaceSubjects: readonly Subject[] = [rover, satellite];
