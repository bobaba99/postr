/** Two more subjects for chemistry: three test tubes in a wooden rack, and crystals that grow in a glass dish. */
import { WHITE, alike, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { glassColors } from '../chemistry';

const gaze = ({ colors }: DrawContext) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

// ── Three test tubes in a rack ──

const WOOD = '#d3a068';
const DARK_WOOD = '#a4764b';
const CORK = '#c08a5a';
const AMBER = '#ffb93b';
const TEAL = '#18b394';

/** How thick the glass is. */
const WALL = 1.8;

interface Tube {
  x: number;
  /** Half its width, the glass included. */
  half: number;
  /** The heights of its lip, its liquid and its round bottom. */
  lip: number;
  level: number;
  bottom: number;
}

/** A tube's outline from `top` down to a half round bottom. `sag` lowers the middle of its upper edge. */
function tubePath(x: number, half: number, top: number, bottom: number, sag = 0): string {
  const [left, right, side] = [round2(x - half), round2(x + half), round2(bottom - half)];
  const upperEdge = sag ? `Q${x} ${round2(top + 2 * sag)} ${right} ${top}` : `H${right}`;
  return `M${left} ${top}${upperEdge}V${side}A${round2(half)} ${round2(half)} 0 0 1 ${left} ${side}Z`;
}

function testTube(context: DrawContext, { x, half, lip, level, bottom }: Tube, liquid: string, cork = ''): string {
  const { glass, air } = glassColors(context);
  const inner = half - WALL;
  // Water climbs up the glass a little, so the surface of the liquid sags in the middle.
  const surface = 0.13 * inner;
  return `${filled(tubePath(x, half, lip, bottom), glass)}<path data-flat="1" d="${tubePath(x, inner, lip, bottom - WALL)}" fill="${air}"/>
  ${filled(tubePath(x, inner, level, bottom - WALL, surface), liquid)}${cork}
  <rect x="${round2(x - half - 2)}" y="${round2(lip - 1.8)}" width="${2 * half + 4}" height="4" rx="2" fill="${glass}"/>`;
}

function rack(context: DrawContext): string {
  const { body, line, colors } = context;
  // The liquids beside the middle one stay easy to tell from it, whatever color the person gives it.
  const [left = AMBER, right = TEAL] = [AMBER, colors.bright, TEAL].filter((color) => !alike(color, body));
  const board = (top: number) => `<rect x="-37" y="${top}" width="74" height="6.6" rx="1.6" fill="${WOOD}"/>`;
  const cork = filled('M16.2-50.6Q16-52 17.3-52H26.7Q28-52 27.8-50.6L26.6-42.2H17.4Z', CORK);
  return `${filled('M-34.6-32H-30V-3H-34.6ZM30-32H34.6V-3H30Z', DARK_WOOD)}
  ${testTube(context, { x: -22, half: 6.4, lip: -46, level: -38, bottom: -6.2 }, left)}
  ${testTube(context, { x: 22, half: 6.4, lip: -46, level: -40, bottom: -6.2 }, right, cork)}
  ${testTube(context, { x: 0, half: 10.6, lip: -70, level: -62.6, bottom: -6 }, body)}
  <g data-flat="1" fill="${glassColors(context).bubbles}"><circle cx="3.6" cy="-21.4" r="1.9"/><circle cx="-2" cy="-15.4" r="1.4"/><circle cx="4.4" cy="-13.6" r="1"/></g>
  ${board(-33)}${board(-6.6)}${eyes(0, -49.4, 7.6, 9.6, gaze(context))}${smile(0, -42.4, 5.8, line)}`;
}

/** The same rack, larger and a little lower: the line under the title takes the place of its lower board. */
const largeRack = (context: DrawContext) => `<g transform="translate(0 9.2) scale(1.38)">${rack(context)}</g>`;

// ── Crystals in a dish ──

interface Crystal {
  x: number;
  y: number;
  /** Degrees, to the right. */
  leaning: number;
  radius: number;
  height: number;
}

/** From the brightest facet to the darkest. */
type Tones = readonly [pale: string, lit: string, plain: string, shaded: string];

function crystalTones({ body, colors }: DrawContext): Tones {
  const [light, shade] = shadingFor(colors)(body);
  const lit = light ?? mix(body, WHITE, 0.25);
  return [mix(lit, WHITE, 0.45), lit, body, shade ?? mix(body, colors.dark, 0.2)];
}

/** A six-sided column with a six-sided point, turned 8 degrees on its axis and seen from a little above. */
function crystal({ x, y, leaning, radius, height }: Crystal, [pale, lit, plain, shaded]: Tones): string {
  const point = 1.1 * radius; // as steep as the point of a quartz
  /** Where a side ends and the point begins; 0 degrees is straight ahead. */
  const corner = (degrees: number): readonly [x: number, y: number] => {
    const angle = (degrees * Math.PI) / 180;
    return [round2(radius * Math.sin(angle)), round2(point - height + 0.24 * radius * Math.cos(angle))];
  };
  const [a, b, c, d] = [corner(-82), corner(-22), corner(38), corner(98)];
  const tip = `0 ${-height}`;
  // The whole crystal comes first in one color, so that no gap shows between its facets.
  return `<g data-flat="1" transform="translate(${x} ${y}) rotate(${leaning})">${filled(`M${a[0]} 0L${a.join(' ')}L${tip}L${d.join(' ')}V0Z`, plain)}
  ${filled(`M${a[0]} 0L${a.join(' ')}L${b.join(' ')}V0Z`, lit)}${filled(`M${c[0]} 0L${c.join(' ')}L${d.join(' ')}V0Z`, shaded)}
  ${filled(`M${a.join(' ')}L${tip}L${b.join(' ')}Z`, pale)}${filled(`M${b.join(' ')}L${tip}L${c.join(' ')}Z`, lit)}</g>`;
}

function crystals(context: DrawContext): string {
  const { body, line } = context;
  const { glass, air } = glassColors(context);
  const tones = crystalTones(context);
  const [pale, lit] = tones;
  const young: Tones = [mix(pale, WHITE, 0.6), mix(pale, WHITE, 0.25), pale, lit];
  // They grow in a solution of their own color.
  const solution = mix(body, WHITE, 0.55);
  return `${filled('M-34-17.4V-4Q-34 0-30 0H30Q34 0 34-4V-17.4Z', glass)}<path data-flat="1" d="M-32-16V-4.4Q-32-2-29.6-2H29.6Q32-2 32-4.4V-16Z" fill="${air}"/>
  ${crystal({ x: -15, y: -8, leaning: -27, radius: 8.6, height: 38 }, tones)}${crystal({ x: 16.4, y: -8, leaning: 25, radius: 9.4, height: 46 }, tones)}
  ${crystal({ x: 0, y: -4, leaning: -4, radius: 17, height: 67 }, tones)}${crystal({ x: 13.6, y: -6, leaning: 9, radius: 5.4, height: 25 }, young)}
  ${filled('M-32-10.6V-4.4Q-32-2-29.6-2H29.6Q32-2 32-4.4V-10.6Z', solution)}<path data-flat="1" d="M-25.4-9.7L-22.1-3.2H24.6L27.5-9.7Z" fill="${mix(solution, body, 0.28)}"/>
  ${stroked('M-35-16.4H35', glass, 2.6)}<g transform="rotate(-4 0 -3)">${eyes(0.8, -36, 10.8, 14, gaze(context))}${smile(1.2, -27.4, 6.8, line)}</g>`;
}

const largeCrystals = (context: DrawContext) => `<g transform="scale(1.28)">${crystals(context)}</g>`;

export const chemistrySubjects: readonly Subject[] = [
  {
    name: 'Test tubes',
    coat: { onLight: TEAL, onDark: '#22c7a5', closeup: TEAL },
    standing: { outline: [[-12.7, -72, 12.7, -48], [12.7, -52, 28, -48], [-30.5, -48, 30.5, -33], [-37, -33, 37, 0]], draw: rack },
    closeup: { outline: [[-17.5, -90, 17.5, -57], [17.5, -62.6, 38.6, -57], [-42, -57, 42, -36.4], [-51.1, -36.4, 51.1, 0]], draw: largeRack },
  },
  {
    name: 'Crystals',
    coat: { onLight: '#a63fc4', onDark: '#c76ae0', closeup: '#a63fc4' },
    standing: { outline: [[-13, -71, 7, -60], [-20.2, -60, 14, -50], [-20.2, -50, 39, -42.5], [-35.6, -42.5, 40.1, -18], [-36.4, -18, 36.4, 0]], draw: crystals },
    closeup: { outline: [[-16.6, -91, 9, -76.8], [-25.8, -76.8, 18, -64], [-25.8, -64, 50, -54.4], [-45.6, -54.4, 51.4, -23], [-46.6, -23, 46.6, 0]], draw: largeCrystals },
  },
];
