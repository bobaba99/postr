/** More drawings for the topic `ocean`: a whale at the surface near a lighthouse, and a sea turtle between sponges on the seabed. */
import { WHITE, contrast, mix, shadingFor, turn } from '../../drawing/colors';
import { eye } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject, SceneryTones } from '../../drawing/types';
import type { LookColors } from '@postr/shared';
import { oceanSubjects } from './oceanSubjects';

const inside = (outline: string, inner: string) => `<g style="clip-path:path('${outline}') view-box">${inner}</g>`;

// ── The whale ──

/** Head to the left, the tail out of the water. */
const WHALE =
  'M-42 0C-43.8-7-44.4-13-43.8-19C-42.2-35-31-46-15-46C-10-46-5.4-45.2-1.4-43.6C1-46 4-47.4 8-47.2C6.6-44.6 7-41.6 9-38.6' +
  'C14-31.4 23-27 26-36C27.4-40 27-43.4 24.2-45.4C21-47.6 18-48.2 15.4-51C20.6-57.2 28.4-58.4 32.6-52C36.8-58.4 44.6-57.2 49.8-51C47.2-48.2 44.2-47.6 41-45.4' +
  'C37.8-43.2 36.6-40 35.8-36C33-19 27.4-7 17 0Z';

/** Two jets that fall to both sides, and three drops. */
const FOUNTAIN =
  'M-21.6-44C-20.8-50-22.4-56-26.6-57.6C-30-58.8-32.8-56.6-33.6-53C-34-51.2-36.4-51.4-36.6-53.2C-37-59.6-32.6-64.6-27-64.2C-23-63.8-20.4-61.2-19-57.8' +
  'C-17.6-63-13.6-66.4-9-65.8C-3.8-65-1-60.2-1.6-54.4C-1.8-52.6-4.2-52.6-4.4-54.4C-5-58-7.2-60-10-59.4C-14.6-58.4-16.6-51-16.2-44Z' +
  'M-35.2-49.6C-34-47.8-33.4-46.6-33.4-45.6A1.8 1.8 0 0 1-37-45.6C-37-46.6-36.4-47.8-35.2-49.6ZM-3-50.8C-1.8-49-1.2-47.8-1.2-46.8A1.8 1.8 0 0 1-4.8-46.8C-4.8-47.8-4.2-49-3-50.8Z' +
  'M-17.8-71.6C-16.4-69.6-15.8-68.2-15.8-67.2A2 2 0 0 1-19.8-67.2C-19.8-68.2-19.2-69.6-17.8-71.6Z';

/** Its shaded side keeps white water visible in front of a pale light. */
const fountain = (water: string, shade: string) => `<g transform="translate(1 .8)">${filled(FOUNTAIN, shade)}</g>${filled(FOUNTAIN, water)}`;

const waterColors = ({ colors, behind, onDark }: DrawContext) => ({
  /** Water in the air: white wherever that shows. */
  spray: contrast(WHITE, behind) > 1.9 ? mix(colors.main, WHITE, 0.72) : WHITE,
  sea: onDark ? mix(colors.night, colors.main, 0.16) : mix(colors.main, colors.chart, 0.42),
});

const waveLine = (from: number, crest: number, length: number, count: number, floor = 0) =>
  `M${from - 12} ${round2(floor)}C${from - 6} ${round2(floor - 1)} ${from - 2}-3 ${from}-${crest}` +
  `c${round2(length * 0.2)} ${round2(crest * 0.62)} ${round2(length * 0.72)} ${round2(crest * 0.62)} ${length} 0`.repeat(count) +
  `C${from + length * count + 2}-3 ${from + length * count + 6} ${round2(floor - 1)} ${from + length * count + 12} ${round2(floor)}Z`;

