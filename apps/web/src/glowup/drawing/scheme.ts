/**
 * Which color goes where: from the six colors of a look to the banner, the
 * words on it, the heading lines, the icons and the small world behind the
 * title. Whatever color a person picks, words stay readable on it.
 */
import type { LookColors } from '@postr/shared';
import { secondBeside } from './chartPair';
import {
  READABLE, WHITE, contrast, darkEnough, hslOf, lift, luminance, mix, rgbOf, turn, visibleOnPaper, wordsOn,
} from './colors';
import type { ColorChoice, DrawContext, SceneryTones, Topic } from './types';

/** How the header is dressed. Quiet is Night with fewer pieces. */
export type LookStyle = 'day' | 'night' | 'closeup';

/** The colors people gave to single pieces; a missing one follows the look. */
export interface OwnColors {
  banner?: ColorChoice;
  scenery?: ColorChoice;
  drawing?: ColorChoice;
  headingLines?: ColorChoice;
  headingIcons?: ColorChoice;
  bottomBorder?: ColorChoice;
  chartColors?: ColorChoice;
}

/** A choice as `#rrggbb`: it is a color already, or the name of one of the look's colors. */
export function colorOf(colors: LookColors, choice: ColorChoice | undefined): string | undefined {
  if (!choice || choice.startsWith('#')) return choice;
  return colors[choice as keyof LookColors];
}

/** The look's six colors, dark enough for white paper: words keep 7 to 1, chart colors 4.5 and 3 to 1. */
export function paperColors(colors: LookColors, chartColor?: ColorChoice): LookColors {
  const picked = chartColor === 'chart' ? undefined : colorOf(colors, chartColor);
  return {
    ...colors,
    dark: darkEnough(colors.dark, 7),
    chart: darkEnough(picked ?? colors.chart, READABLE),
    chart2: darkEnough(picked ? secondBeside(picked, colors) : colors.chart2, 3),
  };
}

export interface Scheme {
  /** The banner's color; null where there is none. */
  banner: string | null;
  /** Title and author names; null = the poster keeps its own colors. */
  title: string | null;
  /** Affiliations; null = the poster keeps its own color. */
  affiliations: string | null;
  headingWords: string;
  headingLine: string;
  /** The circle behind a heading icon; null in Close-up, where the icon stands on paper. */
  iconCircle: string | null;
  icon: string;
  /** The round shape behind the subject where there is no scenery. */
  disc: string;
  scenery: (SceneryTones & { glow: readonly string[] }) | null;
}

interface SchemeRequest {
  colors: LookColors;
  style: LookStyle;
  own: OwnColors;
  hasBanner: boolean;
  hasScenery: boolean;
}

export function schemeFor({ colors, style, own, hasBanner, hasScenery }: SchemeRequest): Scheme {
  const closeup = style === 'closeup';
  const banner = closeup || !hasBanner ? null : colorOf(colors, own.banner) ?? (style === 'night' ? colors.night : colors.main);
  const title = banner ? wordsOn(banner, colors.dark) : hasBanner ? colors.dark : null;
  const onDark = title === WHITE;
  return {
    banner,
    title,
    affiliations: banner && title ? softerWords(title, banner, colors.dark) : null,
    headingWords: colors.dark,
    headingLine: colorOf(colors, own.headingLines) ?? (closeup ? colors.dark : visibleOnPaper(colors.main)),
    ...iconColors(colors, style, colorOf(colors, own.headingIcons)),
    disc: discColor(colors, banner, closeup, onDark),
    scenery: banner && hasScenery ? sceneryTones(colors, banner, onDark, colorOf(colors, own.scenery)) : null,
  };
}

/** Affiliations sit back a little from the names, as long as they stay readable. */
function softerWords(title: string, banner: string, dark: string): string {
  const softer = title === WHITE ? mix(title, dark, 0.2) : mix(title, banner, 0.14);
  return contrast(softer, banner) >= READABLE ? softer : title;
}

function iconColors(colors: LookColors, style: LookStyle, own: string | undefined): Pick<Scheme, 'icon' | 'iconCircle'> {
  if (style === 'closeup') return { iconCircle: null, icon: own ?? visibleOnPaper(colors.main, 3) };
  const iconCircle = own ?? (style === 'night' ? colors.night : colors.main);
  const mainShows = style === 'night' && !own && contrast(colors.main, iconCircle) >= 3;
  return { iconCircle, icon: mainShows ? colors.main : wordsOn(iconCircle, colors.dark) };
}

