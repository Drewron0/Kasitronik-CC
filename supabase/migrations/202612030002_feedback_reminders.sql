begin;

-- One "how did it go?" email per report, sent a day after the resident contacted a collector.
alter table public.item_submissions add column feedback_reminded_at timestamptz;

commit;
