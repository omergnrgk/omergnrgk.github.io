#!/bin/sh
# Her yayından önce çalıştırın: önbellek sürümlerini yeniler, version.json'u yazar, İngilizce sayfayı üretir.
# Tarayıcıda eski sayfa kalırsa sayfadaki küçük denetim version.json'a bakıp bir kez yeniler.
cd "$(dirname "$0")/.." || exit 1
V=$(date -u +%Y%m%d%H%M%S)
for f in index.html ambalaj.html 404.html gizlilik.html; do
  sed -i -E "s#\?v=[0-9]+\"#?v=$V\"#g; s#name=\"gs-build\" content=\"[0-9]+\"#name=\"gs-build\" content=\"$V\"#" "$f"
done
printf '{"v":"%s"}\n' "$V" > version.json
python3 tools/build-en.py >/dev/null
echo "sürüm $V"
