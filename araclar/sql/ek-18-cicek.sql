-- 18. parça: çiçekçiler, adrese teslim sipariş, "Önemli günlerim" hatırlatmaları
alter table public.shops drop constraint if exists shops_category_chk;
alter table public.shops add constraint shops_category_chk check (category in
  ('berber', 'kuafor', 'guzellik', 'spa', 'pilates', 'saglik', 'dovme', 'pet', 'oto', 'ders', 'cicek'));

-- Sipariş teslim bilgisi (çiçekçi): kime, nereye, kart notu
alter table public.appointments add column if not exists delivery jsonb
  check (delivery is null or (jsonb_typeof(delivery) = 'object' and char_length(delivery::text) <= 1200));

create or replace function public.confirm_order(p_hold uuid, p_name text, p_phone text, p_note text, p_delivery jsonb)
returns json language plpgsql volatile security definer set search_path = public as $$
declare r json; d jsonb; m text := coalesce(p_delivery->>'mode', 'teslim');
  clean text[] := array[]::text[];
  f text;
begin
  if m not in ('teslim', 'magaza') then raise exception 'DELIVERY_INVALID'; end if;
  d := jsonb_build_object('mode', m);
  foreach f in array array['to_name', 'to_phone', 'address', 'card', 'occasion'] loop
    if coalesce(btrim(p_delivery->>f), '') <> '' then
      d := d || jsonb_build_object(f, left(btrim(regexp_replace(p_delivery->>f, '\s+', ' ', 'g')), case when f in ('address', 'card') then 200 else 60 end));
    end if;
  end loop;
  if m = 'teslim' and (coalesce(d->>'to_name', '') = '' or char_length(coalesce(d->>'address', '')) < 8) then raise exception 'DELIVERY_INVALID'; end if;
  r := public.confirm_booking_note(p_hold, p_name, p_phone, p_note);
  update appointments set delivery = d where token = (r->>'token')::uuid;
  return r;
end $$;
revoke execute on function public.confirm_order(uuid, text, text, text, jsonb) from public;
grant execute on function public.confirm_order(uuid, text, text, text, jsonb) to anon, authenticated;

-- Tüm çiçekçilerin ürünleri: hızlı çiçek seçici için
create or replace function public.flower_catalog() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.price), '[]'::json) from (
    select distinct on (s.id, sv.name) s.slug, s.name as shop, s.district, s.lat, s.lng, sv.id, sv.staff_id, sv.name, sv.price, sv.photo, sv.description, sv.price_from
    from services sv join staff st on st.id = sv.staff_id and st.active join shops s on s.id = sv.shop_id
    where s.is_active and s.category = 'cicek' and sv.active
    order by s.id, sv.name, sv.price
  ) x
$$;
grant execute on function public.flower_catalog() to anon, authenticated;

