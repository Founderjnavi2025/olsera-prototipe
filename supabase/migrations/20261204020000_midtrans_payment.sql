create or replace function public.attach_midtrans_payment(
  p_order_id uuid,
  p_midtrans_order_id text,
  p_redirect_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select *
  into v_order
  from public.orders
  where id = p_order_id
    and agent_id = auth.uid()
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.status <> 'pending_payment' then
    raise exception 'Order is not awaiting payment';
  end if;

  if v_order.payment_reference is not null then
    if v_order.payment_reference = p_midtrans_order_id
       and v_order.payment_url = p_redirect_url then
      return;
    end if;

    raise exception 'Payment already attached';
  end if;

  update public.orders
  set
    payment_provider = 'midtrans',
    payment_reference = p_midtrans_order_id,
    payment_url = p_redirect_url,
    updated_at = now()
  where id = p_order_id;
end;
$$;

revoke all on function public.attach_midtrans_payment(uuid,text,text)
from public;

grant execute on function public.attach_midtrans_payment(uuid,text,text)
to authenticated;
