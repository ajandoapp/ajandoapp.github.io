// Örnek mobil oto yıkama görselleri (çizim): servis aracı, iş başında, önce/sonra. 960x720 JPEG, "ÖRNEK" etiketli.
// Kullanım: node araclar/mobil-gorsel.js
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const SHOPS = [['kopuk-mobil', 'Köpük Mobil Oto Yıkama', '#0277BD', '#4FC3F7'], ['su-damlasi-mobil', 'Su Damlası Mobil Yıkama', '#2E7D32', '#A5D6A7']];
const badge = '<g transform="translate(784,24)"><rect width="152" height="44" rx="22" fill="#000" fill-opacity=".62"/><text x="76" y="29" text-anchor="middle" font-size="19" font-weight="800" fill="#fff" letter-spacing="2">ÖRNEK</text></g>';
const car = (x, y, c, dirt) => `<g transform="translate(${x},${y})"><path d="M0 120 q0 -50 60 -58 l80 -52 q35 -18 110 -18 l100 0 q45 0 80 36 l45 34 q55 8 55 60 v30 h-530z" fill="${c}"/>
  <path d="M155 58 l55 -40 h110 l55 40z" fill="#BFD7E6"/><circle cx="110" cy="152" r="40" fill="#222"/><circle cx="110" cy="152" r="17" fill="#aaa"/><circle cx="420" cy="152" r="40" fill="#222"/><circle cx="420" cy="152" r="17" fill="#aaa"/>
  ${dirt ? Array.from({ length: 40 }, (_, i) => `<circle cx="${20 + (i * 53) % 500}" cy="${40 + (i * 37) % 100}" r="${6 + (i % 4) * 4}" fill="#6D4C41" opacity=".45"/>`).join('') : `<path d="M60 80 l40 -10" stroke="#fff" stroke-width="6" opacity=".7"/><path d="M300 40 l30 -6" stroke="#fff" stroke-width="5" opacity=".7"/>`}</g>`;
const van = (c, c2, name) => `<g transform="translate(150,260)"><rect x="0" y="40" width="520" height="230" rx="26" fill="#FAFAFA"/><path d="M520 90 h90 q60 0 80 70 v110 h-170z" fill="#FAFAFA"/>
  <path d="M540 105 h60 q40 0 55 50 h-115z" fill="#BFD7E6"/><rect x="0" y="180" width="690" height="34" fill="${c}"/><rect x="0" y="214" width="690" height="12" fill="${c2}"/>
  <text x="260" y="130" text-anchor="middle" font-size="40" font-weight="900" fill="${c}">${name.split(' ').slice(0, 2).join(' ')}</text>
  <text x="260" y="170" text-anchor="middle" font-size="24" font-weight="700" fill="#555">Mobil oto yıkama · Adresine geliriz</text>
  ${[0, 1, 2].map((i) => `<circle cx="${60 + i * 26}" cy="${70 - i * 8}" r="${12 - i * 2}" fill="${c2}"/>`).join('')}
  <circle cx="130" cy="280" r="48" fill="#222"/><circle cx="130" cy="280" r="20" fill="#aaa"/><circle cx="560" cy="280" r="48" fill="#222"/><circle cx="560" cy="280" r="20" fill="#aaa"/></g>`;
