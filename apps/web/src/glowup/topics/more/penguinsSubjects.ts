/** Two more subjects for the topic `penguins`: an emperor penguin that bows over the egg on its feet, and a Weddell seal on a floe. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eye, eyes } from '../../drawing/face';
import { relight } from '../../drawing/light';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { MOONLIGHT, bill, plumageFor, webbedFoot } from '../penguins';
import type { Plumage } from '../penguins';

const inside = (outline: string, inner: string) => `<g style="clip-path:path('${outline}') view-box">${inner}</g>`;

/** One shape with its own light and shade, or with only one of them. */
const lightOn = (path: string, color: string, lit: string | null, shaded: string | null) =>
  relight(filled(path, color), () => [lit, shaded], { smallestArea: 9 });

// ── The emperor penguin ──

const BACK =
  'M0-52C4-62 16-62 21-50C25.6-39 29-30 28-19C27.2-8 22 0 13 0H-6C-12-1.4-13-7-13-13C-13-22-13.6-26-13-33C-12-40-6-45 0-52Z';
const FRONT =
  'M-5-48.4C0-51 8-50 11-45C14-37 15.4-28 14-19C13-12 9-9 3.4-9.6C-1.6-10.2-6-12.6-9.2-17C-12.6-21.6-15.4-26.6-15.4-32C-15.4-37-10.4-42-5-48.4Z';
const FACE_TO_NAPE = 'M-24-53C-27-60-22.4-68.4-13-70C-4-71.5 6-71.4 13-64C17.4-59.6 19.7-53.6 22.2-47';
const HOOD = `${FACE_TO_NAPE}C14-43 4-42.6-3.2-45C-5-46.6-6.6-47.4-8.8-46.8C-12-45.4-15.4-45-18-45.6C-21.4-46.6-23.2-49.6-24-53Z`;
/** The hood with a neck that runs on under the breast, so that light and shade follow only its outer edge. */
const HOOD_WITH_NECK = `${FACE_TO_NAPE}L30-20H-30Z`;
const PATCH = 'M-5.4-62C-1.6-65 3.6-62.6 5.4-57C7-52 9-48 10.9-43.4C7.4-43.1 3.2-43.1-.3-43.9C.4-47.6-1-51.4-4-54.4C-7-57.4-7.6-60.2-5.4-62Z';
const NEAR_FLIPPER = 'M9-44C15-46 20.6-38 22.6-29C24-22 23-14.6 20.4-10.6C19-8.8 17.4-9.4 16.8-11.4C15-18 9.6-23 7-30C5.2-35 5.4-42.6 9-44Z';
const TAIL = 'M19-9L31.4-1.5C32.4-.9 32 .3 30.8 .3L13 0Z';
const EGG = 'M-15-24.6C-10.2-24.8-6.4-17.6-6.4-11.6C-6.4-5.6-10.2-1.9-15-1.9C-20-1.9-24-5.4-24-11.4C-24-17.2-19.6-24.4-15-24.6Z';

const GOLD = '#FFC64D';
const EGGSHELL = '#F1E6BE'; // an emperor's egg is a pale greenish white
const LILAC = '#E79BB8'; // the stripe on its lower bill

const emperorFeet = ({ kingFoot }: Plumage) => webbedFoot(-18.6, 1.02, kingFoot) + webbedFoot(-6.6, 1.02, kingFoot);

/** The bird and the egg under its belly fold, without the feet that carry both. */
function emperor(context: DrawContext): string {
  const { body, colors, onDark, banner } = context;
  const { dark } = colors;
  const plumage = plumageFor(context);
  const [lit, shaded] = shadingFor(colors)(body);
  const [hoodLit, hoodShaded] = onDark ? [MOONLIGHT, mix(dark, MOONLIGHT, 0.42)] : [mix(dark, WHITE, 0.3), null];
  const wing = mix(body, dark, 0.3);
  const [wingLit, wingShaded] = shadingFor(colors)(wing);
  const white = banner ? WHITE : mix(colors.main, WHITE, 0.6); // on white paper the belly wears a little blue, so its outline shows
  const egg = lightOn(EGG, EGGSHELL, null, mix(EGGSHELL, dark, 0.2));
  const front = lightOn(FRONT, white, null, mix(white, dark, 0.15)) + inside(FRONT, filled('M-20-60H24V-36C14-32-8-32-20-34Z', '#FFE9BC'));
  const head = inside(HOOD, lightOn(HOOD_WITH_NECK, dark, hoodLit, hoodShaded)) + filled(PATCH, GOLD);
  const beak = `<g transform="translate(-21.8 -50.4) rotate(-62)">${bill(0, 0, 1.32, { ...plumage, billLit: hoodLit }, LILAC)}</g>`;
  return `${filled(TAIL, dark)}${lightOn(BACK, body, lit, shaded)}${egg}${front}
  ${lightOn(NEAR_FLIPPER, wing, wingLit, wingShaded)}${head}${beak}<g transform="rotate(-48 -14.4 -57)">${eye(-14.4, -57, 10.4, { pupil: dark })}</g>`;
}

