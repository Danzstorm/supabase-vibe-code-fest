# 11 · ¿Qué tan complejo es esto ahora?

Respuesta honesta: pasó de **"demo de webinar"** a **"producto pequeño pero real"**.
No es difícil técnicamente; el riesgo es el **alcance**. Si intentas todo a la vez en vivo,
te quedas sin tiempo. La solución es separar en dos pistas.

---

## Medidor de complejidad

| Pieza | Complejidad | Nota |
|---|---|---|
| Supabase CLI + MCP | 🟢 Baja | Setup guiado, muy demostrable |
| Esquema relacional (courses/modules/students/enrollments/payments) | 🟢 Baja | SQL directo |
| pgvector + RAG (course_chunks) | 🟡 Media | Cuidado con la dimensión del vector |
| Agente OpenAI con varias tools | 🟡 Media | Determinismo es config, no magia |
| Edge Function de inscripción | 🟢 Baja | ~40 líneas |
| Web (catálogo + detalle + compra + chat) | 🟡 Media | Varias páginas, pero estándar |
| Dashboard admin + Auth | 🟡 Media | Opcional para el webinar |
| SDD (Spec Kit) + Superpowers + skills | 🟢 Baja | Es metodología, ayuda más de lo que cuesta |
| Pago real (Stripe) | 🔴 Alta | **Fuera del webinar.** Déjalo para después |

**Veredicto:** todo es alcanzable. Lo único "alto" (Stripe) lo dejas fuera y lo simulas.

---

## Las dos pistas

### Pista 1 — MVP del webinar (lo que construyes en vivo)
Objetivo: demostrar las 4 tecnologías + el método SDD en ~60 min.

- Catálogo (`courses` + `modules`) con datos semilla.
- Asistente que recomienda (RAG con `course_chunks`).
- Compra **simulada** → Edge Function escribe `students` + `enrollments` + `payments`.
- "Visualización" = Table Editor de Supabase abierto en otra pantalla.
- Construido con Spec Kit + Supabase agent-skills (muestras 1 spec en vivo).

> Esto cabe en un webinar y ya se ve, se prueba y la gente lo entiende.

### Pista 2 — Producto vendible (después del webinar)
Objetivo: convertirlo en algo que cobre de verdad.

- Stripe real (checkout + webhook que confirma el pago).
- Supabase Auth completo para alumnos (login, acceso a su curso).
- Entrega de contenido (videos/lecciones por módulo).
- Dashboard `/admin` propio con KPIs y gráficos.
- Suite de evals del agente (TDD) como garantía de calidad.

---

## Qué cortar si el tiempo aprieta (en vivo)

1. **Auth y dashboard propio** → usa el Table Editor de Supabase. (Ahorras ~15 min.)
2. **comparar_cursos / por_presupuesto** → deja solo 3 tools. (Ahorras ~10 min.)
3. **course_chunks** → si vas muy justo, recomienda solo con el embedding de `courses`.
   Pierdes el "¿cubre tal tema?" pero mantienes la recomendación.

---

## Orden recomendado de construcción (para no enredarte)

```
1. Supabase CLI + MCP funcionando          (doc 01)
2. Esquema relacional + seed cursos        (doc 03, 08)
3. pgvector + course_chunks + match        (doc 08)
4. Agente con 3 tools, probado por curl    (doc 04, 10)
5. Edge Function enroll-student            (doc 04, 09)
6. Web: catálogo → detalle → compra → chat (doc 09)
7. (Opcional) admin + auth                 (doc 09)
8. Deploy a Vercel
```

Cada paso deja algo funcionando. Si te quedas sin tiempo en cualquier punto, lo anterior
ya es demostrable.

---

## Una recomendación de fondo

Para el **webinar**, tu producto estrella no es la plataforma: es **el método**
(Claude Code + MCP + SDD construyendo backend real con Supabase). La plataforma es la excusa.
Mantén el MVP simple y deja que brille el *cómo se construye*, que es lo que la gente
quiere aprender de ti.
