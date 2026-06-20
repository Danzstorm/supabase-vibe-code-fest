-- Búsqueda vectorial por similitud coseno sobre el catálogo de cursos
create or replace function public.match_courses (
  query_embedding vector(1536),
  match_count     int default 3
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
  order by c.embedding <=> query_embedding
  limit match_count;
$$;
