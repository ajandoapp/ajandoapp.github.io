"""index.html'den işletme uygulamasının sayfasını (isletme/index.html) üretir."""
import re, sys
root = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/ajandoapp.github.io'
s = open(f'{root}/index.html', encoding='utf-8').read()
biz_desc = 'Berber, kuaför, güzellik salonu, klinik, stüdyo, çiçekçi ve her tür randevulu işletme için ücretsiz randevu, sipariş ve müşteri yönetimi.'
s = s.replace('<html lang="tr" class="loading">', '<html lang="tr" class="loading" data-app="isletme">')
s = re.sub(r'<title>(.*?)</title>', lambda m: f'<title>{m.group(1)} İşletme</title>', s, count=1)
s = re.sub(r'<meta name="description" content="[^"]*">',
           f'<meta name="description" content="{biz_desc}">', s, count=1)
# Paylaşım önizlemesi (Open Graph) ve kanonik adres işletme uygulamasına göre
s = s.replace('href="https://ajandoapp.github.io/"', 'href="https://ajandoapp.github.io/isletme/"')
s = s.replace('<meta property="og:url" content="https://ajandoapp.github.io/">', '<meta property="og:url" content="https://ajandoapp.github.io/isletme/">')
s = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="Ayırtsana İşletme: randevularını telefondan yönet">', s, count=1)
s = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{biz_desc}">', s, count=1)
s = s.replace('icons/icon-512.png">', 'icons/isletme-icon-512.png">')
s = s.replace('href="icons/icon-192.png"', 'href="../icons/isletme-icon-192.png"')
s = re.sub(r'href="(app\.css|manifest\.webmanifest)', r'href="../\1', s)
s = s.replace('href="../manifest.webmanifest', 'href="manifest.webmanifest')
s = re.sub(r'<a class="brand" href="#/" id="brand">(.*?)</a>', r'<a class="brand" href="#/berber" id="brand">\1 İşletme</a>', s, count=1)
s = re.sub(r'(<p class="mut" id="ver"[^>]*>)([^·<]*?) ·', r'\1\2 İşletme ·', s, count=1)
s = re.sub(r'<nav class="tabs" aria-label="Ana menü">.*?</nav>', '<nav class="tabs" aria-label="Ana menü" hidden></nav>', s, count=1, flags=re.S)
s = re.sub(r'src="(config\.js|izleme\.js|app\.js)', r'src="../\1', s)
open(f'{root}/isletme/index.html', 'w', encoding='utf-8').write(s)
print('isletme/index.html yazıldı')
