/** More plants: a sunflower and a flowering cactus, a flower garden and a desert behind the title, two icons and two borders. */
import { WHITE, mix, turn } from '../../drawing/colors';
import { eye, eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, BorderZone, DrawContext, MoreDrawings, SceneryObject } from '../../drawing/types';
import { HEART_LEAF, greensFor, leafOutline, midrib, plainLeaf } from '../plants';
import type { Leaf } from '../plants';
import { plantsSubjects } from './plantsSubjects';

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** What rises behind the thick line of a close-up ends at its upper edge, so the line stays whole. */
const behindLine = (scale: number, markup: string) =>
  `<g style="clip-path:path('M-99-99H99V${round2(-0.9 / scale)}H-99Z') view-box">${markup}</g>`;

// ── Petals ──

interface PetalRing {
  /** Its middle; (0, 0) by default. */
  x?: number;
  y?: number;
  count: number;
  /** How far from the middle two petals part, and how far their tips reach. */
  valley: number;
  tip: number;
  /** 0.4 = pointed petals with air between them, 1 = full ones that nearly touch. */
  fullness: number;
  /** Degrees clockwise from a petal that points straight up. */
  turned?: number;
  /** Round tips; pointed ones by default. */
  round?: boolean;
}

/** One closed outline around a whole ring of petals, so that light and shade follow all of them at once. */
function petalRing({ x = 0, y = 0, count, valley, tip, fullness, turned = 0, round = false }: PetalRing): string {
  const step = (2 * Math.PI) / count;
  const at = (petal: number, across: number, along: number) => {
    const angle = petal * step + radians(turned);
    return `${round2(x + across * Math.cos(angle) + along * Math.sin(angle))} ${round2(y + across * Math.sin(angle) - along * Math.cos(angle))}`;
  };
  const [half, low] = [valley * Math.sin(step / 2), valley * Math.cos(step / 2)];
  // a petal may be as wide as the line half-way to its neighbor allows, so two never cross
  const bend = (share: number, full: number) => {
    const along = low + (tip - low) * share;
    return [along * Math.tan(step / 2) * full, along] as const;
  };
  const [[lowWide, lowUp], [highWide, highUp]] = [bend(0.4, 0.94), bend(round ? 1 : 0.8, fullness)];
  const petals = Array.from({ length: count }, (_, i) =>
    `C${at(i, -lowWide, lowUp)} ${at(i, -highWide, highUp)} ${at(i, 0, tip)}C${at(i, highWide, highUp)} ${at(i, lowWide, lowUp)} ${at(i, half, low)}`);
  return `M${at(0, -half, low)}${petals.join('')}Z`;
}

// ── The sunflower ──

/** The flower's disc, and the soil at its foot. */
const BROWN = '#7C4A21';

/** Two rows of petals around a disc that carries the face. Its middle is at (0, 0). */
function flowerHead({ body, colors }: DrawContext): string {
  const petals = (color: string, tip: number, turned: number) =>
    `<path data-lit=".34" d="${petalRing({ count: 13, valley: 14.6, tip, fullness: 0.64, turned })}" fill="${color}"/>`;
  return `${petals(turn(body, 11, -0.07, 20), 27.4, 180 / 13)}${petals(body, 28, 0)}<circle r="17" fill="${BROWN}"/>
  ${eyes(-0.8, -1.4, 11.4, 15, { pupil: colors.dark })}${smile(-1.4, 7.8, 7, mix(body, WHITE, 0.65))}`;
}

const sunflowerLeaf = ({ colors, onDark }: DrawContext) => (leaf: Leaf) =>
  `${filled(leafOutline(leaf, HEART_LEAF), greensFor(colors, onDark).front)}<path data-flat="1" d="${midrib(leaf, 1.3, 0.02, 0.78)}" fill="${onDark ? mix(colors.main, WHITE, 0.5) : colors.main}"/>`;

function standingSunflower(context: DrawContext): string {
  const { middle } = greensFor(context.colors, context.onDark);
  const leaf = sunflowerLeaf(context);
  return `${stroked('M3.4-3.4Q1-6.6-4.6-7.8M3.2-6.6Q5-9.8 9.6-10.6', middle, 2.2)}
  ${leaf({ x: -4.2, y: -7.6, direction: -62, length: 20.8, width: 12.8, bend: -30 })}${leaf({ x: 9.4, y: -10.4, direction: 58, length: 19, width: 12, bend: 34 })}
  ${stroked('M3.6-2C4-8 2-14 0-24', middle, 4.6, 'butt')}
  ${filled('M-11.4 0C-9.4-3.6-3.4-4.6 3-4.6C9.4-4.6 15.4-3.6 17.4 0Z', BROWN)}<g transform="translate(-1 -46)">${flowerHead(context)}</g>`;
}

