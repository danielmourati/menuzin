# Novas fotos de pastéis e crepes — Pastelão Junin

## O que encontrei

- A loja tem 120 pastéis (em 17 categorias) e todos usam hoje a mesma foto padrão.
- Os 33 crepes usam hoje uma foto padrão (há duas fotos diferentes em uso na categoria).
- Os 8 itens de "Mini Pastel (12 und)" não têm foto.
- O arquivo `pastelaojunin-pasteis-manifest.json` enviado traz exatamente esses 120 pastéis: os 120 identificadores existem na loja, sem repetição, e cada um tem o recheio, o nome do arquivo da foto e a descrição completa da imagem.
- 119 descrições usam o mesmo enquadramento do `pastel.json` (uma unidade, cortada ao meio, prato claro, close, fundo desfocado) e mudam apenas o recheio. O "Pastel Vento" tem descrição própria: inteiro, sem recheio aparente.
- Os 9 itens "Monte o seu" vêm com recheio misto (os de Frutos do Mar com camarão e caranguejo).
- Só um item está marcado para revisão no arquivo: "Pastel Vento Completo", cujo recheio não está definido.
- O arquivo não inclui os crepes; para eles vale o `crepe.json`: crepe no palito, massa prensada dourada, segurado na diagonal, banca de rua desfocada ao fundo.

## O que será feito

### Pastéis (120 fotos, uma por produto)

1. Gerar uma foto com IA para cada item do arquivo, usando a descrição da imagem exatamente como está nele.
2. Salvar cada foto com o nome indicado no arquivo e ligá-la ao produto pelo identificador do arquivo.
3. "Pastel Vento Completo": gerar com a descrição do arquivo como está. Ele entra na lista final de itens a conferir, para você informar os ingredientes e a foto ser refeita se precisar.

### Crepes (1 foto para os 33)

1. Gerar uma única foto seguindo o `crepe.json`, sem variar por sabor.
2. Aplicar a mesma foto aos 33 crepes, substituindo as atuais.

### Qualidade

- Fotos em alta resolução, formato quadrado (o mesmo dos cards do cardápio), foco nítido no corte, massa com bolhas de fritura e brilho, recheio suculento aparente.
- Sem texto, logotipo, mãos extras ou mais de uma unidade na imagem.
- Conferência visual de todas as fotos em folhas de contato por categoria; fotos com defeito (duas unidades, recheio errado, aparência artificial) são refeitas.

### Fora do escopo

- Mini Pastel (12 und): continua como está, pois não consta no arquivo e a porção tem 12 unidades.
- Bebidas, sucos, batata, caldo, salgados e as outras lojas não são alterados.
- Nomes, preços, descrições e ordem dos produtos não mudam.

## Ordem de execução

1. Gerar 4 fotos-piloto (um salgado simples, um de vários sabores, um doce e o crepe) e conferir se o estilo segue os arquivos.
2. Gerar as demais em lotes, por categoria.
3. Enviar as fotos para o armazenamento do app e atualizar os produtos apenas desta loja.
4. Conferir no banco que os 120 pastéis e os 33 crepes ficaram com foto nova e abrir a página da loja para ver o resultado.
5. Atualizar a anotação do projeto sobre a foto padrão desta loja (a regra antiga da foto única deixa de valer).

## Detalhes técnicos

- Geração com `lovable image generate`, proporção 1:1, campo `prompt` do manifesto sem alteração; uma chamada por imagem, até 5 em paralelo, em execução de fundo com saída em `/tmp`.
- Upload com `lovable-assets create --batch`, usando `asset_name` do manifesto e `pastelaojunin-crepe.jpg`.
- Atualização por `UPDATE products SET image_url` com `VALUES (id, url)` a partir do `id` do manifesto, filtrando também por `tenant_id` do `pastelaojunin`; crepes pela categoria Crepes.
- As fotos antigas não são apagadas do armazenamento (versões anteriores do app ainda apontam para elas).
- São 121 imagens geradas; o saldo de créditos é verificado antes de iniciar o lote.

## Ideias opcionais

- Foto própria para os Mini Pastéis (porção de 12 unidades por sabor).
- Foto por sabor também para os crepes, mais adiante.
