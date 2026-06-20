# 10 · Agente determinista (OpenAI) y skills

Dos cosas distintas que conviene no confundir:

- **Skills (tiempo de construcción):** ayudan a **Claude Code** a *construir* el proyecto bien
  (Superpowers, agent-skills de Supabase). No corren dentro de tu app.
- **Determinismo (tiempo de ejecución):** cómo logras que el **agente OpenAI** dentro de la app
  responda igual y sin inventar, porque la idea es **vender** y no puede fallar.

---

## Parte 1 · El agente determinista (corre en la app)

Todo OpenAI: chat `gpt-4o-mini` + embeddings `text-embedding-3-small`. Un solo formato.

### Por qué un agente "de ventas" debe ser determinista

Un cliente que pregunta dos veces lo mismo debe recibir la misma respuesta, con el precio
correcto, sin cursos inventados. Eso se logra con cinco palancas:

1. **`temperature: 0`** → misma entrada, misma salida.
2. **`seed` fijo** (OpenAI lo soporta) → reproducibilidad extra.
3. **Datos anclados (RAG):** precios y nombres SIEMPRE desde la BD, nunca del modelo.
4. **Herramientas con esquema estricto (zod):** el agente solo puede hacer lo permitido.
5. **El camino crítico no lo decide el LLM:** la *inscripción/pago* va por código validado,
   no por "que el modelo decida". El LLM recomienda; la transacción la ejecuta tu backend.

### Toolset ampliado (`agent/tools.ts`)

Más herramientas = más que probar en el webinar. Todas leen de la BD.

```ts
// 1) buscar_cursos        → recomendación por intención (vector sobre courses)
// 2) ver_catalogo         → lista completa con precios
// 3) detalle_curso        → módulos + precio de UN curso (slug)
// 4) buscar_en_contenido  → RAG sobre course_chunks ("¿cubre guardrails?")
// 5) comparar_cursos      → tabla comparativa de 2+ cursos
// 6) recomendar_por_presupuesto → cursos bajo un monto USD
```

Ejemplos nuevos (los 3 primeros ya están en doc 04):

```ts
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { embedQuery } from "@/lib/embeddings";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// 4) RAG sobre el contenido de los módulos
export const buscarEnContenido = tool(
  async ({ pregunta }) => {
    const query_embedding = await embedQuery(pregunta);
    const { data } = await supabase.rpc("match_chunks", {
      query_embedding, match_count: 4,
    });
    return JSON.stringify(data);
  },
  {
    name: "buscar_en_contenido",
    description: "Responde si un tema específico se cubre en algún curso (busca en los módulos).",
    schema: z.object({ pregunta: z.string() }),
  }
);

// 6) Recomendación por presupuesto (determinista: filtro SQL puro)
export const recomendarPorPresupuesto = tool(
  async ({ maximo_usd }) => {
    const { data } = await supabase
      .from("courses")
      .select("slug, name, price_usd")
      .lte("price_usd", maximo_usd)
      .order("price_usd");
    return JSON.stringify(data);
  },
  {
    name: "recomendar_por_presupuesto",
    description: "Devuelve cursos cuyo precio es menor o igual a un monto en USD.",
    schema: z.object({ maximo_usd: z.number() }),
  }
);
```

### El modelo con seed (`agent/graph.ts`)

```ts
import { ChatOpenAI } from "@langchain/openai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { tools } from "./tools";
import { SYSTEM_PROMPT } from "./prompt";

const model = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0,
  modelKwargs: { seed: 42 },     // reproducibilidad
});

export const agent = createReactAgent({ llm: model, tools, stateModifier: SYSTEM_PROMPT });
```

### Salida estructurada (para que la UI sea predecible)

Para recomendaciones, pide JSON con forma fija y renderiza tarjetas iguales siempre:

```ts
// En vez de texto libre, una herramienta puede devolver:
// { recomendaciones: [{ slug, nombre, precio_usd, razon }] }
// y el frontend mapea cada item a una <CourseCard/>. Cero sorpresas visuales.
```

### Probar el determinismo (mini-eval)

Un archivo de pruebas que corre las mismas preguntas y verifica el resultado. Encaja con el
TDD de Superpowers y con tu mensaje de "esto es vendible y confiable".

```ts
// agent/agent.test.ts (esquema)
const casos = [
  { entrada: "lo más barato para empezar", esperado_slug: "n8n-desde-cero" },
  { entrada: "quiero producción de IA con agentes", esperado_slug: "ai-engineer" },
  { entrada: "automatizar sin programar", esperado_slug: "n8n-desde-cero" },
];
// para cada caso: invocar agente → assert que recomienda esperado_slug
```

---

## Parte 2 · Skills para construir el proyecto (Claude Code)

Estas skills hacen que Claude Code construya mejor y más rápido. Son markdown que el agente lee.

### A) Superpowers — disciplina de ingeniería

```bash
/plugin marketplace add obra/superpowers-marketplace
/plugin install superpowers@superpowers-marketplace
```

Te da: brainstorming antes de codear, TDD (rojo→verde→refactor), debugging en 4 fases,
subagentes con code review, y autoría de skills. Combina perfecto con el SDD del doc 07.

### B) Supabase agent-skills — Postgres/RLS/migraciones correctas

```bash
# como plugin de Claude Code
claude plugin marketplace add supabase/agent-skills
claude plugin install supabase@supabase-agent-skills
claude plugin install postgres-best-practices@supabase-agent-skills

# o con el instalador de skills (multi-agente)
npx skills add supabase/agent-skills --skill supabase
npx skills add supabase/agent-skills --skill supabase-postgres-best-practices
```

Te da: cómo usar el MCP/CLI correctamente, verificar contra la doc actual antes de implementar,
buenas prácticas de índices, RLS y rendimiento. Ideal porque tu proyecto vive en Supabase.

### C) Skill propia para el agente de ventas (determinismo como estándar)

Crea una skill que le enseñe a Claude Code *cómo* debe construir el agente, para que el
determinismo no se te olvide en ninguna feature.

```markdown
<!-- .claude/skills/agente-ventas/SKILL.md -->
---
name: agente-ventas-determinista
description: >
  Estándares para construir el agente de ventas de cursos. Usar al crear o modificar
  herramientas del agente, prompts o el grafo. Prioriza determinismo y datos anclados.
---

## Reglas (no negociables)
- temperature: 0 y seed fijo en el modelo.
- Precios y nombres SIEMPRE desde la BD vía herramienta; nunca hardcodear ni inventar.
- Cada herramienta valida su entrada con zod y maneja el caso "sin resultados".
- La inscripción/pago NO la decide el LLM: va por la Edge Function validada.
- Toda herramienta nueva nace con un caso en agent/agent.test.ts (TDD).

## Patrón de herramienta
1. Validar entrada (zod).
2. Consultar Supabase (service_role server-side).
3. Devolver JSON estructurado y estable.
4. Si no hay datos, devolver mensaje claro, no inventar.
```

---

## Cómo encaja todo (build vs runtime)

```
CONSTRUCCIÓN (Claude Code)                  EJECUCIÓN (tu app en Vercel)
────────────────────────────               ─────────────────────────────
Spec Kit  → estructura SDD                  Next.js  → UI + /api/chat
Superpowers → TDD, review                   OpenAI   → gpt-4o-mini (temp 0, seed)
Supabase agent-skills → BD correcta         Supabase → datos + pgvector + Edge Fn
Skill propia → agente determinista          Tu código → valida la transacción
```

➡️ Qué tan complejo quedó esto y cómo no morir en el intento: **`11-COMPLEJIDAD.md`**.
