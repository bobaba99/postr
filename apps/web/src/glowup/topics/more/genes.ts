/** More drawings for genes and DNA: a chromosome with Mendel's garden, and a cell with its lab. */
import { WHITE, contrast, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, Drawing, MoreDrawings, SceneryObject } from '../../drawing/types';
import type { LookColors } from '@postr/shared';
import { pieceOutline, type Strand } from '../genes';
import { genesSubjects } from './genesSubjects';

const GOLD = '#F2C14E';
const TEAL = '#2FB3A8';

const gaze = (colors: LookColors) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

/** What `region` lets through of a drawing: a stripe painted on a round arm keeps the arm's light and shade. */
const within = (region: string, markup: string): string => `<g style="clip-path:path('${region}') view-box">${markup}</g>`;

// ── Subject: a chromosome ──

/** One of two sister chromatids: a plump rod that bends to the side `away` from its sister, above and below the centromere (place 0). */
const chromatid = (away: 1 | -1, above: number, below: number): Strand => ({
  middle: (place) => [away * (7.8 + (place < 0 ? above : below) * place * place), -37.6 + (place < 0 ? 25.6 : 28) * place],
  halfWidth: (place) => 9.7 - 1.7 / (1 + 9 * place * place),
});
const SISTERS = [chromatid(-1, 10, 11), chromatid(1, 9, 11.8)];
const RODS = SISTERS.map((rod) => pieceOutline(rod, [-1, -1], [1, 1], [true, true]));

/** Stretches of both sisters, a little wider than they are. The sisters are copies, so their bands lie at the same places. */
const stretches = (places: readonly (readonly [number, number])[]) =>
  SISTERS.map((rod) => places.map(([from, to]) => pieceOutline({ ...rod, halfWidth: () => 13 }, [from, from], [to, to], [false, false])).join(''));
const BANDS = stretches([[-0.84, -0.66], [0.47, 0.59], [0.71, 0.89]]);
/** All but the telomeres. These are painted first and the arms over them, so no dark rim shows around the pale ends. */
const ARMS = stretches([[-1.02, 1.02]]);

/** Covers the seam between the sisters where the centromere joins them; its upper and lower edges let the shade run out in points. */
const JOINT = 'M-4.4-47L-.5-35L3.6-47L9-31C9-26 7.4-22.6 5.8-19.8L2-23Q0-26.4-2-23L-6.8-18.8C-8.4-22-9-26-9-31Z';

/** Both sisters in one color, or only those stretches of them. */
const painted = (color: string, regions?: readonly string[]): string =>
  RODS.map((rod, i) => (regions ? within(regions[i]!, filled(rod, color)) : filled(rod, color))).join('');

/** Darker than the arms, or lighter where the arms are nearly black themselves. */
function bandColor(body: string, colors: LookColors): string {
  const darker = mix(body, colors.dark, 0.42);
  return contrast(darker, body) > 1.25 ? darker : mix(body, WHITE, 0.3);
}

const chromosome = ({ body, line, colors }: DrawContext): string =>
  `${painted(GOLD)}${painted(body, ARMS)}<path data-flat="1" d="${JOINT}" fill="${body}"/>${painted(bandColor(body, colors), BANDS)}
  ${eyes(0, -43, 12.4, 17.2, gaze(colors))}${smile(-0.4, -31.8, 7.6, line)}`;

const chromosomeStanding: Drawing = {
  outline: [[-27.6, -73, 26.6, -54], [-22.8, -54, 21.8, -24], [-28.6, -24, 29.4, 0]],
  draw: chromosome,
};
const chromosomeCloseup: Drawing = {
  outline: [[-40, -81, 38.6, -57], [-35.8, -57, 34.4, -46], [-29, -46, 28.4, -26], [-36, -26, 37.4, 0]],
  draw: (context) => `<g transform="translate(0 25) scale(1.45)">${chromosome(context)}</g>`,
};

// ── Subject: a cell ──