-- Önemli günlerim: cihaz anahtarıyla (hesapsız) saklanır
create table if not exists public.special_days (
  id          uuid primary key default gen_random_uuid(),
  device      uuid not null,
  person      text not null check (char_length(person) between 1 and 40),
  relation    text not null check (relation in ('anne', 'baba', 'sevgili', 'es', 'arkadas', 'ogretmen', 'kardes', 'diger')),
  occasion    text not null check (occasion in ('dogum', 'evlilik', 'tanisma', 'anneler', 'babalar', 'sevgililer', 'kadinlar', 'ogretmenler', 'diger')),
  md          text check (md is null or md ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'),
  since_year  int check (since_year is null or since_year between 1940 and 2100),
  remind_days int not null default 2 check (remind_days between 0 and 14),
  mode        text not null default 'hatirlat' check (mode in ('hatirlat', 'siparis')),
  prefs       jsonb not null default '{}'::jsonb check (char_length(prefs::text) <= 1000),
  last_sent   date,
  created_at  timestamptz not null default now()
);
create index if not exists special_days_device_idx on public.special_days(device);
alter table public.special_days enable row level security;
revoke all on public.special_days from anon, authenticated;

-- Bir günün bir sonraki tarihi (Anneler Günü: Mayıs'ın 2. pazarı, Babalar Günü: Haziran'ın 3. pazarı)
create or replace function public.sd_next(p_occ text, p_md text, p_from date default (now() at time zone 'Europe/Istanbul')::date)
returns date language plpgsql immutable as $$
declare y int := extract(year from p_from)::int; d date; k int;
begin
  for k in 0 .. 1 loop
    d := case p_occ
      when 'anneler' then make_date(y + k, 5, 1) + ((7 - extract(dow from make_date(y + k, 5, 1))::int) % 7) + 7
      when 'babalar' then make_date(y + k, 6, 1) + ((7 - extract(dow from make_date(y + k, 6, 1))::int) % 7) + 14
      when 'sevgililer' then make_date(y + k, 2, 14)
      when 'kadinlar' then make_date(y + k, 3, 8)
      when 'ogretmenler' then make_date(y + k, 11, 24)
      else case when p_md is null then null
        when p_md = '02-29' and not ((y + k) % 4 = 0 and ((y + k) % 100 <> 0 or (y + k) % 400 = 0)) then make_date(y + k, 2, 28)
        else make_date(y + k, split_part(p_md, '-', 1)::int, split_part(p_md, '-', 2)::int) end
    end;
    if d is null then return null; end if;
    if d >= p_from then return d; end if;
  end loop;
  return d;
end $$;

create or replace function public.sd_save(p_device uuid, p_id uuid, p_data jsonb) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare rid uuid; occ text := p_data->>'occasion'; md text := nullif(p_data->>'md', '');
begin
  if p_device is null then raise exception 'DAY_INVALID'; end if;
  if occ in ('dogum', 'evlilik', 'tanisma', 'diger') and md is null then raise exception 'DAY_DATE_MISSING'; end if;
  if occ in ('anneler', 'babalar', 'sevgililer', 'kadinlar', 'ogretmenler') then md := null; end if;
  if p_id is null then
    if (select count(*) from special_days where device = p_device) >= 30 then raise exception 'DAY_LIMIT'; end if;
    insert into special_days (device, person, relation, occasion, md, since_year, remind_days, mode, prefs)
    values (p_device, left(btrim(p_data->>'person'), 40), p_data->>'relation', occ, md, nullif(p_data->>'since_year', '')::int,
      coalesce(nullif(p_data->>'remind_days', '')::int, 2), coalesce(p_data->>'mode', 'hatirlat'), coalesce(p_data->'prefs', '{}'::jsonb))
    returning id into rid;
  else
    update special_days set person = left(btrim(p_data->>'person'), 40), relation = p_data->>'relation', occasion = occ, md = md,
      since_year = nullif(p_data->>'since_year', '')::int, remind_days = coalesce(nullif(p_data->>'remind_days', '')::int, 2),
      mode = coalesce(p_data->>'mode', 'hatirlat'), prefs = coalesce(p_data->'prefs', '{}'::jsonb), last_sent = null
    where id = p_id and device = p_device returning id into rid;
    if rid is null then raise exception 'DAY_NOT_FOUND'; end if;
  end if;
  return rid;
end $$;

create or replace function public.sd_list(p_device uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'person', person, 'relation', relation, 'occasion', occasion, 'md', md, 'since_year', since_year,
    'remind_days', remind_days, 'mode', mode, 'prefs', prefs, 'next', public.sd_next(occasion, md)) order by public.sd_next(occasion, md)), '[]'::json)
  from special_days where device = p_device
$$;

create or replace function public.sd_delete(p_device uuid, p_id uuid) returns boolean
language sql volatile security definer set search_path = public as $$
  with d as (delete from special_days where id = p_id and device = p_device returning 1) select exists (select 1 from d)
