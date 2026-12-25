/** More drawings for the topic `weather`: a sunny, windy day and a day in the snow. */
import { WHITE, alike, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject, Subject } from '../../drawing/types';
import type { LookColors } from '@postr/shared';
import { cloud, type Puff } from '../weather';
import { weatherSubjects } from './weatherSubjects';

/** A cloud with a shaded lower right side, drawn as two outlines so that no shade falls between its puffs. */
function softCloud(puffs: readonly Puff[], color: string, colors: LookColors): string {
  const shaded = shadingFor(colors)(color)[1] ?? color;
  const towardLight = puffs.map(([x, y, r]): Puff => [x - 0.9, y - 0.7, r]);
  return `<g data-flat="1">${filled(cloud(puffs), shaded)}${filled(cloud(towardLight, -1.2, -1.9), color)}</g>`;
}

// ── The sun ──

interface Rays {
  inner: number;
  long: number;
  short: number;
  /** Half the width of a long ray at the disc. */
  foot: number;
}

/** Rays from the angle `first` on, a long one at every eighth of a turn and a short one between. A round line of their own color gives them soft corners. */
function rays({ inner, long, short, foot }: Rays, first: number, count: number, color: string): string {
  const drawn = Array.from({ length: count }, (_, i) => {
    const angle = first + i * 22.5;
    const isLong = angle % 45 === 0;
    const half = isLong ? foot : foot * 0.7;
    const height = round2(Math.sqrt(inner * inner - half * half));
    return `<path transform="rotate(${angle})" d="M-${round2(half)}-${height}Q0-${round2(2 * inner - height)} ${round2(half)}-${height}L0-${isLong ? long : short}Z"/>`;
  });
  return `<g data-flat="1" fill="${color}" stroke="${color}" stroke-width="3" stroke-linejoin="round">${drawn.join('')}</g>`;
}

const rayColor = ({ body, colors }: DrawContext) => (alike(body, colors.bright) ? colors.main : colors.bright);

const cheeks = (x: number, y: number, gap: number, width: number, { body, colors }: DrawContext) =>
  `<g data-flat="1" fill="${mix(body, colors.bright, 0.5)}">${[x - gap / 2, x + gap / 2].map((at) => `<ellipse cx="${at}" cy="${y}" rx="${width / 2}" ry="${round2(width * 0.32)}"/>`).join('')}</g>`;

/** The cloud the sun stands on. It covers the place of the four lowest rays, so they are left out. */
const FOOT_PUFFS: readonly Puff[] = [[-14, -5.6, 6], [-4, -8, 8.4], [11.4, -10.2, 12], [24.6, -6, 6.8]];

function sunOnCloud(context: DrawContext): string {
  const { body, line, colors } = context;
  return `<g transform="translate(0 -34)">${rays({ inner: 26.4, long: 36, short: 31, foot: 2.4 }, -135, 12, rayColor(context))}<circle r="21.8" fill="${body}"/></g>
  ${cheeks(-1.7, -29.6, 26.8, 5.6, context)}${eyes(-1.9, -37.6, 12.8, 17.2, { pupil: colors.dark })}${smile(-1.7, -27.4, 7.8, line)}
  ${softCloud(FOOT_PUFFS, WHITE, colors)}`;
}

function risingSun(context: DrawContext): string {
  const { body, line, colors } = context;
  return `<g transform="translate(0 -13)">${rays({ inner: 41.4, long: 58.4, short: 50, foot: 4.4 }, -90, 9, rayColor(context))}<circle r="34.6" fill="${body}"/></g>
  ${cheeks(-2.8, -13, 42.4, 8.8, context)}${eyes(-2.8, -25, 19.6, 26.8, { pupil: colors.dark })}${smile(-2.6, -9.6, 11.6, line)}`;
}

const LARGE_PUFFS: readonly Puff[] = [[-15, -5, 6], [-5.4, -8.4, 8.6], [7, -6.6, 7.4], [16.4, -4.4, 5]];

