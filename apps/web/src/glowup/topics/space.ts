/** Space: a friendly planet with stripes, a tilted ring and a small moon. */
import { WHITE, alike, contrast, mix, shadingFor } from '../drawing/colors';
import type { Shading } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { filled, round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#FFC83D', dark: '#14163D', night: '#14163D', bright: '#FF6B57', chart: '#3B4BC8', chart2: '#8A2F8C',
};
const VIOLET = '#5B3FC4';

// ── The planet's colors ──

interface PlanetColors {
  body: string;
  /** The body's lit and shaded edges. */
  edges: Shading;
  ring: string;
  ringShade: string | null;
  stripe: string;
  stripeShade: string | null;
}

/** The usual shading, except on a very dark color: mixed with a yellow it would turn olive, so its lit edge is plum. */
function planetShading(fill: string, colors: LookColors): Shading {
  const [lit, shaded] = shadingFor(colors)(fill);
  if (shaded) return [lit, shaded];
  return [mix(mix(fill, colors.chart2, 0.5), colors.bright, 0.18), null];
}

/** On white paper the stripes are a middle tone, so the planet's outline stays whole. */
function stripeOnPaper(body: string, colors: LookColors): string {
  const middle = mix(body, WHITE, 0.42);
  return contrast(middle, WHITE) >= 2 ? middle : mix(body, colors.chart2, 0.3);
}

/** On a banner the stripes are a pale tint of the planet: cream on a very dark one, lilac on a very pale one. */
function stripeOnBanner(body: string, colors: LookColors): string {
  const [lit, shaded] = planetShading(body, colors);
  if (!shaded) return mix(colors.main, WHITE, 0.5);
  if (!lit) return mix(body, colors.chart2, 0.22);
  return mix(body, WHITE, 0.72);
}

function planetColors(body: string, stripe: string, colors: LookColors): PlanetColors {
  const ring = alike(body, colors.bright) ? colors.main : colors.bright;
  const [, ringShade] = planetShading(ring, colors);
  const [, stripeShade] = planetShading(stripe, colors);
  return { body, edges: planetShading(body, colors), ring, ringShade, stripe, stripeShade };
}

/** A very pale body has no lit edge and a very dark one no shaded edge: nothing is drawn there. */
const filledIfAny = (path: string, color: string | null) => (color ? filled(path, color) : '');

// ── Ellipses, written as curves: the shared light reads curves and lines, and passes over SVG arcs ──

/** The point of an ellipse around (0, 0) at an angle. */
const onEllipse = (radiusX: number, radiusY: number, angle: number) =>
  `${round2(radiusX * Math.cos(angle))} ${round2(radiusY * Math.sin(angle))}`;

/** Curves along that ellipse from one angle to another, for a path that is already at the first one. */
function ellipseCurves(radiusX: number, radiusY: number, from: number, to: number): string {
  const count = Math.ceil(Math.abs(to - from) / 1.6); // short enough for a curve to pass as a true ellipse
  const step = (to - from) / count;
  const handle = (4 / 3) * Math.tan(step / 4);
  const curve = (i: number) => {
    const start = from + i * step;
    const end = start + step;
    const firstX = round2(radiusX * (Math.cos(start) - handle * Math.sin(start)));
    const firstY = round2(radiusY * (Math.sin(start) + handle * Math.cos(start)));
    const secondX = round2(radiusX * (Math.cos(end) + handle * Math.sin(end)));
    const secondY = round2(radiusY * (Math.sin(end) - handle * Math.cos(end)));
    return `C${firstX} ${firstY} ${secondX} ${secondY} ${onEllipse(radiusX, radiusY, end)}`;
  };
  return Array.from({ length: count }, (_, i) => curve(i)).join('');
}

// ── The ring: the whole of it lies behind the ball, then its near half is drawn again in front ──

interface Ring {
  outerX: number;
  outerY: number;
  innerX: number;
  innerY: number;
  /** The white line that divides the ring in two; its width is text, printed as it stands. */
  gapX: number;
  gapY: number;
  gapWidth: string;
  /** Vertical radius of the shaded underside, which shows below the outer edge. */
  undersideY: number;
}

