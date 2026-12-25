-- Postr · a disputed payment pauses what it bought
--
-- When a buyer's bank opens a dispute about a payment, what that payment
-- bought is paused:
--   a term ends now (the API cancels its subscription as well, so nobody is
--     charged again while they dispute);
--   of a pack, the credits that are left go, and the posters unlocked with
--     its spent credits lock again, as after a refund.
-- A won dispute gives exactly this back, a term with the time it had left.
-- After a lost one it stays taken.
--
-- Here:
--   1. a mark on each unlock whose credit was taken back
--   2. a row per dispute, which remembers what was paused
--   3. two functions that the billing webhook calls: record_dispute() with
--      every event of a dispute, and end_subscription() when a subscription
--      has ended; with the steps inside them
--   4. record_refund() once more: a payment that is refunded and disputed is
--      taken back once
--
-- Apply it before the API that uses it. The API from before works with it too.

-- =========================================================================
-- 1. Unlocks whose credit was taken back
-- =========================================================================
alter table public.glow_up_unlocks
  add column if not exists taken_back_at timestamptz;

comment on column public.glow_up_unlocks.taken_back_at is
  'When a refund or a disputed payment took back the credit behind this '
  'unlock. Its poster is locked since then, and the next refund or dispute '
  'passes over the row. Null for every other row.';
comment on table public.glow_up_unlocks is
  'One row per poster that a pack credit has unlocked for Glow up, for good. '
  'poster_id is null once that poster is deleted or the credit was taken '
  'back. Written ONLY by the billing API (unlock_glow_up(), record_refund() '
  'and record_dispute()); owners read their own rows over RLS.';

-- =========================================================================
-- 2. The disputes
-- =========================================================================
create table if not exists public.billing_disputes (
  dispute_id          text primary key,
  -- public.users, the row that record_dispute() locks (as glow_up_unlocks).
  user_id             uuid not null references public.users (id) on delete cascade,
  payment_intent_id   text not null,
  kind                text not null,
  subscription_id     text,
  session_id          text,
  status              text not null,
  paused_at           timestamptz,
  returned_at         timestamptz,
  term_end            timestamptz,
  term_returned_until timestamptz,
  credits             integer not null default 0,
  unlock_ids          uuid[] not null default '{}',
  poster_ids          uuid[] not null default '{}',
  created_at          timestamptz not null default now(),
  constraint billing_disputes_purchase_check check (
    (kind = 'term' and subscription_id is not null and session_id is null)
    or (kind = 'pack' and session_id is not null and subscription_id is null)
  ),
  constraint billing_disputes_status_check
    check (status in ('needs_response', 'under_review', 'lost', 'won'))
);

comment on table public.billing_disputes is
  'One row per dispute a buyer''s bank opened about a term or a pack, with '
  'what was paused for it. Written ONLY by record_dispute() and '
  'record_refund(). No browser reads it.';
comment on column public.billing_disputes.status is
  'The furthest state any event has told: needs_response, under_review, '
  'lost, won.';
comment on column public.billing_disputes.paused_at is
  'When the purchase was taken for this dispute. Null when another dispute '
  'about the same payment had taken it already, or when the win came first.';
comment on column public.billing_disputes.returned_at is
  'When the purchase was given back.';
comment on column public.billing_disputes.term_end is
  'The end the term had when it was paused. Null when no term ran, or its '
  'payment was refunded since.';
comment on column public.billing_disputes.term_returned_until is
  'The end of the time a win gave back. The plan lasts at least until then, '
  'whatever happens to a subscription.';
comment on column public.billing_disputes.credits is
  'The credits taken from the balance, which a win gives back.';
comment on column public.billing_disputes.unlock_ids is
  'The unlocks a win brings back, the last one first; poster_ids names the '
  'poster of each.';

-- A payment is paused once at a time, whatever happens around it.
create unique index if not exists billing_disputes_one_pause_idx
  on public.billing_disputes (payment_intent_id)
  where paused_at is not null and returned_at is null;
