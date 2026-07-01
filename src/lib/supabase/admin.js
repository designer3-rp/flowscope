import { createClient } from "@supabase/supabase-js";

// Cliente ADMIN — usado APENAS no servidor (rotas/route handlers).
// Usa a service_role key, que nunca vai para o navegador.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
