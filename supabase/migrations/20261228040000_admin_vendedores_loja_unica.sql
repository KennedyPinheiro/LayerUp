-- A LayerUp is one store. Authorized sellers share its catalog and requests.
-- vendedor_id remains as the operator responsible for an order/request and as
-- the creator on products; it does not define a separate storefront.

create or replace function public.layerup_e_vendedor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users as u
    where u.id = (select auth.uid())
      and u.raw_app_meta_data ->> 'tipo_perfil' in ('vendedor', 'admin')
  );
$$;

revoke all on function public.layerup_e_vendedor() from public;
grant execute on function public.layerup_e_vendedor() to anon, authenticated;

create or replace function public.layerup_vendedor_principal_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users as u
  where u.raw_app_meta_data ->> 'tipo_perfil' in ('admin', 'vendedor')
  order by case when u.raw_app_meta_data ->> 'tipo_perfil' = 'admin' then 0 else 1 end,
           u.created_at
  limit 1;
$$;

revoke all on function public.layerup_vendedor_principal_id() from public;
grant execute on function public.layerup_vendedor_principal_id() to authenticated;

-- Keep existing orders and custom requests in the shared store history.
update public.pedidos
set vendedor_id = public.layerup_vendedor_principal_id()
where public.layerup_vendedor_principal_id() is not null
  and vendedor_id <> public.layerup_vendedor_principal_id();

update public.encomendas_personalizadas
set vendedor_id = public.layerup_vendedor_principal_id()
where public.layerup_vendedor_principal_id() is not null
  and vendedor_id <> public.layerup_vendedor_principal_id();

drop function if exists public.layerup_usuario_pode_vender(uuid);
drop function if exists public.layerup_listar_vendedores();

drop policy if exists "perfis_leitura_propria_ou_vendedor" on public.perfis;
drop policy if exists "perfis_leitura_propria_ou_partes" on public.perfis;
create policy "perfis_leitura_propria_ou_operacao_loja" on public.perfis
for select to authenticated
using (
  id = (select auth.uid())
  or (
    (select public.layerup_e_vendedor())
    and (
      exists (
        select 1 from public.pedidos as p
        where p.vendedor_id = (select public.layerup_vendedor_principal_id())
          and p.comprador_id = perfis.id
      )
      or exists (
        select 1 from public.encomendas_personalizadas as e
        where e.vendedor_id = (select public.layerup_vendedor_principal_id())
          and e.comprador_id = perfis.id
      )
    )
  )
);

drop policy if exists "produtos_publicos_visiveis" on public.produtos;
create policy "produtos_publicos_visiveis" on public.produtos
for select to anon, authenticated
using (visivel or (select public.layerup_e_vendedor()));

drop policy if exists "produtos_insercao_vendedor" on public.produtos;
create policy "produtos_insercao_vendedor" on public.produtos
for insert to authenticated
with check ((select public.layerup_e_vendedor()) and vendedor_id = (select auth.uid()));

drop policy if exists "produtos_atualizacao_vendedor" on public.produtos;
create policy "produtos_atualizacao_vendedor" on public.produtos
for update to authenticated
using ((select public.layerup_e_vendedor()))
with check ((select public.layerup_e_vendedor()));

drop policy if exists "produtos_remocao_vendedor" on public.produtos;
create policy "produtos_remocao_vendedor" on public.produtos
for delete to authenticated
using ((select public.layerup_e_vendedor()));

drop policy if exists "pedidos_criacao_comprador" on public.pedidos;
drop policy if exists "pedidos_leitura_das_partes" on public.pedidos;
create policy "pedidos_leitura_das_partes" on public.pedidos
for select to authenticated
using (
  comprador_id = (select auth.uid())
  or (
    (select public.layerup_e_vendedor())
    and vendedor_id = (select public.layerup_vendedor_principal_id())
  )
);
drop policy if exists "pedidos_atualizacao_vendedor" on public.pedidos;
create policy "pedidos_atualizacao_vendedor" on public.pedidos
for update to authenticated
using (
  (select public.layerup_e_vendedor())
  and vendedor_id = (select public.layerup_vendedor_principal_id())
)
with check (vendedor_id = (select public.layerup_vendedor_principal_id()));

