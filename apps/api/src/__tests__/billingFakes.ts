/**
 * The played database and the played Stripe of the billing tests.
 *
 * `memorySupabase` keeps the tables that refunds and disputes touch, with real filters and
 * unique keys, so a write that matches no row shows. `stripeFake` answers in
 * the shapes of our pinned API version and records every call. What the
 * database functions do by themselves is tested in supabase/tests; here they
 * do as much as the API's answers depend on.
 */
import express from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import { createBillingRouter, createBillingWebhookRouter } from '../billing.js';

export const DAY = 24 * 60 * 60 * 1000;
export const NOW_SEC = Math.floor(Date.now() / 1000);

export type Row = Record<string, unknown>;

/**
 * In-memory Supabase: real row filtering, UNIQUE on
 * billing_fulfilled_sessions.session_id, and the database functions of paid
 * exports, refunds and disputes. Every write is observable through `tables`,
 * every function call through `rpcs`.
 */
export function memorySupabase(seed: {
  users?: Row[];
  billing_refunds?: Row[];
  billing_fulfilled_sessions?: Row[];
  billing_disputes?: Row[];
}) {
  const tables: Record<string, Row[]> = {
    users: seed.users ?? [],
    billing_refunds: seed.billing_refunds ?? [],
    billing_fulfilled_sessions: seed.billing_fulfilled_sessions ?? [],
    billing_disputes: seed.billing_disputes ?? [],
  };
  const rpcs: Array<{ fn: string; args: Row }> = [];
  const uniqueKeys: Record<string, string> = { billing_fulfilled_sessions: 'session_id' };

  /** The plan lasts at least as long as the time that won disputes gave back. */
  const keepReturnedTerm = (user: Row) => {
    const ends = tables.billing_disputes!
      .filter((each) => each.user_id === user.id && Date.parse(each.term_returned_until as string) > Date.now())
      .map((each) => each.term_returned_until as string);
    if (ends.length > 0) Object.assign(user, { plan: 'term', plan_expires_at: [...ends, user.plan_expires_at as string].sort().at(-1) });
  };
  const isHeld = (user?: Row) => ((user?.exports_held_until as string) ?? '') > new Date().toISOString();
  const functions: Record<string, (args: Row, user?: Row) => unknown> = {
    consume_export_credit(_args, user) {
      if (!user || isHeld(user) || !((user.export_credits as number) > 0)) return null;
      user.export_credits = (user.export_credits as number) - 1;
      return user.export_credits;
    },
    mark_paid_export(_args, user) {
      if (!user || isHeld(user)) return false;
      user.last_paid_export_at = new Date().toISOString();
      return true;
    },
    fulfill_pack(args, user) {
      const sessions = tables.billing_fulfilled_sessions!;
      if (sessions.some((each) => each.session_id === args.p_session_id)) return false;
      if (!user) throw new Error(`no account ${String(args.p_user_id)}`);
      sessions.push({ session_id: args.p_session_id, user_id: args.p_user_id, credits_granted: args.p_credits, fulfilled_at: new Date().toISOString() });
      user.export_credits = (user.export_credits as number) + (args.p_credits as number);
      user.stripe_customer_id = args.p_customer_id ?? user.stripe_customer_id;
      return true;
    },
    record_refund(args, user) {
      const isNew = !tables.billing_refunds!.some((r) => r.stripe_refund_id === args.p_refund_id);
      if (isNew) {
        tables.billing_refunds!.push({
          stripe_refund_id: args.p_refund_id, user_id: args.p_user_id, kind: args.p_kind,
          amount_cents: args.p_amount_cents, credits_revoked: args.p_credits, session_id: args.p_session_id,
        });
      }
      if (user && isNew && args.p_kind === 'term') {
        Object.assign(user, { plan: 'free', plan_expires_at: new Date().toISOString(), subscription_status: 'canceled' });
      }
      if (user && isNew && args.p_kind === 'pack') {
        user.export_credits = Math.max(0, (user.export_credits as number) - (args.p_credits as number));
      }
      if (user) user.exports_held_until = null;
      return isNew;
    },
    /** One dispute per payment, no posters, and no time goes by while it runs. */
    record_dispute(args, user) {
      if (!user) return false;
      const states = ['needs_response', 'under_review', 'lost', 'won'];
      const disputes = tables.billing_disputes!;
      if (!disputes.some((each) => each.dispute_id === args.p_dispute_id)) {
        disputes.push({
          dispute_id: args.p_dispute_id, status: args.p_status, user_id: args.p_user_id, payment_intent_id: args.p_payment_intent_id,
          kind: args.p_kind, subscription_id: args.p_subscription_id, session_id: args.p_session_id,
          paused_at: null, returned_at: null, term_end: null, term_returned_until: null, credits: 0,
        });
      }
      const dispute = disputes.find((each) => each.dispute_id === args.p_dispute_id)!;
      if (states.indexOf(args.p_status as string) > states.indexOf(dispute.status as string)) dispute.status = args.p_status;
      const isPaused = dispute.status !== 'won';
      const now = new Date().toISOString();
      if (isPaused && !dispute.paused_at) {
        const runs = user.plan === 'term' && user.stripe_subscription_id === dispute.subscription_id;
        const credits = dispute.kind === 'pack' ? Math.min(3, user.export_credits as number) : 0;
        Object.assign(dispute, { paused_at: now, term_end: runs ? user.plan_expires_at : null, credits });
        user.export_credits = (user.export_credits as number) - credits;
        if (runs) Object.assign(user, { plan: 'free', plan_expires_at: now, subscription_status: 'canceled' });
      } else if (!isPaused && dispute.paused_at && !dispute.returned_at) {
        Object.assign(dispute, { returned_at: now, term_returned_until: dispute.term_end });
        user.export_credits = (user.export_credits as number) + (dispute.credits as number);
        keepReturnedTerm(user);
      }
      return isPaused;
    },
    end_subscription(args, user) {
      if (!user || user.stripe_subscription_id !== args.p_subscription_id) return null;
      Object.assign(user, { plan: 'free', plan_expires_at: new Date().toISOString(), subscription_status: args.p_status });
      keepReturnedTerm(user);
      return null;
    },
  };

  function query(table: string, mode: 'select' | 'update', payload?: Row) {
    const preds: Array<(r: Row) => boolean> = [];
    let answersRows = mode === 'select';
    const orders: Array<{ col: string; asc: boolean }> = [];
    let most = Infinity;
    const rows = () => {
      const matched = tables[table]!.filter((r) => preds.every((p) => p(r)));
      if (orders.length === 0) return matched;
      return [...matched].sort((a, b) => {
        for (const o of orders) {
          const av = a[o.col] as string | number;
          const bv = b[o.col] as string | number;
          if (av === bv) continue;
          const cmp = av < bv ? -1 : 1;
          return o.asc ? cmp : -cmp;
        }
        return 0;
      });
    };
    const run = () => {
      const matched = rows().slice(0, most);
      if (mode === 'update') {
        matched.forEach((r) => Object.assign(r, payload));
      }
      if (!answersRows) return { data: null, error: null };
      return { data: matched.map((r) => ({ ...r })), error: null };
    };
    const builder = {
      eq(col: string, v: unknown) { preds.push((r) => r[col] === v); return builder; },
      gt(col: string, v: number) { preds.push((r) => (r[col] as number) > v); return builder; },
      gte(col: string, v: string) { preds.push((r) => (r[col] as string) >= v); return builder; },
      in(col: string, vs: unknown[]) { preds.push((r) => vs.includes(r[col])); return builder; },
      /** `col.is.null,col.lt."value"`: any of them. */
      or(conditions: string) {
        const tests = conditions.split(',').map((each) => {
          const [, col, op, value] = /^(\w+)\.(is|lt)\."?([^"]*)"?$/.exec(each)!;
          return (r: Row) => (op === 'is' ? r[col!] == null : r[col!] != null && (r[col!] as string) < value!);
        });
        preds.push((r) => tests.some((test) => test(r)));
        return builder;
      },
      select() { answersRows = true; return builder; },
      limit(count: number) { most = count; return builder; },
      not(col: string, _op: string, v: unknown) { preds.push((r) => r[col] !== v); return builder; },
      is(col: string, v: null) { preds.push((r) => (r[col] ?? null) === v); return builder; },
      match(f: Row) { Object.entries(f).forEach(([c, v]) => preds.push((r) => r[c] === v)); return builder; },
      order(col: string, opts?: { ascending?: boolean }) {
        orders.push({ col, asc: opts?.ascending !== false });
        return builder;
      },
      maybeSingle: async () => {
        const res = run();
        const data = Array.isArray(res.data) ? res.data[0] ?? null : null;
        return { data, error: null };
      },
      single: async () => {
        const res = run();
        return { data: Array.isArray(res.data) ? res.data[0] ?? null : null, error: null };
      },
      then(resolve: (v: unknown) => void, reject?: (e: unknown) => void) {
        return Promise.resolve(run()).then(resolve, reject);
      },
    };
    return builder;
  }

  const client = {
    from(table: string) {
      if (!tables[table]) throw new Error(`unexpected table ${table}`);
      return {
        select: () => query(table, 'select'),
        update: (payload: Row) => query(table, 'update', payload),
        insert: async (row: Row) => {
          const key = uniqueKeys[table];
          if (key && tables[table]!.some((r) => r[key] === row[key])) {
            return { error: { message: `duplicate key value violates unique constraint "${table}_${key}_key"` } };
          }
          tables[table]!.push({ ...row });
          return { error: null };
        },
      };
    },
    async rpc(fn: string, args: Row) {
      rpcs.push({ fn, args });
      const user = tables.users!.find((u) => u.id === args.p_user_id);
      if (!functions[fn]) throw new Error(`unexpected function ${fn}`);
      return { data: functions[fn]!(args, user), error: null };
    },
  } as unknown as SupabaseClient;

  return { client, tables, rpcs };
}

