alter table public.produtos
add column imagens text[] not null default '{}'
check (cardinality(imagens) <= 8);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'imagens-produtos',
  'imagens-produtos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "imagens_produtos_leitura_publica" on storage.objects;
create policy "imagens_produtos_leitura_publica"
on storage.objects for select to public
using (bucket_id = 'imagens-produtos');

drop policy if exists "imagens_produtos_envio_vendedor" on storage.objects;
create policy "imagens_produtos_envio_vendedor"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'imagens-produtos'
  and (select public.layerup_e_vendedor())
);

drop policy if exists "imagens_produtos_atualizacao_vendedor" on storage.objects;
create policy "imagens_produtos_atualizacao_vendedor"
on storage.objects for update to authenticated
using (
  bucket_id = 'imagens-produtos'
  and (select public.layerup_e_vendedor())
)
with check (
  bucket_id = 'imagens-produtos'
  and (select public.layerup_e_vendedor())
);

drop policy if exists "imagens_produtos_remocao_vendedor" on storage.objects;
create policy "imagens_produtos_remocao_vendedor"
on storage.objects for delete to authenticated
using (
  bucket_id = 'imagens-produtos'
  and (select public.layerup_e_vendedor())
);