const standingEmperor = (context: DrawContext) => `<g data-flat="1">${emperor(context)}${emperorFeet(plumageFor(context))}</g>`;

// ── Close-up: the same bird, larger, its toes over the line ──

const enlarged = (inner: string) => `<g data-flat="1"><g transform="translate(-4 2.8) scale(1.27)">${inner}</g></g>`;

const emperorOnLine = (context: DrawContext) =>
  inside(`M-90-95H90V${round2(-0.7 / context.scale)}H-90Z`, enlarged(emperor(context))); // the thick line stays whole

function toesOverLine(context: DrawContext): string {
  const feet = emperorFeet(plumageFor(context));
  const rim = feet.replace(/fill="[^"]*"/g, `fill="none" stroke="${WHITE}" stroke-width="2.4" stroke-linejoin="round"`);
  return enlarged(rim + feet);
}

// ── A Weddell seal on a floe ──

/** Neck, back and the near hind flipper: a true seal cannot turn it forward. */
const SEAL_BODY =
  'M-33-31C-36-20-33-9.4-22-9C-8-8.2 14-8 25-9C36-10 43-16 45-25C48-29.6 52.4-33 54.6-37.4C55.6-39.6 54-41.2 51.8-40.6C46-39 41-35.4 39-30C37.6-26.4 35-25.4 31.4-26.8C22-30.4 14-39 2-43C-5-45.4-12-47.6-18-48C-27-48.6-31-40-33-31Z';
const FAR_HIND_FLIPPER = 'M37.6-26.6C32.4-30.6 29.4-37.6 30-44.6C30.2-46.8 32.2-47.2 33.6-46C39-41.6 43.6-35.4 44.6-28Z';
/** Reaches a hair over the edge of the body, so that no dark line stays around it. */
const SEAL_BELLY = 'M-34.2-22.9C-25.8-16.7-16.8-14.4-4-13.4C13.1-12.1 32-13.3 45.1-25C43.1-15.9 36.1-9.85 25-8.85C14-7.85-8-8.05-22-8.85C-30.4-9.1-34.2-15.2-34.2-22.9Z';
const SEAL_HEAD = 'M-21-57C-12.6-57-6.8-50.6-6.6-43.4C-6.4-35.6-12-30.6-21-30.6S-35.6-35.6-35.4-43.4C-35.2-50.6-29.4-57-21-57Z';
const FORE_FLIPPER = 'M-11.4-26C-5.6-28 1.6-23.4 6.6-17.4C9.4-14 12.4-11.6 13.4-9.6C14-8.2 12.8-7.2 11-7.2C2-7-7-11.6-11.6-18.6C-13.4-21.4-13.8-25-11.4-26Z';
const FLOE = 'M-48-8.4H50L45.4-1.6Q44.4 0 42.4 0H-40.6Q-42.6 0-43.4-1.4Z';
const FLOE_TOP = 'M-47-9.2L-36-11.2H37L49-9.2Q51-8.4 49-7.6L34-4.8L12-6L-12-4.6L-34-5.6L-47-7.6Q-49-8.4-47-9.2Z';
const FLOE_SHADE = 'M-12-4.6V-7H12V-6L7.4 0H-17Z';

/** Whiskers, two pale pads, nose and mouth around (0, 0). */
const sealMuzzle = (pale: string, dark: string, whiskers: string) =>
  `${stroked('M-8-.4L-17-2.2M-7.6 1.8L-16 4.4M8-.4L17-2.2M7.6 1.8L16 4.4', whiskers, 1)}<g fill="${pale}"><ellipse cx="-3.7" rx="5" ry="4.2"/><ellipse cx="3.7" rx="5" ry="4.2"/></g>
  ${filled('M-2.9-4.6C-1.7-5.8 1.7-5.8 2.9-4.6C3.5-3.4 1.4-1.2 0-1.2S-3.5-3.4-2.9-4.6Z', dark)}${stroked('M-4.3 1.5C-3.3 3.2-.7 3.2 0 .8C.7 3.2 3.3 3.2 4.3 1.5', dark, 1.1)}`;

const SPOTS = [[2, -35, 2.8, 30], [11, -31.6, 2.3, 30], [8.4, -25, 1.9, 20], [18.6, -26, 2.6, 30], [26.4, -20.6, 2, 20], [16, -19, 1.7, 0]] as const;

const paleFur = (body: string) => mix(body, '#FFF6E8', 0.72);
const clawColor = ({ body, colors }: DrawContext) => mix(body, colors.dark, 0.45);

