-- ==========================================================================
-- pgTAP · a disputed payment pauses what it bought: record_dispute(),
-- end_subscription(), and record_refund() beside them
-- ==========================================================================
--
-- The rule: when a buyer's bank opens a dispute, what that payment bought is
-- paused. A won dispute gives it back, a lost one leaves it taken.
--
--   * a pack: the credits that are left go, and the posters unlocked with its
--     spent credits lock again; exactly these come back
--   * a term: it ends, and comes back with the time it had left
--   * events repeat and come in any order; one payment can have two disputes
--   * a refund and a dispute of the same payment take it back once
--   * a second pack, a new term and somebody else keep what is theirs
--   * a step that fails takes the others back with it
--   * a browser reads and calls none of it
--
-- Two of these at the same moment need two connections, which this suite does
-- not have. What decides between them is the lock on the buyer's row; its
-- place in both functions is asserted here.
--
-- Run via `npm run db:test` (Docker + `npm run db:start`). Rolls back.
--
-- Fixture ids:
--   jane  98000000-0000-4000-a000-000000000001  (a pack in August, one in September, and
--         between them a purchase that gave no export credits)
--   sam   98000000-0000-4000-a000-000000000002  (a term, subscription sub_sam)
--   john  98000000-0000-4000-a000-000000000003  (somebody else: a pack and a poster)

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(99);

