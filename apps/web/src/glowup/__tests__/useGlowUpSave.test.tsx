/**
 * Save PDF on a poster with a look: when it prints right away, and when it
 * asks first. Only the servers and the print window are played; the plan, the
 * unlock and the billing calls are the app's own.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { configure, fireEvent, waitFor } from '@testing-library/react';

// lib/apiClient.ts reads the API's address once, when it is loaded.
vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
const feature = vi.hoisted(() => ({ isOn: true }));
vi.mock('@/config/features', async (original) => ({
  ...(await original<typeof import('@/config/features')>()),
  get GLOW_UP_ENABLED() {
    return feature.isOn;
  },
}));
vi.mock('@/lib/supabase', () => import('../save/__tests__/fakeSupabase'));
vi.mock('../parts', () => import('../save/__tests__/fakeParts'));

import { supabase } from '@/lib/supabase';
import { usePosterStore } from '@/stores/posterStore';
import { loadParts } from '../loadParts';
import { startServers } from '../save/__tests__/fakeServers';
import type { Account, FakeServers } from '../save/__tests__/fakeServers';
import { answersArrive, button, openEditor, openSaveWindow, savePdf, saveWindow, side, windowCloses } from '../save/__tests__/smallEditor';

// Slow on a busy computer.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 5_000 });

beforeAll(async () => void (await Promise.all([loadParts(), import('../save/SaveWindow')])));
afterEach(() => {
  feature.isOn = true;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A dressed poster of somebody who has this, with every answer from the servers already in. */
async function openDressed(has: Partial<Account>, options: Parameters<typeof openEditor>[0] = {}) {
  const servers = startServers(has);
  const printed = openEditor(options);
  await answersArrive(servers);
  return { servers, printed };
}

const errorsLogged = () => vi.spyOn(console, 'error').mockImplementation(() => {});

describe('Save PDF on a plain poster', () => {
  it('prints in the same click, as before, and asks the servers nothing', async () => {
    const { servers, printed } = await openDressed({}, { look: null });
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[]]);
    await answersArrive(servers);
    expect(saveWindow()).toBeNull();
    expect(servers.sent).toEqual([]);
  });

  it('is the same for a poster that was saved with a look, while Glow up is switched off', async () => {
    feature.isOn = false;
    const { servers, printed } = await openDressed({});
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[]]);
    expect(servers.sent).toEqual([]);
  });
});

describe('Save PDF on a dressed poster that is paid for', () => {
  it('prints with the look in the same click while a term runs, and marks the paid export', async () => {
    const { servers, printed } = await openDressed({ hasTerm: true });
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
    await answersArrive(servers);
    expect(servers.countOf('mark-export')).toBe(1);
    expect(saveWindow()).toBeNull();
  });

  it('only logs it when the paid export could not be marked', async () => {
    const { servers, printed } = await openDressed({ hasTerm: true });
    const errors = errorsLogged();
    servers.breakDown('mark-export');
    fireEvent.click(savePdf());
    await waitFor(() => expect(errors).toHaveBeenCalled());
    expect(printed).toHaveBeenCalledTimes(1);
    expect(saveWindow()).toBeNull();
  });

  it('marks no export when the browser blocks the print window', async () => {
    const { servers, printed } = await openDressed({ hasTerm: true }, { print: () => undefined });
    fireEvent.click(savePdf());
    await answersArrive(servers);
    expect(printed).toHaveBeenCalledTimes(1);
    expect(servers.countOf('mark-export')).toBe(0);
  });

  it('prints an unlocked poster with the look, and takes and marks nothing', async () => {
    const { servers, printed } = await openDressed({ isUnlocked: true, credits: 2 });
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
    await answersArrive(servers);
    expect(servers.account.credits).toBe(2);
    expect(servers.countOf('mark-export')).toBe(0);
  });

  it.each([
    ['cannot be read', (servers: FakeServers) => servers.breakDown('users'), 0],
    ['broke off while it was read', () => void vi.mocked(supabase.auth.getUser).mockRejectedValue(new Error('The lock was taken')), 0],
    ['is still on its way', (servers: FakeServers) => void servers.hold('users'), 1],
  ])('prints an unlocked poster in the click while the plan %s', async (_what, holdBack, heldBack) => {
    errorsLogged();
    const servers = startServers({ isUnlocked: true });
    holdBack(servers);
    const printed = openEditor();
    await waitFor(() => expect(servers.countOf('glow_up_unlocks')).toBe(1));
    await answersArrive(servers, heldBack);
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
    expect(saveWindow()).toBeNull();
  });

  it('an unlocked poster leaves a running term unused, because a used term has no refund', async () => {
    const { servers, printed } = await openDressed({ hasTerm: true, isUnlocked: true });
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
    await answersArrive(servers);
    expect(servers.countOf('mark-export')).toBe(0);
  });

  it('asks nobody about the unlock while a term runs, even when that read failed', async () => {
    const errors = errorsLogged();
    const servers = startServers({ hasTerm: true });
    servers.breakDown('glow_up_unlocks');
    const printed = openEditor();
    await answersArrive(servers);
    fireEvent.click(savePdf());
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
    expect(errors).toHaveBeenCalled();
  });
});

