/** Heart and health: a plump heart that listens to itself with a stethoscope. */
import { WHITE, contrast, mix, shadingFor } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#FF9E9E', dark: '#3A0F2B', night: '#3A0F2B', bright: '#E03A4E', chart: '#0A5BB8', chart2: '#8C2F6B',
};

// ── The heart, standing and in Close-up ──

const BODY =
  'M0-37.4C1.2-43 6.4-47 12.8-47C20.4-47 26.2-41.4 26.2-33.6C26.2-21.6 13.6-13.4 3-4.6C1.3-3.2-1.3-3.2-3-4.6' +
  'C-13.6-13.4-26.2-21.6-26.2-33.6C-26.2-41.4-20.4-47-12.8-47C-6.4-47-1.2-43 0-37.4Z';

/** It leans toward the title, so its tip points away from it, as in a chest. */
const leaning = (inner: string) => `<g transform="translate(1.6 1.2) rotate(-8 0 -20)">${inner}</g>`;

/** An open vessel, seen a little from above. */
function vessel(x: number, y: number, width: number, color: string, colors: LookColors, turned = 0, length = 11): string {
  const half = width / 2;
  const [rim] = shadingFor(colors)(color);
  return `<g data-flat="1" transform="translate(${x} ${y}) rotate(${turned})"><path d="M${-half} ${length}V1.5A${half} 1.5 0 0 1 ${half} 1.5V${length}Z" fill="${color}"/><ellipse cy="1.5" rx="${half}" ry="1.5" fill="${rim}"/></g>`;
}

/** Two low vessels stand behind the round tops, one behind each, so the notch between them stays open and the shape reads as a heart. */
function heart(body: string, colors: LookColors): string {
  const near = mix(body, colors.dark, 0.16);
  const far = mix(body, colors.dark, 0.26);
  return `${vessel(7.6, -58.6, 3.5, far, colors, -13, 8.6)}${vessel(13.6, -57, 2.8, far, colors, 0, 6)}${vessel(18.7, -55.4, 2.8, far, colors, 13, 6)}<path d="M3.6-38V-44.6C3.6-50.6 7.6-53.6 13.8-53.6C20.2-53.6 24-50.4 24-44V-36ZM8.6-43V-38H19V-43C19-50 8.6-50 8.6-43Z" fill="${near}"/>
  ${vessel(-8, -53.2, 7, colors.chart, colors, -5)}<path d="${BODY}" fill="${body}"/>`;
}

export const gaze = (colors: LookColors) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

const SHOE = 'M-2.6-5Q-2.8-6-1.8-6H2.6C3.4-4.7 5.4-4.5 7.4-3.9C9.4-3.3 10.4-2.2 10.4-1.1Q10.4 0 9.2 0H-1.6Q-2.6 0-2.6-1.1Z';

/** Stethoscope and shoes take the first color that shows on the body, on the banner and on paper. Red is left out: it would look like blood. */
function cordColor({ body, banner, colors }: DrawContext): string {
  const leastContrast = (color: string) => Math.min(...[body, banner ?? WHITE, WHITE].map((ground) => contrast(color, ground)));
  return [colors.dark, colors.chart, colors.main].reduce((best, color) => (leastContrast(color) > leastContrast(best) + 0.4 ? color : best));
}

