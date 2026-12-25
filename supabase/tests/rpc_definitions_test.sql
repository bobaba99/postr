-- ==========================================================================
-- pgTAP · RPC definition pins
-- ==========================================================================
--
-- Asserts the security-relevant shape of every SQL RPC: it exists, returns
-- the right type, runs as `security definer`, and pins `search_path`
-- (the definer-hijack guard). Catches "someone dropped/renamed/loosened a
-- function" instantly, with readable diagnostics.
--
-- Run via `npm run db:test` (requires Docker + the local Supabase stack,
-- `npm run db:start`). Everything here runs inside one transaction and
-- rolls back — the database is left untouched.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(62);

-- --------------------------------------------------------------------------
-- Functions exist
-- --------------------------------------------------------------------------
select has_function('public', 'export_my_data', array[]::name[],
  'export_my_data() exists');
select hasnt_function('public', 'delete_own_account', array[]::name[],
  'delete_own_account() is dropped — account deletion is POST /account/delete (20260911000000)');
select has_function('public', 'enforce_feedback_rate_limit', array[]::name[],
  'enforce_feedback_rate_limit() exists');
select has_function('public', 'consume_review_credit', array['uuid']::name[],
  'consume_review_credit(uuid) exists');
select has_function('public', 'grant_review_credits', array['uuid', 'integer']::name[],
  'grant_review_credits(uuid, integer) exists');
select has_function('public', 'unlock_glow_up', array['uuid', 'uuid']::name[],
  'unlock_glow_up(uuid, uuid) exists');
select has_function('public', 'fulfill_pack', array['text', 'uuid', 'text', 'integer', 'text']::name[],
  'fulfill_pack(text, uuid, text, integer, text) exists');
select has_function('public', 'mark_paid_export', array['uuid']::name[],
  'mark_paid_export(uuid) exists');
select has_function('public', 'record_refund', array['text', 'uuid', 'text', 'integer', 'integer', 'text']::name[],
  'record_refund(text, uuid, text, integer, integer, text) exists');
select has_function('public', 'record_dispute', array['text', 'text', 'uuid', 'text', 'text', 'text', 'text']::name[],
  'record_dispute(text, text, uuid, text, text, text, text) exists');
select has_function('public', 'end_subscription', array['uuid', 'text', 'text']::name[],
  'end_subscription(uuid, text, text) exists');

-- --------------------------------------------------------------------------
-- Return types
-- --------------------------------------------------------------------------
select function_returns('public', 'export_my_data', array[]::name[], 'jsonb',
  'export_my_data() returns jsonb');
select function_returns('public', 'enforce_feedback_rate_limit', array[]::name[], 'trigger',
  'enforce_feedback_rate_limit() returns trigger');
select function_returns('public', 'consume_review_credit', array['uuid']::name[], 'integer',
  'consume_review_credit(uuid) returns integer');
select function_returns('public', 'grant_review_credits', array['uuid', 'integer']::name[], 'integer',
  'grant_review_credits(uuid, integer) returns integer');
select function_returns('public', 'unlock_glow_up', array['uuid', 'uuid']::name[], 'jsonb',
  'unlock_glow_up(uuid, uuid) returns jsonb');
select function_returns('public', 'fulfill_pack', array['text', 'uuid', 'text', 'integer', 'text']::name[], 'boolean',
  'fulfill_pack() returns boolean');
select function_returns('public', 'mark_paid_export', array['uuid']::name[], 'boolean',
  'mark_paid_export(uuid) returns boolean');
select function_returns('public', 'record_refund', array['text', 'uuid', 'text', 'integer', 'integer', 'text']::name[], 'boolean',
  'record_refund() returns boolean');
select function_returns('public', 'record_dispute', array['text', 'text', 'uuid', 'text', 'text', 'text', 'text']::name[], 'boolean',
  'record_dispute() returns boolean');
select function_returns('public', 'end_subscription', array['uuid', 'text', 'text']::name[], 'void',
  'end_subscription(uuid, text, text) returns nothing');

-- --------------------------------------------------------------------------
-- security definer — all three read/write across RLS boundaries on purpose
-- --------------------------------------------------------------------------
select is_definer('public', 'export_my_data', array[]::name[],
  'export_my_data() is security definer');
select is_definer('public', 'enforce_feedback_rate_limit', array[]::name[],
  'enforce_feedback_rate_limit() is security definer');
select is_definer('public', 'consume_review_credit', array['uuid']::name[],
  'consume_review_credit(uuid) is security definer');
select is_definer('public', 'grant_review_credits', array['uuid', 'integer']::name[],
  'grant_review_credits(uuid, integer) is security definer');
select is_definer('public', 'unlock_glow_up', array['uuid', 'uuid']::name[],
  'unlock_glow_up(uuid, uuid) is security definer');
select is_definer('public', 'fulfill_pack', array['text', 'uuid', 'text', 'integer', 'text']::name[],
  'fulfill_pack() is security definer');
select is_definer('public', 'mark_paid_export', array['uuid']::name[],
  'mark_paid_export(uuid) is security definer');
select is_definer('public', 'record_refund', array['text', 'uuid', 'text', 'integer', 'integer', 'text']::name[],
  'record_refund() is security definer');
select is_definer('public', 'record_dispute', array['text', 'text', 'uuid', 'text', 'text', 'text', 'text']::name[],
  'record_dispute() is security definer');
select is_definer('public', 'end_subscription', array['uuid', 'text', 'text']::name[],
  'end_subscription(uuid, text, text) is security definer');

