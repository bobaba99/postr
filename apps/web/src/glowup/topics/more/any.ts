/**
 * More for any topic, as two little stories: a light bulb that gets its idea late at
 * the desk, and a clipboard on a field trip with a pencil as its walking stick.
 */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, Scenery, SceneryObject, Subject } from '../../drawing/types';
import type { LookColors } from '@postr/shared';
import { bar, dot, onCircle, partColors, pencil, unlit } from '../any';
import { anySubjects } from './anySubjects';

// ── What both subjects share ──

const gazeOf = ({ colors }: DrawContext) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

/** Two cheeks with their middles `gap` apart, as the magnifying glass has them. */
function cheeks(x: number, y: number, width: number, gap: number, color: string): string {
  const cheek = (middle: number) =>
    `<ellipse cx="${round2(middle)}" cy="${y}" rx="${round2(width / 2)}" ry="${round2(width * 0.3)}" fill="${color}"/>`;
  return unlit(cheek(x - gap / 2) + cheek(x + gap / 2));
}

// ── Light bulb ──

/** A lit bulb is yellow in any palette. This yellow is deeper than the topic's banner, so it shows on it. */
const LAMPLIGHT = '#FFC420';
/** Its cheeks stay rosy in any palette, while its shoes change color with it. */
const blushOn = (body: string) => mix('#E4483A', body, 0.25);

/** The glass stands on (0, 0). The light inside reaches a little further down, behind the base. */
const GLASS = 'M-8.6 0C-8.8-8.8-22.6-14.4-22.6-26.8C-22.6-39.3-12.5-49.4 0-49.4S22.6-39.3 22.6-26.8C22.6-14.4 8.8-8.8 8.6 0Z';
const LIGHT = 'M-6 5V0C-6.2-10.2-20-16-20-26.8C-20-37.8-11-46.8 0-46.8S20-37.8 20-26.8C20-16 6.2-10.2 6 0V5Z';
/** The round part of the glass: how far its middle lies above the base, and its radius. */
const ROUND = { up: 26.8, radius: 22.6 };

/** Which side of the base lies in the shade while the bulb stands upright: 1 = right, -1 = left. */
type Side = 1 | -1;

/**
 * A right-handed thread climbs to the right on the side we see. A bulb at the poster's left end is
 * mirrored as a whole, so there the ridges are drawn the other way round first.
 */
function screwBase({ colors, mirrored }: DrawContext, shadeSide: Side): string {
  const steel = (share: number) => mix(WHITE, colors.dark, share);
  const ridge = (y: number, half: number) => {
    const shaded = `M${round2(half * 0.4)} ${round2(y - 1.4)}H${round2(half - 1.4)}a1.4 1.4 0 0 1 0 2.8H${round2(half * 0.4)}Z`;
    const light = bar(-half, round2(y - 1.4), 2 * half, 2.8, 1.4, steel(0.18));
    return `<g transform="rotate(${mirrored ? 6 : -6} 0 ${y})">${light}<path transform="scale(${shadeSide} 1)" d="${shaded}" fill="${steel(0.4)}"/></g>`;
  };
  const collar = bar(-9.5, -2, 19, 4, 1.6, steel(0.62));
  const core = bar(-8.4, 0, 16.8, 11.4, 2.4, steel(0.62));
  return unlit(`${collar}${core}${ridge(2.6, 10.2)}${ridge(6.3, 10.2)}${ridge(10, 9.6)}`);
}

/** The glass is dark around the light on a pale banner, and pale on a dark one. */
function lightBulb(context: DrawContext, shadeSide: Side): string {
  const { body, colors, onDark } = context;
  const glass = unlit(filled(GLASS, onDark ? mix(body, WHITE, 0.66) : colors.dark));
  return `${glass}${filled(LIGHT, body)}${screwBase(context, shadeSide)}`;
}

