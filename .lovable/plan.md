# Remover a digitação de cupom da sacola no desktop

## Decisão

- Retirar o campo “Digite o código” e o botão “Aplicar” somente da sacola lateral do desktop.
- Manter na sacola os cupons disponíveis, os botões “Ativar” e “Remover”, o aviso de valor mínimo, a confirmação de cupom ativo e o desconto no total.
- Manter a digitação manual de código no checkout, inclusive no carrinho do celular e ao escolher “Alterar itens” na revisão do pedido.
- Não alterar validação, persistência, cálculo de desconto ou criação do pedido.

## Implementação

1. Adicionar ao componente compartilhado de cupons uma opção para ocultar a entrada manual, mantendo esse recurso ativo por padrão no checkout.
2. Configurar a sacola lateral do desktop para não exibir o campo nem o botão “Aplicar”.
3. Preservar a lista de cupons e o cartão de cupom aplicado quando a entrada manual estiver oculta.

## Detalhes técnicos

- `src/components/storefront/CartCouponSection.tsx`: nova propriedade opcional para controlar apenas o bloco de entrada manual.
- `src/components/storefront/DesktopCartSidebar.tsx`: uso da nova opção; nenhuma mudança no hook de cupom ou nos totais.
- Nenhuma alteração de banco de dados ou funções de servidor.

## Verificação

- No desktop, confirmar que “Digite o código” e “Aplicar” não aparecem na sacola.
- Ativar e remover um cupom pela sacola, conferindo o desconto e o total.
- Continuar para o checkout e confirmar que o cupom ativo permanece visível no resumo.
- Abrir a etapa do carrinho no checkout e confirmar que a entrada manual continua disponível.
- No celular, confirmar que o carrinho e os cupons continuam como estão.