/** The same flower, nearer: it rises behind the line. */
const largeSunflower = (context: DrawContext) => behindLine(context.scale, `<g transform="translate(0 -34) scale(1.5)">${flowerHead(context)}</g>`);

/** Two leaves hold on to the line. */
function leavesOverLine(context: DrawContext): string {
  const leaf = sunflowerLeaf(context);
  return leaf({ x: -30, y: -5, direction: 194, length: 12, width: 13.4 }) + leaf({ x: 30, y: -5, direction: 166, length: 12, width: 13.4 });
}

// ── The cactus ──

/** Trunk and both arms in one outline, so that light and shade run around the whole plant without a seam. */
const CACTUS =
  'M-14.4 0C-15.6-4-16.2-8-16.4-12C-16.6-14-18-15-20-15C-29-15.4-35-20.5-35-29V-38C-35-45.4-24-45.4-24-38V-30.6C-24-27.6-22-26.2-19.6-26.2' +
  'C-17.8-26.2-17-27.4-17-29.4C-17-34-16.8-40-16.6-44C-16.2-55-9-62 0-62C9-62 16.2-55 16.6-44C16.8-42 17-40 17-38.6C17-36.4 17.8-35.2 19.4-35.2' +
  'C21.8-35.2 23.8-36.6 23.8-39.6V-48C23.8-55.4 34.8-55.4 34.8-48V-38C34.8-29.4 28.6-24 19.6-24C17.6-24 16.8-23 16.8-21C16.6-14 15.8-4 14.4 0Z';

/** One flat, round pad of a prickly pear, from the point where it grows. */
const pad = (leaf: Omit<Leaf, 'width'>) =>
  leafOutline({ ...leaf, width: 0.78 * leaf.length }, [[[0.7, 0], [1, 0.3], [1, 0.58]], [[1, 0.86], [0.62, 1], [0, 1]]]);

const PINK = '#F0709A';
const POLLEN = '#F9D24A';
const SAND = '#E2B274';

function cactus(context: DrawContext): string {
  const { body, line, colors } = context;
  const spines = 'M-7.6-21v3M7.6-21v3M0-17v3M-7.6-13v3M7.6-13v3M-29.5-37v3M-29.5-29v3M29.3-47v3M29.3-39v3M-8-54.6v2.6M10-52.4v2.6';
  const petals = (color: string, tip: number, turned: number) =>
    `<path data-lit=".4" d="${petalRing({ count: 7, valley: 4.6, tip, fullness: 0.8, turned, round: true })}" fill="${color}"/>`;
  return `${filled(CACTUS, body)}${stroked(spines, mix(body, WHITE, 0.62), 1.4)}
  <g transform="translate(2.4 -62.4)">${petals('#CF3F78', 10.4, 25.7)}${petals(PINK, 10.6, 0)}<circle r="3.6" fill="${POLLEN}"/></g>
  ${eyes(-0.2, -40.4, 11.8, 15.6, { pupil: colors.dark })}${smile(-1, -30.2, 7, line)}`;
}

const standingCactus = (context: DrawContext) =>
  `${cactus(context)}<g data-flat="1">${filled('M-6 0C2-5.4 11-7 18-6.4C24-5.8 29-3 32 0Z', mix(SAND, '#B5713F', 0.4))}${filled('M-30 0C-24-4.6-15-6.4-6-5.6C4-4.6 12-2 17 0Z', SAND)}</g>`;

const largeCactus = (context: DrawContext) => behindLine(context.scale, `<g transform="translate(0 26) scale(1.45)">${cactus(context)}</g>`);

// ── Behind the sunflower: a garden with bees ──

