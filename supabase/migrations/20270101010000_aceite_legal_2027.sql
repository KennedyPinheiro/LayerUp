-- Atualiza a versão dos documentos registrada em novos cadastros.
-- A migração anterior é preservada para manter a trilha histórica.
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
  if p_versao_termos <> '2027-01-01'
     or p_versao_privacidade <> '2027-01-01'
     or p_origem <> 'oauth_google' then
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

create or replace function public.layerup_registrar_aceite_cadastro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'layerup_aceite_termos' = '2027-01-01'
     and new.raw_user_meta_data ->> 'layerup_aceite_privacidade' = '2027-01-01'
     and new.raw_user_meta_data ->> 'layerup_aceite_origem' = 'cadastro_email' then
    insert into public.aceites_documentos (usuario_id, documento, versao, origem)
    values
      (new.id, 'termos_de_uso', '2027-01-01', 'cadastro_email'),
      (new.id, 'aviso_de_privacidade', '2027-01-01', 'cadastro_email');
  end if;
  return new;
end;
$$;

revoke all on function public.layerup_registrar_aceite_cadastro() from public;
