# LayerUp

Loja única responsiva para produtos impressos em 3D. O Admin autoriza as contas que podem operar a loja; vendedores autorizados compartilham o mesmo catálogo, estoque, avaliações, pedidos e encomendas. Todas as contas também podem comprar.

## Funcionalidades atuais

- Loja com busca, categorias, ofertas e produtos em destaque.
- Página de produto com detalhes, galeria, seleção de cor, estoque, favoritos e avaliações.
- Carrinho com seleção múltipla, quantidade e cor por item. A confirmação da compra mostra os itens, quantidades, valores e total; o comprador informa como pretende pagar presencialmente, e essa informação fica visível para a equipe da loja.
- Login e criação de conta por e-mail e Google usando Supabase Auth.
- Área **Minha conta** com dados, compras, favoritos e avaliações.
- Painel do vendedor em `/painel-vendedor`, com cadastro e edição de produtos, preço promocional, estoque, cores, visibilidade, avaliações e solicitações personalizadas.
- Área Admin em `/admin` para autorizar vendedores por e-mail. O Admin continua podendo comprar e também opera o catálogo compartilhado no painel do vendedor.
- Tema claro e escuro, layout responsivo e componentes MUI.

## Estado dos dados

O catálogo, avaliações, solicitações personalizadas, dados de conta, foto de perfil e histórico de pedidos usam o Supabase. O carrinho continua local até o checkout, quando a função SQL `criar_pedido` confere preços e estoque e cria um pedido para a loja, guardando também a forma de pagamento presencial escolhida. A migração inicial (`20261228000000`) já foi aplicada ao projeto remoto; migrações seguintes cobrem favoritos, perfis, fotos, acesso Admin/vendedor compartilhado e formas de pagamento. Aplique pendências com `npx supabase db push --remote` e confira com `npx supabase migration list --remote`.

O painel do vendedor é exibido para sessões com `app_metadata.tipo_perfil` igual a `vendedor` ou `admin`. O Admin pode comprar, gerenciar o catálogo compartilhado e conceder ou remover acesso de vendedor para contas existentes. Os papéis ficam em `app_metadata`, nunca no formulário de cadastro; as políticas RLS também os verificam no banco.

O carrinho e as telas de produto usam ilustrações locais de demonstração. Upload e armazenamento de fotos reais de produtos ainda não estão implementados.

### Chaves locais do navegador

| Chave | Dados |
| --- | --- |
| `layerup-carrinho` | Itens, quantidades e cores até o checkout |
| `layerup-vendedor-produtos` | Cache e dados de demonstração legados |
| `layerup-favoritos` | Cache e migração de favoritos antigos para a conta autenticada |
| `layerup-avaliacoes` | Chave legada; novas avaliações vão ao Supabase |
| `layerup-pedidos` | Chave legada; novos pedidos vão ao Supabase |
| `layerup-encomendas-personalizadas` | Chave legada; novas solicitações vão ao Supabase |

## Rotas

| Rota | Conteúdo |
| --- | --- |
| `/` | Loja e catálogo |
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
   ```

3. No Supabase, habilite os provedores de autenticação desejados. Para Google OAuth, configure também a URL de retorno da aplicação, por exemplo `http://localhost:3000/auth/callback`, na lista de URLs permitidas do Supabase e no provedor Google.

4. Inicie o servidor:

   ```bash
   npm run dev
   ```

5. Acesse [http://localhost:3000](http://localhost:3000).

Para criar o primeiro Admin, primeiro crie e confirme a conta pelo formulário do LayerUp. Depois adicione `SUPABASE_SERVICE_ROLE_KEY` e `LAYERUP_ADMIN_EMAIL` ao `.env.local` (a chave de servidor nunca recebe prefixo `NEXT_PUBLIC_`) e rode `npm run seed:admin`. Saia e entre nessa conta; o link Admin aparecerá no cabeçalho. As contas que o Admin autorizar como vendedores também precisam existir no Supabase Auth.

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

O painel mostra a área de notificações de encomendas, mas **o envio automático ainda não está conectado**. Baileys precisaria rodar em um serviço Node.js persistente, guardar com segurança a sessão pareada do WhatsApp do vendedor e receber notificações do fluxo de encomendas. Uma função serverless curta não mantém essa conexão ativa. Consulte `supabase/README.md` antes de planejar essa integração.

## Deploy

O projeto pode ser implantado em um ambiente que suporte Next.js. Configure as mesmas variáveis do Supabase no ambiente de produção e acrescente a URL pública de callback às URLs permitidas no Supabase e no provedor OAuth. Aplique todas as migrações pendentes e configure a conta principal com o papel de vendedor antes de operar o painel.