const cloudOverTheLine = ({ colors }: DrawContext) =>
  `<g transform="translate(36 5)"><path data-flat="1" d="${cloud(LARGE_PUFFS, 1.8)}" fill="${WHITE}"/>${softCloud(LARGE_PUFFS, colors.main, colors)}</g>`;

const sun: Subject = {
  name: 'Smiling sun',
  coat: { onLight: '#FFC83A', onDark: '#FFC83A', closeup: '#FFC02E' },
  standing: {
    outline: [[-2.9, -71.6, 2.9, -65], [-13.5, -65, 13.5, -61], [-30.3, -61, 30.3, -37], [-37.6, -37, 37.6, -31], [-30.3, -31, 31.6, 0]],
    draw: sunOnCloud,
  },
  closeup: {
    outline: [[-4.4, -73, 4.4, -61], [-20.6, -61, 20.6, -56], [-42.9, -56, 42.9, -34], [-47.9, -34, 47.9, -18], [-60, -18, 60, 0]],
    draw: risingSun,
    drawFront: cloudOverTheLine,
  },
};

// ── The snowman ──

const WOOD = '#8C5A3C';
const CARROT = '#FF9433';

/** What the snowman wears and holds, in colors that show on the body and on the banner. */
function winterColors({ body, colors, onDark }: DrawContext) {
  return { cloth: alike(body, colors.bright) ? colors.chart : colors.bright, hat: onDark ? colors.main : colors.dark, board: onDark ? colors.main : colors.chart };
}

/** A top hat; its middle is the middle of the brim. */
const topHat = (color: string, band: string) =>
  `<path d="M-8.4-1L-9.4-14.6Q-9.5-16.6-7.5-16.6H7.5Q9.5-16.6 9.4-14.6L8.4-1Z" fill="${color}"/><path data-flat="1" d="M-8.7-5.6H8.7L8.4-1H-8.4Z" fill="${band}"/><rect data-flat="1" x="-13.8" y="-2" width="27.6" height="3.8" rx="1.9" fill="${color}"/>`;

/** The snowman's thermometer on a board in the snow. The column is short: it is cold. */
const thermometer = (board: string, colors: LookColors) =>
  `<rect x="-6.4" y="-47" width="12.8" height="46" rx="4" fill="${board}"/><g data-flat="1"><path d="M-3.8-41.4A2.4 2.4 0 0 1 1-41.4V-15.2A4.4 4.4 0 1 1-3.8-15.2Z" fill="${WHITE}"/><circle cx="-1.4" cy="-11.6" r="2.9" fill="${colors.bright}"/>${stroked('M-1.4-12V-23', colors.bright, 2)}${stroked('M2.6-40H4.4M2.6-35.4H4.4M2.6-30.8H4.4M2.6-26.2H4.4M2.6-21.6H4.4', WHITE, 1.1, 'butt')}</g>`;

/** The head from chin to hat, with a carrot that points at the title. Its middle is the middle of the head. */
function snowmanHead(context: DrawContext): string {
  const { body, line, colors } = context;
  const { cloth, hat } = winterColors(context);
  return `<circle r="15.6" fill="${body}"/>${eyes(-2.8, -2.8, 10, 13.6, { pupil: colors.dark })}${smile(-1.8, 10, 6, line)}
  <path d="M-1.4 .8C.8 1.6 .6 6-2 6.6C-7.4 7.2-15.4 6.6-20.8 5.2C-21.8 4.8-21.6 4-20.8 3.8C-14.4 2.2-7.4 .8-1.4 .8Z" fill="${CARROT}"/>
  <g transform="translate(1.8 -12.4) rotate(9)">${topHat(hat, cloth)}</g>`;
}

/** The scarf around the neck; (0, 0) is the middle of the neck. */
const scarf = (color: string) => `<path d="M-14.6-5.4C-8 0 8.4 0 15-5.4L17.2 .6C9.8 7-9.4 7-16.8 .6Z" fill="${color}"/>`;

