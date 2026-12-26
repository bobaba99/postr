/** More drawings for computers and data: a small robot in its lab, and a microchip among its parts. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject, Subject } from '../../drawing/types';
import { computersSubjects } from './computersSubjects';

/** A box with rounded sides as four long curves; the higher `fullness`, the squarer. */
export function pillow(x: number, y: number, halfWidth: number, halfHeight: number, fullness = 0.8): string {
  const [left, right, top, bottom] = [x - halfWidth, x + halfWidth, y - halfHeight, y + halfHeight].map(round2);
  const [innerLeft, innerRight] = [round2(x - halfWidth * fullness), round2(x + halfWidth * fullness)];
  const [innerTop, innerBottom] = [round2(y - halfHeight * fullness), round2(y + halfHeight * fullness)];
  return (
    `M${left} ${y}C${left} ${innerTop} ${innerLeft} ${top} ${x} ${top}C${innerRight} ${top} ${right} ${innerTop} ${right} ${y}` +
    `C${right} ${innerBottom} ${innerRight} ${bottom} ${x} ${bottom}C${innerLeft} ${bottom} ${left} ${innerBottom} ${left} ${y}Z`
  );
}

// ── A small robot ──

/** Hoses, joints and ears: the look's dark, or pale metal on a dark banner. */
export const metal = ({ onDark, colors }: DrawContext) => (onDark ? mix(colors.main, WHITE, 0.62) : colors.dark);

const CLAW = 'M-3.9-10.4C-7-7.6-6.2-2 0-2C6.2-2 7-7.6 3.9-10.4';
const CUFF = 'M-2.1-2.2H2.1Q3.5-2.2 3.5-.8V0Q3.5 1.4 2.1 1.4H-2.1Q-3.5 1.4-3.5 0V-.8Q-3.5-2.2-2.1-2.2Z';

/** An open claw on its cuff. (0, 0) is the end of the hose; the claw points up. */
const claw = (place: string, color: string, cuff: string) =>
  `<g data-flat="1" transform="${place}">${stroked(CLAW, color, 3.6)}${filled(CUFF, cuff)}</g>`;

function robotHead(context: DrawContext): string {
  const { body, line, colors } = context;
  const joint = metal(context);
  const eyeShade = shadingFor(colors)(WHITE)[1];
  return `<g data-flat="1">${stroked('M3.4-60V-68', joint, 2.2)}</g><circle cx="3.4" cy="-70.4" r="3.6" fill="${body}"/>
  <g data-flat="1" fill="${joint}"><rect x="-23.4" y="-57" width="8" height="12.6" rx="3.4"/><rect x="15.4" y="-57" width="8" height="12.6" rx="3.4"/></g>
  <path d="${pillow(0, -50, 20, 13.6)}" fill="${body}"/><path data-flat="1" d="${pillow(-1.4, -51.8, 16, 8.1, 0.86)}" fill="${colors.dark}"/>
  ${eyes(-1.8, -50.6, 11.6, 15.4, { pupil: colors.dark, shade: eyeShade })}${smile(-1.8, -40.9, 6.6, line)}`;
}

function standingRobot(context: DrawContext): string {
  const { body, colors } = context;
  const joint = metal(context);
  const foot = (x: number) => `<path transform="translate(${x} 0)" d="M-7.4 0V-1.8C-7.4-6-4.2-7.8 0-7.8C4.2-7.8 7.4-6 7.4-1.8V0Z" fill="${body}"/>`;
  const bars = filled('M-6.6-17.6V-22H-3.4V-17.6ZM-1.6-17.6V-26.6H1.6V-17.6ZM3.4-17.6V-23.4H6.6V-17.6Z', colors.main); // neither rising nor falling: in a mirror they say the same
  return `${stroked('M11-28.6C23-24.6 30.6-29 30.4-41', joint, 4.4)}${claw('translate(30.4 -41) rotate(4)', joint, body)}
  <g data-flat="1">${stroked('M-7.4-14V-5M7.4-14V-5', joint, 5, 'butt')}<path d="M-5.4-40H5.4V-32H-5.4Z" fill="${joint}"/></g>${foot(-8.2)}${foot(8.2)}
  <path d="M-13.2-29C-13.2-33.4-11-35.2-7-35.2H7C11-35.2 13.2-33.4 13.2-29L15.4-17C16-13 13.8-10.8 10.2-10.8H-10.2C-13.8-10.8-16-13-15.4-17Z" fill="${body}"/>
  <g data-flat="1"><path d="${pillow(0, -22, 10, 7, 0.86)}" fill="${colors.dark}"/>${bars}</g>
  ${stroked('M-11.6-29.4C-20.6-29.4-24.6-25-24.4-18.4', joint, 4.4)}${claw('translate(-24.4 -18.4) rotate(184)', joint, body)}
  <g transform="translate(0 -.4) rotate(-5 0 -36)">${robotHead(context)}</g>`;
}