/** What shines on the near side of round glass around (0, 0). */
function reflection(radius: number): string {
  const arc = stroked(`M${onCircle(radius, 146)}A${radius} ${radius} 0 0 1 ${onCircle(radius, 118)}`, WHITE, radius * 0.16);
  return unlit(`${arc}<circle transform="translate(${onCircle(radius, 102)})" r="${round2(radius * 0.08)}" fill="${WHITE}"/>`);
}

/** Rays around (0, 0), one at each angle: 0 is right, 90 is up. */
const rays = (from: number, to: number, angles: readonly number[], color: string, width: number): string =>
  unlit(stroked(angles.map((angle) => `M${onCircle(from, angle)}L${onCircle(to, angle)}`).join(''), color, width));

/** A shoe that points left; its ankle is above (0, 0). */
const SHOE = 'M3.2-6.8H-2.6C-3.2-5-5-4.7-7-4.1C-9.2-3.5-10.2-2.6-10.2-1.3Q-10.2 0-8.9 0H1.9Q3.2 0 3.2-1.3Z';

const TILT = -6; // the bulb leans toward the title

function standingBulb(context: DrawContext): string {
  const { body, colors, line, onDark } = context;
  const { trim, steelShaded } = partColors(context);
  const legs = unlit(stroked('M-4.8-12V-4M4.8-12V-4', onDark ? steelShaded : colors.dark, 3.8, 'butt'));
  const shoes = `<g fill="${trim}"><path transform="translate(-5 0)" d="${SHOE}"/><path transform="translate(5 0) scale(-1 1)" d="${SHOE}"/></g>`;
  const shine = rays(25.8, 29, [90, 52, 128, 14, 166], onDark ? body : colors.dark, 3);
  const face =
    cheeks(0.4, 9.6, 5, 23.6, blushOn(body)) + eyes(0, 2.4, 12.8, 17.8, gazeOf(context)) + smile(1, 12.4, 7.8, line);
  return `<g transform="translate(2.6 0)">${legs}${shoes}<g transform="translate(0 -19.4) rotate(${TILT})">${lightBulb(context, 1)}</g>
  <g transform="translate(-2.8 -46.1)"><g transform="rotate(${TILT})">${shine}</g>${reflection(16.4)}${face}</g></g>`;
}

/** Large, it lies on the line: on its round glass and on the rim of its base. */
function lyingBulb(context: DrawContext): string {
  const { body, colors, line } = context;
  const SIZE = 1.36;
  const middle = `translate(-10 ${round2(-ROUND.radius * SIZE - 0.6)})`;
  const face =
    cheeks(3, 12.4, 7.2, 36, blushOn(body)) + eyes(1.6, 2.4, 17.4, 24, gazeOf(context)) + smile(3, 16, 11, line);
  return `<g transform="${middle}">${rays(36, 41.4, [176, 142, 108, 74, 40], colors.dark, 4.2)}
  <g transform="rotate(-69) scale(${SIZE}) translate(0 ${ROUND.up})">${lightBulb(context, -1)}</g>${reflection(22)}${face}</g>`;
}

const bulb: Subject = {
  name: 'Light bulb',
  coat: { onLight: LAMPLIGHT, onDark: LAMPLIGHT, closeup: LAMPLIGHT },
  standing: {
    outline: [[-4.8, -77, 16.7, -69], [-21.9, -69, 18.8, -58], [-30.5, -58, 28.6, -48], [-22.8, -48, 22.3, -28], [-12.6, -28, 17.8, 0]],
    draw: standingBulb,
  },
  closeup: {
    outline: [[-24.9, -74, 3.6, -61], [-44.7, -61, 23.9, -37], [-53.4, -37, 25.1, -31], [-40.7, -31, 43.8, -11], [-32.9, -11, 38.2, 0]],
    draw: lyingBulb,
  },
};

// ── Clipboard ──

const PAGE = '#FFF4DC'; // cream, so that the whites of the eyes show on it
const MINT = '#5FC7A1';

/** Two things done, with a few words to each. */
function checklist({ colors }: DrawContext): string {
  const check = (y: number) => stroked(`M-13.6 ${y}l2.1 2.2 3.7-4.8`, colors.chart, 2.2);
  return `${check(-17)}${check(-9.6)}${stroked('M-3.6-17.2H12.4M-3.6-9.8H6.4', mix(PAGE, colors.dark, 0.26), 2.2)}`;
}

