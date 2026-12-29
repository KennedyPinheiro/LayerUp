alter table public.avaliacoes
  add column if not exists anonima boolean not null default true,
  add column if not exists midias jsonb not null default '[]'::jsonb;

alter table public.avaliacoes
  drop constraint if exists avaliacoes_midias_array_check;
alter table public.avaliacoes
  add constraint avaliacoes_midias_array_check check (jsonb_typeof(midias) = 'array');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avaliacoes',
  'avaliacoes',
  true,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "midias_avaliacoes_leitura_publica" on storage.objects;
create policy "midias_avaliacoes_leitura_publica" on storage.objects
for select to public
using (bucket_id = 'avaliacoes');

drop policy if exists "midias_avaliacoes_envio_proprio" on storage.objects;
create policy "midias_avaliacoes_envio_proprio" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'avaliacoes'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "midias_avaliacoes_remocao_propria" on storage.objects;
create policy "midias_avaliacoes_remocao_propria" on storage.objects
for delete to authenticated
using (
  bucket_id = 'avaliacoes'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create or replace view public.avaliacoes_publicas
with (security_barrier = true)
as
  select id, produto_id, nota, comentario, criado_em, anonima, midias
  from public.avaliacoes;

revoke all on public.avaliacoes_publicas from public;
grant select on public.avaliacoes_publicas to anon, authenticated;
