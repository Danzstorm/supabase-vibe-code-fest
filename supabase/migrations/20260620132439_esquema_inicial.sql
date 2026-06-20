-- Activar pgvector
create extension if not exists vector;

-- 1) Catálogo de cursos (incluye todos los campos del seed)
create table public.courses (
  id             uuid primary key default gen_random_uuid(),
  slug           text unique not null,
  name           text not null,
  description    text not null,
  level          text,                        -- 'principiante' | 'intermedio' | 'avanzado'
  duration_hours int,
  price_usd      numeric(10,2) not null,
  value_prop     text,
  outcomes       text[],
  ideal_for      text,
  prerequisites  text,
  is_published   boolean default true,
  embedding      vector(1536),               -- text-embedding-3-small (OpenAI, 1536 dims)
  created_at     timestamptz default now()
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
  unique (student_id, course_id)
);

-- Índice vectorial en courses
create index on public.courses
  using ivfflat (embedding vector_cosine_ops) with (lists = 10);

-- ───────────── Row Level Security ─────────────
alter table public.courses     enable row level security;
alter table public.students    enable row level security;
alter table public.enrollments enable row level security;

-- Catálogo público de lectura
create policy "catalogo publico"
  on public.courses for select
  using (true);

-- students y enrollments: sin políticas anónimas.
-- Solo service_role (Edge Function / server) puede escribir — bypasea RLS.
