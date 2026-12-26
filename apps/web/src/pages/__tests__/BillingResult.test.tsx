/**
 * The two pages Stripe sends a buyer back to: what the success page says of
 * the purchase, and where the main button leads, to the poster the purchase
 * was made for or where it always led.
 *
 * Entered where the buyer enters: the app's router at the address the API
 * gave Stripe (apps/api/src/billing.ts billingUrl and withPoster), then a
 * click. The buyer's billing row is a stand-in for the server's; the editor
 * and the dashboard are stand-ins that say they were opened.
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The first test loads every page of the app: room for a busy machine.
vi.setConfig({ testTimeout: 20_000 });

/** What the server has on the buyer's account; Stripe's message writes it, before the page opens or after. */
const account = vi.hoisted(() => ({ row: {} as Record<string, unknown> }));

vi.mock('@/lib/supabase', () => {
  const session = { user: { id: 'user-1', is_anonymous: false } };
  type Listener = (event: string, now: typeof session) => void;
  const listeners = new Set<Listener>();
  return {
    supabase: {
      auth: {
        getSession: vi.fn(async () => ({ data: { session }, error: null })),
        getUser: vi.fn(async () => ({ data: { user: session.user }, error: null })),
        // As the real client does: a renewed session is news for everybody who listens.
        refreshSession: vi.fn(async () => {
          listeners.forEach((tell) => tell('TOKEN_REFRESHED', session));
          return { data: { session }, error: null };
        }),
        onAuthStateChange: vi.fn((tell: Listener) => {
          listeners.add(tell);
          return { data: { subscription: { unsubscribe: () => listeners.delete(tell) } } };
        }),
      },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: account.row, error: null }) }) }) }),
    },
  };
});

vi.mock('@/pages/Editor', async () => {
  const { useParams } = await import('react-router');
  return { default: () => <p>The editor with poster {useParams().posterId}</p> };
});
vi.mock('@/pages/Home', () => ({ default: () => <p>The dashboard</p> }));

import { AppRoutes } from '../../routes';

const POSTER = '33333333-cccc-4ccc-8ccc-333333333333';

const withCredits = (credits: number) => ({ plan: 'free', plan_expires_at: null, export_credits: credits });
const NEXT_YEAR = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

/** What the account can hold when the page opens, and the sentence below that says so. */
const ACCOUNTS = [
  ['nothing yet', withCredits(0), 'checking'],
  ['a term', { ...withCredits(0), plan: 'term', plan_expires_at: NEXT_YEAR }, 'term'],
  ['3 credits', withCredits(3), 'threeCredits'],
  ['1 credit', withCredits(1), 'oneCredit'],
] as const;

const LANGUAGES = [
  {
    language: 'English',
    suffix: '',
    toPoster: 'Back to your poster',
    toDashboard: 'Back to your posters',
    goBack: 'Go back',
    says: {
      checking: 'Checking your account for the purchase.',
      late: 'Your purchase hasn’t reached your account yet. It appears once Stripe confirms the payment. Check your profile page to see it.',
      term: 'Your term is active. Editable PowerPoint exports and PDFs with Glow up are unlocked, with no visible Postr marks.',
      threeCredits:
        'You have 3 export credits to use whenever. One credit unlocks a poster’s PDF with Glow up for good, or saves one PowerPoint file. Credits never expire.',
      oneCredit:
        'You have 1 export credit to use whenever. One credit unlocks a poster’s PDF with Glow up for good, or saves one PowerPoint file. Credits never expire.',
    },
  },
  {
    language: 'French',
    suffix: '/fr',
    toPoster: 'Retour à votre affiche',
    toDashboard: 'Retour à vos affiches',
    goBack: 'Revenir en arrière',
    says: {
      checking: 'Nous cherchons l’achat dans votre compte.',
      late: 'Votre achat n’est pas encore arrivé dans votre compte. Il apparaîtra dès que Stripe aura confirmé le paiement. Consultez votre page de profil pour le voir.',
      term: 'Votre forfait à terme est actif. Les exportations PowerPoint modifiables et les PDF avec «\u00a0Glow up\u00a0» sont débloqués, sans mention visible de Postr.',
      threeCredits:
        'Vous avez 3\u00a0crédits d’exportation à utiliser quand vous voulez. Un crédit débloque pour de bon le PDF d’une affiche avec «\u00a0Glow up\u00a0», ou donne un fichier PowerPoint. Les crédits n’expirent jamais.',
      oneCredit:
        'Vous avez 1\u00a0crédit d’exportation à utiliser quand vous voulez. Un crédit débloque pour de bon le PDF d’une affiche avec «\u00a0Glow up\u00a0», ou donne un fichier PowerPoint. Les crédits n’expirent jamais.',
    },
  },
];

