alter table public.perfis
add column foto_perfil text not null default '';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fotos-perfil',
  'fotos-perfil',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "fotos_perfil_leitura_propria"
on storage.objects for select to authenticated
using (
  bucket_id = 'fotos-perfil'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "fotos_perfil_envio_proprio"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'fotos-perfil'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "fotos_perfil_atualizacao_propria"
on storage.objects for update to authenticated
using (
  bucket_id = 'fotos-perfil'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
)
with check (
  bucket_id = 'fotos-perfil'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "fotos_perfil_remocao_propria"
on storage.objects for delete to authenticated
using (
  bucket_id = 'fotos-perfil'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
