/**
 * Between a paid checkout and Stripe's message, the account looks as if nothing was bought. Every place that sells says
 * then that the purchase is on its way, sells nothing, and shows the purchase by itself once it is there
 * (docs/bugs/2026-12-24-prices-again-after-a-payment.md).
 *
 * Entered where the buyer enters: a price's button, the page Stripe sends them back to, and the place they return to.
 * The plan, the billing client and the browser's storage are the real ones; the servers are played.
 */
import { act, cleanup, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('@/glowup/save/__tests__/fakeSupabase'));
vi.mock('@/glowup/parts', () => import('@/glowup/save/__tests__/fakeParts'));

import { loadParts } from '@/glowup/loadParts';
import { startServers } from '@/glowup/save/__tests__/fakeServers';
import type { FakeServers } from '@/glowup/save/__tests__/fakeServers';
import { answersArrive, openEditor, openSaveWindow } from '@/glowup/save/__tests__/smallEditor';
import { EditableExportButtons } from '@/poster/sidebar/EditableExportButtons';
import { AppRoutes } from '../routes';

// The first test loads every page of the app: room for a busy computer.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 10_000 });

const NOTE = 'postr.purchase';
const HERE = 'Your purchase is on its way. It shows here as soon as Stripe confirms the payment.';
const IN_ACCOUNT = 'Your purchase is on its way. It appears in your account as soon as Stripe confirms the payment.';
const IN_ACCOUNT_FR = 'Votre achat est en route. Il apparaîtra dans votre compte dès que Stripe aura confirmé le paiement.';
const MINUTE = 60_000;

let servers: FakeServers;

/** Stands in for the browser's Back button. */
function Back() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      The browser’s Back
    </button>
  );
}
/** Opens the last of these addresses; the others were open before it. */
const openPage = (...addresses: string[]) =>
  render(
    <MemoryRouter initialEntries={addresses} initialIndex={addresses.length - 1}>
      <AppRoutes />
      <Back />
    </MemoryRouter>,
  );

async function openWindow() {
  openEditor();
  await answersArrive(servers);
  await openSaveWindow();
  await answersArrive(servers);
}
async function openExportTab() {
  render(
    <MemoryRouter>
      <EditableExportButtons citationStyle="APA 7" />
    </MemoryRouter>,
  );
  await answersArrive(servers);
}
async function openPricing(address = '/pricing') {
  openPage(address);
  await screen.findAllByRole('heading', { level: 3 });
  await answersArrive(servers);
}

/** Every button and link that leads to a checkout, by its first words. */
const WORDS_THAT_SELL = /^(Get the (term|pack)|Obtenir le (forfait|lot))/;
const whatSells = () => [...screen.queryAllByRole('button'), ...screen.queryAllByRole('link')].filter((each) => WORDS_THAT_SELL.test(each.textContent ?? ''));

/** The browser is at Stripe: the page it left is gone. */
async function isAtStripe() {
  await waitFor(() => expect(window.location.hash).toBe('#checkout'));
  window.location.hash = '';
  cleanup();
}
/** Stripe has the money and sends the buyer back. Its message to the API is still out. */
async function comesBack(outcome = 'success') {
  openPage(`/billing/${outcome}`);
  await screen.findByRole('button', { name: /Back to your posters|Go back/ });
  await answersArrive(servers);
  cleanup();
}
/** Ticks the box and presses the price's button, up to Stripe's page. */
async function buy(title: string) {
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(whatSells().find((each) => each.textContent?.startsWith(title))!);
  await isAtStripe();
}

