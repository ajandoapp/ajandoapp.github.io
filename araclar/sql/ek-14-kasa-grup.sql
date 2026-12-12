-- =====================================================================
-- Ayırtsana, 14. parça: kasa (gelir-gider) ve kontenjanlı grup dersleri
-- Tekrar çalıştırmak güvenlidir.
-- =====================================================================

-- 1) Kasa: randevu dışı gelirler ve giderler. Sadece işletme sahibi görür.
create table if not exists public.cash_entries (
  id         uuid primary key default gen_random_uuid(),
  shop_id    uuid not null references public.shops(id) on delete cascade,
  kind       text not null check (kind in ('gelir', 'gider')),
  amount     int not null check (amount > 0 and amount <= 10000000),
  category   text not null default 'Diğer' check (char_length(category) between 1 and 40),
  note       text check (note is null or char_length(note) <= 200),
  day        date not null default ((now() at time zone 'Europe/Istanbul')::date),
  created_at timestamptz not null default now()
);
create index if not exists cash_entries_shop_day_idx on public.cash_entries(shop_id, day);
alter table public.cash_entries enable row level security;
revoke all on public.cash_entries from anon;
grant select, insert, update, delete on public.cash_entries to authenticated;
drop policy if exists cash_owner on public.cash_entries;
create policy cash_owner on public.cash_entries for all to authenticated
  using (public.is_my_shop(shop_id)) with check (public.is_my_shop(shop_id));

-- 2) Grup dersleri: bir eğitmen, bir saat, birden çok kişi (kontenjan)
create table if not exists public.classes (
  id         uuid primary key default gen_random_uuid(),
  shop_id    uuid not null references public.shops(id) on delete cascade,
  staff_id   uuid not null references public.staff(id) on delete cascade,
  title      text not null check (char_length(title) between 2 and 60),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  capacity   int not null check (capacity between 2 and 200),
  price      int not null default 0 check (price between 0 and 1000000),
  block_id   uuid references public.appointments(id) on delete set null,
  series_id  uuid,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists classes_shop_time_idx on public.classes(shop_id, starts_at);
create index if not exists classes_series_idx on public.classes(series_id);
alter table public.classes enable row level security;
revoke all on public.classes from anon, authenticated;
grant select on public.classes to anon, authenticated;
drop policy if exists classes_read on public.classes;
create policy classes_read on public.classes for select
  using (exists (select 1 from public.shops s where s.id = classes.shop_id
                 and (s.is_active or s.owner_id = (select auth.uid()))) or public.is_staff_member(shop_id));

create table if not exists public.class_bookings (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes(id) on delete cascade,
  shop_id    uuid not null references public.shops(id) on delete cascade,
  name       text not null check (char_length(name) between 2 and 60),
  phone      text not null,
  token      uuid not null unique default gen_random_uuid(),
  status     text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'attended', 'no_show')),
  created_at timestamptz not null default now()
);
create index if not exists class_bookings_class_idx on public.class_bookings(class_id);
create unique index if not exists class_bookings_one_per_phone on public.class_bookings(class_id, phone) where status <> 'cancelled';
alter table public.class_bookings enable row level security;
revoke all on public.class_bookings from anon, authenticated;
grant select on public.class_bookings to authenticated;
grant update (status) on public.class_bookings to authenticated;
drop policy if exists class_bookings_team on public.class_bookings;
create policy class_bookings_team on public.class_bookings for select to authenticated
  using (public.is_my_shop(shop_id) or public.is_staff_member(shop_id));
drop policy if exists class_bookings_mark on public.class_bookings;
create policy class_bookings_mark on public.class_bookings for update to authenticated
  using (public.is_my_shop(shop_id) or public.is_staff_member(shop_id))
  with check (public.is_my_shop(shop_id) or public.is_staff_member(shop_id));

-- İşletme ders açar; istenirse her hafta aynı saatte tekrarlar.
-- Eğitmenin o saati takvimde kapanır (birebir randevu alınamaz). Dolu haftalar atlanır.
create or replace function public.class_create(p_staff uuid, p_title text, p_day date, p_time text, p_dur int,
  p_capacity int, p_price int, p_weeks int default 1)
