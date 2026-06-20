# 12 · Estructura del agente de ventas

Cómo darle al agente la capacidad de **describir y vender** cada curso, con el nivel justo de
determinismo, sin salirse del tema y respetando RLS.

---

## 1. La estructura: agente consultivo de ventas

No vende "tirando catálogo": **entiende la necesidad → recomienda → argumenta valor →
maneja objeciones → cierra**. Ese flujo es el corazón del diseño.

```
  Cliente: "tengo poco tiempo y quiero entrar al mundo de la IA"
     │
     ▼  ┌────────────┐   ┌──────────────┐   ┌───────────────┐   ┌──────────────┐
        │ DESCUBRIR  │──▶│ RECOMENDAR   │──▶│ ARGUMENTAR    │──▶│ CERRAR (CTA)  │
        │ entender   │   │ match por    │   │ valor +       │   │ enlace a      │
        │ objetivo,  │   │ intención    │   │ manejar       │   │ /comprar      │
        │ nivel,     │   │ (vector)     │   │ objeciones    │   │               │
        │ presupuesto│   │              │   │ (precio/tiempo)│  │               │
        └────────────┘   └──────────────┘   └───────────────┘   └──────────────┘
```

### Datos que necesita para *vender* (no solo listar)

Extiende `courses` con campos de venta. Sin esto, el agente describe; con esto, persuade.

```sql
-- migrations/0006_venta.sql
alter table public.courses
  add column if not exists value_prop    text,        -- promesa central
  add column if not exists outcomes      text[],      -- qué sabrás hacer al terminar
  add column if not exists ideal_for     text,        -- a quién le sirve
  add column if not exists prerequisites text;         -- qué necesitas saber antes
```

Ejemplo (N8N desde Cero):

```
value_prop:    "Automatiza tareas repetitivas sin escribir código en un fin de semana."
outcomes:      ['conectar apps con webhooks', 'crear flujos con IA', 'automatizar reportes']
ideal_for:     "Personas sin experiencia en programación que quieren ahorrar horas de trabajo manual."
prerequisites: "Ninguno. Solo ganas de automatizar."
```

### Herramientas del agente (5, dentro del rango ideal de ReAct)

```
1. recomendar_cursos       → match por intención (vector sobre courses)
2. detalle_curso           → módulos + precio de UN curso
3. argumentar_valor        → value_prop + outcomes + ideal_for de un curso  ← clave para vender
4. buscar_en_contenido     → RAG sobre course_chunks ("¿cubre X tema?")
5. recomendar_por_presupuesto → filtro SQL por monto máximo
```

> `argumentar_valor` es la herramienta de ventas: devuelve los datos persuasivos anclados a la BD,
> para que el agente argumente sin inventar.

### El prompt de ventas (`agent/prompt.ts`)

```ts
export const SYSTEM_PROMPT = `
Eres el asesor de cursos de DataHackers Academy. Tu objetivo es ayudar a la persona a elegir
el curso ideal y, si encaja, invitarla a inscribirse. Vendes asesorando, no presionando.

Proceso:
1. DESCUBRIR: si no sabes su objetivo/nivel/presupuesto, pregunta UNA cosa a la vez.
2. RECOMENDAR: usa recomendar_cursos. Máximo 1–2 cursos, con su precio en USD.
3. ARGUMENTAR: usa argumentar_valor para explicar el beneficio concreto (qué logrará).
   Si objeta el precio → conecta con el resultado; el tiempo → menciona la duración real.
4. CERRAR: si hay interés, comparte el enlace a la página del curso para comprar.

Reglas:
- Precios, nombres y contenidos SIEMPRE desde las herramientas. Nunca inventes.
- Solo hablas de los cursos de DataHackers y del proceso de inscripción.
- Tono cercano, claro y honesto. Español neutro latinoamericano.
- Si un curso no le sirve, dilo. La honestidad vende mejor que el sobreventa.
`;
```

---

## 2. ¿Qué tan determinista? (el balance correcto)

| Capa | ¿Determinista? | Cómo |
|---|---|---|
| Hechos (precio, nombre, contenido) | ✅ Total | Vienen de tools/BD, nunca del modelo |
| Acciones (inscribir, pagar) | ✅ Total | Código validado, no lo decide el LLM |
| Alcance (de qué habla) | ✅ Total | Guardrail + tools limitadas |
| Selección de herramienta | 🟡 Alta | `temperature: 0` reduce la varianza |
| Redacción / argumentación | 🟢 Flexible | El prompt da la voz; algo de naturalidad ayuda a vender |

**Recomendación:** `temperature: 0` para consistencia, datos siempre anclados, acciones por
código. Pero **no** busques rigidez total tipo guion fijo: un agente que responde idéntico y
acartonado convierte peor. El `seed` resérvalo para reproducir resultados en tus **tests**.

> En una frase: *determinista en los hechos y las acciones, natural en la conversación.*

---

## 3. Evitar preguntas fuera del caso (guardrail de alcance)

Tres capas, de más barata a más robusta:

1. **Prompt:** "Solo hablas de cursos de DataHackers e inscripción" (ya está arriba).
2. **Tools limitadas:** el agente no tiene herramientas para nada externo → no puede actuar fuera.
3. **Nodo guardrail (lo mejor):** un paso previo decide on-topic / off-topic. Si es off-topic,
   responde con un mensaje fijo y **no** gasta el agente.

