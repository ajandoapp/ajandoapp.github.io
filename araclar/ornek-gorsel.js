// Örnek işletme görselleri: her işletmeye 960x720 iki çizim (dış cephe + iç mekan), köşede "ÖRNEK" etiketi.
// Kullanım: node araclar/ornek-gorsel.js /tmp/ornekler.json demo/
// ornekler.json'u araclar/ornekler.py üretir. Fotoğraf değildir; gerçek bir yeri göstermez.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const [, , listFile, outDir] = process.argv;
const shops = JSON.parse(fs.readFileSync(listFile, 'utf8'));

// Tür başına renk paleti: [cephe, cephe koyu, vurgu, duvar, zemin]
const PAL = {
  berber: [['#2C3E50', '#1F2D3A', '#C0392B', '#E8DCC8', '#7A5C3E'], ['#3B2F2F', '#2A2020', '#D4A017', '#EDE3D1', '#5C4033'], ['#4A4E57', '#33363D', '#B5651D', '#DCD6CC', '#6B6B6B']],
  kuafor: [['#8E5572', '#6E3F57', '#F2C14E', '#F7E8EE', '#C9B8A8'], ['#2E5E7E', '#1F4560', '#F4A259', '#E6F0F5', '#BFA58A']],
  guzellik: [['#B07BAC', '#8B5A87', '#F6D6AD', '#FBEFF6', '#E2D3C5'], ['#C96F53', '#A3533B', '#FFE3B3', '#FCEDE6', '#D8C3B0'], ['#3F6C8F', '#2D5170', '#9AD1D4', '#EAF4F8', '#C7D3DC'], ['#5B8E7D', '#426B5D', '#F4E285', '#EEF5F1', '#CFC6B8']],
  spa: [['#6B7F5E', '#4F5E45', '#E9C46A', '#F1EDE3', '#A68A64'], ['#8C6E54', '#6B533E', '#D9BF77', '#F3ECE2', '#9C7B5B']],
  pilates: [['#E07A5F', '#BF5F45', '#F2CC8F', '#FAF3EC', '#C8A27C'], ['#81B29A', '#5E9078', '#F4F1DE', '#F3F7F2', '#B79E80']],
  saglik: [['#3D8EB9', '#2C6E91', '#FFFFFF', '#EEF6FA', '#C9D6DE'], ['#4C9F70', '#367A54', '#FFFFFF', '#EFF7F2', '#CBD8CF']],
  dovme: [['#1E1E24', '#111114', '#E63946', '#2B2B33', '#3A3A40'], ['#2D2A32', '#1C1A20', '#F4D35E', '#38343E', '#46424C']],
  pet: [['#F4A261', '#D9843F', '#2A9D8F', '#FFF5EA', '#D9C2A7'], ['#E9C46A', '#CBA548', '#264653', '#FFF9EB', '#CDB894']],
  oto: [['#264653', '#1A333D', '#2A9D8F', '#DDE5E8', '#8D99A1'], ['#1D3557', '#13253E', '#E63946', '#E1E8EF', '#8A96A3']],
  cicek: [['#C2185B', '#8E1145', '#F8BBD0', '#FFF4F7', '#D7CCC8'], ['#2E7D32', '#1B5E20', '#FFD54F', '#F3F8F1', '#CFC6B8']],
  ders: [['#457B9D', '#335E79', '#F1FAEE', '#F4F1EA', '#B9A184'], ['#6D597A', '#52425C', '#EAAC8B', '#F6EFF3', '#B59F8E']],
};
const ICON = { cicek: '✿', berber: '✂', kuafor: '✿', guzellik: '❀', spa: '❦', pilates: '◎', saglik: '✚', dovme: '✒', pet: '❤', oto: '◆', ders: '✎' };

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const badge = `<g transform="translate(784,24)"><rect width="152" height="44" rx="22" fill="#000" fill-opacity=".62"/><text x="76" y="29" text-anchor="middle" font-size="19" font-weight="800" fill="#fff" letter-spacing="2">ÖRNEK</text></g>`;

