/** Computers and data: an old computer with a face on its screen, its cable hanging down the margin. */
import { WHITE, mix, shadingFor } from '../drawing/colors';
import { smile } from '../drawing/face';
import { filled, round2 } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#7FE0B0', dark: '#12302B', night: '#12302B', bright: '#FF7D5C', chart: '#7A35C2', chart2: '#B5452C',
};

// ── The parts of the computer ──

interface PartColors {
  body: string;
  /** The neck and the feet, in the shade of the body. */
  underside: string;
  screen: string;
  eyeShade: string | null;
  pupil: string;
  mouth: string;
  /** Vents and the disk slot. */
  slots: string;
  /** Buttons and the cable. */
  trim: string;
}

/** The screen is always on: dark, with white eyes. A body as dark as the screen gets a bright one. */
function partColors({ colors, body, line }: DrawContext): PartColors {
  const shading = shadingFor(colors);
  const [lit, shaded] = shading(body);
  const isDarkBody = !shaded;
  return {
    body,
    underside: shaded ? mix(shaded, colors.dark, 0.35) : (lit ?? body),
    screen: isDarkBody ? colors.main : colors.dark,
    eyeShade: shading(WHITE)[1],
    pupil: colors.dark,
    mouth: isDarkBody ? colors.dark : colors.main,
    slots: mix(body, line, 0.6),
    trim: colors.bright,
  };
}

const box = (x: number, y: number, width: number, height: number, radius: number, fill: string) =>
  `<rect x="${round2(x)}" y="${round2(y)}" width="${round2(width)}" height="${round2(height)}" rx="${radius}" fill="${fill}"/>`;

const cableLine = (path: string, color: string, width: number, cap: 'round' | 'butt' = 'round') =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${round2(width)}" stroke-linecap="${cap}"/>`;

interface TubeShape {
  centerY: number;
  halfWidth: number;
  halfHeight: number;
  /** 2 = an ellipse; the higher, the squarer. */
  squareness: number;
}

/** How much wider a tube is at the top than in the middle, as a share; the foot is that much narrower. */
const TUBE_TAPER = 0.06;

interface TubePoint {
  x: number;
  y: number;
  /** The direction of the outline there, one unit long. */
  directionX: number;
  directionY: number;
}

/** A point on the outline |x/halfWidth|^squareness + |y/halfHeight|^squareness = 1. `quarter` runs from 0 to 4 around it, evenly spread over the corners. */
function tubePoint({ centerY, halfWidth, halfHeight, squareness }: TubeShape, quarter: number): TubePoint {
  const angle = (quarter * Math.PI) / 2;
  const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  const radius = (Math.abs(cosine) ** squareness + Math.abs(sine) ** squareness) ** (-1 / squareness);
  const [across, down] = [cosine * radius, sine * radius]; // -1 to 1, before the taper
  const steepness = (value: number, half: number) => (Math.sign(value) * Math.abs(value) ** (squareness - 1)) / half;
  const [slopeX, slopeY] = [steepness(across, halfWidth), steepness(down, halfHeight)];
  const taper = 1 - TUBE_TAPER * down;
  const directionX = -slopeY * taper - (slopeX * TUBE_TAPER * halfWidth * across) / halfHeight;
  const length = Math.hypot(directionX, slopeX);
  return {
    x: halfWidth * across * taper,
    y: centerY + halfHeight * down,
    directionX: directionX / length,
    directionY: slopeX / length,
  };
}

/** The rounded shape of an old picture tube, as 32 smooth cubics. */
function tubePath(shape: TubeShape): string {
  const count = 32;
  const points = Array.from({ length: count }, (_, i) => tubePoint(shape, i / 8));
  const cubics = points.map((from, i) => {
    const to = points[(i + 1) % count]!;
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const cosine = from.directionX * to.directionX + from.directionY * to.directionY;
    const bend = Math.acos(Math.min(1, Math.max(-1, cosine)));
    const handle = (distance * (2 / 3)) / (1 + Math.cos(bend / 2)); // the length that follows a circular arc
    const leaving = [from.x + from.directionX * handle, from.y + from.directionY * handle];
    const arriving = [to.x - to.directionX * handle, to.y - to.directionY * handle];
    return `C${[...leaving, ...arriving, to.x, to.y].map(round2).join(' ')}`;
  });
  const start = points[0]!;
  return `M${round2(start.x)} ${round2(start.y)}${cubics.join('')}Z`;
}

