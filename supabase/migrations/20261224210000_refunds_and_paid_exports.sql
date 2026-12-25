-- Postr · refunds and paid exports settle on the buyer's row
--
-- The refund rule (Terms, section 7.2): a term or a pack goes back in full
-- while nothing was exported with it. This file gives the rule what it reads:
--   1. the day of the latest paid export, beside the day of the first one;
--   2. a short hold on paid exports while Stripe is asked for a refund;
--   3. one function that writes a refund down and takes back what it paid for.
--
-- Apply it before the API that uses it. The API from before works with it too.

-- =========================================================================
-- 1. Two columns on public.users
-- =========================================================================
alter table public.users
  add column if not exists last_paid_export_at timestamptz,
  add column if not exists exports_held_until timestamptz;

comment on column public.users.last_paid_export_at is
  'When the person last took a paid export under a term: a PowerPoint file, '
  'or a PDF with Glow up. The refund rule compares it with the last charge. '
  'Server-owned.';
comment on column public.users.exports_held_until is
  'No paid export before this moment, because Stripe is being asked for a '
  'refund. Null or in the past at all other times. Server-owned.';

-- What is known so far. This runs before the guard below learns the column:
-- the guard refuses everybody but the API.
update public.users
   set last_paid_export_at = first_paid_export_at
 where first_paid_export_at is not null
   and last_paid_export_at is null;

-- The guard of the billing columns, with these two added.
create or replace function public.guard_billing_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if (
        new.plan is distinct from old.plan
     or new.plan_expires_at is distinct from old.plan_expires_at
     or new.stripe_customer_id is distinct from old.stripe_customer_id
     or new.export_credits is distinct from old.export_credits
     or new.stripe_subscription_id is distinct from old.stripe_subscription_id
     or new.subscription_status is distinct from old.subscription_status
     or new.first_paid_export_at is distinct from old.first_paid_export_at
     or new.last_paid_export_at is distinct from old.last_paid_export_at
     or new.exports_held_until is distinct from old.exports_held_until
     or new.review_credits is distinct from old.review_credits
     or new.review_addon is distinct from old.review_addon
     or new.review_addon_subscription_id is distinct from old.review_addon_subscription_id
     )
     and current_setting('role', true) is distinct from 'service_role'
     and (select auth.role()) is distinct from 'service_role'
  then
    raise exception
      'billing columns (plan, plan_expires_at, stripe_customer_id, export_credits, stripe_subscription_id, subscription_status, first_paid_export_at, last_paid_export_at, exports_held_until, review_credits, review_addon, review_addon_subscription_id) are server-owned and cannot be changed by the client';
  end if;
  return new;
end;
$$;

-- =========================================================================
-- 2. Paid exports: each one is on record, and waits while a refund is asked for
-- =========================================================================
-- An export and a refund of the same buyer meet at that buyer's row: the
-- second one waits there, and then reads what the first one wrote.

