-- 20. parça: yorumları uygulama içinden bildirme ve yönetimin gizlemesi (Google Play kullanıcı içeriği kuralı)
-- Müşteri ya da işletme bir yorumu nedeniyle bildirir; yönetim (admins) bakar, gerekirse gizler.
-- Gizlenen yorum reviews tablosundan reviews_hidden tablosuna taşınır: puan ortalamaları, listeler ve
-- Google sayfaları onu kendiliğinden saymaz. Geri alınırsa yerine döner.

create table if not exists public.reviews_hidden (like public.reviews including all);
alter table public.reviews_hidden add column if not exists hidden_at timestamptz not null default now();
alter table public.reviews_hidden add column if not exists hidden_reason text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'reviews_hidden_shop_fk') then
    alter table public.reviews_hidden add constraint reviews_hidden_shop_fk foreign key (shop_id) references public.shops(id) on delete cascade;
  end if;
end $$;
alter table public.reviews_hidden enable row level security;
revoke all on public.reviews_hidden from anon, authenticated;

create table if not exists public.review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null,
  shop_id uuid references public.shops(id) on delete cascade,
  reason text not null check (reason in ('hakaret', 'yalan', 'kisisel', 'reklam', 'alakasiz', 'diger')),
  note text check (char_length(note) <= 300),
  by_shop boolean not null default false,
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  outcome text check (outcome in ('gizlendi', 'birakildi'))
);
create index if not exists review_reports_open on public.review_reports (created_at) where handled_at is null;
alter table public.review_reports enable row level security;
revoke all on public.review_reports from anon, authenticated;

-- Bildir: herkes (müşteri ya da işletme) bir yorumu nedeniyle bildirebilir
create or replace function public.report_review(p_review uuid, p_reason text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r reviews; n int;
begin
  select * into r from reviews where id = p_review;
  if not found then raise exception 'REVIEW_NOT_FOUND'; end if;
  if p_reason not in ('hakaret', 'yalan', 'kisisel', 'reklam', 'alakasiz', 'diger') then raise exception 'REASON_INVALID'; end if;
  -- Aynı yoruma bir günde çok bildirim gelirse yenisini sessizce yok say (kötüye kullanım)
  select count(*) into n from review_reports where review_id = p_review and created_at > now() - interval '1 day';
  if n >= 20 then return; end if;
  insert into review_reports (review_id, shop_id, reason, note, by_shop)
  values (p_review, r.shop_id, p_reason, nullif(left(btrim(coalesce(p_note, '')), 300), ''),
          auth.uid() is not null and public.is_my_shop(r.shop_id));
end $$;
revoke all on function public.report_review(uuid, text, text) from public;
grant execute on function public.report_review(uuid, text, text) to anon, authenticated;

-- Yönetim: açık bildirimler (yorum metniyle)
create or replace function public.admin_reports()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  return coalesce((select json_agg(x order by x.first_at) from (
    select rp.review_id, min(rp.created_at) as first_at, count(*)::int as n,
           bool_or(rp.by_shop) as by_shop,
           array_agg(distinct rp.reason) as reasons,
           array_remove(array_agg(rp.note order by rp.created_at), null) as notes,
           s.name as shop_name, s.slug as shop_slug,
           coalesce(r.author, h.author) as author, coalesce(r.rating, h.rating) as rating,
           coalesce(r.body, h.body) as body, coalesce(r.reply, h.reply) as reply,
           h.id is not null as hidden
    from review_reports rp
    left join reviews r on r.id = rp.review_id
    left join reviews_hidden h on h.id = rp.review_id
    left join shops s on s.id = rp.shop_id
    where rp.handled_at is null
    group by rp.review_id, s.name, s.slug, r.author, r.rating, r.body, r.reply, h.id, h.author, h.rating, h.body, h.reply
  ) x), '[]'::json);
end $$;
revoke all on function public.admin_reports() from public, anon;
grant execute on function public.admin_reports() to authenticated;

-- Yönetim: yorumu gizle ya da bildirimi kapat (yorum kalsın)
create or replace function public.admin_handle_review(p_review uuid, p_hide boolean)
returns void language plpgsql security definer set search_path = public as $$
declare why text;
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  if p_hide then
    select string_agg(distinct reason, ',') into why from review_reports where review_id = p_review and handled_at is null;
    insert into reviews_hidden select r.*, now(), why from reviews r where r.id = p_review on conflict (id) do nothing;
    delete from reviews where id = p_review;
  end if;
  update review_reports set handled_at = now(), outcome = case when p_hide then 'gizlendi' else 'birakildi' end
  where review_id = p_review and handled_at is null;
end $$;
revoke all on function public.admin_handle_review(uuid, boolean) from public, anon;
grant execute on function public.admin_handle_review(uuid, boolean) to authenticated;

-- Yönetim: yanlışlıkla gizlenen yorumu geri getir
create or replace function public.admin_unhide_review(p_review uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  insert into reviews (id, shop_id, appointment_id, author, rating, body, reply, replied_at, created_at)
  select id, shop_id, appointment_id, author, rating, body, reply, replied_at, created_at from reviews_hidden where id = p_review
  on conflict (id) do nothing;
  delete from reviews_hidden where id = p_review;
end $$;
revoke all on function public.admin_unhide_review(uuid) from public, anon;
grant execute on function public.admin_unhide_review(uuid) to authenticated;

-- Gizlenen yorumun sahibi aynı randevuya yeniden yorum yazamasın
create or replace function public.add_review(p_token uuid, p_rating integer, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare a appointments; nm text; body text := btrim(coalesce(p_body, ''));
begin
if p_rating not between 1 and 5 then raise exception 'RATING_INVALID'; end if;
if char_length(body) < 3 or char_length(body) > 500 then raise exception 'REVIEW_INVALID'; end if;
select * into a from appointments where token = p_token and status = 'completed';
if not found then raise exception 'REVIEW_NOT_ALLOWED'; end if;
if exists (select 1 from reviews where appointment_id = a.id)
   or exists (select 1 from reviews_hidden where appointment_id = a.id) then raise exception 'ALREADY_REVIEWED'; end if;
nm := split_part(btrim(a.customer_name), ' ', 1)
|| coalesce(' ' || left(nullif(split_part(btrim(a.customer_name), ' ', 2), ''), 1) || '.', '');
insert into reviews (shop_id, appointment_id, author, rating, body) values (a.shop_id, a.id, nm, p_rating, body);
end $$;

-- Veritabanı uyarıları: arama yolu sabit olsun
alter function public.travel_min(double precision, double precision, double precision, double precision, int) set search_path = public;
do $$ begin
  if exists (select 1 from pg_proc where proname = 'sd_next' and pronamespace = 'public'::regnamespace) then
    execute (select 'alter function ' || p.oid::regprocedure || ' set search_path = public' from pg_proc p where p.proname = 'sd_next' and p.pronamespace = 'public'::regnamespace limit 1);
  end if;
end $$;

notify pgrst, 'reload schema';
