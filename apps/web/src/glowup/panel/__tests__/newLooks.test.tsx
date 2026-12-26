/** "New graphics" and "New colors" in the panel, and the pictures and locks that go with them, from click to Undo. */
import { describe, expect, it } from 'vitest';
import { act, cleanup, screen, within } from '@testing-library/react';
import type { LookColors, PosterLook, VariedPieceId } from '@postr/shared';
import { drawLook } from '../../drawing/lookLayer';
import { hueDistance, oklchOf } from '../../drawing/oklch';
import { RECIPES, versionsOf } from '../../drawing/versions';
import { LANDSCAPE, posterBoxes } from '../../__tests__/posterBoxes';
import { forgetPoster, useGlowUpStore } from '../../glowUpStore';
import { PIECE_IDS, TOPIC_IDS, newLook } from '../../look';
import { detailsOf } from '../../lookDetails';
import { TOPICS } from '../../topics';
import { DAY, button, click, findButton, freshEachTime, isPressed, openPanel, posterLook, redo, sameDiceEachTime, undo } from './openPanel';

freshEachTime();
sameDiceEachTime();

const look = () => posterLook() as PosterLook;
const colors = (): LookColors => detailsOf(look(), TOPICS).colors;
const bannerHue = () => oklchOf(detailsOf(look(), TOPICS).pieces.banner.color)[2];
const place = (piece: VariedPieceId) => look().versions[piece] ?? 0;
const without = (...on: string[]) => PIECE_IDS.filter((piece) => !on.includes(piece));

async function clickAgain(name: string, times: number, afterEach: () => void) {
  for (let i = 0; i < times; i += 1) {
    await click(name);
    afterEach();
  }
}

describe('New graphics', () => {
  it('is offered on a dressed poster only', async () => {
    await openPanel();
    expect(findButton('New graphics')).toBeNull();
    await click('Day');
    expect(button('New graphics')).not.toBeNull();
  });

  it('shows every subject before the first comes back', async () => {
    await openPanel({ look: DAY });
    const count = versionsOf(TOPICS.cats, 'drawing');
    const seen: number[] = [];
    await clickAgain('New graphics', count, () => seen.push(place('drawing')));
    expect(seen).toEqual([...Array.from({ length: count - 1 }, (_, i) => i + 1), 0]);
  });

  it('changes every piece with each click, and leaves colors, places and switches alone', async () => {
    await openPanel({ look: DAY });
    let before = look();
    await clickAgain('New graphics', 12, () => {
      const { versions, ...rest } = look();
      const { versions: old, ...restBefore } = before;
      expect(rest).toEqual(restBefore);
      for (const piece of ['drawing', 'headingLines', 'headingIcons', 'bottomBorder'] as const) expect(versions[piece] ?? 0, piece).not.toBe(old[piece] ?? 0);
      expect((versions.scenery ?? 0) % RECIPES, 'other things on the hills').not.toBe((old.scenery ?? 0) % RECIPES);
      expect(Math.floor((versions.scenery ?? 0) / RECIPES), 'other hills').not.toBe(Math.floor((old.scenery ?? 0) / RECIPES));
      before = look();
    });
  });

  it('changes the heading lines alone in Quiet, which shows nothing else that has drawings', async () => {
    await openPanel({ look: newLook('quiet', 'cats') });
    await click('New graphics');
    expect(Object.keys(look().versions)).toEqual(['headingLines']);
  });

  it.each([
    ['only the banner', without('banner')],
    ['only the chart colors', without('chartColors')],
  ])('does nothing and says why with %s on', async (_name, off) => {
    const plain = { ...DAY, off };
    await openPanel({ look: plain });
    expect(button('New graphics').title).toContain('Switch one on under Pieces');
    await click('New graphics');
    expect(posterLook()).toEqual(plain);
    expect(screen.getByRole('status').textContent, 'for somebody without a mouse').toContain('Switch one on under Pieces');
  });

  it('leaves out a subject that is too wide for the room beside the title', async () => {
    const measured = { sheet: LANDSCAPE, blocks: posterBoxes(LANDSCAPE, { titleWidth: 410, namesWidth: 410 }) };
    await openPanel({ look: newLook('day', 'brain', false), measured });
    await click('New graphics');
    expect(place('drawing'), 'the nerve cell, number 1, is wider than the head after it').toBe(2);
  });

  it('says so when the title leaves no room for a drawing and nothing else can change', async () => {
    const measured = { sheet: LANDSCAPE, blocks: posterBoxes(LANDSCAPE, { titleWidth: 458, namesWidth: 458 }) };
    const alone = { ...DAY, off: without('drawing') };
    await openPanel({ look: alone, measured });
    await click('New graphics');
    expect(posterLook()).toEqual(alone);
    expect(screen.getByRole('status').textContent).toBe('Your title leaves no room for a drawing. Switch another piece on under Pieces.');
  });

  it('lets the changed pieces come in like new ones, and leaves the banner standing', async () => {
    await openPanel({ look: DAY });
    await click('New graphics');
    const { entrance } = useGlowUpStore.getState();
    expect(entrance?.isWhole).toBe(false);
    expect([...entrance!.pieces].sort()).toEqual(['bottomBorder', 'drawing', 'headingIcons', 'headingLines', 'scenery']);
  });

  it('is one step of Undo for each click', async () => {
    await openPanel({ look: DAY });
    await click('New graphics');
    const first = look();
    await click('New graphics');
    const second = look();
    await undo();
    expect(posterLook()).toEqual(first);
    await undo();
    expect(posterLook()).toEqual(DAY);
    await redo();
    await redo();
    expect(posterLook()).toEqual(second);
  });

  it('goes away with "Reset my changes"', async () => {
    await openPanel({ look: DAY });
    await click('New graphics');
    await click('New colors');
    await click('Reset my changes');
    expect(posterLook()).toEqual(DAY);
  });

  it('keeps its places in the lists when the topic is another one', async () => {
    await openPanel({ look: DAY });
    await click('New graphics');
    const { versions } = look();
    await click(/from your title/);
    await click('Ocean');
    expect(look()).toMatchObject({ topic: 'ocean', versions });
  });
});

