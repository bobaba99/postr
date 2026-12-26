/** More drawings for space: an astronaut on the Moon, and a rocket on its launch site. */
import { WHITE, alike, contrast, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject, Subject } from '../../drawing/types';
import { spaceSubjects } from './spaceSubjects';

/** A box with rounded sides as four long curves; the higher `fullness`, the squarer. 0.55 is an ellipse. */
function pillow(x: number, y: number, halfWidth: number, halfHeight: number, fullness = 0.8): string {
  const [left, right, top, bottom] = [x - halfWidth, x + halfWidth, y - halfHeight, y + halfHeight].map(round2);
  const [innerLeft, innerRight] = [round2(x - halfWidth * fullness), round2(x + halfWidth * fullness)];
  const [innerTop, innerBottom] = [round2(y - halfHeight * fullness), round2(y + halfHeight * fullness)];
  return (
    `M${left} ${y}C${left} ${innerTop} ${innerLeft} ${top} ${x} ${top}C${innerRight} ${top} ${right} ${innerTop} ${right} ${y}` +
    `C${right} ${innerBottom} ${innerRight} ${bottom} ${x} ${bottom}C${innerLeft} ${bottom} ${left} ${innerBottom} ${left} ${y}Z`
  );
}

// ── An astronaut ──

const VIOLET = '#5B3FC4';
export const LILAC = '#A79BEA';

interface SuitColors {
  /** Boots, backpack and the frame of the visor: violet, or lilac on a dark banner. */
  gear: string;
  /** Gloves, neck ring and tether. */
  accent: string;
}

const suitColors = ({ body, onDark, colors }: DrawContext): SuitColors => ({
  gear: onDark || alike(body, VIOLET, 45) ? LILAC : VIOLET,
  accent: alike(body, colors.bright) ? colors.main : colors.bright,
});

/** The backpack, the raised arm, the body and the other arm, down to the belt. */
function suit({ body, colors }: DrawContext, { gear, accent }: SuitColors): string {
  const glove = (place: string) =>
    `<g transform="${place}"><path d="M-4.8 1V-3C-7.6-3.6-9-5.8-8.5-7.6C-7.9-9.2-5.9-9.2-4.6-7.4C-4.4-12 4.6-12 4.6-6.4V1Z" fill="${accent}"/><rect data-flat="1" x="-5.8" y="-.4" width="11.6" height="3.4" rx="1.5" fill="${gear}"/></g>`;
  return `${filled('M-14-40H14Q18.8-40 18.8-35V-20Q18.8-15.6 14-15.6H-14Q-18.8-15.6-18.8-20V-35Q-18.8-40-14-40Z', gear)}
  ${filled('M6-36C12-36.4 23.6-34 25-43L34.4-42.4C34.8-30 27-24.2 8-25.4Z', body)}${glove('translate(29.9 -45.3) rotate(5)')}
  ${filled('M-9-36.5H9C13.6-36.5 15.4-33 15.4-28.6V-20C15.4-15.6 13-13.4 9-13.4H-9C-13-13.4-15.4-15.6-15.4-20V-28.6C-15.4-33-13.6-36.5-9-36.5Z', body)}
  <g data-flat="1"><rect x="-11" y="-41" width="22" height="5.8" rx="2" fill="${accent}"/><rect x="-5.6" y="-32.8" width="16" height="8.6" rx="2" fill="${gear}"/><circle cx="-1.8" cy="-28.5" r="1.7" fill="${accent}"/><circle cx="2.4" cy="-28.5" r="1.7" fill="${WHITE}"/><circle cx="6.6" cy="-28.5" r="1.7" fill="${colors.main}"/></g>
  ${filled('M-8.4-36C-15.6-36-21.8-32.4-23.4-22.6L-14.4-20.4C-14.2-24-12.4-25.8-9.4-26.6C-5.4-27.8-4.8-35.6-8.4-36Z', body)}${glove('translate(-19.6 -18.6) rotate(192)')}`;
}

