'use strict';
(function () {
  // ===================================================================
  // Temel yardımcılar
  // ===================================================================
  const CFG = window.RANDEVU_CONFIG || {};
  // Aynı koddan iki uygulama: müşteri (site kökü) ve işletme (/isletme/)
  const BIZ = document.documentElement.dataset.app === 'isletme';
  const APP = BIZ ? 'Ayırtsana İşletme' : (CFG.appName || 'Ayırtsana');
  const ROOT = BIZ ? '../' : '';
  const TZ = 'Europe/Istanbul';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TL = (n) => `${Number(n || 0).toLocaleString('tr-TR')} ₺`;
  // "...'den başlayan" fiyat (saç uzunluğuna, bölgeye göre değişen hizmetler)
  const TLf = (v) => (v && v.price_from ? `${TL(v.price)}'den` : v && v.price === 0 ? 'Ücretsiz' : TL(v ? v.price : 0));

  // İşletme türleri: berber, kuaför, güzellik, spa, pilates, sağlık, dövme, veteriner, oto, ders. Ekrandaki kelimeler türe göre değişir.
  const CATS = {
    berber: {
      key: 'berber', label: 'Berber', plural: 'Berberler', icon: '💈', find: 'Berber bul',
      shop: 'dükkan', Shop: 'Dükkan', ShopGen: 'Dükkanın', ShopAcc: 'Dükkanı', shopAccPoss: 'dükkanını', shopPossLoc: 'dükkanında', shopAcc: 'dükkanı', shopGen: 'dükkanın', shopLoc: 'dükkanda', shopDat: 'dükkana', shopAbl: 'dükkandan', ShopPossDat: 'Dükkanına',
      pro: 'usta', Pro: 'Usta', pros: 'ustalar', Pros: 'Ustalar', proAcc: 'ustayı', proDat: 'ustaya', ProDat: 'Ustaya', proAbl: 'ustadan', proGen: 'ustanın', ProGen: 'Ustanın', prosDat: 'ustalara', prosPoss: 'ustaların', ProsPoss: 'Ustaların', prosAcc: 'ustalarını', ProsAcc: 'Ustalarını', proPossDat: 'ustana',
      title: 'Usta', crewPh: 'Örn. Kemal, Emre, Yusuf', notePh: 'Örn. Sakal kısa, ense düz', custNotePh: 'Örn. 2 numara, sakal kısa',
      svcEx: 'saç, sakal ve cilt bakımı', reqPh: 'Örn. Yanlar 2 numara, üstü makasla biraz alınsın', bye: 'İyi tıraşlar!', photoTip: 'Dükkanın içi, koltuklar ve yaptığın kesimler iyi sonuç verir.', mainPrice: 'Saç fiyatı',
    },
    kuafor: {
      key: 'kuafor', label: 'Kadın kuaförü', plural: 'Kadın kuaförleri', icon: '✂️', find: 'Kuaför bul',
      shop: 'salon', Shop: 'Salon', ShopGen: 'Salonun', ShopAcc: 'Salonu', shopAccPoss: 'salonunu', shopPossLoc: 'salonunda', shopAcc: 'salonu', shopGen: 'salonun', shopLoc: 'salonda', shopDat: 'salona', shopAbl: 'salondan', ShopPossDat: 'Salonuna',
      pro: 'kuaför', Pro: 'Kuaför', pros: 'kuaförler', Pros: 'Kuaförler', proAcc: 'kuaförü', proDat: 'kuaföre', ProDat: 'Kuaföre', proAbl: 'kuaförden', proGen: 'kuaförün', ProGen: 'Kuaförün', prosDat: 'kuaförlere', prosPoss: 'kuaförlerin', ProsPoss: 'Kuaförlerin', prosAcc: 'kuaförlerini', ProsAcc: 'Kuaförlerini', proPossDat: 'kuaförüne',
      title: 'Kuaför', crewPh: 'Örn. Ayşe, Merve, Elif', notePh: 'Örn. Uçlardan 2 cm, fön düz', custNotePh: 'Örn. Boya 7.1, hassas saç derisi',
      svcEx: 'kesim, fön ve manikür', reqPh: 'Örn. Uçlardan 3 cm, katlı kesim, fön düz', bye: 'Görüşmek üzere!', photoTip: 'Salonun içi, çalışma alanı ve yaptığın saç modelleri, renkler iyi sonuç verir.', mainPrice: 'Fön fiyatı',
    },
    guzellik: {
      key: 'guzellik', label: 'Güzellik salonu', plural: 'Güzellik salonları', icon: '✨', find: 'Güzellik salonu bul',
      shop: 'salon', Shop: 'Salon', ShopGen: 'Salonun', ShopAcc: 'Salonu', shopAccPoss: 'salonunu', shopPossLoc: 'salonunda', shopAcc: 'salonu', shopGen: 'salonun', shopLoc: 'salonda', shopDat: 'salona', shopAbl: 'salondan', ShopPossDat: 'Salonuna',
      pro: 'uzman', Pro: 'Uzman', pros: 'uzmanlar', Pros: 'Uzmanlar', proAcc: 'uzmanı', proDat: 'uzmana', ProDat: 'Uzmana', proAbl: 'uzmandan', proGen: 'uzmanın', ProGen: 'Uzmanın', prosDat: 'uzmanlara', prosPoss: 'uzmanların', ProsPoss: 'Uzmanların', prosAcc: 'uzmanlarını', ProsAcc: 'Uzmanlarını', proPossDat: 'uzmanına',
      title: 'Uzman', crewPh: 'Örn. Zeynep, Derya, Selin', notePh: 'Örn. Hassas cilt, ilk seans', custNotePh: 'Örn. Hassas cilt, lazer 4. seans',
      svcEx: 'cilt bakımı, kaş ve manikür', reqPh: 'Örn. Hassas cilt, ilk seansım', bye: 'Görüşmek üzere!', photoTip: 'Salonun içi, bakım odaları ve yaptığın işlerin önce/sonra fotoğrafları iyi sonuç verir.', mainPrice: 'Başlangıç fiyatı',
    },
  };
  // Diğer türler: kelime çekimleri (Türkçe ekler) hazır kalıplardan
  const SHOPW = {
    salon: CATS.kuafor,
    studyo: { shop: 'stüdyo', Shop: 'Stüdyo', ShopGen: 'Stüdyonun', ShopAcc: 'Stüdyoyu', shopAccPoss: 'stüdyonu', shopPossLoc: 'stüdyonda', shopAcc: 'stüdyoyu', shopGen: 'stüdyonun', shopLoc: 'stüdyoda', shopDat: 'stüdyoya', shopAbl: 'stüdyodan', ShopPossDat: 'Stüdyona' },
    klinik: { shop: 'klinik', Shop: 'Klinik', ShopGen: 'Kliniğin', ShopAcc: 'Kliniği', shopAccPoss: 'kliniğini', shopPossLoc: 'kliniğinde', shopAcc: 'kliniği', shopGen: 'kliniğin', shopLoc: 'klinikte', shopDat: 'kliniğe', shopAbl: 'klinikten', ShopPossDat: 'Kliniğine' },
    isletme: { shop: 'işletme', Shop: 'İşletme', ShopGen: 'İşletmenin', ShopAcc: 'İşletmeyi', shopAccPoss: 'işletmeni', shopPossLoc: 'işletmende', shopAcc: 'işletmeyi', shopGen: 'işletmenin', shopLoc: 'işletmede', shopDat: 'işletmeye', shopAbl: 'işletmeden', ShopPossDat: 'İşletmene' },
    kurs: { shop: 'kurs', Shop: 'Kurs', ShopGen: 'Kursun', ShopAcc: 'Kursu', shopAccPoss: 'kursunu', shopPossLoc: 'kursunda', shopAcc: 'kursu', shopGen: 'kursun', shopLoc: 'kursta', shopDat: 'kursa', shopAbl: 'kurstan', ShopPossDat: 'Kursuna' },
  };
  const SHOP_KEYS = ['shop', 'Shop', 'ShopGen', 'ShopAcc', 'shopAccPoss', 'shopPossLoc', 'shopAcc', 'shopGen', 'shopLoc', 'shopDat', 'shopAbl', 'ShopPossDat'];
  // Meslek adının çekimleri: [yalın, belirtme, yönelme, ayrılma, ilgi, çoğul kök]
  const proW = (b, acc, dat, abl, gen, possDat) => {
    const up = (x) => x.charAt(0).toLocaleUpperCase('tr-TR') + x.slice(1);
    const pl = /[aıou][^aeıioöuü]*$/.test(b) ? `${b}lar` : `${b}ler`;
    const plV = pl.endsWith('lar') ? 'ı' : 'i';
    return {
      pro: b, Pro: up(b), pros: pl, Pros: up(pl), proAcc: acc, proDat: dat, ProDat: up(dat), proAbl: abl, proGen: gen, ProGen: up(gen),
      prosDat: `${pl}${pl.endsWith('lar') ? 'a' : 'e'}`, prosPoss: `${pl}${plV}n`, ProsPoss: up(`${pl}${plV}n`), prosAcc: `${pl}${plV}n${plV}`, ProsAcc: up(`${pl}${plV}n${plV}`), title: up(b), proPossDat: possDat,
    };
  };
  const capTr = (x) => x.charAt(0).toLocaleUpperCase('tr-TR') + x.slice(1);
  const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
  const addCat = (key, base, shopW, pro, extra) => { CATS[key] = { key, ...pick(shopW, SHOP_KEYS), ...pro, ...base, ...extra }; };
  const USTA = pick(CATS.berber, ['pro', 'Pro', 'pros', 'Pros', 'proAcc', 'proDat', 'ProDat', 'proAbl', 'proGen', 'ProGen', 'prosDat', 'prosPoss', 'ProsPoss', 'prosAcc', 'ProsAcc', 'title', 'proPossDat']);
  const UZMAN = pick(CATS.guzellik, Object.keys(USTA));
  addCat('spa', { label: 'Masaj ve spa', plural: 'Masaj ve spa salonları', icon: '💆', find: 'Masaj ve spa bul' }, SHOPW.salon,
    proW('terapist', 'terapisti', 'terapiste', 'terapistten', 'terapistin', 'terapistine'),
    { crewPh: 'Örn. Elif, Burcu, Can', notePh: 'Örn. Bel ağrısı, sert masaj sevmiyor', custNotePh: 'Örn. Bel fıtığı, orta sertlik', svcEx: 'masaj, spa ve kese köpük',
      reqPh: 'Örn. Sırt ağrım var, orta sertlik', bye: 'İyi dinlenmeler!', photoTip: 'Masaj odaları, spa alanı ve ortamın huzurunu gösteren fotoğraflar iyi sonuç verir.', mainPrice: 'Başlangıç fiyatı' });
  addCat('pilates', { label: 'Pilates ve yoga', plural: 'Pilates ve yoga stüdyoları', icon: '🧘', find: 'Stüdyo bul' }, SHOPW.studyo,
    proW('eğitmen', 'eğitmeni', 'eğitmene', 'eğitmenden', 'eğitmenin', 'eğitmenine'),
    { crewPh: 'Örn. Selin, Duygu, Kerem', notePh: 'Örn. Bel fıtığı, başlangıç seviyesi', custNotePh: 'Örn. Diz sakatlığı, orta seviye', svcEx: 'reformer, mat pilates ve yoga',
      reqPh: 'Örn. İlk dersim, belimde fıtık var', bye: 'İyi dersler!', photoTip: 'Stüdyonun içi, aletler ve ders anları iyi sonuç verir.', mainPrice: 'Ders fiyatı' });
  addCat('saglik', { label: 'Sağlık ve danışmanlık', plural: 'Sağlık ve danışmanlık', icon: '🩺', find: 'Uzman bul' }, SHOPW.klinik, UZMAN,
    { crewPh: 'Örn. Dyt. Ayşe Kaya, Uzm. Psk. Mert Can', notePh: 'Örn. Kontrol görüşmesi', custNotePh: 'Örn. 3. kontrol', svcEx: 'diyetisyen, psikolog ve fizyoterapi',
      reqPh: 'Örn. İlk görüşmem, online olabilir mi?', bye: 'Sağlıklı günler!', photoTip: 'Bekleme alanı, görüşme odası ve tabelanın fotoğrafları güven verir.', mainPrice: 'Seans fiyatı' });
  addCat('dovme', { label: 'Dövme ve piercing', plural: 'Dövme ve piercing stüdyoları', icon: '🎨', find: 'Dövme stüdyosu bul' }, SHOPW.studyo,
    proW('sanatçı', 'sanatçıyı', 'sanatçıya', 'sanatçıdan', 'sanatçının', 'sanatçına'),
    { crewPh: 'Örn. Barış, Ece, Deniz', notePh: 'Örn. Bilek içi, siyah-gri', custNotePh: 'Örn. Sol kol, 2. seans', svcEx: 'dövme, piercing ve tasarım',
      reqPh: 'Örn. Bilek içine 5 cm yazı, örnek fotoğrafım var', bye: 'Görüşmek üzere!', photoTip: 'Yaptığın dövmeler ve stüdyonun temizliğini gösteren fotoğraflar iyi sonuç verir.', mainPrice: 'Başlangıç fiyatı' });
  addCat('pet', { label: 'Veteriner ve pet kuaför', plural: 'Veteriner ve pet kuaförler', icon: '🐾', find: 'Veteriner bul' }, SHOPW.klinik, UZMAN,
    { crewPh: 'Örn. Vet. Hek. Ali, Gamze', notePh: 'Örn. Golden, 4 yaş, aşı kontrolü', custNotePh: 'Örn. Kedi Pamuk, kısırlaştırılmış', svcEx: 'muayene, aşı ve pet kuaför',
      reqPh: 'Örn. Kedim Pamuk, 3 yaş, karma aşı', bye: 'Can dostuna sevgiler!', photoTip: 'Klinik, muayene odası ve mutlu dostların fotoğrafları iyi sonuç verir.', mainPrice: 'Muayene fiyatı' });
  addCat('oto', { label: 'Oto yıkama ve bakım', plural: 'Oto yıkama ve bakım', icon: '🚗', find: 'Oto yıkama bul' }, SHOPW.isletme, USTA,
    { crewPh: 'Örn. Hasan, Murat, Emre', notePh: 'Örn. Beyaz Clio, iç detay', custNotePh: 'Örn. 06 ABC 123, seramik kaplama', svcEx: 'iç dış yıkama, detaylı temizlik ve bakım',
      reqPh: 'Örn. 06 ABC 123, koltuklarda leke var', bye: 'İyi yolculuklar!', photoTip: 'Yıkama alanı ve önce/sonra araç fotoğrafları iyi sonuç verir.', mainPrice: 'Yıkama fiyatı' });
  addCat('ders', { label: 'Özel ders ve kurs', plural: 'Özel ders ve kurslar', icon: '📚', find: 'Öğretmen bul' }, SHOPW.kurs,
    proW('öğretmen', 'öğretmeni', 'öğretmene', 'öğretmenden', 'öğretmenin', 'öğretmenine'),
    { crewPh: 'Örn. Ayşe (Matematik), Mehmet (İngilizce)', notePh: 'Örn. 8. sınıf, LGS hazırlık', custNotePh: 'Örn. 11. sınıf, türev konusu', svcEx: 'birebir ders, grup dersi ve deneme dersi',
      reqPh: 'Örn. 8. sınıf, matematikte kesirler', bye: 'İyi dersler!', photoTip: 'Sınıf ya da çalışma ortamının fotoğrafları iyi sonuç verir.', mainPrice: 'Ders fiyatı' });
  addCat('cicek', { label: 'Çiçekçi', plural: 'Çiçekçiler', icon: '💐', find: 'Çiçekçi bul', order: true }, CATS.berber,
    proW('florist', 'floristi', 'floriste', 'floristten', 'floristin', 'floristine'),
    { crewPh: 'Örn. Elif, Murat', notePh: 'Örn. Pembe tonları seviyor', custNotePh: 'Örn. Annesine her yıl orkide', svcEx: 'buket, gül, orkide ve çikolata',
      reqPh: 'Örn. Pembe tonlar olsun, kurdele beyaz', bye: 'Güzel günlerde kullanın!', photoTip: 'Hazırladığın buketlerin ve vitrinin fotoğrafları çok iyi sonuç verir. Her ürüne de fotoğraf ekle, müşteri gözüyle seçer.', mainPrice: 'Buket fiyatı' });
  const NAME_PH = { cicek: 'Örn. Lale Çiçekçilik', berber: 'Örn. Makas & Ustura', kuafor: 'Örn. Işıl Kuaför', guzellik: 'Örn. Lavanta Güzellik', spa: 'Örn. Lotus Spa', pilates: 'Örn. Denge Pilates',
    saglik: 'Örn. Dyt. Ayşe Kaya Beslenme', dovme: 'Örn. Mürekkep Tattoo', pet: 'Örn. Pati Veteriner Kliniği', oto: 'Örn. Parlak Oto Yıkama', ders: 'Örn. Kare Matematik Kursu' };
  // "'den" yazan fiyatın neden değiştiği, türe göre
  const FROM_WHY = { berber: 'saç uzunluğuna ya da işin detayına', kuafor: 'saç uzunluğuna ya da işin detayına', guzellik: 'bölgeye ya da seans sayısına',
    spa: 'süreye ya da pakete', pilates: 'pakete ya da seviyeye', saglik: 'görüşmenin kapsamına', dovme: 'boyuta ve detaya', pet: 'dostunun boyuna ve tüyüne',
    oto: 'aracın boyuna ve kirine', ders: 'seviyeye ve süreye', cicek: 'boyuta ve mevsime' };
  Object.values(CATS).forEach((c) => { c.fromWhy = FROM_WHY[c.key] || 'işin detayına'; });
  // Sipariş alan türlerde (çiçekçi) "boş saat" yerine teslim dili
  Object.values(CATS).forEach((c) => Object.assign(c, c.order
    ? { soonSort: 'En erken teslim', todayF: 'Bugün teslim edebilen', firstFree: 'İlk teslim saati', firstFreeShort: 'İlk teslim', full7: 'Önümüzdeki 7 gün teslim saati yok' }
    : { soonSort: 'En erken boş saat', todayF: 'Bugün boş saati var', firstFree: 'İlk boş saat', firstFreeShort: 'İlk boş', full7: 'Önümüzdeki 7 gün dolu' }));
  const catOf = (c) => CATS[c] || CATS.berber;
  // İşletme uygulamasında: kendi işletmenin türü
  const Wm = () => catOf(S.my && S.my.shop && S.my.shop.category);
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: TZ });
  const addDays = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const dowOf = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();
  const dLabel = (d, o) => new Date(`${d}T12:00:00Z`).toLocaleDateString('tr-TR', { timeZone: 'UTC', ...o });
  const longDay = (d) => dLabel(d, { weekday: 'long', day: 'numeric', month: 'long' });
  const relDay = (d) => (d === today() ? 'Bugün' : d === addDays(today(), 1) ? 'Yarın' : longDay(d));
  const hm = (iso) => new Date(iso).toLocaleTimeString('tr-TR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
  const dateOf = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: TZ });
  const at = (d, t) => new Date(`${d}T${t}:00+03:00`);
  const nowHM = () => new Date().toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const normPhone = (p) => { const d = String(p || '').replace(/\D/g, '').slice(-10); return /^5\d{9}$/.test(d) ? d : null; };
  // Dükkan telefonu sabit hat da olabilir (0312 ...)
  const normAnyPhone = (p) => { const d = String(p || '').replace(/\D/g, '').slice(-10); return /^[2-5]\d{9}$/.test(d) ? d : null; };
  const fmtPhone = (d) => (d && d.length === 10 ? `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}` : d || '');
  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch { return def; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* özel pencere */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* yok say */ } },
  };
  const siteUrl = () => location.origin + location.pathname;
  // Müşterinin açacağı adres (site kökü) ve berberlerin uygulaması
  const custUrl = () => location.origin + location.pathname.replace(/isletme\/(index\.html)?$/, '').replace(/index\.html$/, '');
  const bizUrl = () => `${custUrl()}isletme/`;
  const shopLink = (slug) => `${custUrl()}#/b/${slug}`;
  const waLink = (phone, text) => `https://wa.me/${phone ? `90${phone}` : ''}?text=${encodeURIComponent(text)}`;
  const mapsLink = (s) => (s.lat != null && s.lng != null
    ? `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([s.name, s.address, s.district, s.city].filter(Boolean).join(' '))}`);
  const igLink = (h) => `https://instagram.com/${encodeURIComponent(String(h).replace(/^@/, '').trim())}`;
  const slugify = (s) => s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'dukkan';
  const rand4 = () => Math.random().toString(36).slice(2, 6).padEnd(4, '0');
  const km = (a, b) => {
    const r = (x) => (x * Math.PI) / 180;
    const dl = r(b[0] - a[0]); const dn = r(b[1] - a[1]);
    const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const avatar = (st, cls = '') => (st && st.photo
    ? `<img class="av ${cls}" src="${esc(api.photoUrl(st.photo))}" alt="" loading="lazy">`
    : `<span class="av ph ${cls}" aria-hidden="true">${esc(((st && st.name) || '?').trim()[0] || '?')}</span>`);
  // Çizgi ikonlar (24x24, renk metinden gelir)
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    heart: '<path d="M12 20.5s-7.5-4.4-9.2-9.1C1.6 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.9 1.3-1.8 2.9-2.9 4.9-2.9 3.5 0 5.5 3.5 4.3 6.9-1.7 4.7-9.2 9.1-9.2 9.1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4.1-6.5 8-6.5s7.2 2.5 8 6.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.3 3.2-5.5 6.5-5.5s5.9 2.2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.7 3.2 2.5 3.5 5.2"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10.5h18M16 15h2"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6z"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',
    gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12.5h18M12 8v13M12 8S10.5 3.5 8 3.5 5.5 6 7 7.2 12 8 12 8zm0 0s1.5-4.5 4-4.5 2.5 2.5 1 3.7S12 8 12 8z"/>',
    store: '<path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5V20h16V9.5M9.5 20v-6h5v6"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
    // İşletme türleri: renkli emoji kutusu yerine nötr rozet içinde tek çizgi ikon
    cat_berber: '<circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.4 8.1 20 17.5M8.4 15.9 20 6.5"/>',
    cat_kuafor: '<path d="M3.5 8.5h17v3.5h-17zM6 12v7M9.5 12v7M13 12v7M16.5 12v7M20 12v4.5"/>',
    cat_guzellik: '<path d="M11 3.5l1.7 4.8 4.8 1.7-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7z"/><path d="M18 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    cat_spa: '<path d="M5 20c0-8.5 5.5-15 15-15 0 9.5-6.5 15-15 15z"/><path d="M5 20l8-8"/>',
    cat_pilates: '<circle cx="12" cy="4.5" r="2"/><path d="M4 10.5l8-2 8 2M12 8.5v6l-4 6M12 14.5l4 6"/>',
    cat_saglik: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8v8M8 12h8"/>',
    cat_cicek: '<path d="M12 21v-8M12 13c-3.5 0-5.5-2.6-5.5-6.5L9 8l3-4.5L15 8l2.5-1.5c0 3.9-2 6.5-5.5 6.5zM12 18.5c-2.5 0-4.3-1.3-5-3.8M12 18.5c2.5 0 4.3-1.3 5-3.8"/>',
    cat_dovme: '<path d="M4 20l1-4L15.5 5.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/>',
    cat_pet: '<circle cx="6.5" cy="10.5" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="17.5" cy="10.5" r="1.8"/><path d="M8 17.5c0-2.6 1.8-4.8 4-4.8s4 2.2 4 4.8c0 1.8-1.5 2.5-4 2.5s-4-.7-4-2.5z"/>',
    cat_oto: '<path d="M4 16.5v-4.5l2-5h12l2 5v4.5zM4 16.5V19M20 16.5V19M4 12h16"/><path d="M7.5 14.3h.1M16.4 14.3h.1"/>',
    cat_ders: '<path d="M3 5.5c3-1.3 6-1.3 9 .5 3-1.8 6-1.8 9-.5V19c-3-1.3-6-1.3-9 .5-3-1.8-6-1.8-9-.5zM12 6v13.5"/>',
  };
  const svgI = (k, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[k] || ''}</svg>`;
  // Tür ikonu: çizgi ikonu varsa o, yoksa eski emoji
  const catIc = (c) => (ICONS[`cat_${c.key}`] ? svgI(`cat_${c.key}`) : c.icon);
  // Görsel iskeleti: .sk kutusu gri bekler, görsel gelince yumuşakça belirir
  const markImg = (img) => { img.classList.add('ld'); const box = img.closest('.sk'); if (box) box.classList.add('done'); };
  document.addEventListener('load', (e) => { if (e.target && e.target.tagName === 'IMG') markImg(e.target); }, true);
  document.addEventListener('error', (e) => { if (e.target && e.target.tagName === 'IMG') { const box = e.target.closest('.sk'); if (box) box.classList.add('done', 'err'); } }, true);
  const DOW_SHORT = { 1: 'Pzt', 2: 'Sal', 3: 'Çar', 4: 'Per', 5: 'Cum', 6: 'Cmt', 0: 'Paz' };
  const dayList = (days) => {
    const order = [1, 2, 3, 4, 5, 6, 0].filter((d) => (days || []).includes(d));
    if (order.length === 7) return 'Her gün';
    if (order.join() === '1,2,3,4,5') return 'Hafta içi';
    if (order.join() === '6,0') return 'Hafta sonu';
    return order.map((d) => DOW_SHORT[d]).join(', ');
  };
  const dealText = (r) => `${dayList(r.days)} ${r.from}–${r.to}: %${r.pct} indirim`;
  const nowOpen = (hours) => {
    const h = hours && hours[String(new Date().getDay())];
    if (!Array.isArray(h)) return false;
    const t = nowHM();
    return t >= h[0] && t < h[1];
  };
  // Supabase'de yeni sütun yoksa (kurulum parçası çalıştırılmadıysa) eski sorguyla devam et
  const getOr = (table, query, fallback) => api.get(table, query).catch((e) => { if (e.code === 'SETUP_MISSING') return api.get(table, fallback); throw e; });
  const CONTACTS = 'contacts' in navigator && typeof navigator.contacts.select === 'function';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
  const stamps = (n, t) => `<span class="stamps" role="img" aria-label="${t} damgadan ${n} tanesi dolu">${'●'.repeat(n)}${'○'.repeat(Math.max(0, t - n))}</span>`;
  const fmtKm = (k) => (k < 1 ? `${Math.round(k * 1000)} m` : `${k.toFixed(1).replace('.', ',')} km`);
  const DAYS = [['1', 'Pazartesi'], ['2', 'Salı'], ['3', 'Çarşamba'], ['4', 'Perşembe'], ['5', 'Cuma'], ['6', 'Cumartesi'], ['0', 'Pazar']];
  // Yaklaşık semt merkezleri (mesafe sıralaması için)
  const PLACES = {
    'Kızılay': [39.9208, 32.8541], 'Çankaya': [39.9035, 32.8597], 'Tunalı': [39.9055, 32.8607], 'Dikmen': [39.8755, 32.8408],
    'Bahçelievler': [39.9186, 32.8228], 'Emek': [39.9265, 32.8176], 'Ulus': [39.9417, 32.8547], 'Keçiören': [39.9707, 32.8636],
    'Yenimahalle': [39.965, 32.81], 'Batıkent': [39.968, 32.731], 'Etimesgut': [39.947, 32.669], 'Eryaman': [39.979, 32.633],
    'Sincan': [39.969, 32.582], 'Çayyolu': [39.8866, 32.6841], 'Ümitköy': [39.888, 32.705], 'Mamak': [39.925, 32.92],
    'Gölbaşı': [39.788, 32.806], 'Pursaklar': [40.039, 32.9],
  };
  const STATUS = { confirmed: 'Bekleniyor', completed: 'Geldi', cancelled: 'İptal', no_show: 'Gelmedi' };
  const MY_STATUS = { confirmed: 'Onaylı', completed: 'Tamamlandı', cancelled: 'İptal edildi', no_show: 'Gidilmedi' };

  // ===================================================================
  // Hatalar
  // ===================================================================
  class AppError extends Error { constructor(code, data) { super(code); this.code = code; this.data = data; } }
  const MSG = {
    IOS_INSTALL: 'iPhone\'da bildirim için önce Safari\'de Paylaş → Ana Ekrana Ekle de, sonra uygulamayı ana ekrandan aç.',
    PUSH_UNSUPPORTED: 'Bu tarayıcı bildirimleri desteklemiyor.',
    PUSH_DENIED: 'Bildirime izin verilmedi. Telefon ayarlarından izin verebilirsin.',
    TOO_MANY_CHANGES: 'Bu randevunun saatini en fazla 3 kez değiştirebilirsin. İşletmeyi arayabilirsin.',
    QUEUE_FULL: 'Sıra şu an çok kalabalık. Biraz sonra tekrar dene ya da içeriye sor.',
    NETWORK: 'İnternete bağlanılamadı. Bağlantını kontrol edip tekrar dene.',
    SLOT_TAKEN: 'Bu saat az önce doldu. Başka bir saat seç.',
    HOLD_EXPIRED: 'Saati tutma süren doldu. Saati yeniden seç.',
    NAME_INVALID: 'Adını en az 2 harf olacak şekilde yaz.',
    PHONE_INVALID: 'Cep telefonunu 05xx xxx xx xx şeklinde yaz.',
    SHOP_PHONE_INVALID: 'İşletme telefonunu 0xxx xxx xx xx şeklinde, alan koduyla yaz.',
    TOO_MANY: 'Bu işletmede zaten 3 yaklaşan randevun var. Yeni randevu için önce birini iptal et.',
    CANNOT_CANCEL: 'Bu randevu artık iptal edilemiyor. İşletmeyi arayabilirsin.',
    REVIEW_NOT_ALLOWED: 'Yorumu, işletme randevunu tamamlandı olarak işaretledikten sonra yazabilirsin.',
    ALREADY_REVIEWED: 'Bu randevu için zaten yorum yazdın.',
    REVIEW_INVALID: 'Yorumun 3 ile 500 karakter arasında olmalı.',
    RATING_INVALID: 'Puanı 1 ile 5 arasında seç.',
    DAY_INVALID: 'Geçmiş bir gün seçilemez.',
    SHOP_NOT_FOUND: 'Bu işletme bulunamadı. Link yanlış olabilir ya da işletme kapanmış olabilir.',
    STAFF_NOT_IN_SHOP: 'Seçilen çalışan bu işletmede değil. Sayfayı yenile.',
    SERVICE_NOT_FOR_STAFF: 'Seçilen hizmet bu personelde yok. Sayfayı yenile.',
    DUPLICATE: 'Bu kayıt zaten var.',
    FORBIDDEN: 'Bu işlem için yetkin yok. Çıkış yapıp tekrar giriş yap.',
    BAD_LOGIN: 'E-posta veya şifre hatalı.',
    EMAIL_TAKEN: 'Bu e-postayla zaten hesap var. "Giriş yap" sekmesini kullan.',
    WEAK_PASSWORD: 'Şifre en az 8 karakter olmalı.',
    EMAIL_NOT_CONFIRMED: 'E-postanı henüz doğrulamadın. Gelen kutundaki bağlantıya dokun.',
    RATE: 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.',
    AUTH: 'Oturumun sona erdi. Tekrar giriş yap.',
    NOT_AUTHENTICATED: 'Oturumun sona erdi. Tekrar giriş yap.',
    NOT_ADMIN: 'Bu ekran sadece yönetici içindir.',
    SETUP_MISSING: 'Kurulum eksik: veritabanının yeni parçası çalıştırılmamış. ajandoapp.github.io/kurulum sayfasında "Hepsini kopyala" ile çalıştır.',
    OWNER_NAME_INVALID: 'Adını ve soyadını yaz.',
    AREA_MISSING: 'Adrese gidiyorsan en az bir bölge seç.',
    DELIVERY_INVALID: 'Teslimat için alıcının adını ve açık adresini yaz.',
    DAY_DATE_MISSING: 'Bu gün için tarihi seç.',
    DAY_LIMIT: 'En fazla 30 gün ekleyebilirsin.',
    DAY_NOT_FOUND: 'Bu gün bulunamadı, sayfayı yenile.',
    ADDRESS_INVALID: 'Açık adresi yaz: mahalle, cadde ya da sokak ve kapı numarası.',
    TAX_INVALID: 'Vergi numarası 10 haneli olmalı. Bilmiyorsan boş bırak.',
    MAPS_INVALID: 'Harita bağlantısı https:// ile başlamalı. Bilmiyorsan boş bırak.',
    NOSHOW_BLOCKED: 'Bu numarayla online randevu alınamıyor: önceki randevulara gelinmemiş. Randevu için işletmeyi ara.',
    INVITE_INVALID: 'Davet kodu yanlış ya da süresi dolmuş. İşletme sahibinden yeni kod iste.',
    OWNS_SHOP: 'Bu hesabın kendi işletmesi var. Çalışan olarak katılmak için başka bir e-postayla kayıt ol.',
    NOT_ALLOWED: 'Bu işlem için yetkin yok.',
    UPLOAD: 'Fotoğraf yüklenemedi. JPG veya PNG bir fotoğraf seç.',
    CLASS_FULL: 'Bu derste yer kalmadı. Başka bir gün ya da saat seç.',
    ALREADY_BOOKED: 'Bu telefon numarasıyla bu derse zaten yazıldın.',
    CLASS_STARTED: 'Bu ders başladı ya da başlamak üzere. Başka bir ders seç.',
    CLASS_NOT_FOUND: 'Bu ders artık yok. Sayfayı yenile.',
    CLASS_INVALID: 'Ders bilgilerini kontrol et: ad en az 2 harf, kontenjan 2-200 kişi, saat ve süre dolu olmalı.',
    CASH_INVALID: 'Tutarı 0\'dan büyük bir sayı olarak yaz.',
    REVIEW_NOT_FOUND: 'Bu yorum artık yok. Sayfayı yenile.',
    REASON_INVALID: 'Bildirme nedenini seç.',
    UNKNOWN: 'Bir şeyler ters gitti. Tekrar dene.',
  };
  const KNOWN = ['SLOT_TAKEN', 'HOLD_EXPIRED', 'NAME_INVALID', 'PHONE_INVALID', 'TOO_MANY', 'CANNOT_CANCEL', 'REVIEW_NOT_ALLOWED',
    'ALREADY_REVIEWED', 'REVIEW_INVALID', 'RATING_INVALID', 'DAY_INVALID', 'SHOP_NOT_FOUND', 'STAFF_NOT_IN_SHOP', 'SERVICE_NOT_FOR_STAFF',
    'NOT_AUTHENTICATED', 'NOT_ADMIN', 'REVIEW_NOT_FOUND', 'REASON_INVALID', 'NOSHOW_BLOCKED', 'INVITE_INVALID', 'OWNS_SHOP', 'NOT_ALLOWED',
    'CLASS_FULL', 'ALREADY_BOOKED', 'CLASS_STARTED', 'CLASS_NOT_FOUND', 'CLASS_INVALID', 'CASH_INVALID', 'DELIVERY_INVALID', 'AREA_MISSING', 'ADDRESS_INVALID', 'DAY_DATE_MISSING', 'DAY_LIMIT', 'DAY_NOT_FOUND', 'CHECK_INVALID'];
  function codeOf(data, status) {
    const d = data && typeof data === 'object' ? data : {};
    const text = [d.message, d.msg, d.error_description, d.error, d.error_code, typeof data === 'string' ? data : ''].filter(Boolean).join(' ');
    const k = KNOWN.find((c) => text.includes(c));
    if (k) return k;
    if (d.code === '23P01') return 'SLOT_TAKEN';
    if (['PGRST202', 'PGRST204', 'PGRST205', '42703', '42P01', '42883'].includes(d.code)) return 'SETUP_MISSING';
    if (d.code === '23505') return 'DUPLICATE';
    if (d.code === '42501') return 'FORBIDDEN';
    if (/invalid_credentials|Invalid login/i.test(text)) return 'BAD_LOGIN';
    if (/already registered|user_already_exists|already been registered/i.test(text)) return 'EMAIL_TAKEN';
    if (/weak_password|Password should/i.test(text)) return 'WEAK_PASSWORD';
    if (/email_not_confirmed|Email not confirmed/i.test(text)) return 'EMAIL_NOT_CONFIRMED';
    if (status === 429 || /rate.?limit/i.test(text)) return 'RATE';
    if (status === 401 || /JWT|jwt expired/i.test(text)) return 'AUTH';
    if (status === 403) return 'FORBIDDEN';
    return 'UNKNOWN';
  }
  const msgOf = (e) => (e && MSG[e.code]) || MSG.UNKNOWN;

  // ===================================================================
  // Supabase istemcisi (kütüphanesiz, doğrudan REST)
  // ===================================================================
  // Üstteki berber direği şeridi, sunucuyla konuşulurken döner
  const loader = {
    n: 0, timer: 0, shownAt: 0, boot: true, // açılışta şerit sayfa ilk çizildiği andan itibaren döner (index.html)
    start() {
      if (this.n++ > 0) return;
      clearTimeout(this.timer);
      if (document.documentElement.classList.contains('loading')) return;
      this.timer = setTimeout(() => { this.shownAt = Date.now(); document.documentElement.classList.add('loading'); }, 100);
    },
    stop() {
      if (--this.n > 0) return;
      this.n = 0;
      if (this.boot) return;
      clearTimeout(this.timer);
      if (!document.documentElement.classList.contains('loading')) return;
      this.timer = setTimeout(() => { if (!this.n) document.documentElement.classList.remove('loading'); }, Math.max(0, 700 - (Date.now() - this.shownAt)));
    },
    booted() {
      this.boot = false;
      $('#main').removeAttribute('aria-busy');
      if (!this.n) document.documentElement.classList.remove('loading');
    },
  };
  const api = {
    base: String(CFG.supabaseUrl || '').replace(/\/+$/, ''),
    key: String(CFG.supabaseKey || ''),
    session: store.get('rv_session', null),
    refreshing: null,
    ready() { return /^https?:\/\//.test(this.base) && !/XXXX/.test(this.base) && this.key.length > 20 && !/BURAYA/.test(this.key); },
    setSession(s) {
      if (s && s.access_token) {
        const exp = s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600);
        this.session = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: exp, user: s.user || (this.session && this.session.user) || null };
        store.set('rv_session', this.session);
      } else {
        this.session = null;
        store.del('rv_session');
      }
    },
    async fresh() {
      const s = this.session;
      if (!s || !s.refresh_token || s.expires_at - 60 > Date.now() / 1000) return;
      if (!this.refreshing) {
        this.refreshing = (async () => {
          try {
            const d = await this.raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token }, anon: true });
            this.setSession(d);
          } catch (e) {
            if (e.code !== 'NETWORK') this.setSession(null);
          } finally { this.refreshing = null; }
        })();
      }
      await this.refreshing;
    },
    async raw(path, { method = 'GET', body, headers = {}, anon = false } = {}) {
      // Anahtar sadece apikey başlığında gider (yeni "publishable" anahtarlar Authorization'da kabul edilmez).
      // Authorization sadece berber giriş yaptıysa, onun oturum anahtarıyla gönderilir.
      const h = { apikey: this.key, ...headers };
      if (!anon && this.session) h.Authorization = `Bearer ${this.session.access_token}`;
      let payload;
      if (body instanceof Blob) payload = body;
      else if (body !== undefined) { payload = JSON.stringify(body); h['Content-Type'] = 'application/json'; }
      let res;
      let text;
      loader.start();
      try {
        try { res = await fetch(this.base + path, { method, headers: h, body: payload }); } catch { throw new AppError('NETWORK'); }
        text = await res.text();
      } finally { loader.stop(); }
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = text; }
      if (!res.ok) {
        const err = new AppError(codeOf(data, res.status), data);
        if (err.code === 'AUTH' && !anon && this.session) this.setSession(null);
        throw err;
      }
      return data;
    },
    async req(path, opts = {}) { if (!opts.anon) await this.fresh(); return this.raw(path, opts); },
    rpc(fn, args = {}) { return this.req(`/rest/v1/rpc/${fn}`, { method: 'POST', body: args }); },
    get(table, query) { return this.req(`/rest/v1/${table}?${query}`); },
    insert(table, rows) { return this.req(`/rest/v1/${table}`, { method: 'POST', body: rows, headers: { Prefer: 'return=representation' } }); },
    upsert(table, rows, conflict) {
      return this.req(`/rest/v1/${table}?on_conflict=${conflict}`, { method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=representation' } });
    },
    patch(table, filter, body) { return this.req(`/rest/v1/${table}?${filter}`, { method: 'PATCH', body, headers: { Prefer: 'return=representation' } }); },
    del(table, filter) { return this.req(`/rest/v1/${table}?${filter}`, { method: 'DELETE' }); },
    photoUrl(path) {
      if (/^(https:\/\/|\/)/.test(String(path))) return String(path); // sitedeki örnek fotoğraflar (test dükkanları)
      return `${this.base}/storage/v1/object/public/shop-photos/${String(path).split('/').map(encodeURIComponent).join('/')}`;
    },
    async upload(path, blob) {
      try {
        return await this.req(`/storage/v1/object/shop-photos/${path}`, { method: 'POST', body: blob, headers: { 'Content-Type': blob.type || 'image/jpeg', 'x-upsert': 'true' } });
      } catch (e) { throw e.code === 'NETWORK' || e.code === 'AUTH' ? e : new AppError('UPLOAD', e.data); }
    },
    removeFiles(paths) { return paths.length ? this.req('/storage/v1/object/shop-photos', { method: 'DELETE', body: { prefixes: paths } }) : Promise.resolve(); },
    async signIn(email, password) {
      const d = await this.raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password }, anon: true });
      this.setSession(d);
      return d;
    },
    async signUp(email, password, data) {
      const d = await this.raw(`/auth/v1/signup?redirect_to=${encodeURIComponent(siteUrl())}`, { method: 'POST', body: { email, password, data: data || {} }, anon: true });
      if (d && d.access_token) this.setSession(d);
      return d;
    },
    recover(email) { return this.raw(`/auth/v1/recover?redirect_to=${encodeURIComponent(siteUrl())}`, { method: 'POST', body: { email }, anon: true }); },
    setPassword(password) { return this.req('/auth/v1/user', { method: 'PUT', body: { password } }); },
    async signOut() { try { await this.req('/auth/v1/logout', { method: 'POST' }); } catch { /* yine de çık */ } this.setSession(null); },
    uid() { return (this.session && this.session.user && this.session.user.id) || null; },
  };
  const q = (v) => encodeURIComponent(v);

  // ===================================================================
  // Durum
  // ===================================================================
  const S = {
    route: null,
    disc: null, discAt: 0,
    sort: store.get('rv_sort', 'near'),
    filt: store.get('rv_filt', {}),
    view: store.get('rv_view', 'list'),
    loc: store.get('rv_loc', { name: 'Kızılay', c: PLACES['Kızılay'] }),
    search: '',
    // Ana sayfadaki tür filtresi ('' = hepsi). ?tur=kuafor ile gelen linkler doğrudan o türü açar.
    cat: (() => { try { const t = new URLSearchParams(location.search).get('tur'); if (t && CATS[t]) { store.set('rv_cat', t); return t; } } catch {} return store.get('rv_cat', ''); })(),
    // Tanıtım sayfasından ?tur=kuafor ile gelen işletme sahibinin kayıt formunda tür hazır seçili gelir
    tur: (() => { try { const t = new URLSearchParams(location.search).get('tur'); return CATS[t] ? t : ''; } catch { return ''; } })(),
    shops: {},          // slug -> {shop, staff, services, reviews, at}
    bk: { slug: null }, // randevu adımları
    mine: null,
    authTab: 'login',
    my: null,           // berber: {shop, staff, services, day, appts, walkins, waitlist, notes, reviews, custs}
    custSearch: '',
  };
  const favs = () => store.get('rv_fav', []);
  const isFav = (id) => favs().includes(id);
  const tokens = () => store.get('rv_tokens', []);

  // ===================================================================
  // Görünüm altyapısı
  // ===================================================================
  const main = $('#main');
  function toast(m, bad) {
    const t = $('#toast');
    t.textContent = m;
    t.className = bad ? 'bad on' : 'on';
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('on'), bad ? 5000 : 3200);
  }
  // Beklenmedik hataları hata takibine bildir (kullanıcı hataları ve bağlantı kopması hariç)
  const QUIET = ['NETWORK', 'SLOT_TAKEN', 'HOLD_EXPIRED', 'BAD_LOGIN', 'EMAIL_TAKEN', 'WEAK_PASSWORD', 'EMAIL_NOT_CONFIRMED', 'RATE', 'AUTH', 'NOSHOW_BLOCKED', 'INVITE_INVALID', 'DUPLICATE'];
  const report = (e, where) => {
    try {
      if (!window.Sentry || !Sentry.captureException) return;
      if (e instanceof AppError) {
        if (QUIET.includes(e.code) || MSG[e.code] && !['UNKNOWN', 'SETUP_MISSING', 'FORBIDDEN', 'NOT_ALLOWED'].includes(e.code)) return;
        Sentry.captureMessage(`${e.code}: ${where || ''}`, { level: 'warning', tags: { kod: e.code, yer: where || '' }, extra: { sunucu: e.data && (e.data.message || e.data.code) } });
      } else Sentry.captureException(e, { tags: { yer: where || '' } });
    } catch { /* takip çalışmazsa uygulamayı etkilemesin */ }
  };
  // Kullanım ölçümü: sadece ekran adı ve olay adı gider, formdaki bilgiler gitmez
  const FORM_EVENTS = { move: 'saat_degistirildi', queue: 'siraya_girdi', confirm: 'randevu_onaylandi', signup: 'berber_kayit', login: 'berber_giris', onboard: 'dukkan_olusturuldu', quick: 'berber_randevu_ekledi', 'add-appt': 'berber_randevu_ekledi', 'price-list': 'fiyat_listesi_kaydedildi', review: 'yorum_yazildi', waitlist: 'bekleme_listesi', 'staff-add': 'usta_eklendi', claim: 'usta_hesap_baglandi' };
  const track = (ev, props) => { try { if (window.posthog && posthog.__loaded) posthog.capture(ev, props || {}); } catch { /* ölçüm çalışmazsa uygulamayı etkilemesin */ } };
  let lastPv = '';
  const pageview = (r) => {
    if (!r) return;
    const key = `${r.name}/${r.tab || ''}/${r.slug || ''}/${r.step || ''}`;
    if (key === lastPv || !(window.posthog && posthog.__loaded)) return;
    lastPv = key;
    track('$pageview', { ekran: r.name, sekme: r.tab || null, adim: r.step || null });
  };
  window.addEventListener('olcum-hazir', () => pageview(S.route));
  const fail = (e) => { if (!(e instanceof AppError)) console.error(e); report(e, S.route && S.route.name); toast(msgOf(e), true); };

  function paint(html, { focus = false } = {}) {
    const ae = document.activeElement;
    let key = null;
    if (ae && main.contains(ae)) {
      if (ae.id) key = `#${CSS.escape(ae.id)}`;
      else if (ae.dataset.act) key = `[data-act="${CSS.escape(ae.dataset.act)}"][data-v="${CSS.escape(ae.dataset.v || '')}"]`;
    }
    main.innerHTML = html;
    $$('img', main).forEach((i) => { if (i.complete && i.naturalWidth) markImg(i); });
    if (focus) { const h = $('h1', main); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } return; }
    if (key) {
      const el = main.querySelector(key);
      if (el) {
        el.focus({ preventScroll: true });
        try { if (typeof el.value === 'string' && el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); } catch { /* bu alan türünde imleç yok */ }
      }
    }
  }

  const loading = (t = 'Yükleniyor…') => `<p class="mut" style="margin-top:24px">${esc(t)}</p>`;
  const errorBox = (e) => `<div class="card empty"><h1>Bir sorun çıktı</h1><p>${esc(msgOf(e))}</p>
    <button class="btn" data-act="reload">Tekrar dene</button></div>`;

  function parseRoute() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const p = h.split('/').filter(Boolean);
    if (p[0] === 'b' && p[1]) return p[2] === 'randevu' ? { name: 'book', slug: p[1] } : p[2] === 'sira' ? { name: 'queue', slug: p[1] } : { name: 'shop', slug: p[1] };
    if (p[0] === 'sira') return { name: 'queue', slug: null };
    if (p[0] === 'randevularim') return { name: 'mine' };
    if (p[0] === 'favoriler') return { name: 'favs' };
    if (p[0] === 'profil') return { name: 'profile' };
    if (p[0] === 'cicek') return { name: 'flowers' };
    if (p[0] === 'gunler') return { name: 'days', id: p[1] || null };
    if (p[0] === 'berber') return { name: 'barber', tab: p[1] || 'bugun' };
    if (BIZ) return { name: 'barber', tab: 'bugun' };
    return { name: 'discover' };
  }
  const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

  function setNav(r) {
    document.body.classList.toggle('in-flow', r.name === 'book');
    if (BIZ) { bizNav(r); return; }
    const tab = { mine: 'mine', favs: 'favs', profile: 'profile', days: 'profile', barber: 'barber' }[r.name] || 'discover';
    $$('.tabs a').forEach((a) => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }
  // İşletme uygulamasında alt menü berberin bölümleridir; girişte ve usta hesabında gizlenir
  function bizNav(r) {
    const nav = $('.tabs');
    if (!nav) return;
    const owner = S.my && S.my.shop && !isStaff();
    nav.hidden = !owner;
    document.body.classList.toggle('no-tabs', !owner);
    if (!owner) return;
    const items = [['bugun', 'calendar', 'Randevular', '#/berber'], ['musteriler', 'users', 'Müşteriler', '#/berber/musteriler'], ['rapor', 'wallet', 'Kasa', '#/berber/rapor'], ['ayarlar', 'sliders', 'Ayarlar', '#/berber/ayarlar']];
    if (showClasses()) items.splice(1, 0, ['dersler', 'grid', 'Dersler', '#/berber/dersler']);
    if (S.my.isAdmin) items.push(['yonetim', 'shield', 'Yönetim', '#/berber/yonetim']);
    const html = items.map(([k, ic, label, href]) => `<a href="${href}" data-tab="${k}">${svgI(ic)}<span>${label}</span></a>`).join('');
    if (nav.dataset.sig !== html) { nav.innerHTML = html; nav.dataset.sig = html; }
    const cur = r.name === 'barber' ? r.tab : '';
    $$('a', nav).forEach((a) => { if (a.dataset.tab === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  let seq = 0;
  async function render({ force = false, retried = false, quiet = false } = {}) {
    const my = ++seq;
    const r = parseRoute();
    const changed = !S.route || S.route.name !== r.name || S.route.slug !== r.slug || S.route.tab !== r.tab;
    S.route = r;
    setNav(r);
    if (changed && r.name === 'book' && S.bk.done) S.bk.slug = null; // yeniden girişte temiz başla
    if (r.name !== 'book' && S.bk.hold) releaseHold();
    if (!api.ready()) { paint(notConfigured(), { focus: true }); return; }
    const slow = quiet ? 0 : setTimeout(() => { if (my === seq) { paint(loading()); document.title = APP; } }, 180);
    try {
      const html = await VIEWS[r.name](r, force || changed);
      clearTimeout(slow);
      if (my !== seq) return;
      paint(html, { focus: changed });
      if (changed) window.scrollTo(0, 0);
      after(r);
    } catch (e) {
      clearTimeout(slow);
      if (my !== seq) return;
      report(e, `ekran:${r.name}${r.tab ? `/${r.tab}` : ''}`);
      if (quiet) return; // arka plan eşitlemesi hata verirse ekrandakini bozma
      if (e.code === 'AUTH' && r.name === 'barber') { S.my = null; paint(authHtml(), { focus: true }); return; }
      // Süresi dolmuş berber oturumu müşteri sayfalarını bozmasın: oturumsuz bir kez daha dene
      if (e.code === 'AUTH' && !retried) { render({ force: true, retried: true }); return; }
      if (!(e instanceof AppError)) console.error(e);
      paint(errorBox(e), { focus: true });
    }
  }
  // Aramada sadece listeyi güncelle (klavye kapanmasın)
  function patchList(id) {
    const tpl = document.createElement('template');
    tpl.innerHTML = VIEWS_SYNC[S.route.name](S.route);
    const fresh = tpl.content.querySelector(`#${id}`);
    const cur = $(`#${id}`);
    if (fresh && cur) cur.innerHTML = fresh.innerHTML;
  }
  // Veri değişmeden yeniden çiz
  function redraw() { try { paint(VIEWS_SYNC[S.route.name](S.route)); after(S.route); } catch (e) { report(e, `cizim:${S.route.name}`); paint(errorBox(e)); } }

  // Harita (Leaflet + OpenStreetMap), sadece "Harita" seçilince yüklenir
  function loadAsset(tag, attrs) {
    return new Promise((res, rej) => {
      if (document.querySelector(`${tag}[${tag === 'script' ? 'src' : 'href'}="${attrs.src || attrs.href}"]`)) { res(); return; }
      const el = document.createElement(tag);
      Object.assign(el, attrs);
      el.onload = res; el.onerror = rej;
      document.head.appendChild(el);
    });
  }
  async function drawMap() {
    const box = $('#map');
    if (!box) return;
    try {
      await loadAsset('link', { rel: 'stylesheet', href: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css' });
      await loadAsset('script', { src: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js' });
    } catch {
      box.innerHTML = '<p class="mut" style="padding:16px">Harita yüklenemedi. İnternet bağlantını kontrol et ya da listeyi kullan.</p>';
      return;
    }
    if (!window.L || !$('#map')) return;
    box.innerHTML = '';
    const pts = (S.discList || []).filter((x) => x.lat != null && x.lng != null);
    const me = S.loc && S.loc.c;
    const map = window.L.map(box, { scrollWheelZoom: false }).setView(me || [39.92, 32.85], 12);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap katkıcıları' }).addTo(map);
    pts.forEach((x) => {
      window.L.marker([x.lat, x.lng], { title: x.name, alt: x.name }).addTo(map)
        .bindPopup(`<b>${esc(x.name)}</b><br>${x.next_free ? `${catOf(x.category).firstFreeShort}: ${esc(nextFreeLabel(x.next_free))}<br>` : ''}<a href="#/b/${esc(x.slug)}">Sayfayı aç</a>`);
    });
    if (me) window.L.circleMarker(me, { radius: 7, color: '#1F4E8C' }).addTo(map).bindTooltip('Konumun');
    if (pts.length > 1) map.fitBounds(pts.map((x) => [x.lat, x.lng]), { padding: [24, 24] });
  }
  function after(r) {
    pageview(r);
    clearInterval(after.qt);
    if (r.name === 'queue' && S.q && S.q.st && !S.q.st.called) after.qt = setInterval(() => { if (S.route && S.route.name === 'queue' && document.visibilityState === 'visible') render({ quiet: true }); }, 20000);
    if (r.name === 'barber' && S.my && S.my.shop && !S.pushAsked) { S.pushAsked = true; pushRefresh().then((c) => { if (c) redraw(); }).catch(() => {}); }
    if (BIZ) bizNav(r);
    if (S.scrollTo && r.name === 'barber' && r.tab === 'ayarlar') {
      const el = document.getElementById(S.scrollTo);
      if (el) {
        S.scrollTo = null;
        setTimeout(() => {
          el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
          el.classList.add('flash');
          setTimeout(() => el.classList.remove('flash'), 1800);
          const f = el.querySelector('h2'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
        }, 60);
      }
    }
    if (r.name === 'discover' && S.view === 'map') drawMap();
    // Seçili kategori hapı görünür kalsın (sayfa dikey kaymadan)
    const pills = r.name === 'discover' && $('.cat-pills');
    const on = pills && $('[aria-pressed="true"]', pills);
    if (on && (on.offsetLeft < pills.scrollLeft || on.offsetLeft + on.offsetWidth > pills.scrollLeft + pills.clientWidth)) pills.scrollLeft = on.offsetLeft - 16;
    document.body.classList.toggle('in-flow', r.name === 'book');
    document.title = r.name === 'discover' ? APP : `${(($('h1', main) || {}).textContent || '').trim()} | ${APP}`;
    if (r.name === 'barber' && r.tab === 'ayarlar') drawQr();
    tickHold();
  }

  function notConfigured() {
    return `<div class="card"><h1>Kurulum tamamlanmadı</h1>
      <p>Uygulamanın veritabanı bağlantısı henüz girilmedi. <b>config.js</b> dosyasına Supabase adresini ve anahtarını yaz.</p></div>`;
  }

  // ===================================================================
  // Müşteri: Keşfet
  // ===================================================================
  async function loadDiscover(force) {
    if (!S.disc || force || Date.now() - S.discAt > 60000) {
      S.disc = await api.rpc('discover_v5')
        .catch((e) => { if (e.code === 'SETUP_MISSING') return api.rpc('discover_v4'); throw e; })
        .catch((e) => { if (e.code === 'SETUP_MISSING') return api.rpc('discover_v3'); throw e; })
        .catch((e) => { if (e.code === 'SETUP_MISSING') return api.rpc('discover_v2'); throw e; })
        .catch((e) => { if (e.code === 'SETUP_MISSING') return api.rpc('discover'); throw e; });
      S.discAt = Date.now();
    }
  }
  function nextFreeLabel(iso) { const d = dateOf(iso); return `${relDay(d)} ${hm(iso)}`; }

  function discoverHtml() {
    const f = favs();
    const me = S.loc && S.loc.c;
    const term = S.search.trim().toLocaleLowerCase('tr');
    let list = (S.disc || []).map((x) => {
      const d = me && x.lat != null && x.lng != null ? km(me, [x.lat, x.lng]) : null;
      const inArea = !!(x.mobile && S.loc && (x.service_areas || []).includes(S.loc.name));
      return { ...x, km: x.mobile && inArea ? 0 : d, inArea, fav: f.includes(x.id) };
    });
    if (term) list = list.filter((x) => `${x.name} ${x.district} ${x.address} ${x.svc || ''}`.toLocaleLowerCase('tr').includes(term));
    const C = S.cat || '';
    const hasCat = (S.disc || []).some((x) => 'category' in x);
    if (C && hasCat) list = list.filter((x) => (x.category || 'berber') === C);
    const W = C ? catOf(C) : null;
    const F = S.filt || {};
    // Filtre düğmeleri sadece seçili türde (ve aramada) karşılığı varsa görünür; açık kalan filtre kapatılabilsin diye yine görünür
    const base = list;
    const has = (k, fn) => !!F[k] || base.some(fn);
    const rich = (S.disc || []).some((x) => 'hours' in x);
    const priceOf = (x) => (C && x.hair_price != null ? x.hair_price : x.min_price);
    if (F.open) list = list.filter((x) => nowOpen(x.hours));
    if (F.today) list = list.filter((x) => x.next_free && dateOf(x.next_free) === today());
    if (F.deal) list = list.filter((x) => x.off_peak);
    if (F.cls) list = list.filter((x) => x.has_classes);
    if (F.mob) list = list.filter((x) => x.mobile && (!S.loc || x.inArea));
    if (F.price === 'lt500') list = list.filter((x) => priceOf(x) != null && priceOf(x) < 500);
    if (F.price === 'mid') list = list.filter((x) => priceOf(x) != null && priceOf(x) >= 500 && priceOf(x) <= 800);
    if (F.price === 'gt800') list = list.filter((x) => priceOf(x) != null && priceOf(x) > 800);
    const byKm = (a, b) => (a.km == null) - (b.km == null) || (a.km || 0) - (b.km || 0);
    const bySoon = (a, b) => (a.next_free == null) - (b.next_free == null) || String(a.next_free).localeCompare(String(b.next_free)) || byKm(a, b);
    const byRate = (a, b) => (b.review_count ? Number(b.rating) : 0) - (a.review_count ? Number(a.rating) : 0) || (b.review_count || 0) - (a.review_count || 0) || byKm(a, b);
    const byPrice = (a, b) => (priceOf(a) == null) - (priceOf(b) == null) || (priceOf(a) || 0) - (priceOf(b) || 0) || byKm(a, b);
    list.sort((a, b) => (b.fav - a.fav) || (S.sort === 'soon' ? bySoon(a, b) : S.sort === 'rate' ? byRate(a, b) : S.sort === 'cheap' ? byPrice(a, b) : byKm(a, b)));
    // Örnek (demo) işletmeler gerçeklerle karışmasın: ayrı, kapalı bir bölümde dururlar
    const demos = list.filter(isDemo);
    const reals = list.filter((x) => !isDemo(x));
    S.discList = reals.length ? reals : list;
    const demoSec = demos.length ? `<details class="card demo-sec" ${reals.length ? '' : 'open'}><summary>Örnek işletmeler (${demos.length})</summary>
      <p class="hint">Bunlar uygulamayı denemen için konmuş örnek işletmeler. Buradan aldığın randevu gerçek bir işletmeye gitmez.</p>
      <ul class="plain shop-list">${demos.map(shopCard).join('')}</ul></details>` : '';
    const locOpts = Object.keys(PLACES).map((k) => `<option ${S.loc && S.loc.name === k ? 'selected' : ''}>${esc(k)}</option>`).join('');
    const mine = S.loc && !PLACES[S.loc.name] ? `<option selected>${esc(S.loc.name)}</option>` : '';
    const bizUser = !BIZ && api.session && api.session.access_token;
    // Kaç filtre açık: "Sırala ve filtrele" düğmesinde sayı olarak görünür
    const nF = ['open', 'today', 'deal', 'mob', 'cls'].filter((k) => F[k]).length + (F.price ? 1 : 0) + (S.view === 'map' ? 1 : 0);
    const term0 = S.search.trim().toLocaleLowerCase('tr');
    const quick = C ? (QUICK[C] || []).map((t) => `<button class="chip" aria-pressed="${term0 === t.toLocaleLowerCase('tr')}" data-act="quick" data-v="${esc(t)}">${esc(t)}</button>`).join('') : '';
    return `${bizUser ? `<aside class="card biz-cta biz-top"><p><b>İşletme hesabınla girişlisin.</b></p><p class="mut">İşletmeni artık ayrı uygulamadan yönetiyorsun: Ayırtsana İşletme. Açınca ana ekrana ekle.</p><a class="btn" href="isletme/#/berber">Ayırtsana İşletme'yi aç</a></aside>` : ''}<h1 class="home-h">${W ? W.find : 'Randevu al'}</h1>
    <div class="home-search"><label for="search" class="sr-only">İşletme ara</label>
    <input id="search" type="search" placeholder="${W ? `${W.label} ya da semt ara` : 'İşletme, hizmet ya da semt ara'}" value="${esc(S.search)}" autocomplete="off" enterkeyhint="search">
    <button class="srch-filt" data-act="filt-open" data-v="" aria-expanded="${!!S.filtOpen}" aria-controls="filt-panel" aria-label="Sırala, filtrele ya da haritada gör${nF ? `, ${nF} seçim açık` : ''}" title="Sırala ve filtrele">${svgI('sliders')}${nF ? `<span class="filt-n" aria-hidden="true">${nF}</span>` : ''}</button></div>
    ${hasCat ? catPillsHtml(C) : ''}
    <div class="home-tools">
      <label class="loc-pill">${svgI('pin')}<span class="sr-only">Konumun</span><select id="loc">${mine}${locOpts}</select></label>
      <button class="sm icon-btn" data-act="gps" data-v="" aria-label="Konumumu kullan" title="Konumumu kullan"><svg class="ic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/><circle cx="12" cy="12" r="7.5"/></svg></button>
    </div>
    <section class="card filt-panel" id="filt-panel" ${S.filtOpen ? '' : 'hidden'} aria-label="Sıralama ve filtreler">
    <h2 class="fp-h">Sırala</h2>
    <div class="chips" role="group" aria-label="Sıralama">
      <button class="chip" aria-pressed="${S.sort === 'near'}" data-act="sort" data-v="near">En yakın</button>
      <button class="chip" aria-pressed="${S.sort === 'soon'}" data-act="sort" data-v="soon">${W ? W.soonSort : 'En erken boş saat'}</button>
      <button class="chip" aria-pressed="${S.sort === 'rate'}" data-act="sort" data-v="rate">En yüksek puan</button>
      <button class="chip" aria-pressed="${S.sort === 'cheap'}" data-act="sort" data-v="cheap">En uygun fiyat</button>
    </div>
    <h2 class="fp-h">Filtrele</h2>
    <div class="chips" role="group" aria-label="Filtreler">
      ${rich ? `<button class="chip" aria-pressed="${!!F.open}" data-act="filt" data-v="open">Şu an açık</button>` : ''}
      <button class="chip" aria-pressed="${!!F.today}" data-act="filt" data-v="today">${W ? W.todayF : 'Bugün boş saati var'}</button>
      ${rich && has('deal', (x) => x.off_peak) ? `<button class="chip" aria-pressed="${!!F.deal}" data-act="filt" data-v="deal">İndirimli saat</button>` : ''}
      ${has('mob', (x) => x.mobile) ? `<button class="chip" aria-pressed="${!!F.mob}" data-act="filt" data-v="mob">🚐 Adrese gelenler</button>` : ''}
      ${has('cls', (x) => x.has_classes) ? `<button class="chip" aria-pressed="${!!F.cls}" data-act="filt" data-v="cls">Grup dersi var</button>` : ''}
    </div>
    ${rich ? `<label for="price-f">${W ? W.mainPrice : 'Başlangıç fiyatı'}</label><select id="price-f"><option value="">Hepsi</option><option value="lt500" ${F.price === 'lt500' ? 'selected' : ''}>500 ₺ altı</option><option value="mid" ${F.price === 'mid' ? 'selected' : ''}>500–800 ₺</option><option value="gt800" ${F.price === 'gt800' ? 'selected' : ''}>800 ₺ üstü</option></select>` : ''}
    ${quick ? `<h2 class="fp-h">Hızlı ara</h2><div class="chips" role="group" aria-label="Hızlı arama">${quick}</div>` : ''}
    <h2 class="fp-h">Görünüm</h2>
    <div class="chips" role="group" aria-label="Görünüm"><button class="chip" aria-pressed="${S.view !== 'map'}" data-act="view" data-v="list">Liste</button><button class="chip" aria-pressed="${S.view === 'map'}" data-act="view" data-v="map">Harita</button></div>
    <p class="hint">Konumun telefonundan dışarı gönderilmez; mesafe telefonda hesaplanır.${f.length ? ' Favorilerin listenin başında görünür.' : ''}</p>
    <button class="btn" data-act="filt-open" data-v="">Sonuçları göster</button>
    </section>
    ${C === 'cicek' ? `<div class="fl-promo"><a class="btn sec" href="#/cicek">Kime göndereceksin? Hızlı seç</a><a class="btn sec" href="#/gunler">Önemli günlerimi ekle</a></div>` : ''}
    ${S.view === 'map' ? '<div id="map" class="map" role="region" aria-label="İşletmeler haritada"><p class="mut" style="padding:16px">Harita yükleniyor…</p></div>' : ''}
    <h2 class="list-h">${W ? esc(W.plural) : 'Yakınındaki işletmeler'}</h2>
    <ul class="plain shop-list" id="shop-list" aria-live="polite">${reals.map(shopCard).join('') || (demos.length ? `<li class="card empty">${svgI('search', 'ic empty-ic')}<p><b>${term ? 'Aramana uyan gerçek işletme yok.' : W ? `Bu bölgede henüz gerçek ${W.label.toLocaleLowerCase('tr')} yok.` : 'Henüz gerçek işletme yok.'}</b> Aşağıdaki örneklerle uygulamayı deneyebilirsin.</p></li>` : '') || `<li class="card empty">${svgI('search', 'ic empty-ic')}<p><b>${term ? 'Aramana uyan yer yok.' : W ? `Bu bölgede henüz ${W.label.toLocaleLowerCase('tr')} yok.` : 'Henüz listede işletme yok.'}</b></p><p class="mut">İşletme sahibi misin? <a href="${ROOT}isletme/">Ayırtsana İşletme</a> ile ücretsiz ekle.</p></li>`}</ul>
    ${demoSec}
    <aside class="card biz-cta"><p><b>Randevuyla mı çalışıyorsun?</b></p><p class="mut">Berber, kuaför, klinik, stüdyo, oto yıkama… İşletmeni ekle, randevularını telefondan yönet. Ücretsiz.</p><a class="btn sec" href="isletme/">Ayırtsana İşletme'yi aç</a></aside>`;
  }
  // Tür seçici: seçili tür yokken kutucuk ızgarası, seçiliyken tek satır + "Değiştir"
  const CAT_SUB = {
    cicek: 'Buket, gül, orkide, adrese teslim', berber: 'Saç, sakal, cilt bakımı', kuafor: 'Fön, boya, kesim, topuz', guzellik: 'Cilt, tırnak, kirpik, lazer epilasyon',
    spa: 'Masaj, hamam, refleksoloji', pilates: 'Reformer, mat, yoga, grup dersi', saglik: 'Diyetisyen, fizyoterapi, psikolog',
    dovme: 'Dövme, piercing, silme', pet: 'Veteriner, aşı, pet kuaför', oto: 'Yıkama, detaylı temizlik, cila', ders: 'Özel ders, kurs, grup dersi',
  };
  const QUICK = { cicek: ['Gül', 'Buket', 'Orkide', 'Kutuda', 'Papatya'], guzellik: ['Lazer epilasyon', 'Cilt bakımı', 'Kirpik', 'Kalıcı oje'], pilates: ['Reformer', 'Yoga', 'Mat pilates'], saglik: ['Diyetisyen', 'Fizyoterapi', 'Psikolojik'], ders: ['LGS', 'YKS', 'Müzik', 'İngilizce'], pet: ['Aşı', 'Tıraş'], spa: ['Thai', 'Aromaterapi', 'Hamam'] };
  // Ana sayfa: yatay kaydırılan kategori hapları (Tümü + türler). Seçili hap koyu dolgulu.
  const PILL = { berber: 'Berber', kuafor: 'Kuaför', guzellik: 'Güzellik', oto: 'Detailing', spa: 'Masaj & Spa', pilates: 'Pilates & Yoga', saglik: 'Sağlık', pet: 'Veteriner', dovme: 'Dövme', ders: 'Ders & Kurs', cicek: 'Çiçekçi' };
  function catPillsHtml(C) {
    const n = (k) => (S.disc || []).filter((x) => (x.category || 'berber') === k).length;
    const keys = Object.keys(PILL).filter((k) => CATS[k] && (n(k) || C === k));
    const pill = (k, label) => `<button class="pill" aria-pressed="${(C || '') === k}" data-act="cat" data-v="${k}">${esc(label)}</button>`;
    return `<div class="cat-pills" role="group" aria-label="Kategori">${pill('', 'Tümü')}${keys.map((k) => pill(k, PILL[k])).join('')}</div>`;
  }
  function catPickerHtml(C) {
    const n = (k) => (S.disc || []).filter((x) => (x.category || 'berber') === k).length;
    const cats = Object.values(CATS);
    if (C && !S.catOpen) {
      const W = catOf(C);
      const term = S.search.trim().toLocaleLowerCase('tr');
      const quick = (QUICK[C] || []).map((t) => `<button class="chip sm-chip" aria-pressed="${term === t.toLocaleLowerCase('tr')}" data-act="quick" data-v="${esc(t)}">${esc(t)}</button>`).join('');
      return `<div class="cat-bar cat-${C}"><span class="cat-ic" aria-hidden="true">${catIc(W)}</span><span class="cat-bar-tx"><b>${W.label}</b><small>${n(C)} yer · ${CAT_SUB[C] || ''}</small></span><button class="sm" data-act="cat-open" data-v="">Değiştir</button></div>
      ${quick ? `<div class="chips quick-chips" role="group" aria-label="Hızlı arama">${quick}</div>` : ''}
      ${C === 'cicek' ? `<div class="fl-promo"><a class="btn" href="#/cicek">💐 Kime göndereceksin? Hızlı seç</a><a class="btn sec" href="#/gunler">🎁 Önemli günlerimi ekle</a></div>` : ''}`;
    }
    const tile = (c) => `<button class="cat-tile cat-${c.key}" aria-pressed="${C === c.key}" data-act="cat" data-v="${c.key}"><span class="cat-ic" aria-hidden="true">${catIc(c)}</span><b>${c.label}</b><small>${n(c.key) ? `${n(c.key)} yer · ` : ''}${CAT_SUB[c.key] || ''}</small></button>`;
    return `<section class="cat-grid-wrap" aria-label="İşletme türü"><p class="cat-q">Ne arıyorsun?</p>
      <div class="cat-grid">${cats.map(tile).join('')}</div>
      ${C ? '<button class="linkish" data-act="cat" data-v="">Tüm türleri listele</button>' : ''}</section>`;
  }
  const isDemo = (x) => /^demo-/.test(x.slug || '');
  // İşletme kartı: 16:10 kapak, köşede cam puan rozeti ve favori kalbi; altında ad, semt/mesafe, tür ve tek hap ("Bugün ilk boş: 14:30" ya da "Randevu al").
  function shopCard(x) {
    const XW = catOf(x.category);
    const r = String(x.rating).replace('.', ',');
    const badge = x.review_count
      ? `<span class="sc-badge"><span aria-hidden="true">★ ${esc(r)} <span class="mut">(${x.review_count})</span></span><span class="sr-only">5 üzerinden ${esc(r)} puan, ${x.review_count} yorum</span></span>`
      : '<span class="sc-badge">Yeni</span>';
    const cover = x.photo
      ? `<div class="cover sk"><img src="${esc(api.photoUrl(x.photo))}" alt="" loading="lazy" decoding="async">${badge}</div>`
      : `<div class="cover ph"><span aria-hidden="true">${esc(x.name.trim()[0] || '?')}</span>${badge}</div>`;
    const where = x.mobile
      ? `Adrese gelir · ${S.loc && S.loc.name ? (x.inArea ? `${S.loc.name} bölgesine` : `${S.loc.name} dışında`) : areasText(x.service_areas)}`
      : [x.district || x.address || '', x.km != null ? fmtKm(x.km) : ''].filter(Boolean).join(' · ');
    let next;
    if (!x.accepting) next = '<span class="sc-next off">Şu an kapalı</span>';
    else if (x.next_free) {
      const d = dateOf(x.next_free);
      const day = d === today() ? 'Bugün' : d === addDays(today(), 1) ? 'Yarın' : dLabel(d, { weekday: 'long' });
      next = `<span class="sc-next">${svgI('clock')}${esc(day)} ${XW.firstFreeShort.toLocaleLowerCase('tr')}: ${esc(hm(x.next_free))}</span>`;
    } else next = `<span class="sc-next">${XW.order ? 'Sipariş ver' : 'Randevu al'}</span>`;
    const fav = !!x.fav;
    return `<li class="shop-li"><a class="shop-card" href="#/b/${esc(x.slug)}">${cover}
      <div class="sc-body"><h2 class="sc-name">${esc(x.name)}</h2>
        ${where ? `<p class="sc-loc">${svgI('pin')}<span>${esc(where)}</span></p>` : ''}
        <p class="sc-kind">${esc(XW.label)}</p>${next}</div></a>
      <button class="sc-fav" aria-pressed="${fav}" data-act="fav" data-v="${esc(x.id)}" aria-label="${esc(x.name)}: ${fav ? 'favorilerden çıkar' : 'favorilere ekle'}">${svgI('heart')}</button></li>`;
  }

  // ===================================================================
  // Müşteri: Dükkan sayfası
  // ===================================================================
  const SHOP_COLS = 'id,name,slug,city,district,address,phone,instagram,lat,lng,photos,accepting,hours,slot_minutes';
  async function loadShop(slug, force) {
    const c = S.shops[slug];
    if (c && !force && Date.now() - c.at < 60000) return c;
    // Sadakat sütunları 5. parçayla gelir; çalıştırılmamışsa dükkan sayfası yine açılsın
    const rows = await getOr('shops', `slug=eq.${q(slug)}&select=${SHOP_COLS},loyalty_target,loyalty_reward,off_peak,break_start,break_end,category,mobile,service_areas,work_photos`, `slug=eq.${q(slug)}&select=${SHOP_COLS},loyalty_target,loyalty_reward,off_peak,break_start,break_end,category`)
      .catch((e) => { if (e.code === 'SETUP_MISSING') return api.get('shops', `slug=eq.${q(slug)}&select=${SHOP_COLS}`); throw e; });
    if (!rows || !rows.length) throw new AppError('SHOP_NOT_FOUND');
    const shop = rows[0];
    const [staff, services, reviews] = await Promise.all([
      api.get('staff', `shop_id=eq.${shop.id}&active=eq.true&select=id,name,title,photo&order=created_at`)
        .catch((e) => { if (e.code === 'SETUP_MISSING') return api.get('staff', `shop_id=eq.${shop.id}&active=eq.true&select=id,name,title&order=created_at`); throw e; }),
      getOr('services', `shop_id=eq.${shop.id}&active=eq.true&select=id,staff_id,name,price,duration,description,photo,compare_price,price_from,updated_at&order=price`, `shop_id=eq.${shop.id}&active=eq.true&select=id,staff_id,name,price,duration&order=price`),
      api.get('reviews', `shop_id=eq.${shop.id}&select=id,author,rating,body,reply,created_at&order=created_at.desc&limit=50`),
    ]);
    // Grup dersleri 14. parçayla gelir; yoksa sayfa yine açılsın
    const classes = await api.rpc('class_list', { p_shop: shop.id }).catch(() => []);
    S.shops[slug] = { shop, staff, services, reviews, classes, at: Date.now() };
    return S.shops[slug];
  }
  // Grup dersleri (kontenjanlı): müşteri yer varsa adını ve telefonunu yazıp katılır
  const GROUP_CATS = ['pilates', 'ders', 'spa', 'saglik', 'guzellik'];
  function classListHtml(s, list, W) {
    if (!list.length) return '';
    const me = store.get('rv_me', null) || {};
    let lastDay = '';
    const row = (c) => {
      const left = c.capacity - c.taken;
      const d = dateOf(c.starts_at);
      const head = d !== lastDay ? `<li class="cl-day">${esc(relDay(d))}</li>` : '';
      lastDay = d;
      return `${head}<li class="cl-item"><div class="row"><div><b>${esc(hm(c.starts_at))} · ${esc(c.title)}</b>
        <p class="mut">${esc(c.staff_name)} · ${Math.round((new Date(c.ends_at) - new Date(c.starts_at)) / 60000)} dk${c.price ? ` · ${TL(c.price)}` : ' · Ücretsiz'}</p></div>
        <span class="badge ${left > 0 ? 'st-confirmed' : 'st-cancelled'}">${left > 0 ? `${left} yer kaldı` : 'Dolu'}</span></div>
        ${left > 0 && s.accepting ? `<details class="cl-join"><summary class="sm pri">Derse katıl</summary>
          <form data-form="joinclass" novalidate><input type="hidden" name="cid" value="${esc(c.id)}"><input type="hidden" name="slug" value="${esc(s.slug)}">
          <label for="cn-${esc(c.id)}">Adın ve soyadın</label><input id="cn-${esc(c.id)}" name="name" required minlength="2" maxlength="60" autocomplete="name" value="${esc(me.name || '')}">
          <label for="cp-${esc(c.id)}">Cep telefonun</label><input id="cp-${esc(c.id)}" name="phone" type="tel" inputmode="tel" required placeholder="05xx xxx xx xx" autocomplete="tel" value="${me.phone ? esc(fmtPhone(me.phone)) : ''}">
          <p class="hint">Numaran sadece ${esc(W.shopDat)} görünür.</p>
          <button class="btn">Yerimi ayır</button></form></details>` : ''}</li>`;
    };
    // Önce 7 gün; sonrası katlanır. Üstte haftalık program özeti.
    const lim = Date.now() + 7 * 864e5;
    const near = list.filter((c) => new Date(c.starts_at) < lim);
    const later = list.filter((c) => new Date(c.starts_at) >= lim);
    const DOW = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const seen = new Map();
    list.forEach((c) => { const t = new Date(c.starts_at); const k = `${(t.getDay() + 6) % 7}|${hm(c.starts_at)}|${c.title}`; if (!seen.has(k)) seen.set(k, `<li><b>${DOW[t.getDay()]} ${esc(hm(c.starts_at))}</b> ${esc(c.title)}</li>`); });
    const week = [...seen.entries()].sort((x, y) => x[0].localeCompare(y[0])).map((e) => e[1]).join('');
    const nearRows = near.map(row).join('');
    lastDay = '';
    const laterRows = later.map(row).join('');
    return `<h2>Grup dersleri</h2><p class="hint">Kontenjanlı dersler. Yer varsa hemen yazılabilirsin.</p>
      ${seen.size > 1 ? `<ul class="plain cl-week" aria-label="Haftalık program">${week}</ul>` : ''}
      <ul class="plain card cl-list">${nearRows || '<li class="mut">Bu hafta ders yok.</li>'}</ul>
      ${laterRows ? `<details class="cl-more"><summary>Sonraki haftalar (${later.length} ders)</summary><ul class="plain card cl-list">${laterRows}</ul></details>` : ''}`;
  }
  // "Fiyatlar 3 gün önce güncellendi": müşteri fiyatın güncel olduğunu görsün
  function pricesAge(services, W = CATS.berber) {
    const ts = services.map((v) => v.updated_at).filter(Boolean).sort();
    if (!ts.length) return '';
    const last = ts[ts.length - 1];
    const days = Math.floor((Date.now() - new Date(last).getTime()) / 86400000);
    const when = days <= 0 ? 'bugün' : days === 1 ? 'dün' : days < 31 ? `${days} gün önce` : dLabel(dateOf(last), { day: 'numeric', month: 'long', year: 'numeric' }) + "'de";
    return `<p class="hint price-age">✓ Fiyatlar ${esc(when)} güncellendi. ${W.order ? 'Siparişte' : 'Randevuda'} gördüğün fiyat geçerlidir.</p>`;
  }
  const ctokens = () => store.get('rv_ctokens', []);
  const ratingOf = (rv) => (rv.length ? (rv.reduce((a, r) => a + r.rating, 0) / rv.length).toFixed(1).replace('.', ',') : null);
  function reviewsHtml(rv, W = CATS.berber) {
    if (!rv.length) return `<p class="mut">Henüz yorum yok. ${W.order ? 'Siparişi' : 'Randevusu'} tamamlanan müşteriler yorum yazabilir.</p>`;
    return `<p class="hint">Buradaki her yorumu, ${W.order ? 'siparişi' : 'randevusu'} gerçekten tamamlanmış bir müşteri yazdı. Sahte yorum yazılamaz.</p><ul class="plain">${rv.map((r) => `<li class="appt"><p><span class="stars" aria-label="5 üzerinden ${r.rating} puan">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span> <b>${esc(r.author)}</b> <span class="mut">${esc(dLabel(dateOf(r.created_at), { day: 'numeric', month: 'long', year: 'numeric' }))}</span> <span class="verified" title="Bu yorumu sadece ${W.order ? 'siparişi' : 'randevusu'} tamamlanan müşteri yazabilir">✓ ${W.order ? 'Siparişle' : 'Randevuyla'} doğrulandı</span></p>
      <p>${esc(r.body)}</p>${r.reply ? `<p class="mut"><b>${W.ShopGen} yanıtı:</b> ${esc(r.reply)}</p>` : ''}
      ${rvReportHtml(r.id)}</li>`).join('')}</ul>`;
  }
  // Yorum bildirme (Google Play kullanıcı içeriği kuralı): uygulama içinden, nedeni seçilerek
  const REPORT_REASONS = [['hakaret', 'Hakaret, küfür ya da nefret söylemi'], ['yalan', 'Yalan ya da yanıltıcı'], ['kisisel', 'Kişisel bilgi paylaşıyor'], ['reklam', 'Reklam ya da spam'], ['alakasiz', 'Bu işletmeyle ilgisiz'], ['diger', 'Başka bir neden']];
  function rvReportHtml(id) {
    if (store.get('rv_reported', []).includes(id)) return '<p class="hint">✓ Bu yorumu bildirdin. İnceleyip gerekirse kaldıracağız.</p>';
    return `<details class="rep"><summary class="hint">Bu yorumu bildir</summary><form data-form="report-review" novalidate><input type="hidden" name="id" value="${id}">
      <label for="rr-${id}">Neden uygunsuz?</label><select id="rr-${id}" name="reason"><option value="">Seç</option>${REPORT_REASONS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>
      <label for="rn-${id}">Eklemek istediğin (isteğe bağlı)</label><input id="rn-${id}" name="note" maxlength="300">
      <button class="sm" style="margin-top:8px">Bildir</button></form></details>`;
  }
  function shopHtml(r) {
    const { shop: s, staff, services, reviews, classes } = S.shops[r.slug];
    const W = catOf(s.category);
    const fav = isFav(s.id);
    const avg = ratingOf(reviews);
    const pics = (s.photos || []).map((p, i) => `<img src="${esc(api.photoUrl(p))}" alt="${esc(s.name)} fotoğrafı ${i + 1}" loading="lazy">`).join('');
    const ok = s.accepting;
    const line = (v) => `${v.photo ? `<img class="svc-ph" src="${esc(api.photoUrl(v.photo))}" alt="" loading="lazy">` : ''}<span class="svc-tx">${esc(v.name)}${W.order ? '' : ` <small class="mut">${v.duration} dk</small>`}${v.compare_price > v.price ? ' <span class="badge deal">Paket</span>' : ''}${v.description ? `<small class="desc">${esc(v.description)}</small>` : ''}</span><b>${v.compare_price > v.price ? `<s class="mut">${TL(v.compare_price)}</s> ` : ''}${TLf(v)}</b>`;
    // Çiçekçi gibi sipariş alan yerlerde: florist başlığı yok, her ürün bir kez
    const seen = new Set();
    const products = W.order ? services.filter((v) => staff.some((st) => st.id === v.staff_id) && !seen.has(v.name) && seen.add(v.name)) : [];
    const menu = W.order ? (products.length ? `<section class="card staff-card"><ul class="plain">${products.map((v) => (ok
      ? `<li><button class="svc-line" data-act="book-from" data-v="${v.staff_id}|${v.id}" aria-label="${esc(v.name)}, ${TLf(v)}: sipariş ver">${line(v)}</button></li>`
      : `<li class="svc-line">${line(v)}</li>`)).join('')}</ul></section>` : '') : staff.map((st) => {
      const sv = services.filter((v) => v.staff_id === st.id);
      if (!sv.length) return '';
      const head = `${avatar(st, 'lg')}<span class="who"><b>${esc(st.name)}</b><span class="mut">${esc(st.title)}</span></span>`;
      return `<section class="card staff-card">
        ${ok ? `<button class="staff-head" data-act="book-from" data-v="${st.id}|" aria-label="${esc(st.name)} ile randevu al">${head}<span class="go">Randevu al ›</span></button>` : `<div class="staff-head">${head}</div>`}
        <ul class="plain">${sv.map((v) => (ok
          ? `<li><button class="svc-line" data-act="book-from" data-v="${st.id}|${v.id}" aria-label="${esc(st.name)}, ${esc(v.name)}, ${v.duration} dakika, ${TLf(v)}: randevu al">${line(v)}</button></li>`
          : `<li class="svc-line">${line(v)}</li>`)).join('')}</ul></section>`;
    }).join('');
    return `<a class="back" href="#/">‹ Geri</a>
    ${pics ? `<div class="pics hero">${pics}</div>` : ''}
    <h1>${esc(s.name)}</h1>
    ${isDemo(s) ? '<p class="demo-note" role="note"><b>Örnek işletme.</b> Uygulamanın nasıl çalıştığını göstermek için eklendi; gerçek bir yer değil. Fiyatlar Aralık 2026 Ankara ortalamalarından alındı. Burada aldığın randevu, verdiğin sipariş ya da ders kaydı kimseye ulaşmaz.</p>' : ''}
    <p class="cat-tag"><span aria-hidden="true">${W.icon} </span>${W.label}</p>
    ${s.mobile ? `<p class="card mob-card"><b>🚐 Adrese geliyor.</b> Aracın nerede ise oraya gelir; randevu alırken konumunu soracağız.<br><span class="mut">Hizmet bölgeleri: ${esc((s.service_areas || []).join(', ') || 'belirtilmedi')}</span></p>`
      : `<p class="mut">${esc([s.address, s.district, s.city].filter(Boolean).join(', '))}</p>`}
    <p>${avg ? `<span class="stars">★ ${avg}</span> (${reviews.length} yorum)` : '<span class="mut">Henüz yorum yok</span>'}</p>
    <div class="acts">
      <button class="sm fav-btn" aria-pressed="${fav}" data-act="fav" data-v="${esc(s.id)}">${fav ? '♥ Favorilerinde' : '♡ Favorilere ekle'}</button>
      ${s.mobile ? '' : `<a class="sm" href="${esc(mapsLink(s))}" target="_blank" rel="noopener">Yol tarifi</a>`}
      ${s.phone ? `<a class="sm" href="tel:0${esc(s.phone)}">Ara: ${esc(fmtPhone(s.phone))}</a>` : ''}
      ${s.instagram ? `<a class="sm" href="${esc(igLink(s.instagram))}" target="_blank" rel="noopener">Instagram</a>` : ''}
    </div>
    ${s.loyalty_target > 0 ? `<p class="card loyal"><b>Sadakat kartı:</b> her ${s.loyalty_target}. ziyaretinde ${esc(s.loyalty_reward || 'hediye')}. Damgaların Randevularım ekranında birikir.</p>` : ''}
    ${(s.off_peak || []).length ? `<p class="card deal-card"><b>İndirimli saatler</b><br>${s.off_peak.map((r) => esc(dealText(r))).join('<br>')}</p>` : ''}
    ${ok && menu ? '' : `<p class="card hot">${ok ? `Bu ${W.shop} henüz ${W.order ? 'ürün' : 'hizmet'} eklemedi.` : `${W.Shop} şu an online ${W.order ? 'sipariş' : 'randevu'} almıyor.`}</p>`}
    ${menu ? `<h2>${W.order ? 'Ürünler' : W.Pros} ve fiyatlar</h2>${pricesAge(services, W)}${ok ? `<p class="hint">${W.order ? 'Bir ürüne dokun, siparişe geç. Sonra birden fazla ürün de seçebilirsin.' : `${W.ProDat} ya da bir hizmete dokun, randevuya geç. Sonra birden fazla hizmet de seçebilirsin.`}</p>` : ''}${services.some((v) => v.price_from) ? `<p class="hint">"'den" yazan fiyatlar ${W.fromWhy} göre değişir; kesin fiyatı ${W.shop} söyler.</p>` : ''}${menu}` : ''}
    ${ok && menu ? `<a class="btn" href="#/b/${esc(s.slug)}/randevu">${W.order ? 'Sipariş ver' : 'Randevu al'}</a>` : ''}
    ${classListHtml(s, classes || [], W)}
    ${(s.work_photos || []).length ? `<h2>Yaptığı işler</h2><div class="pics work">${s.work_photos.map((p, i) => `<img src="${esc(api.photoUrl(p))}" alt="${esc(s.name)}: yaptığı iş ${i + 1}" loading="lazy">`).join('')}</div>` : ''}
    <h2>Yorumlar</h2><div class="card">${reviewsHtml(reviews, W)}</div>`;
  }

  // ===================================================================
  // Müşteri: Randevu alma
  // ===================================================================
  // Randevu akışı 5 adım: 1 hizmet, 2 çalışan (ya da "Fark etmez"), 3 tarih ve saat, 4 bilgiler, 5 onay (bilet).
  // Seçim hizmet adlarıyla tutulur; aynı hizmeti farklı çalışanlar farklı fiyat ve sürede yapabilir.
  function resetBooking(slug) {
    if (S.bk.hold) releaseHold();
    S.bk = { slug, step: 0, names: [], any: false, lock: null, staff: null, svcs: [], day: 0, autoDay: true, slots: null, slotsKey: '', slot: null, hold: null, done: null, busy: false };
  }
  const bkDays = () => Array.from({ length: 14 }, (_, i) => addDays(today(), i));
  // Seçilen hizmetlerin hepsini yapan çalışanlar
  function bkStaffFor(slug, names) {
    const { staff, services } = S.shops[slug];
    return staff.filter((st) => services.some((v) => v.staff_id === st.id) && names.every((n) => services.some((v) => v.staff_id === st.id && v.name === n)));
  }
  const bkIds = (slug, staffId, names) => names.map((n) => S.shops[slug].services.find((v) => v.staff_id === staffId && v.name === n)).filter(Boolean).map((v) => v.id);
  const bkKey = () => { const b = S.bk; return `${b.any ? 'any' : b.staff}|${b.any ? b.names.join(',') : b.svcs.join(',')}|${b.day}`; };
  function slotsFor(shop, staffId, ids, day) {
    const b = S.bk;
    if (shop.mobile) return api.rpc('get_slots_mobile', { p_shop: shop.id, p_staff: staffId, p_services: ids, p_day: day, p_lat: b.loc.lat, p_lng: b.loc.lng });
    return ids.length === 1
      ? api.rpc('get_slots', { p_shop: shop.id, p_staff: staffId, p_service: ids[0], p_day: day })
      : api.rpc('get_slots_multi', { p_shop: shop.id, p_staff: staffId, p_services: ids, p_day: day });
  }
  async function loadSlots() {
    const b = S.bk;
    const { shop } = S.shops[b.slug];
    const key = bkKey();
    if (!b.names.length || (!b.staff && !b.any) || (shop.mobile && !b.loc)) { b.slots = null; return; }
    const day = bkDays()[b.day];
    if (b.any) {
      // "Fark etmez": uygun herkesin boş saatleri birleşir; her saat o saatte boş olan ilk çalışana gider
      const elig = bkStaffFor(b.slug, b.names);
      const lists = await Promise.all(elig.map((st) => slotsFor(shop, st.id, bkIds(b.slug, st.id, b.names), day)
        .then((l) => (l || []).map((x) => ({ ...x, _staff: st.id }))).catch(() => [])));
      const seen = new Map();
      lists.flat().forEach((x) => { if (!seen.has(x.slot_at)) seen.set(x.slot_at, x); });
      b.slots = [...seen.values()].sort((x, y) => new Date(x.slot_at) - new Date(y.slot_at));
    } else b.slots = await slotsFor(shop, b.staff, b.svcs, day);
    b.slotsKey = key;
  }
  // Müşteri gün seçmediyse, boş saati olan ilk güne kendiliğinden geç
  async function loadSlotsAuto() {
    await loadSlots();
    const b = S.bk;
    if (!b.autoDay || !b.slots || b.slots.length) return;
    const hrs = S.shops[b.slug].shop.hours || {};
    const days = bkDays();
    const start = b.day;
    for (let i = start + 1; i < days.length && i <= start + 7; i += 1) {
      if (!Array.isArray(hrs[String(dowOf(days[i]))])) continue;
      b.day = i;
      await loadSlots();
      if (b.slots.length) return;
    }
    b.day = start;
    await loadSlots();
  }
  // Seçilen hizmetlerin toplamı (seçili çalışanın fiyatlarıyla, seçim sırasıyla)
  function picked(services) {
    const list = S.bk.svcs.map((id) => services.find((v) => v.id === id)).filter(Boolean);
    return { list, name: list.map((v) => v.name).join(' + '), mins: list.reduce((x, v) => x + v.duration, 0), price: list.reduce((x, v) => x + v.price, 0) };
  }
  // Seçimin özeti: çalışan belli değilse fiyat ve süre aralık olarak
  function bkSummary(slug) {
    const b = S.bk;
    const { services } = S.shops[slug];
    const who = b.staff && !b.any ? [b.staff] : bkStaffFor(slug, b.names).map((st) => st.id);
    const tot = who.map((id) => {
      const l = b.names.map((n) => services.find((v) => v.staff_id === id && v.name === n)).filter(Boolean);
      return { mins: l.reduce((a, v) => a + v.duration, 0), price: l.reduce((a, v) => a + v.price, 0), from: l.some((v) => v.price_from) };
    });
    if (!tot.length) return null;
    const pMin = Math.min(...tot.map((t) => t.price)); const pMax = Math.max(...tot.map((t) => t.price));
    const mMin = Math.min(...tot.map((t) => t.mins)); const mMax = Math.max(...tot.map((t) => t.mins));
    const from = tot.some((t) => t.from) || pMin !== pMax;
    return { pMin, mMin, from, priceText: pMin === 0 && !from ? 'Ücretsiz' : from ? `${TL(pMin)}'den` : TL(pMin), minsText: mMin === mMax ? `${mMin} dk` : `${mMin}–${mMax} dk` };
  }
  function releaseHold() {
    const h = S.bk.hold;
    S.bk.hold = null;
    S.bk.slot = null;
    if (h) api.rpc('release_hold', { p_hold: h.id }).catch(() => {});
  }
  // Günün bütün saatleri (çalışma saatleri ve randevu aralığına göre), Sabah / Öğle / Akşam diye gruplu.
  // Sunucu sadece boş saatleri verir; aradaki saatler dolu sayılır. Geçmiş saatler ve mola gösterilmez.
  function slotGroups(s, b, day, mins) {
    const byT = new Map(b.slots.map((x) => [toMin(hm(x.slot_at)), x]));
    const times = new Set(byT.keys());
    const h = s.hours && s.hours[String(dowOf(day))];
    if (!s.mobile && Array.isArray(h)) {
      const step = s.slot_minutes || 30;
      const len = mins || step;
      const close = toMin(h[1]);
      const nowM = day === today() ? toMin(nowHM()) : -1;
      const bs = s.break_start ? toMin(s.break_start) : null;
      const be = s.break_end ? toMin(s.break_end) : null;
      for (let t = toMin(h[0]); t + len <= close; t += step) {
        if (t <= nowM) continue;
        if (bs != null && be != null && t < be && t + len > bs) continue;
        times.add(t);
      }
    }
    const items = [...times].sort((x, y) => x - y).map((t) => ({ t, label: minLabel(t), slot: byT.get(t) || null }));
    return [['sabah', 'Sabah', 0, 720], ['ogle', 'Öğle', 720, 1020], ['aksam', 'Akşam', 1020, 1440]]
      .map(([key, label, a, z]) => { const it = items.filter((x) => x.t >= a && x.t < z); return { key, label, items: it, free: it.filter((x) => x.slot).length }; })
      .filter((g) => g.items.length);
  }

  // Üstte: geri düğmesi, "Adım 2/5", işletme adı ve ince ilerleme çubuğu
  function flowHead(s, W, step, title) {
    const L = W.order ? ['Ürün', W.Pro, 'Teslim', 'Bilgiler', 'Onay'] : ['Hizmet', W.Pro, 'Tarih ve saat', 'Bilgiler', 'Onay'];
    const back = step < 5
      ? `<button class="flow-back" data-act="bk-back" data-v="" aria-label="Geri">${svgI('back')}</button>`
      : `<a class="flow-back" href="#/b/${esc(s.slug)}" aria-label="${esc(s.name)} sayfasına dön">${svgI('back')}</a>`;
    return `<div class="flow-head">${back}<div class="flow-meta"><small>Adım ${step}/5 · ${esc(L[step - 1])}</small><span>${esc(s.name)}</span></div></div>
      <div class="flow-prog" role="progressbar" aria-label="Randevu adımları" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${step}" aria-valuetext="Adım ${step}/5: ${esc(L[step - 1])}"><i style="width:${step * 20}%"></i></div>
      <h1 id="flow-h">${title}</h1>`;
  }
  // Altta sabit eylem çubuğu: solda özet, sağda ana buton
  const flowBar = (left, btn) => `<div class="flow-bar"><div class="fb-in">${left ? `<div class="fb-sum">${left}</div>` : ''}${btn}</div></div>`;

  // 1. adım: hizmetler (ad, süre, fiyat, Seç)
  function bkServicesHtml(s, W) {
    const b = S.bk;
    const { staff, services } = S.shops[b.slug];
    const pool = services.filter((v) => (b.lock ? v.staff_id === b.lock : staff.some((st) => st.id === v.staff_id)));
    const names = [...new Set(pool.map((v) => v.name))];
    const rows = names.map((n) => {
      const vs = pool.filter((v) => v.name === n);
      const pMin = Math.min(...vs.map((v) => v.price)); const pMax = Math.max(...vs.map((v) => v.price));
      const dMin = Math.min(...vs.map((v) => v.duration)); const dMax = Math.max(...vs.map((v) => v.duration));
      const from = vs.some((v) => v.price_from) || pMin !== pMax;
      const on = b.names.includes(n);
      const price = pMin === 0 && !from ? 'Ücretsiz' : from ? `${TL(pMin)}'den` : TL(pMin);
      const was = !from && vs.length === 1 && vs[0].compare_price > vs[0].price ? `<s class="mut">${TL(vs[0].compare_price)}</s> ` : '';
      const dur = W.order ? '' : (dMin === dMax ? `${dMin} dk` : `${dMin}–${dMax} dk`);
      const desc = vs.map((v) => v.description).find(Boolean);
      const ph = vs.map((v) => v.photo).find(Boolean);
      return `<li class="sv-row${on ? ' on' : ''}">${ph ? `<span class="sv-ph sk"><img src="${esc(api.photoUrl(ph))}" alt="" loading="lazy"></span>` : ''}
        <div class="sv-tx"><b class="sv-name">${esc(n)}</b><span class="sv-meta">${dur ? `${dur} · ` : ''}${was}<b>${price}</b></span>${desc ? `<small class="desc">${esc(desc)}</small>` : ''}</div>
        <button class="sv-pick" aria-pressed="${on}" data-act="pick-svc" data-v="${esc(n)}" aria-label="${esc(n)}${dur ? `, ${dur}` : ''}, ${price}">${on ? '<span aria-hidden="true">✓ </span>Seçildi' : 'Seç'}</button></li>`;
    }).join('');
    const fromHint = pool.some((v) => v.price_from) ? `<p class="hint">"'den" yazan fiyatlar ${W.fromWhy} göre değişir; kesin fiyatı ${W.shop} söyler.</p>` : '';
    return `<ul class="plain sv-list" aria-label="${W.order ? 'Ürünler' : 'Hizmetler'}">${rows}</ul>${fromHint}`;
  }
  // 2. adım: çalışanlar (yuvarlak foto) ve "Fark etmez / İlk müsait"
  function bkStaffHtml(s, W) {
    const b = S.bk;
    const { services } = S.shops[b.slug];
    const elig = bkStaffFor(b.slug, b.names);
    const price = (id) => {
      const l = b.names.map((n) => services.find((v) => v.staff_id === id && v.name === n)).filter(Boolean);
      const p = l.reduce((a, v) => a + v.price, 0);
      return l.some((v) => v.price_from) ? `${TL(p)}'den` : TL(p);
    };
    const row = (v, av, name, sub, right, on) => `<li><button class="stf" aria-pressed="${on}" data-act="pick-staff" data-v="${v}">${av}<span class="stf-tx"><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right ? `<span class="stf-p">${right}</span>` : ''}<span class="stf-go" aria-hidden="true">›</span></button></li>`;
    return `<ul class="plain stf-list">
      ${elig.length > 1 ? row('', `<span class="av lg any" aria-hidden="true">${svgI('bolt')}</span>`, 'Fark etmez', `İlk müsait ${W.pro} ile, en erken saat`, '', b.any) : ''}
      ${elig.map((st) => row(st.id, avatar(st, 'lg'), esc(st.name), esc(st.title || ''), price(st.id), !b.any && b.staff === st.id)).join('')}</ul>`;
  }
  // 3. adım: yatay gün seçici + Sabah/Öğle/Akşam saatleri, ilk müsait öne çıkar
  function bkTimeHtml(s, W, services) {
    const b = S.bk;
    const days = bkDays();
    const sum = bkSummary(b.slug);
    const stName = b.any ? 'Fark etmez' : ((S.shops[b.slug].staff.find((x) => x.id === b.staff) || {}).name || '');
    let h = `<div class="pick-sum"><span><b>${esc(b.names.join(' + '))}</b><small>${esc(stName)}${sum && !W.order ? ` · ${sum.minsText}` : ''}${sum ? ` · ${sum.priceText}` : ''}</small></span><button class="lnk" data-act="bk-goto" data-v="1">Değiştir</button></div>`;
    if (s.mobile) h += mobLocHtml(s);
    h += `<h2 id="h-day" class="bk-h">${W.order ? 'Teslim günü' : 'Tarih'}</h2><div class="dayrail" role="group" aria-labelledby="h-day">${days.map((d, i) => {
      const closed = !(s.hours && Array.isArray(s.hours[String(dowOf(d))]));
      const top = i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : dLabel(d, { weekday: 'short' });
      return `<button class="dp" aria-pressed="${b.day === i}" data-act="pick-day" data-v="${i}" ${closed ? 'disabled' : ''} aria-label="${esc(longDay(d))}${closed ? ', kapalı' : ''}"><small>${esc(top)}</small><b>${esc(dLabel(d, { day: 'numeric' }))}</b><small>${closed ? 'Kapalı' : esc(dLabel(d, { month: 'short' }))}</small></button>`;
    }).join('')}</div>`;
    h += `<h2 id="h-slot" class="bk-h">${W.order ? 'Teslim saati' : 'Saat'}</h2>`;
    if (s.mobile && !b.loc) return `${h}<p class="card">Önce aracının nerede olduğunu seç, yol süresine göre uygun saatleri gösterelim.</p>`;
    if (b.slots == null) return h + loading('Boş saatler yükleniyor…');
    if (!b.slots.length) return `${h}<p class="card">${esc(relDay(days[b.day]))} için boş saat kalmadı. Başka bir gün seç${b.any ? '.' : ' ya da bekleme listesine katıl.'}</p>${b.any ? '' : waitlistForm()}`;
    const surge = b.slots[0].slot_surge;
    const groups = slotGroups(s, b, days[b.day], b.any ? (sum && sum.mMin) : picked(services).mins);
    const first = groups.flatMap((g) => g.items).find((x) => x.slot);
    const slotBtn = (it) => (it.slot
      ? `<button class="slot${it.slot.slot_discount ? ' disc' : ''}${it === first ? ' first' : ''}" aria-pressed="${b.slot === it.slot.slot_at}" data-act="pick-slot" data-v="${esc(it.slot.slot_at)}" aria-label="${esc(it.slot.slot_label)}${it === first ? ', ilk müsait saat' : ''}${it.slot.slot_discount ? `, yüzde ${it.slot.slot_discount} indirimli` : ''}">${esc(it.slot.slot_label)}${it.slot.slot_discount ? `<small>-%${it.slot.slot_discount}</small>` : it === first ? '<small>İlk</small>' : ''}</button>`
      : `<button class="slot busy" disabled aria-label="${it.label}, dolu"><s>${it.label}</s><small>Dolu</small></button>`);
    if (first) {
      const who = b.any && first.slot._staff ? (S.shops[b.slug].staff.find((x) => x.id === first.slot._staff) || {}).name : '';
      h += `<button class="first-free" aria-pressed="${b.slot === first.slot.slot_at}" data-act="pick-slot" data-v="${esc(first.slot.slot_at)}"><span class="ff-ic">${svgI('bolt')}</span><span class="ff-tx"><small>İlk müsait saat</small><b>${esc(b.day < 2 ? relDay(days[b.day]) : dLabel(days[b.day], { weekday: 'short', day: 'numeric', month: 'short' }))}, ${esc(first.slot.slot_label)}</b>${who ? `<span class="ff-who">${esc(who)}</span>` : ''}</span><span class="ff-go" aria-hidden="true">Seç</span></button>`;
    }
    h += groups.map((g) => `<section class="slot-grp" aria-labelledby="sg-${g.key}"><h3 id="sg-${g.key}">${g.label} <span class="mut">· ${g.free ? `${g.free} boş saat` : 'hepsi dolu'}</span></h3>
      <div class="slots" role="group" aria-labelledby="sg-${g.key}">${g.items.map(slotBtn).join('')}</div></section>`).join('');
    h += groups.some((g) => g.items.some((x) => !x.slot)) ? '<p class="hint slot-legend">Üstü çizili ve “Dolu” yazan saatler alınamaz.</p>' : '';
    const d = b.slots.filter((x) => x.slot_discount);
    const full = b.slots.find((x) => !x.slot_discount);
    const normal = b.any ? (sum ? sum.pMin : 0) : picked(services).price;
    const base = full ? full.slot_price : normal;
    const main2 = b.any ? `Fiyat ${W.proDat} göre değişir${sum ? `: ${sum.priceText}` : ''}.` : surge && full ? `Bu gün yoğun: fiyat <b>${TL(base)}</b> (normalde ${TL(normal)}).` : `Fiyat ${TL(base)}.`;
    return `${h}<p class="mut">${main2}${d.length ? ` “-%” yazan saatlerde indirimli: <b>${TL(Math.min(...d.map((x) => x.slot_price)))}</b>'den başlayan fiyat.` : ''}</p>`;
  }
  function bookHtml(r) {
    const b = S.bk;
    const { shop: s, staff, services } = S.shops[r.slug];
    const W = catOf(s.category);
    if (b.done && b.done.moved) return movedHtml(s, b.done);
    if (b.done) return doneHtml(s, b.done);
    if (!s.accepting) return `<a class="back" href="#/b/${esc(s.slug)}">‹ ${esc(s.name)}</a><h1>${esc(s.name)}</h1><p class="card hot">${W.Shop} şu an online ${W.order ? 'sipariş' : 'randevu'} almıyor. ${W.ShopAcc} arayabilirsin.</p>`;
    if (!staff.some((st) => services.some((v) => v.staff_id === st.id))) return `<a class="back" href="#/b/${esc(s.slug)}">‹ ${esc(s.name)}</a><h1>${esc(s.name)}</h1><p class="card">Bu ${W.shop} henüz ${W.order ? 'ürün' : 'hizmet'} eklemedi.</p>`;
    if (b.step === 4 && !b.hold) b.step = 3;
    const resched = b.resched ? `<p class="card resched-note">Randevunu taşıyorsun. Eski saatin (${esc(relDay(dateOf(b.resched.at)))}, ${esc(hm(b.resched.at))}) yeni saati onaylayana kadar senin.</p>` : '';
    if (b.step === 1) {
      const sum = b.names.length ? bkSummary(r.slug) : null;
      const what = W.order ? 'ürün' : 'hizmet';
      return `${flowHead(s, W, 1, W.order ? 'Ürün seç' : 'Hizmet seç')}<p class="hint">Birden fazla seçebilirsin (örneğin ${W.svcEx}).</p>${bkServicesHtml(s, W)}
        ${flowBar(sum ? `<b>${b.names.length} ${what}</b><small>${W.order ? '' : `${sum.minsText} · `}${sum.priceText}</small>` : '<small>Seçim yok</small>',
    `<button class="btn" data-act="bk-next" data-v="" ${b.names.length ? '' : 'disabled'}>Devam</button>`)}`;
    }
    if (b.step === 2) return `${flowHead(s, W, 2, `${W.Pro} seç`)}${bkStaffHtml(s, W)}`;
    if (b.step === 3) return `${flowHead(s, W, 3, b.resched ? 'Yeni saat seç' : W.order ? 'Teslim günü ve saati' : 'Tarih ve saat seç')}${resched}${bkTimeHtml(s, W, services)}`;
    return `${flowHead(s, W, 4, b.resched ? 'Yeni saati onayla' : 'Bilgilerin')}${holdHtml(s, staff, services)}`;
  }
  // 4. adım: saat 5 dakika tutulur; ad, telefon (ve türe göre adres/not) alınır
  function holdHtml(s, staff, services) {
    const b = S.bk;
    const W = catOf(s.category);
    const st = staff.find((x) => x.id === b.staff);
    const pk = picked(services);
    const me = store.get('rv_me', { name: '', phone: '' });
    const price = `${TL(b.hold.price)}`;
    const head = `<section class="card hold" aria-labelledby="h-hold">
      <div class="hold-top"><div><small class="mut">${esc(relDay(dateOf(b.hold.at)))}</small><p class="hold-when">${esc(hm(b.hold.at))}</p></div>
        <p class="timer" role="timer" aria-live="off"><span class="sr-only">Kalan süre: </span><span id="hold-left">5:00</span></p></div>
      <div class="hold-bar" aria-hidden="true"><i id="hold-bar"></i></div>
      <h2 id="h-hold" tabindex="-1" class="hold-h">${W.order ? 'Teslim saati' : 'Saat'} senin için 5 dakika tutuluyor</h2>
      <dl class="kv"><div><dt>${W.order ? 'Ürün' : 'Hizmet'}</dt><dd>${esc(pk.name)}${W.order ? '' : ` · ${pk.mins} dk`}</dd></div>
        <div><dt>${W.Pro}</dt><dd>${esc(st ? st.name : '')}</dd></div>
        <div><dt>Ücret</dt><dd><b>${price}</b>${b.hold.surge ? ` <small class="hot">yoğun gün farkı dahil (normalde ${TL(b.hold.base)})</small>` : b.hold.price < b.hold.base ? ` <small class="okc">indirimli saat (normalde ${TL(b.hold.base)})</small>` : ''}</dd></div></dl>
      <button type="button" class="lnk" data-act="release" data-v="">Başka saat seç</button></section>`;
    if (b.resched) {
      return `${head}<p class="card resched-note">Eski saatin: <b>${esc(relDay(dateOf(b.resched.at)))}, ${esc(hm(b.resched.at))}</b>. Onaylarsan randevun bu yeni saate taşınır.</p>
        <form data-form="move" novalidate>${flowBar(`<b>${esc(hm(b.hold.at))}</b><small>${esc(relDay(dateOf(b.hold.at)))}</small>`, '<button class="btn">Saati değiştir</button>')}</form>`;
    }
    return `${head}<form data-form="confirm" class="bk-form" novalidate>
        <label for="c-name">Adın ve soyadın</label>
        <input id="c-name" name="name" required minlength="2" maxlength="60" autocomplete="name" value="${esc(me.name)}">
        <label for="c-phone">Cep telefonun</label>
        <input id="c-phone" name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="05xx xxx xx xx" value="${esc(me.phone ? fmtPhone(me.phone) : '')}">
        <label for="c-note">${['berber', 'kuafor'].includes(s.category) ? 'Nasıl bir kesim istiyorsun?' : 'Eklemek istediğin bir not var mı?'} <span class="mut">(isteğe bağlı)</span></label>
        <textarea id="c-note" name="note" maxlength="200" rows="2" placeholder="${W.reqPh}">${esc((store.get('rv_notes', {}) || {})[b.slug] || '')}</textarea>
        ${W.order ? deliveryHtml() : ''}
        ${s.mobile ? `<label for="mob-adr">Aracın açık adresi (park yeri)</label><textarea id="mob-adr" name="job_address" rows="2" maxlength="200" required placeholder="Mahalle, sokak, no; örn. site otoparkı B blok önü">${esc((store.get('rv_mob_adr', '') || ''))}</textarea>` : ''}
        <label class="chk"><input type="checkbox" name="remember" checked>Bilgilerimi bu telefonda hatırla</label>
        <p class="hint">Adın, telefonun ve isteğin sadece bu ${W.order ? 'sipariş' : 'randevu'} için işletmeyle paylaşılır. <a href="${ROOT}gizlilik.html" target="_blank" rel="noopener">Gizlilik politikası</a> · <a href="${ROOT}kosullar.html" target="_blank" rel="noopener">Kullanım koşulları</a></p>
        ${flowBar(`<b>${price}</b><small>${esc(dLabel(dateOf(b.hold.at), { day: 'numeric', month: 'short' }))}, ${esc(hm(b.hold.at))}</small>`, `<button class="btn">${W.order ? 'Siparişi onayla' : 'Randevuyu onayla'}</button>`)}
      </form>`;
  }
  // Kapıdan sıraya girme (QR)
  async function loadQueue(r) {
    const mine = store.get('rv_queue', null);
    S.q = { info: null, st: null };
    const slug = r.slug || (mine && mine.slug);
    if (mine && (!r.slug || mine.slug === r.slug)) {
      S.q.st = await api.rpc('queue_status', { p_token: mine.token });
      if (S.q.st.gone) { store.del('rv_queue'); S.q.gone = true; S.q.st = null; }
    }
    if (slug && !S.q.st) S.q.info = await api.rpc('queue_info', { p_slug: slug });
    S.q.slug = slug;
  }
  function siraHtml() {
    const q = S.q || {};
    const st = q.st;
    if (st) {
      const pushOn = store.get('rv_qpush', '') === (store.get('rv_queue', {}) || {}).token;
      if (st.called) {
        return `<h1>${esc(st.shop)}</h1><section class="card sira-now" role="status"><p class="sira-big">Sıran geldi!</p>
          <p><b>${esc(st.staff)}</b> seni bekliyor. Koltuğa geçebilirsin.</p></section>`;
      }
      return `<h1>${esc(st.shop)}</h1>
      <section class="card sira" role="status" aria-live="polite">
        <p class="mut">Sıradaki yerin</p>
        <p class="sira-big">${st.ahead + 1}.</p>
        <p>${st.ahead ? `Önünde <b>${st.ahead} kişi</b> var.` : '<b>Sıradaki sensin.</b>'} ${st.wait > 0 ? `Yaklaşık <b>${st.wait} dakika</b>.` : ''}</p>
        <p class="mut">${esc(st.staff)}, ${esc(st.service)} · ${esc(st.name)}</p>
        <p class="hint">Bu sayfa kendini yeniler.</p>
      </section>
      ${pushOn ? '<p class="okc">✓ Sıran gelince telefonuna bildirim gelecek. Dışarıda bekleyebilirsin.</p>'
        : `<section class="card"><p><b>Dışarıda mı bekleyeceksin?</b> Sıran gelince telefonuna bildirim gelsin.</p><button class="btn" data-act="q-push" data-v="">Sıram gelince haber ver</button></section>`}
      <button class="btn sec" data-act="q-leave" data-v="" data-two="1">Sıradan çık</button>`;
    }
    const info = q.info;
    if (!info) return '<h1>Sıra</h1><p class="card">İşletme bulunamadı. QR kodu tekrar okut.</p>';
    const W = catOf(info.category);
    const me = store.get('rv_me', { name: '', phone: '' });
    const total = info.staff.reduce((x, y) => x + y.waiting, 0);
    return `<a class="back" href="#/b/${esc(info.slug)}">‹ ${esc(info.name)}</a><h1>Sıraya gir</h1>
    ${q.gone ? `<p class="card okc">Sıradan çıktın ya da hizmetin başladı. ${W.bye}</p>` : ''}
    <section class="card"><p><b>${esc(info.name)}</b>: şu an sırada <b>${total} kişi</b> var.</p>
      <ul class="plain sira-staff">${info.staff.map((x) => `<li>${avatar(x)}<span>${esc(x.name)}</span><span class="mut">${x.waiting ? `${x.waiting} kişi` : 'boş'}</span></li>`).join('')}</ul></section>
    <form data-form="queue" class="card" novalidate>
      <label for="q-name">Adın</label><input id="q-name" name="name" required minlength="2" maxlength="60" autocomplete="name" value="${esc(me.name)}">
      <label for="q-phone">Cep telefonun (isteğe bağlı)</label><input id="q-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx" value="${esc(me.phone ? fmtPhone(me.phone) : '')}">
      <label for="q-svc">Ne yaptıracaksın?</label><select id="q-svc" name="service">${info.services.map((n) => `<option>${esc(n)}</option>`).join('')}</select>
      <label for="q-staff">${W.Pro}</label><select id="q-staff" name="staff"><option value="">Farketmez (en kısa sıra)</option>${info.staff.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>
      <button class="btn">Sıraya gir</button>
      <p class="hint">Adın sadece ${W.shopLoc} sıranı göstermek için kullanılır.</p></form>
    <p class="mut">Başka bir gün için mi? <a href="#/b/${esc(info.slug)}/randevu">Randevu al</a></p>`;
  }
  function movedHtml(s, d) {
    return `<h1>Saatin değişti</h1>
    <section class="card"><p class="total">${esc(relDay(dateOf(d.at)))}, ${esc(hm(d.at))}</p>
      <p><b>${esc(s.name)}</b></p><p>${esc(d.staff)}, ${esc(d.svc)}</p>
      <p class="mut">Eski saat (${esc(relDay(dateOf(d.old)))}, ${esc(hm(d.old))}) boşaltıldı. İşletmeye haber verildi.</p>
      <a class="btn" href="#/randevularim">Randevularım</a></section>${remindCard()}`;
  }
  function waitlistForm() {
    const me = store.get('rv_me', { name: '', phone: '' });
    return `<form data-form="waitlist" class="card" novalidate><h3>Bekleme listesi</h3>
      <p class="mut">Bu günde bir saat boşalırsa işletme sana WhatsApp'tan haber verebilir.</p>
      <label for="w-name">Adın</label><input id="w-name" name="name" required minlength="2" autocomplete="name" value="${esc(me.name)}">
      <label for="w-phone">Cep telefonun</label><input id="w-phone" name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="05xx xxx xx xx" value="${esc(me.phone ? fmtPhone(me.phone) : '')}">
      <button class="btn sec">Bekleme listesine katıl</button></form>`;
  }
  const gcal = (title, startIso, mins, loc, details) => {
    const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const st = new Date(startIso);
    const en = new Date(st.getTime() + mins * 60000);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${q(title)}&dates=${f(st)}/${f(en)}&location=${q(loc)}${details ? `&details=${q(details)}` : ''}`;
  };
  // Anında bildirim (web push)
  const VAPID = 'BHN8U2X2JqGb5q9mNbE9Z0xUYKEKRUWrSQm4qnhHykUXoBJfnLsgeLP-hvJQfEaqfPKSwA86CbgvTPRXn5QinLU';
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const b64u = (str) => { const p = '='.repeat((4 - (str.length % 4)) % 4); const raw = atob((str + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
  async function swReg() {
    if (!('serviceWorker' in navigator)) return null;
    let reg = await navigator.serviceWorker.getRegistration(`${ROOT}`).catch(() => null);
    if (!reg) reg = await navigator.serviceWorker.register(`${ROOT}sw.js`, { scope: ROOT || './' }).catch(() => null);
    return reg;
  }
  async function pushRefresh() {
    const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    let st = 'off';
    let endpoint = null;
    if (!ok) st = isIOS && !standalone() ? 'ios-install' : 'unsupported';
    else if (Notification.permission === 'denied') st = 'denied';
    else {
      const reg = await navigator.serviceWorker.getRegistration(`${ROOT}`).catch(() => null);
      const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription().catch(() => null) : null;
      if (sub && Notification.permission === 'granted' && onbGet().push) { st = 'on'; endpoint = sub.endpoint; }
    }
    const changed = !S.push || S.push.state !== st;
    S.push = { state: st, endpoint };
    if (st === 'on') onbMark('push');
    return changed;
  }
  // Müşteri: hatırlatma ve "sıran geldi" bildirimi (hesap yok; randevu/sıra anahtarına bağlanır)
  async function custSubscribe(refs) {
    if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
      throw new AppError(isIOS && !standalone() ? 'IOS_INSTALL' : 'PUSH_UNSUPPORTED');
    }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new AppError('PUSH_DENIED');
    const reg = await swReg();
    if (!reg) throw new AppError('PUSH_UNSUPPORTED');
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) });
    const j = sub.toJSON();
    await api.rpc('cust_push_add', { p_tokens: refs, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    return j.endpoint;
  }
  // Hatırlatma açıksa yeni randevuyu da sessizce bağla
  async function custAutoAdd(token) {
    try {
      if (!store.get('rv_remind', false) || !('Notification' in window) || Notification.permission !== 'granted') return;
      const reg = await navigator.serviceWorker.getRegistration('./').catch(() => null);
      const sub = reg && await reg.pushManager.getSubscription();
      if (!sub) return;
      const j = sub.toJSON();
      await api.rpc('cust_push_add', { p_tokens: [token], p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    } catch { /* hatırlatma olmasa da randevu geçerli */ }
  }
  const remindCard = () => (store.get('rv_remind', false)
    ? '<p class="okc remind-on">✓ Hatırlatma açık: randevundan bir gün ve 2 saat önce telefonuna bildirim gelir.</p>'
    : `<section class="card remind" id="remind"><p><b>Unutma diye hatırlatalım mı?</b> Randevundan bir gün önce ve 2 saat önce telefonuna bildirim gelsin.</p>
      <button class="btn" data-act="remind-on" data-v="">Hatırlatma istiyorum</button></section>`);
  function pushHtml() {
    const P = S.push;
    if (!P || !S.my || !S.my.shop) return '';
    const who = isStaff() ? 'Sana online randevu gelince ya da müşterin iptal edince' : `${Wm().ShopPossDat} online randevu gelince ya da müşteri iptal edince`;
    const body = {
      on: `<p class="okc"><b>✓ Bu telefonda açık.</b> ${who} telefonun bildirim verir.</p>
        <div class="acts"><button class="sm" data-act="push-test">Deneme bildirimi gönder</button><button class="sm" data-act="push-off" data-two="1">Bu telefonda kapat</button></div>
        <details class="svc-edit"><summary>Bildirim sessiz mi geliyor?</summary>
          <p class="hint">Android bazen site bildirimlerini sessize alır. Bir kere şunu yap:</p>
          <ol class="hint">
            <li>Gelen bildirimi <b>basılı tut</b> (ya da sola kaydırıp ⚙ dişliye dokun).</li>
            <li><b>Varsayılan / Sesli</b> seçeneğini seç. Xiaomi'de "Ses" ve "Kayan bildirim", Samsung'da "Uyarı ver" ve "Açılır pencere olarak göster" seçeneklerini aç.</li>
            <li>Telefonun sessizde değilse bundan sonra randevu bildirimi sesli ve ekranın üstünde gelir.</li>
          </ol>
          <p class="hint">Bulamazsan: <b>Ayarlar → Uygulamalar → Chrome → Bildirimler → Siteler</b> (ya da ajandoapp.github.io) → ses ve açılır pencereyi aç.</p>
        </details>`,
      off: `<p>${who} telefonuna anında bildirim gelsin. Uygulama kapalıyken de çalışır.</p>
        <div class="acts"><button class="btn" data-act="push-on">Bu telefonda bildirimleri aç</button></div>
        <p class="hint">Telefon "bildirim göndermesine izin verilsin mi?" diye sorunca <b>İzin ver</b> de. Her telefonda ayrı açılır.</p>`,
      denied: '<p class="hot">Bu telefonda bildirim izni kapalı.</p><p class="hint">Telefonun <b>Ayarlar → Uygulamalar → Chrome (ya da Ayırtsana İşletme) → Bildirimler</b> kısmından izin ver, sonra bu sayfayı yenile.</p>',
      'ios-install': '<p>iPhone\'da bildirim için uygulamanın ana ekranda olması gerekiyor.</p><p class="hint">Safari\'de <b>Paylaş → Ana Ekrana Ekle</b> de, sonra Ayırtsana İşletme\'yi ana ekrandaki simgeden aç ve buraya dön.</p>',
      unsupported: '<p class="mut">Bu tarayıcı bildirimleri desteklemiyor. Android\'de Chrome ile, iPhone\'da ana ekrana eklenmiş uygulamayla açılır.</p>',
    }[P.state] || '';
    return `<section class="card" id="s-push"><h2 style="margin-top:0">Anında bildirim</h2>${body}</section>`;
  }
  // Takvim aboneliği linkleri (gizli anahtarla, giriş gerektirmez)
  const calUrls = (tok) => {
    const https = `${api.base}/rest/v1/rpc/calendar_feed?t=${tok}&apikey=${encodeURIComponent(api.key)}`;
    const webcal = https.replace(/^https?:/, 'webcal:');
    return { https, webcal, google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` };
  };
  function calHtml() {
    const m = S.my;
    const rows = m.role === 'staff'
      ? m.staff.filter((st) => st.id === m.me).map((st) => ['', st.id, st.name])
      : [['all', '', `Bütün ${Wm().shop} (tüm ${Wm().pros})`], ...m.staff.filter((st) => st.active).map((st) => [st.id, st.id, st.name])];
    const C = m.cal || {};
    return `<section class="card" id="s-cal"><h2 style="margin-top:0">Telefon takvimine bağla</h2>
      <p>Online alınan ve senin eklediğin randevular telefonunun takvimine kendiliğinden düşer. Takvimde randevuya dokununca şunlar yazar: müşterinin telefonu, isteği (nasıl kesim istediği), senin notun, kaçıncı gelişi, son geldiği gün, o gün ne yaptırıp kaç lira ödediği, gelmediği randevular.</p>
      <ul class="plain">${rows.map(([key, id, name]) => {
        const tok = C[key || id];
        if (!tok) return `<li class="cal-row"><b>${esc(name)}</b><div class="acts"><button class="sm pri" data-act="cal-link" data-v="${id}">Takvim linkini al</button></div></li>`;
        const u = calUrls(tok);
        return `<li class="cal-row"><b>${esc(name)}</b>
          <div class="acts"><a class="sm pri" href="${esc(u.google)}" target="_blank" rel="noopener">Google Takvim'e ekle</a>
          <a class="sm" href="${esc(u.webcal)}">iPhone takvimine ekle</a>
          <button class="sm" data-act="cal-copy" data-v="${esc(u.https)}">Linki kopyala</button>
          <button class="sm" data-act="cal-reset" data-v="${id}" data-two="1">Linki yenile</button></div>
          <p class="linkbox sm-link">${esc(u.https)}</p></li>`;
      }).join('')}</ul>
      <p class="hint"><b>Android (Samsung, Xiaomi...):</b> "Google Takvim'e ekle"ye dokun, açılan sayfada <b>Ekle</b> de. Telefonun takvimi Google hesabındaki takvimi gösterir. Telefonda açılmazsa linki kopyalayıp bilgisayarda calendar.google.com → Diğer takvimler → <b>URL ile</b> kısmına yapıştır.</p>
      <p class="hint"><b>Ne kadar çabuk görünür?</b> iPhone takvimi yaklaşık 15 dakikada bir, Google Takvim ise kendi kuralıyla birkaç saatte bir yeniler. Hemen görmek istediğin randevuda kartındaki "Takvime ekle"ye dokun.</p>
      <p class="hint"><b>Gizli link:</b> müşteri adları ve telefonları içerir, sadece kendi takvimine ekle. Yanlış kişiye gittiyse "Linki yenile"; eski link hemen çalışmaz olur.</p></section>`;
  }
  // 5. adım: bilet görünümünde onay. Adres, haritada aç, takvime ekle, iptal kuralı.
  // İptal kuralı veritabanındaki gerçek kuraldır: randevu saatine kadar iptal, en fazla 3 saat değişikliği.
  function doneHtml(s, d) {
    if (catOf(s.category).order) return orderDoneHtml(s, d);
    const W = catOf(s.category);
    const adr = [s.address, s.district, s.city].filter(Boolean).join(', ');
    const mob = d.dl && d.dl.mode === 'mobil';
    const day = dateOf(d.at);
    return `${flowHead(s, W, 5, 'Randevun alındı')}
    <p class="done-sub"><span class="done-ic">${svgI('check')}</span><span>Randevun kesinleşti, işletmeye haber verildi. Bilgileri Randevularım'da da duruyor.</span></p>
    <section class="ticket" aria-label="Randevu bileti">
      <div class="tk-head">
        <div><small>Tarih</small><b>${esc(dLabel(day, { day: 'numeric', month: 'long' }))}</b><span>${esc(day === today() ? 'Bugün' : dLabel(day, { weekday: 'long' }))}</span></div>
        <div class="tk-time"><small>Saat</small><b>${esc(hm(d.at))}</b><span>${d.mins} dk</span></div>
      </div>
      <div class="tk-cut" aria-hidden="true"></div>
      <dl class="kv tk-body">
        <div><dt>İşletme</dt><dd>${esc(s.name)}</dd></div>
        <div><dt>Hizmet</dt><dd>${esc(d.svc)}</dd></div>
        <div><dt>${W.Pro}</dt><dd>${esc(d.staff)}</dd></div>
        <div><dt>${mob ? 'Gelecekleri adres' : 'Adres'}</dt><dd>${esc(mob ? d.dl.address : adr || 'Belirtilmemiş')}</dd></div>
        <div><dt>Ödenecek</dt><dd><b>${TL(d.price)}</b>${d.surge ? ' <small class="mut">(yoğun gün farkı dahil)</small>' : ''}</dd></div>
      </dl>
      <div class="tk-acts">
        ${s.mobile ? '' : `<a class="btn sec" href="${esc(mapsLink(s))}" target="_blank" rel="noopener">${svgI('pin')}Haritada aç</a>`}
        <a class="btn sec" href="${esc(gcal(`${s.name} randevusu`, d.at, d.mins, adr))}" target="_blank" rel="noopener">${svgI('calendar')}Takvime ekle</a>
      </div>
    </section>
    <section class="card policy"><h2>İptal ve değişiklik</h2>
      <p>Randevu saatine kadar <a href="#/randevularim">Randevularım</a>'dan iptal edebilir ya da saatini en fazla 3 kez değiştirebilirsin.</p>
      <p class="mut">Gelemeyeceksen lütfen erken iptal et; sık gelinmeyen numaralara işletme randevu vermeyebilir.</p></section>
    ${remindCard()}
    <a class="btn" href="#/randevularim">Randevularıma git</a>
    <button class="btn sec" data-act="new-bk" data-v="">Yeni randevu al</button>`;
  }
  function tickHold() {
    const b = S.bk;
    clearInterval(tickHold.t);
    if (!b.hold || !S.route || S.route.name !== 'book') return;
    const upd = () => {
      if (!S.bk.hold) { clearInterval(tickHold.t); return; }
      const left = S.bk.hold.exp - Date.now();
      if (left <= 0) {
        clearInterval(tickHold.t);
        S.bk.hold = null; S.bk.slot = null; S.bk.slots = null;
        toast('Saati tutma süren doldu. Saati yeniden seç.', true);
        loadSlots().then(redraw, fail);
        return;
      }
      const el = $('#hold-left');
      if (el) el.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
      const bar = $('#hold-bar');
      if (bar) bar.style.width = `${Math.max(0, (left / 300000) * 100)}%`;
    };
    upd();
    tickHold.t = setInterval(upd, 1000);
  }

  // ===================================================================
  // Müşteri: Randevularım
  // ===================================================================
  async function loadMine() {
    const t = tokens();
    const ids = t.map((x) => x.token);
    const [mine, extras] = await Promise.all([
      ids.length ? api.rpc('my_bookings', { p_tokens: ids }) : [],
      ids.length ? api.rpc('my_extras', { p_tokens: ids }).catch(() => []) : [],
    ]);
    S.mine = mine;
    S.extras = Object.fromEntries(extras.map((x) => [x.token, x]));
    const ct = ctokens().map((x) => x.token);
    S.mineC = ct.length ? await api.rpc('my_class_bookings', { p_tokens: ct }).catch(() => []) : [];
  }
  function loyaltyCards() {
    const by = {};
    for (const a of S.mine || []) {
      const x = (S.extras || {})[a.token];
      if (!x || !(x.loyalty_target > 0)) continue;
      const c = by[x.shop_slug] || (by[x.shop_slug] = { name: a.shop_name, t: x.loyalty_target, reward: x.loyalty_reward, v: 0 });
      c.v = Math.max(c.v, x.visits);
    }
    const list = Object.values(by);
    if (!list.length) return '';
    return `<h2>Sadakat kartların</h2><ul class="plain">${list.map((c) => {
      const n = c.v % c.t;
      const left = c.t - n;
      return `<li class="card loyal"><div class="row"><h3>${esc(c.name)}</h3>${stamps(n, c.t)}</div>
        <p>${left === 1 ? `<b>Sıradaki ziyaretin ödüllü: ${esc(c.reward || 'hediye')}</b>` : `${left} ziyaret sonra: ${esc(c.reward || 'hediye')}`}</p></li>`;
    }).join('')}</ul>`;
  }
  function mineClassesHtml() {
    const list = S.mineC || [];
    if (!list.length) return '';
    const now = Date.now();
    const CS = { confirmed: 'Kayıtlı', cancelled: 'İptal edildi', attended: 'Katıldın', no_show: 'Gidilmedi' };
    return `<h2>Grup derslerin</h2><ul class="plain">${list.map((c) => {
      const up = c.status === 'confirmed' && new Date(c.starts_at).getTime() > now;
      const canCancel = up && new Date(c.starts_at).getTime() - now > 3600000;
      return `<li class="card"><div class="row"><h3>${esc(c.shop_name)}</h3><span class="badge st-${c.status === 'attended' ? 'completed' : esc(c.status)}">${esc(CS[c.status] || c.status)}</span></div>
        <p><b>${esc(relDay(dateOf(c.starts_at)))}, ${esc(hm(c.starts_at))}</b> · ${esc(c.title)}</p>
        <p class="mut">${esc(c.staff_name || '')}${c.price ? `, ${TL(c.price)}` : ''}</p>
        <div class="acts">${canCancel ? `<button class="sm" data-act="cancel-class" data-v="${esc(c.token)}" data-two="1">Kaydımı iptal et</button>` : ''}
        <a class="sm" href="#/b/${esc(c.shop_slug)}">İşletme sayfası</a>${c.shop_phone ? `<a class="sm" href="tel:0${esc(c.shop_phone)}">İşletmeyi ara</a>` : ''}</div>
        ${up && !canCancel ? '<p class="hint">Derse 1 saatten az kaldığı için iptal için işletmeyi ara.</p>' : ''}</li>`;
    }).join('')}</ul>`;
  }
  function mineHtml() {
    const list = S.mine || [];
    if (!list.length && !(S.mineC || []).length) return `<h1>Randevularım</h1><div class="card empty"><p><b>Henüz randevun yok.</b></p><p class="mut">Bu telefondan aldığın randevular burada görünür.</p><a class="btn" href="#/">Randevu al</a></div>`;
    const now = Date.now();
    const up = list.filter((a) => a.status === 'confirmed' && new Date(a.starts_at).getTime() > now).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const past = list.filter((a) => !up.includes(a));
    const item = (a) => {
      const canReview = a.status === 'completed' && !a.reviewed;
      return `<li class="card"><div class="row"><h3>${esc(a.shop_name)}</h3><span class="badge st-${esc(a.status)}">${esc(MY_STATUS[a.status] || a.status)}</span></div>
      <p><b>${esc(relDay(dateOf(a.starts_at)))}, ${esc(hm(a.starts_at))}</b></p>
      <p class="mut">${esc(a.staff_name || '')}, ${esc(a.service_name)}, ${TL(a.price)}</p>
      <div class="acts">
        ${up.includes(a) && (S.extras || {})[a.token] ? `<button class="sm pri" data-act="move-bk" data-v="${esc(a.token)}">Saati değiştir</button>` : ''}
        ${up.includes(a) ? `<button class="sm" data-act="cancel-bk" data-v="${esc(a.token)}" data-two="1">Randevuyu iptal et</button>` : (S.extras || {})[a.token] ? `<button class="sm pri" data-act="rebook" data-v="${esc(a.token)}">Aynısını tekrar al</button>` : `<a class="sm" href="#/b/${esc(a.shop_slug)}/randevu">Tekrar randevu al</a>`}
        ${a.shop_phone ? `<a class="sm" href="tel:0${esc(a.shop_phone)}">İşletmeyi ara</a>` : ''}
      </div>
      ${canReview ? `<form data-form="review" novalidate style="margin-top:8px"><input type="hidden" name="token" value="${esc(a.token)}">
        <label for="rt-${esc(a.token)}">Puanın</label><select id="rt-${esc(a.token)}" name="rating">
          <option value="5">5 yıldız, çok iyi</option><option value="4">4 yıldız, iyi</option><option value="3">3 yıldız, idare eder</option><option value="2">2 yıldız, kötü</option><option value="1">1 yıldız, çok kötü</option></select>
        <label for="rb-${esc(a.token)}">Yorumun</label><textarea id="rb-${esc(a.token)}" name="body" required minlength="3" maxlength="500"></textarea>
        <p class="hint">Yorumunda sadece adın ve soyadının baş harfi görünür. Yorumu göndererek <a href="${ROOT}kosullar.html" target="_blank" rel="noopener">Kullanım Koşulları</a>'nı kabul ediyorsun.</p>
        <button class="btn sec">Yorumu gönder</button></form>` : ''}
      ${a.reviewed ? '<p class="okc">Yorumun yayında. Teşekkürler!</p>' : ''}</li>`;
    };
    const g = S.gAsk;
    return `<h1>Randevularım</h1>
      ${g ? `<section class="card loyal" role="status"><p><b>Teşekkürler!</b> ${esc(g.name)} için Google'da da yorum yazar mısın? İşletme daha çok kişiye ulaşır.</p>
        <div class="acts"><a class="sm pri" href="${esc(g.url)}" target="_blank" rel="noopener">Google'da yorum yaz</a><button class="sm" data-act="g-dismiss" data-v="">Şimdi değil</button></div></section>` : ''}
      ${up.length ? `<h2>Yaklaşan</h2><ul class="plain">${up.map(item).join('')}</ul>${remindCard()}` : ''}
      ${mineClassesHtml()}
      ${loyaltyCards()}
      ${past.length ? `<h2>Geçmiş</h2><ul class="plain">${past.map(item).join('')}</ul>` : ''}`;
  }

  // ===================================================================
  // Berber: giriş ve kurulum
  // ===================================================================
  function authHtml() {
    const t = S.authTab;
    return `<h1>İşletme paneli</h1>
    <p class="mut">Berber, kuaför, güzellik salonu, klinik, stüdyo, oto yıkama ya da çiçekçi; randevu ya da siparişle çalışan her işletmeyi ekle, hepsini tek ekrandan yönet. Ücretsiz.</p>
    <nav class="subnav" aria-label="Giriş türü">
      <a href="#/berber" ${t === 'login' ? 'aria-current="page"' : ''} data-act="auth-tab" data-v="login">Giriş yap</a>
      <a href="#/berber" ${t === 'signup' ? 'aria-current="page"' : ''} data-act="auth-tab" data-v="signup">Kayıt ol</a>
    </nav>
    ${t === 'reset' ? `<form data-form="recover" class="card" novalidate><h2 style="margin-top:0">Şifreni sıfırla</h2>
      <label for="r-email">E-posta</label><input id="r-email" name="email" type="email" required autocomplete="email">
      <button class="btn">Sıfırlama bağlantısı gönder</button>
      <button type="button" class="lnk" data-act="auth-tab" data-v="login">Girişe dön</button></form>`
    : t === 'signup' ? wizardHtml(true)
    : `<form data-form="${t}" class="card" novalidate>
      <label for="a-email">E-posta</label><input id="a-email" name="email" type="email" required autocomplete="email">
      <label for="a-pass">Şifre</label><input id="a-pass" name="password" type="password" required minlength="8" autocomplete="${t === 'signup' ? 'new-password' : 'current-password'}">
      ${t === 'signup' ? `<p class="hint">En az 8 karakter. Kayıt olarak <a href="${ROOT}kosullar.html" target="_blank" rel="noopener">kullanım koşullarını</a> kabul edersin ve <a href="${ROOT}gizlilik.html" target="_blank" rel="noopener">gizlilik politikasını</a> okuduğunu onaylarsın.</p>` : ''}
      <button class="btn">${t === 'signup' ? 'Hesap oluştur' : 'Giriş yap'}</button>
      ${t === 'login' ? '<button type="button" class="lnk" data-act="auth-tab" data-v="reset">Şifremi unuttum</button>' : ''}
    </form>`}`;
  }
  // Kayıt sihirbazı: işletme, konum, doğrulama (+ hesap). Kayıtta yazılanlar hesaba da saklanır;
  // e-posta onayından sonra ilk girişte form dolu gelir.
  const SW_STEPS = ['İşletme', 'Konum', 'Doğrulama', 'Hesap'];
  function shopDraft() {
    const m = api.session && api.session.user && api.session.user.user_metadata;
    return { ...((m && m.shop) || {}), ...(store.get('rv_shop_draft', null) || {}) };
  }
  function geoNote(lat, lng, acc) {
    if (!lat) return 'İşletmendeysen bu düğmeye bas. Müşteriler seni haritada tam yerinde görür, onayın da hızlanır.';
    return `<span class="okc">✓</span> Konum alındı (±${esc(acc || '?')} m). <a href="https://www.google.com/maps?q=${esc(lat)},${esc(lng)}" target="_blank" rel="noopener">Haritada kontrol et</a>${Number(acc) > 150 ? '<br><b>Konum hassas değil.</b> İşletmenin içinde, pencere yakınında tekrar dene.' : ''}`;
  }
  function wizardHtml(withAccount) {
    const dr = shopDraft();
    const oc = catOf(S.onbCat || dr.category || S.tur);
    const steps = withAccount ? SW_STEPS : SW_STEPS.slice(0, 3);
    const cur = Math.min(S.swStep || 0, steps.length - 1);
    const v = (k) => esc(dr[k] == null ? '' : String(dr[k]));
    const pv = store.get('rv_vphoto', '');
    const fs = (i, inner) => `<fieldset class="sw-step" data-i="${i}" ${i === cur ? '' : 'hidden'}><legend class="sw-leg">${i + 1}. ${steps[i]}</legend>${inner}
      <div class="sw-nav">${i > 0 ? `<button type="button" class="btn sec" data-act="sw-go" data-v="${i - 1}">Geri</button>` : ''}
      ${i < steps.length - 1 ? `<button type="button" class="btn" data-act="sw-go" data-v="${i + 1}">Devam</button>` : `<button class="btn" id="o-submit">${withAccount ? 'Hesabı aç ve başvur' : 'Başvuruyu gönder'}</button>`}</div></fieldset>`;
    return `<form data-form="${withAccount ? 'signup' : 'onboard'}" class="card sw" novalidate>
      <ol class="sw-bar" aria-label="Kayıt adımları">${steps.map((x, i) => `<li class="${i < cur ? 'done' : ''}" ${i === cur ? 'aria-current="step"' : ''}><span>${i + 1}</span>${x}</li>`).join('')}</ol>
      ${fs(0, `<fieldset class="cat-pick"><legend>İşletme türün</legend>
          ${Object.values(CATS).map((c) => `<label class="cat-opt"><input type="radio" name="category" value="${c.key}" ${oc.key === c.key ? 'checked' : ''} data-act="onb-cat" data-v="${c.key}"><span class="cat-ic" aria-hidden="true">${catIc(c)}</span><b>${c.label}</b></label>`).join('')}
        </fieldset>
        <p class="hint">Fiyat listesindeki hazır hizmetler ve ekrandaki kelimeler türüne göre gelir (örneğin ${esc(oc.pros)}). Sonra Ayarlar'dan değiştirebilirsin.</p>
        <label for="o-name">${oc.Shop} adı (tabelada yazan)</label><input id="o-name" name="name" required minlength="2" maxlength="80" value="${v('name')}" placeholder="${esc(NAME_PH[oc.key] || 'Örn. Lavanta Güzellik')}">
        <label for="o-phone">${oc.Shop} telefonu (isteğe bağlı, müşteriler görür)</label><input id="o-phone" name="phone" type="tel" inputmode="tel" value="${v('phone')}" placeholder="0312 xxx xx xx ya da 05xx xxx xx xx">
        <label for="o-staff">${oc.ProsPoss} (isteğe bağlı; sen de çalışıyorsan kendi adını da yaz)</label><input id="o-staff" name="staff" maxlength="300" value="${v('staff')}" placeholder="${oc.crewPh}" autocomplete="off">
        <p class="hint">Virgülle ayırarak yaz. Sonra fiyat listesinde hepsine tek seferde fiyat verirsin.</p>`)}
      ${fs(1, `<label for="o-dist">Semt</label><select id="o-dist" name="district">${Object.keys(PLACES).map((k) => `<option ${dr.district === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}<option value="" ${dr.district === '' ? 'selected' : ''}>Diğer</option></select>
        <label for="o-addr">Açık adres</label><textarea id="o-addr" name="address" required minlength="8" maxlength="200" rows="2" autocomplete="street-address" placeholder="Mahalle, cadde/sokak, numara">${v('address')}</textarea>
        <input type="hidden" name="lat" value="${v('lat')}"><input type="hidden" name="lng" value="${v('lng')}"><input type="hidden" name="acc" value="${v('acc')}">
        <button type="button" class="btn sec" data-act="geo" data-v="">📍 Şu an işletmemdeyim, konumu al</button>
        <p class="hint" id="geo-st">${geoNote(dr.lat, dr.lng, dr.acc)}</p>
        <label for="o-maps">Google Haritalar'daki işletme bağlantın (varsa)</label><input id="o-maps" name="maps_url" type="url" inputmode="url" maxlength="500" value="${v('maps_url')}" placeholder="https://maps.app.goo.gl/…">
        <label for="o-ig">Instagram hesabın (varsa)</label><input id="o-ig" name="instagram" maxlength="60" value="${v('instagram')}" placeholder="@isletmen" autocomplete="off" autocapitalize="off">
        <p class="hint">Bu ikisi zorunlu değil ama varsa işletmeni çok daha hızlı onaylarız.</p>`)}
      ${fs(2, `<p class="mut">Uygulamada sadece gerçek işletmeler olsun diye her başvuruyu tek tek kontrol ediyoruz: seni arıyoruz, tabelanı ve adresini kontrol ediyoruz. Bu bölümdeki bilgiler müşterilere gösterilmez.</p>
        <label for="o-owner">Adın ve soyadın</label><input id="o-owner" name="owner_name" required minlength="2" maxlength="80" autocomplete="name" value="${v('owner_name')}">
        <label for="o-mobile">Cep telefonun (seni bu numaradan arayacağız)</label><input id="o-mobile" name="owner_phone" type="tel" inputmode="tel" required placeholder="05xx xxx xx xx" autocomplete="tel" value="${v('owner_phone') ? '0' + v('owner_phone') : ''}">
        <label for="vphoto">İşletmenin dışarıdan, tabelası görünen bir fotoğrafı</label>
        <input id="vphoto" type="file" accept="image/*">
        <img id="vphoto-pv" class="vphoto-pv" alt="Seçtiğin tabela fotoğrafı" ${pv ? `src="${pv}"` : 'hidden'}>
        <p class="hint">Onayı en çok hızlandıran şey bu. Fotoğraf aynı zamanda ${oc.shopGen} kapak fotoğrafı olur, sonra değiştirebilirsin.</p>
        <label for="o-tax">Vergi numarası (isteğe bağlı)</label><input id="o-tax" name="tax_no" inputmode="numeric" maxlength="10" value="${v('tax_no')}" placeholder="10 haneli" autocomplete="off">`)}
      ${withAccount ? fs(3, `<label for="a-email">E-posta</label><input id="a-email" name="email" type="email" required autocomplete="email" value="${v('email')}">
        <label for="a-pass">Şifre</label><input id="a-pass" name="password" type="password" required minlength="8" autocomplete="new-password">
        <p class="hint">En az 8 karakter. Kayıt olarak <a href="${ROOT}kosullar.html" target="_blank" rel="noopener">kullanım koşullarını</a> kabul edersin ve <a href="${ROOT}gizlilik.html" target="_blank" rel="noopener">gizlilik politikasını</a> okuduğunu onaylarsın.</p>`) : ''}
    </form>`;
  }
  function onboardHtml() {
    const dr = shopDraft();
    return `${setupBanner()}<h1>İşletmeni oluştur</h1>
    ${dr.name ? `<p class="card status ok" role="status">Kayıtta yazdığın bilgiler hazır. Kontrol et, eksik varsa tamamla ve <b>Başvuruyu gönder</b>'e dokun.</p>` : ''}
    ${wizardHtml(false)}
    <section class="card"><h2 style="margin-top:0">Bir işletmede çalışıyor musun?</h2>
      <p class="mut">İşletme sahibinden aldığın davet kodunu yaz. Kendi randevularını görür, "Geldi" işaretlersin.</p>
      <form data-form="claim" novalidate><label for="cl-code">Davet kodu</label><input id="cl-code" name="code" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false">
      <button class="btn sec">Ekibe katıl</button></form></section>
    ${S.my && S.my.isAdmin ? '<a class="btn sec" href="#/berber/yonetim">Yönetim ekranı</a>' : ''}
    <button class="lnk" data-act="logout" data-v="">Çıkış yap</button>`;
  }
  function passwordHtml() {
    return `<h1>Yeni şifre belirle</h1><form data-form="newpass" class="card" novalidate>
      <label for="np">Yeni şifre</label><input id="np" name="password" type="password" required minlength="8" autocomplete="new-password">
      <button class="btn">Şifreyi kaydet</button></form>`;
  }

  // ===================================================================
  // Berber: veri
  // ===================================================================
  async function loadMyShop(force) {
    if (S.my && S.my.shop && !force) return;
    const uid = api.uid();
    const [rows, admin] = await Promise.all([
      api.get('shops', `owner_id=eq.${uid}&select=*`),
      api.rpc('is_admin').catch((e) => e),
    ]);
    const day = (S.my && S.my.day) || today();
    const isAdmin = admin === true;
    const setupMissing = admin instanceof AppError && admin.code === 'SETUP_MISSING';
    if (!rows.length) {
      // Usta hesabı: dükkan sahibinin davetiyle bağlanmış
      const acc = await api.get('staff_accounts', `user_id=eq.${uid}&select=staff_id,shop_id`).catch(() => []);
      if (acc.length) {
        const sid = acc[0].shop_id;
        const [shops, staff, services] = await Promise.all([
          api.get('shops', `id=eq.${sid}&select=*`),
          api.get('staff', `shop_id=eq.${sid}&select=*&order=created_at`),
          api.get('services', `shop_id=eq.${sid}&select=*&order=price`),
        ]);
        if (shops.length) { S.my = { ...(S.my || {}), shop: shops[0], staff, services, day, isAdmin, setupMissing, role: 'staff', me: acc[0].staff_id, accounts: [], contact: null }; return; }
      }
      S.my = { shop: null, day, isAdmin, setupMissing };
      return;
    }
    const shop = rows[0];
    const [staff, services, contacts, accounts] = await Promise.all([
      api.get('staff', `shop_id=eq.${shop.id}&select=*&order=created_at`),
      api.get('services', `shop_id=eq.${shop.id}&select=*&order=price`),
      api.get('shop_contacts', `shop_id=eq.${shop.id}&select=*`).catch(() => []),
      api.get('staff_accounts', `shop_id=eq.${shop.id}&select=staff_id,user_id,code,code_expires`).catch((e) => e),
    ]);
    const missing5 = accounts instanceof AppError;
    S.my = { ...(S.my || {}), shop, staff, services, day, isAdmin, setupMissing: setupMissing || missing5, role: 'owner', me: null, accounts: missing5 ? [] : accounts, contact: contacts[0] || null, focus: S.my && S.my.focus != null ? S.my.focus : store.get('rv_focus', '') };
  }
  async function loadToday() {
    const m = S.my;
    const from = at(addDays(m.day, -6), '00:00').toISOString();
    const to = at(addDays(m.day, 2), '00:00').toISOString();
    const [appts, walkins, waitlist] = await Promise.all([
      api.get('appointments', `shop_id=eq.${m.shop.id}&starts_at=gte.${q(from)}&starts_at=lt.${q(to)}&select=*&order=starts_at`),
      api.get('walkins', `shop_id=eq.${m.shop.id}&select=*&order=created_at`),
      api.get('waitlist', `shop_id=eq.${m.shop.id}&day=eq.${m.day}&select=*&order=created_at`),
    ]);
    m.dayOff = await api.get('closures', `shop_id=eq.${m.shop.id}&day_from=lte.${m.day}&day_to=gte.${m.day}&select=staff_id,note`).catch(() => []);
    const phones = [...new Set(appts.filter((a) => a.customer_phone && a.kind !== 'block' && dateOf(a.starts_at) === m.day).map((a) => a.customer_phone))];
    const [packages, vis] = await Promise.all([
      m.role === 'staff' ? [] : api.get('customer_packages', `shop_id=eq.${m.shop.id}&select=*&order=created_at`).catch(() => []),
      m.shop.loyalty_target > 0 && phones.length
        ? api.get('appointments', `shop_id=eq.${m.shop.id}&status=eq.completed&kind=eq.appointment&customer_phone=in.(${phones.join(',')})&select=customer_phone&limit=10000`).catch(() => [])
        : [],
    ]);
    const visits = {};
    vis.forEach((r) => { visits[r.customer_phone] = (visits[r.customer_phone] || 0) + 1; });
    Object.assign(m, { appts, walkins, waitlist, packages, visits, loadedAt: Date.now() });
  }
  async function loadReport() {
    const m = S.my;
    const from = at(addDays(today(), -29), '00:00').toISOString();
    const [rep, cash, cls] = await Promise.all([
      api.get('appointments', `shop_id=eq.${m.shop.id}&starts_at=gte.${q(from)}&kind=eq.appointment&select=staff_id,service_name,status,price,starts_at,source&order=starts_at&limit=10000`),
      api.get('cash_entries', `shop_id=eq.${m.shop.id}&day=gte.${addDays(today(), -29)}&select=*&order=day.desc,created_at.desc&limit=2000`).catch(() => null),
      api.get('classes', `shop_id=eq.${m.shop.id}&starts_at=gte.${q(from)}&select=id,price,starts_at,title&limit=2000`).catch(() => []),
    ]);
    m.rep = rep; m.cash = cash; m.clsRev = [];
    const paid = cls.filter((c) => c.price > 0);
    if (paid.length) {
      const att = await api.get('class_bookings', `class_id=in.(${paid.map((c) => c.id).join(',')})&status=eq.attended&select=class_id`).catch(() => []);
      const by = Object.fromEntries(paid.map((c) => [c.id, c]));
      m.clsRev = att.map((b) => by[b.class_id]).filter(Boolean);
    }
  }
  // Dersler: önümüzdeki 60 gün ve katılımcılar
  async function loadClasses() {
    const m = S.my;
    const from = at(addDays(today(), -1), '00:00').toISOString();
    m.classes = await api.get('classes', `shop_id=eq.${m.shop.id}&starts_at=gte.${q(from)}&select=*&order=starts_at&limit=500`).catch((e) => { if (e.code === 'SETUP_MISSING') return null; throw e; });
    const ids = (m.classes || []).map((c) => c.id);
    m.cbook = ids.length ? await api.get('class_bookings', `class_id=in.(${ids.join(',')})&status=neq.cancelled&select=id,class_id,name,phone,status,created_at&order=created_at`) : [];
    m.hasClasses = ids.length > 0;
  }
  async function loadCustomers() {
    const m = S.my;
    const from = at(addDays(today(), -365), '00:00').toISOString();
    const [rows, notes, packages] = await Promise.all([
      getOr('appointments', `shop_id=eq.${m.shop.id}&starts_at=gte.${q(from)}&kind=eq.appointment&select=customer_name,customer_phone,status,price,starts_at,service_name,customer_note&order=starts_at.desc&limit=5000`,
        `shop_id=eq.${m.shop.id}&starts_at=gte.${q(from)}&kind=eq.appointment&select=customer_name,customer_phone,status,price,starts_at,service_name&order=starts_at.desc&limit=5000`),
      getOr('customer_notes', `shop_id=eq.${m.shop.id}&select=ckey,note,birthday`, `shop_id=eq.${m.shop.id}&select=ckey,note`),
      api.get('customer_packages', `shop_id=eq.${m.shop.id}&select=*&order=created_at`).catch(() => []),
    ]);
    m.custRows = rows;
    m.packages = packages;
    m.notes = Object.fromEntries(notes.map((n) => [n.ckey, n.note]));
    m.bdays = Object.fromEntries(notes.filter((n) => n.birthday).map((n) => [n.ckey, n.birthday]));
  }
  async function loadAdmin() {
    const [rows, reps] = await Promise.all([api.rpc('admin_shops'), api.rpc('admin_reports').catch((e) => { if (e.code === 'SETUP_MISSING') return null; throw e; })]);
    S.adminRows = rows;
    S.adminReports = reps;
  }
  async function loadSettings() {
    [S.my.reviews, S.my.closures] = await Promise.all([
      api.get('reviews', `shop_id=eq.${S.my.shop.id}&select=*&order=created_at.desc&limit=100`),
      api.get('closures', `shop_id=eq.${S.my.shop.id}&day_to=gte.${today()}&select=*&order=day_from`).catch(() => null),
    ]);
  }
  const staffName = (id) => ((S.my.staff || []).find((s) => s.id === id) || {}).name || '';
  const svcOf = (id) => (S.my.services || []).find((v) => v.id === id);
  const isStaff = () => !!(S.my && S.my.role === 'staff');
  // Dersler sekmesi: grup dersi yapan türlerde ya da işletme ders açtıysa
  const showClasses = () => !!(S.my && S.my.shop && (['pilates', 'ders'].includes(S.my.shop.category) || S.my.hasClasses));
  // Çizelgede görünen ustalar: usta hesabında kendisi; sahipte seçili usta ya da hepsi
  const crew = (m) => (m.role === 'staff' ? m.staff.filter((st) => st.id === m.me) : m.focus ? m.staff.filter((st) => st.id === m.focus) : m.staff);
  const pkgsOf = (k) => (S.my.packages || []).filter((p) => p.ckey === k);

  function barberShell(tab, body) {
    if (isStaff() || BIZ) return `${setupBanner()}${body}`;
    const t = (k, label, href) => `<a href="${href}" ${tab === k ? 'aria-current="page"' : ''}>${label}</a>`;
    return `${setupBanner()}<nav class="subnav" aria-label="Berber bölümleri">${t('bugun', 'Randevular', '#/berber')}${showClasses() ? t('dersler', 'Dersler', '#/berber/dersler') : ''}${t('musteriler', 'Müşteriler', '#/berber/musteriler')}${t('rapor', 'Kasa ve rapor', '#/berber/rapor')}${t('ayarlar', 'Ayarlar', '#/berber/ayarlar')}${S.my && S.my.isAdmin ? t('yonetim', 'Yönetim', '#/berber/yonetim') : ''}</nav>${body}`;
  }

  // ===================================================================
  // Berber: Randevular (gün görünümü)
  // ===================================================================
  function setupBanner() {
    if (!S.my || !S.my.setupMissing) return '';
    return `<section class="card status bad" role="alert"><h2>Kurulum eksik</h2>
      <p>Veritabanının yeni parçası henüz çalıştırılmamış. Bu yüzden son eklenen özelliklerin bir kısmı (onay, sadakat, paket, çalışan girişi gibi) çalışmıyor.</p>
      <p>Kurulum sayfasında <b>Hepsini kopyala</b>'ya dokun, Supabase'e yapıştır ve çalıştır.</p>
      <a class="btn" href="${ROOT}kurulum/" target="_blank" rel="noopener">Kurulum sayfasını aç</a></section>`;
  }
  function shopState(m) {
    const s = m.shop;
    if (!s.is_active && !s.reviewed_at) return 'pending';
    if (!s.is_active) return 'rejected';
    if (!m.staff.some((st) => st.active && m.services.some((v) => v.staff_id === st.id && v.active))) return 'incomplete';
    if (!s.accepting) return 'closed';
    return 'live';
  }
  // Yeni hesap için ilk adımlar: her madde dokununca ilgili ayara götürür
  const onbKey = () => `rv_onb_${S.my.shop.id}`;
  const onbGet = () => store.get(onbKey(), {}) || {};
  const onbMark = (k) => { if (!S.my || !S.my.shop || isStaff()) return; const o = onbGet(); if (!o[k]) { o[k] = 1; store.set(onbKey(), o); } };
  function firstStepsHtml() {
    const m = S.my;
    if (!m || !m.shop || isStaff()) return '';
    const o = onbGet();
    if (o.hidden) return '';
    const act = m.staff.filter((x) => x.active);
    const W = Wm();
    const steps = [
      ['s-menu', 'Fiyat listeni doldur', 'Hazır listede sadece fiyatı yaz. Boş bıraktığın hizmet görünmez.', m.services.some((v) => v.active)],
      ['s-staff', `${W.ProsAcc} ekle`, `Her ${W.proGen} kendi çizelgesi olur. Farklı fiyatı varsa kartından değiştir.`, act.length > 0],
      ['s-staff', `${W.ProsPoss} fotoğrafını koy`, `${W.ProGen} kartında "Fotoğraf ekle". Müşteri kimi seçtiğini görür.`, act.some((x) => x.photo)],
      ['s-photos', `${W.ShopGen} fotoğraflarını ekle`, W.key === 'berber' ? 'İçeriden, koltuklardan, tabeladan 3-4 fotoğraf.' : 'İçeriden, çalışma alanından, tabeladan 3-4 fotoğraf.', (m.shop.photos || []).length > 0],
      ['s-profile', 'Tam konumunu kaydet', `${capTr(W.shopLoc)}yken "${W.ShopGen} konumunu bu telefondan al". Müşteri mesafeyi ve yolu doğru görür.`, !!o.loc],
      ['s-hours', 'Çalışma saatlerini kontrol et', 'Kapalı günleri ve öğle arasını ayarla.', !!o.hours],
      ['s-link', 'Linkini ve QR kodunu paylaş', 'Instagram biyografi, WhatsApp durumu, aynanın yanına QR.', !!o.link],
    ];
    if (S.push && S.push.state !== 'unsupported') steps.push(['s-push', 'Bildirimleri aç', 'Yeni online randevu gelince telefonun çalsın.', S.push.state === 'on']);
    const done = steps.filter((x) => x[3]).length;
    if (done === steps.length) return '';
    return `<section class="card onb" aria-labelledby="onb-h"><div class="row"><h2 id="onb-h" style="margin:0">İlk adımlar</h2><span class="mut">${done}/${steps.length}</span></div>
      <div class="onb-bar" role="progressbar" aria-label="İlk adımlar" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="${done}"><span style="width:${Math.round((done / steps.length) * 100)}%"></span></div>
      <ol class="onb-list">${steps.map(([id, t, h, ok]) => `<li class="${ok ? 'ok' : ''}"><button class="onb-item" data-act="goto-set" data-v="${id}"><span class="onb-dot" aria-hidden="true">${ok ? '✓' : ''}</span><span><b>${t}</b><small>${h}</small></span><span class="sr-only">${ok ? ', tamamlandı' : ', yapılmadı'}</span></button></li>`).join('')}</ol>
      <button class="lnk" data-act="onb-hide" data-v="">Bu listeyi gizle</button></section>`;
  }
  function statusCard() {
    const m = S.my;
    const st = shopState(m);
    const hasStaff = m.staff.some((x) => x.active);
    const hasSvc = m.services.some((v) => v.active);
    const hasLoc = m.shop.lat != null;
    const hasPhoto = (m.shop.photos || []).length > 0;
    const li = (ok, t) => `<li>${ok ? '<span class="okc" aria-hidden="true">✓</span>' : '<span aria-hidden="true">○</span>'} ${t}<span class="sr-only">${ok ? ', tamamlandı' : ', yapılmadı'}</span></li>`;
    void li; void hasStaff; void hasSvc; void hasLoc; void hasPhoto;
    const todo = '';
    const goBtn = S.route && S.route.tab === 'ayarlar' ? '' : '<a class="btn sec" href="#/berber/ayarlar">Ayarlara git</a>';
    if (st === 'pending') {
      return `<section class="card status pending" role="status"><h2>${Wm().ShopGen} onay bekliyor</h2>
        <p>${m.contact ? `Başvurunu inceliyoruz. İşletme sahibi olduğunu teyit etmek için seni <b>${esc(fmtPhone(m.contact.owner_phone))}</b> numarasından arayacağız.` : '<b>Onay için Ayarlar\'da adını ve cep telefonunu gir.</b>'} Onaylanınca müşteriler ${Wm().shopAccPoss} görür ve randevu alabilir. Genelde 1 iş günü içinde dönüyoruz.</p>
        ${m.contact && !m.contact.verify_photo ? `<div class="vlate"><p><b>Onayı hızlandır:</b> işletmenin dışarıdan, tabelası görünen bir fotoğrafını ekle.</p>
          <label class="btn sec" for="vphoto-late">📷 Tabela fotoğrafı ekle</label><input id="vphoto-late" type="file" accept="image/*" class="sr-only"></div>` : ''}
        ${m.contact && m.contact.verify_photo ? '<p class="mut"><span class="okc">✓</span> Tabela fotoğrafın alındı.</p>' : ''}
        ${todo ? `<p class="mut">Bu sırada şunları tamamla:</p>${todo}${goBtn}` : ''}</section>`;
    }
    if (st === 'rejected') {
      return `<section class="card status bad" role="status"><h2>${Wm().ShopGen} onaylanmadı</h2>
        ${m.shop.review_note ? `<p>Neden: ${esc(m.shop.review_note)}</p>` : ''}
        <p>Bir yanlışlık olduğunu düşünüyorsan ${esc(CFG.contactEmail || '')} adresine yaz.</p></section>`;
    }
    if (st === 'incomplete') {
      return `<section class="card status bad" role="status"><h2>Müşteriler ${Wm().shopAccPoss} henüz göremiyor</h2>
        <p>Görünmen için en az bir personel ve o personele bir hizmet eklemelisin.</p>${todo}${goBtn}</section>`;
    }
    if (st === 'closed') {
      return `<section class="card status bad" role="status"><h2>Online randevu kapalı</h2><p>Müşteriler ${Wm().shopAccPoss} görür ama randevu alamaz. Açmak için Randevular ekranındaki düğmeyi kullan.</p></section>`;
    }
    return `<section class="card status ok" role="status"><p class="okc" style="margin:0">${Wm().ShopGen} müşterilere açık, randevu alınabiliyor.</p>${todo ? `<p class="mut">Daha çok müşteri için:</p>${todo}` : ''}</section>`;
  }

  // Günün çizelgesi: her saat ve her çalışan için ayrı kutu
  const toMin = (t) => { const [a, b] = String(t).split(':').map(Number); return a * 60 + b; };
  const minLabel = (x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
  function scheduleHtml() {
    const m = S.my;
    const s = m.shop;
    const staff = crew(m).filter((st) => st.active);
    if (!staff.length) return '';
    const h = s.hours && s.hours[String(dowOf(m.day))];
    if (!Array.isArray(h)) return `<h2>Günün çizelgesi</h2><p class="card mut">${esc(relDay(m.day))} ${Wm().shop} kapalı. Çalışma saatlerini Ayarlar'dan değiştirebilirsin.</p>`;
    const step = s.slot_minutes || 30;
    const open = toMin(h[0]);
    const close = toMin(h[1]);
    const nowM = m.day === today() ? toMin(nowHM()) : (m.day < today() ? 24 * 60 : -1);
    const live = (m.appts || []).filter((a) => dateOf(a.starts_at) === m.day && (a.status === 'confirmed' || a.status === 'completed'));
    const pick = m.pick;
    let rows = '';
    for (let t = open; t < close; t += step) {
      const label = minLabel(t);
      const cells = staff.map((st) => {
        const a = live.find((x) => x.staff_id === st.id && toMin(hm(x.starts_at)) < t + step && (toMin(hm(x.ends_at)) || 1440) > t);
        if (a) {
          const first = toMin(hm(a.starts_at)) >= t;
          const block = a.kind === 'block';
          const name = block ? (a.customer_name === 'Grup dersi' ? 'Ders' : 'Kapalı') : a.customer_name.split(' ')[0];
          if (!first) return `<span class="cell cont${block ? ' block' : ''}" role="img" aria-label="${label} ${esc(st.name)}: dolu, ${esc(name)} devam ediyor"><span aria-hidden="true">↳</span></span>`;
          return `<button class="cell busy${block ? ' block' : ''}${a.status === 'completed' ? ' done' : ''}" data-act="goto-appt" data-v="${a.id}" aria-label="${label} ${esc(st.name)}: ${esc(block ? 'kapalı' : a.customer_name)}">${esc(name)}</button>`;
        }
        if (t + step <= nowM) return `<span class="cell past" role="img" aria-label="${label} ${esc(st.name)}: geçti"><span aria-hidden="true">–</span></span>`;
        const on = pick && pick.staff === st.id && pick.t === t;
        return `<button class="cell free" aria-pressed="${!!on}" data-act="slot-pick" data-v="${st.id}|${t}" aria-label="${label} ${esc(st.name)}: boş">+</button>`;
      }).join('');
      const brk = s.break_start && s.break_end && label >= s.break_start && label < s.break_end;
      rows += `<div class="srow${brk ? ' brk' : ''}" style="--n:${staff.length}"><span class="stime">${label}${brk ? '<small>mola</small>' : ''}</span>${cells}</div>`;
      if (pick && pick.t === t) rows += quickHtml(staff.find((x) => x.id === pick.staff), t);
    }
    return `<h2 id="h-sched">Günün çizelgesi</h2>
      <p class="hint">Boş kutuya (+) dokun: o saat ve o çalışan için randevu ekle ya da saati kapat. Dolu kutuya dokununca randevunun ayrıntısı açılır.</p>
      <div class="sched card"><div class="srow head" style="--n:${staff.length}"><span></span>${staff.map((st) => `<b class="shead">${esc(st.name)}${(m.dayOff || []).some((c) => !c.staff_id || c.staff_id === st.id) ? '<small class="hot">izinli</small>' : ''}</b>`).join('')}</div>${rows}</div>`;
  }
  function quickHtml(st, t) {
    if (!st) return '';
    const m = S.my;
    const sv = m.services.filter((v) => v.staff_id === st.id && v.active);
    return `<form data-form="quick" class="card qpanel" novalidate aria-labelledby="q-h">
      <h3 id="q-h" tabindex="-1">${esc(relDay(m.day))} ${minLabel(t)}, ${esc(st.name)}</h3>
      <input type="hidden" name="staff" value="${st.id}"><input type="hidden" name="t" value="${t}">
      ${sv.length ? `<label for="q-svc">Hizmet</label><select id="q-svc" name="svc">${sv.map((v) => `<option value="${v.id}">${esc(v.name)} (${v.duration} dk, ${TL(v.price)})</option>`).join('')}</select>
      <label for="q-name">Müşteri adı (isteğe bağlı)</label><input id="q-name" name="name" maxlength="60" autocomplete="off">
      <label for="q-phone">Telefon (isteğe bağlı)</label><input id="q-phone" name="phone" type="tel" inputmode="tel" placeholder="05xx xxx xx xx" autocomplete="off">
      ${CONTACTS ? '<button type="button" class="sm" data-act="contact-pick" data-v="q" style="margin-top:8px">Rehberden seç</button>' : ''}
      <label for="q-note">İsteği (isteğe bağlı)</label><input id="q-note" name="note" maxlength="200" autocomplete="off" placeholder="${Wm().notePh}">` : `<p class="mut">${esc(st.name)} için hizmet yok. Randevu eklemek için Ayarlar'dan hizmet ekle.</p>`}
      <div class="two"><div><label for="q-rep">Tekrar</label><select id="q-rep" name="rep"><option value="0">Tek seferlik</option><option value="1">Her hafta</option><option value="2">2 haftada bir</option><option value="3">3 haftada bir</option><option value="4">4 haftada bir</option></select></div>
      <div><label for="q-cnt">Kaç kez</label><select id="q-cnt" name="cnt">${[4, 6, 8, 12].map((n) => `<option>${n}</option>`).join('')}</select></div></div>
      <div class="acts">${sv.length ? '<button class="sm pri" name="mode" value="appt">Randevu ekle</button>' : ''}
        <button class="sm" name="mode" value="block">Saati kapat</button>
        <button type="button" class="sm" data-act="pick-cancel" data-v="">Vazgeç</button></div>
      <p class="hint">Eklenen ya da kapatılan saati müşteriler online alamaz.</p></form>`;
  }
  // Ustalar şeridi: her usta ayrı kart; dokununca sadece onun randevuları
  function crewStripHtml() {
    const m = S.my;
    const active = m.staff.filter((st) => st.active);
    if (m.role === 'staff' || active.length < 2) return '';
    const isToday = m.day === today();
    const nowIso = new Date().toISOString();
    const live = (m.appts || []).filter((a) => dateOf(a.starts_at) === m.day && a.kind !== 'block' && (a.status === 'confirmed' || a.status === 'completed'));
    const off = (id) => (m.dayOff || []).some((c) => !c.staff_id || c.staff_id === id);
    const card = (id, title, sub, count, av, label) => `<li><button class="crew-card" data-act="focus" data-v="${id}" aria-pressed="${(m.focus || '') === id}" aria-label="${esc(label)}">
      ${av}<span class="crew-tx"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="crew-n" aria-hidden="true">${count}</span></button></li>`;
    const cards = active.map((st) => {
      const mine = live.filter((a) => a.staff_id === st.id).sort((a, b) => (a.starts_at < b.starts_at ? -1 : 1));
      const cur = isToday && mine.find((a) => a.starts_at <= nowIso && a.ends_at > nowIso && a.status === 'confirmed');
      const next = mine.find((a) => (isToday ? a.starts_at > nowIso : true) && a.status === 'confirmed');
      const sub = off(st.id) ? 'İzinli'
        : cur ? `Şimdi: ${cur.customer_name.split(' ')[0]}`
        : next ? `${isToday ? 'Sıradaki' : 'İlk'} ${hm(next.starts_at)}`
        : mine.length ? 'Bugünkü işler bitti' : 'Randevu yok';
      return card(st.id, st.name, sub, mine.length, avatar(st), `${st.name}: ${mine.length} randevu, ${sub}. Sadece onun randevularını göster`);
    }).join('');
    const all = card('', 'Hepsi', `${active.length} ${Wm().pro}`, live.length, '<span class="av ph all" aria-hidden="true">✂</span>', `Bütün ${Wm().pros}: ${live.length} randevu`);
    return `<h2 class="sr-only">${Wm().Pros}</h2><ul class="crew-strip" role="list">${all}${cards}</ul>`;
  }
  function todayHtml() {
    const m = S.my;
    const s = m.shop;
    const staffMode = m.role === 'staff';
    if (m.focus && !m.staff.some((st) => st.id === m.focus && st.active)) m.focus = '';
    const focusName = m.focus ? staffName(m.focus) : '';
    const dayAppts = (m.appts || []).filter((a) => dateOf(a.starts_at) === m.day && (!staffMode || a.staff_id === m.me) && (!m.focus || a.staff_id === m.focus));
    const live = dayAppts.filter((a) => a.kind !== 'block' && (a.status === 'confirmed' || a.status === 'completed'));
    const sum = (arr) => arr.reduce((x, a) => x + (a.price || 0), 0);
    const opts = m.staff.filter((st) => st.active && (!m.focus || st.id === m.focus)).flatMap((st) => m.services.filter((v) => v.staff_id === st.id && v.active)
      .map((v) => `<option value="${st.id}|${v.id}">${esc(st.name)}: ${esc(v.name)} (${v.duration} dk, ${TL(v.price)})</option>`)).join('');
    const waiting = (m.waitlist || []).filter((w) => w.status === 'waiting');
    const freed = dayAppts.some((a) => a.status === 'cancelled') && waiting.length;
    return `${staffMode ? `<h1 style="margin:8px 0 0">${esc(s.name)}</h1><p class="mut">${esc(staffName(m.me))}, burada sadece kendi randevularını görüyorsun.</p>` : `<div class="row" style="margin-top:8px"><h1 style="margin:0">${esc(s.name)}</h1>
      <button class="switch" role="switch" aria-checked="${s.accepting}" data-act="accepting" data-v="">Online randevu ${s.accepting ? 'açık' : 'kapalı'}</button></div>
    ${['live', 'closed'].includes(shopState(m)) ? '' : statusCard()}${firstStepsHtml()}`}
    <div class="daynav"><button class="sm" data-act="day" data-v="-1" aria-label="Önceki gün">‹</button>
      <b>${esc(relDay(m.day))}${m.day !== today() && m.day !== addDays(today(), 1) ? '' : `<br><span class="mut">${esc(dLabel(m.day, { day: 'numeric', month: 'long' }))}</span>`}</b>
      <button class="sm" data-act="day" data-v="1" aria-label="Sonraki gün">›</button></div>
    ${m.day !== today() ? '<button class="lnk" data-act="day" data-v="0">Bugüne dön</button>' : ''}
    ${crewStripHtml()}
    ${focusName ? `<p class="focus-note">Sadece <b>${esc(focusName)}</b> gösteriliyor. <button class="lnk" data-act="focus" data-v="">Hepsini göster</button></p>` : ''}
    <div class="stats">
      <div class="card"><span class="mut">Randevu</span><b>${live.length}</b></div>
      <div class="card"><span class="mut">Beklenen</span><b>${TL(sum(live))}</b></div>
      <div class="card"><span class="mut">Tamamlanan</span><b>${TL(sum(live.filter((a) => a.status === 'completed')))}</b></div>
    </div>
    <p class="hint">Son güncelleme ${esc(hm(new Date(m.loadedAt || Date.now()).toISOString()))}. <button class="lnk" data-act="refresh" data-v="">Yenile</button></p>
    ${freed ? `<p class="card hot">İptal olan saat var ve bekleme listesinde ${waiting.length} kişi bekliyor. Aşağıdan WhatsApp ile haber ver.</p>` : ''}
    ${scheduleHtml()}
    <h2>${focusName ? `${esc(focusName)} randevuları` : 'Randevular'}</h2>
    ${routeHtml(dayAppts)}
    <section class="card">${dayAppts.length ? `<ul class="plain">${dayAppts.map(apptHtml).join('')}</ul>` : '<p class="mut">Bu gün için randevu yok.</p>'}</section>
    ${!staffMode && m.day === today() && opts ? `<details class="card" id="add-box" ${m.addOpen ? 'open' : ''}><summary>Kapıdan gelen müşteriyi sıraya ekle</summary>
      <form data-form="add-appt" novalidate>
        <label for="m-name">Müşteri adı</label><input id="m-name" name="name" required minlength="1" maxlength="60" autocomplete="off">
        <label for="m-phone">Telefon (isteğe bağlı)</label><input id="m-phone" name="phone" type="tel" inputmode="tel" placeholder="05xx xxx xx xx" autocomplete="off">
        ${CONTACTS ? '<button type="button" class="sm" data-act="contact-pick" data-v="m" style="margin-top:8px">Rehberden seç</button>' : ''}
        <label for="m-svc">Personel ve hizmet</label><select id="m-svc" name="svc">${opts}</select>
        <button class="btn" name="mode" value="queue">Sıraya ekle</button>
      </form></details>` : ''}
    ${!staffMode && m.day === today() && m.walkins.length ? queueHtml() : ''}
    ${m.day === today() ? tomorrowHtml() : ''}
    ${!staffMode && (m.waitlist || []).length ? waitlistHtml() : ''}
    ${commissionHtml()}
    ${staffMode ? pushHtml() : ''}
    ${staffMode ? calHtml() : ''}
    ${staffMode ? `<section class="card"><p class="mut">${esc((api.session && api.session.user && api.session.user.email) || '')}</p><button class="btn sec" data-act="logout" data-v="">Çıkış yap</button></section>` : ''}`;
  }
  function apptHtml(a) {
    const m = S.my;
    if (a.kind === 'block' && a.customer_name === 'Grup dersi') {
      return `<li class="appt" id="appt-${a.id}" tabindex="-1"><div class="row"><span class="time">${esc(hm(a.starts_at))}–${esc(hm(a.ends_at))}</span><span class="badge">Grup dersi</span></div>
        <p><b>${esc(a.service_name)}</b></p><p class="mut">${esc(staffName(a.staff_id))} bu saatte ders veriyor.</p>
        <div class="acts"><a class="sm" href="#/berber/dersler">Katılımcıları gör</a></div></li>`;
    }
    if (a.kind === 'block') {
      return `<li class="appt" id="appt-${a.id}" tabindex="-1"><div class="row"><span class="time">${esc(hm(a.starts_at))}–${esc(hm(a.ends_at))}</span><span class="badge">Kapalı</span></div>
        <p class="mut">${esc(staffName(a.staff_id))} bu saatte müşteri almıyor.</p>
        <div class="acts"><button class="sm" data-act="unblock" data-v="${a.id}">Saati aç</button></div></li>`;
    }
    const msg = `Merhaba ${a.customer_name.split(' ')[0]}, ${relDay(dateOf(a.starts_at)).toLocaleLowerCase('tr')} saat ${hm(a.starts_at)} ${m.shop.name} randevunu hatırlatırız. Gelemeyeceksen lütfen haber ver.`;
    const src = a.source === 'web' ? 'online' : a.source === 'walkin' ? 'kapıdan' : 'elle';
    const mins = Math.round((new Date(a.ends_at) - new Date(a.starts_at)) / 60000);
    const t = m.shop.loyalty_target;
    let loyal = '';
    if (t > 0 && a.customer_phone && (a.status === 'confirmed' || a.status === 'completed')) {
      const v = (m.visits || {})[a.customer_phone] || 0;
      if (a.status === 'confirmed') loyal = (v + 1) % t === 0 ? `<p class="hot">Bu ziyaret ödüllü: ${esc(m.shop.loyalty_reward || 'hediye')} (${t}. ziyaret)</p>` : `<p class="mut">Sadakat: ${stamps(v % t, t)} ${v % t}/${t}</p>`;
      else if (v > 0 && v % t === 0) loyal = `<p class="okc">Bu ziyaret ödüllüydü: ${esc(m.shop.loyalty_reward || 'hediye')}</p>`;
    }
    const pk = m.role === 'staff' ? [] : pkgsOf(ckey(a.customer_name, a.customer_phone)).filter((p) => p.used < p.total);
    const pkHtml = pk.map((p) => `<p class="mut">Paket: ${esc(p.title)}, ${p.total - p.used} hakkı kaldı <button class="sm" data-act="pkg-use" data-v="${p.id}">1 hak kullan</button></p>`).join('');
    return `<li class="appt" id="appt-${a.id}" tabindex="-1"><div class="row"><span class="time">${esc(hm(a.starts_at))}–${esc(hm(a.ends_at))}</span><span class="badge st-${a.status}">${STATUS[a.status]}</span></div>
      <p><b>${esc(a.customer_name)}</b> <span class="mut">(${src}${a.series_id ? ', tekrarlayan' : ''})</span></p>
      <p class="mut">${esc(a.service_name)}, ${esc(staffName(a.staff_id))}, ${TL(a.price)}${a.surge ? ' (yoğun gün farkı dahil)' : ''}${a.customer_phone ? `, ${esc(fmtPhone(a.customer_phone))}` : ''}</p>
      ${a.delivery ? deliveryOwnerHtml(a.delivery) : ''}
      ${a.customer_note ? `<p class="wish"><b>İsteği:</b> ${esc(a.customer_note)}</p>` : ''}
      ${loyal}${pkHtml}
      <div class="acts">
        ${a.status === 'confirmed' ? `<button class="sm pri" data-act="st" data-v="${a.id}" data-k="completed">Geldi</button>
          <button class="sm" data-act="st" data-v="${a.id}" data-k="no_show">Gelmedi</button>
          <button class="sm" data-act="st" data-v="${a.id}" data-k="cancelled" data-two="1">İptal et</button>` : ''}
        ${a.customer_phone ? `<a class="sm" href="tel:0${esc(a.customer_phone)}">Ara</a>` : ''}
        ${a.customer_phone && a.status === 'confirmed' ? `<a class="sm" href="${esc(waLink(a.customer_phone, msg))}" target="_blank" rel="noopener">WhatsApp ile hatırlat</a>` : ''}
        ${a.series_id && a.status === 'confirmed' ? `<button class="sm" data-act="series-cancel" data-v="${a.id}" data-two="1">Sonraki tekrarları iptal et</button>` : ''}
        ${a.status === 'confirmed' ? `<a class="sm" data-act="cal-add" data-v="${a.id}" href="${esc(gcal(`${a.customer_name}: ${a.service_name} (${staffName(a.staff_id)})`, a.starts_at, mins, m.shop.name))}" target="_blank" rel="noopener">Takvime ekle</a>` : ''}
      </div></li>`;
  }
  // Yarınki randevular: tek dokunuşla WhatsApp hatırlatması
  function tomorrowHtml() {
    const m = S.my;
    const tmr = addDays(today(), 1);
    const list = (m.appts || []).filter((a) => dateOf(a.starts_at) === tmr && a.status === 'confirmed' && a.kind !== 'block' && a.customer_phone
      && (m.role !== 'staff' || a.staff_id === m.me) && (!m.focus || a.staff_id === m.focus))
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    if (!list.length) return '';
    const done = store.get('rv_wa_rem', []) || [];
    const left = list.filter((a) => !done.includes(a.id)).length;
    const link = shopLink(m.shop.slug);
    return `<details class="card tmr"${left ? ' open' : ''}><summary><b>Yarınki randevular (${list.length})</b> <span class="mut">${left ? `${left} kişiye hatırlatma gönderilmedi` : 'hepsine hatırlatıldı ✓'}</span></summary>
      <p class="hint">Online randevu alan ve hatırlatmayı açan müşteriye uygulama kendisi bildirim gönderir. Diğerlerine buradan WhatsApp'la tek dokunuşla hatırlat.</p>
      <ul class="plain">${list.map((a) => {
        const first = a.customer_name.split(' ')[0];
        const text = `Merhaba ${first}, yarın saat ${hm(a.starts_at)}'da ${m.shop.name}'da ${a.service_name} randevun var. Görüşmek üzere! Gelemeyeceksen lütfen haber ver: ${link}`;
        const ok = done.includes(a.id);
        return `<li class="row tmr-row"><span><b>${esc(hm(a.starts_at))}</b> ${esc(a.customer_name)} <span class="mut">${esc(staffName(a.staff_id))}</span></span>
          ${ok ? '<span class="okc">Hatırlatıldı ✓</span>' : `<a class="sm pri" href="${esc(waLink(a.customer_phone, text))}" target="_blank" rel="noopener" data-act="wa-rem" data-v="${a.id}">WhatsApp'la hatırlat</a>`}</li>`;
      }).join('')}</ul></details>`;
  }
  function queueHtml() {
    const m = S.my;
    const waitBy = {};
    return `<h2>Sıra (kapıdan gelenler)</h2><section class="card"><ul class="plain">${m.walkins.map((w, i) => {
      const sv = svcOf(w.service_id);
      const wait = waitBy[w.staff_id] || 0;
      waitBy[w.staff_id] = wait + (sv ? sv.duration : 30);
      return `<li class="appt"><div class="row"><b>${i + 1}. ${esc(w.name)}</b><span class="mut">${wait ? `tahmini bekleme ${wait} dk` : 'sıradaki'}</span></div>
        <p class="mut">${esc(staffName(w.staff_id))}, ${esc(sv ? sv.name : '')}${w.source === 'qr' ? ' <span class="badge">QR ile geldi</span>' : ''}${w.called_at ? ' <span class="badge open">Çağrıldı</span>' : ''}</p>
        <div class="acts">${w.source === 'qr' && !w.called_at ? `<button class="sm pri" data-act="call-q" data-v="${w.id}">Çağır</button>` : ''}<button class="sm ${w.source === 'qr' && !w.called_at ? '' : 'pri'}" data-act="seat" data-v="${w.id}">Koltuğa aldım</button><button class="sm" data-act="unqueue" data-v="${w.id}">Sıradan çıkar</button></div></li>`;
    }).join('')}</ul></section>`;
  }
  function waitlistHtml() {
    const m = S.my;
    const link = shopLink(m.shop.slug);
    return `<h2>Bekleme listesi (${esc(relDay(m.day))})</h2><section class="card"><ul class="plain">${m.waitlist.map((w) => {
      const text = `Merhaba ${w.name.split(' ')[0]}, ${m.shop.name}'da ${relDay(m.day).toLocaleLowerCase('tr')} için saat boşaldı. Randevu almak için: ${link}`;
      return `<li class="appt"><div class="row"><b>${esc(w.name)}</b><span class="badge">${w.status === 'notified' ? 'Haber verildi' : 'Bekliyor'}</span></div>
        <p class="mut">${esc(fmtPhone(w.phone))}${w.staff_id ? `, ${esc(staffName(w.staff_id))}` : ''}</p>
        <div class="acts"><a class="sm pri" href="${esc(waLink(w.phone, text))}" target="_blank" rel="noopener" data-act="wl-notify" data-v="${w.id}">WhatsApp ile haber ver</a>
        <button class="sm" data-act="wl-del" data-v="${w.id}">Listeden çıkar</button></div></li>`;
    }).join('')}</ul></section>`;
  }
  function commissionHtml() {
    const m = S.my;
    if (!m.staff.length) return '';
    const done = (m.appts || []).filter((a) => a.status === 'completed' && a.kind !== 'block');
    const rows = crew(m).map((st) => {
      const day = done.filter((a) => a.staff_id === st.id && dateOf(a.starts_at) === m.day).reduce((x, a) => x + a.price, 0);
      const week = done.filter((a) => a.staff_id === st.id).reduce((x, a) => x + a.price, 0);
      const pr = (v) => Math.round((v * st.commission) / 100);
      return `<li class="appt"><p><b>${esc(st.name)}</b> <span class="mut">prim oranı %${st.commission}</span></p>
        <p class="mut">${esc(relDay(m.day))}: ${TL(day)} ciro, ${TL(pr(day))} prim. Son 7 gün: ${TL(week)} ciro, ${TL(pr(week))} prim.</p></li>`;
    }).join('');
    return `<h2>Personel prim özeti</h2><section class="card"><ul class="plain">${rows}</ul><p class="hint">Sadece "Geldi" olarak işaretlenen randevular sayılır.</p></section>`;
  }

  // ===================================================================
  // Berber: Müşteriler
  // ===================================================================
  const ckey = (name, phone) => (phone ? phone : `ad:${String(name).trim().toLocaleLowerCase('tr')}`);
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function bdayInputs(i, v) {
    const [mm, dd] = (v || '-').split('-');
    return `<fieldset class="bday"><legend>Doğum günü (isteğe bağlı)</legend><div class="row2">
      <div><label for="bd-${i}" class="sr-only">Gün</label><select id="bd-${i}" name="bday_d"><option value="">Gün</option>${Array.from({ length: 31 }, (_, k) => String(k + 1).padStart(2, '0')).map((d) => `<option ${d === dd ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
      <div><label for="bm-${i}" class="sr-only">Ay</label><select id="bm-${i}" name="bday_m"><option value="">Ay</option>${AYLAR.map((a, k) => `<option value="${String(k + 1).padStart(2, '0')}" ${String(k + 1).padStart(2, '0') === mm ? 'selected' : ''}>${a}</option>`).join('')}</select></div></div></fieldset>`;
  }
  // Önümüzdeki 7 gün içinde doğum günü olanlar
  function bdaySoon(map) {
    const out = [];
    for (let k = 0; k < 7; k += 1) {
      const d = addDays(today(), k);
      const md = d.slice(5);
      for (const c of map.values()) if ((S.my.bdays || {})[c.k] === md && c.phone) out.push({ c, d, k });
    }
    return out;
  }
  // Toplu mesaj: segment seç, mesajı yaz, listeyi tek tek WhatsApp'tan gönder (ücretsiz)
  function blastHtml(all) {
    const m = S.my;
    const B = m.blast || {};
    const link = shopLink(m.shop.slug);
    const now = Date.now();
    const segs = { all: 'Tüm müşteriler', recent: 'Son 3 ayda gelenler', lost: '3 aydan uzun süredir gelmeyenler', loyal: '3 ve daha fazla kez gelenler' };
    const pick = (c) => (B.seg === 'recent' ? c.last && now - new Date(c.last).getTime() <= 90 * 86400000
      : B.seg === 'lost' ? c.last && now - new Date(c.last).getTime() > 90 * 86400000 && !c.upcoming
        : B.seg === 'loyal' ? c.visits >= 3 : true);
    const list = B.seg ? all.filter((c) => c.phone && pick(c)) : [];
    const sent = m.blastSent || {};
    const msg = (c) => String(B.text || '').replace(/\{ad\}/g, c.name.split(' ')[0]).replace(/\{link\}/g, link);
    return `<details class="card" id="blast"${B.seg ? ' open' : ''}><summary>Toplu mesaj gönder (kampanya, duyuru)</summary>
      <p class="hint">Mesajı yaz, kime gideceğini seç; liste hazır olunca her kişiye WhatsApp'tan tek dokunuşla gönder. Ücretsiz, SMS paketi gerekmez.</p>
      <form data-form="blast" novalidate>
        <label for="bl-seg">Kime?</label><select id="bl-seg" name="seg">${Object.entries(segs).map(([k, l]) => `<option value="${k}" ${B.seg === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <label for="bl-text">Mesaj</label><textarea id="bl-text" name="text" maxlength="600" rows="4">${esc(B.text || `Merhaba {ad}, ${m.shop.name} olarak bu hafta tüm hizmetlerde %10 indirim var. Randevu için: {link}`)}</textarea>
        <p class="hint">{ad} yerine müşterinin adı, {link} yerine randevu linkin yazılır.</p>
        <button class="sm pri">Listeyi hazırla</button></form>
      ${B.seg ? (list.length ? `<p><b>${list.length} kişi</b> · ${Object.keys(sent).filter((k) => list.some((c) => c.k === k)).length} gönderildi</p><ul class="plain">${list.map((c) => `<li class="row blast-li"><span>${sent[c.k] ? '✓ ' : ''}<b>${esc(c.name)}</b></span>
        <a class="sm ${sent[c.k] ? '' : 'pri'}" href="${esc(waLink(c.phone, msg(c)))}" target="_blank" rel="noopener" data-act="blast-sent" data-v="${esc(c.k)}">${sent[c.k] ? 'Tekrar gönder' : 'WhatsApp ile gönder'}</a></li>`).join('')}</ul>` : '<p class="mut">Bu gruba uyan müşteri yok.</p>') : ''}
    </details>`;
  }
  function customersHtml() {
    const m = S.my;
    const map = new Map();
    for (const a of m.custRows || []) {
      if (!a.customer_phone && a.customer_name === 'Dükkan müşterisi') continue;
      const k = ckey(a.customer_name, a.customer_phone);
      let c = map.get(k);
      if (!c) { c = { k, name: a.customer_name, phone: a.customer_phone, visits: 0, spent: 0, last: null, noshow: 0, cancel: 0, upcoming: 0 }; map.set(k, c); }
      if (a.customer_note && !c.wish) c.wish = a.customer_note;
      if (a.status === 'completed') { c.visits += 1; c.spent += a.price; if (!c.last || a.starts_at > c.last) { c.last = a.starts_at; c.lastSvc = a.service_name; c.lastPrice = a.price; } }
      else if (a.status === 'no_show') c.noshow += 1;
      else if (a.status === 'cancelled') c.cancel += 1;
      else if (a.status === 'confirmed' && new Date(a.starts_at) > new Date()) c.upcoming += 1;
    }
    const term = S.custSearch.trim().toLocaleLowerCase('tr');
    let list = Array.from(map.values());
    const digits = term.replace(/\D/g, '').replace(/^0/, '');
    if (term) list = list.filter((c) => c.name.toLocaleLowerCase('tr').includes(term) || (digits.length >= 3 && String(c.phone).includes(digits)));
    list.sort((a, b) => String(b.last || '').localeCompare(String(a.last || '')));
    const lt = m.shop.loyalty_target;
    const pkHtml = (c) => {
      const ps = pkgsOf(c.k);
      return `${ps.map((p) => `<div class="row pkg"><span>Paket: <b>${esc(p.title)}</b>, ${p.used}/${p.total} kullanıldı${p.used >= p.total ? ' (bitti)' : ''}</span>
        <span class="acts">${p.used < p.total ? `<button class="sm" data-act="pkg-use" data-v="${p.id}">1 hak kullan</button>` : ''}<button class="sm" data-act="pkg-del" data-v="${p.id}" data-two="1">Sil</button></span></div>`).join('')}
        <details><summary>Paket ekle</summary><form data-form="pkg-add" novalidate><input type="hidden" name="k" value="${esc(c.k)}"><input type="hidden" name="name" value="${esc(c.name)}">
          <div class="two"><div><label for="pt-${esc(c.k)}">Paket adı</label><input id="pt-${esc(c.k)}" name="title" maxlength="60" value="Saç 5'li"></div>
          <div><label for="pn-${esc(c.k)}">Hak sayısı</label><input id="pn-${esc(c.k)}" name="total" type="number" inputmode="numeric" min="1" max="100" value="5"></div></div>
          <p class="hint">Parasını ${Wm().shopLoc} alırsın; uygulama kalan hakkı takip eder.</p><button class="sm pri">Paketi ekle</button></form></details>`;
    };
    const card = (c, i) => `<li class="card"><div class="row"><h3>${esc(c.name)}</h3>${c.noshow >= 2 ? `<span class="badge st-no_show">${c.noshow} kez gelmedi</span>` : ''}</div>
      ${lt > 0 && c.phone ? `<p class="mut">Sadakat: ${stamps(c.visits % lt, lt)} ${c.visits % lt}/${lt}${(c.visits + 1) % lt === 0 ? ' <b>, sıradaki ziyareti ödüllü</b>' : ''}</p>` : ''}
      ${c.wish ? `<p class="wish"><b>Son isteği:</b> ${esc(c.wish)}</p>` : ''}
      <p class="mut">${c.visits} ziyaret, ${TL(c.spent)} harcama${c.last ? `, son ziyaret ${esc(dLabel(dateOf(c.last), { day: 'numeric', month: 'long' }))}${c.lastSvc ? ` (${esc(c.lastSvc)}, ${TL(c.lastPrice)})` : ''}` : ''}${c.upcoming ? `, ${c.upcoming} yaklaşan randevu` : ''}${c.noshow ? `, ${c.noshow} kez gelmedi` : ''}${c.cancel ? `, ${c.cancel} iptal` : ''}.</p>
      ${c.phone ? `<div class="acts"><a class="sm" href="tel:0${esc(c.phone)}">Ara: ${esc(fmtPhone(c.phone))}</a><a class="sm" href="${esc(waLink(c.phone, `Merhaba ${c.name.split(' ')[0]}, `))}" target="_blank" rel="noopener">WhatsApp</a></div>` : ''}
      <form data-form="note" novalidate><input type="hidden" name="k" value="${esc(c.k)}">
        <label for="n-${i}">Not</label><input id="n-${i}" name="note" maxlength="300" value="${esc(m.notes[c.k] || '')}" placeholder="${Wm().custNotePh}">
        ${bdayInputs(i, (m.bdays || {})[c.k])}
        <button class="sm" style="margin-top:8px">Kaydet</button></form>
      ${pkHtml(c)}</li>`;
    const weeks = m.shop.rebook_weeks || 4;
    const now = Date.now();
    const due = term ? [] : Array.from(map.values())
      .filter((c) => c.phone && c.last && !c.upcoming && now - new Date(c.last).getTime() > weeks * 7 * 86400000)
      .sort((a, b) => String(a.last).localeCompare(String(b.last))).slice(0, 40);
    const link = shopLink(m.shop.slug);
    const dueHtml = due.length ? `<details class="card" id="due-box" open><summary>Zamanı gelenler (${due.length})</summary>
      <p class="hint">${weeks} haftadan uzun süredir gelmeyen ve randevusu olmayan müşteriler. Tek dokunuşla davet et.</p>
      <ul class="plain">${due.map((c) => {
        const w = Math.floor((now - new Date(c.last).getTime()) / (7 * 86400000));
        const text = `Merhaba ${c.name.split(' ')[0]}, ${m.shop.name} olarak seni bekliyoruz. Son ziyaretinin üzerinden ${w} hafta geçti. Randevu almak için: ${link}`;
        return `<li class="appt"><div class="row"><b>${esc(c.name)}</b><span class="mut">${w} hafta önce</span></div>
          <div class="acts"><a class="sm pri" href="${esc(waLink(c.phone, text))}" target="_blank" rel="noopener">WhatsApp ile davet et</a></div></li>`;
      }).join('')}</ul></details>` : '';
    const bd = term ? [] : bdaySoon(map);
    const bdHtml = bd.length ? `<section class="card bday-card"><h2 style="margin-top:0">🎂 Doğum günü yaklaşanlar</h2><ul class="plain">${bd.map(({ c, d, k }) => {
      const text = `İyi ki doğdun ${c.name.split(' ')[0]}! 🎉 ${m.shop.name} olarak doğum gününü kutlarız. Bu ay gelişinde sana özel %10 indirim var. Randevu için: ${link}`;
      return `<li class="row appt"><span><b>${esc(c.name)}</b><br><span class="mut">${k === 0 ? 'Bugün' : k === 1 ? 'Yarın' : esc(longDay(d))}</span></span>
        <a class="sm pri" href="${esc(waLink(c.phone, text))}" target="_blank" rel="noopener">Kutla</a></li>`;
    }).join('')}</ul><p class="hint">Mesajdaki indirimi göndermeden önce değiştirebilirsin.</p></section>` : '';
    return `<h1>Müşteriler</h1>
      ${bdHtml}
      ${dueHtml}
      ${term ? '' : blastHtml(Array.from(map.values()))}
      <label for="cust-q">Müşteri ara</label><input id="cust-q" type="search" value="${esc(S.custSearch)}" placeholder="Ad ya da telefon" autocomplete="off">
      <ul class="plain" id="cust-list" aria-live="polite">${list.map(card).join('') || `<li class="card empty"><p class="mut">${term ? 'Aramana uyan müşteri yok.' : 'Henüz müşteri yok. Randevular oluştukça burada listelenir.'}</p></li>`}</ul>`;
  }

  // ===================================================================
  // Berber: Rapor
  // ===================================================================
  function reportHtml() {
    const m = S.my;
    const p = m.rp || 7;
    const from = addDays(today(), -(p - 1));
    const nowIso = new Date().toISOString();
    const rows = (m.rep || []).filter((a) => dateOf(a.starts_at) >= from && a.starts_at <= nowIso);
    const done = rows.filter((a) => a.status === 'completed');
    const ns = rows.filter((a) => a.status === 'no_show').length;
    const ciro = done.reduce((x, a) => x + a.price, 0);
    const kept = rows.filter((a) => a.status !== 'cancelled');
    const online = kept.filter((a) => a.source === 'web').length;
    const pct = (a, b) => (b ? Math.round((a * 100) / b) : 0);
    const staffRows = m.staff.map((st) => {
      const d = done.filter((a) => a.staff_id === st.id);
      const c = d.reduce((x, a) => x + a.price, 0);
      return { st, n: d.length, c, pr: Math.round((c * st.commission) / 100) };
    }).filter((r) => r.n || r.st.active);
    const svc = {};
    done.forEach((a) => { svc[a.service_name] = (svc[a.service_name] || 0) + 1; });
    const top = Object.entries(svc).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const hours = {};
    kept.forEach((a) => { const h = Number(hm(a.starts_at).slice(0, 2)); hours[h] = (hours[h] || 0) + 1; });
    const hk = Object.keys(hours).map(Number);
    const hMin = hk.length ? Math.min(...hk) : 9;
    const hMax = hk.length ? Math.max(...hk) : 20;
    const hMaxV = Math.max(1, ...Object.values(hours));
    const bars = [];
    for (let h = hMin; h <= hMax; h += 1) {
      const v = hours[h] || 0;
      bars.push(`<div class="chart-bar" title="${String(h).padStart(2, '0')}:00, ${v} randevu"><span style="height:${Math.round((v * 100) / hMaxV)}%"></span><small>${String(h).padStart(2, '0')}</small></div>`);
    }
    const busiest = hk.length ? hk.reduce((a, b) => (hours[b] > hours[a] ? b : a)) : null;
    const per = (k, l) => `<button class="sm" aria-pressed="${p === k}" data-act="rp" data-v="${k}">${l}</button>`;
    const cashIn = (m.cash || []).filter((x) => x.day >= from);
    const otherIn = cashIn.filter((x) => x.kind === 'gelir').reduce((a, x) => a + x.amount, 0);
    const out = cashIn.filter((x) => x.kind === 'gider').reduce((a, x) => a + x.amount, 0);
    const clsIn = (m.clsRev || []).filter((c) => dateOf(c.starts_at) >= from && c.starts_at <= nowIso).reduce((a, c) => a + c.price, 0);
    const net = ciro + clsIn + otherIn - out;
    const CASH_CATS = [['gider', ['Kira', 'Malzeme ve ürün', 'Fatura (elektrik, su, internet)', 'Maaş ve prim', 'Vergi ve SGK', 'Reklam', 'Diğer gider']],
      ['gelir', ['Ürün satışı', 'Paket satışı', 'Bahşiş', 'Diğer gelir']]];
    const kasa = m.cash === null ? '<p class="card hot">Kasa için veritabanının 14. parçası gerekiyor.</p>' : `
      <section class="card kasa">
        <ul class="plain kasa-sum">
          <li class="row"><span>Randevu geliri</span><b>${TL(ciro)}</b></li>
          ${clsIn ? `<li class="row"><span>Grup dersi geliri</span><b>${TL(clsIn)}</b></li>` : ''}
          <li class="row"><span>Diğer gelir</span><b>${TL(otherIn)}</b></li>
          <li class="row"><span>Gider</span><b class="neg">−${TL(out)}</b></li>
          <li class="row net"><span>Net kazanç</span><b class="${net < 0 ? 'neg' : 'pos'}">${net < 0 ? '−' : ''}${TL(Math.abs(net))}</b></li>
        </ul>
        <details class="cash-add"${cashIn.length ? '' : ' open'}><summary class="sm pri">Gelir ya da gider ekle</summary>
        <form data-form="cash" novalidate>
          <label for="c-cat">Ne için?</label><select id="c-cat" name="cat">${CASH_CATS.map(([k, list]) => `<optgroup label="${k === 'gider' ? 'Gider' : 'Gelir'}">${list.map((c) => `<option value="${k}|${esc(c)}">${esc(c)}</option>`).join('')}</optgroup>`).join('')}</select>
          <div class="row2"><div><label for="c-amt">Tutar (₺)</label><input id="c-amt" name="amount" inputmode="numeric" required placeholder="Örn. 2500"></div>
          <div><label for="c-day">Tarih</label><input id="c-day" name="day" type="date" value="${today()}" max="${today()}"></div></div>
          <label for="c-note">Not (isteğe bağlı)</label><input id="c-note" name="note" maxlength="200" placeholder="Örn. Aralık kirası">
          <button class="btn">Kaydet</button></form></details>
        ${cashIn.length ? `<ul class="plain cash-list">${cashIn.map((x) => `<li class="row"><span><b>${esc(x.category)}</b>${x.note ? ` <span class="mut">· ${esc(x.note)}</span>` : ''}<br><small class="mut">${esc(dLabel(x.day, { day: 'numeric', month: 'long' }))}</small></span>
          <span class="cash-amt"><b class="${x.kind === 'gider' ? 'neg' : 'pos'}">${x.kind === 'gider' ? '−' : '+'}${TL(x.amount)}</b><button class="lnk" data-act="cash-del" data-v="${x.id}" data-two="1" aria-label="${esc(x.category)} kaydını sil">Sil</button></span></li>`).join('')}</ul>` : '<p class="hint">Kira, malzeme gibi giderlerini ve randevu dışı gelirlerini (ürün satışı gibi) yaz; net kazancın burada görünsün.</p>'}
      </section>`;
    return `<h1>Kasa ve rapor</h1>
      <div class="acts" role="group" aria-label="Dönem" style="margin-bottom:12px">${per(1, 'Bugün')}${per(7, 'Son 7 gün')}${per(30, 'Son 30 gün')}</div>
      ${kasa}
      <h2>Randevular</h2>
      <div class="stats">
        <div class="card"><span class="mut">Ciro</span><b>${TL(ciro)}</b></div>
        <div class="card"><span class="mut">Müşteri</span><b>${done.length}</b></div>
        <div class="card"><span class="mut">Ortalama</span><b>${TL(done.length ? Math.round(ciro / done.length) : 0)}</b></div>
        <div class="card"><span class="mut">Gelmeyen</span><b>%${pct(ns, done.length + ns)}</b></div>
        <div class="card"><span class="mut">Online</span><b>%${pct(online, kept.length)}</b></div>
        <div class="card"><span class="mut">İptal</span><b>${rows.length - kept.length}</b></div>
      </div>
      <p class="hint">Sadece "Geldi" işaretlenen randevular ciroya girer. Kapıdan gelenler dahil.</p>
      <h2>Personel</h2><section class="card"><ul class="plain">${staffRows.map((r) => `<li class="appt"><div class="row"><b>${esc(r.st.name)}</b><b>${TL(r.c)}</b></div>
        <p class="mut">${r.n} müşteri, prim %${r.st.commission}: ${TL(r.pr)}</p></li>`).join('') || '<li class="mut">Henüz veri yok.</li>'}</ul></section>
      <h2>En yoğun saatler</h2><section class="card">${hk.length ? `<div class="bars" role="img" aria-label="Saatlere göre randevu sayısı. En yoğun saat ${String(busiest).padStart(2, '0')}:00.">${bars.join('')}</div>
        <p class="hint">En yoğun saat ${String(busiest).padStart(2, '0')}:00. Boş saatler için kampanya düşünebilirsin.</p>` : '<p class="mut">Henüz veri yok.</p>'}</section>
      <h2>En çok yapılan hizmetler</h2><section class="card">${top.length ? `<ul class="plain">${top.map(([n, c]) => `<li class="row"><span>${esc(n)}</span><b>${c}</b></li>`).join('')}</ul>` : '<p class="mut">Henüz veri yok.</p>'}</section>`;
  }

  // ===================================================================
  // İşletme: Grup dersleri
  // ===================================================================
  function classesHtml() {
    const m = S.my;
    const W = Wm();
    if (m.classes === null) return '<h1>Grup dersleri</h1><p class="card hot">Grup dersleri için veritabanının 14. parçası gerekiyor.</p>';
    const crew = m.staff.filter((st) => st.active);
    const ph = { pilates: 'Örn. Reformer grup', ders: 'Örn. LGS matematik grubu', spa: 'Örn. Nefes ve esneme', saglik: 'Örn. Sağlıklı beslenme atölyesi', guzellik: 'Örn. Makyaj atölyesi' }[W.key] || 'Örn. Grup dersi';
    const nowIso = new Date().toISOString();
    const up = (m.classes || []).filter((c) => c.ends_at > nowIso);
    const BS = { confirmed: 'Kayıtlı', attended: 'Geldi', no_show: 'Gelmedi' };
    let lastDay = '';
    const list = up.map((c) => {
      const bs = (m.cbook || []).filter((b) => b.class_id === c.id);
      const st = crew.find((x) => x.id === c.staff_id) || m.staff.find((x) => x.id === c.staff_id) || {};
      const d = dateOf(c.starts_at);
      const head = d !== lastDay ? `<h3 class="cl-dayh">${esc(relDay(d))}</h3>` : '';
      lastDay = d;
      return `${head}<details class="card cl-own"><summary><span><b>${esc(hm(c.starts_at))} · ${esc(c.title)}</b><br><span class="mut">${esc(st.name || '')} · ${c.price ? TL(c.price) : 'Ücretsiz'}</span></span>
        <span class="badge ${bs.length >= c.capacity ? 'st-cancelled' : 'st-confirmed'}">${bs.length}/${c.capacity} kişi</span></summary>
        ${bs.length ? `<ul class="plain">${bs.map((b) => `<li class="row cb-row"><span><b>${esc(b.name)}</b><br><a class="mut" href="tel:0${esc(b.phone)}">${esc(fmtPhone(b.phone))}</a> · <span class="mut">${esc(BS[b.status] || b.status)}</span></span>
          <span class="acts"><button class="sm" aria-pressed="${b.status === 'attended'}" data-act="cb-mark" data-v="${b.id}|attended">Geldi</button><button class="sm" aria-pressed="${b.status === 'no_show'}" data-act="cb-mark" data-v="${b.id}|no_show">Gelmedi</button></span></li>`).join('')}</ul>`
          : '<p class="mut">Henüz kimse yazılmadı. Ders linkini paylaş: müşteriler işletme sayfandaki "Grup dersleri" bölümünden yazılır.</p>'}
        <div class="acts"><a class="sm" href="${esc(waLink('', `${c.title}, ${relDay(d)} ${hm(c.starts_at)}. Yer ayırmak için: ${shopLink(m.shop.slug)}`))}" target="_blank" rel="noopener">WhatsApp'ta paylaş</a>
          <button class="sm" data-act="class-del" data-v="${c.id}|0" data-two="1">Bu dersi sil</button>
          ${c.series_id && up.filter((x) => x.series_id === c.series_id).length > 1 ? `<button class="sm" data-act="class-del" data-v="${c.id}|1" data-two="1">Bu ve sonraki haftaları sil</button>` : ''}</div>
        ${bs.length ? '<p class="hint">Dersi silersen kayıtlı kişiler de silinir. Önce onlara haber ver.</p>' : ''}</details>`;
    }).join('');
    const opts = DURS.filter((x) => x >= 20).map((x) => `<option value="${x}" ${x === 50 ? 'selected' : ''}>${x} dk</option>`).join('');
    return `<h1>Grup dersleri</h1>
      <p class="mut">Kontenjanlı ders ya da etkinlik aç. Müşteriler yer varsa ${W.shopGen} sayfasından adını ve telefonunu yazıp katılır; dolunca kayıt kapanır. Ders saatinde ${W.proGen} takvimi birebir randevuya kapanır.</p>
      <details class="card cl-new"${up.length ? '' : ' open'}><summary class="sm pri">Yeni ders aç</summary>
      ${crew.length ? `<form data-form="class-new" novalidate>
        <label for="k-title">Dersin adı</label><input id="k-title" name="title" required minlength="2" maxlength="60" placeholder="${esc(ph)}">
        <label for="k-staff">${W.Pro}</label><select id="k-staff" name="staff">${crew.map((st) => `<option value="${st.id}">${esc(st.name)}</option>`).join('')}</select>
        <div class="row2"><div><label for="k-day">İlk gün</label><input id="k-day" name="day" type="date" required value="${addDays(today(), 1)}" min="${today()}"></div>
        <div><label for="k-time">Saat</label><input id="k-time" name="time" type="time" required value="18:00" step="300"></div></div>
        <div class="row2"><div><label for="k-dur">Süre</label><select id="k-dur" name="dur">${opts}</select></div>
        <div><label for="k-cap">Kontenjan (kişi)</label><input id="k-cap" name="capacity" inputmode="numeric" required value="8"></div></div>
        <div class="row2"><div><label for="k-price">Kişi başı ücret (₺)</label><input id="k-price" name="price" inputmode="numeric" placeholder="0 = ücretsiz"></div>
        <div><label for="k-weeks">Tekrar</label><select id="k-weeks" name="weeks"><option value="1">Sadece bu gün</option><option value="4">4 hafta, her hafta</option><option value="8" selected>8 hafta, her hafta</option><option value="12">12 hafta, her hafta</option></select></div></div>
        <button class="btn">Dersi aç</button></form>` : `<p class="mut">Önce Ayarlar'dan en az bir ${W.pro} ekle.</p>`}</details>
      <h2>Yaklaşan dersler</h2>${list || '<p class="card mut">Henüz ders yok.</p>'}`;
  }

  // ===================================================================
  // Berber: Ayarlar
  // ===================================================================
  function drawQr() {
    if (!S.my || !S.my.shop) return;
    drawQrInto('#qr-box', shopLink(S.my.shop.slug), `${Wm().Shop} randevu linkinin QR kodu`);
    drawQrInto('#qr-sira', queueLink(S.my.shop.slug), 'Kapıdan sıraya girme QR kodu');
  }
  const queueLink = (slug) => `${custUrl()}#/b/${slug}/sira`;
  function drawQrInto(sel, text, label) {
    const box = $(sel);
    if (!box) return;
    if (typeof window.qrcode !== 'function') { box.innerHTML = '<p class="mut">QR kod için internet bağlantısı gerekiyor.</p>'; setTimeout(() => { if (typeof window.qrcode === 'function') drawQr(); }, 1500); return; }
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      const n = qr.getModuleCount();
      let p = '';
      for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (qr.isDark(r, c)) p += `M${c + 4} ${r + 4}h1v1h-1z`;
      box.innerHTML = `<svg class="qr" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="${esc(label)}"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#000"/></svg>`;
    } catch { box.innerHTML = '<p class="mut">QR kod oluşturulamadı.</p>'; }
  }
  // Türe göre sık sunulan hizmetler: işletme sadece fiyat yazar, boş bıraktığı hizmet görünmez.
  // [ad, süre (dk), "'den başlayan" fiyat mı, grup]
  const CATALOGS = {
    cicek: [
      ['Tek kırmızı gül', 15, 0, 'Gül'], ["5'li gül buketi", 30, 0, 'Gül'], ["11'li gül buketi", 30, 0, 'Gül'], ["21'li gül buketi", 30, 0, 'Gül'], ['50 gül demeti', 45, 0, 'Gül'],
      ['Kutuda güller', 30, 0, 'Kutuda ve aranjman'], ['Aranjman (vazoda)', 45, 1, 'Kutuda ve aranjman'],
      ['Papatya buketi', 30, 0, 'Buket'], ['Ayçiçeği buketi', 30, 0, 'Buket'], ['Lale buketi', 30, 0, 'Buket'], ['Lilyum buketi', 30, 0, 'Buket'], ['Gerbera buketi', 30, 0, 'Buket'], ['Karışık mevsim buketi', 30, 0, 'Buket'],
      ['Orkide (saksıda, çift dal)', 15, 0, 'Saksı'], ['Sukulent / kaktüs', 15, 0, 'Saksı'], ['Çiçek + çikolata', 30, 0, 'Hediye'],
    ],
    berber: [
      ['Saç', 30, 0, 'Saç ve sakal'], ['Sakal', 20, 0, 'Saç ve sakal'], ['Saç + sakal', 45, 0, 'Saç ve sakal'], ['Çocuk tıraşı (12 yaş altı)', 25, 0, 'Saç ve sakal'],
      ['Yıkama + fön', 15, 0, 'Saç ve sakal'], ['Damat tıraşı', 90, 0, 'Saç ve sakal'],
      ['Saç boyama', 60, 1, 'Boya ve bakım'], ['Sakal boyama', 30, 0, 'Boya ve bakım'], ['Keratin bakımı', 90, 1, 'Boya ve bakım'], ['Bakım paketi (saç + sakal + maske)', 75, 0, 'Boya ve bakım'],
      ['Yüz maskesi', 15, 0, 'Yüz'], ['Cilt bakımı', 40, 0, 'Yüz'], ['Kaş alma', 10, 0, 'Yüz'], ['Ağda (yüz)', 15, 0, 'Yüz'],
    ],
    kuafor: [
      ['Fön', 30, 0, 'Saç'], ['Kesim + fön', 60, 0, 'Saç'], ['Saç kesimi', 45, 0, 'Saç'], ['Maşa / dalga', 45, 0, 'Saç'], ['Topuz', 60, 0, 'Saç'],
      ['Örgü', 45, 0, 'Saç'], ['Çocuk saç kesimi', 30, 0, 'Saç'], ['Nişan / abiye başı', 90, 0, 'Saç'], ['Gelin başı', 120, 0, 'Saç'],
      ['Saç boyama (dip)', 90, 1, 'Renk'], ['Saç boyama (tüm saç)', 120, 1, 'Renk'], ['Röfle', 150, 1, 'Renk'], ['Balyaj', 180, 1, 'Renk'], ['Ombre', 180, 1, 'Renk'], ['Renk açma', 150, 1, 'Renk'],
      ['Keratin bakımı', 150, 1, 'Bakım'], ['Brezilya fönü', 150, 1, 'Bakım'], ['Saç botoksu', 90, 1, 'Bakım'], ['Saç bakımı / maske', 30, 0, 'Bakım'], ['Perma', 120, 1, 'Bakım'],
      ['Manikür', 40, 0, 'El, ayak ve yüz'], ['Pedikür', 50, 0, 'El, ayak ve yüz'], ['Kalıcı oje', 60, 0, 'El, ayak ve yüz'], ['Kaş alma', 15, 0, 'El, ayak ve yüz'],
      ['Makyaj', 60, 0, 'El, ayak ve yüz'], ['Gelin makyajı', 90, 0, 'El, ayak ve yüz'],
    ],
    guzellik: [
      ['Cilt bakımı', 60, 0, 'Cilt'], ['Hydrafacial', 60, 0, 'Cilt'], ['Dermapen', 60, 0, 'Cilt'], ['Kimyasal peeling', 45, 0, 'Cilt'], ['Akne bakımı', 60, 0, 'Cilt'],
      ['Lazer epilasyon (bölgesel)', 30, 1, 'Epilasyon ve ağda'], ['Lazer epilasyon (tüm vücut)', 90, 1, 'Epilasyon ve ağda'], ['Ağda (yüz)', 15, 0, 'Epilasyon ve ağda'],
      ['Ağda (koltuk altı)', 15, 0, 'Epilasyon ve ağda'], ['Ağda (bacak)', 40, 0, 'Epilasyon ve ağda'], ['Ağda (tüm vücut)', 90, 0, 'Epilasyon ve ağda'],
      ['Kaş alma', 15, 0, 'Kaş ve kirpik'], ['Kaş dizaynı', 30, 0, 'Kaş ve kirpik'], ['Kaş laminasyonu', 45, 0, 'Kaş ve kirpik'], ['Kirpik lifting', 60, 0, 'Kaş ve kirpik'],
      ['İpek kirpik', 90, 0, 'Kaş ve kirpik'], ['Microblading', 120, 1, 'Kaş ve kirpik'],
      ['Manikür', 40, 0, 'Tırnak'], ['Pedikür', 50, 0, 'Tırnak'], ['Kalıcı oje', 60, 0, 'Tırnak'], ['Protez tırnak', 90, 0, 'Tırnak'], ['Nail art', 30, 1, 'Tırnak'],
      ['Masaj (60 dk)', 60, 0, 'Vücut ve makyaj'], ['Bölgesel incelme', 45, 1, 'Vücut ve makyaj'], ['Makyaj', 60, 0, 'Vücut ve makyaj'],
    ],
    spa: [
      ['Klasik masaj (60 dk)', 60, 0, 'Masaj'], ['Klasik masaj (90 dk)', 90, 0, 'Masaj'], ['Aromaterapi masajı', 60, 0, 'Masaj'], ['Derin doku masajı', 60, 0, 'Masaj'],
      ['Sıcak taş masajı', 75, 0, 'Masaj'], ['Bali masajı', 60, 0, 'Masaj'], ['Thai masajı', 60, 0, 'Masaj'], ['Refleksoloji', 45, 0, 'Masaj'], ['Çift masajı', 60, 0, 'Masaj'],
      ['Kese köpük', 30, 0, 'Hamam ve spa'], ['Hamam paketi', 90, 0, 'Hamam ve spa'], ['Sauna + buhar', 45, 0, 'Hamam ve spa'], ['Vücut peelingi', 45, 0, 'Hamam ve spa'],
    ],
    pilates: [
      ['Reformer pilates (birebir)', 50, 0, 'Pilates'], ['Reformer pilates (düet)', 50, 0, 'Pilates'], ['Reformer pilates (grup)', 50, 0, 'Pilates'], ['Mat pilates', 50, 0, 'Pilates'],
      ['Deneme dersi', 50, 0, 'Pilates'], ['Hamile pilatesi', 50, 0, 'Pilates'],
      ['Yoga (birebir)', 60, 0, 'Yoga ve diğer'], ['Yoga (grup)', 60, 0, 'Yoga ve diğer'], ['Meditasyon', 45, 0, 'Yoga ve diğer'], ['Fonksiyonel antrenman', 50, 0, 'Yoga ve diğer'],
    ],
    saglik: [
      ['Diyetisyen ilk görüşme', 45, 0, 'Beslenme'], ['Diyetisyen kontrol', 20, 0, 'Beslenme'], ['Online diyet görüşmesi', 30, 0, 'Beslenme'],
      ['Psikolojik danışmanlık', 50, 0, 'Psikoloji'], ['Çift terapisi', 60, 0, 'Psikoloji'], ['Çocuk / ergen görüşmesi', 50, 0, 'Psikoloji'], ['Online görüşme', 50, 0, 'Psikoloji'],
      ['Fizyoterapi seansı', 45, 0, 'Fizyoterapi'], ['Manuel terapi', 45, 0, 'Fizyoterapi'], ['Kinesyo bantlama', 20, 0, 'Fizyoterapi'],
      ['Muayene', 20, 0, 'Muayene'], ['Kontrol muayenesi', 15, 0, 'Muayene'], ['Diş kontrolü', 30, 0, 'Muayene'], ['Diş temizliği', 45, 0, 'Muayene'],
    ],
    dovme: [
      ['Küçük dövme (5 cm\'ye kadar)', 60, 1, 'Dövme'], ['Orta boy dövme', 120, 1, 'Dövme'], ['Büyük dövme (seans)', 180, 1, 'Dövme'], ['Yazı dövme', 60, 1, 'Dövme'],
      ['Dövme kapatma', 120, 1, 'Dövme'], ['Tasarım görüşmesi', 30, 0, 'Dövme'], ['Rötuş', 30, 0, 'Dövme'],
      ['Kulak piercing', 15, 0, 'Piercing'], ['Burun piercing', 15, 0, 'Piercing'], ['Göbek piercing', 20, 0, 'Piercing'], ['Dövme silme (lazer)', 30, 1, 'Silme'],
    ],
    pet: [
      ['Muayene', 20, 0, 'Veteriner'], ['Karma aşı', 15, 0, 'Veteriner'], ['Kuduz aşısı', 15, 0, 'Veteriner'], ['İç-dış parazit', 15, 0, 'Veteriner'],
      ['Mikroçip', 15, 0, 'Veteriner'], ['Kısırlaştırma', 120, 1, 'Veteriner'], ['Diş taşı temizliği', 60, 1, 'Veteriner'],
      ['Kedi tıraşı', 60, 1, 'Pet kuaför'], ['Köpek tıraşı (küçük ırk)', 60, 0, 'Pet kuaför'], ['Köpek tıraşı (büyük ırk)', 120, 1, 'Pet kuaför'], ['Banyo + tarama', 45, 1, 'Pet kuaför'], ['Tırnak kesimi', 15, 0, 'Pet kuaför'],
    ],
    oto: [
      ['Dış yıkama', 20, 0, 'Yıkama'], ['İç dış yıkama', 45, 0, 'Yıkama'], ['Detaylı iç temizlik', 120, 1, 'Yıkama'], ['Motor yıkama', 30, 0, 'Yıkama'], ['Koltuk yıkama', 120, 1, 'Yıkama'],
      ['Pasta cila', 180, 1, 'Bakım'], ['Seramik kaplama', 240, 1, 'Bakım'], ['Far temizliği', 45, 0, 'Bakım'], ['Yağ değişimi', 30, 1, 'Bakım'], ['Lastik değişimi', 30, 0, 'Bakım'],
      ['Mobil iç dış yıkama (adrese)', 60, 0, 'Mobil (adrese)'], ['Mobil dış yıkama (susuz)', 40, 0, 'Mobil (adrese)'], ['Mobil detaylı iç temizlik', 150, 1, 'Mobil (adrese)'],
      ['Mobil koltuk ve döşeme yıkama', 120, 1, 'Mobil (adrese)'], ['Mobil buharlı motor temizliği', 45, 0, 'Mobil (adrese)'], ['Mobil pasta cila', 180, 1, 'Mobil (adrese)'],
    ],
    ders: [
      ['Deneme dersi', 40, 0, 'Ders'], ['Birebir ders (60 dk)', 60, 0, 'Ders'], ['Birebir ders (90 dk)', 90, 0, 'Ders'], ['Online ders', 60, 0, 'Ders'], ['Grup dersi', 90, 0, 'Ders'],
      ['LGS hazırlık', 60, 0, 'Sınav hazırlık'], ['YKS hazırlık', 60, 0, 'Sınav hazırlık'], ['İngilizce konuşma', 60, 0, 'Dil'], ['Müzik dersi', 45, 0, 'Sanat ve müzik'], ['Resim dersi', 60, 0, 'Sanat ve müzik'],
    ],
  };
  const DURS = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90, 105, 120, 150, 180, 210, 240];
  function priceListHtml() {
    const m = S.my;
    const crewAll = m.staff.filter((st) => st.active);
    if (!crewAll.length) return '';
    const W = Wm();
    const CATALOG = CATALOGS[W.key];
    const names = [...new Set([...CATALOG.map((c) => c[0]), ...m.services.filter((v) => !v.compare_price).map((v) => v.name)])];
    const multi = crewAll.length > 1;
    let lastGroup = '';
    const rows = names.map((n, i) => {
      const per = crewAll.map((st) => m.services.find((v) => v.staff_id === st.id && v.name === n && v.active));
      const offered = per.filter(Boolean).map((v) => v.price);
      const same = offered.length === 0 || (offered.length === crewAll.length && offered.every((x) => x === offered[0]));
      const cat = CATALOG.find((c) => c[0] === n);
      const dur = (per.find(Boolean) || {}).duration || (cat ? cat[1] : 30);
      const durs = DURS.includes(dur) ? DURS : [...DURS, dur].sort((a, b) => a - b);
      const ex = per.find(Boolean);
      const from = ex ? !!ex.price_from : !!(cat && cat[2]);
      const group = cat ? cat[3] : 'Diğer hizmetlerin';
      const gh = group !== lastGroup ? `<h3 class="pl-g">${esc(group)}</h3>` : '';
      lastGroup = group;
      return `${gh}<div class="pl-row${offered.length ? ' on' : ''}" data-i="${i}"><input type="hidden" name="n${i}" value="${esc(n)}">
        <label for="pl-p-${i}" class="pl-name">${esc(n)}</label>
        <span class="pl-in"><input id="pl-p-${i}" name="p${i}" type="number" inputmode="numeric" min="0" max="100000" step="5" placeholder="${same ? 'Yok' : `${W.ProDat} göre`}" value="${same && offered.length ? offered[0] : ''}" aria-describedby="pl-help"><span aria-hidden="true">₺</span></span>
        <span class="pl-dur"><label class="sr-only" for="pl-d-${i}">${esc(n)} süresi</label><select id="pl-d-${i}" name="d${i}" data-orig="${dur}">${durs.map((x) => `<option value="${x}" ${x === dur ? 'selected' : ''}>${x} dk</option>`).join('')}</select></span>
        ${from || !cat || cat[2] ? `<label class="pl-from"><input type="checkbox" name="f${i}" ${from ? 'checked' : ''}> Fiyat "'den başlar" (uzunluğa ya da bölgeye göre değişir)</label>` : ''}
        ${multi ? `<details class="pl-staff" ${same ? '' : 'open'}><summary>${W.ProDat} göre farklı fiyat</summary>${crewAll.map((st, k) => `<div class="pl-srow"><label for="pl-s-${i}-${k}">${esc(st.name)}</label>
          <span class="pl-in"><input id="pl-s-${i}-${k}" name="s${i}:${st.id}" type="number" inputmode="numeric" min="0" max="100000" step="5" placeholder="Yapmıyor" value="${per[k] ? per[k].price : ''}"><span aria-hidden="true">₺</span></span></div>`).join('')}</details>` : ''}
      </div>`;
    }).join('');
    return `<section class="card" id="s-menu"><h2 style="margin-top:0">Fiyat listesi</h2>
      <p class="mut" id="pl-help">Sadece fiyatları yaz. Fiyatı boş bıraktığın hizmet ${W.shopPossLoc} görünmez. Fiyatı ${W.fromWhy} göre değişen hizmetlerde "'den başlar" işaretli kalsın; müşteri "800 ₺'den" diye görür. ${multi ? `Fiyat bütün ${W.prosDat} uygulanır; bir ${W.proGen} fiyatı farklıysa ya da o hizmeti yapmıyorsa "${W.ProDat} göre farklı fiyat"ı aç.` : ''}</p>
      <form data-form="price-list" novalidate><div class="pl">${rows}</div>
        <div class="pl-row pl-new"><label for="pl-nx" class="pl-name">Başka hizmet</label>
          <input id="pl-nx" name="nx" maxlength="40" placeholder="Hizmet adı" list="svc-names">
          <span class="pl-in"><label class="sr-only" for="pl-px">Başka hizmetin fiyatı</label><input id="pl-px" name="px" type="number" inputmode="numeric" min="0" max="100000" step="5" placeholder="Fiyat"><span aria-hidden="true">₺</span></span>
          <span class="pl-dur"><label class="sr-only" for="pl-dx">Başka hizmetin süresi</label><select id="pl-dx" name="dx">${DURS.map((x) => `<option value="${x}" ${x === 30 ? 'selected' : ''}>${x} dk</option>`).join('')}</select></span></div>
        <button class="btn">Fiyat listesini kaydet</button></form></section>`;
  }
  function timeHtml() {
    const m = S.my;
    const s = m.shop;
    if (m.closures == null) return '';
    const who = (id) => (id ? staffName(id) : `Bütün ${Wm().shop}`);
    const span = (c) => (c.day_from === c.day_to ? longDay(c.day_from) : `${dLabel(c.day_from, { day: 'numeric', month: 'long' })} – ${dLabel(c.day_to, { day: 'numeric', month: 'long' })}`);
    return `<section class="card" id="s-time"><h2 style="margin-top:0">Mola, izin ve boşluk</h2>
      <form data-form="breaks" novalidate>
        <p class="mut">Öğle arası her gün bütün ${Wm().pros} için kapalı olur. Boş bırakırsan mola yok.</p>
        <div class="two"><div><label for="b-s">Mola başı</label><input id="b-s" name="break_start" type="time" value="${esc(s.break_start || '')}"></div>
        <div><label for="b-e">Mola sonu</label><input id="b-e" name="break_end" type="time" value="${esc(s.break_end || '')}"></div></div>
        <label for="b-buf">Randevular arası boşluk</label><select id="b-buf" name="buffer">${[0, 5, 10, 15, 20].map((x) => `<option value="${x}" ${(s.buffer_minutes || 0) === x ? 'selected' : ''}>${x ? `${x} dakika (temizlik, hazırlık)` : 'Boşluk yok'}</option>`).join('')}</select>
        <p class="hint">Müşteri bu boşluğu görmez; sadece arka arkaya randevu verilmez.</p>
        <button class="btn sec">Kaydet</button></form>
      <h3>İzin günleri</h3>
      ${m.closures.length ? `<ul class="plain">${m.closures.map((c) => `<li class="row pkg"><span><b>${esc(who(c.staff_id))}</b>: ${esc(span(c))}${c.note ? ` <span class="mut">(${esc(c.note)})</span>` : ''}</span><button class="sm" data-act="closure-del" data-v="${c.id}" data-two="1">Sil</button></li>`).join('')}</ul>` : '<p class="mut">Yaklaşan izin yok.</p>'}
      <form data-form="closure-add" class="svc-row" novalidate>
        <label for="cl-who">Kim</label><select id="cl-who" name="staff"><option value="">Bütün ${Wm().shop} (tatil)</option>${m.staff.filter((st) => st.active).map((st) => `<option value="${st.id}">${esc(st.name)}</option>`).join('')}</select>
        <div class="two"><div><label for="cl-from">İlk gün</label><input id="cl-from" name="from" type="date" min="${today()}" value="${today()}"></div>
        <div><label for="cl-to">Son gün</label><input id="cl-to" name="to" type="date" min="${today()}" value="${today()}"></div></div>
        <label for="cl-note">Not (isteğe bağlı)</label><input id="cl-note" name="note" maxlength="80" placeholder="Örn. Bayram, yıllık izin">
        <p class="hint">Bu günlerde müşteri o ${Wm().proAbl} (ya da ${Wm().shopAbl}) online randevu alamaz. Var olan randevular silinmez.</p>
        <button class="btn sec">İzni ekle</button></form></section>`;
  }
  function dealsHtml() {
    const s = S.my.shop;
    if (!Array.isArray(s.off_peak)) return '';
    return `<section class="card" id="s-deals"><h2 style="margin-top:0">İndirimli saatler</h2>
      <p class="mut">Boş geçen saatleri doldur: bu saatlerde online randevu indirimli olur. Müşteri listede "İndirimli saat" rozetini görür.</p>
      ${s.off_peak.length ? `<ul class="plain">${s.off_peak.map((r, i) => `<li class="row pkg"><span>${esc(dealText(r))}</span><button class="sm" data-act="deal-del" data-v="${i}" data-two="1">Sil</button></li>`).join('')}</ul>` : ''}
      <form data-form="deal-add" class="svc-row" novalidate><fieldset class="days"><legend>Günler</legend>${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label class="chk"><input type="checkbox" name="g${d}" ${d >= 1 && d <= 5 ? 'checked' : ''}>${DOW_SHORT[d]}</label>`).join('')}</fieldset>
        <div class="two"><div><label for="dl-f">Başlangıç</label><input id="dl-f" name="from" type="time" value="10:00"></div><div><label for="dl-t">Bitiş</label><input id="dl-t" name="to" type="time" value="13:00"></div></div>
        <label for="dl-p">İndirim</label><select id="dl-p" name="pct">${[5, 10, 15, 20, 25, 30, 40, 50].map((x) => `<option value="${x}" ${x === 15 ? 'selected' : ''}>%${x}</option>`).join('')}</select>
        <button class="btn sec">İndirimli saat ekle</button></form></section>`;
  }
  function bundleHtml() {
    const m = S.my;
    const rank = (n) => { const i = CATALOGS[Wm().key].findIndex((c) => c[0] === n); return i < 0 ? 99 : i; };
    const names = [...new Set(m.services.filter((v) => v.active && !(v.compare_price > 0)).map((v) => v.name))].sort((a, b) => rank(a) - rank(b));
    if (names.length < 2) return '';
    const packs = [...new Set(m.services.filter((v) => v.active && v.compare_price > 0).map((v) => v.name))];
    return `<section class="card" id="s-bundle"><h2 style="margin-top:0">Kampanya paketi</h2>
      <p class="mut">Birkaç hizmeti indirimli bir paket yap. Müşteri normal fiyatı üstü çizili görür. Paket, seçilen hizmetlerin hepsini yapan ${Wm().prosDat} eklenir.</p>
      ${packs.length ? `<p>Paketlerin: ${packs.map((n) => `<b>${esc(n)}</b>`).join(', ')}. Fiyatını fiyat listesinden değiştirebilir ya da silebilirsin.</p>` : ''}
      <form data-form="bundle" novalidate><fieldset class="days"><legend>Pakete girecek hizmetler</legend>${names.map((n, i) => `<label class="chk"><input type="checkbox" name="b${i}" value="${esc(n)}">${esc(n)}</label>`).join('')}</fieldset>
        <label for="bd-p">Paket fiyatı (₺)</label><input id="bd-p" name="price" type="number" inputmode="numeric" min="0" max="100000" step="5">
        <button class="btn sec">Paketi oluştur</button></form></section>`;
  }
  function svcInfoHtml() {
    const m = S.my;
    const names = [...new Set(m.services.filter((v) => v.active).map((v) => v.name))];
    if (!names.length || !('description' in (m.services[0] || {}))) return '';
    S.my.infoNames = names;
    return `<section class="card" id="s-svcinfo"><h2 style="margin-top:0">Hizmet açıklamaları ve fotoğrafları</h2>
      <p class="mut">Kısa bir açıklama ve örnek fotoğraf müşterinin doğru hizmeti seçmesini kolaylaştırır. İsteğe bağlı.</p>
      <form data-form="svc-info" novalidate>${names.map((n, i) => {
        const v = m.services.find((x) => x.name === n && x.active) || {};
        return `<div class="svc-row"><p class="row"><b>${esc(n)}</b>${v.photo ? `<img class="svc-ph" src="${esc(api.photoUrl(v.photo))}" alt="${esc(n)} örnek fotoğrafı">` : ''}</p>
          <label for="si-${i}">Açıklama</label><input id="si-${i}" name="i${i}" maxlength="160" value="${esc(v.description || '')}" placeholder="Örn. Makine ve makasla, yıkama dahil">
          <div class="acts"><label for="sip-${i}" class="sm file-btn">${v.photo ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'}</label><input id="sip-${i}" class="sr-only svc-photo" type="file" accept="image/*" data-i="${i}">
          ${v.photo ? `<button type="button" class="sm" data-act="svc-photo-del" data-v="${i}" data-two="1">Fotoğrafı kaldır</button>` : ''}</div></div>`;
      }).join('')}<button class="btn sec">Açıklamaları kaydet</button></form></section>`;
  }
  function staffAccountHtml(st) {
    const m = S.my;
    const acc = (m.accounts || []).find((x) => x.staff_id === st.id);
    const code = acc && !acc.user_id && acc.code && new Date(acc.code_expires) > new Date() ? acc.code : '';
    const text = `Merhaba ${st.name}, Ayırtsana'da ${m.shop.name} ekibine katılmak için Ayırtsana İşletme'yi aç: ${bizUrl()} . E-postanla "Kayıt ol", sonra "Davet kodu" kısmına şunu yaz: ${code}`;
    return `<div class="svc-row"><p><b>Kendi telefonundan giriş</b></p>${acc && acc.user_id
      ? `<p class="okc">${esc(st.name)} kendi hesabıyla giriyor; sadece kendi randevularını görür.</p><button class="sm" data-act="staff-unlink" data-v="${st.id}" data-two="1">Bağlantıyı kaldır</button>`
      : code
        ? `<p>Davet kodu: <b class="code">${esc(code)}</b> <span class="mut">7 gün geçerli, tek kullanımlık</span></p><div class="acts"><a class="sm pri" href="${esc(waLink('', text))}" target="_blank" rel="noopener">WhatsApp ile gönder</a><button class="sm" data-act="staff-invite" data-v="${st.id}">Yeni kod</button></div>`
        : `<p class="mut">${esc(st.name)} kendi telefonundan girip kendi randevularını görebilir, "Geldi" işaretleyebilir. Fiyatları ve ayarları değiştiremez.</p><button class="sm" data-act="staff-invite" data-v="${st.id}">Davet kodu oluştur</button>`}</div>`;
  }
  function settingsHtml() {
    const m = S.my;
    const s = m.shop;
    const link = shopLink(s.slug);
    const distOpts = Object.keys(PLACES).map((k) => `<option ${s.district === k ? 'selected' : ''}>${esc(k)}</option>`).join('');
    const staffHtml = m.staff.map((st) => {
      const sv = m.services.filter((v) => v.staff_id === st.id);
      return `<article class="svc-row"><form data-form="staff" novalidate><input type="hidden" name="id" value="${st.id}">
        <div class="row"><span class="staff-head">${avatar(st, 'lg')}<h3 style="margin:0">${esc(st.name)}</h3></span><span class="badge">${st.active ? 'Çalışıyor' : 'Pasif'}</span></div>
        <div class="two"><div><label for="sn-${st.id}">Ad</label><input id="sn-${st.id}" name="name" required minlength="2" maxlength="60" value="${esc(st.name)}"></div>
        <div><label for="sc-${st.id}">Prim (%)</label><input id="sc-${st.id}" name="commission" type="number" inputmode="numeric" min="0" max="100" value="${st.commission}"></div></div>
        <label for="stt-${st.id}">Unvan</label><input id="stt-${st.id}" name="title" maxlength="30" value="${esc(st.title)}">
        <div class="acts"><button class="sm pri">Kaydet</button><button type="button" class="sm" data-act="staff-active" data-v="${st.id}">${st.active ? 'Pasif yap' : 'Aktif yap'}</button></div></form>
        <div class="svc-row"><label for="sp-${st.id}" class="sm file-btn">${st.photo ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'}</label>
          <input id="sp-${st.id}" class="sr-only staff-photo" type="file" accept="image/*" data-staff="${st.id}">
          ${st.photo ? `<button class="sm" data-act="staff-photo-del" data-v="${st.id}" data-two="1">Fotoğrafı kaldır</button>` : ''}
          <p class="hint">Müşteriler ${Wm().proAcc} fotoğrafıyla görür. Yüz net, ışıklı bir fotoğraf seç.</p></div>
        ${staffAccountHtml(st)}
        <details class="svc-edit"><summary>${esc(st.name)}: hizmetleri tek tek düzenle (${sv.filter((v) => v.active).length})</summary>
        ${sv.map((v) => `<form data-form="svc" class="svc-row" novalidate><input type="hidden" name="id" value="${v.id}"><input type="hidden" name="staff" value="${st.id}">
          <p><b>${esc(v.name)}</b></p><div class="two">
          <div><label for="vp-${v.id}">Fiyat (₺)</label><input id="vp-${v.id}" name="price" type="number" inputmode="numeric" min="0" max="100000" step="5" required value="${v.price}"></div>
          <div><label for="vd-${v.id}">Süre (dk)</label><input id="vd-${v.id}" name="duration" type="number" inputmode="numeric" min="5" max="480" step="5" required value="${v.duration}"></div></div>
          <label class="chk"><input type="checkbox" name="active" ${v.active ? 'checked' : ''}>Müşteriler seçebilsin</label>
          <button class="sm">Hizmeti kaydet</button></form>`).join('')}
        <form data-form="svc" class="svc-row" novalidate><input type="hidden" name="staff" value="${st.id}"><h3>${esc(st.name)} için yeni hizmet</h3>
          <label for="nv-${st.id}">Hizmet adı</label><input id="nv-${st.id}" name="name" list="svc-names" required minlength="2" maxlength="40" placeholder="Örn. Saç">
          <div class="two"><div><label for="nvp-${st.id}">Fiyat (₺)</label><input id="nvp-${st.id}" name="price" type="number" inputmode="numeric" min="0" max="100000" step="5" required></div>
          <div><label for="nvd-${st.id}">Süre (dk)</label><input id="nvd-${st.id}" name="duration" type="number" inputmode="numeric" min="5" max="480" step="5" required value="30"></div></div>
          <button class="btn sec">Hizmeti ekle</button></form></details></article>`;
    }).join('');
    const hours = DAYS.map(([k, n]) => {
      const h = s.hours[k];
      return `<div class="hr" role="group" aria-label="${n}"><label class="chk"><input type="checkbox" name="o${k}" ${h ? 'checked' : ''}>${n}</label>
        <input type="time" name="a${k}" aria-label="${n} açılış" value="${h ? h[0] : '10:00'}"><input type="time" name="c${k}" aria-label="${n} kapanış" value="${h ? h[1] : '20:00'}"></div>`;
    }).join('');
    const rv = (m.reviews || []).map((r) => `<li class="appt"><p><span class="stars" aria-label="${r.rating} yıldız">${'★'.repeat(r.rating)}</span> <b>${esc(r.author)}</b></p><p>${esc(r.body)}</p>
      <form data-form="reply" novalidate><input type="hidden" name="id" value="${r.id}"><label for="rp-${r.id}">Yanıtın</label>
      <input id="rp-${r.id}" name="reply" maxlength="500" value="${esc(r.reply || '')}"><button class="sm" style="margin-top:8px">${r.reply ? 'Yanıtı güncelle' : 'Yanıtla'}</button></form>${rvReportHtml(r.id)}</li>`).join('');
    return `<h1>Ayarlar</h1>
    ${statusCard()}
    ${S.route && S.route.tab === 'ayarlar' ? firstStepsHtml() : ''}
    <section class="card" id="s-link"><h2 style="margin-top:0">Müşteri linkin ve QR kodun</h2>
      <p>Müşterilerin bu linkten ya da QR koddan randevu alır. Instagram biyografine, WhatsApp durumuna ve vitrine koy.</p>
      <p class="linkbox" id="shop-link">${esc(link)}</p><div id="qr-box"></div>
      <div class="acts"><button class="sm pri" data-act="copy-link" data-v="">Linki kopyala</button>
      <a class="sm" data-act="share-wa" href="${esc(waLink('', `${s.name} için online randevu: ${link}`))}" target="_blank" rel="noopener">WhatsApp'ta paylaş</a></div>
      <p class="hint">İpucu: Müşterine ${Wm().shopAccPoss} uygulamada "Favori" yapmasını söyle; favoriler listenin en başında görünür.</p>
      <details class="svc-edit"><summary>Instagram ve Google'a "Randevu al" linki ekle</summary>
        <p><b>Instagram:</b> Profilini düzenle → <b>Bağlantılar</b> → <b>Harici bağlantı ekle</b>. Yukarıdaki linki yapıştır, başlığa "Online randevu" yaz. Hikâyelerde de <b>Bağlantı</b> çıkartmasıyla paylaşabilirsin.</p>
        <p><b>Google İşletme Profili (Haritalar):</b> Google'da işletmeni ara → <b>Profili düzenle</b> → <b>İletişim</b> bölümünde <b>Randevu bağlantıları</b>'na bu linki ekle. Haritada "Randevu al" düğmesi çıkar.</p>
        <p><b>WhatsApp Business:</b> Ayarlar → İşletme araçları → <b>Profil</b> → Web sitesi alanına linki yaz.</p>
      </details></section>
    <section class="card" id="s-sira"><h2 style="margin-top:0">Kapı için sıra QR'ı</h2>
      <p>Randevusuz gelen müşteri bu QR'ı okutur, adını yazar ve sıraya girer. Telefonunda kaçıncı sırada olduğunu ve yaklaşık bekleme süresini görür. Sen "Çağır" deyince telefonuna "Sıran geldi" bildirimi gider; müşteri dışarıda çay içip bekleyebilir.</p>
      <p class="linkbox" id="queue-link">${esc(queueLink(s.slug))}</p><div id="qr-sira"></div>
      <div class="acts"><button class="sm pri" data-act="print-qr" data-v="">QR'ı yazdır</button></div>
      <p class="hint">Yazdırıp kapıya, aynaya ya da bekleme koltuğunun yanına as. Sıraya girenler Randevular ekranındaki <b>Sıra</b> bölümünde görünür.</p></section>
    ${pushHtml()}
    ${calHtml()}

    <section class="card" id="s-contact"><h2 style="margin-top:0">Doğrulama bilgilerin</h2>
      <p class="mut">Sadece onay için kullanılır, müşterilere gösterilmez.</p>
      <form data-form="contact" novalidate>
        <label for="c-owner">Adın ve soyadın</label><input id="c-owner" name="owner_name" required minlength="2" maxlength="80" value="${esc(m.contact ? m.contact.owner_name : '')}" autocomplete="name">
        <label for="c-mobile">Cep telefonun</label><input id="c-mobile" name="owner_phone" type="tel" inputmode="tel" required value="${esc(m.contact ? fmtPhone(m.contact.owner_phone) : '')}" placeholder="05xx xxx xx xx" autocomplete="tel">
        <button class="btn sec">Kaydet</button></form></section>

    <section class="card" id="s-profile"><h2 style="margin-top:0">${Wm().Shop} bilgileri</h2><form data-form="profile" novalidate>
      <label for="p-cat">İşletme türü</label><select id="p-cat" name="category">${Object.values(CATS).map((c) => `<option value="${c.key}" ${Wm().key === c.key ? 'selected' : ''}>${c.label}</option>`).join('')}</select>
      <label for="p-name">${Wm().Shop} adı</label><input id="p-name" name="name" required minlength="2" maxlength="80" value="${esc(s.name)}">
      <label for="p-dist">Semt</label><select id="p-dist" name="district">${distOpts}<option value="" ${PLACES[s.district] ? '' : 'selected'}>Diğer</option></select>
      <label for="p-addr">Açık adres</label><input id="p-addr" name="address" maxlength="200" value="${esc(s.address)}" autocomplete="street-address">
      <label for="p-phone">${Wm().Shop} telefonu</label><input id="p-phone" name="phone" type="tel" inputmode="tel" value="${esc(fmtPhone(s.phone))}" placeholder="05xx xxx xx xx">
      <label for="p-ig">Instagram kullanıcı adı</label><input id="p-ig" name="instagram" maxlength="60" value="${esc(s.instagram)}" placeholder="@kullaniciadi">
      <button class="btn">Bilgileri kaydet</button></form>
      <p class="${s.lat != null ? 'okc' : 'mut'}" style="margin-top:16px">${s.lat != null ? 'Konum kaydedildi. Müşteriler mesafeyi ve yol tarifini görebilir.' : `Konum kaydedilmedi. ${capTr(Wm().shopLoc)}yken aşağıdaki düğmeye dokun.`}</p>
      <button class="btn sec" data-act="locate" data-v="">${Wm().ShopGen} konumunu bu telefondan al</button></section>

    <section class="card" id="s-photos"><h2 style="margin-top:0">Fotoğraflar</h2>
      <p class="mut">En fazla 8 fotoğraf. ${Wm().photoTip}</p>
      <div class="pics">${(s.photos || []).map((p, i) => `<div class="pic-edit"><img src="${esc(api.photoUrl(p))}" alt="${Wm().Shop} fotoğrafı ${i + 1}" loading="lazy"><button class="sm" data-act="photo-del" data-v="${esc(p)}" data-two="1">Kaldır</button></div>`).join('')}</div>
      ${(s.photos || []).length < 8 ? '<label for="photo-in">Fotoğraf ekle</label><input id="photo-in" type="file" accept="image/jpeg,image/png,image/webp" multiple>' : ''}</section>
    ${mobileSettingsHtml()}
    <datalist id="svc-names">${CATALOGS[Wm().key].map((c) => `<option value="${esc(c[0])}">`).join('')}</datalist>

    ${priceListHtml()}
    ${bundleHtml()}
    ${svcInfoHtml()}
    <section class="card" id="s-staff"><h2 style="margin-top:0">Personel ve hizmetler</h2>
      <p class="mut">Her personelin fiyatı ve süresi ayrı girilir. Süre, randevu saatlerinin hesaplanmasında kullanılır.</p>
      ${staffHtml}
      <form data-form="staff-add" class="svc-row" novalidate><h3>Yeni personel</h3>
        <label for="ns-name">Ad</label><input id="ns-name" name="name" required minlength="2" maxlength="60">
        <label for="ns-title">Unvan</label><input id="ns-title" name="title" maxlength="30" value="${Wm().title}">
        <button class="btn sec">Personel ekle</button></form></section>

    <section class="card" id="s-hours"><h2 style="margin-top:0">Çalışma saatleri</h2><form data-form="hours" novalidate>${hours}
      <label for="h-slot">Randevu aralığı</label><select id="h-slot" name="slot">${[15, 30, 60].map((g) => `<option value="${g}" ${g === s.slot_minutes ? 'selected' : ''}>${g} dakikada bir</option>`).join('')}</select>
      <button class="btn">Saatleri kaydet</button></form></section>

    ${timeHtml()}
    ${dealsHtml()}
    <section class="card" id="s-pricing"><h2 style="margin-top:0">Yoğun gün fiyatı</h2><form data-form="pricing" novalidate>
      <label class="chk"><input type="checkbox" name="auto" ${s.auto_pricing ? 'checked' : ''}>Yoğun günlerde otomatik fiyat farkı uygula</label>
      <div class="two"><div><label for="pr-th">Günlük randevu eşiği</label><input id="pr-th" name="threshold" type="number" inputmode="numeric" min="1" max="200" value="${s.surge_threshold}"></div>
      <div><label for="pr-pc">Fark (%)</label><input id="pr-pc" name="percent" type="number" inputmode="numeric" min="0" max="50" value="${s.surge_percent}"></div></div>
      <p class="hint">Bir günde bu sayıdan fazla randevu olunca o günün yeni randevularına fark eklenir. Müşteri fiyatı onaydan önce görür.</p>
      <button class="btn">Kaydet</button></form></section>

    <section class="card" id="s-rules"><h2 style="margin-top:0">Sadakat ve kurallar</h2><form data-form="rules" novalidate>
      <div class="two"><div><label for="l-t">Sadakat kartı</label><select id="l-t" name="loyalty_target"><option value="0">Kapalı</option>${[5, 6, 8, 10, 12, 15].map((n) => `<option value="${n}" ${s.loyalty_target === n ? 'selected' : ''}>Her ${n}. ziyaret</option>`).join('')}</select></div>
      <div><label for="l-r">Ödül</label><input id="l-r" name="loyalty_reward" maxlength="60" value="${esc(s.loyalty_reward || '')}" placeholder="Örn. Saç bedava"></div></div>
      <p class="hint">"Geldi" işaretlenen her randevu bir damga sayılır. Müşteri damgalarını Randevularım ekranında görür; ödül sırası gelince randevu kartında yazar.</p>
      <label for="l-w">"Zamanı gelenler" listesi</label><select id="l-w" name="rebook_weeks">${[2, 3, 4, 5, 6, 8].map((n) => `<option value="${n}" ${(s.rebook_weeks || 4) === n ? 'selected' : ''}>${n} haftadır gelmeyenler</option>`).join('')}</select>
      <label for="l-n">Gelmeyen müşteri</label><select id="l-n" name="noshow_limit"><option value="0" ${s.noshow_limit === 0 ? 'selected' : ''}>Engelleme yok</option>${[1, 2, 3].map((n) => `<option value="${n}" ${s.noshow_limit === n ? 'selected' : ''}>${n} kez gelmeyen online randevu alamasın</option>`).join('')}</select>
      <p class="hint">Son 6 ayda bu kadar kez "Gelmedi" işaretlenen numara, online randevu yerine ${Wm().shopAcc} aramaya yönlendirilir. Sen elle randevu vermeye devam edebilirsin.</p>
      <label for="l-g">Google yorum linkin</label><input id="l-g" name="google_review_url" type="url" inputmode="url" maxlength="300" value="${esc(s.google_review_url || '')}" placeholder="https://g.page/r/...">
      <p class="hint">Google Haritalar'da ${Wm().shopAccPoss} aç, "Yorum yaz" bağlantısını paylaş ve buraya yapıştır. 4 ya da 5 yıldız veren müşteriye "Google'da da yazar mısın?" diye sorulur.</p>
      <button class="btn">Kaydet</button></form></section>

    ${!['pilates', 'ders'].includes(Wm().key) ? `<section class="card" id="s-classes"><h2 style="margin-top:0">Grup dersi ya da etkinlik</h2><p class="mut">Atölye, grup dersi gibi kontenjanlı etkinlikler açabilirsin. Müşteriler yer varsa sayfandan yazılır.</p><a class="btn sec" href="#/berber/dersler">Grup derslerini aç</a></section>` : ''}
    <section class="card" id="s-reviews"><h2 style="margin-top:0">Yorumlar</h2>${rv ? `<ul class="plain">${rv}</ul>` : '<p class="mut">Henüz yorum yok. Müşteri, randevusu "Geldi" olarak işaretlenince yorum yazabilir.</p>'}</section>

    <section class="card" id="s-account"><h2 style="margin-top:0">Hesap</h2>
      <p class="mut">${esc((api.session && api.session.user && api.session.user.email) || '')}</p>
      <button class="btn sec" data-act="logout" data-v="">Çıkış yap</button>
      <details style="margin-top:14px"><summary>Hesabımı sil</summary>
        <form data-form="delete-account" novalidate><p>${Wm().ShopGen}, personelin, hizmetlerin, randevu kayıtların, yorumların ve fotoğrafların kalıcı olarak silinir. Bu geri alınamaz.</p>
        <label for="del-c">Onaylamak için SİL yaz</label><input id="del-c" name="c" autocomplete="off">
        <button class="btn red">Hesabımı kalıcı olarak sil</button></form></details>
      <p><a href="${ROOT}gizlilik.html" target="_blank" rel="noopener">Gizlilik politikası</a> · <a href="${ROOT}kosullar.html" target="_blank" rel="noopener">Kullanım koşulları</a></p>
      ${verText() ? `<p class="hint">${esc(verText())}</p>` : ''}</section>`;
  }

  // ===================================================================
  // Yönetim (platform sahibi): dükkan onayı
  // ===================================================================
  function adminHtml() {
    const rows = S.adminRows || [];
    const pend = rows.filter((r) => r.pending);
    const act = rows.filter((r) => r.is_active);
    const rej = rows.filter((r) => !r.is_active && !r.pending);
    const card = (r) => {
      const text = `Merhaba ${(r.owner_name || '').split(' ')[0]}, ${APP} uygulamasına ${r.name} adıyla ${catOf(r.category).label.toLocaleLowerCase('tr')} başvurusu yaptın. İşletme sahibi olduğunu teyit etmek için yazıyoruz.`;
      const ck = r.checks || {};
      const where = [r.address, r.district && !String(r.address || '').includes(r.district) ? r.district : '', 'Ankara'].filter(Boolean).join(', ');
      const qs = encodeURIComponent(`${r.name} ${r.district || ''} Ankara`);
      const chk = (k, t) => `<label class="chk"><input type="checkbox" data-act="admin-chk" data-shop="${r.id}" data-v="${k}" ${ck[k] ? 'checked' : ''}> ${t}</label>`;
      const sim = r.similar || [];
      return `<li class="card adm"><div class="row"><h3>${esc(r.name)}</h3><span class="badge ${r.is_active ? 'st-completed' : r.pending ? 'st-confirmed' : 'st-cancelled'}">${r.is_active ? 'Yayında' : r.pending ? 'Onay bekliyor' : 'Reddedildi'}</span></div>
        <p class="mut">${esc(catOf(r.category).label)} · başvuru ${esc(dLabel(dateOf(r.created_at), { day: 'numeric', month: 'long' }))}</p>
        ${sim.length ? `<p class="hot" role="alert">⚠ Benzer kayıt: ${sim.map((x) => `${esc(x.name)} (${esc(x.why)})`).join(', ')}</p>` : ''}
        ${r.verify_photo ? `<a href="${esc(api.photoUrl(r.verify_photo))}" target="_blank" rel="noopener"><img class="adm-photo" src="${esc(api.photoUrl(r.verify_photo))}" alt="${esc(r.name)} tabela fotoğrafı" loading="lazy"></a>` : '<p class="hot">Tabela fotoğrafı yok</p>'}
        <p>${esc(where || 'Adres girilmedi')}<br>
          ${r.lat != null ? `<a href="https://www.google.com/maps?q=${r.lat},${r.lng}" target="_blank" rel="noopener">Kayıtlı konum</a>` : '<span class="hot">Konum yok</span>'}
          ${r.geo_lat != null ? ` · <span class="okc">✓</span> işletmede alındı (±${esc(r.geo_acc || '?')} m)` : ' · konum semt merkezi (işletmede alınmadı)'}</p>
        <p class="adm-links"><a href="https://www.google.com/maps/search/?api=1&query=${qs}" target="_blank" rel="noopener">Haritalarda ara</a>
          <a href="https://www.google.com/search?q=${qs}" target="_blank" rel="noopener">Google'da ara</a>
          ${r.maps_url ? `<a href="${esc(r.maps_url)}" target="_blank" rel="noopener">Verdiği harita linki</a>` : ''}
          ${r.instagram ? `<a href="https://instagram.com/${esc(encodeURIComponent(r.instagram))}" target="_blank" rel="noopener">@${esc(r.instagram)}</a>` : ''}</p>
        <p><b>${esc(r.owner_name || 'Ad girilmedi')}</b>${r.owner_phone ? `, ${esc(fmtPhone(r.owner_phone))}` : ', <span class="hot">telefon girilmedi</span>'}${r.phone ? ` · işletme ${esc(fmtPhone(r.phone))}` : ''}${r.email ? `<br><span class="mut">${esc(r.email)}</span>` : ''}${r.tax_no ? `<br><span class="mut">Vergi no: ${esc(r.tax_no)}</span>` : ''}</p>
        <p class="mut">${r.staff_count} personel, ${r.service_count} hizmet, ${r.appt_count} randevu${r.review_note ? `. Not: ${esc(r.review_note)}` : ''}</p>
        ${r.pending ? `<fieldset class="adm-chk"><legend>Kontrol listesi</legend>${chk('call', 'Sahibini aradım, teyit etti')}${chk('photo', 'Tabela fotoğrafı isimle uyuşuyor')}${chk('maps', 'Haritada / Google\'da işletme var')}${chk('address', 'Adres ve konum doğru')}</fieldset>` : ''}
        <div class="acts">
          ${r.owner_phone ? `<a class="sm" href="tel:0${esc(r.owner_phone)}">Ara</a><a class="sm" href="${esc(waLink(r.owner_phone, text))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
          ${r.is_active ? '' : `<button class="sm pri" data-act="admin-ok" data-v="${r.id}" ${ck.call ? '' : 'data-two="1"'}>${ck.call ? 'Onayla' : 'Aramadan onayla'}</button>`}
        </div>
        ${r.is_active || r.pending ? `<form data-form="admin-no" class="svc-row" novalidate><input type="hidden" name="id" value="${r.id}">
          <label for="an-${r.id}">${r.is_active ? 'Yayından kaldırma nedeni' : 'Reddetme nedeni'} (işletme sahibi görür)</label><input id="an-${r.id}" name="note" maxlength="200">
          <button class="sm" style="margin-top:8px">${r.is_active ? 'Yayından kaldır' : 'Reddet'}</button></form>` : ''}</li>`;
    };
    const reps = S.adminReports;
    const rName = Object.fromEntries(REPORT_REASONS);
    const repCard = (x) => `<li class="card adm"><p><span class="stars" aria-label="${x.rating} yıldız">${'★'.repeat(x.rating || 0)}</span> <b>${esc(x.author || '')}</b> · <a href="#/b/${esc(x.shop_slug)}">${esc(x.shop_name || '')}</a>${x.hidden ? ' <span class="badge st-cancelled">Gizli</span>' : ''}</p>
        <p>${esc(x.body || '')}</p>${x.reply ? `<p class="mut"><b>İşletme yanıtı:</b> ${esc(x.reply)}</p>` : ''}
        <p class="hot">${x.n} bildirim${x.by_shop ? ' (işletme sahibi de bildirdi)' : ''}: ${(x.reasons || []).map((k) => esc(rName[k] || k)).join(', ')}</p>
        ${(x.notes || []).filter(Boolean).map((t) => `<p class="mut">“${esc(t)}”</p>`).join('')}
        <div class="acts"><button class="sm pri" data-act="admin-rv" data-v="${x.review_id}|1" data-two="1">Yorumu gizle</button><button class="sm" data-act="admin-rv" data-v="${x.review_id}|0">Sorun yok, kalsın</button></div></li>`;
    const repSec = reps == null ? '<p class="hot">Yorum bildirimleri için veritabanının 20. parçası henüz çalıştırılmadı.</p>'
      : `<h2>Bildirilen yorumlar (${reps.length})</h2><p class="mut">Müşteriler ve işletmeler uygunsuz yorumları buradan bildirir. Gizlediğin yorum her yerden kalkar ve puana sayılmaz.</p>
        <ul class="plain">${reps.map(repCard).join('') || '<li class="card mut">Bekleyen bildirim yok.</li>'}</ul>`;
    return `<h1>Yönetim</h1>
      ${repSec}
      <p class="mut">Yeni işletmeler sen onaylayana kadar müşterilere görünmez. Onaylamadan önce sahibini arayıp teyit et.</p>
      <h2>Onay bekleyenler (${pend.length})</h2><ul class="plain">${pend.map(card).join('') || '<li class="card mut">Bekleyen başvuru yok.</li>'}</ul>
      <h2>Yayında (${act.length})</h2><ul class="plain">${act.map(card).join('') || '<li class="card mut">Henüz yok.</li>'}</ul>
      ${rej.length ? `<h2>Reddedilenler (${rej.length})</h2><ul class="plain">${rej.map(card).join('')}</ul>` : ''}`;
  }

  // ===================================================================
  // Müşteri: Favoriler ve Profil (alt sekmeler)
  // ===================================================================
  function favsHtml() {
    const f = favs();
    const me = S.loc && S.loc.c;
    const list = (S.disc || []).filter((x) => f.includes(x.id)).map((x) => ({
      ...x, fav: true,
      km: me && x.lat != null && x.lng != null ? km(me, [x.lat, x.lng]) : null,
      inArea: !!(x.mobile && S.loc && (x.service_areas || []).includes(S.loc.name)),
    }));
    return `<h1>Favoriler</h1>${list.length
      ? `<ul class="plain shop-list" id="fav-list">${list.map(shopCard).join('')}</ul>`
      : `<div class="card empty">${svgI('heart', 'ic empty-ic')}<p><b>Henüz favorin yok</b></p><p class="mut">Beğendiğin işletmenin kartındaki kalbe dokun, burada görünsün.</p><a class="btn" href="#/">İşletmeleri keşfet</a></div>`}`;
  }
  function profileHtml() {
    const me = store.get('rv_me', null) || {};
    const row = (href, ic, t, sub, ext) => `<li><a class="pf-row" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${svgI(ic)}<span class="pf-tx"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="pf-go" aria-hidden="true">›</span></a></li>`;
    return `<h1>Profil</h1>
      <section class="card pf-me">${me.name || me.phone
    ? `<p class="pf-name">${esc(me.name || '')}</p><p class="mut">${esc(me.phone ? fmtPhone(me.phone) : '')}</p><p class="hint">Randevu alırken bu bilgiler kendiliğinden dolar. Sadece bu telefonda saklanır.</p>`
    : '<p class="pf-name">Üyelik gerekmez</p><p class="mut">İlk randevunda adını ve telefonunu yazarsın; istersen bu telefonda hatırlanır.</p>'}</section>
      <ul class="plain card pf-list">
        ${row('#/randevularim', 'calendar', 'Randevularım', '')}
        ${row('#/favoriler', 'heart', 'Favoriler', '')}
        ${row('#/gunler', 'gift', 'Önemli günlerim', 'Doğum günü ve yıldönümü hatırlatmaları')}
      </ul>
      <h2 class="pf-h">Hakkında</h2>
      <ul class="plain card pf-list">
        ${row(`${ROOT}isletme/`, 'store', 'Ayırtsana İşletme', 'İşletmeni ekle, randevularını yönet')}
        ${row(`${ROOT}gizlilik.html`, 'shield', 'Gizlilik politikası', '', true)}
        ${row(`${ROOT}kosullar.html`, 'doc', 'Kullanım koşulları', '', true)}
        ${row(`${ROOT}hesap-silme.html`, 'trash', 'Verilerimi sil', '', true)}
        ${verRow()}
      </ul>`;
  }
  // Sürüm bilgisi: index.html'deki gizli #ver satırından okunur (sürüm tek yerde yazılır), Profil > Hakkında'da görünür
  function verText() {
    const t = (($('#ver') || {}).textContent || '').split('·').pop().trim();
    return t ? t[0].toLocaleUpperCase('tr') + t.slice(1) : '';
  }
  const verRow = () => (verText() ? `<li class="pf-ver"><span>Sürüm</span><b>${esc(verText().replace(/^Sürüm\s*/i, ''))}</b></li>` : '');

  // ===================================================================
  // Görünüm tablosu
  // ===================================================================
  const VIEWS = {
    async favs(r, force) { await loadDiscover(force); return favsHtml(); },
    async profile() { return profileHtml(); },
    async discover(r, force) { await loadDiscover(force); return discoverHtml(); },
    async shop(r, force) { await loadShop(r.slug, force); return shopHtml(r); },
    async book(r, force) {
      await loadShop(r.slug, force);
      if (S.bk.slug !== r.slug) {
        resetBooking(r.slug);
        const hrs = S.shops[r.slug].shop.hours || {};
        const open = bkDays().findIndex((d) => Array.isArray(hrs[String(dowOf(d))]));
        S.bk.day = open < 0 ? 0 : open;
      }
      const b = S.bk;
      const { staff, services } = S.shops[r.slug];
      if (!b.names) b.names = [];
      // "Aynısını tekrar al": usta ya da hizmet artık yoksa seçimi sıfırla
      if (b.staff && !staff.some((st) => st.id === b.staff && st.active !== false)) { b.staff = null; b.svcs = []; }
      b.svcs = (b.svcs || []).filter((id) => services.some((v) => v.id === id && v.staff_id === b.staff));
      // Dükkan sayfasından, "aynısını tekrar al"dan ya da çiçek seçiciden gelen hazır seçim: hizmet adlarına çevir
      if (b.svcs.length && !b.names.length) b.names = b.svcs.map((id) => services.find((v) => v.id === id)).filter(Boolean).map((v) => v.name);
      b.names = b.names.filter((n) => services.some((v) => v.name === n));
      const allNames = [...new Set(services.filter((v) => staff.some((st) => st.id === v.staff_id) && (!b.lock || v.staff_id === b.lock)).map((v) => v.name))];
      if (!b.names.length && allNames.length === 1) b.names = [allNames[0]];
      const elig = bkStaffFor(r.slug, b.names);
      if (b.names.length && elig.length === 1) { b.staff = elig[0].id; b.any = false; }
      if (b.staff && b.names.length && !elig.some((st) => st.id === b.staff)) b.staff = null;
      if (b.staff && !b.any) b.svcs = bkIds(r.slug, b.staff, b.names);
      if (!b.step) b.step = b.names.length && (b.staff || b.any) && !b.lock ? 3 : 1;
      if (b.step >= 3 && !(b.names.length && (b.staff || b.any))) b.step = b.names.length ? 2 : 1;
      if (b.step === 4 && !b.hold) b.step = 3;
      const mob = S.shops[r.slug].shop.mobile;
      if (b.step === 3 && !b.done && (!mob || b.loc) && (force || b.slots == null || b.slotsKey !== bkKey())) await loadSlotsAuto();
      return bookHtml(r);
    },
    async mine() { await loadMine(); return mineHtml(); },
    async flowers() { await loadFlowers(); return flowersHtml(); },
    async days(r) { await Promise.all([loadDays(), loadFlowers().catch(() => {})]); return daysHtml(r); },
    async queue(r) { await loadQueue(r); return siraHtml(); },
    async barber(r, force) {
      if (r.tab === 'sifre') return api.session ? passwordHtml() : authHtml();
      if (!api.session) return authHtml();
      await loadMyShop(force);
      if (r.tab === 'yonetim') {
        if (!S.my.isAdmin) throw new AppError('NOT_ADMIN');
        await loadAdmin();
        return S.my.shop ? barberShell('yonetim', adminHtml()) : adminHtml();
      }
      if (!S.my.shop) return onboardHtml();
      if (isStaff()) { await loadToday(); return barberShell('bugun', todayHtml()); }
      if (r.tab === 'musteriler') { await loadCustomers(); return barberShell('musteriler', customersHtml()); }
      if (r.tab === 'rapor') { await loadReport(); return barberShell('rapor', reportHtml()); }
      if (r.tab === 'dersler') { await loadClasses(); return barberShell('dersler', classesHtml()); }
      if (r.tab === 'ayarlar') { await loadSettings(); return barberShell('ayarlar', settingsHtml()); }
      await loadToday();
      return barberShell('bugun', todayHtml());
    },
  };
  const VIEWS_SYNC = {
    favs: () => favsHtml(),
    profile: () => profileHtml(),
    discover: () => discoverHtml(),
    shop: (r) => shopHtml(r),
    book: (r) => bookHtml(r),
    mine: () => mineHtml(),
    flowers: () => flowersHtml(),
    days: (r) => daysHtml(r),
    queue: () => siraHtml(),
    barber: (r) => {
      if (r.tab === 'sifre') return passwordHtml();
      if (!api.session) return authHtml();
      if (r.tab === 'yonetim' && S.my && S.my.isAdmin) return S.my.shop ? barberShell('yonetim', adminHtml()) : adminHtml();
      if (!S.my || !S.my.shop) return onboardHtml();
      if (isStaff()) return barberShell('bugun', todayHtml());
      if (r.tab === 'musteriler') return barberShell('musteriler', customersHtml());
      if (r.tab === 'rapor') return barberShell('rapor', reportHtml());
      if (r.tab === 'dersler') return barberShell('dersler', classesHtml());
      if (r.tab === 'ayarlar') return barberShell('ayarlar', settingsHtml());
      return barberShell('bugun', todayHtml());
    },
  };

  // ===================================================================
  // Etkileşimler
  // ===================================================================
  // Kayıt sihirbazı yardımcıları
  function draftFrom(d) {
    const name = String(d.name || '').trim();
    if (name.length < 2) throw new AppError('NAME_INVALID');
    const address = String(d.address || '').trim();
    if (address.length < 8) throw new AppError('ADDRESS_INVALID');
    const owner = String(d.owner_name || '').trim();
    if (owner.length < 2) throw new AppError('OWNER_NAME_INVALID');
    const mobile = normPhone(d.owner_phone);
    if (!mobile) throw new AppError('PHONE_INVALID');
    const phone = d.phone ? normAnyPhone(d.phone) : '';
    if (d.phone && !phone) throw new AppError('SHOP_PHONE_INVALID');
    const tax = String(d.tax_no || '').replace(/\D/g, '');
    if (tax && tax.length !== 10) throw new AppError('TAX_INVALID');
    const maps = String(d.maps_url || '').trim();
    if (maps && !/^https:\/\/\S+$/.test(maps)) throw new AppError('MAPS_INVALID');
    const lat = Number(d.lat), lng = Number(d.lng);
    const gps = d.lat && isFinite(lat) && isFinite(lng);
    return { category: CATS[d.category] ? d.category : 'berber', name, phone, staff: String(d.staff || '').slice(0, 300), district: d.district || '', address,
      lat: gps ? lat : null, lng: gps ? lng : null, acc: gps ? Number(d.acc) || null : null, maps_url: maps, instagram: String(d.instagram || '').trim().replace(/^@/, '').slice(0, 60),
      owner_name: owner, owner_phone: mobile, tax_no: tax };
  }
  // Son adımda değilken Enter'a basılırsa gönderme, sonraki adıma geç
  function wizNext(form) {
    const box = form && form.querySelector('.sw-step:not([hidden])');
    const nx = box && box.querySelector('[data-act="sw-go"]:last-of-type');
    if (!box || box.querySelector('#o-submit') || !nx || Number(nx.dataset.v) < Number(box.dataset.i)) return false;
    nx.click(); return true;
  }
  function saveDraft(form) {
    if (!form) return;
    const o = {};
    new FormData(form).forEach((val, k) => { if (k !== 'password' && typeof val === 'string') o[k] = val; });
    if (o.owner_phone) o.owner_phone = normPhone(o.owner_phone) || '';
    store.set('rv_shop_draft', o);
  }
  async function draftPhoto() {
    if (S.vphoto) return S.vphoto;
    const u = store.get('rv_vphoto', '');
    if (!u) return null;
    try { return await (await fetch(u)).blob(); } catch { return null; }
  }
  async function createShop(dr) {
    const c = PLACES[dr.district];
    const row = { owner_id: api.uid(), name: dr.name, slug: `${slugify(dr.name)}-${rand4()}`, district: dr.district, address: dr.address, phone: dr.phone,
      lat: dr.lat != null ? dr.lat : (c ? c[0] : null), lng: dr.lng != null ? dr.lng : (c ? c[1] : null), category: dr.category };
    let created;
    try { [created] = await api.insert('shops', [row]); } catch (e) {
      if (e.code !== 'DUPLICATE') throw e;
      row.slug = `${slugify(dr.name)}-${rand4()}`;
      try { [created] = await api.insert('shops', [row]); } catch (e2) { if (e2.code !== 'DUPLICATE') throw e2; }
    }
    if (!created) { await loadMyShop(true); created = S.my.shop; }
    const contact = { shop_id: created.id, owner_name: dr.owner_name, owner_phone: dr.owner_phone, maps_url: dr.maps_url || null, instagram: dr.instagram || null, tax_no: dr.tax_no || null,
      geo_lat: dr.lat, geo_lng: dr.lng, geo_acc: dr.acc };
    await api.upsert('shop_contacts', [contact], 'shop_id').catch(async (e) => {
      // 17. parça kurulmadıysa eski alanlarla dene
      if (e.code === 'SETUP_MISSING' || e.code === 'UNKNOWN') await api.upsert('shop_contacts', [{ shop_id: created.id, owner_name: dr.owner_name, owner_phone: dr.owner_phone }], 'shop_id').catch(fail);
      else fail(e);
    });
    const crewNames = [...new Set(String(dr.staff || '').split(/[,;\n]/).map((x) => x.trim()).filter((x) => x.length >= 2).map((x) => x.slice(0, 60)))].slice(0, 12);
    if (crewNames.length) await api.insert('staff', crewNames.map((n) => ({ shop_id: created.id, name: n, title: catOf(dr.category).title }))).catch(fail);
    const blob = await draftPhoto();
    if (blob) await uploadVerifyPhoto(created.id, blob, true).catch(fail);
    store.del('rv_shop_draft'); store.del('rv_vphoto'); S.vphoto = null; S.swStep = 0;
    S.disc = null;
    await loadMyShop(true);
    go('#/berber');
    const ow = catOf(dr.category);
    toast(`Başvurun alındı. ${ow.ShopGen} onaylanınca müşteriler görür; bu sırada fiyat listeni hazırla.`);
  }
  async function uploadVerifyPhoto(shopId, blob, cover) {
    const path = `${shopId}/tabela-${Date.now()}-${rand4()}.jpg`;
    await api.upload(path, blob);
    await api.patch('shop_contacts', `shop_id=eq.${shopId}`, { verify_photo: path }).catch(() => {});
    if (cover) {
      const cur = (S.my && S.my.shop && S.my.shop.id === shopId && S.my.shop.photos) || [];
      await api.patch('shops', `id=eq.${shopId}`, { photos: [path, ...cur].slice(0, 8) });
    }
    return path;
  }
  // ===== Çiçekçi: teslimat, hızlı çiçek seçici, önemli günler =====
  const REL = { anne: 'Annem', baba: 'Babam', sevgili: 'Sevgilim', es: 'Eşim', arkadas: 'Arkadaşım', ogretmen: 'Öğretmenim', kardes: 'Kardeşim', diger: 'Diğer' };
  const RELTO = { anne: 'Anneme', baba: 'Babama', sevgili: 'Sevgilime', es: 'Eşime', arkadas: 'Arkadaşıma', ogretmen: 'Öğretmenime', kardes: 'Kardeşime', gecmis: 'Geçmiş olsun' };
  const OCC = { dogum: 'Doğum günü', evlilik: 'Evlilik yıl dönümü', tanisma: 'Tanışma yıl dönümü', anneler: 'Anneler Günü', babalar: 'Babalar Günü',
    sevgililer: 'Sevgililer Günü', kadinlar: 'Kadınlar Günü', ogretmenler: 'Öğretmenler Günü', diger: 'Diğer özel gün' };
  const FIXED_OCC = ['anneler', 'babalar', 'sevgililer', 'kadinlar', 'ogretmenler'];
  // Çiçek türleri: ürün adından tanınır
  const FLW = {
    gul: { t: 'Gül', re: /gül/i }, orkide: { t: 'Orkide', re: /orkide/i }, papatya: { t: 'Papatya', re: /papatya/i }, aycicegi: { t: 'Ayçiçeği', re: /ayçiçe/i },
    lale: { t: 'Lale', re: /lale/i }, lilyum: { t: 'Lilyum', re: /lilyum/i }, gerbera: { t: 'Gerbera', re: /gerbera/i }, karisik: { t: 'Karışık', re: /karışık|mevsim|aranjman/i },
    sukulent: { t: 'Sukulent', re: /sukulent|kaktüs/i }, kutu: { t: 'Kutuda', re: /kutu/i }, cikolata: { t: 'Çikolatalı', re: /çikolata/i },
  };
  const FSTYLE = {
    buket: { t: 'Buket', re: /buket|demet/i }, tek: { t: 'Tek dal', re: /^tek /i },
    saksi: { t: 'Saksıda (uzun ömürlü)', re: /saksı|orkide|sukulent|kaktüs/i }, kutu: { t: 'Kutuda / aranjman', re: /kutu|aranjman|vazo/i },
  };
  const FBUDGET = { 500: '500 ₺\'ye kadar', 1000: '500–1.000 ₺', 2000: '1.000–2.000 ₺', 0: 'Fark etmez' };
  // Kime ne gider: sıralı tercih + kısa öneri
  const FADVICE = {
    anne: [['orkide', 'lilyum', 'karisik', 'gul', 'papatya', 'gerbera'], 'Annelere en çok orkide (aylarca yaşar), pembe güller ve lilyum gider. Zarif ve uzun ömürlü olsun.'],
    sevgili: [['gul', 'kutu', 'cikolata', 'lale'], 'Klasik olan kırmızı gül. Yeni ilişkide tek gül ya da 5\'li, uzun ilişkide 11 ya da 21\'li buket; büyük jest için kutuda güller.'],
    es: [['gul', 'kutu', 'lilyum', 'orkide', 'cikolata'], 'Yıl dönümünde kırmızı gül ya da kutuda güller. Evlendiğiniz yıl kadar gül de güzel bir jesttir.'],
    arkadas: [['aycicegi', 'gerbera', 'papatya', 'karisik', 'lale'], 'Arkadaşa neşeli renkler: ayçiçeği, gerbera ya da papatya. Kırmızı gül yanlış anlaşılabilir.'],
    ogretmen: [['orkide', 'sukulent', 'papatya', 'karisik'], 'Öğretmene saksı çiçeği iyi gider: orkide ya da sukulent uzun yaşar, abartılı durmaz.'],
    baba: [['sukulent', 'orkide', 'aycicegi', 'karisik'], 'Babaya saksı bitkisi ya da ayçiçeği. Bakımı kolay olanı seç.'],
    kardes: [['aycicegi', 'gerbera', 'karisik', 'lale', 'papatya'], 'Kardeşe renkli ve neşeli bir buket: ayçiçeği, gerbera, lale.'],
    gecmis: [['papatya', 'gerbera', 'karisik', 'orkide'], 'Geçmiş olsun için açık renkli, kokusu hafif çiçekler: papatya, gerbera. Hastanelerde saksı çiçeği kabul edilmeyebilir.'],
  };
  const OCC_BOOST = { sevgililer: ['gul', 'kutu'], evlilik: ['gul', 'kutu'], tanisma: ['gul', 'lale'], anneler: ['orkide', 'gul', 'lilyum'], dogum: ['karisik', 'aycicegi', 'gerbera'], ogretmenler: ['orkide', 'sukulent'], kadinlar: ['lale', 'karisik', 'gul'], babalar: ['sukulent'] };
  const CARD_TPL = {
    anne: ['İyi ki varsın anneciğim ❤', 'Her şey için teşekkürler anne', 'Anneler Günün kutlu olsun'], baba: ['İyi ki varsın babacığım', 'Babalar Günün kutlu olsun'],
    sevgili: ['Seni seviyorum ❤', 'İyi ki hayatımdasın', 'Sevgililer Günümüz kutlu olsun'], es: ['Nice mutlu yıllara ❤', 'İyi ki seninleyim', 'Seni seviyorum'],
    arkadas: ['İyi ki doğdun!', 'Nice güzel yaşlara', 'Aklımdasın'], ogretmen: ['Emekleriniz için teşekkürler', 'Öğretmenler Gününüz kutlu olsun'],
    kardes: ['İyi ki doğdun kardeşim!', 'Seni çok seviyorum'], gecmis: ['Geçmiş olsun, çabuk iyileş', 'Acil şifalar dilerim'],
  };
  const flowerTypes = (name) => Object.keys(FLW).filter((k) => FLW[k].re.test(name));
  const kmTo = (x) => { const me = S.loc && S.loc.c; if (!me || x.lat == null) return null; const dx = (x.lng - me[1]) * 85, dy = (x.lat - me[0]) * 111; return Math.sqrt(dx * dx + dy * dy); };
  function flowerPicks(f, limit = 12) {
    const all = S.flowers || [];
    const adv = FADVICE[f.who] || [['gul', 'karisik', 'orkide', 'papatya', 'aycicegi'], ''];
    const fav = [...(f.fav ? [f.fav] : []), ...adv[0]];
    const boost = OCC_BOOST[f.occ] || [];
    const max = Number(f.budget) || 0;
    const min = max === 1000 ? 500 : max === 2000 ? 1000 : 0;
    return all.filter((x) => (!f.style || FSTYLE[f.style].re.test(x.name)) && (!max || (x.price <= max && x.price >= min)) && (!f.shop || x.slug === f.shop))
      .map((x) => {
        const ty = flowerTypes(x.name);
        let sc = 0;
        ty.forEach((t) => { const i = fav.indexOf(t); if (i >= 0) sc += 40 - i * 5; if (boost.includes(t)) sc += 8; });
        if (f.color && new RegExp(f.color.slice(0, 4), 'i').test(`${x.name} ${x.description || ''}`)) sc += 8;
        if (x.photo) sc += 3;
        const km = kmTo(x); if (km != null) sc -= Math.min(10, km);
        if (f.prefShop && x.slug === f.prefShop) sc += 15;
        return { ...x, sc, km };
      }).sort((a, b) => b.sc - a.sc || a.price - b.price).slice(0, limit);
  }
  async function loadFlowers() {
    if (S.flowers && Date.now() - (S.flowersAt || 0) < 5 * 60e3) return;
    S.flowers = await api.rpc('flower_catalog').catch((e) => { if (e.code === 'SETUP_MISSING') return []; throw e; });
    S.flowersAt = Date.now();
  }
  function flowerCard(x, f) {
    const img = x.photo ? api.photoUrl(x.photo) : '';
    return `<li class="card fl-card">${img ? `<img src="${esc(img)}" alt="${esc(x.name)}" loading="lazy">` : '<div class="fl-noimg" aria-hidden="true">💐</div>'}
      <div class="fl-tx"><b>${esc(x.name)}</b><span class="fl-pr">${TLf(x)}</span>
      <small class="mut">${esc(x.shop)} · ${esc(x.district || '')}${x.km != null ? ` · ${x.km < 1 ? '1 km\'den yakın' : `${Math.round(x.km)} km`}` : ''}</small>
      ${x.description ? `<small class="desc">${esc(x.description)}</small>` : ''}
      <button class="btn" data-act="ff-order" data-v="${esc(x.slug)}|${x.staff_id}|${x.id}" data-who="${esc(f.who || '')}" data-occ="${esc(f.occ || '')}" data-day="${esc(f.day || '')}">Bunu gönder</button></div></li>`;
  }
  function chipRow(k, opts, cur, label) {
    return `<div class="ff-row"><p class="ff-q">${label}</p><div class="chips" role="group" aria-label="${esc(label)}">${Object.entries(opts).map(([v, t]) =>
      `<button class="chip" aria-pressed="${String(cur || '') === String(v)}" data-act="ff" data-k="${k}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div></div>`;
  }
  function flowersHtml() {
    const f = S.ff || (S.ff = {});
    const adv = FADVICE[f.who];
    const list = flowerPicks(f);
    const none = !(S.flowers || []).length;
    return `<a class="back" href="#/">‹ Keşfet</a><h1>Çiçek gönder</h1>
      <p class="mut">Dört soruya dokun, sana uygun çiçekleri yakındaki çiçekçilerden getirelim.</p>
      <section class="card ff">
        ${chipRow('who', RELTO, f.who, '1. Kime?')}
        ${chipRow('occ', { dogum: 'Doğum günü', evlilik: 'Yıl dönümü', sevgililer: 'Sevgililer Günü', anneler: 'Anneler Günü', ogretmenler: 'Öğretmenler Günü', diger: 'Sebepsiz' }, f.occ, '2. Ne için?')}
        ${chipRow('style', Object.fromEntries(Object.entries(FSTYLE).map(([k, v]) => [k, v.t])), f.style, '3. Nasıl olsun?')}
        ${chipRow('budget', FBUDGET, f.budget == null ? '' : f.budget, '4. Bütçe?')}
      </section>
      ${adv ? `<p class="card fl-tip"><b>💡 Önerimiz:</b> ${esc(adv[1])}</p>` : ''}
      ${none ? '<p class="card empty">Yakında çiçekçi yok. Tanıdığın bir çiçekçi varsa uygulamaya eklemesini öner.</p>'
        : list.length ? `<h2>${f.who ? 'Sana uygun olanlar' : 'Popüler çiçekler'}</h2><ul class="plain fl-grid">${list.map((x) => flowerCard(x, f)).join('')}</ul>`
          : '<p class="card empty">Bu seçimlere uyan ürün yok. Bütçeyi ya da tarzı değiştir.</p>'}
      <p class="mut"><a href="#/gunler">🎁 Önemli günlerini ekle</a>: zamanı gelince hatırlatalım, çiçeğini hazırlayalım.</p>`;
  }
  // Sipariş formu: teslimat bölümü
  function deliveryHtml() {
    const pf = S.orderPrefill || {};
    const last = store.get('rv_last_dl', {}) || {};
    const mode = pf.address ? 'teslim' : (last.mode || 'teslim');
    const tpl = CARD_TPL[pf.who] || ['İyi ki varsın ❤', 'Nice mutlu yıllara', 'Geçmiş olsun', 'Tebrikler!'];
    return `<fieldset class="dl"><legend>Teslimat</legend>
      <label class="chk"><input type="radio" name="mode" value="teslim" ${mode === 'teslim' ? 'checked' : ''} data-act="dl-mode" data-v="teslim"> Adrese gönderilsin</label>
      <label class="chk"><input type="radio" name="mode" value="magaza" ${mode === 'magaza' ? 'checked' : ''} data-act="dl-mode" data-v="magaza"> Dükkandan kendim alacağım</label>
      <div id="dl-addr" ${mode === 'magaza' ? 'hidden' : ''}>
        <label for="dl-name">Alıcının adı</label><input id="dl-name" name="to_name" maxlength="60" value="${esc(pf.to_name || '')}" autocomplete="off">
        <label for="dl-phone">Alıcının telefonu (isteğe bağlı, kurye ulaşamazsa arar)</label><input id="dl-phone" name="to_phone" type="tel" inputmode="tel" maxlength="20" value="${esc(pf.to_phone || '')}" autocomplete="off">
        <label for="dl-adr">Teslim adresi</label><textarea id="dl-adr" name="address" rows="2" maxlength="200" placeholder="Mahalle, cadde/sokak, no, daire">${esc(pf.address || '')}</textarea>
      </div>
      <label for="dl-card">Kart notu (isteğe bağlı)</label><textarea id="dl-card" name="card" rows="2" maxlength="200">${esc(pf.card || '')}</textarea>
      <div class="chips sm-chips" role="group" aria-label="Hazır kart notları">${tpl.map((t) => `<button type="button" class="chip" data-act="card-tpl" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <input type="hidden" name="occasion" value="${esc(pf.occ || '')}">
    </fieldset>`;
  }
  function deliveryFrom(d) {
    const mode = d.mode === 'magaza' ? 'magaza' : 'teslim';
    const o = { mode, card: String(d.card || '').trim().slice(0, 200), occasion: d.occasion || '' };
    if (mode === 'teslim') {
      o.to_name = String(d.to_name || '').trim().slice(0, 60);
      o.address = String(d.address || '').trim().slice(0, 200);
      o.to_phone = String(d.to_phone || '').replace(/[^\d+ ]/g, '').slice(0, 20);
      if (o.to_name.length < 2 || o.address.length < 8) throw new AppError('DELIVERY_INVALID');
    }
    return o;
  }
  const deliveryText = (dl) => (dl.mode === 'magaza' ? 'Dükkandan alacak' : `Teslim: ${dl.to_name}${dl.to_phone ? ` (${dl.to_phone})` : ''}, ${dl.address}`) + (dl.card ? ` · Kart: "${dl.card}"` : '');
  function deliveryOwnerHtml(dl) {
    if (dl.mode === 'mobil') return `<p class="wish"><b>📍 Adres:</b> ${esc(dl.address || '')}${dl.district ? ` <span class="mut">(${esc(dl.district)})</span>` : ''}
      <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dl.address || ''} ${dl.district || ''} Ankara`)}" target="_blank" rel="noopener">Haritada aç</a></p>`;
    if (dl.mode === 'magaza') return `<p class="wish"><b>🛍 Dükkandan alacak</b>${dl.card ? `<br>Kart: “${esc(dl.card)}”` : ''}</p>`;
    return `<p class="wish"><b>🚚 Teslim:</b> ${esc(dl.to_name || '')}${dl.to_phone ? `, <a href="tel:${esc(dl.to_phone.replace(/\s/g, ''))}">${esc(dl.to_phone)}</a>` : ''}<br>${esc(dl.address || '')}
      <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dl.address || ''} Ankara`)}" target="_blank" rel="noopener">Haritada aç</a>
      ${dl.card ? `<br>Kart: “${esc(dl.card)}”` : ''}${dl.occasion && OCC[dl.occasion] ? `<br><span class="mut">${esc(OCC[dl.occasion])}</span>` : ''}</p>`;
  }
  function orderDoneHtml(s, d) {
    const dl = d.dl || {};
    return `<h1>Siparişin alındı 💐</h1>
    <section class="card"><p class="total">${esc(relDay(dateOf(d.at)))}, ${esc(hm(d.at))}</p>
      <p><b>${esc(s.name)}</b></p><p>${esc(d.svc)}</p>
      <p>${dl.mode === 'magaza' ? 'Bu saatte dükkandan alabilirsin.' : `Teslim: <b>${esc(dl.to_name || '')}</b>, ${esc(dl.address || '')}`}</p>
      ${dl.card ? `<p class="mut">Kart notu: “${esc(dl.card)}”</p>` : ''}
      <p>Ödenecek: <b>${TL(d.price)}</b> <span class="mut">(teslimat ücreti ve ödeme şeklini çiçekçi seni arayıp söyler)</span></p>
      <p class="mut">Değiştirmen ya da iptal etmen gerekirse <a href="#/randevularim">Randevularım</a> sayfasından yapabilirsin.</p>
      <a class="btn" href="#/gunler">🎁 Önemli günlerimi ekle</a>
      <a class="btn sec" href="#/randevularim">Siparişlerim</a></section>`;
  }
  // Önemli günlerim
  const device = () => {
    let d = store.get('rv_device', '');
    if (!d) { d = (crypto.randomUUID && crypto.randomUUID()) || 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)); store.set('rv_device', d); }
    return d;
  };
  async function loadDays() {
    S.days = await api.rpc('sd_list', { p_device: device() }).catch((e) => { if (e.code === 'SETUP_MISSING') return []; throw e; });
  }
  const daysLeft = (d) => Math.round((new Date(`${d}T12:00:00Z`) - new Date(`${today()}T12:00:00Z`)) / 864e5);
  function dayTitle(x) {
    if (FIXED_OCC.includes(x.occasion)) return `${OCC[x.occasion]} · ${x.person}`;
    if (x.occasion === 'evlilik' || x.occasion === 'tanisma') return `${x.person} · ${OCC[x.occasion]}`;
    return `${x.person} · ${OCC[x.occasion]}`;
  }
  function dayCard(x, open) {
    const n = x.next ? daysLeft(x.next) : null;
    const yrs = x.since_year && x.next ? Number(x.next.slice(0, 4)) - x.since_year : null;
    const f = { who: x.relation === 'diger' ? '' : x.relation, occ: x.occasion, fav: (x.prefs || {}).fav, budget: (x.prefs || {}).budget || 0, prefShop: (x.prefs || {}).shop, day: x.id, color: (x.prefs || {}).color };
    const picks = open ? flowerPicks(f, 3) : [];
    return `<li class="card day ${open ? 'open' : ''}" id="day-${x.id}">
      <div class="day-date"><b>${x.next ? esc(dLabel(x.next, { day: 'numeric' })) : '?'}</b><small>${x.next ? esc(dLabel(x.next, { month: 'short' })) : ''}</small></div>
      <div class="day-tx"><b>${esc(dayTitle(x))}</b>
        <small class="${n != null && n <= 7 ? 'hot' : 'mut'}">${n == null ? '' : n === 0 ? 'Bugün!' : n === 1 ? 'Yarın' : `${n} gün kaldı`}${yrs && yrs > 0 ? ` · ${x.occasion === 'dogum' ? `${yrs} yaşına giriyor` : `${yrs}. yıl`}` : ''}</small>
        <small class="mut">${x.mode === 'siparis' ? '💐 Hazır çiçek önerisi' : '🔔 Hatırlatma'}: ${x.remind_days ? `${x.remind_days} gün önce` : 'o gün'}</small>
        ${open ? `<p class="fl-tip">${esc((FADVICE[f.who] || [0, 'Sevdiğin çiçeği seç, adres ve kart notu hazır gelsin.'])[1])}</p>
          ${picks.length ? `<ul class="plain fl-grid mini">${picks.map((p) => flowerCard(p, f)).join('')}</ul>` : '<p class="mut">Yakında uygun çiçekçi yok.</p>'}` : ''}
        <div class="acts"><button class="sm pri" data-act="day-flowers" data-v="${x.id}">💐 Çiçek seç</button><button class="sm" data-act="day-edit" data-v="${x.id}">Düzenle</button><button class="sm" data-act="day-del" data-v="${x.id}" data-two="1">Sil</button></div>
      </div></li>`;
  }
  function dayFormHtml(x) {
    const p = x.prefs || {};
    const fixed = FIXED_OCC.includes(x.occasion);
    const shops = [...new Map((S.flowers || []).map((f) => [f.slug, f.shop])).entries()];
    const dateVal = x.md ? `${x.since_year || '2000'}-${x.md}` : '';
    return `<form data-form="day" class="card day-form" novalidate><h2 style="margin-top:0">${x.id ? 'Günü düzenle' : 'Yeni gün ekle'}</h2>
      <input type="hidden" name="id" value="${esc(x.id || '')}">
      <label for="d-rel">Kim?</label><select id="d-rel" name="relation">${Object.entries(REL).map(([k, t]) => `<option value="${k}" ${x.relation === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <label for="d-person">Nasıl görünsün?</label><input id="d-person" name="person" required maxlength="40" value="${esc(x.person || '')}" placeholder="Örn. Annem, Ayşe">
      <label for="d-occ">Hangi gün?</label><select id="d-occ" name="occasion" data-act="day-occ">${Object.entries(OCC).map(([k, t]) => `<option value="${k}" ${x.occasion === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <div id="d-date-box" ${fixed ? 'hidden' : ''}><label for="d-date">Tarih</label><input id="d-date" name="date" type="date" value="${esc(dateVal)}">
        <p class="hint">Yıl biliyorsan doğru yaz: "kaçıncı yaş / kaçıncı yıl" diye hatırlatırız. Bilmiyorsan herhangi bir yıl seç.</p></div>
      ${fixed ? '<p class="hint" id="d-fixed">Bu günün tarihini her yıl biz hesaplarız.</p>' : ''}
      <label for="d-rem">Ne zaman hatırlatalım?</label><select id="d-rem" name="remind_days">${[[0, 'O gün sabah'], [1, '1 gün önce'], [2, '2 gün önce'], [3, '3 gün önce'], [7, '1 hafta önce']].map(([v, t]) => `<option value="${v}" ${Number(x.remind_days == null ? 2 : x.remind_days) === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <fieldset class="day-mode"><legend>Ne yapalım?</legend>
        <label class="chk"><input type="radio" name="mode" value="hatirlat" ${x.mode !== 'siparis' ? 'checked' : ''}> Sadece hatırlat</label>
        <label class="chk"><input type="radio" name="mode" value="siparis" ${x.mode === 'siparis' ? 'checked' : ''}> Hatırlat ve çiçeği hazırla: sevdiği çiçek, adres ve kart notu hazır gelsin, tek dokunuşla gönder</label>
        <p class="hint">Ödeme şu an uygulamada olmadığı için sipariş son adımda senin onayınla gider; çiçekçi ödemeyi seninle konuşur.</p></fieldset>
      <details class="svc-edit" open><summary>Tercihler (önerileri iyileştirir)</summary>
        <label for="d-fav">Sevdiği çiçek</label><select id="d-fav" name="fav"><option value="">Bilmiyorum, siz önerin</option>${Object.entries(FLW).filter(([k]) => !['kutu', 'cikolata', 'karisik'].includes(k)).map(([k, v]) => `<option value="${k}" ${p.fav === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select>
        <label for="d-color">Sevdiği renk</label><select id="d-color" name="color"><option value="">Fark etmez</option>${['Kırmızı', 'Pembe', 'Beyaz', 'Sarı', 'Mor', 'Turuncu'].map((c) => `<option ${p.color === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
        <label for="d-bud">Bütçe</label><select id="d-bud" name="budget">${Object.entries(FBUDGET).map(([k, t]) => `<option value="${k}" ${String(p.budget || 0) === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        ${shops.length ? `<label for="d-shop">Sevdiğin çiçekçi</label><select id="d-shop" name="shop"><option value="">Yakındaki en uygun</option>${shops.map(([sl, nm]) => `<option value="${esc(sl)}" ${p.shop === sl ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select>` : ''}
        <label for="d-to">Teslim adresi (siparişte otomatik dolar)</label><textarea id="d-to" name="address" rows="2" maxlength="200">${esc(p.address || '')}</textarea>
        <label for="d-tophone">Alıcının telefonu</label><input id="d-tophone" name="to_phone" type="tel" inputmode="tel" maxlength="20" value="${esc(p.to_phone || '')}">
        <label for="d-card">Kart notu</label><input id="d-card" name="card" maxlength="200" value="${esc(p.card || '')}" placeholder="Örn. İyi ki varsın anneciğim ❤">
      </details>
      <button class="btn">Kaydet</button><button type="button" class="btn sec" data-act="day-cancel" data-v="">Vazgeç</button></form>`;
  }
  const DAY_QUICK = [['anne', 'dogum', 'Annem', 'Annemin doğum günü'], ['anne', 'anneler', 'Annem', 'Anneler Günü'], ['sevgili', 'sevgililer', 'Sevgilim', 'Sevgililer Günü'],
    ['es', 'evlilik', 'Eşim', 'Evlilik yıl dönümü'], ['sevgili', 'dogum', 'Sevgilim', 'Sevgilimin doğum günü'], ['es', 'dogum', 'Eşim', 'Eşimin doğum günü'], ['baba', 'dogum', 'Babam', 'Babamın doğum günü'], ['baba', 'babalar', 'Babam', 'Babalar Günü'], ['ogretmen', 'ogretmenler', 'Öğretmenim', 'Öğretmenler Günü']];
  function daysHtml(r) {
    const list = S.days || [];
    const pushOn = store.get('rv_remind', false) && 'Notification' in window && Notification.permission === 'granted';
    const open = r && r.id;
    return `<h1>Önemli günlerim</h1>
      <p class="mut">Sevdiklerinin özel günlerini ekle. Zamanı gelince hatırlatalım, sevdiği çiçeği yakınındaki çiçekçiden hazırlayalım.</p>
      ${S.dayEdit ? dayFormHtml(S.dayEdit) : `<div class="chips day-quick" role="group" aria-label="Hızlı ekle">${DAY_QUICK.map(([rel, occ, who, t]) =>
        `<button class="chip" data-act="day-new" data-v="${rel}|${occ}|${who}">+ ${esc(t)}</button>`).join('')}
        <button class="chip" data-act="day-new" data-v="diger|diger|">+ Başka bir gün</button></div>`}
      ${list.length && !pushOn ? `<section class="card remind"><p><b>Bildirimleri aç</b>, yoksa hatırlatamayız.</p><button class="btn" data-act="days-push" data-v="">Bildirimleri aç</button></section>` : ''}
      ${list.length ? `<ul class="plain days">${list.map((x) => dayCard(x, open === x.id)).join('')}</ul>`
        : S.dayEdit ? '' : '<p class="card empty">Henüz gün eklemedin. Yukarıdan bir tane seç, 20 saniye sürer.</p>'}
      <p class="mut"><a href="#/cicek">💐 Şimdi çiçek göndermek istiyorum</a></p>`;
  }
  function dayPrefill(x) {
    const p = x.prefs || {};
    return { who: x.relation, occ: x.occasion, to_name: x.person.replace(/^(Annem|Babam|Sevgilim|Eşim|Arkadaşım|Öğretmenim|Kardeşim)$/i, ''), address: p.address || '', to_phone: p.to_phone || '', card: p.card || (CARD_TPL[x.relation] || [''])[0] };
  }
  // ===== Adrese giden (mobil) işletmeler =====
  const areasText = (a) => { const l = a || []; return l.length ? `Bölgeler: ${l.slice(0, 4).join(', ')}${l.length > 4 ? ` +${l.length - 4}` : ''}` : 'Bölge belirtilmemiş'; };
  function mobLocHtml(s) {
    const L = S.bk.loc;
    const areas = s.service_areas || [];
    const out = L && L.name && areas.length && !areas.includes(L.name);
    const opts = Object.keys(PLACES).map((k) => `<option ${L && L.name === k ? 'selected' : ''} ${areas.length && !areas.includes(k) ? 'disabled' : ''}>${esc(k)}</option>`).join('');
    return `<h2 id="h-loc">Aracın nerede?</h2>
      <section class="card mob-loc" aria-labelledby="h-loc">
        <button class="btn sec" data-act="mob-gps" data-v="">📍 Şu anki konumumu kullan</button>
        <label for="mob-dist">ya da semt seç</label><select id="mob-dist"><option value="">Semt seç</option>${opts}</select>
        ${L ? `<p class="${out ? 'hot' : 'okc'}">${out ? `${esc(s.name)} ${esc(L.name)} bölgesine gelmiyor. Gittiği yerler: ${esc(areas.join(', '))}.` : `✓ ${L.gps ? `Konumun alındı${L.name ? ` (${esc(L.name)} civarı)` : ''}` : `${esc(L.name)} seçildi`}. Saatler önceki ve sonraki işlerin yol süresine göre hesaplanıyor.`}</p>` : ''}
        <p class="hint">Gelebildiği bölgeler: ${esc(areas.join(', ') || 'belirtilmemiş')}</p>
      </section>`;
  }
  // En yakın semt (konumdan)
  const nearestPlace = (lat, lng) => Object.entries(PLACES).map(([k, c]) => [k, (c[0] - lat) ** 2 + ((c[1] - lng) * 0.77) ** 2]).sort((a, b) => a[1] - b[1])[0];
  function travelMinJs(a, b, kmh = 30) {
    if (!a || !b || a[0] == null || b[0] == null) return null;
    const k = km(a, b);
    return Math.max(10, Math.ceil((k * 1.4 / kmh * 60 + 5) / 5) * 5);
  }
  // İşletme: günün rotası
  function routeHtml(list) {
    const jobs = list.filter((a) => a.job_lat != null && a.status !== 'cancelled').sort((a, b) => (a.starts_at < b.starts_at ? -1 : 1));
    if (!jobs.length) return '';
    const pts = jobs.map((a) => `${a.job_lat},${a.job_lng}`);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${pts[pts.length - 1]}${pts.length > 1 ? `&waypoints=${encodeURIComponent(pts.slice(0, -1).join('|'))}` : ''}&travelmode=driving`;
    const kmh = (S.my && S.my.shop && S.my.shop.travel_kmh) || 30;
    const legs = jobs.slice(1).map((a, i) => {
      const p = jobs[i];
      const t = travelMinJs([p.job_lat, p.job_lng], [a.job_lat, a.job_lng], kmh);
      const gap = Math.round((new Date(a.starts_at) - new Date(p.ends_at)) / 60000);
      return `<li>${esc(hm(p.ends_at))} → ${esc(hm(a.starts_at))}: yol ~${t} dk, arada ${gap} dk${gap < t ? ' <span class="hot">(sıkışık)</span>' : ''}</li>`;
    }).join('');
    return `<section class="card route"><h3 style="margin-top:0">🚐 Bugünün rotası (${jobs.length} adres)</h3>
      ${legs ? `<ul class="plain route-legs">${legs}</ul>` : ''}
      <a class="btn sec" href="${esc(url)}" target="_blank" rel="noopener">Rotayı Google Haritalar'da aç</a></section>`;
  }
  function mobileSettingsHtml() {
    const s = S.my.shop;
    const areas = s.service_areas || [];
    const wp = s.work_photos || [];
    return `<section class="card" id="s-mobile"><h2 style="margin-top:0">Adrese hizmet (mobil)</h2>
      <form data-form="mobile" novalidate>
        <label class="chk"><input type="checkbox" name="mobile" ${s.mobile ? 'checked' : ''}> Müşterinin adresine gidiyoruz</label>
        <p class="hint">Açarsan müşteri randevu alırken konumunu seçer. Saatler, önceki ve sonraki işin adresine olan yol süresi eklenerek hesaplanır; işlerin arasına yolculuk sığmayan saatler gösterilmez.</p>
        <fieldset class="areas"><legend>Gittiğin bölgeler</legend>${Object.keys(PLACES).map((k) => `<label class="chk"><input type="checkbox" name="area" value="${esc(k)}" ${areas.includes(k) ? 'checked' : ''}> ${esc(k)}</label>`).join('')}</fieldset>
        <label for="m-kmh">Trafikte ortalama hızın</label><select id="m-kmh" name="travel_kmh">${[[20, 'Yavaş (20 km/sa, yoğun trafik)'], [30, 'Normal (30 km/sa, Ankara içi önerilen)'], [40, 'Hızlı (40 km/sa)'], [50, 'Çok hızlı (50 km/sa, çevre yolu)']].map(([v, t]) => `<option value="${v}" ${(s.travel_kmh || 30) === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <p class="hint">Örnek: Kızılay'dan Ümitköy'e yaklaşık ${travelMinJs(PLACES['Kızılay'], PLACES['Ümitköy'], s.travel_kmh || 30)} dk yol hesaplanır. Hizmet sürelerini "Personel ve hizmetler" bölümünden kendin ayarlarsın.</p>
        <button class="btn">Kaydet</button></form>
      <h3>Yaptığın işler</h3>
      <p class="mut">Önce/sonra fotoğrafları, aracının fotoğrafı… Müşteriler sayfanda "Yaptığı işler" bölümünde görür. En fazla 24 fotoğraf.</p>
      <div class="pics">${wp.map((p, i) => `<div class="pic-edit"><img src="${esc(api.photoUrl(p))}" alt="Yapılan iş ${i + 1}" loading="lazy"><button class="sm" data-act="work-del" data-v="${esc(p)}" data-two="1">Kaldır</button></div>`).join('')}</div>
      ${wp.length < 24 ? '<label for="work-in" class="btn sec">📷 İş fotoğrafı ekle</label><input id="work-in" class="sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple>' : ''}
    </section>`;
  }
  function twoStep(btn) {
    if (btn.dataset.armed === '1') { clearTimeout(twoStep.t); btn.dataset.armed = ''; return true; }
    $$('[data-armed="1"]').forEach((b) => { b.dataset.armed = ''; b.textContent = b.dataset.label; });
    btn.dataset.label = btn.textContent;
    btn.dataset.armed = '1';
    btn.textContent = 'Emin misin? Tekrar dokun';
    clearTimeout(twoStep.t);
    twoStep.t = setTimeout(() => { if (btn.dataset.armed === '1') { btn.dataset.armed = ''; btn.textContent = btn.dataset.label; } }, 5000);
    toast('Onaylamak için aynı düğmeye tekrar dokun.');
    return false;
  }
  async function busy(el, fn) {
    if (el.disabled || el.dataset.busy) return;
    el.dataset.busy = '1';
    const wasDisabled = el.disabled;
    if ('disabled' in el) el.disabled = true;
    try { await fn(); } catch (e) { fail(e); } finally {
      if (el.isConnected) { delete el.dataset.busy; if ('disabled' in el) el.disabled = wasDisabled; }
    }
  }
  function geo() {
    return new Promise((ok, no) => {
      if (!navigator.geolocation) { no(new Error('yok')); return; }
      navigator.geolocation.getCurrentPosition((p) => ok([p.coords.latitude, p.coords.longitude]), no, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    });
  }
  async function resize(file, max = 1280) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
      if (!blob) throw new AppError('UPLOAD');
      return blob;
    } catch (e) { throw e instanceof AppError ? e : new AppError('UPLOAD'); } finally { URL.revokeObjectURL(url); }
  }
  async function refreshMy(what = 'shop') {
    if (what === 'shop') await loadMyShop(true);
    const t = S.route.tab;
    if (isStaff()) await loadToday();
    else if (t === 'ayarlar') await loadSettings();
    else if (t === 'musteriler') await loadCustomers();
    else if (t === 'rapor') await loadReport();
    else await loadToday();
    redraw();
  }

  const ACTS = {
    'blast-sent': (el) => { S.my.blastSent = { ...(S.my.blastSent || {}), [el.dataset.v]: 1 }; setTimeout(redraw, 400); return true; },
    'cancel-class': (btn) => { if (!twoStep(btn)) return; busy(btn, async () => { await api.rpc('cancel_class_booking', { p_token: btn.dataset.v }); await loadMine(); redraw(); toast('Ders kaydın iptal edildi.'); }); },
    'class-del': (btn) => { if (!twoStep(btn)) return; busy(btn, async () => { const [id, all] = btn.dataset.v.split('|'); const n = await api.rpc('class_delete', { p_class: id, p_series: all === '1' }); await loadClasses(); redraw(); toast(`${n} ders silindi.`); }); },
    'cb-mark': (btn) => busy(btn, async () => { const [id, st] = btn.dataset.v.split('|'); const b = (S.my.cbook || []).find((x) => x.id === id); const next = b && b.status === st ? 'confirmed' : st; await api.patch('class_bookings', `id=eq.${id}`, { status: next }); if (b) b.status = next; redraw(); }),
    'cash-del': (btn) => { if (!twoStep(btn)) return; busy(btn, async () => { await api.del('cash_entries', `id=eq.${btn.dataset.v}`); await loadReport(); redraw(); toast('Kayıt silindi.'); }); },
    reload: () => render({ force: true }),
    refresh: () => render({ force: true }),
    fav(btn) {
      const id = btn.dataset.v;
      const f = favs();
      const on = !f.includes(id);
      store.set('rv_fav', on ? [...f, id] : f.filter((x) => x !== id));
      toast(on ? 'Favorilere eklendi. Listenin başında görünecek.' : 'Favorilerden çıkarıldı.');
      redraw();
    },
    sort(btn) { S.sort = btn.dataset.v; store.set('rv_sort', S.sort); redraw(); },
    filt(btn) { const k = btn.dataset.v; S.filt = { ...(S.filt || {}), [k]: !(S.filt || {})[k] }; store.set('rv_filt', S.filt); redraw(); after(S.route); },
    view(btn) { S.view = btn.dataset.v; store.set('rv_view', S.view); redraw(); after(S.route); },
    gps: (btn) => busy(btn, async () => {
      try { const c = await geo(); S.loc = { name: 'Konumum', c }; store.set('rv_loc', S.loc); S.sort = 'near'; redraw(); toast('Konumun alındı. En yakın yerler üstte.'); }
      catch { toast('Konum alınamadı. Konum iznini aç ya da listeden semt seç.', true); }
    }),
    // 2. adım: çalışana ya da "Fark etmez"e dokununca doğrudan tarih-saat adımına geçilir
    'pick-staff': (btn) => {
      const b = S.bk;
      if (b.hold) releaseHold();
      b.any = !btn.dataset.v;
      b.staff = btn.dataset.v || null;
      b.svcs = b.staff ? bkIds(b.slug, b.staff, b.names) : [];
      b.lock = null; b.autoDay = true;
      bkStep(3);
    },
    // 1. adım: hizmet adı seçilir ya da çıkarılır (en fazla 5)
    'pick-svc': (btn) => {
      const b = S.bk;
      if (b.hold) releaseHold();
      const n = btn.dataset.v;
      if (b.names.includes(n)) b.names = b.names.filter((x) => x !== n);
      else if (b.names.length >= 5) { toast('Bir randevuda en fazla 5 hizmet seçebilirsin.', true); return; }
      else b.names = [...b.names, n];
      b.slots = null;
      redraw();
    },
    'bk-next': () => {
      const b = S.bk;
      if (!b.names.length) return;
      const elig = bkStaffFor(b.slug, b.names);
      if (!elig.length) { toast('Seçtiğin hizmetlerin hepsini aynı kişi yapmıyor. Bunları ayrı randevulara böl.', true); return; }
      if (b.lock && elig.some((st) => st.id === b.lock)) { b.staff = b.lock; b.any = false; } else if (elig.length === 1) { b.staff = elig[0].id; b.any = false; } else {
        if (!elig.some((st) => st.id === b.staff)) b.staff = null;
        bkStep(2);
        return;
      }
      b.svcs = bkIds(b.slug, b.staff, b.names);
      bkStep(3);
    },
    'bk-back': () => {
      const b = S.bk;
      if (b.step === 4) { releaseHold(); bkStep(3); return; }
      if (b.step === 3) {
        if (b.resched) { go('#/randevularim'); return; }
        b.lock = null;
        bkStep(bkStaffFor(b.slug, b.names).length > 1 ? 2 : 1);
        return;
      }
      if (b.step === 2) { bkStep(1); return; }
      go(`#/b/${b.slug}`);
    },
    'bk-goto': (btn) => { if (S.bk.hold) releaseHold(); S.bk.lock = null; bkStep(Number(btn.dataset.v) || 1); },
    'book-from': (btn) => {
      const [staffId, svcId] = btn.dataset.v.split('|');
      const slug = S.route.slug;
      resetBooking(slug);
      const hrs = S.shops[slug].shop.hours || {};
      const open = bkDays().findIndex((d) => Array.isArray(hrs[String(dowOf(d))]));
      // Hizmete dokunduysa doğrudan tarih-saate; ustanın başlığına dokunduysa onun hizmetleriyle 1. adıma
      Object.assign(S.bk, { day: open < 0 ? 0 : open, staff: staffId, svcs: svcId ? [svcId] : [], lock: svcId ? null : staffId, step: svcId ? 3 : 1 });
      go(`#/b/${slug}/randevu`);
    },
    'pick-day': (btn) => { const b = S.bk; if (b.hold) releaseHold(); b.day = Number(btn.dataset.v); b.autoDay = false; slotsThenDraw(); },
    'pick-slot': (btn) => busy(btn, async () => {
      const b = S.bk;
      if (b.hold) releaseHold();
      const { shop } = S.shops[b.slug];
      // "Fark etmez"de saat, o saatte boş olan çalışana yazılır
      const item = (b.slots || []).find((x) => x.slot_at === btn.dataset.v);
      if (b.any && item && item._staff) { b.staff = item._staff; b.svcs = bkIds(b.slug, b.staff, b.names); }
      try {
        const h = shop.mobile ? await api.rpc('create_hold_mobile', { p_shop: shop.id, p_staff: b.staff, p_services: b.svcs, p_starts_at: btn.dataset.v, p_lat: b.loc.lat, p_lng: b.loc.lng })
          : b.svcs.length === 1
          ? await api.rpc('create_hold', { p_shop: shop.id, p_staff: b.staff, p_service: b.svcs[0], p_starts_at: btn.dataset.v })
          : await api.rpc('create_hold_multi', { p_shop: shop.id, p_staff: b.staff, p_services: b.svcs, p_starts_at: btn.dataset.v });
        b.slot = btn.dataset.v;
        b.hold = { id: h.hold_id, at: btn.dataset.v, exp: Date.now() + 300000, price: h.price, base: h.base_price, surge: h.surge };
        b.step = 4;
        redraw();
        window.scrollTo(0, 0);
        const hh = $('#h-hold');
        if (hh) hh.focus({ preventScroll: true });
      } catch (e) {
        fail(e);
        if (e.code === 'SLOT_TAKEN') { await loadSlots(); redraw(); }
      }
    }),
    'new-bk': () => { S.bk.slug = null; render({ force: true }); },
    cat: (btn) => { S.cat = btn.dataset.v; S.catOpen = false; S.search = ''; store.set('rv_cat', S.cat); redraw(); },
    'cat-open': () => { S.catOpen = true; redraw(); },
    'filt-open': () => { S.filtOpen = !S.filtOpen; redraw(); const t = $(S.filtOpen ? '#filt-panel .fp-h' : '[data-act="filt-open"]'); if (t) { if (S.filtOpen) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: !S.filtOpen }); } },
    quick: (btn) => { const t = btn.dataset.v.toLocaleLowerCase('tr'); S.search = S.search.trim().toLocaleLowerCase('tr') === t ? '' : t; redraw(); },
    // Kayıtta tür seçilince formu silmeden kelimeleri değiştir
    'mob-gps': (btn) => {
      if (!navigator.geolocation) { toast('Telefonun konum vermiyor, semt seç.', true); return; }
      btn.disabled = true; btn.textContent = 'Konum alınıyor…';
      navigator.geolocation.getCurrentPosition(async (p) => {
        const lat = p.coords.latitude, lng = p.coords.longitude;
        const nm = nearestPlace(lat, lng)[0];
        S.bk.loc = { lat, lng, name: nm, gps: true };
        S.bk.slots = null; await loadSlotsAuto().catch(fail); paint(bookHtml(S.route));
      }, () => { btn.disabled = false; btn.textContent = '📍 Şu anki konumumu kullan'; toast('Konum alınamadı. Semt seçebilirsin.', true); }, { enableHighAccuracy: true, timeout: 15000 });
    },
    'mob-dist': async (el) => {
      if (!el.value) return;
      const c = PLACES[el.value];
      S.bk.loc = { lat: c[0], lng: c[1], name: el.value, gps: false };
      S.bk.slots = null; await loadSlotsAuto().catch(fail); paint(bookHtml(S.route));
    },
    'work-del': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const path = btn.dataset.v;
        await api.removeFiles([path]).catch(() => {});
        await api.patch('shops', `id=eq.${S.my.shop.id}`, { work_photos: (S.my.shop.work_photos || []).filter((x) => x !== path) });
        await refreshMy(); toast('Kaldırıldı.');
      });
    },
    ff: (btn) => {
      const f = S.ff || (S.ff = {});
      const k = btn.dataset.k, v = btn.dataset.v;
      f[k] = String(f[k] == null ? '' : f[k]) === v ? (k === 'budget' ? 0 : '') : (k === 'budget' ? Number(v) : v);
      paint(flowersHtml());
    },
    'ff-order': (btn) => {
      const [slug, staffId, svcId] = btn.dataset.v.split('|');
      const day = btn.dataset.day && (S.days || []).find((x) => x.id === btn.dataset.day);
      S.orderPrefill = day ? dayPrefill(day) : { who: btn.dataset.who, occ: btn.dataset.occ, card: (CARD_TPL[btn.dataset.who] || [''])[0] };
      track('cicek_secildi');
      resetBooking(slug);
      Object.assign(S.bk, { staff: staffId, svcs: [svcId] });
      go(`#/b/${slug}/randevu`);
    },
    'dl-mode': (el) => { const box = $('#dl-addr'); if (box) box.hidden = el.dataset.v === 'magaza'; },
    'card-tpl': (btn) => { const t = $('#dl-card'); if (t) { t.value = btn.dataset.v; t.focus(); } },
    'day-new': (btn) => {
      const [relation, occasion, person] = btn.dataset.v.split('|');
      S.dayEdit = { relation, occasion, person, remind_days: 2, mode: 'hatirlat', prefs: {} };
      paint(daysHtml(S.route)); window.scrollTo(0, 0);
      const i = $(occasion === 'diger' ? '#d-person' : FIXED_OCC.includes(occasion) ? '#d-rem' : '#d-date'); if (i) i.focus();
    },
    'day-edit': (btn) => { S.dayEdit = { ...(S.days || []).find((x) => x.id === btn.dataset.v) }; paint(daysHtml(S.route)); window.scrollTo(0, 0); },
    'day-cancel': () => { S.dayEdit = null; paint(daysHtml(S.route)); },
    'day-occ': (el) => {
      const fixed = FIXED_OCC.includes(el.value);
      const box = $('#d-date-box'); if (box) box.hidden = fixed;
    },
    'day-del': (btn) => { if (!twoStep(btn)) return; busy(btn, async () => { await api.rpc('sd_delete', { p_device: device(), p_id: btn.dataset.v }); await loadDays(); paint(daysHtml(S.route)); toast('Silindi.'); }); },
    'day-flowers': (btn) => {
      const x = (S.days || []).find((d) => d.id === btn.dataset.v);
      if (!x) return;
      const p = x.prefs || {};
      S.ff = { who: x.relation === 'diger' ? '' : x.relation, occ: x.occasion, budget: Number(p.budget) || 0, fav: p.fav, prefShop: p.shop, color: p.color, day: x.id };
      go('#/cicek');
    },
    'days-push': (btn) => busy(btn, async () => {
      await custSubscribe([device(), ...tokens().map((x) => x.token).slice(0, 15)]);
      store.set('rv_remind', true);
      track('gun_bildirim_acildi');
      paint(daysHtml(S.route));
      toast('Bildirimler açık. Zamanı gelince haber vereceğiz.');
    }),
    'sw-go': (el) => {
      const f = el.form; const to = Number(el.dataset.v); const box = el.closest('.sw-step'); const cur = Number(box.dataset.i);
      if (to > cur) {
        for (const x of box.querySelectorAll('input:not([type="hidden"]):not([type="file"]),select,textarea')) {
          if (!x.checkValidity()) { x.reportValidity(); x.focus(); return; }
        }
        if (cur === 2 && !normPhone(f.owner_phone.value)) { toast(MSG.PHONE_INVALID, true); f.owner_phone.focus(); return; }
        if (cur === 2 && f.tax_no.value && f.tax_no.value.replace(/\D/g, '').length !== 10) { toast(MSG.TAX_INVALID, true); f.tax_no.focus(); return; }
      }
      S.swStep = to; saveDraft(f);
      f.querySelectorAll('.sw-step').forEach((x) => { x.hidden = Number(x.dataset.i) !== to; });
      f.querySelectorAll('.sw-bar li').forEach((li, i) => { li.classList.toggle('done', i < to); if (i === to) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      f.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70);
      const first = f.querySelector(`.sw-step[data-i="${to}"] input:not([type="hidden"]):not([type="radio"]):not([type="file"]),.sw-step[data-i="${to}"] textarea`);
      if (first && !first.value) first.focus({ preventScroll: true });
    },
    geo: (el) => {
      const f = el.form; const st = f.querySelector('#geo-st');
      if (!navigator.geolocation) { st.textContent = 'Telefonun konum vermiyor. Semt ve açık adres yeterli.'; return; }
      st.textContent = 'Konum alınıyor…';
      navigator.geolocation.getCurrentPosition((p) => {
        f.lat.value = p.coords.latitude.toFixed(6); f.lng.value = p.coords.longitude.toFixed(6); f.acc.value = Math.round(p.coords.accuracy);
        st.innerHTML = geoNote(f.lat.value, f.lng.value, f.acc.value);
        saveDraft(f);
      }, (e) => {
        st.textContent = e.code === 1 ? 'Konum izni verilmedi. Telefon ayarından tarayıcıya konum izni verip tekrar dene ya da semt ve adresle devam et.' : 'Konum alınamadı. Tekrar dene ya da semt ve adresle devam et.';
      }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    },
    'admin-chk': (el) => busy(el, async () => {
      const r = S.adminRows.find((x) => x.id === el.dataset.shop);
      r.checks = await api.rpc('admin_check', { p_shop: el.dataset.shop, p_key: el.dataset.v, p_val: el.checked });
    }),
    'onb-cat': (el) => {
      S.onbCat = el.value;
      const c = catOf(el.value);
      const f = el.form;
      const lab = (id, t) => { const l = f.querySelector(`label[for="${id}"]`); if (l) l.textContent = t; };
      lab('o-name', `${c.Shop} adı`); lab('o-phone', `${c.Shop} telefonu (isteğe bağlı, müşteriler görür)`);
      lab('o-staff', `${c.ProsPoss} (isteğe bağlı; sen de çalışıyorsan kendi adını da yaz)`);
      f.querySelector('#o-staff').placeholder = c.crewPh;
      f.querySelector('#o-name').placeholder = NAME_PH[c.key] || '';
      const hint = f.querySelector('.cat-pick + .hint'); if (hint) hint.textContent = `Fiyat listesindeki hazır hizmetler ve ekrandaki kelimeler türüne göre gelir (örneğin ${c.pros}). Sonra Ayarlar'dan değiştirebilirsin.`;
    },
    'wa-rem': (el) => {
      const done = store.get('rv_wa_rem', []) || [];
      if (!done.includes(el.dataset.v)) store.set('rv_wa_rem', [el.dataset.v, ...done].slice(0, 300));
      setTimeout(redraw, 400);
    },
    'call-q': (btn) => busy(btn, async () => {
      const w = S.my.walkins.find((x) => x.id === btn.dataset.v);
      await api.patch('walkins', `id=eq.${btn.dataset.v}`, { called_at: new Date().toISOString() });
      await refreshMy('day');
      toast(`${w ? w.name : 'Müşteri'} çağrıldı; telefonuna bildirim gitti.`);
    }),
    'print-qr': () => {
      const svg = $('#qr-sira svg');
      if (!svg) { toast('QR kod henüz hazır değil.', true); return; }
      const w = window.open('', '_blank');
      if (!w) { toast('Yazdırma penceresi açılamadı.', true); return; }
      w.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Sıra QR</title><style>body{font-family:system-ui,sans-serif;text-align:center;padding:40px}svg{width:70vmin;height:70vmin}h1{font-size:44px;margin:0 0 8px}p{font-size:22px;margin:6px 0}</style></head><body><h1>${esc(S.my.shop.name)}</h1><p><b>Randevusuz mu geldin?</b></p><p>QR'ı okut, adını yaz, sıraya gir.</p>${svg.outerHTML}<p>Sıran gelince telefonuna bildirim gelir.</p><p style="color:#666;font-size:16px">Ayırtsana</p><script>setTimeout(()=>print(),300)<\/script></body></html>`);
      w.document.close();
    },
    'q-push': (btn) => busy(btn, async () => {
      const mine = store.get('rv_queue', null);
      if (!mine) return;
      await custSubscribe([mine.token]);
      store.set('rv_qpush', mine.token);
      redraw();
      toast('Sıran gelince bildirim gelecek.');
    }),
    'q-leave': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const mine = store.get('rv_queue', null);
        if (mine) await api.rpc('leave_queue', { p_token: mine.token });
        store.del('rv_queue');
        await render({ force: true });
        toast('Sıradan çıktın.');
      });
    },
    'remind-on': (btn) => busy(btn, async () => {
      const refs = [...tokens().map((x) => x.token).slice(0, 15), ...ctokens().map((x) => x.token).slice(0, 5)];
      await custSubscribe(refs);
      store.set('rv_remind', true);
      track('hatirlatma_acildi');
      redraw();
      toast('Hatırlatma açık. Randevundan bir gün ve 2 saat önce bildirim gelecek.');
    }),
    'move-bk': (btn) => {
      const a = (S.mine || []).find((x) => x.token === btn.dataset.v);
      const x = (S.extras || {})[btn.dataset.v];
      if (!a || !x) return;
      resetBooking(x.shop_slug);
      Object.assign(S.bk, { staff: x.staff_id, svcs: x.service_ids && x.service_ids.length ? x.service_ids : [x.service_id], resched: { token: a.token, at: a.starts_at } });
      go(`#/b/${x.shop_slug}/randevu`);
    },
    rebook: (btn) => {
      const x = (S.extras || {})[btn.dataset.v];
      if (!x) return;
      resetBooking(x.shop_slug);
      Object.assign(S.bk, { staff: x.staff_id, svcs: x.service_ids && x.service_ids.length ? x.service_ids : [x.service_id] });
      go(`#/b/${x.shop_slug}/randevu`);
    },
    'g-dismiss': () => { S.gAsk = null; redraw(); },
    rp: (btn) => { S.my.rp = Number(btn.dataset.v); redraw(); },
    'contact-pick': async (btn) => {
      const pre = btn.dataset.v;
      try {
        const [c] = await navigator.contacts.select(['name', 'tel'], { multiple: false });
        if (!c) return;
        const nm = (c.name || [])[0] || '';
        const tel = (c.tel || []).map(normPhone).find(Boolean) || '';
        if (nm && $(`#${pre}-name`)) $(`#${pre}-name`).value = nm.slice(0, 60);
        if ($(`#${pre}-phone`)) $(`#${pre}-phone`).value = tel ? fmtPhone(tel) : '';
        if (!tel && (c.tel || []).length) toast('Rehberdeki numara cep telefonu değil, telefon alanını boş bıraktım.', true);
      } catch { /* kullanıcı vazgeçti */ }
    },
    'pkg-use': (btn) => busy(btn, async () => {
      const p = (S.my.packages || []).find((x) => x.id === btn.dataset.v);
      if (!p || p.used >= p.total) return;
      await api.patch('customer_packages', `id=eq.${p.id}`, { used: p.used + 1 });
      await refreshMy('day');
      toast(`${p.title}: 1 hak kullanıldı, ${p.total - p.used - 1} hak kaldı.`);
    }),
    'pkg-del': (btn) => { if (!twoStep(btn)) return; busy(btn, async () => { await api.del('customer_packages', `id=eq.${btn.dataset.v}`); await refreshMy('day'); toast('Paket silindi.'); }); },
    'series-cancel': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const a = S.my.appts.find((x) => x.id === btn.dataset.v);
        const rows = await api.patch('appointments', `series_id=eq.${a.series_id}&starts_at=gt.${q(a.starts_at)}&status=eq.confirmed`, { status: 'cancelled' });
        await refreshMy('day');
        toast(`Sonraki ${rows.length} tekrar iptal edildi. Bu randevu duruyor.`);
      });
    },
    'staff-invite': (btn) => busy(btn, async () => { await api.rpc('staff_invite', { p_staff: btn.dataset.v }); await refreshMy(); toast(`Davet kodu hazır. WhatsApp ile ${Wm().proPossDat} gönder.`); }),
    'staff-unlink': (btn) => { if (!twoStep(btn)) return; busy(btn, async () => { await api.del('staff_accounts', `staff_id=eq.${btn.dataset.v}`); await refreshMy(); toast(`${Wm().ProGen} hesap bağlantısı kaldırıldı.`); }); },
    'slot-pick': (btn) => {
      const [staff, t] = btn.dataset.v.split('|');
      S.my.pick = { staff, t: Number(t) };
      redraw();
      const h = $('#q-h');
      if (h) { h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    },
    'pick-cancel': () => { const t = S.my.pick; S.my.pick = null; redraw(); const b = t && $(`[data-act="slot-pick"][data-v="${t.staff}|${t.t}"]`); if (b) b.focus(); },
    'goto-appt': (btn) => { const el = $(`#appt-${btn.dataset.v}`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true }); } },
    unblock: (btn) => busy(btn, async () => { await api.del('appointments', `id=eq.${btn.dataset.v}`); await refreshMy('day'); toast('Saat açıldı, müşteriler yeniden alabilir.'); }),
    'admin-rv': (btn) => {
      const [id, h] = btn.dataset.v.split('|');
      if (btn.dataset.two && !twoStep(btn)) return;
      busy(btn, async () => { await api.rpc('admin_handle_review', { p_review: id, p_hide: h === '1' }); await loadAdmin(); S.disc = null; S.shops = {}; redraw(); toast(h === '1' ? 'Yorum gizlendi.' : 'Bildirim kapatıldı, yorum yerinde kaldı.'); });
    },
    'admin-ok': (btn) => { if (btn.dataset.two && !twoStep(btn)) return; busy(btn, async () => { await api.rpc('admin_review_shop', { p_shop: btn.dataset.v, p_approve: true, p_note: null }); await loadAdmin(); S.disc = null; redraw(); toast('İşletme onaylandı, artık müşterilere görünüyor.'); }); },
    release: () => { releaseHold(); bkStep(3); },
    'cancel-bk': (btn) => { if (!twoStep(btn)) return; busy(btn, async () => { await api.rpc('cancel_booking', { p_token: btn.dataset.v }); S.disc = null; await loadMine(); redraw(); toast('Randevun iptal edildi.'); }); },
    'auth-tab': (el, ev) => { ev.preventDefault(); S.authTab = el.dataset.v; redraw(); const f = $('#a-email') || $('#r-email'); if (f) f.focus(); },
    logout: (btn) => busy(btn, async () => { await api.signOut(); S.my = null; S.authTab = 'login'; toast('Çıkış yapıldı.'); go('#/berber'); }),
    accepting: (btn) => busy(btn, async () => {
      const on = !S.my.shop.accepting;
      const [row] = await api.patch('shops', `id=eq.${S.my.shop.id}`, { accepting: on });
      S.my.shop = { ...S.my.shop, ...row };
      S.disc = null;
      toast(on ? 'Online randevu açıldı.' : 'Online randevu kapatıldı. Müşteriler yeni randevu alamaz.');
      redraw();
    }),
    focus: (btn) => {
      const id = btn.dataset.v || '';
      S.my.focus = S.my.focus === id ? '' : id;
      store.set('rv_focus', S.my.focus);
      redraw();
      const el = $(`.crew-card[data-v="${id}"]`) || $('.crew-strip');
      if (el) el.focus({ preventScroll: true });
    },
    day: (btn) => busy(btn, async () => { const v = Number(btn.dataset.v); S.my.day = v === 0 ? today() : addDays(S.my.day, v); S.my.pick = null; await loadToday(); redraw(); }),
    st: (btn) => {
      if (btn.dataset.two && !twoStep(btn)) return;
      busy(btn, async () => {
        const k = btn.dataset.k;
        await api.patch('appointments', `id=eq.${btn.dataset.v}`, { status: k });
        await refreshMy('day');
        toast(k === 'completed' ? 'Geldi olarak işaretlendi.' : k === 'no_show' ? 'Gelmedi olarak işaretlendi.' : 'Randevu iptal edildi.');
      });
    },
    seat: (btn) => busy(btn, async () => {
      const w = S.my.walkins.find((x) => x.id === btn.dataset.v);
      const sv = svcOf(w.service_id);
      const now = new Date();
      now.setSeconds(0, 0);
      await api.insert('appointments', [{ shop_id: S.my.shop.id, staff_id: w.staff_id, service_id: w.service_id, service_name: sv ? sv.name : 'Hizmet', customer_name: w.name, customer_phone: w.phone || '', starts_at: now.toISOString(), ends_at: new Date(now.getTime() + (sv ? sv.duration : 30) * 60000).toISOString(), base_price: sv ? sv.price : 0, price: sv ? sv.price : 0, status: 'completed', source: 'walkin' }]);
      await api.del('walkins', `id=eq.${w.id}`);
      await refreshMy('day');
      toast(`${w.name} koltuğa alındı ve kazanca eklendi.`);
    }),
    unqueue: (btn) => busy(btn, async () => { await api.del('walkins', `id=eq.${btn.dataset.v}`); await refreshMy('day'); }),
    'wl-notify': (el) => { api.patch('waitlist', `id=eq.${el.dataset.v}`, { status: 'notified' }).then(() => refreshMy('day')).catch(() => {}); },
    'wl-del': (btn) => busy(btn, async () => { await api.del('waitlist', `id=eq.${btn.dataset.v}`); await refreshMy('day'); }),
    'push-on': (btn) => busy(btn, async () => {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { S.push = { state: perm === 'denied' ? 'denied' : 'off' }; redraw(); toast('Bildirime izin verilmedi.', true); return; }
      const reg = await swReg();
      if (!reg) { toast('Bildirim bu tarayıcıda açılamadı.', true); return; }
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) });
      const j = sub.toJSON();
      await api.rpc('push_subscribe', { p_shop: S.my.shop.id, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
      onbMark('push');
      S.push = { state: 'on', endpoint: j.endpoint };
      track('bildirim_acildi');
      redraw();
      toast('Bildirimler açıldı. Deneme bildirimi gönderebilirsin.');
    }),
    'push-test': (btn) => busy(btn, async () => {
      await api.rpc('push_test', { p_endpoint: S.push.endpoint });
      toast('Deneme bildirimi gönderildi; birkaç saniye içinde gelir.');
    }),
    'push-off': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const reg = await swReg();
        const sub = reg && await reg.pushManager.getSubscription();
        if (sub) { await api.rpc('push_unsubscribe', { p_endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
        const o = onbGet(); delete o.push; store.set(onbKey(), o);
        S.push = { state: 'off' };
        redraw();
        toast('Bu telefonda bildirimler kapatıldı.');
      });
    },
    'goto-set': (btn) => {
      S.scrollTo = btn.dataset.v;
      if (S.route && S.route.tab === 'ayarlar') { after(S.route); return; }
      location.hash = '#/berber/ayarlar';
    },
    'onb-hide': () => { const o = onbGet(); o.hidden = 1; store.set(onbKey(), o); redraw(); toast('Liste gizlendi. Ayarlar her zaman alttaki menüde.'); },
    'share-wa': () => { onbMark('link'); },
    'cal-link': (btn) => busy(btn, async () => {
      const m = S.my;
      const id = btn.dataset.v || null;
      const tok = await api.rpc('calendar_link', { p_shop: m.shop.id, p_staff: id });
      m.cal = { ...(m.cal || {}), [id || (m.role === 'staff' ? m.me : 'all')]: tok };
      redraw();
      const box = $('#s-cal'); if (box) box.scrollIntoView({ block: 'start' });
      toast('Takvim linkin hazır. Telefonuna göre bir düğmeye dokun.');
    }),
    'cal-reset': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const m = S.my;
        const id = btn.dataset.v || null;
        const tok = await api.rpc('calendar_reset', { p_shop: m.shop.id, p_staff: id });
        m.cal = { ...(m.cal || {}), [id || (m.role === 'staff' ? m.me : 'all')]: tok };
        redraw();
        toast('Yeni link hazır. Eski link artık çalışmıyor; takvimine yeni linki ekle.');
      });
    },
    // Tek randevuyu ayrıntılarıyla hemen takvime ekle (müşterinin geçmişi, isteği, ödediği)
    'cal-add': async (el, ev) => {
      ev.preventDefault();
      const fallback = el.href;
      let w = null;
      try { w = window.open('about:blank', '_blank'); if (w) w.opener = null; } catch { w = null; }
      let url = fallback;
      try {
        const c = await api.rpc('appointment_card', { p_id: el.dataset.v });
        const mins = Math.round((new Date(c.ends_at) - new Date(c.starts_at)) / 60000);
        url = gcal(c.title, c.starts_at, mins, c.location, c.details);
      } catch { /* eski kurulumda basit hali */ }
      if (w) w.location.href = url; else window.location.href = url;
    },
    'cal-copy': async (btn) => {
      try { await navigator.clipboard.writeText(btn.dataset.v); toast('Takvim linki kopyalandı.'); }
      catch { const el = btn.closest('li').querySelector('.linkbox'); const rg = document.createRange(); rg.selectNodeContents(el); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); toast('Link seçildi, kopyala diyebilirsin.'); }
    },
    'copy-link': async () => {
      onbMark('link');
      const link = shopLink(S.my.shop.slug);
      try { await navigator.clipboard.writeText(link); toast('Link kopyalandı.'); }
      catch { const el = $('#shop-link'); const rg = document.createRange(); rg.selectNodeContents(el); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); toast('Link seçildi, kopyala diyebilirsin.'); }
    },
    locate: (btn) => busy(btn, async () => {
      let c;
      try { c = await geo(); } catch { toast('Konum alınamadı. Telefonun konum iznini açıp tekrar dene.', true); return; }
      await api.patch('shops', `id=eq.${S.my.shop.id}`, { lat: c[0], lng: c[1] });
      S.disc = null;
      await refreshMy();
      onbMark('loc');
      toast(`${Wm().ShopGen} konumu kaydedildi.`);
    }),
    'photo-del': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const path = btn.dataset.v;
        await api.removeFiles([path]).catch(() => {});
        await api.patch('shops', `id=eq.${S.my.shop.id}`, { photos: (S.my.shop.photos || []).filter((p) => p !== path) });
        S.disc = null;
        await refreshMy();
        toast('Fotoğraf kaldırıldı.');
      });
    },
    'closure-del': (btn) => { if (!twoStep(btn)) return; busy(btn, async () => { await api.del('closures', `id=eq.${btn.dataset.v}`); await refreshMy(); toast('İzin silindi.'); }); },
    'deal-del': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const list = (S.my.shop.off_peak || []).filter((_, i) => i !== Number(btn.dataset.v));
        await api.patch('shops', `id=eq.${S.my.shop.id}`, { off_peak: list });
        S.disc = null;
        await refreshMy();
        toast('İndirimli saat silindi.');
      });
    },
    'svc-photo-del': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const n = S.my.infoNames[Number(btn.dataset.v)];
        const old = (S.my.services.find((v) => v.name === n && v.photo) || {}).photo;
        if (old) await api.removeFiles([old]).catch(() => {});
        await api.patch('services', `shop_id=eq.${S.my.shop.id}&name=eq.${q(n)}`, { photo: '' });
        Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
        await refreshMy();
        toast('Fotoğraf kaldırıldı.');
      });
    },
    'staff-photo-del': (btn) => {
      if (!twoStep(btn)) return;
      busy(btn, async () => {
        const st = S.my.staff.find((x) => x.id === btn.dataset.v);
        if (st.photo) await api.removeFiles([st.photo]).catch(() => {});
        await api.patch('staff', `id=eq.${st.id}`, { photo: '' });
        Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
        await refreshMy();
        toast(`${st.name} fotoğrafı kaldırıldı.`);
      });
    },
    'staff-active': (btn) => busy(btn, async () => {
      const st = S.my.staff.find((x) => x.id === btn.dataset.v);
      await api.patch('staff', `id=eq.${st.id}`, { active: !st.active });
      S.disc = null;
      await refreshMy();
      toast(st.active ? `${st.name} pasif yapıldı, müşteriler seçemez.` : `${st.name} aktif.`);
    }),
  };
  function slotsThenDraw() {
    S.bk.slots = null;
    redraw();
    loadSlotsAuto().then(redraw, (e) => { fail(e); S.bk.slots = []; redraw(); });
  }
  // Randevu akışında adım değiştir: sayfa başına dön, odak başlığa gitsin
  function bkStep(n) {
    const b = S.bk;
    b.step = n;
    if (n === 3 && (b.slots == null || b.slotsKey !== bkKey())) slotsThenDraw(); else redraw();
    window.scrollTo(0, 0);
    const h = $('#flow-h');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  const FORMS = {
    async joinclass(d) {
      const phone = normPhone(d.phone);
      if (String(d.name || '').trim().length < 2) throw new AppError('NAME_INVALID');
      if (!phone) throw new AppError('PHONE_INVALID');
      const res = await api.rpc('book_class', { p_class: d.cid, p_name: d.name.trim(), p_phone: phone });
      store.set('rv_me', { name: d.name.trim(), phone });
      store.set('rv_ctokens', [{ token: res.token, slug: res.slug, at: res.starts_at }, ...ctokens()].slice(0, 50));
      custAutoAdd(res.token);
      await loadShop(d.slug, true);
      redraw();
      toast(`Yerin ayrıldı: ${res.title}, ${relDay(dateOf(res.starts_at))} ${hm(res.starts_at)}. Randevularım'da görebilirsin.`);
    },
    async 'class-new'(d) {
      const cap = Number(String(d.capacity || '').replace(/\D/g, ''));
      const price = Number(String(d.price || '0').replace(/\D/g, '') || 0);
      if (String(d.title || '').trim().length < 2 || !(cap >= 2 && cap <= 200) || !d.day || !d.time) throw new AppError('CLASS_INVALID');
      const r = await api.rpc('class_create', { p_staff: d.staff, p_title: d.title.trim(), p_day: d.day, p_time: d.time.slice(0, 5), p_dur: Number(d.dur), p_capacity: cap, p_price: price, p_weeks: Number(d.weeks) || 1 });
      await loadClasses();
      redraw();
      toast(r.created ? `${r.created} ders açıldı.${r.skipped ? ` ${r.skipped} hafta o saatte randevu olduğu için atlandı.` : ''}` : 'Ders açılamadı: o saatte zaten randevu var. Başka saat seç.', !r.created);
    },
    async cash(d) {
      const amount = Number(String(d.amount || '').replace(/[^\d]/g, ''));
      if (!(amount > 0)) throw new AppError('CASH_INVALID');
      const [kind, category] = String(d.cat || 'gider|Diğer gider').split('|');
      await api.insert('cash_entries', [{ shop_id: S.my.shop.id, kind, category, amount, note: String(d.note || '').trim() || null, day: d.day || today() }]);
      await loadReport();
      redraw();
      toast(kind === 'gider' ? 'Gider kaydedildi.' : 'Gelir kaydedildi.');
    },
    async confirm(d, form) {
      const b = S.bk;
      const phone = normPhone(d.phone);
      if (String(d.name || '').trim().length < 2) throw new AppError('NAME_INVALID');
      if (!phone) throw new AppError('PHONE_INVALID');
      if (!b.hold) throw new AppError('HOLD_EXPIRED');
      const { shop, staff, services } = S.shops[b.slug];
      const note = String(d.note || '').trim().slice(0, 200);
      const args = { p_hold: b.hold.id, p_name: d.name.trim(), p_phone: phone };
      let res;
      if (shop.mobile) {
        const adr = String(d.job_address || '').trim();
        if (adr.length < 8) throw new AppError('ADDRESS_INVALID');
        store.set('rv_mob_adr', adr);
        res = await api.rpc('confirm_mobile', { ...args, p_note: note, p_job: { address: adr, district: b.loc ? b.loc.name : '' } });
        b.dl = { mode: 'mobil', address: adr };
      } else if (catOf(shop.category).order) {
        const dl = deliveryFrom(d);
        store.set('rv_last_dl', { mode: dl.mode });
        res = await api.rpc('confirm_order', { ...args, p_note: note, p_delivery: dl })
          .catch((e) => { if (e.code !== 'SETUP_MISSING') throw e; return api.rpc('confirm_booking_note', { ...args, p_note: `${deliveryText(dl)}${note ? ` · ${note}` : ''}`.slice(0, 200) }); });
        b.dl = dl; S.orderPrefill = null;
      } else {
        res = await api.rpc('confirm_booking_note', { ...args, p_note: note })
          .catch((e) => { if (e.code === 'SETUP_MISSING') return api.rpc('confirm_booking', args); throw e; });
      }
      const notes = store.get('rv_notes', {}) || {};
      if (note) notes[b.slug] = note; else delete notes[b.slug];
      store.set('rv_notes', notes);
      if (d.remember) store.set('rv_me', { name: d.name.trim(), phone }); else store.del('rv_me');
      store.set('rv_tokens', [{ token: res.token, slug: shop.slug, at: res.starts_at }, ...tokens()].slice(0, 50));
      custAutoAdd(res.token);
      const st = staff.find((x) => x.id === b.staff);
      const pk = picked(services);
      b.done = { at: res.starts_at, price: res.price, surge: res.surge, staff: st ? st.name : '', svc: pk.name, mins: pk.mins || 30, dl: b.dl || null }; b.dl = null;
      b.hold = null; b.slot = null; b.slots = null;
      S.disc = null;
      clearInterval(tickHold.t);
      paint(VIEWS_SYNC.book(S.route), { focus: true });
      after(S.route);
      window.scrollTo(0, 0);
      void form;
    },
    async queue(d) {
      const name = String(d.name || '').trim();
      if (name.length < 2) throw new AppError('NAME_INVALID');
      const phone = d.phone ? normPhone(d.phone) : '';
      if (d.phone && !phone) throw new AppError('PHONE_INVALID');
      const res = await api.rpc('join_queue', { p_slug: S.q.slug, p_staff: d.staff || null, p_service: d.service, p_name: name, p_phone: phone || '' });
      store.set('rv_queue', { token: res.token, slug: S.q.slug });
      store.set('rv_me', { name, phone: phone || (store.get('rv_me', {}) || {}).phone || '' });
      await render({ force: true });
      toast(res.again ? 'Zaten sıradaydın, yerini gösteriyorum.' : 'Sıraya girdin.');
    },
    async move() {
      const b = S.bk;
      if (!b.hold || !b.resched) throw new AppError('HOLD_EXPIRED');
      const { staff, services } = S.shops[b.slug];
      const res = await api.rpc('reschedule_booking', { p_token: b.resched.token, p_hold: b.hold.id });
      store.set('rv_tokens', tokens().map((t) => (t.token === b.resched.token ? { ...t, at: res.starts_at } : t)));
      const st = staff.find((x) => x.id === b.staff);
      const pk = picked(services);
      b.done = { moved: true, at: res.starts_at, old: res.old_starts_at, staff: st ? st.name : '', svc: pk.name };
      b.hold = null; b.slot = null; b.slots = null; b.resched = null;
      S.mine = null;
      clearInterval(tickHold.t);
      paint(VIEWS_SYNC.book(S.route), { focus: true });
      after(S.route);
      window.scrollTo(0, 0);
    },
    async waitlist(d) {
      const b = S.bk;
      const phone = normPhone(d.phone);
      if (String(d.name || '').trim().length < 2) throw new AppError('NAME_INVALID');
      if (!phone) throw new AppError('PHONE_INVALID');
      await api.rpc('join_waitlist', { p_shop: S.shops[b.slug].shop.id, p_staff: b.staff, p_service: b.svcs[0], p_day: bkDays()[b.day], p_name: d.name.trim(), p_phone: phone });
      store.set('rv_me', { name: d.name.trim(), phone });
      toast('Bekleme listesine eklendin. Saat boşalırsa işletme sana haber verebilir.');
    },
    async review(d) {
      await api.rpc('add_review', { p_token: d.token, p_rating: Number(d.rating), p_body: String(d.body || '').trim() });
      const x = (S.extras || {})[d.token];
      const a = (S.mine || []).find((y) => y.token === d.token);
      if (Number(d.rating) >= 4 && x && x.google_review_url) S.gAsk = { url: x.google_review_url, name: a ? a.shop_name : '' };
      Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
      await loadMine();
      redraw();
      toast('Yorumun yayınlandı. Teşekkürler!');
    },
    async login(d) {
      if (!d.email || !d.password) throw new AppError('BAD_LOGIN');
      await api.signIn(d.email.trim(), d.password);
      S.my = null;
      toast('Giriş yapıldı.');
      render({ force: true });
    },
    async signup(d, form) {
      if (wizNext(form)) return;
      const dr = draftFrom(d);
      const email = String(d.email || '').trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new AppError('BAD_LOGIN');
      if (String(d.password || '').length < 8) throw new AppError('WEAK_PASSWORD');
      saveDraft(form);
      const r = await api.signUp(email, d.password, { shop: dr });
      if (r && r.access_token) {
        S.my = null;
        await createShop(dr);
      } else {
        S.authTab = 'login'; S.swStep = 3; redraw();
        const e = $('#a-email'); if (e) e.value = email;
        toast('Hesabın açıldı. E-postana gelen bağlantıya dokun, sonra giriş yap. İşletme bilgilerin kayıtlı, tekrar yazmayacaksın.');
      }
    },
    async recover(d) {
      await api.recover(String(d.email || '').trim());
      toast('Sıfırlama bağlantısı gönderildi. Gelmezse bize yaz: ' + (CFG.contactEmail || ''));
      S.authTab = 'login';
      redraw();
    },
    async newpass(d) {
      if (String(d.password || '').length < 8) throw new AppError('WEAK_PASSWORD');
      await api.setPassword(d.password);
      toast('Şifren güncellendi.');
      go('#/berber');
    },
    async mobile(d, form) {
      const areas = Array.from(form.querySelectorAll('input[name="area"]:checked')).map((x) => x.value);
      const on = !!form.querySelector('input[name="mobile"]').checked;
      if (on && !areas.length) throw new AppError('AREA_MISSING');
      await api.patch('shops', `id=eq.${S.my.shop.id}`, { mobile: on, service_areas: areas, travel_kmh: Number(d.travel_kmh) || 30 });
      S.disc = null;
      await refreshMy();
      toast(on ? `Kaydedildi. ${areas.length} bölgeye adrese hizmet açık.` : 'Kaydedildi.');
    },
    async day(d) {
      const occ = d.occasion;
      let md = null, since = null;
      if (!FIXED_OCC.includes(occ)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) throw new AppError('DAY_DATE_MISSING');
        md = d.date.slice(5); since = Number(d.date.slice(0, 4));
        if (since === 2000 || since > Number(today().slice(0, 4))) since = null;
      }
      const person = String(d.person || '').trim() || REL[d.relation];
      const data = { person, relation: d.relation, occasion: occ, md, since_year: since, remind_days: Number(d.remind_days) || 0, mode: d.mode === 'siparis' ? 'siparis' : 'hatirlat',
        prefs: { fav: d.fav || '', color: d.color || '', budget: Number(d.budget) || 0, shop: d.shop || '', address: String(d.address || '').trim().slice(0, 200), to_phone: String(d.to_phone || '').trim().slice(0, 20), card: String(d.card || '').trim().slice(0, 200) } };
      await api.rpc('sd_save', { p_device: device(), p_id: d.id || null, p_data: data });
      S.dayEdit = null;
      await loadDays();
      custAutoAdd(device());
      track('gun_eklendi');
      paint(daysHtml(S.route)); window.scrollTo(0, 0);
      toast(d.id ? 'Güncellendi.' : 'Eklendi. Zamanı gelince hatırlatacağız.');
    },
    async onboard(d, form) { if (wizNext(form)) return; saveDraft(form); await createShop(draftFrom(d)); },
    async claim(d) {
      const code = String(d.code || '').replace(/\s/g, '');
      if (code.length < 6) throw new AppError('INVITE_INVALID');
      const res = await api.rpc('claim_staff', { p_code: code });
      S.my = null;
      await loadMyShop(true);
      go('#/berber');
      toast(`${res.shop} ekibine ${res.staff} olarak katıldın.`);
    },
    async rules(d) {
      const url = String(d.google_review_url || '').trim();
      if (url && !/^https:\/\/\S+$/.test(url)) { toast('Google linki https:// ile başlamalı.', true); return; }
      await api.patch('shops', `id=eq.${S.my.shop.id}`, {
        loyalty_target: Number(d.loyalty_target) || 0,
        loyalty_reward: String(d.loyalty_reward || '').trim().slice(0, 60),
        rebook_weeks: Number(d.rebook_weeks) || 4,
        noshow_limit: Number(d.noshow_limit) || 0,
        google_review_url: url,
      });
      S.disc = null;
      Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
      await refreshMy();
      toast('Sadakat ve kurallar kaydedildi.');
    },
    async 'pkg-add'(d) {
      const title = String(d.title || '').trim();
      const total = Math.round(Number(d.total));
      if (title.length < 2) { toast('Paket adını yaz.', true); return; }
      if (!(total >= 1 && total <= 100)) { toast('Hak sayısını 1 ile 100 arasında yaz.', true); return; }
      await api.insert('customer_packages', [{ shop_id: S.my.shop.id, ckey: d.k, customer_name: String(d.name || '').slice(0, 60) || 'Müşteri', title, total }]);
      await refreshMy('day');
      toast(`${title} paketi eklendi.`);
    },
    async contact(d) {
      const owner = String(d.owner_name || '').trim();
      if (owner.length < 2) throw new AppError('OWNER_NAME_INVALID');
      const mobile = normPhone(d.owner_phone);
      if (!mobile) throw new AppError('PHONE_INVALID');
      await api.upsert('shop_contacts', [{ shop_id: S.my.shop.id, owner_name: owner, owner_phone: mobile, updated_at: new Date().toISOString() }], 'shop_id');
      await refreshMy();
      toast('Doğrulama bilgilerin kaydedildi.');
    },
    async quick(d, form, submitter) {
      const m = S.my;
      const t = Number(d.t);
      const who = staffName(d.staff);
      const block = submitter && submitter.value === 'block';
      const sv = block ? null : svcOf(d.svc);
      if (!block && !sv) { toast('Hizmet seç.', true); return; }
      const phone = d.phone ? normPhone(d.phone) : '';
      if (!block && d.phone && !phone) throw new AppError('PHONE_INVALID');
      const name = block ? 'Kapalı' : String(d.name || '').trim() || 'Dükkan müşterisi';
      const every = Number(d.rep) || 0;
      const times = every ? Math.min(12, Number(d.cnt) || 4) : 1;
      const series = every ? newId() : null;
      const mins = block ? (m.shop.slot_minutes || 30) : sv.duration;
      const ok = [];
      const missed = [];
      for (let i = 0; i < times; i += 1) {
        const day = addDays(m.day, i * every * 7);
        const startsAt = at(day, minLabel(t));
        const row = block
          ? { shop_id: m.shop.id, staff_id: d.staff, service_name: 'Kapalı', customer_name: 'Kapalı', kind: 'block', price: 0, base_price: 0 }
          : { shop_id: m.shop.id, staff_id: d.staff, service_id: sv.id, service_name: sv.name, customer_name: name, customer_phone: phone || '', base_price: sv.price, price: sv.price };
        const wish = block ? '' : String(d.note || '').trim().slice(0, 200);
        if (wish) row.customer_note = wish;
        Object.assign(row, { starts_at: startsAt.toISOString(), ends_at: new Date(startsAt.getTime() + mins * 60000).toISOString(), status: 'confirmed', source: 'barber' });
        if (series) row.series_id = series;
        if (i > 0 && !Array.isArray((m.shop.hours || {})[String(dowOf(day))])) { missed.push(`${dLabel(day, { day: 'numeric', month: 'long' })} (kapalı)`); continue; }
        try { await api.insert('appointments', [row]); ok.push(day); } catch (e) {
          if (e.code !== 'SLOT_TAKEN') throw e;
          if (i === 0) {
            toast(block ? `${who} bu saatte dolu.` : `${who} için ${sv.duration} dakikalık süre sonraki randevuyla çakışıyor. Başka saat seç.`, true);
            return;
          }
          missed.push(`${dLabel(day, { day: 'numeric', month: 'long' })} (dolu)`);
        }
      }
      m.pick = null;
      await refreshMy('day');
      const base = block ? `${minLabel(t)} ${who} için kapatıldı. Müşteriler bu saati alamaz.` : `${minLabel(t)} ${who}: ${name} eklendi. Müşteriler bu saati alamaz.`;
      toast(every ? `${base} ${ok.length} tekrar eklendi${missed.length ? `; eklenemeyen: ${missed.join(', ')}` : ''}.` : base, missed.length > 0);
    },
    async 'admin-no'(d) {
      await api.rpc('admin_review_shop', { p_shop: d.id, p_approve: false, p_note: String(d.note || '').trim() || null });
      await loadAdmin();
      S.disc = null;
      redraw();
      toast(`${Wm().Shop} müşterilere kapatıldı.`);
    },
    async 'add-appt'(d, form) {
      const m = S.my;
      const [staffId, svcId] = String(d.svc || '').split('|');
      const name = String(d.name || '').trim();
      if (!name) throw new AppError('NAME_INVALID');
      const phone = d.phone ? normPhone(d.phone) : '';
      if (d.phone && !phone) throw new AppError('PHONE_INVALID');
      await api.insert('walkins', [{ shop_id: m.shop.id, staff_id: staffId, service_id: svcId, name, phone: phone || '' }]);
      form.reset();
      await refreshMy('day');
      toast(`${name} sıraya eklendi.`);
    },
    async note(d) {
      const bday = d.bday_d && d.bday_m ? `${d.bday_m}-${d.bday_d}` : null;
      const row = { shop_id: S.my.shop.id, ckey: d.k, note: String(d.note || '').trim(), updated_at: new Date().toISOString() };
      if ('bday_d' in d) row.birthday = bday;
      await api.upsert('customer_notes', [row], 'shop_id,ckey').catch((e) => { if (e.code === 'SETUP_MISSING') { delete row.birthday; return api.upsert('customer_notes', [row], 'shop_id,ckey'); } throw e; });
      S.my.notes[d.k] = row.note;
      if (S.my.bdays) { if (bday) S.my.bdays[d.k] = bday; else delete S.my.bdays[d.k]; }
      toast('Kaydedildi.');
    },
    async blast(d) {
      S.my.blast = { seg: d.seg, text: String(d.text || '').trim() };
      redraw();
    },
    async profile(d) {
      const name = String(d.name || '').trim();
      if (name.length < 2) throw new AppError('NAME_INVALID');
      const phone = d.phone ? normAnyPhone(d.phone) : '';
      if (d.phone && !phone) throw new AppError('SHOP_PHONE_INVALID');
      const patch = { name, district: d.district || '', address: String(d.address || '').trim(), phone: phone || '', instagram: String(d.instagram || '').trim().replace(/^@/, '') };
      if (CATS[d.category] && d.category !== Wm().key) patch.category = d.category;
      const c = PLACES[d.district];
      if (S.my.shop.lat == null && c) { patch.lat = c[0]; patch.lng = c[1]; }
      await api.patch('shops', `id=eq.${S.my.shop.id}`, patch);
      S.disc = null;
      await refreshMy();
      toast(patch.category ? `Bilgiler kaydedildi. İşletme türün artık: ${catOf(patch.category).label}. Fiyat listesindeki hazır hizmetler de değişti.` : `${Wm().Shop} bilgileri kaydedildi.`);
    },
    async 'staff-add'(d, form) {
      const name = String(d.name || '').trim();
      if (name.length < 2) throw new AppError('NAME_INVALID');
      await api.insert('staff', [{ shop_id: S.my.shop.id, name, title: String(d.title || '').trim() || Wm().title }]);
      form.reset();
      await refreshMy();
      toast(`${name} eklendi. Şimdi ${name} için hizmet ve fiyat ekle.`);
    },
    async staff(d) {
      const name = String(d.name || '').trim();
      if (name.length < 2) throw new AppError('NAME_INVALID');
      await api.patch('staff', `id=eq.${d.id}`, { name, title: String(d.title || '').trim() || Wm().title, commission: Math.max(0, Math.min(100, Number(d.commission) || 0)) });
      await refreshMy();
      toast('Personel kaydedildi.');
    },
    async breaks(d) {
      const a = String(d.break_start || '');
      const b = String(d.break_end || '');
      if ((a && !b) || (!a && b)) { toast('Öğle arası için başlangıç ve bitişi birlikte yaz ya da ikisini de boş bırak.', true); return; }
      if (a && b && b <= a) { toast('Öğle arası bitişi başlangıçtan sonra olmalı.', true); return; }
      await api.patch('shops', `id=eq.${S.my.shop.id}`, { break_start: a, break_end: b, buffer_minutes: Number(d.buffer) || 0 });
      Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
      S.disc = null;
      await refreshMy();
      toast(a ? `Öğle arası ${a}–${b} kaydedildi.` : 'Mola ve boşluk ayarı kaydedildi.');
    },
    async 'closure-add'(d) {
      if (!d.from || !d.to || d.to < d.from) { toast('Son gün ilk günden önce olamaz.', true); return; }
      await api.insert('closures', [{ shop_id: S.my.shop.id, staff_id: d.staff || null, day_from: d.from, day_to: d.to, note: String(d.note || '').trim().slice(0, 80) }]);
      S.disc = null;
      await refreshMy();
      toast(`${d.staff ? staffName(d.staff) : Wm().Shop} için izin eklendi. O günlerde online randevu alınamaz.`);
    },
    async 'deal-add'(d) {
      const days = [1, 2, 3, 4, 5, 6, 0].filter((x) => d[`g${x}`]);
      if (!days.length) { toast('En az bir gün seç.', true); return; }
      if (!d.from || !d.to || d.to <= d.from) { toast('Bitiş saati başlangıçtan sonra olmalı.', true); return; }
      const list = [...(S.my.shop.off_peak || []), { days, from: d.from, to: d.to, pct: Number(d.pct) || 10 }].slice(0, 10);
      await api.patch('shops', `id=eq.${S.my.shop.id}`, { off_peak: list });
      S.disc = null;
      Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
      await refreshMy();
      toast(`İndirimli saat eklendi: ${dealText(list[list.length - 1])}.`);
    },
    async bundle(d) {
      const m = S.my;
      const picks = Object.keys(d).filter((k) => /^b\d+$/.test(k)).map((k) => d[k]);
      if (picks.length < 2) { toast('Pakete en az iki hizmet seç.', true); return; }
      const price = Math.round(Number(d.price));
      if (!(price > 0 && price <= 100000)) { toast('Paket fiyatını yaz.', true); return; }
      const name = `${picks.join(' + ')} (paket)`.slice(0, 40);
      const rows = [];
      m.staff.filter((st) => st.active).forEach((st) => {
        const sv = picks.map((n) => m.services.find((v) => v.staff_id === st.id && v.name === n && v.active));
        if (sv.some((v) => !v)) return;
        const normal = sv.reduce((x, v) => x + v.price, 0);
        rows.push({ staff_id: st.id, name, price, compare_price: Math.max(normal, price), duration: sv.reduce((x, v) => x + v.duration, 0), active: true });
      });
      if (!rows.length) { toast(`Bu hizmetlerin hepsini yapan ${Wm().pro} yok.`, true); return; }
      await api.upsert('services', rows, 'staff_id,name');
      S.disc = null;
      Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
      await refreshMy();
      toast(`${name} oluşturuldu: ${TL(price)} (normalde ${TL(rows[0].compare_price)}). ${rows.length} ${Wm().proDat} eklendi.`);
    },
    async 'svc-info'(d) {
      const names = S.my.infoNames || [];
      const changes = names.map((n, i) => [n, String(d[`i${i}`] || '').trim().slice(0, 160)])
        .filter(([n, desc]) => (S.my.services.find((v) => v.name === n && v.active) || {}).description !== desc);
      for (const [n, desc] of changes) await api.patch('services', `shop_id=eq.${S.my.shop.id}&name=eq.${q(n)}`, { description: desc });
      Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
      await refreshMy();
      toast(changes.length ? `${changes.length} hizmetin açıklaması kaydedildi.` : 'Değişiklik yok.');
    },
    async 'price-list'(d, form) {
      const m = S.my;
      const crewAll = m.staff.filter((st) => st.active);
      const up = [];
      const off = [];
      const bad = [];
      const num = (raw) => { const x = Math.round(Number(raw)); return x >= 0 && x <= 100000 ? x : null; };
      form.querySelectorAll('.pl-row[data-i]').forEach((row) => {
        const i = row.dataset.i;
        const name = d[`n${i}`];
        const sel = row.querySelector('select');
        const durChanged = sel && sel.value !== sel.dataset.orig;
        const dur = Number(d[`d${i}`]) || 30;
        const det = row.querySelector('details');
        const perStaff = det && det.open;
        crewAll.forEach((st) => {
          const raw = String((perStaff ? d[`s${i}:${st.id}`] : d[`p${i}`]) ?? '').trim();
          const ex = m.services.find((v) => v.staff_id === st.id && v.name === name);
          if (!raw) { if (ex && ex.active) off.push(ex.id); return; }
          const price = num(raw);
          if (price == null) { bad.push(name); return; }
          up.push({ staff_id: st.id, name, price, duration: ex && !durChanged ? ex.duration : dur, active: true, price_from: !!d[`f${i}`] });
        });
      });
      const nx = String(d.nx || '').trim();
      if (nx && String(d.px || '').trim()) {
        const price = num(d.px);
        if (nx.length < 2 || price == null) bad.push(nx || 'Başka hizmet');
        else crewAll.forEach((st) => up.push({ staff_id: st.id, name: nx.slice(0, 40), price, duration: Number(d.dx) || 30, active: true, price_from: false }));
      }
      if (bad.length) { toast(`Fiyatı 0 ile 100.000 ₺ arasında yaz: ${[...new Set(bad)].join(', ')}`, true); return; }
      if (up.length) await api.upsert('services', up, 'staff_id,name');
      if (off.length) await api.patch('services', `id=in.(${off.join(',')})`, { active: false });
      S.disc = null;
      Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
      await refreshMy();
      const shown = new Set(up.map((r) => r.name)).size;
      toast(shown ? `Fiyat listesi kaydedildi. ${shown} hizmet ${Wm().shopPossLoc} görünüyor.` : `Fiyat listesi kaydedildi. Hiç fiyat yazılmadığı için ${Wm().shopPossLoc} hizmet görünmüyor.`, !shown);
    },
    async svc(d, form) {
      const price = Math.round(Number(d.price));
      const duration = Math.round(Number(d.duration));
      if (!(price >= 0 && price <= 100000)) { toast('Fiyatı 0 ile 100.000 ₺ arasında yaz.', true); return; }
      if (!(duration >= 5 && duration <= 480)) { toast('Süreyi 5 ile 480 dakika arasında yaz.', true); return; }
      let done;
      if (d.id) {
        await api.patch('services', `id=eq.${d.id}`, { price, duration, active: !!d.active });
        done = 'Hizmet kaydedildi.';
      } else {
        const name = String(d.name || '').trim();
        if (name.length < 2) { toast('Hizmet adını yaz.', true); return; }
        try { await api.insert('services', [{ staff_id: d.staff, name, price, duration }]); } catch (e) {
          if (e.code === 'DUPLICATE') { toast('Bu personelde bu isimde bir hizmet zaten var.', true); return; }
          throw e;
        }
        done = `${name} eklendi.`;
        form.reset();
      }
      S.disc = null;
      await refreshMy();
      toast(done);
    },
    async hours(d) {
      onbMark('hours');
      const hours = {};
      for (const [k, n] of DAYS) {
        if (d[`o${k}`]) {
          if (!d[`a${k}`] || !d[`c${k}`] || d[`a${k}`] >= d[`c${k}`]) { toast(`${n}: açılış saati kapanıştan önce olmalı.`, true); return; }
          hours[k] = [d[`a${k}`], d[`c${k}`]];
        } else hours[k] = null;
      }
      await api.patch('shops', `id=eq.${S.my.shop.id}`, { hours, slot_minutes: Number(d.slot) });
      S.disc = null;
      await refreshMy();
      toast('Çalışma saatleri kaydedildi.');
    },
    async pricing(d) {
      await api.patch('shops', `id=eq.${S.my.shop.id}`, {
        auto_pricing: !!d.auto,
        surge_threshold: Math.max(1, Math.min(200, Number(d.threshold) || 15)),
        surge_percent: Math.max(0, Math.min(50, Number(d.percent) || 0)),
      });
      await refreshMy();
      toast('Fiyat ayarı kaydedildi.');
    },
    async 'report-review'(d) {
      if (!d.reason) throw new AppError('REASON_INVALID');
      const note = String(d.note || '').trim().slice(0, 300) || null;
      try {
        await api.rpc('report_review', { p_review: d.id, p_reason: d.reason, p_note: note });
      } catch (e) {
        if (e.code !== 'SETUP_MISSING' || !(CFG.contactEmail && /@/.test(CFG.contactEmail))) throw e;
        location.href = `mailto:${CFG.contactEmail}?subject=${q('Yorum bildirimi')}&body=${q(`Uygunsuz bulduğum yorum: ${d.id}\nNedeni: ${d.reason}${note ? `\n${note}` : ''}`)}`;
      }
      store.set('rv_reported', [d.id, ...store.get('rv_reported', [])].slice(0, 200));
      redraw();
      toast('Bildirimin alındı, teşekkürler. Yorumu inceleyip gerekirse kaldıracağız.');
    },
    async reply(d) {
      const reply = String(d.reply || '').trim();
      await api.patch('reviews', `id=eq.${d.id}`, { reply: reply || null, replied_at: reply ? new Date().toISOString() : null });
      await refreshMy('none');
      toast('Yanıt kaydedildi.');
    },
    async 'delete-account'(d) {
      if (String(d.c || '').trim().toLocaleUpperCase('tr') !== 'SİL') { toast('Onaylamak için kutuya SİL yaz.', true); return; }
      if (S.my && S.my.shop) await api.removeFiles(S.my.shop.photos || []).catch(() => {});
      await api.rpc('delete_my_account');
      api.setSession(null);
      S.my = null; S.disc = null;
      toast('Hesabın ve tüm verilerin silindi.');
      go('#/');
    },
  };

  // Olay yakalama
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || !main.contains(el)) return;
    const fn = ACTS[el.dataset.act];
    if (!fn) return;
    if (el.tagName === 'BUTTON') ev.preventDefault();
    fn(el, ev);
  });
  document.addEventListener('submit', (ev) => {
    const form = ev.target;
    const fn = FORMS[form.dataset.form];
    if (!fn) return;
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const btn = ev.submitter || form.querySelector('button:not([type="button"])');
    const name = form.dataset.form;
    busy(btn || form, async () => { await fn(d, form, ev.submitter); track(FORM_EVENTS[name] || `form_${name}`); });
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.act === 'day-occ') { ACTS['day-occ'](t); return; }
    if (t.id === 'price-f') { S.filt = { ...(S.filt || {}), price: t.value }; store.set('rv_filt', S.filt); redraw(); after(S.route); return; }
    if (t.id === 'loc') { S.loc = { name: t.value, c: PLACES[t.value] || (S.loc && S.loc.c) }; store.set('rv_loc', S.loc); redraw(); }
    else if (t.id === 'vphoto' && t.files && t.files[0]) {
      busy(t, async () => {
        const blob = await resize(t.files[0]);
        S.vphoto = blob;
        const pv = $('#vphoto-pv');
        const small = await resize(t.files[0], 720);
        const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(small); });
        store.set('rv_vphoto', url);
        if (pv) { pv.src = url; pv.hidden = false; }
      });
    }
    else if (t.id === 'vphoto-late' && t.files && t.files[0]) {
      busy(t, async () => {
        toast('Fotoğraf yükleniyor…');
        await uploadVerifyPhoto(S.my.shop.id, await resize(t.files[0]), !(S.my.shop.photos || []).length);
        await loadMyShop(true); redraw();
        toast('Fotoğraf eklendi. Teşekkürler, onayın hızlanacak.');
      });
    }
    else if (t.classList.contains('svc-photo') && t.files && t.files[0]) {
      const n = S.my.infoNames[Number(t.dataset.i)];
      busy(t, async () => {
        toast('Fotoğraf yükleniyor…');
        const blob = await resize(t.files[0]);
        const path = `${S.my.shop.id}/svc-${Date.now()}-${rand4()}.jpg`;
        await api.upload(path, blob);
        const old = (S.my.services.find((v) => v.name === n && v.photo) || {}).photo;
        await api.patch('services', `shop_id=eq.${S.my.shop.id}&name=eq.${q(n)}`, { photo: path });
        if (old) api.removeFiles([old]).catch(() => {});
        Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
        await refreshMy();
        toast(`${n} fotoğrafı eklendi.`);
      });
    }
    else if (t.classList.contains('staff-photo') && t.files && t.files[0]) {
      const st = S.my.staff.find((x) => x.id === t.dataset.staff);
      busy(t, async () => {
        toast('Fotoğraf yükleniyor…');
        const blob = await resize(t.files[0]);
        const path = `${S.my.shop.id}/staff-${st.id}-${Date.now()}.jpg`;
        await api.upload(path, blob);
        await api.patch('staff', `id=eq.${st.id}`, { photo: path });
        if (st.photo) api.removeFiles([st.photo]).catch(() => {});
        Object.keys(S.shops).forEach((k) => { S.shops[k].at = 0; });
        await refreshMy();
        toast(`${st.name} fotoğrafı eklendi.`);
      });
    }
    else if (t.id === 'work-in' && t.files && t.files.length) {
      const files = Array.from(t.files).slice(0, Math.max(0, 24 - (S.my.shop.work_photos || []).length));
      busy(t, async () => {
        toast('Fotoğraflar yükleniyor…');
        const added = [];
        for (const f of files) {
          const path = `${S.my.shop.id}/is-${Date.now()}-${rand4()}.jpg`;
          await api.upload(path, await resize(f));
          added.push(path);
        }
        await api.patch('shops', `id=eq.${S.my.shop.id}`, { work_photos: [...(S.my.shop.work_photos || []), ...added] });
        S.disc = null;
        await refreshMy();
        toast(`${added.length} fotoğraf eklendi.`);
      });
    }
    else if (t.id === 'mob-dist') { ACTS['mob-dist'](t); return; }
    else if (t.id === 'photo-in' && t.files && t.files.length) {
      const files = Array.from(t.files).slice(0, Math.max(0, 8 - (S.my.shop.photos || []).length));
      busy(t, async () => {
        toast('Fotoğraflar yükleniyor…');
        const added = [];
        for (const f of files) {
          const blob = await resize(f);
          const path = `${S.my.shop.id}/${Date.now()}-${rand4()}.jpg`;
          await api.upload(path, blob);
          added.push(path);
        }
        await api.patch('shops', `id=eq.${S.my.shop.id}`, { photos: [...(S.my.shop.photos || []), ...added] });
        S.disc = null;
        await refreshMy();
        toast(`${added.length} fotoğraf eklendi.`);
      });
    }
  });
  document.addEventListener('toggle', (ev) => {
    const t = ev.target;
    if (t.id === 'add-box' && S.my) S.my.addOpen = t.open;
    // "Ustaya göre farklı fiyat" açılınca ortak fiyat ustalara kopyalanır, sadece farklı olanı değiştirirsin
    if (t.classList && t.classList.contains('pl-staff') && t.open) {
      const common = t.closest('.pl-row').querySelector('input[name^="p"]');
      if (common && common.value) t.querySelectorAll('input').forEach((i) => { if (!i.value) i.value = common.value; });
    }
  }, true);
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'search') { S.search = t.value; clearTimeout(document.searchT); document.searchT = setTimeout(() => patchList('shop-list'), 120); }
    if (t.id === 'cust-q') { S.custSearch = t.value; clearTimeout(document.custT); document.custT = setTimeout(() => patchList('cust-list'), 120); }
  });

  // Eşitleme: açık ekran arka planda tazelenir (berberin eklediği, müşterinin aldığı randevu herkeste görünsün).
  // Kullanıcı bir şey yazarken, onay beklerken ya da randevu adımındayken ekran bozulmasın diye beklenir.
  function canSync() {
    const r = S.route;
    if (document.hidden || !r || !api.ready() || seq === 0) return false;
    if (r.name === 'book') return false;
    if (r.name === 'barber' && (!api.session || !S.my || (!S.my.shop && r.tab !== 'yonetim') || r.tab === 'ayarlar' || S.my.pick)) return false;
    const ae = document.activeElement;
    if (ae && main.contains(ae) && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return false;
    if ($$('input, textarea', main).some((i) => i.type !== 'hidden' && i.type !== 'checkbox' && i.type !== 'radio' && i.id !== 'search' && i.id !== 'cust-q' && i.value && i.value !== i.defaultValue)) return false;
    if ($('[data-armed="1"]')) return false;
    return true;
  }
  let lastSync = 0;
  function sync() {
    if (!canSync()) return;
    lastSync = Date.now();
    render({ force: true, quiet: true });
  }
  // Yeni sürüm yayınlandıysa açık uygulamayı da yenile (Play'deki uygulama günlerce arka planda açık kalabiliyor)
  let lastVer = 0;
  async function checkVersion() {
    if (Date.now() - lastVer < 60000 || location.protocol !== 'https:') return;
    lastVer = Date.now();
    try {
      const html = await fetch('./index.html', { cache: 'no-store' }).then((res) => (res.ok ? res.text() : ''));
      const live = (html.match(/app\.js\?v=(\d+)/) || [])[1];
      const mine = ((($('script[src*="app.js"]') || {}).src || '').match(/v=(\d+)/) || [])[1];
      if (live && mine && live !== mine && canSync()) location.reload();
    } catch { /* çevrimdışı */ }
  }
  setInterval(sync, 30000);
  setInterval(checkVersion, 5 * 60000);
  const wake = () => { if (document.hidden) return; checkVersion(); if (Date.now() - lastSync > 5000) sync(); };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('focus', wake);
  window.addEventListener('online', wake);
  window.addEventListener('pageshow', (ev) => { if (ev.persisted) wake(); });

  // ===================================================================
  // Başlangıç
  // ===================================================================
  async function authFromHash() {
    const h = location.hash.slice(1).replace(/^\//, '');
    if (!/access_token=|error_description=/.test(h)) return;
    const p = new URLSearchParams(h);
    if (p.get('error_description')) {
      history.replaceState(null, '', `${siteUrl()}#/berber`);
      setTimeout(() => toast(`Bağlantı geçersiz ya da süresi dolmuş. Tekrar dene. (${p.get('error_description')})`, true), 300);
      return;
    }
    api.setSession({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_at: Number(p.get('expires_at')) || undefined, expires_in: Number(p.get('expires_in')) || 3600 });
    try { const u = await api.raw('/auth/v1/user'); api.session.user = u; api.setSession(api.session); } catch { /* sonra denenir */ }
    history.replaceState(null, '', `${siteUrl()}${p.get('type') === 'recovery' ? '#/berber/sifre' : '#/berber'}`);
  }

  async function boot() {
    document.title = APP;
    const brand = $('#brand');
    if (brand) brand.textContent = APP;
    const sp = new URLSearchParams(location.search).get('s');
    if (sp && !location.hash) history.replaceState(null, '', `${siteUrl()}#/b/${encodeURIComponent(sp)}`);
    try { await authFromHash(); } catch { /* bağlantı yoksa aşağıdaki görünüm hatayı gösterir */ }
    // Müşteri uygulamasında berber bölümü yok: eski linkler ve e-posta onayları işletme uygulamasına gider
    const toBiz = () => { if (!BIZ && /^#\/?berber/.test(location.hash)) { location.replace(bizUrl() + location.hash); return true; } return false; };
    if (toBiz()) return;
    window.addEventListener('hashchange', () => { if (!toBiz()) render(); });
    try { await render(); } finally { loader.booted(); }
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(`${ROOT}sw.js`, { scope: ROOT || './' }).catch(() => {});
  }
  boot();
}());
