/** Two more subjects for physics and engineering: Newton's cradle, whose first ball swings out toward the title, and two gear wheels that mesh. */
import { WHITE, alike, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';

const gaze = ({ colors }: DrawContext) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

// ── Newton's cradle ──

const BALL = 7.2;
/** How high the rail is, and how long the strings are, down to the middle of a ball. */
const RAIL = -48.6;
const STRING = 33.6;
/** Degrees that the first ball swings out: just far enough to clear the frame. */
const SWING = 38;

/** Five equal balls that touch each other at rest. Each hangs from the rail right above its own place, 0 to 4. */
function hanging(place: number, degrees: number, metal: string, inner: string): string {
  const top = round2(STRING - BALL);
  const hook = `<rect data-flat="1" x="-1.6" y="${round2(top - 1.3)}" width="3.2" height="2.6" fill="${metal}"/>`;
  return `<g transform="translate(${round2((place - 2) * 2 * BALL)} ${RAIL}) rotate(${degrees})">${stroked(`M0 0V${top}`, metal, 1.2)}${hook}${inner}</g>`;
}

const ball = (color: string) => `<circle cy="${STRING}" r="${BALL}" fill="${color}"/>`;

function cradle(context: DrawContext): string {
  const { body, line, onDark, banner, colors } = context;
  const metal = onDark ? mix(colors.main, colors.dark, 0.1) : colors.dark;
  const steel = onDark ? mix(colors.main, WHITE, 0.55) : mix(colors.main, colors.dark, 0.62);
  const resting = `${ball(steel)}<circle data-flat="1" cx="-2.6" cy="${STRING - 2.8}" r="1.4" fill="${WHITE}"/>`;
  // Two arcs trail behind the ball, along its way around the rail.
  const trail = stroked('M8.3 42.8A43.6 43.6 0 0 1-2.3 43.5M7.4 46.4A47 47 0 0 1 1.6 47', banner && !onDark ? WHITE : colors.main, 1.5);
  // The ball leans with its string, its face only a little.
  const face = `<g transform="translate(0 ${STRING}) rotate(${12 - SWING})">${eyes(-0.4, -0.5, 5.6, 7.2, gaze(context))}${smile(-0.4, 3.5, 3.8, line)}</g>`;
  return `<g transform="translate(7.2 0)">${[1, 2, 3, 4].map((place) => hanging(place, 0, metal, resting)).join('')}${hanging(0, SWING, metal, trail + ball(body) + face)}
  <g data-flat="1">${stroked(`M-38.8-3V-44.6Q-38.8 ${RAIL}-34.8 ${RAIL}H34.8Q38.8 ${RAIL} 38.8-44.6V-3`, metal, 3.6)}</g>
  <rect x="-42.6" y="-6.2" width="85.2" height="6.2" rx="1.8" fill="${body}"/></g>`;
}

const largeCradle = (context: DrawContext) => `<g transform="scale(1.2)">${cradle(context)}</g>`;

// ── Two gear wheels ──

type Point = readonly [x: number, y: number];

/** A polygon with round corners: each one is cut `r` before and after its point. */
function rounded(points: readonly Point[], r: number): string {
  const toward = ([ax, ay]: Point, [bx, by]: Point): string => {
    const share = Math.min(0.5, r / Math.hypot(bx - ax, by - ay));
    return `${round2(ax + (bx - ax) * share)} ${round2(ay + (by - ay) * share)}`;
  };
  const corner = (point: Point, i: number) => {
    const [before, after] = [points[(i + points.length - 1) % points.length]!, points[(i + 1) % points.length]!];
    return `${toward(point, before)}Q${round2(point[0])} ${round2(point[1])} ${toward(point, after)}`;
  };
  return `M${points.map(corner).join('L')}Z`;
}

/** How many teeth the wheels have. All teeth are of one size, or the wheels would jam: so the radius follows from the number. */
const LARGE = 14;
const SMALL = 8;
const RADIUS_PER_TOOTH = 26 / LARGE;
/** Two wheels touch at their radius; a tooth reaches this far out from there, and the gap beside it this far in. */
const TIP = 3;
const ROOT = 3.5;

/** `turned`, in radians, is where the middle of the first tooth points. */
function wheel(teeth: number, turned: number): string {
  const step = (2 * Math.PI) / teeth;
  const radius = teeth * RADIUS_PER_TOOTH;
  const at = (angle: number, r: number): Point => [r * Math.cos(angle), r * Math.sin(angle)];
  const tooth = (i: number) => {
    const middle = turned + i * step;
    return [
      at(middle - 0.33 * step, radius - ROOT), at(middle - 0.17 * step, radius + TIP),
      at(middle + 0.17 * step, radius + TIP), at(middle + 0.33 * step, radius - ROOT),
    ];
  };
  return rounded(Array.from({ length: teeth }, (_, i) => tooth(i)).flat(), 1.4);
}

const YELLOW = '#ffc93d';
const STRAIGHT_DOWN = Math.PI / 2;

/** The large wheel around (0, 0), one tooth straight down; the small one turns to its left, in the direction `side` (radians). */
function gears(context: DrawContext, side: number): string {
  const { body, line, colors } = context;
  const distance = (LARGE + SMALL) * RADIUS_PER_TOOTH;
  // One tooth of the large wheel is `ahead` of the line between both middles; a gap of the small wheel has to meet it there.
  const ahead = (STRAIGHT_DOWN - side) % ((2 * Math.PI) / LARGE);
  const turned = side + Math.PI - (ahead * LARGE) / SMALL + Math.PI / SMALL;
  const accent = alike(body, YELLOW) ? colors.bright : YELLOW;
  return `<g transform="translate(${round2(distance * Math.cos(side))} ${round2(distance * Math.sin(side))})"><path data-lit=".75" d="${wheel(SMALL, turned)}" fill="${accent}"/>
  <g data-flat="1"><circle r="6.4" fill="${mix(accent, WHITE, 0.4)}"/><circle r="3.4" fill="${colors.dark}"/></g></g>
  <path data-lit=".75" d="${wheel(LARGE, STRAIGHT_DOWN)}" fill="${body}"/><circle data-flat="1" r="18.6" fill="${mix(body, WHITE, 0.18)}"/>
  ${eyes(-0.4, -1.4, 12.8, 16.8, gaze(context))}${smile(-0.2, 8.4, 7.8, line)}`;
}

/** Both wheels stand on the ledge, each on its teeth. */
function standingGears(context: DrawContext): string {
  const side = Math.PI - Math.asin((LARGE - SMALL) / (LARGE + SMALL));
  return `<g transform="translate(13 ${round2(-LARGE * RADIUS_PER_TOOTH - TIP)})">${gears(context, side)}</g>`;
}

/** The same wheels, larger, turn behind the line. */
const largeGears = (context: DrawContext) => `<g transform="translate(18.6 -28) scale(1.4)">${gears(context, (155 / 180) * Math.PI)}</g>`;

export const physicsSubjects: readonly Subject[] = [
  {
    name: 'Newton’s cradle',
    coat: { onLight: '#ff8a1f', onDark: '#ff9a3d', closeup: '#ff8a1f' },
    standing: { outline: [[-33.5, -50.5, 48, -6.2], [-51, -30.6, -33.5, -6.2], [-35.5, -6.2, 50, 0]], draw: cradle },
    closeup: { outline: [[-40.2, -60.6, 57.6, -7.4], [-61.2, -36.8, -40.2, -7.4], [-42.6, -7.4, 60, 0]], draw: largeCradle },
  },
  {
    name: 'Gears',
    coat: { onLight: '#12a594', onDark: '#1fbfa9', closeup: '#12a594' },
    standing: { outline: [[-1.5, -58, 27.5, -50], [-10.6, -50, 36.6, -38], [-15, -38, 41.6, 0], [-28.8, -35.8, -15, -32], [-44.1, -32, -15, 0]], draw: standingGears },
    closeup: { outline: [[-1.6, -68.6, 38.6, -56], [-14.6, -56, 51.7, -40], [-21.4, -40, 58.6, 0], [-46, -27.6, -21.4, 0], [-57.2, -16, -46, 0]], draw: largeGears },
  },
];