-- --------------------------------------------------------------------------
-- Fixtures
-- --------------------------------------------------------------------------
insert into auth.users
  (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
   raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
  u.email, '', now(),
  '{"provider":"email","providers":["email"]}', '{}', false, now(), now()
from (values
  ('98000000-0000-4000-a000-000000000001'::uuid, 'jane.doe@example.com'),
  ('98000000-0000-4000-a000-000000000002'::uuid, 'sam.sample@example.com'),
  ('98000000-0000-4000-a000-000000000003'::uuid, 'john.smith@example.com')
) as u (id, email);

-- Supabase API grants are environment-owned in some local CLI versions, so
-- the fixture grants what it needs on the older tables.
grant select, update on public.users to service_role;
grant select, insert, delete on public.posters to service_role;
grant select, insert, delete on public.billing_fulfilled_sessions to service_role;
grant select, delete on public.billing_refunds to service_role;

-- --------------------------------------------------------------------------
-- Two storytellers: each starts afresh, takes one step after the other, and
-- answers what the person has after every step, joined by ' > '
-- --------------------------------------------------------------------------

-- Jane's unlocked posters and her credits.
create function pg_temp.jane_has() returns text language sql as $$
  select coalesce(string_agg(poster.title, ' ' order by poster.title), 'none') || ', '
      || (select export_credits from public.users where id = '98000000-0000-4000-a000-000000000001')
    from public.glow_up_unlocks unlock join public.posters poster on poster.id = unlock.poster_id
   where unlock.user_id = '98000000-0000-4000-a000-000000000001'
$$;

-- Jane has `p_left` credits, and unlocked these posters on these days. Steps:
--   <pack> <status> [second]   an event of the dispute about that pack, or of a second one
--   refund <pack> <credits> [name, for another one]    export      gift <credits>
--   unlock <poster>            delete <poster>
create function pg_temp.jane(p_left integer, p_unlocked jsonb, variadic p_steps text[])
returns text language plpgsql as $$
declare
  c_jane constant uuid := '98000000-0000-4000-a000-000000000001';
  v_name text;
  v_day text;
  v_poster uuid;
  v_step text;
  v_word text[];
  v_states text[] := '{}';
begin
  delete from public.billing_disputes where user_id = c_jane;
  delete from public.billing_refunds where user_id = c_jane;
  delete from public.glow_up_unlocks where user_id = c_jane;
  delete from public.posters where user_id = c_jane;
  update public.users set export_credits = p_left where id = c_jane;
  for v_name, v_day in select key, value from jsonb_each_text(p_unlocked) loop
    insert into public.posters (user_id, title) values (c_jane, v_name) returning id into v_poster;
    insert into public.glow_up_unlocks (user_id, poster_id, unlocked_at) values (c_jane, v_poster, v_day::timestamptz);
  end loop;

  foreach v_step in array p_steps loop
    v_word := string_to_array(v_step, ' ');
    case v_word[1]
      when 'refund' then
        perform public.record_refund('re_' || v_word[2] || coalesce(v_word[4], ''), c_jane, 'pack', 333 * v_word[3]::integer, v_word[3]::integer, 'cs_' || v_word[2]);
      when 'export' then perform public.consume_export_credit(c_jane);
      when 'gift' then perform public.grant_export_credits(c_jane, v_word[2]::integer);
      when 'unlock' then
        perform public.unlock_glow_up(c_jane, (select id from public.posters where user_id = c_jane and title = v_word[2]));
      when 'delete' then delete from public.posters where user_id = c_jane and title = v_word[2];
      else
        perform public.record_dispute('dp_' || v_word[1] || coalesce(v_word[3], ''), v_word[2], c_jane,
          'pi_' || v_word[1], 'pack', null, 'cs_' || v_word[1]);
    end case;
    v_states := v_states || pg_temp.jane_has();
  end loop;
  return array_to_string(v_states, ' > ');
end
$$;

-- The days of Sam's term that are left, or 'free'.
create function pg_temp.sam_has() returns text language sql as $$
  select case when plan = 'term' and plan_expires_at > now()
              then extract(day from plan_expires_at - now())::text else 'free' end
    from public.users where id = '98000000-0000-4000-a000-000000000002'
$$;

-- Sam's term has `p_days` left. Steps:
--   <status> [second | sub_...]   an event of the dispute about his term, of a second one,
--                                 or of one about another subscription
--   refund                        his latest payment is refunded
--   ended [sub_...]               Stripe tells that the subscription on record, or this one, has ended
--   new <days>                    he buys a new term
--   free                          his plan is set to free by hand, and its end stays
--   days <days>                   as many days go by
create function pg_temp.sam(p_days integer, variadic p_steps text[])
returns text language plpgsql as $$
declare
  c_sam constant uuid := '98000000-0000-4000-a000-000000000002';
  v_step text;
  v_word text[];
  v_passed interval;
  v_subscription text;
  v_states text[] := '{}';
begin
  delete from public.billing_disputes where user_id = c_sam;
  delete from public.billing_refunds where user_id = c_sam;
  update public.users
     set plan = 'term', plan_expires_at = now() + make_interval(days => p_days),
         stripe_subscription_id = 'sub_sam', subscription_status = 'active'
   where id = c_sam;

  foreach v_step in array p_steps loop
    v_word := string_to_array(v_step, ' ');
    case v_word[1]
      when 'refund' then
        perform public.record_refund('re_term', c_sam, 'term', 1899, 0, null);
      when 'ended' then
        v_subscription := coalesce(v_word[2], (select stripe_subscription_id from public.users where id = c_sam));
        perform public.end_subscription(c_sam, v_subscription, 'canceled');
      when 'free' then
        update public.users set plan = 'free' where id = c_sam;
      when 'new' then
        update public.users
           set plan = 'term', plan_expires_at = now() + make_interval(days => v_word[2]::integer),
               stripe_subscription_id = 'sub_new', subscription_status = 'active'
         where id = c_sam;
      when 'days' then
        v_passed := make_interval(days => v_word[2]::integer);
        update public.users set plan_expires_at = plan_expires_at - v_passed where id = c_sam;
        update public.billing_disputes
           set paused_at = paused_at - v_passed, returned_at = returned_at - v_passed,
               term_end = term_end - v_passed, term_returned_until = term_returned_until - v_passed
         where user_id = c_sam;
      else
        v_subscription := case when v_word[2] like 'sub_%' then v_word[2] else 'sub_sam' end;
        perform public.record_dispute('dp_' || v_subscription || coalesce(v_word[2], ''), v_word[1], c_sam,
          'pi_' || v_subscription, 'term', v_subscription, null);
    end case;
    v_states := v_states || pg_temp.sam_has();
  end loop;
  return array_to_string(v_states, ' > ');
end
$$;

-- --------------------------------------------------------------------------
-- As SERVICE_ROLE (the API)
-- --------------------------------------------------------------------------
set local role service_role;

insert into public.billing_fulfilled_sessions (session_id, user_id, credits_granted, fulfilled_at) values
  ('cs_august', '98000000-0000-4000-a000-000000000001', 3, '2026-08-01'),
  ('cs_without_credits', '98000000-0000-4000-a000-000000000001', 0, '2026-08-10'),
  ('cs_september', '98000000-0000-4000-a000-000000000001', 3, '2026-09-01'),
  ('cs_john', '98000000-0000-4000-a000-000000000003', 3, '2026-08-15');
insert into public.posters (id, user_id, title) values
  ('99000000-0000-4000-a000-000000000003', '98000000-0000-4000-a000-000000000003', 'theirs');
insert into public.glow_up_unlocks (user_id, poster_id, unlocked_at) values
  ('98000000-0000-4000-a000-000000000003', '99000000-0000-4000-a000-000000000003', '2026-09-02');
update public.users set export_credits = 2 where id = '98000000-0000-4000-a000-000000000003';

-- 1–6 · a pack: what goes when the dispute opens, and what a win gives back
select is(pg_temp.jane(3, '{}', 'september needs_response', 'september won'),
  'none, 0 > none, 3', 'an unused pack: its credits go, and come back');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response', 'september won'),
  'none, 0 > cats, 2', 'one of three used on a poster: it locks again, and unlocks again');
