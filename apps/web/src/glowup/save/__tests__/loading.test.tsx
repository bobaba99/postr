/**
 * Saving with Glow up before its files are here. The drawings and the save
 * window are not part of the editor's first download, so a click can come
 * before them, and a lost connection can keep them away.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configure, fireEvent, waitFor, within } from '@testing-library/react';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('./fakeSupabase'));

import type { Account } from './fakeServers';

// Slow on a busy computer.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 20_000 });

type Load = () => Promise<object>;
const arrives: Load = async () => ({});
const getsLost: Load = () => Promise.reject(new Error('made-up lost connection'));

/** What happens when the app asks for the drawings from now on. Once per step of a test: of two in a row, either can win. */
const drawingsLoad = (load: Load) => vi.doMock('../../parts', load);

let errors: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  // Each test starts as a page does that was just opened: nothing is loaded.
  vi.resetModules();
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.doUnmock('../SaveWindow');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function openDressed(has: Partial<Account>, load: Load) {
  drawingsLoad(load);
  const editor = await import('./smallEditor');
  const { startServers } = await import('./fakeServers');
  const servers = startServers(has);
  const printed = editor.openEditor();
  await editor.answersArrive(servers);
  return { ...editor, servers, printed };
}

describe('while the drawings are on their way', () => {
  it.each([
    ['a term', { hasTerm: true }, 'Save with Glow up'],
    ['an unlocked poster', { isUnlocked: true }, 'Save with Glow up'],
    ['credits', { credits: 3 }, 'Use 1 credit and save'],
  ])('somebody with %s sees that Glow up loads, and can save the plain poster', async (_paidWith, has, title) => {
    let arrive = () => {};
    const isSlow: Load = () => new Promise((resolve) => (arrive = () => resolve({})));
    const { printed, openSaveWindow, button } = await openDressed(has, isSlow);
    await openSaveWindow('Loading Glow up…');
    expect(button('Loading Glow up…').disabled).toBe(true);
    expect(button('Save the plain PDF').disabled).toBe(false);
    expect(printed, 'the look cannot be printed yet').not.toHaveBeenCalled();
    arrive();
    await waitFor(() => expect(button(title).disabled).toBe(false));
  });

  it('nothing is loaded for somebody who has yet to pay', async () => {
    const load = vi.fn(arrives);
    const { openSaveWindow } = await openDressed({}, load);
    await openSaveWindow('Get the term');
    expect(load).not.toHaveBeenCalled();
  });
});

describe('when the drawings did not load', () => {
  it.each([
    ['a term', { hasTerm: true }],
    ['an unlocked poster', { isUnlocked: true }],
  ])('offers somebody with %s another try, which loads them and asks nothing that is known', async (_paidWith, has) => {
    const { openSaveWindow, button, printed, servers } = await openDressed(has, getsLost);
    await openSaveWindow('Something went wrong.');
    expect(errors).toHaveBeenCalled();
    drawingsLoad(arrives);
    fireEvent.click(button('Try again'));
    await waitFor(() => expect(button('Save with Glow up').disabled).toBe(false));
    fireEvent.click(button('Save with Glow up'));
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
    expect(servers.countOf('glow_up_unlocks')).toBe(1);
  });
});

describe('when the save window did not load', () => {
  it('says so in the browser’s own message, and the next click tries again', async () => {
    vi.doMock('../SaveWindow', getsLost);
    const message = vi.fn();
    vi.stubGlobal('alert', message);
    const { savePdf, saveWindow, openSaveWindow, printed } = await openDressed({}, arrives);
    expect(message, 'nobody asked for the window yet').not.toHaveBeenCalled();
    fireEvent.click(savePdf());
    fireEvent.click(savePdf());
    await waitFor(() => expect(message).toHaveBeenCalledWith('Something went wrong. Check your connection and try again.'));
    expect(message, 'one message for two clicks').toHaveBeenCalledTimes(1);
    expect(errors).toHaveBeenCalled();
    expect(saveWindow()).toBeNull();
    expect(printed).not.toHaveBeenCalled();
    vi.doUnmock('../SaveWindow');
    expect(within(await openSaveWindow('Get the term')).getByRole('heading', { name: 'Save this poster' })).toBeTruthy();
  });
});
