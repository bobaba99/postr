/** More food: half an avocado and a bowl of noodles, a market and a kitchen behind the title, two icons and two borders. */
import { mix, turn } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, BorderZone, DrawContext, MoreDrawings, SceneryObject } from '../../drawing/types';
import { foodSubjects } from './foodSubjects';

/** What rises behind the thick line of a close-up ends at its upper edge, so the line stays whole. */
const behindLine = (scale: number, markup: string) =>
  `<g style="clip-path:path('M-99-99H99V${round2(-0.9 / scale)}H-99Z') view-box">${markup}</g>`;

// ── The avocado ──

const SKIN = 'M-2.5-68C6-68.4 12.6-62.6 14.6-54C17-44 26-38 26-22.6C26-8.6 14.6 0 0 0C-14.6 0-26-8.6-26-22.6C-26-36-19.6-43-18.4-53C-17.4-62-11-67.6-2.5-68Z';
const RIND = 'M-2.4-65.4C4.8-65.7 10.4-60.7 12.1-53.4C14.4-43.6 23.4-37.7 23.4-22.6C23.4-10.1 13-2.6 0-2.6C-13-2.6-23.4-10.1-23.4-22.6C-23.4-35.9-17-42.8-15.8-52.7C-15-60.3-9.6-65.1-2.4-65.4Z';
const FLESH = 'M-2.3-63.1C3.8-63.4 8.4-59.1 9.8-52.9C12.2-43.2 21.1-37.5 21.1-22.6C21.1-11.4 11.7-4.9 0-4.9C-11.7-4.9-21.1-11.4-21.1-22.6C-21.1-35.8-14.7-42.6-13.5-52.4C-12.8-58.8-8.3-62.8-2.3-63.1Z';

function avocado({ body, line, colors }: DrawContext): string {
  return `${filled(SKIN, '#3C6B35')}<g data-flat="1">${filled(RIND, '#93B848')}${filled(FLESH, body)}<circle cx=".4" cy="-17" r="11.8" fill="${mix(body, '#FFF6C2', 0.5)}"/></g>
  <circle cx=".4" cy="-16.6" r="9.8" fill="#8C5230"/>${eyes(-0.8, -40.8, 11.2, 14.8, { pupil: colors.dark })}${smile(-1.6, -31.6, 6.6, line)}`;
}

/** A tomato with its five green sepals. It stands on (0, 0). */
const tomato = (red: string) =>
  `${filled('M0-12.4C5.4-14.4 9.4-11.6 9.4-6.6C9.4-2.4 5.6 0 0 0C-5.6 0-9.4-2.4-9.4-6.6C-9.4-11.6-5.4-14.4 0-12.4Z', red)}<path data-flat="1" d="M.9-13.4L.6-15.8H-1L-.9-13.4C-2.6-14-5-13.8-6.6-12.2C-4.8-11.8-3.8-11.4-3-10.6C-3.2-9.2-3-8-2.2-6.8C-1.2-7.6-.4-8.8 0-10.2C.6-8.8 1.6-7.8 2.8-7.2C3.2-8.6 3.2-9.6 2.8-10.8C3.8-11.4 5-11.8 6.6-12C5-13.8 2.8-14 .9-13.4Z" fill="#3F7A3A"/>`;

const standingAvocado = (context: DrawContext) =>
  `<g transform="rotate(-4)">${avocado(context)}</g><g transform="translate(19.6 0) scale(.82)">${tomato(context.colors.bright)}</g>`;

const largeAvocado = (context: DrawContext) => behindLine(context.scale, `<g transform="translate(0 13) scale(1.34) rotate(-7)">${avocado(context)}</g>`);

const tomatoBeforeLine = ({ colors }: DrawContext) => `<g transform="translate(27 2.6) scale(1.15)">${tomato(colors.bright)}</g>`;

// ── The bowl of noodles ──

const NOODLES = '#F4D383';
const STRANDS = '#D6A349';

