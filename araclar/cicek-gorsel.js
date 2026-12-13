// Örnek çiçekçi ürün görselleri (çizim, fotoğraf değil): 600x600 JPEG, köşede "ÖRNEK".
// Kullanım: node araclar/cicek-gorsel.js demo/cicek
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const out = process.argv[2] || 'demo/cicek';
fs.mkdirSync(out, { recursive: true });

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

const rose = (x, y, r, c) => `<g transform="translate(${x},${y})"><circle r="${r}" fill="${c}"/>
  <path d="M${-r * .6} ${r * .1} Q0 ${-r * .9} ${r * .6} ${r * .1}" fill="none" stroke="${shade(c, .7)}" stroke-width="${r * .14}"/>
  <path d="M${-r * .35} ${r * .35} Q0 ${-r * .3} ${r * .4} ${r * .3}" fill="none" stroke="${shade(c, .65)}" stroke-width="${r * .12}"/>
  <circle r="${r * .22}" fill="${shade(c, .75)}"/><circle cx="${-r * .3}" cy="${-r * .35}" r="${r * .25}" fill="#fff" opacity=".18"/></g>`;
const daisy = (x, y, r, c = '#FFFFFF', mid = '#F4C430', n = 14) => `<g transform="translate(${x},${y})">${Array.from({ length: n }, (_, i) =>
  `<ellipse rx="${r * .22}" ry="${r * .55}" cy="${-r * .5}" fill="${c}" stroke="${shade(c === '#FFFFFF' ? '#E0E0E0' : c, .85)}" stroke-width="1" transform="rotate(${i * 360 / n})"/>`).join('')}<circle r="${r * .3}" fill="${mid}"/></g>`;
const sunflower = (x, y, r) => `<g transform="translate(${x},${y})">${Array.from({ length: 20 }, (_, i) =>
  `<ellipse rx="${r * .2}" ry="${r * .6}" cy="${-r * .55}" fill="${i % 2 ? '#F7C325' : '#FFD84A'}" transform="rotate(${i * 18})"/>`).join('')}<circle r="${r * .42}" fill="#5B3A1A"/><circle r="${r * .3}" fill="#3E2611"/></g>`;
const tulip = (x, y, r, c) => `<g transform="translate(${x},${y})"><path d="M${-r * .7} ${-r * .3} Q${-r * .8} ${r * .9} 0 ${r * .9} Q${r * .8} ${r * .9} ${r * .7} ${-r * .3} L${r * .35} ${r * .05} L0 ${-r * .6} L${-r * .35} ${r * .05}Z" fill="${c}"/>
  <path d="M0 ${-r * .6} L${-r * .2} ${r * .6}" stroke="${shade(c, .8)}" stroke-width="3"/></g>`;
const lily = (x, y, r, c) => `<g transform="translate(${x},${y})">${Array.from({ length: 6 }, (_, i) =>
  `<path d="M0 0 Q${r * .35} ${-r * .5} 0 ${-r * 1.05} Q${-r * .35} ${-r * .5} 0 0Z" fill="${c}" stroke="${shade(c, .85)}" transform="rotate(${i * 60})"/>`).join('')}
  ${Array.from({ length: 6 }, (_, i) => `<line x2="${Math.cos(i) * r * .45}" y2="${Math.sin(i) * r * .45}" stroke="#7A4B1E" stroke-width="2"/><circle cx="${Math.cos(i) * r * .45}" cy="${Math.sin(i) * r * .45}" r="3.5" fill="#B3541E"/>`).join('')}</g>`;
const gerbera = (x, y, r, c) => daisy(x, y, r, c, '#3A2A12', 22);
const leaf = (x, y, a, l = 70, c = '#3E8E41') => `<path d="M0 0 Q${l * .45} ${-l * .28} ${l} 0 Q${l * .45} ${l * .28} 0 0Z" fill="${c}" transform="translate(${x},${y}) rotate(${a})"/>`;
const wrap = (c1, c2) => `<path d="M175 300 L300 590 L425 300 Z" fill="${c1}"/><path d="M175 300 L300 590 L240 300 Z" fill="${c2}" opacity=".55"/>
  <path d="M150 305 Q300 250 450 305 L425 320 Q300 280 175 320 Z" fill="${c1}"/>`;