/** A round helmet, turned toward the title, with an ear piece on the far side and light on its dark glass. */
function helmet({ body, colors }: DrawContext, { gear, accent }: SuitColors): string {
  const eyeShade = shadingFor(colors)(WHITE)[1];
  return `<circle data-flat="1" cx="15.8" cy="-52.6" r="4.4" fill="${accent}"/>${filled(pillow(-1, -54, 18.8, 17.8, 0.64), body)}
  <g data-flat="1">${filled(pillow(-3.6, -53.4, 15, 12.8, 0.72), gear)}${filled(pillow(-3.8, -53.4, 13, 10.8, 0.72), colors.dark)}${stroked('M3.6-61.6C5.4-60.8 6.6-59.6 7.2-57.8', mix(colors.dark, WHITE, 0.55), 1.5)}</g>
  ${eyes(-4.8, -53.2, 10, 13, { pupil: colors.dark, shade: eyeShade })}${smile(-4.8, -46.6, 5.4, WHITE)}`;
}

/** The tether falls over the line and hangs down the sheet's margin, a snap hook at its end. */
function tether({ reach, hang, colors }: DrawContext, { accent }: SuitColors): string {
  if (reach > 44) return ''; // beside a logo the margin is farther away than the tether can reach
  const x = round2(Math.max(22, reach));
  const end = Math.min(20, hang - 8);
  const hook = `M${x} ${round2(end + 0.6)}V${round2(end + 1.6)}M${x} ${round2(end + 2.2)}C${round2(x - 4)} ${round2(end + 2.4)} ${round2(x - 3)} ${round2(end + 8)} ${x} ${round2(end + 7.6)}C${round2(x + 3)} ${round2(end + 7.2)} ${round2(x + 2.6)} ${round2(end + 4)} ${round2(x + 1.8)} ${round2(end + 3)}`;
  return `<g data-flat="1">${stroked(`M15-19.4C23-20 ${x}-9 ${x} 0V${round2(end)}`, accent, 2.4)}${stroked(hook, colors.dark, 1.5)}</g>`;
}

function standingAstronaut(context: DrawContext): string {
  const { body } = context;
  const colors = suitColors(context);
  const leg = 'M12.8-18C13.4-13 13.4-9 13-5H1.2C.9-9 .8-13 1-18Z';
  const boot = 'M14.8 0C15.8 0 16-1 16-1.8C16-4.8 13.6-6.6 10.4-6.6H1.6Q.8-6.6 .8-5.8V-1Q.8 0 1.8 0Z';
  const mirrored = (path: string, color: string) => `${filled(path, color)}<path transform="scale(-1 1)" d="${path}" fill="${color}"/>`;
  return `${tether(context, colors)}${mirrored(leg, body)}${mirrored(boot, colors.gear)}${suit(context, colors)}${helmet(context, colors)}`;
}

/** The same astronaut from the belt up, half again as large, behind the line. */
function largeAstronaut(context: DrawContext): string {
  const colors = suitColors(context);
  return `<g transform="translate(0 36.8) scale(1.6)">${suit(context, colors)}${helmet(context, colors)}</g>`;
}

const astronaut: Subject = {
  name: 'Astronaut',
  coat: { onLight: WHITE, onDark: WHITE, closeup: '#C3BAF2' },
  standing: { outline: [[-19.6, -72, 17.7, -56.5], [-19.8, -56.5, 35.6, -31], [-25.5, -31, 35.6, 0]], draw: standingAstronaut },
  closeup: { outline: [[-23.3, -78.5, 20.1, -71], [-31.7, -71, 28.4, -53.5], [-31.7, -53.5, 56.9, -13], [-37.3, -13, 49.7, 0]], draw: largeAstronaut },
};

// ── A rocket ──

