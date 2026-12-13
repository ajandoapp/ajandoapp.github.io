"""Örnek (demo) işletmeler: her türden 2-3 işletme, Aralık 2026 Ankara fiyatlarıyla.
Çıktı: kurulum/demo-ekle.txt ve kurulum/demo-sil.txt. Görseller: araclar/ornek-gorsel.js
Bunlar gerçek işletme değildir; uygulamada "Örnek işletme" diye işaretlenir, Google'a gönderilmez.
"""
import json, os, random

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
random.seed(7)

PLACES = {
    'Kızılay': (39.9208, 32.8541), 'Çankaya': (39.9035, 32.8597), 'Tunalı': (39.9055, 32.8607), 'Dikmen': (39.8755, 32.8408),
    'Bahçelievler': (39.9186, 32.8228), 'Emek': (39.9265, 32.8176), 'Ulus': (39.9417, 32.8547), 'Keçiören': (39.9707, 32.8636),
    'Yenimahalle': (39.965, 32.81), 'Batıkent': (39.968, 32.731), 'Etimesgut': (39.947, 32.669), 'Eryaman': (39.979, 32.633),
    'Sincan': (39.969, 32.582), 'Çayyolu': (39.8866, 32.6841), 'Ümitköy': (39.888, 32.705), 'Mamak': (39.925, 32.92),
    'Gölbaşı': (39.788, 32.806), 'Pursaklar': (40.039, 32.9),
}
H_WEEK = {'0': None, **{str(d): ['09:00', '20:00'] for d in range(1, 7)}}
H_SALON = {'0': None, **{str(d): ['10:00', '20:00'] for d in range(1, 7)}}
H_LONG = {'0': ['11:00', '19:00'], **{str(d): ['09:00', '21:00'] for d in range(1, 7)}}
H_CLINIC = {'0': None, '6': ['10:00', '16:00'], **{str(d): ['09:00', '19:00'] for d in range(1, 6)}}
H_STUDIO = {'0': ['10:00', '16:00'], **{str(d): ['08:00', '22:00'] for d in range(1, 7)}}