function wholeRing({ outerX, outerY, innerX, innerY }: Ring): string {
  const outer = `M${onEllipse(outerX, outerY, Math.PI)}${ellipseCurves(outerX, outerY, Math.PI, 3 * Math.PI)}Z`;
  const inner = `M${onEllipse(innerX, innerY, Math.PI)}${ellipseCurves(innerX, innerY, Math.PI, -Math.PI)}Z`;
  return outer + inner;
}

/** It starts a hair above the middle, so no seam shows against the far half. */
function nearHalf({ outerX, outerY, innerX, innerY }: Ring): string {
  const top = -0.3;
  const outer = ellipseCurves(outerX, outerY, Math.PI, 0);
  const inner = ellipseCurves(innerX, innerY, 0, Math.PI);
  return `M${-outerX} ${top}V0${outer}V${top}H${innerX}V0${inner}V${top}Z`;
}

/** The near half of the dividing line. It starts a little past the tips of its ellipse, so the line has no corner. */
function nearGap({ gapX, gapY }: Ring): string {
  const past = 0.1;
  return `M${onEllipse(gapX, gapY, Math.PI + past)}${ellipseCurves(gapX, gapY, Math.PI + past, -past)}`;
}

const ringBehind = (ring: Ring, color: string) =>
  `<path d="${wholeRing(ring)}" fill="${color}" fill-rule="evenodd"/><ellipse rx="${ring.gapX}" ry="${ring.gapY}" fill="none" stroke="${WHITE}" stroke-width="${ring.gapWidth}"/>`;

function ringInFront(ring: Ring, planet: PlanetColors): string {
  const { outerX, outerY, undersideY } = ring;
  const underside = `M${-outerX} 0A${outerX} ${outerY} 0 0 0 ${outerX} 0A${outerX} ${undersideY} 0 0 1${-outerX} 0Z`;
  const gap = `<path d="${nearGap(ring)}" fill="none" stroke="${WHITE}" stroke-width="${ring.gapWidth}"/>`;
  return `${filledIfAny(underside, planet.ringShade)}${filled(nearHalf(ring), planet.ring)}${gap}`;
}

// ── The ball: its lit and shaded edges, and its stripes ──

/** From the ball's middle toward the light, up and to the left. */
const LIGHT_X = -0.78;
const LIGHT_Y = -0.62;
/** Edges and stripes reach this far outside the ball, so no thin line of the body shows beside them. */
const OVERLAP = 0.12;

/**
 * The part of a ball that the same ball, moved by (moveX, moveY), leaves uncovered.
 * `floor` is the height at which the ledge cuts the ball off, if it does.
 */
function crescent(radius: number, moveX: number, moveY: number, floor?: number): string {
  const outer = radius + OVERLAP;
  const distance = Math.hypot(moveX, moveY);
  // The two circles cross on a line `along` away from the middle, `across` to each side of it.
  const along = (outer * outer - radius * radius + distance * distance) / (2 * distance);
  const across = Math.sqrt(outer * outer - along * along);
  const crossing = (side: 1 | -1) => {
    const x = (moveX * along - side * moveY * across) / distance;
    const y = (moveY * along + side * moveX * across) / distance;
    return `${round2(x)} ${round2(y)}`;
  };
  const inside = `A${radius} ${radius} 0 0 0 ${crossing(1)}Z`;
  if (floor === undefined) return `M${crossing(1)}A${outer} ${outer} 0 1 1 ${crossing(-1)}${inside}`;
  const floorX = round2(Math.sqrt(outer * outer - floor * floor));
  const toFloor = `A${outer} ${outer} 0 0 1 ${floorX} ${floor}H${-floorX}`;
  return `M${crossing(1)}${toFloor}A${outer} ${outer} 0 0 1 ${crossing(-1)}${inside}`;
}

/** Both edges of a ball: `width` on the lit side and half as wide again on the shaded one. */
function ballEdges(radius: number, width: number, [lit, shaded]: Shading, floor?: number): string {
  const shadedEdge = crescent(radius, LIGHT_X * width * 1.5, LIGHT_Y * width * 1.5, floor);
  const litEdge = crescent(radius, -LIGHT_X * width, -LIGHT_Y * width);
  return filledIfAny(shadedEdge, shaded) + filledIfAny(litEdge, lit);
}

