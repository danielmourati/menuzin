# Tela "Vamos criar sua loja" aparecendo para quem já tem loja

## O que encontrei
- Essa tela não faz parte do cadastro atual. O cadastro pela página inicial (modal em 3 etapas) já cria a loja e vincula o dono — conferido no banco: todas as 9 lojas, inclusive a mais nova (doutorpao, hoje), têm dono vinculado.
- A tela é uma sobra antiga: o painel a mostra para **qualquer conta logada que não tenha loja vinculada**. Hoje existem 15+ contas assim (ex.: logins com Google, e-mails de teste, cadastros que pararam no meio).
- Ou seja: quem vê a tela está entrando com uma conta diferente da que é dona da loja (outro e-mail ou "Entrar com Google" com outro endereço). Se preencher, criaria uma **segunda loja** duplicada.

## Mudança proposta
1. Remover essa etapa do painel.
2. No lugar, para conta sem loja, mostrar um aviso simples:
   - "Esta conta (email@...) não está vinculada a nenhuma loja."
   - Botão "Sair e entrar com outra conta".
   - Botão "Criar uma loja nova", que leva ao cadastro oficial da página inicial.
3. Desativar a função antiga que criava loja por essa tela, evitando lojas duplicadas sem plano de teste Pro.

## Detalhes técnicos
- `AuthGate` em `src/components/admin/AdminLayout.tsx`: trocar `<OnboardingClaim />` por um componente `NoTenantNotice` (mostra `user.email`, `signOut`, link para `/comece-agora`).
- Remover `OnboardingClaim` e o uso de `claimNewTenant` (`src/lib/tenants.functions.ts`).
- A verificação no servidor (`getMyTenant`) antes de decidir continua, evitando falso aviso logo após login.