function standingWhale(context: DrawContext): string {
  const { body, line, colors } = context;
  const { spray, sea } = waterColors(context);
  const pale = mix(body, WHITE, 0.88);
  const throat = filled('M-46-20.4C-39-12.4-28-11.2-18.6-17.4C-8-17.4 8-12 27 3H-46Z', pale);
  const grooves = stroked('M-46-13.6C-36-7.4-24-6.2-11-9M-46-8.8C-36-2.6-24-1.4-9-4.2', mix(body, WHITE, 0.6), 1.4);
  const mouth = stroked('M-46-20.4C-39-12.4-28-11.2-18.6-17.4', contrast(colors.dark, body) > 2 ? colors.dark : line, 1.6);
  const flipper = filled('M-13.6-14.6C-8-17.4-1.6-15.4 2.6-9.6C5.2-6 7-2.4 6.6 0H-7C-9.6-2-11.6-4.6-13-7.6C-14.4-10.4-15.4-13.6-13.6-14.6Z', body);
  return `<g data-flat="1">${fountain(spray, colors.main)}</g>
  <path d="${WHALE}" fill="${body}"/><g data-flat="1">${inside(WHALE, throat + grooves + mouth)}</g>${flipper}
  ${eye(-21, -24, 11, { pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] })}<g data-flat="1">${filled(waveLine(-46, 6, 16, 5), sea)}</g>`;
}

// ── Close-up: the head and the tail out of the water, one flipper over the line ──

const LARGE_BACK =
  'M-54 9C-57.6-3-58.8-15-57.2-26C-54.4-46-40-58-20-58C-3-58 10-50.4 18.8-38.6C21-40.8 24.4-42 28.6-41.4C26.8-38.4 26.6-34.4 28.6-30.4C33.4-21 37.4-8 39 9Z';
const LARGE_TAIL =
  'M42.4 9C46 0 47-10 46.2-16.4C45.6-20.4 43.6-22.6 40.6-24C37.2-25.6 35.6-27.4 33.6-31C39-37 47-37.6 51-30.8C55-37.6 63-37 68.4-31' +
  'C66.4-27.4 64.8-25.6 61.4-24C58.4-22.6 56.4-20.4 55.8-16.4C55-10 56 0 59.6 9Z';
const LARGE_FLIPPER = 'M-20.6-15.6C-12.6-20.4-2-18 5.4-8.8C9.8-3.2 12.6 2.6 12.4 7.6C4.2 9.4-7.4 5.8-14.4-1.6C-19.6-7.2-23-14.2-20.6-15.6Z';

function whaleHead(context: DrawContext): string {
  const { body, line, colors, scale } = context;
  const { sea } = waterColors(context);
  const floor = round2(-0.7 / scale); // the thick line stays whole
  const pale = mix(body, WHITE, 0.88);
  const throat = filled('M-62-26C-52-14.4-37-13.4-24.6-21.4C-12-20 6-14 22 2H-62Z', pale);
  const grooves = stroked('M-62-17.6C-50-9.4-36-8-20-11.6M-62-10.6C-50-2.4-36-1-18-4.6', mix(body, WHITE, 0.6), 1.8);
  const mouth = stroked('M-62-26C-52-14.4-37-13.4-24.6-21.4', contrast(colors.dark, body) > 2 ? colors.dark : line, 2.2);
  return `<g data-flat="1"><g transform="translate(-2 -13)">${fountain(mix(colors.main, WHITE, 0.3), colors.main)}</g></g>
  ${inside(`M-90-90H90V${floor}H-90Z`, `<path d="${LARGE_TAIL}" fill="${body}"/><path d="${LARGE_BACK}" fill="${body}"/><g data-flat="1">${inside(LARGE_BACK, throat + grooves + mouth)}</g>`)}
  ${eye(-27, -31.6, 17.6, { pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] })}<g data-flat="1">${filled(waveLine(-58, 6, 17, 7, floor), sea)}</g>`;
}

const flipperOverLine = ({ body }: DrawContext) =>
  `<path d="${LARGE_FLIPPER}" fill="${body}" stroke="${WHITE}" stroke-width="3" stroke-linejoin="round" data-flat="1"/><path d="${LARGE_FLIPPER}" fill="${body}"/>`;

// ── The turtle ──

const SKIN = '#8CC47A';
const PATCH = '#5A9A5E';
const BELLY = '#F6E3B4';

