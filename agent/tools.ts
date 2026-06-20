import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { embedQuery } from "@/lib/embeddings";

// 1) Búsqueda semántica por intención del usuario
export const recomendarCursos = tool(
  async ({ consulta, cantidad }) => {
    const supabase = createClient();
    const query_embedding = await embedQuery(consulta);
    const { data, error } = await supabase.rpc("match_courses", {
      query_embedding,
      match_count: cantidad ?? 3,
    });
    if (error) return `Error al buscar: ${error.message}`;
    return JSON.stringify(data);
  },
  {
    name: "recomendar_cursos",
    description:
      "Busca cursos por intención o tema (ej: 'automatización', 'empezar con datos', 'IA en producción'). Devuelve los más relevantes con precio.",
    schema: z.object({
      consulta: z.string().describe("Lo que el usuario quiere aprender o lograr"),
      cantidad: z.number().optional().describe("Cuántos cursos devolver (por defecto 3)"),
    }),
  }
);

// 2) Detalle completo de un curso (módulos + precio)
export const detalleCurso = tool(
  async ({ slug }) => {
    const supabase = createClient();
    const { data: course, error: e1 } = await supabase
      .from("courses")
      .select("name, description, level, duration_hours, price_usd, value_prop, ideal_for, prerequisites")
      .eq("slug", slug)
      .single();
    if (e1 || !course) return `Curso "${slug}" no encontrado.`;

    const { data: modules } = await supabase
      .from("modules")
      .select("position, title, summary")
      .eq("course_id", (await supabase.from("courses").select("id").eq("slug", slug).single()).data!.id)
      .order("position");

    return JSON.stringify({ ...course, modules });
  },
  {
    name: "detalle_curso",
    description: "Devuelve la información completa de UN curso: módulos, duración, precio y para quién es.",
    schema: z.object({
      slug: z.string().describe("Slug del curso, ej: 'n8n-desde-cero', 'ai-engineer'"),
    }),
  }
);

// 3) Argumentos de venta de un curso (value_prop + outcomes + ideal_for)
export const argumentarValor = tool(
  async ({ slug }) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("courses")
      .select("name, price_usd, duration_hours, value_prop, outcomes, ideal_for, prerequisites")
      .eq("slug", slug)
      .single();
    if (error || !data) return `Curso "${slug}" no encontrado.`;
    return JSON.stringify(data);
  },
  {
    name: "argumentar_valor",
    description:
      "Devuelve la propuesta de valor, resultados concretos e ideal_for de un curso. Úsalo para argumentar por qué le conviene al usuario.",
    schema: z.object({
      slug: z.string().describe("Slug del curso"),
    }),
  }
);

// 4) Búsqueda RAG en contenido de módulos ("¿el curso X cubre guardrails?")
export const buscarEnContenido = tool(
  async ({ consulta }) => {
    const supabase = createClient();
    const query_embedding = await embedQuery(consulta);
    const { data, error } = await supabase.rpc("match_chunks", {
      query_embedding,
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

// 5) Filtrar por presupuesto máximo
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

// 6) Inscribir alumno vía Edge Function
export const inscribirAlumno = tool(
  async ({ email, nombre, course_slug }) => {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/enroll-student`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ email, nombre, course_slug }),
      }
    );
    return await res.text();
  },
  {
    name: "inscribir_alumno",
    description:
      "Inscribe a un alumno en un curso. Pide email, nombre completo y el slug del curso ANTES de llamar. Confirma con el usuario antes de ejecutar.",
    schema: z.object({
      email: z.string().email().describe("Email del alumno"),
      nombre: z.string().describe("Nombre completo del alumno"),
      course_slug: z.string().describe("Slug del curso, ej: 'n8n-desde-cero'"),
    }),
  }
);

export const tools = [
  recomendarCursos,
  detalleCurso,
  argumentarValor,
  buscarEnContenido,
  recomendarPorPresupuesto,
  inscribirAlumno,
];