/** The rocket with its flame. The nozzle ends at y = -11.6; the flame reaches (0, 0). */
function rocket({ body, line, colors, onDark }: DrawContext): string {
  const eyeShade = shadingFor(colors)(WHITE)[1];
  const accent = alike(body, colors.bright) ? colors.main : colors.bright;
  const band = contrast(body, WHITE) > 1.4 ? mix(body, WHITE, 0.66) : accent;
  const fin = 'M12.6-36C22-32.6 27.4-25.6 27.4-14.6V-11C27.4-9.4 25.6-9 24.6-10.4C21.2-14.6 16.4-17.4 9.4-18.4Z';
  return `<g data-flat="1">${filled('M-7.6-13C-10-7-5.8-4 0 1C5.8-4 10-7 7.6-13Z', colors.bright)}${filled('M-4.4-13C-6-8.6-3.4-6.4 0-3.6C3.4-6.4 6-8.6 4.4-13Z', colors.main)}${filled('M-7.4-18H7.4L9.4-11.6H-9.4Z', onDark ? LILAC : colors.dark)}</g>
  ${filled(fin, accent)}<path transform="scale(-1 1)" d="${fin}" fill="${accent}"/>
  ${filled('M11.4-63.9C14.7-57.4 16.6-49.9 16.6-42C16.6-32 14-23 10.4-16H-10.4C-14-23-16.6-32-16.6-42C-16.6-49.9-14.7-57.4-11.4-63.9Z', body)}
  ${filled('M0-78C5-73.8 9.4-68.4 12.4-61.9C5-59-5-59-12.4-61.9C-9.4-68.4-5-73.8 0-78Z', accent)}
  <g data-flat="1">${filled('M14.6-27C14.2-25.5 13.8-24 13.3-22.6C5-19.8-5-19.8-13.3-22.6C-13.8-24-14.2-25.5-14.6-27C-5.4-23.9 5.4-23.9 14.6-27Z', band)}</g>
  ${eyes(-1.2, -45, 11, 14.4, { pupil: colors.dark, shade: eyeShade })}${smile(-1.4, -35, 7, line)}`;
}

/** Smoke rolls over the ground in two layers, 77 wide and 20 high. */
const smoke = (pale: string, paler: string) =>
  `<g data-flat="1">${filled('M-30 0C-40-3-38-14.4-28.6-13.6C-27-21-17-21.4-14.6-14C-11.6-17.4-6-16-5-10.4C-3-12 3-12 5-10.4C6-16 11.6-17.4 14.6-14C17-21.4 27-21 28.6-13.6C38-14.4 40-3 30 0Z', pale)}
  ${filled('M-34 0C-39-1.4-38.4-7.8-31.6-8C-30.6-13-23.4-13.6-20.4-9C-17.6-12-11.4-11.4-10-7.4C-7-9.4-1.6-8.6 0-5.4C1.6-8.6 7-9.4 10-7.4C11.4-11.4 17.6-12 20.4-9C23.4-13.6 30.6-13 31.6-8C38.4-7.8 39-1.4 34 0Z', paler)}</g>`;

const standingRocket = (context: DrawContext) =>
  `<g transform="translate(0 -6) scale(.92)">${rocket(context)}</g>${context.onDark ? smoke('#B9AEEC', '#E9E5FB') : smoke('#EAE3F0', WHITE)}`;

/** The rocket, half again as large, climbs out from behind the line toward the title … */
const largeRocket = (context: DrawContext) => `<g transform="translate(4 19) rotate(-11) scale(1.42)">${rocket(context)}</g>`;

/** … and its smoke rolls over it. */
const smokeOnTheLine = () => `<g transform="translate(2 3) scale(1.36 .84)">${smoke('#C6BBF0', '#E6E1FA')}</g>`;

const rocketLiftingOff: Subject = {
  name: 'Rocket',
  coat: { onLight: 'chart', onDark: 'main', closeup: 'chart' },
  standing: { outline: [[-7.8, -78, 7.8, -69], [-15.3, -69, 15.3, -37.5], [-25.2, -37.5, 25.2, -18.5], [-37.3, -18.5, 37.3, 0]], draw: standingRocket },
  closeup: { outline: [[-26.8, -90, 2.1, -73.5], [-31.8, -73.5, 17, -33.5], [-38.1, -33.5, 40.8, -8.5], [-48.7, -8.5, 52.7, 0]], draw: largeRocket, drawFront: smokeOnTheLine },
};

// ── The Moon behind the astronaut: a lander, a habitat, a cart with rocks, and the Earth in the sky ──