function standingHeart(context: DrawContext): string {
  const { body, line, colors } = context;
  const cord = cordColor(context);
  const tube = contrast(colors.dark, body) > 2 ? colors.dark : cord; // white tubes under a white smile would look like a second grin
  const chestPiece = `<g transform="translate(22.4 -5)"><circle r="5" fill="${cord}"/><circle r="3.2" fill="${mix(cord, WHITE, 0.72)}"/><circle cx="-1" cy="-1.2" r="1" fill="${WHITE}"/></g>`;
  const legs = stroked('M-5.6-15V-4M11.6-13V-4', mix(body, colors.dark, 0.3), 4.2, 'butt');
  const earTips = `<g fill="${cord}" data-flat="1"><ellipse cx="-25.6" cy="-34.4" rx="2.3" ry="3.3"/><ellipse cx="25.6" cy="-34.4" rx="2.3" ry="3.3"/></g>`;
  const tubes = stroked('M-24.4-32C-23.6-21-8-20 0-11.6M24.4-32C23.6-21 8-20 0-11.6', tube, 2.1);
  return `<g data-flat="1">${legs}</g><g fill="${cord}"><path transform="translate(-5.6 0) scale(-1 1)" d="${SHOE}"/><path transform="translate(11.6 0)" d="${SHOE}"/></g>
  ${leaning(`${heart(body, colors)}${tubes}${earTips}`)}
  ${eyes(0, -30, 12.4, 17.2, gaze(colors))}${smile(0.3, -21.2, 8, line)}
  <g data-flat="1"><circle cx="2.8" cy="-10.6" r="2.9" fill="${cord}"/>${stroked('M2.8-10.6C12-10.6 18-15 21.6-8', cord, 2.9)}${chestPiece}</g>`;
}

/** The same heart, a third larger, standing on the line on its tip. */
const largeHeart = ({ body, line, colors }: DrawContext) =>
  `<g transform="translate(-4 2.6) scale(1.36)">${leaning(heart(body, colors))}</g>${eyes(-4, -36, 20.4, 28.4, gaze(colors))}${smile(-3, -22.4, 12.4, line)}`;

// ── Heading icon and bottom border ──

export const SMALL_HEART =
  'M0-3.7C.9-5.1 2.1-5.9 3.4-5.9C5-5.9 6-4.6 6-2.9C6 .4 3.1 2.6 1 4.8C.4 5.5-.4 5.5-1 4.8C-3.1 2.6-6 .4-6-2.9' +
  'C-6-4.6-5-5.9-3.4-5.9C-2.1-5.9-.9-5.1 0-3.7Z';

/** A small heart with one beat inside. */
const heartIcon = (color: string, hole: string) =>
  `<path d="${SMALL_HEART}" fill="${color}"/>${stroked('M-3.9-.2H-1.9L-.7-2L.7 2.4L1.9-.2H3.9', hole, 1.2)}`;

/** A heartbeat: every beat is the same and has the same rest after it. A heart ends the line where there is room. */
function heartbeat({ colors, zone }: BorderContext): string {
  const width = 1.4;
  const baseline = zone.bottom - 1.3 - width / 2;
  const height = Math.min(6, zone.thin) - 1.3 - width;
  const heartSize = Math.min(1.5, zone.tall / 11.3);
  const end = zone.tall ? zone.right - 6 * heartSize : zone.right - width / 2;
  const length = zone.right - 12 * heartSize - 8 - zone.left;
  const count = Math.round(length / 28);
  const beat = `q1.7-2 3.4 0h1.3l1.4 .7 2.2-${round2(height + 0.7)} 2.4 ${round2(height + 1.3)} 1.4-1.3h1.9q2.3-3 4.6 0`;
  const beats = Array.from({ length: count }, (_, i) => `H${round2(zone.left + (length / count) * (i + 0.5) - 9.3)}${beat}`).join('');
  const line = stroked(`M${round2(zone.left + width / 2)} ${round2(baseline)}${beats}H${round2(end)}`, colors.main, width);
  if (!zone.tall) return line;
  return `${line}<g transform="translate(${round2(end)} ${round2(zone.bottom - 5.35 * heartSize)}) scale(${round2(heartSize)})">${heartIcon(colors.bright, WHITE)}</g>`;
}

// ── The small world behind the title ──

