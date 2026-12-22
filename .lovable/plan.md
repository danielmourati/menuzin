# Sacola lateral no desktop

## O que existe hoje

- A vitrine da loja usa uma coluna central de largura limitada em todas as telas.
- Quando há itens, uma barra laranja fixa no rodapé mostra subtotal, quantidade e o atalho “Carrinho”; ela também aparece no desktop.
- O carrinho e todas as etapas de checkout ficam no painel lateral aberto por `CartDrawer`.
- Os itens, quantidades, subtotal e cupom ativo já são compartilhados pelo `CartProvider`; a sacola nova não precisa de outra fonte de dados.
- O carrinho atual já permite alterar quantidades, remover itens, limpar, ativar cupons e respeitar o pedido mínimo.

## Resultado esperado

### Somente no desktop

- A partir do breakpoint `lg`, a vitrine passa a duas colunas: cardápio à esquerda e sacola à direita.
- A sacola fica em um cartão de aproximadamente 360–380 px, acompanhando a rolagem sem cobrir o cardápio.
- Em telas com pouca altura, o cartão usa a altura disponível e a lista de itens tem rolagem própria; cabeçalho, totais e botão principal continuam acessíveis.
- A barra laranja de carrinho no rodapé deixa de aparecer no desktop.
- A sacola permanece visível mesmo vazia, com o título “Sua sacola” e a mensagem “Sua sacola está vazia”.

### Acompanhamento dos itens

- Cada item adicionado aparece imediatamente, sem abrir outro painel.
- Exibir nome, tamanho, sabores, complementos, adicionais, quantidade e valor total da linha; brindes continuam identificados como “Grátis”.
- Manter ações para aumentar, diminuir, remover, alterar e limpar, usando o mesmo estado e as mesmas regras do carrinho atual.
- Ao alterar um item, abrir o modal do produto já existente; ao incluir novamente, a sacola reflete a mudança.
- O subtotal, o desconto e o total dos produtos são recalculados a cada mudança.
- A taxa de entrega não é estimada nesse cartão: informar que será calculada na etapa seguinte.

### Cupons e continuação

- Reaproveitar os cupons ativos, a ativação por código, o aviso de valor faltante e o cálculo de desconto já existentes.
- O botão “Continuar pedido” fica desabilitado com a sacola vazia.
- Com itens, o botão abre o checkout atual e segue pela validação já existente para a próxima etapa necessária, sem mostrar novamente uma segunda tela de carrinho.
- Loja fechada, agendamento, entrega, retirada, consumo local, pagamento e WhatsApp continuam seguindo as regras atuais.

### Celular e tablet abaixo de `lg`

- Nenhuma mudança de comportamento: a barra laranja, a navegação inferior e o carrinho em painel continuam como estão.
- Links existentes que abrem o carrinho continuam funcionando.

## Ordem de execução

1. Extrair os blocos visuais de itens e cupom do carrinho atual para componentes reutilizáveis, evitando duas implementações com comportamentos diferentes.
2. Criar a sacola lateral usando o estado compartilhado do carrinho e esses blocos comuns.
3. Ajustar a vitrine para o layout de duas colunas no desktop e adaptar a grade de produtos ao espaço menor.
4. Esconder a barra laranja somente no desktop e ligar o botão da sacola ao checkout existente.
5. Conferir os fluxos no navegador em desktop e no tamanho de celular.

## Detalhes técnicos

- `src/routes/$slug.tsx`: container desktop mais amplo, grade com `minmax(0,1fr)` e coluna lateral, inserção da sacola e ocultação responsiva do rodapé laranja.
- Novo `src/components/storefront/DesktopCartSidebar.tsx`: cartão fixo/pegajoso, estado vazio, totais e chamada do checkout.
- Componentes compartilhados de itens e cupom, usados tanto pela sacola quanto por `CartDrawer`; regras de preço e cupom continuam em `cart-context` e `coupon-rules`.
- `CartDrawer.tsx`: reutilizar os blocos comuns e aceitar a entrada direta na continuação do checkout quando chamado pela sacola desktop.
- Classes responsivas com Tailwind 4; sem estado adicional no navegador e sem duplicar os itens do carrinho.
- Nenhuma alteração de banco, funções de servidor, criação de pedidos, pagamentos, PDV ou agente de IA.

## Verificação

- Desktop: sacola vazia visível e nenhuma barra laranja no rodapé.
- Adicionar um produto e confirmar nome, detalhes, quantidade, subtotal e total na hora.
- Aumentar, diminuir e remover quantidades; limpar a sacola e voltar ao estado vazio.
- Alterar um item pelo modal e confirmar a atualização.
- Conferir cupom abaixo e acima do pedido mínimo, com desconto atualizado.
- Continuar o pedido e confirmar que o checkout avança sem repetir a etapa do carrinho.
- Rolar uma loja com muitos itens e confirmar que a sacola não cobre conteúdo nem estoura a altura da tela.
- Celular: confirmar que a barra laranja e o painel atual continuam funcionando, sem a coluna lateral.
