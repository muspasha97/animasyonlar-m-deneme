#!/usr/bin/env python3
"""FILM.fonts içindeki Google Fonts ailelerini indirir, <film>/_fontlar/fonts.css yazar (her zaman; boş olabilir).

  python scripts/fontlar.py lib/films/<id>
Render sırasında internet yok; fontlar render'dan önce burada yerel dosyaya alınır.
"""
import os
import re
import sys
import urllib.parse
import urllib.request

klasor = sys.argv[1]
hedef = os.path.join(klasor, '_fontlar')
os.makedirs(hedef, exist_ok=True)
kaynak = ''
for ad in ('index.html', 'film.js', 'film2.js'):
    yol = os.path.join(klasor, ad)
    if os.path.isfile(yol):
        kaynak += open(yol, encoding='utf-8').read()

m = re.search(r'fonts\s*:\s*\[([^\]]*)\]', kaynak)
aileler = re.findall(r'["\']([^"\']{2,60})["\']', m.group(1)) if m else []
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'


def al(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


css_toplam, rapor = [], []
for aile in aileler[:6]:
    q = urllib.parse.quote(aile)
    css = None
    for eksen in (':ital,wght@0,400;0,500;0,600;0,700;1,400', ':wght@400;500;600;700', ':wght@400;700', ''):
        try:
            css = al(f'https://fonts.googleapis.com/css2?family={q}{eksen}&subset=latin-ext&display=block').decode('utf-8')
            break
        except Exception:
            continue
    if not css:
        rapor.append(f'BULUNAMADI: {aile}')
        continue
    sayac = 0

    def yerel(mt):
        global sayac
        url = mt.group(1)
        dosya = re.sub(r'[^A-Za-z0-9]', '', aile) + f'_{len(os.listdir(hedef))}.woff2'
        open(os.path.join(hedef, dosya), 'wb').write(al(url))
        return f'url({dosya})'

    css = re.sub(r'url\((https://[^)]+)\)', yerel, css)
    css_toplam.append(f'/* {aile} — Google Fonts (OFL/Apache) */\n' + css)
    rapor.append(f'indirildi: {aile}')

with open(os.path.join(hedef, 'fonts.css'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(css_toplam) or '/* FILM.fonts boş */\n')
print('; '.join(rapor) or 'Google Fonts istenmedi')