/** An eye on a screen: the white is a rounded square; pupil and glint are those of every subject. (x, y) = its middle. */
function screenEye({ eyeShade, pupil }: PartColors, x: number, y: number, width: number): string {
  const drawnWidth = 12.8;
  return `<g data-flat="1" transform="translate(${round2(x)} ${round2(y)}) scale(${round2(width / drawnWidth)})"><path d="M-6.4-2.8Q-6.4-5.4-3.8-5.4H3.8Q6.4-5.4 6.4-2.8V2.8Q6.4 5.4 3.8 5.4H-3.8Q-6.4 5.4-6.4 2.8Z" fill="${WHITE}"/><path d="M4.9-5.1Q6.4-4.6 6.4-2.8V2.8Q6.4 5.4 3.8 5.4H-3.8Q-5.6 5.4-6.1 4.2Q4.9 4.6 4.9-1Z" fill="${eyeShade}"/>
  <circle cx="-1.8" cy=".6" r="3.5" fill="${pupil}"/><circle cx="-2.95" cy="-.7" r="1.15" fill="${WHITE}"/></g>`;
}

interface MonitorPlace {
  /** Height of the middle of its foot. */
  footY: number;
  size: number;
  eyeWidth: number;
  /** How far the face sits above its usual place. */
  faceLift?: number;
}

/** The monitor with its face, three vents and two buttons. */
function monitor(parts: PartColors, { footY, size, eyeWidth, faceLift = 0 }: MonitorPlace): string {
  const heightAt = (y: number) => footY + y * size;
  const detail = (x: number, y: number, width: number, height: number, radius: number, fill: string) =>
    box(x * size, heightAt(y), width * size, height * size, round2(radius * size), fill);
  const shell = tubePath({ centerY: heightAt(-20.8), halfWidth: 20.4 * size, halfHeight: 21 * size, squareness: 7 });
  const screen = tubePath({ centerY: heightAt(-24.4), halfWidth: 17.4 * size, halfHeight: 14.4 * size, squareness: 5 });
  const eyeY = heightAt(-26.8 - faceLift);
  const bothEyes = `${screenEye(parts, -0.69 * eyeWidth, eyeY, eyeWidth)}${screenEye(parts, 0.69 * eyeWidth, eyeY, eyeWidth)}`;
  const vents = [-13.6, -11, -8.4].map((x) => detail(x, -6.8, 1.2, 3.6, 0.6, parts.slots)).join('');
  const buttons = [4.8, 9.6].map((x) => detail(x, -7.2, 3.8, 3.8, 0.8, parts.trim)).join('');
  return `<path d="${shell}" fill="${parts.body}"/><path data-flat="1" d="${screen}" fill="${parts.screen}"/>
  ${bothEyes}${smile(0, heightAt(-17.2 - faceLift), 0.42 * eyeWidth, parts.mouth)}
  <g data-flat="1">${vents}${buttons}</g>`;
}

// ── The computer, standing and in Close-up ──

const TILT = -5; // degrees; the monitor leans toward the title

/** The cable leaves from under the base and hangs down the sheet's margin, with a plug at its end. */
function hangingCable({ trim }: PartColors, { colors, reach, hang }: DrawContext): string {
  const fullLength = 41.2; // from the ledge to the tips of the plug
  const shortened = Math.max(0, fullLength - hang);
  const x = Math.max(20, reach);
  const start = round2(Math.min(x, 21));
  const hangX = round2(x);
  // Below y = 5 the cable shrinks to fit a shorter margin.
  const fitted = (y: number) => round2(5 + ((y - 5) * (28 - shortened)) / 28);
  const path = `M${start}-7C${start}-3 ${hangX}-3 ${hangX} 3C${hangX} ${fitted(13)} ${round2(x - 0.9)} ${fitted(19)} ${hangX} ${fitted(33)}`;
  const plug = `<g transform="translate(${hangX} ${round2(31.4 - shortened)})"><path d="M-1.1 5.6V9.8M1.1 5.6V9.8" stroke="${colors.dark}" stroke-width="1.1" stroke-linecap="round"/><path d="M-2.2 7V3.2C-2.2 1.2-1.3 0 0 0C1.3 0 2.2 1.2 2.2 3.2V7Z" fill="${colors.dark}"/></g>`;
  return `<g data-flat="1">${cableLine(path, trim, 2.6)}${plug}</g>`;
}