/** The lower half with its legs stays on the Moon; the upper half flies home. */
const lander: SceneryObject = {
  width: 28,
  height: 31,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      stroked('M-8.6-10.4L-11.8-1.4M8.6-10.4L11.8-1.4M-6.6-6.4L-10.6-4.4M6.6-6.4L10.6-4.4', rim, 1.5),
      stroked('M-13.4-.7H-9.6M9.6-.7H13.4', lit, 1.5),
      filled('M-2.6-6H2.6L4-2.2H-4Z', deep),
      filled('M-8.6-14.6H8.6L10.4-12.4V-8L8.4-5.8H-8.4L-10.4-8V-12.4Z', near),
      filled('M4.4-14.6H8.6L10.4-12.4V-8L8.4-5.8H4.4Z', deep),
      filled('M-7.6-14.6V-21.4L-4.6-26H4.6L7.6-21.4V-14.6Z', rim),
      filled('M3.6-26H4.6L7.6-21.4V-14.6H3.6Z', near),
      stroked('M-9-14.6H9', lit, 1.6),
      stroked('M3-26V-28.2M.6-30.2C1.4-27.8 4.6-27.8 5.4-30.2', lit, 1.3),
      `<circle cx="-2" cy="-20.6" r="2.7" fill="${deep}"/><circle cx="-2" cy="-20.6" r="1.7" fill="${warm}"/>`,
    ].join(''),
};

/** A dome to live in, with a lit window and an airlock. */
const habitat: SceneryObject = {
  width: 27,
  height: 18.4,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      filled('M6-1V-7.4C6-11 13.4-11 13.4-7.4V-1Z', near),
      filled('M8.2-1V-6.6C8.2-8.6 11.4-8.6 11.4-6.6V-1Z', deep),
      filled('M-13-1C-13-10.4-9.4-15.4-3-15.4C3.4-15.4 7-10.4 7-1Z', rim),
      filled('M1.2-14.6C5-12.6 7-7.8 7-1H3.4C3.4-6.8 2.8-11.4 1.2-14.6Z', near),
      stroked('M-3-15.4V-17.6M-13-1H13', lit, 1.7),
      filled('M-9.4-9.6H-.6Q.6-9.6 .6-8.4V-6.6Q.6-5.4-.6-5.4H-9.4Q-10.6-5.4-10.6-6.6V-8.4Q-10.6-9.6-9.4-9.6Z', warm),
      stroked('M-6.8-9.6V-5.4M-3.2-9.6V-5.4', rim, 1.1, 'butt'),
    ].join(''),
};

/** The hand cart that carries the astronaut's samples. */
const cartOfRocks: SceneryObject = {
  width: 18,
  height: 11.6,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      stroked('M-5-4.4V-.7', near, 1.4),
      stroked('M-5.6-6.2L-8.4-10H-6.6', lit, 1.4),
      filled('M-5.4-6.6C-5.6-9.4-3.4-10.4-1.6-9.4L.4-6.6Z', rim),
      filled('M3.8-6.6L4.6-9.4C6.4-10.2 8.4-8.8 8-6.6Z', rim),
      filled('M-1.4-6.6C-1.6-10 0-11.6 2.4-11.2C4.8-10.8 5.6-9 5.2-6.6Z', warm),
      filled('M-6.6-7H8.6L7.2-3.6H-5.4Z', near),
      `<circle cx="3" cy="-2.9" r="2.9" fill="${deep}"/><circle cx="3" cy="-2.9" r="1.1" fill="${lit}"/>`,
    ].join(''),
};

/** The Earth with ice, clouds and land of no special place, so a mirror cannot make it wrong. */
const earth: SceneryObject = {
  width: 17,
  height: 17,
  draw: ({ near, deep, rim, lit }) =>
    [
      `<circle r="8.3" fill="${near}"/>`,
      filled('M4.8-6.8C7-5.2 8.3-2.8 8.3 0C8.3 4.6 4.6 8.3 0 8.3C-2.8 8.3-5.2 7-6.8 4.8C1.6 6.6 6.8 1.6 4.8-6.8Z', deep),
      filled('M-7.7-3C-6.6-5.6-4.6-6.4-2.4-6C-.8-5.8 .6-6.6 1.8-5.4C3-4.2 1.6-3.2 .6-2.4C-.4-1.6 .4-.4-.6 .8C-1.6 2-3 1.2-3.4-.4C-3.8-1.8-5.4-1.4-7.7-3Z', rim),
      filled('M3 1.4C4.2 .2 6.6 .6 7 2C7.4 3.6 5.8 5.2 4.2 5C2.6 4.8 1.8 2.6 3 1.4ZM-8.1 1.6C-7 .4-5.6 1.8-5.2 3.2C-5 4.4-5.8 5-6.6 5C-7.4 4-7.9 2.8-8.1 1.6Z', rim),
      filled('M-4.2-7.2C-1.6-6.2 1.6-6.2 4.2-7.2C1.8-8.7-1.8-8.7-4.2-7.2Z', lit),
      stroked('M1-2.2C2.6-3.4 4-1.2 6.4-2.6M-3.4 5.6H-.6', lit, 1.2),
    ].join(''),
};

