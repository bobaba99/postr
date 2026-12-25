/**
 * What somebody has can change while their poster is open: they use a credit in another tab or on another computer, or
 * the answer about a credit gets lost. The save window offers what is true now, and sells nothing that is there already.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { configure, fireEvent, waitFor, within } from '@testing-library/react';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('./fakeSupabase'));
vi.mock('../../parts', () => import('./fakeParts'));

import { loadParts } from '../../loadParts';
import { signIn, startServers } from './fakeServers';
import type { Account, FakeServers } from './fakeServers';
import { answersArrive, button, openEditor, openSaveWindow, savePdf, saveWindow, side, windowCloses } from './smallEditor';

// Slow on a busy computer.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 5_000 });

beforeAll(async () => void (await Promise.all([loadParts(), import('../SaveWindow')])));
afterEach(() => {
  window.location.hash = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A dressed poster of somebody who is signed in and has this, with every answer from the servers already in. */
async function openDressed(has: Partial<Account>) {
  const servers = startServers(has);
  await signIn();
  const printed = openEditor();
  await answersArrive(servers);
  return { servers, printed };
}

/** The person looks at another browser tab and comes back: the auth client notices, and the app reads the plan again. */
async function comeBackToTab(servers: FakeServers, heldBack = 0) {
  const reads = servers.countOf('users');
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  await waitFor(() => expect(servers.countOf('users')).toBeGreaterThan(reads));
  await answersArrive(servers, heldBack);
}

/** Everything the left side of the window says from now on. */
function listenToOffers(): string[] {
  const said: string[] = [];
  const observer = new MutationObserver(() => {
    if (saveWindow()) said.push(side('With Glow up').textContent ?? '');
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  return said;
}

const PRICE = expect.stringContaining('CA$');

const buyThePack = () => {
  fireEvent.click(within(saveWindow()!).getByRole('checkbox'));
  fireEvent.click(button('Get the pack'));
};

describe('the last credit has unlocked this poster', () => {
  it('and its answer got lost: the window finds the unlock when the person comes back to the tab', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { servers, printed } = await openDressed({ credits: 1 });
    await openSaveWindow('Use 1 credit and save');
    servers.breakDown('glow-up/unlock');
    fireEvent.click(button('Use 1 credit and save'));
    await within(saveWindow()!).findByRole('alert');
    // The server took the credit, and only its answer was lost.
    Object.assign(servers.account, { credits: 0, isUnlocked: true });
    const said = listenToOffers();
    await comeBackToTab(servers);
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
    expect(said, 'nothing is for sale in between').not.toContainEqual(PRICE);
    fireEvent.click(button('Save with Glow up'));
    expect(printed.mock.lastCall).toEqual([{ isPaid: true }]);
  });

  it('and its answer takes long: the window says that the poster is being prepared until it is there', async () => {
    const { servers, printed } = await openDressed({ credits: 1 });
    const answer = servers.hold('glow-up/unlock');
    await openSaveWindow('Use 1 credit and save');
    fireEvent.click(button('Use 1 credit and save'));
    const said = listenToOffers();
    await comeBackToTab(servers, 1);
    expect(servers.account).toMatchObject({ credits: 0, isUnlocked: true });
    expect(side('With Glow up').textContent).toContain('Preparing your poster…');
    expect(button('Use 1 credit and save').disabled).toBe(true);
    answer();
    await expect(printed.mock.calls[0]![0]!.until).resolves.toBe(true);
    await windowCloses();
    expect(said).not.toContainEqual(PRICE);
  });

  it('in another tab: the window saves with it, once the person comes back', async () => {
    const { servers } = await openDressed({ credits: 1 });
    await openSaveWindow('Use 1 credit and save');
    Object.assign(servers.account, { credits: 0, isUnlocked: true });
    const tellUnlock = servers.hold('glow_up_unlocks');
    const said = listenToOffers();
    await comeBackToTab(servers, 1);
    expect(side('With Glow up').textContent).toContain('Checking what you have…');
    tellUnlock();
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
    expect(said).not.toContainEqual(PRICE);
  });
});

describe('one of several credits has unlocked this poster in another tab', () => {
  it('the window offers to use no other one', async () => {
    const { servers } = await openDressed({ credits: 3 });
    await openSaveWindow('Use 1 credit and save');
    Object.assign(servers.account, { credits: 2, isUnlocked: true });
    await comeBackToTab(servers);
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
  });

  it('and with the window closed: the next save prints in the click', async () => {
    const { servers, printed } = await openDressed({ credits: 3 });
    Object.assign(servers.account, { credits: 2, isUnlocked: true });
    await comeBackToTab(servers);
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
  });
});

describe('an unlocked poster', () => {
  it('stays unlocked when a credit is used for something else: the next save prints in the click', async () => {
    const { servers, printed } = await openDressed({ isUnlocked: true, credits: 2 });
    servers.account.credits = 1;
    servers.hold('glow_up_unlocks');
    await comeBackToTab(servers);
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
  });
});

describe('this poster was unlocked on another computer', () => {
  it('the window that opens checks first, and shows no price before the answer', async () => {
    const { servers } = await openDressed({});
    servers.account.isUnlocked = true;
    const tellUnlock = servers.hold('glow_up_unlocks');
    const said = listenToOffers();
    await openSaveWindow('Checking what you have…');
    await answersArrive(servers, 1);
    expect(button('Save the plain PDF').disabled).toBe(false);
    tellUnlock();
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
    expect(said).not.toContainEqual(PRICE);
  });

  it('while the window was open: a click on a price finds the unlock, and no checkout opens', async () => {
    const { servers } = await openDressed({});
    await openSaveWindow('Get the pack');
    await answersArrive(servers);
    servers.account.isUnlocked = true;
    buyThePack();
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
    await answersArrive(servers);
    expect(servers.countOf('create-checkout')).toBe(0);
    expect(window.location.hash).toBe('');
  });

  it('an answer from before is no news: a window that was closed during the checkout and opens again checks first', async () => {
    const { servers } = await openDressed({});
    await openSaveWindow('Get the pack');
    await answersArrive(servers);
    const tellOld = servers.hold('glow_up_unlocks');
    buyThePack();
    await waitFor(() => expect(servers.waiting()).toBe(1));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    servers.account.isUnlocked = true;
    const tellNew = servers.hold('glow_up_unlocks');
    const said = listenToOffers();
    await openSaveWindow('Checking what you have…');
    await answersArrive(servers, 2);
    tellOld();
    await answersArrive(servers, 1);
    expect(side('With Glow up').textContent).toContain('Checking what you have…');
    tellNew();
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
    expect(said).not.toContainEqual(PRICE);
  });

  it('is no reason to sell when it cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { servers } = await openDressed({});
    await openSaveWindow('Get the pack');
    await answersArrive(servers);
    servers.breakDown('glow_up_unlocks');
    buyThePack();
    await waitFor(() => expect(button('Try again')).toBeTruthy());
    expect(servers.countOf('create-checkout')).toBe(0);
  });
});