describe('the pictures of a piece', () => {
  it('show every drawing, and a click puts one on the poster', async () => {
    await openPanel({ look: DAY });
    await click('Pieces');
    await click('Drawing');
    const pictures = within(screen.getByRole('group', { name: 'Drawing: pictures' })).getAllByRole('button');
    expect(pictures.map((picture) => picture.getAttribute('aria-label')).slice(0, 3)).toEqual(['Sitting cat', 'Sleeping cat', 'Cat in a box']);
    expect(pictures).toHaveLength(versionsOf(TOPICS.cats, 'drawing'));
    expect(isPressed('Sitting cat')).toBe(true);
    await click('Cat in a box');
    expect(place('drawing')).toBe(2);
    expect(isPressed('Cat in a box')).toBe(true);
    await click('Sitting cat');
    expect(posterLook(), 'the first one is saved as nothing').toEqual(DAY);
  });

  it('of a piece from another topic are that topic’s', async () => {
    await openPanel({ look: { ...DAY, swaps: { drawing: 'ocean' } } });
    await click('Pieces');
    await click('Drawing');
    const pictures = within(screen.getByRole('group', { name: 'Drawing: pictures' })).getAllByRole('button');
    expect(pictures.map((picture) => picture.getAttribute('aria-label')).slice(0, 3)).toEqual(['Octopus', 'Whale', 'Sea turtle']);
  });

  it('of a scenery keep the hills, and one button throws the dice for others', async () => {
    await openPanel({ look: { ...DAY, versions: { scenery: 47 * RECIPES } } });
    await click('Pieces');
    await click('Scenery');
    const [, second] = within(screen.getByRole('group', { name: 'Scenery: pictures' })).getAllByRole('button');
    await click(second!.getAttribute('aria-label')!);
    expect(place('scenery')).toBe(47 * RECIPES + 1);
    await click('Other hills');
    expect(place('scenery') % RECIPES).toBe(1);
    expect(Math.floor(place('scenery') / RECIPES)).not.toBe(47);
  });

  it('are left out for a line that this poster has no place for', async () => {
    const measured = { sheet: LANDSCAPE, blocks: posterBoxes(LANDSCAPE, { headingHasLine: false }) };
    await openPanel({ look: DAY, measured });
    // The sheet draws the look in the app; here it is drawn once for the store.
    act(() => useGlowUpStore.setState({ drawn: drawLook({ ...measured, look: DAY, topics: TOPICS, paper: '#ffffff', logoId: 'logo', clipId: 'clip' }) }));
    await click('Pieces');
    await click('Heading lines');
    expect(screen.queryByRole('group', { name: 'Heading lines: pictures' })).toBeNull();
    await click('Heading icons');
    expect(screen.queryByRole('group', { name: 'Heading icons: pictures' })).not.toBeNull();
  });
});