/** A straw hive: rounded coils, wider toward the bottom, on a small bench. */
const beehive: SceneryObject = {
  width: 25,
  height: 29,
  draw: ({ deep, rim, lit, warm }) => {
    const coils = [9.6, 15.6, 19.2, 21, 22, 22].map((width, i) =>
      `<rect x="${-width / 2}" y="${round2(-26.6 + 3.7 * i)}" width="${width}" height="4.3" rx="2.1" fill="${i % 2 ? rim : lit}"/>`).join('');
    return `${stroked('M-8.4 0V-3M8.4 0V-3', deep, 2.4, 'butt')}<circle cy="-27" r="1.9" fill="${rim}"/>${coils}
    ${filled('M-3.4-3.8V-7.6A3.4 3.4 0 0 1 3.4-7.6V-3.8Z', deep)}<rect x="-12.4" y="-4.4" width="24.8" height="2.4" rx="1.2" fill="${warm}"/>`;
  },
};

const TULIP = 'M-4.2-9.4C-2.8-8-1.4-8.2 0-10.2C1.4-8.2 2.8-8 4.2-9.4C5.4-3.8 3.6 0 0 0C-3.6 0-5.4-3.8-4.2-9.4Z';

const tulips: SceneryObject = {
  width: 25,
  height: 23,
  draw: ({ near, deep, lit, warm }) => `${stroked('M0 0V-13M-1.6 0C-2.6-4-5-6.4-7-8.4M1.6 0C2.6-5 5-8.4 7-10.6', deep, 1.7)}
  ${filled(`${plainLeaf({ x: -1, y: 0, direction: -48, length: 10.6, width: 4.2, bend: 20 })}${plainLeaf({ x: 1, y: 0, direction: 50, length: 11, width: 4.2, bend: -20 })}`, near)}
  <path transform="translate(-7 -8) rotate(-16) scale(.86)" d="${TULIP}" fill="${lit}"/><path transform="translate(7.2 -10) rotate(15) scale(.86)" d="${TULIP}" fill="${lit}"/><path transform="translate(0 -12.6)" d="${TULIP}" fill="${warm}"/>`,
};

/** Full of soil. It rolls toward the title. */
const wheelbarrow: SceneryObject = {
  width: 25,
  height: 14,
  draw: ({ near, deep, rim, lit }) => `${filled('M-6-11C-3.6-14.6 5-14.8 8-11Z', near)}${stroked('M-12-8.8L8.4-3.4M-4.4-6V-.8', deep, 1.6)}
  ${filled('M-8.4-12H11.4L7-4.8H-3.6Z', lit)}${filled('M5.6-12H11.4L7-4.8H1.4Z', rim)}<circle cx="8.4" cy="-3.6" r="3.6" fill="${deep}"/><circle cx="8.4" cy="-3.6" r="1.3" fill="${lit}"/>`,
};

/** A honey bee on its way to the flower: its two wings on this side, one of each pair. */
const bee: SceneryObject = {
  width: 15,
  height: 12,
  draw: ({ deep, lit, warm, glint }) => `<g transform="translate(0 2.6) rotate(-10)"><path d="M.8-1.6C-1-7.6-6-9-7.4-6.6C-8.4-4.4-4-1.2 .8-1.6Z" fill="${lit}"/><path d="M1.6-1.6C1.6-7.6 5.6-10.2 7-8C8.2-5.8 5-2 1.6-1.6Z" transform="translate(-1.6 0) rotate(-22)" fill="${glint}"/>
  <ellipse cx="-.8" cy="1.2" rx="5.4" ry="3.4" fill="${warm}"/>${stroked('M-3.4-1.2V3.6M-.4-1.6V4', deep, 1.5, 'butt')}<circle cx="4.8" cy=".6" r="2.4" fill="${deep}"/>${stroked('M5.6-1.4C6-2.8 6.6-3.3 7.4-3.3', deep, 1)}</g>`,
};

// ── Behind the cactus: a desert ──

/** A wind pump, as on dry farmland: twelve blades and a tail on a lattice tower. */
const windPump: SceneryObject = {
  width: 25,
  height: 32,
  draw: ({ deep, rim, lit, warm }) => `${stroked('M-6.8 0L-2-22M6.8 0L2-22M-5.4-6H5.4M-4-12H4M-5.4-6L4-12M-4-12L2.8-17', deep, 1.3)}
  ${filled('M4-24.6L7-27.6L13-29.4V-17.6L7-19.4L4-22.4Z', rim)}<circle cx="-2" cy="-23.4" r="8.6" fill="${lit}"/>
  ${stroked('M-2-32V-14.8M-10.6-23.4H6.6M-9.4-27.7L5.4-19.1M-9.4-19.1L5.4-27.7M-6.3-30.8L2.3-16M-6.3-16L2.3-30.8', deep, 0.9, 'butt')}
  <circle cx="-2" cy="-23.4" r="3.2" fill="${deep}"/><circle cx="-2" cy="-23.4" r="1.9" fill="${warm}"/>`,
};