drop policy if exists "itens_pedido_leitura_das_partes" on public.itens_pedido;
create policy "itens_pedido_leitura_das_partes" on public.itens_pedido
for select to authenticated using (exists (
  select 1 from public.pedidos as p
  where p.id = pedido_id
    and (
      p.comprador_id = (select auth.uid())
      or (
        (select public.layerup_e_vendedor())
        and p.vendedor_id = (select public.layerup_vendedor_principal_id())
      )
    )
));

drop policy if exists "encomendas_criacao_comprador" on public.encomendas_personalizadas;
drop policy if exists "encomendas_leitura_das_partes" on public.encomendas_personalizadas;
create policy "encomendas_leitura_das_partes" on public.encomendas_personalizadas
for select to authenticated
using (
  comprador_id = (select auth.uid())
  or (
    (select public.layerup_e_vendedor())
    and vendedor_id = (select public.layerup_vendedor_principal_id())
  )
);
drop policy if exists "encomendas_atualizacao_vendedor" on public.encomendas_personalizadas;
create policy "encomendas_criacao_comprador" on public.encomendas_personalizadas
for insert to authenticated
with check (
  comprador_id = (select auth.uid())
  and vendedor_id = (select public.layerup_vendedor_principal_id())
);

create policy "encomendas_atualizacao_vendedor" on public.encomendas_personalizadas
for update to authenticated
using (
  (select public.layerup_e_vendedor())
  and vendedor_id = (select public.layerup_vendedor_principal_id())
)
with check (vendedor_id = (select public.layerup_vendedor_principal_id()));

drop function public.criar_pedido(text, jsonb);

create function public.criar_pedido(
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
  v_vendedor_id uuid := public.layerup_vendedor_principal_id();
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
  if v_vendedor_id is null then
    raise exception 'A operação da loja ainda não está configurada.';
  end if;
  if p_forma_entrega not in ('combinar', 'retirada', 'entrega') then
    raise exception 'Forma de entrega inválida.';
  end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then
    raise exception 'O formato dos itens do pedido é inválido.';
  end if;
  if jsonb_array_length(p_itens) = 0 then
    raise exception 'O pedido precisa conter pelo menos um produto.';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_itens) as entradas(entrada)
    left join public.produtos as p on p.id = (entrada ->> 'productId')::bigint
    where p.id is null or not p.visivel
  ) then
    raise exception 'Um produto do pedido está indisponível.';
  end if;

  for v_produto in
    select p.*
    from public.produtos as p
    where p.id in (
      select distinct (entrada ->> 'productId')::bigint
      from jsonb_array_elements(p_itens) as entradas(entrada)
    )
    order by p.id
    for update
  loop
    select coalesce(sum((entrada ->> 'quantity')::integer), 0)::integer
    into v_quantidade_solicitada
    from jsonb_array_elements(p_itens) as entradas(entrada)
    where (entrada ->> 'productId')::bigint = v_produto.id;

    if v_quantidade_solicitada <= 0 then
      raise exception 'Quantidade inválida para %.', v_produto.nome;
    end if;
    if v_produto.quantidade < v_quantidade_solicitada then
      raise exception 'Estoque insuficiente para o produto %.', v_produto.nome;
    end if;
    if cardinality(v_produto.cores) > 0 and exists (
      select 1
      from jsonb_array_elements(p_itens) as entradas(entrada)
      where (entrada ->> 'productId')::bigint = v_produto.id
        and coalesce(entrada ->> 'color', '') <> all (v_produto.cores)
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
    raise exception 'Os produtos enviados não pertencem ao catálogo da loja.';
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
      (entrada ->> 'productId')::bigint as produto_id,
      coalesce(entrada ->> 'color', '') as cor,
      sum((entrada ->> 'quantity')::integer)::integer as quantidade
    from jsonb_array_elements(p_itens) as entradas(entrada)
    group by (entrada ->> 'productId')::bigint, coalesce(entrada ->> 'color', '')
    order by (entrada ->> 'productId')::bigint, coalesce(entrada ->> 'color', '')
  loop
    select p.nome, coalesce(p.preco_desconto, p.preco) as preco_atual
    into v_produto
    from public.produtos as p
    where p.id = v_item.produto_id;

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
