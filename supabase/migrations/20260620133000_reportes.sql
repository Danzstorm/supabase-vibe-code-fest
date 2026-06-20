-- Vista: ingresos agrupados por curso
create or replace view public.v_ingresos_por_curso as
select
  c.name,
  c.slug,
  c.price_usd,
  count(e.id)      as inscritos,
  coalesce(sum(p.amount_usd), 0) as ingresos_usd
from public.courses c
left join public.enrollments e on e.course_id = c.id
left join public.payments    p on p.enrollment_id = e.id
group by c.name, c.slug, c.price_usd
order by ingresos_usd desc nulls last;

-- Vista: alumnos recientes (últimas 20 inscripciones)
create or replace view public.v_alumnos_recientes as
select
  s.full_name,
  s.email,
  c.name      as curso,
  c.price_usd as precio_usd,
  e.enrolled_at
from public.enrollments e
join public.students s on s.id = e.student_id
join public.courses  c on c.id = e.course_id
order by e.enrolled_at desc
limit 20;
