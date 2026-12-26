/** Two more subjects for the topic `ocean`: a crab with raised claws, and a jellyfish. */
import { WHITE, contrast, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { relight } from '../../drawing/light';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import { calmShading } from '../ocean';
import type { LookColors } from '@postr/shared';

const inside = (outline: string, inner: string) => `<g style="clip-path:path('${outline}') view-box">${inner}</g>`;

/** Draws the right half of an animal and the same half in a mirror. */
const bothSides = (markup: string) => `${markup}<g transform="scale(-1 1)">${markup}</g>`;

/** Red and orange get the octopus's calmer shade. */
const calm = (markup: string, colors: LookColors) =>
  `<g data-flat="1">${relight(markup, (fill) => calmShading(fill, colors), { smallestArea: 46 })}</g>`;

// ── The crab ──

const CARAPACE =
  'M0-41C8.4-41 15.4-40.2 20.8-37.2C26-34.2 28.2-29.6 26.4-24C23.4-15 13-9.4 0-9.4S-23.4-15-26.4-24C-28.2-29.6-26-34.2-20.8-37.2C-15.4-40.2-8.4-41 0-41Z';
const EYE_STALK =
  'M4.8-36.4C6-39 5.8-41.4 4-43.3C2.3-45.1 1.2-47.4 1.2-50C1.2-54.4 4.8-58 9.2-58S17.2-54.4 17.2-50C17.2-47.4 16.1-45.1 14.4-43.3C12.6-41.4 12.4-39 13.6-36.4Z';
const ARM = 'M18-18.4C26-16.8 35-16.8 38.8-23C41-26.6 40-32 37.4-37.4H29C30.6-33.6 30.8-30.4 28.6-29.4C26-28.4 23-30 19-32.4Z';

/** One walking leg, its tip on (0, 0). A crab has four pairs of these, and one pair of claws. */
const LEG =
  'M-18-19.4C-11-22.4-2-22 2-17.6C4.8-14.4 3.9-7.6 .9-.7C.5 .3-.7 .2-.6-.9C-.2-6.4-.6-10.6-2.4-12.6C-5-15.2-12-15.4-18-14.6Z';
/** Where each tip of the right side stands, and how large that leg is. */
const LEGS = [[43, 1.02], [34, 0.9], [25.2, 0.78], [16.6, 0.66]] as const;

/** The right claw, its wrist on (0, 0): the palm runs on into the finger that stands still, the other finger moves. */
const PALM =
  'M0 1C-7.4 .6-12-5.6-10.9-13.6C-9-17.8-4.8-18.6-2-16.4C2.6-20 4.8-25.6 3-32.6C2.8-33.6 3.8-34.2 4.6-33.6C12-28.6 16-20.8 14.6-12.4C13.4-4.6 7.4 1.3 0 1Z';
const FINGER = 'M-10.8-12.6C-15.6-19-13.6-28.4-5.4-33.4C-4.4-34-3.4-33.2-3.8-32.2C-5.8-26.6-5-21.4-2-16.4C-3.6-11.6-8-10.2-10.8-12.6Z';

const mouthColor = ({ body, line, colors }: DrawContext) => (contrast(colors.dark, body) > 2 ? colors.dark : line);

/** The shell with the pale rim of its underside, two eyes on stalks and the face. */
function crabBody(context: DrawContext): string {
  const { body, colors } = context;
  const underside = inside(CARAPACE, filled('M-32-22.4C-19-12.4 19-12.4 32-22.4V0H-32Z', mix(body, '#FFF0D6', 0.72)));
  const spots = `<g fill="${calmShading(body, colors)[1] ?? body}"><ellipse cx="12.6" cy="-34.6" rx="2.6" ry="1.7" transform="rotate(12 12.6 -34.6)"/><ellipse cx="19" cy="-30.4" rx="2.1" ry="1.6" transform="rotate(48 19 -30.4)"/><ellipse cx="-17.4" cy="-32.4" rx="2" ry="1.4" transform="rotate(-34 -17.4 -32.4)"/></g>`;
  return `${calm(bothSides(filled(EYE_STALK, body)) + filled(CARAPACE, body), colors)}<g data-flat="1">${underside}${spots}</g>
  ${eyes(0, -49.8, 12, 18.4, { pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] })}${smile(0, -26.4, 9.6, mouthColor(context))}`;
}

const crabClaw = (body: string) => filled(PALM, body) + filled(FINGER, body);

function standingCrab(context: DrawContext): string {
  const { body, colors } = context;
  const behind = calmShading(body, colors)[1] ?? body;
  // Every other leg is a little darker, so that the four of a side can be counted.
  const tones = [mix(behind, colors.dark, 0.2), behind];
  const legs = bothSides(LEGS.map(([x, size], i) => `<path transform="translate(${x} 0) scale(${size})" d="${LEG}" fill="${tones[i % 2]}"/>`).join(''));
  const arm = (place: string) => `${filled(ARM, body)}<g transform="${place}">${crabClaw(body)}</g>`;
  const arms = `<g transform="scale(-1 1)">${arm('translate(34.4 -34.8) rotate(2) scale(.98)')}</g>${arm('translate(34 -34) rotate(6) scale(.9)')}`;
  return `<g data-flat="1">${legs}</g>${calm(arms, colors)}${crabBody(context)}`;
}

// ── Close-up: it looks over the line and holds on to it ──

function crabBehindLine(context: DrawContext): string {
  const { body, colors, scale } = context;
  const floor = round2(-0.7 / scale); // the thick line stays whole
  const arms = bothSides(filled('M34-10C39-23 51-29.6 57.4-23.4C61.4-19 60.8-8 59.4 6H42Z', body));
  return inside(`M-90-90H90V${floor}H-90Z`, `${calm(arms, colors)}<g transform="translate(0 30) scale(1.68)">${crabBody(context)}</g>`);
}

function clawsOnLine({ body, colors }: DrawContext): string {
  const place = 'translate(51.6 -10.6) rotate(-111) scale(-.88 .88)'; // the line runs through the gap, and the headings below stay free
  const rim = `<g transform="${place}"><path d="${PALM}${FINGER}" fill="none" stroke="${WHITE}" stroke-width="3.3" stroke-linejoin="round" data-flat="1"/></g>`;
  return bothSides(rim) + calm(bothSides(`<g transform="${place}">${crabClaw(body)}</g>`), colors);
}

// ── The jellyfish: a mauve stinger, with four frilled mouth arms and eight tentacles ──

/** The lobes of the bell's edge, from right to left, lower in the middle. */
const lobes = (up: number) =>
  `C29-${42 + up} 21-${40.6 + up} 20.6-${44 + up}C20.6-${39.6 + up} 12.8-${38.6 + up} 12.6-${42.2 + up}C12.6-${37.4 + up} 4.4-${36.8 + up} 4.2-${41.2 + up}C4.2-${36.4 + up}-4.2-${36.4 + up}-4.2-${41.2 + up}` +
  `C-4.4-${36.8 + up}-12.6-${37.4 + up}-12.6-${42.2 + up}C-12.8-${38.6 + up}-20.6-${39.6 + up}-20.6-${44 + up}C-21-${40.6 + up}-29-${42 + up}-28.6-${47 + up}Z`;
const DOME = 'C-29-66-16.4-77 0-77S29-66 28.6-';
const BELL = `M-28.6-47${DOME}47${lobes(0)}`;
const UPPER_BELL = `M-28.6-51${DOME}51${lobes(4)}`;

/** The bell above its pale rim. The light follows the smooth dome, the shade every lobe. */
function upperBell(body: string, colors: LookColors): string {
  const [lit, shaded] = calmShading(body, colors);
  const crescent = lit ? inside(UPPER_BELL, `<path transform="translate(2.2 1.8)" d="M-90-95H90V0H-90ZM-28.6-51${DOME}51V-20H-28.6Z" fill="${lit}" fill-rule="evenodd"/>`) : '';
  return `<g data-flat="1">${relight(filled(UPPER_BELL, body), () => [null, shaded])}${crescent}</g>`;
}

/** A mouth arm that hangs from (x, y): a swaying ribbon whose frills lie left and right in turn. */
function frilledArm(x: number, y: number, length: number, lean: number): string {
  const at = (share: number, out: number) => {
    const middle = x + lean * share ** 1.4 + 2.4 * Math.sin(share * 5.4);
    return `${round2(middle + out * (1 - 0.74 * share))} ${round2(y + length * share)}`;
  };
  const frill = (from: number, to: number, side: 1 | -1) =>
    `C${at(from + (to - from) * 0.05, side * 6.8)} ${at(from + (to - from) * 0.95, side * 6.8)} ${at(to, to === 1 ? 0 : side * 2.6)}`;
  const down = [0, 0.27, 0.53, 0.78, 1].slice(1).map((to, i, ends) => frill(ends[i - 1] ?? 0, to, -1));
  const up = [0.88, 0.65, 0.4, 0.13, 0].map((to, i, ends) => frill(ends[i - 1] ?? 1, to, 1));
  return `M${at(0, -2.6)}${down.join('')}${up.join('')}Z`;
}

const TENTACLES = [-23, -16.4, -9.8, -3.4, 3.4, 9.8, 16.4, 23]
  .map((x, i) => `M${x}-44c-4 9 5 15 2.4 24s5 9 ${round2(2 + i * 0.4)} ${[14, 17, 12, 18, 13, 18, 14, 11][i]}`).join('');
const WARTS = [[9.4, -70.6, 2], [16.4, -66, 1.6], [19.4, -58.6, 1.8], [-13.4, -69, 1.5], [1.4, -72.4, 1.3]] as const;

/** It leans toward the title, so everything that hangs trails behind it. */
const swimming = (inner: string) => `<g transform="rotate(-8 0 -40)">${inner}</g>`;

/** The two mouth arms in front, each with its own length. */
const frontArms = (body: string, first: number, second: number) =>
  filled(frilledArm(-3.6, -44, first, 4) + frilledArm(3.4, -44, second, 13), mix(body, WHITE, 0.62));

function jellyfish(context: DrawContext, armsInFront = frontArms(context.body, 39, 36)): string {
  const { body, colors } = context;
  const pale = mix(body, WHITE, 0.4);
  const armsBehind = filled(frilledArm(-10, -44, 31, 3) + frilledArm(9, -44, 33, 10), mix(body, WHITE, 0.24));
  const warts = WARTS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return swimming(`<g data-flat="1">${stroked(TENTACLES, mix(body, colors.dark, 0.16), 1.5)}${armsBehind}${armsInFront}${filled(BELL, pale)}</g>
  ${upperBell(body, colors)}<g data-flat="1" fill="${pale}">${warts}</g>
  ${eyes(-2, -59, 12.4, 17.6, { pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] })}${smile(-2.6, -50.4, 7.4, mouthColor(context))}`);
}

// ── Close-up: the bell above the line, two of its arms over it ──

const enlarged = (inner: string) => `<g transform="translate(-2 29) scale(1.55)">${inner}</g>`;
const longArms = (body: string) => frontArms(body, 30.6, 33);

const jellyfishBehindLine = (context: DrawContext) =>
  inside(`M-90-95H90V${round2(-0.7 / context.scale)}H-90Z`, enlarged(jellyfish(context, longArms(context.body)))); // the thick line stays whole

/** Only from the line on, because higher up a white rim would cut into the arms behind. */
function armsOverLine({ body, scale }: DrawContext): string {
  const from = (above: number, inner: string) => inside(`M-90 ${round2(-above / scale)}H90V20H-90Z`, enlarged(swimming(inner)));
  const arms = longArms(body);
  const rim = arms.replace(/fill="[^"]*"/, `fill="none" stroke="${WHITE}" stroke-width="2"`);
  return `<g data-flat="1">${from(1.2, rim)}${from(2, arms)}</g>`;
}

export const oceanSubjects: readonly Subject[] = [
  {
    name: 'Crab',
    coat: { onLight: '#D8402F', onDark: '#FA8A58', closeup: '#D8402F' },
    standing: { outline: [[-50, -68, -22, -34], [23, -67, 49, -34], [-18, -59, 18, -38], [-41, -42, 41, -20], [-47, -23, 47, 0]], draw: standingCrab },
    closeup: { outline: [[-29, -68, 29, -36], [-43, -41, 43, -24], [-61, -28, 61, 0]], draw: crabBehindLine, drawFront: clawsOnLine },
  },
  {
    name: 'Jellyfish',
    coat: { onLight: '#D6589C', onDark: '#FF9CC8', closeup: '#D6589C' },
    standing: { outline: [[-23, -78, 21, -69], [-31, -69, 28, -38], [-26, -39, 30, -19], [-20, -20, 35, 0]], draw: (context) => jellyfish(context) },
    closeup: { outline: [[-29, -91, 23, -83], [-41, -84, 34, -72], [-49, -73, 41, -30], [-41, -31, 43, 0]], draw: jellyfishBehindLine, drawFront: armsOverLine },
  },
];