/** Its knot and its short end, `length` below the knot. */
const scarfEnd = (color: string, length: number) =>
  `<path d="M3.4 3L11.4 1.6L${round2(11.4 + length * 0.28)} ${round2(1.6 + length)}L${round2(3.4 + length * 0.26)} ${round2(2.8 + length)}Z" fill="${color}"/><path d="M1.8 1.6Q1-2 4.6-2.8L8-3.6Q11.4-4.3 12.2-.7L12.6 1.5Q13.2 4.9 9.8 5.7L6.2 6.3Q2.6 6.9 2 3.5Z" fill="${color}" data-lit=".6"/>`;

function standingSnowman(context: DrawContext): string {
  const { body, colors } = context;
  const { cloth, board } = winterColors(context);
  return `<g transform="translate(-27.6 0) scale(.9)">${thermometer(board, colors)}</g><g data-flat="1">${stroked('M24-27L35.2-36.4M30.4-32.4L31-39.2M30.8-32.8L37.6-32.2', WOOD, 2.1)}</g>
  <circle cx="4.6" cy="-20.2" r="20.2" fill="${body}"/><g data-flat="1">${stroked('M-11-26L-24.4-31.4M-18.4-29L-24-25.6', WOOD, 2.1)}<g fill="${colors.dark}"><circle cx="1.6" cy="-21.4" r="1.9"/><circle cx="2" cy="-13.2" r="1.9"/></g></g>
  <g transform="translate(3.4 -47.6)">${snowmanHead(context)}</g><g transform="translate(3.2 -33)">${scarf(cloth)}${scarfEnd(cloth, 17.4)}</g>
  <path d="M-36 0C-35-3.4-29.6-5-23-4.4C-12.6-7.4 19-7.4 25.4-4.4C30-4.6 33.8-2.8 34.8 0Z" fill="${body}"/>`;
}

/** One place for both parts of the large scarf: its band lies behind the thick line, its end in front of it. */
const LARGE_SCARF_PLACE = '<g transform="translate(6 -9.4) scale(1.8)">';

/** He looks over the line, one hand up; the end of his scarf hangs over it. */
function largeSnowman(context: DrawContext): string {
  const { body, colors } = context;
  const { cloth, board } = winterColors(context);
  return `<g transform="translate(-47.8 8.8) scale(1.35)">${thermometer(board, colors)}</g><g data-flat="1">${stroked('M38-4L55.6-25.6M48.8-17.2L49.2-29M50.2-18.8L60.6-17.8', WOOD, 3.6)}</g>
  <circle cx="8" cy="46" r="62" fill="${body}"/>
  <g transform="translate(5 -35.6) scale(1.8)">${snowmanHead(context)}</g>${LARGE_SCARF_PLACE}${scarf(cloth)}</g>`;
}

const largeScarfEnd = (context: DrawContext) => `${LARGE_SCARF_PLACE}${scarfEnd(winterColors(context).cloth, 6.6)}</g>`;

const snowman: Subject = {
  name: 'Snowman',
  coat: { onLight: '#F3F9FF', onDark: '#E6F2FD', closeup: '#CFE6FA' },
  standing: {
    outline: [[-2.8, -77.6, 16.9, -64], [-12.4, -64, 19, -47], [-18.5, -47, 19, -42.4], [-33.5, -42.4, 38.9, -26], [-33.5, -26, 25, -5], [-36, -5, 34.9, 0]],
    draw: standingSnowman,
  },
  closeup: {
    outline: [[-6.4, -89.7, 29.2, -65], [-16.6, -65, 32.8, -55], [-56.8, -55, 33.3, -31], [-56.8, -31, 62.5, -16], [-56.8, -16, 50.3, 0]],
    draw: largeSnowman,
    drawFront: largeScarfEnd,
  },
};

