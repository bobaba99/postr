/** Food and drink: a steaming mug with a face, and an apple beside it. */
import { WHITE, contrast, luminance, mix, shadingFor } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { filled, round2 } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, SceneryTones, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#E9B78C', dark: '#3B1D12', night: '#3B1D12', bright: '#D9583B', chart: '#1F6B62', chart2: '#A8322A',
};
const APPLE_GREEN = '#9DB548';

/** A bar with rounded corners, as path data, so that several can share one shape. */
function roundedBar(x: number, y: number, width: number, height: number): string {
  const r = Math.min(width, height) / 2;
  const across = round2(width - 2 * r);
  const down = round2(height - 2 * r);
  return `M${round2(x + r)} ${round2(y)}h${across}a${r} ${r} 0 0 1 ${r} ${r}v${down}a${r} ${r} 0 0 1-${r} ${r}h-${across}a${r} ${r} 0 0 1-${r}-${r}v-${down}a${r} ${r} 0 0 1 ${r}-${r}z`;
}

// ── The mug and the apple, standing and in Close-up ──

/** White on a colored banner, warm and pale on a dark one, a light gray-brown on pale ones and on white paper. */
function steamColor({ colors, behind }: DrawContext): string {
  if (luminance(behind) < 0.3) return mix(colors.main, WHITE, 0.3);
  if (contrast(WHITE, behind) >= 1.15) return WHITE;
  return mix(mix(colors.main, colors.dark, 0.2), WHITE, 0.42);
}

/** Two wisps, thin at both ends. */
const steam = (context: DrawContext) =>
  `<g data-flat="1" fill="${steamColor(context)}"><path d="M.6 .4C-4-3.4-4.2-7.4-.8-10.6C1.8-13 2.2-15.8 1-19.6C5.2-16.2 5.6-12.2 2.6-8.8C.4-6.2-.6-3.4 .6 .4Z"/><path transform="translate(-1.2 1.7)" d="M7.4-1.6C4.4-4.2 4.6-6.6 6.6-8.6C8.2-10.2 8.4-11.8 7.8-14C10.6-11.8 10.8-9.2 8.8-7C7.4-5.4 6.8-3.8 7.4-1.6Z"/></g>`;

/** The mug with its steam and its face. Its handle is a full loop on the title's side. */
function mug(context: DrawContext): string {
  const { colors, body, line } = context;
  const [lit, shaded] = shadingFor(colors)(body);
  const leftLight = lit
    ? filled('M-16.8-36C-16.8-31-17.8-27.4-17.8-21.8C-17.8-13.6-15.2-6.6-11.2-2.8C-13.6-7.6-15-14.2-15-21.8C-15-27.4-14.2-31-14.2-36Z', lit)
    : '';
  const rightShade = shaded
    ? filled('M20.8-36C20.8-31 21.8-27.4 21.8-21.8C21.8-9.6 16 0 8.6 0H-2C8.8-1.4 17.2-9.4 17.4-21.8C17.4-27.4 16.8-31 16.8-36Z', shaded)
    : '';
  const coffee = mix(colors.dark, colors.main, 0.2);
  // on a mug that is nearly white itself, tinted eyeballs still show
  const eyeColors = { pupil: colors.dark, white: luminance(body) > 0.8 ? mix(colors.main, WHITE, 0.72) : WHITE };
  return `<path d="M-13-34.4C-25-37.8-32.4-30.8-30.2-20.8C-28.4-12.4-20-9.4-10-11.2L-11-17.6C-18-16.4-22.8-17.8-24-22.4C-25.2-27.4-21.2-30.6-13-28.4Z" fill="${body}"/>
  <g data-flat="1"><path d="M-16.8-36C-16.8-31-17.8-27.4-17.8-21.8C-17.8-9.6-12 0-4.6 0H8.6C16 0 21.8-9.6 21.8-21.8C21.8-27.4 20.8-31 20.8-36Z" fill="${body}"/>
  ${leftLight}${rightShade}</g>
  <ellipse cx="2" cy="-36" rx="18.8" ry="3.7" fill="${body}"/><ellipse data-flat="1" cx="2" cy="-36" rx="16.2" ry="2.3" fill="${coffee}" stroke="${WHITE}" stroke-width=".9"/>
  <g transform="translate(10.6 -36.4)">${steam(context)}</g>${eyes(1.2, -20.2, 12.6, 16.4, eyeColors)}${smile(0, -9.4, 6.6, line)}`;
}

