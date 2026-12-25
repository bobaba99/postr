/** More chemistry: a water molecule that stands on its two hydrogens, and a Bunsen burner with a calm flame. */
import { WHITE, mix, shadingFor, visibleOnPaper } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject } from '../../drawing/types';
import { chemistrySubjects } from './chemistrySubjects';

const HALF_ANGLE = 104.5 / 2; // degrees: the two bonds of water are 104.5 apart

interface Water {
  oxygen: number;
  hydrogen: number;
  /** From middle to middle. */
  bond: number;
  stick: number;
}

interface WaterColors {
  oxygen: string;
  hydrogen: string;
  stick: string;
}

/** Where a hydrogen lies, `degrees` away from straight down. */
const below = (bond: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return [round2(bond * Math.sin(angle)), round2(bond * Math.cos(angle))] as const;
};

/** Around the middle of its oxygen; `turned` counts from standing on both hydrogens. */
function water({ oxygen, hydrogen, bond, stick }: Water, colors: WaterColors, turned = 0): string {
  const [[leftX, leftY], [rightX, rightY]] = [below(bond, turned - HALF_ANGLE), below(bond, turned + HALF_ANGLE)];
  const sticks = stroked(`M${leftX} ${leftY}L0 0L${rightX} ${rightY}`, colors.stick, stick);
  const hydrogens = `<circle cx="${leftX}" cy="${leftY}" r="${hydrogen}"/><circle cx="${rightX}" cy="${rightY}" r="${hydrogen}"/>`;
  return `${sticks}<g fill="${colors.hydrogen}">${hydrogens}</g><circle r="${oxygen}" fill="${colors.oxygen}"/>`;
}

const at = (x: number, y: number, inner: string) => `<g transform="translate(${round2(x)} ${round2(y)})">${inner}</g>`;

const gaze = ({ colors }: DrawContext) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

const STANDING: Water = { oxygen: 21.5, hydrogen: 10.5, bond: 37.5, stick: 7.4 };
const LARGE: Water = { oxygen: 30.5, hydrogen: 14.5, bond: 52, stick: 10 };
const SMALL: Water = { oxygen: 2.7, hydrogen: 1.75, bond: 4.4, stick: 1.6 };

/** A second, small molecule hangs in the outer margin, held by a hydrogen bond: the dots from the right hydrogen to its oxygen. */
function hangingWater({ body, colors, reach, hang }: DrawContext, { bond, hydrogen }: Water): string {
  const [x, y] = [reach - 1.25, Math.min(13, hang - 7.2)];
  const [fromX, fromY] = [below(bond, HALF_ANGLE)[0], -hydrogen];
  const dotAt = (dotY: number) => `<circle cx="${round2(fromX + ((x - fromX) * (dotY - fromY)) / (y - fromY))}" cy="${round2(dotY)}" r=".95"/>`;
  const last = y - SMALL.oxygen - 1.7;
  const dots = last > 4.6 ? [2.3, (2.3 + last) / 2, last] : [2.3];
  const small = water(SMALL, { oxygen: visibleOnPaper(body), hydrogen: colors.main, stick: colors.dark }, 75);
  return `<g data-flat="1"><g fill="${colors.dark}">${dots.map(dotAt).join('')}</g>${at(x, y, small)}</g>`;
}

function standingWater(context: DrawContext): string {
  const { body, line, onDark, colors } = context;
  const hydrogen = onDark ? mix(colors.main, WHITE, 0.6) : WHITE;
  const stick = onDark ? mix(colors.main, colors.dark, 0.2) : colors.dark;
  const y = round2(-below(STANDING.bond, HALF_ANGLE)[1] - STANDING.hydrogen);
  const cheeks = `<g fill="${mix(body, '#c2185b', 0.32)}" data-flat="1"><ellipse cx="-15" cy="${y + 7.6}" rx="3" ry="2"/><ellipse cx="14" cy="${y + 7.6}" rx="3" ry="2"/></g>`;
  return `${hangingWater(context, STANDING)}${at(0, y, water(STANDING, { oxygen: body, hydrogen, stick }))}
  ${cheeks}${eyes(0, y - 1, 13.8, 18.6, gaze(context))}${smile(0.2, y + 8.6, 8, line)}`;
}

