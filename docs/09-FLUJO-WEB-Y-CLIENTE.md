# 09 · Flujo web y cómo interactúa el cliente

Aquí se aclara la duda principal: **¿cómo interactúa el cliente y dónde se ve que se guarda en Supabase?**

---

## El recorrido del cliente (customer journey)

```
   ┌──────────┐   ┌──────────────┐   ┌───────────────┐   ┌──────────────┐   ┌─────────────┐
   │  Landing │──▶│ Detalle del  │──▶│   Comprar     │──▶│  Confirmación│──▶│  (Admin ve) │
   │  /       │   │ curso        │   │ (form + pago) │   │              │   │  /admin     │
   │  catálogo│   │ /cursos/slug │   │ /comprar      │   │              │   │  dashboard  │
   └──────────┘   └──────────────┘   └───────────────┘   └──────────────┘   └─────────────┘
        │                │                   │                                      ▲
        │  (en paralelo) │                   │ escribe en Supabase                  │
        ▼                ▼                   ▼                                      │
   ┌─────────────────────────┐     students ─ enrollments ─ payments ──────────────┘
   │  /chat  Asistente IA    │     (los datos aparecen en vivo en el dashboard)
   │  recomienda → enlaza al │
   │  detalle del curso      │
   └─────────────────────────┘
```

Dos puertas de entrada a la compra:
1. **Navegando** el catálogo (cliente que ya sabe qué quiere).
2. **Preguntándole al asistente** (cliente indeciso → el agente lo guía al curso correcto).

Ambas terminan en el mismo punto: la página de compra que escribe en Supabase.

---

## Las páginas (qué hace cada una y qué tabla toca)

| Página | Ruta | Lee de | Escribe en |
|---|---|---|---|
| Landing + catálogo | `/` | `courses` | — |
| Detalle del curso | `/cursos/[slug]` | `courses`, `modules` | — |
| Comprar | `/cursos/[slug]/comprar` | `courses` | `students`, `enrollments`, `payments` (vía Edge Function) |
| Asistente | `/chat` | `courses`, `course_chunks` (RAG) | — |
| Confirmación | `/cursos/[slug]/gracias` | `enrollments` | — |
| Admin / dashboard | `/admin` | vistas de reporte | — (solo lectura) |

> Solo **una** página escribe datos de negocio: la de compra. Y lo hace a través de la
> Edge Function `enroll-student` (doc 04), nunca directo desde el navegador. Eso es lo que
> demuestras en vivo: "miren, le doy comprar… y aparece en Supabase".

---

## El flujo de compra paso a paso (lo que se ve guardarse)

```
1. Cliente en /cursos/n8n-desde-cero/comprar
2. Llena: nombre + email  →  clic "Comprar (demo)"
3. Frontend llama POST /functions/v1/enroll-student
        body: { email, nombre, course_slug }
4. La Edge Function (service_role):
        a) upsert en students      → crea/encuentra al alumno
        b) insert en enrollments    → vincula alumno ↔ curso, precio
        c) insert en payments       → registra el "pago" (status: paid)
5. Devuelve { ok: true }
6. Redirige a /cursos/n8n-desde-cero/gracias
7. En /admin (otra pestaña) refrescas y ves la nueva fila aparecer
```

> Truco de webinar: ten `/admin` abierto en otra pantalla. Compras en una, y en la otra
> aparece el alumno + el ingreso. Impacto visual inmediato de "se guardó en Supabase".

### Ampliar la Edge Function para registrar el pago

Añade al final del `enroll-student/index.ts` (doc 04), tras crear el enrollment:

```ts
// 4) Registrar el pago (demo)
const { data: enr } = await supabase
  .from("enrollments")
  .select("id")
  .eq("student_id", student.id)
  .eq("course_id", course.id)
  .single();

await supabase.from("payments").insert({
  enrollment_id: enr!.id,
  amount_usd: course.price_usd,
  status: "paid",
  provider: "demo",
});
```

---

## Visualización: el dashboard de admin

Dos formas de "verlo visualmente":

**A) Rápida (sin código):** el **Table Editor** del dashboard de Supabase. Abres la tabla
`enrollments` y muestras las filas llegando. Cero esfuerzo, perfecto para el webinar.

**B) Propia (en la web):** una página `/admin` que lee de vistas SQL. Crea estas vistas:

```sql
-- migrations/0005_reportes.sql
create or replace view public.v_ingresos_por_curso as
select c.name, count(e.id) as inscritos, sum(p.amount_usd) as ingresos_usd
from public.courses c
left join public.enrollments e on e.course_id = c.id
left join public.payments p    on p.enrollment_id = e.id
group by c.name
order by ingresos_usd desc nulls last;

create or replace view public.v_alumnos_recientes as
select s.full_name, s.email, c.name as curso, e.enrolled_at
from public.enrollments e
join public.students s on s.id = e.student_id
join public.courses  c on c.id = e.course_id
order by e.enrolled_at desc
limit 20;
```

La página `/admin` (server component, protegida con Supabase Auth) consulta esas vistas y
muestra: total de alumnos, ingresos totales, una tabla de inscripciones recientes y un
gráfico de ingresos por curso (con Recharts o las barras simples de la UI).

```tsx
// app/admin/page.tsx (esquema)
const supabase = createServerClient(/* service-side */);
const { data: ingresos } = await supabase.from("v_ingresos_por_curso").select("*");
const { data: alumnos } = await supabase.from("v_alumnos_recientes").select("*");
// render: tarjetas de KPIs + tabla + gráfico de barras
```

---

## Resumen de la interacción (para explicarlo en una frase)

> "El cliente navega o le pregunta al asistente; cuando compra, una Edge Function guarda al
> alumno, su inscripción y su pago en Supabase; y todo eso se ve en vivo en el dashboard."

➡️ El agente determinista y las skills, en **`10-AGENTE-Y-SKILLS.md`**.
