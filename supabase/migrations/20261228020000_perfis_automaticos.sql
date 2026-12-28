create or replace function public.layerup_criar_perfil_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, nome)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'nome', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      ''
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.layerup_criar_perfil_usuario() from public;

create trigger layerup_apos_cadastro_criar_perfil
after insert on auth.users
for each row execute function public.layerup_criar_perfil_usuario();

insert into public.perfis (id, nome)
select
  u.id,
  coalesce(
    nullif(u.raw_user_meta_data ->> 'nome', ''),
    nullif(u.raw_user_meta_data ->> 'full_name', ''),
    nullif(u.raw_user_meta_data ->> 'name', ''),
    ''
  )
from auth.users as u
on conflict (id) do nothing;
