import { createClient } from "@supabase/supabase-js";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const { data } = await sb
  .from("v_alumnos_recientes")
  .select("*");

console.log("\n=== Inscripciones en Supabase ===");
data?.forEach(r => {
  console.log(`${r.full_name} | ${r.email} | ${r.curso} | $${r.precio_usd}`);
});
console.log(`\nTotal: ${data?.length ?? 0} inscripciones`);
