-- =====================================================================
-- Ayırtsana, 15. parça: doğum günleri, fiyat güncelliği, grup dersi hatırlatması
-- Tekrar çalıştırmak güvenlidir.
-- =====================================================================

-- 1) Müşteri doğum günü (ay-gün, yıl tutulmaz)
alter table public.customer_notes add column if not exists birthday text;
do $$ begin
  alter table public.customer_notes add constraint customer_notes_birthday_chk
    check (birthday is null or birthday ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$');
exception when duplicate_object then null; end $$;

-- 2) Fiyatın ne zaman güncellendiği (müşteri "fiyat eski mi?" diye sormasın)
alter table public.services add column if not exists updated_at timestamptz not null default now();
create or replace function public.services_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.price is distinct from old.price or new.name is distinct from old.name
     or new.duration is distinct from old.duration or new.active is distinct from old.active then
    new.updated_at := now();
  end if;
  return new;
end $$;
drop trigger if exists services_touch on public.services;
create trigger services_touch before update on public.services for each row execute function public.services_touch();
revoke execute on function public.services_touch() from public, anon, authenticated;

-- Google sayfaları: fiyatların güncellendiği gün de gelsin
create or replace function public.public_pages()
returns json language sql stable security definer set search_path = public as $$
select coalesce(json_agg(x order by x.created_at), '[]'::json) from (
  select s.id, s.slug, s.name, s.category, s.city, s.district, s.address, s.lat, s.lng, s.hours, s.instagram,
    s.photos, s.created_at, s.accepting,
    (select round(avg(r.rating)::numeric, 1) from reviews r where r.shop_id = s.id) as rating,
    (select count(*)::int from reviews r where r.shop_id = s.id) as review_count,
    (select max(sv.updated_at) from services sv where sv.shop_id = s.id and sv.active) as prices_at,
    coalesce((select json_agg(json_build_object('name', q.name, 'price', q.price, 'duration', q.duration, 'price_from', q.price_from)
              order by q.price, q.name)
       from (select distinct on (sv.name) sv.name, sv.price, sv.duration, sv.price_from
             from services sv join staff st on st.id = sv.staff_id
             where sv.shop_id = s.id and sv.active and st.active and coalesce(sv.compare_price, 0) = 0
             order by sv.name, sv.price) q), '[]'::json) as services,
    coalesce((select json_agg(json_build_object('name', st.name, 'title', st.title) order by st.created_at)
       from staff st where st.shop_id = s.id and st.active), '[]'::json) as staff,
    coalesce((select json_agg(json_build_object('author', r.author, 'rating', r.rating, 'body', r.body,
              'reply', r.reply, 'at', r.created_at) order by r.created_at desc)
       from (select * from reviews r where r.shop_id = s.id order by r.created_at desc limit 20) r), '[]'::json) as reviews,
    coalesce((select json_agg(json_build_object('title', c.title, 'starts_at', c.starts_at, 'capacity', c.capacity, 'price', c.price) order by c.starts_at)
       from (select * from classes c where c.shop_id = s.id and c.starts_at > now() and c.starts_at < now() + interval '14 days'
             order by c.starts_at limit 20) c), '[]'::json) as classes
  from shops s
  where s.is_active and s.name not ilike '%(demo)%'
    and exists (select 1 from staff st join services sv on sv.staff_id = st.id
                where st.shop_id = s.id and st.active and sv.active)
  limit 2000
) x
$$;
revoke execute on function public.public_pages() from public;
grant execute on function public.public_pages() to anon, authenticated;

-- 3) Grup dersine yazılan müşteriye de hatırlatma bildirimi
alter table public.cust_push drop constraint if exists cust_push_kind_check;
alter table public.cust_push add constraint cust_push_kind_check check (kind in ('appt', 'queue', 'class'));
alter table public.class_bookings add column if not exists remind_at timestamptz;