// ── The rocket's launch site: its tower, a radio dish, a round tank and a telescope in the sky ──

const launchTower: SceneryObject = {
  width: 19,
  height: 32,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      stroked('M-5-1.6L2-7.6L-5-13.6L2-19.6L-5-25', near, 1.4),
      stroked('M-5.4-1V-25.6M2.4-1V-25.6', rim, 1.9),
      filled('M2.4-21.8H9.4V-19.4H2.4ZM2.4-12.6H9.4V-10.2H2.4Z', near),
      filled('M8-23H9.6V-18.2H8ZM8-13.8H9.6V-9H8Z', lit),
      filled('M-7.6-26.8H4.6V-24.4H-7.6Z', lit),
      stroked('M-1.5-26.8V-30', near, 1.3),
      `<circle cx="-1.5" cy="-30.4" r="1.6" fill="${warm}"/>`,
      filled('M-9.4-2H9.4V0H-9.4Z', deep),
    ].join(''),
};

/** A radio telescope: a bowl with its receiver in front of it. */
const radioDish: SceneryObject = {
  width: 24,
  height: 23,
  draw: ({ near, rim, lit, warm }) =>
    `${filled('M-2.2-11H3.4L6.6 0H-5.4Z', near)}<g transform="translate(0 -13) rotate(32)">${stroked('M-6-1.6L0-8.4L6-1.6', near, 1.2)}<circle cy="-8.6" r="1.7" fill="${warm}"/>${filled('M-11-2.6C-9.4 4.6-4.6 6.4 0 6.4C4.6 6.4 9.4 4.6 11-2.6Z', rim)}<ellipse cy="-2.6" rx="11" ry="2.4" fill="${lit}"/></g>`,
};

/** A tank for very cold fuel is a ball, held at its middle by columns. */
const roundTank: SceneryObject = {
  width: 15,
  height: 15,
  draw: ({ near, deep, rim, lit, warm }) =>
    [
      `<circle cy="-7.6" r="6.2" fill="${rim}"/>`,
      filled('M2.8-13.1C4.9-12 6.2-10 6.2-7.6C6.2-4.2 3.4-1.4 0-1.4C-2.4-1.4-4.4-2.6-5.4-4.6C1-3.4 5-7.8 2.8-13.1Z', near),
      stroked('M-6-7.4V-.7M-2.1-6.8V-.7M2.1-6.8V-.7M6-7.4V-.7', deep, 1.2),
      stroked('M-6.4-7.6C-3-6.7 3-6.7 6.4-7.6', lit, 1.5),
      stroked('M-1.8-14.1H1.8', warm, 1.5),
    ].join(''),
};

/** Eighteen gold segments around an opening, above the shield that keeps the sun off them. */
const spaceTelescope: SceneryObject = {
  width: 23,
  height: 19,
  draw: ({ near, deep, rim, lit, warm }) => {
    const size = 1.5;
    const segment = (x: number, y: number) => {
      const corners = Array.from({ length: 6 }, (_, i) => `${round2(x + size * 0.92 * Math.cos((i * Math.PI) / 3))} ${round2(y + size * 0.92 * Math.sin((i * Math.PI) / 3))}`);
      return `M${corners.join('L')}Z`;
    };
    const column = (at: number) => {
      const count = 5 - Math.abs(at);
      return Array.from({ length: count }, (_, i) => (at === 0 && i === 2 ? '' : segment(at * 1.5 * size, (i - (count - 1) / 2) * Math.sqrt(3) * size))).join('');
    };
    const mirror = filled([-2, -1, 0, 1, 2].map(column).join(''), lit);
    return `${filled('M-11.4 6.4L0 3.8L11.4 6.4L0 9.6Z', deep)}${filled('M-11.4 5L0 2.4L11.4 5L0 8.2Z', rim)}<g transform="translate(0 -2.4)">${filled('M0-5.6L2.9-4.6L5-2.8V2.8L2.9 4.6L0 5.6L-2.9 4.6L-5 2.8V-2.8L-2.9-4.6Z', near)}${mirror}${stroked('M-4.4 3.4L0 0L4.4 3.4M0 0V-5.4', near, 0.8)}<circle r="1.1" fill="${warm}"/></g>`;
  },
};