/** Its head, twice as large, looks over the line … */
const largeRobot = (context: DrawContext) =>
  `<g transform="translate(0 76.4) scale(2.04) rotate(-4.4 0 -36)">${robotHead(context)}</g>`;

/** … and both claws hold on to it. */
const clawsOnTheLine = ({ colors }: DrawContext) =>
  `<g data-flat="1">${[-29, 31.6].map((x) => `<g transform="translate(${x} -11.6) scale(1.6) rotate(180)">${stroked(CLAW, colors.dark, 3.8)}</g>`).join('')}</g>`;

const CORAL = '#F2805F'; // a little calmer than the look's own, whose shade is a bare red
const robot: Subject = {
  name: 'Small robot',
  coat: { onLight: CORAL, onDark: CORAL, closeup: CORAL },
  standing: {
    outline: [[-3.2, -75, 4, -64.4], [-24.6, -64.4, 22, -53.4], [-25.2, -53.4, 38.4, -25], [-32.4, -25, 15.6, 0]],
    draw: standingRobot,
  },
  closeup: {
    outline: [[-5.8, -75, 9, -54], [-38.8, -54, 35.2, -43], [-50.4, -43, 45.8, 0]],
    draw: largeRobot,
    drawFront: clawsOnTheLine,
  },
};

// ── A microchip ──

const GOLD = '#F0AC32';

/** Where the five pins of a side stand, from its middle. */
const PINS = [-15.6, -7.8, 0, 7.8, 15.6];
/** The pins above the chip and on both sides. On the left the upper two make room for the lamp, and the next two carry it. */
const OUTER_PINS = [...PINS.map((x) => `M${x}-20V-27.6`), ...PINS.map((y) => `M20 ${y}H28`), 'M-20 15.6H-28'].join('');

/** The package with its face, around (0, 0). A gold corner marks where the pins are counted from. */
function chip({ body, line, colors }: DrawContext): string {
  const eyeShade = shadingFor(colors)(WHITE)[1];
  return `<path d="M-19-22H19Q23.6-22 23.6-17.4V17.4Q23.6 22 19 22H-19Q-23.6 22-23.6 17.4V-17.4Q-23.6-22-19-22Z" fill="${body}"/>
  <path data-flat="1" d="M11.4 17H18.2V10.2Z" fill="${GOLD}"/>${eyes(-1.6, -1.4, 13.6, 19, { pupil: colors.dark, shade: eyeShade })}${smile(-1.6, 9.4, 8, line)}`;
}

/** A light-emitting diode without its two legs, from its rim at y = 0 to its top at y = -11. */
const lamp = (color: string, dark: string) =>
  `${filled('M-3.4-.8V-7C-3.4-12.3 3.4-12.3 3.4-7V-.8Z', color)}<g data-flat="1">${filled('M-3.9-1.7H3.9Q4.7-1.7 4.7-.9V-.8Q4.7 0 3.9 0H-3.9Q-4.7 0-4.7-.8V-.9Q-4.7-1.7-3.9-1.7Z', mix(color, dark, 0.25))}${stroked('M-1.4-4V-6.6', WHITE, 1.1)}</g>`;

/** Two pins on the left bend up. They are the two legs of a lamp, so the lamp is lit. */
const lampPins = ({ bright, dark }: DrawContext['colors']) =>
  `<g data-flat="1">${stroked('M-20 0H-27.4Q-31.6 0-31.6-4.2V-12M-20 7.8H-34.4Q-38.6 7.8-38.6 3.6V-12', GOLD, 3.8)}${stroked('M-41.8-25.8L-43.9-27.9M-35.1-28.8V-32M-28.4-25.8L-26.3-27.9', bright, 1.8)}</g>
  <g transform="translate(-35.1 -11) scale(1.42)">${lamp(bright, dark)}</g>`;

