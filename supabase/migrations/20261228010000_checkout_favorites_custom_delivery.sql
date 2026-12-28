alter table public.encomendas_personalizadas
add column forma_entrega text not null default 'combinar'
check (forma_entrega in ('combinar', 'retirada', 'entrega'));

create table public.favoritos (
  comprador_id uuid not null references auth.users (id) on delete cascade,
  produto_id bigint not null references public.produtos (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (comprador_id, produto_id)
);

alter table public.favoritos enable row level security;
grant select, insert, delete on public.favoritos to authenticated;

create policy "favoritos_leitura_propria" on public.favoritos
for select to authenticated using (comprador_id = (select auth.uid()));

create policy "favoritos_insercao_propria" on public.favoritos
for insert to authenticated with check (comprador_id = (select auth.uid()));

create policy "favoritos_remocao_propria" on public.favoritos
for delete to authenticated using (comprador_id = (select auth.uid()));

create or replace function public.criar_pedido(
  p_forma_entrega text,
  p_itens jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_comprador_id uuid := auth.uid();
  v_vendedor_id uuid;
  v_pedido_id uuid := gen_random_uuid();
  v_codigo text;
  v_produto record;
  v_item record;
  v_quantidade_solicitada integer;
  v_total numeric(10, 2) := 0;
  v_preco numeric(10, 2);
begin
  if v_comprador_id is null then
    raise exception 'É necessário entrar na conta para criar um pedido.';
  end if;
  if p_forma_entrega not in ('combinar', 'retirada', 'entrega') then
    raise exception 'Forma de entrega inválida.';
  end if;
  if jsonb_typeof(p_itens) <> 'array' then
    raise exception 'O formato dos itens do pedido é inválido.';
  end if;
  if jsonb_array_length(p_itens) = 0 then
    raise exception 'O pedido precisa conter pelo menos um produto.';
  end if;

  v_vendedor_id := public.layerup_vendedor_principal_id();
  if v_vendedor_id is null or v_vendedor_id = v_comprador_id then
    raise exception 'A conta principal do vendedor não está configurada.';
  end if;

  -- Lock products in a stable order, validate stock, and calculate totals from
  -- database prices so the browser cannot submit a modified price.
  for v_produto in
    select p.*
    from public.produtos as p
    where p.vendedor_id = v_vendedor_id
      and p.id in (
        select distinct (entry ->> 'productId')::bigint
        from jsonb_array_elements(p_itens) as entries(entry)
      )
    order by p.id
    for update
  loop
    select coalesce(sum((entry ->> 'quantity')::integer), 0)::integer
    into v_quantidade_solicitada
    from jsonb_array_elements(p_itens) as entries(entry)
    where (entry ->> 'productId')::bigint = v_produto.id;

    if not v_produto.visivel or v_quantidade_solicitada <= 0 then
      raise exception 'Um produto do pedido está indisponível.';
    end if;
    if v_produto.quantidade < v_quantidade_solicitada then
      raise exception 'Estoque insuficiente para o produto %.', v_produto.nome;
    end if;
    if cardinality(v_produto.cores) > 0 and exists (
      select 1
      from jsonb_array_elements(p_itens) as entries(entry)
      where (entry ->> 'productId')::bigint = v_produto.id
        and coalesce(entry ->> 'color', '') <> all (v_produto.cores)
    ) then
      raise exception 'Uma cor escolhida para % não está disponível.', v_produto.nome;
    end if;

    v_preco := coalesce(v_produto.preco_desconto, v_produto.preco);
    v_total := v_total + (v_preco * v_quantidade_solicitada);
    update public.produtos
    set quantidade = quantidade - v_quantidade_solicitada,
        atualizado_em = now()
    where id = v_produto.id;
  end loop;

  if v_total <= 0 then
    raise exception 'Os produtos enviados não pertencem ao catálogo do vendedor.';
  end if;

  v_codigo := 'LU-' || upper(substr(replace(v_pedido_id::text, '-', ''), 1, 8));
  insert into public.pedidos (
    id, codigo, comprador_id, vendedor_id, status, forma_entrega, forma_pagamento, valor_total
  ) values (
    v_pedido_id, v_codigo, v_comprador_id, v_vendedor_id,
    'aguardando_confirmacao', p_forma_entrega, 'presencial', v_total
  );

  for v_item in
    select
      (entry ->> 'productId')::bigint as produto_id,
      coalesce(entry ->> 'color', '') as cor,
      sum((entry ->> 'quantity')::integer)::integer as quantidade
    from jsonb_array_elements(p_itens) as entries(entry)
    group by (entry ->> 'productId')::bigint, coalesce(entry ->> 'color', '')
    order by (entry ->> 'productId')::bigint, coalesce(entry ->> 'color', '')
  loop
    select p.nome, coalesce(p.preco_desconto, p.preco) as preco_atual
    into v_produto
    from public.produtos as p
    where p.id = v_item.produto_id and p.vendedor_id = v_vendedor_id;

    insert into public.itens_pedido (
      pedido_id, produto_id, nome_produto, cor, quantidade, preco_unitario
    ) values (
      v_pedido_id, v_item.produto_id, v_produto.nome,
      v_item.cor, v_item.quantidade, v_produto.preco_atual
    );
  end loop;

  return v_pedido_id;
end;
$$;

revoke all on function public.criar_pedido(text, jsonb) from public;
grant execute on function public.criar_pedido(text, jsonb) to authenticated;
revoke insert on public.pedidos from authenticated;
revoke insert on public.itens_pedido from authenticated;