/** A prickly pear: flat pads that grow out of one another, with fruit along the upper edges. */
const pricklyPear: SceneryObject = {
  width: 25,
  height: 23,
  draw: ({ near, rim, lit, warm }) => `<g fill="${warm}"><circle cx="-12.4" cy="-14.8" r="1.6"/><circle cx="-9.2" cy="-18.2" r="1.6"/><circle cx="7.4" cy="-21.2" r="1.6"/><circle cx="11.2" cy="-19" r="1.6"/><circle cx=".6" cy="-13" r="1.6"/></g>
  ${filled(pad({ x: -3, y: -7.6, length: 12, direction: -42 }), rim)}${filled(pad({ x: 3.2, y: -9, length: 12.4, direction: 28 }), rim)}${filled(pad({ x: 0, y: 0.4, length: 12.8 }), near)}
  ${stroked('M0-10.4v1M-2.6-7.6v1M2.6-7.6v1M0-5v1M-9-14.4v1M-7-11.6v1M-10.4-11.4v1M7.6-17.6v1M5.4-14.8v1M8.8-14v1', lit, 1.1)}`,
};

/** A desert tortoise on its way to the title. */
const tortoise: SceneryObject = {
  width: 21,
  height: 11,
  draw: ({ near, deep, rim, lit }) => `${filled('M-7-3H-3.2V-1Q-3.2 0-4.2 0H-7Q-8 0-7.8-1ZM1.4-3H5.2L6-1Q6.2 0 5.2 0H2.4Q1.4 0 1.4-1ZM4-3.6C6.4-4 6.2-7.8 8.6-7.8C10.8-7.8 11.2-4.8 9.4-3.6C8-2.6 6.4-2 4-2Z', lit)}
  ${filled('M-10-2.4C-9.8-7.8-5.8-10.8-1.6-10.8C3-10.8 6.4-7.6 6.6-2.4Z', deep)}${stroked('M-9.8-2.6H6.4', rim, 1.7)}${stroked('M-4.2-9.8L-5.2-3.8M1-9.8L1.8-3.8', near, 1.2)}<circle cx="8.8" cy="-5.9" r=".7" fill="${deep}"/>`,
};

/** A hummingbird, the visitor of red cactus flowers. */
const hummingbird: SceneryObject = {
  width: 17,
  height: 13,
  draw: ({ rim, lit, warm, deep }) => `${filled('M-.6-1C-3.4-3.6-7.4-6.6-8.4-6.4C-8.6-4-6.6 1.6-2.6 2.6Z', rim)}${filled('M4.6-3.6C2.8-5.2 .2-4.4-1.2-2C-3 1-5.4 3.4-8.4 5.4C-3.8 6 1.4 4.8 3.4 1C4.2-.4 4.2-1.4 5-2.2Z', lit)}
  ${filled('M4.8-2.2C4.2-1.4 4.2-.4 3.4 1C2.6 2.4 1.4 3.4 0 4.2C.2 1.4 1.8-1.2 4.8-2.2Z', warm)}${filled('M.8-1.6C-1.4-4.6-2.4-8.4-1.4-8.8C1-8.4 4-3.4 2.6-.6Z', rim)}${stroked('M4.4-2.9L8.4-3.8', deep, 1)}<circle cx="3.2" cy="-3.2" r=".7" fill="${deep}"/>`,
};

// ── Heading icons ──

/** A flower seen from the front. */
const flowerIcon = (color: string, hole: string) =>
  `${filled(petalRing({ y: 0.3, count: 5, valley: 2.6, tip: 6.4, fullness: 0.66, round: true }), color)}<circle cy=".3" r="1.9" fill="${hole}"/>`;

const cactusIcon = (color: string) =>
  `<rect x="-2" y="-6.2" width="4" height="12.4" rx="2" fill="${color}"/>${stroked('M-1 2.2H-3.2Q-5 2.2-5 .4V-1.6M1 .2H3.2Q5 .2 5-1.6V-3.6', color, 2.3)}`;

// ── Bottom borders ──