describe('credits were used on another computer', () => {
  it('the window counts the ones that are left, and never offers the old number', async () => {
    const { servers } = await openDressed({ credits: 3 });
    servers.account.credits = 2;
    const said = listenToOffers();
    await openSaveWindow('You have 2 credits. This poster’s PDF uses 1 and stays unlocked for good.');
    expect(said).not.toContainEqual(expect.stringContaining('3 credits. This poster'));
  });

  it('all of them: the window offers the term and the pack', async () => {
    const { servers } = await openDressed({ credits: 1 });
    servers.account.credits = 0;
    const said = listenToOffers();
    await openSaveWindow('Get the pack');
    expect(said).not.toContainEqual(expect.stringContaining('Use 1 credit'));
  });
});

describe('something bought in another tab', () => {
  it('keeps the person on the poster when the checkout’s address arrives after it', async () => {
    const { servers } = await openDressed({});
    await openSaveWindow('Get the pack');
    const answer = servers.hold('create-checkout');
    buyThePack();
    await waitFor(() => expect(servers.countOf('create-checkout')).toBe(1));
    servers.account.credits = 3;
    await comeBackToTab(servers, 1);
    await waitFor(() => expect(button('Use 1 credit and save')).toBeTruthy());
    answer();
    await answersArrive(servers);
    expect(window.location.hash).toBe('');
  });

  it.each([
    ['3 credits', { credits: 3 }, 'Use 1 credit and save'],
    ['a term', { hasTerm: true }, 'Save with Glow up'],
  ])('(%s) takes the place of the line that no credits are left', async (_what, bought, title) => {
    const { servers } = await openDressed({ credits: 1 });
    await openSaveWindow('Use 1 credit and save');
    servers.account.credits = 0;
    fireEvent.click(button('Use 1 credit and save'));
    await within(saveWindow()!).findByText('You have no credits left.');
    Object.assign(servers.account, bought);
    await comeBackToTab(servers);
    await waitFor(() => expect(button(title)).toBeTruthy());
    expect(side('With Glow up').textContent).not.toContain('You have no credits left.');
  });

  it('and given back there: a term that is refunded pays for nothing, and the window stops saying that it runs', async () => {
    const { servers } = await openDressed({});
    await openSaveWindow('Get the term');
    servers.account.hasTerm = true;
    buyThePack();
    await within(saveWindow()!).findByText('You already have an active term.');
    servers.account.hasTerm = false;
    await comeBackToTab(servers);
    await waitFor(() => expect(button('Get the term')).toBeTruthy());
    expect(side('With Glow up').textContent).not.toContain('You already have an active term.');
  });
});

describe('a term that began on another computer', () => {
  it('pays for the save in place of a credit, and only for as long as it runs', async () => {
    const { servers, printed } = await openDressed({ credits: 3 });
    await openSaveWindow('Use 1 credit and save');
    servers.account.hasTerm = true;
    fireEvent.click(button('Use 1 credit and save'));
    await expect(printed.mock.calls[0]![0]!.until).resolves.toBe(true);
    await windowCloses();
    await answersArrive(servers);
    fireEvent.click(savePdf());
    expect(printed.mock.calls[1], 'the next save prints in the click').toEqual([{ isPaid: true }]);
    servers.account.hasTerm = false;
    await comeBackToTab(servers);
    await openSaveWindow('You have 3 credits. This poster’s PDF uses 1 and stays unlocked for good.');
    expect(printed).toHaveBeenCalledTimes(2);
  });
});

describe('nothing has changed', () => {
  it('for somebody who read the refund terms in another tab: the box is still ticked, and nothing is asked in front of them', async () => {
    const { servers } = await openDressed({});
    await openSaveWindow('Get the pack');
    fireEvent.click(within(saveWindow()!).getByRole('checkbox'));
    const said = listenToOffers();
    await comeBackToTab(servers);
    expect(within(saveWindow()!).getByRole<HTMLInputElement>('checkbox').checked).toBe(true);
    expect(button('Get the pack').disabled).toBe(false);
    expect(said).not.toContainEqual(expect.stringContaining('Checking what you have…'));
  });
});
