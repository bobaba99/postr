-- ==========================================================================
-- pgTAP · fulfill_pack(): one paid checkout gives its credits once
-- ==========================================================================
--
-- The billing webhook calls it as service_role for every copy of a paid
-- pack's event (docs/bugs/2026-12-24-one-pack-gives-six-credits.md).
--
--   * a pack: 3 export credits, the session on record with them, the
--     customer id stored
--   * the same session again: nothing more
--   * a review pack: review credits, and 0 on record, so that a refund
--     never takes it for an export pack
--   * a step that fails takes the others back with it, and the next try
--     grants
--   * a customer id that another account holds costs the buyer nothing
--
-- Two copies at the same moment need two connections, which this suite does
-- not have. What protects them is asserted here: one transaction, and the
-- session's primary key.
--
-- Run via `npm run db:test` (Docker + `npm run db:start`). Rolls back.
--
-- Fixture ids:
--   jane  93000000-0000-4000-a000-000000000001
--   john  93000000-0000-4000-a000-000000000002  (customer cus_john)

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(17);

insert into auth.users
  (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
   raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
  u.email, '', now(),
  '{"provider":"email","providers":["email"]}', '{}', false, now(), now()
from (values
  ('93000000-0000-4000-a000-000000000001'::uuid, 'jane.doe@example.com'),
  ('93000000-0000-4000-a000-000000000002'::uuid, 'john.smith@example.com')
) as u (id, email);

grant select, update on public.users to service_role;
grant select on public.billing_fulfilled_sessions to service_role;

create function pg_temp.credits_of_jane() returns text language sql as $$
  select export_credits || ' export, ' || review_credits || ' review'
    from public.users where id = '93000000-0000-4000-a000-000000000001'
$$;
create function pg_temp.on_record(p_session_id text) returns integer language sql as $$
  select credits_granted from public.billing_fulfilled_sessions where session_id = p_session_id
$$;

set local role service_role;
update public.users set stripe_customer_id = 'cus_john'
  where id = '93000000-0000-4000-a000-000000000002';

-- 1–4 · a paid pack
select is(
  (select public.fulfill_pack('cs_pack', '93000000-0000-4000-a000-000000000001', 'pack', 3, 'cus_jane')),
  true, 'a paid pack is fulfilled');
select is(pg_temp.credits_of_jane(), '3 export, 0 review', '...with 3 export credits');
select is(pg_temp.on_record('cs_pack'), 3, '...which are on record with the session');
select is(
  (select stripe_customer_id from public.users where id = '93000000-0000-4000-a000-000000000001'),
  'cus_jane', '...and the customer id is stored');

-- 5–6 · the same event again
select is(
  (select public.fulfill_pack('cs_pack', '93000000-0000-4000-a000-000000000001', 'pack', 3, 'cus_jane')),
  false, 'the same session again is fulfilled already');
select is(pg_temp.credits_of_jane(), '3 export, 0 review', '...and gives nothing more');

-- 7–8 · a second pack is a session of its own
select is(
  (select public.fulfill_pack('cs_second', '93000000-0000-4000-a000-000000000001', 'pack', 3, 'cus_jane')),
  true, 'a second pack is fulfilled');
select is(pg_temp.credits_of_jane(), '6 export, 0 review', '...on top of the first');

-- 9–11 · a review pack
select is(
  (select public.fulfill_pack('cs_review', '93000000-0000-4000-a000-000000000001', 'review_pack', 3, null)),
  true, 'a paid review pack is fulfilled, also without a customer id');
select is(pg_temp.credits_of_jane(), '6 export, 3 review', '...with review credits');
select is(pg_temp.on_record('cs_review'), 0, '...and no export credits on record');

-- 12–14 · a step that fails takes the session back out, so the next try grants
select throws_ok(
  $$ select public.fulfill_pack('cs_retry', '93000000-0000-4000-a000-000000000001', 'pack', 0, 'cus_jane') $$,
  'P0001', 'grant amount must be a positive integer',
  'a grant that fails is an error');
select is(pg_temp.on_record('cs_retry'), null::integer, '...and its session stays open');
select is(
  (select public.fulfill_pack('cs_retry', '93000000-0000-4000-a000-000000000001', 'pack', 3, 'cus_jane')),
  true, '...for the next try');

-- 15–16 · a customer id that belongs to another account
select is(
  (select public.fulfill_pack('cs_shared', '93000000-0000-4000-a000-000000000001', 'pack', 3, 'cus_john')),
  true, 'a customer id of another account does not stop the pack');
select is(
  pg_temp.credits_of_jane() || ', ' ||
  (select stripe_customer_id from public.users where id = '93000000-0000-4000-a000-000000000001'),
  '12 export, 3 review, cus_jane', '...the credits arrive and the ids stay as they are');

-- 17 · any other product
select throws_like(
  $$ select public.fulfill_pack('cs_term', '93000000-0000-4000-a000-000000000001', 'term', 3, null) $$,
  'fulfill_pack: unknown pack%', 'the term is no pack');

select * from finish();
rollback;
