/** More physics: an atom, and a prism that splits white light. */
import { WHITE, contrast, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject } from '../../drawing/types';
import { physicsSubjects } from './physicsSubjects';

const gaze = ({ colors }: DrawContext) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

// ── The atom: three orbits, one electron on each ──

interface Atom {
  /** Where its middle lies. */
  y: number;
  nucleus: number;
  /** Half the length and half the width of an orbit. */
  far: number;
  wide: number;
  line: number;
  electron: number;
  /** Where on each orbit its electron is, as a share of the way around from the right end. */
  electronsAt: readonly [falling: number, rising: number, near: number];
}

const STANDING_ATOM: Atom = { y: -32.4, nucleus: 17.4, far: 35, wide: 12.8, line: 2.6, electron: 4.2, electronsAt: [0.565, 0.6, 0.93] };
/** Half as large again, it rises over the line like a sun. */
const LARGE_ATOM: Atom = { y: -28, nucleus: 27.6, far: 55, wide: 20.2, line: 4, electron: 6.4, electronsAt: [0.56, 0.05, 0.43] };

const YELLOW = '#ffc93d';

/** Two orbits pass behind the nucleus; the third comes around in front, under the smile. */
function atom(context: DrawContext, { y, nucleus, far, wide, line, electron, electronsAt }: Atom): string {
  const { body, onDark, colors } = context;
  const track = `fill="none" stroke="${onDark ? colors.main : colors.dark}" stroke-width="${line}"`;
  const wholeOrbit = `<ellipse rx="${far}" ry="${wide}" ${track}/>`;
  const electronAt = (share: number) => {
    const angle = share * 2 * Math.PI;
    return `<circle cx="${round2(far * Math.cos(angle))}" cy="${round2(wide * Math.sin(angle))}" r="${electron}" fill="${YELLOW}"/>`;
  };
  const [falling, rising, near] = electronsAt.map(electronAt);
  return `<g transform="translate(0 ${y})"><g transform="rotate(60)">${wholeOrbit}${falling}</g><g transform="rotate(-60)">${wholeOrbit}${rising}</g><g transform="rotate(-8)">${wholeOrbit}</g>
  <circle r="${nucleus}" fill="${body}"/><g transform="rotate(-8)"><path d="M${-far} 0A${far} ${wide} 0 0 0 ${far} 0" ${track} data-flat="1"/>${near}</g></g>
  ${eyes(0, y - nucleus * 0.14, nucleus * 0.68, nucleus * 0.89, gaze(context))}${smile(0.2, y + nucleus * 0.3, nucleus * 0.38, context.line)}`;
}

// ── The prism ──

/** A triangle that stands on y, its corners cut round `r` along each side. */
function roundTriangle(half: number, height: number, r: number, y: number): string {
  const side = Math.hypot(half, height);
  const [across, up] = [(half / side) * r, (height / side) * r];
  const p = (x: number, pointY: number) => `${round2(x)} ${round2(pointY)}`;
  return `M${p(r - half, y)}Q${p(-half, y)} ${p(across - half, y - up)}L${p(-across, y - height + up)}Q${p(0, y - height)} ${p(across, y - height + up)}L${p(half - across, y - up)}Q${p(half, y)} ${p(half - r, y)}Z`;
}

/** The glass by day; at night it takes the topic's light blue. */
const BLUE = '#2e74d0';

/** From the least bent to the most bent. */
const SPECTRUM = ['#ef4a43', '#ff9838', '#ffd746', '#46b87a', '#3d86e6', '#7a55d1'];

type Point = readonly [x: number, y: number];

/** The fan of colors from the glass down to the ground; `leaves` and `falls` name the red edge first, then the violet one. */
function rainbow(leaves: readonly [Point, Point], falls: readonly [number, number]): string {
  const between = (from: number, to: number, i: number) => round2(from + ((to - from) * i) / SPECTRUM.length);
  const [red, violet] = leaves;
  const out = (i: number) => `${between(red[0], violet[0], i)} ${between(red[1], violet[1], i)}`;
  // Every color reaches to the violet edge and the next one covers it, so no seam shows between two of them.
  return SPECTRUM.map((color, i) => filled(`M${out(i)}L${between(...falls, i)} 0H${falls[1]}L${violet.join(' ')}Z`, color)).join('');
}

