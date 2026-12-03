begin;

-- Owners report what happened after contacting a collector through WhatsApp.
create table public.collector_feedback (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.item_submissions(id) on delete cascade,
  collector_id uuid not null references public.collectors(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  outcome text not null check (outcome in ('deal', 'refused', 'no_reply', 'invalid_number')),
  rating smallint check (rating between 1 and 5),
  review text check (review is null or length(review) between 1 and 500),
  price_idr bigint check (price_idr is null or price_idr between 0 and 100000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (submission_id, collector_id),
  check ((outcome = 'deal') = (rating is not null)),
  check (outcome = 'deal' or price_idr is null)
);
create index collector_feedback_collector on public.collector_feedback (collector_id, updated_at desc);
alter table public.collector_feedback enable row level security;
revoke all on public.collector_feedback from anon, authenticated;
grant select, insert, update on public.collector_feedback to service_role;

-- Admin "show again": feedback before this moment no longer counts toward auto-hide.
alter table public.collectors add column feedback_reset_at timestamptz;

commit;