/** A stripe across the ball. Each edge hangs through (0, y) and is `sag` higher where it meets the outline. */
type Stripe = readonly [topY: number, topSag: number, bottomY: number, bottomSag: number];

interface StripeEdge {
  middleY: number;
  /** Where it meets the outline on the right; on the left it is mirrored. */
  endX: number;
  endY: number;
  /** The radius of the circle it is part of. */
  bend: number;
}

function stripeEdge(outer: number, middleY: number, sag: number): StripeEdge {
  const endY = middleY - sag;
  const endX = Math.sqrt(outer * outer - endY * endY);
  const bend = (endX * endX + sag * sag) / (2 * sag);
  return { middleY, endX: round2(endX), endY: round2(endY), bend: round2(bend) };
}

function stripePath(radius: number, [topY, topSag, bottomY, bottomSag]: Stripe): string {
  const outer = radius + OVERLAP;
  const top = stripeEdge(outer, topY, topSag);
  const bottom = stripeEdge(outer, bottomY, bottomSag);
  const alongTop = `M${-top.endX} ${top.endY}A${top.bend} ${top.bend} 0 0 0 ${top.endX} ${top.endY}`;
  const downRight = `A${outer} ${outer} 0 0 1 ${bottom.endX} ${bottom.endY}`;
  const alongBottom = `A${bottom.bend} ${bottom.bend} 0 0 1 ${-bottom.endX} ${bottom.endY}`;
  return `${alongTop}${downRight}${alongBottom}A${outer} ${outer} 0 0 1 ${-top.endX} ${top.endY}Z`;
}

/** Where a stripe's edge leaves the ball moved to (middleX, middleY), found by halving the search range 30 times. */
function shadeStart(edge: StripeEdge, radius: number, middleX: number, middleY: number): string {
  const heightAt = (x: number) => edge.middleY - edge.bend + Math.sqrt(edge.bend * edge.bend - x * x);
  let inside = 0;
  let outside = edge.endX;
  for (let i = 0; i < 30; i += 1) {
    const x = (inside + outside) / 2;
    if (Math.hypot(x - middleX, heightAt(x) - middleY) < radius) inside = x;
    else outside = x;
  }
  return `${round2(inside)} ${round2(heightAt(inside))}`;
}

/**
 * The right end of a stripe, where it turns into the planet's own shade: the part outside the same ball moved
 * toward the light. The stripes are drawn in a group tilted by `tilt` degrees, so the light is turned back by as much.
 */
function stripeShadePath(radius: number, [topY, topSag, bottomY, bottomSag]: Stripe, tilt: number): string {
  const outer = radius + OVERLAP;
  const angle = (-tilt * Math.PI) / 180;
  const [moveX, moveY] = [LIGHT_X * 4.5, LIGHT_Y * 4.5];
  const middleX = moveX * Math.cos(angle) - moveY * Math.sin(angle);
  const middleY = moveX * Math.sin(angle) + moveY * Math.cos(angle);
  const top = stripeEdge(outer, topY, topSag);
  const bottom = stripeEdge(outer, bottomY, bottomSag);
  const topStart = shadeStart(top, radius, middleX, middleY);
  const bottomStart = shadeStart(bottom, radius, middleX, middleY);
  const alongTop = `M${topStart}A${top.bend} ${top.bend} 0 0 0 ${top.endX} ${top.endY}`;
  const downRight = `A${outer} ${outer} 0 0 1 ${bottom.endX} ${bottom.endY}`;
  const alongBottom = `A${bottom.bend} ${bottom.bend} 0 0 1 ${bottomStart}`;
  return `${alongTop}${downRight}${alongBottom}A${radius} ${radius} 0 0 0 ${topStart}Z`;
}

