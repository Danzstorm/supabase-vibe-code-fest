import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// service_role bypasea RLS — solo usar server-side / Edge Functions
export function createClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