/**
 * The board stands on (0, 0) and holds a page with one corner turned up. At the poster's left end
 * all is mirrored, so there the page is mirrored once more and its check marks read as they should.
 */
function clipboard(context: DrawContext, list: string): string {
  const { body, colors, mirrored } = context;
  const { steel, steelShaded } = partColors(context);
  const page = filled('M-17.4-53.4H17.4V-11.6L10.6-4.8H-17.4Z', PAGE);
  const corner = filled('M10.6-4.8V-10Q10.6-11.6 12.2-11.6H17.4Z', mix(PAGE, colors.dark, 0.2));
  const loop = filled('M-5.6-57V-59.4C-5.6-63-3.2-65 0-65S5.6-63 5.6-59.4V-57Z', steel) + dot(0, -60.4, 1.7, steelShaded);
  return `${bar(-23, -58, 46, 58, 5, body)}<g data-flat="1"${mirrored ? ' transform="scale(-1 1)"' : ''}>${page}${corner}${list}</g>
  ${loop}${bar(-10.6, -58.4, 21.2, 8, 2.2, steel)}`;
}

/** A hand from above, its three fingers pointing down. */
const HAND = 'M-9-1C-9-6.6-5.4-9.4 0-9.4S9-6.6 9-1V3A3 3 0 0 1 3 3A3 3 0 0 1-3 3A3 3 0 0 1-9 3Z';

const hand = (place: string, color: string, gap: string, gapWidth: number) =>
  `<g transform="${place}">${filled(HAND, color)}${unlit(stroked('M-3 3.2V-1.4M3 3.2V-1.4', gap, gapWidth))}</g>`;

/** A hiking boot that points left. */
const BOOT = 'M3.4-9.4H-2.8Q-3.6-9.4-3.6-8.6V-6.4C-5-5.3-6.8-5.2-8.4-4.6C-10.2-4-11-3-11-1.6V-1H4.2V-8.6Q4.2-9.4 3.4-9.4Z';

/** On its way to the title: the front foot lands on its heel, the other one leaves the ground from its toes. */
function walkingClipboard(context: DrawContext): string {
  const { body, colors, onDark } = context;
  const parts = partColors(context);
  const sleeve = mix(body, colors.dark, 0.24);
  const sole = unlit(bar(-11.4, -2, 16, 2, 1, mix(parts.trim, colors.dark, 0.6)));
  const boot = (x: number, turned: number, standsOn: number) =>
    `<g transform="translate(${x} 0) rotate(${turned} ${standsOn} 0)">${filled(BOOT, parts.trim)}${sole}</g>`;
  const legs = unlit(stroked('M-6-18L-11.4-6M8-18L15-8', onDark ? parts.steelShaded : colors.dark, 3.8, 'butt'));
  const arm = unlit(stroked('M-18-34C-23-27.4-27-26.4-31-28.4', sleeve, 3.8));
  const stick = `<g transform="translate(-36.6 0) rotate(7)">${pencil(6.2, 47, parts)}</g>`;
  const face =
    cheeks(-0.6, -40.4, 5, 27, parts.cheek) + eyes(-1.6, -47.6, 12.4, 16.6, gazeOf(context)) + smile(-0.8, -37.6, 7.6, colors.dark);
  return `${arm}${legs}${boot(15.4, -11, -11)}${boot(-11.4, 9, 4)}<g transform="translate(1 -12.6) rotate(-4)">${clipboard(context, checklist(context))}</g>
  ${face}${stick}${unlit(hand('translate(-32.4 -29) rotate(97) scale(.54)', body, sleeve, 1.8))}`;
}