/** Around the glass: where white light arrives, and where the colors leave. */
interface Light {
  dashes: string;
  width: number;
  leaves: readonly [Point, Point];
  falls: readonly [number, number];
}

function prism(context: DrawContext, { dashes, width, leaves, falls }: Light, scale: number): string {
  const { body, onDark, banner, colors } = context;
  const pane = onDark ? mix(colors.dark, body, 0.3) : mix(body, WHITE, 0.8);
  return `<g data-flat="1">${stroked(dashes, banner ? WHITE : YELLOW, width)}${rainbow(leaves, falls)}</g>
  <g transform="scale(${scale})">${filled(roundTriangle(29, 50, 8, 0), body)}${filled(roundTriangle(21.2, 36.6, 5, -4.6), pane)}
  ${eyes(0, -15.4, 11, 13.8, gaze(context))}${smile(0.2, -8.2, 6.6, contrast(colors.dark, pane) > 3 ? colors.dark : WHITE)}</g>`;
}

const standingPrism = (context: DrawContext) =>
  prism(context, { dashes: 'M-15.4-25L-20-23.8M-27.4-21.9L-31-21M-37.8-19.2L-37.9-19.2', width: 4, leaves: [[10, -31.4], [14.6, -24]], falls: [56, 32] }, 1);

const largePrism = (context: DrawContext) =>
  prism(context, { dashes: 'M-22-34.4L-29-32.6M-40-29.8L-40.2-29.7', width: 5.6, leaves: [[13, -45.6], [20, -34.6]], falls: [67, 46] }, 1.42);

// ── The first small world: a laboratory for electricity ──

/** A coil so strong that sparks leave its ring. */
const teslaCoil: SceneryObject = {
  width: 27,
  height: 31,
  draw: ({ rim, lit, near, deep, warm }) => `${filled('M-10.6-5.6H10.6Q12-5.6 12-4.2V-1.4Q12 0 10.6 0H-10.6Q-12 0-12-1.4V-4.2Q-12-5.6-10.6-5.6Z', rim)}${filled('M-12-2.2H12V-1.4Q12 0 10.6 0H-10.6Q-12 0-12-1.4Z', deep)}
  ${stroked('M-6.6-7H6.6M-5.4-9.2H5.4', near, 1.7)}${filled('M-3-23H3V-8H-3Z', lit)}${stroked('M-3-20L3-19.2M-3-17.4L3-16.6M-3-14.8L3-14M-3-12.2L3-11.4', near, 1.1, 'butt')}
  ${filled('M-5.6-29.4H5.6A3.6 3.6 0 0 1 5.6-22.2H-5.6A3.6 3.6 0 0 1-5.6-29.4Z', rim)}${filled('M-8.9-24.4H8.9A3.6 3.6 0 0 1 5.6-22.2H-5.6A3.6 3.6 0 0 1-8.9-24.4Z', deep)}
  ${stroked('M-9.4-24.8L-11.8-20.8L-9.8-19.6L-12.6-14.4M9.4-24.8L11.8-21.8L10.2-20.4L12.4-17.4', warm, 1.5)}`,
};

const METER = 'M-9.3-1.4V-10A9.3 9.3 0 0 1 9.3-10V-1.4Q9.3 0 7.9 0H-7.9Q-9.3 0-9.3-1.4Z';

/** The meter's dial and its two sockets. */
const dial = (face: string, marks: string, needle: string, sockets: string) => `${filled('M-6.9-8A6.9 8.4 0 0 1 6.9-8Z', face)}${stroked('M-4.6-10.4L-3.8-10.8M0-14.4V-13.4M4.6-10.4L3.8-10.8', marks, 1.1)}${stroked('M0-8.2L2.8-12.6', needle, 1.7)}
  <g fill="${sockets}"><circle cx="-4" cy="-3.8" r="1.7"/><circle cx="4" cy="-3.8" r="1.7"/></g>`;