const SHELL = 'M-13-19C-18-31-11.4-45.8 5-49.6C23.4-53.6 39.6-37.6 46.4-11C32-5-0-6-13-19Z';
const SCUTES = 'M-9.4-23C-12.6-33.6-7-43.2 6-46.4C20.6-49.6 33.4-38 39.8-16.6C24-12-.6-13.6-9.4-23Z';
/** The seams between the scutes: a zigzag line, up from its high corners and down from its low ones. */
const SEAMS = 'M-14-28L-5.4-34L3.6-29.8L13-36L22.4-29.6L31.6-32.6L42-24M-5.4-34L-8-44M3.6-29.8L1.6-12M13-36L15-50M22.4-29.6L25-10M31.6-32.6L36-40';
const TURTLE_HEAD =
  'M-4-20C-10-20.4-15.6-22.8-19.6-27.2C-25.6-26.8-33-28.2-38-31.2C-41.6-33.2-43.8-35.4-44.2-38.2C-44.4-40-43.6-41.4-43-43C-41-50.8-34-56.2-26-55.6' +
  'C-17.6-55-12.4-48.6-10.6-41.6C-9.4-37-6.6-33.2 0-31.6Z';
const HEAD_PATCHES =
  'M-31.6-53.4C-27-55-21.6-53.6-19-50.4C-20.4-48.2-24.6-47.8-27.4-49C-30-50-32.2-52-31.6-53.4ZM-17-47.6C-14.8-44.4-13.6-41-13-37.4C-15-37-17.6-39.4-18.2-42.2C-18.7-44.8-18.2-47-17-47.6Z';
const FRONT_FLIPPER = 'M-1.4-23.4C-8-27-16-23.6-20.4-15.6C-23-10.6-27.4-6.6-35.4-4.6C-38.8-3.6-39.6-.6-36.6 0C-27 1-15-1-8-7C-3.4-11-.4-16.8-1.4-23.4Z';
const FLIPPER_PATCHES =
  'M-16.6-17.4C-15-19.8-12-21.4-9.4-20.4C-9.4-17.8-11.6-15.2-14.4-14.6C-16.2-14.2-17.4-15.8-16.6-17.4ZM-23.6-8.4C-22-9.6-20.6-11-19.6-12.4C-17-12-16.6-9-18.8-7C-20.8-5.6-23.8-6.4-23.6-8.4Z' +
  'M-31.6-3.8C-30-4.6-28.4-5.4-27-6.2C-25-5-25.8-2.8-28-2.2C-30-1.8-32-2.4-31.6-3.8Z';
const HIND_FLIPPER = 'M23-10C31-12.4 40-8.6 45-2C45.8-.8 45.2 0 43.8 0H29C24.6-1.4 20.4-8.6 23-10Z';

const turtleShell = (body: string) =>
  `<path d="${SHELL}" fill="${body}"/><g data-flat="1">${filled(SCUTES, turn(body, 4, -0.1))}${inside(SCUTES, stroked(SEAMS, body, 1.9, 'butt'))}</g>`;

const turtleHead = (colors: LookColors) =>
  `<path d="${TURTLE_HEAD}" fill="${SKIN}"/><g data-flat="1">${filled(HEAD_PATCHES, PATCH)}${inside(TURTLE_HEAD, stroked('M-46-38.6C-40.4-34.6-34.8-34-29.6-36.4', colors.dark, 1.5))}</g>
  ${eye(-32.6, -42.4, 10, { pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] })}`;

const frontFlipper = `<path d="${FRONT_FLIPPER}" fill="${SKIN}"/><g data-flat="1">${filled(FLIPPER_PATCHES, PATCH)}</g>`;

function standingTurtle({ body, colors }: DrawContext): string {
  const plastron = filled('M-15-20C-10-8 4-1.4 21-2.6C32-3.4 41-6.4 45.4-11.6Z', BELLY);
  const farFlipper = filled('M-12-22C-20-21-26-15-30-9.6C-33-5.8-37-3.4-42.6-2.2C-44.6-1.6-44.4 0-42.4 0H-24C-15-3-8-9-7-16Z', PATCH);
  return `<g data-flat="1">${farFlipper}</g><path d="${HIND_FLIPPER}" fill="${SKIN}"/><g data-flat="1">${plastron}</g>${turtleHead(colors)}
  ${turtleShell(body)}${frontFlipper}`;
}

/** Close-up: head and shell behind the line, one flipper over it. */
function turtleBehindLine({ body, colors, scale }: DrawContext): string {
  const floor = round2(-0.7 / scale); // the thick line stays whole
  return inside(`M-90-90H90V${floor}H-90Z`, `<g transform="translate(8 14) scale(1.55)">${turtleHead(colors)}</g><g transform="translate(4 17) scale(1.3)">${turtleShell(body)}</g>`);
}

