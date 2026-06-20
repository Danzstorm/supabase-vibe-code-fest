# 02 · Estructura del proyecto

```
datahackers-cursos/
├── .mcp.json                     # (opcional) config MCP local del repo
├── .env.local                    # variables de entorno (NO subir a git)
├── next.config.ts
├── package.json
│
├── supabase/                     # ← todo lo de Supabase CLI vive aquí
│   ├── config.toml
│   ├── migrations/
│   │   ├── 0001_esquema_inicial.sql      # tablas + pgvector + RLS
│   │   └── 0002_match_courses.sql        # función RPC de búsqueda
│   └── functions/
│       └── enroll-student/
│           └── index.ts                   # Edge Function (Deno)
│
├── scripts/
│   └── seed.ts                   # inserta los 5 cursos + calcula embeddings
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # cliente para el navegador
│   │   └── server.ts             # cliente server-side (service role)
│   ├── database.types.ts         # generado por `supabase gen types`
│   └── embeddings.ts             # helper: texto → vector
│
├── agent/                        # ← el agente IA, aislado y testeable
│   ├── tools.ts                  # buscar_cursos, ver_catalogo, inscribir_alumno
│   ├── graph.ts                  # define el agente LangGraph (createReactAgent)
│   └── prompt.ts                 # system prompt del asistente
│
└── app/
    ├── layout.tsx
    ├── page.tsx                  # / landing + grid de cursos
    ├── chat/
    │   └── page.tsx              # /chat UI del asistente
    ├── admin/
    │   └── page.tsx              # /admin inscribir alumnos (protegido)
    └── api/
        └── chat/
            └── route.ts          # ← AQUÍ corre el agente (POST)
```

---

## Qué hace cada archivo clave

| Archivo | Rol |
|---|---|
| `supabase/migrations/*.sql` | Esquema versionado. Fuente de verdad de la BD. |
| `supabase/functions/enroll-student/index.ts` | "Backend": valida e inscribe al alumno. |
| `scripts/seed.ts` | Carga el catálogo y genera embeddings (una vez). |
| `lib/supabase/server.ts` | Cliente con `service_role` para uso server-side. |
| `lib/embeddings.ts` | Convierte texto a vector con el mismo modelo en todos lados. |
| `agent/graph.ts` | El grafo del agente: razona y elige herramientas. |
| `agent/tools.ts` | Las 3 herramientas que el agente puede llamar. |
| `app/api/chat/route.ts` | Endpoint que recibe el mensaje y ejecuta el agente. |

---

## Variables de entorno (`.env.local`)

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://TU_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...           # pública (cliente)
SUPABASE_SERVICE_ROLE_KEY=eyJ...               # SECRETA (solo server)

# LLM y embeddings (un solo proveedor: OpenAI)
OPENAI_API_KEY=sk-...                          # chat (gpt-4o-mini) + embeddings (text-embedding-3-small)
```

> Regla: cualquier cosa con `NEXT_PUBLIC_` se expone al navegador. El `service_role` y las
> API keys del LLM **nunca** llevan ese prefijo y solo se usan en código server-side.

---

## Separación de responsabilidades (por qué así)

- **`supabase/`** → infraestructura de datos. Reproducible con `supabase db push`.
- **`agent/`** → lógica de IA pura, sin depender de Next.js. La puedes testear sola.
- **`app/api/`** → la capa delgada que conecta HTTP con el agente.
- **`app/(páginas)`** → presentación.

Esta separación te deja mover el agente a otro runtime después (un worker, una Edge Function
de Deno con LangChain) sin tocar la UI.

➡️ Esquema SQL en **`03-BASE-DE-DATOS.md`**.