/** An apple with its middle at (x, y): green, or red beside a mug that is as light as the green. */
function apple({ colors, body }: DrawContext, x: number, y: number, size: number): string {
  const skin = contrast(APPLE_GREEN, body) < 1.3 ? colors.chart2 : APPLE_GREEN;
  const fruit = filled('M0-9.4C2.6-11.6 8.6-12 11-7.4C13.4-2.4 9.6 8.6 4.6 9.6C2.6 10 1.4 9 0 9C-1.4 9-2.6 10-4.6 9.6C-9.6 8.6-13.4-2.4-11-7.4C-8.6-12-2.6-11.6 0-9.4Z', skin);
  const stem = `<path d="M0-8.6C-.2-11-.8-13-2.2-14.6" fill="none" stroke="${colors.dark}" stroke-width="2" stroke-linecap="round"/>`;
  const leaf = filled('M1-11.4C2-15.8 6-18 11-17.4C10.4-13 6.4-10.4 1-11.4Z', colors.chart);
  return `<g transform="translate(${x} ${y}) scale(${size})">${fruit}${stem}${leaf}</g>`;
}

const mugWithApple = (context: DrawContext) => `<g>${mug(context)}${apple(context, 15.7, -5.3, 0.55)}</g>`;

const CLOSEUP_SIZE = 1.25;
/** The mug sinks this far below the line, in its own units; its smile stays above. */
const CLOSEUP_SINKS = 4.8;

/** The same mug, nearer. It stops at the upper edge of the line under the title, so the line stays whole. */
function largeMug(context: DrawContext): string {
  const lineTop = round2(-0.9 / context.scale);
  const place = `translate(0 ${CLOSEUP_SINKS * CLOSEUP_SIZE}) scale(${CLOSEUP_SIZE})`;
  return `<g style="clip-path:path('M-80-80H80V${lineTop}H-80Z') view-box"><g transform="${place}">${mug(context)}</g></g>`;
}

const appleBeforeLine = (context: DrawContext) => apple(context, 19.8, -3.6, 0.69);

// ── Heading icon and bottom border ──

/** A fork with four short tines on a broad neck, and a spoon. */
function forkAndSpoon(color: string): string {
  const tines = [-5.8, -4.3, -2.8, -1.3].map((x) => roundedBar(x, -5.8, 0.95, 3.6)).join('');
  const forkNeck = 'M-5.8-3.2H-.35V-2.4C-.35-.4-2.2-.3-2.2 1.2V4.9A.875 .875 0 0 1-3.95 4.9V1.2C-3.95-.3-5.8-.4-5.8-2.4Z';
  const spoonHandle = 'M2.5-.4H4.25V4.9A.875 .875 0 0 1 2.5 4.9Z';
  return `${filled(`${tines}${forkNeck}${spoonHandle}`, color)}<ellipse cx="3.375" cy="-2.8" rx="2.3" ry="3" fill="${color}"/>`;
}

/** One grain as path data: pointed at both ends, turned by `degrees` around its near end at (x, y). */
export function grain(x: number, y: number, degrees: number, length: number, bulge: number): string {
  const angle = (degrees * Math.PI) / 180;
  const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  const at = (along: number, aside: number) =>
    `${round2(x + along * cosine - aside * sine)} ${round2(y + along * sine + aside * cosine)}`;
  const upperSide = `C${at(length * 0.2, -bulge)} ${at(length * 0.7, -bulge)} ${at(length, 0)}`;
  const lowerSide = `C${at(length * 0.7, bulge)} ${at(length * 0.2, bulge)} ${at(0, 0)}`;
  return `M${at(0, 0)}${upperSide}${lowerSide}Z`;
}

