-- ==========================================================================
-- pgTAP · Glow up unlocks (public.glow_up_unlocks + unlock_glow_up)
-- ==========================================================================
--
-- One pack credit unlocks Glow up on one poster for good. The API spends it
-- through unlock_glow_up() as service_role; a browser only reads.
--
--   * a credit unlocks one poster, and asking again spends nothing more
--   * a second tab or an account deletion at the same moment waits at the
--     buyer's row
--   * no credit, somebody else's poster, an unknown poster or user: nothing
--     is spent and nothing is unlocked
--   * a running Term covers the poster: no credit, no unlock on record, and
--     the Term counts as used for the refund rule
--   * an expired Term falls back to the credit
--   * a signed-in browser reads its own unlocks, and no browser writes any
--   * a deleted poster leaves the record, a deleted account takes it along
--
-- The shape of the function (security definer, search_path, who may call it)
-- is pinned in rpc_definitions_test.sql. It is never called here as anon or
-- authenticated: that crashes the Postgres build CI uses (see ci.yml).
--
-- Run via `npm run db:test` (Docker + `npm run db:start`). Rolls back.
--
-- Fixture ids:
--   jane  91000000-0000-4000-a000-000000000001  (2 credits)
--   john  91000000-0000-4000-a000-000000000002  (no credit)
--   sam   91000000-0000-4000-a000-000000000003  (running Term, 1 credit)
--   alex  91000000-0000-4000-a000-000000000004  (ended Term, 1 credit)
--   Each one's poster has the same last digit: 92000000-…-00000000000N.
--   Jane has a second one, 92000000-…-000000000011. John's is shared.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(37);

-- --------------------------------------------------------------------------
-- Fixtures (as superuser): four people and their posters
-- --------------------------------------------------------------------------
insert into auth.users
  (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
   raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
  u.email, '', now(),
  '{"provider":"email","providers":["email"]}', '{}', false, now(), now()
from (values
  ('91000000-0000-4000-a000-000000000001'::uuid, 'jane.doe@example.com'),
  ('91000000-0000-4000-a000-000000000002'::uuid, 'john.smith@example.com'),
  ('91000000-0000-4000-a000-000000000003'::uuid, 'sam.sample@example.com'),
  ('91000000-0000-4000-a000-000000000004'::uuid, 'alex.example@example.com')
) as u (id, email);

insert into public.posters (id, user_id, is_public) values
  ('92000000-0000-4000-a000-000000000001', '91000000-0000-4000-a000-000000000001', false),
  ('92000000-0000-4000-a000-000000000011', '91000000-0000-4000-a000-000000000001', false),
  ('92000000-0000-4000-a000-000000000002', '91000000-0000-4000-a000-000000000002', true),
  ('92000000-0000-4000-a000-000000000003', '91000000-0000-4000-a000-000000000003', false),
  ('92000000-0000-4000-a000-000000000004', '91000000-0000-4000-a000-000000000004', false);

-- Supabase API grants are environment-owned in some local CLI versions, so
-- the fixture grants what it needs on the older tables. glow_up_unlocks gets
-- nothing here: its rights come from the migration and are under test.
grant select, update on public.users to service_role;
grant select, delete on public.posters to authenticated;

-- --------------------------------------------------------------------------
-- As SERVICE_ROLE (the API). It also seeds the billing columns, which the
-- guard trigger refuses to every other role.
-- --------------------------------------------------------------------------
set local role service_role;

update public.users set export_credits = 2
  where id = '91000000-0000-4000-a000-000000000001';
update public.users
   set plan = 'term', plan_expires_at = now() + interval '1 month', export_credits = 1
  where id = '91000000-0000-4000-a000-000000000003';
update public.users
   set plan = 'term', plan_expires_at = now() - interval '1 day', export_credits = 1
  where id = '91000000-0000-4000-a000-000000000004';

-- 1–3 · a credit unlocks one poster
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000001', '92000000-0000-4000-a000-000000000001')),
  '{"status": "unlocked", "credits": 1}'::jsonb,
  'a credit unlocks Glow up on a poster');
select is(
  (select export_credits from public.users
    where id = '91000000-0000-4000-a000-000000000001'),
  1,
  '...one of the two credits is spent');
select is(
  (select count(*) from public.glow_up_unlocks
    where user_id = '91000000-0000-4000-a000-000000000001'
      and poster_id = '92000000-0000-4000-a000-000000000001'),
  1::bigint,
  '...and the unlock is on record');

-- 4–5 · a double click, a second tab, a retry after a lost answer
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000001', '92000000-0000-4000-a000-000000000001')),
  '{"status": "already", "credits": 1}'::jsonb,
  'a second call for the same poster finds the unlock');