const flipperOnLine = () =>
  `<g transform="translate(6 7) scale(1.5)"><path d="${FRONT_FLIPPER}" fill="none" stroke="${WHITE}" stroke-width="2.2" stroke-linejoin="round" data-flat="1"/>${frontFlipper}</g>`;

// ── Heading icons ──

/** A whale's tail over the water. */
const whaleTailIcon = (color: string) =>
  `<path d="M0-3.4C1.1-5.8 3.8-6.3 6-4.6C4.9-2.7 3.4-2.3 2.3-1.2C1.3-.1 1.2 1 1.8 3H-1.8C-1.2 1-1.3-.1-2.3-1.2C-3.4-2.3-4.9-2.7-6-4.6C-3.8-6.3-1.1-5.8 0-3.4Z" fill="${color}"/>` +
  stroked('M-5.6 4.9q1.4-1.5 2.8 0t2.8 0t2.8 0t2.8 0', color, 1.4);

/** A sea turtle from above. */
const turtleIcon = (color: string, hole: string) =>
  `<path d="M0-6.6C1.5-6.6 2.2-5.4 1.9-4.2C3.4-4.6 5.6-4 6.5-1.4C6.8-.6 6-.2 5.4-.8C4.6-1.6 3.8-1.8 3.2-1.6V2.4C4.4 3 4.8 4.2 4.4 5.4C4.2 6 3.6 6 3.2 5.6L1.6 4.2L0 5.8L-1.6 4.2L-3.2 5.6C-3.6 6-4.2 6-4.4 5.4C-4.8 4.2-4.4 3-3.2 2.4V-1.6C-3.8-1.8-4.6-1.6-5.4-.8C-6-.2-6.8-.6-6.5-1.4C-5.6-4-3.4-4.6-1.9-4.2C-2.2-5.4-1.5-6.6 0-6.6Z" fill="${color}"/>` +
  `<path d="M0-3.6C2.4-3.6 3.7-1.9 3.7 .4C3.7 2.9 1.7 4.6 0 5.2C-1.7 4.6-3.7 2.9-3.7 .4C-3.7-1.9-2.4-3.6 0-3.6Z" fill="${color}" stroke="${hole}" stroke-width="1.2"/>`;

// ── Bottom borders ──

/** Humps of water from `left` to `right`, each rising from a line `floor` to `height` above it. */
function swell(left: number, right: number, floor: number, height: number, count: number): string {
  const half = (right - left) / count / 2;
  const [near, far] = [round2(half * 0.4), round2(half * 0.6)];
  return `M${round2(left)} ${round2(floor)}${`c${near} 0 ${far}-${round2(height)} ${round2(half)}-${round2(height)}s${far} ${round2(height)} ${round2(half)} ${round2(height)}`.repeat(count)}v.6H${round2(left)}Z`;
}

const DOLPHIN =
  'M-14.6-4.6C-14-6-12.6-7.2-10.9-7.9C-10.2-11.4-7-14.4-2.4-15C-.8-17.2 1.4-18.4 4.4-18.4C3.2-17 3-15.6 3.8-14C8.6-12 11.4-8.8 12.2-5' +
  'C14.4-5.2 16.4-4.2 17.2-2.2C15.2-2.7 13.9-2.3 12.6-1.2C11.2-1 9.8-1 8.2-.2C8.4-2 9.2-3.4 10-4.4C7.4-8 3-9.8-1.4-9.2C-5.4-8.6-9.4-6.6-14.6-4.6Z';

function dolphin({ chart, dark }: LookColors): string {
  const [skin, belly] = [mix(chart, WHITE, 0.18), mix(chart, WHITE, 0.72)];
  const flipper = filled('M-4.8-10.6C-4-8-1.8-5.8 1.4-5C1-7.6-.4-9.8-2.4-11Z', mix(skin, dark, 0.26));
  return `<g data-flat="1">${filled(DOLPHIN, skin)}${inside(DOLPHIN, filled('M-16-4.6C-10-7.4-6-10.4-1.2-10.6C3-10.8 7.6-8.6 10.6-4.4L4-4L-14-2Z', belly))}${flipper}</g>${eye(-7.2, -10.6, 2.5, { pupil: dark })}`;
}

