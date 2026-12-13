// Google'da çıkan sayfaları üretir: her işletmeye bir sayfa (/i/<adres>/),
// tür ve semt listeleri (/bul/<tür>/<semt>/), sitemap.xml ve robots.txt.
// GitHub Actions'ta birkaç saatte bir çalışır. Ek paket gerekmez (Node 20+).
// Yerelde: API=http://127.0.0.1:8787 SITE=https://ajandoapp.github.io node araclar/sayfa-uret.mjs
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = readFileSync(join(ROOT, 'config.js'), 'utf8');
const API = process.env.API || cfg.match(/supabaseUrl:\s*'([^']+)'/)[1];
const KEY = process.env.KEY || cfg.match(/supabaseKey:\s*'([^']+)'/)[1];
const APP = cfg.match(/appName:\s*'([^']+)'/)[1];
const SITE = (process.env.SITE || `https://${process.env.GITHUB_REPOSITORY_OWNER || 'ajandoapp'}.github.io`).replace(/\/$/, '');
const OUT = process.env.OUT || ROOT;

// Türler: ad, çoğul, işletme kelimesi, schema.org tipi
const CATS = {
  berber: ['Berber', 'Berberler', 'berber', 'HairSalon'],
  kuafor: ['Kadın kuaförü', 'Kadın kuaförleri', 'kuaför', 'HairSalon'],
  guzellik: ['Güzellik salonu', 'Güzellik salonları', 'güzellik salonu', 'BeautySalon'],
  spa: ['Masaj ve spa', 'Masaj ve spa salonları', 'masaj salonu', 'DaySpa'],
  pilates: ['Pilates ve yoga', 'Pilates ve yoga stüdyoları', 'pilates stüdyosu', 'SportsActivityLocation'],
  saglik: ['Sağlık ve danışmanlık', 'Diyetisyen, psikolog ve klinikler', 'klinik', 'MedicalBusiness'],
  dovme: ['Dövme ve piercing', 'Dövme ve piercing stüdyoları', 'dövme stüdyosu', 'TattooParlor'],
  pet: ['Veteriner ve pet kuaför', 'Veterinerler ve pet kuaförler', 'veteriner', 'VeterinaryCare'],
  oto: ['Oto yıkama ve bakım', 'Oto yıkama ve bakım', 'oto yıkama', 'AutoWash'],
  ders: ['Özel ders ve kurs', 'Özel ders ve kurslar', 'kurs', 'EducationalOrganization'],
  cicek: ['Çiçekçi', 'Çiçekçiler', 'çiçekçi', 'Florist'],
};
const catOf = (c) => CATS[c] || CATS.berber;
const DAYS = [['1', 'Pazartesi', 'Monday'], ['2', 'Salı', 'Tuesday'], ['3', 'Çarşamba', 'Wednesday'], ['4', 'Perşembe', 'Thursday'],
  ['5', 'Cuma', 'Friday'], ['6', 'Cumartesi', 'Saturday'], ['0', 'Pazar', 'Sunday']];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = (s) => String(s || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
  .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const TL = (n) => `${Number(n || 0).toLocaleString('tr-TR')} ₺`;
const price = (v) => (v.price_from ? `${TL(v.price)}'den` : TL(v.price));
const photoUrl = (p) => (/^https:\/\//.test(p) ? p : p.startsWith('/') ? `${SITE}${p}` : `${API}/storage/v1/object/public/shop-photos/${p.split('/').map(encodeURIComponent).join('/')}`);
const trDate = (iso) => new Date(iso).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric' });
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const CSS = `:root{--bg:#F6F3EE;--card:#FFFFFF;--ink:#0F1A2B;--mut:#4A5668;--line:#E3DDD3;--acc:#C93A2E;--on:#FFFFFF;--ok:#146444;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#0C121C;--card:#151E2C;--ink:#EEF1F5;--mut:#A9B3C1;--line:#263244;--acc:#F07585;--on:#0C121C;--ok:#5FD3A0;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
.w{max-width:760px;margin:0 auto;padding:16px max(16px,env(safe-area-inset-right)) 64px max(16px,env(safe-area-inset-left))}
header.t{display:flex;align-items:center;gap:10px;padding:12px 0 4px}header.t a{color:var(--ink);font-weight:800;text-decoration:none;font-size:20px}
header.t img{width:32px;height:32px;border-radius:8px}h1{font-size:clamp(26px,6vw,36px);line-height:1.15;margin:18px 0 6px;text-wrap:balance}
h2{font-size:19px;margin:28px 0 10px}.mut{color:var(--mut)}.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px}
.stars{color:var(--acc);font-weight:700}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 26px;border-radius:14px;background:var(--acc);color:var(--on);font-weight:700;text-decoration:none;font-size:17px}
.cta{margin-top:20px;display:flex;gap:10px;flex-wrap:wrap}.cta .btn{flex:1 1 220px}.cta.st{position:sticky;bottom:max(12px,env(safe-area-inset-bottom))}.cta.st .btn{box-shadow:0 8px 24px rgba(0,0,0,.18)}
ul.pl{list-style:none;margin:0;padding:0}ul.pl li{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}ul.pl li:last-child{border:0}
ul.pl li span:last-child{white-space:nowrap;font-weight:600}.rv{padding:12px 0;border-bottom:1px solid var(--line)}.rv:last-child{border:0}
.ok{color:var(--ok);font-size:13px;font-weight:600;white-space:nowrap}.ph{display:flex;gap:8px;overflow-x:auto;margin-top:14px}.ph img{height:180px;width:auto;max-width:85%;border-radius:12px;object-fit:cover}
table{border-collapse:collapse;width:100%}td{padding:6px 0;border-bottom:1px solid var(--line)}td:last-child{text-align:right}
.grid{display:grid;gap:10px}.li a{display:block;color:inherit;text-decoration:none}.li b{font-size:18px}a{color:var(--acc)}
footer{margin-top:40px;font-size:14px}nav.bc{font-size:14px;margin-top:6px}nav.bc a{color:var(--mut)}`;

function page({ title, desc, path, body, ld, noindex }) {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
${noindex ? '<meta name="robots" content="noindex">' : ''}<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}"><meta property="og:type" content="website"><meta property="og:image" content="${SITE}/icons/icon-512.png">
<link rel="icon" href="/icons/icon-192.png"><meta name="theme-color" content="#0F1A2B"><style>${CSS}</style>
${ld ? `<script type="application/ld+json">${json(ld)}</script>` : ''}</head><body><div class="w">
<header class="t"><img src="/icons/icon-192.png" alt=""><a href="/">${esc(APP)}</a></header>
${body}
<footer class="mut"><p>${esc(APP)}: berberden veterinere, tüm randevuların tek uygulamada. <a href="/">Randevu al</a> · <a href="/isletme/">İşletmeni ücretsiz ekle</a></p></footer>
</div></body></html>`;
}

function shopPage(s) {
  const C = catOf(s.category);
  const loc = [s.district, s.city].filter(Boolean).join(', ');
  const path = `/i/${s.slug}/`;
  const book = `/#/b/${encodeURIComponent(s.slug)}/randevu`;
  const svcs = s.services || [];
  const min = svcs.length ? Math.min(...svcs.map((v) => v.price)) : null;
  const title = `${s.name} | ${loc ? `${s.district} ` : ''}${C[2]} | Online randevu`;
  const desc = `${s.name}, ${loc || 'Ankara'}. ${svcs.slice(0, 4).map((v) => v.name).join(', ')}${svcs.length ? ' ve daha fazlası.' : ''} Boş saatleri gör, ${APP} ile hemen randevu al.${s.rating ? ` ${String(s.rating).replace('.', ',')} puan, ${s.review_count} yorum.` : ''}`;
  const hours = DAYS.map(([k, tr]) => { const h = s.hours && s.hours[k]; return `<tr><td>${tr}</td><td>${Array.isArray(h) ? `${esc(h[0])} – ${esc(h[1])}` : '<span class="mut">Kapalı</span>'}</td></tr>`; }).join('');
  const photos = (s.photos || []).slice(0, 6);
  const ld = {
    '@context': 'https://schema.org', '@type': C[3], name: s.name, url: `${SITE}${path}`,
    address: { '@type': 'PostalAddress', streetAddress: s.address || undefined, addressLocality: s.district || undefined, addressRegion: s.city || 'Ankara', addressCountry: 'TR' },
    geo: s.lat != null ? { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lng } : undefined,
    image: photos.length ? photos.map(photoUrl) : undefined,
    priceRange: min != null ? `${TL(min)}+` : undefined,
    openingHoursSpecification: DAYS.filter(([k]) => Array.isArray(s.hours && s.hours[k])).map(([k, , en]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: en, opens: s.hours[k][0], closes: s.hours[k][1] })),
    aggregateRating: s.review_count ? { '@type': 'AggregateRating', ratingValue: s.rating, reviewCount: s.review_count, bestRating: 5, worstRating: 1 } : undefined,
    review: (s.reviews || []).slice(0, 5).map((r) => ({ '@type': 'Review', author: { '@type': 'Person', name: r.author }, datePublished: String(r.at).slice(0, 10), reviewBody: r.body, reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5 } })),
    potentialAction: { '@type': 'ReserveAction', target: `${SITE}${book}` },
  };
  const dslug = slugify(s.district);
  const body = `<nav class="bc mut"><a href="/bul/${s.category}/">${esc(C[1])}</a>${s.district ? ` › <a href="/bul/${s.category}/${dslug}/">${esc(s.district)}</a>` : ''}</nav>
<h1>${esc(s.name)}</h1>
<p class="mut">${esc(C[0])}${loc ? ` · ${esc(loc)}` : ''}</p>
<p>${s.review_count ? `<span class="stars">★ ${String(s.rating).replace('.', ',')}</span> (${s.review_count} yorum)` : '<span class="mut">Henüz yorum yok</span>'}${min != null ? ` · ${TL(min)}'den başlayan fiyatlar` : ''}</p>
${photos.length ? `<div class="ph">${photos.map((p) => `<img src="${esc(photoUrl(p))}" alt="${esc(s.name)}" loading="lazy">`).join('')}</div>` : ''}
<div class="cta"><a class="btn" href="${book}">${s.accepting ? 'Boş saatleri gör, randevu al' : 'Sayfayı aç'}</a></div>
<h2>Hizmetler ve fiyatlar</h2>${s.prices_at ? `<p class="mut" style="margin-top:-4px">Fiyatlar ${esc(trDate(s.prices_at))} tarihinde güncellendi.</p>` : ''}<div class="card"><ul class="pl">${svcs.map((v) => `<li><span>${esc(v.name)} <span class="mut">· ${v.duration} dk</span></span><span>${esc(price(v))}</span></li>`).join('')}</ul></div>
${(s.classes || []).length ? `<h2>Grup dersleri</h2><div class="card"><ul class="pl">${s.classes.map((c) => `<li><span>${esc(new Date(c.starts_at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))} · ${esc(c.title)}</span><span>${c.price ? esc(TL(c.price)) : 'Ücretsiz'}</span></li>`).join('')}</ul></div><p class="mut">Yer ayırmak için randevu sayfasındaki "Grup dersleri" bölümünü kullan.</p>` : ''}
${(s.staff || []).length ? `<h2>Ekip</h2><p>${s.staff.map((st) => `${esc(st.name)}${st.title ? ` <span class="mut">(${esc(st.title)})</span>` : ''}`).join(', ')}</p>` : ''}
<h2>Çalışma saatleri</h2><div class="card"><table>${hours}</table></div>
${s.address ? `<h2>Adres</h2><p>${esc(s.address)}${loc ? `, ${esc(loc)}` : ''}<br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([s.name, s.address, s.district, s.city].filter(Boolean).join(' '))}" rel="noopener">Haritada aç</a></p>` : ''}
<h2>Yorumlar</h2><div class="card">${(s.reviews || []).length ? `<p class="mut" style="margin-top:0">Her yorumu, randevusu gerçekten tamamlanmış bir müşteri yazdı.</p>${s.reviews.map((r) => `<div class="rv"><span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span> <b>${esc(r.author)}</b> <span class="mut">${esc(trDate(r.at))}</span> <span class="ok">✓ Randevuyla doğrulandı</span><p style="margin:4px 0 0">${esc(r.body)}</p>${r.reply ? `<p class="mut" style="margin:4px 0 0"><b>İşletmenin yanıtı:</b> ${esc(r.reply)}</p>` : ''}</div>`).join('')}` : '<p class="mut" style="margin:0">Henüz yorum yok. Randevusu tamamlanan müşteriler yorum yazabilir.</p>'}</div>
<div class="cta st"><a class="btn" href="${book}">Randevu al</a></div>`;
  return { path, html: page({ title, desc, path, body, ld }) };
}

function listPage(cat, district, shops) {
  const C = catOf(cat);
  const where = district || 'Ankara';
  const path = district ? `/bul/${cat}/${slugify(district)}/` : `/bul/${cat}/`;
  const title = `${where} ${C[2]} randevu: ${shops.length} işletme | ${APP}`;
  const desc = `${where} bölgesindeki ${C[1].toLocaleLowerCase('tr-TR')}: fiyatları, yorumları ve boş saatleri gör, online randevu al. Üye olmadan, ücretsiz.`;
  const districts = district ? [] : [...new Set(shops.map((s) => s.district).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  const sorted = [...shops].sort((a, b) => (b.review_count || 0) - (a.review_count || 0) || a.name.localeCompare(b.name, 'tr'));
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: sorted.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/i/${s.slug}/`, name: s.name })) };
  const body = `<nav class="bc mut"><a href="/bul/">Tüm türler</a>${district ? ` › <a href="/bul/${cat}/">${esc(C[1])}</a>` : ''}</nav>
<h1>${esc(where)} ${esc(C[1].toLocaleLowerCase('tr-TR'))}</h1>
<p class="mut">Fiyatları ve gerçek müşteri yorumlarını karşılaştır, boş saati seç, randevunu al.</p>
${districts.length > 1 ? `<p>${districts.map((d) => `<a href="/bul/${cat}/${slugify(d)}/">${esc(d)}</a>`).join(' · ')}</p>` : ''}
<div class="grid">${sorted.map((s) => {
    const min = (s.services || []).length ? Math.min(...s.services.map((v) => v.price)) : null;
    return `<div class="card li"><a href="/i/${esc(s.slug)}/"><b>${esc(s.name)}</b><br><span class="mut">${esc([s.district, s.address].filter(Boolean).join(' · '))}</span><br>${s.review_count ? `<span class="stars">★ ${String(s.rating).replace('.', ',')}</span> (${s.review_count} yorum)` : '<span class="mut">Yeni</span>'}${min != null ? ` · ${TL(min)}'den` : ''}</a></div>`;
  }).join('')}</div>`;
  return { path, html: page({ title, desc, path, body, ld }) };
}