const ribbon = (c) => `<path d="M262 470 Q300 455 338 470 L332 490 Q300 478 268 490Z" fill="${c}"/><path d="M300 478 l-40 50 l18 4 l22 -40 l22 40 l18 -4 z" fill="${shade(c, .85)}"/>`;
const greens = () => Array.from({ length: 9 }, (_, i) => leaf(300 + (rnd() - .5) * 220, 300 + (rnd() - .5) * 120, -150 + i * 40 + rnd() * 20, 70 + rnd() * 30)).join('');
function headsIn(n, cx, cy, rx, ry, rmin, rmax, draw) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()); pts.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rmin + rnd() * (rmax - rmin)]); }
  pts.sort((a, b) => a[1] - b[1]);
  return pts.map(([x, y, r], i) => draw(x, y, r, i)).join('');
}
const bouquet = (heads, paper = ['#E9D8C3', '#C8AE8C'], rib = '#C2185B', bg) => ({ bg, svg: `${greens()}${heads}${wrap(...paper)}${ribbon(rib)}` });
const pot = (c = '#E8E4DF') => `<path d="M215 430 L385 430 L365 575 L235 575 Z" fill="${c}"/><rect x="205" y="418" width="190" height="26" rx="6" fill="${shade(c.startsWith('#') ? c : '#E8E4DF', .9)}"/><rect x="225" y="430" width="150" height="10" fill="#6B4A2E"/>`;

