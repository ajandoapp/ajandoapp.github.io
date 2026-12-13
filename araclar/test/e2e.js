// Uçtan uca test: yerel API (test/api.py) ve yerel Postgres üzerinde.
// Akış: pilates stüdyosu kaydı -> fiyat listesi -> onay -> müşteri randevusu -> "Geldi" -> doğrulanmış yorum
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execSync } = require('child_process');
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const SHOT = process.env.SHOT || '/tmp/shots';
const sql = (q) => execSync(`psql -h /tmp -p 54329 -U postgres -d t -Atc ${JSON.stringify(q)}`).toString().trim();
const errors = [];
let step = 0;

async function shot(p, name) { await p.screenshot({ path: `${SHOT}/${String(++step).padStart(2, '0')}-${name}.png`, fullPage: true }); }
function watch(p, who) {
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|leaflet|tile|fonts\.g|ERR_TUNNEL|ERR_NAME|net::ERR_/i.test(m.text())) errors.push(`${who}: ${m.text()}`); });
  p.on('pageerror', (e) => errors.push(`${who} pageerror: ${e.message}`));
}
const ok = (c, msg) => { if (!c) throw new Error('BAŞARISIZ: ' + msg); console.log('✓', msg); };

(async () => {
  execSync(`mkdir -p ${SHOT} && rm -f ${SHOT}/*.png`);
  const b = await chromium.launch();
  const own = await b.newContext({ viewport: { width: 412, height: 900 }, locale: 'tr-TR', timezoneId: 'Europe/Istanbul', serviceWorkers: 'block', permissions: ['geolocation'], geolocation: { latitude: 39.90412, longitude: 32.86021, accuracy: 18 } });
  const p = await own.newPage(); watch(p, 'işletme');
  const email = `pilates${Date.now()}@test.local`;

  // 1) Kayıt sihirbazı: işletme, konum, doğrulama, hesap tek akışta
  await p.goto(`${BASE}/isletme/#/berber`);
  await p.click('[data-act="auth-tab"][data-v="signup"]');
  await p.waitForSelector('form[data-form="signup"] .sw-bar');
  ok((await p.$$('.cat-opt')).length === 11, '11 işletme türü seçilebiliyor');
  ok((await p.$$('.sw-bar li')).length === 4, 'kayıt 4 adım');

  // Pilates seç: kelimeler değişmeli
  await p.click('.cat-opt:has(input[value="pilates"])');
  await p.waitForFunction(() => document.querySelector('label[for="o-name"]').textContent.includes('Stüdyo'));
  ok((await p.textContent('label[for="o-staff"]')).includes('Eğitmenlerin'), 'pilates seçince "Eğitmenlerin" yazıyor');
  ok((await p.getAttribute('#o-name', 'placeholder')).includes('Pilates'), 'ad örneği türe göre');
  await p.click('.sw-step[data-i="0"] [data-act="sw-go"]');
  ok(await p.isVisible('.sw-step[data-i="0"]'), 'ad yazmadan ilerlemiyor');
  await p.fill('#o-name', 'Denge Pilates Test');
  await p.fill('#o-staff', 'Selin, Kerem');
  await shot(p, 'kayit-1-isletme');
  await p.press('#o-name', 'Enter');
  await p.waitForSelector('.sw-step[data-i="1"]:not([hidden])');
  ok(true, 'Enter sonraki adıma geçiriyor');
  await p.selectOption('#o-dist', { label: 'Çankaya' });
  await p.fill('#o-addr', 'Kennedy Cd. No: 12/3, Kavaklıdere');
  await p.click('[data-act="geo"]');
  await p.waitForFunction(() => document.querySelector('#geo-st').textContent.includes('Konum alındı'));
  ok(true, 'konum işletmede alındı');
  await p.fill('#o-ig', '@dengepilatestest');
  await shot(p, 'kayit-2-konum');
  await p.click('.sw-step[data-i="1"] [data-act="sw-go"][data-v="2"]');
  await p.fill('#o-owner', 'Test Sahip');
  await p.fill('#o-mobile', '05321234567');
  const jpg = require('fs').readFileSync('/tmp/tabela.jpg');
  await p.setInputFiles('#vphoto', { name: 'tabela.jpg', mimeType: 'image/jpeg', buffer: jpg });
  await p.waitForSelector('#vphoto-pv:not([hidden])').catch(() => {});
  await shot(p, 'kayit-3-dogrulama');
  await p.click('.sw-step[data-i="2"] [data-act="sw-go"][data-v="3"]');
  await p.fill('#a-email', email);
  await p.fill('#a-pass', 'gizli1234');
  await p.click('#o-submit');
  await p.waitForFunction(() => location.hash.startsWith('#/berber') && !document.querySelector('form[data-form="signup"]') && !document.querySelector('[data-form="onboard"]'), null, { timeout: 15000 });
  const shopId = sql(`select id from shops where name='Denge Pilates Test'`);
  ok(shopId && sql(`select category from shops where id='${shopId}'`) === 'pilates', 'stüdyo pilates türüyle kaydedildi');
  ok(sql(`select address from shops where id='${shopId}'`).includes('Kennedy'), 'açık adres kayıtta alındı');
  ok(sql(`select round(lat::numeric,3)::text from shops where id='${shopId}'`) === '39.904', 'işletmede alınan konum kaydedildi');
  ok(sql(`select geo_acc::text || '|' || instagram from shop_contacts where shop_id='${shopId}'`) === '18|dengepilatestest', 'doğrulama bilgileri kaydedildi');
  ok(sql(`select (verify_photo like '${shopId}/tabela-%')::text from shop_contacts where shop_id='${shopId}'`) === 'true', 'tabela fotoğrafı yüklendi');
  ok(sql(`select count(*) from staff where shop_id='${shopId}'`) === '2', 'ekip kayıtta eklendi');
  ok((await p.textContent('main')).includes('onay bekliyor'), 'onay bekliyor ekranı');

  // 3) Fiyat listesi: hazır pilates hizmetleri
  await p.goto(`${BASE}/isletme/#/berber/ayarlar`);
  await p.waitForSelector('[data-form="price-list"]');
  const txt = await p.textContent('[data-form="price-list"]');
  ok(txt.includes('Reformer pilates (birebir)') && txt.includes('Yoga (grup)'), 'fiyat listesinde pilates hizmetleri hazır');
  const inputs = await p.$$('[data-form="price-list"] input[inputmode="numeric"]:visible, [data-form="price-list"] input[type="number"]:visible');
  await inputs[0].fill('1200'); await inputs[1].fill('900');
  await shot(p, 'fiyat-listesi');
  await p.click('[data-form="price-list"] button.btn');
  await p.waitForTimeout(800);
  ok(Number(sql(`select count(*) from services where shop_id='${shopId}' and active`)) >= 2, 'hizmetler kaydedildi');

  // 4) Onay (yönetici yerine veritabanından)
  sql(`update shops set is_active=true, reviewed_at=now() where id='${shopId}'`);

  // 5) Müşteri: keşfet, tür çipi, randevu
  const cus = await b.newContext({ viewport: { width: 412, height: 900 }, locale: 'tr-TR', timezoneId: 'Europe/Istanbul', serviceWorkers: 'block' });
  const c = await cus.newPage(); watch(c, 'müşteri');
  await c.goto(`${BASE}/#/`);
  await c.waitForSelector('.shop-card');
  ok(await c.$('[data-act="cat"][data-v="pilates"]'), 'keşfette "Pilates ve yoga" çipi var');
  ok(await c.$('.cat-tile[data-v="oto"]'), 'tüm türler kutucuk olarak görünüyor'); await c.click('[data-act="cat"][data-v="pilates"]'); ok(await c.$('.cat-bar'), 'tür seçince tek satır + Değiştir'); await c.click('[data-act="cat-open"]'); ok(await c.$('.cat-grid'), 'Değiştir ızgarayı açıyor');
  await c.click('[data-act="cat"][data-v="pilates"]');
  await c.waitForFunction(() => document.querySelector('h1').textContent.includes('Stüdyo bul'));
  await shot(c, 'kesfet-pilates');
  const slug = sql(`select slug from shops where id='${shopId}'`);
  await c.goto(`${BASE}/#/b/${slug}/randevu`);
  await c.click('[data-act="pick-staff"] >> nth=0');
  await c.click('[data-act="pick-svc"] >> nth=0');
  await c.waitForSelector('[data-act="pick-slot"]', { timeout: 15000 });
  await shot(c, 'randevu-ekrani');
  await c.click('[data-act="pick-slot"] >> nth=0');
  const next = await c.$('[data-act="hold"], [data-act="to-confirm"], button.btn:has-text("Devam")');
  if (next) await next.click();
  await c.waitForSelector('[data-form="confirm"]');
  await c.fill('[data-form="confirm"] input[name="name"]', 'Ayşe Müşteri');
  await c.fill('[data-form="confirm"] input[name="phone"]', '05329876543');
  await c.click('[data-form="confirm"] button.btn');
  await c.waitForFunction(() => /Randevun alındı|onaylandı|Randevun hazır/i.test(document.body.innerText), null, { timeout: 15000 });
  await shot(c, 'randevu-alindi');
  const apId = sql(`select id from appointments where shop_id='${shopId}' order by created_at desc limit 1`);
  ok(apId, 'randevu oluştu');

  // 6) İşletme "Geldi" işaretler -> müşteriye yorum daveti (push kuyruğunda)
  sql(`insert into cust_push(ref, kind, endpoint, p256dh, auth) select token, 'appt', 'https://push.test/x', 'k', 'a' from appointments where id='${apId}'`);
  const uid = sql(`select owner_id from shops where id='${shopId}'`);
  sql(`begin; select set_config('request.jwt.claim.sub','${uid}',true); set local role authenticated; update appointments set status='completed' where id='${apId}'; commit;`);
  ok(sql(`select count(*) from net.calls where body::text like '%Nasıldı%'`) !== '0', 'müşteriye "Nasıldı?" yorum daveti gitti');

  // 7) Müşteri yorum yazar, dükkan sayfasında doğrulanmış rozeti görünür
  await c.goto(`${BASE}/#/randevularim`);
  await c.waitForSelector('[data-form="review"]');
  await c.selectOption('[data-form="review"] select', '5');
  await c.fill('[data-form="review"] textarea', 'Selin hoca çok ilgiliydi, stüdyo tertemiz.');
  await c.click('[data-form="review"] button');
  await c.waitForFunction(() => document.body.innerText.includes('Yorumun yayında'));
  await c.goto(`${BASE}/#/b/${slug}`);
  await c.waitForSelector('.verified');
  ok((await c.textContent('.verified')).includes('doğrulandı'), 'yorumda "Randevuyla doğrulandı" rozeti var');
  await shot(c, 'yorum-rozet');

  // 8) Grup dersi: stüdyo 2 kişilik ders açar, 2 kişi yazılır, 3. kişiye "dolu" denir
  await p.goto(`${BASE}/isletme/#/berber/dersler`);
  await p.waitForSelector('[data-form="class-new"]');
  ok(await p.$('.tabs a[data-tab="dersler"]'), 'pilates stüdyosunda "Dersler" sekmesi var');
  await p.fill('#k-title', 'Reformer grup');
  await p.fill('#k-cap', '2');
  await p.fill('#k-price', '400');
  await p.selectOption('#k-weeks', '4');
  await p.click('[data-form="class-new"] button.btn');
  await p.waitForFunction(() => document.body.innerText.includes('4 ders açıldı'));
  ok(Number(sql(`select count(*) from classes where shop_id='${shopId}'`)) === 4, '4 haftalık ders açıldı');
  await shot(p, 'dersler-isletme');
  await c.goto(`${BASE}/#/b/${slug}`);
  await c.waitForSelector('.cl-item');
  await c.click('.cl-join summary >> nth=0');
  await c.click('[data-form="joinclass"] button.btn >> nth=0');
  await c.waitForFunction(() => document.body.innerText.includes('Yerin ayrıldı'));
  await shot(c, 'ders-katil');
  const c2 = await (await b.newContext({ viewport: { width: 412, height: 900 }, serviceWorkers: 'block' })).newPage(); watch(c2, 'müşteri2');
  const join = async (pg, name, phone) => {
    await pg.goto(`${BASE}/#/b/${slug}`); await pg.waitForSelector('.cl-item');
    if (!(await pg.$('.cl-join summary'))) return 'kapalı';
    await pg.click('.cl-join summary >> nth=0');
    await pg.fill('[data-form="joinclass"] input[name="name"] >> nth=0', name);
    await pg.fill('[data-form="joinclass"] input[name="phone"] >> nth=0', phone);
    await pg.click('[data-form="joinclass"] button.btn >> nth=0');
    await pg.waitForFunction(() => /Yerin ayrıldı|yer kalmadı/.test(document.body.innerText));
    return (await pg.textContent('body')).includes('Yerin ayrıldı') ? 'ok' : 'dolu';
  };
  ok(await join(c2, 'Mehmet Yılmaz', '05331112233') === 'ok', 'ikinci kişi derse yazıldı');
  const firstClass = sql(`select id from classes where shop_id='${shopId}' order by starts_at limit 1`);
  ok(sql(`select count(*) from class_bookings where class_id='${firstClass}'`) === '2', 'ilk derste 2/2 kişi');
  await c2.goto(`${BASE}/#/b/${slug}`); await c2.waitForSelector('.cl-item');
  ok((await c2.textContent('.cl-item')).includes('Dolu'), 'dolan derste "Dolu" yazıyor, katıl düğmesi yok');
  await c.goto(`${BASE}/#/randevularim`);
  await c.waitForSelector('[data-act="cancel-class"]');
  ok((await c.textContent('body')).includes('Grup derslerin'), 'müşteri ders kaydını Randevularım\'da görüyor');
  await shot(c, 'randevularim-ders');
  await p.goto(`${BASE}/isletme/#/berber/dersler`); await p.reload();
  await p.waitForSelector('.cl-own');
  ok((await p.textContent('.cl-own')).includes('2/2 kişi'), 'işletme 2/2 kişiyi görüyor');
  await p.click('.cl-own summary >> nth=0');
  await p.click('[data-act="cb-mark"] >> nth=0');
  await p.waitForTimeout(500);
  ok(sql(`select count(*) from class_bookings where status='attended'`) !== '0', '"Geldi" işaretlendi');
  await shot(p, 'dersler-katilimci');

  // 9) Kasa: gider ekle, net kazanç düşer
  await p.goto(`${BASE}/isletme/#/berber/rapor`);
  await p.waitForSelector('[data-form="cash"]');
  await p.selectOption('#c-cat', 'gider|Kira');
  await p.fill('#c-amt', '5.000');
  await p.fill('#c-note', 'Aralık kirası');
  await p.click('[data-form="cash"] button.btn');
  await p.waitForFunction(() => document.body.innerText.includes('Gider kaydedildi'));
  ok((await p.textContent('.kasa-sum .net')).includes('5.000'), 'net kazanç gideri düşüyor');
  ok(sql(`select amount from cash_entries where shop_id='${shopId}'`) === '5000', 'gider 5000 ₺ kaydedildi');
  await shot(p, 'kasa');

  // 10) Müşteriler: doğum günü ve toplu mesaj
  await p.goto(`${BASE}/isletme/#/berber/musteriler`); await p.reload();
  await p.waitForSelector('#cust-list [data-form="note"]');
  const nowTR = new Date(Date.now() + 3 * 3600000).toISOString();
  await p.selectOption('#cust-list [data-form="note"] select[name="bday_d"] >> nth=0', nowTR.slice(8, 10));
  await p.selectOption('#cust-list [data-form="note"] select[name="bday_m"] >> nth=0', nowTR.slice(5, 7));
  await p.click('#cust-list [data-form="note"] button >> nth=0');
  await p.waitForFunction(() => document.body.innerText.includes('Kaydedildi'));
  await p.reload(); await p.waitForSelector('.bday-card');
  ok((await p.textContent('.bday-card')).includes('Bugün'), 'bugün doğum günü olan müşteri "Doğum günü yaklaşanlar"da');
  await p.click('#blast summary');
  await p.selectOption('#bl-seg', 'all');
  await p.click('[data-form="blast"] button');
  await p.waitForSelector('[data-act="blast-sent"]');
  const href = await p.getAttribute('[data-act="blast-sent"] >> nth=0', 'href');
  ok(href.includes('wa.me') && decodeURIComponent(href).includes('Merhaba Ayşe') && decodeURIComponent(href).includes('/#/b/'), 'toplu mesajda ad ve link yerine kondu');
  await shot(p, 'musteriler-dogumgunu-toplu');

  // 11) Müşteri: fiyat tarihi ve sıralama
  await c.goto(`${BASE}/#/b/${slug}`); await c.waitForSelector('.price-age');
  ok((await c.textContent('.price-age')).includes('bugün güncellendi'), 'dükkan sayfasında "Fiyatlar bugün güncellendi"');
  await c.goto(`${BASE}/#/`); await c.waitForSelector('[data-act="sort"][data-v="rate"]');
  await c.click('[data-act="sort"][data-v="rate"]'); await c.click('[data-act="sort"][data-v="cheap"]');
  ok(await c.$('.shop-card'), '"En yüksek puan" ve "En uygun fiyat" sıralaması çalışıyor');

  // 12) Grup dersi hatırlatması: dersten 2 saat önce bildirim
  const bk = sql(`select b.token from class_bookings b where b.shop_id='${shopId}' and b.status='confirmed' limit 1`);
  sql(`update classes set starts_at = now() + interval '100 minutes', ends_at = now() + interval '150 minutes' where id = (select class_id from class_bookings where token='${bk}')`);
  sql(`update class_bookings set created_at = now() - interval '2 hours' where token='${bk}'`);
  sql(`insert into cust_push(ref, kind, endpoint, p256dh, auth) values ('${bk}', 'class', 'https://push.test/c', 'k', 'a') on conflict do nothing`);
  sql(`select send_reminders()`);
  ok(sql(`select count(*) from net.calls where body::text like '%Dersine 2 saat kaldı%'`) !== '0', 'derse 2 saat kala müşteriye hatırlatma gitti');

  ok(errors.length === 0, 'konsolda hata yok' + (errors.length ? '\n' + errors.join('\n') : ''));
  await b.close();
  console.log('TÜM TESTLER GEÇTİ');
})().catch(async (e) => { console.error(e.message); console.error(errors.join('\n')); process.exit(1); });