select is(pg_temp.jane(0, '{"cats": "2026-09-02", "ocean": "2026-09-03", "space": "2026-09-04"}',
    'september needs_response', 'september won'),
  'none, 0 > cats ocean space, 0', 'all three on posters: all three lock, and all three unlock');
select is(pg_temp.jane(0, '{"cats": "2026-09-02"}', 'september needs_response', 'september won'),
  'none, 0 > cats, 0', 'one on a poster, two on files: the poster locks, and the win gives back the poster alone');
select is(pg_temp.jane(2, '{"cats": "2026-08-02"}', 'september needs_response', 'september won'),
  'cats, 0 > cats, 2', 'a poster unlocked before this pack was bought stays unlocked');
select pg_temp.jane(1, '{"cats": "2026-09-02", "ocean": "2026-09-03"}', 'september needs_response', 'september won');
select results_eq(
  $$ select poster.title, unlock.unlocked_at, unlock.taken_back_at
       from public.glow_up_unlocks unlock join public.posters poster on poster.id = unlock.poster_id
      where unlock.user_id = '98000000-0000-4000-a000-000000000001' order by unlock.unlocked_at $$,
  $$ values ('cats', '2026-09-02'::timestamptz, null::timestamptz), ('ocean', '2026-09-03', null) $$,
  'after a win, every unlock is what it was: its poster, its day, and no mark');

-- 7–9 · lost, lost at the opening, won much later
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response', 'september lost'),
  'none, 0 > none, 0', 'lost: everything stays taken');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september lost', 'september won'),
  'none, 0 > cats, 2', 'lost at the opening, and won in the end');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september lost', 'september under_review', 'september needs_response'),
  'none, 0 > none, 0 > none, 0', 'an earlier event that comes after the loss changes nothing');

-- 10–14 · events that repeat, or come in another order
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}',
    'september needs_response', 'september needs_response', 'september won', 'september won'),
  'none, 0 > none, 0 > cats, 2 > cats, 2', 'every event twice: taken once, given back once');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response', 'gift 3', 'september under_review', 'september lost'),
  'none, 0 > none, 3 > none, 3 > none, 3', 'later events leave the credits that came since the opening');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september won'),
  'cats, 2', 'the win comes alone: nothing was taken, nothing is given');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september won', 'september needs_response'),
  'cats, 2 > cats, 2', 'the opening comes after the win: nothing is taken');
select is(
  (select status from public.billing_disputes where dispute_id = 'dp_september'),
  'won', '...and the dispute stays won on record');

-- 15–17 · two disputes about one payment
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}',
    'september needs_response', 'september won', 'september needs_response second', 'september won second'),
  'none, 0 > cats, 2 > none, 0 > cats, 2', 'a second dispute after a win pauses again, and its win gives back again');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}',
    'september needs_response', 'september needs_response second', 'september won', 'september won second'),
  'none, 0 > none, 0 > none, 0 > cats, 2', 'two at a time: taken once, and given back when both are won');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}',
    'september needs_response', 'september needs_response second', 'september won second', 'september lost'),
  'none, 0 > none, 0 > none, 0 > none, 0', '...and it stays taken when one of them is lost');