const meter: SceneryObject = {
  width: 19,
  height: 19.4,
  draw: ({ rim, lit, near, deep, warm }) =>
    `${filled(METER, near)}${filled('M2.6-18.94A9.3 9.3 0 0 1 9.3-10V-1.4Q9.3 0 7.9 0H5.6V-10A9.3 9.3 0 0 0 2.6-18.94Z', deep)}${dial(lit, near, warm, rim)}`,
};

const battery: SceneryObject = {
  width: 9,
  height: 13,
  draw: ({ rim, lit, near, deep, warm }) => `${filled('M-1.6-12.8H1.6V-10H-1.6Z', rim)}${filled('M-2.8-11H2.8Q4-11 4-9.8V-1.2Q4 0 2.8 0H-2.8Q-4 0-4-1.2V-9.8Q-4-11-2.8-11Z', near)}${filled('M-2.8-11H2.8Q4-11 4-9.8V-8H-4V-9.8Q-4-11-2.8-11Z', warm)}${filled('M.9-7L-2-3.4H-.2L-.9-.9L2-4.4H.2Z', lit)}`,
};

/** The largest spark of all. */
const thundercloud: SceneryObject = {
  width: 17,
  height: 17,
  draw: ({ rim, lit, warm }) => `${filled('M2.4-1L-3 4.2H-.2L-1.8 8.4L4.4 2.6H1.4L3.8-1Z', warm)}${filled('M-2.6-.2A4 4 0 1 1-1.4-7A4.8 4.8 0 0 1 7.6-5A3 3 0 0 1 6 -.2Z', rim)}${filled('M-5 1A3.3 3.3 0 0 1-5.4-5.5A4.4 4.4 0 0 1 2.8-6.2A3.7 3.7 0 0 1 4.8 1Z', lit)}`,
};

// ── The second small world: Newton's garden ──

/** One apple is on its way down. */
const appleTree: SceneryObject = {
  width: 28,
  height: 31.8,
  draw: ({ rim, lit, near, deep, warm }) => `${filled('M-4 0C-2.8-4-3-7-3.4-11H1C.6-7 .6-4 1.6 0Z', rim)}
  ${filled('M-8-10.6A5.7 5.7 0 0 1-11-20.6A7.4 7.4 0 0 1-4.6-29.8A8 8 0 0 1 7.8-25.4A6.4 6.4 0 0 1 8.2-13A6.4 6.4 0 0 1 1.4-10.6Z', near)}${filled('M7.8-25.4A6.4 6.4 0 0 1 8.2-13A6.4 6.4 0 0 1 1.4-10.6H-8A5.7 5.7 0 0 1-12.4-13C-4.4-11.4 7.4-13.8 7.8-25.4Z', deep)}
  <g fill="${warm}"><circle cx="-8" cy="-18.4" r="1.9"/><circle cx="0" cy="-23.6" r="1.9"/><circle cx="2.2" cy="-15.4" r="1.9"/></g>
  ${filled('M10-6.2C11.2-7.2 13-6.6 13-4.4C13-2.4 11.4-1.2 10-1.9C8.6-1.2 7-2.4 7-4.4C7-6.6 8.8-7.2 10-6.2Z', warm)}${stroked('M10-6.4L10.5-7.6', lit, 0.9)}${stroked('M8.2-10.8V-8.8M12.2-10.8V-8.8', lit, 0.9)}`,
};

/** Newton's disc: turned fast, its colors become white again. */
const colorDisc: SceneryObject = {
  width: 19,
  height: 22.4,
  draw: ({ rim, lit, near, warm }) => {
    const at = (k: number) => `${round2(8.4 * Math.sin((k * Math.PI) / 3))} ${round2(-8.4 * Math.cos((k * Math.PI) / 3))}`;
    const sector = (i: number) => `M0 0L${at(i)}A8.4 8.4 0 0 1 ${at(i + 1)}Z`;
    return `${stroked('M0-12V-1M-5-.9H5', rim, 2)}<g transform="translate(0 -13.4)"><circle r="8.8" fill="${lit}"/>${filled(sector(0) + sector(3), warm)}${filled(sector(1) + sector(4), near)}<circle r="8.6" fill="none" stroke="${rim}" stroke-width="1.2"/><circle r="1.8" fill="${rim}"/></g>`;
  },
};