function largeWater(context: DrawContext): string {
  const { body, line, colors } = context;
  const y = round2(-below(LARGE.bond, HALF_ANGLE)[1] - LARGE.hydrogen);
  const cheeks = `<g fill="${mix(body, '#c2185b', 0.32)}" data-flat="1"><ellipse cx="-21.4" cy="${y + 10.8}" rx="4.2" ry="2.8"/><ellipse cx="20" cy="${y + 10.8}" rx="4.2" ry="2.8"/></g>`;
  return `${at(0, y, water(LARGE, { oxygen: body, hydrogen: mix(colors.main, WHITE, 0.4), stick: colors.dark }))}
  ${cheeks}${eyes(0, y - 1.4, 19.4, 26.2, gaze(context))}${smile(0.2, y + 12.2, 11.4, line)}`;
}

// ── The Bunsen burner ──

/** Two licks: with one it would be a drop as soon as someone paints it blue. */
const FLAME =
  'M0-23.6C-13.5-23.6-20-32-20-42C-20-55.5-5.8-59.6-4.3-73.6Q-4-76-2-74.4C5.6-68.6 10.6-61.6 12.6-54.6' +
  'C14.4-56.4 15.2-58.8 15.3-61.4Q15.5-63.4 16.8-61.8C19.4-57 21-49.6 21-42C21-32 13.5-23.6 0-23.6Z';
const INNER_FLAME = 'M0-25C-9-25-13.8-31-13.8-38C-13.8-46.4-4.6-49.4-3-58.2Q-2.6-60-1-58.8C6-53.4 14.2-46.4 14.2-38C14.2-31 9-25 0-25Z';

const burnerParts = (metal: string, barrel: string) =>
  `<rect x="3.6" y="-10.4" width="7.4" height="4.6" rx="1.2" fill="${metal}"/>
  <rect x="-4.2" y="-23" width="8.4" height="10" fill="${barrel}"/><rect x="-6" y="-15.4" width="12" height="11" rx="1" fill="${metal}"/><ellipse cx="-1" cy="-11" rx="1.6" ry="2.2" fill="${barrel}"/>
  <path d="M-15.8 0Q-17 0-17-1.4C-17-4.6-11-6-6.4-6.8H6.4C11-6 17-4.6 17-1.4Q17 0 15.8 0Z" fill="${metal}"/>
  <rect x="-6.2" y="-25.2" width="12.4" height="3.8" rx="1.9" fill="${metal}"/>`;

/** The gas hose lies along the ledge and hangs in the outer margin, down to its tap. Yellow marks gas, and a lever in line with the pipe means open. */
function hose({ reach, hang, colors, onDark }: DrawContext): string {
  const x = round2(reach + 1.2); // a little farther out, because the lever needs room beside the first heading
  const end = round2(Math.max(3, Math.min(21, hang) - 8.6));
  const color = onDark ? mix(colors.main, colors.dark, 0.2) : colors.chart;
  const tap = `${filled('M-1.6-1H1.6V1.4H2.4V6.6H1.6V8.6H-1.6V6.6H-2.4V1.4H-1.6Z', colors.dark)}${stroked('M-2 4H-4', colors.dark, 1.5, 'butt')}${stroked('M-4.1 1.6V6.6', '#ffb81c', 1.8)}`;
  return `${stroked(`M9-8.1C15-8.1 14-2.1 21-2.1H${round2(x - 5)}Q${x}-2.1 ${x} 3V${end}`, color, 4, 'butt')}<g data-flat="1" transform="translate(${x} ${end})">${tap}</g>`;
}