-- 18–26 · a refund of the same payment, before, during and after
select is(pg_temp.jane(5, '{"cats": "2026-08-02"}', 'refund september 3', 'september needs_response', 'september won'),
  'cats, 2 > cats, 2 > cats, 2', 'refunded, then disputed and won: the other pack stays, and the win gives nothing');
select is(pg_temp.jane(5, '{"cats": "2026-08-02"}', 'refund september 3', 'september lost'),
  'cats, 2 > cats, 2', 'refunded, then disputed and lost: the other pack stays');
select is(pg_temp.jane(5, '{"cats": "2026-08-02"}', 'september needs_response', 'refund september 3', 'september won'),
  'cats, 2 > cats, 2 > cats, 2', 'disputed, then refunded: the other pack stays, and the win gives nothing');
select is(pg_temp.jane(5, '{"cats": "2026-08-02"}', 'september lost', 'refund september 3'),
  'cats, 2 > cats, 2', 'lost, then refunded: the other pack stays');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'refund september 1', 'september needs_response', 'september won'),
  'cats, 1 > none, 0 > cats, 1', 'one credit refunded before: the dispute is about the other two');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response', 'refund september 1', 'september won'),
  'none, 0 > none, 0 > cats, 1', 'one credit refunded meanwhile: a win gives back the rest');
select is(pg_temp.jane(1, '{"cats": "2026-09-02", "ocean": "2026-09-03"}',
    'september needs_response', 'refund september 2', 'september won'),
  'none, 0 > none, 0 > cats, 0', '...of two credits, one was spent: the last poster goes with the refund');
select results_eq(
  $$ select dispute.credits, dispute.poster_ids, dispute.unlock_ids from public.billing_disputes dispute
      where dispute.dispute_id = 'dp_september' $$,
  $$ select 0, array[unlock.poster_id], array[unlock.id] from public.glow_up_unlocks unlock
      where unlock.user_id = '98000000-0000-4000-a000-000000000001' and unlock.poster_id is not null $$,
  '...and the row keeps the unlock and the poster that belong together');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response', 'september won', 'refund september 3'),
  'none, 0 > cats, 2 > none, 0', 'refunded after the win: taken like any pack');

-- 27–37 · two packs: the oldest credits are spent first
select is(pg_temp.jane(3, '{"cats": "2026-08-02", "ocean": "2026-08-03", "space": "2026-08-04"}',
    'august needs_response', 'august won'),
  'none, 3 > cats ocean space, 3', 'the older pack went to posters: they lock, and the newer pack keeps its credits');
select is(pg_temp.jane(3, '{}', 'august needs_response', 'august won'),
  'none, 3 > none, 3', 'the older pack went to files: the newer pack keeps its credits');
select is(pg_temp.jane(4, '{"cats": "2026-08-02", "ocean": "2026-08-03"}', 'august needs_response', 'august won'),
  'none, 3 > cats ocean, 4', 'one credit of the older pack is left: it goes, and comes back');
select is(pg_temp.jane(3, '{"cats": "2026-08-02", "ocean": "2026-08-03", "space": "2026-09-02"}', 'august needs_response'),
  'none, 3', 'its last credit was spent after the newer pack was bought: that poster locks too');
select is(pg_temp.jane(0, '{"cats": "2026-08-02", "ocean": "2026-08-03", "space": "2026-08-20"}', 'august needs_response'),
  'none, 0', 'the newer pack went to files: the posters of the older one lock');
select is(pg_temp.jane(2, '{"cats": "2026-08-02", "ocean": "2026-08-03", "space": "2026-08-04", "worms": "2026-09-02"}',
    'august needs_response', 'august won'),
  'worms, 2 > cats ocean space worms, 2', 'both went to posters: those of the newer pack stay unlocked');
select is(pg_temp.jane(0, '{"cats": "2026-08-02", "ocean": "2026-08-03", "space": "2026-08-04", "worms": "2026-09-02"}', 'august needs_response'),
  'worms, 0', '...as many as it paid for, when the rest of it went to files');
select is(pg_temp.jane(0, '{"a1": "2026-08-02", "a2": "2026-08-03", "a3": "2026-08-04", "s1": "2026-09-02", "s2": "2026-09-03", "s3": "2026-09-04"}',
    'september needs_response', 'august needs_response', 'september won', 'august won'),
  'a1 a2 a3, 0 > none, 0 > s1 s2 s3, 0 > a1 a2 a3 s1 s2 s3, 0', 'both disputed, the newer one first: each has its own posters');