select is(
  (select export_credits from public.users
    where id = '91000000-0000-4000-a000-000000000001'),
  1,
  '...and spends nothing more');

-- 6 · the browser asks for "the unlock of this poster" and expects one row
select throws_ok(
  $q$ insert into public.glow_up_unlocks (user_id, poster_id)
      values ('91000000-0000-4000-a000-000000000001',
              '92000000-0000-4000-a000-000000000001') $q$,
  '23505', null,
  'one poster cannot hold two unlocks');

-- 7 · two tabs at the same moment. Every call begins by locking the buyer's
-- row, so the second one waits there and then finds the unlock. One session
-- cannot wait for itself, so this looks for the lock. John's call stops at
-- its first check, and no earlier call has locked his row. Then the same lock
-- is asked for again: xmax, the row's note of who holds it, stays as it is if
-- the call has that lock, and changes if the lock is missing or weaker. The
-- savepoint gives the second request a number of its own; without it this
-- test would always pass.
select public.unlock_glow_up(
  '91000000-0000-4000-a000-000000000002', '92000000-0000-4000-a000-000000000001');
select set_config('test.held_by', xmax::text, true) from public.users
  where id = '91000000-0000-4000-a000-000000000002';
savepoint ask_again;
select from public.users
  where id = '91000000-0000-4000-a000-000000000002' for update;
select is(
  (select xmax::text from public.users
    where id = '91000000-0000-4000-a000-000000000002'),
  current_setting('test.held_by'),
  'a call locks the buyer''s row before its first check, so a second tab waits');
release savepoint ask_again;

-- 8 · an account deletion at the same moment waits at the buyer's row too.
-- The call's insert then checks user_id against the row it already holds. On
-- auth.users it would wait for the deletion, which is waiting for the call: a
-- deadlock, and one of the two fails.
select fk_ok(
  'public', 'glow_up_unlocks', 'user_id', 'public', 'users', 'id',
  'user_id points at the row a call holds, so no deadlock with an account deletion');

-- 9–10 · nothing left to spend
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000002', '92000000-0000-4000-a000-000000000002')),
  '{"status": "no_credit", "credits": 0}'::jsonb,
  'without a credit the answer is no_credit');
select is(
  (select count(*) from public.glow_up_unlocks
    where user_id = '91000000-0000-4000-a000-000000000002'),
  0::bigint,
  '...and nothing is unlocked');

-- 11 · a Term taken back by hand: the plan says free, the date is still ahead
update public.users set plan_expires_at = now() + interval '1 month'
  where id = '91000000-0000-4000-a000-000000000002';
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000002', '92000000-0000-4000-a000-000000000002')),
  '{"status": "no_credit", "credits": 0}'::jsonb,
  'a free plan is no Term, whatever its date says');

-- 12–16 · posters and people that do not match
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000001', '92000000-0000-4000-a000-000000000002')),
  '{"status": "not_found"}'::jsonb,
  'somebody else''s poster is not found, even a shared one');
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000001', '92000000-0000-4000-a000-0000000000ff')),
  '{"status": "not_found"}'::jsonb,
  'an unknown poster is not found');
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-0000000000ff', '92000000-0000-4000-a000-000000000001')),
  '{"status": "not_found"}'::jsonb,
  'an unknown user is not found');
select is(
  (select export_credits from public.users
    where id = '91000000-0000-4000-a000-000000000001'),
  1,
  '...none of the three spent a credit');
select is(
  (select count(*) from public.glow_up_unlocks
    where user_id = '91000000-0000-4000-a000-000000000001'),
  1::bigint,
  '...or unlocked anything');

-- 17–20 · a running Term covers every poster
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000003', '92000000-0000-4000-a000-000000000003')),
  '{"status": "term", "credits": 1}'::jsonb,
  'a running Term covers the poster');
select is(
  (select export_credits from public.users
    where id = '91000000-0000-4000-a000-000000000003'),
  1,
  '...no credit is spent');
select is(
  (select count(*) from public.glow_up_unlocks
    where user_id = '91000000-0000-4000-a000-000000000003'),
  0::bigint,
  '...no unlock is on record, because it would outlive the Term');
select isnt(
  (select first_paid_export_at from public.users
    where id = '91000000-0000-4000-a000-000000000003'),
  null,
  '...and the Term counts as used, which the refund rule reads');

-- 21 · an expired Term no longer covers anything
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000004', '92000000-0000-4000-a000-000000000004')),
  '{"status": "unlocked", "credits": 0}'::jsonb,
  'after an expired Term the credit is used');