const spinningTop: SceneryObject = {
  width: 14,
  height: 13.4,
  draw: ({ rim, lit, near, warm }) => `${stroked('M-5.4-1.6C-4.4-.2 4.4-.2 5.4-1.6', rim, 1)}<g transform="rotate(12)">${stroked('M0-12.2V-9', rim, 1.7)}${filled('M-5.8-7.2C-5.8-9.6-3-10.2 0-10.2S5.8-9.6 5.8-7.2C5.8-4.4 2.2-2.8 0-.2C-2.2-2.8-5.8-4.4-5.8-7.2Z', lit)}${filled('M-5.7-7.9H5.7C6-6.8 5.6-5.8 4.8-5H-4.8C-5.6-5.8-6-6.8-5.7-7.9Z', warm)}</g>`,
};

/** Newton studied their colors as well. */
const soapBubbles: SceneryObject = {
  width: 16,
  height: 17,
  draw: ({ lit }) => `<g fill="none" stroke="${lit}" stroke-width="1"><circle cx="-1.8" cy="2" r="5.4"/><circle cx="4.6" cy="-5.2" r="2.8"/></g><circle cx="-3.6" cy="-6.6" r="1.3" fill="${lit}"/>${stroked('M-4.9 1.4A3.2 3.2 0 0 1-3-1', lit, 1.3)}${stroked('M3.3-5.6A1.3 1.3 0 0 1 4.2-6.6', lit, 0.9)}`,
};

// ── Heading icons ──

/** Two orbits instead of three: a third would close the gaps at heading size. */
const atomIcon = (color: string) =>
  `<g fill="none" stroke="${color}" stroke-width="1.25"><ellipse rx="6.7" ry="3.5" transform="rotate(45)"/><ellipse rx="6.7" ry="3.5" transform="rotate(-45)"/></g><circle r="1.6" fill="${color}"/>`;

/** A flashlight that shines on the heading beside it. */
const flashlightIcon = (color: string, hole: string) =>
  `${filled('M-2.8-4H-1.5Q-1-4-1-3.5V3.5Q-1 4-1.5 4H-2.8Q-3.3 4-3.3 3.5V-3.5Q-3.3-4-2.8-4ZM.2-3.3L2-1.9H5.6Q6.6-1.9 6.6-.9V.9Q6.6 1.9 5.6 1.9H2L.2 3.3Z', color)}${stroked('M-5.1 0H-6.7M-5-3.1L-6.3-4M-5 3.1L-6.3 4', color, 1.3)}${stroked('M3.2 0H4.4', hole, 1.1)}`;

// ── Bottom borders ──

/** A circuit: a resistor, a capacitor and a coil in turn; where there is room, a meter reads the current at its end. */
function circuit({ colors, zone }: BorderContext): string {
  const height = Math.min(6, zone.thin);
  const width = round2(height * 0.2);
  const half = (height - width) / 2;
  const y = round2(zone.bottom - height / 2);
  const h = (share: number) => round2(half * share);
  const turn = `c0-${h(1.7)} 3-${h(1.7)} 3 0`;
  const parts: readonly (readonly [length: number, path: string])[] = [
    [15, `h1.5l1-${h(1)}l2 ${h(2)}l2-${h(2)}l2 ${h(2)}l2-${h(2)}l2 ${h(2)}l1-${h(1)}h1.5`],
    [2.4, `m0-${h(1)}v${h(2)}m2.4-${h(2)}v${h(2)}m0-${h(1)}`],
    [15, `h1.5${turn.repeat(4)}h1.5`],
  ];
  const size = round2(Math.min(0.92, zone.tall / 19.4));
  const end = zone.right - (zone.tall ? 16 * size : width / 2);
  const count = Math.max(2, Math.round((end - zone.left) / 32));
  const step = (end - zone.left) / count;
  const way = Array.from({ length: count }, (_, i) => {
    const [length, path] = parts[i % 3]!;
    return `H${round2(zone.left + step * (i + 0.5) - length / 2)}${path}`;
  }).join('');
  const line = stroked(`M${round2(zone.left + width / 2)} ${y}${way}H${round2(end)}`, colors.main, width);
  if (!zone.tall) return line;
  return `${line}<g transform="translate(${round2(zone.right - 9.3 * size)} ${zone.bottom}) scale(${size})">${filled(METER, colors.chart)}<g data-flat="1">${dial(WHITE, colors.chart, colors.bright, YELLOW)}</g></g>`;
}