/** What rises over the rim, from left to right: half an egg, loops of noodles, a sprig of green. */
function noodleSoup({ colors, onDark }: DrawContext): string {
  const leaf = 'M0 0C-5.4-3.4-5.6-9.6-.6-13.4C4.8-10 5.4-4 0 0Z';
  const strands = 'M-7.4-41C-6-46-1-48 4-46M-2.4-32C-5-41.6 1-45 5.4-42.6M10-32C8-43 17-47.4 23-42.6M15.6-32C14.6-40 19-43 22.6-39.6';
  return `<g data-flat="1">${stroked('M14-40L40-61.4M18-38L44-55.8', onDark ? colors.main : colors.chart2, 2.2)}</g>
  ${filled('M-28-30C-31-42-25-49.6-15-48.4C-11-52.4 0-53.4 7-48.6C14-52 25-48 27.6-41C28.6-38 28.6-34 27-30Z', NOODLES)}${stroked(strands, STRANDS, 1.3)}
  <g transform="translate(8 -45)" fill="#5F9440"><path transform="rotate(-58) scale(.8)" d="${leaf}"/><path transform="rotate(56) scale(.8)" d="${leaf}"/><path d="${leaf}"/></g>
  <ellipse transform="translate(-14 -39.4) rotate(-14)" rx="9" ry="7.6" fill="#FFFCF2"/><circle cx="-13.6" cy="-39.4" r="4.4" fill="#F29A35"/>`;
}

function bowl(context: DrawContext): string {
  const { body, line, colors } = context;
  return `<ellipse data-flat="1" cy="-36" rx="32" ry="5.6" fill="${turn(body, 8, -0.1)}"/>${noodleSoup(context)}
  <path data-flat="1" d="M-11-6H11V-1.4Q11 0 9.6 0H-9.6Q-11 0-11-1.4Z" fill="${turn(body, 8, -0.12)}"/>${filled('M-32-36C-32-17-23-4-12-4H12C23-4 32-17 32-36C31-33 18-31.2 0-31.2C-18-31.2-31-33-32-36Z', body)}
  ${stroked('M17.6-35C16-23.6 24.6-23.6 23.6-35', NOODLES, 2.4)}
  ${eyes(-1.6, -19, 12.4, 17, { pupil: colors.dark })}${smile(-2.4, -9.2, 7, line)}`;
}

const largeBowl = (context: DrawContext) => behindLine(context.scale, `<g transform="translate(-4 6) scale(1.42)">${bowl(context)}</g>`);

// ── Behind the avocado: a market ──

/** A market stall under a striped awning: round fruit on the left, a basket of bread on the right. */
const marketStall: SceneryObject = {
  width: 31,
  height: 31,
  draw: ({ near, deep, rim, lit, warm }) => {
    const stripe = (x: number) => `M${x}-29H${x + 5.8}V-20.6A2.9 2.9 0 0 1 ${x}-20.6Z`;
    return `${stroked('M-12.6-22V0M12.6-22V0', deep, 1.7, 'butt')}${stroked('M4-12L1.4-16.6M6.2-12V-17.6M8.4-12L11-16.6', rim, 2.6)}
    <g fill="${lit}"><circle cx="-8.9" cy="-12.6" r="2.5"/><circle cx="-4" cy="-12.6" r="2.5"/><circle cx="-6.4" cy="-16.2" r="2.5"/></g>${filled('M1.6-14.2H10.8L9.8-10H2.6Z', deep)}
    <path d="M-14.6-10.4H14.6V-1Q14.6 0 13.6 0H-13.6Q-14.6 0-14.6-1Z" fill="${near}"/>${stroked('M-14.6-5H14.6', deep, 1.1, 'butt')}<rect x="-15.4" y="-11.2" width="30.8" height="2.6" rx="1.2" fill="${rim}"/>
    ${filled(`${stripe(-14.5)}${stripe(-2.9)}${stripe(8.7)}`, warm)}${filled(`${stripe(-8.7)}${stripe(2.9)}`, lit)}<rect x="-15" y="-31" width="30" height="2.6" rx="1.3" fill="${rim}"/>`;
  },
};