-- 22–23 · that poster, once its owner has a Term again
update public.users set plan_expires_at = now() + interval '1 month'
  where id = '91000000-0000-4000-a000-000000000004';
select is(
  (select public.unlock_glow_up(
    '91000000-0000-4000-a000-000000000004', '92000000-0000-4000-a000-000000000004')),
  '{"status": "already", "credits": 0}'::jsonb,
  'an unlocked poster stays unlocked under a new Term');
select is(
  (select first_paid_export_at from public.users
    where id = '91000000-0000-4000-a000-000000000004'),
  null,
  '...and asking for the unlock counts as no paid export of that Term');

reset role;

-- --------------------------------------------------------------------------
-- 24–26 · Rights on the table: reading for signed-in people, own rows only
-- --------------------------------------------------------------------------
select table_privs_are('public', 'glow_up_unlocks', 'authenticated', array['SELECT'],
  'signed-in browsers may only read glow_up_unlocks');
select table_privs_are('public', 'glow_up_unlocks', 'anon', array[]::name[],
  'browsers without a session have no right on glow_up_unlocks');
select is(
  (select string_agg(format('%s %s %s', policyname, cmd, roles), ', ')
     from pg_policies
    where schemaname = 'public' and tablename = 'glow_up_unlocks'),
  'glow_up_unlocks_select_own SELECT {authenticated}',
  'the only policy is for reading, and for signed-in people');

-- --------------------------------------------------------------------------
-- 27–31 · As Jane's browser (PostgREST-style)
-- --------------------------------------------------------------------------
select set_config(
  'request.jwt.claims',
  '{"sub":"91000000-0000-4000-a000-000000000001","role":"authenticated"}',
  true);
set local role authenticated;

select results_eq(
  $q$ select poster_id from public.glow_up_unlocks $q$,
  $q$ values ('92000000-0000-4000-a000-000000000001'::uuid) $q$,
  'the owner reads their own unlocks and nobody else''s');
select throws_ok(
  $q$ insert into public.glow_up_unlocks (user_id, poster_id)
      values ('91000000-0000-4000-a000-000000000001',
              '92000000-0000-4000-a000-000000000011') $q$,
  '42501', 'permission denied for table glow_up_unlocks',
  'the owner cannot write an unlock for free');
select throws_ok(
  $q$ update public.glow_up_unlocks
         set poster_id = '92000000-0000-4000-a000-000000000011' $q$,
  '42501', 'permission denied for table glow_up_unlocks',
  'the owner cannot move an unlock to another poster');
select throws_ok(
  $q$ delete from public.glow_up_unlocks $q$,
  '42501', 'permission denied for table glow_up_unlocks',
  'the owner cannot remove an unlock');
select lives_ok(
  $q$ delete from public.posters
       where id = '92000000-0000-4000-a000-000000000001' $q$,
  'the owner can delete an unlocked poster');

-- --------------------------------------------------------------------------
-- 32–34 · As a browser without a session
-- --------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select throws_ok(
  $q$ insert into public.glow_up_unlocks (user_id, poster_id)
      values ('91000000-0000-4000-a000-000000000001',
              '92000000-0000-4000-a000-000000000011') $q$,
  '42501', 'permission denied for table glow_up_unlocks',
  'without a session nobody can write an unlock');
select throws_ok(
  $q$ update public.glow_up_unlocks
         set poster_id = '92000000-0000-4000-a000-000000000011' $q$,
  '42501', 'permission denied for table glow_up_unlocks',
  'without a session nobody can move an unlock');
select throws_ok(
  $q$ delete from public.glow_up_unlocks $q$,
  '42501', 'permission denied for table glow_up_unlocks',
  'without a session nobody can remove an unlock');

reset role;
select set_config('request.jwt.claims', null, true);

-- --------------------------------------------------------------------------
-- 35–37 · What stays on record
-- --------------------------------------------------------------------------
select results_eq(
  $q$ select poster_id from public.glow_up_unlocks
       where user_id = '91000000-0000-4000-a000-000000000001' $q$,
  $q$ values (null::uuid) $q$,
  'the deleted poster leaves its unlock behind, without a poster');

-- What the account deletion in the API does (auth.admin.deleteUser).
delete from auth.users where id = '91000000-0000-4000-a000-000000000001';
select is(
  (select count(*) from public.glow_up_unlocks
    where user_id = '91000000-0000-4000-a000-000000000001'),
  0::bigint,
  'deleting the account removes its unlocks');
select is(
  (select count(*) from public.glow_up_unlocks
    where user_id = '91000000-0000-4000-a000-000000000004'),
  1::bigint,
  '...and nobody else''s');

select * from finish();
rollback;
