# Geliştirme araçları

- `sayfa-uret.mjs`: Google'da çıkan işletme sayfalarını üretir (GitHub Actions çalıştırır).
- `isletme_sayfa.py`: `index.html`'den `isletme/index.html`'i üretir. Her sürümde çalıştır.
- `sql/`: veritabanı eklerinin yorumlu kaynakları. `kurulum/N.txt` bunların yorumsuz halidir.
- `test/`: yerel test düzeneği.
  1. Postgres 16'yı 54329 portunda başlat, `t` veritabanına sırayla `test/stub.sql`, `kurulum/1-3.txt`, `kurulum/hepsi.txt` ve yeni ekleri uygula.
  2. `sh test/site.sh` sitenin kopyasını yerel API'ye bağlar; `python3 test/api.py site 8787` yerel Supabase taklidini açar.
  3. `node test/e2e.js` uçtan uca testi koşar.
