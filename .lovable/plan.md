# Cancelar pedidos prontos / saiu para entrega (não pago ou cliente desistiu)

## O que acontece hoje
O botão "Cancelar" só aparece enquanto o pedido está em Novo, Aceito ou Em preparo. Depois de "Pronto para retirada", "Saiu para entrega" ou "Servido", a única ação é "Finalizar Pedido". Por isso o #1749 (Pastelão Sousa, retirada, R$ 31,00, aguardando pagamento em dinheiro, status Pronto para retirada) não pode ser cancelado.

## O que muda
1. Botão "Cancelar pedido" também nos estados Pronto para retirada, Saiu para entrega e Servido, no rodapé do pedido aberto e nos cards do Kanban.
2. Novos motivos no modal de cancelamento:
   - "Cliente não pagou"
   - "Cliente desistiu / não veio buscar"
   - "Cliente não recebeu a entrega"
3. Nesses estados avançados, o modal mostra um aviso: o pedido sai do faturamento e do caixa; se havia Pix/cartão online aprovado, o reembolso deve ser feito no Mercado Pago.
4. Pagamento pendente vira "não cobrado" ao cancelar; motivo e observação ficam no histórico do pedido (já funciona assim).
5. Pedidos cancelados continuam fora do faturamento, relatórios e totais de turno (regra já existente).

## Fora do escopo
- Reembolso automático pelo Mercado Pago.
- Mexer no #1749 sem você: após publicar, você mesmo cancela pelo botão novo.

## Detalhes técnicos
- `src/lib/format.ts` `nextStatuses`: adicionar `"cancelado"` em `saiu_entrega`, `pronto_retirada` e `servido`.
- `CancelOrderModal.tsx`: novos motivos e aviso condicional por status/pagamento aprovado.
- `updateOrderStatus` (orders.functions.ts): ao cancelar com `payment_status` pendente, gravar `payment_status = 'rejected'`? — não; manter status de pagamento e só garantir exclusão via `status='cancelado'` (já excluído em caixa/relatórios).
- Teste em `tests/` para `nextStatuses` cobrindo cancelamento nos três estados.
