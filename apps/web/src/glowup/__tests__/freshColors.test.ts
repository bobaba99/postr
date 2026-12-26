/** What "New colors" mixes: contrasts that hold for every throw of the dice, and names that people have not seen lately. */
import { describe, expect, it } from 'vitest';
import type { LookColors, MixedColor, PosterLook, TopicId } from '@postr/shared';
import { PALETTES } from '@/poster/constants';
import { MIXED_COLORS, lookColorsOf } from '../colorSets';
import { contrast, darkEnough } from '../drawing/colors';
import { drawLook } from '../drawing/lookLayer';
import { fromOklch, hueDistance, oklchOf } from '../drawing/oklch';
import { freshColors } from '../fresh/colors';
import type { MadeSet } from '../fresh/colors';
import { CHARTS } from '../fresh/tones';
import { TOPIC_IDS, newLook } from '../look';
import { mixColor, paintPiece, pickColorSet } from '../lookChanges';
import { detailsOf } from '../lookDetails';
import { TOPICS } from '../topics';
import { colorDistance } from './colorDistance';
import { LANDSCAPE, posterBoxes } from './posterBoxes';

const WHITE = '#ffffff';

function diceOf(seed: number) {
  let state = seed;
  return () => (state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

/** That many clicks, one after another, with the five last sets in the panel. */
function clicks(count: number, start: LookColors, kept: readonly MixedColor[] = [], seed = 3): MadeSet[] {
  const dice = diceOf(seed);
  const sets: MadeSet[] = [];
  for (let colors = start; sets.length < count; colors = sets.at(-1)!.colors) {
    const last = sets.slice(-5);
    sets.push(freshColors({ colors, kept, seen: [start, ...last.map((set) => set.colors)], taken: last.map(({ name }) => name), dice }));
  }
  return sets;
}

const least = (sets: readonly MadeSet[], read: (colors: LookColors) => number) => Math.min(...sets.map(({ colors }) => read(colors)));

describe('colors made by the dice', () => {
  const sets = TOPIC_IDS.flatMap((topic, i) => clicks(120, TOPICS[topic].colors, [], i + 1));

  it.each<[string, number, (colors: LookColors) => number]>([
    ['dark words on the banner', 7, ({ main, dark }) => contrast(main, dark)],
    ['dark words on white paper', 11, ({ dark }) => contrast(dark, WHITE)],
    ['white words on Night’s banner', 7, ({ night }) => contrast(night, WHITE)],
    ['small details on Night’s banner', 3, ({ bright, night }) => contrast(bright, night)],
    ['the first chart color on white paper', 4.5, ({ chart }) => contrast(chart, WHITE)],
    ['the second chart color on white paper', 3, ({ chart2 }) => contrast(chart2, WHITE)],
  ])('keep the contrast of %s: %d to 1', (_what, limit, read) => {
    expect(least(sets, read)).toBeGreaterThanOrEqual(limit);
  });

  it('tell the two chart colors apart by lightness too, for people who see no hue', () => {
    expect(least(sets, ({ chart, chart2 }) => Math.abs(oklchOf(chart)[0] - oklchOf(chart2)[0]))).toBeGreaterThanOrEqual(0.15);
    expect(least(sets, ({ chart, chart2 }) => hueDistance(oklchOf(chart)[2], oklchOf(chart2)[2]))).toBeGreaterThanOrEqual(65);
  });

  it('come in many kinds, and no name comes back while its button is there', () => {
    expect(new Set(sets.map(({ name }) => name)).size).toBeGreaterThanOrEqual(60);
    const names = clicks(200, TOPICS.cats.colors).map(({ name }) => name);
    names.forEach((name, i) => expect(names.slice(Math.max(0, i - 5), i)).not.toContain(name));
  });

  it.each(['main', 'night'] as const)('put another color on the banner than the two before had: %s', (which) => {
    const hues = clicks(200, TOPICS.cats.colors).map(({ colors }) => oklchOf(colors[which])[2]);
    const all = [oklchOf(TOPICS.cats.colors[which])[2], ...hues];
    all.forEach((hue, i) => all.slice(Math.max(0, i - 2), i).forEach((before) => expect(hueDistance(hue, before)).toBeGreaterThanOrEqual(40)));
  });

  it('look different from colors that are not in the list, such as a palette', () => {
    const [now, dice] = [{ ...TOPICS.ocean.colors, main: '#ff9aa2' }, diceOf(4)];
    for (let i = 0; i < 20; i += 1) {
      const { colors } = freshColors({ colors: now, kept: [], seen: [], taken: [], dice });
      expect(hueDistance(oklchOf(colors.main)[2], oklchOf(now.main)[2])).toBeGreaterThanOrEqual(40);
    }
  });

  it('are the same for the same throws', () => {
    expect(clicks(5, TOPICS.ocean.colors, [], 9)).toEqual(clicks(5, TOPICS.ocean.colors, [], 9));
  });
});

describe('colors around the ones that stay', () => {
  const UNIVERSITY: LookColors = { ...TOPICS.cats.colors, main: '#8c1515', dark: '#1d2a44', night: '#1d2a44', chart: '#175e54', chart2: '#b1040e' };

  it.each<[readonly MixedColor[], readonly (keyof LookColors)[]]>([
    [['main'], ['main']],
    [['dark'], ['dark', 'night']],
    [['chart'], ['chart', 'chart2']],
    [['main', 'dark'], ['main', 'dark', 'night']],
    [['dark', 'chart'], ['dark', 'night', 'chart', 'chart2']],
  ])('%j: those stay exactly, and every click changes another one', (kept, staying) => {
    const sets = clicks(20, UNIVERSITY, kept);
    for (const { colors } of sets) for (const which of staying) expect(colors[which]).toBe(UNIVERSITY[which]);
    sets.slice(1).forEach(({ name, colors }, i) => {
      expect(name).not.toBe(sets[i]!.name);
      expect(colors).not.toEqual(sets[i]!.colors);
    });
  });

  it.each<[MixedColor, 'main' | 'night']>([['dark', 'main'], ['main', 'night']])('with %s kept, the banner that shows the other color still changes with every click', (kept, which) => {
    const hues = clicks(40, TOPICS.cats.colors, [kept]).map(({ colors }) => oklchOf(colors[which])[2]);
    hues.slice(1).forEach((hue, i) => expect(hueDistance(hue, hues[i]!)).toBeGreaterThanOrEqual(40));
  });

  it('say in the name what is new', () => {
    const nameFor = (kept: readonly MixedColor[]) => clicks(1, UNIVERSITY, kept)[0]!.name;
    expect(nameFor([])).toMatch(/^[A-Z]\w+ and [a-z]+$/);
    expect(nameFor(['main'])).toMatch(/^(Navy|Midnight|Indigo|Violet|Plum|Wine|Cocoa|Forest|Pine) with your color$/);
    expect(nameFor(['dark'])).toMatch(/^[A-Z]\w+ with your color$/);
    expect(nameFor(['main', 'dark'])).toMatch(/^[A-Z]\w+ charts$/);
  });

  it('small details stay readable on Night’s banner when somebody’s dark color is a lighter one', () => {
    const slate = { ...UNIVERSITY, dark: '#3f4f73', night: '#3f4f73' };
    expect(least(clicks(60, slate, ['dark']), ({ bright }) => contrast(bright, '#3f4f73'))).toBeGreaterThanOrEqual(3);
  });

  it('with Main and Dark kept, every kind of chart colors comes by', () => {
    expect(new Set(clicks(40, UNIVERSITY, ['main', 'dark']).map(({ name }) => name)).size).toBe(CHARTS.length);
  });

  it('a gray that somebody picked still finds partners', () => {
    const gray = { ...UNIVERSITY, main: '#c8c8c8', dark: '#222222', night: '#222222' };
    for (const { colors } of clicks(10, gray, ['main'])) expect(contrast(colors.dark, '#c8c8c8')).toBeGreaterThan(7);
    for (const { colors } of clicks(10, gray, ['dark'])) expect(contrast(colors.main, '#222222')).toBeGreaterThanOrEqual(7);
  });
});

it('on dark paper, words and charts take a made color only where it can be read', () => {
  const paper = '#10141c';
  for (const { name, colors } of clicks(40, TOPICS.space.colors)) {
    const look = { ...newLook('day', 'space'), colorSet: name, colors };
    const { colors: worn } = drawLook({ look, topics: TOPICS, blocks: posterBoxes(LANDSCAPE), sheet: LANDSCAPE, paper, logoId: 'logo', clipId: 'clip' });
    expect(worn.headingWords, name).toBeUndefined();
    expect(contrast(worn.chart ?? WHITE, paper), name).toBeGreaterThanOrEqual(3);
    expect(contrast(worn.chart2 ?? WHITE, paper), name).toBeGreaterThanOrEqual(3);
  }
});

describe('two groups of a chart look like two', () => {
  const least = (topic: TopicId, changes: readonly ((look: PosterLook) => PosterLook)[]) =>
    changes.map((change) => {
      const { chart, chart2 } = detailsOf(change(newLook('day', topic)), TOPICS).colors;
      return colorDistance(chart, chart2);
    }).reduce((a, b) => Math.min(a, b));

  it.each(TOPIC_IDS)('on a poster about %s: in its own colors, and with every color that the panel offers for charts', (topic) => {
    const { colors } = detailsOf(newLook('day', topic), TOPICS);
    expect(least(topic, [(look) => look]), 'its own').toBeGreaterThanOrEqual(0.15);
    expect(least(topic, MIXED_COLORS.chart.swatches.map(({ color }) => (look) => mixColor(look, colors, 'chart', color))), 'a swatch under Charts').toBeGreaterThanOrEqual(0.15);
    expect(least(topic, (['main', 'dark', 'bright'] as const).map((name) => (look) => paintPiece(look, 'chartColors', name))), 'a color of the look under Pieces').toBeGreaterThanOrEqual(0.15);
  });

  it('where somebody picks the very color of the second group, or black, white or a gray', () => {
    const { colors } = detailsOf(newLook('day', 'cats'), TOPICS);
    for (const color of [colors.chart2, '#000000', '#ffffff', '#808080', '#555555']) {
      const { chart, chart2 } = detailsOf(mixColor(newLook('day', 'cats'), colors, 'chart', color), TOPICS).colors;
      expect(colorDistance(chart, chart2), color).toBeGreaterThanOrEqual(0.15);
      expect(contrast(chart2, WHITE), color).toBeGreaterThanOrEqual(3);
    }
  });

  it('as they are printed: paper darkens the pale second color of a palette, here to nearly the picked one', () => {
    const palette = lookColorsOf(PALETTES.find(({ name }) => name === 'Psychology / Neuro')!);
    expect(colorDistance('#bb7733', palette.chart2)).toBeGreaterThan(0.15);
    expect(colorDistance('#bb7733', darkEnough(palette.chart2, 3))).toBeLessThan(0.09);
    const { chart, chart2 } = detailsOf(mixColor(newLook('day', 'cats'), palette, 'chart', '#bb7733'), TOPICS).colors;
    expect(colorDistance(chart, chart2)).toBeGreaterThanOrEqual(0.15);
  });

  it('with the second color as it was, where a picked one is far enough from it', () => {
    const { colors } = detailsOf(newLook('day', 'cats'), TOPICS);
    for (const color of ['#1f6f78', '#1f5c99', '#5b45c9']) {
      expect(colorDistance(color, colors.chart2)).toBeGreaterThan(0.2);
      expect(detailsOf(mixColor(newLook('day', 'cats'), colors, 'chart', color), TOPICS).colors.chart2, color).toBe(colors.chart2);
    }
  });

  it('in Postr’s palettes too, which keep their own two colors', () => {
    for (const palette of PALETTES) {
      const own = lookColorsOf(palette);
      const look = pickColorSet(newLook('day', 'cats'), palette.name, own);
      for (const worn of [look, paintPiece(look, 'chartColors', 'chart')]) expect(detailsOf(worn, TOPICS).colors.chart2, palette.name).toBe(darkEnough(own.chart2, 3));
    }
  });
});

describe('the color space', () => {
  it.each<[string, number, number, number]>([
    ['#ffffff', 1, 0, 0], ['#000000', 0, 0, 0], ['#ff0000', 0.628, 0.2577, 29.23], ['#00ff00', 0.8664, 0.2948, 142.5], ['#0000ff', 0.452, 0.3132, 264.05],
  ])('%s has the lightness, strength and hue that browsers give it', (color, lightness, strength, hue) => {
    const [l, c, h] = oklchOf(color);
    expect(l).toBeCloseTo(lightness, 3);
    expect(c).toBeCloseTo(strength, 3);
    if (strength) expect(h).toBeCloseTo(hue, 1);
  });

  it('gives a color back as it was', () => {
    for (const color of ['#1a80bb', '#f2c14e', '#7f7f7f', '#0b2a4a', '#ff0000']) expect(fromOklch(oklchOf(color))).toBe(color);
  });

  it('weakens a color that no screen can show, and keeps how light it is', () => {
    const shown = oklchOf(fromOklch([0.8, 0.4, 200]));
    expect(shown[0]).toBeCloseTo(0.8, 2);
    expect(shown[1]).toBeLessThan(0.2);
    expect(hueDistance(shown[2], 200)).toBeLessThan(1);
  });
});