create or replace function public.mark_paid_export(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  update public.users
     set first_paid_export_at = coalesce(first_paid_export_at, now()),
         last_paid_export_at = now()
   where id = p_user_id
     and (exports_held_until is null or exports_held_until <= now());
  return found;
end;
$$;

comment on function public.mark_paid_export(uuid) is
  'Write down a paid export taken under a term. False, and nothing written, '
  'while a refund is being asked for. service_role only (called by the '
  'billing API).';

-- The name the API used before; it can go once that API is replaced.
create or replace function public.mark_first_paid_export(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  perform public.mark_paid_export(p_user_id);
end;
$$;

comment on function public.mark_first_paid_export(uuid) is
  'The former name of mark_paid_export(). service_role only.';

create or replace function public.consume_export_credit(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_remaining integer;
begin
  update public.users
     set export_credits = export_credits - 1
   where id = p_user_id
     and export_credits > 0
     and (exports_held_until is null or exports_held_until <= now())
  returning export_credits into v_remaining;

  -- NULL when no row was updated — the caller treats that as "no credit
  -- available".
  return v_remaining;
end;
$$;

comment on function public.consume_export_credit(uuid) is
  'Atomically spend one export credit for a user; returns the new balance, '
  'or NULL if there is none or a refund is being asked for. service_role '
  'only (called by the billing API).';

create or replace function public.unlock_glow_up(
  p_user_id uuid,
  p_poster_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_buyer public.users%rowtype;
  v_credits_left integer;
begin
  -- The buyer's row is locked before anything else is read: a double click
  -- or a second tab waits here, and then finds the first call's unlock.
  select * into v_buyer from public.users where id = p_user_id for update;

  -- An unknown user owns no poster, so this answers for both.
  if not exists (
    select 1 from public.posters
     where id = p_poster_id and user_id = p_user_id
  ) then
    return jsonb_build_object('status', 'not_found');
  end if;

  if exists (
    select 1 from public.glow_up_unlocks where poster_id = p_poster_id
  ) then
    return jsonb_build_object(
      'status', 'already', 'credits', v_buyer.export_credits);
  end if;

  if v_buyer.exports_held_until > now() then
    return jsonb_build_object('status', 'refund_running');
  end if;

  -- The rule of apps/web/src/hooks/usePlan.ts, asked again here: a tab that
  -- was open before the Term began would spend a credit. No unlock is
  -- written, because it would outlive the Term.
  if v_buyer.plan = 'term' and v_buyer.plan_expires_at > now() then
    -- A Term is refunded only while nothing was exported with it.
    perform public.mark_paid_export(p_user_id);
    return jsonb_build_object(
      'status', 'term', 'credits', v_buyer.export_credits);
  end if;

  v_credits_left := public.consume_export_credit(p_user_id);
  if v_credits_left is null then
    return jsonb_build_object('status', 'no_credit', 'credits', 0);
  end if;

  insert into public.glow_up_unlocks (user_id, poster_id)
  values (p_user_id, p_poster_id);
  return jsonb_build_object('status', 'unlocked', 'credits', v_credits_left);
end;
$$;

comment on function public.unlock_glow_up(uuid, uuid) is
  'Unlock Glow up on one of the user''s own posters for one export credit. '
  'Returns {"status", "credits"}, credits being the balance afterwards: '
  'unlocked (one credit spent), already (unlocked before), term (the running '
  'Term covers it), no_credit, or, answered without credits, refund_running '
  '(a refund is being asked for) and not_found (no such poster on this '
  'account). service_role only (called by the billing API).';

-- =========================================================================
-- 3. record_refund: one refund on record, with everything it takes back
-- =========================================================================
-- In one transaction, so a refund that is on record has always taken effect,
-- and one whose effect failed is tried again.
create or replace function public.record_refund(
  p_refund_id text,
  p_user_id uuid,
  p_kind text,
  p_amount_cents integer,
  p_credits integer,
  p_session_id text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_is_new boolean;
  v_spent integer;
begin
  -- The gate: our own button and Stripe's event tell of the same refund, and
  -- the refund's id lets one of them through.
  insert into public.billing_refunds
    (stripe_refund_id, user_id, kind, amount_cents, credits_revoked, session_id)
  values
    (p_refund_id, p_user_id, p_kind, p_amount_cents, p_credits, p_session_id)
  on conflict (stripe_refund_id) do nothing;
  v_is_new := found;

  if v_is_new and p_kind = 'term' then
    -- stripe_subscription_id stays, so that later events of that
    -- subscription still find this row.
    update public.users
       set plan = 'free',
           plan_expires_at = now(),
           subscription_status = 'canceled'
     where id = p_user_id;
  end if;

  if v_is_new and p_kind = 'pack' then
    -- Credits that were spent are not there to take back: Glow up is locked
    -- again on as many posters, the last ones unlocked since this pack was
    -- bought. Earlier ones were paid with an earlier pack. The rows stay
    -- without their poster, as the record of where the credits went.
    v_spent := p_credits - public.revoke_export_credits(p_user_id, p_credits);
    update public.glow_up_unlocks
       set poster_id = null
     where id in (
       select unlock.id
         from public.glow_up_unlocks unlock
         join public.billing_fulfilled_sessions pack
           on pack.session_id = p_session_id
        where unlock.user_id = p_user_id
          and unlock.unlocked_at >= pack.fulfilled_at
        order by unlock.unlocked_at desc
        limit v_spent
     );
  end if;

  -- The refund is settled, so exports wait no longer.
  update public.users set exports_held_until = null where id = p_user_id;
  return v_is_new;
end;
$$;

comment on function public.record_refund(text, uuid, text, integer, integer, text) is
  'Write a Stripe refund down and take back what it paid for, in one '
  'transaction: the term ends, or the credits of the pack go and the posters '
  'they unlocked are locked again. True the first time, false when the '
  'refund was on record already. service_role only (called by the billing API).';

-- Postgres and Supabase give every new function to the browser roles.
revoke execute on function public.mark_paid_export(uuid)
  from public, anon, authenticated;
grant execute on function public.mark_paid_export(uuid) to service_role;
revoke execute on function public.record_refund(text, uuid, text, integer, integer, text)
  from public, anon, authenticated;
grant execute on function public.record_refund(text, uuid, text, integer, integer, text)
  to service_role;