const ITEMS = {
  'gul-tek': () => ({ bg: ['#FCE9EC', '#F8D5DC'], svg: `<path d="M300 560 Q290 420 300 250" stroke="#2E7D32" stroke-width="9" fill="none"/>${leaf(298, 430, -150, 80)}${leaf(300, 380, -30, 75)}
    <path d="M300 250 l-28 -30 l28 12 l28 -12z" fill="#2E7D32"/>${rose(300, 190, 70, '#C8102E')}` }),
  'gul-5': () => bouquet(headsIn(5, 300, 250, 70, 45, 46, 54, (x, y, r) => rose(x, y, r, '#C8102E')), ['#F4F4F4', '#DADADA'], '#C8102E', ['#FCEFF1', '#F6DCE1']),
  'gul-11': () => bouquet(headsIn(11, 300, 240, 110, 70, 40, 48, (x, y, r) => rose(x, y, r, '#B5112B')), ['#E9D8C3', '#C8AE8C'], '#8B0A1E', ['#FFF4F0', '#F7DED6']),
  'gul-21': () => bouquet(headsIn(21, 300, 230, 135, 85, 34, 42, (x, y, r) => rose(x, y, r, '#C8102E')), ['#1E1E1E', '#000'], '#C8102E', ['#FBEDEF', '#EED0D6']),
  'gul-50': () => bouquet(headsIn(42, 300, 225, 165, 100, 30, 36, (x, y, r) => rose(x, y, r, rnd() < .5 ? '#B5112B' : '#D0142F')), ['#F2F2F2', '#D9D9D9'], '#B5112B', ['#FDF2F3', '#F1D6DA']),
  'kutu-gul': () => ({ bg: ['#F7F1EC', '#E9DED4'], svg: `<ellipse cx="300" cy="300" rx="190" ry="55" fill="#1B1B1B"/><rect x="110" y="300" width="380" height="240" fill="#222"/><ellipse cx="300" cy="540" rx="190" ry="55" fill="#111"/>
    <rect x="110" y="420" width="380" height="22" fill="#C9A227"/>${headsIn(19, 300, 285, 165, 42, 30, 36, (x, y, r) => rose(x, y, r, '#C8102E'))}
    <text x="300" y="505" text-anchor="middle" font-size="28" fill="#C9A227" font-family="Georgia, serif" font-style="italic">Love</text>` }),
  aranjman: () => ({ bg: ['#F2F5EE', '#E0E8D6'], svg: `${greens()}${headsIn(5, 300, 260, 130, 70, 40, 46, (x, y, r) => rose(x, y, r, '#F48FB1'))}${headsIn(6, 300, 250, 150, 80, 32, 38, (x, y, r) => daisy(x, y, r))}${headsIn(3, 300, 230, 120, 60, 40, 44, (x, y, r) => lily(x, y, r, '#F8BBD0'))}
    <path d="M200 380 L400 380 L380 560 L220 560 Z" fill="#DDE7EE" opacity=".9"/><path d="M200 380 L400 380 L395 410 L205 410Z" fill="#fff" opacity=".6"/>` }),
  papatya: () => bouquet(headsIn(16, 300, 240, 130, 80, 30, 40, (x, y, r) => daisy(x, y, r)), ['#C9B8E8', '#A78BD4'], '#6A4C93', ['#F6F3FB', '#E7E0F4']),
  aycicegi: () => bouquet(headsIn(7, 300, 240, 120, 70, 48, 58, (x, y, r) => sunflower(x, y, r)), ['#E9D8C3', '#C8AE8C'], '#4E7D2E', ['#FFF9E6', '#FBEBC2']),
  lale: () => bouquet(headsIn(13, 300, 230, 120, 75, 34, 40, (x, y, r, i) => tulip(x, y, r, ['#E53935', '#F06292', '#FFCA28', '#AB47BC'][i % 4])), ['#FFFFFF', '#E3E3E3'], '#F06292', ['#FFF1F5', '#FADCE7']),
  lilyum: () => bouquet(headsIn(6, 300, 240, 120, 75, 52, 60, (x, y, r) => lily(x, y, r, '#F48FB1')), ['#F3E5F5', '#D1B3D8'], '#8E24AA', ['#FBF2F7', '#F0DCEA']),
  gerbera: () => bouquet(headsIn(9, 300, 240, 120, 75, 40, 48, (x, y, r, i) => gerbera(x, y, r, ['#FF7043', '#F06292', '#FFCA28', '#E53935'][i % 4])), ['#FFE0B2', '#FFB74D'], '#E65100', ['#FFF6EC', '#FDE5CC']),
  karisik: () => bouquet(`${headsIn(4, 300, 240, 120, 70, 40, 46, (x, y, r) => rose(x, y, r, '#F48FB1'))}${headsIn(3, 300, 240, 130, 75, 40, 46, (x, y, r) => sunflower(x, y, r))}${headsIn(6, 300, 240, 140, 80, 28, 34, (x, y, r) => daisy(x, y, r))}${headsIn(3, 300, 230, 120, 60, 34, 38, (x, y, r) => tulip(x, y, r, '#AB47BC'))}`, ['#E9D8C3', '#C8AE8C'], '#5C6BC0', ['#F4F6FB', '#E3E7F3']),
  orkide: () => ({ bg: ['#F5F0FA', '#E6DCF2'], svg: `${pot('#FFFFFF')}${leaf(300, 432, -160, 110, '#2E7D32')}${leaf(300, 432, -20, 110, '#388E3C')}
    <path d="M285 430 Q270 260 340 150" stroke="#5D7A3A" stroke-width="6" fill="none"/><path d="M315 430 Q330 300 420 230" stroke="#5D7A3A" stroke-width="6" fill="none"/>
    ${[[330, 160], [350, 220], [312, 270], [405, 235], [395, 300]].map(([x, y]) => `<g transform="translate(${x},${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="18" ry="30" cy="-24" fill="${a === 0 ? '#E1BEE7' : '#F3E5F5'}" stroke="#CE93D8" transform="rotate(${a})"/>`).join('')}<ellipse rx="12" ry="14" cy="10" fill="#AD1457"/><circle r="5" fill="#FFEB3B"/></g>`).join('')}` }),
  sukulent: () => ({ bg: ['#F1F6F0', '#DDEADB'], svg: `${pot('#C97B4A')}${[[300, 400, 1], [235, 410, .6], [365, 412, .65]].map(([x, y, s]) => `<g transform="translate(${x},${y}) scale(${s})">${Array.from({ length: 16 }, (_, i) => `<path d="M0 0 Q14 -40 0 -${70 - (i % 2) * 18} Q-14 -40 0 0Z" fill="${i % 2 ? '#7CB342' : '#9CCC65'}" stroke="#558B2F" transform="rotate(${i * 22.5})"/>`).join('')}<circle r="10" fill="#C5E1A5"/></g>`).join('')}` }),
  cikolata: () => ({ bg: ['#FBF3EC', '#F0DFCF'], svg: `<g transform="translate(-70,-10) scale(.85)">${greens()}${headsIn(7, 300, 240, 100, 60, 40, 46, (x, y, r) => rose(x, y, r, '#E91E63'))}${wrap('#F8BBD0', '#F48FB1')}${ribbon('#AD1457')}</g>
    <g transform="translate(330,400)"><rect width="230" height="150" rx="12" fill="#5D4037"/><rect x="0" y="62" width="230" height="22" fill="#C9A227"/><rect x="104" y="0" width="22" height="150" fill="#C9A227"/>
    <text x="115" y="125" text-anchor="middle" font-size="20" fill="#F5E6C8" font-family="Georgia, serif">Çikolata</text></g>` }),
};

(async () => {
  const br = await chromium.launch();
  const pg = await br.newPage({ viewport: { width: 600, height: 600 } });
  for (const [k, f] of Object.entries(ITEMS)) {
    seed = 7 + k.length * 31;
    const { bg, svg } = f();
    await pg.setContent(`<html><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600" font-family="DejaVu Sans, sans-serif">
      <defs><radialGradient id="g" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></radialGradient></defs>
      <rect width="600" height="600" fill="url(#g)"/><ellipse cx="300" cy="585" rx="200" ry="18" fill="#000" opacity=".07"/>${svg}
      <g transform="translate(486,16)"><rect width="98" height="30" rx="15" fill="#000" fill-opacity=".55"/><text x="49" y="20" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" letter-spacing="1.5">ÖRNEK</text></g></svg></body></html>`);
    await pg.screenshot({ path: path.join(out, `${k}.jpg`), type: 'jpeg', quality: 82 });
  }
  await br.close();
  console.log(Object.keys(ITEMS).length, 'görsel');
})();