/** Places along the border, about `step` apart, that leave `room` at its right end. */
function placesAlong({ left, right }: BorderZone, step: number, room: number): number[] {
  const length = right - room - left;
  const count = Math.max(1, Math.round(length / step));
  return Array.from({ length: count }, (_, i) => round2(left + (length / count) * (i + 0.5)));
}

const groundLine = ({ left, right, bottom }: BorderZone, color: string) =>
  stroked(`M${round2(left + 0.8)} ${round2(bottom - 0.75)}H${round2(right - 0.8)}`, color, 1.5);

/** How large an object of this size may be at the border's right end; 0 when it would be too small to recognize. */
function endSize({ tall, right, objectLeft }: BorderZone, width: number, height: number): number {
  const size = Math.min(1.1, tall / height, (right - objectLeft) / width);
  return size > 0.45 ? size : 0;
}

/** A ladybird that walks along the line. Its lower right corner is at (0, 0). */
const ladybird = ({ colors }: BorderContext) => `${stroked('M-15-3L-16.4-.8M-9.6-3V-.8M-4.6-3L-3.2-.8', colors.dark, 1.5)}${stroked('M-18.6-7.6C-19.2-9.6-20.4-10.4-21.6-10.2M-17-8.4C-17-10-17.6-11.4-18.8-12', colors.dark, 1)}
  <circle cx="-17.4" cy="-5.6" r="3.4" fill="${colors.dark}"/>${filled('M-17-2.6C-17-9.4-12.6-13-8.4-13C-3.4-13-.2-8.6-.2-2.6Z', colors.bright)}
  <g fill="${colors.dark}"><circle cx="-12.4" cy="-8.6" r="1.7"/><circle cx="-6.8" cy="-9.4" r="1.8"/><circle cx="-9.8" cy="-5" r="1.6"/><circle cx="-3.8" cy="-5.4" r="1.5"/></g>${eye(-18.5, -5.6, 3.5, { pupil: colors.dark })}`;

/** Tulips and tufts of grass in turn, and a ladybird where there is room. */
function flowerMeadow(context: BorderContext): string {
  const { colors, zone } = context;
  const size = Math.min(6, zone.thin) / 6;
  const end = endSize(zone, 24, 14);
  const ground = round2(zone.bottom - 0.9);
  const blade = (x: number, direction: number, length: number, width = 1.3) =>
    plainLeaf({ x, y: ground, direction, length: length * size, width: width * size, bend: direction * 0.6 });
  // drawn the same way round as the leaves: where two outlines overlap, both stay filled
  const tulip = (x: number) => {
    const at = (across: number, up: number) => `${round2(x + across * size)} ${round2(ground - up * size)}`;
    return `M${at(1.5, 4.8)}Q${at(0.7, 4)} ${at(0, 5.1)}Q${at(-0.7, 4)} ${at(-1.5, 4.8)}C${at(-2, 2.6)} ${at(-1.2, 1.9)} ${at(-0.45, 1.8)}L${at(-0.45, 0)}L${at(0.45, 0)}L${at(0.45, 1.8)}C${at(1.2, 1.9)} ${at(2, 2.6)} ${at(1.5, 4.8)}Z`;
  };
  const row = placesAlong(zone, 13, end * 26).map((x, i) =>
    i % 2 ? blade(x, -34, 3.2) + blade(x, 0, 4) + blade(x, 36, 3) : tulip(x) + blade(x, -52, 3.2, 1.5) + blade(x, 52, 3.2, 1.5));
  const line = `<g data-flat="1">${groundLine(zone, colors.main)}${filled(row.join(''), colors.main)}</g>`;
  return end ? `${line}<g transform="translate(${round2(zone.right - 1.6)} ${round2(zone.bottom - 1)}) scale(${round2(end)})">${ladybird(context)}</g>` : line;
}

/** A round cactus with a flower in a clay pot. It stands on (0, 0). */
const pottedCactus = ({ colors }: BorderContext) => `<ellipse cy="-11.6" rx="5.6" ry="5.2" fill="${colors.chart}"/>${stroked('M-3-13v1.4M.4-12.2v1.4M3.4-13.4v1.4', mix(colors.chart, WHITE, 0.6), 0.9)}
  <path data-flat="1" d="${petalRing({ x: 0.6, y: -16.4, count: 6, valley: 1.3, tip: 3.1, fullness: 0.75, round: true })}" fill="${PINK}"/><circle cx=".6" cy="-16.4" r="1.1" fill="${POLLEN}"/>
  ${filled('M-5.6-7.6H5.6L4.4-1Q4.2 0 3.2 0H-3.2Q-4.2 0-4.4-1Z', colors.bright)}<rect x="-6.6" y="-9" width="13.2" height="2.8" rx="1" fill="${colors.bright}"/>`;

