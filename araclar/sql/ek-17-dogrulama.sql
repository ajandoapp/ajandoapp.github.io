-- 17. parça: işletme doğrulama. Kayıtta alınan konum, tabela fotoğrafı ve bağlantılar; yönetimde kontrol listesi ve benzer kayıt uyarısı.
alter table public.shop_contacts add column if not exists verify_photo text;
alter table public.shop_contacts add column if not exists maps_url text check (maps_url is null or (maps_url ~ '^https://\S+$' and char_length(maps_url) <= 500));
alter table public.shop_contacts add column if not exists instagram text check (instagram is null or char_length(instagram) <= 80);
alter table public.shop_contacts add column if not exists tax_no text check (tax_no is null or tax_no ~ '^[0-9]{10}$');
alter table public.shop_contacts add column if not exists geo_lat double precision;
alter table public.shop_contacts add column if not exists geo_lng double precision;
alter table public.shop_contacts add column if not exists geo_acc int;
alter table public.shop_contacts add column if not exists checks jsonb not null default '{}'::jsonb;

-- Kontrol listesini sadece yönetim değiştirebilir
create or replace function public.contacts_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then new.checks := '{}'::jsonb; else new.checks := old.checks; end if;
  end if;
  return new;
end $$;
drop trigger if exists contacts_guard on public.shop_contacts;
create trigger contacts_guard before insert or update on public.shop_contacts for each row execute function public.contacts_guard();
revoke execute on function public.contacts_guard() from public, anon, authenticated;

create or replace function public.admin_check(p_shop uuid, p_key text, p_val boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  if p_key not in ('call', 'photo', 'maps', 'address') then raise exception 'CHECK_INVALID'; end if;
  insert into shop_contacts (shop_id, owner_name, owner_phone)
  select id, 'Bilinmiyor', '5000000000' from shops where id = p_shop on conflict (shop_id) do nothing;
  update shop_contacts set checks = case when p_val then checks || jsonb_build_object(p_key, now()) else checks - p_key end
  where shop_id = p_shop returning checks into r;
  return r;
end $$;
revoke execute on function public.admin_check(uuid, text, boolean) from public, anon;
grant execute on function public.admin_check(uuid, text, boolean) to authenticated;

create or replace function public.admin_shops() returns json
language plpgsql stable security definer set search_path = public as $$
begin
if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
return coalesce((
select json_agg(x order by x.pending desc, x.created_at desc) from (
select s.id, s.name, s.slug, s.district, s.address, s.phone, s.is_active, s.reviewed_at, s.review_note, s.created_at, s.category,
s.lat, s.lng, s.photos,
(s.reviewed_at is null and not s.is_active) as pending,
c.owner_name, c.owner_phone, u.email, c.verify_photo, c.maps_url, c.instagram, c.tax_no, c.geo_lat, c.geo_lng, c.geo_acc, coalesce(c.checks, '{}'::jsonb) as checks,
(select count(*) from staff st where st.shop_id = s.id and st.active)::int as staff_count,
(select count(*) from services sv where sv.shop_id = s.id and sv.active)::int as service_count,
(select count(*) from appointments a where a.shop_id = s.id and a.kind = 'appointment')::int as appt_count,
(select json_agg(json_build_object('name', o.name, 'why', o.why)) from (
  select o.name, case
    when oc.owner_phone = c.owner_phone then 'Aynı cep telefonu'
    when o.phone <> '' and o.phone = s.phone then 'Aynı işletme telefonu'
    when lower(o.name) = lower(s.name) then 'Aynı isim'
    else 'Çok yakın konum (100 m içinde)' end as why
  from shops o left join shop_contacts oc on oc.shop_id = o.id
  where o.id <> s.id and o.slug not like 'demo-%' and (
    (c.owner_phone is not null and oc.owner_phone = c.owner_phone)
    or (o.phone <> '' and o.phone = s.phone)
    or lower(o.name) = lower(s.name)
    or (s.lat is not null and o.lat is not null and abs(o.lat - s.lat) < 0.0009 and abs(o.lng - s.lng) < 0.0012 and o.category = s.category))
  limit 5) o) as similar
from shops s
left join shop_contacts c on c.shop_id = s.id
left join auth.users u on u.id = s.owner_id
where s.slug not like 'demo-%'
) x), '[]'::json);
end $$;
revoke execute on function public.admin_shops() from public, anon;
grant execute on function public.admin_shops() to authenticated;
notify pgrst, 'reload schema';