function indexPage(byCat) {
  const path = '/bul/';
  const body = `<h1>Ne için randevu arıyorsun?</h1><div class="grid">${Object.keys(CATS).filter((k) => byCat[k]).map((k) => `<div class="card li"><a href="/bul/${k}/"><b>${esc(CATS[k][1])}</b><br><span class="mut">${byCat[k].length} işletme</span></a></div>`).join('')}</div>`;
  return { path, html: page({ title: `Online randevu al: berber, kuaför, güzellik, klinik ve dahası | ${APP}`, desc: `Ankara'da berber, kuaför, güzellik salonu, masaj, pilates, diyetisyen, veteriner ve oto yıkama randevusu. Tüm randevuların tek uygulamada.`, path, body }) };
}

const res = await fetch(`${API}/rest/v1/rpc/public_pages`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' });
if (!res.ok) { console.error('Sunucu cevabı', res.status, await res.text()); process.exit(1); }
const shops = (await res.json()).filter((s) => s.slug && /^[a-z0-9-]+$/.test(s.slug) && !s.slug.startsWith('demo-'));

for (const d of ['i', 'bul']) rmSync(join(OUT, d), { recursive: true, force: true });
const pages = [];
const write = ({ path, html }) => { const f = join(OUT, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); pages.push(path); };
const byCat = {};
for (const s of shops) { write(shopPage(s)); (byCat[s.category] ||= []).push(s); }
for (const [cat, list] of Object.entries(byCat)) {
  write(listPage(cat, null, list));
  const byD = {};
  for (const s of list) if (s.district) (byD[s.district] ||= []).push(s);
  for (const [d, l] of Object.entries(byD)) write(listPage(cat, d, l));
}
if (shops.length) write(indexPage(byCat));

const fixed = ['/', '/berberler/', '/kuaforler/', '/guzellik/', '/isletme/', '/gizlilik.html', '/kosullar.html'].filter((p) => p === '/' || existsSync(join(OUT, p.replace(/\/$/, '/index.html'))) || existsSync(join(OUT, p)));
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...fixed, ...pages].map((p) => `<url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /demo/
Disallow: /kurulum/
Disallow: /araclar/
Sitemap: ${SITE}/sitemap.xml
`);
console.log(`${shops.length} işletme, ${pages.length} sayfa yazıldı`);