const monitor: SceneryObject = {
  width: 28,
  height: 32,
  draw: ({ rim, deep, near, lit, warm }) => `<path d="M-1.8-13H1.8V-4H-1.8ZM-10-5H10Q12-5 12-2.6H-12Q-12-5-10-5Z" fill="${rim}"/><path d="M-10.8-1.7a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0ZM7.4-1.7a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0Z" fill="${deep}"/>
  <rect x="-13.6" y="-31.6" width="27.2" height="20" rx="3" fill="${near}"/><path d="M6.6-31.6H10.6Q13.6-31.6 13.6-28.6V-14.6Q13.6-11.6 10.6-11.6H6.6ZM-9.6-28.6H4.2Q5.8-28.6 5.8-27V-16.2Q5.8-14.6 4.2-14.6H-9.6Q-11.2-14.6-11.2-16.2V-27Q-11.2-28.6-9.6-28.6Z" fill="${deep}"/>
  ${stroked('M-11.4-31H11.4', rim, 1.8)}${stroked('M-9.8-20.6H-6.4L-5.2-18.8L-2.7-27L-.2-18.8L1-20.6H4.4M8.2-19.6H11.6M8.2-16H11.6', lit, 1.7)}<path transform="translate(9.9 -25) scale(.4)" d="${SMALL_HEART}" fill="${warm}"/>`,
};

/** A clipboard with a list. It reads the same when the land is mirrored. */
const clipboard: SceneryObject = {
  width: 19,
  height: 22,
  draw: ({ rim, deep, near, lit, warm }) => `<rect x="-9.2" y="-19.4" width="18.4" height="19.4" rx="2" fill="${near}"/><path d="M6.6-19.4H7.2Q9.2-19.4 9.2-17.4V-2Q9.2 0 7.2 0H6.6Z" fill="${deep}"/><rect x="-6.8" y="-16.6" width="13" height="14.4" rx=".8" fill="${lit}"/>
  ${stroked('M-7.6-18.9H7.6', rim, 1.4)}<path d="M-3.6-16V-18.6Q-3.6-19.8-2.4-19.8Q-2-22 0-22Q2-22 2.4-19.8Q3.6-19.8 3.6-18.6V-16Z" fill="${rim}"/>${stroked('M-4.4-13H3.8M-4.4-10.4H3.8', near, 1.2)}<path transform="translate(-.3 -5.6) scale(.52)" d="${SMALL_HEART}" fill="${warm}"/>`,
};

const apple: SceneryObject = {
  width: 14.4,
  height: 13.6,
  draw: ({ rim, deep, lit, warm }) => `<path d="M0-9C2.4-10.6 7-9.8 7-5C7-2 4.6 0 2.6 0C1.4 0 .8-.4 0-.4C-.8-.4-1.4 0-2.6 0C-4.6 0-7-2-7-5C-7-9.8-2.4-10.6 0-9Z" fill="${warm}"/><path d="M4.4-9.5C6-8.8 7-7.4 7-5C7-2 4.6 0 2.6 0C2 0 1.6-.1 1.2-.2C4.4-1.6 6-5.6 4.4-9.5Z" fill="${deep}"/>
  <path d="M0-9C-2.4-10.6-7-9.8-7-5C-7-3.4-6.4-2.1-5.5-1.2C-5.6-5-3.8-7.6 0-7.4C1.8-7.4 3.4-8.2 4.6-9.4C3.2-10 1.4-9.9 0-9Z" fill="${lit}"/>${stroked('M0-8.4C0-10.4 .3-11.6 1-12.8', deep, 1.4)}<path d="M.8-10.2C1.4-13 4.2-13.8 6.6-13C6-10.6 3.4-9.4 .8-10.2Z" fill="${rim}"/>`,
};

export const health: Topic = {
  id: 'health',
  seed: 'heart',
  colors: COLORS,
  coat: { onLight: 'bright', onDark: '#FF5C6C', closeup: 'bright' },
  standing: {
    outline: [[3, -58.9, 19.9, -52], [-14.1, -52, 22.3, -43.4], [-22.6, -43.4, 24.5, -40], [-28.1, -40, 27.4, 0]],
    draw: standingHeart,
  },
  closeup: {
    outline: [
      [0, -77.4, 23.2, -68], [-23.1, -68, 26.5, -57], [-32, -57, 28.1, -54],
      [-37.7, -54, 30.6, -48], [-39.9, -48, 31.2, 0],
    ],
    largest: 1.15,
    draw: largeHeart,
  },
  scenery: { far: 'clouds', near: 'hills', specks: 'dots', farHeight: 0.54, nearHeight: 0.22, objects: [monitor, clipboard, apple] },
  headingIcon: heartIcon,
  bottomBorder: heartbeat,
};