/** A wave whose length shrinks as in the spectrum, from red's long waves to violet's short ones; where there is room it runs into a small prism. */
function shrinkingWave({ colors, zone }: BorderContext): string {
  const width = 1.4;
  const height = Math.min(6, zone.thin);
  const y = round2(zone.bottom - height / 2);
  const up = round2((height - width) / 2 / 0.75);
  const size = Math.min(1, zone.tall / 15);
  const end = zone.tall ? zone.right - 28.6 * size : zone.right - width / 2;
  const start = zone.left + width / 2;
  const halves = Math.round((end - start) / 11);
  const shares = Array.from({ length: halves }, (_, i) => 1 - (0.72 * i) / (halves - 1));
  const unit = (end - start) / shares.reduce((sum, share) => sum + share, 0);
  const path = shares.map((share, i) => {
    const length = share * unit;
    const side = i % 2 ? up : -up;
    return `c${round2(length * 0.36)} ${side} ${round2(length * 0.64)} ${side} ${round2(length)} 0`;
  }).join('');
  const line = stroked(`M${round2(start)} ${y}${path}`, colors.main, width);
  if (!zone.tall) return line;
  const glass = `<path d="${roundTriangle(8.6, 14.8, 2.6, 0)}" fill="${BLUE}"/><path d="${roundTriangle(5, 8.6, 1.4, -2.1)}" fill="${mix(BLUE, WHITE, 0.8)}" data-flat="1"/>`;
  return `${line}<g transform="translate(${round2(zone.right - 18.4 * size)} ${zone.bottom}) scale(${round2(size)})"><g data-flat="1">${rainbow([[2.6, -10], [4.6, -6]], [18.4, 9.4])}</g>${glass}</g>`;
}

export const physicsMore: MoreDrawings = {
  subjects: [
    {
      name: 'Atom',
      standing: { outline: [[-22, -67, 22, -48], [-24.6, -48, 36, -40], [-36, -40, 36, -24], [-34.6, -24, 22.8, -17], [-25, -17, 22, 0]], draw: (context) => atom(context, STANDING_ATOM) },
      closeup: { outline: [[-34.6, -82.4, 38, -50], [-38.4, -50, 56.6, -40], [-56.5, -40, 56.6, -20], [-56.5, -20, 45.6, -4], [-34.6, -4, 34.6, 0]], draw: (context) => atom(context, LARGE_ATOM) },
    },
    {
      name: 'Prism',
      coat: { onLight: BLUE, onDark: 'main', closeup: BLUE },
      standing: { outline: [[-8.2, -46.5, 8.2, -36], [-15, -36, 16.6, -27], [-40, -27, 31.2, -17], [-24.4, -17, 41.4, -10], [-26.4, -10, 56, 0]], largest: 1.3, draw: standingPrism },
      closeup: { outline: [[-11, -66.1, 11, -52], [-20, -52, 23.2, -37], [-43, -37, 37.4, -25], [-33, -25, 48, -16], [-37.4, -16, 67, 0]], draw: largePrism },
    },
    ...physicsSubjects,
  ],
  sceneries: [
    { far: 'clouds', near: 'hills', specks: 'stars', farHeight: 0.42, nearHeight: 0.16, objects: [teslaCoil, meter, battery], inTheAir: thundercloud },
    { far: 'roofs', near: 'hills', specks: 'bubbles', farHeight: 0.4, nearHeight: 0.24, objects: [appleTree, colorDisc, spinningTop], inTheAir: soapBubbles },
  ],
  headingIcons: [atomIcon, flashlightIcon], bottomBorders: [circuit, shrinkingWave],
  doubles: [[3, 0], [4, 0]], // the cradle, the gears
};
