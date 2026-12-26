/**
 * Two more for any topic: a microscope that looks up from its slide, and a normal
 * distribution, whose outlier walks ahead of it.
 */
import { WHITE, luminance, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { bar, dot, partColors, unlit } from '../any';

// ── What both subjects share ──

interface Face {
  x: number;
  y: number;
  /** The width of one eye; everything else follows from it. */
  size: number;
}

/** Eyes, cheeks and mouth, set as the magnifying glass has them. */
function face(context: DrawContext, { x, y, size }: Face): string {
  const { cheek, pupil } = partColors(context);
  const cheekAt = (side: 1 | -1) =>
    `<ellipse cx="${round2(x + side * size)}" cy="${round2(y + size * 0.6)}" rx="${round2(size * 0.2)}" ry="${round2(size * 0.12)}" fill="${cheek}"/>`;
  const bothEyes = eyes(x, y, size, size * 1.38, { pupil, shade: shadingFor(context.colors)(WHITE)[1] });
  return `${unlit(cheekAt(-1) + cheekAt(1))}${bothEyes}${smile(x + size * 0.03, y + size * 0.78, size * 0.62, context.line)}`;
}

/** The upper edge of Close-up's line, which has the same thickness at any scale. */
const onTheLine = ({ scale }: DrawContext) => round2(-0.9 / scale);

// ── Microscope ──

type PartColors = ReturnType<typeof partColors>;

const STAND =
  'M-2-63C16-63 27.6-50.6 27.6-33C27.6-22 26.6-13 28.4-3.4Q28.8 0 25.4 0H-24.6Q-27.6 0-27.6-3C-27.6-6.6-25.6-8.6-22-8.6H0' +
  'C9-8.6 14.4-20 14.4-31C14.4-39 9-44 0-44Z';
const HEAD = 'M-28-54C-28-62-23-65.4-9.6-65.4C3.8-65.4 8.8-62 8.8-54C8.8-43.6 3-37.6-4.6-37.6H-14.6C-22.2-37.6-28-43.6-28-54Z';
/** Lamp, condenser, specimen and the working objective stand in one line, the way of the light. */
const LIGHT_PATH = -7.4;
/** The upper side of the stage, on which the slide lies. */
const STAGE = -22.4;

/** The ring around an objective tells its power by its color: 10 times is yellow, 40 times light blue. */
const RINGS = { ten: '#FFC420', forty: '#4FA3E8' };

/** An objective that points down from (0, 0). */
function objective(length: number, ring: string, { tin, tinShaded, steelShaded }: PartColors): string {
  const cone = round2(length * 0.62);
  const barrel = `${bar(-3.3, 0, 6.6, cone, 0, tin)}${bar(1.3, 0, 2, cone, 0, tinShaded)}`;
  return `${barrel}${bar(-3.3, length * 0.3, 6.6, 1.8, 0, ring)}${filled(`M-2.6 ${cone}H2.6L1.7 ${length}H-1.7Z`, steelShaded)}`;
}

/** A glass slide with a specimen in its middle. */
const slide = ({ colors }: DrawContext) =>
  unlit(bar(LIGHT_PATH - 11, STAGE - 1.5, 22, 1.5, 0.4, '#BFE3F7') + bar(LIGHT_PATH - 2.6, STAGE - 1.5, 5.2, 1.5, 0.4, colors.chart2));

/** The dark parts are pale metal on a dark banner. */
const darkPart = ({ colors, onDark }: DrawContext, { tin }: PartColors) => (onDark ? tin : colors.dark);

/** The head with its eyepiece, and the turret under it: one objective at work, one swung out of the way. */
function head(context: DrawContext): string {
  const parts = partColors(context);
  const tube = `${bar(-4.4, -8, 8.8, 10, 0, parts.steel)}${bar(1.6, -8, 2.8, 10, 0, parts.steelShaded)}`;
  const lens = `${bar(-6.8, -15, 13.6, 7.6, 2.2, darkPart(context, parts))}${bar(-5.4, -8.4, 10.8, 2.2, 1, parts.trim)}`;
  const eyepiece = `<g transform="translate(-13 -62) rotate(-34)">${tube}${lens}</g>`;
  const resting = `<g transform="translate(-4.6 -.8) rotate(42)">${objective(9.4, RINGS.ten, parts)}</g>`;
  const turret = `<g transform="translate(-2 -.6) rotate(21)">${bar(-8, -3.4, 16, 5.4, 2.6, parts.steelShaded)}</g>`;
  const optics = `<g transform="translate(${LIGHT_PATH} -35.6)">${resting}${objective(11.4, RINGS.forty, parts)}${turret}</g>`;
  const tilted = `<g transform="rotate(-4 -10.4 -52)">${face(context, { x: -10.4, y: -52.8, size: 12 })}</g>`;
  return `${unlit(optics + eyepiece)}${filled(HEAD, context.body)}${tilted}`;
}

function standingMicroscope(context: DrawContext): string {
  const parts = partColors(context);
  const ink = darkPart(context, parts);
  const x = LIGHT_PATH;
  const lamp = `${bar(x - 6, -11.6, 12, 4, 1.6, parts.steelShaded)}${bar(x - 3.6, -12.8, 7.2, 2, 1, '#FFF1B8')}`;
  const condenser = filled(`M${x - 5}-18.8H${x + 5}L${x + 3}-14.6H${x - 3}Z`, parts.steelShaded);
  const stage = bar(-23, STAGE, 38.6, 3.8, 1.6, ink);
  const knob = `${dot(20.6, -13.4, 5.2, ink)}${dot(20.6, -13.4, 2.5, parts.trim)}`;
  return `${filled(STAND, context.body)}${unlit(lamp + condenser + stage + knob)}${slide(context)}${head(context)}`;
}

/** Large, it takes the line for its stage: the slide lies on it, and the arm goes down behind it. */
function largeMicroscope(context: DrawContext): string {
  const SIZE = 1.54;
  const line = onTheLine(context);
  const place = `translate(0 ${round2(line - STAGE * SIZE)}) scale(${SIZE})`;
  return `<g style="clip-path:path('M-90-99H90V${line}H-90Z') view-box"><g transform="${place}">${filled(STAND, context.body)}${slide(context)}${head(context)}</g></g>`;
}

const microscope: Subject = {
  name: 'Microscope',
  coat: { onLight: 'bright', onDark: 'bright', closeup: 'bright' },
  standing: {
    outline: [[-26.2, -78, -10.4, -66], [-26.5, -66, 11.9, -60], [-28, -60, 26.7, -41], [-23.1, -41, 27.7, -9], [-27.6, -9, 28.5, 0]],
    draw: standingMicroscope,
  },
  closeup: {
    outline: [[-40.3, -86, -16, -68], [-37.9, -68, 9.3, -62], [-43.1, -62, 29.4, -51], [-43.2, -51, 41.8, -26], [-30.5, -26, 42.6, 0]],
    draw: largeMicroscope,
  },
};

// ── Normal distribution ──

interface Bell {
  height: number;
  /** One standard deviation. */
  sd: number;
  lineWidth: number;
}

/** The curve between two places, both in standard deviations from the mean. Its pieces keep the slope of the real curve. */
function curve({ height, sd }: Bell, from: number, to: number): string {
  const count = Math.ceil((to - from) / 0.8);
  const step = (to - from) / count;
  const point = (z: number, ahead: number) => {
    const y = -height * Math.exp(-(z ** 2) / 2);
    return `${round2((z + ahead) * sd)} ${round2(y - z * y * ahead)}`;
  };
  const pieces = Array.from({ length: count }, (_, i) => {
    const [start, end] = [from + i * step, from + (i + 1) * step];
    return `C${point(start, step / 3)} ${point(end, -step / 3)} ${point(end, 0)}`;
  });
  return `M${point(from, 0)}${pieces.join('')}`;
}

const areaUnder = (bell: Bell, from: number, to: number, ground = 0) => `${curve(bell, from, to)}V${ground}H${round2(from * bell.sd)}Z`;

/** Nineteen of twenty cases lie within this many standard deviations of the mean; the tails beyond it are red. */
const COMMON = 1.96;

/** A shade for each area that statistics talks about, and the curve on top. Each area hides the ends of those drawn before it. */
function normalCurve(bell: Bell, context: DrawContext): string {
  const { body, colors, onDark } = context;
  const { sd, height, lineWidth } = bell;
  const both = (from: number, to: number) => areaUnder(bell, -to, -from) + areaUnder(bell, from, to);
  const end = Math.sqrt(2 * Math.log(height / (lineWidth / 2))); // where the line's lower edge touches the ground
  const tails = filled(both(1.8, end), partColors(context).trim);
  const middle = filled(areaUnder(bell, -1.4, 1.4, -1), body);
  const ground = bar(-1.4 * sd, -4, 2.8 * sd, 4, 0, body); // hides the middle's shaded lower edge, which its neighbors do not have
  const sides = filled(both(1, COMMON), luminance(body) > 0.8 ? mix(body, colors.dark, 0.12) : mix(body, WHITE, 0.26));
  const line = stroked(curve(bell, -end, end), onDark ? mix(body, WHITE, 0.7) : colors.dark, lineWidth);
  return `${unlit(tails)}${middle}${unlit(ground + sides + line)}`;
}

/** A single case far from all others. */
function outlier(x: number, radius: number, context: DrawContext): string {
  const { trim, pupil } = partColors(context);
  return dot(x, -radius, radius, trim) + eyes(x - radius * 0.08, -radius * 1.12, radius * 0.72, radius * 0.96, { pupil });
}

const standingBell = (context: DrawContext) =>
  `${normalCurve({ height: 60, sd: 15.8, lineWidth: 3 }, context)}${face(context, { x: 0, y: -30.4, size: 11.6 })}${outlier(-51, 6, context)}`;

const LARGE: Bell = { height: 72, sd: 18.8, lineWidth: 3.8 };

const largeBell = (context: DrawContext) =>
  `<g transform="translate(0 ${onTheLine(context)})">${normalCurve(LARGE, context)}${face(context, { x: 0, y: -37, size: 14 })}${outlier(-60.6, 6.8, context)}</g>`;

/** Large, it has the line for its axis, with a mark at every standard deviation. */
const axisMarks = ({ colors }: DrawContext) =>
  unlit(stroked([-2, -1, 0, 1, 2].map((z) => `M${z * LARGE.sd} 0V5`).join(''), colors.dark, 1.9, 'butt'));

const VIOLET = '#6B4FC8';

const normalDistribution: Subject = {
  name: 'Normal distribution',
  coat: { onLight: VIOLET, onDark: '#A992F2', closeup: VIOLET },
  standing: {
    outline: [[-11.7, -62, 11.7, -49], [-17.6, -49, 17.6, -36], [-23.6, -36, 23.6, -23], [-30.3, -23, 30.3, -12], [-57, -12, 44.5, 0]],
    draw: standingBell,
  },
  closeup: {
    outline: [[-13.9, -75, 13.9, -60], [-21.5, -60, 21.5, -43], [-28.4, -43, 28.4, -28], [-36.4, -28, 36.4, -15], [-67.4, -15, 52.6, 0]],
    draw: largeBell,
    drawFront: axisMarks,
  },
};

export const anySubjects: readonly Subject[] = [microscope, normalDistribution];
