# Aviso de loja fechada na vitrine

## Objetivo

Criar um cartão modal, inspirado na referência enviada, que avise o cliente assim que ele acessar uma loja fechada e também quando tentar abrir um item sem possibilidade de pedido. O cardápio continuará visível depois que o aviso for fechado.

## Comportamento

- Exibir o aviso automaticamente na primeira entrada em uma loja fechada, uma vez por sessão e por loja.
- Depois de dispensado, não reabrir sozinho durante aquela sessão.
- Ao clicar em um produto ou em um destaque com a loja fechada e pedidos indisponíveis, abrir novamente o aviso em vez de ignorar o clique como acontece hoje.
- O botão **“Dar uma olhadinha no cardápio”** fecha o aviso e mantém o cliente na vitrine, sem abrir o produto nem adicionar itens.
- Em lojas Pro com agendamento de retirada disponível, mostrar o aviso na primeira entrada, mas preservar a abertura dos produtos e o fluxo de agendamento nos cliques seguintes.
- Não exibir o aviso quando a loja estiver aberta.
- Manter os indicadores discretos de fechamento já existentes depois que o modal for fechado.

## Conteúdo e aparência

- Título: **“Poxa, estamos fechados!”**
- Texto: **“Nossa equipe está descansando agora, mas você já pode ir escolhendo o que vai pedir ;)”**
- Bloco de horário com o rótulo **“NOSSO HORÁRIO HOJE”** e o intervalo cadastrado para o dia atual, no formato **“17:30 às 23:30”**.
- Quando o dia estiver desativado, mostrar **“Fechado hoje”**. Quando não houver horário cadastrado, mostrar **“Horário não informado”**, sem inventar um horário padrão.
- Ícone de loja fechada, fundo do cartão, textos e botão seguem a referência, adaptados à identidade do Menuzin.
- Usar somente tokens semânticos existentes: `primary` para os destaques em laranja e o botão, `card`, `foreground`, `muted`, `muted-foreground` e `border` para o restante. Não copiar o vermelho da imagem nem criar cores fixas no componente.
- Modal centralizado, legível em celular e desktop, com título e descrição acessíveis e fechamento pelo botão principal.

## Fonte dos horários

- Reutilizar `tenant.hoursSchedule`, preenchido pelo campo `hours_schedule` configurado em **Configurações → Horários**, e o mesmo fuso `America/Sao_Paulo` já usado para decidir se a loja está aberta.
- Não usar o horário da imagem nem o horário exibido em textos fixos.
- No Pastelão Junin, a configuração confirmada é **17:30 às 23:30**, todos os dias; o modal deve mostrar esse intervalo quando a loja estiver fechada, e não **18:00 às 23:15**.
- A abertura ou o fechamento manual continuam controlando o estado da loja; o cartão apenas apresenta o horário configurado para hoje.

## Implementação técnica

- Criar `src/components/storefront/StoreClosedNotice.tsx` com o `Dialog` existente do projeto e a apresentação do cartão.
- Adicionar em `src/lib/store-hours.ts` um helper puro para obter e formatar o horário do dia atual a partir do mesmo horário normalizado usado por `computeStoreOpen`.
- Em `src/routes/$slug.tsx`, controlar a abertura inicial por `storeOpen`, com uma chave de `sessionStorage` por loja, e direcionar os cliques bloqueados de produtos e destaques para o novo aviso.
- Não alterar banco de dados, configurações salvas, carrinho, checkout, preços, pagamentos, PDV ou agente de IA.

## Verificação

- Testes do helper com horário configurado, dia desativado e ausência de cadastro, incluindo o intervalo **17:30 às 23:30** e o fuso de São Paulo.
- Executar os testes existentes de horários e agendamento para evitar regressões.
- Conferir no navegador, em celular e desktop: abertura na primeira entrada, não repetição após dispensar, reabertura pelo clique bloqueado e funcionamento do botão.
- Conferir que o intervalo exibido corresponde ao cadastro da loja testada e que uma loja aberta não apresenta o modal.
- Conferir separadamente uma loja com agendamento de retirada para garantir que o produto continua abrindo após o aviso inicial.
- Validar a compilação e a paleta do Menuzin sem alterar dados reais das lojas durante os testes.