/** Two other pins are its legs. */
function standingChip(context: DrawContext): string {
  const legs = 'M-8-18V-5.4Q-8-1.9-11.5-1.9H-16M8-18V-5.4Q8-1.9 11.5-1.9H16';
  return `<g data-flat="1">${stroked(legs, GOLD, 3.8)}</g>
  <g transform="translate(0 -36) rotate(-4)"><g data-flat="1">${stroked(OUTER_PINS, GOLD, 3.8)}</g>${lampPins(context.colors)}${chip(context)}</g>`;
}

const LARGE_CHIP = 'translate(4 -41) scale(1.5)';
const largeChip = (context: DrawContext) =>
  `<g transform="${LARGE_CHIP}"><g data-flat="1">${stroked(OUTER_PINS, GOLD, 3.8)}</g>${lampPins(context.colors)}${chip(context)}</g>`;

/** Its lower pins are plugged into the line. */
const pinsInTheLine = () => `<g data-flat="1" transform="${LARGE_CHIP}">${stroked(PINS.map((x) => `M${x} 22V30.4`).join(''), GOLD, 3.8)}</g>`;

const microchip: Subject = {
  name: 'Microchip',
  coat: { onLight: 'dark', onDark: 'main', closeup: 'dark' },
  standing: {
    outline: [[-46.6, -66.5, 22.2, -55.5], [-42.5, -55.5, 30.4, -24], [-28.7, -24, 30.9, -12.4], [-18, -12.4, 18, 0]],
    draw: standingChip,
  },
  closeup: {
    outline: [[-63.2, -90.5, 30.4, -74.5], [-58.7, -74.5, 48.9, -26.5], [-41, -26.5, 48.9, -8], [-22.4, -8, 30.4, 0]],
    draw: largeChip,
    drawFront: pinsInTheLine,
  },
};

// ── The robot's lab: an arm that lifts a cube, a screen, a rubber duck and a drone ──

const robotArm: SceneryObject = {
  width: 26,
  height: 31,
  draw: ({ near, deep, rim, lit, warm }) => {
    const base = filled('M-12 0V-2.6Q-12-4.4-10.2-4.4H4.2Q6-4.4 6-2.6V0ZM-8.4-3.4L-6.8-9.6H.8L2.4-3.4Z', near) + filled('M1-3.6L-.6-9.6H.8L2.4-4.4H4.2Q6-4.4 6-2.6V0H1Z', deep);
    const links = stroked('M-3-10L-8-24.6L6.6-27.4', near, 5) + stroked('M-3-10L-8-24.6L6.6-27.4', rim, 1.4);
    const wrist = stroked('M7.6-26.4V-21', deep, 2.6) + stroked('M4-16.4V-19.8H11.2V-16.4', rim, 1.9);
    const cube = filled('M4.8-18.4H10.4V-12.4H4.8Z', warm);
    const joints = `<g fill="${lit}"><circle cx="-3" cy="-10" r="3.5"/><circle cx="-8" cy="-24.6" r="3.2"/><circle cx="7.2" cy="-27.4" r="2.8"/></g><g fill="${deep}"><circle cx="-3" cy="-10" r="1.4"/><circle cx="-8" cy="-24.6" r="1.3"/><circle cx="7.2" cy="-27.4" r="1.1"/></g>`;
    return base + links + cube + wrist + joints;
  },
};

const DUCK =
  'M-7.7-8.2C-5.6-5.6-3-6-1.4-6.4C-2.4-7.4-2.9-8.6-2.9-9.8C-2.9-12-1-13.6 1.2-13.6C3.4-13.6 5.2-12 5.2-9.8' +
  'C5.2-8.4 4.6-7.4 3.8-6.6C5.8-6 6.8-4.8 6.8-3.4C6.8-1.2 4.6 0 1.2 0H-1C-5.6 0-8.4-3.6-7.7-8.2Z';
