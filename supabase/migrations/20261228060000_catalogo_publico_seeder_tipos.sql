alter table public.produtos
drop constraint if exists produtos_tipo_check;

alter table public.produtos
add constraint produtos_tipo_check
check (tipo in (
  'vaso',
  'luminaria',
  'organizador',
  'suporte',
  'chaveiro',
  'action_figure',
  'luminaria_personalizada',
  'kit_natalino'
));

grant select on public.produtos to anon, authenticated;
alter table public.produtos enable row level security;

drop policy if exists "produtos_publicos_visiveis" on public.produtos;
create policy "produtos_publicos_visiveis" on public.produtos
for select to anon, authenticated
using (visivel is true or (select public.layerup_e_vendedor()));

-- Public catalog reads go through a fixed, visible-only query. This prevents
-- client-side catalog queries from dropping visible products due to RLS role
-- differences while keeping hidden products private to authorized sellers.
create or replace function public.layerup_listar_produtos_visiveis(p_produto_id bigint default null)
returns setof public.produtos
language sql
stable
security definer
set search_path = ''
as $$
  select p.*
  from public.produtos as p
  where p.visivel is true
    and (p_produto_id is null or p.id = p_produto_id)
  order by p.criado_em desc, p.id desc;
$$;

revoke all on function public.layerup_listar_produtos_visiveis(bigint) from public;
grant execute on function public.layerup_listar_produtos_visiveis(bigint) to anon, authenticated;