function burner(context: DrawContext): string {
  const { body, line, onDark, colors } = context;
  const metal = onDark ? mix(colors.main, colors.dark, 0.2) : colors.dark;
  const barrel = onDark ? mix(colors.main, WHITE, 0.45) : mix(colors.main, colors.dark, 0.42);
  return `<path d="${FLAME}" fill="${body}"/><path d="${INNER_FLAME}" fill="${mix(body, '#fff0b0', 0.62)}" data-flat="1"/>
  ${burnerParts(metal, barrel)}
  ${eyes(0, -40.6, 13.2, 17.4, gaze(context))}${smile(0.2, -31.8, 7.4, line)}`;
}

const standingBurner = (context: DrawContext) => hose(context) + burner(context);

/** The same flame, half as large again; the line cuts through the burner's tube. */
const largeBurner = (context: DrawContext) => `<g transform="translate(0 24) scale(1.42)">${burner(context)}</g>`;

// ── The first small world: a separating funnel, a crystal lattice, a mortar ──

/** A funnel with two layers: the lighter one floats, the heavier one is let out below. */
const separatingFunnel: SceneryObject = {
  width: 25,
  height: 32,
  draw: ({ rim, lit, near, deep, warm }) => `${filled('M-12.4 0V-1.2Q-12.4-2.4-11.2-2.4H11.2Q12.4-2.4 12.4-1.2V0Z', rim)}${stroked('M-9.6-30.6V-2M-9.6-19H-3', rim, 2.2)}
  ${filled('M1.4-30H5.2V-28.4C8.8-27.6 11.2-25.2 11.2-21.8C11.2-17.8 7-15.8 4.6-12.8V-8.8H2V-12.8C-.4-15.8-4.6-17.8-4.6-21.8C-4.6-25.2-2.2-27.6 1.4-28.4Z', lit)}
  ${filled('M-3-23.2H9.6C9.8-21.6 9.4-20.4 8.4-19.2H-1.8C-2.8-20.4-3.2-21.6-3-23.2Z', warm)}${filled('M-1.8-19.2H8.4C7-17.4 4.6-16 3.3-14C2-16-.4-17.4-1.8-19.2Z', near)}
  ${stroked('M-4-19H10.8', rim, 2)}${stroked('M.2-12.2H6.4', deep, 1.9)}${filled('M1-32H5.6L4.8-29.4H1.8Z', deep)}
  ${filled('M-2.6-8H9.2V-3.8Q9.2-2.2 7.6-2.2H-1Q-2.6-2.2-2.6-3.8Z', lit)}${filled('M-1.3-5.4H7.9V-4.2Q7.9-3.4 7.1-3.4H-.5Q-1.3-3.4-1.3-4.2Z', near)}`,
};

/** A cube of table salt: small ions and large ones take turns. */
const saltLattice: SceneryObject = {
  width: 22,
  height: 21.4,
  draw: ({ rim, lit, warm }) => {
    const [side, right, up] = [11.6, 5.8, 4.6];
    const [x, y] = [-8.7, -3.2];
    const square = `h${side}v${-side}h${-side}Z`;
    const back = `l${right} ${-up}`;
    const edges = `M${x} ${y}${square}M${x + right} ${y - up}${square}M${x} ${y}${back}M${x + side} ${y}${back}M${x} ${y - side}${back}M${x + side} ${y - side}${back}`;
    const ions = [1, 0].flatMap((depth) => [0, 1].flatMap((column) => [0, 1].map((row) => {
      const isLarge = (depth + column + row) % 2 === 0;
      const [ionX, ionY] = [x + column * side + depth * right, y - row * side - depth * up];
      return `<circle cx="${round2(ionX)}" cy="${round2(ionY)}" r="${(isLarge ? 3.2 : 2) - depth * 0.3}" fill="${isLarge ? lit : warm}"/>`;
    })));
    return stroked(edges, rim, 1.4) + ions.join('');
  },
};

const mortar: SceneryObject = {
  width: 17,
  height: 14,
  draw: ({ rim, lit, warm }) => `${stroked('M1-6.4L6.5-11.9', warm, 3.2)}
  ${filled('M-7-8.4H7C7-4.6 5.2-2.6 2.8-1.9L4.4 0H-4.4L-2.8-1.9C-5.2-2.6-7-4.6-7-8.4Z', lit)}${filled('M4.2-8.4H7C7-4.6 5.2-2.6 2.8-1.9L4.4 0H1.6L.4-1.9C2.8-2.8 4.2-5 4.2-8.4Z', rim)}
  ${stroked('M-7.4-8.6H7.4', rim, 2.1)}`,
};