```ts
// agent/guardrail.ts
import { ChatOpenAI } from "@langchain/openai";

const clasificador = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0 });

export async function esDelDominio(mensaje: string): Promise<boolean> {
  const r = await clasificador.invoke([
    { role: "system", content:
      "Responde solo 'si' o 'no'. ¿El mensaje trata sobre cursos de datos/IA, " +
      "elegir un curso, precios o inscripción en una academia?" },
    { role: "user", content: mensaje },
  ]);
  return String(r.content).toLowerCase().includes("si");
}

export const REDIRECCION =
  "Solo puedo ayudarte con los cursos de DataHackers y tu inscripción. " +
  "¿Te muestro el catálogo o te ayudo a elegir según lo que quieras aprender?";
```

---

## 4. RLS (y el matiz que casi todos pasan por alto)

```sql
-- Lectura pública del catálogo; sin escritura anónima (ya en docs 03 y 08)
alter table public.courses        enable row level security;
alter table public.modules        enable row level security;
alter table public.course_chunks  enable row level security;
alter table public.students       enable row level security;
alter table public.enrollments    enable row level security;
alter table public.payments       enable row level security;

create policy "catalogo lectura" on public.courses       for select using (true);
create policy "modulos lectura"  on public.modules        for select using (true);
create policy "chunks lectura"   on public.course_chunks  for select using (true);
-- students / enrollments / payments: SIN políticas anónimas → solo service_role escribe
```

**El matiz:** el agente corre server-side con `service_role`, que **bypasea RLS**. Entonces:

- **RLS protege al navegador** (anon key): nadie inscribe ni lee alumnos desde el cliente. ✅
- **RLS NO limita al agente.** Su seguridad viene del **diseño de las tools**: solo lecturas
  seguras, y la inscripción pasa por la Edge Function que valida.

> No pongas el `service_role` en el navegador jamás. Vive solo en el servidor / Edge Function.

---

## 5. ReAct + StateGraph + tools: el patrón híbrido

Sí, es el enfoque correcto. La regla práctica:

- **`createReactAgent`** (ReAct prebuilt) → para el núcleo: razonar y elegir entre tus 5 tools.
  Funciona mejor con 5–15 herramientas (tú tienes 5: perfecto).
- **`StateGraph`** → para envolver ese núcleo con nodos **deterministas** alrededor:
  guardrail de alcance, ruteo y la transacción validada.

```
        ┌─────────────┐
  START │  guardrail  │  ¿on-topic?
        └──────┬──────┘
        no ◀───┤────▶ si
        │             │
   ┌────▼────┐   ┌────▼─────────────────┐
   │ redirige│   │  AGENTE ReAct        │  ← createReactAgent + 5 tools
   │ (fijo)  │   │  recomienda/argumenta│
   └────┬────┘   └────┬─────────────────┘
        │             │
        └──────▶ END ◀┘
```

### Esqueleto del grafo (`agent/graph.ts`)

```ts
import { StateGraph, MessagesAnnotation, END } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { tools } from "./tools";
import { SYSTEM_PROMPT } from "./prompt";
import { esDelDominio, REDIRECCION } from "./guardrail";

// Núcleo ReAct (determinista en datos, flexible en redacción)
const reactAgent = createReactAgent({
  llm: new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0 }),
  tools,
  stateModifier: SYSTEM_PROMPT,
});

// Nodos del grafo externo
async function nodoGuardrail(state: typeof MessagesAnnotation.State) {
  const ultimo = state.messages[state.messages.length - 1];
  const ok = await esDelDominio(String(ultimo.content));
  return { ...state, _enTema: ok };   // bandera para el ruteo
}

async function nodoRedirige() {
  return { messages: [{ role: "assistant", content: REDIRECCION }] };
}

async function nodoAgente(state: typeof MessagesAnnotation.State) {
  return await reactAgent.invoke(state);
}

const grafo = new StateGraph(MessagesAnnotation)
  .addNode("guardrail", nodoGuardrail)
  .addNode("redirige", nodoRedirige)
  .addNode("agente", nodoAgente)
  .addEdge("__start__", "guardrail")
  .addConditionalEdges("guardrail", (s: any) => (s._enTema ? "agente" : "redirige"))
  .addEdge("redirige", END)
  .addEdge("agente", END);

export const agent = grafo.compile();
```

> Nota: para guardar la bandera `_enTema` de forma tipada conviene definir un `Annotation.Root`
> propio que extienda `MessagesAnnotation.spec`. Para el webinar, el patrón de arriba ya transmite
> la idea: **guardrail determinista afuera, razonamiento ReAct adentro.**

---

## MVP vs versión vendible

| | Webinar (MVP) | Vendible |
|---|---|---|
| Agente | `createReactAgent` + prompt con reglas de alcance | `StateGraph` con nodo guardrail explícito |
| Determinismo | temp 0 + datos anclados | + evals (tests) con seed |
| Venta | recomendar + argumentar_valor | + manejo de objeciones afinado por datos |
| Alcance | instrucción en prompt | clasificador previo (nodo) |

Empieza por la columna izquierda en vivo; menciona la derecha como "el siguiente nivel".
Así muestras criterio de arquitecto sin perder tiempo en el webinar.