returns json language plpgsql volatile security definer set search_path = public as $$
declare st staff; t timestamptz; e timestamptz; ser uuid := gen_random_uuid(); bid uuid; made int := 0; skipped int := 0;
  ttl text := btrim(coalesce(p_title, '')); i int;
begin
  select * into st from staff where id = p_staff;
  if not found or not public.is_my_shop(st.shop_id) then raise exception 'NOT_ALLOWED'; end if;
  if char_length(ttl) < 2 or char_length(ttl) > 60 then raise exception 'CLASS_INVALID'; end if;
  if p_capacity is null or p_capacity not between 2 and 200 then raise exception 'CLASS_INVALID'; end if;
  if p_dur is null or p_dur not between 10 and 480 then raise exception 'CLASS_INVALID'; end if;
  if p_price is null or p_price not between 0 and 1000000 then raise exception 'CLASS_INVALID'; end if;
  if p_time !~ '^[0-2][0-9]:[0-5][0-9]$' then raise exception 'CLASS_INVALID'; end if;
  if p_day < (now() at time zone 'Europe/Istanbul')::date then raise exception 'DAY_INVALID'; end if;
  for i in 0 .. least(greatest(coalesce(p_weeks, 1), 1), 26) - 1 loop
    t := ((p_day + i * 7) + p_time::time) at time zone 'Europe/Istanbul';
    e := t + make_interval(mins => p_dur);
    begin
      insert into appointments (shop_id, staff_id, service_name, customer_name, starts_at, ends_at, kind, source, status)
      values (st.shop_id, st.id, ttl, 'Grup dersi', t, e, 'block', 'barber', 'confirmed') returning id into bid;
      insert into classes (shop_id, staff_id, title, starts_at, ends_at, capacity, price, block_id, series_id)
      values (st.shop_id, st.id, ttl, t, e, p_capacity, p_price, bid, ser);
      made := made + 1;
    exception when exclusion_violation then
      skipped := skipped + 1;
    end;
  end loop;
  return json_build_object('created', made, 'skipped', skipped, 'series_id', ser);
end $$;
revoke execute on function public.class_create(uuid, text, date, text, int, int, int, int) from public, anon;
grant execute on function public.class_create(uuid, text, date, text, int, int, int, int) to authenticated;

-- Dersi (ya da serinin bu ve sonraki derslerini) siler; takvimdeki kapalı saat de açılır.
create or replace function public.class_delete(p_class uuid, p_series boolean default false)
returns int language plpgsql volatile security definer set search_path = public as $$
declare c classes; n int;
begin
  select * into c from classes where id = p_class;
  if not found or not public.is_my_shop(c.shop_id) then raise exception 'NOT_ALLOWED'; end if;
  with gone as (
    delete from classes x where x.id = c.id
      or (p_series and c.series_id is not null and x.series_id = c.series_id and x.starts_at >= c.starts_at)
    returning x.block_id)
  delete from appointments a using gone where a.id = gone.block_id;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.class_delete(uuid, boolean) from public, anon;
grant execute on function public.class_delete(uuid, boolean) to authenticated;

-- Müşteri: önümüzdeki 3 haftanın dersleri ve boş yerleri
create or replace function public.class_list(p_shop uuid)
returns table (id uuid, title text, starts_at timestamptz, ends_at timestamptz, capacity int, price int,
  staff_name text, taken int)
language sql stable security definer set search_path = public as $$
  select c.id, c.title, c.starts_at, c.ends_at, c.capacity, c.price, st.name,
    (select count(*)::int from class_bookings b where b.class_id = c.id and b.status in ('confirmed', 'attended'))
  from classes c join shops s on s.id = c.shop_id join staff st on st.id = c.staff_id
  where c.shop_id = p_shop and s.is_active and st.active
    and c.starts_at > now() and c.starts_at < now() + interval '21 days'
  order by c.starts_at
  limit 200
$$;
grant execute on function public.class_list(uuid) to anon, authenticated;