const BEAK = 'M3.6-10.4C5.6-11.2 7.4-10.6 7.7-9.6C7.2-8.4 5.2-8 3.6-8.4Z';

/** A screen with what the robot sees: the duck beside it, found and framed. */
const robotsView: SceneryObject = {
  width: 27,
  height: 23,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      filled('M-2.4-6H2.4L3-1.6H6.4Q7.4-1.6 7.4-.6V0H-7.4V-.6Q-7.4-1.6-6.4-1.6H-3Z', near),
      filled('M-11.7-23H11.7Q13.5-23 13.5-21.2V-6.6Q13.5-4.8 11.7-4.8H-11.7Q-13.5-4.8-13.5-6.6V-21.2Q-13.5-23-11.7-23Z', rim),
      filled('M-11.4-21H11.4V-6.8H-11.4Z', deep),
      `<g transform="translate(0 -9.6) scale(.62)">${filled(BEAK, warm)}${filled(DUCK, lit)}</g>`,
      stroked('M-7.6-16.6V-19.2H-5M5-19.2H7.6V-16.6M7.6-11.2V-8.6H5M-5-8.6H-7.6V-11.2', warm, 1.2),
    ].join(''),
};

/** A rubber duck: programmers explain their code to one until they find the mistake. */
const rubberDuck: SceneryObject = {
  width: 15.4,
  height: 13.6,
  draw: ({ near, deep, lit, rim, warm }) =>
    [
      filled(BEAK, warm),
      filled(DUCK, lit),
      filled('M3.8-6.6C5.8-6 6.8-4.8 6.8-3.4C6.8-1.2 4.6 0 1.2 0H-1C-3.4 0-5.2-1-6.4-2.4C-1.4-.8 4-2 3.8-6.6Z', rim),
      stroked('M-3.4-4C-2.4-2.4 .4-2.6 1.4-4.6', near, 1.3),
      `<circle cx="2.4" cy="-10.6" r=".9" fill="${deep}"/>`,
    ].join(''),
};

const drone: SceneryObject = {
  width: 22,
  height: 9,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      stroked('M-7.8-1.6L0 0L7.8-1.6M-7.8-1.6V-4M7.8-1.6V-4M-2.4 1.6L-4.2 4.4M2.4 1.6L4.2 4.4', near, 1.4),
      stroked('M-10.6-4.2H-5M5-4.2H10.6', lit, 1.3),
      filled(pillow(0, 0, 4.8, 2.6, 0.7), rim),
      `<circle cy="1.6" r="1.9" fill="${deep}"/><circle cy="1.6" r="1" fill="${warm}"/>`,
    ].join(''),
};

// ── The chip's circuit board ──

/** Two capacitors: cans with a pale stripe on the side of the minus leg. */
const capacitors: SceneryObject = {
  width: 25,
  height: 31,
  draw: ({ near, deep, rim, lit }) => {
    const can = (x: number, width: number, height: number) => {
      const [left, right, top, half] = [x - width / 2, x + width / 2, -height, width / 2];
      const side = `V-4A${half} 1.8 0 0 1 `;
      return [
        stroked(`M${x - half * 0.5}-3V-.6M${x + half * 0.5}-3V-.6`, rim, 1.4),
        filled(`M${left} ${top}H${right}${side}${left}-4Z`, near),
        filled(`M${right - width * 0.26} ${top}H${right}V-4Q${right} -3 ${right - width * 0.26}-2.6Z`, deep),
        filled(`M${left + width * 0.16} ${top}H${left + width * 0.42}V-2.5Q${left + width * 0.26} -2.7 ${left + width * 0.16}-3.1Z`, lit),
        `<ellipse cx="${x}" cy="${top}" rx="${half}" ry="1.9" fill="${rim}"/>`,
      ].join('');
    };
    const score = stroked('M-8.6-29.7L-2.2-28.3M-2.2-29.7L-8.6-28.3', near, 0.8); // cut into the top, so it can open
    return can(-5.4, 14, 29) + score + can(7.8, 9.4, 18);
  },
};

