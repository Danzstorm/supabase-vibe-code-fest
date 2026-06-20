-- Módulos de cada curso
create table public.modules (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses(id) on delete cascade,
  position   int  not null,
  title      text not null,
  summary    text,
  unique (course_id, position)
);

-- Pagos (simulados en MVP; reemplazable por Stripe)
create table public.payments (
  id            uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  amount_usd    numeric(10,2) not null,
  status        text not null default 'paid',   -- 'paid' | 'pending' | 'failed'
  provider      text not null default 'demo',   -- 'demo' | 'stripe'
  created_at    timestamptz default now()
);

alter table public.modules  enable row level security;
alter table public.payments enable row level security;

-- Módulos públicos de lectura (catálogo)
create policy "modulos publicos" on public.modules
  for select using (true);

-- payments: sin políticas anónimas → solo backend con service_role
