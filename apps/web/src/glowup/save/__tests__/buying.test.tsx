/** Buying the term or the pack from the save window: the box to tick, the checkout, and the account that a guest needs first. */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, configure, fireEvent, screen, waitFor, within } from '@testing-library/react';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('./fakeSupabase'));
vi.mock('../../parts', () => import('./fakeParts'));

import { ACCESS_NOW_LINE, REFUND_LINE_BOTH } from '@/data/refundCopy';
import { supabase } from '@/lib/supabase';
import { useFeedbackStore } from '@/stores/feedbackStore';
import { loadParts } from '../../loadParts';
import { startServers } from './fakeServers';
import type { Account, FakeServers } from './fakeServers';
import { POSTER, answersArrive, button, openEditor, openSaveWindow, savePdf, saveWindow, side, windowCloses } from './smallEditor';

// Slow on a busy computer.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 5_000 });

beforeAll(async () => void (await Promise.all([loadParts(), import('../SaveWindow')])));
afterEach(() => {
  window.location.hash = '';
  useFeedbackStore.getState().close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const tickBox = () => within(saveWindow()!).getByRole<HTMLInputElement>('checkbox', { name: ACCESS_NOW_LINE });
const accountWindow = () => screen.queryByRole('dialog', { name: 'Create an account first' });

/** The save window of a dressed poster, of somebody with nothing yet unless a test says otherwise. */
async function openOffer(has: Partial<Account> = {}) {
  const servers = startServers(has);
  const printed = openEditor();
  await answersArrive(servers);
  await openSaveWindow('Get the term');
  return { servers, printed };
}

describe('the offer to buy', () => {
  it('names both prices with their tax, and the refund rule', async () => {
    await openOffer();
    expect(button('Get the term').textContent).toBe(
      'Get the termCA$18.99 + applicable taxes. Renews every 4 months, cancel anytime. Glow up on every poster while your term runs.',
    );
    expect(button('Get the pack').textContent).toBe('Get the packCA$9.99 + applicable taxes. 3 credits that never expire; this poster uses 1.');
    expect(side('With Glow up').textContent).toContain(`${REFUND_LINE_BOTH} Saving with Glow up counts as a paid export. Refund terms`);
    const terms = within(saveWindow()!).getByRole('link', { name: 'Refund terms' });
    expect(terms.getAttribute('href')).toBe('/terms#refunds');
    expect(terms.getAttribute('target')).toBe('_blank');
  });

  it('waits for the tick, and starts unticked every time the window opens', async () => {
    const { servers } = await openOffer();
    expect(tickBox().checked).toBe(false);
    expect([button('Get the term').disabled, button('Get the pack').disabled]).toEqual([true, true]);
    fireEvent.click(tickBox());
    expect([button('Get the term').disabled, button('Get the pack').disabled]).toEqual([false, false]);
    fireEvent.click(within(saveWindow()!).getByRole('button', { name: 'Close' }));
    await windowCloses();
    await openSaveWindow('Get the term');
    expect(tickBox().checked).toBe(false);
    expect(servers.countOf('create-checkout')).toBe(0);
  });

  it('starts unticked also when the window opens again before the last one has faded out', async () => {
    const { servers } = await openOffer();
    fireEvent.click(tickBox());
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(saveWindow()!.dataset.state).toBe('closing');
    fireEvent.click(savePdf());
    expect(saveWindow()!.dataset.state).toBe('open');
    await answersArrive(servers);
    expect(tickBox().checked).toBe(false);
  });

  it.each([
    ['term', 'Get the term'],
    ['pack', 'Get the pack'],
  ])('opens the checkout of the %s, which comes back to this poster', async (sku, title) => {
    const { servers, printed } = await openOffer();
    fireEvent.click(tickBox());
    fireEvent.click(button(title));
    await waitFor(() => expect(window.location.hash).toBe('#checkout'));
    expect(servers.sent.filter(({ request }) => request === 'create-checkout')).toEqual([
      { request: 'create-checkout', body: { sku, poster_id: POSTER } },
    ]);
    expect(printed).not.toHaveBeenCalled();
  });

  it('says that the checkout is opening, and opens one for two fast clicks', async () => {
    const { servers } = await openOffer();
    const answer = servers.hold('create-checkout');
    fireEvent.click(tickBox());
    // Both clicks reach their buttons before the page is drawn again.
    act(() => {
      button('Get the term').click();
      button('Get the pack').click();
    });
    expect(side('With Glow up').textContent).toContain('Opening checkout…');
    expect([button('Get the term').disabled, button('Get the pack').disabled]).toEqual([true, true]);
    answer();
    await waitFor(() => expect(window.location.hash).toBe('#checkout'));
    expect(servers.countOf('create-checkout')).toBe(1);
    expect(side('With Glow up').textContent, 'the browser takes a moment to leave the page').toContain('Opening checkout…');
  });

  it('is ready again when the browser’s Back button brings the same page back', async () => {
    await openOffer();
    fireEvent.click(tickBox());
    fireEvent.click(button('Get the term'));
    await waitFor(() => expect(window.location.hash).toBe('#checkout'));
    fireEvent(window, new Event('pageshow'));
    expect(button('Get the term').disabled).toBe(false);
    window.location.hash = '';
    fireEvent.click(button('Get the pack'));
    await waitFor(() => expect(window.location.hash).toBe('#checkout'));
  });

  it.each([
    ['the pack', { credits: 3 }, 'Use 1 credit and save'],
    ['the term', { hasTerm: true }, 'Save with Glow up'],
  ])('sells nothing twice: %s that arrived while the window was open is there on the click', async (_what, arrived, title) => {
    const { servers } = await openOffer();
    await answersArrive(servers);
    Object.assign(servers.account, arrived);
    fireEvent.click(tickBox());
    fireEvent.click(button('Get the pack'));
    await waitFor(() => expect(button(title)).toBeTruthy());
    expect(servers.countOf('create-checkout')).toBe(0);
  });

  it('sells nothing while it cannot be read what somebody has', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { servers } = await openOffer();
    await answersArrive(servers);
    servers.breakDown('users');
    fireEvent.click(tickBox());
    fireEvent.click(button('Get the pack'));
    await waitFor(() => expect(button('Try again')).toBeTruthy());
    expect(servers.countOf('create-checkout')).toBe(0);
  });

  it.each([
    ['closed the window', windowCloses],
    ['has just pressed Close, with the window still fading out', () => expect(saveWindow()!.dataset.state).toBe('closing')],
  ])('opens nothing for somebody who %s when the address arrives', async (_when, isClosed) => {
    const { servers } = await openOffer();
    const answer = servers.hold('create-checkout');
    fireEvent.click(tickBox());
    fireEvent.click(button('Get the pack'));
    await waitFor(() => expect(servers.countOf('create-checkout')).toBe(1));
    fireEvent.click(within(saveWindow()!).getByRole('button', { name: 'Close' }));
    await isClosed();
    answer();
    await answersArrive(servers);
    await windowCloses();
    expect(window.location.hash).toBe('');
  });

  it('offers Send Feedback when the checkout did not open, and another click tries again', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { servers } = await openOffer();
    servers.breakDown('create-checkout');
    fireEvent.click(tickBox());
    fireEvent.click(button('Get the pack'));
    await waitFor(() => expect(within(saveWindow()!).getByRole('alert').textContent).toBe('Something went wrong.'));
    expect(errors).toHaveBeenCalled();
    servers.mend('create-checkout');
    fireEvent.click(button('Get the pack'));
    await waitFor(() => expect(window.location.hash).toBe('#checkout'));
    expect(within(saveWindow()!).queryByRole('alert')).toBeNull();
  });
});

