/**
 * The small world behind the title. Light spreads from the subject in flat
 * steps, far hills are pale, near things are dark and stay at the edges. The
 * land's height is read from the words first, so it never crosses one.
 */
import { contrast, luminance, mix, turn } from './colors';
import { CLEAR, distanceTo, roomBeside } from './placement';
import type { Disc, Obstacle, Side } from './placement';
import { round1 } from './svg';
import type { Box, Scenery, SceneryObject, SceneryTones } from './types';

/** Random numbers from 0 to 1 that are the same every time for the same word, so a poster always gets its own hills. */
function diceFrom(seed: string): () => number {
  let state = 0;
  for (const letter of seed) state = (state * 31 + letter.charCodeAt(0)) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let bits = Math.imul(state ^ (state >>> 15), 1 | state);
    bits = (bits + Math.imul(bits ^ (bits >>> 7), 61 | bits)) ^ bits;
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Light ──

/** The flat rings of light around the subject, widest first. A ring may pass behind the words only where they stay readable on it. */
export function lightRings(disc: Disc, obstacles: readonly Obstacle[], glow: readonly string[], words: readonly string[]): string {
  const radii = [3.4, 2.45, 1.68].map((times, i) => {
    const readable = words.every((word) => contrast(word, glow[i]!) >= 4.5);
    const radius = readable ? disc.r * times : Math.min(disc.r * times, distanceTo(obstacles, disc.x, disc.y) - CLEAR);
    return radius < disc.r ? disc.r : round1(radius);
  });
  return [...radii, disc.r].map((r, i) => `<circle cx="${disc.x}" cy="${disc.y}" r="${r}" fill="${glow[i]}"/>`).join('');
}

/** Where the light sits when the poster has no drawing: a plain sun or moon in the roomiest corner. */
export function moonPlace(obstacles: readonly Obstacle[], sheetWidth: number, ledge: number, side: Side): Disc | null {
  let best: Disc | null = null;
  for (let inward = 16; inward < sheetWidth * 0.24; inward += 4) {
    for (let down = 0.34; down < 0.66; down += 0.06) {
      const [x, y] = [side > 0 ? sheetWidth - inward : inward, ledge * down];
      const r = Math.min(ledge * 0.3, distanceTo(obstacles, x, y) - CLEAR);
      if (r > 6 && (!best || r > best.r + 0.5)) best = { x, y, r: round1(r) };
    }
  }
  return best;
}

// ── The land ──

interface Land {
  sheetWidth: number;
  ledge: number;
  obstacles: readonly Obstacle[];
  /** How high the land may rise at each x: under every word and logo, with room to spare. */
  ceiling(x: number): number;
}

function ceilingUnder(obstacles: readonly Obstacle[], sheetWidth: number, ledge: number): (x: number) => number {
  const STEP = 4;
  const count = Math.ceil(sheetWidth / STEP) + 1;
  const heights = Array.from({ length: count }, (_, i) => {
    const x = i * STEP;
    const above = obstacles.filter((o) => x > o.box[0] - roomBeside(o, 0.5) && x < o.box[2] + roomBeside(o, 0.5));
    const lowest = above.length ? Math.max(...above.map((o) => o.box[3])) + CLEAR : 5;
    return Math.max(0, ledge - lowest);
  });
  // the lowest of its neighbors, so the land comes down before a word begins
  const calm = heights.map((_, i) => Math.min(...heights.slice(Math.max(0, i - 2), i + 3)));
  return (x) => {
    const at = Math.floor(Math.max(0, Math.min(count - 1.001, x / STEP)));
    return Math.min(calm[at]!, calm[at + 1]!);
  };
}

interface Layer {
  kind: Scenery['far'];
  lowest: number;
  highest: number;
  /** The share of the sheet's middle, on each side, where the land stays low. */
  flatMiddle: number;
  dice(): number;
}

/** The height of a layer at x: low in the middle, rising toward the sheet's edges. `times` varies it. */
type HeightAt = (x: number, times?: number) => number;

function layerPath(land: Land, layer: Layer): string {
  const { sheetWidth, ceiling } = land;
  const { kind, lowest, highest, flatMiddle, dice } = layer;
  // under a logo the land gets lower as a whole, so its outline keeps its curves
  const atTheEnds = Math.min(...[0, 0.05, 0.1, 0.15, 0.85, 0.9, 0.95, 1].map((share) => ceiling(share * sheetWidth)));
  const top = Math.max(lowest, Math.min(highest, kind === 'clouds' ? atTheEnds - 6.4 : (atTheEnds - 0.4) / 1.2));
  const rise = (x: number) => {
    const fromMiddle = Math.abs(x - sheetWidth / 2) / (sheetWidth / 2);
    const share = Math.max(0, Math.min(1, (fromMiddle - flatMiddle) / (1 - flatMiddle)));
    return share * share * (3 - 2 * share);
  };
  const heightAt: HeightAt = (x, times = 1) => Math.max(1.4, Math.min(ceiling(x) - 0.4, (lowest + (top - lowest) * rise(x)) * times));
  if (kind === 'roofs') return roofs(land, heightAt, dice);
  if (kind === 'peaks') return peaks(land, heightAt, dice);
  if (kind === 'clouds') return clouds(land, heightAt);
  return hills(land, heightAt, dice);
}

const downToTheLedge = (path: string, { sheetWidth, ledge }: Land) => `${path}L${sheetWidth} ${ledge}L0 ${ledge}Z`;

function hills(land: Land, heightAt: HeightAt, dice: () => number): string {
  const { sheetWidth, ledge } = land;
  const [firstShift, secondShift, wavelength] = [dice() * 6, dice() * 6, 34 + dice() * 16];
  const points: [number, number][] = [];
  for (let x = 0; x <= sheetWidth; x += 12) {
    const waves = 0.86 + 0.16 * Math.sin(x / wavelength + firstShift) + 0.1 * Math.sin(x / (wavelength * 0.43) + secondShift);
    points.push([x, ledge - heightAt(x, waves)]);
  }
  if (points[points.length - 1]![0] < sheetWidth) points.push([sheetWidth, ledge - heightAt(sheetWidth)]);
  return downToTheLedge(smoothLine(points), land);
}

/** A curve through all points. */
function smoothLine(points: readonly [number, number][]): string {
  const [first] = points;
  let path = `M${round1(first![0])} ${round1(first![1])}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [from, to] = [points[i]!, points[i + 1]!];
    const [before, after] = [points[i - 1] ?? from, points[i + 2] ?? to];
    const leaving = [from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6];
    const arriving = [to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6];
    path += `C${[...leaving, ...arriving, ...to].map(round1).join(' ')}`;
  }
  return path;
}

function peaks(land: Land, heightAt: HeightAt, dice: () => number): string {
  const { sheetWidth, ledge, ceiling } = land;
  let path = `M0 ${round1(ledge - heightAt(0))}`;
  for (let x = 0; x < sheetWidth; ) {
    const width = 20 + dice() * 26;
    const summit = x + width * 0.45;
    const summitHeight = Math.min(heightAt(summit, 0.8 + dice() * 0.45), ceiling(summit) - 0.4);
    const valleyHeight = heightAt(Math.min(sheetWidth, x + width), 0.45 + dice() * 0.2);
    path += `L${round1(summit)} ${round1(ledge - summitHeight)}L${round1(x + width)} ${round1(ledge - valleyHeight)}`;
    x += width;
  }
  return downToTheLedge(path, land);
}

function clouds(land: Land, heightAt: HeightAt): string {
  const WIDTH = 21;
  const { sheetWidth, ledge, ceiling } = land;
  const onSheet = (x: number) => Math.max(0, Math.min(sheetWidth, x));
  const lower = (from: number, to: number) => Math.min(heightAt(onSheet(from)), heightAt(onSheet(to)));
  let path = `M${-WIDTH / 2} ${round1(ledge - heightAt(0))}`;
  for (let x = -WIDTH / 2; x < sheetWidth; x += WIDTH) {
    const [here, next] = [lower(x, x + WIDTH), lower(x + WIDTH, x + 2 * WIDTH)];
    const room = ceiling(x + WIDTH / 2);
    const upHere = ledge - here - Math.min(7, room - here - 0.4);
    const upNext = ledge - next - Math.min(7, Math.max(0, room - next - 0.4));
    path += `C${round1(x + 1)} ${round1(upHere)} ${round1(x + WIDTH - 1)} ${round1(upNext)} ${round1(x + WIDTH)} ${round1(ledge - next)}`;
  }
  return downToTheLedge(path, land);
}

function roofs(land: Land, heightAt: HeightAt, dice: () => number): string {
  const { sheetWidth, ledge, ceiling } = land;
  let path = `M0 ${ledge}`;
  for (let x = -4; x < sheetWidth; ) {
    const width = 13 + dice() * 15;
    const [middle, end] = [x + width / 2, x + width];
    const height = Math.min(heightAt(Math.max(0, x)), heightAt(middle, 0.72 + dice() * 0.5), heightAt(Math.min(sheetWidth, end)));
    const isTall = height > 9;
    const roof = round1(ledge - height);
    const hasGable = isTall && dice() < 0.42 && height + 5 < ceiling(middle) - 0.4;
    path += hasGable ? `L${round1(x)} ${roof}L${round1(middle)} ${round1(roof - 5)}L${round1(end)} ${roof}` : `L${round1(x)} ${roof}`;
    const hasChimney = !hasGable && isTall && dice() < 0.4 && height + 4 < ceiling(middle) - 0.4;
    if (hasChimney) path += `L${round1(x + width * 0.62)} ${roof}V${round1(roof - 3.6)}H${round1(x + width * 0.8)}V${roof}`;
    path += `L${round1(end)} ${roof}`;
    x = end;
  }
  return `${path}L${sheetWidth} ${ledge}Z`;
}

// ── Small things in the air ──

const ring = (radius: number, sweep: 0 | 1) =>
  `M-${radius} 0A${radius} ${radius} 0 1 ${sweep} ${radius} 0A${radius} ${radius} 0 1 ${sweep}-${radius} 0Z`;

const SPECK: Record<Scenery['specks'], (size: number, isBig: boolean) => string> = {
  // plain round dots in two sizes: four-point sparkles read as an AI icon
  stars: (size, isBig) => ring(round1(isBig ? size * 1.7 : size), 1),
  dots: (size) => ring(round1(size), 1),
  bubbles: (size, isBig) => (isBig ? ring(round1(size * 1.5), 1) + ring(round1(size * 0.95), 0) : ring(round1(size), 1)),
  leaves: (size) => {
    const [half, bow] = [round1(size * 1.9), round1(size * 1.7)];
    return `M-${half} 0Q0-${bow} ${half} 0Q0 ${bow}-${half} 0Z`;
  },
};

interface Speck {
  x: number;
  y: number;
  size: number;
  isBig: boolean;
}

/** Throws specks until enough of them have landed in free air. */
function throwSpecks({ sheetWidth, ledge }: Land, dice: () => number, isFree: (speck: Speck) => boolean): Speck[] {
  const specks: Speck[] = [];
  const wanted = Math.round(sheetWidth / 44);
  for (let tries = 0; specks.length < wanted && tries < 900; tries += 1) {
    const [x, y] = [4 + dice() * (sheetWidth - 8), 4 + dice() * (ledge - 12)];
    const isBig = dice() < 0.24;
    const speck = { x, y, size: isBig ? 0.8 + dice() * 0.35 : 0.42 + dice() * 0.42, isBig };
    if (isFree(speck) && !specks.some((other) => Math.hypot(other.x - x, other.y - y) < 18)) specks.push(speck);
  }
  return specks;
}

// ── Objects ──

/**
 * Objects wear tones of their own: a part in the color of the ground or of the
 * far land would vanish on it. These three step away from everything behind
 * them, darker by day and lighter on a dark banner, where nothing is darker.
 */
function objectTones(tones: SceneryTones): SceneryTones {
  const behind = [tones.banner, tones.far, tones.near].map(luminance);
  const lighter = Math.min(...behind) < 0.06;
  const edge = 0.05 + (lighter ? Math.max(...behind) : Math.min(...behind));
  const stepAway = (color: string, ratio: number) => {
    const goal = lighter ? edge * ratio : edge / ratio;
    const isFarEnough = (candidate: string) => (lighter ? luminance(candidate) + 0.05 >= goal : luminance(candidate) + 0.05 <= goal);
    let result = color;
    for (let i = 1; i < 70 && !isFarEnough(result); i += 1) {
      result = lighter ? turn(color, 0, 0.01 * i) : mix(color, tones.dark, 0.014 * i);
    }
    return result;
  };
  const [far, near, deep] = lighter ? [1.5, 1.7, 1.3] : [1.32, 1.45, 1.95];
  return { ...tones, far: stepAway(tones.far, far), near: stepAway(tones.near, near), deep: stepAway(tones.deep, deep) };
}

interface Placed {
  markup: string;
  box: Box;
}

/** Up to three objects on the ground: tall ones at the edge, lower ones toward the words. */
function placeObjects(objects: readonly SceneryObject[], tones: SceneryTones, { sheetWidth, ledge, ceiling }: Land, end: number): Placed[] {
  const placed: Placed[] = [];
  let at = Math.max(4, sheetWidth * 0.012);
  for (const object of objects.slice(0, 3)) {
    const { width, height, gap = 3 } = object;
    const room = lowestCeiling(ceiling, at + width / 2, width / 2 + 1, sheetWidth);
    const scale = Math.min(1.12, (room - 1) / height);
    if (scale < 0.6 || at + width * scale > end) continue;
    const middle = round1(at + (width * scale) / 2);
    const size = Math.round(scale * 100) / 100;
    placed.push({
      markup: `<g transform="translate(${middle} ${ledge}) scale(${size} ${size})">${object.draw(tones)}</g>`,
      box: [middle - (width * scale) / 2, ledge - height * scale, middle + (width * scale) / 2, ledge],
    });
    at += width * scale + gap;
  }
  return placed;
}

function lowestCeiling(ceiling: (x: number) => number, middle: number, reach: number, sheetWidth: number): number {
  let lowest = Infinity;
  for (let x = middle - reach; x <= middle + reach; x += 1.5) lowest = Math.min(lowest, ceiling(Math.max(0, Math.min(sheetWidth, x))));
  return lowest;
}

interface Floating {
  x: number;
  y: number;
  scale: number;
  radius: number;
}

/** The roomiest place for something that floats: clear of the words, the objects and the far land. */
function placeInTheAir(object: SceneryObject, land: Land, objects: readonly Placed[], farTop: (x: number) => number, end: number): Floating | null {
  const { ledge, obstacles } = land;
  const radius = Math.hypot(object.width, object.height) / 2;
  const besideWords = 1.5 * Math.max(...obstacles.map((obstacle) => obstacle.letterSize));
  const toObject = (x: number, y: number) => ({ box }: Placed) =>
    Math.hypot(Math.max(box[0] - x, 0, x - box[2]), Math.max(box[1] - y, 0, y - box[3]));
  let best: Floating | null = null;
  for (let x = 8; x < end + 14; x += 3) {
    for (let y = 8; y < ledge - 8; y += 2) {
      const toWords = distanceTo(obstacles, x, y) - besideWords;
      const toLand = ledge - farTop(x) - y + 4;
      const room = Math.min(toWords, ...objects.map(toObject(x, y)), toLand, y - 3, x - 3);
      const scale = Math.min(1.1, (room - 1.5) / radius);
      if (scale > 0.66 && (!best || scale > best.scale + 0.02)) best = { x, y, scale: Math.round(scale * 100) / 100, radius };
    }
  }
  return best;
}

// ── All of it ──

export interface LandscapeRequest {
  scenery: Scenery;
  seed: string;
  tones: SceneryTones;
  obstacles: readonly Obstacle[];
  sheetWidth: number;
  ledge: number;
  /** The side the subject stands on; the objects stand on the other. */
  side: Side;
}

/** The land, the small things in the air and the objects on the ground, opposite the subject. */
export function landscape(request: LandscapeRequest): string {
  if (request.side > 0) return landscapeForRight(request);
  // the subject on the left: the same land in a mirror, under the mirrored words
  const { sheetWidth, obstacles } = request;
  const mirrored = obstacles.map(({ box, letterSize }) => ({
    box: [sheetWidth - box[2], box[1], sheetWidth - box[0], box[3]] as const,
    letterSize,
  }));
  return `<g transform="translate(${sheetWidth} 0) scale(-1 1)">${landscapeForRight({ ...request, obstacles: mirrored })}</g>`;
}

function landscapeForRight({ scenery, seed, tones, obstacles, sheetWidth, ledge }: LandscapeRequest): string {
  const land: Land = { sheetWidth, ledge, obstacles, ceiling: ceilingUnder(obstacles, sheetWidth, ledge) };
  const lowWords = obstacles.filter((obstacle) => obstacle.box[3] > ledge * 0.6);
  const [wordsFrom, wordsTo] = lowWords.length
    ? [Math.min(...lowWords.map((o) => o.box[0])), Math.max(...lowWords.map((o) => o.box[2]))]
    : [sheetWidth * 0.36, sheetWidth * 0.64];
  const farTop = (x: number) => {
    const fromMiddle = Math.abs(x - sheetWidth / 2) / (sheetWidth / 2);
    return Math.min(land.ceiling(x), 6 + ledge * 0.5 * Math.max(0, (fromMiddle - 0.3) / 0.7));
  };

  const own = objectTones(tones);
  const objects = placeObjects(scenery.objects, own, land, wordsFrom - 6);
  const floating = scenery.inTheAir ? placeInTheAir(scenery.inTheAir, land, objects, farTop, wordsFrom - 6) : null;
  // the subject's corner stays free of specks whatever stands there, so no piece redraws another
  const specks = throwSpecks(land, diceFrom(seed), ({ x, y, size }) => {
    const besideTheWords = x > wordsFrom - 14 && x < wordsTo + 14;
    const isOnLand = y > ledge - farTop(x) - 2;
    const isOnWords = obstacles.some((obstacle) => {
      const [across, up] = [size * 2.7 + roomBeside(obstacle, 1.5), size * 2.7 + roomBeside(obstacle, 0.5)];
      const [left, top, right, bottom] = obstacle.box;
      return x > left - across && x < right + across && y > top - up && y < bottom + up;
    });
    const isOnFloating = floating && Math.hypot(x - floating.x, y - floating.y) < floating.radius * floating.scale + 3;
    const isOnObject = objects.some(({ box }) => x > box[0] - 2 && x < box[2] + 2 && y > box[1] - 2);
    return !besideTheWords && !isOnLand && !isOnWords && x <= sheetWidth * 0.84 && !isOnFloating && !isOnObject;
  });

  const { far, near, farHeight = 0.56, nearHeight = 0.3 } = scenery;
  const farLand = layerPath(land, { kind: far, lowest: 5, highest: ledge * farHeight, flatMiddle: 0.3, dice: diceFrom(`${seed}-far`) });
  const nearLand = layerPath(land, { kind: near, lowest: 2.6, highest: ledge * nearHeight, flatMiddle: 0.36, dice: diceFrom(`${seed}-near`) });
  return [
    specksMarkup(specks, scenery.specks, tones.glint),
    `<path d="${farLand}" fill="${tones.far}"/>`,
    floating && `<g transform="translate(${round1(floating.x)} ${round1(floating.y)}) scale(${floating.scale} ${floating.scale})">${scenery.inTheAir!.draw(own)}</g>`,
    `<path d="${nearLand}" fill="${tones.near}"/>`,
    ...objects.map((object) => object.markup),
  ].join('');
}

function specksMarkup(specks: readonly Speck[], kind: Scenery['specks'], color: string): string {
  const paths = specks.map(({ x, y, size, isBig }) => {
    const turned = kind === 'leaves' ? ` rotate(${Math.round(x * 7) % 180})` : '';
    return `<path transform="translate(${round1(x)} ${round1(y)})${turned}" d="${SPECK[kind](size, isBig)}"/>`;
  });
  return `<g fill="${color}">${paths.join('')}</g>`;
}
