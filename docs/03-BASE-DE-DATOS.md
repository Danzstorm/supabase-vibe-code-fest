# 03 · Base de datos y vectores

Todo el SQL va en migraciones (`supabase migration new ...`). Aquí está el contenido.

---

## Migración 1 — Esquema inicial (`0001_esquema_inicial.sql`)

```sql
-- Activar pgvector (Supabase ya lo trae, solo hay que habilitarlo)
create extension if not exists vector;

-- 1) Catálogo de cursos
create table public.courses (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  description text not null,
  level       text,                       -- 'principiante' | 'intermedio' | 'avanzado'
  price_usd   numeric(10,2) not null,
  embedding   vector(1536),               -- 1536 = text-embedding-3-small (OpenAI)
  created_at  timestamptz default now()
);

-- 2) Alumnos
create table public.students (
  id         uuid primary key default gen_random_uuid(),
  email      text unique not null,
  full_name  text not null,
  created_at timestamptz default now()
);

-- 3) Inscripciones (alumno ↔ curso)
create table public.enrollments (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students(id) on delete cascade,
  course_id   uuid not null references public.courses(id) on delete restrict,
  price_paid  numeric(10,2) not null,
  enrolled_at timestamptz default now(),
  unique (student_id, course_id)          -- no inscribir dos veces el mismo curso
);

-- Índice vectorial (acelera la búsqueda por similitud)
create index on public.courses
  using ivfflat (embedding vector_cosine_ops) with (lists = 10);

-- ───────────── Row Level Security ─────────────
alter table public.courses     enable row level security;
alter table public.students    enable row level security;
alter table public.enrollments enable row level security;

-- El catálogo es público de lectura
create policy "catalogo publico"
  on public.courses for select
  using (true);

-- students y enrollments: sin políticas de acceso anónimo.
-- Solo el service_role (server-side / Edge Function) puede escribir,
-- porque el service_role BYPASEA RLS. Así nadie inscribe desde el navegador.
```

> 🔐 Punto enseñable: con RLS activado y **sin** políticas de escritura, el `anon key` no puede
> insertar alumnos. La inscripción solo ocurre vía Edge Function / server con `service_role`.

---

## Migración 2 — Función de búsqueda vectorial (`0002_match_courses.sql`)

```sql
-- Recibe un vector de consulta y devuelve los cursos más parecidos.
create or replace function public.match_courses (
  query_embedding vector(1536),
  match_count int default 3
)
returns table (
  id          uuid,
  slug        text,
  name        text,
  description text,
  price_usd   numeric,
  similarity  float
)
language sql stable
as $$
  select
    c.id, c.slug, c.name, c.description, c.price_usd,
    1 - (c.embedding <=> query_embedding) as similarity
  from public.courses c
  where c.embedding is not null
  order by c.embedding <=> query_embedding   -- <=> = distancia coseno
  limit match_count;
$$;
```

El agente llamará a esta función vía RPC: `supabase.rpc('match_courses', { query_embedding, match_count })`.

---

## Seed + embeddings (`scripts/seed.ts`)

Inserta los 5 cursos y calcula su embedding a partir de `name + description`.

```ts
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!     // bypasea RLS para escribir
);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const cursos = [
  { slug: "claude-code-pro",   name: "Curso Profesional de Claude Code",
    level: "intermedio", price_usd: 45,
    description: "Domina Claude Code: agentes, MCP, slash commands, subagentes y flujos de desarrollo asistidos por IA en la terminal." },
  { slug: "databricks-cero",   name: "Curso Databricks desde Cero",
    level: "principiante", price_usd: 35,
    description: "Introducción a Databricks: notebooks, Spark, Delta Lake y primeros pipelines de datos en la nube." },
  { slug: "ai-engineer",       name: "Curso AI Engineer",
    level: "avanzado", price_usd: 150,
    description: "Construye aplicaciones de IA en producción: LLMs, RAG, embeddings, agentes y despliegue." },
  { slug: "ai-data-engineer",  name: "Curso AI Data Engineer",
    level: "avanzado", price_usd: 150,
    description: "Ingeniería de datos potenciada con IA: pipelines, orquestación, calidad de datos y agentes aplicados al dato." },
  { slug: "n8n-desde-cero",    name: "Curso N8N desde Cero",
    level: "principiante", price_usd: 35,
    description: "Automatiza procesos sin código con n8n: workflows, integraciones, webhooks y automatización con IA." },
];

async function embed(text: string): Promise<number[]> {
  const res = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return res.data[0].embedding;
}

async function main() {
  for (const c of cursos) {
    const embedding = await embed(`${c.name}. ${c.description}`);
    const { error } = await supabase
      .from("courses")
      .upsert({ ...c, embedding }, { onConflict: "slug" });
    if (error) throw error;
    console.log("✔", c.name);
  }
  console.log("Seed completo.");
}

main();
```

Ejecuta:

```bash
pnpm tsx scripts/seed.ts
```

> Si usas **Voyage AI** (recomendado por Anthropic) en vez de OpenAI, cambia el modelo a
> `voyage-3` y ajusta `vector(1024)` en el esquema y en `match_courses`. Mantén la dimensión
> idéntica en los tres lugares (tabla, función y script) o las búsquedas fallan.

---

## helper de embeddings (`lib/embeddings.ts`)

Reutilizado por el agente para vectorizar la consulta del usuario en tiempo real.

```ts
import OpenAI from "openai";
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export async function embedQuery(text: string): Promise<number[]> {
  const res = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return res.data[0].embedding;
}
```

➡️ El agente que consume todo esto está en **`04-AGENTE-IA.md`**.
