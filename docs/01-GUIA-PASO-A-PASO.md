# 01 · Guía paso a paso

Orden recomendado para construir (y para el guion del webinar). Cada bloque es independiente,
así puedes parar y mostrar resultados.

---

## Prerrequisitos

- **Node.js 18+** y **pnpm** (o npm).
- **Cuenta de Supabase** (plan free sirve) con un proyecto creado.
- **Claude Code** instalado y funcionando en tu terminal.
- Una **API key de OpenAI** (`OPENAI_API_KEY`) — un solo proveedor para todo:
  - Chat → `gpt-4o-mini` (rápido/económico) o `gpt-4.1` (más fiable).
  - Embeddings → `text-embedding-3-small` (1536 dims).
  - Mantén la misma dimensión (1536) en tabla, RPC y seed.

---

## Paso 0 · Crear el proyecto Next.js

```bash
pnpm create next-app@latest datahackers-cursos --typescript --app --tailwind --eslint
cd datahackers-cursos
pnpm add @supabase/supabase-js @supabase/ssr
pnpm add langchain @langchain/core @langchain/langgraph @langchain/community @langchain/openai
pnpm add -D tsx
```

---

## Paso 1 · Supabase CLI (esto SÍ lo enseñas explícito)

La CLI te da migraciones versionadas, tipos y despliegue de Edge Functions. Es lo que
hace el proyecto reproducible.

### Instalar y enlazar

```bash
# Instalar (macOS / Linux con Homebrew)
brew install supabase/tap/supabase
# o con npm
npm install -g supabase

supabase --version
supabase login                       # abre el navegador, autentica

# Inicializar Supabase dentro del repo (crea carpeta supabase/)
supabase init

# Enlazar a tu proyecto remoto (copia el ref del dashboard: Settings > General)
supabase link --project-ref TU_PROJECT_REF
```

### Comandos que vas a usar en vivo

```bash
# Crear una migración vacía y editarla
supabase migration new crear_tablas_cursos

# Aplicar migraciones al proyecto remoto
supabase db push

# Traer cambios hechos en el dashboard hacia tu repo
supabase db pull

# Generar tipos TypeScript desde el esquema (clave para Next.js)
supabase gen types typescript --linked > lib/database.types.ts

# Desarrollo local con Docker (opcional, potente para demos offline)
supabase start          # levanta Postgres + Studio local
supabase status         # muestra URLs y llaves locales
supabase stop
```

> 💡 Tip de webinar: muestra `supabase migration new` + editar el `.sql` + `supabase db push`.
> Es el ciclo completo "código → base de datos" en 30 segundos.

---

## Paso 2 · Supabase MCP en Claude Code (el "wow")

Hay **dos formas**. Enseña la **remota (OAuth)** porque ya no necesitas token manual.

### Opción A — Servidor remoto (recomendada, OAuth)

```bash
# Scope a UN proyecto + solo lectura (lo más seguro para demos)
claude mcp add --transport http supabase \
  "https://mcp.supabase.com/mcp?project_ref=TU_PROJECT_REF&read_only=true"
```

Al primer uso, Claude Code te abre el navegador para iniciar sesión en Supabase (OAuth).
Si no se dispara solo, pídeselo: *"Authenticate with Supabase MCP"*.

> Para construir el esquema necesitas escritura: crea un **segundo** server sin `read_only`
> (p. ej. `supabase-write`) y úsalo solo mientras migras; o quita `&read_only=true`.

### Opción B — Local con npx (token manual)

Útil si quieres mostrar el `.mcp.json` del proyecto:

```jsonc
// .mcp.json  (en la raíz del repo)
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": [
        "-y", "@supabase/mcp-server-supabase@latest",
        "--read-only",
        "--project-ref=TU_PROJECT_REF"
      ],
      "env": { "SUPABASE_ACCESS_TOKEN": "sbp_..." }
    }
  }
}
```

### Verificar y usar

```bash
claude mcp list          # confirma que "supabase" está conectado
```

Dentro de Claude Code ya puedes pedir en lenguaje natural:
- *"Lista las tablas de la base de datos."*
- *"Genera los tipos TypeScript del esquema."*
- *"Crea una migración para una tabla courses con un campo embedding vector(1536)."*
- *"Corre esta consulta: select name, price from courses."*

> ⚠️ Seguridad para el público: el MCP corre con **tus** permisos de developer. Úsalo en datos
> de desarrollo, nunca lo entregues a usuarios finales, y deja `read_only` por defecto.

---

## Paso 3 · Base de datos + vectores

Sigue **`03-BASE-DE-DATOS.md`**: activar `vector`, crear tablas, RLS, función `match_courses()`.
Puedes pedirle a Claude Code (con el MCP de escritura) que cree la migración por ti.

```bash
supabase migration new esquema_inicial   # pega el SQL del doc 03
supabase db push
supabase gen types typescript --linked > lib/database.types.ts
```

---

## Paso 4 · Cargar e indexar el catálogo (embeddings)

Corre el script semilla que inserta los 5 cursos y calcula sus embeddings
(ver `03-BASE-DE-DATOS.md` → sección "Seed + embeddings").

```bash
pnpm tsx scripts/seed.ts
```

Verifica con el MCP: *"¿Cuántos cursos tienen embedding no nulo?"*

---

## Paso 5 · El agente (LangGraph.js)

Sigue **`04-AGENTE-IA.md`**: define las 3 herramientas y el route handler `/api/chat`.
Pruébalo desde la terminal antes de la UI:

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"quiero aprender automatización sin gastar mucho"}'
```

Debe recomendarte **N8N desde Cero (35 USD)** usando búsqueda vectorial.

---

## Paso 6 · Edge Function de inscripción

```bash
supabase functions new enroll-student     # crea supabase/functions/enroll-student/
# pega el código de 04-AGENTE-IA.md (sección Edge Function)
supabase functions deploy enroll-student
supabase secrets set RESEND_API_KEY=...    # solo si agregas email
```

Pruébala:

```bash
curl -X POST https://TU_PROJECT_REF.supabase.co/functions/v1/enroll-student \
  -H "Authorization: Bearer TU_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@correo.com","nombre":"Ana","course_slug":"n8n-desde-cero"}'
```

---

## Paso 7 · UI y despliegue

- Páginas `/`, `/chat`, `/admin` (ver `02-ESTRUCTURA-PROYECTO.md`).
- Variables de entorno en `.env.local` (lista en doc 02).
- Deploy a Vercel: conecta el repo, pega las env vars, listo.

```bash
vercel       # o conecta el repo desde el dashboard de Vercel
```

➡️ Detalle del esquema en **`03-BASE-DE-DATOS.md`**, del agente en **`04-AGENTE-IA.md`**.
