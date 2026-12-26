/** Chemistry: a smiling conical flask that distills clear water, one drop at a time. */
import { WHITE, mix, shadingFor, visibleOnPaper } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { filled, round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#9DB2FF', dark: '#1A1F5C', night: '#1A1F5C', bright: '#FF6F91', chart: '#0B57C2', chart2: '#AE2476',
};

interface GlassColors {
  glass: string;
  /** The empty part inside the glass. */
  air: string;
  shine: string;
  /** Bubbles in the liquid: the liquid's own color, paler. */
  bubbles: string;
}

/** The glass is dark on a light banner and pale on a dark one; the air inside is a paler or a darker shade of it. */
export function glassColors({ body, onDark, colors: { main, dark } }: DrawContext): GlassColors {
  const bubbles = mix(body, WHITE, 0.55);
  if (onDark) return { glass: mix(main, dark, 0.2), air: mix(dark, main, 0.34), shine: mix(dark, main, 0.66), bubbles };
  return { glass: dark, air: mix(main, WHITE, 0.8), shine: WHITE, bubbles };
}

// ── The flask, standing and in Close-up: low under a title and wide enough for a face ──

const GLASS =
  'M-7.6-34V-30.4C-7.6-28.2-8.8-27.2-10.8-25.2L-22.8-13.4C-29.4-6.6-26.4 0-18.6 0H18.6C26.4 0 29.4-6.6 22.8-13.4' +
  'L10.8-25.2C8.8-27.2 7.6-28.2 7.6-30.4V-34Z';
const AIR = 'M-4.5-34V-30.4C-4.5-27.4-6.4-25.2-8.6-23L-8-20.4H11.4L8.6-23C6.4-25.2 4.5-27.4 4.5-30.4V-34Z';
const LIQUID =
  'M-8.7-23.1L-20.6-11.2C-24.8-6.8-23.4-3.1-18.4-3.1H18.4C23.4-3.1 24.8-6.8 20.6-11.2L9.7-22.1' +
  'C7-20.7 4-21.2 1.2-23C-1.6-24.8-5.6-25.2-8.7-23.1Z';

type Bubble = readonly [x: number, y: number, radius: number];

const BUBBLES_IN_LIQUID: readonly Bubble[] = [[18.6, -8.6, 1.6], [15.8, -5.8, 1], [-18.4, -7, 1.2]];
const BUBBLES_IN_OPEN_NECK: readonly Bubble[] = [[0.7, -26.6, 1.6], [2.3, -29.8, 1]];
const BUBBLES_UNDER_STOPPER: readonly Bubble[] = [[0.7, -26.4, 1.5]];

const drawBubbles = (bubbles: readonly Bubble[], color: string) =>
  `<g fill="${color}" data-flat="1">${bubbles.map(([x, y, radius]) => `<circle cx="${x}" cy="${y}" r="${radius}"/>`).join('')}</g>`;

/** The flask, filled to the neck, with a face low in its body. `stopper` stands in its mouth, behind the lip; '' leaves it open. */
function flask({ body, line, colors }: DrawContext, { glass, air, shine, bubbles }: GlassColors, stopper: string): string {
  const lip = `<rect x="-11.2" y="-36.8" width="22.4" height="5.6" rx="2.8" fill="${glass}"/>`;
  const neckShine = `<path d="M-3-30.4V-27.8" stroke="${shine}" stroke-width="1.3" stroke-linecap="round"/>`;
  const neckBubbles = drawBubbles(stopper ? BUBBLES_UNDER_STOPPER : BUBBLES_IN_OPEN_NECK, body);
  const gaze = { pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] };
  return `${filled(GLASS, glass)}<path d="${AIR}" fill="${air}" data-flat="1"/>${filled(LIQUID, body)}${stopper}${lip}
  ${neckShine}${neckBubbles}${drawBubbles(BUBBLES_IN_LIQUID, bubbles)}
  ${eyes(0, -13.4, 11.4, 15.2, gaze)}${smile(0, -6.8, 6.8, line)}`;
}

