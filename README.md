# LayerUp

Loja única responsiva para produtos impressos em 3D. O Admin autoriza as contas que podem operar a loja; vendedores autorizados compartilham o mesmo catálogo, estoque, avaliações, pedidos e encomendas. Todas as contas também podem comprar.

## Funcionalidades atuais

- Loja com busca, categorias, ofertas e produtos em destaque.
- Páginas dedicadas `/ofertas` e `/personalizados`; solicitações personalizadas aceitam referências e arquivos 3D e abrem uma conversa privada na conta.
- Página de produto com detalhes, galeria, seleção de cor, estoque, favoritos e avaliações.
- Carrinho com seleção múltipla, quantidade e cor por item. A confirmação da compra mostra os itens, quantidades, valores e total; o comprador informa como pretende pagar presencialmente, e essa informação fica visível para a equipe da loja.
- Login e criação de conta por e-mail e Google usando Supabase Auth.
- Área **Minha conta** com dados, compras, favoritos e avaliações.
- Painel do vendedor em `/painel-vendedor`, com cadastro e edição de produtos, preço promocional, estoque, cores, visibilidade, avaliações e solicitações personalizadas.
- Área Admin em `/admin` para autorizar vendedores por e-mail. O Admin continua podendo comprar e também opera o catálogo compartilhado no painel do vendedor.
- Seeder idempotente para catálogo de impressão 3D com chaveiros, action figures, luminária personalizada, kit natalino, vasos e organização.
- Tema claro e escuro, layout responsivo e componentes MUI.

## Estado dos dados

O catálogo, avaliações, solicitações personalizadas, dados de conta, foto de perfil, histórico de pedidos e comprovantes de aceite legal usam o Supabase. Anexos de encomendas ficam no bucket privado `arquivos-encomendas`; leitura usa RLS e URLs assinadas de cinco minutos. Mensagens ficam em `mensagens_encomendas` e são acessíveis ao comprador da solicitação e à equipe vendedora autorizada. O carrinho continua local até o checkout, quando a função SQL `criar_pedido` confere preços e estoque e cria um pedido para a loja, guardando também a forma de pagamento presencial escolhida. A migração inicial (`20261228000000`) já foi aplicada ao projeto remoto; migrações seguintes cobrem favoritos, perfis, fotos, acesso Admin/vendedor compartilhado, formas de pagamento, catálogo, imagens, aceites legais e o novo chat/anexos. Aplique pendências com `npx supabase db push --remote` e confira com `npx supabase migration list --remote`.

O cadastro exige aceite explícito dos Termos de Uso e do Aviso de Privacidade. Os documentos abrem em modais no cadastro e no rodapé. A versão, data, conta e origem do aceite são registradas na tabela `aceites_documentos`; o login de uma conta existente não exige novo aceite. Confirme as informações dos fornecedores, regiões de processamento e prazos de retenção antes da operação pública.

O inventário, o processo de mudanças e as pendências de privacidade/segurança estão em [`docs/privacidade-seguranca-controles.md`](docs/privacidade-seguranca-controles.md). Controlador, retenção e regiões dos fornecedores seguem pendentes. A implementação técnica não equivale a certificação ISO nem substitui a validação jurídica dos documentos.

O painel do vendedor é exibido para sessões com `app_metadata.tipo_perfil` igual a `vendedor` ou `admin`. O Admin pode comprar, gerenciar o catálogo compartilhado e conceder ou remover acesso de vendedor para contas existentes. Os papéis ficam em `app_metadata`, nunca no formulário de cadastro; as políticas RLS também os verificam no banco.

O carrinho e as telas de produto usam ilustrações locais de demonstração. Upload e armazenamento de fotos reais de produtos ainda não estão implementados.

### Chaves locais do navegador

| Chave | Dados |
| --- | --- |
| `layerup-carrinho` | Itens, quantidades e cores até o checkout |
| `layerup-tema` | Preferência de tema claro ou escuro |
| `layerup-vendedor-produtos` | Cache e dados de demonstração legados |
| `layerup-favorito-pendente` | Ação de favoritar aguardando a autenticação, mantida apenas na sessão atual |
| `layerup-avaliacoes` | Chave legada; novas avaliações vão ao Supabase |
| `layerup-pedidos` | Chave legada; novos pedidos vão ao Supabase |
| `layerup-encomendas-personalizadas` | Chave legada; novas solicitações vão ao Supabase |

## Rotas

| Rota | Conteúdo |
| --- | --- |
| `/` | Loja e catálogo |
| `/busca?q=termo` | Resultados com filtros de categoria e preço e ordenação |
| `/produto/[id]` | Detalhe do produto |
| `/carrinho` | Carrinho e registro do pedido |
| `/minha-conta` | Perfil do comprador e histórico de pedidos |
| `/painel-vendedor` | Ferramentas das contas autorizadas a vender |
| `/admin` | Administração de acessos de vendedores |
| `/auth/callback` | Retorno de autenticação do Supabase |

## Tecnologias

- Next.js 16 com App Router e React 19
- TypeScript
- Material UI (MUI)
- Supabase Auth com `@supabase/ssr`
- CSS global para tema, animações e responsividade

## Requisitos

- Node.js 20.9.0 ou superior
- npm
- Projeto Supabase para habilitar login por e-mail e Google