-- Müşteri derse yazılır. Aynı anda son yer için yarışanlardan sadece biri alır.
create or replace function public.book_class(p_class uuid, p_name text, p_phone text)
returns json language plpgsql volatile security definer set search_path = public as $$
declare c classes; s shops; nm text := btrim(coalesce(p_name, '')); ph text := public.norm_phone(p_phone);
  b class_bookings; taken int; subs jsonb;
begin
  if char_length(nm) < 2 or char_length(nm) > 60 then raise exception 'NAME_INVALID'; end if;
  if ph is null then raise exception 'PHONE_INVALID'; end if;
  select * into c from classes where id = p_class for update;
  if not found then raise exception 'CLASS_NOT_FOUND'; end if;
  select * into s from shops where id = c.shop_id and is_active and accepting;
  if not found then raise exception 'SHOP_NOT_FOUND'; end if;
  if c.starts_at < now() + interval '10 minutes' then raise exception 'CLASS_STARTED'; end if;
  if exists (select 1 from class_bookings x where x.class_id = c.id and x.phone = ph and x.status <> 'cancelled') then
    raise exception 'ALREADY_BOOKED';
  end if;
  select count(*) into taken from class_bookings x where x.class_id = c.id and x.status in ('confirmed', 'attended');
  if taken >= c.capacity then raise exception 'CLASS_FULL'; end if;
  insert into class_bookings (class_id, shop_id, name, phone) values (c.id, c.shop_id, nm, ph) returning * into b;
  begin
    select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', jsonb_build_object('p256dh', p.p256dh, 'auth', p.auth)))
      into subs from push_subs p where p.shop_id = c.shop_id and (p.staff_id is null or p.staff_id = c.staff_id);
    if subs is not null then
      perform public.push_send(subs, 'Derse yeni kayıt: ' || split_part(nm, ' ', 1),
        c.title || ' · ' || push_when(c.starts_at) || ' · ' || (taken + 1) || '/' || c.capacity || ' kişi',
        '/isletme/#/berber/dersler', 'ders-' || b.id);
    end if;
  exception when others then null;
  end;
  return json_build_object('token', b.token, 'title', c.title, 'starts_at', c.starts_at, 'shop_name', s.name, 'slug', s.slug,
    'left', c.capacity - taken - 1);
end $$;
grant execute on function public.book_class(uuid, text, text) to anon, authenticated;

-- Müşteri: kendi ders kayıtları (bu telefondaki anahtarlarla)
create or replace function public.my_class_bookings(p_tokens uuid[])
returns table (token uuid, status text, title text, starts_at timestamptz, ends_at timestamptz, price int,
  staff_name text, shop_name text, shop_slug text, shop_phone text)
language sql stable security definer set search_path = public as $$
  select b.token, b.status, c.title, c.starts_at, c.ends_at, c.price, st.name, s.name, s.slug, s.phone
  from class_bookings b join classes c on c.id = b.class_id join shops s on s.id = c.shop_id
  left join staff st on st.id = c.staff_id
  where b.token = any (coalesce(p_tokens[1:50], '{}'))
  order by c.starts_at desc
$$;
grant execute on function public.my_class_bookings(uuid[]) to anon, authenticated;

-- Müşteri kaydını iptal eder (ders başlamadan en az 1 saat önce)
create or replace function public.cancel_class_booking(p_token uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare b class_bookings; c classes;
begin
  select * into b from class_bookings where token = p_token and status = 'confirmed';
  if not found then raise exception 'CANNOT_CANCEL'; end if;
  select * into c from classes where id = b.class_id;
  if c.starts_at < now() + interval '1 hour' then raise exception 'CANNOT_CANCEL'; end if;
  update class_bookings set status = 'cancelled' where id = b.id;
end $$;
grant execute on function public.cancel_class_booking(uuid) to anon, authenticated;

-- Hesap silinirken kasa ve dersler de gider (shops silinince cascade ile)
notify pgrst, 'reload schema';
select 'Bölüm 14 tamam: kasa ve grup dersleri hazır' as sonuc;
