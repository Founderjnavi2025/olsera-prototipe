-- One-time 7-day Premium trial.
create or replace function public.start_premium_trial()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_subscription public.subscriptions;
begin
  if v_user_id is null then
    raise exception 'You must be logged in to start a trial.';
  end if;

  if exists (
    select 1
    from public.subscriptions
    where user_id = v_user_id
      and payment_provider = 'free_trial'
  ) then
    raise exception 'Your free trial has already been used.';
  end if;

  if exists (
    select 1
    from public.subscriptions
    where user_id = v_user_id
      and plan = 'premium'
      and status in ('active', 'trialing')
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at > now())
  ) then
    raise exception 'You already have an active membership.';
  end if;

  insert into public.subscriptions (
    user_id,
    plan,
    status,
    starts_at,
    ends_at,
    payment_provider
  )
  values (
    v_user_id,
    'premium',
    'trialing',
    now(),
    now() + interval '7 days',
    'free_trial'
  )
  returning * into v_subscription;

  return jsonb_build_object(
    'id', v_subscription.id,
    'plan', v_subscription.plan,
    'status', v_subscription.status,
    'starts_at', v_subscription.starts_at,
    'ends_at', v_subscription.ends_at,
    'created_at', v_subscription.created_at,
    'payment_provider', v_subscription.payment_provider
  );
end;
$$;

revoke all on function public.start_premium_trial() from public;
grant execute on function public.start_premium_trial() to authenticated;