select is(pg_temp.jane(0, '{"a1": "2026-08-02", "a2": "2026-08-03", "a3": "2026-08-04", "s1": "2026-09-02", "s2": "2026-09-03", "s3": "2026-09-04"}',
    'august needs_response', 'september needs_response', 'september won', 'august won'),
  's1 s2 s3, 0 > none, 0 > s1 s2 s3, 0 > a1 a2 a3 s1 s2 s3, 0', '...and the older one first');
select is(pg_temp.jane(6, '{}', 'august needs_response', 'september needs_response', 'august won', 'september won'),
  'none, 3 > none, 0 > none, 3 > none, 6', 'both disputed and unused: three credits each');
select is(pg_temp.jane(6, '{}', 'september needs_response', 'august needs_response', 'september won', 'august won'),
  'none, 3 > none, 0 > none, 3 > none, 6', '...and the newer one first');

-- 38–41 · a refund of one pack beside a dispute of the other
select is(pg_temp.jane(3, '{"cats": "2026-08-02", "ocean": "2026-08-03", "space": "2026-08-04"}',
    'september needs_response', 'refund august 3', 'september won'),
  'cats ocean space, 0 > none, 0 > none, 3', 'a refund of the older pack leaves what the dispute holds');
select is(pg_temp.jane(0, '{"a1": "2026-08-02", "a2": "2026-08-03", "a3": "2026-08-04", "s1": "2026-09-02", "s2": "2026-09-03", "s3": "2026-09-04"}',
    'september needs_response', 'refund august 3', 'september won'),
  'a1 a2 a3, 0 > none, 0 > s1 s2 s3, 0', '...and locks its own posters');
select is(pg_temp.jane(0, '{"a1": "2026-08-02", "a2": "2026-08-03", "a3": "2026-08-04", "s1": "2026-09-02", "s2": "2026-09-03", "s3": "2026-09-04"}',
    'refund september 3', 'august needs_response', 'august won'),
  'a1 a2 a3, 0 > none, 0 > a1 a2 a3, 0', 'a dispute after a refund of the newer pack locks its own posters');
select is(pg_temp.jane(0, '{"a1": "2026-08-02", "a2": "2026-08-03", "a3": "2026-08-04", "s1": "2026-09-02", "s2": "2026-09-03", "s3": "2026-09-04"}',
    'refund september 3', 'refund august 3'),
  'a1 a2 a3, 0 > none, 0', 'and so does a second refund');

-- 42–48 · a refund of the older pack takes what the older pack bought
select is(pg_temp.jane(0, '{"a1": "2026-08-02", "a2": "2026-08-03", "a3": "2026-08-04", "s1": "2026-09-02", "s2": "2026-09-03", "s3": "2026-09-04"}',
    'refund august 3', 'refund september 3'),
  's1 s2 s3, 0 > none, 0', 'both went to posters: each refund locks its own');
select is(pg_temp.jane(3, '{}', 'refund august 3'), 'none, 3', 'it went to files: the newer pack keeps its credits');
select is(pg_temp.jane(4, '{"cats": "2026-08-02", "ocean": "2026-08-03"}', 'refund august 3'),
  'none, 3', 'one credit is left of it: that one goes, and its posters lock');
select is(pg_temp.jane(4, '{"cats": "2026-08-02", "ocean": "2026-08-03"}', 'refund august 2'),
  'cats, 3', 'a part of it: the credit that is left first, then the poster unlocked last');
select is(pg_temp.jane(6, '{}', 'refund august 3'), 'none, 3', 'both unused: the newer pack stays');
select is(pg_temp.jane(1, '{"cats": "2026-08-02", "ocean": "2026-08-03", "space": "2026-08-04"}', 'refund august 3', 'refund september 3'),
  'none, 1 > none, 0', 'the newer one went to two files: its last credit stays until its own refund');
select is(pg_temp.jane(6, '{}', 'refund september 1', 'refund september 1 b', 'refund september 1 c', 'refund september 1 d'),
  'none, 5 > none, 4 > none, 3 > none, 3', 'four small refunds of the newer pack, each worth a credit: it has three to take');

