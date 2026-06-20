-- Memoria semántica del agente (RAG fino por módulo/descripción)
create table public.course_chunks (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses(id) on delete cascade,
  content    text not null,
  embedding  vector(1536),
  created_at timestamptz default now()
);

create index on public.course_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 10);

alter table public.course_chunks enable row level security;

create policy "chunks lectura publica" on public.course_chunks
  for select using (true);

-- Búsqueda semántica: devuelve chunk + curso al que pertenece
create or replace function public.match_chunks (
  query_embedding vector(1536),
  match_count     int default 4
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