/** A Basil-shaped invoice: payments[] + parent.subscription_details. */
export function basilInvoice(over: Partial<Record<string, unknown>> = {}): Stripe.Invoice {
  return {
    id: 'in_1',
    object: 'invoice',
    created: NOW_SEC - 3 * 24 * 60 * 60,
    amount_paid: 1899,
    customer: 'cus_1',
    parent: {
      type: 'subscription_details',
      quote_details: null,
      subscription_details: { subscription: 'sub_1', metadata: {} },
    },
    payments: {
      object: 'list',
      has_more: false,
      url: '/v1/invoices/in_1/payments',
      data: [
        {
          id: 'inpay_1',
          object: 'invoice_payment',
          invoice: 'in_1',
          status: 'paid',
          payment: {
            type: 'payment_intent',
            payment_intent: { id: 'pi_1', object: 'payment_intent' },
          },
        },
      ],
    },
    ...over,
  } as unknown as Stripe.Invoice;
}

export interface StripeFakeOpts {
  subscription?: Record<string, unknown>;
  /** What subscriptions.cancel does: resolve, or throw (then retrieve reports `statusAfterCancelError`). */
  cancelThrows?: boolean;
  statusAfterCancelError?: string;
  refundAmount?: number | undefined;
  refundsByCharge?: Array<Stripe.Refund | Record<string, unknown>>;
  invoiceForPaymentIntent?: Record<string, Stripe.Invoice | null>;
  invoicePaymentsForInvoice?: Record<string, Array<Record<string, unknown>>>;
  sessionsForPaymentIntent?: Record<string, Array<Record<string, unknown>>>;
  /** checkout.sessions.retrieve(id).payment_intent — defaults to 'pi_pack'. */
  paymentIntentBySession?: Record<string, string>;
  charge?: Record<string, unknown>;
}

