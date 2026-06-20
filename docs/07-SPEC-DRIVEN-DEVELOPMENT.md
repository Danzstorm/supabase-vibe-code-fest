# 07 · Spec-Driven Development (estructura del proyecto)

La idea de SDD: **la especificación es la fuente de verdad**, no el código ni el chat.
Escribes el *qué* y el *por qué*, el agente genera plan → tareas → código, y todo queda
revisable. Para un producto que vas a **vender**, esto reduce el retrabajo y te da control.

Flujo en cuatro fases: **Specify → Plan → Tasks → Implement** (cada una es un markdown que
la siguiente fase lee).

---

## Dos herramientas que se complementan

| Herramienta | Qué aporta | Instalación |
|---|---|---|
| **GitHub Spec Kit** (`specify`) | Estructura SDD: comandos `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement` y carpeta `specs/`. | `uv tool install specify-cli --from git+https://github.com/github/spec-kit.git` |
| **Superpowers** (obra) | Disciplina de ingeniería: brainstorming, TDD, debugging sistemático, subagentes con code review. Refuerza el SDD. | `/plugin marketplace add obra/superpowers-marketplace` → `/plugin install superpowers@superpowers-marketplace` |

> Spec Kit te da la **estructura**; Superpowers te da el **rigor** para no saltarte pasos.
> No son rivales: Spec Kit organiza el *qué*, Superpowers vigila el *cómo*.

### Inicializar Spec Kit en el repo

```bash
# uv primero (gestor que usa specify)
# macOS/Linux:
curl -LsSf https://astral.sh/uv/install.sh | sh

uv tool install specify-cli --from git+https://github.com/github/spec-kit.git
specify init . --integration claude     # añade los comandos /speckit.* a Claude Code
specify check
```

---

## Estructura de carpetas con SDD

```
datahackers-cursos/
├── .specify/                      # plantillas y scripts de Spec Kit
├── memory/
│   └── constitution.md            # principios NO negociables del proyecto
├── specs/
│   ├── 001-catalogo-cursos/
│   │   ├── spec.md                # QUÉ: catálogo navegable con módulos y precio
│   │   ├── plan.md                # CÓMO: tablas, páginas, endpoints
│   │   └── tasks.md               # PASOS: tareas de 2–5 min con rutas exactas
│   ├── 002-asistente-recomendador/
│   │   ├── spec.md                # QUÉ: agente que recomienda por intención
│   │   ├── plan.md
│   │   └── tasks.md
│   └── 003-inscripcion-y-pago/
│       ├── spec.md                # QUÉ: comprar → inscribir → guardar en Supabase
│       ├── plan.md
│       └── tasks.md
│
├── CLAUDE.md                      # contexto permanente (stack, convenciones)
├── supabase/ ...                  # (igual que doc 02)
├── agent/ ...
└── app/ ...
```

**Una feature = una carpeta en `specs/`.** Spec Kit detecta la feature activa por tu rama de Git
(ej. rama `002-asistente-recomendador`). Cambias de rama → cambias de spec.

---

## La "constitución" del proyecto (`memory/constitution.md`)

Reglas que el agente debe respetar SIEMPRE, en toda feature. Para un producto vendible:

```markdown
# Constitución — Plataforma de cursos DataHackers

1. Los precios y nombres de cursos vienen SIEMPRE de la base de datos, nunca del modelo.
2. Toda escritura a la BD pasa por validación y por service_role (server / Edge Function).
3. RLS activado en todas las tablas. El anon key es de solo lectura.
4. El agente de ventas es determinista: temperatura 0, respuestas ancladas en datos reales.
5. Embeddings: text-embedding-3-small (1536). Misma dimensión en tabla, RPC y seed.
6. Cada feature nace de un spec.md antes de escribir código.
7. Toda función nueva tiene al menos un test antes de implementarse (TDD).
```

---

## Ciclo de trabajo (lo que harás en cada feature)

```
1. /speckit.specify   → describes el QUÉ y POR QUÉ → genera spec.md
2. (revisas spec.md, lo corriges)
3. /speckit.plan      → das dirección técnica → genera plan.md (respeta CLAUDE.md)
4. /speckit.tasks     → desglosa en tareas pequeñas → tasks.md
5. /speckit.implement → el agente ejecuta tarea por tarea
6. (Superpowers mete TDD + code review en cada tarea)
```

> En el webinar esto es oro: muestras el `spec.md` de "asistente recomendador", lo apruebas
> en vivo, y el agente lo convierte en código. La audiencia ve el método, no solo el resultado.

---

## Ejemplo de spec (`specs/002-asistente-recomendador/spec.md`)

```markdown
# Spec: Asistente recomendador de cursos

## Por qué
Un visitante no sabe qué curso elegir. Queremos que describa su objetivo en lenguaje
natural y reciba 1–3 cursos relevantes con precio, para aumentar conversión.

## Qué (criterios de aceptación)
- [ ] El usuario escribe una intención (ej. "automatizar sin programar").
- [ ] El sistema devuelve cursos por similitud semántica, no por palabra clave.
- [ ] Cada recomendación muestra nombre, precio en USD y un enlace al detalle.
- [ ] Nunca se inventan cursos ni precios fuera del catálogo.
- [ ] Si no hay match razonable, lo dice y ofrece ver el catálogo completo.

## Fuera de alcance
- Procesar el pago (eso es la feature 003).
- Historial de conversación persistente.

## Datos
- Lee de: courses (catálogo) y course_chunks (contenido de módulos).
- No escribe en ninguna tabla.
```

➡️ Las definiciones de cursos/módulos están en **`08-CATALOGO-Y-MODULOS.md`**.