const drawStripes = (radius: number, stripes: readonly Stripe[], tilt: number, planet: PlanetColors) =>
  stripes
    .map((stripe) => {
      const shade = filledIfAny(stripeShadePath(radius, stripe, tilt), planet.stripeShade);
      return filled(stripePath(radius, stripe), planet.stripe) + shade;
    })
    .join('');

// ── The planet, standing ──

const CRATERS =
  'M-3.05-1.9a1.35 1.35 0 1 0 2.7 0a1.35 1.35 0 1 0-2.7 0ZM1.05.7a1.05 1.05 0 1 0 2.1 0a1.05 1.05 0 1 0-2.1 0Z' +
  'M-2.05 2.7a.75.75 0 1 0 1.5 0a.75.75 0 1 0-1.5 0Z';

/** The planet's moon: a small ball in the same light, so it shows the same phase as the planet. */
function moon({ body, edges }: PlanetColors): string {
  const [lit, shaded] = edges;
  return `<circle r="6.4" fill="${body}"/>${ballEdges(6.4, 0.9, edges)}${filledIfAny(CRATERS, shaded ?? lit)}`;
}

const STANDING_RADIUS = 25;
/** The planet's middle is this high above the ledge: a little less than its radius, so the ledge cuts it flat. */
const STANDING_HEIGHT = 24.5;
const STANDING_TILT = 19;
const STANDING_RING: Ring = {
  outerX: 32.4, outerY: 11.8, innerX: 26.6, innerY: 6.8, gapX: 29.5, gapY: 9.6, gapWidth: '.9', undersideY: 13.1,
};
const STANDING_STRIPES: readonly Stripe[] = [[-21.9, 1.7, -16.2, 3.3], [15.7, 4.7, 20.9, 3.4]];
/** The shadow that the ring throws on the ball below it. */
const RING_SHADOW = 'M-23.4 8.8A25 25 0 0 0-22.4 11.1A32.8 14.6 0 0 0 22.4 11.1A25 25 0 0 0 23.4 8.8A30 9.8 0 0 1-23.4 8.8Z';

/** The ball with its flat foot on the ledge. */
function standingBall({ body, edges }: PlanetColors): string {
  const radius = STANDING_RADIUS;
  const leftFoot = Math.PI - Math.asin(STANDING_HEIGHT / radius);
  const outline = `M${onEllipse(radius, radius, leftFoot)}${ellipseCurves(radius, radius, leftFoot, 3 * Math.PI - leftFoot)}Z`;
  return filled(outline, body) + ballEdges(radius, 3, edges, STANDING_HEIGHT);
}

function standingPlanet({ body, line, colors }: DrawContext): string {
  const planet = planetColors(body, stripeOnBanner(body, colors), colors);
  const face = `${eyes(-1.7, -6, 13, 18.6, { pupil: colors.dark })}${smile(-2.8, 2, 6.4, line)}`;
  return `<g data-flat="1"><g transform="translate(0 -${STANDING_HEIGHT})">
    <g transform="rotate(${STANDING_TILT})">${ringBehind(STANDING_RING, planet.ring)}</g>
    ${standingBall(planet)}
    <g transform="rotate(${STANDING_TILT})">${drawStripes(STANDING_RADIUS, STANDING_STRIPES, STANDING_TILT, planet)}
    ${filledIfAny(RING_SHADOW, planet.edges[1])}
    ${ringInFront(STANDING_RING, planet)}</g>
    ${face}
  </g>
  <g transform="translate(20 -60.4)">${moon(planet)}</g></g>`;
}

// ── Close-up: the same planet, huge, half risen behind the line under the title ──

const CLOSEUP_RADIUS = 42;
const CLOSEUP_TILT = 8;
const CLOSEUP_RING: Ring = {
  outerX: 62, outerY: 12.4, innerX: 50, innerY: 5.8, gapX: 56, gapY: 9.1, gapWidth: '1.4', undersideY: 14.1,
};
const CLOSEUP_STRIPES: readonly Stripe[] = [[-35.6, 2.6, -28.4, 5], [21, 8, 29.4, 6.4]];

