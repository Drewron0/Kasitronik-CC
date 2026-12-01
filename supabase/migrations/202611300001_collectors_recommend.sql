begin;

alter table public.collectors
  add column address text,
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180),
  add column pickup_available boolean not null default true,
  alter column active set default false,
  alter column access_token_hash drop not null;

create table public.whatsapp_clicks (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.item_submissions(id) on delete cascade,
  collector_id uuid not null references public.collectors(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index whatsapp_clicks_submission on public.whatsapp_clicks (submission_id);
create index whatsapp_clicks_collector on public.whatsapp_clicks (collector_id);
alter table public.whatsapp_clicks enable row level security;
revoke all on public.whatsapp_clicks from anon, authenticated;
revoke all on public.collectors from anon, authenticated;
grant select, insert, update, delete on public.collectors to service_role;
grant select, insert on public.whatsapp_clicks to service_role;

drop policy if exists "Rate own completed submissions" on public.item_submissions;
revoke update (collector_rating, collector_review, rated_at) on public.item_submissions from authenticated;

-- New reports use direct WhatsApp contact. Existing handover codes identify legacy jobs.
drop policy "Submit own items" on public.item_submissions;
create policy "Submit own items" on public.item_submissions for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'pending'
    and collector_id is null and agreed_price_idr is null and claimed_at is null and completed_at is null
    and collector_rating is null and collector_review is null and rated_at is null
    and wave_count = 0 and last_wave_at is null and handover_attempts = 0 and handover_locked_until is null
    and handover_code is null
    and exists (select 1 from storage.objects where bucket_id = 'submission-photos' and name = photo_path));

commit;
