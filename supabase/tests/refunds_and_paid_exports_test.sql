-- ==========================================================================
-- pgTAP · refunds and paid exports: mark_paid_export(), record_refund(), and
-- the hold that both kinds of paid export respect
-- ==========================================================================
--
-- The refund rule (Terms, section 7.2): a term or a pack goes back in full
-- while nothing was exported with it. The API puts exports on hold
-- (users.exports_held_until), asks Stripe, and records the refund.
--
--   * every paid export under a term moves last_paid_export_at
--   * during a hold, a credit, a poster and the term's mark all wait
--   * a hold that ran out holds nothing
--   * a refund of a term ends it, a refund of a pack takes its credits and
--     locks the posters they unlocked; both end the hold
--   * the same refund again changes nothing
--   * a step that fails takes the others back with it
--   * a browser changes none of the columns behind this
--
-- An export and a refund at the same moment need two connections, which this
-- suite does not have. What decides between them is asserted here: each reads
-- the buyer's row in the statement that writes it.
--
-- Run via `npm run db:test` (Docker + `npm run db:start`). Rolls back.
--
-- Fixture ids:
--   jane  94000000-0000-4000-a000-000000000001  (packs)
--   sam   94000000-0000-4000-a000-000000000002  (a running term, subscription sub_sam)
--   john  94000000-0000-4000-a000-000000000003  (somebody else, one unlocked poster)

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(39);