const timePasses = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeAll(async () => void (await Promise.all([loadParts(), import('@/glowup/save/SaveWindow')])));
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  servers = startServers();
});
afterEach(() => {
  cleanup();
  window.location.hash = '';
  localStorage.clear();
  sessionStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe.each([
  { sku: 'pack', title: 'Get the pack', arrives: () => (servers.account.credits = 3), window: 'Use 1 credit and save', exportTab: /3 export credits left in your pack/ },
  { sku: 'term', title: 'Get the term', arrives: () => (servers.account.hasTerm = true), window: 'Save with Glow up', exportTab: null },
])('the $sku is paid, and Stripe’s message is still out', ({ sku, title, arrives, window: offer, exportTab }) => {
  it('the save window says so, sells nothing, and offers the save by itself once it is there', async () => {
    await openWindow();
    await buy(title);
    await comesBack();

    await openWindow();
    expect(await screen.findByText(HERE)).toBeInTheDocument();
    expect(whatSells()).toEqual([]);

    arrives();
    await timePasses(3_000);
    expect(await screen.findByText(offer)).toBeInTheDocument();
    expect(screen.queryByText(HERE)).toBeNull();
  });

  it('the Export tab says so, sells nothing, and unlocks PowerPoint by itself once it is there', async () => {
    await openExportTab();
    await buy(title);
    await comesBack();

    await openExportTab();
    expect(await screen.findByText(HERE)).toBeInTheDocument();
    expect(whatSells()).toEqual([]);
    const powerPoint = screen.getByRole('button', { name: /PowerPoint/ });
    expect(powerPoint).toBeDisabled();

    arrives();
    await timePasses(3_000);
    await waitFor(() => expect(powerPoint).toBeEnabled());
    expect(screen.queryByText(HERE)).toBeNull();
    if (exportTab) expect(screen.getByText(exportTab)).toBeInTheDocument();
  });

  it.each([
    { page: '/pricing', auth: `/auth?plan=${sku}`, says: IN_ACCOUNT },
    { page: '/pricing/fr', auth: `/auth/fr?plan=${sku}`, says: IN_ACCOUNT_FR },
  ])('$page says so on both plans, and sells nothing', async ({ page, auth, says }) => {
    openPage(auth);
    await isAtStripe();
    await comesBack();

    await openPricing(page);
    expect(await screen.findAllByText(says)).toHaveLength(2);
    expect(whatSells()).toEqual([]);

    arrives();
    await timePasses(3_000);
    // The pack is for sale again: credits add up, also on top of a term.
    await waitFor(() => expect(whatSells()).toHaveLength(sku === 'term' ? 1 : 2));
    expect(screen.queryByText(says)).toBeNull();
  });
});

/** A pack was paid here some time ago, and nothing of it is in the account. */
function hasPaid({ creditsBefore = 0, ago = 0 } = {}) {
  localStorage.setItem(NOTE, JSON.stringify({ before: { hasActiveTerm: false, credits: creditsBefore }, paidAt: Date.now() - ago }));
}
const anotherTabTells = () => act(async () => void window.dispatchEvent(new StorageEvent('storage', { key: NOTE })));
/** The page is on the screen: loaded, or brought back as it was left. */
const pageShows = (persisted: boolean) => act(async () => void window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted })));