create index if not exists billing_disputes_payment_intent_id_idx
  on public.billing_disputes (payment_intent_id);
create index if not exists billing_disputes_user_id_idx
  on public.billing_disputes (user_id);

-- Supabase opens every new table to the browser roles: all of that goes.
alter table public.billing_disputes enable row level security;
revoke all on table public.billing_disputes from public, anon, authenticated;
grant all on table public.billing_disputes to service_role;

-- =========================================================================
-- 3. The two functions of the webhook, and the steps inside them
-- =========================================================================

-- A won dispute gives time back that is paid for, whatever subscription ran
-- before, runs beside it or ends later. This writes that rule to the plan.
create or replace function public.keep_returned_term(p_user_id uuid)
returns void
language sql
set search_path = public, pg_catalog
as $$
  update public.users
     set plan = 'term',
         plan_expires_at = greatest(plan_expires_at, returned.until)
    from (select max(term_returned_until) as until
            from public.billing_disputes
           where user_id = p_user_id) returned
   where id = p_user_id
     and returned.until > now()
$$;

comment on function public.keep_returned_term(uuid) is
  'A step of the functions that end a term or give it back: the plan lasts '
  'at least as long as the time that won disputes gave back.';

create or replace function public.end_subscription(
  p_user_id uuid,
  p_subscription_id text,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  -- Only the subscription on record: an event about a former one leaves the
  -- term that runs now.
  update public.users
     set plan = 'free',
         plan_expires_at = now(),
         subscription_status = p_status
   where id = p_user_id
     and stripe_subscription_id = p_subscription_id;
  -- In the same transaction, so that nobody ever reads the plan without it.
  perform public.keep_returned_term(p_user_id);
end;
$$;

comment on function public.end_subscription(uuid, text, text) is
  'Stripe tells that a subscription is over: its term ends now, and time that '
  'a won dispute gave back runs on. service_role only (called by the billing '
  'webhook).';

create or replace function public.end_term(p_user_id uuid)
returns void
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  -- Time that a win gave back for this very subscription ends with it.
  update public.billing_disputes dispute
     set term_returned_until = null
    from public.users buyer
   where buyer.id = p_user_id
     and dispute.user_id = buyer.id
     and dispute.subscription_id = buyer.stripe_subscription_id;

  -- stripe_subscription_id stays, so that later events of that
  -- subscription still find this row.
  update public.users
     set plan = 'free',
         plan_expires_at = now(),
         subscription_status = 'canceled'
   where id = p_user_id;
  -- Time given back for another subscription runs on.
  perform public.keep_returned_term(p_user_id);
end;
$$;

comment on function public.end_term(uuid) is
  'A step of record_refund() and record_dispute(): the term of the '
  'subscription on record ends now.';

create or replace function public.pause_term(p_dispute_id text)
returns void
language plpgsql
set search_path = public, pg_catalog
as $$
declare
  v_buyer uuid;
  v_end timestamptz;
begin
  -- Only a term that runs now and that this very subscription pays for.
  select buyer.id, buyer.plan_expires_at
    into v_buyer, v_end
    from public.billing_disputes dispute
    join public.users buyer
      on buyer.id = dispute.user_id
     and buyer.stripe_subscription_id = dispute.subscription_id
   where dispute.dispute_id = p_dispute_id
     and buyer.plan = 'term'
     and buyer.plan_expires_at > now();

  update public.billing_disputes
     set paused_at = now(), term_end = v_end
   where dispute_id = p_dispute_id;
  if v_end is not null then
    perform public.end_term(v_buyer);
  end if;
end;
$$;

comment on function public.pause_term(text) is
  'A step of record_dispute(): ends the term and remembers its end.';

-- Takes a pack back, or `p_most` of its credits: first what is left of it in
-- the balance, then the posters that its spent credits unlocked. A dispute
-- and a refund both do it this way. `p_refund_id` is the refund that asks: it
-- is on record by now, and its own credits still count as the pack's.
create or replace function public.take_from_pack(
  p_session_id text,
  p_most integer default null,
  p_refund_id text default null
)
returns table (taken_credits integer, taken_unlock_ids uuid[], taken_poster_ids uuid[])
language plpgsql
set search_path = public, pg_catalog
as $$
declare
  v_buyer uuid;
  v_balance integer;
  v_credits integer;         -- what to take: at most what the pack stands for, refunds taken off
  v_bought_at timestamptz;
  v_newer_credits integer;   -- what all the packs bought after it stand for
  v_newer_since timestamptz; -- when the first of those was bought
  v_newer_posters integer;
begin
  select buyer.id, buyer.export_credits
    into v_buyer, v_balance
    from public.billing_fulfilled_sessions sold
    join public.users buyer on buyer.id = sold.user_id
   where sold.session_id = p_session_id;

  -- A pack that a dispute has paused already is out of the balance.
  with pack as (
    select sold.session_id, sold.fulfilled_at,
           greatest(sold.credits_granted - coalesce(sum(refund.credits_revoked), 0), 0) as credits
      from public.billing_fulfilled_sessions sold
      left join public.billing_refunds refund
        on refund.session_id = sold.session_id
       and refund.stripe_refund_id is distinct from p_refund_id
     where sold.user_id = v_buyer
       and not exists (
         select 1 from public.billing_disputes other
          where other.session_id = sold.session_id
            and other.paused_at is not null
            and other.returned_at is null)
     group by sold.session_id
  )
  select least(p_most, this.credits), this.fulfilled_at,
         coalesce(sum(newer.credits), 0), min(newer.fulfilled_at)
    into strict v_credits, v_bought_at, v_newer_credits, v_newer_since
    from pack this
    left join pack newer
      on newer.fulfilled_at > this.fulfilled_at
     and newer.credits > 0
   where this.session_id = p_session_id
   group by this.credits, this.fulfilled_at;

  -- The balance is one number for all packs, so one rule tells them apart:
  -- the oldest credits are spent first. What the newer packs can still
  -- cover is theirs, and the rest of the balance belongs to this pack.
  taken_credits := least(v_credits, greatest(v_balance - v_newer_credits, 0));
  -- By the same rule the newer packs paid for the posters unlocked last, as
  -- many as they have credits spent.
  select least(greatest(v_newer_credits - v_balance, 0), count(*))
    into v_newer_posters
    from public.glow_up_unlocks
   where user_id = v_buyer
     and taken_back_at is null
     and unlocked_at >= v_newer_since;

  update public.users set export_credits = export_credits - taken_credits where id = v_buyer;

  -- This pack's spent credits: the posters before those lock again. The rows
  -- stay without their poster, as the record of where the credits went.
  with last_unlocked as (
    select id, poster_id, unlocked_at
      from public.glow_up_unlocks
     where user_id = v_buyer
       and taken_back_at is null
       and unlocked_at >= v_bought_at
     order by unlocked_at desc, id
    offset v_newer_posters
     limit v_credits - taken_credits
  ), locked as (
    update public.glow_up_unlocks unlock
       set poster_id = null, taken_back_at = now()
      from last_unlocked
     where unlock.id = last_unlocked.id
  )
  select array(select id from last_unlocked order by unlocked_at desc, id),
         array(select poster_id from last_unlocked order by unlocked_at desc, id)
    into taken_unlock_ids, taken_poster_ids;
  return next;
end;
$$;

comment on function public.take_from_pack(text, integer, text) is
  'A step of record_dispute() and record_refund(): takes the credits a pack '
  'has left, locks the posters its spent credits unlocked, and answers both.';

create or replace function public.pause_pack(p_dispute_id text)
returns void
language plpgsql
set search_path = public, pg_catalog
as $$
declare
  v_session text;
  v_taken record;
begin
  select session_id into v_session from public.billing_disputes where dispute_id = p_dispute_id;
  select * into v_taken from public.take_from_pack(v_session);
  update public.billing_disputes
     set paused_at = now(),
         credits = v_taken.taken_credits,
         unlock_ids = v_taken.taken_unlock_ids,
         poster_ids = v_taken.taken_poster_ids
   where dispute_id = p_dispute_id;
end;
$$;

comment on function public.pause_pack(text) is
  'A step of record_dispute(): takes the pack back and remembers what it took.';

create or replace function public.return_purchase(p_dispute_id text)
returns void
language plpgsql
set search_path = public, pg_catalog
as $$
declare
  v_paused public.billing_disputes%rowtype;
  v_unlocked_again integer;
begin
  -- The time that a term had left starts again now. A term bought meanwhile
  -- stays as it is; of the two ends, the later one counts.
  update public.billing_disputes
     set returned_at = now(),
         term_returned_until = greatest(term_end, now() + (term_end - paused_at))
   where dispute_id = p_dispute_id
  returning * into v_paused;
  perform public.keep_returned_term(v_paused.user_id);

  -- Each poster unlocks again. One that was deleted meanwhile is gone, and
  -- for one unlocked meanwhile with another credit, the first credit returns.
  with held as (
    select pair.unlock_id, poster.id as poster_id,
           exists (select 1 from public.glow_up_unlocks again
                    where again.poster_id = poster.id) as is_unlocked_again
      from unnest(v_paused.unlock_ids, v_paused.poster_ids) as pair (unlock_id, poster_id)
      left join public.posters poster on poster.id = pair.poster_id
  ), unlocked as (
    update public.glow_up_unlocks unlock
       set poster_id = held.poster_id, taken_back_at = null
      from held
     where unlock.id = held.unlock_id
       and not held.is_unlocked_again
  )
  select count(*) into v_unlocked_again from held where is_unlocked_again;

  update public.users
     set export_credits = export_credits + v_paused.credits + v_unlocked_again
   where id = v_paused.user_id;
end;
$$;

comment on function public.return_purchase(text) is
  'A step of record_dispute(): gives back what a dispute had paused.';

create or replace function public.record_dispute(
  p_dispute_id text,
  p_status text,
  p_user_id uuid,
  p_payment_intent_id text,
  p_kind text,
  p_subscription_id text,
  p_session_id text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  -- Events repeat and come in any order. A dispute moves along this list
  -- only, so the same events end the same way in every order.
  c_states constant text[] := array['needs_response', 'under_review', 'lost', 'won'];
  v_stands boolean;
  v_paused_by text;
begin
  -- The buyer's row first: another event, a refund, an export or an unlock at
  -- the same moment waits here, and then reads what this one wrote.
  perform 1 from public.users where id = p_user_id for update;
  if not found then
    return false; -- The account was deleted, and its purchases with it.
  end if;

  insert into public.billing_disputes as known
    (dispute_id, status, user_id, payment_intent_id, kind, subscription_id, session_id)
  values
    (p_dispute_id, p_status, p_user_id, p_payment_intent_id, p_kind, p_subscription_id, p_session_id)
  on conflict (dispute_id) do update
     set status = excluded.status
   where array_position(c_states, excluded.status) > array_position(c_states, known.status);

  -- One payment can have more than one dispute. What it bought is paused
  -- once, for as long as any of them is open or lost.
  select bool_or(status <> 'won'),
         max(dispute_id) filter (where paused_at is not null and returned_at is null)
    into v_stands, v_paused_by
    from public.billing_disputes
   where payment_intent_id = p_payment_intent_id;

  if v_stands and v_paused_by is null then
    if p_kind = 'term' then
      perform public.pause_term(p_dispute_id);
    else
      perform public.pause_pack(p_dispute_id);
    end if;
  elsif v_paused_by is not null and not v_stands then
    perform public.return_purchase(v_paused_by);
  end if;
  return v_stands;
end;
$$;

comment on function public.record_dispute(text, text, uuid, text, text, text, text) is
  'Write one event of a dispute down: pause what the payment bought when it '
  'opens or is lost, give it back when it is won, in one transaction. True '
  'while the purchase is paused. service_role only (called by the billing '
  'webhook).';

-- =========================================================================
-- 4. record_refund: a payment that is refunded and disputed goes back once
-- =========================================================================
-- As in 20261224210000_refunds_and_paid_exports.sql, with three additions:
-- it locks the buyer's row before it reads, it takes its part out of a pause
-- when a dispute has taken the purchase already, and it marks the unlocks it
-- takes back, so that each one is taken once.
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
  v_paused_by text;
begin
  -- The gate: our own button and Stripe's event tell of the same refund, and
  -- the refund's id lets one of them through.
  insert into public.billing_refunds
    (stripe_refund_id, user_id, kind, amount_cents, credits_revoked, session_id)
  values
    (p_refund_id, p_user_id, p_kind, p_amount_cents, p_credits, p_session_id)
  on conflict (stripe_refund_id) do nothing;
  v_is_new := found;

  -- Then the buyer's row: a dispute of the same payment at this moment
  -- finishes first, and the lines below read what it took.
  perform 1 from public.users where id = p_user_id for update;

  if v_is_new and p_kind = 'term' then
    -- A dispute that pauses this term has nothing left to give back.
    update public.billing_disputes dispute
       set term_end = null
      from public.users buyer
     where buyer.id = p_user_id
       and dispute.user_id = buyer.id
       and dispute.subscription_id = buyer.stripe_subscription_id
       and dispute.returned_at is null;
    perform public.end_term(p_user_id);
  end if;

  if v_is_new and p_kind = 'pack' then
    select dispute_id into v_paused_by
      from public.billing_disputes
     where session_id = p_session_id
       and paused_at is not null
       and returned_at is null;
  end if;

  if v_paused_by is not null then
    -- A dispute has taken this pack already. The refund takes its part out of
    -- what a win would give back, credits first, and the account stays as it
    -- is: what is there now was bought with another payment.
    update public.billing_disputes
       set credits = greatest(credits - p_credits, 0),
           unlock_ids = unlock_ids[1 + greatest(p_credits - credits, 0):],
           poster_ids = poster_ids[1 + greatest(p_credits - credits, 0):]
     where dispute_id = v_paused_by;
  elsif v_is_new and p_kind = 'pack' then
    perform public.take_from_pack(p_session_id, p_credits, p_refund_id);
  end if;

  -- The refund is settled, so exports wait no longer.
  update public.users set exports_held_until = null where id = p_user_id;
  return v_is_new;
end;
$$;

comment on function public.record_refund(text, uuid, text, integer, integer, text) is
  'Write a Stripe refund down and take back what it paid for, in one '
  'transaction: the term ends, or the credits of the pack go and the posters '
  'they unlocked are locked again. What a dispute has taken already goes out '
  'of that pause instead. True the first time, false when the refund was on '
  'record already. service_role only (called by the billing API).';

-- =========================================================================
-- Rights: Postgres and Supabase give every new function to the browser roles
-- =========================================================================
revoke execute on function public.record_dispute(text, text, uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.record_dispute(text, text, uuid, text, text, text, text)
  to service_role;
revoke execute on function public.end_subscription(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.end_subscription(uuid, text, text)
  to service_role;

-- The steps inside run as the owner of the functions that call them.
revoke execute on function public.keep_returned_term(uuid)
  from public, anon, authenticated, service_role;
revoke execute on function public.end_term(uuid)
  from public, anon, authenticated, service_role;
revoke execute on function public.pause_term(text)
  from public, anon, authenticated, service_role;
revoke execute on function public.take_from_pack(text, integer, text)
  from public, anon, authenticated, service_role;
revoke execute on function public.pause_pack(text)
  from public, anon, authenticated, service_role;
revoke execute on function public.return_purchase(text)
  from public, anon, authenticated, service_role;

revoke execute on function public.record_refund(text, uuid, text, integer, integer, text)
  from public, anon, authenticated;
grant execute on function public.record_refund(text, uuid, text, integer, integer, text)
  to service_role;
