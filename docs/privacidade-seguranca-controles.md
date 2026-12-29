# Controles de privacidade e segurança LayerUp

Documento de trabalho para organizar evidências e pendências relacionadas à LGPD e à preparação para ISO/IEC 27001:2022 e ISO/IEC 27701:2025. Não representa certificação, auditoria independente ou parecer jurídico.

## Inventário inicial de tratamento

| Dados | Finalidade no sistema | Acesso principal | Armazenamento identificado |
| --- | --- | --- | --- |
| E-mail, identificador de conta, nome e dados de autenticação | Criar conta, autenticar e proteger o acesso | Titular; Admin em operações administrativas | Supabase Auth |
| Telefone e foto de perfil opcionais | Contato e identificação da conta | Titular; vendedores autorizados quando o perfil está associado a pedido/encomenda | Supabase Database e bucket privado |
| Pedidos, itens, valores e preferências | Registrar e atender compras | Comprador e equipe vendedora autorizada | Supabase Database |
| Texto, medidas e estado de encomendas personalizadas | Preparar e acompanhar solicitações | Comprador e equipe vendedora autorizada | Supabase Database |
| Avaliação, comentário e favorito | Recursos de avaliação e personalização | Avaliação publicada sem UUID do autor; favorito do próprio titular | Supabase Database |
| Carrinho e e-mail lembrado | Continuidade da experiência local | Navegador do titular | `localStorage` do navegador |
| Sessão pareada de WhatsApp | Manter a conexão solicitada pelo vendedor | Vendedor dono da sessão e processo WhatsApp | Diretório persistente privado do serviço |
| Aceites de documentos | Evidenciar versão, horário, conta e origem do aceite | Titular; acesso administrativo ao banco conforme configuração | `aceites_documentos` no Supabase |

## Controles já implementados no código

- Autenticação por Supabase; papéis administrativos guardados em `app_metadata`.
- RLS nas tabelas de conta, favoritos, pedidos, encomendas e avaliações.
- Bucket privado e políticas por usuário para fotos de perfil.
- Aceite explícito em senha e Google; registro de versões e horário em `aceites_documentos`.
- Avaliações públicas sem o UUID do comprador; leitura da linha original limitada ao próprio autor.
- Chave administrativa mantida no servidor, e token compartilhado entre Next.js e serviço WhatsApp.

## Pendências antes da operação pública

1. Confirmar nome civil completo do controlador e se o tratamento será feito como pessoa natural ou por pessoa jurídica. O contato informado é `kennedyx.contato@gmail.com`.
2. Confirmar região de dados e termos de tratamento do Supabase, Vercel e Google, além das salvaguardas de eventual transferência internacional.
3. Definir prazos numéricos para perfil, pedidos, encomendas, avaliações, logs, backups e credenciais de WhatsApp; configurar expurgo/anonimização e testar a restauração de backup.
4. Definir o canal e o procedimento para confirmar identidade e responder a pedidos de acesso, correção, portabilidade, oposição e exclusão; registrar solicitação, prazo, decisão e evidência da resposta.
5. Formalizar matriz de acesso, concessão/revogação de vendedores, revisão periódica de privilégios e confidencialidade da equipe.
6. Definir resposta a incidentes: triagem, contenção, preservação de evidência, comunicação interna, avaliação de risco e comunicação ANPD/titulares quando aplicável.
7. Manter inventário de fornecedores, responsáveis, bases legais por finalidade, riscos, mudanças e evidências de revisão. Avaliar RIPD quando o risco do tratamento justificar.
8. Revisar estes Termos e Aviso de Privacidade com profissional jurídico e registrar aprovação, vigência e histórico de versões.

## Rotina mínima de revisão

- Revisar acessos administrativos e vendedores a cada trimestre e após desligamentos ou incidentes.
- Rever alterações em dados coletados, finalidades, fornecedores, regiões e políticas RLS antes de publicar mudanças.
- Registrar incidentes e quase-incidentes, causa, impacto, ação corretiva, responsável e prazo.
- Guardar evidência de treinamentos, revisões de risco, solicitações de titulares e decisões de retenção.