/** An ear of wheat that starts at x: three pairs of grains and one at the tip. `size` 1 = 6 units tall. */
function wheatEar(x: number, middle: number, size: number): string {
  const pairs = [0, 3.7, 7.4].flatMap((along) => {
    const start = round2(x + along * size);
    return [
      grain(start, middle - 0.3 * size, -28, 4.2 * size, 1.3 * size),
      grain(start, middle + 0.3 * size, 28, 4.2 * size, 1.3 * size),
    ];
  });
  const tip = grain(round2(x + 10.6 * size), middle, 0, 5 * size, 1.4 * size);
  return `${pairs.join('')}${tip}`;
}

/** The stalk leaves the long line, rises to the ear's middle and runs through it. */
function wheatStalk(x: number, middle: number, line: number, size: number): string {
  const at = (along: number) => round2(x + along * size);
  return `M${at(-11)} ${line}C${at(-6)} ${line} ${at(-5)} ${middle} ${at(0)} ${middle}H${at(11)}`;
}

const cookingPot = ({ dark, bright }: LookColors) =>
  `<path d="M-7.6-6.8H-9.6M7.6-6.8H9.6" stroke="${dark}" stroke-width="2" stroke-linecap="round"/><path d="M-8-9H8V-2.4Q8 0 5.6 0H-5.6Q-8 0-8-2.4Z" fill="${bright}"/><path d="M-7.4-10.4C-6-13 6-13 7.4-10.4Z" fill="${bright}"/>${filled(roundedBar(-8.8, -10.6, 17.6, 1.9), dark)}<circle cy="-13.3" r="1.4" fill="${dark}"/>`;

/** Below this size the pot is too small to recognize, and the wheat takes its room. */
const SMALLEST_POT = 0.4;

/** Ears of wheat on a long line, and a small cooking pot at its end where there is room. */
function wheatBorder({ colors, zone }: BorderContext): string {
  const { left, right, bottom, thin, tall, objectLeft } = zone;
  const potRoom = Math.min(1, tall / 15, (right - objectLeft) / 21.6);
  const potSize = potRoom > SMALLEST_POT ? potRoom : 0;
  const wheatEnd = potSize ? right - 22 * potSize : right;
  const size = Math.min(6, thin) / 6;
  const count = Math.max(1, Math.round((wheatEnd - left) / 32));
  const step = (wheatEnd - left) / count;
  const line = round2(bottom - 0.65);
  const middle = round2(bottom - 3.55 * size);
  const starts = Array.from({ length: count }, (_, i) => left + step * (i + 0.5) - 3 * size);
  const stalks = starts.map((x) => wheatStalk(x, middle, line, size)).join('');
  const ears = starts.map((x) => wheatEar(x, middle, size)).join('');
  const wheat =
    `<path d="M${round2(left + 0.7)} ${line}H${round2(right - 0.7)}" stroke="${colors.main}" stroke-width="1.3" stroke-linecap="round"/>` +
    `<path d="${stalks}" fill="none" stroke="${colors.main}" stroke-width="${round2(0.85 * size)}"/>${filled(ears, colors.main)}`;
  if (!potSize) return wheat;
  const place = `translate(${round2(right - 10.4 * potSize)} ${round2(bottom)}) scale(${round2(potSize)})`;
  return `${wheat}<g transform="${place}">${cookingPot(colors)}</g>`;
}

// ── The small world behind the title: a kitchen ──

/** The shaded side of a pale thing. At night the deep tone would swallow it, so the lit-edge tone steps in. */
const shadedSide = ({ deep, rim }: SceneryTones) => (luminance(deep) < 0.03 ? rim : deep);

/** An enamel kettle: pale, with a warm handle and knob. */
const kettle: SceneryObject = {
  width: 28,
  height: 28.4,
  gap: 4.5,
  draw: (tones) => {
    const { lit, warm, glint } = tones;
    const shade = shadedSide(tones);
    return `<path d="M-9.4-12C-13.6-31.6 8.8-31.6 4.6-12" fill="none" stroke="${warm}" stroke-width="2.4" stroke-linecap="round"/><path d="M5-10.4C8.4-10.4 9.2-13 9.8-17.2L13.8-16.4C13.8-9.6 11.6-3.4 4.6-2Z" fill="${lit}"/>
  <path d="M-11.2 0C-14.6-4.8-14-12-8.2-15.6H3.4C9.2-12 9.8-4.8 6.4 0Z" fill="${lit}"/><path d="M.4-15.6H3.4C9.2-12 9.8-4.8 6.4 0H3.2C6.6-5 6-11.6 .4-15.6Z" fill="${shade}"/>
  ${filled(roundedBar(-9.6, -17, 14.4, 2.6), shade)}<circle cx="-2.4" cy="-19" r="2.1" fill="${warm}"/><path d="M-11-4.4C-11.4-7.4-10.4-10.4-8.2-12.2" fill="none" stroke="${glint}" stroke-width="1.6" stroke-linecap="round"/>`;
  },
};

