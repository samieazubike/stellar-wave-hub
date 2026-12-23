begin;

alter table public.payments
  add column if not exists ref_id bigint,
  drop constraint if exists payments_product_check,
  add constraint payments_product_check
    check (product in ('spotlight', 'pro', 'tip', 'job_post', 'donation', 'review_tip')),
  drop constraint if exists payments_product_fields_check,
  add constraint payments_product_fields_check check (
    (product = 'spotlight' and user_id is not null and project_id is not null and duration_days is not null)
    or product in ('pro', 'tip', 'job_post')
    or (product = 'review_tip' and user_id is not null and project_id is not null and duration_days is null and ref_id is not null)
    or (product = 'donation' and project_id is null and duration_days is null)
  );

create index if not exists payments_review_tip_ref_id_idx
  on public.payments (ref_id)
  where product = 'review_tip';

commit;
