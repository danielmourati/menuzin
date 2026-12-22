# Cupons ativos visíveis e ativáveis no carrinho, respeitando o pedido mínimo

## O que encontrei

- O cupom JUNINOMELHOR (5%, pedido mínimo R$ 50,00) está ativo no Pastelão Junin.
- No carrinho, o cliente só vê um campo vazio "Digite o código". Os cupons ativos da loja não aparecem ali; hoje só são listados na página de cupons, aberta por link.
- O servidor já recusa o desconto quando o subtotal fica abaixo do mínimo, tanto na validação do cupom quanto na criação do pedido.
- Falha encontrada: se o cliente ativou um cupom e o carrinho está abaixo do mínimo, o carrinho ainda envia o código junto com o pedido. O servidor então recusa o pedido inteiro com "Pedido mínimo de R$ 50.00 para este cupom", em vez de apenas seguir sem desconto.
- A mensagem de mínimo sai como "R$ 50.00" (ponto em vez de vírgula).

## O que muda para o cliente

1. Cupons disponíveis no carrinho
   - Na seção "Cupom de desconto" aparece a lista dos cupons ativos da loja (código, desconto, validade, pedido mínimo), cada um com o botão "Ativar".
   - O campo "Digite o código" continua abaixo, para cupons recebidos por fora.
   - Sem cupons ativos, a seção fica como hoje.

2. Ativação
   - Ao tocar em "Ativar" com o mínimo atingido, o desconto entra na hora e aparece no resumo (Subtotal, Desconto, Total).
   - Cupom já ativado pela página de cupons ou por link chega ao carrinho marcado como ativo.
   - O cliente pode remover o cupom ou trocar por outro.

3. Pedido mínimo
   - Abaixo do mínimo, o cupom aparece como "Faltam R$ 35,00 para usar este cupom", com uma barra de progresso, e o desconto não é aplicado.
   - Ao adicionar itens e atingir o mínimo, o cupom ativado passa a valer sozinho; se o cliente remover itens e cair abaixo do mínimo, o desconto sai e o aviso volta.
   - O mínimo é comparado com o subtotal dos itens (sem taxa de entrega), como já é hoje.
   - O pedido pode ser concluído sem desconto quando o mínimo não foi atingido; o cliente é avisado antes de continuar.

## Detalhes técnicos

- `src/lib/coupon-rules.ts` (novo, puro): `couponDiscount(coupon, subtotal)` e `couponMissingAmount(coupon, subtotal)`, com arredondamento em centavos. Usado por `validateCoupon`, `createOrder`, edição de pedido e pelo carrinho, para cliente e servidor calcularem igual.
- `src/lib/coupons.functions.ts`: `validateCoupon` passa a usar o helper e formata o mínimo em pt-BR ("R$ 50,00"). `listPublicCoupons` já devolve `min_order_total`; sem mudança de dados.
- `src/lib/orders.functions.ts` (`createOrder`): mantém a revalidação no servidor (desconto nunca vem do cliente) e a recusa para cupom inválido, expirado ou esgotado. Usa o helper para o cálculo.
- `src/components/storefront/CartDrawer.tsx`:
  - busca `listPublicCoupons` ao abrir o carrinho (cache curto) e mostra os cartões com "Ativar" / "Ativo" / "Faltam R$ X";
  - envia `coupon_code` ao criar o pedido somente quando o cupom está validado para o subtotal atual (hoje envia também o código não validado, o que bloqueia o pedido);
  - revalida ao mudar o subtotal (já existe) e mantém o cupom ativado guardado enquanto o mínimo não é atingido.
- Novo componente pequeno `src/components/storefront/CartCouponList.tsx` para os cartões, evitando crescer ainda mais o `CartDrawer.tsx`.
- Sem migração de banco e sem mudança de políticas de acesso.
- Testes (`tests/coupon-rules.test.ts`): subtotal R$ 15,00 com mínimo R$ 50,00 não recebe desconto e faltam R$ 35,00; subtotal R$ 50,00 recebe 5% (R$ 2,50); cupom de valor fixo nunca passa do subtotal.
- Conferência no navegador no Pastelão Junin: cupom visível no carrinho, aviso abaixo do mínimo, desconto ao atingir R$ 50,00.

## Fora do escopo

- PDV e atendente de IA (o atendente já respeita o mínimo; o PDV usa desconto manual).
- Tela de cupons do painel.

## Ideias opcionais

- Aplicar sozinho o melhor cupom da loja assim que o mínimo for atingido, sem o cliente tocar em "Ativar".
- Mostrar um selo "Cupom disponível" no topo do cardápio levando à lista de cupons.
