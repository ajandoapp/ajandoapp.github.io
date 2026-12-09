-- 16. parça: keşfet ekranı için hizmet adları ve grup dersi bilgisi (aramada "lazer", "masaj" gibi hizmetler de bulunur)
create or replace function public.discover_v4()
returns table (id uuid, name text, slug text, district text, address text, lat double precision, lng double precision,
rating numeric, review_count int, next_free timestamptz, photo text, accepting boolean,
hours jsonb, hair_price int, min_price int, off_peak boolean, category text, svc text, has_classes boolean)
language sql stable security definer set search_path = public as $$
select v.id, v.name, v.slug, v.district, v.address, v.lat, v.lng, v.rating, v.review_count, v.next_free, v.photo, v.accepting,
v.hours, v.hair_price,
(select min(sv.price) from services sv join staff st on st.id = sv.staff_id where sv.shop_id = v.id and sv.active and st.active and sv.price > 0),
v.off_peak, v.category,
(select string_agg(distinct sv.name, ' · ') from services sv join staff st on st.id = sv.staff_id where sv.shop_id = v.id and sv.active and st.active),
exists (select 1 from classes c where c.shop_id = v.id and c.starts_at > now())
from public.discover_v3() v
$$;
grant execute on function public.discover_v4() to anon, authenticated;
-- Örnek işletmeler (slug demo-...) Google sayfalarına girmesin
do $$ declare src text; begin
  select pg_get_functiondef('public.public_pages()'::regprocedure) into src;
  if position('demo-%' in src) = 0 then
    execute replace(src, 'where s.is_active and s.name not ilike ''%(demo)%''', 'where s.is_active and s.name not ilike ''%(demo)%'' and s.slug not like ''demo-%''');
  end if;
end $$;
