import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { embedQuery } from "@/lib/embeddings";

const CURSOS_SELECT =
  "name, price_usd, duration_hours, value_prop, outcomes, ideal_for, prerequisites";

export const argumentarValor = tool(
  async ({ slug }) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("courses")
      .select(CURSOS_SELECT)
      .eq("slug", slug)
      .single();
    if (error || !data) return `Curso "${slug}" no encontrado.`;
    return JSON.stringify(data);
  },
  {
    name: "argumentar_valor",
    description:
      "Devuelve la propuesta de valor, outcomes e ideal_for de un curso. Úsalo para argumentar por qué le conviene al usuario.",
    schema: z.object({
      slug: z.string().describe("Slug del curso"),
    }),
  }
);

export const buscarEnContenido = tool(
  async ({ consulta }) => {
    const supabase = createClient();
    const queryEmbedding = await embedQuery(consulta);
    const { data, error } = await supabase.rpc("match_chunks", {
      query_embedding: queryEmbedding,
      match_count: 4,
    });
    if (error) return `Error: ${error.message}`;
    return JSON.stringify(data);
  },
  {
    name: "buscar_en_contenido",
    description:
      "Busca dentro del contenido de los módulos. Úsalo cuando pregunten si un curso cubre un tema específico.",
    schema: z.object({
      consulta: z.string().describe("Tema o concepto a buscar dentro de los módulos"),
    }),
  }
);
