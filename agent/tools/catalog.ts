import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { embedQuery } from "@/lib/embeddings";

function consultaAVector(text: string): string {
  return text.trim().split(/\s+/).length < 4
    ? `quiero aprender ${text}`
    : text;
}

const STOPWORDS = new Set([
  "para", "que", "sirve", "como", "cual", "quiero", "aprender",
  "curso", "cursos", "tiene", "tengo", "hay", "este", "esta",
  "algo", "sobre", "con", "sin", "más", "mas", "muy", "bien",
  "puedo", "debo", "saber", "desde", "cero", "nivel",
]);

function extraerKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w))
    .slice(0, 3);
}

const CURSOS_SELECT =
  "slug, name, description, level, duration_hours, price_usd, value_prop, outcomes, ideal_for, prerequisites";
const MODULOS_SELECT = "position, title";

type CursoRow = {
  slug: string; name: string; description: string; level: string;
  duration_hours: number; price_usd: number; value_prop: string;
  outcomes: string[]; ideal_for: string; prerequisites: string;
  modules?: { position: number; title: string }[];
};

async function fetchCursosConModulos(
  supabase: ReturnType<typeof createClient>,
  slugs: string[]
): Promise<CursoRow[]> {
  if (slugs.length === 0) return [];
  const { data } = await supabase
    .from("courses")
    .select(`${CURSOS_SELECT}, modules(${MODULOS_SELECT})`)
    .in("slug", slugs)
    .eq("is_published", true);

  if (!data) return [];

  return data.map((c: CursoRow & { modules?: { position: number; title: string }[] }) => ({
    ...c,
    modules: (c.modules ?? []).sort((a, b) => a.position - b.position),
  }));
}

export const pitchCompleto = tool(
  async ({ consulta, cantidad }) => {
    const supabase = createClient();
    const queryEmbedding = await embedQuery(consultaAVector(consulta));
    const { data: matches } = await supabase.rpc("match_courses", {
      query_embedding: queryEmbedding,
      match_count: cantidad ?? 3,
    });

    let resultados: { slug: string; similarity?: number }[] = matches ?? [];

    const keywords = extraerKeywords(consulta);
    if (keywords.length > 0) {
      const orFilter = keywords
        .map((k) => `name.ilike.%${k}%,description.ilike.%${k}%`)
        .join(",");
      const { data: textData } = await supabase
        .from("courses")
        .select("slug, name")
        .or(orFilter)
        .eq("is_published", true)
        .limit(2);
      if (textData && textData.length > 0) {
        const textSlugs = new Set(textData.map((r) => r.slug));
        const soloVector = resultados.filter((r) => !textSlugs.has(r.slug));
        resultados = [...textData, ...soloVector];
      }
    }

    if (resultados.length === 0) {
      const { data: textData } = await supabase
        .from("courses")
        .select("slug, name")
        .ilike("name", `%${consulta}%`)
        .eq("is_published", true)
        .limit(2);
      resultados = textData ?? [];
    }

    resultados = resultados.slice(0, cantidad ?? 2);
    if (resultados.length === 0) {
      return "No encontré cursos relacionados con esa búsqueda.";
    }

    const slugs = resultados.map((r) => r.slug);
    const cursos = await fetchCursosConModulos(supabase, slugs);

    return JSON.stringify(cursos);
  },
  {
    name: "pitch_completo",
    description:
      "BUSCA cursos por intención/tema Y trae toda la info para una presentación de venta completa: precio, duración, nivel, value_prop, outcomes, ideal_for, prerequisites y módulos. USALA SIEMPRE que el usuario pregunte por un curso o tecnología.",
    schema: z.object({
      consulta: z.string().describe("Lo que el usuario quiere aprender, lograr o resolver"),
      cantidad: z.number().optional().describe("Cuántos cursos traer (por defecto 2)"),
    }),
  }
);

export const recomendarCursos = tool(
  async ({ consulta, cantidad }) => {
    const supabase = createClient();
    const queryEmbedding = await embedQuery(consultaAVector(consulta));
    const { data } = await supabase.rpc("match_courses", {
      query_embedding: queryEmbedding,
      match_count: cantidad ?? 3,
    });

    if (!data || data.length === 0) {
      const { data: textData } = await supabase
        .from("courses")
        .select("id, slug, name, description, price_usd")
        .ilike("name", `%${consulta}%`)
        .eq("is_published", true)
        .limit(3);
      return JSON.stringify(textData ?? []);
    }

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

export const listarCatalogo = tool(
  async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("courses")
      .select("slug, name, price_usd, level, duration_hours")
      .eq("is_published", true)
      .order("price_usd");
    return JSON.stringify(data ?? []);
  },
  {
    name: "listar_catalogo",
    description:
      "Lista TODOS los cursos disponibles en DataHackers Academy con nombre, precio, nivel y duración. Sin búsqueda, sin filtros. Úsalo cuando el usuario pregunte 'qué cursos tienen', 'qué ofrecen' o no sepa qué quiere.",
    schema: z.object({}),
  }
);

export const detalleCurso = tool(
  async ({ slug }) => {
    const supabase = createClient();
    const { data: course, error } = await supabase
      .from("courses")
      .select(`${CURSOS_SELECT}, modules(${MODULOS_SELECT}, summary)`)
      .eq("slug", slug)
      .eq("is_published", true)
      .single();

    if (error || !course) return `Curso "${slug}" no encontrado.`;

    return JSON.stringify({
      ...course,
      modules: (course.modules ?? []).sort(
        (a: { position: number }, b: { position: number }) => a.position - b.position
      ),
    });
  },
  {
    name: "detalle_curso",
    description: "Devuelve la información completa de UN curso: módulos, duración, precio y para quién es.",
    schema: z.object({
      slug: z.string().describe("Slug del curso, ej: 'n8n-desde-cero', 'ai-engineer'"),
    }),
  }
);