/** A cooling fan: the seven gaps between its swept blades are drawn on a round disc. */
const fan: SceneryObject = {
  width: 21,
  height: 21,
  draw: ({ near, deep, rim, lit, warm }) => {
    const at = (radius: number, angle: number) => `${round2(radius * Math.cos(angle))} ${round2(-10.5 + radius * Math.sin(angle))}`;
    const gaps = Array.from({ length: 7 }, (_, i) => {
      const angle = (i * 2 * Math.PI) / 7;
      return `M${at(2, angle)}Q${at(5.6, angle + 0.02)} ${at(8.5, angle + 0.62)}`;
    }).join('');
    return `${filled('M-8.5-21H8.5Q10.5-21 10.5-19V-2Q10.5 0 8.5 0H-8.5Q-10.5 0-10.5-2V-19Q-10.5-21-8.5-21Z', near)}<circle cy="-10.5" r="9.2" fill="${deep}"/>
    <circle cy="-10.5" r="8.1" fill="${lit}"/>${stroked(gaps, deep, 1.5)}<circle cy="-10.5" r="2.8" fill="${rim}"/><circle cy="-10.5" r="1.2" fill="${warm}"/>`;
  },
};

/** A resistor on its two wires, with four rings that say its value. */
const resistor: SceneryObject = {
  width: 19,
  height: 11,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      stroked('M-6-7.4H-7Q-8.4-7.4-8.4-6V0M6-7.4H7Q8.4-7.4 8.4-6V0', rim, 1.5),
      filled('M-6.6-7.4C-6.6-10-5.4-11-3.8-11C-2.6-11-2.4-10.2-1.2-10.2H1.2C2.4-10.2 2.6-11 3.8-11C5.4-11 6.6-10 6.6-7.4C6.6-4.8 5.4-3.8 3.8-3.8C2.6-3.8 2.4-4.6 1.2-4.6H-1.2C-2.4-4.6-2.6-3.8-3.8-3.8C-5.4-3.8-6.6-4.8-6.6-7.4Z', lit),
      filled('M-4.8-10.8H-3.2V-4H-4.8Z', near),
      filled('M-1.6-10.2H0V-4.6H-1.6Z', warm),
      filled('M1.2-10.2H2.6V-4.6H1.2ZM3.6-10.9H4.9V-3.9H3.6Z', deep),
    ].join(''),
};

/** A cloud that data climbs up to. */
const dataCloud: SceneryObject = {
  width: 20,
  height: 12,
  draw: ({ near, lit }) =>
    filled('M-6 5.4C-8.6 5.4-10 3.8-10 1.8C-10-.2-8.6-1.6-6.8-1.8C-6.6-4.6-4.2-6-1.8-5.6C-.6-7 4.6-7 5.6-2.6C8.4-2.8 10-.8 10 1.4C10 3.8 8.4 5.4 6 5.4Z', lit) +
    stroked('M0 3.4V-2.4M-2.4-.2L0-2.6L2.4-.2', near, 1.5),
};

// ── Heading icons ──

/** A robot's head with an antenna. */
const robotIcon = (color: string, hole: string) =>
  `${stroked('M0-2.4V-5.2', color, 1.2)}<circle cy="-5.1" r="1.3" fill="${color}"/>${filled('M-3-2.6H3Q5.1-2.6 5.1-.5V3.3Q5.1 5.4 3 5.4H-3Q-5.1 5.4-5.1 3.3V-.5Q-5.1-2.6-3-2.6Z', color)}
  ${stroked('M-5.3 .4V2.6M5.3 .4V2.6', color, 1.7)}<g fill="${hole}"><circle cx="-2.1" cy="1" r="1.25"/><circle cx="2.1" cy="1" r="1.25"/></g>`;

/** A mouse pointer. It points at the heading beside it. */
const pointerIcon = (color: string) =>
  `<path d="M-3.4-5.2V4.1L-1 1.9L.6 5.3L2.5 4.4L.9 1.1H4Z" fill="${color}" stroke="${color}" stroke-width="1.3" stroke-linejoin="round"/>`;

// ── Bottom borders ──

