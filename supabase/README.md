# Supabase

This directory holds the local configuration for the Supabase project and its database migrations. Commit migrations and configuration, but leave out local CLI state such as `.temp/` and all secret files.

## Banco LayerUp

The initial schema migration is `migrations/20261228000000_layerup_marketplace.sql`. It creates Portuguese tables for profiles, products, reviews, orders, order items and custom orders. RLS policies make visible products and reviews public, restrict customer records to their owner, and reserve management actions for trusted roles in `app_metadata`. `migrations/20261228010000_checkout_favorites_custom_delivery.sql` adds favorites, delivery preference for custom requests, and protected checkout. `migrations/20261228020000_perfis_automaticos.sql` creates a `perfis` row for each new Auth user and backfills existing accounts. `migrations/20261228030000_foto_perfil.sql` adds the profile photo path and a private Storage bucket with per-user file policies. `migrations/20261228040000_admin_vendedores_loja_unica.sql` adds Admin authorization and shared seller access to the single store catalog, orders, and custom requests. `migrations/20261228050000_forma_pagamento_pedido.sql` stores the buyer's intended in-person payment method and exposes it to the store team. `migrations/20261228060000_catalogo_publico_seeder_tipos.sql` adds 3D-print product types and a visible-only security-definer catalog function.

`migrations/20261228070000_imagens_multiplas_produtos.sql` adds an ordered image path list to each product and the public-read `imagens-produtos` Storage bucket. Product images are limited to eight files, 5 MB each, in JPG, PNG or WebP format. The first path in `produtos.imagens` is the cover; authorized store sellers can upload, update and remove these files. `migrations/20261228080000_privacidade_consentimento.sql` records versioned legal acceptances and exposes public reviews through a projection that omits the reviewer's account UUID.

`migrations/20261229090000_avaliacoes_midias.sql` adds an anonymous-publication flag and image/video paths to reviews, exposes only those fields through the public review view, and creates a public-read Storage bucket with uploads and deletes scoped to the authenticated user's folder. Review attachments are limited to 25 MB each and JPG, PNG, WebP, MP4 or WebM.

`migrations/20261229100000_vitrine_home.sql` adds seller-curated home highlights and a store-wide limit from 4 to 24 products. The public home list prioritizes manual selections, discounted products and best sellers (orders accepted, in production or completed), then fills any gaps with visible products.

`migrations/20261229110000_avaliacao_variante.sql` stores the purchased color or model with a review, validates that it appears on one of the buyer's accepted, in-production or completed orders, and exposes that variation through the public review projection.

`migrations/20261229120000_mensagens_pedidos.sql` creates private order messages readable and writable only by the buyer and the authorized store seller. Sellers can send messages from the order panel; buyers see them under “Minhas compras”. The panel also allows the seller to accept, cancel, start production, or complete an order.