/** A monitor on its base. When the margin is far away, the cable stays behind the base. */
function standingComputer(context: DrawContext): string {
  const parts = partColors(context);
  const farthestReach = 37;
  const cable = context.reach > farthestReach ? '' : hangingCable(parts, context);
  const feet = `${box(-18.6, -4, 8, 4, 1, parts.underside)}${box(10.6, -4, 8, 4, 1, parts.underside)}`;
  const neck = box(-8, -24, 16, 9, 0, parts.underside);
  const powerButton = box(-17.6, -11.8, 4.2, 2.6, 1.3, parts.trim);
  const diskSlot = box(-4, -11.8, 21.4, 2.6, 1.3, parts.slots);
  return `${cable}
  ${feet}<g data-flat="1">${neck}</g>
  ${box(-23, -18, 46, 15.4, 3.2, parts.body)}<g data-flat="1">${powerButton}${diskSlot}</g>
  <g transform="translate(2.4 0) rotate(${TILT} 0 -21)">${monitor(parts, { footY: -21.3, size: 1, eyeWidth: 12 })}</g>`;
}

/** The same monitor, larger, rises over the line under the title. */
function largeMonitor(context: DrawContext): string {
  const place = { footY: 14, size: 1.62, eyeWidth: 20.4, faceLift: 1.4 };
  return `<g transform="translate(1 0) rotate(${TILT} 0 0)">${monitor(partColors(context), place)}</g>`;
}

/** The keyboard lies on the line, in front of the monitor. */
function keyboard({ colors }: DrawContext): string {
  const key = (x: number, y: number, width: number, fill = WHITE) => box(x, y, width, 3.7, 0.9, fill);
  const topRow = Array.from({ length: 7 }, (_, i) => key(-31.8 + i * 9, -5.7, 7)).join('');
  const bottomRow = `${key(-31.8, -0.3, 10)}${key(-20, -0.3, 34.2)}${key(16, -0.3, 13.2, colors.bright)}`;
  return `<rect x="-35" y="-8.8" width="68.2" height="15.3" rx="4.2" fill="${WHITE}" data-flat="1"/><rect x="-34.2" y="-8" width="66.6" height="13.7" rx="3.4" fill="${colors.dark}"/>${topRow}${bottomRow}`;
}

// ── Heading icon and bottom border ──

/** A chip: a square with three pins on every side and its core cut out. */
const chipIcon = (color: string, hole: string) =>
  `<path d="M-2.4-5.4V5.4M0-5.4V5.4M2.4-5.4V5.4M-5.4-2.4H5.4M-5.4 0H5.4M-5.4 2.4H5.4" stroke="${color}" stroke-width="1.15" stroke-linecap="round"/><rect x="-4" y="-4" width="8" height="8" rx="1.2" fill="${color}"/><rect x="-1.9" y="-1.9" width="3.8" height="3.8" rx=".6" fill="${hole}"/>`;

const CABLE_WIDTH = 1.5;

/** Prints x, y, x, y, … given in a loop's own units as points on the sheet. */
type PointPrinter = (...coordinates: number[]) => string;

const pointsAround = (centerX: number, baseline: number, scale: number): PointPrinter => (...coordinates) =>
  coordinates.map((value, i) => round2((i % 2 ? baseline : centerX) + value * scale)).join(' ');