// ── Heading icons ──

/** A helmet with its glass, ear pieces and neck ring. */
const helmetIcon = (color: string, hole: string) =>
  `<g fill="${color}"><circle cy="-.8" r="5.4"/><rect x="-6.3" y="-2.4" width="12.6" height="3.2" rx="1.1"/><rect x="-4.4" y="3.8" width="8.8" height="2.4" rx="1"/></g>${filled(pillow(0, -1, 4, 3, 0.75), hole)}${stroked('M1-2.3C1.7-2 2.1-1.5 2.2-.8', color, 1)}`;

/** A rocket on its way up, with one window. */
const rocketIcon = (color: string, hole: string) =>
  `<g transform="translate(1.3 -.9) rotate(40)">${filled('M0-7.2C2.4-5.4 3.5-3.2 3.5-.8C5.2 .4 5.6 2.6 5.2 5.2L2.2 3.6H-2.2L-5.2 5.2C-5.6 2.6-5.2 .4-3.5-.8C-3.5-3.2-2.4-5.4 0-7.2ZM-1.7 4.9H1.7C1.7 6.2 .7 7 0 7.8C-.7 7-1.7 6.2-1.7 4.9Z', color)}<circle cy="-1.9" r="1.45" fill="${hole}"/></g>`;

// ── Bottom borders ──

/** One side of a moon around (0, 0), from its outer edge to the edge of the shadow, an ellipse through both poles that crosses the middle at x = `edge`. */
const moonSide = (radius: number, edge: number, side: 'left' | 'right') =>
  `M0 ${-radius}A${radius} ${radius} 0 0 ${side === 'right' ? 1 : 0} 0 ${radius}A${Math.abs(edge) || 0.01} ${radius} 0 0 ${edge > 0 ? 0 : 1} 0 ${-radius}Z`;

/** The dark plains of the near side, as seen from the northern half of the Earth, on a moon with a radius of 8.8. */
const PLAINS =
  'M-.6-6.2C-2.6-7.6-4.8-6.6-5.4-5C-6.4-5.4-7.9-3.4-7.9-1.4C-8 .4-6.6 1.6-6.4 2.8C-6.3 4.2-5 5.2-4.2 4.3C-3.6 3.4-3.3 5-2.2 4.7C-.9 4.4-.8 2.6-1.8 1.6C-2.6 .8-3.2-.4-2.4-1.6C-1.2-2 .2-2.6 .3-4C.4-5 .1-5.7-.6-6.2Z' +
  'M1-4.6C1-6.2 3.6-6.4 4-4.6C4.2-3.6 5.4-3.6 6.1-2.4C6.6-1.4 6.4-.6 7 .2C7.8 1.4 7.2 3.2 6.2 3.2C5.4 3.2 5.7 1.8 5.2 1.4C5 2.6 4.2 3 3.9 2.2C3.6 1.4 4 .8 3.2 .5C2 .2 1.8-1.6 2.2-2.4C1.4-2.8 1-3.6 1-4.6Z' +
  'M6.2-3.4C6.2-5 7.8-4.4 7.9-2.8C8-1.6 6.4-1.8 6.2-3.4Z';

/** The moon on fifteen days in a row, from new to full: the light grows from the right. Where there is room, a large one ends the line. */
function waxingMoon({ colors, zone }: BorderContext): string {
  const radius = round2(Math.min(6, zone.thin) / 2 - 0.1);
  const large = zone.tall / 2 - 0.2;
  const end = zone.tall ? zone.right - 2 * large - 12 : zone.right;
  const days = 14;
  const every = end - zone.left > 300 ? 1 : 2; // on a narrow sheet every other day
  const step = ((end - zone.left - 2 * radius) / days) * every;
  const moons = Array.from({ length: days / every + 1 }, (_, i) => {
    const edge = round2(radius * Math.cos((Math.PI * i * every) / days));
    // The dark side reaches a little under the lit one, so that no paper shows between them.
    const night = edge > -radius ? filled(moonSide(radius, Math.min(radius, round2(edge + 0.15)), 'left'), colors.dark) : '';
    const day = edge < radius ? filled(moonSide(radius, edge, 'right'), colors.main) : '';
    return `<g transform="translate(${round2(zone.left + radius + step * i)} ${round2(zone.bottom - radius)})">${night}${day}</g>`;
  }).join('');
  if (!zone.tall) return `<g data-flat="1">${moons}</g>`;
  // A full moon has no shaded side, so the look adds no light here either.
  const full = `<circle r="8.8" fill="${colors.main}"/>${filled(PLAINS, mix(colors.main, colors.dark, 0.22))}`;
  return `<g data-flat="1">${moons}<g transform="translate(${round2(zone.right - large)} ${round2(zone.bottom - large)}) scale(${round2(large / 8.8)})">${full}</g></g>`;
}

