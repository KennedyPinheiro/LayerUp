-- Payment remains in person; this value tells the store how the buyer plans to pay.
alter table public.pedidos
drop constraint if exists pedidos_forma_pagamento_check;

alter table public.pedidos
add constraint pedidos_forma_pagamento_check
check (forma_pagamento in (
  'presencial', -- legacy value used by the original checkout function
  'a_combinar',
  'pix',
  'dinheiro',
  'cartao_debito',
  'cartao_credito'
));

create function public.criar_pedido(
  p_forma_entrega text,
  p_itens jsonb,
  p_forma_pagamento text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido_id uuid;
begin
  if p_forma_pagamento is null or p_forma_pagamento not in ('a_combinar', 'pix', 'dinheiro', 'cartao_debito', 'cartao_credito') then
    raise exception 'Forma de pagamento inválida.';
  end if;

  -- Reuse the existing transactional checkout validation and stock locking.
  v_pedido_id := public.criar_pedido(p_forma_entrega, p_itens);

  update public.pedidos
  set forma_pagamento = p_forma_pagamento,
      atualizado_em = now()
  where id = v_pedido_id;

  return v_pedido_id;
end;
$$;

revoke all on function public.criar_pedido(text, jsonb, text) from public;
grant execute on function public.criar_pedido(text, jsonb, text) to authenticated;
