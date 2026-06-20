# 04 · El agente IA (LangChain + LangGraph.js)

El agente es un **ReAct agent**: recibe el mensaje, decide qué herramienta usar, y responde.
Vive server-side en Next.js. No necesita estado persistente para el MVP.

---

## Las 3 herramientas (`agent/tools.ts`)

```ts
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { embedQuery } from "@/lib/embeddings";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// 1) Búsqueda semántica en el catálogo
export const buscarCursos = tool(
  async ({ consulta, cantidad }) => {
    const query_embedding = await embedQuery(consulta);
    const { data, error } = await supabase.rpc("match_courses", {
      query_embedding,
      match_count: cantidad ?? 3,
    });
    if (error) return `Error al buscar: ${error.message}`;
    return JSON.stringify(data);
  },
  {
    name: "buscar_cursos",
    description:
      "Busca cursos del catálogo por intención o tema (ej: 'automatización', 'empezar con datos'). Devuelve los más relevantes con precio.",
    schema: z.object({
      consulta: z.string().describe("Lo que el usuario quiere aprender o lograr"),
      cantidad: z.number().optional().describe("Cuántos cursos devolver (por defecto 3)"),
    }),
  }
);

// 2) Catálogo completo (para preguntas tipo "muéstrame todo" o "el más barato")
export const verCatalogo = tool(
  async () => {
    const { data, error } = await supabase
      .from("courses")
      .select("slug, name, description, level, price_usd")
      .order("price_usd");
    if (error) return `Error: ${error.message}`;
    return JSON.stringify(data);
  },
  {
    name: "ver_catalogo",
    description: "Devuelve TODOS los cursos con su precio. Úsalo para comparar o listar todo.",
    schema: z.object({}),
  }
);

// 3) Inscribir alumno (llama a la Edge Function = "backend")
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
      "Inscribe a un alumno en un curso. Pide email, nombre y el slug del curso ANTES de llamar.",
    schema: z.object({
      email: z.string().email(),
      nombre: z.string(),
      course_slug: z.string().describe("ej: 'n8n-desde-cero'"),
    }),
  }
);

export const tools = [buscarCursos, verCatalogo, inscribirAlumno];
```

---

## El prompt (`agent/prompt.ts`)

```ts
export const SYSTEM_PROMPT = `
Eres el asistente de cursos de DataHackers Academy.
Tu trabajo es ayudar a la persona a elegir el curso ideal y, si lo decide, inscribirla.

Reglas:
- Para recomendar, usa SIEMPRE la herramienta buscar_cursos (no inventes cursos ni precios).
- Si piden comparar todo o "el más barato", usa ver_catalogo.
- Para inscribir, primero confirma email, nombre y curso; luego usa inscribir_alumno.
- Responde en español neutro, claro y breve. Muestra el precio en USD.
- Nunca inventes cursos que no estén en el catálogo.
`;
```

---

## El grafo (`agent/graph.ts`)

Usamos el agente prearmado de LangGraph — mínimo código, comportamiento robusto.

> ⚠️ **Actualizado a OpenAI (un solo proveedor).** El chat y los embeddings usan OpenAI.
> Claude es la herramienta que *construye* el proyecto (Claude Code); OpenAI corre *dentro* de la app.
> La versión ampliada y determinista de este agente está en **`10-AGENTE-Y-SKILLS.md`**.

```ts
import { ChatOpenAI } from "@langchain/openai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { tools } from "./tools";
import { SYSTEM_PROMPT } from "./prompt";

const model = new ChatOpenAI({
  model: "gpt-4o-mini",   // rápido y económico; sube a gpt-4.1 si quieres más fiabilidad
  temperature: 0,         // determinismo: misma entrada → misma salida
});

export const agent = createReactAgent({
  llm: model,
  tools,
  stateModifier: SYSTEM_PROMPT,
});
```

---

## El endpoint (`app/api/chat/route.ts`)

```ts
import { NextRequest, NextResponse } from "next/server";
import { HumanMessage } from "@langchain/core/messages";
import { agent } from "@/agent/graph";

export const runtime = "nodejs";       // LangGraph.js necesita Node, no edge

export async function POST(req: NextRequest) {
  const { message } = await req.json();

  const result = await agent.invoke({
    messages: [new HumanMessage(message)],
  });

  const last = result.messages[result.messages.length - 1];
  return NextResponse.json({ reply: last.content });
}
```

> Para producción, conviene **streaming** (`agent.stream(...)`) y mandar el historial completo
> en cada request. Para el webinar, la versión `invoke` es suficiente y más fácil de leer.

---

## La Edge Function (`supabase/functions/enroll-student/index.ts`)

Este es tu "backend" en Deno. Valida, busca el curso, crea/encuentra al alumno e inscribe.

```ts
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const { email, nombre, course_slug } = await req.json();
  if (!email || !nombre || !course_slug) {
    return new Response(JSON.stringify({ error: "Faltan datos" }), { status: 400 });
  }

  // service_role: vive en el entorno de la función, bypasea RLS
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // 1) Buscar el curso por slug
  const { data: course, error: e1 } = await supabase
    .from("courses").select("id, price_usd").eq("slug", course_slug).single();
  if (e1 || !course) {
    return new Response(JSON.stringify({ error: "Curso no encontrado" }), { status: 404 });
  }

  // 2) Crear o recuperar al alumno
  const { data: student, error: e2 } = await supabase
    .from("students")
    .upsert({ email, full_name: nombre }, { onConflict: "email" })
    .select("id").single();
  if (e2) return new Response(JSON.stringify({ error: e2.message }), { status: 500 });

  // 3) Inscribir
  const { error: e3 } = await supabase.from("enrollments").insert({
    student_id: student.id,
    course_id: course.id,
    price_paid: course.price_usd,
  });
  if (e3) {
    const msg = e3.code === "23505" ? "El alumno ya está inscrito en ese curso" : e3.message;
    return new Response(JSON.stringify({ error: msg }), { status: 409 });
  }

  return new Response(
    JSON.stringify({ ok: true, mensaje: `${nombre} inscrito en ${course_slug}` }),
    { headers: { "Content-Type": "application/json" } }
  );
});
```

> `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` están disponibles automáticamente dentro de las
> Edge Functions de Supabase; no las definas a mano.

---

## Cómo se conecta todo (flujo de una pregunta)

```
Usuario: "quiero automatizar tareas sin programar y gastar poco"
   │
   ▼  POST /api/chat
agente (LangGraph) ── decide ──▶ buscar_cursos("automatización sin código, económico")
   │                                   │
   │                          embedQuery() → vector
   │                                   │
   │                          supabase.rpc(match_courses) ──▶ Postgres/pgvector
   │                                   │
   │                          ◀── [N8N desde Cero (35), ...]
   ▼
agente responde: "Te recomiendo N8N desde Cero (35 USD)…"
```

➡️ Mapeo de herramientas y MCP para construir esto en vivo: **`05-SKILLS-Y-MCP.md`**.
