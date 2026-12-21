#!/usr/bin/env python3
"""index.html'den İngilizce sürüm (en.html) üretir. Ana sayfa metni değişince yeniden çalıştırın:
   python3 tools/build-en.py
Metinler js/main.js içindeki EN sözlüğünden alınır; arama motorları İngilizce sayfayı ayrı adreste görür."""
import json, re, subprocess, pathlib
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://omergnrgk.github.io/'
main = (ROOT / 'js/main.js').read_text(encoding='utf-8')
m = re.search(r'const EN = (\{.*?\n  \});', main, re.S)
EN = json.loads(subprocess.check_output(['node', '-e', f'process.stdout.write(JSON.stringify({m.group(1)}))']))

html = (ROOT / 'index.html').read_text(encoding='utf-8')
soup = BeautifulSoup(html, 'html.parser')
TR = {}
for el in soup.select('[data-i18n]'):
    k = el['data-i18n']; TR[k] = el.get_text()
    if k in EN: el.string = EN[k]
for el in soup.select('[data-i18n-alt]'):
    k = el['data-i18n-alt']; TR[k] = el.get('alt', '')
    if k in EN: el['alt'] = EN[k]

soup.html['lang'] = 'en'
T = 'Günergök Studio | Ömer Faruk Günergök — Graphic design'
D = 'Günergök Studio: the graphic design studio of Ömer Faruk Günergök. Brand identity, packaging, web design and social media design.'
soup.title.string = T
soup.find('meta', attrs={'name': 'description'})['content'] = D
soup.find('meta', attrs={'property': 'og:title'})['content'] = T
soup.find('meta', attrs={'property': 'og:description'})['content'] = D
soup.find('meta', attrs={'property': 'og:url'})['content'] = SITE + 'en.html'
soup.find('meta', attrs={'property': 'og:locale'})['content'] = 'en_US'
soup.find('meta', attrs={'property': 'og:locale:alternate'})['content'] = 'tr_TR'
soup.find('link', attrs={'rel': 'canonical'})['href'] = SITE + 'en.html'

# Türkçe metinler sayfaya gömülür: dil butonu sayfa içinde Türkçeye geçebilsin
first_script = soup.find('script', src=re.compile(r'js/main\.js'))
tag = soup.new_tag('script'); tag.string = 'window.__TR = ' + json.dumps(TR, ensure_ascii=False) + ';'
first_script.insert_before(tag); first_script.insert_before('\n')

out = '<!DOCTYPE html>\n<!-- OTOMATİK ÜRETİLDİ: tools/build-en.py — elle düzenlemeyin -->\n' + str(soup).replace('<!DOCTYPE html>\n', '', 1)
(ROOT / 'en.html').write_text(out, encoding='utf-8')
print('en.html yazıldı:', len(EN), 'çeviri,', len(TR), 'öğe')

# ---- ambalaj.html → ambalaj-en.html (aynı yöntem)
html = (ROOT / 'ambalaj.html').read_text(encoding='utf-8')
soup = BeautifulSoup(html, 'html.parser')
TR = {}
for el in soup.select('[data-i18n]'):
    k = el['data-i18n']; TR[k] = el.get_text()
    if k in EN: el.string = EN[k]
for el in soup.select('[data-i18n-alt]'):
    k = el['data-i18n-alt']; TR[k] = el.get('alt', '')
    if k in EN: el['alt'] = EN[k]
soup.html['lang'] = 'en'
T = 'tiny — Nomad product series · 3D packaging · Günergök Studio'
D = 'Three boxes for chocolate, a portable speaker and a thermos cup; inspect them in 3D from every side and see how they unfold.'
soup.title.string = T
soup.find('meta', attrs={'name': 'description'})['content'] = D
soup.find('meta', attrs={'property': 'og:title'})['content'] = T
soup.find('meta', attrs={'property': 'og:description'})['content'] = D
soup.find('meta', attrs={'property': 'og:url'})['content'] = SITE + 'ambalaj-en.html'
soup.find('meta', attrs={'property': 'og:locale'})['content'] = 'en_US'
soup.find('meta', attrs={'property': 'og:locale:alternate'})['content'] = 'tr_TR'
soup.find('link', attrs={'rel': 'canonical'})['href'] = SITE + 'ambalaj-en.html'
# İngilizce sayfadan ana sayfaya giden bağlantılar İngilizce ana sayfaya
for a in soup.select('a[href]'):
    h = a['href']
    if h == 'index.html' or h.startswith('index.html#'): a['href'] = 'en.html' + h[len('index.html'):]
first_script = soup.find('script', src=re.compile(r'js/main\.js'))
tag = soup.new_tag('script'); tag.string = 'window.__TR = ' + json.dumps(TR, ensure_ascii=False) + ';'
first_script.insert_before(tag); first_script.insert_before('\n')
out = '<!DOCTYPE html>\n<!-- OTOMATİK ÜRETİLDİ: tools/build-en.py — elle düzenlemeyin -->\n' + str(soup).replace('<!DOCTYPE html>\n', '', 1)
(ROOT / 'ambalaj-en.html').write_text(out, encoding='utf-8')
print('ambalaj-en.html yazıldı')

# en.html içindeki ambalaj bağlantısı İngilizce sayfaya
p = ROOT / 'en.html'; t = p.read_text(encoding='utf-8')
p.write_text(t.replace('href="ambalaj.html"', 'href="ambalaj-en.html"'), encoding='utf-8')
