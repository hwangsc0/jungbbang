begin;
-- Only the project administrator may designate which owner's ledger is published.
create schema if not exists chagok_private;
revoke all on schema chagok_private from public, anon, authenticated;
create table chagok_private.publication (
  singleton boolean primary key default true check (singleton),
  owner_id uuid not null references public.chagok_ledgers(owner_id) on delete cascade
);
revoke all on chagok_private.publication from public, anon, authenticated;

-- This owner-executed view exposes a fixed projection; the underlying tables remain private.
create view public.chagok_monthly_public with (security_barrier=true) as
with source as (
  select l.document from public.chagok_ledgers l
  join chagok_private.publication p using (owner_id)
), items as (
  select i.id, case when i.category in ('대출','보험','생활비','교육','관리비','저축') then i.category else '기타' end as category
  from source, jsonb_to_recordset(document->'items') as i(id bigint, category text)
), aliases as (
  select id, category, category || ' ' || row_number() over (partition by category order by id) as name from items
), amounts as (
  select h.item,h.month,h.amount from source,
    jsonb_to_recordset(document->'history') as h(item bigint,month text,amount bigint,status text)
  where h.status='confirmed'
  union all
  select p.item,left(p.day,7),p.amount from source,
    jsonb_to_recordset(document->'payments') as p(item bigint,day text,amount bigint)
), monthly as (
  select a.item,a.month,sum(a.amount) as amount,'confirmed'::text as status
  from amounts a join items on items.id=a.item
  group by a.item,a.month
)
select coalesce((select jsonb_agg(to_jsonb(i) order by id) from aliases i),'[]'::jsonb) as items,
       coalesce((select jsonb_agg(to_jsonb(m) order by item,month) from monthly m),'[]'::jsonb) as history;
revoke all on public.chagok_monthly_public from public, anon, authenticated;
grant select on public.chagok_monthly_public to anon, authenticated;
commit;