/** Benzene as chemists write it: six carbons in a ring, every second bond double. */
const benzene: SceneryObject = {
  width: 14,
  height: 14,
  draw: ({ lit }) => {
    const corner = (radius: number, i: number) => `${round2(radius * Math.sin((i * Math.PI) / 3))} ${round2(-radius * Math.cos((i * Math.PI) / 3))}`;
    const ring = `M${[0, 1, 2, 3, 4, 5].map((i) => corner(6.4, i)).join('L')}Z`;
    const second = [0, 2, 4].map((i) => `M${corner(3.9, i + 0.1)}L${corner(3.9, i + 0.9)}`).join('');
    return stroked(ring + second, lit, 1.4);
  },
};

// ── The second small world: a still over a flame ──

const still: SceneryObject = {
  width: 36,
  height: 30,
  draw: ({ rim, lit, near, deep, warm }) => `${stroked('M-15.6 0L-13.4-9.4H-3.8L-1.6 0', rim, 1.9)}${filled('M-11.8 0L-10.4-2.6H-6.8L-5.4 0Z', deep)}
  ${stroked('M-8.6-26.4L11-13V-9.6', lit, 2.4)}${filled('M-10-29H-7.2V-20.6A6.2 6.2 0 1 1-10-20.6Z', lit)}${filled('M-13.4-15.6H-3.8A4.9 4.9 0 0 1-13.4-15.6Z', near)}
  ${stroked('M-1.6-21.8L-.2-25M5.6-16.8L4.2-13.6', near, 1.7)}${stroked('M-3.6-23L7.2-15.6', near, 5)}${stroked('M-3.6-23L7.2-15.6', lit, 1.5)}${stroked('M-10.6-29H-6.6', deep, 1.9)}
  ${filled('M9.2-10.6H12.8V-8.8A4.6 4.6 0 1 1 9.2-8.8Z', lit)}${filled('M7.4-4.8H14.6A3.7 3.7 0 0 1 7.4-4.8Z', warm)}<path transform="translate(-8.6 1.8) scale(.17)" d="${FLAME}" fill="${warm}"/>`,
};

/** A squeeze bottle for distilled water, with its long bent spout. */
const washBottle: SceneryObject = {
  width: 19,
  height: 22,
  draw: ({ rim, lit, near, warm }) => `${stroked('M3.4-15V-17C3.4-20.4 1.6-21.6-1-20.6L-8.4-16.6', rim, 1.7)}
  ${filled('M-3.2-9.4C-3.2-11.6-1.6-12.4 0-13.2H6.8C8.4-12.4 10-11.6 10-9.4V-2Q10 0 8 0H-1.2Q-3.2 0-3.2-2Z', lit)}${filled('M-1.8-7.4H8.6V-2.4Q8.6-1.4 7.6-1.4H-.8Q-1.8-1.4-1.8-2.4Z', near)}
  ${stroked('M3.4-12V-3', rim, 1.2)}${filled('M1.2-16.4H5.6L7.4-12.6H-.6Z', warm)}`,
};

const crystals: SceneryObject = {
  width: 18,
  height: 14,
  draw: ({ rim, lit, near, warm }) => `${filled('M-6.4-1L-8.4-6.6L-6-9.2L-2.8-7.6L-.6-1Z', rim)}${filled('M-4.4-1L-6-9.2L-2.8-7.6L-.6-1Z', near)}${filled('M1.6-1L4-6.2L7-7L8.2-4.2L6.2-1Z', lit)}${filled('M4.4-1L7-7L8.2-4.2L6.2-1Z', rim)}
  ${filled('M-3.6-1V-10.6L-.4-14L3.2-10.4V-1Z', lit)}${filled('M.6-1V-10L-.4-14L3.2-10.4V-1Z', warm)}${stroked('M-7.6-1H7.6', rim, 2)}`,
};