/** Kitchen scales with two fruits on the pan: a needle on the dial, no digits. */
const scales: SceneryObject = {
  width: 19,
  height: 23,
  draw: ({ near, deep, rim, lit, warm }) => `${filled('M-3-20.4C-1.6-21.2 1.4-20.8 1.4-17.4C1.4-14.6-.4-13-1.6-13H-4.4C-5.6-13-7.4-14.6-7.4-17.4C-7.4-20.8-4.4-21.2-3-20.4Z', lit)}${filled('M-2.8-20.4C-2.8-22.4-1-23.2 1-22.8C.8-21-.8-20-2.8-20.4Z', near)}<circle cx="4" cy="-16.6" r="3" fill="${warm}"/>
  ${filled('M-9.2-15.6H9.2C8.8-12.8 6-11.8 3.4-11.8H-3.4C-6-11.8-8.8-12.8-9.2-15.6Z', deep)}<rect x="-1.6" y="-12.4" width="3.2" height="2.4" fill="${deep}"/>
  ${filled('M-6-10.6H6Q7.2-10.6 7.4-9.4L8.6-1.2Q8.7 0 7.5 0H-7.5Q-8.7 0-8.6-1.2L-7.4-9.4Q-7.2-10.6-6-10.6Z', rim)}<circle cy="-5.3" r="4.1" fill="${lit}"/>${stroked('M0-5.3L1.9-7.6', warm, 1.2)}<circle cy="-5.3" r=".9" fill="${near}"/>`,
};

const pumpkin: SceneryObject = {
  width: 18,
  height: 14,
  draw: ({ near, deep, rim, warm }) => `${stroked('M0-10.4C-.2-12 .4-13 1.8-13.2', near, 1.8)}<ellipse cx="-5" cy="-5.4" rx="4" ry="5" fill="${warm}"/><ellipse cx="5" cy="-5.4" rx="4" ry="5" fill="${warm}"/>
  <ellipse cy="-5.5" rx="4.4" ry="5.5" fill="${warm}"/>${stroked('M-3.4-10C-5-7.4-5-3.4-3.4-.8M3.4-10C5-7.4 5-3.4 3.4-.8', deep, 1)}${stroked('M-7.2-7.4C-6.8-8.6-6.2-9.2-5.4-9.4', rim, 1)}`,
};

// ── Behind the bowl: a kitchen full of steam ──

/** Three bamboo steamers and their lid, one on the other. */
const steamers: SceneryObject = {
  width: 27,
  height: 31,
  draw: ({ near, deep, rim, lit, warm, glint }) => {
    const tier = (bottom: number) =>
      `<path d="M-12-${bottom + 5}H12V-${bottom}H-12Z" fill="${lit}"/>${stroked(`M-12.2-${round2(bottom + 5)}H12.2`, rim, 1.8)}${stroked(`M-1.4-${bottom + 3.4}V-${bottom + 1}M1.4-${bottom + 3.4}V-${bottom + 1}`, near, 1.1)}`;
    return `${tier(0)}${tier(5.8)}${tier(11.6)}${filled('M-12.6-17.6C-12-20.8-6-22.4 0-22.4C6-22.4 12-20.8 12.6-17.6Z', near)}${stroked('M-12.4-17.4H12.4', deep, 1.7)}<path d="M-2.4-22C-2.4-24.8 2.4-24.8 2.4-22" fill="none" stroke="${warm}" stroke-width="1.5"/>
    ${stroked('M-6.6-24.4C-8.6-26.4-4.6-28-6.6-30.2M6.6-24.4C4.6-26.4 8.6-28 6.6-30.2', glint, 1.5)}`;
  },
};

