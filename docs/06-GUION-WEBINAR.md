# 06 · Guion del webinar (bonus)

Duración objetivo: ~60 min. Idea: construir en vivo, no leer slides.
Ten el proyecto **terminado en una rama aparte** por si algo falla en vivo (red de seguridad).

| Bloque | Tiempo | Qué muestras | Tecnología |
|---|---|---|---|
| **0. Gancho** | 0–5 min | El resultado final ya desplegado: chat que recomienda cursos + inscribir un alumno en vivo. "Esto lo vamos a construir ahora." | — |
| **1. El plan** | 5–12 min | Abres Claude Code en **Plan Mode** y le pides planificar el esquema. Explicas la arquitectura (doc 00). | Claude Code |
| **2. Supabase CLI** | 12–22 min | `supabase init`, `link`, creas la migración, `db push`, `gen types`. El ciclo código→BD. | Supabase CLI |
| **3. Supabase MCP** | 22–32 min | Conectas el MCP, pides "lista las tablas", "cuántos cursos hay". El momento "wow": hablar con tu BD. | Supabase MCP |
| **4. Vectores** | 32–42 min | Corres el seed, muestras `match_courses` devolviendo cursos por similitud. Explicas pgvector. | pgvector |
| **5. El agente** | 42–52 min | Subagente escribe `tools.ts` + `graph.ts`. Pruebas `/api/chat` con curl. | LangGraph.js |
| **6. Backend** | 52–58 min | Despliegas la Edge Function `enroll-student`, inscribes a alguien, lees los logs desde el MCP. | Edge Functions |
| **7. Cierre** | 58–60 min | Recapitulas las 4 piezas y dónde vivía cada una. Compartes el repo. | — |

---

## Frases puente (para conectar bloques)

- *"Ya tenemos la base de datos… pero una base de datos no recomienda nada. Démosle ojos: vectores."*
- *"El agente sabe buscar, pero no sabe vender. Conectémoslo al backend que inscribe."*
- *"Todo esto lo hicimos sin abrir el dashboard ni una sola vez — esa es la gracia del MCP."*

---

## Errores comunes a prevenir (para que no te frenen en vivo)

1. **Dimensión del vector inconsistente** entre tabla, RPC y seed → búsqueda falla. Verifica los 3.
2. **Olvidar `runtime = "nodejs"`** en el route handler → LangGraph no corre en edge runtime.
3. **MCP en `read_only`** cuando intentas migrar → usa el server `supabase-write`.
4. **RLS bloqueando el seed** → asegúrate de usar `service_role` en el script, no el anon key.
5. **`supabase gen types` desactualizado** → córrelo después de cada `db push`.

---

## Qué entregar a los asistentes

- El repo en GitHub con el `CLAUDE.md` y las migraciones.
- Esta carpeta de markdowns como guía para que lo repliquen.
- El link público de Vercel para que lo prueben.
