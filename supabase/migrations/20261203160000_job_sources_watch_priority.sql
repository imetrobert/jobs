-- Careers-page watcher ('watch' source kind) and priority employers.
-- Run once in the Supabase SQL editor before adding a watch source or ticking a priority star.
-- No new table, so the existing grants and the has_app_access('job') policy already cover the new column.
alter table public.job_sources add column if not exists priority boolean not null default false;

alter table public.job_sources drop constraint if exists job_sources_kind_check;
alter table public.job_sources add constraint job_sources_kind_check check (kind in
  ('adzuna','jooble','remotive','jsearch','greenhouse','lever','ashby','smartrecruiters','workable','workday','watch'));

notify pgrst, 'reload schema';