/** A comet: its tail runs along the whole bottom and, where there is room, sweeps up to its head at the right end. */
function comet({ colors, zone }: BorderContext): string {
  const thin = Math.min(6, zone.thin);
  const width = thin * 0.26;
  const level = zone.bottom - thin / 2;
  const radius = zone.tall ? zone.tall * 0.3 : thin / 2;
  const [x, y] = [zone.right - radius, zone.tall ? zone.bottom - zone.tall + radius : level];
  const [across, up] = zone.tall ? [0.84, 0.54] : [1, 0]; // the way the head flies
  const bend = x - radius * 5.6;
  const at = (px: number, py: number) => `${round2(px)} ${round2(py)}`;
  /** The way from a height in the strip up to the head. It arrives `side` away from the head's middle: -1 is its upper edge, 1 its lower one. */
  const sweep = (row: number, side: number) => {
    const [endX, endY] = [x + side * up * radius, y + side * across * radius];
    return [at(bend, row), at(bend + radius * 2.4, row), at(endX - across * radius * 2.4, endY + up * radius * 2.4), at(endX, endY)];
  };
  const share = (part: number) => zone.left + (bend - zone.left) * part;
  const streak = (side: number, from: number, color: string) => {
    const row = level + (side * (thin - width)) / 2;
    const [, first, second, end] = sweep(row, side * 0.6);
    return stroked(`M${at(share(from), row)}H${round2(share(from + 0.07))}M${at(share(from + 0.12), row)}H${round2(bend)}C${first} ${second} ${end}`, color, round2(width));
  };
  const [upper, lower] = [sweep(level - width / 2, -1), sweep(level + width / 2, 1)];
  const tail = `M${upper[0]}C${upper[1]} ${upper[2]} ${upper[3]}A${round2(radius)} ${round2(radius)} 0 0 1 ${lower[3]}C${lower[2]} ${lower[1]} ${lower[0]}Z`;
  const pit = mix(colors.dark, WHITE, 0.35);
  const core = `${filled('M-3.7 .5C-4.2-1.7-2.6-3.7-.6-3.4C1-4.3 3.5-3 3.6-.9C4.2 1 3 2.6 1.5 3C.2 4.1-1.9 3.7-2.6 2.5C-3.4 2.1-3.6 1.3-3.7 .5Z', colors.dark)}<circle cx="-1.2" cy="-1" r="1" fill="${pit}"/><circle cx="1.5" cy="-1.1" r=".6" fill="${pit}"/><circle cx=".5" cy="1.4" r=".8" fill="${pit}"/>`;
  return `<g data-flat="1">${streak(-1, 0.6, colors.bright)}${streak(1, 0.38, colors.chart)}${stroked(`M${at(zone.left + width / 2, level)}H${round2(bend)}`, colors.main, round2(width))}${filled(tail, colors.main)}<g transform="translate(${at(x + across * radius * 0.1, y - up * radius * 0.1)}) scale(${round2(radius / 5.4)})">${core}</g></g>`;
}

export const spaceMore: MoreDrawings = {
  subjects: [astronaut, rocketLiftingOff, ...spaceSubjects],
  sceneries: [
    { far: 'peaks', near: 'hills', specks: 'dots', farHeight: 0.4, nearHeight: 0.26, objects: [lander, habitat, cartOfRocks], inTheAir: earth },
    { far: 'hills', near: 'clouds', specks: 'bubbles', farHeight: 0.6, nearHeight: 0.18, objects: [launchTower, radioDish, roundTank], inTheAir: spaceTelescope },
  ],
  headingIcons: [helmetIcon, rocketIcon],
  bottomBorders: [waxingMoon, comet],
  doubles: [[3, 0], [4, 0]], // the rover, the satellite
};