create or replace function public.cust_push_add(p_tokens uuid[], p_endpoint text, p_p256dh text, p_auth text)
returns int language plpgsql volatile security definer set search_path = public as $$
declare n int := 0; t uuid;
begin
foreach t in array coalesce(p_tokens[1:20], '{}') loop
  if exists (select 1 from appointments where token = t and status = 'confirmed' and starts_at > now()) then
    insert into cust_push (ref, kind, endpoint, p256dh, auth) values (t, 'appt', p_endpoint, p_p256dh, p_auth)
    on conflict (ref, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
    n := n + 1;
  elsif exists (select 1 from walkins where token = t) then
    insert into cust_push (ref, kind, endpoint, p256dh, auth) values (t, 'queue', p_endpoint, p_p256dh, p_auth)
    on conflict (ref, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
    n := n + 1;
  elsif exists (select 1 from class_bookings b join classes c on c.id = b.class_id
                where b.token = t and b.status = 'confirmed' and c.starts_at > now()) then
    insert into cust_push (ref, kind, endpoint, p256dh, auth) values (t, 'class', p_endpoint, p_p256dh, p_auth)
    on conflict (ref, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
    n := n + 1;
  end if;
end loop;
return n;
end $$;

create or replace function public.send_reminders() returns int
language plpgsql volatile security definer set search_path = public as $$
declare a record; subs jsonb; n int := 0; label text;
begin
for a in
  select ap.*, s.name as shop_name, st.name as staff_name from appointments ap
  join shops s on s.id = ap.shop_id left join staff st on st.id = ap.staff_id
  where ap.status = 'confirmed' and ap.kind = 'appointment'
  and exists (select 1 from cust_push c where c.ref = ap.token)
  and ((ap.remind_day_at is null and ap.starts_at between now() + interval '20 hours' and now() + interval '26 hours'
        and ap.created_at < now() - interval '3 hours')
    or (ap.remind_soon_at is null and ap.starts_at between now() + interval '75 minutes' and now() + interval '150 minutes'
        and ap.created_at < now() - interval '30 minutes'))
  for update of ap skip locked
loop
  subs := public.cust_subs(a.token);
  if a.starts_at > now() + interval '20 hours' then
    label := 'Randevu hatırlatması';
    update appointments set remind_day_at = now() where id = a.id;
  else
    label := 'Randevuna 2 saat kaldı';
    update appointments set remind_soon_at = now(), remind_day_at = coalesce(remind_day_at, now()) where id = a.id;
  end if;
  perform public.push_send(subs, label,
    push_when(a.starts_at) || ' · ' || a.shop_name || ' · ' || a.service_name || coalesce(' (' || a.staff_name || ')', ''),
    '/#/randevularim', 'hatirlat-' || a.id);
  n := n + 1;
end loop;
-- Grup dersleri: 2 saat önce
for a in
  select b.id, b.token, c.title, c.starts_at, s.name as shop_name from class_bookings b
  join classes c on c.id = b.class_id join shops s on s.id = c.shop_id
  where b.status = 'confirmed' and b.remind_at is null
  and c.starts_at between now() + interval '75 minutes' and now() + interval '150 minutes'
  and b.created_at < now() - interval '30 minutes'
  and exists (select 1 from cust_push p where p.ref = b.token)
  for update of b skip locked
loop
  update class_bookings set remind_at = now() where id = a.id;
  perform public.push_send(public.cust_subs(a.token), 'Dersine 2 saat kaldı',
    push_when(a.starts_at) || ' · ' || a.shop_name || ' · ' || a.title, '/#/randevularim', 'ders-hatirlat-' || a.id);
  n := n + 1;
end loop;
delete from cust_push c where c.kind = 'appt' and not exists
  (select 1 from appointments ap where ap.token = c.ref and ap.starts_at > now() - interval '1 day');
delete from cust_push c where c.kind = 'queue' and c.created_at < now() - interval '1 day';
delete from cust_push c where c.kind = 'class' and not exists
  (select 1 from class_bookings b join classes x on x.id = b.class_id where b.token = c.ref and x.starts_at > now() - interval '1 day');
return n;
end $$;
revoke execute on function public.send_reminders() from public, anon, authenticated;

notify pgrst, 'reload schema';
select 'Bölüm 15 tamam: doğum günleri, fiyat tarihi ve ders hatırlatması hazır' as sonuc;
