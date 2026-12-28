# Supabase

This directory holds the local configuration for the Supabase project and its database migrations. Commit migrations and configuration, but leave out local CLI state such as `.temp/` and all secret files.

## Banco LayerUp

The first schema migration is `migrations/20261228000000_layerup_marketplace.sql`. It creates Portuguese tables for profiles, products, reviews, orders, order items and custom orders. RLS policies make visible products and reviews public, restrict customer records to their owner, and reserve management actions for a session with the trusted `app_metadata.tipo_perfil = vendedor` claim.

Assign this claim only to the principal seller account through a trusted administrative process. Do not set it in the public signup form or in `user_metadata`. After changing `app_metadata`, sign the seller in again so the session token contains the updated claim.

## Aplicar a migração ao projeto remoto

1. Instale/execute a Supabase CLI e autentique:

   ```bash
   npx supabase login
   ```

2. Vincule o workspace ao projeto Supabase pelo `project ref`:

   ```bash
   npx supabase link --project-ref SEU_PROJECT_REF
   ```

3. Revise o destino e aplique as migrações:

   ```bash
   npx supabase migration list --remote
   npx supabase db push --remote
   ```

O comando `db push` altera o schema remoto. Rode-o somente após confirmar que o `project ref` aponta para o projeto LayerUp desejado. A sequência segue o fluxo documentado pela [Supabase para migrações remotas](https://supabase.com/docs/guides/deployment/database-migrations).

Para habilitar a aplicação Next.js, copie `.env.example` para `.env.local` e configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com a URL e a chave publicável do projeto. `NEXT_PUBLIC_SUPABASE_ANON_KEY` também é aceita para projetos que ainda usam a chave legada. Nunca coloque uma chave `service_role` ou secret em variáveis `NEXT_PUBLIC_*`.

## Limites atuais

As telas ainda não leem nem escrevem nessas tabelas; catálogo gerenciado, pedidos, avaliações, favoritos e solicitações continuam no armazenamento do navegador. A migração prepara o schema e a segurança do banco, mas a integração das telas com os dados remotos vem depois.

Baileys também não está configurado. O envio requer um serviço Node.js persistente, sessão pareada do WhatsApp do vendedor e segredos mantidos no servidor.

Run `npx supabase --help` to see the available CLI commands, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Conta principal da loja

O painel `/painel-vendedor` aparece somente para uma sessão cujo `app_metadata` contenha `{"tipo_perfil":"vendedor"}`. Configure esse campo na conta principal pelo painel administrativo do Supabase; não atribua o papel pelo formulário público de cadastro.

O catálogo e as solicitações do painel ainda usam armazenamento local do navegador. Antes de publicar o gerenciamento, crie as tabelas em português e políticas RLS para que apenas a conta principal possa alterar produtos e consultar todas as solicitações.

## Notificações de encomendas

O painel já reserva a área de notificações. Baileys precisa rodar como serviço Node.js persistente e manter uma sessão pareada com o WhatsApp do vendedor; não deve rodar dentro do navegador nem em uma função serverless que encerra após cada chamada. Configure o serviço e o armazenamento seguro da sessão antes de ativar os avisos automáticos.
