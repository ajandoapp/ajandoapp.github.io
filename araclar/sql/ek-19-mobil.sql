-- 19. parça: adrese giden (mobil) işletmeler: hizmet bölgeleri, yol süresi hesabı, yapılan işler galerisi
alter table public.shops add column if not exists mobile boolean not null default false;
alter table public.shops add column if not exists service_areas text[] not null default '{}' check (cardinality(service_areas) <= 40);
alter table public.shops add column if not exists work_photos text[] not null default '{}' check (cardinality(work_photos) <= 24);
alter table public.shops add column if not exists travel_kmh int not null default 30 check (travel_kmh between 10 and 80);
grant update (mobile, service_areas, work_photos, travel_kmh) on public.shops to authenticated;
alter table public.appointments add column if not exists job_lat double precision;
alter table public.appointments add column if not exists job_lng double precision;
alter table public.holds add column if not exists job_lat double precision;
alter table public.holds add column if not exists job_lng double precision;

-- İki nokta arası yol süresi (dk): kuş uçuşu x 1,4 (yol), ortalama hıza göre, +5 dk park; 5'e yuvarlanır, en az 10
create or replace function public.travel_min(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision, kmh int)
returns int language plpgsql immutable as $$
declare km double precision;
begin
  if a_lat is null or a_lng is null or b_lat is null or b_lng is null then return null; end if;
  km := 2 * 6371 * asin(sqrt(power(sin(radians(b_lat - a_lat) / 2), 2) + cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2)));
  return greatest(10, (ceil((km * 1.4 / greatest(kmh, 10) * 60 + 5) / 5) * 5)::int);
end $$;

-- Bu saate iş sığar mı: önceki işten buraya, buradan sonraki işe yol süresi kalıyor mu?
create or replace function public.mobile_fits(p_shop uuid, p_staff uuid, p_start timestamptz, p_dur int, p_lat double precision, p_lng double precision)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare kmh int; pv record; nx record; tr int; p_end timestamptz := p_start + make_interval(mins => p_dur);
begin
  select travel_kmh into kmh from shops where id = p_shop;
  select x.ends_at, x.job_lat, x.job_lng into pv from (
    select a.ends_at, a.job_lat, a.job_lng from appointments a where a.staff_id = p_staff and a.kind = 'appointment' and a.status in ('confirmed', 'completed')
      and a.ends_at <= p_start and a.ends_at > p_start - interval '10 hours'
    union all
    select h.ends_at, h.job_lat, h.job_lng from holds h where h.staff_id = p_staff and h.expires_at > now() and h.ends_at <= p_start and h.ends_at > p_start - interval '10 hours'
  ) x order by x.ends_at desc limit 1;
  if found then
    tr := coalesce(public.travel_min(pv.job_lat, pv.job_lng, p_lat, p_lng, kmh), 20);
    if pv.ends_at + make_interval(mins => tr) > p_start then return false; end if;
  end if;
  select x.starts_at, x.job_lat, x.job_lng into nx from (
    select a.starts_at, a.job_lat, a.job_lng from appointments a where a.staff_id = p_staff and a.kind = 'appointment' and a.status = 'confirmed'
      and a.starts_at >= p_end and a.starts_at < p_end + interval '10 hours'
    union all
    select h.starts_at, h.job_lat, h.job_lng from holds h where h.staff_id = p_staff and h.expires_at > now() and h.starts_at >= p_end and h.starts_at < p_end + interval '10 hours'
  ) x order by x.starts_at limit 1;
  if found then
    tr := coalesce(public.travel_min(p_lat, p_lng, nx.job_lat, nx.job_lng, kmh), 20);
    if p_end + make_interval(mins => tr) > nx.starts_at then return false; end if;
  end if;
  return true;
end $$;
revoke execute on function public.mobile_fits(uuid, uuid, timestamptz, int, double precision, double precision) from public, anon, authenticated;

create or replace function public.get_slots_mobile(p_shop uuid, p_staff uuid, p_services uuid[], p_day date, p_lat double precision, p_lng double precision)
returns table (slot_at timestamptz, slot_label text, slot_price int, slot_surge boolean, slot_discount int)
language plpgsql stable security definer set search_path = public as $$
declare tot record;
begin
  if p_lat is null or p_lng is null or p_lat not between 35 and 43 or p_lng not between 25 and 45 then return; end if;
  select * into tot from public.services_total(p_staff, p_services);
  if not tot.t_ok then return; end if;
  return query select g.* from public.get_slots_multi(p_shop, p_staff, p_services, p_day) g
    where public.mobile_fits(p_shop, p_staff, g.slot_at, tot.t_dur, p_lat, p_lng);
end $$;

create or replace function public.create_hold_mobile(p_shop uuid, p_staff uuid, p_services uuid[], p_starts_at timestamptz, p_lat double precision, p_lng double precision)
returns json language plpgsql volatile security definer set search_path = public as $$
declare r json;
begin
  if not exists (select 1 from public.get_slots_mobile(p_shop, p_staff, p_services, (p_starts_at at time zone 'Europe/Istanbul')::date, p_lat, p_lng) g where g.slot_at = p_starts_at) then
    raise exception 'SLOT_TAKEN';
  end if;
  r := public.create_hold_multi(p_shop, p_staff, p_services, p_starts_at);
  update holds set job_lat = p_lat, job_lng = p_lng where id = (r->>'hold_id')::uuid;
  return r;
end $$;

create or replace function public.confirm_mobile(p_hold uuid, p_name text, p_phone text, p_note text, p_job jsonb)
returns json language plpgsql volatile security definer set search_path = public as $$
declare r json; h holds; adr text := left(btrim(regexp_replace(coalesce(p_job->>'address', ''), '\s+', ' ', 'g')), 200);
begin
  select * into h from holds where id = p_hold;
  if char_length(adr) < 8 then raise exception 'ADDRESS_INVALID'; end if;
  r := public.confirm_booking_note(p_hold, p_name, p_phone, p_note);
  update appointments set job_lat = h.job_lat, job_lng = h.job_lng,
    delivery = jsonb_build_object('mode', 'mobil', 'address', adr, 'district', left(coalesce(p_job->>'district', ''), 40))
  where token = (r->>'token')::uuid;
  return r;
end $$;
revoke execute on function public.get_slots_mobile(uuid, uuid, uuid[], date, double precision, double precision),
  public.create_hold_mobile(uuid, uuid, uuid[], timestamptz, double precision, double precision),
  public.confirm_mobile(uuid, text, text, text, jsonb) from public;
grant execute on function public.get_slots_mobile(uuid, uuid, uuid[], date, double precision, double precision),
  public.create_hold_mobile(uuid, uuid, uuid[], timestamptz, double precision, double precision),
  public.confirm_mobile(uuid, text, text, text, jsonb) to anon, authenticated;

-- Keşfet: mobil işletme ve bölgeleri
create or replace function public.discover_v5()
returns table (id uuid, name text, slug text, district text, address text, lat double precision, lng double precision,
rating numeric, review_count int, next_free timestamptz, photo text, accepting boolean,
hours jsonb, hair_price int, min_price int, off_peak boolean, category text, svc text, has_classes boolean, mobile boolean, service_areas text[])
language sql stable security definer set search_path = public as $$
select v.*, s.mobile, s.service_areas from public.discover_v4() v join shops s on s.id = v.id
$$;
grant execute on function public.discover_v5() to anon, authenticated;
notify pgrst, 'reload schema';
