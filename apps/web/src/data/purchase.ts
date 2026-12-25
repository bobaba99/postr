/**
 * Remembers a purchase from the checkout until the account shows it.
 *
 * Stripe sends the buyer back at once, and tells the API about the payment a
 * moment later, on a slow day half a minute later. In between, the account
 * looks as if nothing was bought. This note says otherwise, so that nothing
 * is sold a second time (`purchaseOnItsWay` in hooks/usePlan.ts).
 *
 * It is in localStorage, for the poster can be open in another tab too. A
 * browser that stores nothing shows the prices, as it did before.
 */

/** What an account can hold. The purchase has arrived once there is more of it than before the checkout. */
export interface Owned {
  hasActiveTerm: boolean;
  credits: number;
}

export interface Purchase {
  before: Owned;
  /** When Stripe sent the buyer back. Null while they are still there, and may turn back. */
  paidAt: number | null;
}

const KEY = 'postr.purchase';
/** A payment that takes longer has most likely failed, and the buyer may need the prices again. */
const LONGEST_WAY_MS = 60 * 60 * 1000;

const onThisPage = new Set<() => void>();
/** The note as it was last read, so that the same note is the same object. */
let known: { text: string | null; purchase: Purchase | null } = { text: null, purchase: null };

/** The buyer is about to leave for Stripe's checkout. */
export function noteCheckout({ hasActiveTerm, credits }: Owned): void {
  write({ before: { hasActiveTerm, credits }, paidAt: null });
}

/** Stripe sent the buyer back after a completed checkout. */
export function notePayment(): void {
  const purchase = read();
  if (purchase?.paidAt === null) write({ ...purchase, paidAt: Date.now() });
}

/** The buyer turned back. A purchase that was paid before stays noted. */
export function forgetOpenCheckout(): void {
  if (read()?.paidAt === null) write(null);
}

/** Its wait is over. The note of a checkout that somebody opened since then stays. */
export function forgetPurchase({ paidAt }: Purchase): void {
  if (read()?.paidAt === paidAt) write(null);
}

/** The purchase that was paid and may still be on its way; null without one. */
export function paidPurchase(): Purchase | null {
  const purchase = read();
  const isOnItsWay = purchase !== null && purchase.paidAt !== null && Date.now() - purchase.paidAt < LONGEST_WAY_MS;
  return isOnItsWay ? purchase : null;
}

export const hasArrived = ({ before }: Purchase, now: Owned): boolean =>
  now.credits > before.credits || (now.hasActiveTerm && !before.hasActiveTerm);

/** Tells of every change: on this page, in another tab, and while the browser kept this page for its Back button. */
export function watchPurchase(onChange: () => void): () => void {
  onThisPage.add(onChange);
  window.addEventListener('storage', onChange);
  window.addEventListener('pageshow', onChange);
  return () => {
    onThisPage.delete(onChange);
    window.removeEventListener('storage', onChange);
    window.removeEventListener('pageshow', onChange);
  };
}

function read(): Purchase | null {
  try {
    const text = localStorage.getItem(KEY);
    if (text !== known.text) known = { text, purchase: parse(text) };
    return known.purchase;
  } catch {
    return null; // a browser that stores nothing
  }
}

function write(purchase: Purchase | null): void {
  try {
    if (purchase) localStorage.setItem(KEY, JSON.stringify(purchase));
    else localStorage.removeItem(KEY);
  } catch {
    return; // a browser that stores nothing, or a full one
  }
  onThisPage.forEach((tell) => tell());
}

/** Null for anything that is no note: whoever uses the browser can write what they like there. */
function parse(text: string | null): Purchase | null {
  try {
    const { before, paidAt } = JSON.parse(text ?? 'null') as Purchase;
    const isNote = typeof before.hasActiveTerm === 'boolean' && Number.isFinite(before.credits) && (paidAt === null || Number.isFinite(paidAt));
    return isNote ? { before, paidAt } : null;
  } catch {
    return null;
  }
}
