# Novas fotos de pastéis e crepes — Pastelão Junin

## O que encontrei

- A loja tem 120 pastéis (em 16 categorias) e todos usam hoje a mesma foto padrão.
- Os 33 crepes usam hoje uma foto padrão (há duas fotos diferentes em uso na categoria).
- Os 8 itens de "Mini Pastel (12 und)" não têm foto.
- 85 dos 161 itens têm os ingredientes na descrição (ex.: Pastel Açoriano = bacon, carne e queijo coalho). Os demais têm o sabor no próprio nome (ex.: Pastel Calabresa).
- O `pastel.json` descreve um pastel frito cortado ao meio, com uma metade sobre a outra, em prato claro, close com fundo desfocado e luz natural.
- O `crepe.json` descreve o crepe no palito (massa prensada tipo waffle, dourada), segurado na diagonal, com banca de rua desfocada ao fundo.

## O que será feito

### Pastéis (120 fotos, uma por produto)

1. Para cada pastel, montar a descrição do recheio a partir do nome e dos ingredientes cadastrados.
2. Gerar uma foto com IA seguindo o `pastel.json`: sempre uma única unidade de pastel, cortada ao meio mostrando o recheio daquele sabor, mesmo prato, mesmo ângulo, mesma luz e mesmo fundo em todas — o cardápio fica uniforme e só o recheio muda.
3. Sabores doces (chocolate, banana, doce de leite, goiabada, M&Ms etc.) recebem o recheio doce correspondente, no mesmo enquadramento.
4. "Pastel Vento" aparece inteiro e vazio por dentro; "Monte o seu" (2, 3 e 4 sabores) recebe um pastel com recheio misto, sem sabor específico.
5. Sabores sem ingredientes cadastrados e com nome que não diz o recheio (ex.: alguns Turísticos) recebem a versão genérica de recheio misto. Eles serão listados no final para você informar os ingredientes, se quiser.

### Crepes (1 foto para os 33)

1. Gerar uma única foto seguindo o `crepe.json`, sem variar por sabor.
2. Aplicar a mesma foto aos 33 crepes, substituindo as atuais.

### Qualidade

- Fotos em alta resolução, formato quadrado (o mesmo dos cards do cardápio), foco nítido no corte, massa com bolhas de fritura e brilho, recheio suculento e queijo derretido aparentes.
- Sem texto, logotipo, mãos extras ou mais de uma unidade na imagem.
- Conferência visual por amostragem de cada categoria; fotos com defeito (duas unidades, recheio errado, aparência artificial) são refeitas.

### Fora do escopo

- Mini Pastel (12 und): continua como está, pois a porção tem 12 unidades e o pedido é de fotos com uma unidade só.
- Bebidas, sucos, batata, caldo, salgados e as outras lojas não são alterados.
- Nomes, preços, descrições e ordem dos produtos não mudam.

## Ordem de execução

1. Gerar 4 fotos-piloto (um salgado simples, um de vários sabores, um doce e o crepe) e conferir se o estilo segue os JSON.
2. Gerar as demais em lotes, por categoria.
3. Enviar as fotos para o armazenamento do app e atualizar os produtos apenas desta loja.
4. Conferir no banco que os 120 pastéis e os 33 crepes ficaram com foto nova e abrir a página da loja para ver o resultado.
5. Atualizar a anotação do projeto sobre a foto padrão desta loja (a regra antiga da foto única deixa de valer).

## Detalhes técnicos

- Geração com `lovable image generate`, proporção 1:1, prompt base fixo derivado de cada JSON + trecho variável do recheio; uma chamada por imagem, até 5 em paralelo.
- Upload com `lovable-assets create --batch`, nomes `pastelaojunin-pastel-<slug-do-produto>.jpg` e `pastelaojunin-crepe.jpg`.
- Atualização por `UPDATE products SET image_url` com `VALUES (id, url)`, filtrando por `tenant_id` do `pastelaojunin` e pelas categorias de pastel/crepe.
- As fotos antigas não são apagadas do armazenamento (versões anteriores do app ainda apontam para elas).
- São 121 imagens geradas; o saldo de créditos é verificado antes de iniciar o lote.

## Ideias opcionais

- Foto própria para os Mini Pastéis (porção de 12 unidades por sabor).
- Foto por sabor também para os crepes, mais adiante.