/** The gas in the burner's hose: one carbon, four hydrogens at the corners of a tetrahedron. */
const methane: SceneryObject = {
  width: 15,
  height: 14,
  draw: ({ rim, lit, warm }) => `${stroked('M0 0V-5.4M0 0L-5.5 1.2M0 0L4.4 .1M0 0L1.6 4.3', rim, 1.7)}
  <circle cx="4.6" cy=".1" r="1.8" fill="${lit}"/><circle r="3" fill="${warm}"/><g fill="${lit}"><circle cy="-5" r="1.9"/><circle cx="-5.3" cy="1.2" r="2.1"/><circle cx="1.7" cy="4.4" r="2.4"/></g>`,
};

// ── Heading icons ──

const circles = (list: readonly (readonly [number, number, number])[], color: string) =>
  `<g fill="${color}">${list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;

/** A ring with an atom on either side. */
const ringIcon = (color: string) =>
  stroked('M0-3.9L3.4-1.95V1.95L0 3.9L-3.4 1.95V-1.95ZM3.4-1.95L5-2.9M-3.4 1.95L-5 2.9', color, 1.9) + circles([[5.15, -3, 1.85], [-5.15, 3, 1.85]], color);

/** A test tube held askew, so its liquid stands level and two bubbles rise. */
const testTubeIcon = (color: string, hole: string) =>
  `<g transform="translate(-1.1 .9)"><g transform="rotate(35)">${filled('M-2.5-5.4H2.5V3.4A2.5 2.5 0 0 1-2.5 3.4Z', color)}${stroked('M-3.3-5.5H3.3', color, 1.5)}${filled('M-1.3-4H1.3V-1.9L-1.3-.1Z', hole)}</g>${circles([[0.2, 1.6, 0.75], [-1.6, 3.1, 0.65]], hole)}</g>`;

// ── Bottom borders ──

/** Corner `i` of a six-ring around (0, 0), counted from the right, as chemists draw rings in a chain. */
const ringCorner = (radius: number, i: number) => `${round2(radius * Math.cos((i * Math.PI) / 3))} ${round2(radius * Math.sin((i * Math.PI) / 3))}`;

const sixRing = (radius: number) => `M${[0, 1, 2, 3, 4, 5].map((i) => ringCorner(radius, i)).join('L')}Z`;

/** The second lines of its three double bonds. */
const doubleBonds = (radius: number) => [0, 2, 4].map((i) => `M${ringCorner(radius, i + 0.14)}L${ringCorner(radius, i + 0.86)}`).join('');

/** Rings in a chain; where there is room, the last one is a large benzene ring. */
function ringChain({ colors, zone }: BorderContext): string {
  const height = Math.min(6, zone.thin);
  const width = round2(height * 0.18);
  const radius = round2((height - width) / Math.sqrt(3));
  const largeRadius = Math.min(16, zone.tall) / 2.05;
  const y = round2(zone.bottom - height / 2);
  const start = zone.left + width / 2 + radius;
  const end = zone.tall ? zone.right - 2 * largeRadius - radius - 4.5 : zone.right - width / 2 - radius;
  const count = Math.max(1, Math.round((end - start) / (2 * radius + height * 0.72)));
  const step = round2((end - start) / count);
  const rings = Array.from({ length: count + 1 }, (_, i) => {
    const bond = i < count ? `M${radius} 0H${round2(step - radius)}` : '';
    return `<path transform="translate(${round2(start + i * step)} ${y})" d="${sixRing(radius)}${bond}"/>`;
  }).join('');
  const chain = `<g fill="none" stroke="${colors.main}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${rings}</g>`;
  if (!zone.tall) return chain;
  const inner = largeRadius * 0.88; // the rest of the radius is half the line
  const [x, middle] = [round2(zone.right - largeRadius), round2(zone.bottom - largeRadius * 0.88)];
  const lastBond = stroked(`M${round2(start + count * step + radius)} ${y}L${round2(x - inner)} ${middle}`, colors.main, width);
  const benzeneRing = stroked(sixRing(inner), colors.dark, largeRadius * 0.24) + stroked(doubleBonds(largeRadius * 0.52), colors.bright, largeRadius * 0.2);
  return `${lastBond}${chain}<g transform="translate(${x} ${middle})">${benzeneRing}</g>`;
}

