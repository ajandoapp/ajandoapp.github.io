-- =====================================================================
-- Ayırtsana, 13. parça: her tür işletme, Google'da çıkan sayfalar, yorum isteme
-- Tekrar çalıştırmak güvenlidir.
-- =====================================================================

-- 1) Yeni işletme türleri
alter table public.shops drop constraint if exists shops_category_chk;
alter table public.shops add constraint shops_category_chk check (category in
  ('berber', 'kuafor', 'guzellik', 'spa', 'pilates', 'saglik', 'dovme', 'pet', 'oto', 'ders'));

-- Keşfet: türün "ana fiyatı". Yeni türlerde en ucuz hizmet ("...'den başlayan").
create or replace function public.discover_v3()
returns table (id uuid, name text, slug text, district text, address text, lat double precision, lng double precision,
rating numeric, review_count int, next_free timestamptz, photo text, accepting boolean,
hours jsonb, hair_price int, min_price int, off_peak boolean, category text)
language sql stable security definer set search_path = public as $$
select d.id, d.name, d.slug, d.district, d.address, d.lat, d.lng, d.rating, d.review_count, d.next_free, d.photo, d.accepting,
s.hours,
case when s.category in ('berber', 'kuafor', 'guzellik') then
  (select min(sv.price) from services sv join staff st on st.id = sv.staff_id
   where sv.shop_id = s.id and sv.active and st.active
   and lower(sv.name) = any (case s.category
     when 'kuafor' then array['fön', 'kesim + fön', 'saç kesimi + fön', 'saç kesimi', 'kesim']
     when 'guzellik' then array['kaş alma', 'kaş dizaynı', 'cilt bakımı', 'manikür']
     else array['saç', 'saç kesimi'] end))
else
  (select min(sv.price) from services sv join staff st on st.id = sv.staff_id
   where sv.shop_id = s.id and sv.active and st.active and coalesce(sv.compare_price, 0) = 0)
end,
(select min(sv.price) from services sv join staff st on st.id = sv.staff_id where sv.shop_id = s.id and sv.active and st.active),
jsonb_array_length(s.off_peak) > 0,
s.category
from public.discover() d join shops s on s.id = d.id
$$;
grant execute on function public.discover_v3() to anon, authenticated;

-- 2) Google'da çıkan işletme sayfaları için açık bilgiler
-- Sadece onaylı, hizmeti olan ve örnek (Demo) olmayan işletmeler. Telefon numarası ve müşteri bilgisi yok.
create or replace function public.public_pages()
returns json language sql stable security definer set search_path = public as $$
select coalesce(json_agg(x order by x.created_at), '[]'::json) from (
  select s.id, s.slug, s.name, s.category, s.city, s.district, s.address, s.lat, s.lng, s.hours, s.instagram,
    s.photos, s.created_at, s.accepting,
    (select round(avg(r.rating)::numeric, 1) from reviews r where r.shop_id = s.id) as rating,
    (select count(*)::int from reviews r where r.shop_id = s.id) as review_count,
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
       from (select * from reviews r where r.shop_id = s.id order by r.created_at desc limit 20) r), '[]'::json) as reviews
  from shops s
  where s.is_active and s.name not ilike '%(demo)%'
    and exists (select 1 from staff st join services sv on sv.staff_id = st.id
                where st.shop_id = s.id and st.active and sv.active)
  limit 2000
) x
$$;
revoke execute on function public.public_pages() from public;
grant execute on function public.public_pages() to anon, authenticated;

-- 3) Randevu "Geldi" olarak işaretlenince müşteriye yorum daveti
create or replace function public.appt_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare subs jsonb; st text; kind text; first text; shop_name text;
begin
begin
if new.kind is distinct from 'appointment' or new.source <> 'web' then return new; end if;
if tg_op = 'UPDATE' and old.status = 'confirmed' and new.status = 'cancelled' and auth.uid() is not null then
select name into shop_name from shops where id = new.shop_id;
perform public.push_send(public.cust_subs(new.token), 'Randevun iptal edildi',
shop_name || ' · ' || push_when(new.starts_at) || ' randevun dükkan tarafından iptal edildi. Yeni saat seçebilirsin.',
'/#/randevularim', 'iptal-' || new.id);
return new;
end if;
if tg_op = 'UPDATE' and old.status <> 'completed' and new.status = 'completed' then
if not exists (select 1 from reviews where appointment_id = new.id) then
select name into shop_name from shops where id = new.shop_id;
perform public.push_send(public.cust_subs(new.token), 'Nasıldı?',
shop_name || ' ziyaretini puanla. Yorumun, randevu alacak başka insanlara yol gösterir.',
'/#/randevularim', 'yorum-' || new.id);
end if;
return new;
end if;
if tg_op = 'INSERT' and new.status = 'confirmed' then kind := 'yeni';
elsif tg_op = 'UPDATE' and old.status = 'confirmed' and new.status = 'cancelled' and auth.uid() is null then kind := 'iptal';
elsif tg_op = 'UPDATE' and new.status = 'confirmed' and old.starts_at <> new.starts_at and auth.uid() is null then kind := 'degisti';
else return new; end if;
select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', jsonb_build_object('p256dh', p.p256dh, 'auth', p.auth)))
into subs from push_subs p
where p.shop_id = new.shop_id and (p.staff_id is null or p.staff_id = new.staff_id or (tg_op = 'UPDATE' and p.staff_id = old.staff_id));
if subs is null then return new; end if;
select name into st from staff where id = new.staff_id;
first := split_part(btrim(new.customer_name), ' ', 1);
perform public.push_send(subs,
case kind when 'yeni' then 'Yeni randevu: ' || first when 'iptal' then 'İptal: ' || first else 'Saat değişti: ' || first end,
push_when(new.starts_at) || ' · ' || new.service_name || ' · ' || coalesce(st, '')
|| case when kind = 'degisti' then ' (önceki: ' || push_when(old.starts_at) || ')' else '' end,
'/isletme/#/berber',
kind || '-' || new.id);
exception when others then
null;
end;
return new;
end $$;
revoke execute on function public.appt_push() from public, anon, authenticated;

notify pgrst, 'reload schema';
select 'Bölüm 13 tamam: yeni işletme türleri, Google sayfaları ve yorum daveti hazır' as sonuc;
