# Análise de estrutura e melhorias do marketplace

## Fluxos implementados

- `/ofertas` mostra produtos visíveis com preço promocional válido menor que o preço base. A navegação principal e o menu móvel levam à rota.
- `/personalizados` mostra produtos personalizáveis, o formulário de solicitação, os pedidos anteriores do comprador e a conversa interna.
- Solicitações aceitam até cinco imagens, PDFs ou arquivos STL, 3MF e OBJ, com limite de 15 MB por arquivo. Os dados de nome e telefone são lidos do perfil da conta.
- O bucket de anexos é privado. Policies RLS vinculam upload ao comprador e consulta aos participantes da solicitação. A interface gera links assinados válidos por cinco minutos.
- Comprador e vendedor conversam pela tabela `mensagens_encomendas`, com policies RLS que verificam o comprador ou a equipe vendedora da loja.

## Pontos que ainda precisam de produto/infra

1. **Promoções com prazo**: o catálogo guarda preço promocional, mas não início, fim, campanha ou regras de elegibilidade. A página `/ofertas` lista descontos configurados, sem contagem regressiva. Datas de expiração precisam ser implementadas junto à validação de preço no checkout, para que uma oferta vencida não continue cobrando o desconto.
2. **Pagamento e entrega**: o checkout atual registra pagamento presencial e entrega combinada. Para uma experiência comparável a grandes marketplaces, priorizar cálculo de frete/prazo, pagamento online, confirmação, cancelamento, reembolso e disputa. Esses fluxos dependem de provedores e regras comerciais, não só de componentes de UI.
3. **Estado da solicitação**: hoje há status e conversa, mas falta um ciclo operacional explícito para orçamento, aceite do comprador, produção, entrega e cancelamento. Recomenda-se trilha de eventos com autor/data e notificações internas para cada mudança.
4. **Anexos**: validar conteúdo real no servidor, limitar tipos/quantidade/tamanho também no banco ou em uma função confiável, e considerar varredura de malware. A validação atual no formulário é de conveniência; não substitui inspeção do arquivo.
5. **Retenção e acesso interno**: definir prazo de retenção para mensagens/anexos, trilha de auditoria de acessos administrativos e processo de exclusão/anonimização. RLS não impede uma conta interna autorizada de ver a solicitação.
6. **Promoções e estoque**: fazer ofertas expirarem no servidor e registrar o preço final capturado no pedido. Confirmar reservas de estoque e idempotência ao lidar com cliques repetidos ou falhas de rede.
7. **Operação do vendedor**: mostrar anexos e conversar já está disponível no painel. Próximos itens úteis são filtros por status, notificações não lidas e modelos de resposta/orçamento.

## Comparação de padrões de marketplace

- **Mercado Livre/Amazon**: usar como referência a clareza do custo total, prazo estimado, disponibilidade, status do pedido, rastreio e canal de resolução. Para LayerUp, isso sugere priorizar preço final e andamento confiável antes de adicionar recursos promocionais complexos.
- **AliExpress**: usar como referência para variedade de opções e apresentação de variantes. No catálogo LayerUp, cor, dimensão, material e prazo de fabricação podem ser opções estruturadas para reduzir negociação repetitiva.
- **Camada comum**: avaliações vinculadas a compras concluídas, perguntas pré-compra, favoritos sincronizados, histórico de preço e alertas de estoque/oferta. Avaliações já existem; histórico de preço e alertas podem vir depois de pagamentos, entrega e prazo promocional estarem bem definidos.

## Limite de segurança

O chat e os arquivos têm controle de acesso por autenticação e RLS, e os arquivos não usam URLs públicas permanentes. Isso é isolamento de acesso no aplicativo, não criptografia ponta a ponta: Supabase e operadores autorizados podem processar os dados. O texto da conversa e os anexos devem ser tratados como dados privados, com retenção e acesso operacional definidos.