/** A round loop in the cable, from the baseline up, over the top and halfway down again. */
const loopPath = (at: PointPrinter) =>
  `L${at(-16.6, 0)}C${at(-5.6, 0, 5.6, -0.8, 5.6, -6.4)}C${at(5.6, -9.6, 3.2, -11.8, 0, -11.8)}C${at(-3.2, -11.8, -5.6, -9.6, -5.6, -6.4)}`;

/** The cable from the left end of the strip to `end`, with a small loop at every step. */
function loopedCable(zone: BorderContext['zone'], baseline: number, end: number): string {
  const loopHeight = 11.8; // of a loop in its own units
  const scale = (Math.min(6, zone.thin) - CABLE_WIDTH - 0.1) / loopHeight;
  const count = Math.max(1, Math.round((end - zone.left) / 44));
  const step = (end - zone.left) / count;
  const loops = Array.from({ length: count }, (_, i) => {
    const at = pointsAround(zone.left + step * (i + 0.5), baseline, scale);
    return `${loopPath(at)}C${at(-5.6, -0.8, 5.6, 0, 16.6, 0)}`;
  });
  return `M${round2(zone.left + CABLE_WIDTH / 2)} ${round2(baseline)}${loops.join('')}`;
}

/** A computer mouse, 22 wide and 14 high at scale 1. Its nose, where the cable begins, is at `noseX`. */
const mouse = (colors: LookColors, noseX: number, bottom: number, scale: number) =>
  `<g transform="translate(${round2(noseX)} ${round2(bottom - 14 * scale)}) scale(${round2(scale)})"><path d="M0 7C0 2.4 3.4 0 8.6 0H13C18.6 0 22 2.8 22 7S18.6 14 13 14H8.6C3.4 14 0 11.6 0 7Z" fill="${colors.main}"/><path d="M0 7C0 2.4 3.4 0 8.6 0V7Z" fill="${colors.bright}"/><path d="M8.6-.4V14.4M0 7H8.6" stroke="${WHITE}" stroke-width="1.2" fill="none"/></g>`;

/** A cable along the bottom margin. Where there is room, it ends in a mouse, and before that in one big loop. */
function cableBorder({ colors, zone }: BorderContext): string {
  const baseline = zone.bottom - CABLE_WIDTH / 2 - 0.1;
  const cable = (path: string) => cableLine(path, colors.main, CABLE_WIDTH);
  if (!zone.tall) return cable(`${loopedCable(zone, baseline, zone.right)}H${round2(zone.right - CABLE_WIDTH / 2)}`);

  const room = zone.right - zone.objectLeft;
  const hasBigLoop = room >= 38;
  const scale = Math.min(1, zone.tall / 18, (room - 1) / (hasBigLoop ? 47 : 30));
  const noseX = zone.right - 22 * scale;
  const noseY = -(7 * scale - CABLE_WIDTH / 2) / scale; // in the mouse's own units, from the baseline
  const at = pointsAround(noseX, baseline, scale);
  const drawnMouse = mouse(colors, noseX, zone.bottom, scale);
  if (!hasBigLoop) {
    const start = loopedCable(zone, baseline, noseX - 18 * scale);
    return `${drawnMouse}${cable(`${start}L${at(-15, 0)}C${at(-6.4, 0, -7.6, noseY, 1, noseY)}`)}`;
  }

  const start = loopedCable(zone, baseline, noseX - 36 * scale);
  const bigLoop = loopPath(pointsAround(noseX - 18.4 * scale, baseline, scale));
  // The strand that crosses on top; a wider white line under it keeps the crossing open.
  const crossing = `M${at(-24, -6.4)}C${at(-24, 0.6, -13.4, 1.4, -9.6, -1.6)}`;
  const gap = cableLine(crossing, WHITE, CABLE_WIDTH + 1.5, 'butt');
  return `${drawnMouse}${cable(`${start}${bigLoop}`)}${gap}${cable(`${crossing}C${at(-6.8, -3.8, -5.6, noseY, 1, noseY)}`)}`;
}

// ── The small world behind the title ──

const circlePath = (x: number, y: number, radius: number) =>
  `M${round2(x - radius)} ${round2(y)}a${radius} ${radius} 0 1 1 ${round2(2 * radius)} 0a${radius} ${radius} 0 1 1 ${round2(-2 * radius)} 0Z`;