const scene = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" font-family="DejaVu Sans, sans-serif"><rect width="960" height="720" fill="${bg}"/>${body}${badge}</svg>`;
const ground = '<rect y="560" width="960" height="160" fill="#9AA0A6"/><rect y="560" width="960" height="10" fill="#7F858C"/>';
const sky = '<rect width="960" height="560" fill="#BFE3F7"/><rect x="0" y="300" width="960" height="260" fill="#CFD8DC"/>' + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${i * 170 + 10}" y="${200 + (i % 2) * 40}" width="140" height="${360 - (i % 2) * 40}" fill="${['#B0BEC5', '#CFD8DC', '#90A4AE'][i % 3]}"/>`).join('');
const label = (t, x, c) => `<g transform="translate(${x},90)"><rect width="200" height="56" rx="28" fill="${c}"/><text x="100" y="38" text-anchor="middle" font-size="28" font-weight="900" fill="#fff">${t}</text></g>`;
const work = {
  'once-sonra-dis': scene('#ECEFF1', `${ground}<line x1="480" y1="60" x2="480" y2="720" stroke="#fff" stroke-width="8"/>${label('ÖNCE', 140, '#6D4C41')}${label('SONRA', 620, '#2E7D32')}
    <g transform="scale(.82) translate(-20,420)">${car(0, 0, '#1565C0', true)}</g><g transform="scale(.82) translate(600,420)">${car(0, 0, '#1565C0', false)}</g>`),
  'once-sonra-koltuk': scene('#F3E5D8', `<line x1="480" y1="60" x2="480" y2="720" stroke="#fff" stroke-width="8"/>${label('ÖNCE', 140, '#6D4C41')}${label('SONRA', 620, '#2E7D32')}
    ${[[110, '#8D6E63', true], [590, '#424242', false]].map(([x, c, d]) => `<g transform="translate(${x},220)"><rect width="260" height="320" rx="40" fill="${c}"/><rect x="-10" y="300" width="280" height="140" rx="30" fill="${c}"/>
      ${d ? Array.from({ length: 18 }, (_, i) => `<ellipse cx="${30 + (i * 47) % 220}" cy="${40 + (i * 71) % 380}" rx="${14 + (i % 3) * 8}" ry="${8 + (i % 2) * 6}" fill="#4E342E" opacity=".5"/>`).join('') : '<path d="M40 40 l40 -10" stroke="#fff" stroke-width="8" opacity=".5"/>'}</g>`).join('')}`),
  'is-basinda': scene('#BFE3F7', `${sky}${ground}${car(150, 380, '#C62828', false)}${Array.from({ length: 30 }, (_, i) => `<circle cx="${170 + (i * 89) % 500}" cy="${400 + (i * 31) % 110}" r="${10 + (i % 4) * 5}" fill="#fff" opacity=".9"/>`).join('')}
    <g transform="translate(760,330)"><circle r="34" fill="#FFCC80"/><rect x="-40" y="34" width="80" height="140" rx="20" fill="#0277BD"/><path d="M-40 70 l-70 60" stroke="#0277BD" stroke-width="22" stroke-linecap="round"/></g>
    <path d="M650 410 q-60 30 -120 40" stroke="#555" stroke-width="8" fill="none"/>`),
  'once-sonra-motor': scene('#ECEFF1', `<line x1="480" y1="60" x2="480" y2="720" stroke="#fff" stroke-width="8"/>${label('ÖNCE', 140, '#6D4C41')}${label('SONRA', 620, '#2E7D32')}
    ${[[70, true], [550, false]].map(([x, d]) => `<g transform="translate(${x},200)"><rect width="340" height="360" rx="20" fill="#37474F"/><rect x="40" y="40" width="260" height="120" rx="12" fill="${d ? '#4E4E4E' : '#90A4AE'}"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="${60 + i * 60}" y="60" width="40" height="80" rx="6" fill="${d ? '#3E3E3E' : '#CFD8DC'}"/>`).join('')}<circle cx="100" cy="260" r="50" fill="${d ? '#424242' : '#B0BEC5'}"/><rect x="190" y="210" width="110" height="100" rx="10" fill="${d ? '#3E2723' : '#1565C0'}"/>
      ${d ? Array.from({ length: 14 }, (_, i) => `<circle cx="${20 + (i * 61) % 300}" cy="${20 + (i * 43) % 330}" r="${8 + (i % 3) * 6}" fill="#1B1B1B" opacity=".55"/>`).join('') : ''}</g>`).join('')}`),
};
(async () => {
  const br = await chromium.launch();
  const pg = await br.newPage({ viewport: { width: 960, height: 720 } });
  const shot = async (svg, f) => { await pg.setContent(`<html><body style="margin:0">${svg}</body></html>`); await pg.screenshot({ path: f, type: 'jpeg', quality: 82 }); };
  fs.mkdirSync('demo/is', { recursive: true });
  for (const [slug, name, c, c2] of SHOPS) {
    await shot(scene('#BFE3F7', `${sky}${ground}${van(c, c2, name)}`), `demo/${slug}-1.jpg`);
    await shot(work['is-basinda'].replace('#0277BD', c).replace('#0277BD', c), `demo/${slug}-2.jpg`);
  }
  for (const [k, svg] of Object.entries(work)) await shot(svg, `demo/is/${k}.jpg`);
  await br.close();
  console.log('tamam');
})();