describe('New colors', () => {
  it.each(['day', 'night', 'closeup', 'quiet'] as const)('gives %s other colors with each click, and leaves the drawings alone', async (id) => {
    const start = { ...newLook(id, 'cats'), versions: { drawing: 1 } };
    await openPanel({ look: start });
    const hues = [bannerHue()];
    await clickAgain('New colors', 8, () => {
      // Two in a row, and the one before them: three banners that nobody takes for the same.
      for (const before of hues.slice(-2)) expect(hueDistance(bannerHue(), before)).toBeGreaterThanOrEqual(39);
      hues.push(bannerHue());
      expect({ ...look(), colorSet: 'topic', colors: null }).toEqual(start);
    });
  });

  it.each([
    ['cats', 1], ['ocean', 2], ['genes', 3], ['plants', 4], ['space', 5], ['weather', 6], ['dogs', 7], ['food', 8],
  ] as const)('%s: the second click does not lead back to the topic’s own color', async (topic, throwsBefore) => {
    await openPanel({ look: newLook('day', topic, false) });
    for (let i = 0; i < throwsBefore; i += 1) Math.random();
    const own = bannerHue();
    await click('New colors');
    await click('New colors');
    expect(hueDistance(bannerHue(), own)).toBeGreaterThanOrEqual(39);
  });

  it.each<[string, () => Promise<void>]>([
    ['"Reset my changes"', async () => {
      await clickAgain('New colors', 3, () => {});
      await click('Reset my changes');
    }],
    ['Undo', async () => {
      await clickAgain('New colors', 2, () => {});
      await undo();
      await undo();
    }],
    ['a click on the button of an earlier set', async () => {
      await click('New colors');
      const { colorSet } = look();
      await clickAgain('New colors', 4, () => {});
      await click(colorSet);
    }],
    ['a click on a palette', () => click('Nature / Biology')],
  ])('leads to a color that is new to the poster twice in a row, also after %s', async (_way, goBack) => {
    for (const topic of TOPIC_IDS) {
      await openPanel({ look: newLook('day', topic, false) });
      await goBack();
      const hues = [bannerHue()];
      await clickAgain('New colors', 2, () => hues.push(bannerHue()));
      expect(hueDistance(hues[2]!, hues[0]!), topic).toBeGreaterThanOrEqual(39);
      cleanup();
      forgetPoster();
    }
  });

  it('counts the sets that the panel still lists: the fourth color in a row is nearly never the first one again', async () => {
    const isBack = [];
    for (const topic of TOPIC_IDS) {
      await openPanel({ look: newLook('day', topic) });
      const hues: number[] = [];
      await clickAgain('New colors', 4, () => hues.push(bannerHue()));
      isBack.push(hueDistance(hues[3]!, hues[0]!) < 39);
      cleanup();
      forgetPoster();
    }
    // in 1,020 rounds it was 2 % of the fourth colors, and 47 % without those sets
    expect(isBack.filter(Boolean).length).toBeLessThanOrEqual(3);
  });

  it('names the set, marks its button and keeps the last ones to click', async () => {
    await openPanel({ look: DAY });
    const names: string[] = [];
    await clickAgain('New colors', 7, () => names.push(look().colorSet));
    expect(new Set(names).size).toBe(7);
    expect(names[0]).toMatch(/^[A-Z][a-z]+ and [a-z]+$/);
    expect(isPressed(names[6]!)).toBe(true);
    expect(names.map((name) => findButton(name) !== null)).toEqual([false, false, true, true, true, true, true]);
    const { colors: last } = look();
    await click(names[3]!);
    expect(look()).toMatchObject({ colorSet: names[3] });
    await click(names[6]!);
    expect(look().colors).toEqual(last);
  });

  it('brings no name back that still has a button', async () => {
    await openPanel({ look: DAY });
    const names: string[] = [];
    await clickAgain('New colors', 30, () => {
      expect(names.slice(-5)).not.toContain(look().colorSet);
      names.push(look().colorSet);
    });
  });

  it('leaves one button for a palette that the poster wore before', async () => {
    await openPanel({ look: DAY });
    await click('Nature / Biology');
    expect(screen.getAllByRole('button', { name: 'Nature / Biology' })).toHaveLength(1);
    await click('New colors');
    expect(screen.getAllByRole('button', { name: 'Nature / Biology' })).toHaveLength(1);
    expect(findButton('Nature / Biology colors')).toBeNull();
  });

  it('is one step of Undo for each click, and the lock is one too', async () => {
    await openPanel({ look: DAY });
    await click('New colors');
    const first = look();
    await click('Keep Main');
    expect(look().keptColors).toEqual(['main']);
    await undo();
    expect(posterLook()).toEqual(first);
    await undo();
    expect(posterLook()).toEqual(DAY);
  });

  it('keeps a color that was picked by hand, whichever look the poster wears', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await click('Gold');
    expect(isPressed('Keep Main')).toBe(true);
    const darks = new Set<string>();
    await clickAgain('New colors', 5, () => {
      expect(colors().main).toBe('#f2c14e');
      expect(look().colorSet).toMatch(/ with your color$/);
      darks.add(colors().dark);
    });
    expect(darks.size).toBe(5);
  });

  it('goes on around a locked color after one of the made sets was picked again', async () => {
    await openPanel({ look: DAY });
    const orange = colors().main.toLowerCase();
    await click('Keep Main');
    await click('New colors');
    const first = look().colorSet;
    await click('New colors');
    await click(first);
    expect(isPressed('Keep Main')).toBe(true);
    await click('New colors');
    expect(colors().main).toBe(orange);
  });

  it('lets go of that color with a set that has another one', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await click('Gold');
    await click('Nature / Biology');
    expect(look().keptColors).toEqual([]);
    await click('New colors');
    expect(colors().main).not.toBe('#f2c14e');
  });

  it('keeps both chart colors with "Keep Charts"', async () => {
    await openPanel({ look: DAY });
    const { chart, chart2 } = colors();
    await click('Keep Charts');
    await click('New colors');
    expect(colors()).toMatchObject({ chart, chart2 });
    expect(colors().main).not.toBe(TOPICS.cats.colors.main.toLowerCase());
  });

  it('does nothing and says why while all three are kept', async () => {
    await openPanel({ look: { ...DAY, keptColors: ['main', 'dark'] }, hasChart: true });
    expect(button('New colors').title).toBe('');
    await click('Keep Charts');
    const all = look();
    expect(button('New colors').title).toContain('Unlock one');
    await click('New colors');
    expect(posterLook()).toEqual(all);
    expect(screen.getByRole('status').textContent, 'for somebody without a mouse').toContain('Unlock one');
    await click('Keep Dark');
    await click('New colors');
    expect(colors().dark).not.toBe(detailsOf(DAY, TOPICS).colors.dark);
  });

  it.each([
    ['a chart', newLook('day', 'cats'), { hasChart: true }, true],
    ['only pictures', newLook('day', 'cats'), {}, false],
    ['a table, which shows chart colors as a hint alone', newLook('day', 'cats'), { hasTable: true }, false],
    ['a chart in Quiet, which leaves charts alone', newLook('quiet', 'cats'), { hasChart: true }, false],
  ])('with Main and Dark kept, on a poster with %s: does something only where it shows', async (_what, start, blocks, isOn) => {
    await openPanel({ look: { ...start, keptColors: ['main', 'dark'] }, ...blocks });
    expect(button('New colors').getAttribute('aria-disabled')).toBe(`${!isOn}`);
    await click('New colors');
    expect(look().colors !== null).toBe(isOn);
  });

  it.each([['day', '#1f3a5f'], ['day', '#8c1515'], ['night', '#1f3a5f']] as const)('leaves a dark banner by %s as it is (%s), while lines and hills beside it still change', async (id, own) => {
    await openPanel({ look: { ...newLook(id, 'cats'), bannerColors: { [id]: own } } });
    let before = colors().main;
    await clickAgain('New colors', 4, () => {
      expect(look().bannerColors[id]).toBe(own);
      expect(hueDistance(oklchOf(colors().main)[2], oklchOf(before)[2])).toBeGreaterThanOrEqual(39);
      before = colors().main;
    });
  });

  it('keeps a locked Main beside a banner that was painted in another light color', async () => {
    await openPanel({ look: { ...DAY, colorSet: 'own', colors: { ...TOPICS.cats.colors, main: '#f2c14e' }, keptColors: ['main'], bannerColors: { day: '#cfe8ff' } } });
    await clickAgain('New colors', 3, () => expect(colors().main).toBe('#f2c14e'));
  });

  it('shows by its locks what a painted piece keeps, and says so', async () => {
    await openPanel({ look: { ...DAY, id: 'night', bannerColors: { night: '#1f3a5f' }, pieceColors: { chartColors: '#175e54' } } });
    expect(['Keep Main', 'Keep Dark', 'Keep Charts'].map(isPressed)).toEqual([false, true, true]);
    await click('Keep Dark');
    expect(screen.getByRole('status').textContent).toContain('The banner has a color of its own');
    await click('Keep Charts');
    expect(screen.getByRole('status').textContent).toContain('The charts have a color of their own');
    expect(look().keptColors).toEqual([]);
  });

  it('names the piece as the Pieces tab does: in Close-up, the banner is a title line', async () => {
    await openPanel({ look: { ...newLook('closeup', 'cats'), bannerColors: { closeup: '#1f3a5f' } } });
    await click('Keep Dark');
    expect(screen.getByRole('status').textContent).toContain('The title line has a color of its own');
  });

  it('lets a painted piece keep its color only while it is switched on', async () => {
    const painted = { bannerColors: { day: '#1f3a5f' }, pieceColors: { chartColors: '#175e54' } };
    await openPanel({ look: { ...DAY, ...painted, off: ['banner', 'chartColors'] }, hasChart: true });
    expect(['Keep Main', 'Keep Dark', 'Keep Charts'].map(isPressed)).toEqual([false, false, false]);
    const { dark } = colors();
    await click('New colors');
    expect(colors().dark).not.toBe(dark);
    expect(look()).toMatchObject(painted);
  });

  it('brings the colors of painted pieces back with the set that was made around them', async () => {
    const painted = { bannerColors: { night: '#8c1515' }, pieceColors: { headingLines: '#ff8800' } };
    await openPanel({ look: { ...newLook('night', 'cats'), ...painted } });
    await click('New colors');
    const first = look();
    await click('New colors');
    await click('Nature / Biology');
    expect(look()).toMatchObject({ bannerColors: {}, pieceColors: {} });
    await click(first.colorSet);
    const inSmallLetters = (each: PosterLook): PosterLook => JSON.parse(JSON.stringify(each).toLowerCase());
    expect(inSmallLetters(look())).toEqual(inSmallLetters(first));
  });

  it.each(['Undo', 'Reset my changes'])('keeps a button for the set made last after %s', async (way) => {
    await openPanel({ look: DAY });
    const names: string[] = [];
    await clickAgain('New colors', 2, () => names.push(look().colorSet));
    if (way === 'Undo') await undo();
    else await click(way);
    await click('New graphics');
    expect(names.map((name) => findButton(name) !== null)).toEqual([true, true]);
  });

  it('leaves a piece with a color of its own as it is, and goes with it', async () => {
    const own = { ...DAY, pieceColors: { bottomBorder: '#ff8800', chartColors: '#112233' }, bannerColors: { day: '#00aa88' } };
    await openPanel({ look: own });
    await clickAgain('New colors', 3, () => {
      expect(look()).toMatchObject({ pieceColors: own.pieceColors, bannerColors: own.bannerColors });
      expect(look().colors?.main, 'the heading lines match the banner').toBe('#00aa88');
      expect(look().colors?.chart, 'the second chart color matches the first').toBe('#112233');
    });
  });

  it('shows a made set on a poster that is opened again', async () => {
    await openPanel({ look: DAY });
    await click('New colors');
    const worn = look();
    cleanup();
    act(forgetPoster);
    await openPanel({ look: worn });
    expect(isPressed(worn.colorSet)).toBe(true);
    expect(screen.getByText(worn.colorSet)).not.toBeNull();
    await click('Nature / Biology');
    await click(worn.colorSet);
    expect(look()).toMatchObject({ colorSet: worn.colorSet, colors: worn.colors });
  });

  it.each([
    ['a saved look', () => click('My look 1')],
    ['a color mixed by hand', async () => { await click('Main'); await click('Gold'); }],
    ['"Reset my changes"', () => click('Reset my changes')],
  ])('keeps the button of the set that a poster was opened with, after %s', async (_what, change) => {
    await openPanel({ look: DAY });
    await click('Save as mine');
    await click('New colors');
    const worn = look();
    cleanup();
    act(forgetPoster);
    await openPanel({ look: worn });
    await change();
    expect(look().colorSet).not.toBe(worn.colorSet);
    expect(findButton(worn.colorSet)).not.toBeNull();
  });

  it('keeps the name of a made set in a saved look, so that its button is there once', async () => {
    await openPanel({ look: DAY });
    await click('New colors');
    const made = look();
    await click('Save as mine');
    await click('Reset my changes');
    await click('My look 1');
    expect(look()).toMatchObject({ colorSet: made.colorSet, colors: made.colors });
    expect(isPressed(made.colorSet)).toBe(true);
    expect(findButton('Your own mix')).toBeNull();
  });

  it('brings a person’s own mix back with a click, too', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await click('Gold');
    const mix = detailsOf(look(), TOPICS).pieces;
    await click('Cats colors');
    expect(isPressed('Your own mix')).toBe(false);
    await click('Your own mix');
    expect(look().colorSet).toBe('own');
    expect(JSON.stringify(detailsOf(look(), TOPICS).pieces).toLowerCase()).toBe(JSON.stringify(mix).toLowerCase());
  });
});