`migrations/20261229130000_notificacoes_pedidos.sql` creates a buyer-only notification inbox. Order state changes create an internal notification and, when `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are configured, send an email through the Resend API. Verify the sender domain in Resend and keep both variables server-only.

`migrations/20270101010000_aceite_legal_2027.sql` updates the accepted legal-document version to `2027-01-01` for new email and Google signups. Existing accounts keep their historical acceptance; a reacceptance flow has not been implemented. Apply this migration before deploying the matching application version.

The trusted roles are stored in `app_metadata.tipo_perfil`: `admin` for the seeded administrator and `vendedor` for accounts authorized by that Admin. Never set either role in the public signup form or in `user_metadata`. After a role change, the user should sign in again so the session token contains the updated claim.

## Aplicar a migração ao projeto remoto

1. Instale/execute a Supabase CLI e autentique:

   ```bash
   npx supabase login
   ```

2. Vincule o workspace ao projeto Supabase pelo `project ref`:

   ```bash
   npx supabase link --project-ref SEU_PROJECT_REF
   ```

3. Revise o destino e aplique as migrações pendentes:

   ```bash
   npx supabase migration list --remote
   npx supabase db push --remote
   ```

O comando `db push` altera o schema remoto. Rode-o somente após confirmar que o `project ref` aponta para o projeto LayerUp desejado. A sequência segue o fluxo documentado pela [Supabase para migrações remotas](https://supabase.com/docs/guides/deployment/database-migrations).

Para habilitar a aplicação Next.js, copie `.env.example` para `.env.local` e configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com a URL e a chave publicável do projeto. `NEXT_PUBLIC_SUPABASE_ANON_KEY` também é aceita para projetos que ainda usam a chave legada. Nunca coloque uma chave `service_role` ou secret em variáveis `NEXT_PUBLIC_*`.

## Anexos e conversas de encomendas

Solicitações personalizadas aceitam anexos no bucket privado `arquivos-encomendas`. Os caminhos incluem o UUID do comprador e da solicitação; políticas de Storage limitam upload ao comprador e leitura às partes da solicitação. A interface entrega URLs assinadas válidas por cinco minutos. `mensagens_encomendas` usa políticas RLS equivalentes para restringir a conversa ao comprador e vendedores/admins autorizados. Essas regras isolam o acesso dentro do app; não implementam criptografia ponta a ponta.

## Estado da integração

O catálogo público e o painel do vendedor leem e gravam produtos no Supabase. Avaliações, solicitações personalizadas, dados do perfil, favoritos vinculados à conta autenticada, histórico de pedidos, mensagens privadas entre comprador e loja e notificações também usam as tabelas remotas. Favoritos não são salvos para visitantes nem migrados entre contas; ao tentar favoritar como visitante, a aplicação pede login e conclui a ação após a autenticação. O carrinho fica no navegador até o checkout; nesse momento a função `criar_pedido` valida preços e estoque no banco e registra o pedido.

Rode `npx supabase db push --remote` para aplicar as migrações pendentes. Depois confira com `npx supabase migration list --remote`; compare todas as versões locais e remotas, inclusive `20270101000000_custom_requests_private_chat`. O status local e remoto precisa coincidir.

O QR de conexão do Baileys é servido pelo processo Node.js persistente `npm run whatsapp:service`. O Next.js autentica o Admin ou vendedor e encaminha apenas as operações da sessão do próprio usuário para esse serviço por `WHATSAPP_SERVICE_URL` e `WHATSAPP_SERVICE_TOKEN`. As credenciais pareadas ficam em `WHATSAPP_SESSION_DIR`, fora do Git; use armazenamento persistente e privado na hospedagem. Admin e vendedor mantêm sessões separadas. O vínculo por QR está implementado; o envio automático de avisos de novas encomendas ainda precisa ser conectado.

Os e-mails de mudança de estado de pedido usam a API HTTP do Resend no servidor. Configure `RESEND_API_KEY` e `RESEND_FROM_EMAIL` nas variáveis de ambiente da implantação, com um remetente de domínio verificado no Resend. A caixa interna de notificações funciona pelo Supabase mesmo quando o e-mail não está configurado.

Run `npx supabase --help` to see the available CLI commands, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Admin e vendedores

O Admin é um usuário Supabase Auth com `app_metadata.tipo_perfil = admin`. Para inicializá-lo, crie e confirme a conta pelo LayerUp, configure `SUPABASE_SERVICE_ROLE_KEY` e `LAYERUP_ADMIN_EMAIL` no `.env.local` ignorado pelo Git, então rode `npm run seed:admin`. A conta indicada pelo e-mail precisa já existir. Depois, saia e entre novamente para o token receber o papel.

O Admin usa `/minha-conta` como comprador, `/painel-vendedor` para o próprio catálogo e `/admin` para conceder ou remover acesso pelo e-mail. A rota administrativa valida a sessão e o papel antes de usar a chave de servidor. Nunca coloque essa chave em `NEXT_PUBLIC_*`, no navegador ou no Git. Contas autorizadas devem existir no Supabase Auth antes de serem promovidas. Ao conceder/remover acesso, a pessoa precisa iniciar uma nova sessão para atualizar o token.

LayerUp é uma única loja. Todos os vendedores autorizados operam o mesmo catálogo, estoque, pedidos, avaliações e solicitações personalizadas. O checkout cria um único pedido e a encomenda personalizada vai para a equipe da loja, sem seleção de loja ou vendedor pelo comprador. Remover o acesso de uma conta não apaga nem oculta os produtos cadastrados por ela; outro vendedor autorizado pode continuar gerenciando o catálogo compartilhado.

Após aplicar a migration `20261228060000`, rode `npm run seed:products` para inserir exemplos idempotentes. O script usa a conta Admin definida por `LAYERUP_ADMIN_EMAIL` como responsável dos produtos novos e preserva a visibilidade já escolhida quando atualiza exemplos existentes.

## Notificações de encomendas

O painel já reserva a área de notificações. Baileys precisa rodar como serviço Node.js persistente e manter uma sessão pareada com o WhatsApp do vendedor; não deve rodar dentro do navegador nem em uma função serverless que encerra após cada chamada. Configure o serviço e o armazenamento seguro da sessão antes de ativar os avisos automáticos.
