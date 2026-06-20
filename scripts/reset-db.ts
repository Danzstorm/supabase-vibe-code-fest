/**
 * scripts/reset-db.ts
 * Elimina todos los datos de la BD usando service_role (bypasea RLS).
 *
 * Ejecutar: pnpm tsx scripts/reset-db.ts
 */

import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function del(table: string, column: string, sentinel: string | number) {
  const { error } = await supabase.from(table).delete().neq(column, sentinel);
  if (error) {
    console.error(`  ✗ ${table}: ${error.message}`);
  } else {
    console.log(`  ✓ ${table} vacía`);
  }
}

async function reset() {
  console.log("Eliminando datos existentes...");

  // Orden correcto por FK constraints
  await del("payments", "id", 0);
  await del("enrollments", "id", 0);
  await del("modules", "id", 0);
  await del("course_chunks", "id", 0);
  await del("students", "email", "");
  await del("courses", "slug", "");

  console.log("\nTodos los datos eliminados. Ahora corre el seed:\n  pnpm tsx scripts/seed.ts");
}

reset().catch(console.error).finally(() => process.exit(0));
