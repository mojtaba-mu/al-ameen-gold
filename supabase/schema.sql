-- ============================================================================
-- منصة الأمين لإدارة محلات الذهب - مخطط قاعدة البيانات السحابية (Supabase / PostgreSQL)
-- ============================================================================
-- قم بنسخ هذا الملف وتشغيله داخل SQL Editor في مشروعك المجاني على Supabase.

create extension if not exists pgcrypto;

-- 1. جدول المحلات (المشتركين في المنصة)
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_name text not null,
  phone text default '',
  address text default '',
  currency text not null default 'IQD',
  status text not null default 'active' check (status in ('active', 'suspended')),
  cash_balance numeric(18, 2) not null default 0,
  gold_balance numeric(14, 3) not null default 0,
  subscription_plan_id uuid,
  subscription_plan_name text default 'باقة تجريبية',
  subscription_start_date timestamptz default now(),
  subscription_end_date timestamptz default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

-- 1b. باقات الاشتراك (يتحكم بها السوبر أدمن)
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  duration_days integer not null default 30,
  price numeric(18, 2) not null default 0,
  description text default '',
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. جدول المستخدمين والصلاحيات (مرتبط بـ Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  shop_id uuid references public.shops(id) on delete cascade,
  full_name text not null,
  username text unique not null,
  email text not null,
  phone text default '',
  role text not null check (role in ('super_admin', 'shop_admin', 'employee')),
  permissions jsonb not null default '{
    "sales": true,
    "scrap": true,
    "merchandise": true,
    "expenses": true,
    "vaults": true,
    "debts": true,
    "reports": true,
    "delete_invoices": false,
    "manage_users": false
  }'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. أنواع المصاريف (قابلة للإضافة من قبل المستخدم)
create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique(shop_id, name)
);

-- 4. فواتير البيع
create table if not exists public.sales_invoices (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text default '',
  invoice_date timestamptz not null default now(),
  customer_name text not null,
  customer_phone text default '',
  customer_address text default '',
  notes text default '',
  weight numeric(14, 3) not null,
  gram_price numeric(18, 2) not null,
  labor_price numeric(18, 2) not null,
  total_amount numeric(18, 2) not null,
  payment_method text not null default 'cash' check (payment_method in ('cash', 'credit')),
  created_at timestamptz not null default now()
);

-- 5. فواتير الكسر (بيع أو شراء)
create table if not exists public.scrap_invoices (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text default '',
  operation_type text not null check (operation_type in ('sell', 'buy')),
  party_name text not null,
  invoice_date timestamptz not null default now(),
  notes text default '',
  weight numeric(14, 3) not null,
  gram_price numeric(18, 2) not null,
  total_amount numeric(18, 2) not null,
  payment_method text not null default 'cash' check (payment_method in ('cash', 'credit')),
  created_at timestamptz not null default now()
);

-- 6. فواتير البضاعة (الأجور فقط)
create table if not exists public.merchandise_invoices (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text default '',
  supplier_name text not null,
  invoice_date timestamptz not null default now(),
  notes text default '',
  weight numeric(14, 3) not null,
  labor_price numeric(18, 2) not null,
  total_amount numeric(18, 2) not null,
  payment_method text not null default 'cash' check (payment_method in ('cash', 'credit')),
  created_at timestamptz not null default now()
);

-- 7. المصاريف
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text default '',
  category_id uuid references public.expense_categories(id) on delete set null,
  category_name text not null,
  amount numeric(18, 2) not null,
  notes text default '',
  expense_date timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 8. سجل حركات الصناديق (صندوق الكاش + صندوق الوزن)
create table if not exists public.vault_transactions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  vault_type text not null check (vault_type in ('cash', 'gold')),
  direction text not null check (direction in ('in', 'out')),
  amount numeric(18, 3) not null,
  balance_after numeric(18, 3) not null,
  source_type text not null check (
    source_type in ('sale', 'scrap_sell', 'scrap_buy', 'merchandise', 'expense', 'debt_creditor', 'debt_debtor', 'debt_payment_out', 'debt_payment_in', 'manual_adjust', 'reversal')
  ),
  source_id uuid,
  party_name text not null,
  notes text default '',
  tx_date timestamptz not null default now(),
  created_by_name text default '',
  created_at timestamptz not null default now()
);

-- 9. الدائنون والمديونون (الأشخاص)
create table if not exists public.debt_parties (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  party_type text not null check (party_type in ('creditor', 'debtor')),
  name text not null,
  phone text default '',
  notes text default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text default '',
  created_at timestamptz not null default now()
);

