begin;

create table if not exists public.app_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.app_config enable row level security;

revoke all on public.app_config from public, anon, authenticated;
grant select on public.app_config to anon, authenticated;
grant all on public.app_config to service_role;

drop policy if exists app_config_public_contract_read on public.app_config;
create policy app_config_public_contract_read
  on public.app_config
  for select
  to anon, authenticated
  using (key in ('contract_id', 'contract_network'));

commit;