describe('what is sold after a checkout', () => {
  it('the same as before, when the buyer turned back', async () => {
    await openWindow();
    await buy('Get the pack');
    await comesBack('cancel');
    expect(localStorage.getItem(NOTE)).toBeNull();
    await openWindow();
    expect(await screen.findByText('Get the pack')).toBeInTheDocument();
  });

  it('nothing to a buyer who gets to the page of an earlier, cancelled checkout with the Back button', async () => {
    hasPaid();
    await comesBack('cancel');
    await openExportTab();
    expect(await screen.findByText(HERE)).toBeInTheDocument();
    expect(whatSells()).toEqual([]);
  });

  it('the same as before, when they left Stripe’s page open and never paid', async () => {
    await openWindow();
    await buy('Get the pack');
    await openWindow();
    expect(await screen.findByText('Get the pack')).toBeInTheDocument();
  });

  it('nothing to somebody with 2 credits who bought 3 more, until they have 5', async () => {
    servers.account.credits = 2;
    openPage('/auth?plan=pack');
    await isAtStripe();
    openPage('/billing/success');
    expect(await screen.findByText(HERE)).toBeInTheDocument();
    cleanup();
    await openPricing();
    expect(await screen.findAllByText(IN_ACCOUNT)).toHaveLength(2);
    cleanup();
    // The 2 they have are good meanwhile.
    await openWindow();
    expect(await screen.findByText('Use 1 credit and save')).toBeInTheDocument();
    expect(screen.queryByText(HERE)).toBeNull();
    cleanup();
    await openExportTab();
    expect(await screen.findByText(/2 export credits left/)).toBeInTheDocument();
    expect(screen.queryByText(HERE)).toBeNull();
    cleanup();
    await openPricing();
    servers.account.credits = 5;
    await timePasses(3_000);
    await waitFor(() => expect(whatSells()).toHaveLength(2));
  });

  it('nothing to somebody who signed in on the way to the checkout, with 2 credits in the account', async () => {
    const letIn = servers.signOut();
    openPage('/auth?plan=pack');
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'jane.doe@acme.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'made-up-Pass-1' } });
    servers.account.credits = 2;
    letIn();
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' }).at(-1)!);
    await isAtStripe();
    await comesBack();
    await openPricing();
    expect(await screen.findAllByText(IN_ACCOUNT)).toHaveLength(2);
    expect(whatSells()).toEqual([]);
  });

  it('no second pack to somebody with a term who bought one, until it is there', async () => {
    servers.account.hasTerm = true;
    openPage('/auth?plan=pack');
    await isAtStripe();
    await comesBack();
    await openPricing();
    expect(await screen.findByText(IN_ACCOUNT)).toBeInTheDocument();
    expect(whatSells()).toEqual([]);
    servers.account.credits = 3;
    await timePasses(3_000);
    await waitFor(() => expect(whatSells().map((each) => each.textContent)).toEqual(['Get the pack']));
  });

  it('everything again once the credits are used up, also within the hour', async () => {
    hasPaid();
    servers.account.credits = 3;
    await openExportTab();
    expect(await screen.findByText(/3 export credits left/)).toBeInTheDocument();
    cleanup();
    servers.account.credits = 0;
    await openExportTab();
    expect(whatSells()).toHaveLength(2);
  });

  it('everything again after an hour without the purchase', async () => {
    hasPaid({ ago: 55 * MINUTE });
    await openExportTab();
    expect(await screen.findByText(HERE)).toBeInTheDocument();
    await timePasses(11 * MINUTE);
    await waitFor(() => expect(whatSells()).toHaveLength(2));
    expect(localStorage.getItem(NOTE)).toBeNull();
  });

  it.each([
    ['breaks off', () => '{"before":'],
    ['is a word', () => '"paid"'],
    ['does not say what was there before', () => JSON.stringify({ paidAt: Date.now() })],
    ['counts the credits in words', () => JSON.stringify({ before: { hasActiveTerm: false, credits: 'many' }, paidAt: Date.now() })],
  ])('everything, when the note %s', async (_what, damaged) => {
    localStorage.setItem(NOTE, damaged());
    await openExportTab();
    expect(whatSells()).toHaveLength(2);
  });
});

describe('a page that was open during the purchase', () => {
  it('stops selling when another tab has paid, and unlocks when that tab has found the purchase', async () => {
    await openExportTab();
    expect(whatSells()).toHaveLength(2);
    hasPaid();
    await anotherTabTells();
    expect(await screen.findByText(HERE)).toBeInTheDocument();
    expect(whatSells()).toEqual([]);

    servers.account.credits = 3;
    localStorage.removeItem(NOTE);
    const letGo = servers.hold('users');
    await anotherTabTells();
    await answersArrive(servers, 1);
    // Until its own read is back, this tab knows of nothing new, and must not sell.
    expect(screen.getByText(HERE)).toBeInTheDocument();
    letGo();
    expect(await screen.findByText(/3 export credits left/)).toBeInTheDocument();
  });

  it('stops selling when the browser’s Back button brings it back as it was left', async () => {
    await openExportTab();
    hasPaid();
    await pageShows(true);
    expect(await screen.findByText(HERE)).toBeInTheDocument();
    expect(whatSells()).toEqual([]);
  });

  it('shows a purchase that is there already when the Back button brings it back', async () => {
    await openExportTab();
    servers.account.credits = 3;
    await pageShows(true);
    expect(await screen.findByText(/3 export credits left/)).toBeInTheDocument();
  });

  it('reads the account once when it loads', async () => {
    await openExportTab();
    await pageShows(false);
    await answersArrive(servers);
    expect(servers.countOf('users')).toBe(1);
  });

  it('finds a pack from another computer before it opens a checkout', async () => {
    await openExportTab();
    servers.account.credits = 3;
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Get the pack' }));
    expect(await screen.findByText(/3 export credits left/)).toBeInTheDocument();
    expect(servers.countOf('create-checkout')).toBe(0);
  });
});

