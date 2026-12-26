/**
 * "New colors": six colors that go together, mixed from the tones in
 * tones.ts. What stays is given; the rest is chosen to go with it. Whatever
 * the dice say, words keep their contrast, and the two chart colors differ in
 * lightness as well as in hue, so that color-blind visitors tell them apart.
 */
import type { LookColors, MixedColor, PieceId, PosterLook } from '@postr/shared';
import { isOtherHue, lighterThan } from '../drawing/chartPair';
import { WHITE, contrast, wordsOn } from '../drawing/colors';
import { fromOklch, hueDistance, oklchOf } from '../drawing/oklch';
import type { Oklch } from '../drawing/oklch';
import { inColorOrder } from '../look';
import { isPainted, showsPiece } from '../lookDetails';
import type { Dice } from './graphics';
import { ACCENTS, CHARTS, DARKS, MAINS } from './tones';
import type { Dark } from './tones';

/** Six colors with the name people read. It is also what a look saves as its `colorSet`. */
export interface MadeSet {
  name: string;
  colors: LookColors;
  /** What somebody had painted and locked while the poster wore the set. It comes back with it. */
  byHand?: Pick<PosterLook, 'pieceColors' | 'bannerColors' | 'keptColors'>;
}

// Contrasts, to 1. The tones in the tables have them among each other; beside a kept color, a new one may have to move.
const WORDS_ON_BANNER = 7;
const DETAILS = 3;

/** A banner shows its hue better than thin letters do, so Night's is a little lighter and stronger than the words. */
const [NIGHT_LIGHTER, NIGHT_STRONGER] = [0.03, 0.02];

/** Degrees on the color circle from which a banner, and the small details on it, look like another color. */
const [OTHER_BANNER, OTHER_ACCENT] = [40, 45];

/** What the new colors have to go with. */
export interface Base {
  /** The colors in use now. */
  colors: LookColors;
  /** Those of them that stay. A kept dark color stays on Night's banner too, and a kept chart color brings the second one along. */
  kept: readonly MixedColor[];
}

/**
 * Locked colors stay, and so does the color of a banner or of charts that got
 * one of their own, while they are switched on. A banner with white words on
 * it stands for the dark color, as in Night, and one with dark words for the
 * main color, as in Day. `inUse` = the look's colors now.
 */
export function baseOf(look: PosterLook, inUse: LookColors): Base {
  const { keptColors } = look;
  const stands = (piece: PieceId) => showsPiece(look, piece) && isPainted(look, piece);
  const charts = stands('chartColors') && 'chart';
  const banner = look.bannerColors[look.id];
  if (!banner || !stands('banner')) return { colors: inUse, kept: inColorOrder([...keptColors, charts]) };
  const which = wordsOn(banner, inUse.dark) === WHITE ? 'dark' : 'main';
  return {
    colors: keptColors.includes(which) ? inUse : { ...inUse, [which === 'dark' ? 'night' : 'main']: banner },
    kept: inColorOrder([...keptColors, which, charts]),
  };
}

interface MixRequest extends Base {
  /** The colors that people saw lately, the newest at the end. */
  seen: readonly LookColors[];
  /** Names that the panel lists already. */
  taken: readonly string[];
  dice: Dice;
}

const MIXES = 100; // with fourteen banners, enough that some of them are nothing like the last sets

/** Another set of colors around the kept ones: of many mixes, the one whose banner people have not seen for the longest time. */
export function freshColors(request: MixRequest): MadeSet {
  const mixes = Array.from({ length: MIXES }, () => mixOnce(request));
  // The panel lists the sets by name, so two in the list cannot share one. Beside a kept color there are few names.
  const { taken } = request;
  const named = mixes.filter(({ name }) => !taken.includes(name));
  const { mix } = (named.length ? named : mixes)
    .map((each) => ({ mix: each, since: clicksSince(each.colors, request) }))
    .reduce((best, each) => (each.since > best.since ? each : best));
  return { ...mix, name: freeName(mix.name, taken) };
}

/** "Pine with your color (2)" while "Pine with your color" is in the list. */
function freeName(name: string, taken: readonly string[]): string {
  let free = name;
  for (let number = 2; taken.includes(free); number += 1) free = `${name} (${number})`;
  return free;
}