const MEMBRANE =
  'M-18 0C-30 0-39.6-7-41-18C-42-25.6-39.8-30-38.6-36C-36-49-25.6-60-12-62.2C-4.6-63.4 0-66 8-65.4C22-64.4 33.8-53.4 36.8-40' +
  'C38.4-33 42.6-28 42-18C41.2-7 31 0 18 0Z';

/** A bean with one folded membrane inside. */
const mitochondrion = (place: string, colors: LookColors) =>
  `<g transform="${place}"><rect x="-11" y="-6.2" width="22" height="12.4" rx="6.2" fill="${colors.bright}"/>
  <g data-flat="1">${stroked('M-7.2 1.6C-7.4-4.6-4.2-4.4-3.6 0S-.6 4.4 0 0S3-4.4 3.6 0S7.4 4.6 7.2-1.6', mix(colors.bright, WHITE, 0.72), 1.7)}</g></g>`;

/** The cell without its face: membrane, a fold of the endoplasmic reticulum, Golgi with two vesicles, nucleus and two mitochondria. */
function openCell(body: string, colors: LookColors, inside: string): string {
  const golgi = stroked('M13.2-48.4Q16.8-46.8 18-43M14.4-53.4Q21-51 23-42.8M18.6-55Q24.8-52 27-44.8', GOLD, 2.5);
  const folds = stroked('M9.2-47C17-41 18.5-27.6 11.8-18.4C10.2-16 13.6-13.6 15.4-16C21-23.6 22-31.6 19.4-37.6', mix(body, colors.chart, 0.12), 2.4);
  return `<path d="${MEMBRANE}" fill="${body}"/><path data-flat="1" transform="translate(0 -3.9) scale(.9 .878)" d="${MEMBRANE}" fill="${inside}"/>
  <g data-flat="1">${folds}${golgi}<g fill="${GOLD}"><circle cx="26.6" cy="-36.2" r="1.8"/><circle cx="31.2" cy="-32.4" r="1.3"/></g></g>
  <circle data-flat="1" cx="-9" cy="-31" r="21.6" fill="${mix(colors.chart, WHITE, 0.55)}"/><circle cx="-9" cy="-31" r="20" fill="${colors.chart}"/>
  ${mitochondrion('translate(26 -17) rotate(-28) scale(.86)', colors)}${mitochondrion('translate(-30.6 -17.6) rotate(64) scale(.62)', colors)}`;
}

const cell = ({ body, colors, onDark }: DrawContext): string =>
  `${openCell(body, colors, mix(body, WHITE, onDark ? 0.42 : 0.66))}${eyes(-9.4, -34, 12, 16.2, gaze(colors))}${smile(-10, -23.4, 7.2, WHITE)}`;

const cellStanding: Drawing = {
  outline: [[-23.6, -66, 26, -58], [-34, -58, 34.2, -48], [-39.2, -48, 39, -34], [-41.6, -34, 42.4, 0]],
  draw: cell,
};
const cellCloseup: Drawing = {
  outline: [[-34, -83.4, 37.6, -72], [-48.6, -72, 48.8, -58], [-56.6, -58, 56, -38], [-60.2, -38, 61.4, 0]],
  draw: (context) => `<g transform="translate(0 12) scale(1.45)">${cell(context)}</g>`,
};

// ── Scenery: the garden where peas gave away how traits are inherited ──

/** One leaflet of a pea plant, from its foot at (x, y) toward the upper right, or the upper left. */
const leaflet = (x: number, y: number, side: 1 | -1, size = 1): string => {
  const at = (dx: number, dy: number) => `${round2(x + side * dx * size)} ${round2(y + dy * size)}`;
  return `M${at(0, 0)}C${at(0.6, -4.4)} ${at(5.4, -7)} ${at(9.6, -5.4)}C${at(9.4, -1.4)} ${at(4.6, 1.6)} ${at(0, 0)}Z`;
};