function discColor(colors: LookColors, banner: string | null, closeup: boolean, onDark: boolean): string {
  if (!banner) return closeup ? colors.main : mix(colors.main, WHITE, 0.5);
  return onDark ? lift(banner, 0.12) : mix(banner, WHITE, 0.5);
}

/** Light and land take their tones from the banner; the land can have a color of its own. */
function sceneryTones(colors: LookColors, banner: string, onDark: boolean, ownLand: string | undefined): Scheme['scenery'] {
  const warmth = hslOf(colors.main)[0];
  const light = onDark
    ? {
        glow: [turn(banner, 7, 0.03, warmth), turn(banner, 14, 0.065, warmth), turn(banner, 22, 0.105, warmth), turn(banner, 30, 0.16, warmth)],
        lit: mix(colors.main, banner, 0.1),
        warm: colors.bright,
        glint: mix(WHITE, banner, 0.22),
      }
    : {
        glow: [0.13, 0.25, 0.38, 0.54].map((share) => mix(banner, WHITE, share)),
        lit: mix(banner, WHITE, 0.62),
        warm: mix(colors.bright, banner, 0.12),
        glint: mix(banner, WHITE, 0.8),
      };
  return { banner, dark: colors.dark, ...light, ...landTones(colors, banner, onDark, ownLand) };
}

function landTones(colors: LookColors, banner: string, onDark: boolean, own: string | undefined): Pick<SceneryTones, 'far' | 'near' | 'deep' | 'rim'> {
  const SUNLIGHT_HUE = 48;
  if (own) return { far: own, near: turn(own, 14, -0.1), deep: turn(own, 20, -0.17), rim: turn(own, 6, 0.1, SUNLIGHT_HUE) };
  if (onDark) {
    return {
      far: turn(banner, 8, 0.055),
      near: turn(banner, 0, -0.055),
      deep: turn(banner, 0, -0.09),
      rim: turn(banner, 26, 0.19, hslOf(colors.main)[0]),
    };
  }
  return {
    far: turn(banner, 9, -0.055),
    near: mix(turn(banner, 14, -0.11), colors.dark, 0.12),
    deep: mix(turn(banner, 20, -0.15), colors.dark, 0.26),
    rim: mix(banner, WHITE, 0.3),
  };
}

// ── The subject ──

/** The subject keeps its own topic's `colors`, so a ginger cat stays ginger on any palette. */
export function subjectColors(
  topic: Topic, colors: LookColors, style: LookStyle, banner: string | null, own: ColorChoice | undefined,
): Pick<DrawContext, 'body' | 'line' | 'onDark'> {
  // dark = the topic's main color stands out from the banner more than its dark one does
  const onDark = banner !== null && contrast(colors.main, banner) > contrast(colors.dark, banner);
  const picked = colorOf(colors, own);
  const body = picked ? standOut(picked, banner ?? WHITE) : naturalBody(topic, colors, style, banner, onDark);
  return { body, line: contrast(colors.dark, body) > contrast(WHITE, body) ? colors.dark : WHITE, onDark };
}

/** The topic's own coat, or the first other color of the topic that differs clearly from the banner. */
function naturalBody(topic: Topic, colors: LookColors, style: LookStyle, banner: string | null, onDark: boolean): string {
  const coat = topic.coat[style === 'closeup' ? 'closeup' : onDark ? 'onDark' : 'onLight'];
  const chartShows = banner === null || contrast(colors.chart, banner) >= 2;
  const plain = onDark ? colors.main : coat && chartShows ? colors.chart : colors.dark;
  const choices = [colorOf(colors, coat), plain, colors.bright, colors.main, WHITE];
  return choices.find((color) => color && !(banner && nearlySame(color, banner))) ?? plain;
}

function nearlySame(a: string, b: string): boolean {
  const [p, q] = [rgbOf(a), rgbOf(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 70;
}

/** A picked color that would vanish on what is behind it is shaded until its shape shows: white on a white banner turns pale gray. */
function standOut(color: string, ground: string): string {
  const shade = luminance(ground) > 0.18 ? '#1b1b22' : WHITE;
  let result = color;
  for (let share = 0; contrast(result, ground) < 1.3 && share < 1; ) {
    share += 0.03;
    result = mix(color, shade, share);
  }
  return result;
}
