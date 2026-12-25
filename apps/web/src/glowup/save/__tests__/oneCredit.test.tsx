/** Saving with one credit: the print window that waits for it, the one credit it takes, and what happens when the server is slow, fails or has none. */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, configure, fireEvent, waitFor, within } from '@testing-library/react';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('./fakeSupabase'));
vi.mock('../../parts', () => import('./fakeParts'));

import { useFeedbackStore } from '@/stores/feedbackStore';
import { loadParts } from '../../loadParts';
import { startServers } from './fakeServers';
import type { Account } from './fakeServers';
import { answersArrive, button, openEditor, openSaveWindow, savePdf, saveWindow, side, windowCloses } from './smallEditor';

// Slow on a busy computer.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 5_000 });

beforeAll(async () => void (await Promise.all([loadParts(), import('../SaveWindow')])));
afterEach(() => {
  vi.useRealTimers();
  useFeedbackStore.getState().close();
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

describe('one credit', () => {
  it.each([
    [3, 'You have 3 credits. This poster’s PDF uses 1 and stays unlocked for good.', '2 credits left after this'],
    [2, 'You have 2 credits. This poster’s PDF uses 1 and stays unlocked for good.', '1 credit left after this'],
    [1, 'You have 1 credit. This poster’s PDF uses 1 and stays unlocked for good.', 'No credits left after this'],
  ])('says what somebody with %i has, and what stays', async (credits, balance, afterwards) => {
    await openDressed({ credits });
    await openSaveWindow(balance);
    expect(button('Use 1 credit and save').textContent).toBe(`Use 1 credit and save${afterwards}`);
  });

  it('opens the print window in the click, which waits until the credit is taken', async () => {
    const { servers, printed } = await openDressed({ credits: 3 });
    const answer = servers.hold('glow-up/unlock');
    await openSaveWindow('Use 1 credit and save');
    fireEvent.click(button('Use 1 credit and save'));
    expect(printed.mock.calls).toEqual([[{ isPaid: true, until: expect.any(Promise) }]]);
    const answered = vi.fn();
    void printed.mock.calls[0]![0]!.until!.then(answered);
    await waitFor(() => expect(servers.countOf('glow-up/unlock')).toBe(1));
    expect(servers.sent.at(-1)!.body).toEqual({ poster_id: '33333333-cccc-4ccc-8ccc-333333333333' });
    expect(answered).not.toHaveBeenCalled();
    answer();
    await waitFor(() => expect(answered).toHaveBeenCalledWith(true));
    await windowCloses();
    expect(servers.account.credits).toBe(2);
  });

  it('unlocks the poster for good: the next save prints in the click, asks nobody and takes nothing', async () => {
    const { servers, printed } = await openDressed({ credits: 3 });
    await openSaveWindow('Use 1 credit and save');
    const questions = servers.countOf('glow_up_unlocks');
    fireEvent.click(button('Use 1 credit and save'));
    await windowCloses();
    fireEvent.click(savePdf());
    expect(printed.mock.calls[1]).toEqual([{ isPaid: true }]);
    await answersArrive(servers);
    expect(servers.countOf('glow_up_unlocks')).toBe(questions);
    expect(servers.account.credits).toBe(2);
    expect(saveWindow()).toBeNull();
  });

  it('is not taken by the second click of a double click on Save PDF', async () => {
    const { servers, printed } = await openDressed({ credits: 3 });
    await openSaveWindow('Use 1 credit and save');
    fireEvent.click(button('Use 1 credit and save'), { detail: 2 });
    expect(printed).not.toHaveBeenCalled();
    expect(servers.countOf('glow-up/unlock')).toBe(0);
  });

  it('is taken once for two fast clicks', async () => {
    const { servers, printed } = await openDressed({ credits: 3 });
    await openSaveWindow('Use 1 credit and save');
    const use = button('Use 1 credit and save');
    // Both clicks reach the button before the page is drawn again, as two fast ones can.
    act(() => {
      use.click();
      use.click();
    });
    expect(use.disabled).toBe(true);
    await windowCloses();
    expect(printed).toHaveBeenCalledTimes(1);
    expect(servers.countOf('glow-up/unlock')).toBe(1);
  });

  it('stays when the browser blocks the print window', async () => {
    const { servers } = await openDressed({ credits: 3 }, { print: () => undefined });
    await openSaveWindow('Use 1 credit and save');
    fireEvent.click(button('Use 1 credit and save'));
    await answersArrive(servers);
    expect(servers.countOf('glow-up/unlock')).toBe(0);
    expect(button('Use 1 credit and save').disabled).toBe(false);
  });

  it('that another tab has used is missed: the print window closes, and the window offers the term and the pack', async () => {
    const { servers, printed } = await openDressed({ credits: 1 });
    await openSaveWindow('Use 1 credit and save');
    servers.account.credits = 0;
    fireEvent.click(button('Use 1 credit and save'));
    await expect(printed.mock.calls[0]![0]!.until).resolves.toBe(false);
    await waitFor(() => expect(side('With Glow up').textContent).toContain('You have no credits left.'));
    expect(button('Get the pack')).toBeTruthy();
  });

  it('is never taken twice: after a lost answer, the second try finds the unlock', async () => {
    const errors = errorsLogged();
    const { servers, printed } = await openDressed({ credits: 3 });
    await openSaveWindow('Use 1 credit and save');
    servers.breakDown('glow-up/unlock');
    fireEvent.click(button('Use 1 credit and save'));
    await expect(printed.mock.calls[0]![0]!.until).resolves.toBe(false);
    const said = await within(saveWindow()!).findByRole('alert');
    expect(said.textContent).toBe('Something went wrong, but you can try again: Glow up never takes more than 1 credit for this poster.');
    expect(errors).toHaveBeenCalled();
    // The first try was stored, and only its answer was lost.
    Object.assign(servers.account, { credits: 2, isUnlocked: true });
    servers.mend('glow-up/unlock');
    fireEvent.click(button('Use 1 credit and save'));
    await expect(printed.mock.calls[1]![0]!.until).resolves.toBe(true);
    await windowCloses();
    expect(servers.account.credits).toBe(2);
  });

  it('leads to the feedback form when it failed', async () => {
    errorsLogged();
    const { servers } = await openDressed({ credits: 3 });
    servers.breakDown('glow-up/unlock');
    await openSaveWindow('Use 1 credit and save');
    fireEvent.click(button('Use 1 credit and save'));
    await waitFor(() => expect(button('Send Feedback')).toBeTruthy());
    fireEvent.click(button('Send Feedback'));
    await windowCloses();
    expect(useFeedbackStore.getState()).toMatchObject({ isOpen: true, initialKind: 'bug', context: { title: 'Saving with a credit did not work' } });
  });

  it('says nothing of an earlier failure in a window that opens again, also before the last one has faded out', async () => {
    errorsLogged();
    const { servers } = await openDressed({ credits: 3 });
    servers.breakDown('glow-up/unlock');
    await openSaveWindow('Use 1 credit and save');
    fireEvent.click(button('Use 1 credit and save'));
    await within(saveWindow()!).findByRole('alert');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(saveWindow()!.dataset.state).toBe('closing');
    await openSaveWindow('Use 1 credit and save');
    expect(within(saveWindow()!).queryByRole('alert')).toBeNull();
  });

  it('keeps the window open while it is being taken', async () => {
    const { servers } = await openDressed({ credits: 3 });
    const answer = servers.hold('glow-up/unlock');
    const opened = await openSaveWindow('Use 1 credit and save');
    fireEvent.click(button('Use 1 credit and save'));
    await within(opened).findByText('Preparing your poster…');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    fireEvent.click(opened.parentElement!);
    expect(within(opened).getByRole<HTMLButtonElement>('button', { name: 'Close' }).disabled).toBe(true);
    expect(button('Save the plain PDF').disabled).toBe(true);
    expect(opened.dataset.state).toBe('open');
    answer();
    await windowCloses();
  });
});

describe('a credit that the server gives no answer about', () => {
  /** Uses the credit, and lets this many seconds pass without an answer. The returned function brings the answer. */
  async function spendAndWait(seconds: number) {
    errorsLogged();
    const opened = await openDressed({ credits: 3 });
    const answer = opened.servers.hold('glow-up/unlock');
    await openSaveWindow('Use 1 credit and save');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(button('Use 1 credit and save'));
    await act(async () => void (await vi.advanceTimersByTimeAsync(seconds * 1000)));
    vi.useRealTimers();
    return { ...opened, answer, until: opened.printed.mock.calls[0]![0]!.until! };
  }
  const closeButton = () => within(saveWindow()!).getByRole<HTMLButtonElement>('button', { name: 'Close' });

  it('is waited for long enough for a sleeping server to wake up', async () => {
    const { answer, until } = await spendAndWait(75);
    expect(side('With Glow up').textContent).toContain('Preparing your poster…');
    expect(closeButton().disabled).toBe(true);
    answer();
    await expect(until).resolves.toBe(true);
    await windowCloses();
  });

  it('keeps nobody in the window for longer than 90 seconds: the print window closes, and everything works again', async () => {
    const { printed, until } = await spendAndWait(91);
    await expect(until).resolves.toBe(false);
    expect(within(saveWindow()!).getByRole('alert').textContent).toMatch(/^Something went wrong, but you can try again/);
    expect(button('Use 1 credit and save').disabled).toBe(false);
    expect(closeButton().disabled).toBe(false);
    fireEvent.click(button('Save the plain PDF'));
    expect(printed.mock.lastCall).toEqual([]);
    await windowCloses();
  });

  it('and that is answered later after all has unlocked the poster', async () => {
    const { servers, printed, answer } = await spendAndWait(91);
    answer();
    await waitFor(() => expect(button('Save with Glow up')).toBeTruthy());
    expect(saveWindow()!.dataset.state, 'the window stays as the person has it').toBe('open');
    fireEvent.click(button('Save with Glow up'));
    expect(printed.mock.lastCall).toEqual([{ isPaid: true }]);
    expect(servers.account.credits).toBe(2);
  });

  it('counts too when the window was closed before the answer: the next save prints in the click', async () => {
    const { servers, printed, answer } = await spendAndWait(91);
    fireEvent.click(closeButton());
    await windowCloses();
    answer();
    await answersArrive(servers);
    fireEvent.click(savePdf());
    expect(printed.mock.lastCall).toEqual([{ isPaid: true }]);
    expect(saveWindow()).toBeNull();
  });
});
