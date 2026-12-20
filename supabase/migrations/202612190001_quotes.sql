create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project text not null check (length(trim(project)) between 1 and 100),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  created_at timestamptz not null default now()
);
create index quotes_history on public.quotes(owner_id, created_at desc);
alter table public.quotes enable row level security;
revoke all on public.quotes from anon, authenticated;
grant select, insert on public.quotes to authenticated;
create policy read_own on public.quotes for select to authenticated
  using (owner_id = (select auth.uid()));
create policy insert_own on public.quotes for insert to authenticated
  with check (owner_id = (select auth.uid()));
