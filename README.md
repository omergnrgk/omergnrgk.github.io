# Günergök Studio

Grafik tasarım stüdyosu — marka kimliği, ambalaj, web tasarım ve kodlama, sosyal medya tasarımı.

Site: https://omergnrgk.github.io

## Yapı

- `index.html` — ana sayfa (açılış, yılan, çalışmalar, hizmetler, hakkımda, iletişim)
- `ambalaj.html` — tiny / Nomad ürün serisi, 3D ambalajlar
- `gizlilik.html` — gizlilik ve KVKK aydınlatma metni
- `en.html` — ana sayfanın İngilizce sürümü (OTOMATİK: ana sayfa metni değişince `python3 tools/build-en.py` çalıştırın)
- `404.html` — sayfa bulunamadı (noktalı 404)
- `js/snake.js` — logodaki yılan (dolaşma, oyun, duvarlar)
- `js/cursor.js` — tasarım masası imleci ve blok çizme
- `js/blocks.js` — klasörler, blok efektleri, hizmet ikonları, sorular
- `js/scene.js`, `js/acilim.js` — 3D kutular ve kutu açılımları
- `js/intro.js` — açılış (logodaki yılan uzar, göz kırpar)
- `js/dots.js` — 404 sayfasındaki nokta efekti
- `fonts/` — Sofia Sans Condensed ve Spline Sans Mono, site içinden sunulur (SIL Open Font License)
- `vendor/` — GSAP 3.12.5 ve three.js r160, site içinden sunulur (dış sunucuya istek yok)

Yerelde denemek için VS Code + Live Server ile açın (3D sayfası `file://` ile çalışmaz).

## Telif

© 2026 Ömer Faruk Günergök — Günergök Studio. Tüm hakları saklıdır.

Bu depodaki tasarımlar, görseller, logo ve metinler izinsiz kopyalanamaz, çoğaltılamaz ya da başka bir yerde kullanılamaz. Yazı tipleri kendi lisanslarına (SIL Open Font License) tabidir.

All rights reserved. The designs, images, logo and text in this repository may not be copied, reproduced or reused without permission.

## Warp Weft (şimdilik yayında değil)

Warp Weft oyun sunumu 9 Aralık 2026'da yayından kaldırıldı ama silinmedi. Tam hâli
`claude/arsiv-warp-weft` dalında duruyor (sayfa, görseller, `js/ww.js`, ana sayfadaki "00-5 Oyun tasarımı" klasörü).

Aynı sunumla tekrar yayınlamak için:

```
git fetch origin claude/arsiv-warp-weft
git checkout origin/claude/arsiv-warp-weft -- warp-weft.html js/ww.js img/ww img/warp-weft-disk.webp img/warp-weft-disk-k.webp img/warp-weft-motor.webp img/warp-weft-motor-k.webp img/warp-weft-uc.webp img/warp-weft-uc-k.webp img/og-warp-weft.jpg
```

Sonra arşiv dalındaki `index.html` içinden `<article class="acc-col" data-n="5">` bloğunu ana sayfadaki
klasörlerin sonuna geri ekleyin, `sitemap.xml`'e `warp-weft.html` satırını ekleyin, ana sayfa
açıklamasına "oyun tasarımı"nı geri yazın ve `python3 tools/build-en.py` çalıştırın. `robots.txt` içindeki `warp-weft` ve `ww` engel satırlarını da silin.
Stiller (`css/style.css`) ve İngilizce metinler (`js/main.js`) sitede bırakıldı.

## Yayınlama

Her değişiklikten sonra `sh tools/bump.sh` çalıştırın, sonra commit + push. Betik CSS/JS önbellek sürümlerini,
`version.json`'u ve İngilizce sayfayı (`en.html`) günceller. Ziyaretçinin tarayıcısı eski sayfayı önbellekten açarsa
sayfa `version.json`'a bakıp kendini bir kez yeniler.

## Kayıtlı aşamalar

- `claude/cikolata-kayit-1` — Nomad Çikolata 3D modelinin 11 Aralık 2026 aşaması (hologram 180°, PDF'ten alt yüz,
  ortalanmış logo, iç içe birleşim gölgesi, temizlenmiş kesim izleri; kağıt kalınlığı eklenmeden önce).
  Geri dönmek için: `git checkout origin/claude/cikolata-kayit-1 -- js/scene.js img/kutu/cikolata-*.webp`