function risingPlanet({ body, line, colors, scale }: DrawContext): string {
  const planet = planetColors(body, stripeOnPaper(body, colors), colors);
  const [, eyeShade] = planetShading(WHITE, colors);
  const face = `${eyes(-3, -13, 23, 32, { pupil: colors.dark, shade: eyeShade })}${smile(-4.4, 0.6, 10, line)}`;
  const bottom = round2(-0.7 / scale); // just under the upper side of the line, at any scale
  return `<g data-flat="1" style="clip-path:path('M-99-99H99V${bottom}H-99Z') view-box"><g transform="translate(0 -18)"><g transform="rotate(${CLOSEUP_TILT})">${ringBehind(CLOSEUP_RING, planet.ring)}</g>
  <circle r="${CLOSEUP_RADIUS}" fill="${body}"/>${ballEdges(CLOSEUP_RADIUS, 3.4, planet.edges)}
  <g transform="rotate(${CLOSEUP_TILT})">${drawStripes(CLOSEUP_RADIUS, CLOSEUP_STRIPES, CLOSEUP_TILT, planet)}${ringInFront(CLOSEUP_RING, planet)}</g>
  ${face}</g></g>`;
}

// ── Heading icon and bottom border ──

const roundEndedLine = (path: string, color: string, width: number) =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

/** A small ringed planet; the color behind it shows between ring and ball. */
function planetIcon(color: string, hole: string): string {
  const farRing = roundEndedLine('M-5.75 0A5.75 1.3 0 0 1 5.75 0', color, 1.25);
  const nearRing = roundEndedLine('M-5.75 0A5.75 1.3 0 0 0 5.75 0', color, 1.25);
  const ball = `<circle r="4.5" fill="${hole}"/><circle r="3.95" fill="${color}"/>`;
  const gap = roundEndedLine('M-4.2 .9A5.75 1.3 0 0 0 4.2 .9', hole, 2.3);
  return `<g transform="rotate(-22)">${farRing}${ball}${gap}${nearRing}</g>`;
}

const ROCKET_HEIGHT = 18;

/** A rocket that stands on (0, 0). */
function rocket(colors: LookColors): string {
  const [litEdge] = planetShading(colors.dark, colors);
  const fins = 'M-2.6-8.4C-5-7.4-6.2-5.4-6.2-2.8V-.6C-6.2-.1-5.7 0-5.4-.4L-2.6-3.6ZM2.6-8.4C5-7.4 6.2-5.4 6.2-2.8V-.6C6.2-.1 5.7 0 5.4-.4L2.6-3.6Z';
  const hull = 'M0-18C3-15.6 4.2-12.4 4.2-9C4.2-6.2 3.5-3.8 2.7-2H-2.7C-3.5-3.8-4.2-6.2-4.2-9C-4.2-12.4-3-15.6 0-18Z';
  const hullEdge = 'M0-18C-3-15.6-4.2-12.4-4.2-9C-4.2-6.2-3.5-3.8-2.7-2H-2C-2.7-3.8-3.4-6.1-3.4-8.6C-3.4-11.8-2.3-15.1 .5-17.6Z';
  const porthole = `<circle cy="-10" r="1.8" fill="${colors.main}"/>`;
  const nozzle = filled('M-1.8-1.4H1.8L1.3 0H-1.3Z', colors.dark);
  const body = `<g data-flat="1">${filled(hull, colors.dark)}${filledIfAny(hullEdge, litEdge)}</g>`;
  return `${filled(fins, colors.bright)}${body}${porthole}${nozzle}`;
}

/** Dashes 5 long and about 4 apart; the space between them is fitted so that the last one is whole. */
function dashes(from: number, to: number, y: number): string {
  const length = to - from;
  if (length < 3) return '';
  const count = Math.max(1, Math.round((length + 4) / 9));
  const pattern = count > 1 ? ` stroke-dasharray="5 ${((length - count * 5) / (count - 1)).toFixed(3)}"` : '';
  return `<path d="M${round2(from)} ${y}H${round2(to)}"${pattern}/>`;
}

