# 00 · Plan del proyecto — Asistente de cursos DataHackers

> Webinar: **"Construir un backend con IA usando Claude Code + Supabase"**
> Stack: Next.js · Supabase (Postgres + pgvector + Edge Functions + Auth) · LangChain/LangGraph.js · Claude Code (CLI + MCP)

---

## 1. El caso práctico (qué construimos)

Una mini-plataforma para la academia con **dos flujos demostrables**:

1. **Asistente de cursos (RAG)** — un chat donde cualquiera pregunta cosas como
   *"¿qué curso me conviene si quiero aprender automatización?"* o *"¿cuál es el más barato para empezar con datos?"*
   El agente busca en el catálogo con **búsqueda vectorial** y responde con recomendación + precio.

2. **Inscripción de alumnos (backend)** — un panel simple donde, cuando alguien compra,
   registras al alumno y su curso. El registro pasa por una **Edge Function** de Supabase
   (`enroll-student`), tu "backend" sin servidor propio.

Es chico a propósito: cabe en un webinar y toca **las 4 tecnologías** sin inflarse.

### Catálogo (datos semilla)

| Curso | Precio (USD) |
|---|---|
| Curso Profesional de Claude Code | 45 |
| Curso Databricks desde Cero | 35 |
| Curso AI Engineer | 150 |
| Curso AI Data Engineer | 150 |
| Curso N8N desde Cero | 35 |

---

## 2. Arquitectura (dónde vive cada cosa)

```
                    ┌─────────────────────────────────────────────┐
                    │                 NEXT.JS (Vercel)             │
                    │                                              │
   Usuario  ─────▶  │  /            Landing + catálogo             │
                    │  /chat        Asistente (UI del agente)      │
                    │  /admin       Inscribir alumnos              │
                    │                                              │
                    │  /api/chat    ◀── AQUÍ corre el AGENTE       │
                    │               (LangGraph.js, server-side)    │
                    └───────┬──────────────────────────┬──────────┘
                            │                           │
              vector search │                           │ POST inscripción
              (RPC SQL)     │                           │
                            ▼                           ▼
        ┌───────────────────────────────┐   ┌──────────────────────────┐
        │   SUPABASE POSTGRES           │   │  EDGE FUNCTION            │
        │   + pgvector                  │   │  enroll-student (Deno)    │
        │                               │   │  - valida                 │
        │   courses (embedding vector)  │◀──│  - inserta student        │
        │   students                    │   │  - inserta enrollment     │
        │   enrollments                 │   │  - (opcional) email       │
        │   match_courses()  ← RPC      │   └──────────────────────────┘
        │   RLS activado                │
        └───────────────────────────────┘
```

**Regla mental:** el **agente** vive en Next.js (Node). La **Edge Function** es solo el endpoint
de escritura/negocio. El **vector store** es Postgres. Así nada se mezcla.

---

## 3. Por qué cada pieza (para explicarlo en vivo)

- **¿Por qué pgvector y no Pinecone?** Porque ya tienes Postgres en Supabase. Un solo lugar,
  una sola factura, y haces JOINs entre tus embeddings y tus datos relacionales (precio, stock).
- **¿Por qué Edge Functions si tengo Next.js?** Para mostrar el patrón "backend serverless"
  de Supabase: lógica que vive junto a la base de datos, reutilizable desde web, móvil o webhooks.
- **¿Por qué LangGraph y no solo una llamada al LLM?** Porque el agente decide *qué herramienta usar*
  (buscar en catálogo, listar todo, inscribir) — eso es un grafo de decisión, no un prompt suelto.
- **¿Por qué Claude Code con MCP?** Para diseñar el esquema, correr migraciones y consultar datos
  en lenguaje natural sin saltar al dashboard. Ese es el "wow" del webinar.

---

## 4. Alcance del MVP (lo que SÍ y lo que NO)

**Incluye (demo del webinar):**
- Tablas `courses`, `students`, `enrollments` con RLS.
- Embeddings de los 5 cursos + función `match_courses()`.
- Agente con 3 herramientas: `buscar_cursos`, `ver_catalogo`, `inscribir_alumno`.
- UI: catálogo + chat + panel de inscripción.
- Edge Function `enroll-student`.

**Queda fuera (lo nombras como "siguiente paso"):**
- Pasarela de pago real (Stripe) — solo simulas la compra.
- Autenticación completa de alumnos — Auth solo para el admin.
- Historial de conversación persistente del agente.

---

## 5. Resultado final que la gente puede ver

Un link público (Vercel) con:
1. Página con los 5 cursos.
2. Un chat que recomienda cursos de verdad (búsqueda vectorial real).
3. Un panel donde inscribes un alumno y aparece en la base de datos en vivo.

Todo construido **delante de la audiencia** usando Claude Code + Supabase MCP.

➡️ Sigue con **`01-GUIA-PASO-A-PASO.md`**.