/** A calm sea in two tones; where there is room, a dolphin jumps at its end. */
function seaWithDolphin({ colors, zone }: BorderContext): string {
  const line = 1.3;
  const floor = zone.bottom - line;
  const height = Math.min(5.6, zone.thin) - line;
  const count = Math.max(2, Math.round((zone.right - zone.left) / 46));
  const quarter = (zone.right - zone.left) / count / 2;
  const back = filled(swell(zone.left + quarter, zone.right - quarter, floor, height, count - 1), mix(colors.main, WHITE, 0.5));
  const front = filled(swell(zone.left, zone.right, floor, height * 0.8, count), colors.main);
  const base = stroked(`M${round2(zone.left + line / 2)} ${round2(zone.bottom - line / 2)}H${round2(zone.right - line / 2)}`, colors.main, line);
  if (!zone.tall) return back + front + base;
  const size = zone.tall / 18.4;
  return `<g transform="translate(${round2(zone.right - 17 * size)} ${round2(zone.bottom)}) scale(${round2(size)})">${dolphin(colors)}</g>${back}${front}${base}`;
}

const SEAHORSE =
  'M-3-45.1C-7.1-43.1-6.4-37.7-5.6-33.2C-4.8-29.2-3.3-25.4-1.5-21.7C-.1-19 1.4-16.3 3.1-13.7C4.6-11.3 6.2-9 6.9-6.3C7.2-4.8 7.2-3.1 6.2-1.8' +
  'C5.3-.6 3.8 0 2.3-.2C.9-.4-.4-1.4-.6-2.8C-.7-4.2 .3-5.5 1.7-5.5C2.9-5.4 3.7-4 2.8-3.2Q1-.9 3.9-.8C8-2.4 6.6-8.3 2.2-9.2C-1.6-9.9-5-6.8-5.2-2.8C-5.3 1-2.5 4.1 1.2 5.1C4.7 6 8.3 4.8 10.8 2.1' +
  'C13.2-.4 14-4 13.5-7.5C13-11 11.3-14.1 9.9-17.3C9-19.2 8.4-21.2 8.6-23.3C8.7-25 9.7-26.6 11-27.9C12.8-29.9 14.7-31.9 15.8-34.4C17.4-38.1 17.9-42.2 18-46.3C18.1-50.2 17.5-54.1 16.5-57.9' +
  'C16-64 12.4-68.8 7-70.4L7.8-75C8.2-76.6 6.4-77.4 5.4-76.2L3-73L1.2-75.8C.4-77.2-1.4-76.8-1.4-75.2L-1-70.6C-4.6-70-7.6-68.4-9.6-65.2C-12-61.6-16-60-22-60C-25-60-25-53.8-22-53.8C-17.6-53.8-13.6-53.2-10.4-51C-8-49.2-5.6-46.8-3-45.1Z';

/** Sand with tufts of seagrass and shells; where there is room, a seahorse stands at its end. */
function seabed({ colors, zone }: BorderContext): string {
  const line = 1.4;
  const top = round2(zone.bottom - line);
  const size = (Math.min(6, zone.thin) - line) / 4.6;
  const end = zone.right - (zone.tall ? 14 : 4);
  const count = Math.max(2, Math.round((end - zone.left) / 26));
  const step = (end - zone.left) / count;
  const tuft = 'M-2.6 0C-2.4-1.6-3-2.8-4-3.8C-2.2-3.4-1.2-2.4-.9-1.2C-1-2.6-.6-3.8 .4-4.6C.4-3.2 .7-2 .9-1.2C1.4-2.2 2.4-3 3.8-3.2C2.9-2.2 2.5-1.2 2.6 0Z';
  const shell = 'M-1 0L-3-2.2C-2.8-3.8-1.4-4.6 0-4.6S2.8-3.8 3-2.2L1 0Z';
  const things = Array.from({ length: count }, (_, i) =>
    `<g transform="translate(${round2(zone.left + step * (i + 0.5))} ${top}) scale(${round2(size)})">${filled(i % 2 ? shell : tuft, colors.main)}${i % 2 ? stroked('M-1.7-3L-.8-1.2M0-3.6V-1.2M1.7-3L.8-1.2', WHITE, 0.6) : ''}</g>`);
  const sand = stroked(`M${round2(zone.left + line / 2)} ${round2(zone.bottom - line / 2)}H${round2(zone.right - line / 2)}`, colors.main, line);
  if (!zone.tall) return things.join('') + sand;
  const height = (zone.tall - line) / 83;
  const fin = 'M15.5-36C21-38.6 26-35.6 27.4-30C28.6-24.6 25.6-20 21-18.4C17-18 12-20 8.6-23Z';
  return `${things.join('')}${sand}<g transform="translate(${round2(zone.right - 29 * height)} ${round2(top - 5.4 * height)}) scale(${round2(height)})"><g data-flat="1">${filled(fin, mix(colors.bright, WHITE, 0.45))}${filled(SEAHORSE, colors.bright)}
  ${inside(SEAHORSE, stroked('M-9-37.4C-4-34.6 1-34.6 5-37M-7-29.4C-3-26.8 1-27 4.4-29.4M-4.4-21.6C-1-19.6 2-20 5-22', mix(colors.bright, WHITE, 0.55), 3))}</g>${eye(1.4, -56.4, 12, { pupil: colors.dark })}</g>`;
}