// ── The land on a sunny, windy day ──

/** Three blades that turn clockwise, as on real turbines: the straight edge goes first, the broad one follows. */
const windTurbine: SceneryObject = {
  width: 25,
  height: 33,
  draw: ({ rim, lit, glint, warm }) => {
    const blade = (angle: number) =>
      `<path transform="translate(0 -20.2) rotate(${angle})" d="M1-.8C1.1-5 .9-9 .5-12.4Q0-13.2-.5-12.4C-1.2-9.4-2.6-6.2-2.6-3.8C-2.6-2-1.6-1.4-1-.8Z" fill="${glint}"/>`;
    return `<path d="M-1.1-20H1.1L2.1 0H-2.1Z" fill="${lit}"/><path d="M.2-20H1.1L2.1 0H.2Z" fill="${rim}"/>${[14, 134, 254].map(blade).join('')}<circle cy="-20.2" r="1.9" fill="${warm}"/>`;
  },
};

/** A solar panel that faces the sun at the banner's other end. */
const solarPanel: SceneryObject = {
  width: 25,
  height: 18.4,
  draw: ({ near, deep, rim, lit, glint }) => {
    const at = (across: number, up: number) => `${round2(-5.4 + across * 17 - up * 6.6)} ${round2(-4.6 - up * 12.8)}`;
    const tile = (across: number, up: number, width: number, height: number) =>
      `M${at(across, up)}L${at(across + width, up)}L${at(across + width, up + height)}L${at(across, up + height)}Z`;
    const cells = [0, 1, 2].flatMap((column) => [0, 1].map((row) => tile(0.05 + column * 0.31, 0.07 + row * 0.45, 0.27, 0.4)));
    return `${stroked('M3-9V-1', rim, 2.4, 'butt')}<path d="M-4-1.8H10V0H-4Z" fill="${lit}"/><path d="${tile(-0.02, -0.03, 1.04, 1.06)}" fill="${glint}"/><path d="${cells.join('')}" fill="${near}"/><path d="${cells[1]}${cells[4]}" fill="${deep}"/>`;
  },
};

/** A sunshine recorder: the glass ball burns a line into the strip of card in its bowl. */
const sunshineRecorder: SceneryObject = {
  width: 14,
  height: 14.6,
  draw: ({ far, rim, lit, glint, warm }) =>
    `<path d="M-1.8-4H1.8L2.6-1.6H-2.6Z" fill="${rim}"/><rect x="-6.4" y="-2" width="12.8" height="2" rx="1" fill="${lit}"/><path d="M-7-9.4A7 7 0 0 0 7-9.4H-7Z" fill="${rim}"/><path d="M-5.8-9.4A5.8 5.8 0 0 0 5.8-9.4H-5.8Z" fill="${warm}"/><circle cy="-9.6" r="4.7" fill="${glint}"/><path d="M4.42-11.2A4.7 4.7 0 0 1-4.04-7.2C-.6-6 3-7.4 4.42-11.2Z" fill="${far}"/>`,
};

/** A weather balloon carries its little box of instruments up on a long cord. */
const weatherBalloon: SceneryObject = {
  width: 9.6,
  height: 19,
  draw: ({ rim, lit, glint, warm }) =>
    `${stroked('M0-.6V6.8', glint, 0.8)}<path d="M0-9.5C3-9.5 4.7-7.5 4.7-5C4.7-2.6 2.7-1.4 1 .2H-1C-2.7-1.4-4.7-2.6-4.7-5C-4.7-7.5-3-9.5 0-9.5Z" fill="${lit}"/><path d="M1.79-9.23C3.67-8.6 4.7-6.95 4.7-5C4.7-2.6 2.7-1.4 1 .2H-.3C2.2-2 3.9-5.6 1.79-9.23Z" fill="${rim}"/><rect x="-1.8" y="6.5" width="3.6" height="3" rx=".5" fill="${warm}"/>`,
};