-- --------------------------------------------------------------------------
-- Pinned search_path — a security definer function without one is open to
-- search_path-based privilege escalation
-- --------------------------------------------------------------------------
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'export_my_data'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'export_my_data() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'enforce_feedback_rate_limit'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'enforce_feedback_rate_limit() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'consume_review_credit'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'consume_review_credit() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'grant_review_credits'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'grant_review_credits() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'unlock_glow_up'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'unlock_glow_up() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'fulfill_pack'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'fulfill_pack() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'mark_paid_export'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'mark_paid_export() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'record_refund'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'record_refund() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'record_dispute'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'record_dispute() pins search_path');
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'end_subscription'
      and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')
  ),
  'end_subscription() pins search_path');

-- --------------------------------------------------------------------------
-- Wiring + grants
--
-- 20260610120000_rpc_grant_hardening.sql revoked the default PUBLIC
-- EXECUTE grant, so grants are a real access boundary: only `authenticated`
-- may call the user-facing RPCs. delete_own_account() no longer exists
-- (20260911000000_account_delete_hardening.sql dropped it — account
-- deletion goes through POST /account/delete, apps/api/src/account.ts,
-- which cancels Stripe billing and removes Storage objects first). The negative
-- assertions below pin that — has_function_privilege('anon', ...) sees
-- privileges inherited via PUBLIC, so they also catch a drop+recreate that
-- silently resurrects the default grant. The auth.uid() guards inside each
-- body stay covered behaviorally: export_my_data() raises P0001
-- unauthenticated (export_my_data_test.sql).
-- --------------------------------------------------------------------------
select has_trigger('public', 'feedback', 'feedback_rate_limit_trigger',
  'rate-limit trigger is attached to public.feedback');

select function_privs_are('public', 'export_my_data', array[]::name[],
  'authenticated', array['EXECUTE'],
  'authenticated role can execute export_my_data()');
select function_privs_are('public', 'is_gallery_admin', array['uuid']::name[],
  'authenticated', array['EXECUTE'],
  'authenticated role can execute is_gallery_admin(uuid)');

select ok(
  not has_function_privilege('anon', 'public.export_my_data()', 'EXECUTE'),
  'anon cannot execute export_my_data()');
select ok(
  not has_function_privilege('anon', 'public.is_gallery_admin(uuid)', 'EXECUTE'),
  'anon cannot execute is_gallery_admin(uuid)');

-- service_role-only RPCs: BOTH browser-facing roles must lack EXECUTE.
select ok(
  not has_function_privilege('anon', 'public.consume_review_credit(uuid)', 'EXECUTE'),
  'anon cannot execute consume_review_credit(uuid)');
select ok(
  not has_function_privilege('anon', 'public.grant_review_credits(uuid, integer)', 'EXECUTE'),
  'anon cannot execute grant_review_credits(uuid, integer)');
select ok(
  not has_function_privilege('authenticated', 'public.consume_review_credit(uuid)', 'EXECUTE'),
  'authenticated cannot execute consume_review_credit(uuid)');
select ok(
  not has_function_privilege('authenticated', 'public.grant_review_credits(uuid, integer)', 'EXECUTE'),
  'authenticated cannot execute grant_review_credits(uuid, integer)');
select ok(
  not has_function_privilege('anon', 'public.unlock_glow_up(uuid, uuid)', 'EXECUTE'),
  'anon cannot execute unlock_glow_up(uuid, uuid)');
select ok(
  not has_function_privilege('authenticated', 'public.unlock_glow_up(uuid, uuid)', 'EXECUTE'),
  'authenticated cannot execute unlock_glow_up(uuid, uuid)');
select ok(
  not has_function_privilege('anon', 'public.fulfill_pack(text, uuid, text, integer, text)', 'EXECUTE'),
  'anon cannot execute fulfill_pack()');
select ok(
  not has_function_privilege('authenticated', 'public.fulfill_pack(text, uuid, text, integer, text)', 'EXECUTE'),
  'authenticated cannot execute fulfill_pack()');
select ok(
  not has_function_privilege('anon', 'public.mark_paid_export(uuid)', 'EXECUTE'),
  'anon cannot execute mark_paid_export()');
select ok(
  not has_function_privilege('authenticated', 'public.mark_paid_export(uuid)', 'EXECUTE'),
  'authenticated cannot execute mark_paid_export()');
select ok(
  not has_function_privilege('anon', 'public.record_refund(text, uuid, text, integer, integer, text)', 'EXECUTE'),
  'anon cannot execute record_refund()');
select ok(
  not has_function_privilege('authenticated', 'public.record_refund(text, uuid, text, integer, integer, text)', 'EXECUTE'),
  'authenticated cannot execute record_refund()');
select ok(
  not has_function_privilege('anon', 'public.record_dispute(text, text, uuid, text, text, text, text)', 'EXECUTE'),
  'anon cannot execute record_dispute()');
select ok(
  not has_function_privilege('authenticated', 'public.record_dispute(text, text, uuid, text, text, text, text)', 'EXECUTE'),
  'authenticated cannot execute record_dispute()');
select ok(
  not has_function_privilege('anon', 'public.end_subscription(uuid, text, text)', 'EXECUTE'),
  'anon cannot execute end_subscription()');
select ok(
  not has_function_privilege('authenticated', 'public.end_subscription(uuid, text, text)', 'EXECUTE'),
  'authenticated cannot execute end_subscription()');

select * from finish();
rollback;