$$;
revoke execute on function public.sd_save(uuid, uuid, jsonb), public.sd_list(uuid), public.sd_delete(uuid, uuid) from public;
grant execute on function public.sd_save(uuid, uuid, jsonb), public.sd_list(uuid), public.sd_delete(uuid, uuid) to anon, authenticated;

-- Bildirim aboneliği: cihaz anahtarı da bağlanabilsin
alter table public.cust_push drop constraint if exists cust_push_kind_check;
alter table public.cust_push add constraint cust_push_kind_check check (kind in ('appt', 'queue', 'class', 'days'));
create or replace function public.cust_push_add(p_tokens uuid[], p_endpoint text, p_p256dh text, p_auth text)
returns int language plpgsql volatile security definer set search_path = public as $$
declare n int := 0; t uuid; k text;
begin
  foreach t in array coalesce(p_tokens[1:21], '{}') loop
    k := case
      when exists (select 1 from appointments where token = t and status = 'confirmed' and starts_at > now()) then 'appt'
      when exists (select 1 from walkins where token = t) then 'queue'
      when exists (select 1 from class_bookings b join classes c on c.id = b.class_id where b.token = t and b.status = 'confirmed' and c.starts_at > now()) then 'class'
      when exists (select 1 from special_days where device = t) then 'days'
    end;
    if k is not null then
      insert into cust_push (ref, kind, endpoint, p256dh, auth) values (t, k, p_endpoint, p_p256dh, p_auth)
      on conflict (ref, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, kind = excluded.kind;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- Her sabah: yaklaşan önemli günleri bildir
create or replace function public.send_day_reminders() returns int
language plpgsql volatile security definer set search_path = public as $$
declare r record; n int := 0; today date := (now() at time zone 'Europe/Istanbul')::date; nx date; left_days int; who text; what text; ttl text; body text;
begin
  for r in select * from special_days where (last_sent is null or last_sent < today)
    and exists (select 1 from cust_push c where c.ref = special_days.device) for update skip locked
  loop
    nx := public.sd_next(r.occasion, r.md, today);
    if nx is null then continue; end if;
    left_days := nx - today;
    if left_days <> r.remind_days and left_days <> 0 then continue; end if;
    who := r.person;
    what := case r.occasion when 'dogum' then 'doğum günü' when 'evlilik' then 'evlilik yıl dönümünüz' when 'tanisma' then 'tanışma yıl dönümünüz'
      when 'anneler' then 'Anneler Günü' when 'babalar' then 'Babalar Günü' when 'sevgililer' then 'Sevgililer Günü' when 'kadinlar' then 'Kadınlar Günü'
      when 'ogretmenler' then 'Öğretmenler Günü' else 'özel günü' end;
    ttl := case when left_days = 0 then '💐 Bugün ' else '💐 ' || left_days || ' gün sonra ' end
      || case when r.occasion in ('dogum', 'diger') then who || ' için ' || what else what || case when r.occasion in ('evlilik', 'tanisma') then '' else ' (' || who || ')' end end;
    body := case when r.mode = 'siparis' then 'Senin için hazırladığımız çiçek önerisi hazır. Dokun, beğen, tek adımda gönder.'
      else 'Çiçek göndermek ister misin? Dokun, sana uygun önerileri göstereyim.' end;
    perform public.push_send(public.cust_subs(r.device), ttl, body, '/#/gunler/' || r.id, 'gun-' || r.id);
    update special_days set last_sent = today where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.send_day_reminders() from public, anon, authenticated;
do $$ begin perform cron.unschedule('ozel-gunler'); exception when others then null; end $$;
do $$ begin perform cron.schedule('ozel-gunler', '0 7 * * *', 'select public.send_day_reminders()');
exception when others then raise notice 'zamanlayıcı yok (yerel test)'; end $$;

-- Keşfet: çiçekçilerde en ucuz ürün
notify pgrst, 'reload schema';