/** Queries that name no poster, as they stand in the address. */
const NO_POSTER: ReadonlyArray<readonly [string, string]> = [
  ['no parameter', ''],
  ['an empty value', '?poster='],
  ['the address of a new poster', '?poster=new'],
  ['another page of the app', '?poster=../dashboard'],
  ['another site', '?poster=https://evil.example'],
  ['another site without its protocol', `?poster=//evil.example/${POSTER}`],
  ['a script', '?poster=javascript:alert(1)'],
  ['a uuid and a path', `?poster=${POSTER}/../../profile`],
  ['a slash before the uuid', `?poster=%2F${POSTER}`],
  ['a uuid and a line break', `?poster=${POSTER}%0A`],
  ['a uuid cut short', `?poster=${POSTER.slice(0, -1)}`],
  ['a uuid without its dashes', `?poster=${POSTER.replaceAll('-', '')}`],
  ['a broken value before a good one', `?poster=new&poster=${POSTER}`],
];

const goBackInHistory = vi.spyOn(window.history, 'back').mockImplementation(() => {});

function openAt(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

/** The pages have one button; everything else on them is a link. */
const mainButton = () => screen.getByRole('button');

/** The one paragraph of the page. Read from the page itself: the library's queries turn no-break spaces into plain ones. */
const message = () => screen.getByRole('main').querySelector('p')?.textContent;

/** Wait until the page has read the account and says what is there. */
const pageTells = (sentence: string) => waitFor(() => expect(message()).toBe(sentence));

/** Lets this much time pass on the page. */
const wait = (milliseconds: number) => act(() => vi.advanceTimersByTimeAsync(milliseconds));

/** Wait for a stand-in page: the editor's route loads when it is opened. */
const pageThatSays = (text: string) => screen.findByText(text, {}, { timeout: 10_000 });

beforeEach(() => {
  goBackInHistory.mockClear();
  account.row = withCredits(3);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe.each(LANGUAGES)('the result pages in $language', ({ suffix, toPoster, toDashboard, goBack, says }) => {
  it.each(ACCOUNTS)('success with %s on the account: says so, and the button opens the poster', async (_holds, row, sentence) => {
    account.row = row;
    openAt(`/billing/success${suffix}?poster=${POSTER}`);

    await pageTells(says[sentence]);
    expect(mainButton()).toHaveAccessibleName(toPoster);
    fireEvent.click(mainButton());

    expect(await pageThatSays(`The editor with poster ${POSTER}`)).toBeInTheDocument();
  });

  it.each(ACCOUNTS)('success with %s on the account and no poster: the button opens the dashboard', async (_holds, row, sentence) => {
    account.row = row;
    openAt(`/billing/success${suffix}`);

    await pageTells(says[sentence]);
    expect(mainButton()).toHaveAccessibleName(toDashboard);
    fireEvent.click(mainButton());

    expect(await pageThatSays('The dashboard')).toBeInTheDocument();
  });

  it('success while the purchase is on its way: looks for it, and says after 6 s that it has yet to arrive', async () => {
    vi.useFakeTimers();
    account.row = withCredits(0);
    openAt(`/billing/success${suffix}?poster=${POSTER}`);

    await wait(5_999);
    expect(message()).toBe(says.checking);
    await wait(1);
    expect(message()).toBe(says.late);
    expect(mainButton()).toHaveAccessibleName(toPoster);
  });

  it('cancel with a poster: the button opens that poster', async () => {
    openAt(`/billing/cancel${suffix}?poster=${POSTER}`);

    expect(mainButton()).toHaveAccessibleName(toPoster);
    fireEvent.click(mainButton());

    expect(await pageThatSays(`The editor with poster ${POSTER}`)).toBeInTheDocument();
    expect(goBackInHistory).not.toHaveBeenCalled();
  });

  it.each(NO_POSTER)('success with %s: the button opens the dashboard, as before', async (_what, query) => {
    openAt(`/billing/success${suffix}${query}`);

    expect(mainButton()).toHaveAccessibleName(toDashboard);
    fireEvent.click(mainButton());

    expect(await pageThatSays('The dashboard')).toBeInTheDocument();
  });

  it.each(NO_POSTER)('cancel with %s: the button goes back one page, as before', (_what, query) => {
    openAt(`/billing/cancel${suffix}${query}`);

    expect(mainButton()).toHaveAccessibleName(goBack);
    fireEvent.click(mainButton());

    expect(goBackInHistory).toHaveBeenCalledTimes(1);
    expect(mainButton()).toHaveAccessibleName(goBack);
  });
});

describe('a purchase that arrives after the buyer', () => {
  it('is found by the page itself', async () => {
    vi.useFakeTimers();
    account.row = withCredits(0);
    openAt(`/billing/success?poster=${POSTER}`);

    await wait(2_000);
    account.row = withCredits(3);
    await wait(1_000);
    expect(message()).toContain('You have 3 export credits');
  });
});

describe('changing the language of a result page', () => {
  it.each(['success', 'cancel'])('%s keeps the way back to the poster', async (outcome) => {
    openAt(`/billing/${outcome}?poster=${POSTER}`);

    fireEvent.click(screen.getByRole('link', { name: 'Français' }));
    expect(mainButton()).toHaveAccessibleName('Retour à votre affiche');
    fireEvent.click(mainButton());

    expect(await pageThatSays(`The editor with poster ${POSTER}`)).toBeInTheDocument();
  });
});