// ── The land in the snow ──

const firTree: SceneryObject = {
  width: 23,
  height: 31.6,
  draw: ({ deep, rim, glint }) => {
    const tier = (top: number, half: number, base: number) =>
      `<path d="M0-${top}L${half - 0.8}-${round2(base + 2.2)}Q${half}-${round2(base + 0.2)} ${round2(half - 2)}-${base}Q0-${round2(base - 2.4)}-${round2(half - 2)}-${base}Q-${half}-${round2(base + 0.2)}-${round2(half - 0.8)}-${round2(base + 2.2)}Z" fill="${deep}"/>`;
    const snow = (top: number, half: number, low: number) =>
      `<path d="M0-${top}L${half}-${round2(low + 0.6)}Q${round2(half * 0.76)}-${round2(low - 1.6)} ${round2(half * 0.5)}-${low}Q${round2(half * 0.2)}-${round2(low - 2.6)}-${round2(half * 0.16)}-${low}Q-${round2(half * 0.5)}-${round2(low - 2)}-${round2(half * 0.66)}-${low}Q-${round2(half * 0.86)}-${round2(low - 0.8)}-${half}-${round2(low + 0.6)}Z" fill="${glint}"/>`;
    return `<rect x="-1.8" y="-5" width="3.6" height="5" fill="${rim}"/>${tier(23, 11.4, 4.4)}${snow(23, 7.8, 10.4)}${tier(27.6, 9, 12)}${snow(27.6, 6, 17.4)}${tier(31.6, 6.6, 19.6)}${snow(31.6, 4.2, 24.4)}`;
  },
};

const snowyHut: SceneryObject = {
  width: 28,
  height: 21.4,
  draw: ({ near, deep, rim, lit, glint, warm }) =>
    `<path d="M5-19H9V-11H5Z" fill="${deep}"/><rect x="4" y="-20.6" width="6" height="2.6" rx="1.3" fill="${glint}"/><path d="M-10-9.6L0-17L10-9.6V0H-10Z" fill="${rim}"/><path d="M5.6-13L10-9.6V0H5.6Z" fill="${near}"/>
    <path d="M-6.6-7.6H-2V0H-6.6Z" fill="${deep}"/><path d="M-.1-3V-6.4A2.4 2.4 0 0 1 4.7-6.4V-3Z" fill="${warm}"/>${stroked('M2.3-8.8V-3', lit, 0.9, 'butt')}
    <path d="M-1.6-20.4Q0-21.6 1.6-20.4L12.8-11Q14.4-9 12.6-7.6Q10.8-6.6 9.4-8L0-15.6L-9.4-8Q-10.8-6.6-12.6-7.6Q-14.4-9-12.8-11Z" fill="${glint}"/>`,
};

/** A striped stake that shows how deep the snow lies, and on top of it a robin that looks toward the title. */
const snowStake: SceneryObject = {
  width: 16,
  height: 16,
  draw: ({ deep, near, lit, glint, warm }) =>
    `<rect x="-1.7" y="-7" width="3.4" height="7" fill="${glint}"/><path d="M-1.7-5.2H1.7V-3H-1.7Z" fill="${warm}"/><path d="M-6.8 0C-6.4-1.6-3.8-2.4-1.6-2C.8-2.8 5-2.2 6.8 0Z" fill="${lit}"/>
    <path d="M5.4-13.6L8.2-12.4L5.4-11.6Z" fill="${deep}"/><path d="M2.4-16C4.6-16 6-14.4 6-12.4C6-11.6 5.9-11 5.8-10.2C5.5-7.6 3.4-6 .8-6C-2-6-4-7.2-5-9.2L-8.4-11.4L-7-13.2L-3-11.4C-2-14 0-16 2.4-16Z" fill="${deep}"/>
    <path d="M3-15.6C5-15.3 6-13.9 6-12.4C6-11.6 5.9-11 5.8-10.2C5.64-8.77 4.93-7.64 3.89-6.92C1.7-7.6 .7-9.3 1.1-11C1.3-12 .9-12.7 1.1-13.7C1.3-14.8 2-15.5 3-15.6Z" fill="${warm}"/><path d="M-4.9-10.2C-3-11.9-.3-11.5 .2-9.8C-.4-7.7-3-7.2-4.9-10.2Z" fill="${near}"/><circle cx="3.6" cy="-13" r=".8" fill="${deep}"/>`,
};