/** How many clicks ago a banner looked like this. Day shows the main color on it and Night the dark one, so both count. */
function clicksSince(colors: LookColors, { colors: now, kept, seen }: MixRequest): number {
  const isNear = (which: 'main' | 'night', before: LookColors) =>
    hueDistance(oklchOf(colors[which])[2], oklchOf(before[which])[2]) < OTHER_BANNER;
  const isAlike = (before: LookColors) =>
    (!kept.includes('main') && isNear('main', before)) || (!kept.includes('dark') && isNear('night', before));
  const newestFirst = [now, ...[...seen].reverse()];
  const last = newestFirst.findIndex(isAlike);
  return last < 0 ? Infinity : last;
}

function mixOnce({ colors: now, kept, dice }: MixRequest): MadeSet {
  const [keepsMain, keepsDark, keepsCharts] = [kept.includes('main'), kept.includes('dark'), kept.includes('chart')];
  const suitable = keepsDark ? MAINS.filter(({ darks }) => darks.includes(nearestDark(now.dark))) : MAINS;
  const banner = keepsMain ? nearestTo(MAINS, now.main) : pick(suitable, dice);
  const darkName = keepsDark ? nearestDark(now.dark) : pick(banner.darks, dice);
  const mainTone = keepsMain ? oklchOf(now.main) : stray(banner.tone, dice);
  const words = keepsDark ? oklchOf(now.dark) : stray(DARKS[darkName], dice);

  const dark = keepsDark ? now.dark : fromOklch(words);
  const night = keepsDark ? now.night : fromOklch([words[0] + NIGHT_LIGHTER, words[1] + NIGHT_STRONGER, words[2]]);
  const main = keepsMain ? now.main : lighterUntil(mainTone, (color) => contrast(color, dark) >= WORDS_ON_BANNER);
  const accent = stray(pick(ACCENTS.filter(([, , hue]) => hueDistance(hue, mainTone[2]) >= OTHER_ACCENT), dice), dice);
  const bright = lighterUntil(accent, (color) => contrast(color, night) >= DETAILS);

  const related = CHARTS.filter(({ tone }) => Math.min(hueDistance(tone[2], words[2]), hueDistance(tone[2], mainTone[2])) <= OTHER_ACCENT);
  const charts = pick(related.length && !(keepsMain && keepsDark) ? related : CHARTS, dice);
  const chart = keepsCharts ? now.chart : fromOklch(stray(charts.tone, dice));
  const chart2 = keepsCharts ? now.chart2 : secondChart(chart, accent, dice);
  return {
    name: nameOf(keepsMain ? null : banner.name, keepsDark ? null : darkName, charts.name),
    colors: { main, dark, night, bright, chart, chart2 },
  };
}

/** Of another hue than the first and clearly lighter, but dark enough for paper: the first ones in the table are deep. */
const secondChart = (chart: string, accent: Oklch, dice: Dice): string =>
  lighterThan(chart, isOtherHue(chart, accent) ? accent : pick(ACCENTS.filter((tone) => isOtherHue(chart, tone)), dice));

/** "Peach and navy"; with a kept color, the name of what is new. */
function nameOf(main: string | null, dark: Dark | null, charts: string): string {
  if (main && dark) return `${main} and ${dark}`;
  const fresh = main ?? dark;
  return fresh ? `${fresh[0]!.toUpperCase()}${fresh.slice(1)} with your color` : `${charts} charts`;
}

const pick = <Item>(list: readonly Item[], dice: Dice): Item => list[Math.floor(dice() * list.length)]!;

const nearestTo = <Item extends { tone: Oklch }>(list: readonly Item[], color: string): Item => {
  const distance = ({ tone }: Item) => hueDistance(tone[2], oklchOf(color)[2]);
  return list.reduce((best, item) => (distance(item) < distance(best) ? item : best));
};

const DARK_LIST = (Object.keys(DARKS) as Dark[]).map((name) => ({ name, tone: DARKS[name] }));
const nearestDark = (color: string): Dark => nearestTo(DARK_LIST, color).name;

/** A tone a little off its place in the table, so that two sets of one name still differ: up to 7 degrees and an eighth of its strength. */
function stray([lightness, strength, hue]: Oklch, dice: Dice): Oklch {
  const some = () => dice() * 2 - 1;
  return [lightness, strength * (1 + some() / 8), hue + some() * 7];
}

/** The tone as a color, lighter step by step until it is fine. */
function lighterUntil([lightness, strength, hue]: Oklch, isFine: (color: string) => boolean): string {
  let color = fromOklch([lightness, strength, hue]);
  for (let at = lightness + 0.01; at < 1 && !isFine(color); at += 0.01) color = fromOklch([at, strength, hue]);
  return color;
}