const spotsOn = (body: string, places: readonly (readonly [x: number, y: number, size: number, turned: number])[]) =>
  `<g fill="${mix(body, WHITE, 0.36)}" data-flat="1">${places.map(([x, y, size, turned]) => `<ellipse cx="${x}" cy="${y}" rx="${size}" ry="${round2(size * 0.68)}" transform="rotate(${turned} ${x} ${y})"/>`).join('')}</g>`;

function sealHead({ body, colors, onDark }: DrawContext): string {
  const { dark } = colors;
  const pale = paleFur(body);
  return `${filled(SEAL_HEAD, body)}<g data-flat="1" transform="translate(-21.6 -36.8)">${sealMuzzle(pale, dark, onDark ? pale : dark)}</g>${eyes(-21.6, -45.6, 9.4, 13.6, { pupil: dark, shade: shadingFor(colors)(WHITE)[1] })}`;
}

function sealOnIce(context: DrawContext): string {
  const { body, colors, onDark } = context;
  const { dark, main, chart } = colors;
  const ice = mix(main, chart, onDark ? 0.34 : 0.16);
  const floe = filled(FLOE, ice) + filled(FLOE_SHADE, mix(ice, chart, 0.2)) + filled(FLOE_TOP, mix(main, WHITE, 0.74));
  return `<g data-flat="1">${floe}${filled(FAR_HIND_FLIPPER, mix(body, dark, 0.22))}</g>${filled(SEAL_BODY, body)}<g data-flat="1">${filled(SEAL_BELLY, paleFur(body))}</g>${spotsOn(body, SPOTS)}
  ${filled(FORE_FLIPPER, body)}<g data-flat="1">${stroked('M5.4-11.4L9.4-9M2.2-10.4L5.6-8.6', clawColor(context), 1)}</g>${sealHead(context)}`;
}

// ── Close-up: it comes up through its breathing hole ──

const NECK = 'M-24.6-51C-27-36-33-20-36 9H38C35-20 29-36 24.8-51Z';
/** Broken ice on both sides of the hole: front faces, shaded faces and snowy tops. */
const BROKEN_ICE = 'M-58 0L-54-10L-42-17L-31-12L-27-5L-20 0ZM22 0L28-9L36-13L46-11L54-5L57 0Z';
const BROKEN_ICE_SHADE = 'M-42-9L-31-12L-27-5L-20 0H-39ZM39-6.4L46-11L54-5L57 0H42Z';
const BROKEN_ICE_TOP = 'M-54-10L-42-17L-31-12L-42-9ZM28-9L36-13L46-11L39-6.4Z';

function sealInHole(context: DrawContext): string {
  const { body, colors: { main, chart }, scale } = context;
  const ice = mix(main, chart, 0.16);
  const neck = filled(NECK, body) + spotsOn(body, [[-24, -26, 2.8, -60], [-16, -17, 3.4, -20], [2, -21, 2.6, 10], [13, -13, 3.2, 20], [25, -24, 3.2, 60], [-5, -9, 2.4, 0]]);
  const chunks = `<g data-flat="1">${filled(BROKEN_ICE, ice)}${filled(BROKEN_ICE_SHADE, mix(ice, chart, 0.24))}${filled(BROKEN_ICE_TOP, mix(main, WHITE, 0.6))}</g>`;
  return inside(`M-90-95H90V${round2(-0.7 / scale)}H-90Z`, `${neck}<g transform="translate(37 27) scale(1.76)">${sealHead(context)}</g>${chunks}`); // the thick line stays whole
}

export const penguinsSubjects: readonly Subject[] = [
  {
    name: 'Emperor with egg',
    coat: { onLight: '#5A7698', onDark: '#7E9CBF', closeup: '#5A7698' },
    standing: { outline: [[-25, -72, 20, -53], [-28, -53, 26.5, -35], [-16, -35, 28.5, -25], [-24, -25, 28.5, -4], [-25, -4, 32, 0]], draw: standingEmperor },
    closeup: { outline: [[-31, -88.5, 10, -81], [-36, -81, 22, -64], [-40, -64, 30, -42], [-24, -42, 32, -29], [-37, -29, 34, 0]], draw: emperorOnLine, drawFront: toesOverLine },
  },
  {
    name: 'Seal on ice',
    coat: { onLight: '#8A7768', onDark: '#BFB0A2', closeup: '#8A7768' },
    standing: { outline: [[-35, -57.5, -7, -47], [-39.5, -47, 13, -30], [29.5, -47, 55.5, -28], [-35, -38, 48, -12], [-48.5, -12, 50.5, 0]], draw: sealOnIce },
    closeup: { outline: [[-19, -74.5, 19, -65], [-26, -65, 27, -43], [-32, -43, 34, -17], [-49, -17, 35, -13], [-58, -13, 57, 0]], draw: sealInHole },
  },
];
