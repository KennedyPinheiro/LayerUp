alter table public.avaliacoes
  add column if not exists variante text
  check (variante is null or (length(trim(variante)) between 1 and 160));

create or replace function public.layerup_validar_variante_avaliacao()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_opcao text := trim(coalesce(new.variante, ''));
begin
  if v_opcao = '' then
    new.variante := null;
    return new;
  end if;

  if left(v_opcao, 5) = 'Cor: '
    and exists (
      select 1
      from public.itens_pedido as ip
      join public.pedidos as p on p.id = ip.pedido_id
      where ip.produto_id = new.produto_id
        and p.comprador_id = new.comprador_id
        and p.status in ('aceito', 'em_producao', 'concluido')
        and trim(ip.cor) = substring(v_opcao from 6)
    ) then
    new.variante := v_opcao;
    return new;
  end if;

  if left(v_opcao, 8) = 'Modelo: '
    and exists (
      select 1
      from public.itens_pedido as ip
      join public.pedidos as p on p.id = ip.pedido_id
      where ip.produto_id = new.produto_id
        and p.comprador_id = new.comprador_id
        and p.status in ('aceito', 'em_producao', 'concluido')
        and trim(ip.nome_produto) = substring(v_opcao from 9)
    ) then
    new.variante := v_opcao;
    return new;
  end if;

  raise exception 'A cor ou o modelo informado não consta em um pedido concluído deste comprador.';
end;
$$;

revoke all on function public.layerup_validar_variante_avaliacao() from public;

drop trigger if exists avaliacoes_validar_variante on public.avaliacoes;
create trigger avaliacoes_validar_variante
before insert or update of produto_id, comprador_id, variante
on public.avaliacoes
for each row execute function public.layerup_validar_variante_avaliacao();

create or replace view public.avaliacoes_publicas
with (security_barrier = true)
as
  select id, produto_id, nota, comentario, criado_em, anonima, midias, variante
  from public.avaliacoes;

revoke all on public.avaliacoes_publicas from public;
grant select on public.avaliacoes_publicas to anon, authenticated;