-- 49–52 · what happened to a poster meanwhile
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response', 'delete cats', 'september won'),
  'none, 0 > none, 0 > none, 2', 'a poster deleted meanwhile: the credits come back, the poster is gone');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}',
    'september needs_response', 'gift 1', 'unlock cats', 'september won'),
  'none, 0 > none, 1 > cats, 0 > cats, 3', 'a poster unlocked again meanwhile: the credit of the first time comes back');
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response', 'unlock cats', 'september won'),
  'none, 0 > none, 0 > cats, 2', 'while paused, there is no credit to unlock it again');
select results_eq(
  $$ select (select export_credits from public.users where id = '98000000-0000-4000-a000-000000000003'),
            (select poster_id from public.glow_up_unlocks where user_id = '98000000-0000-4000-a000-000000000003') $$,
  $$ values (2, '99000000-0000-4000-a000-000000000003'::uuid) $$,
  'somebody else has the same credits and the same poster after all of this');

-- 53–57 · a term: it ends at the opening, and comes back with the time it had left
select is(pg_temp.sam(90, 'needs_response', 'won'), 'free > 90', 'a term ends, and comes back');
select is(pg_temp.sam(90, 'needs_response', 'days 40', 'won'), 'free > free > 90',
  'won after 40 days: the 90 days it had left start now');
select is(pg_temp.sam(90, 'needs_response', 'lost'), 'free > free', 'lost: it stays ended');
select is(pg_temp.sam(90, 'lost', 'days 40', 'won'), 'free > free > 90', 'lost at the opening, and won 40 days later');
select is(pg_temp.sam(90, 'needs_response', 'days -5', 'won'), 'free > free > 95',
  'a clock that ran ahead at the pause: the end is never before the old one');
-- 58–62 · repeated events, another order, and the event our own cancel brings
select is(pg_temp.sam(90, 'needs_response', 'days 10', 'under_review', 'won', 'won'), 'free > free > free > 90 > 90',
  'later events keep the end that was put down at the opening');
select is(pg_temp.sam(90, 'needs_response', 'ended', 'won'), 'free > free > 90',
  'the subscription ends meanwhile: the win still knows the 90 days');
select is(pg_temp.sam(90, 'needs_response', 'won', 'ended'), 'free > 90 > 90',
  '...and when that is told after the win, the term runs on');
select is(pg_temp.sam(90, 'won', 'needs_response'), '90 > 90', 'the opening comes after the win: the term runs on');
select is(pg_temp.sam(90, 'needs_response', 'won', 'days 10', 'needs_response second', 'days 10', 'won second'),
  'free > 90 > 80 > free > free > 80', 'a second dispute after a win pauses what is left, and its win gives that back');

-- 63–69 · a refund of the same payment, and a term that was over
select is(pg_temp.sam(90, 'refund', 'needs_response', 'won'), 'free > free > free', 'refunded, then disputed and won: it stays ended');
select is(pg_temp.sam(90, 'needs_response', 'refund', 'won'), 'free > free > free', 'disputed, then refunded: the win gives nothing');
select is(pg_temp.sam(90, 'needs_response', 'won', 'refund'), 'free > 90 > free', 'refunded after the win: it ends again');
select results_eq(
  $$ select term_end, term_returned_until from public.billing_disputes where dispute_id = 'dp_sub_sam' $$,
  $$ values (now() + interval '90 days', null::timestamptz) $$,
  '...and the row still tells the end the term had when it was paused');
select is(pg_temp.sam(-5, 'needs_response', 'won'), 'free > free', 'a term that was over comes back as nothing');
select is((select plan_expires_at from public.users where id = '98000000-0000-4000-a000-000000000002'),
  now() - interval '5 days', '...and keeps the end it had');
select is(pg_temp.sam(90, 'free', 'needs_response', 'won'), 'free > free > free', 'and so does a plan that was free');

-- 70–81 · another subscription beside the disputed one
select is(pg_temp.sam(90, 'needs_response sub_old', 'won sub_old'), '90 > 90',
  'a dispute about a former subscription leaves the term that runs');
select is(pg_temp.sam(90, 'needs_response', 'new 120', 'won'), 'free > 120 > 120',
  'a new term bought meanwhile ends later: it stays as it is');
