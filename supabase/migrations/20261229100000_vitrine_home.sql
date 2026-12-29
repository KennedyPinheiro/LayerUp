alter table public.produtos
  add column if not exists destaque_home boolean not null default false;

create table if not exists public.configuracoes_loja (
  id boolean primary key default true check (id is true),
  limite_destaques smallint not null default 12 check (limite_destaques between 4 and 24),
  atualizado_em timestamptz not null default now()
);

insert into public.configuracoes_loja (id, limite_destaques)
values (true, 12)
on conflict (id) do nothing;

alter table public.configuracoes_loja enable row level security;
grant select, insert, update on public.configuracoes_loja to authenticated;

drop policy if exists "configuracoes_loja_leitura_vendedor" on public.configuracoes_loja;
create policy "configuracoes_loja_leitura_vendedor" on public.configuracoes_loja
for select to authenticated
using ((select public.layerup_e_vendedor()));

drop policy if exists "configuracoes_loja_insercao_vendedor" on public.configuracoes_loja;
create policy "configuracoes_loja_insercao_vendedor" on public.configuracoes_loja
for insert to authenticated
with check ((select public.layerup_e_vendedor()));

drop policy if exists "configuracoes_loja_atualizacao_vendedor" on public.configuracoes_loja;
create policy "configuracoes_loja_atualizacao_vendedor" on public.configuracoes_loja
for update to authenticated
using ((select public.layerup_e_vendedor()))
with check ((select public.layerup_e_vendedor()));

create or replace function public.layerup_listar_destaques_home()
returns setof public.produtos
language sql
stable
security definer
set search_path = ''
as $$
  with config as (
    select limite_destaques::integer as limite
    from public.configuracoes_loja
    where id is true
  ), vendas as (
    select ip.produto_id, sum(ip.quantidade)::bigint as unidades_vendidas
    from public.itens_pedido as ip
    join public.pedidos as ped on ped.id = ip.pedido_id
    where ip.produto_id is not null
      and ped.status in ('aceito', 'em_producao', 'concluido')
    group by ip.produto_id
  ), elegiveis as (
    select p.id, p.destaque_home, p.preco_desconto is not null as em_promocao,
           coalesce(v.unidades_vendidas, 0) as unidades_vendidas,
           p.preco - coalesce(p.preco_desconto, p.preco) as desconto,
           p.atualizado_em, p.criado_em
    from public.produtos as p
    left join vendas as v on v.produto_id = p.id
    where p.visivel is true
  ), manuais_rank as (
    select e.id, row_number() over (order by e.atualizado_em desc, e.id desc) as posicao
    from elegiveis as e
    where e.destaque_home is true
  ), promocoes_rank as (
    select e.id, row_number() over (order by e.unidades_vendidas desc, e.desconto desc, e.criado_em desc, e.id desc) as posicao
    from elegiveis as e
    where e.destaque_home is false and e.em_promocao is true
  ), vendidos_rank as (
    select e.id, row_number() over (order by e.unidades_vendidas desc, e.criado_em desc, e.id desc) as posicao
    from elegiveis as e
    where e.destaque_home is false and e.em_promocao is false and e.unidades_vendidas > 0
  ), escolhidos as (
    select m.id, 1 as grupo, m.posicao from manuais_rank as m
    where m.posicao <= (select limite / 3 from config)
    union all
    select p.id, 2 as grupo, p.posicao from promocoes_rank as p
    where p.posicao <= (select limite / 3 from config)
    union all
    select v.id, 3 as grupo, v.posicao from vendidos_rank as v
    where v.posicao <= (select limite - 2 * (limite / 3) from config)
  ), restantes_rank as (
    select e.id,
           row_number() over (
             order by e.destaque_home desc, e.em_promocao desc,
                      e.unidades_vendidas desc, e.criado_em desc, e.id desc
           ) as posicao
    from elegiveis as e
    where not exists (select 1 from escolhidos as x where x.id = e.id)
  ), selecao as (
    select x.id, x.grupo, x.posicao from escolhidos as x
    union all
    select r.id, 4 as grupo, r.posicao
    from restantes_rank as r
    where r.posicao <= greatest(
      (select limite from config) - (select count(*) from escolhidos), 0
    )
  )
  select p.*
  from selecao as s
  join public.produtos as p on p.id = s.id
  order by s.grupo, s.posicao;
$$;

revoke all on function public.layerup_listar_destaques_home() from public;
grant execute on function public.layerup_listar_destaques_home() to anon, authenticated;
