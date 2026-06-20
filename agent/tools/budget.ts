import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const recomendarPorPresupuesto = tool(
  async ({ max_usd }) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("courses")
      .select("slug, name, level, duration_hours, price_usd")
      .lte("price_usd", max_usd)
      .eq("is_published", true)
      .order("price_usd");
    if (error) return `Error: ${error.message}`;
    return JSON.stringify(data);
  },
  {
    name: "recomendar_por_presupuesto",
    description: "Devuelve cursos dentro de un presupuesto máximo en USD.",
    schema: z.object({
      max_usd: z.number().describe("Presupuesto máximo del usuario en USD"),
    }),
  }
);