# (slug, ad, tür, semt, adres, saatler, personel[(ad, unvan)], hizmetler[(ad, fiyat, süre, 'den mi)], dersler[(ad, gün, saat, süre, kişi, fiyat, eğitmen sırası)])
SHOPS = [
    ('demo-makas-ustura', 'Makas & Ustura', 'berber', 'Kızılay', 'Meşrutiyet Cd. yakını', H_WEEK,
     [('Hakan', 'Usta'), ('Emre', 'Usta'), ('Yusuf', 'Kalfa')],
     [('Saç', 550, 30, 0), ('Sakal', 300, 20, 0), ('Saç + sakal', 800, 45, 0), ('Çocuk tıraşı (12 yaş altı)', 400, 25, 0),
      ('Yıkama + fön', 200, 15, 0), ('Cilt bakımı', 600, 40, 0, [0, 1]), ('Damat tıraşı', 2800, 90, 0, [0])], []),
    ('demo-sinekkaydi', 'Sinekkaydı Berber', 'berber', 'Keçiören', 'Fatih Cd. üzeri', H_WEEK,
     [('Murat', 'Usta'), ('Kerem', 'Usta')],
     [('Saç', 400, 30, 0), ('Sakal', 250, 20, 0), ('Saç + sakal', 600, 45, 0), ('Çocuk tıraşı (12 yaş altı)', 300, 25, 0),
      ('Sakal boyama', 350, 30, 0), ('Kaş alma', 150, 10, 0)], []),
    ('demo-tas-bina-barber', 'Taş Bina Barber', 'berber', 'Çayyolu', 'Prof. Dr. Ahmet Taner Kışlalı Cd.', H_LONG,
     [('Can', 'Barber'), ('Onur', 'Barber'), ('Arda', 'Barber')],
     [('Saç', 700, 40, 0), ('Sakal', 400, 25, 0), ('Saç + sakal', 1000, 60, 0), ('Saç boyama', 1200, 60, 1),
      ('Keratin bakımı', 2000, 90, 1), ('Bakım paketi (saç + sakal + maske)', 1400, 75, 0)], []),

    ('demo-isil-kuafor', 'Işıl Kuaför', 'kuafor', 'Bahçelievler', '7. Cadde çevresi', H_SALON,
     [('Işıl', 'Kuaför'), ('Merve', 'Kuaför'), ('Gizem', 'Manikürist')],
     [('Fön', 450, 30, 0, [0, 1]), ('Kesim + fön', 1100, 60, 0, [0, 1]), ('Saç kesimi', 800, 45, 0, [0, 1]), ('Saç boyama (dip)', 1400, 90, 1, [0, 1]),
      ('Saç boyama (tüm saç)', 2300, 120, 1, [0, 1]), ('Balyaj', 4500, 180, 1, [0]), ('Keratin bakımı', 3500, 150, 1, [0, 1]),
      ('Manikür', 450, 40, 0, [2]), ('Kalıcı oje', 600, 60, 0, [2]), ('Topuz', 1200, 60, 0, [0, 1])], []),
    ('demo-mavi-sac-tasarim', 'Mavi Saç Tasarım', 'kuafor', 'Eryaman', 'Eryaman 4. Etap çarşı', H_SALON,
     [('Derya', 'Kuaför'), ('Selin', 'Kuaför')],
     [('Fön', 400, 30, 0), ('Kesim + fön', 900, 60, 0), ('Maşa / dalga', 600, 45, 0), ('Saç boyama (dip)', 1200, 90, 1),
      ('Ombre', 3800, 180, 1), ('Brezilya fönü', 3000, 150, 1), ('Kaş alma', 200, 15, 0), ('Gelin başı', 6000, 120, 0)], []),

    ('demo-lavanta-guzellik', 'Lavanta Güzellik', 'guzellik', 'Tunalı', 'Tunalı Hilmi Cd. civarı', H_SALON,
     [('Zeynep', 'Uzman'), ('Ece', 'Uzman')],
     [('Cilt bakımı', 1200, 60, 0, [0]), ('Hydrafacial', 2000, 60, 0, [0]), ('Kaş dizaynı', 350, 30, 0, [1]), ('Kirpik lifting', 1000, 60, 0, [1]),
      ('İpek kirpik', 1500, 90, 0, [1]), ('Manikür', 450, 40, 0, [1]), ('Protez tırnak', 1200, 90, 0, [1]), ('Ağda (bacak)', 500, 40, 0, [0])],
     [('Kendi makyajını yap atölyesi', 6, '14:00', 120, 8, 750, 0)]),
    ('demo-nar-cicegi', 'Nar Çiçeği Güzellik', 'guzellik', 'Batıkent', 'Kent Koop çarşısı', H_SALON,
     [('Gamze', 'Uzman'), ('Burcu', 'Uzman')],
     [('Cilt bakımı', 1000, 60, 0), ('Akne bakımı', 1100, 60, 0), ('Kaş alma', 200, 15, 0), ('Kaş laminasyonu', 800, 45, 0),
      ('Kalıcı oje', 550, 60, 0), ('Pedikür', 550, 50, 0), ('Ağda (tüm vücut)', 1500, 90, 0)], []),
    ('demo-isik-lazer', 'Işık Lazer Epilasyon', 'guzellik', 'Kızılay', 'Atatürk Bulvarı üzeri, 3. kat', H_LONG,
     [('Aslı', 'Lazer uzmanı'), ('Tuğba', 'Lazer uzmanı'), ('Mert', 'Lazer uzmanı')],
     [('Lazer epilasyon (koltuk altı)', 600, 15, 0), ('Lazer epilasyon (yüz)', 600, 20, 0), ('Lazer epilasyon (bikini)', 900, 20, 0),
      ('Lazer epilasyon (tüm bacak)', 1800, 45, 0), ('Lazer epilasyon (tüm vücut)', 3500, 90, 1),
      ('Erkek lazer (sırt + omuz)', 1600, 40, 0), ('Ücretsiz cilt analizi', 0, 15, 0)], []),
    ('demo-puruzsuz-lazer', 'Pürüzsüz Lazer Merkezi', 'guzellik', 'Etimesgut', 'İstasyon Cd. yakını', H_SALON,
     [('Elif', 'Lazer uzmanı'), ('Sena', 'Lazer uzmanı')],
     [('Lazer epilasyon (koltuk altı)', 500, 15, 0), ('Lazer epilasyon (kol)', 1000, 30, 0), ('Lazer epilasyon (tüm bacak)', 1500, 45, 0),
      ('Lazer epilasyon (tüm vücut)', 3000, 90, 1), ('Buz lazer deneme seansı', 250, 15, 0)], []),

    ('demo-lotus-spa', 'Lotus Spa', 'spa', 'Çankaya', 'Kavaklıdere tarafı', H_STUDIO,
     [('Elif', 'Terapist'), ('Burak', 'Terapist'), ('Ayşe', 'Terapist')],
     [('Klasik masaj (60 dk)', 1500, 60, 0), ('Aromaterapi masajı', 1800, 60, 0), ('Derin doku masajı', 2000, 60, 0),
      ('Sıcak taş masajı', 2200, 75, 0), ('Refleksoloji', 1000, 45, 0), ('Kese köpük', 800, 30, 0), ('Hamam paketi', 2500, 90, 0)],
     [('Nefes ve esneme (grup)', 3, '19:00', 60, 10, 400, 0)]),
    ('demo-bambu-masaj', 'Bambu Masaj Salonu', 'spa', 'Yenimahalle', 'Ragıp Tüzün Cd.', H_STUDIO,
     [('Deniz', 'Terapist'), ('Ufuk', 'Terapist')],
     [('Klasik masaj (60 dk)', 1300, 60, 0), ('Klasik masaj (90 dk)', 1800, 90, 0), ('Thai masajı', 1700, 60, 0),
      ('Bali masajı', 1600, 60, 0), ('Çift masajı', 2800, 60, 0)], []),

    ('demo-denge-pilates', 'Denge Pilates Stüdyo', 'pilates', 'Ümitköy', 'Galleria yakını', H_STUDIO,
     [('Selin', 'Eğitmen'), ('Kerem', 'Eğitmen'), ('Duygu', 'Fizyoterapist')],
     [('Reformer pilates (birebir)', 1500, 50, 0, [0, 1]), ('Reformer pilates (düet)', 1000, 50, 0, [0, 1]), ('Deneme dersi', 400, 50, 0, [0, 1]),
      ('Hamile pilatesi', 1200, 50, 0, [2]), ('Mat pilates', 500, 50, 0, [2]), ('Klinik pilates (bel-boyun)', 1400, 50, 0, [2])],
     [('Reformer grup', 1, '19:00', 50, 6, 650, 0), ('Reformer grup', 3, '19:00', 50, 6, 650, 0), ('Reformer grup (sabah)', 6, '10:00', 50, 6, 650, 1),
      ('Mat pilates', 2, '18:30', 50, 10, 450, 2), ('Mat pilates', 4, '18:30', 50, 10, 450, 2)]),
    ('demo-nefes-yoga', 'Nefes Yoga & Pilates', 'pilates', 'Bahçelievler', 'Aşkabat Cd. yakını', H_STUDIO,
     [('Ceren', 'Yoga eğitmeni'), ('Melis', 'Pilates eğitmeni')],
     [('Yoga (birebir)', 1300, 60, 0, [0]), ('Meditasyon', 300, 45, 0, [0]), ('Reformer pilates (birebir)', 1400, 50, 0, [1]), ('Fonksiyonel antrenman', 1000, 50, 0, [1])],
     [('Yoga akış (grup)', 1, '18:00', 60, 12, 400, 0), ('Yoga akış (grup)', 4, '18:00', 60, 12, 400, 0), ('Reformer grup', 2, '19:30', 50, 5, 600, 1),
      ('Hafta sonu yin yoga', 0, '11:00', 75, 12, 450, 0)]),

    ('demo-dengeli-beslenme', 'Dyt. Ayşe Kaya Beslenme', 'saglik', 'Çankaya', 'Kennedy Cd. üzeri', H_CLINIC,
     [('Dyt. Ayşe Kaya', 'Diyetisyen'), ('Dyt. Can Ak', 'Diyetisyen')],
     [('Diyetisyen ilk görüşme', 1500, 45, 0), ('Diyetisyen kontrol', 800, 20, 0), ('Online diyet görüşmesi', 900, 30, 0),
      ('Vücut analizi', 300, 15, 0)],
     [('Sağlıklı beslenme atölyesi', 6, '11:00', 90, 12, 300, 0)]),
    ('demo-hareket-fizyo', 'Hareket Fizyoterapi & Danışmanlık', 'saglik', 'Keçiören', 'Etlik Cd.', H_CLINIC,
     [('Fzt. Burak Er', 'Fizyoterapist'), ('Uzm. Psk. Deniz Ay', 'Psikolog')],
     [('Fizyoterapi seansı', 1500, 45, 0, [0]), ('Manuel terapi', 1600, 45, 0, [0]), ('Kinesyo bantlama', 500, 20, 0, [0]),
      ('Psikolojik danışmanlık', 2500, 50, 0, [1]), ('Online görüşme', 2200, 50, 0, [1])],
     [('Bel-boyun egzersiz grubu', 2, '18:00', 60, 8, 500, 0)]),

    ('demo-murekkep-tattoo', 'Mürekkep Tattoo', 'dovme', 'Tunalı', 'Bestekar Sk. civarı', H_LONG,
     [('Barış', 'Dövme sanatçısı'), ('Ece', 'Piercing uzmanı')],
     [('Küçük dövme (5 cm\'ye kadar)', 2500, 60, 1, [0]), ('Orta boy dövme', 6000, 120, 1, [0]), ('Büyük dövme (seans)', 9000, 180, 1, [0]),
      ('Yazı dövme', 2000, 60, 1), ('Tasarım görüşmesi', 0, 30, 0, [0]), ('Kulak piercing', 800, 15, 0, [1]), ('Burun piercing', 900, 15, 0, [1])], []),
    ('demo-siyah-cizgi', 'Siyah Çizgi Dövme', 'dovme', 'Mamak', 'Tıp Fakültesi Cd.', H_LONG,
     [('Deniz', 'Dövme sanatçısı'), ('Kaan', 'Dövme sanatçısı')],
     [('Küçük dövme (5 cm\'ye kadar)', 2000, 60, 1), ('Orta boy dövme', 5000, 120, 1), ('Dövme kapatma', 6000, 120, 1),
      ('Rötuş', 800, 30, 0), ('Dövme silme (lazer)', 1500, 30, 1)], []),

    ('demo-pati-veteriner', 'Pati Veteriner Kliniği', 'pet', 'Dikmen', 'Dikmen Cd. üzeri', H_CLINIC,
     [('Vet. Hek. Ali Yıldız', 'Veteriner hekim'), ('Gamze', 'Pet kuaför')],
     [('Muayene', 800, 20, 0, [0]), ('Karma aşı', 1200, 15, 0, [0]), ('Kuduz aşısı', 900, 15, 0, [0]), ('İç-dış parazit', 700, 15, 0, [0]),
      ('Mikroçip', 600, 15, 0, [0]), ('Kedi tıraşı', 1500, 60, 1, [1]), ('Banyo + tarama', 900, 45, 1, [1]), ('Tırnak kesimi', 300, 15, 0, [1])], []),
    ('demo-mutlu-patiler', 'Mutlu Patiler Pet Kuaför', 'pet', 'Batıkent', 'Batı Sitesi', H_SALON,
     [('Seda', 'Pet kuaför'), ('Tolga', 'Pet kuaför')],
     [('Köpek tıraşı (küçük ırk)', 1500, 60, 0), ('Köpek tıraşı (büyük ırk)', 2500, 120, 1), ('Kedi tıraşı', 1400, 60, 1),
      ('Banyo + tarama', 800, 45, 1), ('Tırnak kesimi', 250, 15, 0)], []),

    ('demo-parlak-oto', 'Parlak Oto Yıkama', 'oto', 'Etimesgut', 'Ankara Cd. yan yol', H_LONG,
     [('Hasan', 'Usta'), ('Murat', 'Usta')],
     [('Dış yıkama', 300, 20, 0), ('İç dış yıkama', 500, 45, 0), ('Motor yıkama', 400, 30, 0), ('Detaylı iç temizlik', 2500, 120, 1),
      ('Koltuk yıkama', 3000, 120, 1), ('Pasta cila', 4000, 180, 1), ('Far temizliği', 800, 45, 0)], []),
    ('demo-kopuk-detailing', 'Köpük Detailing', 'oto', 'Çayyolu', 'Alacaatlı yolu', H_LONG,
     [('Serkan', 'Detailing uzmanı'), ('Emre', 'Usta')],
     [('İç dış yıkama', 650, 45, 0), ('Detaylı iç temizlik', 3000, 120, 1, [0]), ('Seramik kaplama', 12000, 240, 1, [0]),
      ('Pasta cila', 4500, 180, 1, [0]), ('Lastik değişimi', 500, 30, 0, [1])], []),

    ('demo-kare-akademi', 'Kare Akademi Özel Ders', 'ders', 'Kızılay', 'Ziya Gökalp Cd.', H_STUDIO,
     [('Ayşe (Matematik)', 'Öğretmen'), ('Mehmet (Fen)', 'Öğretmen'), ('Zeynep (İngilizce)', 'Öğretmen')],
     [('Deneme dersi', 0, 40, 0), ('Birebir ders (60 dk)', 1000, 60, 0), ('Birebir ders (90 dk)', 1400, 90, 0, [0, 1]),
      ('Online ders', 800, 60, 0), ('LGS hazırlık', 1200, 60, 0, [0, 1]), ('YKS hazırlık', 1500, 60, 0, [0, 1]), ('IELTS / YDS hazırlık', 1300, 60, 0, [2])],
     [('LGS matematik grubu', 2, '17:00', 90, 8, 450, 0), ('LGS matematik grubu', 4, '17:00', 90, 8, 450, 0),
      ('YKS fen grubu', 6, '10:00', 120, 8, 550, 1), ('İngilizce konuşma kulübü', 3, '19:00', 60, 10, 350, 2)]),
    ('demo-nota-muzik', 'Nota Müzik ve Sanat', 'ders', 'Keçiören', 'Kalaba Cd.', H_STUDIO,
     [('Elif', 'Piyano öğretmeni'), ('Okan', 'Gitar öğretmeni'), ('Sevgi', 'Resim öğretmeni')],
     [('Piyano dersi', 900, 45, 0, [0]), ('Gitar dersi', 850, 45, 0, [1]), ('Resim dersi', 800, 60, 0, [2]), ('Deneme dersi', 0, 40, 0)],
     [('Çocuk resim atölyesi', 6, '11:00', 90, 10, 400, 2), ('Gitar başlangıç grubu', 5, '18:30', 60, 6, 450, 1)]),
    ('demo-lale-cicekcilik', 'Lale Çiçekçilik', 'cicek', 'Kızılay', 'Sakarya Cd. girişi', H_LONG,
     [('Elif', 'Florist'), ('Murat', 'Kurye')],
     [('Tek kırmızı gül', 150, 15, 0, [0]), ("5'li gül buketi", 600, 30, 0, [0]), ("11'li gül buketi", 900, 30, 0, [0]), ("21'li gül buketi", 1450, 30, 0, [0]),
      ('50 gül demeti', 2950, 45, 0, [0]), ('Kutuda güller', 1700, 30, 0, [0]), ('Papatya buketi', 750, 30, 0, [0]), ('Lilyum buketi', 900, 30, 0, [0]),
      ('Karışık mevsim buketi', 850, 30, 0, [0]), ('Orkide (saksıda, çift dal)', 1250, 15, 0, [0]), ('Çiçek + çikolata', 1100, 30, 0, [0])], []),
    ('demo-papatya-cicek-evi', 'Papatya Çiçek Evi', 'cicek', 'Bahçelievler', '7. Cadde, köşe başı', H_LONG,
     [('Selin', 'Florist'), ('Can', 'Kurye')],
     [("5'li gül buketi", 570, 30, 0, [0]), ("11'li gül buketi", 850, 30, 0, [0]), ('Ayçiçeği buketi', 800, 30, 0, [0]), ('Lale buketi', 950, 30, 0, [0]),
      ('Gerbera buketi', 550, 30, 0, [0]), ('Papatya buketi', 700, 30, 0, [0]), ('Aranjman (vazoda)', 1300, 45, 1, [0]), ('Orkide (saksıda, çift dal)', 1150, 15, 0, [0]),
      ('Sukulent / kaktüs', 450, 15, 0, [0]), ('Kutuda güller', 1600, 30, 0, [0])], []),
    ('demo-kopuk-mobil', 'Köpük Mobil Oto Yıkama', 'oto', 'Ümitköy', 'Adrese hizmet (merkez Ümitköy)', H_LONG,
     [('Serkan', 'Mobil ekip 1'), ('Emre', 'Mobil ekip 2')],
     [('Mobil iç dış yıkama (adrese)', 650, 60, 0), ('Mobil dış yıkama (susuz)', 450, 40, 0), ('Mobil detaylı iç temizlik', 2800, 150, 1),
      ('Mobil koltuk ve döşeme yıkama', 2500, 120, 1), ('Mobil buharlı motor temizliği', 700, 45, 0), ('Mobil pasta cila', 4000, 180, 1)], []),
    ('demo-su-damlasi-mobil', 'Su Damlası Mobil Yıkama', 'oto', 'Keçiören', 'Adrese hizmet (merkez Keçiören)', H_LONG,
     [('Hakan', 'Mobil ekip')],
     [('Mobil iç dış yıkama (adrese)', 600, 60, 0), ('Mobil dış yıkama (susuz)', 400, 40, 0), ('Mobil detaylı iç temizlik', 2500, 150, 1),
      ('Mobil koltuk ve döşeme yıkama', 2200, 120, 1)], []),
]