/** A pea plant climbs a stake; it has a flower and a pod. */
const peaPlant: SceneryObject = {
  width: 21,
  height: 31.6,
  draw: ({ rim, deep, near, lit, warm }) => `<path d="M-1.2 0V-30L0-31.6L1.2-30V0Z" fill="${rim}"/>
  ${filled(leaflet(0.6, -4, 1) + leaflet(-0.6, -13.4, -1) + leaflet(0.8, -20.4, 1, 0.9), deep)}${stroked('M-1.8-.7C-5-5 5.4-7.6 0-13C-4.6-17.4 4.4-20 .4-25.6', deep, 1.5)}
  ${filled(leaflet(-0.6, -5, -1) + leaflet(0.8, -12.4, 1) + leaflet(-0.6, -21.6, -1, 0.9), near)}
  <path d="M-3-18C-7.6-17.6-10.2-12.6-8.8-6.2C-4.8-8-1.8-12.8-3-18Z" fill="${lit}"/>${stroked('M-4.8-14.8h.01M-6.2-11.9h.01M-7.3-9.1h.01', near, 1.7)}
  <path d="M1.4-26.4C-1.4-30.4 2.4-32.4 5-30.4C8-32 10.6-29.4 8.4-26C6.6-23.6 3.4-23.8 1.4-26.4Z" fill="${warm}"/><path d="M3-26C4.4-28.6 6.4-28.2 6.8-25.8C5.8-24.6 4.2-24.6 3-26Z" fill="${lit}"/>`,
};

/** The table of a cross on a garden sign: both parents pass on either form, so three peas look alike and one does not. */
const crossTable: SceneryObject = {
  width: 20,
  height: 21.4,
  draw: ({ rim, deep, near, lit, warm }) => `${stroked('M0-6V0', deep, 2.8, 'butt')}<rect x="-10" y="-21.4" width="20" height="17" rx="2" fill="${rim}"/><rect x="-8.6" y="-20" width="17.2" height="14.2" rx="1" fill="${lit}"/>
  ${stroked('M-4.6-19V-6.9M1.6-16.2V-6.9M-7.6-16.2H7.6M-4.6-11.4H7.6', near, 1)}${stroked('M-1.5-18.2h.01M-6.6-13.8h.01', near, 1.7)}${stroked('M4.7-18.2h.01M-6.6-8.9h.01', warm, 1.7)}
  ${stroked('M-1.5-13.8h.01M4.7-13.8h.01M-1.5-8.9h.01', near, 2.7)}${stroked('M4.7-8.9h.01', warm, 2.7)}`,
};

/** An open pod with three peas of one color and one of the other. */
const peaPod: SceneryObject = {
  width: 23,
  height: 11,
  draw: ({ rim, deep, near, lit, warm }) => `<g transform="translate(0 -1.6) rotate(-9)"><path d="M-10.4-3.6C-6-8.6 5.4-9 10.6-4.4L0-1.6Z" fill="${deep}"/>
  <g fill="${lit}"><circle cx="-5.6" cy="-4.8" r="2.3"/><circle cx="-.8" cy="-5" r="2.6"/><circle cx="8.2" cy="-4.8" r="1.6"/></g><circle cx="4.2" cy="-5" r="2.5" fill="${warm}"/>
  <path d="M-10.4-3.6C-6-1.8 5.4-2 10.6-4.4L11.6-5.4C10.4-1 5.4 1.4 0 1.4C-5.4 1.4-9.4-.4-10.4-3.6Z" fill="${near}"/>${stroked('M-10-3.4C-5.6-1.8 5.4-2 10.6-4.6', rim, 1.2)}
  ${stroked('M-10.2-3.4Q-11.8-5.2-10.8-7.6', deep, 1.4)}</g>`,
};

