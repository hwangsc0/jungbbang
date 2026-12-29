begin;
create table public.chagok_ledgers (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision >= 1),
  document jsonb not null check (jsonb_typeof(document) = 'object')
);
alter table public.chagok_ledgers enable row level security;
revoke all on public.chagok_ledgers from public, anon, authenticated;
grant select, insert, update on public.chagok_ledgers to authenticated;
create policy "Read own ledger" on public.chagok_ledgers
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Create own ledger" on public.chagok_ledgers
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Update own ledger" on public.chagok_ledgers
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
commit;
