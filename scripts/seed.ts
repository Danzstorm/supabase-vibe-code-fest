/**
 * scripts/seed.ts
 * Puebla la base de datos con los 5 cursos, sus campos de venta, sus módulos
 * y los embeddings (catálogo + course_chunks para RAG).
 *
 * Requisitos previos:
 *   - Tablas creadas (migraciones de docs 03, 08, 12 aplicadas con `supabase db push`)
 *   - Variables en .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY
 *
 * Ejecutar:  pnpm tsx scripts/seed.ts
 */

import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import "dotenv/config";

// service_role: bypasea RLS para poder escribir (solo se usa en este script local)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

// ───────────────────────── Datos de los cursos ─────────────────────────
type Modulo = { title: string; summary: string };
type Curso = {
  slug: string;
  name: string;
  description: string;
  level: "principiante" | "intermedio" | "avanzado";
  duration_hours: number;
  price_usd: number;
  value_prop: string;
  outcomes: string[];
  ideal_for: string;
  prerequisites: string;
  modules: Modulo[];
};

const cursos: Curso[] = [
  {
    slug: "claude-code-pro",
    name: "Curso Profesional de Claude Code",
    description:
      "Domina Claude Code para construir software real asistido por IA desde la terminal: MCP, subagentes, slash commands y flujos Spec-Driven.",
    level: "intermedio",
    duration_hours: 8,
    price_usd: 45,
    value_prop:
      "Conviértete en un desarrollador mucho más productivo construyendo software real con IA directamente desde la terminal.",
    outcomes: [
      "Configurar MCP y conectores (Supabase, GitHub)",
      "Crear subagentes, slash commands y hooks",
      "Aplicar flujos Spec-Driven Development",
      "Construir una app full-stack asistida por IA",
    ],
    ideal_for: "Desarrolladores que quieren acelerar su trabajo con agentes de IA.",
    prerequisites: "Manejo de terminal y nociones básicas de Git.",
    modules: [
      { title: "Fundamentos: CLI, sesiones y contexto", summary: "Cómo trabaja Claude Code y cómo darle contexto efectivo." },
      { title: "MCP y conectores", summary: "Conectar Claude Code a Supabase, GitHub y otras fuentes." },
      { title: "Slash commands, subagentes y hooks", summary: "Automatizar tareas repetibles y delegar en subagentes." },
      { title: "Skills y plugins (Superpowers)", summary: "Extender Claude Code con skills y disciplina de ingeniería." },
      { title: "Flujos Spec-Driven con Claude Code", summary: "De la especificación al código con control." },
      { title: "Proyecto final: app full-stack con IA", summary: "Construir y desplegar un proyecto real de punta a punta." },
    ],
  },
  {
    slug: "databricks-cero",
    name: "Curso Databricks desde Cero",
    description:
      "Introducción práctica a Databricks y el Lakehouse: notebooks, Spark, Delta Lake, Unity Catalog y tu primer pipeline de datos.",
    level: "principiante",
    duration_hours: 10,
    price_usd: 35,
    value_prop:
      "Da tus primeros pasos en ingeniería de datos en la nube con una de las plataformas más demandadas del mercado, sin experiencia previa.",
    outcomes: [
      "Usar notebooks y fundamentos de Spark",
      "Manejar Delta Lake (versionado y time travel)",
      "Entender el gobierno con Unity Catalog",
      "Construir tu primer pipeline de ingesta",
    ],
    ideal_for: "Personas que empiezan en datos y buscan una habilidad muy pedida por el mercado.",
    prerequisites: "SQL básico. No necesitas saber Spark previamente.",
    modules: [
      { title: "Introducción a Databricks y el Lakehouse", summary: "Qué es y por qué se usa en la industria." },
      { title: "Notebooks y fundamentos de Spark", summary: "Procesamiento distribuido explicado simple." },
      { title: "Delta Lake: tablas, versionado y time travel", summary: "Confiabilidad sobre tus datos." },
      { title: "Unity Catalog: gobierno básico", summary: "Organizar y controlar el acceso a los datos." },
      { title: "Tu primer pipeline de ingesta", summary: "De datos crudos a tablas listas para usar." },
      { title: "Proyecto: pipeline batch end-to-end", summary: "Un caso real de principio a fin." },
    ],
  },
  {
    slug: "ai-engineer",
    name: "Curso AI Engineer",
    description:
      "Construye y despliega aplicaciones de IA en producción: LLMs, embeddings, RAG, agentes con LangGraph, evaluación y guardrails.",
    level: "avanzado",
    duration_hours: 20,
    price_usd: 150,
    value_prop:
      "Aprende a construir y poner en producción aplicaciones de IA que funcionan de verdad, no solo demos.",
    outcomes: [
      "Diseñar pipelines RAG sólidos",
      "Crear agentes con LangChain y LangGraph",
      "Evaluar resultados y aplicar guardrails",
      "Desplegar aplicaciones de IA en producción",
    ],
    ideal_for: "Desarrolladores que quieren especializarse en IA aplicada y agentes.",
    prerequisites: "Python intermedio y nociones de APIs.",
    modules: [
      { title: "Fundamentos de LLMs y prompting", summary: "Cómo piensan y cómo guiarlos." },
      { title: "Embeddings y bases vectoriales", summary: "Representar y buscar significado." },
      { title: "RAG: recuperación aumentada", summary: "Respuestas ancladas en tus datos." },
      { title: "Agentes con LangChain y LangGraph", summary: "Razonamiento, herramientas y grafos de estado." },
      { title: "Evaluación, guardrails y determinismo", summary: "Confiabilidad para producción." },
      { title: "Despliegue en producción", summary: "De tu laptop a usuarios reales." },
      { title: "Capstone: agente en producción", summary: "Proyecto integrador evaluado." },
    ],
  },
  {
    slug: "ai-data-engineer",
    name: "Curso AI Data Engineer",
    description:
      "Une ingeniería de datos e IA: pipelines modernos, orquestación con Airflow, dbt, calidad de datos, RAG sobre datos y agentes para ingeniería.",
    level: "avanzado",
    duration_hours: 20,
    price_usd: 150,
    value_prop:
      "Lleva tu ingeniería de datos al siguiente nivel sumando IA: pipelines modernos y agentes aplicados al dato.",
    outcomes: [
      "Orquestar pipelines con Apache Airflow",
      "Transformar datos con dbt",
      "Aplicar RAG sobre tus propias tablas",
      "Construir agentes para ingeniería de datos",
    ],
    ideal_for: "Ingenieros de datos que quieren incorporar IA a su stack.",
    prerequisites: "SQL sólido y Python básico.",
    modules: [
      { title: "Arquitecturas de datos modernas", summary: "Del batch al tiempo casi real." },
      { title: "Orquestación con Apache Airflow", summary: "Programar y monitorear flujos." },
      { title: "Transformación con dbt", summary: "Modelado de datos mantenible." },
      { title: "Calidad y observabilidad de datos", summary: "Confiar en lo que sirves." },
      { title: "IA aplicada al dato: RAG sobre tus tablas", summary: "Preguntar a tus datos en lenguaje natural." },
      { title: "Agentes para ingeniería de datos", summary: "Automatizar tareas del pipeline con IA." },
      { title: "Proyecto: plataforma de datos con IA", summary: "Integrar todo en un caso real." },
    ],
  },
  {
    slug: "n8n-desde-cero",
    name: "Curso N8N desde Cero",
    description:
      "Automatiza procesos sin código con n8n: nodos, triggers, webhooks, integraciones y automatización con IA.",
    level: "principiante",
    duration_hours: 6,
    price_usd: 35,
    value_prop:
      "Automatiza tareas repetitivas y ahorra horas de trabajo manual sin escribir una sola línea de código.",
    outcomes: [
      "Conectar aplicaciones con webhooks",
      "Crear flujos automatizados con IA",
      "Automatizar reportes y notificaciones",
      "Integrar APIs sin programar",
    ],
    ideal_for: "Personas sin experiencia en programación que quieren ahorrar tiempo automatizando.",
    prerequisites: "Ninguno. Solo ganas de automatizar.",
    modules: [
      { title: "Qué es n8n y la automatización sin código", summary: "El concepto y sus posibilidades." },
      { title: "Nodos, triggers y flujos", summary: "Las piezas básicas de un workflow." },
      { title: "Webhooks e integraciones", summary: "Conectar apps, Sheets, Slack y más." },
      { title: "Automatización con IA", summary: "Usar nodos de LLM dentro de tus flujos." },
      { title: "Casos prácticos reales", summary: "Automatizaciones útiles del día a día." },
      { title: "Proyecto: workflow de punta a punta", summary: "Un flujo completo y funcional." },
    ],
  },
];