/** A recording Stripe fake covering the refund + reconcile surface. */
export function stripeFake(opts: StripeFakeOpts = {}) {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  const rec = (method: string, ...args: unknown[]) => calls.push({ method, args });
  const subState = { status: 'active', ...opts.subscription };
  const stripe = {
    subscriptions: {
      retrieve: async (id: string, params?: unknown) => {
        rec('subscriptions.retrieve', id, params);
        return { id, customer: 'cus_1', items: { data: [{ current_period_end: NOW_SEC + 100 * 86400 }] }, ...subState };
      },
      cancel: async (id: string, params?: unknown) => {
        rec('subscriptions.cancel', id, params);
        if (opts.cancelThrows) {
          subState.status = opts.statusAfterCancelError ?? 'canceled';
          throw new Error('No such subscription / already canceled');
        }
        subState.status = 'canceled';
        return { id, status: 'canceled' };
      },
    },
    refunds: {
      create: async (params: Record<string, unknown>, options?: unknown) => {
        rec('refunds.create', params, options);
        const amount = 'refundAmount' in opts ? opts.refundAmount : (params.amount as number | undefined) ?? 1899;
        return { id: 're_1', ...(amount === undefined ? {} : { amount }), status: 'succeeded' };
      },
      list: async (params: unknown) => {
        rec('refunds.list', params);
        return { data: opts.refundsByCharge ?? [] };
      },
    },
    invoicePayments: {
      list: async (params: { invoice?: string; payment?: { payment_intent?: string } }) => {
        rec('invoicePayments.list', params);
        if (params.invoice) return { data: opts.invoicePaymentsForInvoice?.[params.invoice] ?? [] };
        const pi = params.payment?.payment_intent ?? '';
        const invoice = opts.invoiceForPaymentIntent?.[pi] ?? null;
        return { data: invoice ? [{ id: 'inpay_x', invoice, payment: { type: 'payment_intent', payment_intent: pi } }] : [] };
      },
    },
    charges: {
      retrieve: async (id: string) => {
        rec('charges.retrieve', id);
        return { id, customer: 'cus_1', payment_intent: 'pi_1', ...opts.charge };
      },
    },
    checkout: {
      sessions: {
        list: async (params: { payment_intent?: string }) => {
          rec('checkout.sessions.list', params);
          return { data: opts.sessionsForPaymentIntent?.[params.payment_intent ?? ''] ?? [] };
        },
        retrieve: async (id: string) => {
          rec('checkout.sessions.retrieve', id);
          return { id, payment_intent: opts.paymentIntentBySession?.[id] ?? 'pi_pack', amount_total: 999 };
        },
      },
    },
    webhooks: { constructEvent: (body: Buffer) => JSON.parse(body.toString()) },
  } as unknown as Stripe;
  const find = (method: string) => calls.filter((c) => c.method === method);
  return { stripe, calls, find, subState };
}

