-- Local development data only (runs on `supabase db reset`). Never run against production.
-- Collectors around Surabaya plus feedback history that exercises ratings, low responders,
-- auto-hide and the price reference. Phone numbers are fictional.

-- Fictional residents who left earlier feedback (no password: they cannot sign in).
-- Token columns must be '' (not null) or Auth cannot load these users.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('a0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'warga1@example.test', '', now(), '{}', '{}', now(), now(), '', '', '', ''),
  ('a0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'warga2@example.test', '', now(), '{}', '{}', now(), now(), '', '', '', ''),
  ('a0000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'warga3@example.test', '', now(), '{}', '{}', now(), now(), '', '', '', '');

insert into public.collectors (id, name, phone, active, address, latitude, longitude, pickup_available)
values
  ('c0000000-0000-4000-8000-000000000001', 'Lapak Jaya Elektronik', '6281200000001', true, 'Jl. Tunjungan 10, Surabaya', -7.2600, 112.7400, true),
  ('c0000000-0000-4000-8000-000000000002', 'Rongsok Makmur', '6281200000002', true, 'Jl. Kenjeran 25, Surabaya', -7.2450, 112.7700, false),
  ('c0000000-0000-4000-8000-000000000003', 'Pengepul Sentosa', '6281200000003', true, 'Jl. Darmo 40, Surabaya', -7.2850, 112.7380, true),
  ('c0000000-0000-4000-8000-000000000004', 'Toko Besi Abadi', '6281200000004', true, 'Jl. Rungkut 7, Surabaya', -7.3000, 112.7800, true),
  ('c0000000-0000-4000-8000-000000000005', 'Lapak Baru Menunggu Verifikasi', '6281200000005', false, 'Jl. Gubeng 3, Surabaya', -7.2650, 112.7500, true);

-- One past report per fictional resident (TV mati total) for the feedback rows to point at.
insert into public.item_submissions (id, owner_id, category, item_name, quantity, condition, weight_kind, photo_path,
  pickup_latitude, pickup_longitude, pickup_address)
select s.id, s.owner, 'displays', 'TV tabung 21 inci', 1, 'dead', 'unknown', s.owner || '/' || s.id || '/photo.jpg',
  -7.2575, 112.7521, 'Surabaya'
from (values
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'a0000000-0000-4000-8000-000000000001'::uuid),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'a0000000-0000-4000-8000-000000000002'::uuid),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'a0000000-0000-4000-8000-000000000003'::uuid)
) as s(id, owner);

insert into public.whatsapp_clicks (submission_id, collector_id, created_at)
select s, c, now() - interval '3 days'
from unnest(array['b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000003']::uuid[]) s,
     unnest(array['c0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000004']::uuid[]) c;

insert into public.collector_feedback (submission_id, collector_id, owner_id, outcome, rating, review, price_idr, updated_at)
values
  -- Lapak Jaya: two deals with reviews and prices.
  ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'deal', 5, 'Dijemput sore itu juga, harga jelas.', 25000, now() - interval '2 days'),
  ('b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'deal', 4, 'Ramah, timbang di tempat.', 40000, now() - interval '2 days'),
  -- Rongsok Makmur: one refusal, one deal.
  ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'refused', null, null, null, now() - interval '2 days'),
  ('b0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 'deal', 4, null, 15000, now() - interval '2 days'),
  -- Pengepul Sentosa: two residents got no reply -> low responder, still visible.
  ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'no_reply', null, null, null, now() - interval '2 days'),
  ('b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000002', 'no_reply', null, null, null, now() - interval '2 days'),
  -- Toko Besi Abadi: three residents report silence or a dead number -> auto-hidden.
  ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'no_reply', null, null, null, now() - interval '2 days'),
  ('b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 'invalid_number', null, null, null, now() - interval '2 days'),
  ('b0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000003', 'no_reply', null, null, null, now() - interval '2 days');
