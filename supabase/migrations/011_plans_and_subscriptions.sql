-- Draft migrasi SaaS: Paket Langganan, Subscription, & Invoice
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('free', 'pro', 'juragan')),
  name text not null,
  monthly_price_idr numeric(14,0) not null check (monthly_price_idr >= 0),
  max_kasir integer not null default 1 check (max_kasir >= 1),
  max_produk integer not null default 100 check (max_produk >= 1),
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  kios_id uuid not null unique references public.kios(id) on delete cascade,
  plan_id uuid not null references public.plans(id),
  status text not null check (status in ('trialing', 'active', 'past_due', 'canceled')),
  current_period_end timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  kios_id uuid not null references public.kios(id) on delete cascade,
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  amount_idr numeric(14,0) not null check (amount_idr >= 0),
  status text not null check (status in ('pending', 'paid', 'expired', 'failed')),
  payment_gateway_ref text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.invoices enable row level security;

create policy "plans_select_all" on public.plans
  for select to authenticated using (true);

create policy "subscriptions_select_member" on public.subscriptions
  for select to authenticated
  using (
    exists (
      select 1 from public.kios_members m
      where m.kios_id = subscriptions.kios_id and m.user_id = (select auth.uid())
    )
  );

create policy "invoices_select_member" on public.invoices
  for select to authenticated
  using (
    exists (
      select 1 from public.kios_members m
      where m.kios_id = invoices.kios_id and m.user_id = (select auth.uid())
    )
  );