/** A bowl with a pear and an apple. */
const fruitBowl: SceneryObject = {
  width: 23,
  height: 20,
  gap: 4.5,
  draw: (tones) => {
    const { rim, lit, warm } = tones;
    const shade = shadedSide(tones);
    const rimAndFoot = `${roundedBar(-11.4, -10.6, 22.8, 2.6)}${roundedBar(-4.8, -1.6, 9.6, 1.6)}`;
    return `<path d="M5-18.4C6.9-18.4 7.3-16.6 7.6-14.9C8-12.9 9.9-11.9 9.9-9H.1C.1-11.9 2-12.9 2.4-14.9C2.7-16.6 3.1-18.4 5-18.4Z" fill="${lit}"/><path d="M5-17.6C4.9-18.4 5.1-18.9 5.7-19.3" fill="none" stroke="${shade}" stroke-width="1.2" stroke-linecap="round"/><path d="M-5.6-16C-4.2-17.2-.4-17.2 .6-14C1.2-11.6-.4-8-2.6-7.4H-8.5C-10.8-8.6-12-12-11-14.4C-10-17-7.2-17.2-5.6-16Z" fill="${warm}"/><path d="M-5.6-15.8C-5.4-18.6-3.6-20-.8-19.8C-1-17.2-2.8-15.8-5.6-15.8Z" fill="${lit}"/>
  <path d="M-10.6-9.4H10.6C10.4-3.8 6.8-.8 3.6-.8H-3.6C-6.8-.8-10.4-3.8-10.6-9.4Z" fill="${lit}"/><path d="M4.4-9.4H10.6C10.4-3.8 6.8-.8 3.6-.8H-.4C3-2.4 4.6-5.6 4.4-9.4Z" fill="${shade}"/>${filled(rimAndFoot, rim)}`;
  },
};

/** A loaf of bread with its cut side to the light. */
const bread: SceneryObject = {
  width: 20,
  height: 12.4,
  draw: ({ rim, near, lit, warm }) => `<path d="M-4-12.4H6C10.4-12.4 10.8-7.6 8.6-6.8V-1Q8.6 0 7.6 0H-4Z" fill="${rim}"/><path d="M1.6-11.8C3-10.8 3.6-9.6 3.6-8.4M5.4-11.6C6.8-10.6 7.4-9.6 7.4-8.4" fill="none" stroke="${near}" stroke-width="1.1" stroke-linecap="round"/>
  <path d="M-8 0Q-9 0-9-1V-6.6C-10.9-7.6-10.2-12.4-6.4-12.4H-2.6C1.4-12.4 2.2-7.6 0-6.6V-1Q0 0-1 0Z" fill="${warm}"/><path d="M-7.6-1.4V-7.4C-9.4-8-8.8-11-6.2-11H-2.8C-.2-11 .4-8-1.4-7.4V-1.4Z" fill="${lit}"/>`,
};

export const food: Topic = {
  id: 'food',
  seed: 'coffee',
  colors: COLORS,
  coat: { onLight: 'bright', onDark: 'bright', closeup: 'bright' },
  standing: {
    outline: [[7.6, -56.2, 19.8, -39.8], [-30.6, -39.9, 21.8, 0]],
    draw: mugWithApple,
  },
  closeup: {
    outline: [[9.4, -64.2, 24.8, -43.8], [-38.3, -43.9, 27.6, 0]],
    largest: 1.15,
    draw: largeMug,
    drawFront: appleBeforeLine,
  },
  scenery: { far: 'hills', near: 'hills', specks: 'dots', farHeight: 0.5, nearHeight: 0.14, objects: [kettle, fruitBowl, bread] },
  headingIcon: forkAndSpoon,
  bottomBorder: wheatBorder,
};