/** A snow crystal: six arms, each with a pair of side arms at 60 degrees. */
function crystal(length: number, width: number, color: string): string {
  const [from, out, up] = [0.62, 0.22, 0.75].map((share) => round2(length * share));
  const arms = [0, 60, 120, 180, 240, 300].map((angle) => `<path transform="rotate(${angle})" d="M0 0V-${length}M-${out}-${up}L0-${from}L${out}-${up}"/>`);
  return `<g fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${arms.join('')}</g>`;
}

const snowCrystal: SceneryObject = {
  width: 13,
  height: 13,
  draw: ({ glint }) => crystal(5.9, 1.15, glint),
};

// ── Heading icons and bottom borders ──

const sunIcon = (color: string) =>
  `<circle r="3" fill="${color}"/>${stroked('M0-5V-6.2M0 5V6.2M-5 0H-6.2M5 0H6.2M-3.54-3.54L-4.38-4.38M3.54-3.54L4.38-4.38M-3.54 3.54L-4.38 4.38M3.54 3.54L4.38 4.38', color, 1.7)}`;

const crystalIcon = (color: string) => crystal(6.1, 1.4, color);

/** A wind sock in a fresh breeze, 18 high; its pole stands on (0, 0). The wind blows into its open mouth. */
function windSock(colors: LookColors): string {
  const BANDS = 5;
  const half = (share: number) => 3.9 - 2.1 * share;
  const middle = (share: number) => -13.4 + 2.2 * share * share;
  const x = (share: number) => round2(2.2 + 17.4 * share);
  const band = (i: number) => {
    const [from, to] = [i / BANDS, (i + 1) / BANDS];
    const [top, bottom] = [middle(to) - half(to), middle(to) + half(to)].map(round2);
    return `<path d="M${x(from)} ${round2(middle(from) - half(from))}L${x(to)} ${top}A${round2(half(to) * 0.32)} ${round2(half(to))} 0 0 1 ${x(to)} ${bottom}L${x(from)} ${round2(middle(from) + half(from))}Z" fill="${i % 2 ? mix(colors.main, WHITE, 0.5) : colors.bright}"/>`;
  };
  return `<g data-flat="1">${stroked('M0-.7V-17.2', colors.dark, 1.4)}${[4, 3, 2, 1, 0].map(band).join('')}<ellipse cx="2.2" cy="-13.4" rx="1.3" ry="3.9" fill="${colors.chart2}"/>${stroked('M0-16.6L2.2-17.1M0-10L2.2-9.7', colors.dark, 0.7)}</g>`;
}

/** Gusts of wind: lines that end in a curl, long and short in turn. A wind sock shows where they blow to. */
function gusts({ colors, zone }: BorderContext): string {
  const width = 1.4;
  const curl = (Math.min(6, zone.thin) - width) / 2; // its radius
  const ground = round2(zone.bottom - width / 2);
  const gap = 3.6;
  const sockSize = zone.tall / 18;
  const end = zone.tall ? zone.right - 20.4 * sockSize : zone.right + gap; // where the gap after the last line ends
  const count = Math.max(2, 2 * Math.round((end - zone.left) / 104));
  const [long, short] = [0.58, 0.42].map((share) => ((end - zone.left) / count) * 2 * share);
  const lines = Array.from({ length: count }, (_, i) => {
    const from = zone.left + width / 2 + Math.floor(i / 2) * (long! + short!) + (i % 2) * long!;
    const straight = (i % 2 ? short! : long!) - gap - width - curl;
    return `M${round2(from)} ${ground}h${round2(straight)}a${round2(curl)} ${round2(curl)} 0 1 0-${round2(curl)}-${round2(curl)}`;
  });
  const sock = zone.tall ? `<g transform="translate(${round2(end)} ${zone.bottom}) scale(${round2(sockSize)})">${windSock(colors)}</g>` : '';
  return `${stroked(lines.join(''), colors.main, width)}${sock}`;
}