/** An orbit: dashes from planet to planet and, where there is room, a rocket at its end. */
function orbit({ colors, zone }: BorderContext): string {
  const rocketScale = zone.tall / ROCKET_HEIGHT;
  const rocketX = zone.right - 6.4 * rocketScale;
  const end = zone.tall ? rocketX - 9.4 * rocketScale : zone.right - 0.8;
  const size = Math.min(6, zone.thin) / 6;
  const y = round2(zone.bottom - 3 * size);
  const at = (share: number) => round2(zone.left + (end - zone.left) * share);

  const ringed = { x: at(0.2), radius: 3.9 };
  const small = { x: at(0.5), radius: 2 };
  const large = { x: at(0.78), radius: 3 };
  const disc = ({ x, radius }: typeof small, color: string) =>
    `<circle cx="${x}" cy="${y}" r="${round2(radius * size)}" fill="${color}"/>`;
  const icon = `<g transform="translate(${ringed.x} ${y}) scale(${round2(0.59 * size)})">${planetIcon(colors.dark, WHITE)}</g>`;

  const planets = [ringed, small, large];
  const starts = [zone.left + 0.6, ...planets.map(({ x, radius }) => x + radius * size + 2.6)];
  const ends = [...planets.map(({ x, radius }) => x - radius * size - 2.6), end];
  const path = starts.map((start, i) => dashes(start, ends[i]!, y)).join('');

  const line = `<g fill="none" stroke="${colors.main}" stroke-width="1.6" stroke-linecap="round">${path}</g>`;
  const lastObject = zone.tall
    ? `<g transform="translate(${round2(rocketX)} ${zone.bottom}) scale(${round2(rocketScale)})">${rocket(colors)}</g>`
    : '';
  return `${line}${icon}${disc(small, colors.bright)}${disc(large, colors.dark)}${lastObject}`;
}

// ── The small world behind the title: an outpost that looks at the sky ──

/** The dome's slit is open from the ring to the crown; the telescope inside stays within it. */
const observatory: SceneryObject = {
  width: 27,
  height: 28.6,
  draw: ({ rim, deep, near, lit, warm }) => `<path d="M-10.6 0V-12.4H10.6V0ZM-12-13.6C-12-21.6-6.6-28 0-28C6.6-28 12-21.6 12-13.6Z" fill="${rim}"/><path d="M7.8 0V-12.4H10.75V0ZM6.3-26C9.8-23.4 12.15-18.8 12.15-13.6H9.4C9.4-18.4 8.4-22.6 6.3-26Z" fill="${deep}"/>
  <path d="M-4.4-13.6C-4.4-19-3.7-23.8-2.1-27.7C.2-28.2 2.3-28 4-27.2C5.8-23.4 6.6-19 6.6-13.6ZM-6.2 0V-8H-.4V0Z" fill="${near}"/>
  <path d="M-10.75 0V-12.4H-8.7V0ZM-12.15-13.6C-12.15-18.8-9.8-23.4-6.3-26C-8.6-22.8-9.9-18.4-9.9-13.6ZM-5.1 0V-6.9H-1.5V0Z" fill="${lit}"/>
  <g transform="translate(-1.6 -14.2) rotate(21)"><path d="M-2 0V-7.4H2V0Z" fill="${rim}"/><path d="M-2.8-11H2.8V-7.2H-2.8Z" fill="${lit}"/></g><circle cx="-.9" cy="-16.2" r="1.7" fill="${warm}"/>${stroked('M-12.2-13H12.2', lit, 2.2)}`,
};

/** A telescope on its tripod, pointed at the planet. */
const telescope: SceneryObject = {
  width: 22,
  height: 21.4,
  draw: ({ far, rim, deep, lit, warm }) => {
    const tripod = stroked('M.6-10L1.4-1', far, 1.9) + stroked('M-.4-10L-6.6-1M.8-10L7.4-1', rim, 2);
    const eyepiece = filled('M-11.6-1.4H-7V1.4H-11.6Z', lit);
    const tube = filled('M-7.6-2.9H8V2.9H-7.6Z', rim) + filled('M-7.6 1.1H8V2.9H-7.6Z', deep) + stroked('M-6.8-2.3H7', lit, 1.2);
    const lens = filled('M6.8-3.6H10.8V3.6H6.8Z', lit);
    const joint = `<circle cx=".2" cy="-11.4" r="2.1" fill="${warm}"/>`;
    return `${tripod}<g transform="translate(0 -12.4) rotate(-34)">${eyepiece}${tube}${lens}</g>${joint}`;
  },
};

