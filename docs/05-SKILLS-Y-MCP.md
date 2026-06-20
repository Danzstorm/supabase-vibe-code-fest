# 05 · Skills y MCP — qué necesitas en Claude Code

Mapeo de lo que conectas/usas en Claude Code para construir el proyecto en vivo.

---

## A) Servidores MCP

| MCP | Para qué | Prioridad | Cómo se agrega |
|---|---|---|---|
| **Supabase MCP** | Diseñar esquema, correr migraciones, consultar datos, generar tipos, leer logs de Edge Functions — todo en lenguaje natural. | ⭐ Imprescindible | `claude mcp add --transport http supabase "https://mcp.supabase.com/mcp?project_ref=REF&read_only=true"` |
| **Context7 MCP** | Traer documentación actualizada de LangChain, LangGraph, Next.js y Supabase mientras programas (evita código desactualizado). | Recomendado | `claude mcp add --transport http context7 https://mcp.context7.com/mcp` |
| **GitHub MCP** | Crear el repo, abrir PRs, revisar issues sin salir de la terminal. | Opcional | Vía conector oficial de GitHub |

> El **filesystem** y la ejecución de comandos ya son nativos de Claude Code — no son MCP.
> Para crear/editar archivos del proyecto no necesitas nada extra.

### Doble servidor Supabase (lectura vs escritura)

Para el webinar conviene tener dos:

```bash
# Lectura: seguro para consultar datos en vivo
claude mcp add --transport http supabase \
  "https://mcp.supabase.com/mcp?project_ref=REF&read_only=true"

# Escritura: solo mientras creas tablas y migraciones
claude mcp add --transport http supabase-write \
  "https://mcp.supabase.com/mcp?project_ref=REF"
```

Grupos de herramientas del Supabase MCP que vas a tocar: **database** (SQL, migraciones, tipos),
**debugging** (logs), **edge functions** (deploy). El grupo *storage* está desactivado por defecto.

---

## B) Skills / capacidades de Claude Code que aprovechas

"Skills" aquí = las funcionalidades de Claude Code que orquestan el trabajo. Las útiles para este proyecto:

| Capacidad | Uso en el proyecto |
|---|---|
| **Plan Mode** | Antes de tocar código, pídele un plan: "planifica el esquema y las migraciones". Lo revisas y recién ejecuta. Ideal para mostrar en vivo. |
| **Subagentes** | Un subagente "arquitecto de BD" que diseñe el esquema, otro que escriba el agente. Aíslan contexto. |
| **Slash commands** propios | Crea comandos repetibles: `/migracion <nombre>`, `/tipos`, `/seed`. Aceleran la demo. |
| **CLAUDE.md** | Archivo de contexto del repo: stack, convenciones, dimensión del vector, cómo correr seed. Claude lo lee siempre. |
| **Hooks** (opcional) | Ej: tras editar una migración, sugerir `supabase db push`. |

### `CLAUDE.md` sugerido (raíz del repo)

```markdown
# Proyecto: Asistente de cursos DataHackers

Stack: Next.js (App Router) · Supabase (Postgres + pgvector + Edge Functions) · LangGraph.js · Claude.

## Convenciones
- Migraciones SQL en supabase/migrations, nunca editar la BD a mano.
- Embeddings: text-embedding-3-small (1536 dims). Mantener esa dimensión en tabla, RPC y seed.
- El agente vive en /agent y se invoca desde app/api/chat/route.ts (runtime nodejs).
- Escrituras a la BD solo vía service_role (server o Edge Function). El anon key es de solo lectura.

## Comandos
- Migrar: supabase db push
- Tipos: supabase gen types typescript --linked > lib/database.types.ts
- Seed: pnpm tsx scripts/seed.ts
```

### Slash commands de ejemplo (`.claude/commands/`)

```markdown
<!-- .claude/commands/migracion.md -->
Crea una nueva migración de Supabase llamada "$ARGUMENTS":
1. Ejecuta `supabase migration new $ARGUMENTS`
2. Escribe el SQL pedido en el archivo creado
3. Recuérdame correr `supabase db push` cuando esté listo
```

---

## C) Flujo de trabajo en el webinar (cómo encaja todo)

```
1. Plan Mode      → "planifica el esquema para cursos/alumnos/inscripciones + pgvector"
2. supabase-write → Claude crea la migración vía MCP / CLI
3. CLI            → supabase db push  (aplicar)
4. Supabase MCP   → "lista las tablas" (confirmar en vivo)
5. CLI            → supabase gen types  (tipos en sync)
6. seed           → /seed  → cargar cursos + embeddings
7. Supabase MCP   → "¿cuántos cursos tienen embedding?" (verificar)
8. Subagente      → escribir agent/tools.ts + graph.ts
9. CLI            → supabase functions deploy enroll-student
10. Supabase MCP  → leer logs de la Edge Function al probarla
```

Cada paso produce algo visible. Esa es la columna vertebral de la demo.

---

## D) Checklist de cuentas/llaves antes de empezar

- [ ] Proyecto Supabase creado + `project_ref` a la mano
- [ ] Supabase CLI instalada y `supabase login` hecho
- [ ] Supabase MCP agregado en Claude Code (`claude mcp list` lo muestra)
- [ ] `ANTHROPIC_API_KEY` (chat) y `OPENAI_API_KEY`/`VOYAGE_API_KEY` (embeddings)
- [ ] Node 18+ y pnpm
- [ ] (Opcional) Cuenta Vercel para el deploy público

➡️ Si quieres, el guion con tiempos está en **`06-GUION-WEBINAR.md`**.
