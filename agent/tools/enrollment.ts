import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { embedQuery } from "@/lib/embeddings";

async function resolverCurso(
  supabase: ReturnType<typeof createClient>,
  referencia: string
): Promise<string | null> {
  const slugCandidato = referencia.toLowerCase().replace(/\s+/g, "-");
  const { data: bySlug } = await supabase
    .from("courses")
    .select("slug")
    .eq("slug", slugCandidato)
    .eq("is_published", true)
    .maybeSingle();
  if (bySlug?.slug) return bySlug.slug;

  const queryEmbedding = await embedQuery(referencia);
  const { data: vectorMatch } = await supabase.rpc("match_courses", {
    query_embedding: queryEmbedding,
    match_count: 1,
  });
  if (vectorMatch && vectorMatch.length > 0) return vectorMatch[0].slug;

  const keywords = referencia.split(/\s+/).filter((w: string) => w.length >= 4);
  if (keywords.length > 0) {
    const orFilter = keywords.map((k: string) => `name.ilike.%${k}%`).join(",");
    const { data: textMatch } = await supabase
      .from("courses")
      .select("slug")
      .or(orFilter)
      .eq("is_published", true)
      .limit(1)
      .maybeSingle();
    if (textMatch?.slug) return textMatch.slug;
  }

  return null;
}

export const guardarDatoInscripcion = tool(
  async ({ email, nombre, curso_referencia }) => {
    const faltantes: string[] = [];
    if (!email) faltantes.push("email");
    if (!nombre) faltantes.push("nombre");
    if (!curso_referencia) faltantes.push("curso");

    if (faltantes.length > 0) {
      const articulo = faltantes.length === 1 ? "tu" : "tus";
      const campos = faltantes.join(" y ");
      return JSON.stringify({
        ok: true,
        completo: false,
        faltantes,
        mensaje: `Anoté ${email ? "tu email" : nombre ? "tu nombre" : "lo que me dijiste"}. ¿Cuál es ${articulo} ${campos}?`,
      });
    }

    // Resolver curso
    const supabase = createClient();
    const slugFinal = await resolverCurso(supabase, curso_referencia!);
    if (!slugFinal) {
      return JSON.stringify({
        ok: false,
        completo: false,
        error: `No encontré el curso "${curso_referencia}". ¿Podés decirme cuál es exactamente?`,
      });
    }

    return JSON.stringify({
      ok: true,
      completo: true,
      email,
      nombre,
      slug: slugFinal,
      mensaje: `Perfecto. Ya tengo tus datos. ¿Confirmo la inscripción en el curso?`,
    });
  },
  {
    name: "guardar_dato_inscripcion",
    description:
      "Guarda datos parciales de inscripción (email, nombre, curso). Usala cuando el usuario empiece a dar sus datos. Puede recibir UNO o VARIOS campos a la vez. Devuelve qué falta todavía. NO inscribe aún.",
    schema: z.object({
      email: z.string().optional().describe("Email del alumno (si ya lo dio)"),
      nombre: z.string().optional().describe("Nombre completo del alumno (si ya lo dio)"),
      curso_referencia: z.string().optional().describe("Nombre del curso (si ya lo mencionó)"),
    }),
  }
);

export const inscribirAlumno = tool(
  async ({ email, nombre, curso_referencia }) => {
    if (!email || !nombre || !curso_referencia) {
      return JSON.stringify({
        error: "Faltan datos. Necesito email, nombre completo y el curso para inscribir.",
      });
    }

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/enroll-student`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ email, nombre, course_slug: curso_referencia }),
      }
    );
    return await res.text();
  },
  {
    name: "inscribir_alumno",
    description:
      "INSCRIBE al alumno en el curso. SOLO usala cuando tengas email, nombre completo y curso_referencia confirmados. Preguntá siempre '¿Confirmo la inscripción?' antes de llamarla.",
    schema: z.object({
      email: z.string().email().describe("Email del alumno"),
      nombre: z.string().describe("Nombre completo del alumno"),
      curso_referencia: z.string().describe(
        "Slug o nombre del curso donde inscribir. Si no es slug exacto se resuelve automáticamente."
      ),
    }),
  }
);