// ───────────────────────── Helper de embeddings ─────────────────────────
async function embed(text: string): Promise<number[]> {
  const res = await openai.embeddings.create({
    model: "text-embedding-3-small", // 1536 dims (debe coincidir con la tabla y la RPC)
    input: text,
  });
  return res.data[0].embedding;
}

// ───────────────────────────── Proceso ──────────────────────────────────
async function main() {
  for (const c of cursos) {
    // Texto rico para el embedding del catálogo (recomendación)
    const textoCatalogo = [
      c.name,
      c.description,
      c.value_prop,
      `Ideal para: ${c.ideal_for}`,
      `Aprenderás: ${c.outcomes.join(", ")}`,
    ].join(". ");

    const embedding = await embed(textoCatalogo);

    // 1) Curso (upsert por slug, idempotente)
    const { data: course, error: e1 } = await supabase
      .from("courses")
      .upsert(
        {
          slug: c.slug,
          name: c.name,
          description: c.description,
          level: c.level,
          duration_hours: c.duration_hours,
          price_usd: c.price_usd,
          value_prop: c.value_prop,
          outcomes: c.outcomes,
          ideal_for: c.ideal_for,
          prerequisites: c.prerequisites,
          is_published: true,
          embedding,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();
    if (e1 || !course) throw e1 ?? new Error("No se pudo insertar el curso");

    // Limpia módulos/chunks previos de este curso (re-ejecución limpia)
    await supabase.from("modules").delete().eq("course_id", course.id);
    await supabase.from("course_chunks").delete().eq("course_id", course.id);

    // 2) Módulos + 3) un chunk vectorial por módulo (para RAG fino)
    for (let i = 0; i < c.modules.length; i++) {
      const m = c.modules[i];
      await supabase.from("modules").insert({
        course_id: course.id,
        position: i + 1,
        title: m.title,
        summary: m.summary,
      });

      const chunkEmbedding = await embed(`${c.name} — Módulo: ${m.title}. ${m.summary}`);
      await supabase.from("course_chunks").insert({
        course_id: course.id,
        content: `${c.name} — ${m.title}: ${m.summary}`,
        embedding: chunkEmbedding,
      });
    }

    // 4) Chunk de "resumen de venta" del curso (para preguntas de valor/precio)
    const ventaEmbedding = await embed(
      `${c.name}. ${c.value_prop}. Ideal para ${c.ideal_for}. Requisitos: ${c.prerequisites}.`
    );
    await supabase.from("course_chunks").insert({
      course_id: course.id,
      content: `${c.name}: ${c.value_prop} (USD ${c.price_usd}, ${c.duration_hours}h, nivel ${c.level})`,
      embedding: ventaEmbedding,
    });

    console.log(`✔ ${c.name} — ${c.modules.length} módulos + chunks`);
  }

  console.log("\n🌱 Seed completo. Base de datos lista para la demo.");
}

main().catch((err) => {
  console.error("❌ Error en el seed:", err);
  process.exit(1);
});