/** Large, it rises behind the line. The line would cut the list, so the page stays blank. */
function risingClipboard(context: DrawContext): string {
  const { body, colors } = context;
  const arm = unlit(stroked('M-28-22C-32-10-37-8-43-13', mix(body, colors.dark, 0.24), 5.8));
  const face =
    cheeks(-0.8, -12.4, 7.4, 40, partColors(context).cheek) + eyes(-2, -23, 17.8, 24.4, gazeOf(context)) + smile(-1, -8.6, 11.4, colors.dark);
  return `${arm}<g transform="translate(0 30) rotate(-4 0 -60) scale(1.5)">${clipboard(context, '')}</g>${face}`;
}

/** Its pencil has just drawn the line, and the fingers of the other hand rest on it. A white rim keeps them apart from the line. */
function drawingHands(context: DrawContext): string {
  const { body, colors } = context;
  const drawing = `<g transform="translate(-60 -.6) rotate(33)">${pencil(8.6, 54, partColors(context))}</g>`;
  const gap = mix(body, colors.dark, 0.36);
  const fingers = 'M18.4-2.4V2.6M24.4-3.4V3.4M30.4-2.6V2.4';
  const resting = stroked(fingers, WHITE, 8.2) + stroked('M21.4-2V2M27.4-2V2', gap, 2.4) + stroked(fingers, body, 5.2);
  return `${drawing}${hand('translate(-48 -18) rotate(123) scale(.84)', body, gap, 1.2)}${unlit(resting)}`;
}

const hiker: Subject = {
  name: 'Clipboard',
  coat: { onLight: 'chart2', onDark: MINT, closeup: 'chart2' },
  standing: {
    outline: [[-8.7, -78, 2.5, -72], [-25.7, -72, 21.7, -47], [-36, -47, 22.8, -31], [-38, -31, 23.6, -14], [-38.7, -14, 19.6, 0]],
    draw: walkingClipboard,
  },
  closeup: {
    outline: [[-10.4, -68, 6.4, -59], [-35.8, -59, 33.5, -46], [-44.1, -46, 34.4, -33], [-52.5, -33, 35.3, -20], [-60.2, -20, 36.7, 0]],
    draw: risingClipboard,
    drawFront: drawingHands,
  },
};

// ── Heading icons ──

/** A light bulb over two turns of its base. */
const bulbIcon = (color: string) =>
  filled('M-2.3 2.2C-2.4 .8-4.6 .1-4.6-2.2C-4.6-4.7-2.5-6.7 0-6.7S4.6-4.7 4.6-2.2C4.6 .1 2.4 .8 2.3 2.2Z', color) +
  stroked('M-1.6 4.1H1.6M-1 6H1', color, 1.35);

/** A clipboard with a check mark. */
const clipboardIcon = (color: string, hole: string) =>
  filled('M-3.6-5H-2.4C-2.2-6.2-1.2-7 0-7S2.2-6.2 2.4-5H3.6Q5.2-5 5.2-3.4V5Q5.2 6.6 3.6 6.6H-3.6Q-5.2 6.6-5.2 5V-3.4Q-5.2-5-3.6-5Z', color) +
  stroked('M-2.6 1.2L-.7 3.2L2.8-1.4', hole, 1.5);

// ── Bottom borders ──

/** The objects at the end of both borders are drawn this tall. */
const OBJECT_HEIGHT = 18;

/** A lit bulb with its rays, standing on (0, 0). */
function smallBulb(colors: LookColors): string {
  const glass = `<path transform="translate(0 -4) scale(.21)" d="${GLASS}" fill="${colors.dark}"/>`;
  const base = stroked('M-1.9-3H1.9M-1.4-1H1.4', mix(WHITE, colors.dark, 0.45), 1.6);
  const shine = `<g transform="translate(0 -9.8)">${rays(6.1, 7.4, [90, 45, 135, 0, 180], colors.dark, 1)}</g>`;
  return `${unlit(glass)}<path transform="translate(0 -4.2) scale(.196)" d="${LIGHT}" fill="${LAMPLIGHT}"/>${unlit(base)}${shine}`;
}