// ── The small worlds behind the title ──

const lighthouse: SceneryObject = {
  width: 21,
  height: 32,
  draw: ({ near, deep, rim, lit, warm, glint }) => `<path d="M-4.6-4L-3-22H3L4.6-4Z" fill="${lit}"/><path d="M1-22H3L4.6-4H1.6Z" fill="${rim}"/><path d="M-4.2-9.6L-3.88-13.2H3.88L4.2-9.6ZM-3.54-16.8L-3.22-20.2H3.22L3.54-16.8Z" fill="${warm}"/>
  <path d="M-2.4-28H2.4V-23H-2.4Z" fill="${glint}"/><path d="M-4.6-23.8H4.6V-21.6H-4.6ZM-3.6-27.2C-2.9-29.8-1.3-30.8-.7-32H.7C1.3-30.8 2.9-29.8 3.6-27.2Z" fill="${near}"/>
  <path d="M-10.4 0L-9.4-3.4L-6.6-5.6L-1.6-4.6L3-6.2L7.4-4.4L9-1.8L10.4 0Z" fill="${near}"/><path d="M3-6.2L7.4-4.4L9-1.8L10.4 0H1.6Z" fill="${deep}"/>`,
};

/** A research ship: the frame at its stern lowers a water sampler. */
const researchShip: SceneryObject = {
  width: 30,
  height: 20,
  draw: ({ near, deep, rim, lit, warm, glint }) => `${stroked('M-8.6-6L-12.4-14.4M4-15V-18', rim, 1.6)}${stroked('M-12.4-14.4V-10', lit, 0.9)}<rect x="-14" y="-10.8" width="3.2" height="3.8" rx=".9" fill="${warm}"/>
  <path d="M-5-6V-10.2H9.6V-6ZM.6-10V-15.4H7.8L9.4-10Z" fill="${lit}"/><path d="M2-14H4.6V-11.6H2ZM5.8-14H7.8L8.5-11.6H5.8Z" fill="${deep}"/><circle cx="4" cy="-18.4" r="1.5" fill="${glint}"/>
  <path d="M-14.6-6.8H9.4C11.6-7.6 13.4-8.8 15-10.4C14-5.6 12-2 9.4 0H-12.8C-14-2-14.6-4.4-14.6-6.8Z" fill="${near}"/><path d="M-13.8-2H11.2C10.6-1.2 10-.6 9.4 0H-12.8C-13.2-.6-13.5-1.2-13.8-2Z" fill="${warm}"/>`,
};

/** A weather buoy with a lamp and a solar panel. */
const buoy: SceneryObject = {
  width: 13,
  height: 15,
  draw: ({ deep, rim, lit, warm, glint }) => `<path d="M-2.8-4L-1.5-11H1.5L2.8-4Z" fill="${rim}"/><path d="M-4.2-6L-2.6-9.8L1.6-9.2L0-5.4Z" fill="${deep}"/><rect x="-2.6" y="-11.8" width="5.2" height="1.6" rx=".6" fill="${lit}"/><circle cy="-13.3" r="1.7" fill="${glint}"/>
  <path d="M-6.4-3.4H6.4C6.2-1.4 5-.2 3.4 0H-3.4C-5-.2-6.2-1.4-6.4-3.4Z" fill="${warm}"/><rect x="-6.5" y="-5" width="13" height="2.2" rx="1.1" fill="${lit}"/>`,
};

