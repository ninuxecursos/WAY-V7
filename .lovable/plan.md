## Objetivo
Exigir login (ou cadastro rápido) antes de qualquer compra — individual ou em grupo. Toda reserva passa a ter `user_id` obrigatório, vinculando pedido, participante, termos e futuros comentários/área do cliente.

## Mudanças

### 1. Guard de rota no fluxo de reserva
- Criar `src/routes/_reservation_auth.tsx` (layout pathless) com `beforeLoad` que checa `context.auth.isAuthenticated`; se não, `throw redirect({ to: "/login", search: { redirect: location.href } })`.
- Mover/renomear para usar essa proteção as rotas que envolvem compra:
  - `reservation.register.tsx`
  - `reservation.terms.tsx`
  - `reservation.checkout.tsx`
  - `reservation.success.tsx`
- A página `reservation.index.tsx` (quiz/landing) continua pública — só bloqueia ao avançar para "Reservar agora".
- No CTA do quiz/landing, se deslogado, redirecionar para `/login?redirect=/reservation/register` com aviso "Crie sua conta para finalizar".

### 2. Página de login/signup
- Garantir que `/login` aceita `?redirect=` e que `/signup` também redireciona de volta após confirmar.
- Adicionar link claro "Ainda não tem conta? Cadastre-se" e vice-versa, preservando `redirect`.

### 3. Backend — tornar `user_id` obrigatório
- Migration:
  - `register_participant`: validar `auth.uid() IS NOT NULL`, senão `RAISE EXCEPTION 'auth_required'`.
  - `register_terms_acceptance`: idem.
  - (opcional) `ALTER TABLE participants ALTER COLUMN user_id SET NOT NULL` — só se não houver registros legados nulos; senão manter NOT NULL apenas para novas inserções via função.
  - `orders`: garantir `user_id NOT NULL` em novos pedidos (trigger `orders_link_user_by_email` já preenche por email; adicionar check para falhar se ficar nulo).
- Webhook do Mercado Pago segue igual (usa `supabaseAdmin`, não depende de sessão do usuário).

### 4. UI / UX
- Banner discreto no topo do quiz: "Você precisa estar logado para finalizar a compra."
- Em `BricksCheckout`/`reservation.checkout.tsx`, mostrar email do usuário logado como confirmação.
- Botão "Sair" visível durante o fluxo, para trocar de conta.

### 5. Grupos
- Holder e membros que entram via cupom: ambos precisam de conta. Página pública do cupom (`/grupo/:cupom`) continua acessível, mas o botão "Entrar no grupo" exige login.

## Detalhes técnicos
- TanStack Router pathless layout: arquivo `src/routes/_reservation_auth.tsx` + renomear filhos para `_reservation_auth.reservation.register.tsx` etc., OU manter nomes e usar `beforeLoad` direto em cada rota (mais simples, menos churn no `routeTree.gen.ts`). **Recomendação: usar `beforeLoad` direto em cada uma das 4 rotas** para não quebrar URLs nem imports existentes.
- `AuthProvider` já expõe `isAuthenticated` via context; injetar no router context em `src/router.tsx` se ainda não estiver (verificar).
- RLS de `orders`, `participants`, `terms_acceptance` continuam como estão — só passam a sempre receber `user_id` real.

## Fora de escopo
- Login social (Google/Apple) — pode vir em iteração futura.
- Migração de pedidos anônimos legados — assumir que ainda não há produção.