/** Dots that grow along the way, as an idea does. Where there is room it lights up in the end. */
function growingIdea({ colors, zone }: BorderContext): string {
  const size = Math.min(1, zone.tall / OBJECT_HEIGHT);
  const length = (zone.tall ? zone.right - 19.5 * size : zone.right) - zone.left;
  const [smallest, largest] = [0.75, Math.min(6, zone.thin) * 0.38];
  const last = Math.max(7, Math.round(length / 11) - 1);
  const growth = (largest - smallest) / last;
  const gap = (length - (last + 1) * (smallest + largest)) / last; // the same between all dots, whatever their size
  const dots = Array.from({ length: last + 1 }, (_, i) => {
    const radius = round2(smallest + growth * i);
    const left = zone.left + i * (gap + 2 * smallest + growth * (i - 1));
    return `M${round2(left)} ${round2(zone.bottom - largest)}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0${-2 * radius} 0Z`;
  });
  const row = filled(dots.join(''), colors.main);
  if (!zone.tall) return row;
  return `${row}<g transform="translate(${round2(zone.right - 8 * size)} ${zone.bottom}) scale(${round2(size)})">${smallBulb(colors)}</g>`;
}

const PIN = 'M0 0C-1.6-3.4-6.4-6.6-6.4-11.4C-6.4-15-3.6-17.8 0-17.8S6.4-15 6.4-11.4C6.4-6.6 1.6-3.4 0 0Z';

/** A route over low hills, as on a map. Where there is room it ends at a pin with a check mark. */
function route({ colors, zone }: BorderContext): string {
  const WIDTH = 1.5;
  const low = round2(zone.bottom - WIDTH / 2);
  const climb = round2(Math.min(6, zone.thin) - WIDTH);
  const size = Math.min(1, zone.tall / OBJECT_HEIGHT);
  const start = zone.left + WIDTH / 2;
  const end = zone.tall ? zone.right - 6.6 * size : zone.right - WIDTH / 2;
  const hills = Math.max(1, Math.round((end - start) / 86));
  const half = (end - start) / hills / 2;
  const [bend, straight, across] = [half * 0.45, half * 0.55, half].map(round2);
  const hill = `c${bend} 0 ${straight} ${-climb} ${across} ${-climb}s${straight} ${climb} ${across} ${climb}`;
  const length = 2 * hills * (half + (0.67 * climb ** 2) / half); // a little more than it is wide, because it climbs
  const dashes = Math.round((length / 3.6 + 1) / 2);
  const dash = (length / (2 * dashes - 1)).toFixed(3); // so the route starts and ends with a whole dash
  const way = `<path d="M${round2(start)} ${low}${hill.repeat(hills)}" fill="none" stroke="${colors.main}" stroke-width="${WIDTH}" stroke-linecap="round" stroke-dasharray="${dash} ${dash}"/>`;
  if (!zone.tall) return way;
  const done = unlit(stroked('M-2.8-11.4L-.8-9.3L2.9-13.7', WHITE, 1.8));
  return `${way}<g transform="translate(${round2(end)} ${zone.bottom}) scale(${round2(size)})">${filled(PIN, colors.bright)}${done}</g>`;
}

// ── Scenery: late at the desk, above the roofs of the town ──

/** A desk lamp that bends over the work beside it. */
const deskLamp: SceneryObject = {
  width: 26.4,
  height: 30,
  draw: ({ near, deep, rim, lit, warm }) => {
    const foot = filled('M-13.2 0C-13.2-2.4-10.6-3.6-6.4-3.6S.4-2.4 .4 0Z', near);
    const arms = stroked('M-6.4-3L-10.4-15.4L.6-24.6', near, 2.4) + dot(-10.4, -15.4, 2, deep) + dot(-6.4, -3.6, 1.7, deep);
    const light = filled('M.2-12.6A5.2 5.2 0 0 0 9.6-16.6Z', lit);
    const shade = filled('M-2.4-27.4C-.6-30.6 4-30.6 5.6-27.6L13.2-18.6L-3-11.8L-3.6-23.4C-3.8-25-3.2-26.4-2.4-27.4Z', warm);
    return `${foot}${arms}${light}${shade}${stroked('M-1.2-13.6L11.2-18.8', rim, 1.5)}`;
  },
};

