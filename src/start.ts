// Configuração global do TanStack Start.
// CRÍTICO: registra `attachSupabaseAuth` como `functionMiddleware` global,
// para que toda chamada de createServerFn no browser envie o
// `Authorization: Bearer <access_token>` automaticamente. Sem isto,
// middlewares como `requireSupabaseAuth` rejeitam com 401 mesmo com
// o usuário logado, e a UI exibe "HTTP 500" nos testes do admin.
import { createStart } from '@tanstack/react-start';
import { attachSupabaseAuth } from '@/integrations/supabase/auth-attacher';

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
}));