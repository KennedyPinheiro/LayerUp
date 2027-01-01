# Governança de privacidade e segurança da LayerUp

Documento operacional para manter inventário, controles e evidências. A revisão considera ISO/IEC 27001:2022 e sua Emenda 1:2024 (gestão de segurança e consideração de mudanças climáticas no contexto organizacional), ISO/IEC 27002:2022 (orientação de controles), ISO/IEC 27701:2025 (gestão de privacidade), ISO/IEC/IEEE 12207:2026 (ciclo de vida de software), ISO/IEC 27034-1:2011 (segurança de aplicações) e ISO/IEC 27017:2026 (serviços em nuvem e responsabilidades compartilhadas). Isso não demonstra conformidade, certificação, auditoria independente nem substitui análise jurídica.

## Situação conhecida

- Controlador: **pendente** — identidade civil completa e eventual pessoa jurídica não informadas. Contato atualmente publicado: `kennedyx.contato@gmail.com`.
- Prazos de retenção: **não definidos** para categorias de dados, anexos, conversas e logs.
- Regiões e garantias contratuais dos fornecedores: **não confirmadas**.
- Existe um canal de privacidade por e-mail, mas não há procedimento operacional completo de solicitações dos titulares nem fluxo de exclusão/exportação implementado.
- A aplicação registra aceite versionado em novos cadastros. A versão nova não reabre automaticamente o aceite para contas antigas; uma regra de reaceite deve ser definida conforme o impacto de cada alteração.
- O chat é privado por autorização no banco, mas não tem criptografia ponta a ponta.

Esses itens são bloqueios de governança e divulgação para uma declaração completa de privacidade. Não devem ser preenchidos por suposição.

## Inventário de tratamento

| Dados | Finalidade | Acesso | Local identificado |
| --- | --- | --- | --- |
| E-mail, UUID, nome e dados de autenticação | Conta, login e proteção de acesso | Titular e funções administrativas necessárias | Supabase Auth |
| Telefone e foto opcionais | Contato e identificação em pedidos | Titular e equipe da loja quando necessário | Supabase Database e Storage privado |
| Pedidos, itens, valores e forma de pagamento presencial | Registrar e atender compras | Comprador e equipe autorizada | Supabase Database |
| Descrição, medidas, estado e anexos de encomenda (imagens, PDF e formatos 3D) | Avaliar e produzir solicitação personalizada | Comprador e equipe autorizada da loja | Database e bucket privado `arquivos-encomendas` |
| Mensagens de pedidos/encomendas | Atendimento e acompanhamento | Comprador e equipe autorizada da solicitação | Tabelas privadas no Supabase; Realtime para entrega |
| Avaliações e favoritos | Publicar avaliação e personalizar experiência | Avaliação pública por projeção sem UUID; favorito pelo próprio titular | Supabase Database |
| Carrinho, tema e e-mail lembrado | Manter estado da experiência no dispositivo | Navegador do titular | `localStorage` |
| Sessão pareada de WhatsApp | Conectar a conta escolhida pelo vendedor | Vendedor dono da sessão e processo do serviço | Diretório persistente privado configurado no serviço |
| Aceites legais | Evidenciar versão, origem, conta e horário | Titular e administradores autorizados | `aceites_documentos` no Supabase |

## Controles técnicos observados

- Supabase Auth e papéis operacionais em `app_metadata`; o cadastro público não escolhe papéis privilegiados.
- Row Level Security nas tabelas principais de perfis, pedidos, encomendas, mensagens, favoritos e avaliações.
- Anexos de encomenda em bucket privado, tamanho máximo configurado de 15 MB e URLs assinadas temporárias (5 minutos) na interface.
- Mensagens limitadas por RLS às partes do pedido/encomenda. O canal Realtime transmite mudanças da tabela com as mesmas regras de leitura do banco.
- Chave `service_role` mantida em operações de servidor; tokens de serviço não devem ser expostos em `NEXT_PUBLIC_*`.
- Aceites explícitos são guardados em trilha separada, sem permissão de escrita direta do cliente; funções `SECURITY DEFINER` validam versão/origem.
- Cabeçalhos HTTP configurados: `nosniff`, bloqueio de iframe, política de referência e restrição de recursos do navegador.
- O código atual não configura CSP nem HSTS. CSP depende de inventário de origens e validação do OAuth/recursos; HSTS deve ser aplicado após confirmar HTTPS e subdomínios na hospedagem.

## Auditoria de respostas, sessão e logs

