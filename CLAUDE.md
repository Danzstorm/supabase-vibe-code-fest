# Proyecto: Plataforma de cursos DataHackers (webinar)

Plataforma web donde un asistente de IA recomienda cursos y los clientes se inscriben.
Construida para demostrar Claude Code + Supabase (backend) + agente de IA, en vivo.

## Cómo usar la documentación
La especificación completa vive en `docs/` (archivos 00 a 12). **Antes de construir una parte,
lee el doc relevante.** Mapa rápido:

- `docs/00-PLAN.md` — qué construimos y arquitectura general.
- `docs/01-GUIA-PASO-A-PASO.md` — setup (Supabase CLI, MCP) y orden de construcción.
- `docs/02-ESTRUCTURA-PROYECTO.md` — árbol de carpetas y variables de entorno.
- `docs/03-BASE-DE-DATOS.md` — esquema base, pgvector, RLS, match_courses.
- `docs/04-AGENTE-IA.md` — agente, tools, route handler, Edge Function.
- `docs/08-CATALOGO-Y-MODULOS.md` — datos de cursos, modules, course_chunks.
- `docs/09-FLUJO-WEB-Y-CLIENTE.md` — páginas, flujo de compra, dashboard.
- `docs/11-COMPLEJIDAD.md` — **orden recomendado de construcción** (seguir este).
- `docs/12-ESTRUCTURA-AGENTE-VENTAS.md` — agente de ventas, guardrail, grafo.

> Si un detalle de implementación no está en los docs, pregunta antes de inventar.

## Stack
- Next.js (App Router, TypeScript) + Tailwind — frontend y `app/api/chat` (agente).
- Supabase: Postgres + pgvector + Edge Functions + Auth.
- LangGraph.js (`createReactAgent`) + guardrail de alcance.
- OpenAI: chat `gpt-4o-mini` + embeddings `text-embedding-3-small` (1536 dims). **Un solo proveedor.**

## Convenciones (no negociables)
1. Precios, nombres y contenidos SIEMPRE desde la base de datos. Nunca hardcodear ni inventar.
2. Migraciones en `supabase/migrations`. No modificar la BD a mano.
3. Embeddings = 1536 dims. Misma dimensión en tabla, RPC y seed.
4. RLS activado en todas las tablas. Lectura pública solo en catálogo (courses, modules, course_chunks).
   Escrituras de negocio (students, enrollments, payments) solo vía service_role (server / Edge Function).
5. El `service_role` y `OPENAI_API_KEY` jamás van al navegador (sin prefijo NEXT_PUBLIC_).
6. El agente es determinista en hechos y acciones: temperature 0, datos anclados, transacción validada.
7. La inscripción/pago NO la decide el LLM: pasa por la Edge Function `enroll-student`.

## Comandos
- Migrar:   `supabase db push`
- Tipos:    `supabase gen types typescript --linked > lib/database.types.ts`
- Seed:     `pnpm tsx scripts/seed.ts`
- Edge Fn:  `supabase functions deploy enroll-student`
- Dev:      `pnpm dev`

## Orden de construcción
Seguir `docs/11-COMPLEJIDAD.md`: CLI+MCP → esquema+seed → pgvector → agente → Edge Function →
web → (opcional admin) → deploy. Commitear después de cada parte que funcione.
