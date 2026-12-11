create table if not exists public.finance_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint finance_backups_payload_object check (jsonb_typeof(payload) = 'object')
);
alter table public.finance_backups enable row level security;
revoke all on table public.finance_backups from anon;
grant select, insert, update, delete on table public.finance_backups to authenticated;
drop policy if exists "Users can read their own finance backup" on public.finance_backups;
create policy "Users can read their own finance backup" on public.finance_backups for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their own finance backup" on public.finance_backups;
create policy "Users can create their own finance backup" on public.finance_backups for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their own finance backup" on public.finance_backups;
create policy "Users can update their own finance backup" on public.finance_backups for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their own finance backup" on public.finance_backups;
create policy "Users can delete their own finance backup" on public.finance_backups for delete to authenticated using ((select auth.uid()) = user_id);