-- --------------------------------------------------------------------------
-- Fixtures and helpers
-- --------------------------------------------------------------------------
insert into auth.users
  (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
   raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
  u.email, '', now(),
  '{"provider":"email","providers":["email"]}', '{}', false, now(), now()
from (values
  ('94000000-0000-4000-a000-000000000001'::uuid, 'jane.doe@example.com'),
  ('94000000-0000-4000-a000-000000000002'::uuid, 'sam.sample@example.com'),
  ('94000000-0000-4000-a000-000000000003'::uuid, 'john.smith@example.com')
) as u (id, email);

insert into public.posters (id, user_id, title) values
  ('95000000-0000-4000-a000-000000000001', '94000000-0000-4000-a000-000000000001', 'reindeer'),
  ('95000000-0000-4000-a000-000000000002', '94000000-0000-4000-a000-000000000002', 'shrimp'),
  ('95000000-0000-4000-a000-000000000003', '94000000-0000-4000-a000-000000000003', 'theirs');

-- Supabase API grants are environment-owned in some local CLI versions, so
-- the fixture grants what it needs on the older tables.
grant select, update on public.users to service_role;
grant select, insert on public.posters to service_role;
grant select, insert, delete on public.billing_fulfilled_sessions to service_role;
grant select, delete on public.billing_refunds to service_role;

create function pg_temp.jane() returns public.users language sql as $$
  select u from public.users u where id = '94000000-0000-4000-a000-000000000001'
$$;
create function pg_temp.sam() returns public.users language sql as $$
  select u from public.users u where id = '94000000-0000-4000-a000-000000000002'
$$;

-- Jane bought a pack in August and one in September, unlocked these posters
-- on these days, and has `p_left` credits. The September pack goes back with
-- `p_refunded` credits. Returns her posters that are still unlocked, and her
-- credits.
create function pg_temp.after_refund(p_left integer, p_refunded integer, p_unlocked jsonb)
returns text language plpgsql as $$
declare
  c_jane constant uuid := '94000000-0000-4000-a000-000000000001';
  v_name text;
  v_day text;
  v_poster uuid;
begin
  delete from public.billing_refunds where user_id = c_jane;
  delete from public.glow_up_unlocks where user_id = c_jane;
  update public.users set export_credits = p_left where id = c_jane;
  for v_name, v_day in select key, value from jsonb_each_text(p_unlocked) loop
    insert into public.posters (user_id, title) values (c_jane, v_name) returning id into v_poster;
    insert into public.glow_up_unlocks (user_id, poster_id, unlocked_at) values (c_jane, v_poster, v_day::timestamptz);
  end loop;
  perform public.record_refund(
    'refund of ' || p_refunded || ' with ' || p_left || ' left, ' || p_unlocked::text, c_jane, 'pack', 333 * p_refunded, p_refunded, 'cs_september');
  return (
    select coalesce(string_agg(p.title, ' and ' order by p.title), 'none')
      from public.glow_up_unlocks u join public.posters p on p.id = u.poster_id
     where u.user_id = c_jane
  ) || ', ' || (pg_temp.jane()).export_credits || ' credits';
end
$$;

-- --------------------------------------------------------------------------
-- As SERVICE_ROLE (the API)
-- --------------------------------------------------------------------------
set local role service_role;

update public.users
   set plan = 'term', plan_expires_at = now() + interval '1 month',
       subscription_status = 'active', stripe_subscription_id = 'sub_sam'
 where id = '94000000-0000-4000-a000-000000000002';
insert into public.billing_fulfilled_sessions (session_id, user_id, credits_granted, fulfilled_at) values
  ('cs_august', '94000000-0000-4000-a000-000000000001', 3, '2026-08-01'),
  ('cs_september', '94000000-0000-4000-a000-000000000001', 3, '2026-09-01');
insert into public.glow_up_unlocks (user_id, poster_id, unlocked_at) values
  ('94000000-0000-4000-a000-000000000003', '95000000-0000-4000-a000-000000000003', '2026-09-02');

-- 1–4 · every paid export under a term moves the day of the latest one
select is(public.mark_paid_export('94000000-0000-4000-a000-000000000002'), true,
  'a paid export is written down');
select results_eq(
  $$ select (pg_temp.sam()).first_paid_export_at, (pg_temp.sam()).last_paid_export_at $$,
  $$ values (now(), now()) $$, '...as the first and the latest one');
update public.users
   set first_paid_export_at = '2026-08-01', last_paid_export_at = '2026-08-01'
 where id = '94000000-0000-4000-a000-000000000002';
select is(public.mark_paid_export('94000000-0000-4000-a000-000000000002'), true,
  'a later export is written down too');
select results_eq(
  $$ select (pg_temp.sam()).first_paid_export_at, (pg_temp.sam()).last_paid_export_at $$,
  $$ values ('2026-08-01'::timestamptz, now()) $$, '...as the latest one, and the first one stays');

-- 5 · the name the API used before
update public.users set last_paid_export_at = '2026-08-01'
 where id = '94000000-0000-4000-a000-000000000002';
select public.mark_first_paid_export('94000000-0000-4000-a000-000000000002');
select is((pg_temp.sam()).last_paid_export_at, now(),
  'mark_first_paid_export() moves the latest day as well');

-- 6–13 · during a hold, nothing that is paid can be taken
update public.users
   set export_credits = 3, exports_held_until = now() + interval '10 minutes', last_paid_export_at = '2026-08-01'
 where id in ('94000000-0000-4000-a000-000000000001', '94000000-0000-4000-a000-000000000002');
select is(public.consume_export_credit('94000000-0000-4000-a000-000000000001'), null::integer,
  'hold: no credit is taken for a PowerPoint file');
select is(
  public.unlock_glow_up('94000000-0000-4000-a000-000000000001', '95000000-0000-4000-a000-000000000001'),
  '{"status": "refund_running"}'::jsonb, 'hold: no poster is unlocked');
select is((pg_temp.jane()).export_credits, 3, '...and every credit is still there');
select is(public.mark_paid_export('94000000-0000-4000-a000-000000000002'), false,
  'hold: no export is taken under a term');
select is(
  public.unlock_glow_up('94000000-0000-4000-a000-000000000002', '95000000-0000-4000-a000-000000000002'),
  '{"status": "refund_running"}'::jsonb, 'hold: a term covers no poster');
select is((pg_temp.sam()).last_paid_export_at, '2026-08-01'::timestamptz,
  '...and nothing is written down');
insert into public.glow_up_unlocks (user_id, poster_id, unlocked_at) values
  ('94000000-0000-4000-a000-000000000001', '95000000-0000-4000-a000-000000000001', '2026-08-02');
select is(
  public.unlock_glow_up('94000000-0000-4000-a000-000000000001', '95000000-0000-4000-a000-000000000001'),
  '{"status": "already", "credits": 3}'::jsonb, 'hold: a poster that was unlocked before stays unlocked');
select is(
  (select count(*) from public.glow_up_unlocks where user_id = '94000000-0000-4000-a000-000000000002'),
  0::bigint, 'hold: no unlock is on record for the term');

-- 14–15 · a hold that ran out
update public.users set exports_held_until = now()
 where id in ('94000000-0000-4000-a000-000000000001', '94000000-0000-4000-a000-000000000002');
select is(public.consume_export_credit('94000000-0000-4000-a000-000000000001'), 2,
  'after the hold, a credit is taken');
select is(public.mark_paid_export('94000000-0000-4000-a000-000000000002'), true,
  'after the hold, a term export is written down');

-- 16–21 · the refund of a term
update public.users set exports_held_until = now() + interval '10 minutes'
 where id = '94000000-0000-4000-a000-000000000002';
select is(
  public.record_refund('re_term', '94000000-0000-4000-a000-000000000002', 'term', 1899, 0, null),
  true, 'the refund of a term is recorded');
select results_eq(
  $$ select (s).plan, (s).plan_expires_at, (s).subscription_status, (s).stripe_subscription_id, (s).export_credits
       from (select pg_temp.sam() as s) as sam $$,
  $$ values ('free', now(), 'canceled', 'sub_sam', 3) $$,
  '...the term ends now, the subscription id and the credits stay');
select is((pg_temp.sam()).exports_held_until, null::timestamptz, '...and the hold ends');
select results_eq(
  $$ select user_id, kind, amount_cents, credits_revoked, session_id
       from public.billing_refunds where stripe_refund_id = 're_term' $$,
  $$ values ('94000000-0000-4000-a000-000000000002'::uuid, 'term', 1899, 0, null::text) $$,
  '...one row holds what went back');
update public.users
   set plan = 'term', plan_expires_at = now() + interval '1 month',
       exports_held_until = now() + interval '10 minutes'
 where id = '94000000-0000-4000-a000-000000000002';
select is(
  public.record_refund('re_term', '94000000-0000-4000-a000-000000000002', 'term', 1899, 0, null),
  false, 'the same refund again was on record already');
select is((pg_temp.sam()).plan || ', held until ' || coalesce((pg_temp.sam()).exports_held_until::text, 'nothing'),
  'term, held until nothing', '...a term bought since then stays, and the hold ends');

-- 22–29 · the refund of a pack
select is(pg_temp.after_refund(3, 3, '{}'), 'none, 0 credits',
  'an unused pack: its credits go');
update public.users set export_credits = 3 where id = '94000000-0000-4000-a000-000000000001';
select is(
  public.record_refund('refund of 3 with 3 left, {}', '94000000-0000-4000-a000-000000000001', 'pack', 999, 3, 'cs_september')
    || ', ' || (pg_temp.jane()).export_credits,
  'false, 3', 'the same refund again leaves the credits bought since');
select is(pg_temp.after_refund(5, 3, '{}'), 'none, 2 credits',
  'credits of another pack stay');
select is(pg_temp.after_refund(2, 3, '{"cats": "2026-09-02"}'), 'none, 0 credits',
  'one of three was used on a poster: it is locked again');
select is(pg_temp.after_refund(0, 3, '{"cats": "2026-09-02", "ocean": "2026-09-03", "space": "2026-09-04"}'),
  'none, 0 credits', 'all three were: three are locked again');
select is(pg_temp.after_refund(2, 1, '{"cats": "2026-09-02"}'), 'cats, 1 credits',
  'one credit goes back and an unused one is there: the poster stays unlocked');
select is(pg_temp.after_refund(0, 1, '{"ocean": "2026-09-03", "space": "2026-09-04", "cats": "2026-09-02"}'),
  'cats and ocean, 0 credits', 'one goes back and all were used: the last poster is locked again');
select is(pg_temp.after_refund(2, 3, '{"cats": "2026-08-02"}'), 'cats, 0 credits',
  'a poster unlocked before this pack was bought stays unlocked');
-- 30–31 · somebody else's poster, and the rows themselves
select is(
  (select poster_id from public.glow_up_unlocks where user_id = '94000000-0000-4000-a000-000000000003'),
  '95000000-0000-4000-a000-000000000003'::uuid,
  'the poster somebody else unlocked that day stays unlocked');
select is(pg_temp.after_refund(0, 3, '{"dunes": "2026-09-05"}') || ', ' ||
  (select count(*) from public.glow_up_unlocks where user_id = '94000000-0000-4000-a000-000000000001') || ' row',
  'none, 0 credits, 1 row', 'a locked poster leaves its row as the record');

-- 32–35 · a step that fails takes the others back with it
reset role;
create function pg_temp.refuse() returns trigger language plpgsql as $$
begin raise exception 'the database is busy'; end $$;
create trigger refuse_the_lock before update on public.glow_up_unlocks
  for each row execute function pg_temp.refuse();
set local role service_role;
select throws_ok(
  $$ select pg_temp.after_refund(2, 3, '{"busy": "2026-09-06"}') $$,
  'P0001', 'the database is busy', 'a lock that fails is an error');
select is(
  (select count(*) from public.billing_refunds where stripe_refund_id like '%busy%'),
  0::bigint, '...and the refund is not on record');
reset role;
drop trigger refuse_the_lock on public.glow_up_unlocks;
set local role service_role;
select is(pg_temp.after_refund(2, 3, '{"busy": "2026-09-06"}'), 'none, 0 credits',
  '...so the next try does all of it');
select throws_ok(
  $$ select public.record_refund('re_other', '94000000-0000-4000-a000-000000000001', 'review_pack', 999, 3, null) $$,
  '23514', null, 'any other product is refused');

-- --------------------------------------------------------------------------
-- 36–39 · As Jane's browser: the columns are the server's
-- --------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"94000000-0000-4000-a000-000000000001","role":"authenticated"}', true);
set local role authenticated;
select throws_like(
  $$ update public.users set last_paid_export_at = null, exports_held_until = now()
      where id = '94000000-0000-4000-a000-000000000001' $$,
  'billing columns%last_paid_export_at, exports_held_until%are server-owned%',
  'a browser changes neither of the two columns');
select throws_like(
  $$ update public.users set exports_held_until = now()
      where id = '94000000-0000-4000-a000-000000000001' $$,
  'billing columns%', '...nor the hold alone');
select throws_like(
  $$ update public.users set last_paid_export_at = now()
      where id = '94000000-0000-4000-a000-000000000001' $$,
  'billing columns%', '...nor the day of the latest export alone');
select lives_ok(
  $$ update public.users set display_name = 'Jane D.'
      where id = '94000000-0000-4000-a000-000000000001' $$,
  'a column of her own can still be changed');

select * from finish();
rollback;