/**
 * Distilling: the vapor rises through the stopper, runs over in one round curve and down to a plain open end at
 * (x, end), where one drop of clear water has just left it. Below the ledge (y = 0) tube and drop are on white paper.
 */
function tube({ colors }: DrawContext, { glass, air }: GlassColors, x: number, end: number): string {
  const radius = round2(x - 3);
  const way = `M0-29V-40Q0-42.5 3-42.5A${radius} ${radius} 0 0 1 ${x} ${round2(radius - 42.5)}`;
  const pipe = (path: string, color: string, width: number) => `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
  const onPaper = end > 0;
  const wall = pipe(`${way}V${end}`, glass, 2.7);
  const inside = pipe(`${way}V${Math.min(0, end)}`, air, 1.1);
  const insideOnPaper = onPaper ? pipe(`M${x} 0V${end}`, WHITE, 1.1) : '';
  const water = onPaper ? visibleOnPaper(mix(colors.chart, WHITE, 0.5)) : mix(colors.chart, WHITE, 0.3);
  const drop = filled(`M${x} ${round2(end + 1.1)}c.4 1.3 1.6 1.9 1.6 3.1a1.6 1.6 0 0 1-3.2 0c0-1.2 1.2-1.8 1.6-3.1z`, water);
  return `<g data-flat="1">${wall}${inside}${insideOnPaper}${drop}</g>`;
}

const FARTHEST_REACH = 36; // beyond this the margin is out of reach, and the tube drips onto the ledge
const MOVED_LEFT = 3; // the flask stands a little left of the middle, which leaves room for the tube

function standingFlask(context: DrawContext): string {
  const { body, reach, hang } = context;
  const glass = glassColors(context);
  const isFar = reach > FARTHEST_REACH;
  const tubeX = round2((isFar ? 26.8 : reach) + MOVED_LEFT);
  const tubeEnd = round2(isFar ? -10 : Math.min(30, hang) - 6); // 6 units stay free for the drop
  const plug = filled('M-6.2-39.2C-6.4-40.1-6-40.5-5.2-40.5H5.2C6-40.5 6.4-40.1 6.2-39.2L5.4-34H-5.4Z', body);
  return `<g transform="translate(${-MOVED_LEFT} 0)">${flask(context, glass, `${tube(context, glass, tubeX, tubeEnd)}${plug}`)}</g>`;
}

/** The same flask, open and half as large again, standing behind the line. */
const largeFlask = (context: DrawContext) =>
  `<g transform="translate(0 4) scale(1.5)">${flask(context, glassColors(context), '')}</g>`;

// ── Heading icon and bottom border ──

/** A small flask; the air above the liquid and two bubbles are cut out. */
const flaskIcon = (color: string, hole: string) =>
  filled('M-2.5-6H2.5A.85 .85 0 0 1 2.5-4.3V-2.2L5.5 3.1C6.2 4.4 5.4 5.4 4.1 5.4H-4.1C-5.4 5.4-6.2 4.4-5.5 3.1L-2.5-2.2V-4.3A.85 .85 0 0 1-2.5-6Z', color) +
  filled('M-1.25-4.3H1.25V-1.85L2.8 .85C1.8 1.6 .9 .6 0 .2C-.8-.2-1.7-.2-2.4 .15L-1.25-1.85Z', hole) +
  `<circle cx="-1.6" cy="2.9" r=".95" fill="${hole}"/><circle cx="1.6" cy="3.4" r=".72" fill="${hole}"/>`;

/** A round flask, half full; its middle is 6.4 above the ground. */
const roundFlask = ({ dark, bright }: LookColors) =>
  `${filled('M-2.7-16V-13.2A6.9 6.9 0 1 0 2.7-13.2V-16Z', dark)}<rect x="-4.4" y="-17.8" width="8.8" height="2.9" rx="1.45" fill="${dark}"/>` +
  filled('M-1-14.9V-10.9C-2.9-10.5-4.3-9.4-5-7.9C-3.4-8.9-1.4-8.6 .2-7.8C1.8-7 3.5-6.9 5-7.9C4.3-9.4 2.9-10.5 1-10.9V-14.9Z', WHITE) +
  filled('M-5.3-6.3C-3.4-7.6-1.6-7 0-6.2C1.6-5.4 3.6-5.2 5.3-6.3C5.4-4.2 3.8-1.6 0-1.6S-5.4-4.2-5.3-6.3Z', bright);

/** A molecule in a zigzag along the bottom margin; where there is room, its last atom is a round flask. */
function molecule({ colors, zone }: BorderContext): string {
  const lowRadius = 1.7;
  const highRadius = 1.3;
  const height = Math.min(6, zone.thin);
  const flaskScale = Math.min(1, zone.tall / 17.8);
  const flaskX = zone.right - 7.2 * flaskScale;
  const end = zone.tall ? flaskX - 7 * flaskScale - 5 : zone.right - lowRadius;
  const length = end - zone.left - lowRadius;
  const bondCount = 2 * Math.max(1, Math.round(length / 14.8)); // even, so the chain starts and ends low
  const atoms = Array.from({ length: bondCount + 1 }, (_, i) => {
    const isHigh = i % 2 === 1;
    const x = round2(zone.left + lowRadius + (i * length) / bondCount);
    const y = round2(isHigh ? zone.bottom - height + highRadius : zone.bottom - lowRadius);
    return { x, y, radius: isHigh ? highRadius : lowRadius };
  });
  const bondToFlask = zone.tall ? `L${round2(flaskX)} ${round2(zone.bottom - 6.4 * flaskScale)}` : '';
  const bonds = `M${atoms.map(({ x, y }) => `${x} ${y}`).join('L')}${bondToFlask}`;
  const circles = atoms.map(({ x, y, radius }) => `<circle cx="${x}" cy="${y}" r="${radius}"/>`).join('');
  const place = `translate(${round2(flaskX)} ${round2(zone.bottom)}) scale(${round2(flaskScale)})`;
  const lastAtom = zone.tall ? `<g transform="${place}">${roundFlask(colors)}</g>` : '';
  return `<path d="${bonds}" fill="none" stroke="${colors.main}" stroke-width="1.15" stroke-linejoin="round"/><g fill="${colors.main}">${circles}</g>
  ${lastAtom}`;
}

// ── The small world behind the title: a lab bench ──

/** A line with round ends. */
const roundLine = (path: string, color: string, width: number) =>
  `<path d="${path}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

/** A titration: a long thin burette, clamped to its stand, drips into a small flask whose liquid has just turned pink. */
const titration: SceneryObject = {
  width: 26,
  height: 33,
  draw: ({ rim, lit, near, deep, warm }) => {
    const foot = filled('M-13 0V-1.2Q-13-2.4-11.8-2.4H11.8Q13-2.4 13-1.2V0Z', rim);
    const burette = filled('M3-33H6.2V-15.6L5.2-13.8V-11.4H4V-13.8L3-15.6Z', lit);
    const buretteLiquid = filled('M3.9-29.6H5.3V-16.2H3.9Z', near);
    const rodAndClamp = `<path d="M-9-31.8V-2M-9-25.4H7.2" fill="none" stroke="${rim}" stroke-width="2.2" stroke-linecap="round"/>`;
    const tap = roundLine('M1.6-14.4H7.6', deep, 1.7);
    const smallFlask = filled('M2.6-9.6H6.6V-7.9L11-3.6C11.6-3 11.2-2.4 10.4-2.4H-1.2C-2-2.4-2.4-3-1.8-3.6L2.6-7.9Z', lit);
    const flaskLiquid = filled('M1.4-5.4H7.8L9.4-3.7H-.2Z', warm);
    return `${foot}${burette}${buretteLiquid}
  ${rodAndClamp}${tap}
  ${smallFlask}${flaskLiquid}${roundLine('M2.2-10H7', rim, 1.5)}`;
  },
};

/** Three test tubes in a rack. */
const testTubes: SceneryObject = {
  width: 24,
  height: 21,
  draw: ({ rim, lit, near, deep, warm }) => {
    const testTube = (x: number, liquidTop: number, liquid: string) => {
      const glass = filled(`M${x - 2.7}-19.4H${x + 2.7}V-4.7A2.7 2.7 0 0 1 ${x - 2.7}-4.7Z`, lit);
      const filling = filled(`M${x - 1.7}${liquidTop}H${x + 1.7}V-4.7A1.7 1.7 0 0 1 ${x - 1.7}-4.7Z`, liquid);
      return `${glass}${filling}${roundLine(`M${x - 2.4}-19.6H${x + 2.4}`, rim, 1.8)}`;
    };
    const posts = filled('M-11.6-13H-9.4V-1H-11.6ZM9.4-13H11.6V-1H9.4Z', deep);
    const tubes = `${testTube(-6.4, -10.6, near)}${testTube(0, -8.6, warm)}${testTube(6.4, -9.6, near)}`;
    return `${posts}${tubes}${roundLine('M-10.8-14.2H10.8M-10.8-1.1H10.8', rim, 2.2)}`;
  },
};

/** A beaker, half full. */
const beaker: SceneryObject = {
  width: 19,
  height: 14,
  draw: ({ rim, lit, near }) => {
    const glass = filled('M-7-12.6V-2.4Q-7 0-4.6 0H5.2Q7.6 0 7.6-2.4V-12.6Z', lit);
    const liquid = filled('M-5.4-7C-3.4-8.2-1.8-8 .4-7S4-6 6-7V-2.6Q6-1.5 5-1.5H-4.4Q-5.4-1.5-5.4-2.6Z', near);
    const scaleMarks = `<path d="M3.4-10H6M3.8-4.6H6" stroke="${rim}" stroke-width="1.3"/>`;
    return `${glass}${liquid}${scaleMarks}
  ${stroked('M-8.6-13.2L-6.6-12.2H7.8', rim, 1.7)}`;
  },
};

/** A water molecule: one red atom and two pale ones, below it. */
const waterMolecule: SceneryObject = {
  width: 16,
  height: 12.6,
  draw: ({ rim, lit, warm }) => {
    const bonds = `<path d="M-5.3 3.6L0-1.6L5.3 3.6" fill="none" stroke="${rim}" stroke-width="2.2"/>`;
    const hydrogen = `<g fill="${lit}"><circle cx="-5.3" cy="3.6" r="2.6"/><circle cx="5.3" cy="3.6" r="2.6"/></g>`;
    return `${bonds}${hydrogen}<circle cy="-1.8" r="4.4" fill="${warm}"/>`;
  },
};

export const chemistry: Topic = {
  id: 'chemistry',
  seed: 'chemistry',
  colors: COLORS,
  coat: { onLight: 'bright', onDark: '#EA85A3', closeup: 'bright' }, // the liquid, softer on a dark banner
  standing: {
    outline: [
      [-4.4, -43.8, 13, -40.8], [-9.4, -40.8, 19, -36.8], [-14.3, -36.8, 25.8, -28],
      [-22.6, -28, 28.6, -17], [-29.6, -17, 28.6, 0],
    ],
    largest: 1.4,
    draw: standingFlask,
  },
  closeup: {
    outline: [[-17, -51.4, 17, 0], [-30, -32.4, 30, 0], [-39.9, -22.2, 39.9, 0]],
    largest: 1.15,
    draw: largeFlask,
  },
  scenery: {
    far: 'clouds', near: 'hills', specks: 'bubbles', farHeight: 0.46, nearHeight: 0.12,
    objects: [titration, testTubes, beaker],
    inTheAir: waterMolecule,
  },
  headingIcon: flaskIcon,
  bottomBorder: molecule,
};
