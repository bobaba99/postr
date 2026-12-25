/**
 * A paid export and a refund of what pays for it: one of them comes first,
 * and the other one is refused (Terms, section 7.2).
 *
 * Enters at the routes the browser calls: POST /billing/refund, and
 * /billing/consume-credit or /billing/mark-export for a PowerPoint file, over
 * the played database and Stripe of billingFakes.ts. Two requests at the same
 * moment against a real database are measured by hand; the database's side is
 * tested in supabase/tests/refunds_and_paid_exports_test.sql.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { serve } from './localServer.js';
import {
  DAY, NOW_SEC, basilInvoice, billingApp, memorySupabase, packSession, packUser, stripeFake, termUser, type Row,
} from './billingFakes.js';

const HOUR_SEC = 60 * 60;
const CHARGED_SEC = NOW_SEC - 3 * 24 * HOUR_SEC;

/** Jane with an unused pack, or with a term charged three days ago, and what her browser can ask for. */
async function jane(kind: 'pack' | 'term', { user = {}, invoice = {} }: { user?: Row; invoice?: Row } = {}) {
  const db = memorySupabase({
    users: [kind === 'pack' ? packUser(user) : termUser(user)],
    billing_fulfilled_sessions: kind === 'pack' ? [packSession('cs_pack', '2026-09-01T00:00:00Z')] : [],
  });
  const stripe = stripeFake({
    subscription: { latest_invoice: basilInvoice({ created: CHARGED_SEC, ...invoice }) },
    refundAmount: kind === 'pack' ? 999 : 1899,
  });
  const app = await serve(billingApp(db, stripe.stripe));
  const post = async (path: string, body: object = {}) => {
    const { status, body: answer } = await request(app).post(path).set('Authorization', 'Bearer token').send(body);
    return `${status} ${answer.error ?? 'ok'}`;
  };
  return {
    row: db.tables.users![0]!,
    stripe,
    refunds: () => stripe.find('refunds.create').length,
    /** Answers instead of Stripe when the refund is asked for. */
    whenAskedForMoney(answer: () => Promise<unknown>) {
      const { refunds } = stripe.stripe;
      const pay = refunds.create.bind(refunds);
      refunds.create = (async (...args: Parameters<typeof pay>) => {
        await answer();
        return pay(...args);
      }) as typeof pay;
      return { putBack: () => { refunds.create = pay; } };
    },
    refund: () => post('/billing/refund', { kind }),
    export: () => post(kind === 'pack' ? '/billing/consume-credit' : '/billing/mark-export'),
  };
}

const stripeError = (statusCode?: number) => Object.assign(new Error('made up'), { statusCode });

let said: ReturnType<typeof vi.spyOn>;
beforeEach(() => { said = vi.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(() => { said.mockRestore(); });

describe.each(['pack', 'term'] as const)('an export and a refund of the %s', (kind) => {
  it('refuses an export while Stripe is asked, and gives the money back', async () => {
    const person = await jane(kind);
    const during: string[] = [];
    person.whenAskedForMoney(async () => { during.push(await person.export(), await person.export()); });

    expect(await person.refund()).toBe('200 ok');

    expect(during).toEqual(['409 refund_running', '409 refund_running']);
    expect(person.row).toMatchObject(kind === 'pack' ? { export_credits: 0 } : { plan: 'free', last_paid_export_at: null });
  });

  it('refuses the refund after an export, and asks Stripe for nothing', async () => {
    const person = await jane(kind);
    expect(await person.export()).toBe('200 ok');
    expect(await person.refund()).toBe('409 already_used');
    expect(person.refunds()).toBe(0);
  });

  it('refuses the refund when the export slips in after the first look', async () => {
    const person = await jane(kind);
    // Read between the first look at the account and the money: the pack's checkout, the term's subscription.
    const { checkout, subscriptions } = person.stripe.stripe;
    const slipIn = <Args extends unknown[], Answer>(read: (...args: Args) => Promise<Answer>) => async (...args: Args) => {
      expect(await person.export()).toBe('200 ok');
      return read(...args);
    };
    checkout.sessions.retrieve = slipIn(checkout.sessions.retrieve.bind(checkout.sessions)) as typeof checkout.sessions.retrieve;
    subscriptions.retrieve = slipIn(subscriptions.retrieve.bind(subscriptions)) as typeof subscriptions.retrieve;

    expect(await person.refund()).toBe('409 already_used');
    expect(person.refunds()).toBe(0);
  });

  it("lets exports go on at once after Stripe's no", async () => {
    const person = await jane(kind);
    person.whenAskedForMoney(async () => { throw stripeError(400); });
    expect(await person.refund()).toBe('500 refund_failed');
    expect(await person.export()).toBe('200 ok');
  });

  it.each([
    ['gets lost', undefined], ['is an error of its own', 500], ['is "one at a time"', 409], ['is "too many requests"', 429],
  ])('keeps exports waiting when the answer %s, until the next click settles it', async (_name, statusCode) => {
    const person = await jane(kind);
    const stripe = person.whenAskedForMoney(async () => { throw stripeError(statusCode); });
    expect(await person.refund()).toBe('500 refund_failed');
    expect(await person.export()).toBe('409 refund_running');

    stripe.putBack();
    expect(await person.refund()).toBe('200 ok');
    expect(person.row.exports_held_until).toBeNull();
  });

  it('lets exports go on by themselves ten minutes after an answer that never came', async () => {
    const person = await jane(kind);
    person.whenAskedForMoney(async () => { throw stripeError(); });
    await person.refund();
    const held = new Date(person.row.exports_held_until as string).getTime() - Date.now();
    expect(Math.round(held / 60_000)).toBe(10);

    person.row.exports_held_until = new Date(Date.now() - 1).toISOString();
    expect(await person.export()).toBe('200 ok');
  });
});

describe('a term is refunded while no paid export was taken since its last charge', () => {
  const daysAgo = (days: number) => new Date(Date.now() - days * DAY).toISOString();
  const beforeTheCharge = (minutes: number) => new Date(CHARGED_SEC * 1000 - minutes * 60_000).toISOString();

  it.each([
    { name: 'renewed, with an export since', last: daysAgo(1), answer: '409 already_used' },
    { name: 'renewed, with an export in the period before', last: daysAgo(100), answer: '200 ok' },
    { name: 'renewed, with an export in the hour between the invoice and the charge', last: beforeTheCharge(30), answer: '200 ok' },
    { name: 'never used', last: null, answer: '200 ok' },
  ])('$name: $answer', async ({ last, answer }) => {
    const person = await jane('term', {
      user: { last_paid_export_at: last },
      invoice: { created: CHARGED_SEC - HOUR_SEC, status_transitions: { paid_at: CHARGED_SEC } },
    });
    expect(await person.refund()).toBe(answer);
    expect(person.refunds()).toBe(answer === '200 ok' ? 1 : 0);
  });
});

it('tells an empty pack apart from a refund that is running', async () => {
  const person = await jane('pack', { user: { export_credits: 0 } });
  expect(await person.export()).toBe('409 no_credit');
});