/** Three small desert plants in turn: a branched cactus, an aloe and a prickly pear. */
function cactusRow(context: BorderContext): string {
  const { colors, zone } = context;
  const size = Math.min(6, zone.thin) / 6;
  const end = endSize(zone, 15, 19.6);
  const at = (x: number, across: number, up: number) => `${round2(x + across * size)} ${round2(zone.bottom - 0.9 - up * size)}`;
  const leafAt = (x: number, across: number, up: number, direction: number, length: number): Leaf =>
    ({ x: x + across * size, y: zone.bottom - 0.9 - up * size, direction, length: length * size, width: 1.5 * size });
  const places = placesAlong(zone, 13, end * 17);
  const every = (kind: number, draw: (x: number) => string) => places.filter((_, i) => i % 3 === kind).map(draw).join('');
  const trunks = every(0, (x) => `M${at(x, 0, 0)}L${at(x, 0, 4.1)}`);
  const arms = every(0, (x) => `M${at(x, 0, 1.3)}L${at(x, -1.3, 1.3)}Q${at(x, -2, 1.3)} ${at(x, -2, 2)}L${at(x, -2, 2.8)}M${at(x, 0, 2.1)}L${at(x, 1.3, 2.1)}Q${at(x, 2, 2.1)} ${at(x, 2, 2.8)}L${at(x, 2, 3.6)}`);
  const aloes = every(1, (x) => [-62, -32, 0, 32, 62].map((direction) => plainLeaf({ ...leafAt(x, 0, 0, direction, 3.4 + 1.2 * Math.cos(radians(direction))), bend: -direction * 0.5 })).join(''));
  const pears = every(2, (x) => pad(leafAt(x, 0, 0, 0, 2.9)) + pad(leafAt(x, -0.7, 2, -38, 2.5)) + pad(leafAt(x, 0.7, 2.2, 34, 2.5)));
  const line = `<g data-flat="1">${groundLine(zone, colors.main)}${stroked(trunks, colors.main, 1.9 * size)}${stroked(arms, colors.main, 1.1 * size)}${filled(aloes + pears, colors.main)}</g>`;
  return end ? `${line}<g transform="translate(${round2(zone.right - 8 * end)} ${round2(zone.bottom - 1)}) scale(${round2(end)})">${pottedCactus(context)}</g>` : line;
}

export const plantsMore: MoreDrawings = {
  subjects: [
    {
      name: 'Sunflower',
      coat: { onLight: '#F6B92B', onDark: '#F6B92B', closeup: '#F6B92B' },
      standing: { outline: [[-19.4, -74, 17.6, -62], [-28.8, -62.6, 26.8, -29], [-19.8, -30, 17.8, -18], [-24.4, -18.6, 27.6, 0]], draw: standingSunflower },
      closeup: { outline: [[-21, -76, 21, -65], [-34.6, -65, 34.6, -50], [-41.8, -50.6, 41.8, 0]], draw: largeSunflower, drawFront: leavesOverLine },
    },
    {
      name: 'Flowering cactus',
      coat: { onLight: '#23876B', onDark: '#5CC08C', closeup: '#2A9172' },
      standing: { outline: [[-14, -73, 13.8, -54], [-16.6, -54, 34.8, -44], [-35, -44, 34.8, 0]], draw: standingCactus },
      closeup: { outline: [[-11.8, -80, 18.8, -61], [-24.2, -61, 24.2, -52], [-24.2, -52, 50.6, -37], [-50.8, -37.4, 50.6, 0]], draw: largeCactus },
    },
    ...plantsSubjects,
  ],
  sceneries: [
    { far: 'hills', near: 'hills', specks: 'dots', farHeight: 0.5, nearHeight: 0.2, objects: [beehive, tulips, wheelbarrow], inTheAir: bee },
    { far: 'peaks', near: 'hills', specks: 'stars', farHeight: 0.52, nearHeight: 0.15, objects: [windPump, pricklyPear, tortoise], inTheAir: hummingbird },
  ],
  headingIcons: [flowerIcon, cactusIcon],
  bottomBorders: [flowerMeadow, cactusRow],
  doubles: [[2, 2]], // the cactus
};