select is(pg_temp.sam(90, 'needs_response', 'new 120', 'days 100', 'won'), 'free > 120 > 20 > 90',
  '...and when the time given back lasts longer, that end counts');
select results_eq(
  $$ select stripe_subscription_id, subscription_status
       from public.users where id = '98000000-0000-4000-a000-000000000002' $$,
  $$ values ('sub_new', 'active') $$, '...and the new subscription stays on record');
select is(pg_temp.sam(90, 'needs_response', 'new 120', 'days 100', 'won', 'ended'), 'free > 120 > 20 > 90 > 90',
  'the end of the new subscription leaves the time that was given back');
select is(pg_temp.sam(90, 'needs_response', 'new 120', 'days 100', 'won', 'refund'), 'free > 120 > 20 > 90 > 90',
  '...and so does a refund of the new term');
select is(pg_temp.sam(90, 'needs_response', 'new 120', 'days 100', 'won', 'needs_response sub_new', 'won sub_new'),
  'free > 120 > 20 > 90 > 90 > 90', '...and so does a dispute about the new term');
select is(pg_temp.sam(90, 'needs_response', 'won', 'days 91', 'ended'), 'free > 90 > free > free',
  'the time given back runs out like any term');
select is((select plan from public.users where id = '98000000-0000-4000-a000-000000000002'), 'free',
  '...and leaves the plan as free');
select is(pg_temp.sam(90, 'ended'), 'free', 'a subscription that ends without any dispute ends the term');
select is(pg_temp.sam(90, 'needs_response', 'new 120', 'ended sub_sam'), 'free > 120 > 120',
  'the end of the former subscription, told late, leaves the new term');
select pg_temp.sam(90, 'days 1');
select public.end_subscription('98000000-0000-4000-a000-000000000002', 'sub_sam', 'unpaid');
select results_eq(
  $$ select plan, plan_expires_at, subscription_status, stripe_subscription_id
       from public.users where id = '98000000-0000-4000-a000-000000000002' $$,
  $$ values ('free', now(), 'unpaid', 'sub_sam') $$,
  'the status is the one that Stripe told, and the subscription stays on record');

-- 82–85 · the answer of record_dispute(), and the rows
select results_eq(
  $$ select public.record_dispute('dp_answers', 'needs_response', '98000000-0000-4000-a000-000000000002', 'pi_answers', 'term', 'sub_sam', null),
            public.record_dispute('dp_answers', 'lost', '98000000-0000-4000-a000-000000000002', 'pi_answers', 'term', 'sub_sam', null),
            public.record_dispute('dp_answers', 'won', '98000000-0000-4000-a000-000000000002', 'pi_answers', 'term', 'sub_sam', null) $$,
  $$ values (true, true, false) $$, 'true while the purchase is paused, false once it is given back');
select pg_temp.sam(90, 'needs_response');
select results_eq(
  $$ select user_id, kind, payment_intent_id, subscription_id, session_id, status, paused_at, returned_at, term_end, credits
       from public.billing_disputes where user_id = '98000000-0000-4000-a000-000000000002' $$,
  $$ values ('98000000-0000-4000-a000-000000000002'::uuid, 'term', 'pi_sub_sam', 'sub_sam', null::text,
             'needs_response', now(), null::timestamptz, now() + interval '90 days', 0) $$,
  'the row of a term: what was paused, when, and the end it had');
select results_eq(
  $$ select plan, plan_expires_at, stripe_subscription_id, subscription_status
       from public.users where id = '98000000-0000-4000-a000-000000000002' $$,
  $$ values ('free', now(), 'sub_sam', 'canceled') $$,
  '...the account: no term, and the subscription on record as canceled');
select pg_temp.jane(1, '{"cats": "2026-09-02", "ocean": "2026-09-03"}', 'september needs_response');
select results_eq(
  $$ select kind, session_id, credits, returned_at, (
              select array_agg(title order by place) from unnest(poster_ids) with ordinality held (id, place) join public.posters using (id))
       from public.billing_disputes where user_id = '98000000-0000-4000-a000-000000000001' $$,
  $$ values ('pack', 'cs_september', 1, null::timestamptz, array['ocean', 'cats']) $$,
  'the row of a pack: its credits and its posters, the last one unlocked first');

