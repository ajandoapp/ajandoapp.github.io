# ornekler.py'deki listeden kısa (JSON'lu) kurulum/demo-ekle.txt üretir. Kullanım: python3 araclar/ornekler_sql.py (araclar klasöründe)
import json, sys, importlib.util, random
ONLY = sys.argv[1] if len(sys.argv) > 1 else ''
sys.argv=['x']
src=open('ornekler.py').read().replace('\nmain()\n','\n')
ns={'__file__':'ornekler.py'}; exec(src, ns)
SH=ns['SHOPS']; random.seed(7); P=ns['PLACES']
HK={}
out=[]
for i,(slug,name,cat,dist,addr,hours,staff,svcs,classes) in enumerate(SH,1):
    if ONLY and cat != ONLY: random.uniform(0,1); random.uniform(0,1); continue
    lat,lng=P[dist]; lat+=random.uniform(-0.006,0.006); lng+=random.uniform(-0.006,0.006)
    hk=json.dumps(hours,separators=(',',':')); HK.setdefault(hk,len(HK))
    sv=[[s[0],s[1],s[2],s[3]]+([list(s[4])] if len(s)>4 else []) for s in svcs]
    out.append([i,slug[5:],name,cat,dist,addr,round(lat,5),round(lng,5),HK[hk],[s[0]+'|'+s[1] for s in staff],sv,[list(c) for c in classes]])
H=[json.loads(k) for k in HK]
data=json.dumps({'h':H,'s':out},ensure_ascii=False,separators=(',',':')).replace("'","''")
sql=f"""do $$
declare j jsonb := '{data}'::jsonb; x jsonb; sv jsonb; c jsonb; w jsonb; uid uuid; sid uuid; stids uuid[]; k int; d date; t timestamptz; bid uuid; ser uuid;
begin
{"" if ONLY else '''delete from public.shops where slug like 'demo-%';
delete from auth.users where email like 'demo%@arasta.invalid' or email like 'ornek%@ajando.invalid';'''}
for x in select * from jsonb_array_elements(j->'s') loop
  uid := ('de000000-0000-4000-8000-' || lpad(x->>0, 12, '0'))::uuid;
  insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values (uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ornek' || lpad(x->>0, 2, '0') || '@ajando.invalid', '{{"provider":"email","providers":["email"]}}', '{{}}', now(), now(), '', '', '', '') on conflict do nothing;
  insert into public.shops (owner_id, name, slug, category, district, address, lat, lng, photos, hours, slot_minutes, is_active, reviewed_at, accepting)
  values (uid, x->>2, 'demo-' || (x->>1), x->>3, x->>4, (x->>5) || ' (örnek adres)', (x->>6)::float8, (x->>7)::float8,
    array['/demo/' || (x->>1) || '-1.jpg', '/demo/' || (x->>1) || '-2.jpg'], j->'h'->((x->>8)::int), 30, true, now(), true) returning id into sid;
  stids := '{{}}';
  for w in select * from jsonb_array_elements(x->9) loop
    insert into public.staff (shop_id, name, title) values (sid, split_part(w #>> '{{}}', '|', 1), split_part(w #>> '{{}}', '|', 2)) returning id into uid;
    stids := stids || uid;
  end loop;
  for sv in select * from jsonb_array_elements(x->10) loop
    for k in 1 .. array_length(stids, 1) loop
      if jsonb_array_length(sv) < 5 or (sv->4) @> to_jsonb(k - 1) then
        insert into public.services (staff_id, shop_id, name, price, duration, price_from) values (stids[k], sid, sv->>0, (sv->>1)::int, (sv->>2)::int, (sv->>3)::int = 1);
      end if;
    end loop;
  end loop;
  for c in select * from jsonb_array_elements(x->11) loop
    ser := gen_random_uuid();
    d := (now() at time zone 'Europe/Istanbul')::date + 1;
    while extract(dow from d)::int <> (c->>1)::int loop d := d + 1; end loop;
    for k in 0 .. 7 loop
      t := ((d + k * 7) + (c->>2)::time) at time zone 'Europe/Istanbul';
      begin
        insert into public.appointments (shop_id, staff_id, service_name, customer_name, starts_at, ends_at, kind, source, status)
        values (sid, stids[(c->>6)::int + 1], c->>0, 'Grup dersi', t, t + make_interval(mins => (c->>3)::int), 'block', 'barber', 'confirmed') returning id into bid;
        insert into public.classes (shop_id, staff_id, title, starts_at, ends_at, capacity, price, block_id, series_id)
        values (sid, stids[(c->>6)::int + 1], c->>0, t, t + make_interval(mins => (c->>3)::int), (c->>4)::int, (c->>5)::int, bid, ser);
      exception when exclusion_violation then null;
      end;
    end loop;
  end loop;
end loop;
end $$;
update public.shops set is_active = true, reviewed_at = now(), accepting = true where slug like 'demo-%';
update public.shops set mobile = true, travel_kmh = 30, service_areas = array['Ümitköy', 'Çayyolu', 'Etimesgut', 'Eryaman', 'Batıkent', 'Bahçelievler', 'Emek', 'Çankaya'],
  work_photos = array['/demo/is/once-sonra-dis.jpg', '/demo/is/once-sonra-koltuk.jpg', '/demo/is/once-sonra-motor.jpg', '/demo/is/is-basinda.jpg'] where slug = 'demo-kopuk-mobil';
update public.shops set mobile = true, travel_kmh = 30, service_areas = array['Keçiören', 'Pursaklar', 'Yenimahalle', 'Ulus', 'Kızılay', 'Mamak'],
  work_photos = array['/demo/is/once-sonra-dis.jpg', '/demo/is/once-sonra-koltuk.jpg'] where slug = 'demo-su-damlasi-mobil';
update public.services sv set photo = '/demo/cicek/' || m.k || '.jpg' from (values ('Tek kırmızı gül', 'gul-tek'), ('5''li gül buketi', 'gul-5'), ('11''li gül buketi', 'gul-11'), ('21''li gül buketi', 'gul-21'), ('50 gül demeti', 'gul-50'), ('Kutuda güller', 'kutu-gul'), ('Aranjman (vazoda)', 'aranjman'), ('Papatya buketi', 'papatya'), ('Ayçiçeği buketi', 'aycicegi'), ('Lale buketi', 'lale'), ('Lilyum buketi', 'lilyum'), ('Gerbera buketi', 'gerbera'), ('Karışık mevsim buketi', 'karisik'), ('Orkide (saksıda, çift dal)', 'orkide'), ('Sukulent / kaktüs', 'sukulent'), ('Çiçek + çikolata', 'cikolata')) m(n, k), public.shops s where s.id = sv.shop_id and s.slug like 'demo-%' and s.category = 'cicek' and sv.name = m.n;
select 'Örnek işletmeler hazır: ' || count(*) || ' işletme yayında' as sonuc from public.shops where slug like 'demo-%' and is_active;
"""
open('/tmp/demo-cicek.sql' if ONLY else '../kurulum/demo-ekle.txt','w').write("-- Örnek işletmeler (Aralık 2026 Ankara fiyatlarıyla). Gerçek değildir; uygulamada 'Örnek işletme' diye işaretlenir.\n"+sql)
print(len(sql.encode()))
