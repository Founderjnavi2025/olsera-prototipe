create or replace function public.apply_midtrans_notification(
  p_order_code text,
  p_gross_amount numeric,
  p_new_status text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_new_status not in ('paid', 'failed', 'cancelled') then
    raise exception 'Invalid payment status';
  end if;

  update public.orders
  set
    status = p_new_status,
    paid_at = case
      when p_new_status = 'paid' then now()
      else paid_at
    end,
    updated_at = now()
  where order_code = p_order_code
    and payment_provider = 'midtrans'
    and payment_reference = p_order_code
    and selling_price = p_gross_amount
    and status = 'pending_payment';

  return found;
end;
$$;

revoke all on function public.apply_midtrans_notification(text,numeric,text)
from public, anon, authenticated;

grant execute on function public.apply_midtrans_notification(text,numeric,text)
to service_role;
