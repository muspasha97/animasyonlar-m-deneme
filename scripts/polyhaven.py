"""Poly Haven (CC0) varlıklarını film için indirir; render öncesi uret.sh çağırır.

  python scripts/polyhaven.py <film klasörü> <sunulan ortak klasörü>

Filmin index.html'inde geçen başvurular:
  'polyhaven:<id>'        model (glTF 1k)        → <ortak>/ph/<id>/<id>_1k.gltf (+ bin, dokular)
  hdri: '<id>'            HDRI ışık (1k .hdr)     → <ortak>/ph/hdri/<id>_1k.hdr
                          ve manzara (tonemapped) → <ortak>/ph/hdri/<id>.jpg (4096 px)
  doku: '<id>' / *Doku: '<id>'  yüzey dokusu (1k) → <ortak>/ph/doku/<id>/{diff,nor_gl,arm}.jpg
İndirilenler PH_ONBELLEK (varsayılan ~/.cache/polyhaven) altında saklanır; Actions önbelleği bunu korur.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request

API = 'https://api.polyhaven.com'
ONB = os.path.expanduser(os.environ.get('PH_ONBELLEK', '~/.cache/polyhaven'))
UA = {'User-Agent': 'animasyon-fabrikasi/1.0'}


def al(url, hedef):
    if os.path.exists(hedef) and os.path.getsize(hedef) > 0:
        return hedef
    os.makedirs(os.path.dirname(hedef), exist_ok=True)
    for bekle in (0, 5, 20):
        time.sleep(bekle)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as y, open(hedef + '.part', 'wb') as f:
                shutil.copyfileobj(y, f, 1 << 20)
            os.replace(hedef + '.part', hedef)
            return hedef
        except Exception as e:  # ağ hatası: yeniden dene
            hata = e
    raise SystemExit(f'indirilemedi: {url} ({hata})')


def dosyalar(kimlik):
    yol = os.path.join(ONB, 'api', kimlik + '.json')
    if not os.path.exists(yol):
        al(f'{API}/files/{kimlik}', yol)
    j = json.load(open(yol, encoding='utf-8'))
    if not isinstance(j, dict) or not j:
        os.remove(yol)
        raise SystemExit(f'Poly Haven: "{kimlik}" bulunamadı (ortak/varlik/polyhaven.json katalogundaki kimliklerden biri olmalı)')
    return j


def model(kimlik, ortak):
    j = dosyalar(kimlik)
    if 'gltf' not in j:
        raise SystemExit(f'Poly Haven: "{kimlik}" bir model değil')
    g = j['gltf'].get('1k') or next(iter(j['gltf'].values()))
    g = g['gltf']
    hedef = os.path.join(ortak, 'ph', kimlik)
    os.makedirs(hedef, exist_ok=True)
    ana = os.path.basename(g['url'])
    shutil.copy(al(g['url'], os.path.join(ONB, 'model', kimlik, ana)), os.path.join(hedef, ana))
    for yer, d in g.get('include', {}).items():
        k = os.path.join(hedef, yer)
        os.makedirs(os.path.dirname(k), exist_ok=True)
        shutil.copy(al(d['url'], os.path.join(ONB, 'model', kimlik, yer)), k)
    print('model', kimlik, ana)


def hdri(kimlik, ortak):
    j = dosyalar(kimlik)
    if 'hdri' not in j:
        raise SystemExit(f'Poly Haven: "{kimlik}" bir HDRI değil')
    hedef = os.path.join(ortak, 'ph', 'hdri')
    os.makedirs(hedef, exist_ok=True)
    shutil.copy(al(j['hdri']['1k']['hdr']['url'], os.path.join(ONB, 'hdri', kimlik + '_1k.hdr')), os.path.join(hedef, kimlik + '_1k.hdr'))
    jpg = os.path.join(ONB, 'hdri', kimlik + '_4k.jpg')
    if not os.path.exists(jpg):
        ham = al(j['tonemapped']['url'], os.path.join(ONB, 'hdri', kimlik + '_ton.jpg'))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ham, '-vf', 'scale=4096:2048', '-q:v', '3', jpg], check=True)
    shutil.copy(jpg, os.path.join(hedef, kimlik + '.jpg'))
    print('hdri', kimlik)


def doku(kimlik, ortak):
    j = dosyalar(kimlik)
    hedef = os.path.join(ortak, 'ph', 'doku', kimlik)
    os.makedirs(hedef, exist_ok=True)
    for anahtar, ad in (('Diffuse', 'diff'), ('nor_gl', 'nor_gl'), ('arm', 'arm')):
        if anahtar not in j:
            continue
        d = j[anahtar]['1k'].get('jpg') or next(iter(j[anahtar]['1k'].values()))
        shutil.copy(al(d['url'], os.path.join(ONB, 'doku', kimlik, ad + '.jpg')), os.path.join(hedef, ad + '.jpg'))
    print('doku', kimlik)


def tara(metin):
    modeller = set(re.findall(r"""['"]polyhaven:([A-Za-z0-9_]+)['"]""", metin))
    hdriler = set(re.findall(r"""\bhdri\s*:\s*['"]([a-z0-9_]+)['"]""", metin))
    dokular = set(re.findall(r"""\b[a-zA-Z]*[dD]oku\s*:\s*['"]([a-z0-9_]+)['"]""", metin))
    return modeller, hdriler, dokular


if __name__ == '__main__':
    film, ortak = sys.argv[1], sys.argv[2]
    metin = open(os.path.join(film, 'index.html'), encoding='utf-8').read()
    m, h, d = tara(metin)
    if not (m or h or d):
        print('Poly Haven başvurusu yok')
        sys.exit(0)
    for k in sorted(m):
        model(k, ortak)
    for k in sorted(h):
        hdri(k, ortak)
    for k in sorted(d):
        doku(k, ortak)
    print('tamam', len(m), 'model,', len(h), 'hdri,', len(d), 'doku')