const circlePath = (x: number, y: number, radius: number) =>
  `M${round2(x - radius)} ${round2(y)}a${radius} ${radius} 0 1 1 ${round2(2 * radius)} 0a${radius} ${radius} 0 1 1 ${round2(-2 * radius)} 0Z`;

/** The rover's three wheels as one path. */
const wheels = (radius: number) => [-6.4, 0, 6.4].map((x) => circlePath(x, -2.6, radius)).join('');

/** A rover with its dish and its camera mast. */
const rover: SceneryObject = {
  width: 19.6,
  height: 14.4,
  draw: ({ rim, deep, near, lit, warm }) => {
    const masts = stroked('M-4.4-8L-5.6-10.6M4-8V-12', rim, 1.3);
    const dish = filled('M-8.8-12.6C-9-9.8-6-8.6-3.6-10Z', lit);
    const camera = `<rect x="1.4" y="-14.4" width="6.6" height="4" rx="1.3" fill="${lit}"/><circle cx="5.9" cy="-12.4" r="1.15" fill="${warm}"/>`;
    const box = filled('M-8.2-4V-7.2Q-8.2-8.8-6.6-8.8H5.8Q7.4-8.8 7.4-7.2V-4Z', rim);
    const boxShade = filled('M3.6-8.8H5.8Q7.4-8.8 7.4-7.2V-4H3.6Z', deep);
    const boxLight = stroked('M-7-8.4H6.2', lit, 1.4);
    const allWheels = filled(wheels(3.4), near) + filled(wheels(2.7), rim) + filled(wheels(1.1), near);
    return `${masts}${dish}${camera}
  ${box}${boxShade}${boxLight}${allWheels}`;
  },
};

/** A satellite with two solar panels; the planet has the header's one moon beside it already. */
const satellite: SceneryObject = {
  width: 18,
  height: 10,
  draw: ({ near, lit, warm }) => {
    const beam = filled('M-4-.7H4V.7H-4Z', near);
    const panels = filled('M-8.6-2.4H-3.6V2.4H-8.6ZM3.6-2.4H8.6V2.4H3.6Z', near);
    const panelSeams = `<path d="M-6.1-2.4V2.4M6.1-2.4V2.4" stroke="${lit}" stroke-width=".8"/>`;
    const box = `<rect x="-2.3" y="-3" width="4.6" height="6" rx="1" fill="${lit}"/>`;
    const antenna = `${filled('M-1.7-4.4A1.8 1.8 0 0 1 1.7-4.4Z', warm)}<path d="M0-4.4V-3" stroke="${warm}" stroke-width=".9"/>`;
    return `<g transform="rotate(-18)">${beam}${panels}${panelSeams}${box}${antenna}</g>`;
  },
};

export const space: Topic = {
  id: 'space',
  seed: 'space',
  colors: COLORS,
  coat: { onLight: VIOLET, onDark: 'main', closeup: VIOLET },
  standing: {
    outline: [
      [13.2, -67.2, 26.6, -53.6], [-13, -49.7, 13, -46], [-19.9, -46.2, 19.9, -39.6],
      [-31, -39.8, 25.6, 0], [25, -26, 31, 0],
    ],
    draw: standingPlanet,
  },
  closeup: {
    outline: [
      [-15.6, -60.2, 15.6, -57], [-33, -57.2, 33, -46], [-42, -46.4, 42, -34],
      [-62, -36.4, 44, 0], [42, -24.4, 62, 0],
    ],
    largest: 1.15,
    draw: risingPlanet,
  },
  scenery: {
    far: 'hills',
    near: 'hills',
    specks: 'stars',
    farHeight: 0.5,
    nearHeight: 0.2,
    objects: [observatory, telescope, rover],
    inTheAir: satellite,
  },
  headingIcon: planetIcon,
  bottomBorder: orbit,
};