/** A bar with rounded corners; its ends are half circles unless a radius is given. */
function barPath(x: number, y: number, width: number, height: number, radius = height / 2): string {
  const corner = (toX: number, toY: number) => `a${round2(radius)} ${round2(radius)} 0 0 1 ${round2(toX)} ${round2(toY)}`;
  const top = `M${round2(x + radius)} ${round2(y)}H${round2(x + width - radius)}${corner(radius, radius)}`;
  const right = `V${round2(y + height - radius)}${corner(-radius, radius)}`;
  const bottom = `H${round2(x + radius)}${corner(-radius, -radius)}`;
  return `${top}${right}${bottom}V${round2(y + radius)}${corner(radius, -radius)}Z`;
}

/** A rack of servers, each with a slot and a lamp; the second lamp has another color. */
const serverRack: SceneryObject = {
  width: 22,
  height: 33,
  gap: 4,
  draw: ({ near, deep, rim, lit, warm }) => {
    const slots = [-25.2, -18.4, -11.6, -4.8].map((y) => barPath(-7.6, y - 1.2, 6.6, 2.4)).join('');
    const lamps = [-25.2, -11.6, -4.8].map((y) => circlePath(2, y, 1.9)).join('');
    return [
      filled('M-10 0V-31H10V0Z', near),
      filled('M5.6-31H10V0H5.6Z', deep),
      filled(`${barPath(-11, -33, 22, 3.6, 1.6)}${slots}`, rim),
      filled(lamps, lit),
      filled(circlePath(2, -18.4, 1.9), warm),
    ].join('');
  },
};

/** An open laptop, three bars of a chart on its screen. */
const laptop: SceneryObject = {
  width: 26.8,
  height: 18.6,
  gap: 4,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      filled(barPath(-10.6, -18.6, 21.2, 16, 1.8), rim),
      filled('M-8.8-16.8H8.8V-3.4H-8.8Z', deep),
      filled('M-6.6-3.4V-8.4H-3V-3.4ZM3-3.4V-14.6H6.6V-3.4Z', lit),
      filled('M-1.8-3.4V-11.4H1.8V-3.4Z', warm),
      filled('M-13-3.4H13L11.6 0H-11.6Z', near),
      filled(barPath(-13.4, -4.2, 26.8, 1.8), rim),
    ].join(''),
};

/** A database: three discs, one on the other, each with a lamp. */
const database: SceneryObject = {
  width: 16,
  height: 14.5,
  draw: ({ deep, rim, lit, warm }) => {
    const discTops = [-12, -8.5, -5];
    const wall = (y: number, height: number) => `M-8 ${y}A8 2.5 0 0 0 8 ${y}V${y + height}A8 2.5 0 0 1-8 ${y + height}Z`;
    const edges = filled(discTops.map((y) => wall(y, 2.5)).join(''), rim);
    const lamps = filled(discTops.map((y) => circlePath(4.4, y + 3.3, 0.8)).join(''), warm);
    return `${filled(wall(-12, 9.5), deep)}${edges}<ellipse cy="-12" rx="8" ry="2.5" fill="${lit}"/>${lamps}`;
  },
};

export const computers: Topic = {
  id: 'computers',
  seed: 'computers',
  colors: COLORS,
  coat: { onLight: '#23806A', onDark: '#F2E6CF', closeup: '#23806A' },
  standing: {
    outline: [[-21.8, -64.2, 20.9, -44], [-20.4, -44, 21.3, -19.4], [-23, -19, 23, 0]],
    largest: 1.18,
    draw: standingComputer,
  },
  closeup: {
    outline: [[-36.8, -55.6, 32.4, -26], [-35.2, -26, 33.4, 2]],
    largest: 1.15,
    draw: largeMonitor,
    drawFront: keyboard,
  },
  scenery: { far: 'clouds', near: 'hills', specks: 'dots', farHeight: 0.5, nearHeight: 0.12, objects: [serverRack, laptop, database] },
  headingIcon: chipIcon,
  bottomBorder: cableBorder,
};
