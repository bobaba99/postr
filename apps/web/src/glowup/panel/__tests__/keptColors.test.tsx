/** What somebody picked, painted or locked stays as it is, whatever they click on the way, until they let it go. */
import { describe, expect, it } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';
import type { PieceId, PosterLook } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { LANDSCAPE, box, posterBoxes } from '../../__tests__/posterBoxes';
import { forgetPoster, useGlowUpStore } from '../../glowUpStore';
import { PIECE_IDS, newLook } from '../../look';
import { detailsOf } from '../../lookDetails';
import { TOPICS } from '../../topics';
import { wornLook } from '../../wear';
import { DAY, click, findButton, freshEachTime, isPressed, nextTask, openPanel, posterLook, sameDiceEachTime, undo } from './openPanel';

freshEachTime();
sameDiceEachTime();

const GOLD = '#f2c14e';
const look = () => posterLook() as PosterLook;
const colors = () => detailsOf(look(), TOPICS).colors;
const main = () => colors().main.toLowerCase();
const without = (...on: PieceId[]) => PIECE_IDS.filter((piece) => !on.includes(piece));

async function paint(piece: string, swatch: string) {
  await click('Pieces');
  await click(piece);
  await click(swatch);
  await click('Look');
}

describe('a color picked by hand', () => {
  it.each(['your own mix', 'a set that was made around it'])('is still locked when the poster comes back to %s', async (where) => {
    await openPanel({ look: DAY });
    await click('Main');
    await click('Gold');
    if (where !== 'your own mix') await click('New colors');
    const { colorSet } = look();
    await click('Nature / Biology');
    expect(isPressed('Keep Main')).toBe(false);
    await click(colorSet === 'own' ? 'Your own mix' : colorSet);
    expect(isPressed('Keep Main')).toBe(true);
    await click('New colors');
    expect(main()).toBe(GOLD);
  });
});

describe('a closed lock', () => {
  it('is closed again in a set that was made around the color, also after Undo', async () => {
    await openPanel({ look: DAY });
    const orange = main();
    await click('Keep Main');
    await click('New colors');
    const { colorSet } = look();
    await undo();
    await click(colorSet);
    expect(isPressed('Keep Main')).toBe(true);
    await click('New colors');
    expect(main()).toBe(orange);
  });

  it('stays closed in every set that has the same color, the topic’s own among them', async () => {
    await openPanel({ look: DAY });
    await click('New colors');
    const { colorSet } = look();
    await click('Main');
    await click('Gold');
    await click('Keep Charts');
    await click(colorSet);
    expect(look().keptColors, 'the mix took its chart colors from this set').toEqual(['chart']);
    await click('Cats colors');
    expect(look().keptColors).toEqual([]);
    await click('Keep Main');
    await click('New colors');
    await click('Cats colors');
    expect(look().keptColors).toEqual(['main']);
  });

  it('at Charts holds the color that the charts wear, also one that they take from the look', async () => {
    await openPanel({ look: DAY, hasChart: true });
    await paint('Chart colors', 'Main color');
    await click('Keep Charts');
    const { chart, chart2 } = colors();
    await click('New colors');
    expect(colors()).toMatchObject({ chart, chart2 });
  });
});

describe('the locks on a poster in its topic’s own colors, when another topic brings others', () => {
  const pickOcean = async () => {
    await click(/from your title/);
    await click('Ocean');
  };
  const changeTitle = async () => {
    act(() => useGlowUpStore.setState({ titleTopic: 'ocean' }));
    await nextTask();
  };

  it.each([['picked in the menu', pickOcean], ['named by a new title', changeTitle]])('open: the topic is %s', async (_way, change) => {
    await openPanel({ look: DAY });
    await click('Keep Main');
    await change();
    expect(TOPICS.ocean.colors.main.toLowerCase()).toBe(detailsOf(wornLook()!, TOPICS).colors.main.toLowerCase());
    expect(isPressed('Keep Main')).toBe(false);
  });

  it('stay closed beside colors that do not go with the topic', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await click('Gold');
    await pickOcean();
    expect(main()).toBe(GOLD);
    expect(isPressed('Keep Main')).toBe(true);
  });

  it('stay closed when somebody picks the topic that the poster has', async () => {
    await openPanel({ look: DAY });
    await click('Keep Main');
    await click(/from your title/);
    await click('Cats');
    expect(isPressed('Keep Main')).toBe(true);
  });
});