/** A small open beaker, as wide as 14 and as high as 13; its liquid ends at 5.6. */
const smallBeaker = ({ dark, bright }: BorderContext['colors']) =>
  `<g data-flat="1">${filled('M-5.6-5.6H5.8V-1.4H-5.6Z', bright)}${stroked('M-7.6-12.3L-6.2-11V-2.4Q-6.2-.8-4.6-.8H4.8Q6.4-.8 6.4-2.4V-12.2', dark, 1.6)}<circle cx="1.2" cy="-7.7" r="1" fill="${bright}"/></g>`;

/** A glass tube with a loop here and there; where there is room, it bends over a beaker and drips. */
function curlyTube({ colors, zone }: BorderContext): string {
  const width = 1.5;
  const y = round2(zone.bottom - width / 2);
  const size = (Math.min(6, zone.thin) - width) / 4.5;
  const beakerSize = Math.min(1, zone.tall / 17.4);
  const end = zone.tall ? zone.right - 17 * beakerSize : zone.right - width / 2;
  const count = Math.max(1, Math.round((end - zone.left) / 34));
  const step = (end - zone.left) / count;
  const scaled = (path: string, by: number) => path.replace(/-?[\d.]+/g, (number) => ` ${round2(Number(number) * by)}`);
  const loop = scaled('c5.6 0 9-1 9-2.4s-1.3-2.1-3-2.1s-3 .7-3 2.1s3.4 2.4 9 2.4', size);
  const loops = Array.from({ length: count }, (_, i) => `H${round2(zone.left + step * (i + 0.5) - 6 * size)}${loop}`).join('');
  const line = `M${round2(zone.left + width / 2)} ${y}${loops}H${round2(end)}`;
  if (!zone.tall) return stroked(line, colors.main, width);
  const overTheRim = scaled('h-1.4c2.4 0 2.8-1.6 2.8-3.6v-7.4c0-6.4 9.8-6.4 9.8 0v1.2', beakerSize);
  return `<g transform="translate(${round2(zone.right - 7.2 * beakerSize)} ${zone.bottom}) scale(${round2(beakerSize)})">${smallBeaker(colors)}</g>
  ${stroked(line + overTheRim, colors.main, width)}`;
}

export const chemistryMore: MoreDrawings = {
  subjects: [
    {
      name: 'Water molecule',
      standing: { outline: [[-22, -55, 22, -20], [-40.5, -21, 40.5, 0]], draw: standingWater },
      closeup: { outline: [[-30.5, -77, 30.5, 0], [-55.6, -29, 55.6, 0]], draw: largeWater, drawFront: (context) => hangingWater(context, LARGE) },
    },
    {
      name: 'Bunsen burner',
      coat: { onLight: '#FF8A3D', onDark: '#FF9A4A', closeup: '#FF8A3D' },
      standing: { outline: [[-9, -75.4, 9, -65], [-16, -65, 19, -55], [-20, -55, 21, -23], [-17, -26, 17, 0], [-17, -9, 30, 0]], draw: standingBurner },
      closeup: { outline: [[-13, -83, 13, -69], [-23, -69, 27, -54], [-28.4, -54, 30, 0]], draw: largeBurner },
    },
    ...chemistrySubjects,
  ],
  sceneries: [
    { far: 'hills', near: 'clouds', specks: 'dots', farHeight: 0.5, nearHeight: 0.16, objects: [separatingFunnel, saltLattice, mortar], inTheAir: benzene },
    { far: 'peaks', near: 'hills', specks: 'stars', farHeight: 0.42, nearHeight: 0.18, objects: [still, washBottle, crystals], inTheAir: methane },
  ],
  headingIcons: [ringIcon, testTubeIcon], bottomBorders: [ringChain, curlyTube],
  doubles: [[1, 0], [3, 0], [4, 2]], // the water molecule, the test tubes, the crystals
};
