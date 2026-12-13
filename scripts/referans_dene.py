"""Deney: Wikimedia Commons fotoğrafı + FLUX.2 klein (Cloudflare Workers AI, ücretsiz kota) → çizim.

Ortam: TELEGRAM_TOKEN (köprü anahtarı buradan türetilir). Çıktı: cikti/*.jpg, cikti/atif.txt
"""
import base64
import io
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

from PIL import Image

UA = {'User-Agent': 'film-fabrikasi/1.0'}
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gorsel import KOPRU_URL, anahtar  # noqa: E402  (köprünün Workers AI bağlantısı)
OUT = 'cikti'
os.makedirs(OUT, exist_ok=True)

FOTO = {
    'stad_pano': 'File:Vodafone Park Panorama.jpg',
    'stad_mac': 'File:Vodafone Park, Liverpool vs. Chelsea, UEFA Super Cup 2019-08-14.jpg',
    'vlahovic': 'File:Dušan Vlahović 20261002 (1) (cropped).JPG',
    'trossard': 'File:Leandro Trossard 2022.jpg',
    'orkun': 'File:Orkun Kökçü 20260121 (2) - cropped version.jpg',
}
STIL = ('hand-drawn urban sketch illustration, confident black ink line work and loose watercolor washes on warm paper, '
        'rich colors, high detail, clean composition, no text, no watermark, no logos')
ISLER = [
    ('stadyum', ['stad_pano', 'stad_mac'], f'Redraw this exact stadium seen from inside at night, keep its roof structure, stand shapes and floodlights recognizable, '
     f'stands packed with fans waving black and white flags, green pitch, {STIL}', 1024, 576),
    ('vlahovic', ['vlahovic'], f'Draw a portrait of the same man from the reference, keep his face shape, hair, beard and features faithful, '
     f'wearing a plain black football shirt, celebrating a goal, chest-up, night stadium behind, {STIL}', 768, 768),
    ('trossard', ['trossard'], f'Draw a portrait of the same man from the reference, keep his face shape, hair, beard and features faithful, '
     f'wearing a plain black football shirt, celebrating a goal, chest-up, night stadium behind, {STIL}', 768, 768),
    ('orkun', ['orkun'], f'Draw a portrait of the same man from the reference, keep his face shape, hair, beard and features faithful, '
     f'wearing a plain black football shirt, celebrating a goal, chest-up, night stadium behind, {STIL}', 768, 768),
    ('ucu', ['vlahovic', 'trossard', 'orkun'], f'Three footballers in plain black shirts hugging and celebrating together: the man from image 0 on the left, '
     f'the man from image 1 in the middle, the man from image 2 on the right, keep each face faithful to its reference, waist-up, '
     f'crowded night stadium with red flares behind, {STIL}', 1024, 576),
]


def al(url, veri=None, bas=None):
    with urllib.request.urlopen(urllib.request.Request(url, data=veri, headers={**UA, **(bas or {})}), timeout=240) as r:
        return r.read(), r.headers.get_content_type()


def fotograf(anahtar):
    ad = FOTO[anahtar]
    q = urllib.parse.urlencode({'action': 'query', 'titles': ad, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata',
                                'iiurlwidth': 1280, 'format': 'json'})
    j = json.loads(al('https://commons.wikimedia.org/w/api.php?' + q)[0])
    i = next(iter(j['query']['pages'].values()))['imageinfo'][0]
    m = i.get('extmetadata', {})
    sanatci = m.get('Artist', {}).get('value', '?')
    lisans = m.get('LicenseShortName', {}).get('value', '?')
    with open(os.path.join(OUT, 'atif.txt'), 'a', encoding='utf-8') as f:
        f.write(f'{ad} | {lisans} | {sanatci}\n')
    for dene in range(4):
        try:
            veri = al(i.get('thumburl') or i['url'])[0]
            break
        except urllib.error.HTTPError as h:
            print(anahtar, 'indirme', h.code)
            time.sleep(20 * (dene + 1))
    else:
        raise RuntimeError('indirilemedi ' + ad)
    im = Image.open(io.BytesIO(veri)).convert('RGB')
    im.thumbnail((504, 504))                       # model sınırı: 512'den küçük
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=92)
    print(anahtar, im.size, lisans)
    return b.getvalue()


def ciz(model, istem, resimler, gen, yuk):
    veri = {'model': model, 'prompt': istem, 'gen': gen, 'yuk': yuk, 'tohum': 7,
            'resimler': [base64.b64encode(r).decode() for r in resimler]}
    govde = al(KOPRU_URL + '/gorsel', json.dumps(veri).encode(),
               {'content-type': 'application/json', 'x-gorsel-anahtar': anahtar()})[0]
    return base64.b64decode(json.loads(govde)['image'])


def main():
    fotolar = {k: fotograf(k) for k in FOTO}
    for ad, refler, istem, gen, yuk in ISLER:
        modeller = ['flux-2-klein-4b'] + (['flux-2-klein-9b'] if ad in ('stadyum', 'ucu') else [])
        for model in modeller:
            t0 = time.time()
            try:
                veri = ciz(model, istem, [fotolar[r] for r in refler], gen, yuk)
                Image.open(io.BytesIO(veri)).convert('RGB').save(os.path.join(OUT, f'{ad}_{model[-2:]}.jpg'), quality=93)
                print(ad, model, 'tamam', round(time.time() - t0, 1), 'sn')
            except urllib.error.HTTPError as h:
                print(ad, model, 'HTTP', h.code, h.read()[:300])
            except Exception as e:
                print(ad, model, type(e).__name__, str(e)[:200])


main()