-- 10. سجل الديون (ذهب أو كاش لكل دائن أو مديون)
create table if not exists public.debt_records (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  party_id uuid not null references public.debt_parties(id) on delete cascade,
  debt_type text not null check (debt_type in ('gold', 'cash')),
  amount numeric(18, 3) not null,
  notes text default '',
  debt_date timestamptz not null default now(),
  affects_vault boolean not null default true,
  source_invoice_id uuid,
  is_settled boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text default '',
  created_at timestamptz not null default now()
);

-- 11. سجل التسديد والاستلام للديون
create table if not exists public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  party_id uuid not null references public.debt_parties(id) on delete cascade,
  payment_type text not null check (payment_type in ('gold', 'cash')),
  amount numeric(18, 3) not null,
  notes text default '',
  payment_date timestamptz not null default now(),
  debt_record_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text default '',
  created_at timestamptz not null default now()
);

-- فهارس للأداء العالي
create index if not exists idx_profiles_shop on public.profiles(shop_id);
create index if not exists idx_sales_shop_date on public.sales_invoices(shop_id, invoice_date desc);
create index if not exists idx_scrap_shop_date on public.scrap_invoices(shop_id, invoice_date desc);
create index if not exists idx_merchandise_shop_date on public.merchandise_invoices(shop_id, invoice_date desc);
create index if not exists idx_expenses_shop_date on public.expenses(shop_id, expense_date desc);
create index if not exists idx_vault_tx_shop_type on public.vault_transactions(shop_id, vault_type, tx_date desc);
create index if not exists idx_debt_parties_shop_type on public.debt_parties(shop_id, party_type, created_at desc);
create index if not exists idx_debt_records_party_date on public.debt_records(shop_id, party_id, debt_date desc);
create index if not exists idx_debt_payments_party_date on public.debt_payments(shop_id, party_id, payment_date desc);

-- ============================================================================
-- دوال مساعدة لأمان الصفوف (Row Level Security - RLS)
-- ============================================================================

create or replace function public.current_user_shop_id()
returns uuid
language sql
stable
security definer
as $$
  select shop_id from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin' and is_active = true
  );
$$;

alter table public.shops enable row level security;
alter table public.profiles enable row level security;
alter table public.expense_categories enable row level security;
alter table public.sales_invoices enable row level security;
alter table public.scrap_invoices enable row level security;
alter table public.merchandise_invoices enable row level security;
alter table public.expenses enable row level security;
alter table public.vault_transactions enable row level security;
alter table public.debt_parties enable row level security;
alter table public.debt_records enable row level security;
alter table public.debt_payments enable row level security;
alter table public.subscription_plans enable row level security;

-- سياسات جدول المحلات
create policy "shops_select_own_or_super" on public.shops
  for select using (public.is_super_admin() or id = public.current_user_shop_id());

create policy "shops_update_own_or_super" on public.shops
  for update using (public.is_super_admin() or id = public.current_user_shop_id());

create policy "shops_insert_authenticated" on public.shops
  for insert with check (auth.uid() is not null);

-- سياسات جدول المستخدمين
create policy "profiles_select_same_shop_or_super" on public.profiles
  for select using (
    public.is_super_admin()
    or id = auth.uid()
    or shop_id = public.current_user_shop_id()
  );

create policy "profiles_insert_self_or_admin" on public.profiles
  for insert with check (
    id = auth.uid()
    or public.is_super_admin()
    or shop_id = public.current_user_shop_id()
  );

create policy "profiles_update_same_shop_or_super" on public.profiles
  for update using (
    public.is_super_admin()
    or id = auth.uid()
    or shop_id = public.current_user_shop_id()
  );

-- سياسات الجداول التشغيلية للمحل (معزولة حسب shop_id)
create policy "expense_categories_shop_isolation" on public.expense_categories
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "sales_invoices_shop_isolation" on public.sales_invoices
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "scrap_invoices_shop_isolation" on public.scrap_invoices
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "merchandise_invoices_shop_isolation" on public.merchandise_invoices
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "expenses_shop_isolation" on public.expenses
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "vault_transactions_shop_isolation" on public.vault_transactions
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "debt_parties_shop_isolation" on public.debt_parties
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "debt_records_shop_isolation" on public.debt_records
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "debt_payments_shop_isolation" on public.debt_payments
  for all using (public.is_super_admin() or shop_id = public.current_user_shop_id())
  with check (public.is_super_admin() or shop_id = public.current_user_shop_id());

create policy "subscription_plans_select_authenticated" on public.subscription_plans
  for select using (auth.uid() is not null);

create policy "subscription_plans_super_admin_write" on public.subscription_plans
  for all using (public.is_super_admin())
  with check (public.is_super_admin());