/** A jar with a spoon, a whisk and a spatula. */
const utensils: SceneryObject = {
  width: 18,
  height: 24,
  draw: ({ near, deep, rim, lit, warm }) => `${stroked('M-2.6-9L-5-15M0-9V-16M2.8-9L5-15.4', deep, 1.4)}<ellipse transform="translate(-6 -18.4) rotate(-20)" rx="2.6" ry="3.6" fill="${lit}"/>
  ${stroked('M0-16C-3.4-18-3-23.2 0-23.2C3-23.2 3.4-18 0-16ZM0-16V-23', rim, 1)}<path transform="translate(5.2 -15) rotate(20)" d="M-2 0V-6.4Q-2-7.4-1-7.4H1Q2-7.4 2-6.4V0Z" fill="${warm}"/>
  ${filled('M-6-10.6H6L5.2-1.2Q5.1 0 4 0H-4Q-5.1 0-5.2-1.2Z', near)}${filled('M2.4-10.6H6L5.2-1.2Q5.1 0 4 0H1.8Z', deep)}<rect x="-6.8" y="-11.6" width="13.6" height="2.4" rx="1.2" fill="${rim}"/>`,
};

/** Three steamed buns on a plate, each pinched together on top. */
const buns: SceneryObject = {
  width: 24,
  height: 11,
  draw: ({ near, deep, rim, lit }) => {
    const bun = (place: string, color: string) =>
      `<g transform="translate(${place})"><path d="M-5.2 0C-5.4-3-3.4-5-1.2-5.4Q0-7 1.2-5.4C3.4-5 5.4-3 5.2 0Z" fill="${color}"/>${stroked('M-.6-4.4Q-1.4-3.6-1.8-2.4M.6-4.4Q1.4-3.6 1.8-2.4', near, 1)}</g>`;
    return `${bun('0 -4.4', rim)}${bun('-5.7 -2.2', lit)}${bun('5.7 -2.2', lit)}${filled('M-11.8-2.6H11.8C11.4-1 8.8 0 6 0H-6C-8.8 0-11.4-1-11.8-2.6Z', deep)}`;
  },
};

// ── Heading icons ──

/** A carrot with its leaves; two short gaps are the rings on its skin. */
function carrotIcon(color: string, hole: string): string {
  const leaf = 'M0 0C-1.7-1.4-1.7-3.5 0-5.2C1.7-3.5 1.7-1.4 0 0Z';
  const leaves = [-42, 0, 42].map((degrees) => `<path transform="translate(0 -3.2) rotate(${degrees})" d="${leaf}"/>`).join('');
  return `<g transform="rotate(42) scale(.94)" fill="${color}"><path d="M-2.9-2.4C-2.9-4.2 2.9-4.2 2.9-2.4C2.9 1.6 1.3 6.4 0 8.2C-1.3 6.4-2.9 1.6-2.9-2.4Z"/>${leaves}${stroked('M-3.4 .4H-.9M2.6 3H.6', hole, 1.2)}</g>`;
}

/** A bowl with two chopsticks. */
const bowlIcon = (color: string) =>
  `${filled('M-6.2-.6H6.2C6.2 2.6 4.6 4.8 2.6 5.2V6.2H-2.6V5.2C-4.6 4.8-6.2 2.6-6.2-.6Z', color)}${stroked('M0-.8L4.6-6.4M2.6-.8L6.4-4.6', color, 1.2)}`;

// ── Bottom borders ──

/** How large an object of this size may be at the border's right end; 0 when it would be too small to recognize. */
function endSize({ tall, right, objectLeft }: BorderZone, width: number, height: number): number {
  const size = Math.min(1.1, tall / height, (right - objectLeft) / width);
  return size > 0.45 ? size : 0;
}