## Configuração local

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env.local` e informe a URL e a chave publicável do projeto Supabase (a chave `anon` legada também é aceita):

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sua-chave-publicavel
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. No Supabase, habilite os provedores de autenticação desejados. Adicione `http://localhost:3000/auth/callback` em **Authentication → URL Configuration → Redirect URLs**. No Google Cloud, o URI de retorno autorizado é o callback do projeto Supabase (`https://SEU-PROJETO.supabase.co/auth/v1/callback`), não a rota da aplicação.

4. Inicie o servidor:

   ```bash
   npm run dev
   ```

5. Acesse [http://localhost:3000](http://localhost:3000).

Para criar o primeiro Admin, primeiro crie e confirme a conta pelo formulário do LayerUp. Depois adicione `SUPABASE_SERVICE_ROLE_KEY` e `LAYERUP_ADMIN_EMAIL` ao `.env.local` (a chave de servidor nunca recebe prefixo `NEXT_PUBLIC_`) e rode `npm run seed:admin`. Saia e entre nessa conta; o link Admin aparecerá no cabeçalho. As contas que o Admin autorizar como vendedores também precisam existir no Supabase Auth.

Depois aplique as migrações pendentes com `npx supabase db push --remote` e rode `npm run seed:products` para inserir exemplos visíveis no catálogo. O seeder atualiza produtos de exemplo com o mesmo nome em vez de duplicá-los.

Sem as variáveis do Supabase, as telas da loja continuam acessíveis, mas login, cadastro e recursos protegidos por sessão não funcionarão.

## Scripts

```bash
npm run dev    # servidor local
npm run build  # build de produção
npm run start  # inicia o build de produção
npm run lint   # ESLint
```

## Estrutura principal

```text
src/
├── app/                         # rotas do App Router
├── components/
│   ├── marketplace/             # loja, conta, carrinho e painel do vendedor
│   └── theme/                   # provedor dos temas claro e escuro
└── lib/                         # catálogo de demonstração e clientes Supabase
public/                          # logos e assets estáticos
supabase/                        # configuração local e notas de banco
```

## WhatsApp e Baileys

O Admin e cada vendedor podem vincular seu próprio WhatsApp pelo QR nos painéis `/admin` e `/painel-vendedor`. Para desenvolvimento local, configure `WHATSAPP_SERVICE_TOKEN` no `.env.local`, use o mesmo token no processo Next.js e no serviço e execute `npm run whatsapp:service` em um terminal separado de `npm run dev`. O diretório `.whatsapp-sessions` guarda as credenciais de aparelhos vinculados e não deve ser enviado ao Git.

O serviço Baileys é persistente: em produção, mantenha-o ativo e monte `WHATSAPP_SESSION_DIR` em armazenamento persistente e privado. Configure `WHATSAPP_SERVICE_URL` para que o Next.js alcance esse serviço e mantenha a porta do serviço fora do acesso público. O QR vincula uma conta por usuário. A conexão está disponível; o disparo automático de notificações de encomendas ainda precisa ser ligado ao fluxo de eventos.

## Deploy

### Vercel

1. Importe `KennedyPinheiro/LayerUp` em [vercel.com/new](https://vercel.com/new) e mantenha o framework detectado como **Next.js**. Os comandos padrão do projeto são `npm run build` e `npm run start`.
2. Em **Settings → Environment Variables**, adicione ao menos:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://kcrmrmwavxjxuqshtwio.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sua-chave-publicavel
   NEXT_PUBLIC_SITE_URL=https://SEU-DOMINIO.vercel.app
   ```

   Cadastre as variáveis para **Production** e **Preview** se quiser autenticação também nos deploys de teste. Cadastre `SUPABASE_SERVICE_ROLE_KEY` como segredo de servidor para o seeder do Admin e para a tela `/admin` conceder/remover acesso de vendedor; ela nunca deve ter prefixo `NEXT_PUBLIC_`. `LAYERUP_ADMIN_EMAIL` só é necessária ao executar `npm run seed:admin`.

3. Faça o primeiro deploy e copie o domínio atribuído pela Vercel, por exemplo `https://layerup-....vercel.app`. Defina `NEXT_PUBLIC_SITE_URL` com esse domínio em **Settings → Environment Variables** e faça novo deploy.
4. No Supabase, em **Authentication → URL Configuration**, defina o mesmo domínio como **Site URL** e adicione `https://SEU-DOMINIO.vercel.app/auth/callback` em **Redirect URLs**. Mantenha `http://localhost:3000/auth/callback` para desenvolvimento local. Se adicionar domínio próprio na Vercel, atualize `NEXT_PUBLIC_SITE_URL`, o **Site URL** do Supabase e a lista de redirects.
5. Para Google OAuth, mantenha no Google Cloud o callback do próprio Supabase, no formato `https://kcrmrmwavxjxuqshtwio.supabase.co/auth/v1/callback`, como **Authorized redirect URI**. A URL `/auth/callback` da Vercel vai na lista de redirects do Supabase; ela não substitui o callback do provedor Google.
6. Faça novo deploy depois de alterar variáveis de ambiente. Aplique as migrações pendentes no Supabase e configure o Admin/vendedor antes de operar a loja.

O Next.js e o callback `/auth/callback` são executados na Vercel. O serviço Baileys é um processo persistente separado e não deve ser iniciado dentro de uma função serverless da Vercel; hospede esse serviço em um host que mantenha o processo ativo e configure `WHATSAPP_SERVICE_URL` e `WHATSAPP_SERVICE_TOKEN` na Vercel.
