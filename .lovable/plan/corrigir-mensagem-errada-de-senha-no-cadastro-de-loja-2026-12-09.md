# Corrigir mensagem errada de senha no cadastro de loja

## Causa

A proteção contra senhas vazadas foi religada. Quando a senha escolhida já apareceu em vazamentos, o sistema responde "Password is known to be weak". O tradutor de erros do cadastro rápido (`src/lib/error-translator.ts`, regra 4) trata qualquer erro com "password" + "weak" como senha curta e mostra "A senha deve conter no mínimo 8 caracteres", mesmo com a senha do tamanho certo.

## Mudanças

1. Em `error-translator.ts`, antes da regra de senha curta, tratar "known to be weak / easy to guess / pwned": "Essa senha já apareceu em vazamentos de dados e é fácil de adivinhar. Escolha outra senha."
2. Deixar a regra de senha curta só para "at least / too short".
3. No cadastro rápido, quando esse erro aparecer, voltar para a etapa "Sua conta" e focar o campo de senha, com dica: "Evite senhas comuns como 12345678 ou nome+123".
4. Teste: mensagem "weak" vira o aviso de senha vazada; "should be at least 8" continua como senha curta.

A proteção contra senhas vazadas continua ligada.

desligar proteção contra senhas vazadas.