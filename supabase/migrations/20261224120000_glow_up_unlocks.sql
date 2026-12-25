-- Postr · Glow up: the record of unlocked posters, and the function that
-- spends the credit for one
--
-- One credit of the pack unlocks Glow up on one poster for good. A running
-- Term needs no unlock (docs/features/2026-12-24-glow-up.md).
--
-- A table of its own, because owners may write every column of their
-- posters: a "paid" column there could be set from the browser.

-- =========================================================================
-- Table
-- =========================================================================
create table if not exists public.glow_up_unlocks (
  id          uuid primary key default gen_random_uuid(),
  -- public.users, the row unlock_glow_up() locks. With auth.users, an
  -- account deletion at the same moment ends in a deadlock: it holds that
  -- row and waits for ours.
  user_id     uuid not null references public.users (id) on delete cascade,
  -- Null once the poster is deleted, or the credit was refunded. The row
  -- stays, because it answers "where did my credit go?".
  poster_id   uuid unique references public.posters (id) on delete set null,
  unlocked_at timestamptz not null default now()
);

comment on table public.glow_up_unlocks is
  'One row per poster that a pack credit has unlocked for Glow up, for good. '
  'poster_id is null once that poster is deleted or the credit was refunded. '
  'Written ONLY by the billing API (unlock_glow_up() and refundLedger.ts); '
  'owners read their own rows over RLS.';

-- For the owner's reads and for the cascade when an account is deleted.
create index if not exists glow_up_unlocks_user_id_idx
  on public.glow_up_unlocks (user_id);

-- =========================================================================
-- Rights: a browser may read its own rows, and nothing else
-- =========================================================================
alter table public.glow_up_unlocks enable row level security;

drop policy if exists "glow_up_unlocks_select_own" on public.glow_up_unlocks;
create policy "glow_up_unlocks_select_own"
  on public.glow_up_unlocks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Supabase opens every new table to the browser roles, so all rights go
-- first and only reading comes back.
revoke all on table public.glow_up_unlocks from public, anon, authenticated;
grant select on table public.glow_up_unlocks to authenticated;
grant all on table public.glow_up_unlocks to service_role;

-- =========================================================================
-- unlock_glow_up: one credit for one poster, in one transaction
-- =========================================================================
-- Called by the API with the service_role key. The spend and the stamp go
-- through the functions the PowerPoint export uses, so the billing guard on
-- public.users accepts them for the same reason: the request's role is
-- service_role.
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

  -- The rule of apps/web/src/hooks/usePlan.ts, asked again here: a tab that
  -- was open before the Term began would spend a credit. No unlock is
  -- written, because it would outlive the Term.
  if v_buyer.plan = 'term' and v_buyer.plan_expires_at > now() then
    -- A Term is refunded only while nothing was exported with it.
    perform public.mark_first_paid_export(p_user_id);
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
  'Term covers it), no_credit, or not_found (no such poster on this account, '
  'answered without credits). service_role only (called by the billing API).';

-- Postgres and Supabase give every new function to the browser roles.
revoke execute on function public.unlock_glow_up(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.unlock_glow_up(uuid, uuid) to service_role;