/** A fruit fly from above: two wings, six legs and red eyes. */
const fruitFly: SceneryObject = {
  width: 17,
  height: 15,
  draw: ({ rim, deep, near, lit, warm }) => `<g transform="rotate(-38) translate(0 -2)">${stroked('M-1.6-2.4L-4.2-6M1.6-2.4L4.2-6M-2-.6L-5.8-2M2-.6L5.8-2M-1.4 5L-3 10.4M1.4 5L3 10.4', deep, 0.9)}
  <path d="M-1.6 .4C-7.4 1.4-9.4 6-7.6 9.2C-4.2 9.4-1.4 5.4-1 1.4ZM1.6 .4C7.4 1.4 9.4 6 7.6 9.2C4.2 9.4 1.4 5.4 1 1.4Z" fill="${lit}"/>
  <path d="M-2.2 1C-3 5.4-1.8 8.6 0 9.4C1.8 8.6 3 5.4 2.2 1Z" fill="${rim}"/>${stroked('M-2 4.4H2M-1.6 6.8H1.6', deep, 1.1, 'butt')}<ellipse cy="-.6" rx="2.6" ry="2.8" fill="${near}"/>
  <circle cx="-1.7" cy="-4.2" r="1.7" fill="${warm}"/><circle cx="1.7" cy="-4.2" r="1.7" fill="${warm}"/><ellipse cy="-4" rx="1" ry="1.5" fill="${near}"/></g>`,
};

// ── Scenery: a cell lab ──

/** Two micropipettes hang on their stand. */
const pipetteStand: SceneryObject = {
  width: 20,
  height: 32,
  draw: ({ rim, deep, near, lit, warm }) => {
    const pipette = (x: number) => `<path d="M${x - 0.7}-30.6H${x + 0.7}V-26H${x - 0.7}Z" fill="${near}"/><rect x="${x - 1.9}" y="-32" width="3.8" height="2" rx=".9" fill="${warm}"/>
    <path d="M${x - 1.7}-27.8H${x + 1.7}Q${x + 2.9}-27.8 ${x + 2.9}-26.6V-18.4L${x + 1.2}-13.4V-8.6H${x - 1.2}V-13.4L${x - 2.9}-18.4V-26.6Q${x - 2.9}-27.8 ${x - 1.7}-27.8Z" fill="${lit}"/>${stroked(`M${x}-25.4V-23.6`, near, 1.7)}<path d="M${x - 1.2}-8.6H${x + 1.2}L${x + 0.5}-3.4H${x - 0.5}Z" fill="${warm}"/>`;
    return `${stroked('M0-26V-2', deep, 2.4)}<path d="M-8.6 0V-1.2Q-8.6-3-6.8-3H6.8Q8.6-3 8.6-1.2V0Z" fill="${rim}"/>${pipette(-6.4)}${pipette(6.4)}${stroked('M-8.4-20.2H8.4', rim, 2.4)}<circle cy="-27" r="2.2" fill="${rim}"/>`;
  },
};

/** A culture flask, its neck to one side, with pink medium over the cells. */
const cultureFlask: SceneryObject = {
  width: 18.4,
  height: 23.6,
  draw: ({ rim, near, lit, warm }) => `<path d="M-7.2 0Q-8.8 0-8.8-1.6V-10.8Q-8.8-12-7.8-12.6L-1.2-16.6L1-20.4L6.4-17.2L4.2-13.4L5.4-11.4Q5.8-10.8 5.8-10V-1.6Q5.8 0 4.2 0Z" fill="${lit}"/>
  <path d="M-7.2-7.4H4.2V-2.4Q4.2-1.6 3.4-1.6H-6.4Q-7.2-1.6-7.2-2.4Z" fill="${warm}"/><rect transform="translate(4.4 -19.6) rotate(30)" x="-4.2" y="-2.3" width="8.4" height="4.6" rx="1.2" fill="${rim}"/>${stroked('M-5.4-10.4H-1.4', near, 1.2)}`,
};

/** A plate with wells, a few of them positive. */
const wellPlate: SceneryObject = {
  width: 22,
  height: 10.6,
  draw: ({ rim, deep, near, lit, warm }) => {
    const wells = (places: readonly (readonly [number, number])[], color: string) => stroked(places.map(([x, y]) => `M${x} ${y}h.01`).join(''), color, 2.4);
    return `<path d="M-11-3.6L-7.6-10H7.6L11-3.6V-1.4Q11 0 9.6 0H-9.6Q-11 0-11-1.4Z" fill="${deep}"/><path d="M-11-3.6L-7.8-9.6Q-7.4-10.6-6.4-10.6H6.4Q7.4-10.6 7.8-9.6L11-3.6Z" fill="${lit}"/>
    ${wells([[-5.6, -8.4], [-1.9, -8.4], [5.6, -8.4], [-7, -5.2], [2.4, -5.2]], near)}${wells([[1.9, -8.4], [-2.4, -5.2], [7, -5.2]], warm)}${stroked('M-10-3.2H10', rim, 1.2)}`;
  },
};

