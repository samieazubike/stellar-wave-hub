begin;

create table if not exists public.promo_codes (
  id          bigserial primary key,
  code        text not null,
  percent_off integer not null,
  max_uses    integer,
  uses        integer not null default 0,
  expires_at  timestamptz,
  active      boolean not null default true,
  created_by  bigint,
  created_at  timestamptz not null default now()
);

alter table public.promo_codes
  add column if not exists active boolean not null default true;

alter table public.promo_codes
  add column if not exists created_by bigint;

alter table public.promo_codes
  alter column code set not null;

update public.promo_codes
set code = upper(code)
where code <> upper(code);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'promo_codes_percent_off_check'
      and conrelid = 'public.promo_codes'::regclass
  ) then
    alter table public.promo_codes
      add constraint promo_codes_percent_off_check
      check (percent_off between 1 and 100) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'promo_codes_max_uses_check'
      and conrelid = 'public.promo_codes'::regclass
  ) then
    alter table public.promo_codes
      add constraint promo_codes_max_uses_check
      check (max_uses is null or max_uses > 0) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'promo_codes_uses_check'
      and conrelid = 'public.promo_codes'::regclass
  ) then
    alter table public.promo_codes
      add constraint promo_codes_uses_check
      check (uses >= 0) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'promo_codes_code_uppercase_check'
      and conrelid = 'public.promo_codes'::regclass
  ) then
    alter table public.promo_codes
      add constraint promo_codes_code_uppercase_check
      check (code = upper(code));
  end if;
end
$$;

alter table public.promo_codes validate constraint promo_codes_percent_off_check;
alter table public.promo_codes validate constraint promo_codes_max_uses_check;
alter table public.promo_codes validate constraint promo_codes_uses_check;

create unique index if not exists promo_codes_code_key
  on public.promo_codes (upper(code));

alter table public.promo_codes enable row level security;

commit;