describe('waiting for the purchase', () => {
  it('goes on when a read gets lost', async () => {
    hasPaid();
    await openWindow();
    servers.breakDown('users');
    await timePasses(3_000);
    expect(screen.getByText(HERE)).toBeInTheDocument();
    servers.mend('users');
    servers.account.credits = 3;
    await timePasses(3_000);
    expect(await screen.findByText('Use 1 credit and save')).toBeInTheDocument();
  });

  it('asks once for the whole page, and every place on it shows the answer', async () => {
    hasPaid();
    await openExportTab();
    await openWindow();
    const before = servers.countOf('users');
    servers.account.credits = 3;
    await timePasses(3_000);
    expect(await screen.findByText('Use 1 credit and save')).toBeInTheDocument();
    expect(screen.getByText(/3 export credits left/)).toBeInTheDocument();
    expect(servers.countOf('users') - before).toBe(1);
  });

  it('one place finds it by itself, and no other place shows a price', async () => {
    hasPaid();
    await openExportTab();
    openEditor();
    await answersArrive(servers);
    servers.account.credits = 3;
    await openSaveWindow('Use 1 credit and save');
    expect(screen.getByText(/3 export credits left/)).toBeInTheDocument();
    expect(whatSells()).toEqual([]);
    expect(localStorage.getItem(NOTE)).toBeNull();
  });

  it('asks nobody in a hidden tab, and at once when somebody looks at it again', async () => {
    hasPaid({ ago: 30 * MINUTE });
    await openExportTab();
    const before = servers.countOf('users');
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    await timePasses(10 * MINUTE);
    expect(servers.countOf('users')).toBe(before);
    servers.account.credits = 3;
    hidden.mockReturnValue(false);
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    expect(await screen.findByText(/3 export credits left/)).toBeInTheDocument();
  });

  it('gets rarer the longer it takes', async () => {
    hasPaid({ ago: 30 * MINUTE });
    await openExportTab();
    const before = servers.countOf('users');
    await timePasses(2.9 * MINUTE);
    expect(servers.countOf('users')).toBe(before);
    await timePasses(0.2 * MINUTE);
    expect(servers.countOf('users')).toBe(before + 1);
  });

  it.each(['between two reads', 'during a read'])('ends with the page, also %s', async (when) => {
    hasPaid();
    await openExportTab();
    const letGo = servers.hold('users');
    if (when === 'during a read') await timePasses(3_000);
    cleanup();
    letGo();
    await answersArrive(servers);
    const before = servers.countOf('users');
    await timePasses(MINUTE);
    expect(servers.countOf('users')).toBe(before);
  });
});

it.each([
  { auth: '/auth?plan=pack', says: HERE, thenSays: /You have 3 export credits/ },
  { auth: '/auth/fr?plan=pack', says: 'Votre achat est en route. Il s’affichera ici dès que Stripe aura confirmé le paiement.', thenSays: /Vous avez 3\scrédits/ },
])('$auth, where the Back button leads, opens no second checkout and says where the purchase is', async ({ auth, says, thenSays }) => {
  hasPaid({ ago: MINUTE });
  const note = localStorage.getItem(NOTE);
  openPage('/pricing', auth);
  expect(await screen.findByText(says)).toBeInTheDocument();
  // The hour runs from the payment, not from the last look at this page.
  expect(localStorage.getItem(NOTE)).toBe(note);
  servers.account.credits = 3;
  await timePasses(6_000);
  expect(await screen.findByText(thenSays)).toBeInTheDocument();
  expect(servers.countOf('create-checkout')).toBe(0);
  fireEvent.click(screen.getByRole('button', { name: 'The browser’s Back' }));
  expect(await screen.findAllByRole('heading', { level: 3 })).toHaveLength(3);
});