/** Cubes travel along a line. Where there is room, the arm from the robot's lab lifts them off its end. */
function cubesOnTheLine({ colors, zone }: BorderContext): string {
  const height = Math.min(6, zone.thin);
  const width = 1.5;
  const side = height - width - 0.3;
  const armScale = zone.tall / 31.6;
  const end = zone.tall ? zone.right - 15 * armScale : zone.right - width / 2;
  const count = Math.max(1, Math.round((end - zone.left) / 44));
  const step = (end - zone.left) / count;
  const cube = (i: number) =>
    `<rect x="${round2(zone.left + step * (i + 0.5) - side / 2)}" y="${round2(zone.bottom - width - side)}" width="${round2(side)}" height="${round2(side + 0.4)}" rx=".5" fill="${i % 2 ? colors.dark : colors.bright}"/>`;
  const line = stroked(`M${round2(zone.left + width / 2)} ${round2(zone.bottom - width / 2)}H${round2(end)}`, colors.main, width);
  const belt = Array.from({ length: count }, (_, i) => cube(count - 1 - i)).join('') + line;
  if (!zone.tall) return belt;
  const tones = {
    far: colors.main, near: colors.main, deep: mix(colors.main, colors.dark, 0.4), rim: mix(colors.main, colors.dark, 0.4), lit: colors.dark,
    warm: colors.bright, glint: WHITE, banner: WHITE, dark: colors.dark,
  };
  return `${belt}<g data-flat="1" transform="translate(${round2(zone.right - 12.2 * armScale)} ${zone.bottom}) scale(${round2(-armScale)} ${round2(armScale)})">${robotArm.draw(tones)}</g>`;
}

/** Copper traces with solder points. Where there is room, they run through a lamp at their end. */
function circuitTraces({ colors, zone }: BorderContext): string {
  const size = Math.min(6, zone.thin) / 6;
  const width = 1.4 * size;
  const low = round2(zone.bottom - width / 2);
  const high = round2(zone.bottom - 4.4 * size);
  const climb = low - high;
  const lampScale = zone.tall / 17.2;
  const middle = zone.right - 7 * lampScale; // of the lamp, whose legs stand 2 units to each side
  const end = zone.tall ? middle - 2 * lampScale : zone.right - width / 2;
  const lastBranch = zone.tall ? end - 4 : end;
  const count = Math.max(1, Math.round((lastBranch - zone.left) / 74));
  const step = (lastBranch - zone.left) / count;
  const centers = Array.from({ length: count }, (_, i) => zone.left + step * (i + 0.5));
  // each pair of branches leaves the line toward one another and ends in two solder points
  const branches = centers.map((x) => [-1, 1].map((way) =>
    `M${round2(x + way * 19)} ${low}L${round2(x + way * (19 - climb))} ${high}H${round2(x + way * (4 + 1.6 * size))}`).join('')).join('');
  const points = centers.flatMap((x) => [x - 4, x + 4]).map((x) => `<circle cx="${round2(x)}" cy="${high}" r="${round2(1.05 * size)}"/>`).join('');
  const line = `M${round2(zone.left + width / 2)} ${low}H${round2(end)}`;
  const solder = `<g fill="${WHITE}" stroke="${colors.main}" stroke-width="${round2(1.1 * size)}">${points}</g>`;
  if (!zone.tall) return stroked(line + branches, colors.main, width) + solder;
  const rim = round2(zone.bottom - 7 * lampScale);
  const throughLamp = `V${rim}M${round2(middle + 2 * lampScale)} ${rim}V${low}H${round2(zone.right - width / 2)}`;
  return `${stroked(line + throughLamp + branches, colors.main, width)}${solder}<g transform="translate(${round2(middle)} ${round2(zone.bottom - 6 * lampScale)}) scale(${round2(lampScale)})">${lamp(colors.bright, colors.dark)}</g>`;
}

export const computersMore: MoreDrawings = {
  subjects: [robot, microchip, ...computersSubjects],
  sceneries: [
    { far: 'roofs', near: 'hills', specks: 'stars', farHeight: 0.42, nearHeight: 0.18, objects: [robotArm, robotsView, rubberDuck], inTheAir: drone },
    { far: 'peaks', near: 'clouds', specks: 'bubbles', farHeight: 0.58, nearHeight: 0.2, objects: [capacitors, fan, resistor], inTheAir: dataCloud },
  ],
  headingIcons: [robotIcon, pointerIcon],
  bottomBorders: [cubesOnTheLine, circuitTraces],
};
