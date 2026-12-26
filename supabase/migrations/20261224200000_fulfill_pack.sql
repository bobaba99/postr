-- Postr · fulfill_pack(): one paid checkout gives its credits once
--
-- Stripe may send checkout.session.completed more than once, and two copies
-- can reach the API at the same moment. The API used to look the session up,
-- grant the credits, and write the session down as three requests: two
-- copies that both looked first both granted
-- (docs/bugs/2026-12-24-one-pack-gives-six-credits.md).
--
-- Here the three steps are one transaction. The session's primary key lets
-- one copy through; a second one waits for it, and then finds the session.
-- When a step fails, all of it is taken back, so Stripe's next try grants.

create or replace function public.fulfill_pack(
  p_session_id text,
  p_user_id uuid,
  p_sku text,
  p_credits integer,
  p_customer_id text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_balance integer;
begin
  if p_sku is null or p_sku not in ('pack', 'review_pack') then
    raise exception 'fulfill_pack: unknown pack %', p_sku;
  end if;

  -- The session first: its foreign key locks the account, and the credits
  -- lock the buyer's row. An account deletion locks in the same order, so
  -- the two never wait for each other.
  --
  -- credits_granted counts export credits alone. The refund picks its pack
  -- by them, and a review pack is refunded by hand.
  insert into public.billing_fulfilled_sessions (session_id, user_id, credits_granted)
  values (p_session_id, p_user_id, case p_sku when 'pack' then p_credits else 0 end)
  on conflict (session_id) do nothing;
  if not found then
    return false;
  end if;

  if p_sku = 'pack' then
    v_balance := public.grant_export_credits(p_user_id, p_credits);
  else
    v_balance := public.grant_review_credits(p_user_id, p_credits);
  end if;
  if v_balance is null then
    raise exception 'fulfill_pack: no account % for session %', p_user_id, p_session_id;
  end if;

  -- One Stripe customer belongs to one account (a unique index). An id that
  -- another account holds stays there, and the buyer still gets the credits.
  if p_customer_id is not null then
    begin
      update public.users set stripe_customer_id = p_customer_id where id = p_user_id;
    exception when unique_violation then
      raise warning 'fulfill_pack: customer % belongs to another account than %', p_customer_id, p_user_id;
    end;
  end if;
  return true;
end;
$$;

comment on function public.fulfill_pack(text, uuid, text, integer, text) is
  'Grant the credits of one paid pack checkout, once: the session, the '
  'credits and the Stripe customer id in one transaction. False when the '
  'session was fulfilled before. service_role only (called by the billing '
  'webhook).';

revoke all on function public.fulfill_pack(text, uuid, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.fulfill_pack(text, uuid, text, integer, text)
  to service_role;