/** A basket of vegetables. It stands on (0, 0). */
const basket = ({ colors }: BorderContext) => `${stroked('M-8.6-8C-8.6-20 8.6-20 8.6-8', '#8C5230', 1.6)}
  <g transform="translate(-4.6 -7.4) rotate(-24) scale(.62)">${filled('M-4.4 0C-4.6-5.6-3.4-9 0-9C3.4-9 4.6-5.6 4.4 0Z', '#EE8434')}${filled('M0-8.4C-4.2-10-4.8-13-4-15.4C-2.4-15-1.6-14.2-1-13C-1-15.4-.6-16.8 0-17.8C.6-16.8 1-15.4 1-13C1.6-14.2 2.4-15 4-15.4C4.8-13 4.2-10 0-8.4Z', '#5F9440')}</g>
  <g transform="translate(3.6 -5) scale(.58)">${tomato(colors.bright)}</g>
  ${filled('M-10-8.4H10L8.4-1Q8.2 0 7.2 0H-7.2Q-8.2 0-8.4-1Z', '#C98A4B')}<g data-flat="1">${stroked('M-8.8-4.2H8.8', '#8C5230', 1)}<rect x="-10.8" y="-9.6" width="21.6" height="2.6" rx="1.3" fill="#8C5230"/></g>`;

/** Half a slice of orange on its cut side: the rind and four segments, as one path. */
function orangeSlice(x: number, ground: number, radius: number): string {
  const inside = radius * 0.84;
  const outside = radius * 0.74;
  const membrane = radius * 0.075; // half of it on either side of a cut
  const at = (angle: number, reach: number) => `${round2(x - reach * Math.cos(angle))} ${round2(ground - reach * Math.sin(angle))}`;
  const rind = `M${at(0, radius)}A${radius} ${radius} 0 0 1 ${at(Math.PI, radius)}L${at(Math.PI, inside)}A${round2(inside)} ${round2(inside)} 0 0 0 ${at(0, inside)}Z`;
  const slope = Math.asin(membrane / outside);
  const segments = [0, 1, 2, 3].map((i) => {
    const [from, to] = [(i * Math.PI) / 4, ((i + 1) * Math.PI) / 4];
    return `M${at((from + to) / 2, membrane / Math.sin(Math.PI / 8))}L${at(from + slope, outside)}A${round2(outside)} ${round2(outside)} 0 0 1 ${at(to - slope, outside)}Z`;
  });
  return rind + segments.join('');
}

/** Slices of orange on a line, and a basket at its end where there is room. */
function orangeSlices(context: BorderContext): string {
  const { colors, zone } = context;
  const { left, right, bottom } = zone;
  const end = endSize(zone, 22, 18);
  const length = right - end * 24 - left;
  const count = Math.max(1, Math.round(length / 23));
  const radius = round2(Math.min(6, zone.thin) - 1);
  const slices = Array.from({ length: count }, (_, i) => orangeSlice(left + (length / count) * (i + 0.5), bottom - 0.9, radius)).join('');
  const line = `<g data-flat="1">${stroked(`M${round2(left + 0.7)} ${round2(bottom - 0.65)}H${round2(right - 0.7)}`, colors.main, 1.3)}${filled(slices, colors.main)}</g>`;
  return end ? `${line}<g transform="translate(${round2(right - 11 * end)} ${round2(bottom)}) scale(${round2(end)})">${basket(context)}</g>` : line;
}

/** The bowl at the end of the long noodle, which climbs in over the rim. The bowl stands on (0, 0). */
const smallBowl = ({ colors }: BorderContext) => `${stroked('M2-9L10.4-16.6M5-8.6L12.4-14.2', colors.chart2, 1.4)}
  <path data-flat="1" d="M-7.6-8C-8.4-11-4.6-12.8-2.6-11.8C-1-13.6 3-13.4 4-11.6C6.4-12.2 8.2-10 7.4-8Z" fill="${colors.main}"/>${stroked('M-4-9C-4.2-10.8-1.8-11.4-.6-10.2M1-9C.8-11 3.6-11.8 5-10', mix(colors.main, colors.dark, 0.3), 0.7)}
  <rect data-flat="1" x="-4.4" y="-2" width="8.8" height="2" rx=".6" fill="${mix(colors.chart, colors.dark, 0.4)}"/>${filled('M-9.4-9H9.4C9.4-4 6.6-1.2 3.6-1.2H-3.6C-6.6-1.2-9.4-4-9.4-9Z', colors.chart)}`;