/** A typewriter with a page half written. */
const typewriter: SceneryObject = {
  width: 24,
  height: 21,
  draw: ({ near, deep, rim, lit, warm }) => {
    const page = filled('M-6.6-21H6.6V-10H-6.6Z', lit) + stroked('M-4-18H4M-4-15.2H1.4', near, 1.2);
    const roller = bar(-12, -12.6, 24, 2.2, 1.1, rim) + bar(-9.6, -13.2, 19.2, 3.4, 1.2, deep);
    const housing = filled('M-8.4-10.4H8.4Q9.2-10.4 9.4-9.6L11.4-1.6Q11.8 0 10.2 0H-10.2Q-11.8 0-11.4-1.6L-9.4-9.6Q-9.2-10.4-8.4-10.4Z', near);
    const key = (x: number, y: number) => `M${round2(x - 0.9)} ${y}a.9 .9 0 1 0 1.8 0a.9 .9 0 1 0-1.8 0Z`;
    const keys = [-5.4, -1.8, 1.8].map((x) => key(x, -7.4)).join('') + [-6.6, -3.3, 0, 3.3, 6.6].map((x) => key(x, -4.7)).join('');
    return `${page}${roller}${housing}${filled(keys, lit)}${filled(key(5.4, -7.4), warm)}${stroked('M-4.4-2H4.4', rim, 1.3)}`;
  },
};

/** An alarm clock. It shows four, or eight in a mirror. */
const alarmClock: SceneryObject = {
  width: 14,
  height: 14.6,
  draw: ({ near, deep, lit, warm }) => {
    const bell = (side: Side) => `<ellipse transform="translate(${4 * side} -12) rotate(${38 * side})" rx="2.9" ry="2" fill="${warm}"/>`;
    const feet = stroked('M-3.6-2.4L-4.8-.8M3.6-2.4L4.8-.8', deep, 1.7);
    return `${feet}${bell(-1)}${bell(1)}${dot(0, -6.6, 5.9, near)}${dot(0, -6.6, 4.2, lit)}${stroked('M0-9.4V-6.6L2-5.4', deep, 1.3)}`;
  },
};

/** How much each tooth adds to the radius at which two gears touch. */
const GEAR_MODULE = 0.36;

/** A gear around (0, 0) with one tooth at the angle `turned`. All teeth have the same size, so any two gears mesh. */
function gear(teeth: number, turned: number, color: string): string {
  const pitch = teeth * GEAR_MODULE;
  const tooth = (i: number) => {
    const at = (share: number, radius: number) => onCircle(radius, turned + ((i + share) * 360) / teeth);
    return `${at(-0.3, pitch - 0.45)}L${at(-0.17, pitch + 0.55)}L${at(0.17, pitch + 0.55)}L${at(0.3, pitch - 0.45)}`;
  };
  return filled(`M${Array.from({ length: teeth }, (_, i) => tooth(i)).join('L')}Z`, color);
}

/** A thought at work: two gears, where a tooth of one stands in a gap of the other. */
const thinking: SceneryObject = {
  width: 18,
  height: 15,
  draw: ({ lit, near, warm }) => {
    const cloud = filled('M-6 3.4C-9.4 3.4-10-1.2-6.8-2C-6.8-5.4-2.6-7-.4-5C2-7.6 6.6-6.2 6.6-2.6C10-1.8 9.4 3.4 6 3.4Z', lit);
    const large = `<g transform="translate(-2.7 -.9)">${gear(8, 20, near)}${dot(0, 0, 1.1, lit)}</g>`;
    const small = `<g transform="translate(2.4 -2.75)">${gear(6, 230, warm)}${dot(0, 0, 0.8, lit)}</g>`;
    return `${cloud}${dot(-4.4, 5.4, 1.2, lit)}${dot(-6.6, 7, 0.8, lit)}${large}${small}`;
  },
};