describe('Save PDF on a dressed poster that is not paid for', () => {
  it('has both answers before the click, and asks for each of them once', async () => {
    const { servers } = await openDressed({ credits: 2 });
    expect(servers.sent.map(({ request }) => request).sort()).toEqual(['glow_up_unlocks', 'users']);
  });

  it('opens the save window and prints nothing', async () => {
    const { printed } = await openDressed({});
    await openSaveWindow('Get the term');
    expect(printed).not.toHaveBeenCalled();
  });

  it('says that it is checking until one answer pays, and the plain side works meanwhile', async () => {
    const servers = startServers({ isUnlocked: true });
    const [tellPlan, tellUnlock] = [servers.hold('users'), servers.hold('glow_up_unlocks')];
    const printed = openEditor();
    await openSaveWindow('Checking what you have…');
    expect(servers.countOf('glow_up_unlocks'), 'the answer on its way is enough').toBe(1);
    expect(button('Save the plain PDF').disabled).toBe(false);
    tellPlan();
    await waitFor(() => expect(servers.waiting()).toBeGreaterThan(0));
    expect(side('With Glow up').textContent).toContain('Checking what you have…');
    tellUnlock();
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
    expect(printed).not.toHaveBeenCalled();
  });

  it('offers another try and Send Feedback when the unlock could not be read', async () => {
    const errors = errorsLogged();
    const servers = startServers({ credits: 1 });
    servers.breakDown('glow_up_unlocks');
    openEditor();
    await openSaveWindow('Something went wrong.');
    expect(button('Send Feedback')).toBeTruthy();
    expect(button('Save the plain PDF').disabled).toBe(false);
    expect(errors).toHaveBeenCalled();
    servers.mend('glow_up_unlocks');
    fireEvent.click(button('Try again'));
    await waitFor(() => expect(button('Use 1 credit and save')).toBeTruthy());
  });

  it('asks nobody for money when the plan could not be read, and finds the term with another try', async () => {
    const servers = startServers({ hasTerm: true });
    servers.breakDown('users');
    openEditor();
    await openSaveWindow('Something went wrong.');
    expect(side('With Glow up').textContent).not.toContain('CA$');
    servers.mend('users');
    fireEvent.click(button('Try again'));
    expect(side('With Glow up').textContent).toContain('Checking what you have…');
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
  });

  it('offers another try when the plan broke off while it was read', async () => {
    errorsLogged();
    startServers({ hasTerm: true });
    const askWho = vi.mocked(supabase.auth.getUser);
    const answer = askWho.getMockImplementation()!;
    askWho.mockRejectedValue(new Error('The lock was taken'));
    openEditor();
    await openSaveWindow('Something went wrong.');
    askWho.mockImplementation(answer);
    fireEvent.click(button('Try again'));
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
  });

  it('reads again by itself when the first read got lost', async () => {
    errorsLogged();
    const servers = startServers({ credits: 1 });
    servers.breakDown('glow_up_unlocks');
    openEditor();
    await answersArrive(servers);
    servers.mend('glow_up_unlocks');
    await openSaveWindow('Use 1 credit and save');
  });

  it('still offers the credits it knows of when a later read got lost', async () => {
    const listeners = vi.spyOn(supabase.auth, 'onAuthStateChange');
    const { servers } = await openDressed({ credits: 2 });
    servers.breakDown('users');
    // As when the person comes back to this tab: the app reads the plan again.
    listeners.mock.calls.forEach(([tell]) => void tell('SIGNED_IN', null));
    await answersArrive(servers);
    expect(servers.countOf('users')).toBe(2);
    await openSaveWindow('Use 1 credit and save');
  });

  it('has one button for somebody who paid in the meantime, and closes with the print', async () => {
    const { servers, printed } = await openDressed({});
    servers.account.hasTerm = true;
    await openSaveWindow('Save with Glow up');
    fireEvent.click(button('Save with Glow up'));
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
    await windowCloses();
    expect(servers.countOf('mark-export')).toBe(1);
  });

  it('stays open when the browser blocks the print window', async () => {
    const { servers, printed } = await openDressed({}, { print: () => undefined });
    servers.account.hasTerm = true;
    await openSaveWindow('Save with Glow up');
    fireEvent.click(button('Save with Glow up'));
    fireEvent.click(button('Save the plain PDF'));
    await answersArrive(servers);
    expect(printed).toHaveBeenCalledTimes(2);
    expect(saveWindow()!.dataset.state).toBe('open');
  });
});

describe('the plain side', () => {
  it('prints the plain poster in the click, closes, and leaves the look on the poster', async () => {
    const { printed } = await openDressed({});
    const { doc } = usePosterStore.getState();
    await openSaveWindow('Get the term');
    expect(side('Plain').textContent).toContain('PlainSave the plain PDFFreeYour Glow up stays on the poster in the editor either way.');
    fireEvent.click(button('Save the plain PDF'));
    expect(printed.mock.calls).toEqual([[]]);
    await windowCloses();
    expect(usePosterStore.getState().doc).toBe(doc);
  });

  it('prints once for a double click', async () => {
    const { printed } = await openDressed({});
    await openSaveWindow('Get the term');
    const plain = button('Save the plain PDF');
    fireEvent.click(plain);
    fireEvent.click(plain);
    await windowCloses();
    expect(printed).toHaveBeenCalledTimes(1);
  });
});