-- 86–88 · both functions lock the buyer's row before they read what the other
-- one writes. One connection never waits for itself, so this looks at the text.
select matches(
  (select prosrc from pg_proc where proname = 'record_dispute'),
  'begin\s+(--[^\n]*\n\s*)*perform 1 from public\.users where id = p_user_id for update;',
  'record_dispute() begins with the lock');
select matches(
  (select split_part(prosrc, 'public.billing_disputes', 1) from pg_proc where proname = 'record_refund'),
  'perform 1 from public\.users where id = p_user_id for update;',
  'record_refund() locks before it looks for a dispute');
select throws_ok(
  $$ select public.record_dispute('dp_odd', 'prevented', '98000000-0000-4000-a000-000000000001', 'pi_odd', 'pack', null, 'cs_september') $$,
  '23514', null, 'a status that is unknown here is refused');

-- 89–91 · a step that fails takes the others back with it
select pg_temp.jane(2, '{}', 'september won');
reset role;
create function pg_temp.refuse() returns trigger language plpgsql as $$
begin raise exception 'the database is busy'; end $$;
create trigger refuse_the_lock before update on public.glow_up_unlocks
  for each row execute function pg_temp.refuse();
set local role service_role;
select throws_ok(
  $$ select pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response') $$,
  'P0001', 'the database is busy', 'a poster that cannot be locked is an error');
select is((select paused_at from public.billing_disputes where session_id = 'cs_september'), null::timestamptz,
  '...and no pause is on record');
reset role;
drop trigger refuse_the_lock on public.glow_up_unlocks;
set local role service_role;
select is(pg_temp.jane(2, '{"cats": "2026-09-02"}', 'september needs_response'), 'none, 0',
  '...so the next try does all of it');

-- --------------------------------------------------------------------------
-- 92–97 · Rights: none for a browser. Checked by name, and never by a call:
-- a refused call brings this Postgres version down.
-- --------------------------------------------------------------------------
reset role;
select ok((select relrowsecurity from pg_class where oid = 'public.billing_disputes'::regclass),
  'row level security is on');
select is((select count(*) from pg_policies where tablename = 'billing_disputes'), 0::bigint,
  '...with no policy, so no browser reads a row');
select is(
  (select string_agg(browser || ' ' || p, ', ')
     from unnest(array['anon', 'authenticated']) browser,
          unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) p
    where has_table_privilege(browser, 'public.billing_disputes', p)),
  null, 'neither browser role has a right on the table');
select ok(has_table_privilege('service_role', 'public.billing_disputes', 'SELECT'),
  'the API reads it');
select is(
  (select string_agg(caller || ' ' || f, ', ')
     from unnest(array['anon', 'authenticated']) caller,
          unnest(array['record_dispute(text, text, uuid, text, text, text, text)', 'end_subscription(uuid, text, text)']) f
    where has_function_privilege(caller, 'public.' || f, 'EXECUTE')),
  null, 'neither browser role can call the two functions of the API');
select is(
  (select string_agg(caller || ' ' || f, ', ')
     from unnest(array['anon', 'authenticated', 'service_role']) caller,
          unnest(array['pause_term(text)', 'pause_pack(text)', 'take_from_pack(text, integer, text)', 'return_purchase(text)', 'end_term(uuid)', 'keep_returned_term(uuid)']) f
    where has_function_privilege(caller, 'public.' || f, 'EXECUTE')),
  null, 'the steps inside are called by those functions alone');

-- --------------------------------------------------------------------------
-- 98–99 · A deleted account takes its disputes with it
-- --------------------------------------------------------------------------
delete from auth.users where id = '98000000-0000-4000-a000-000000000001';
select is((select count(*) from public.billing_disputes where user_id = '98000000-0000-4000-a000-000000000001'), 0::bigint,
  'the rows of a deleted account are gone');
set local role service_role;
select results_eq(
  $$ select public.record_dispute('dp_september', 'won', '98000000-0000-4000-a000-000000000001', 'pi_september', 'pack', null, 'cs_september'),
            (select count(*) from public.billing_disputes where user_id = '98000000-0000-4000-a000-000000000001') $$,
  $$ values (false, 0::bigint) $$, 'a later event for it is answered and writes nothing');

select * from finish();
rollback;