/** One long noodle that lies in loops and ends in a bowl. */
function longNoodle(context: BorderContext): string {
  const { colors, zone } = context;
  const { left, right, bottom } = zone;
  const width = 1.4;
  const size = (Math.min(6, zone.thin) - width) / 4.6;
  const end = endSize(zone, 27, 17.4);
  const base = round2(bottom - width / 2);
  const length = right - end * 27 - left;
  const count = Math.max(1, Math.round(length / 24));
  const loop = `c${[5.4, 0, 7.6, -1.6, 7.6, -3.1, 0, -2.1, -4.8, -2.1, -4.8, 0, 0, 1.5, 2.2, 3.1, 7.6, 3.1].map((value) => round2(value * size)).join(' ')}`;
  const loops = Array.from({ length: count }, (_, i) => `H${round2(left + (length / count) * (i + 0.5) - 5.2 * size)}${loop}`).join('');
  const start = `M${round2(left + width / 2)} ${base}${loops}`;
  if (!end) return stroked(`${start}H${round2(right - width / 2)}`, colors.main, width);
  const inBowl = (x: number, y: number) => `${round2(right - 13.2 * end + x * end)} ${round2(bottom + y * end)}`;
  const climb = `H${round2(right - 26.4 * end)}C${inBowl(-9, -0.7)} ${inBowl(-13.4, -11.6)} ${inBowl(-5.6, -10)}`;
  return `${stroked(start + climb, colors.main, width)}<g transform="translate(${inBowl(0, 0)}) scale(${round2(end)})">${smallBowl(context)}</g>`;
}

export const foodMore: MoreDrawings = {
  subjects: [
    {
      name: 'Avocado',
      coat: { onLight: '#C4DC58', onDark: '#C4DC58', closeup: '#C4DC58' },
      standing: { outline: [[-18.6, -68, 7.6, -61], [-22.4, -61.6, 13.6, -49], [-24.8, -49.4, 19.6, -39], [-27.8, -39.6, 27.4, 0]], draw: standingAvocado },
      closeup: { outline: [[-28.6, -77.6, 6.4, -69], [-33.2, -69, 15, -53], [-35.2, -53, 24, -40], [-38.8, -40.6, 37.8, 0]], draw: largeAvocado, drawFront: tomatoBeforeLine },
    },
    {
      name: 'Bowl of noodles',
      coat: { onLight: 'chart', onDark: '#3FA091', closeup: 'chart' },
      standing: { outline: [[34.8, -62.6, 41.2, -58], [3.8, -58.6, 45.2, -52], [-24.6, -52, 40.4, -46], [-32, -46, 32, 0]], draw: bowl },
      closeup: { outline: [[45.4, -83, 54.4, -77], [1.6, -77.2, 60.2, -69], [-38.8, -69.6, 56.6, -59], [-49.6, -59.6, 41.6, 0]], draw: largeBowl },
    },
    ...foodSubjects,
  ],
  sceneries: [
    { far: 'roofs', near: 'hills', specks: 'leaves', farHeight: 0.42, nearHeight: 0.18, objects: [marketStall, scales, pumpkin] },
    { far: 'clouds', near: 'hills', specks: 'bubbles', farHeight: 0.5, nearHeight: 0.16, objects: [steamers, utensils, buns] },
  ],
  headingIcons: [carrotIcon, bowlIcon],
  bottomBorders: [orangeSlices, longNoodle],
  doubles: [[3, 0]], // the bread
};