/** A snow globe with a fir tree, 17 high; it stands on (0, 0). */
function snowGlobe(colors: LookColors): string {
  const tier = (top: number, half: number, base: number) => `M0-${top}L${half}-${base}H-${half}Z`;
  return `<circle cy="-10" r="7.2" fill="${mix(colors.main, WHITE, 0.24)}"/><g data-flat="1"><path d="M-6.4-6.8C-3-8.2 3-8.2 6.4-6.8C5.2-4.2 2.8-2.8 0-2.8S-5.2-4.2-6.4-6.8Z" fill="${mix(colors.main, WHITE, 0.84)}"/>
  <path d="${tier(15.4, 2.6, 12)}${tier(13.4, 3.6, 9)}M-.7-9H.7V-6.6H-.7Z" fill="${colors.chart}"/><g fill="${WHITE}"><circle cx="-4.8" cy="-11" r=".7"/><circle cx="-2.9" cy="-14.3" r=".7"/><circle cx="4.4" cy="-12.4" r=".7"/></g></g><path d="M-5.4-4H5.4L6.8-.8Q7 0 6.2 0H-6.2Q-7 0-6.8-.8Z" fill="${colors.bright}"/>`;
}

/** Falling snow: a crystal, three flakes, a crystal. A snow globe stands at the end where there is room. */
function snowfall({ colors, zone }: BorderContext): string {
  const height = Math.min(6, zone.thin);
  const middle = zone.bottom - height / 2;
  const arm = height / 2 - 0.4;
  const globeSize = zone.tall / 17.4;
  const [first, last] = [zone.left + height / 2, zone.right - (zone.tall ? 13.6 * globeSize + 8 : height / 2)];
  const count = Math.max(1, Math.round((last - first) / 34));
  const step = (last - first) / count;
  const crystals = Array.from({ length: count + 1 }, (_, i) => `<g transform="translate(${round2(first + i * step)} ${round2(middle)})">${crystal(round2(arm), round2(arm * 0.3), colors.main)}</g>`);
  const flakes = Array.from({ length: count * 3 }, (_, i) => {
    const x = first + (Math.floor(i / 3) + ((i % 3) + 1) / 4) * step;
    return `<circle cx="${round2(x)}" cy="${round2(middle + (i % 3 === 1 ? -0.9 : 0.9))}" r=".8"/>`;
  });
  const globe = zone.tall ? `<g transform="translate(${round2(zone.right - 7 * globeSize)} ${zone.bottom}) scale(${round2(globeSize)})">${snowGlobe(colors)}</g>` : '';
  return `${crystals.join('')}<g fill="${colors.main}">${flakes.join('')}</g>${globe}`;
}

export const weatherMore: MoreDrawings = {
  subjects: [sun, snowman, ...weatherSubjects],
  sceneries: [
    { far: 'hills', near: 'hills', specks: 'leaves', farHeight: 0.46, nearHeight: 0.2, objects: [windTurbine, solarPanel, sunshineRecorder], inTheAir: weatherBalloon },
    { far: 'peaks', near: 'clouds', specks: 'stars', farHeight: 0.62, nearHeight: 0.3, objects: [firTree, snowyHut, snowStake], inTheAir: snowCrystal },
  ],
  headingIcons: [sunIcon, crystalIcon],
  bottomBorders: [gusts, snowfall],
  doubles: [[4, 0]], // the weather vane
};