const atTheDesk: Scenery = {
  far: 'roofs', near: 'hills', specks: 'stars', farHeight: 0.46, nearHeight: 0.14,
  objects: [deskLamp, typewriter, alarmClock],
  inTheAir: thinking,
};

// ── Scenery: a field trip in the mountains ──

const signpost: SceneryObject = {
  width: 26,
  height: 31,
  draw: ({ near, deep, lit, warm }) => {
    const toTheRight = filled('M-8.6-28H8.4L12.8-24L8.4-20H-8.6Z', warm);
    const toTheLeft = filled('M8.6-18H-8.4L-12.8-14L-8.4-10H8.6Z', lit);
    return `${bar(-1.5, -31, 3, 32, 1.4, near)}${toTheRight}${toTheLeft}${dot(0, -24, 1, deep)}${dot(0, -14, 1, deep)}`;
  },
};

/** A rucksack with a rolled mat on top. */
const rucksack: SceneryObject = {
  width: 19,
  height: 21.6,
  draw: ({ near, deep, rim, lit, warm }) => {
    const mat = bar(-9, -21.6, 18, 5.4, 2.7, warm) + dot(-6.3, -18.9, 1.2, lit);
    const sidePockets = bar(-9.4, -8.6, 18.8, 7.4, 3, deep);
    const bag = filled('M-7.6-2.4Q-7.6 0-5.2 0H5.2Q7.6 0 7.6-2.4V-12.4C7.6-16 5-17.4 0-17.4S-7.6-16-7.6-12.4Z', near);
    const lid = filled('M-7.6-12.4C-7.6-16-5-17.4 0-17.4S7.6-16 7.6-12.4V-10.6Q0-8.4-7.6-10.6Z', deep);
    return `${mat}${sidePockets}${bag}${bar(-4.8, -7.4, 9.6, 5.2, 1.6, rim)}${lid}${stroked('M-3.6-17V-8.6M3.6-17V-8.6', rim, 1.4)}`;
  },
};

const compass: SceneryObject = {
  width: 13,
  height: 14.4,
  draw: ({ near, deep, lit, warm }) => {
    const ring = `<circle cy="-12.8" r="1.4" fill="none" stroke="${near}" stroke-width="1.2"/>`;
    const needle = `<g transform="translate(0 -5.8) rotate(35)">${filled('M0-3.8L1.4 0H-1.4Z', warm)}${filled('M0 3.8L1.4 0H-1.4Z', deep)}</g>`;
    return `${ring}${dot(0, -5.8, 5.8, near)}${dot(0, -5.8, 4.4, lit)}${needle}`;
  },
};

const hotAirBalloon: SceneryObject = {
  width: 13,
  height: 17.4,
  draw: ({ near, deep, lit, warm }) => {
    const envelope = filled('M0-8.6C3.8-8.6 6.4-6 6.4-2.6C6.4 .8 3.4 2.6 2 5H-2C-3.4 2.6-6.4 .8-6.4-2.6C-6.4-6-3.8-8.6 0-8.6Z', lit);
    const stripe = filled('M0-8.6C1.8-8.6 2.8-6 2.8-2.6C2.8 .8 1.6 2.6 1 5H-1C-1.6 2.6-2.8 .8-2.8-2.6C-2.8-6-1.8-8.6 0-8.6Z', warm);
    return `${stroked('M-1.4 5V7M1.4 5V7', deep, 0.7)}${envelope}${stripe}${bar(-1.8, 6.2, 3.6, 2.4, 0.6, near)}`;
  },
};

const fieldTrip: Scenery = {
  far: 'peaks', near: 'hills', specks: 'leaves', farHeight: 0.62, nearHeight: 0.2,
  objects: [signpost, rucksack, compass],
  inTheAir: hotAirBalloon,
};

export const anyMore: MoreDrawings = {
  subjects: [bulb, hiker, ...anySubjects],
  sceneries: [atTheDesk, fieldTrip],
  headingIcons: [bulbIcon, clipboardIcon],
  bottomBorders: [growingIdea, route],
};