def q(s):
    return "'" + str(s).replace("'", "''") + "'"

def main():
    out = []
    out.append("-- Örnek işletmeler (Aralık 2026 Ankara fiyatlarıyla). Gerçek değildir; uygulamada 'Örnek işletme' diye işaretlenir.")
    out.append("delete from public.shops where slug like 'demo-%';")
    out.append("delete from auth.users where email like 'demo%@arasta.invalid' or email like 'ornek%@ajando.invalid';")
    for i, s in enumerate(SHOPS, 1):
        uid = f"de000000-0000-4000-8000-{i:012d}"
        out.append(f"insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change) values ('{uid}', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ornek{i:02d}@ajando.invalid', '{{\"provider\":\"email\",\"providers\":[\"email\"]}}'::jsonb, '{{}}'::jsonb, now(), now(), '', '', '', '') on conflict do nothing;")
    rows = []
    for i, (slug, name, cat, dist, addr, hours, staff, svcs, classes) in enumerate(SHOPS, 1):
        uid = f"de000000-0000-4000-8000-{i:012d}"
        lat, lng = PLACES[dist]
        lat += random.uniform(-0.006, 0.006); lng += random.uniform(-0.006, 0.006)
        photos = '{' + f'/demo/{slug[5:]}-1.jpg,/demo/{slug[5:]}-2.jpg' + '}'
        rows.append(f"({q(uid)}, {q(name)}, {q(slug)}, {q(cat)}, {q(dist)}, {q(addr + ' (örnek adres)')}, {lat:.5f}, {lng:.5f}, {q(photos)}, {q(json.dumps(hours))}::jsonb, 30)")
    out.append("insert into public.shops (owner_id, name, slug, category, district, address, lat, lng, photos, hours, slot_minutes) values\n" + ',\n'.join(rows) + ';')
    out.append("update public.shops set is_active = true, reviewed_at = now(), accepting = true where slug like 'demo-%';")
    st_rows, sv_rows, cl = [], [], []
    for slug, name, cat, dist, addr, hours, staff, svcs, classes in SHOPS:
        for nm, title in staff:
            st_rows.append(f"({q(slug)}, {q(nm)}, {q(title)})")
        for sv in svcs:
            sn, price, dur, frm = sv[:4]
            who = sv[4] if len(sv) > 4 else range(len(staff))
            for w in who:
                sv_rows.append(f"({q(slug)}, {q(staff[w][0])}, {q(sn)}, {price}, {dur}, {'true' if frm else 'false'})")
        for (title, dow, tm, dur, cap, price, who) in classes:
            cl.append((slug, title, dow, tm, dur, cap, price, staff[who][0]))
    out.append("insert into public.staff (shop_id, name, title) select s.id, v.n, v.t from (values\n" + ',\n'.join(st_rows) + ") v(slug, n, t) join public.shops s on s.slug = v.slug;")
    out.append("insert into public.services (staff_id, shop_id, name, price, duration, price_from) select st.id, s.id, v.n, v.p, v.d, v.f from (values\n" + ',\n'.join(sv_rows) +
               ") v(slug, who, n, p, d, f) join public.shops s on s.slug = v.slug join public.staff st on st.shop_id = s.id and st.name = v.who;")
    # Grup dersleri: önümüzdeki 8 hafta, her hafta aynı gün ve saatte
    cl_rows = ',\n'.join(f"({q(c[0])}, {q(c[1])}, {c[2]}, {q(c[3])}, {c[4]}, {c[5]}, {c[6]}, {q(c[7])})" for c in cl)
    out.append(f"""do $$
declare r record; d date; t timestamptz; bid uuid; ser uuid; i int;
begin
  for r in select v.*, s.id as shop_id, st.id as staff_id from (values
{cl_rows}
  ) v(slug, title, dow, tm, dur, cap, price, who) join public.shops s on s.slug = v.slug join public.staff st on st.shop_id = s.id and st.name = v.who
  loop
    ser := gen_random_uuid();
    d := (now() at time zone 'Europe/Istanbul')::date + 1;
    while extract(dow from d)::int <> r.dow loop d := d + 1; end loop;
    for i in 0 .. 7 loop
      t := ((d + i * 7) + r.tm::time) at time zone 'Europe/Istanbul';
      begin
        insert into public.appointments (shop_id, staff_id, service_name, customer_name, starts_at, ends_at, kind, source, status)
        values (r.shop_id, r.staff_id, r.title, 'Grup dersi', t, t + make_interval(mins => r.dur), 'block', 'barber', 'confirmed') returning id into bid;
        insert into public.classes (shop_id, staff_id, title, starts_at, ends_at, capacity, price, block_id, series_id)
        values (r.shop_id, r.staff_id, r.title, t, t + make_interval(mins => r.dur), r.cap, r.price, bid, ser);
      exception when exclusion_violation then null;
      end;
    end loop;
  end loop;
end $$;""")
    out.append("select 'Örnek işletmeler hazır: ' || count(*) || ' işletme yayında' as sonuc from public.shops where slug like 'demo-%' and is_active;")
    open(os.path.join(ROOT, 'kurulum', 'demo-ekle.txt'), 'w').write('\n'.join(out) + '\n')
    open(os.path.join(ROOT, 'kurulum', 'demo-sil.txt'), 'w').write(
        "delete from public.shops where slug like 'demo-%';\n"
        "delete from auth.users where email like 'demo%@arasta.invalid' or email like 'ornek%@ajando.invalid';\n"
        "select 'Örnek işletmeler silindi' as sonuc;\n")
    json.dump([{'slug': s[0][5:], 'name': s[1], 'cat': s[2]} for s in SHOPS], open('/tmp/ornekler.json', 'w'), ensure_ascii=False)
    print(len(SHOPS), 'işletme,', len(st_rows), 'personel,', len(sv_rows), 'hizmet satırı,', len(cl), 'ders serisi')

main()