/** A plasmid: a closed ring of DNA with one gene set into it. */
const plasmid: SceneryObject = {
  width: 15,
  height: 15,
  draw: ({ rim, lit, warm }) => `<circle r="5.6" fill="none" stroke="${rim}" stroke-width="2" stroke-dasharray="1.1 1.832"/><g fill="none" stroke="${lit}" stroke-width="1.2"><circle r="6.9"/><circle r="4.3"/></g>${stroked('M-4.9-2.7A5.6 5.6 0 0 1 2.7-4.9', warm, 3.8, 'butt')}`,
};

// ── Heading icons ──

/** Two sister chromatids that touch at the centromere, short above it and long below. One band on both keeps them from looking like a letter. */
const chromosomeIcon = (color: string, hole: string): string =>
  `${stroked('M-3.4-4.6Q.6-1.7-3.9 4.4M3.4-4.6Q-.6-1.7 3.9 4.4', color, 3.5)}${stroked('M-5.4 .5L-.6 3.6M5.4 .5L.6 3.6', hole, 1.2, 'butt')}`;

const SMALL_CELL = 'M-2.2-5.7C.4-6.5 3-6 4.6-4.1C5.9-2.5 6.5-.9 6.1 1.4C5.6 4.2 3.4 5.9 .4 6C-2.8 6.1-5.2 4.6-5.9 1.9C-6.3 .3-5.7-.8-5.5-2C-5.1-4-4.1-5.2-2.2-5.7Z';

/** A cell with its nucleus and one mitochondrion. */
const cellIcon = (color: string, hole: string): string =>
  `${filled(SMALL_CELL, color)}<path transform="scale(.75)" d="${SMALL_CELL}" fill="${hole}"/><circle cx="-1" cy="-.8" r="2.2" fill="${color}"/>${stroked('M1.3 2.6L2.8 1.4', color, 1.5)}`;

// ── Bottom borders ──

/** The human chromosomes 1 to 22, X and Y: length, and how far along the centromere lies, in millions of base pairs (assembly GRCh38). */
const KARYOTYPE: readonly (readonly [length: number, centromere: number])[] = [
  [249, 123], [242, 94], [198, 91], [190, 50], [182, 49], [171, 60], [159, 60], [145, 45], [138, 43], [134, 40], [135, 53], [133, 36],
  [114, 18], [107, 17], [102, 19], [90, 37], [83, 25], [80, 18], [59, 26], [64, 28], [47, 12], [51, 15], [156, 61], [57, 10],
];

/** One arm of a lying chromosome: a bar with round ends. */
function arm(left: number, right: number, bottom: number, thickness: number): string {
  const r = Math.min(thickness, right - left) / 2;
  const [from, to, high, low] = [round2(left + r), round2(right - r), round2(bottom - thickness + r), round2(bottom - r)];
  const corner = `A${round2(r)} ${round2(r)} 0 0 1`;
  return `M${from} ${round2(bottom - thickness)}H${to}${corner} ${round2(right)} ${high}V${low}${corner} ${to} ${round2(bottom)}H${from}${corner} ${round2(left)} ${low}V${high}${corner} ${from} ${round2(bottom - thickness)}Z`;
}

