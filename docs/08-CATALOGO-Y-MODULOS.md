# 08 · Catálogo, módulos y separación de datos

Aquí defines el **contenido real** que la web mostrará y el agente consultará. Y aclaras
la separación entre **datos del negocio** (relacional) y **memoria del agente** (vectorial).

---

## Las dos "bases de datos" dentro de Postgres

```
                        SUPABASE POSTGRES
   ┌──────────────────────────────┬──────────────────────────────┐
   │   DATOS DEL NEGOCIO          │   MEMORIA DEL AGENTE          │
   │   (relacional / transacción) │   (vectorial / semántica)    │
   ├──────────────────────────────┼──────────────────────────────┤
   │   courses                    │   course_chunks              │
   │   modules                    │     - content (texto)        │
   │   students                   │     - embedding vector(1536) │
   │   enrollments                │                              │
   │   payments                   │   match_chunks()  ← RPC      │
   └──────────────────────────────┴──────────────────────────────┘
            ▲                                   ▲
   CRUD normal (precios, alumnos)      Búsqueda por similitud (RAG)
```

**Regla mental:** lo relacional responde *"¿cuánto cuesta y quién compró?"*.
Lo vectorial responde *"¿qué curso encaja con lo que el usuario quiere?"*.
Se relacionan por `course_id`, pero son tablas y propósitos distintos.

---

## Definición de los cursos (datos semilla)

| Slug | Curso | Nivel | Horas | Precio USD |
|---|---|---|---|---|
| `claude-code-pro` | Curso Profesional de Claude Code | Intermedio | 8 | 45 |
| `databricks-cero` | Curso Databricks desde Cero | Principiante | 10 | 35 |
| `ai-engineer` | Curso AI Engineer | Avanzado | 20 | 150 |
| `ai-data-engineer` | Curso AI Data Engineer | Avanzado | 20 | 150 |
| `n8n-desde-cero` | Curso N8N desde Cero | Principiante | 6 | 35 |

### Módulos por curso

**Curso Profesional de Claude Code (45 USD)**
1. Fundamentos: CLI, sesiones y contexto
2. MCP y conectores (Supabase, GitHub, Context7)
3. Slash commands, subagentes y hooks
4. Skills y plugins (incluye Superpowers)
5. Flujos Spec-Driven con Claude Code
6. Proyecto final: app full-stack asistida por IA

**Curso Databricks desde Cero (35 USD)**
1. Introducción a Databricks y el Lakehouse
2. Notebooks y fundamentos de Spark
3. Delta Lake: tablas, versionado y time travel
4. Unity Catalog: gobierno básico
5. Tu primer pipeline de ingesta
6. Proyecto: pipeline batch end-to-end

**Curso AI Engineer (150 USD)**
1. Fundamentos de LLMs y prompting
2. Embeddings y bases vectoriales
3. RAG: recuperación aumentada
4. Agentes con LangChain y LangGraph
5. Evaluación, guardrails y determinismo
6. Despliegue en producción
7. Capstone: agente en producción

**Curso AI Data Engineer (150 USD)**
1. Arquitecturas de datos modernas
2. Orquestación con Apache Airflow
3. Transformación con dbt
4. Calidad y observabilidad de datos
5. IA aplicada al dato: RAG sobre tus tablas
6. Agentes para ingeniería de datos
7. Proyecto: plataforma de datos con IA

**Curso N8N desde Cero (35 USD)**
1. Qué es n8n y la automatización sin código
2. Nodos, triggers y flujos
3. Webhooks e integraciones (APIs, Sheets, Slack)
4. Automatización con IA (nodos de LLM)
5. Casos prácticos reales
6. Proyecto: workflow automatizado de punta a punta

---

## Esquema relacional ampliado (`migrations/0003_negocio.sql`)

Extiende lo del doc 03 con `modules` y `payments`.

```sql
-- Campos extra en courses
alter table public.courses
  add column if not exists summary       text,
  add column if not exists duration_hours int,
  add column if not exists is_published  boolean default true;

-- Módulos de cada curso
create table public.modules (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses(id) on delete cascade,
  position   int  not null,                 -- orden del módulo
  title      text not null,
  summary    text,
  unique (course_id, position)
);

-- Pagos (simulados en el MVP; reemplazables por Stripe luego)
create table public.payments (
  id            uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  amount_usd    numeric(10,2) not null,
  status        text not null default 'paid',   -- 'paid' | 'pending' | 'failed'
  provider      text not null default 'demo',   -- 'demo' | 'stripe'
  created_at    timestamptz default now()
);

-- Lectura pública de módulos (catálogo); escritura solo service_role
alter table public.modules  enable row level security;
alter table public.payments enable row level security;

create policy "modulos publicos" on public.modules
  for select using (true);
-- payments: sin políticas anónimas → solo backend con service_role
```

---

## Esquema vectorial separado (`migrations/0004_vectorial.sql`)

Una tabla dedicada a la memoria semántica del agente.

```sql
create table public.course_chunks (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses(id) on delete cascade,
  content    text not null,                 -- texto de un módulo / descripción
  embedding  vector(1536),
  created_at timestamptz default now()
);

create index on public.course_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 10);

alter table public.course_chunks enable row level security;
create policy "chunks lectura publica" on public.course_chunks
  for select using (true);

-- Búsqueda semántica que devuelve también de qué curso es el chunk
create or replace function public.match_chunks (
  query_embedding vector(1536),
  match_count int default 4
)
returns table (course_id uuid, content text, similarity float)
language sql stable as $$
  select cc.course_id, cc.content,
         1 - (cc.embedding <=> query_embedding) as similarity
  from public.course_chunks cc
  where cc.embedding is not null
  order by cc.embedding <=> query_embedding
  limit match_count;
$$;
```

> Con esto el agente puede responder fino: *"¿el curso AI Engineer cubre guardrails?"* →
> busca en `course_chunks`, encuentra el módulo 5, y responde con el `course_id` para enlazar.

---

## Seed de módulos + chunks (añade a `scripts/seed.ts`)

```ts
// Tras insertar cursos, inserta módulos y sus chunks vectorizados
const modulosPorCurso: Record<string, string[]> = {
  "claude-code-pro": ["Fundamentos: CLI, sesiones y contexto", "MCP y conectores", /* ... */],
  // ...resto de cursos
};

for (const [slug, modulos] of Object.entries(modulosPorCurso)) {
  const { data: course } = await supabase
    .from("courses").select("id").eq("slug", slug).single();

  for (let i = 0; i < modulos.length; i++) {
    const title = modulos[i];
    await supabase.from("modules").insert({
      course_id: course!.id, position: i + 1, title,
    });
    // Chunk vectorial del módulo (para RAG)
    const embedding = await embed(`Módulo de ${slug}: ${title}`);
    await supabase.from("course_chunks").insert({
      course_id: course!.id, content: title, embedding,
    });
  }
}
```

➡️ Cómo el cliente recorre todo esto en la web: **`09-FLUJO-WEB-Y-CLIENTE.md`**.
