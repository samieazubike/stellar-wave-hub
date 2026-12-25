# Supabase migrations

These SQL files are incremental migrations for databases that already exist.
Apply only migrations that have not already been applied; do not rename or
re-run historical files, since they may already be recorded or applied in a
Supabase project.

For a new project, follow the setup in [`../../README.md`](../../README.md).
`schema.sql` is the current full schema, not a migration baseline to apply
before replaying every historical migration.

## Apply order

Apply pending migration files in the following order. The legacy numbered
migrations come first; timestamped migrations follow in ascending filename
order. Existing files with the same timestamp are ordered alphabetically by
their full filename.

1. `002_add_profile_and_research_fields.sql`
2. `003_add_github_repos.sql`
3. `004_add_rating_tx_hash.sql`
4. `005_add_maintainer_role.sql`
5. `005_add_substantial_flag.sql`
6. `006_add_submission_notes.sql`
7. `007_add_promo_codes.sql`
8. `008_add_featured_tx_hash.sql`
9. `009_add_priority_until.sql`
10. `202610190000_add_user_avatar_url.sql`
11. `202610200235_project_updates.sql`
12. `202610200436_create_treasury_snapshots.sql`
13. `202610201729_add_project_claims.sql`
14. `202610210000_admin_user_roles.sql`
15. `202610210209_add_owner_verification.sql`
16. `202610210900_add_project_spotlight_columns.sql`
17. `202610212215_create_reports_table.sql`
18. `202610220900_add_moderation_log.sql`
19. `202610220905_add_maintainer_applications.sql`
20. `202610220910_add_rating_votes.sql`
21. `202610220915_add_review_replies.sql`
22. `202610220920_add_report_resolution.sql`
23. `202610220930_create_payments_table.sql`
24. `202610231043_create_hero_sponsors.sql`
25. `202610231200_create_bookmarks.sql`
26. `202610240000_add_referral_codes.sql`
27. `202611250416_add_project_pro_tier.sql`
28. `202611251200_add_donations.sql`
29. `202611251200_allow_tip_payments.sql`
30. `202611251200_create_api_keys.sql`
31. `202611251201_create_api_keys.sql`
32. `202611251208_add_project_banners.sql`
33. `202611251243_create_project_views_daily.sql`
34. `202611251255_add_project_view_referrers.sql`
35. `202611251500_create_jobs.sql`
36. `202611251515_job_post_payment_activation.sql`
37. `202611252150_add_project_funding_goal.sql`
38. `202612200500_add_promo_codes_admin_fields.sql`
39. `202612201900_add_review_tip_payments.sql`
40. `202612250115_create_app_config.sql`

The two existing `005_` files are intentionally left unchanged. If both are
pending, apply `005_add_maintainer_role.sql` before
`005_add_substantial_flag.sql`.

## Naming new migrations

Name every new migration `YYYYMMDDHHMM_desc.sql`, where the prefix is the
migration timestamp and `desc` is a short, lowercase, underscore-separated
description (for example, `202612221630_add_project_status.sql`). Use a
timestamp prefix not already in use; if needed, advance the minute so each
new migration has a unique, sortable prefix. Apply new migrations in
ascending filename order, after the existing migrations.