describe('the button of a set', () => {
  it('is there for a person’s own mix after Undo', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await click('Gold');
    await undo();
    await click('Your own mix');
    expect(main()).toBe(GOLD);
  });

  it('is there for the set of a saved look after Undo', async () => {
    await openPanel({ look: DAY });
    await click('New colors');
    const { colorSet } = look();
    await click('Save as mine');
    cleanup();
    act(forgetPoster);
    await openPanel({ look: DAY });
    await click('My look 1');
    await undo();
    expect(findButton(colorSet)).not.toBeNull();
  });

  it('has a name of its own for each of the last five, also around a kept color, where there are few', async () => {
    await openPanel({ look: DAY });
    await click('Keep Main');
    const made: PosterLook[] = [];
    for (let i = 0; i < 5; i += 1) {
      await click('New colors');
      made.push(look());
    }
    expect(new Set(made.map(({ colorSet }) => colorSet)).size).toBe(5);
    expect(made.at(-1)!.colorSet).toMatch(/ with your color \(2\)$/);
    await click(made[0]!.colorSet);
    expect(JSON.stringify(look().colors).toLowerCase()).toBe(JSON.stringify(made[0]!.colors).toLowerCase());
  });

  it('brings the set back as the poster wore it last, without a color that was undone', async () => {
    await openPanel({ look: DAY });
    await click('New colors');
    const { colorSet } = look();
    await paint('Heading lines', 'Bright color');
    await click('New colors');
    for (let i = 0; i < 3; i += 1) await undo();
    expect(look()).toEqual(DAY);
    await click(colorSet);
    expect(look()).toMatchObject({ colorSet, pieceColors: {} });
  });

  it('stays for a person’s own mix beside the last five sets', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await click('Gold');
    await click('Keep Main');
    const names: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      await click('New colors');
      names.push(look().colorSet);
    }
    expect(names.map((name) => findButton(name) !== null)).toEqual([false, true, true, true, true, true]);
    await click('Your own mix');
    expect(main()).toBe(GOLD);
  });
});

describe('"New colors" where no piece would take them', () => {
  const painted: PosterLook = { ...newLook('quiet', 'cats'), bannerColors: { quiet: '#1f3a5f' }, pieceColors: { headingLines: '#8c1515' } };
  const words = posterBoxes(LANDSCAPE);
  const withChart = [...words, box('chart', 'chart', [320, 200, 460, 290])];

  it.each([
    ['both pieces of Quiet painted by hand', withChart, painted],
    ['the drawing alone in Close-up, in its natural colors', withChart, { ...newLook('closeup', 'cats'), off: without('drawing') }],
    ['the charts alone, and their lock closed', withChart, { ...DAY, off: without('chartColors'), keptColors: ['chart' as const] }],
    ['chart colors alone, on a poster without a chart', words, { ...DAY, off: without('chartColors') }],
  ])('says so and adds no step of Undo: %s', async (_what, blocks, start) => {
    await openPanel({ look: start, hasChart: blocks === withChart, measured: { sheet: LANDSCAPE, blocks } });
    await click('New colors');
    expect(posterLook()).toEqual(start);
    expect(usePosterStore.getState().canUndo).toBe(false);
    expect(screen.getByRole('status').textContent).toContain('Nothing on your poster takes new colors now');
  });

  it('goes on where a single line would', async () => {
    await openPanel({ look: { ...painted, pieceColors: {} }, measured: { sheet: LANDSCAPE, blocks: withChart } });
    await click('New colors');
    expect(look().colors).not.toBeNull();
    expect(screen.getByRole('status').textContent).toBe('');
  });
});

describe('a piece painted by hand', () => {
  it.each([
    ['Banner', 'Main', 'Main color', { bannerColors: { day: '#cfe8ff' } }],
    ['Chart colors', 'Charts', 'Chart color', { pieceColors: { chartColors: '#175e54' } }],
  ])('goes with the sets again after a click on the look’s color, also when a set was made around it: %s', async (piece, lock, swatch, own) => {
    await openPanel({ look: { ...DAY, ...own }, hasChart: true });
    await click('New colors');
    expect(isPressed(`Keep ${lock}`)).toBe(true);
    await click('Pieces');
    await click(piece);
    expect(isPressed(swatch), 'the same color, and still the painted one').toBe(false);
    await click(swatch);
    expect(isPressed(swatch)).toBe(true);
    await click('Look');
    expect(isPressed(`Keep ${lock}`)).toBe(false);
    const before = colors();
    await click('New colors');
    expect(colors()[lock === 'Main' ? 'main' : 'chart']).not.toBe(before[lock === 'Main' ? 'main' : 'chart']);
  });

  it.each([
    ['Main', 'Gold', 'night', '#1f3a5f'],
    ['Main', 'Gold', 'quiet', '#1f3a5f'],
    ['Dark', 'Pine', 'day', '#cfe8ff'],
  ] as const)('stays when somebody picks %s: %s in a look whose banner wears another color: %s', async (which, swatch, id, own) => {
    await openPanel({ look: { ...newLook(id, 'cats'), bannerColors: { [id]: own } } });
    await click(which);
    await click(swatch);
    expect(detailsOf(look(), TOPICS).pieces.banner.color).toBe(own);
  });
});