function front(s, p) {
  const [c, cd, acc, wall] = p;
  const name = s.name.length > 22 ? s.name.slice(0, 21) + '…' : s.name;
  const fs_ = name.length > 16 ? 38 : 46;
  const awning = Array.from({ length: 12 }, (_, i) =>
    `<path d="M${120 + i * 60} 300 h60 v34 q-30 22 -60 0z" fill="${i % 2 ? '#fff' : acc}" opacity="${i % 2 ? .92 : 1}"/>`).join('');
  return `
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CC9E8"/><stop offset="1" stop-color="#DDEFF8"/></linearGradient>
  <linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfe6f3" stop-opacity=".95"/><stop offset=".5" stop-color="#9fc3d8" stop-opacity=".85"/><stop offset="1" stop-color="#cfe6f3" stop-opacity=".95"/></linearGradient></defs>
  <rect width="960" height="720" fill="url(#sky)"/>
  <circle cx="820" cy="110" r="46" fill="#FFF4C2" opacity=".9"/>
  <rect x="0" y="90" width="110" height="560" fill="#C9CED6"/><rect x="850" y="120" width="110" height="530" fill="#BFC5CE"/>
  ${[0, 1, 2, 3].map(i => `<rect x="20" y="${120 + i * 90}" width="70" height="50" fill="#AAB4C0"/><rect x="870" y="${150 + i * 90}" width="70" height="50" fill="#A6B0BC"/>`).join('')}
  <rect x="110" y="60" width="740" height="590" fill="${c}"/>
  <rect x="110" y="60" width="740" height="18" fill="${cd}"/>
  ${[0, 1, 2].map(i => `<rect x="${170 + i * 230}" y="110" width="160" height="110" rx="4" fill="url(#gl)" stroke="${cd}" stroke-width="8"/>`).join('')}
  <rect x="140" y="236" width="680" height="70" rx="8" fill="${cd}"/>
  <text x="480" y="${283 - (46 - fs_) / 3}" text-anchor="middle" font-size="${fs_}" font-weight="800" fill="#fff" letter-spacing="1">${esc(name)}</text>
  <circle cx="172" cy="271" r="20" fill="${acc}"/><text x="172" y="279" text-anchor="middle" font-size="22" fill="${cd}">${ICON[s.cat]}</text>
  ${awning}
  <rect x="150" y="350" width="430" height="250" fill="url(#gl)" stroke="${cd}" stroke-width="10"/>
  <line x1="365" y1="350" x2="365" y2="600" stroke="${cd}" stroke-width="6"/>
  <g opacity=".55">${miniInterior(s.cat, p, 170, 430)}</g>
  <rect x="610" y="350" width="190" height="250" fill="${cd}"/>
  <rect x="625" y="365" width="160" height="235" fill="url(#gl)" stroke="${cd}" stroke-width="4"/>
  <rect x="760" y="470" width="8" height="40" rx="3" fill="#ddd"/>
  <rect x="640" y="380" width="80" height="26" rx="4" fill="#fff" opacity=".9"/><text x="680" y="398" text-anchor="middle" font-size="14" font-weight="700" fill="#2a7">AÇIK</text>
  <rect x="0" y="600" width="960" height="120" fill="#9A9EA6"/><rect x="0" y="600" width="960" height="12" fill="#7F848C"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<line x1="${i * 130}" y1="612" x2="${i * 130 - 40}" y2="720" stroke="#8A8F97" stroke-width="3"/>`).join('')}
  <g transform="translate(70,520)"><rect x="-6" y="40" width="12" height="40" fill="#6B4F3A"/><circle cy="20" r="44" fill="#5E8C4A"/><circle cx="-20" cy="0" r="30" fill="#6FA055"/></g>
  <g transform="translate(560,600)"><rect x="-24" y="-42" width="48" height="42" rx="6" fill="#B5651D"/><path d="M-30 -42 h60 l-8 -10 h-44z" fill="#8B4513"/><circle cx="0" cy="-62" r="22" fill="#4E8A3E"/></g>
  ${badge}`;
}

// Vitrin camının arkasındaki küçük siluet
function miniInterior(cat, p, x, y) {
  const [, cd, acc] = p;
  const one = (dx) => {
    switch (cat) {
      case 'berber': case 'kuafor':
        return `<rect x="${x + dx + 20}" y="${y - 60}" width="60" height="70" rx="6" fill="#fff" opacity=".6"/><rect x="${x + dx + 25}" y="${y + 40}" width="50" height="40" rx="10" fill="${acc}"/><rect x="${x + dx + 45}" y="${y + 80}" width="10" height="60" fill="${cd}"/>`;
      case 'pilates':
        return `<rect x="${x + dx}" y="${y + 100}" width="100" height="12" fill="${cd}"/><rect x="${x + dx + 30}" y="${y + 88}" width="40" height="14" rx="3" fill="${acc}"/>`;
      case 'oto':
        return `<path d="M${x + dx} ${y + 120} q10 -40 50 -44 l40 0 q30 4 40 44z" fill="${acc}"/>`;
      case 'ders':
        return `<rect x="${x + dx + 10}" y="${y - 40}" width="80" height="50" fill="#fff" opacity=".7"/><rect x="${x + dx + 20}" y="${y + 90}" width="60" height="10" fill="${cd}"/>`;
      default:
        return `<rect x="${x + dx}" y="${y + 80}" width="100" height="22" rx="8" fill="${acc}"/><rect x="${x + dx + 10}" y="${y + 102}" width="8" height="40" fill="${cd}"/><rect x="${x + dx + 82}" y="${y + 102}" width="8" height="40" fill="${cd}"/>`;
    }
  };
  return one(0) + one(200);
}

function interior(s, p) {
  const [c, cd, acc, wall, floor] = p;
  const dark = s.cat === 'dovme';
  const tiles = Array.from({ length: 13 }, (_, i) => `<line x1="${i * 80}" y1="470" x2="${480 + (i * 80 - 480) * 1.8}" y2="720" stroke="#000" stroke-opacity=".08" stroke-width="2"/>`).join('');
  const lamps = [240, 480, 720].map(lx => `<line x1="${lx}" y1="0" x2="${lx}" y2="60" stroke="${cd}" stroke-width="3"/><path d="M${lx - 30} 90 q30 -40 60 0z" fill="${acc}"/><ellipse cx="${lx}" cy="92" rx="22" ry="5" fill="#FFF6D0"/>`).join('');
  const nameplate = `<rect x="270" y="${dark ? 120 : 110}" width="420" height="46" rx="6" fill="${cd}"/><text x="480" y="${dark ? 151 : 141}" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">${esc(s.name.length > 24 ? s.name.slice(0, 23) + '…' : s.name)}</text>`;
  return `
  <rect width="960" height="720" fill="${wall}"/>
  <rect y="0" width="960" height="470" fill="${wall}"/>
  <rect y="430" width="960" height="40" fill="${dark ? '#222' : '#fff'}" opacity=".35"/>
  <path d="M0 470 H960 V720 H0z" fill="${floor}"/>${tiles}
  ${lamps}${nameplate}
  ${scene(s, p)}
  <g transform="translate(60,330)"><rect x="-22" y="70" width="44" height="70" rx="6" fill="${c}"/><path d="M0 70 q-40 -60 -10 -110 q10 50 10 110z M0 70 q40 -70 14 -120 q-14 60 -14 120z" fill="#4E8A3E"/></g>
  ${badge}`;
}