/** The whole human genome in one line, every chromosome to scale and with its waist in the right place. Where there is room, one more stands at the end. */
function karyotype({ colors, zone }: BorderContext): string {
  const size = Math.min(16.4, zone.tall - 0.6) / 73;
  const end = zone.tall ? zone.right - 58 * size - 5 : zone.right;
  const gap = Math.min(3, (end - zone.left) / 130);
  const million = (end - zone.left - gap * (KARYOTYPE.length - 1)) / KARYOTYPE.reduce((sum, [length]) => sum + length, 0);
  const thickness = Math.min(3.6, zone.thin * 0.72, 40 * million);
  const waist = thickness * 0.09; // each arm reaches this far past the centromere, so their round ends meet in a narrow neck
  const line = KARYOTYPE.map(([length, centromere], i) => {
    const left = KARYOTYPE.slice(0, i).reduce((x, [before]) => x + before * million + gap, zone.left);
    const middle = left + centromere * million;
    return arm(left, middle + waist, zone.bottom, thickness) + arm(middle - waist, left + length * million, zone.bottom, thickness);
  }).join('');
  if (!zone.tall) return filled(line, colors.main);
  const place = `translate(${round2(zone.right - 29.6 * size)} ${round2(zone.bottom)}) scale(${round2(size)})`;
  return `${filled(line, colors.main)}<g data-flat="1" transform="${place}">${painted(GOLD)}${painted(colors.chart, ARMS)}${filled(JOINT, colors.chart)}</g>`;
}

/** One cell, two, four, eight: each row is the one before it after a division. Where there is room, a larger cell ends the line. */
function dividingCells({ colors, zone }: BorderContext): string {
  const size = Math.min(14.6, zone.tall - 0.6) / 65.4;
  const length = (zone.tall ? zone.right - 84 * size - 5 : zone.right) - zone.left;
  const pitchFor = (rows: number) => length / (2 ** rows + rows - 2); // all cells, and the room of one between two rows
  const rowCount = [6, 5, 4].find((rows) => pitchFor(rows) > 4.6) ?? 3;
  const pitch = pitchFor(rowCount);
  const height = Math.min(5.8, zone.thin, pitch * 1.05);
  const [line, gap] = [1, 0.5];
  const middle = round2(zone.bottom - height / 2);
  const across = Array.from({ length: rowCount }, (_, row) => Array.from({ length: 2 ** row }, (_cell, i) => zone.left + (2 ** row - 1 + row + i) * pitch)).flat();
  const cells = across.map((x, i) => {
    const nucleus = round2(x + pitch * (0.42 + 0.06 * (i % 3)));
    return `<rect x="${round2(x + (gap + line) / 2)}" y="${round2(zone.bottom - height + line / 2)}" width="${round2(pitch - gap - line)}" height="${round2(height - line)}" rx="${round2((height - line) / 2)}"/><path d="M${nucleus} ${middle}h.01" stroke-width="${round2(height * 0.36)}"/>`;
  }).join('');
  const last = zone.tall ? `<g transform="translate(${round2(zone.right - 42 * size)} ${round2(zone.bottom)}) scale(${round2(size)})">${openCell(TEAL, colors, mix(TEAL, WHITE, 0.66))}</g>` : '';
  return `<g fill="none" stroke="${colors.main}" stroke-width="${line}" stroke-linecap="round">${cells}</g>${last}`;
}

export const genesMore: MoreDrawings = {
  subjects: [
    { name: 'Chromosome', standing: chromosomeStanding, closeup: chromosomeCloseup },
    { name: 'Cell', coat: { onLight: TEAL, onDark: TEAL, closeup: TEAL }, standing: cellStanding, closeup: cellCloseup },
    ...genesSubjects,
  ],
  sceneries: [
    { far: 'roofs', near: 'hills', specks: 'leaves', farHeight: 0.5, nearHeight: 0.3, objects: [peaPlant, crossTable, peaPod], inTheAir: fruitFly },
    { far: 'clouds', near: 'clouds', specks: 'bubbles', farHeight: 0.46, nearHeight: 0.18, objects: [pipetteStand, cultureFlask, wellPlate], inTheAir: plasmid },
  ],
  headingIcons: [chromosomeIcon, cellIcon],
  bottomBorders: [karyotype, dividingCells],
  doubles: [[4, 1]], // the pea pod
};