/** A gull that glides toward the title. */
const gull: SceneryObject = {
  width: 20,
  height: 6,
  draw: ({ near, rim, lit, glint }) => `<path d="M1.4 1C1.4-2.6 3-5.4 5.6-5.8C7.4-6 9-4.8 10-3.4C8-3.8 6.8-3.4 6-2.4C5-1.2 4.6 .2 4.4 1.4Z" fill="${rim}"/><path d="M-7.4 3.8L-5.6 1.6C-2.6-.2 1.6-.8 4.6-.4C6.2-.2 7-.1 7.8 .8L9.8 1.8L7.6 2.2C5 4.4-.4 4.8-4.4 3.4Z" fill="${glint}"/>
  <path d="M2.4 1.4C1.4-2.6-1-5.2-4-5.6C-6.4-5.8-8.6-4.4-10-2.6C-7.8-3.2-6-2.8-5-1.8C-3.4-.4-2.6 1.4-.6 2.6Z" fill="${lit}"/><path d="M-10-2.6C-8.6-4.4-6.4-5.8-4-5.6C-5.8-5-6.8-4.2-7.4-3.1C-8.2-3.1-9.1-2.9-10-2.6Z" fill="${near}"/>`,
};

/** One tube of a sponge, open at the top. It leans outward from the foot that all tubes share. */
function spongeTube(x: number, height: number, half: number, { near, deep, rim, lit }: SceneryTones): string {
  const at = (share: number, up: number) => `${round2(x * (0.55 + 0.45 * up) + half * share)}-${round2(height * up)}`;
  const leftSide = `M${at(-0.75, 0)}C${at(-0.8, 0.4)} ${at(-1.15, 0.7)} ${at(-1, 1)}`;
  return filled(`${leftSide}H${round2(x + half)}C${at(1.15, 0.7)} ${at(0.8, 0.4)} ${at(0.75, 0)}Z`, near) +
    filled(`${leftSide}H${round2(x - half * 0.3)}C${at(-0.5, 0.7)} ${at(-0.1, 0.4)} ${at(0, 0)}Z`, rim) +
    `<ellipse cx="${x}" cy="-${height}" rx="${half}" ry="${round2(half * 0.42)}" fill="${lit}"/><ellipse cx="${x}" cy="-${height}" rx="${round2(half * 0.68)}" ry="${round2(half * 0.24)}" fill="${deep}"/>`;
}

const tubeSponge: SceneryObject = {
  width: 27,
  height: 31,
  draw: (tones) => spongeTube(8.6, 23, 4.2, tones) + spongeTube(-9, 16.4, 4.2, tones) + spongeTube(-0.6, 29.2, 4.4, tones),
};

/** A small submarine for research dives: its nose is one large round window. */
const submersible: SceneryObject = {
  width: 28,
  height: 19,
  draw: ({ near, deep, rim, lit, warm }) => `${stroked('M-8-1H8.4L12.4-3.6M-5-1V-4M2-1V-4', near, 1.4)}<path d="M-14-12.6H-12V-9.8H-10V-7.6H-12V-4.8H-14Z" fill="${near}"/><path d="M-6-15L-5-19H1.4L3-15Z" fill="${warm}"/>
  <circle cx="7" cy="-9.2" r="6.6" fill="${deep}"/>${stroked('M8.4-13.4C10.2-12.8 11.2-11.4 11.4-9.6', lit, 1.3)}<path d="M-11.6-9.2C-11.6-13.8-7.2-15.8-1.6-15.8H4.4V-2.6H-1.6C-7.2-2.6-11.6-4.6-11.6-9.2Z" fill="${lit}"/>
  <path d="M-11.4-7.6H4.4V-2.6H-1.6C-6.8-2.6-11-4.2-11.4-7.6Z" fill="${rim}"/><path d="M3-16H5.6V-2.4H3Z" fill="${warm}"/><circle cx="-6.8" cy="-10.6" r="1.4" fill="${deep}"/><circle cx="-1.8" cy="-10.6" r="1.4" fill="${deep}"/>`,
};