describe('somebody who bought a term in another tab', () => {
  it('learns that it runs, and saves with it', async () => {
    const { servers, printed } = await openOffer();
    await answersArrive(servers);
    servers.account.hasTerm = true;
    fireEvent.click(tickBox());
    fireEvent.click(button('Get the term'));
    await waitFor(() => expect(side('With Glow up').textContent).toContain('You already have an active term.'));
    expect(window.location.hash).toBe('');
    fireEvent.click(button('Save with Glow up'));
    expect(printed.mock.calls).toEqual([[{ isPaid: true }]]);
  });

  it('is told that something went wrong while the plan does not show the term', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    await openOffer({ hasLostTerm: true });
    fireEvent.click(tickBox());
    fireEvent.click(button('Get the term'));
    await waitFor(() => expect(within(saveWindow()!).getByRole('alert').textContent).toBe('Something went wrong.'));
    expect(side('With Glow up').textContent).not.toContain('You already have an active term.');
    expect(errors).toHaveBeenCalled();
  });
});

describe('a guest', () => {
  async function openAccountWindow() {
    const opened = await openOffer({ isGuest: true });
    fireEvent.click(tickBox());
    // A click focuses a button in a browser, and jsdom leaves that out.
    button('Get the pack').focus();
    fireEvent.click(button('Get the pack'));
    expect(accountWindow()).not.toBeNull();
    return opened;
  }

  it('creates an account first, and no checkout opens', async () => {
    const { servers } = await openAccountWindow();
    expect(accountWindow()!.textContent).toContain(
      'Your poster is saved to a guest session. Create a free account to keep it. Saving with Glow up then needs a paid term or pack.',
    );
    expect(accountWindow()!.contains(document.activeElement), 'the focus is in the account window').toBe(true);
    await answersArrive(servers);
    expect(servers.countOf('create-checkout')).toBe(0);
  });

  it.each([
    ['Escape', () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' })],
    ['Cancel', () => fireEvent.click(within(accountWindow()!).getByRole('button', { name: 'Cancel' }))],
  ])('comes back to the save window with %s', async (_way, leave) => {
    await openAccountWindow();
    leave();
    expect(accountWindow()).toBeNull();
    expect(saveWindow()!.dataset.state).toBe('open');
    expect(document.activeElement).toBe(button('Get the pack'));
  });

  async function createAccount({ account: person }: FakeServers) {
    vi.spyOn(supabase.auth, 'updateUser').mockImplementation(async () => {
      person.isGuest = false;
      return { data: { user: { id: 'u1', is_anonymous: false } }, error: null } as never;
    });
    const account = within(accountWindow()!);
    fireEvent.change(account.getByLabelText('Email'), { target: { value: 'jane.doe@acme.test' } });
    fireEvent.change(account.getByLabelText('Password'), { target: { value: 'made-up-password' } });
    fireEvent.click(account.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(accountWindow()).toBeNull());
  }

  it('goes on to the checkout once the account is there, and asks for it once', async () => {
    const { servers } = await openAccountWindow();
    const tellPlan = servers.hold('users');
    await createAccount(servers);
    fireEvent.click(button('Get the pack'));
    expect(accountWindow(), 'the plan still says that this is a guest').toBeNull();
    tellPlan();
    await answersArrive(servers);
    expect(tickBox()).toBeChecked();
    fireEvent.click(button('Get the pack'));
    await waitFor(() => expect(window.location.hash).toBe('#checkout'));
    expect(servers.countOf('create-checkout')).toBe(1);
  });
});