- APIs de administração e alteração de pedido validam claims/papel no servidor, retornam mensagens genéricas em falhas internas e usam `Cache-Control: private, no-store`.
- O callback OAuth não grava código, descrição do provedor ou erro de troca de sessão em logs; redirecionamentos são sem cache e sem referenciador. O destino `next` é aceito somente se permanecer na origem atual.
- O serviço WhatsApp é chamado apenas no servidor. A URL remota exige HTTPS; somente loopback local pode usar HTTP. A resposta interna é filtrada para status, QR PNG limitado e número de telefone; erros brutos não são repassados. O QR continua sendo dado sensível de pareamento e só é entregue a Admin/vendedores autenticados.
- Não há logs informativos no código da aplicação nem no serviço WhatsApp. Scripts locais mantêm erros operacionais genéricos no `stderr`.
- A chave publicável/anon do Supabase aparece no navegador por desenho e não é uma credencial privilegiada. A `service_role`, `RESEND_API_KEY` e `WHATSAPP_SERVICE_TOKEN` são lidas apenas no servidor/scripts privados.
- As consultas do navegador usam a sessão autenticada do Supabase para aplicar RLS. O JWT não é retornado por endpoints próprios, mas o código JavaScript da própria origem pode usar a sessão; uma vulnerabilidade XSS ainda poderia agir como o usuário. Não foi identificado sink explícito de HTML não escapado no código pesquisado; CSP ainda não está configurada.
- Catálogo de produtos visíveis e a projeção pública de avaliações são dados públicos de propósito. Perfis, pedidos, favoritos, mensagens e anexos dependem de sessão e políticas RLS; rotas privilegiadas também verificam papel.

## Processo mínimo de desenvolvimento e mudança

Para cada alteração que trate dados, altere permissões ou toque em autenticação:

1. Registrar finalidade, dados envolvidos, perfis com acesso e risco de abuso/exposição antes da implementação.
2. Revisar autorização no servidor e políticas RLS/Storage; não confiar em ocultar controles de interface.
3. Manter mudanças de banco em nova migration versionada, revisável e compatível com histórico remoto; nunca editar uma migration já aplicada.
4. Fazer revisão por outra pessoa quando disponível. Registrar decisão, responsável, versão e rollback para mudanças de risco alto.
5. Revisar dependências, segredos, logs e dados de exemplo antes da publicação. Segredos ficam fora do repositório e do cliente.
6. Publicar primeiro a migration compatível e depois o código que depende dela; registrar ambiente, versão implantada e resultado da verificação operacional.
7. Reavaliar inventário, aviso de privacidade, fornecedores e necessidade de novo aceite quando finalidade, dado, destinatário ou retenção mudar.

## Operação e evidências a manter

- **Acesso:** matriz de papéis e dados, aprovação de concessões, revogação no desligamento e revisão trimestral de Admin/vendedores.
- **Fornecedores:** nome, serviço, dados recebidos, região, contrato de tratamento, subprocessadores e mecanismo aplicável para transferência internacional.
- **Retenção:** prazo por categoria, fundamento, rotina de expurgo/anonimização, exceção legal, retenção de backup e evidência de execução.
- **Titulares:** registro da solicitação, verificação de identidade, decisão, prazo, resposta e evidência. Criar fluxo seguro de exportação/exclusão sem violar retenções obrigatórias.
- **Incidentes:** canal interno, triagem, contenção, preservação de evidências, avaliação de impacto, decisão de comunicação, responsáveis e registro de lições/correções.
- **Continuidade:** cópias de segurança, acesso restrito, objetivo de recuperação, teste de restauração e procedimento para indisponibilidade dos fornecedores.
- **Mudanças e releases:** risco, revisão, aprovação, migration, ambiente, rollback, comunicação e revisão pós-implantação.
- **Competência:** orientação de equipe sobre dados pessoais, engenharia social, credenciais, atendimento e reporte de incidentes.

## Ações pendentes

| Prioridade | Ação | Evidência de conclusão |
| --- | --- | --- |
| Bloqueadora | Confirmar controlador (nome completo, PF/PJ, canal e eventual representante) | Aprovação da pessoa responsável e documento jurídico atualizado |
| Alta | Mapear a base legal de cada finalidade e categoria, incluindo dados opcionais, avaliações, mensagens e anexos | Registro de operações aprovado e aviso atualizado |
| Bloqueadora | Confirmar regiões, contratos e subprocessadores de Supabase, Vercel, Google, Resend e serviço WhatsApp | Inventário de fornecedores e análise de transferência |
| Alta | Definir retenção por categoria e implementar rotina de expurgo/anonimização | Política aprovada, tarefas automatizadas e registros de execução |
| Alta | Formalizar atendimento de direitos, incluindo identidade, exportação, correção, oposição e exclusão | Procedimento, responsáveis e registros de solicitações |
| Alta | Definir fluxo de resposta a incidente e critérios de comunicação conforme regulação aplicável | Plano aprovado, contatos e exercício registrado |
| Alta | Confirmar cobertura e teste de recuperação de backup, incluindo anexos e sessão WhatsApp | Registro do teste e ações corretivas |
| Média | Inventariar riscos/ameaças de dados e avaliar necessidade de RIPD | Registro de risco e decisão fundamentada |
| Média | Definir regra de reaceite de documentos para usuários existentes | Critério por impacto, evento de reaceite e registro de versão |
| Média | Avaliar CSP e HSTS após validar origens, OAuth, domínio e hospedagem | Política validada em produção sem quebra funcional |
| Média | Confirmar validação do conteúdo dos anexos além de extensão/MIME declarado | Política de tipos assinados e verificação de arquivo malformado/malicioso |

## Cadência de revisão

Revisar o inventário trimestralmente e após mudança de finalidade, fornecedor, região, permissão, incidente ou categoria de dado. Cada revisão deve registrar data, responsável, fontes consultadas, decisões, pendências e prazo. A revisão de política legal deve ser aprovada pela pessoa controladora e por assessoria adequada antes de publicação definitiva.
