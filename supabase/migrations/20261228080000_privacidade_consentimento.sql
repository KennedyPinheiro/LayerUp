-- Registro versionado do aceite dos documentos legais da LayerUp.
create table public.aceites_documentos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  documento text not null check (documento in ('termos_de_uso', 'aviso_de_privacidade')),
  versao text not null,
  origem text not null check (origem in ('cadastro_email', 'login_email', 'oauth_google')),
  aceito_em timestamptz not null default now()
);

create index aceites_documentos_usuario_idx
  on public.aceites_documentos (usuario_id, aceito_em desc);

alter table public.aceites_documentos enable row level security;
revoke all on public.aceites_documentos from anon, authenticated;
grant select on public.aceites_documentos to authenticated;

create policy "aceites_leitura_propria"
on public.aceites_documentos for select to authenticated
using (usuario_id = (select auth.uid()));

create or replace function public.layerup_registrar_aceite_legal(
  p_versao_termos text,
  p_versao_privacidade text,
  p_origem text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario_id uuid := auth.uid();
begin
  if v_usuario_id is null then
    raise exception 'É necessário entrar na conta para registrar o aceite.';
  end if;
  if p_versao_termos <> '2026-12-29'
     or p_versao_privacidade <> '2026-12-29'
     or p_origem not in ('login_email', 'oauth_google') then
    raise exception 'Versão ou origem do aceite inválida.';
  end if;

  insert into public.aceites_documentos (usuario_id, documento, versao, origem)
  values
    (v_usuario_id, 'termos_de_uso', p_versao_termos, p_origem),
    (v_usuario_id, 'aviso_de_privacidade', p_versao_privacidade, p_origem);
end;
$$;

revoke all on function public.layerup_registrar_aceite_legal(text, text, text) from public;
grant execute on function public.layerup_registrar_aceite_legal(text, text, text) to authenticated;

-- O aceite do cadastro sem sessão (confirmação de e-mail habilitada) fica
-- registrado no momento em que o Supabase cria o usuário.
create or replace function public.layerup_registrar_aceite_cadastro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'layerup_aceite_termos' = '2026-12-29'
     and new.raw_user_meta_data ->> 'layerup_aceite_privacidade' = '2026-12-29'
     and new.raw_user_meta_data ->> 'layerup_aceite_origem' = 'cadastro_email' then
    insert into public.aceites_documentos (usuario_id, documento, versao, origem)
    values
      (new.id, 'termos_de_uso', '2026-12-29', 'cadastro_email'),
      (new.id, 'aviso_de_privacidade', '2026-12-29', 'cadastro_email');
  end if;
  return new;
end;
$$;

revoke all on function public.layerup_registrar_aceite_cadastro() from public;
create trigger layerup_apos_cadastro_registrar_aceite
after insert on auth.users
for each row execute function public.layerup_registrar_aceite_cadastro();

-- A tabela de avaliações contém o UUID do comprador para controle de autoria.
-- A leitura pública passa a usar uma projeção sem identificador pessoal.
drop policy if exists "avaliacoes_publicas" on public.avaliacoes;
drop policy if exists "avaliacoes_leitura_propria" on public.avaliacoes;
create policy "avaliacoes_leitura_propria" on public.avaliacoes
for select to authenticated
using (comprador_id = (select auth.uid()));

revoke select on public.avaliacoes from anon;
create or replace view public.avaliacoes_publicas
with (security_barrier = true)
as
  select id, produto_id, nota, comentario, criado_em
  from public.avaliacoes;

revoke all on public.avaliacoes_publicas from public;
grant select on public.avaliacoes_publicas to anon, authenticated;