export function termUser(over: Row = {}): Row {
  return {
    id: 'user-1',
    plan: 'term',
    plan_expires_at: new Date(Date.now() + 100 * DAY).toISOString(),
    subscription_status: 'active',
    stripe_subscription_id: 'sub_1',
    stripe_customer_id: 'cus_1',
    last_paid_export_at: null,
    export_credits: 3,
    ...over,
  };
}

export function packUser(over: Row = {}): Row {
  return termUser({ plan: 'free', stripe_subscription_id: null, subscription_status: null, ...over });
}

export function packSession(sessionId: string, fulfilledAt: string, over: Row = {}): Row {
  return { session_id: sessionId, user_id: 'user-1', credits_granted: 3, fulfilled_at: fulfilledAt, ...over };
}

/** The billing routes for the signed-in Jane, over a played database and Stripe. */
export function billingApp(db: ReturnType<typeof memorySupabase>, stripe: Stripe): express.Express {
  const auth = {
    getUser: async () => ({
      data: { user: { id: 'user-1', email: 'jane.doe@example.com', is_anonymous: false } },
      error: null,
    }),
  };
  const supabase = Object.assign(db.client, { auth }) as SupabaseClient;
  const app = express();
  app.use(express.json());
  app.use(createBillingRouter({ getStripe: () => stripe, getSupabaseAdmin: () => supabase }));
  return app;
}

/** The route that Stripe's events reach, over the same played database and Stripe. */
export function webhookApp(db: ReturnType<typeof memorySupabase>, stripe: Stripe): express.Express {
  const app = express();
  app.use(createBillingWebhookRouter({ getStripe: () => stripe, getSupabaseAdmin: () => db.client }));
  return app;
}