/** A hermit crab looks out of a round shell. */
const hermitCrab: SceneryObject = {
  width: 19,
  height: 13,
  draw: ({ near, deep, rim, warm, glint }) => `${stroked('M-.6-2.6L3-3.6L3.8-.7M0-4L5.2-4.4L6.8-.7M1-7.4L2-10.4M2.4-7L4.4-9.4', warm, 1.4)}${stroked('M1-5.8L6-7', warm, 2.4)}<path d="M5-6.2C5.4-9.2 7-10.6 9.4-10.4L8-8.2L9.8-7.4C9-5 6.4-4.4 5-6.2Z" fill="${warm}"/>
  <circle cx="2" cy="-10.9" r="1.1" fill="${glint}"/><circle cx="4.7" cy="-9.9" r="1.1" fill="${glint}"/><path d="M-9.4-5.4C-9.4-10-6.4-13-2.8-13C.8-13 2.8-10.2 2.6-6.6C2.4-3 .4-.6-3-.4C-7-.2-9.4-2-9.4-5.4Z" fill="${near}"/>
  <path d="M-9.4-5.4C-9.4-10-6.4-13-2.8-13C-1.8-13-.9-12.8-.1-12.3C-4.4-12-6.8-8.8-6.4-4.2C-6.3-2.8-5.8-1.6-5.2-.7C-7.8-1.2-9.4-2.9-9.4-5.4Z" fill="${rim}"/>${stroked('M.4-7.6C.2-9.4-1.4-10.4-3-10C-4.8-9.6-5.6-7.8-4.9-6.2C-4.2-4.8-2.4-4.8-1.8-6C-1.4-6.9-1.9-7.7-2.7-7.7', deep, 1.2)}`,
};

const jellyfish: SceneryObject = {
  width: 12,
  height: 9,
  draw: ({ near, rim, lit }) => `${stroked('M-3.4-1C-4.4 1.6-2.6 3.4-3.6 6.4M0-1C-1 2.4 1 4.4 0 8M3.4-1C2.4 1.6 4.2 3.4 3.2 6.4', rim, 1.2)}<path d="M-5.6-1C-5.8-9.6 5.8-9.6 5.6-1C4.4 .2 3-.4 1.9-1.2C.8-.2-.8-.2-1.9-1.2C-3-.4-4.4 .2-5.6-1Z" fill="${lit}"/><path d="M1.6-7.2C4.4-6.2 5.8-4 5.6-1C4.4 .2 3-.4 1.9-1.2C2.6-3.4 2.6-5.4 1.6-7.2Z" fill="${rim}"/>`,
};

export const oceanMore: MoreDrawings = {
  subjects: [
    {
      name: 'Whale',
      coat: { onLight: '#2F6DB5', onDark: '#8CC4F0', closeup: '#2F6DB5' },
      standing: { outline: [[-37, -72, -1, -46], [-44, -46, 20, 0], [15, -58, 50, 0]], draw: standingWhale },
      closeup: { outline: [[-39, -85, -3, -58], [-58, -58, 28, 0], [22, -45, 69, 0]], draw: whaleHead, drawFront: flipperOverLine },
    },
    {
      name: 'Sea turtle',
      coat: { onLight: '#C8743A', onDark: '#E0A050', closeup: '#C8743A' },
      standing: { outline: [[-45, -57, -9, -27], [-15, -51, 47, 0], [-45, -27, 0, 0]], draw: standingTurtle },
      closeup: { outline: [[-61, -73, -8, -27], [-15, -50, 65, 0], [-53, -33, 8, 0]], draw: turtleBehindLine, drawFront: flipperOnLine },
    },
    ...oceanSubjects,
  ],
  sceneries: [
    { far: 'hills', near: 'hills', specks: 'stars', farHeight: 0.32, nearHeight: 0.17, objects: [lighthouse, researchShip, buoy], inTheAir: gull },
    { far: 'peaks', near: 'clouds', specks: 'dots', farHeight: 0.5, nearHeight: 0.13, objects: [tubeSponge, submersible, hermitCrab], inTheAir: jellyfish },
  ],
  headingIcons: [whaleTailIcon, turtleIcon],
  bottomBorders: [seaWithDolphin, seabed],
  doubles: [[4, 2]], // the jellyfish
};