function mirror(x, y, w, h, cd, lights) {
  const dots = lights ? Array.from({ length: 6 }, (_, i) => `<circle cx="${x - 8}" cy="${y + 12 + i * (h - 24) / 5}" r="5" fill="#FFF2B3"/><circle cx="${x + w + 8}" cy="${y + 12 + i * (h - 24) / 5}" r="5" fill="#FFF2B3"/>`).join('') : '';
  return `<rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="8" fill="${cd}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#DDEBF2"/><path d="M${x + 10} ${y + h - 20} L${x + w - 30} ${y + 10}" stroke="#fff" stroke-width="10" opacity=".6"/>${dots}`;
}
function salonChair(x, y, seat, base) {
  return `<rect x="${x - 10}" y="${y - 70}" width="90" height="80" rx="14" fill="${seat}"/><rect x="${x - 20}" y="${y}" width="110" height="34" rx="12" fill="${seat}"/>
  <rect x="${x - 28}" y="${y - 6}" width="18" height="40" rx="6" fill="${base}"/><rect x="${x + 80}" y="${y - 6}" width="18" height="40" rx="6" fill="${base}"/>
  <rect x="${x + 28}" y="${y + 34}" width="14" height="50" fill="${base}"/><ellipse cx="${x + 35}" cy="${y + 92}" rx="50" ry="10" fill="${base}"/>
  <rect x="${x + 10}" y="${y + 60}" width="50" height="8" rx="3" fill="${base}"/>`;
}
function bed(x, y, w, top, legs) {
  return `<rect x="${x}" y="${y}" width="${w}" height="26" rx="10" fill="${top}"/><rect x="${x + w - 70}" y="${y - 14}" width="60" height="18" rx="8" fill="#fff" opacity=".85"/>
  <rect x="${x + 16}" y="${y + 26}" width="12" height="90" fill="${legs}"/><rect x="${x + w - 28}" y="${y + 26}" width="12" height="90" fill="${legs}"/><rect x="${x + 16}" y="${y + 80}" width="${w - 32}" height="8" fill="${legs}"/>`;
}
function shelf(x, y, w, colors) {
  const items = colors.map((col, i) => `<rect x="${x + 10 + i * 26}" y="${y - 34 + (i % 2) * 8}" width="18" height="${34 - (i % 2) * 8}" rx="4" fill="${col}"/>`).join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="8" fill="#8B6B4E"/>${items}`;
}
function frames(x, y, n, cd, acc) {
  return Array.from({ length: n }, (_, i) => `<rect x="${x + i * 92}" y="${y + (i % 2) * 18}" width="70" height="86" fill="#fff" stroke="${cd}" stroke-width="6"/><circle cx="${x + i * 92 + 35}" cy="${y + (i % 2) * 18 + 40}" r="18" fill="none" stroke="${acc}" stroke-width="5"/><path d="M${x + i * 92 + 18} ${y + (i % 2) * 18 + 72} q17 -20 34 0" stroke="${cd}" stroke-width="4" fill="none"/>`).join('');
}

function scene(s, p) {
  const [c, cd, acc] = p;
  const laser = /lazer/i.test(s.name);
  switch (s.cat) {
    case 'berber':
      return [140, 400, 660].map(x => mirror(x, 190, 150, 190, cd, false) + salonChair(x + 40, 470, c, '#2B2B2B')).join('') +
        `<g transform="translate(900,200)"><rect x="-14" y="0" width="28" height="180" rx="14" fill="#fff"/>${[0, 1, 2, 3, 4].map(i => `<path d="M-14 ${20 + i * 34} l28 -20 v14 l-28 20z" fill="#C0392B"/>`).join('')}<rect x="-18" y="-10" width="36" height="14" rx="5" fill="#bbb"/><rect x="-18" y="176" width="36" height="14" rx="5" fill="#bbb"/></g>`;
    case 'kuafor':
      return [150, 420].map(x => mirror(x, 180, 170, 210, cd, true) + salonChair(x + 50, 470, acc, '#444')).join('') +
        `<g transform="translate(760,250)"><path d="M0 60 q70 -90 140 0z" fill="${c}"/><rect x="60" y="60" width="18" height="160" fill="#666"/><rect x="10" y="150" width="120" height="40" rx="14" fill="${acc}"/><ellipse cx="69" cy="290" rx="60" ry="10" fill="#555"/><rect x="60" y="190" width="18" height="100" fill="#666"/></g>` +
        shelf(700, 200, 200, ['#E76F51', '#F4A261', '#2A9D8F', '#264653', '#E9C46A', '#8E5572', '#fff']);
    case 'guzellik':
      if (laser) return bed(220, 470, 380, '#F2F2F2', '#999') +
        `<g transform="translate(660,250)"><rect x="0" y="80" width="130" height="250" rx="16" fill="#F7F7F9" stroke="#C9CED6" stroke-width="4"/><rect x="18" y="100" width="94" height="64" rx="8" fill="${c}"/><text x="65" y="140" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">808nm</text>
        <path d="M110 120 q90 -40 60 140" stroke="#555" stroke-width="8" fill="none"/><rect x="150" y="250" width="40" height="70" rx="10" fill="#ddd" stroke="#999" stroke-width="3"/><rect x="152" y="315" width="36" height="12" fill="${acc}"/>
        <circle cx="40" cy="200" r="10" fill="#7CC576"/><circle cx="70" cy="200" r="10" fill="#F4D35E"/></g>` +
        shelf(120, 260, 200, ['#fff', '#cfe', '#fff', '#eef']) + `<rect x="100" y="180" width="180" height="40" rx="6" fill="${cd}"/><text x="190" y="207" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">Buz başlık</text>`;
      return bed(160, 470, 360, acc, '#8a7f75') + mirror(620, 190, 140, 170, cd, true) +
        `<rect x="600" y="440" width="190" height="110" rx="8" fill="${c}"/><rect x="610" y="420" width="60" height="20" rx="4" fill="#fff"/><circle cx="740" cy="425" r="14" fill="#F4C2C2"/>` +
        shelf(160, 280, 260, ['#F6BD60', '#F7EDE2', '#F5CAC3', '#84A59D', '#F28482', '#fff', '#B5838D', '#E5989B']) +
        `<g transform="translate(560,300)"><line x1="0" y1="0" x2="40" y2="160" stroke="#888" stroke-width="5"/><circle cx="0" cy="0" r="26" fill="#fff" stroke="#888" stroke-width="5"/></g>`;
    case 'spa':
      return bed(120, 480, 330, '#fff', '#8B6B4E') + bed(520, 480, 330, '#fff', '#8B6B4E') +
        `<rect x="140" y="456" width="120" height="24" rx="8" fill="${acc}"/><rect x="540" y="456" width="120" height="24" rx="8" fill="${acc}"/>` +
        [300, 480, 660].map(x => `<rect x="${x}" y="360" width="20" height="34" rx="3" fill="#FFF5DD"/><path d="M${x + 10} 344 q8 10 0 16 q-8 -6 0 -16z" fill="#F4A261"/>`).join('') +
        `<rect x="260" y="394" width="440" height="10" fill="#8B6B4E"/>` +
        `<g transform="translate(820,180)">${[0, 1, 2].map(i => `<rect x="0" y="${i * 26}" width="80" height="22" rx="10" fill="${['#fff', acc, '#F1EDE3'][i]}"/>`).join('')}</g>` +
        `<path d="M140 200 q60 -60 120 0 q60 60 120 0" stroke="${c}" stroke-width="5" fill="none" opacity=".5"/>`;
    case 'pilates': {
      const ref = (x, y) => `<rect x="${x}" y="${y}" width="300" height="16" rx="6" fill="${cd}"/><rect x="${x + 90}" y="${y - 22}" width="100" height="24" rx="6" fill="${acc}"/><rect x="${x + 196}" y="${y - 18}" width="22" height="18" rx="4" fill="${c}"/>
        <rect x="${x - 6}" y="${y - 60}" width="16" height="76" rx="4" fill="${cd}"/><line x1="${x}" y1="${y - 50}" x2="${x + 150}" y2="${y - 10}" stroke="#222" stroke-width="2"/>
        <rect x="${x + 10}" y="${y + 16}" width="10" height="30" fill="#555"/><rect x="${x + 280}" y="${y + 16}" width="10" height="30" fill="#555"/>`;
      return `${mirror(120, 180, 720, 220, cd, false)}` + ref(110, 520) + ref(540, 520) + ref(320, 620) +
        `<rect x="40" y="600" width="60" height="100" rx="6" fill="${c}" opacity=".8"/><rect x="860" y="560" width="70" height="140" rx="6" fill="${acc}"/>`;
    }
    case 'saglik':
      return `<rect x="120" y="430" width="320" height="24" fill="#8B6B4E"/><rect x="140" y="454" width="14" height="110" fill="#6B4F3A"/><rect x="406" y="454" width="14" height="110" fill="#6B4F3A"/>
        <rect x="180" y="340" width="130" height="90" rx="6" fill="#333"/><rect x="186" y="346" width="118" height="70" fill="${c}"/><path d="M196 390 l20 0 l10 -24 l14 44 l10 -20 l40 0" stroke="#fff" stroke-width="4" fill="none"/>
        <rect x="230" y="500" width="80" height="80" rx="14" fill="${c}"/><rect x="240" y="580" width="10" height="60" fill="#444"/><rect x="290" y="580" width="10" height="60" fill="#444"/>` +
        bed(520, 480, 340, '#E8F1F5', '#8A9AA6') + `<rect x="540" y="200" width="150" height="190" fill="#fff" stroke="${cd}" stroke-width="5"/>${[0, 1, 2, 3, 4].map(i => `<rect x="560" y="${220 + i * 32}" width="${110 - i * 14}" height="14" rx="4" fill="${c}" opacity="${.9 - i * .12}"/>`).join('')}
        <g transform="translate(780,210)"><rect width="80" height="80" rx="10" fill="${c}"/><path d="M30 18 h20 v22 h22 v20 h-22 v22 h-20 v-22 h-22 v-20 h22z" transform="translate(0,-10) scale(.9)" fill="#fff"/></g>`;
    case 'dovme':
      return frames(130, 200, 4, '#eee', acc) + frames(560, 210, 3, '#eee', acc) +
        `<g transform="translate(260,470)"><rect x="0" y="0" width="300" height="40" rx="14" fill="#111"/><rect x="230" y="-80" width="70" height="90" rx="14" fill="#111" transform="rotate(20 265 -35)"/><rect x="140" y="40" width="20" height="80" fill="#555"/><ellipse cx="150" cy="128" rx="70" ry="12" fill="#444"/></g>
        <g transform="translate(640,320)"><line x1="0" y1="0" x2="60" y2="220" stroke="#888" stroke-width="5"/><path d="M-40 -10 q40 -40 80 0z" fill="${acc}"/><ellipse cx="0" cy="-8" rx="40" ry="10" fill="#FFF6D0" opacity=".8"/></g>
        <rect x="740" y="470" width="150" height="120" rx="6" fill="#333"/>${['#E63946', '#F4D35E', '#2A9D8F', '#457B9D', '#fff'].map((col, i) => `<rect x="${752 + i * 26}" y="448" width="16" height="24" rx="3" fill="${col}"/>`).join('')}`;
    case 'pet':
      return `<g transform="translate(160,440)"><rect x="0" y="0" width="300" height="20" rx="6" fill="#C9D2D8"/><rect x="20" y="20" width="16" height="130" fill="#8A9AA6"/><rect x="264" y="20" width="16" height="130" fill="#8A9AA6"/>
        <g transform="translate(110,-62)"><ellipse cx="40" cy="44" rx="60" ry="30" fill="#D9A066"/><circle cx="-14" cy="20" r="26" fill="#D9A066"/><path d="M-30 4 l-10 -24 l20 10z M0 0 l10 -24 l6 22z" fill="#B07D48"/><circle cx="-22" cy="16" r="4" fill="#222"/><path d="M96 40 q30 -20 20 -40" stroke="#D9A066" stroke-width="10" fill="none" stroke-linecap="round"/></g></g>
        <rect x="560" y="330" width="330" height="200" rx="10" fill="#fff" stroke="${cd}" stroke-width="5"/><rect x="580" y="350" width="140" height="160" rx="6" fill="${acc}" opacity=".25"/><rect x="730" y="350" width="140" height="160" rx="6" fill="${acc}" opacity=".25"/>
        <g transform="translate(600,190)">${[0, 1, 2].map(i => `<g transform="translate(${i * 90},0)"><circle cx="30" cy="40" r="16" fill="${c}"/><circle cx="12" cy="16" r="8" fill="${c}"/><circle cx="30" cy="8" r="8" fill="${c}"/><circle cx="48" cy="16" r="8" fill="${c}"/></g>`).join('')}</g>
        <rect x="140" y="200" width="300" height="120" rx="8" fill="#fff" stroke="${cd}" stroke-width="5"/><text x="290" y="270" text-anchor="middle" font-size="30" font-weight="800" fill="${cd}">Aşı takvimi</text>`;
    case 'oto':
      return `<rect x="0" y="120" width="960" height="40" fill="${cd}"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${60 + i * 160}" y="160" width="10" height="300" fill="#9aa"/>`).join('')}
        <g transform="translate(200,360)"><path d="M0 180 q0 -60 70 -70 l90 -60 q40 -20 120 -20 l120 0 q50 0 90 40 l50 40 q60 10 60 70 v30 h-600z" fill="${acc}"/><path d="M180 40 l60 -40 h120 l60 40z" fill="#BFD7E6"/>
        <circle cx="130" cy="210" r="46" fill="#222"/><circle cx="130" cy="210" r="20" fill="#aaa"/><circle cx="470" cy="210" r="46" fill="#222"/><circle cx="470" cy="210" r="20" fill="#aaa"/></g>
        ${Array.from({ length: 26 }, (_, i) => `<circle cx="${210 + (i * 97) % 560}" cy="${360 + (i * 53) % 120}" r="${10 + (i % 4) * 5}" fill="#fff" opacity=".85"/>`).join('')}
        <path d="M880 200 q-40 120 -120 200" stroke="#333" stroke-width="8" fill="none"/><rect x="740" y="390" width="40" height="20" rx="4" fill="#E63946"/>`;
    case 'cicek': {
      const bucket = (x, y, c) => `<rect x="${x}" y="${y}" width="70" height="70" rx="6" fill="#B0BEC5"/>${[0, 1, 2, 3, 4].map((i) => `<line x1="${x + 10 + i * 12}" y1="${y}" x2="${x + 6 + i * 14}" y2="${y - 60}" stroke="#2E7D32" stroke-width="4"/><circle cx="${x + 6 + i * 14}" cy="${y - 66}" r="14" fill="${c}"/>`).join('')}`;
      const cols = ['#E53935', '#F06292', '#FFCA28', '#FFFFFF', '#AB47BC', '#FF7043'];
      return `<rect x="100" y="300" width="760" height="14" fill="#8B6B4E"/>${cols.map((c, i) => bucket(120 + i * 120, 230, c)).join('')}
        <rect x="100" y="420" width="760" height="14" fill="#8B6B4E"/>${cols.slice().reverse().map((c, i) => bucket(120 + i * 120, 350, c)).join('')}
        <rect x="560" y="500" width="320" height="120" rx="8" fill="${c}"/><rect x="560" y="490" width="320" height="16" fill="${cd}"/>
        <g transform="translate(640,470)"><path d="M0 0 L30 -60 L60 0Z" fill="#E9D8C3"/>${[0, 1, 2].map((i) => `<circle cx="${14 + i * 16}" cy="-64" r="13" fill="#C8102E"/>`).join('')}</g>
        <g transform="translate(200,520)"><rect width="60" height="90" rx="8" fill="${acc}"/><path d="M30 0 q-30 -60 -10 -110 M30 0 q20 -70 40 -100" stroke="#2E7D32" stroke-width="6" fill="none"/></g>`;
    }
    case 'ders': {
      const music = /müzik|nota/i.test(s.name);
      const board = `<rect x="200" y="180" width="560" height="220" rx="6" fill="${music ? '#fff' : '#2F4F4F'}" stroke="#8B6B4E" stroke-width="10"/>` +
        (music ? [0, 1, 2, 3, 4].map(i => `<line x1="230" y1="${230 + i * 14}" x2="730" y2="${230 + i * 14}" stroke="#333" stroke-width="2"/>`).join('') + [0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${290 + i * 70}" cy="${236 + (i % 3) * 14}" rx="10" ry="7" fill="#222"/><line x1="${300 + i * 70}" y1="${236 + (i % 3) * 14}" x2="${300 + i * 70}" y2="${196 + (i % 3) * 14}" stroke="#222" stroke-width="3"/>`).join('') + `<text x="480" y="360" text-anchor="middle" font-size="30" fill="${cd}">Do Re Mi Fa Sol</text>`
          : `<text x="240" y="250" font-size="34" fill="#fff" font-family="Comic Sans MS, cursive">x² + 5x + 6 = 0</text><text x="240" y="310" font-size="34" fill="#fff" font-family="Comic Sans MS, cursive">(x+2)(x+3) = 0</text><text x="240" y="370" font-size="28" fill="#F4D35E" font-family="Comic Sans MS, cursive">x = −2 , x = −3</text>`);
      const desks = [140, 400, 660].map(x => `<rect x="${x}" y="540" width="160" height="16" fill="#B08968"/><rect x="${x + 10}" y="556" width="10" height="80" fill="#7F5539"/><rect x="${x + 140}" y="556" width="10" height="80" fill="#7F5539"/><rect x="${x + 50}" y="590" width="60" height="12" rx="4" fill="${c}"/><rect x="${x + 50}" y="530" width="40" height="10" fill="#fff"/>`).join('');
      const piano = music ? `<g transform="translate(780,430)"><rect width="150" height="130" rx="6" fill="#1b1b1b"/><rect y="60" width="150" height="20" fill="#fff"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${8 + i * 16}" y="60" width="8" height="12" fill="#111"/>`).join('')}</g>` : '';
      return board + desks + piano;
    }
  }
  return '';
}

(async () => {
  const br = await chromium.launch();
  const pg = await br.newPage({ viewport: { width: 960, height: 720 } });
  const counters = {};
  for (const s of shops) {
    const list = PAL[s.cat];
    counters[s.cat] = (counters[s.cat] || 0);
    const p = list[counters[s.cat]++ % list.length];
    for (const [i, svg] of [[1, front(s, p)], [2, interior(s, p)]]) {
      await pg.setContent(`<html><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720" font-family="DejaVu Sans, Arial, sans-serif">${svg}</svg></body></html>`);
      await pg.screenshot({ path: path.join(outDir, `${s.slug}-${i}.jpg`), type: 'jpeg', quality: 82 });
    }
  }
  await br.close();
  console.log(shops.length * 2, 'görsel yazıldı');
})();
