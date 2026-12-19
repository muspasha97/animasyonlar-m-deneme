"""Referanslı film: tarif (JSON) → çizimler (Commons fotoğrafı + FLUX.2 klein), derinlik haritaları, ses olayları.

  python3 scripts/referans_film.py gorsel <tarif.json> <klasor>   # eksik görselleri üretir (var olanı atlar)
  python3 scripts/referans_film.py ses <tarif.json> <meta.json>   # ses.py için EV / MUSIC
Ortam (gorsel): TELEGRAM_TOKEN (köprü anahtarı buradan türetilir).
"""
import base64
import io
import json
import os
import random
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'film-fabrikasi/1.0'}


def al(url, veri=None, bas=None):
    for dene in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=veri, headers={**UA, **(bas or {})}), timeout=300) as r:
                return r.read()
        except urllib.error.HTTPError as h:
            if h.code not in (429, 500, 502, 503) or dene == 4:
                raise RuntimeError(f'HTTP {h.code}: {h.read()[:300]!r}')
            time.sleep(20 * (dene + 1))


def fotograf(baslik, atif):
    """Wikimedia Commons fotoğrafı: 504 px'e küçültülmüş JPEG (model sınırı) + atıf satırı."""
    from PIL import Image
    q = urllib.parse.urlencode({'action': 'query', 'titles': baslik, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata',
                                'iiurlwidth': 1280, 'format': 'json'})
    i = next(iter(json.loads(al('https://commons.wikimedia.org/w/api.php?' + q))['query']['pages'].values()))['imageinfo'][0]
    m = i.get('extmetadata', {})
    import re
    sanatci = re.sub(r'<[^>]+>', '', m.get('Artist', {}).get('value', '?')).strip()
    atif.append(f'{baslik[5:]} — {sanatci[:80]} — {m.get("LicenseShortName", {}).get("value", "?")}')
    im = Image.open(io.BytesIO(al(i.get('thumburl') or i['url']))).convert('RGB')
    im.thumbnail((504, 504))
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=92)
    return b.getvalue()


def gorsel(tarif, klasor):
    from PIL import Image
    from gorsel import KOPRU_URL, anahtar, derinlik
    os.makedirs(klasor, exist_ok=True)
    atif, fotolar = [], {}
    for k, baslik in (tarif.get('kaynaklar') or {}).items():
        fotolar[k] = fotograf(baslik, atif)
        time.sleep(2)
    open(os.path.join(klasor, 'atif.txt'), 'w', encoding='utf-8').write('\n'.join(atif) + '\n')
    def kucuk(yol):
        im = Image.open(yol).convert('RGB')
        im.thumbnail((504, 504))
        b = io.BytesIO()
        im.save(b, 'JPEG', quality=92)
        return b.getvalue()

    for n, (ad, g) in enumerate(tarif['gorseller'].items()):
        yol = os.path.join(klasor, ad + '.jpg')
        yenile = ad in (tarif.get('yenile') or [])      # yalnız bu çizimler (kota tasarrufu) baştan üretilir
        if yenile or not os.path.isfile(yol):
            for eski in (yol, os.path.join(klasor, ad + '-d.png')):
                if yenile and os.path.isfile(eski):
                    os.remove(eski)
            # ref: Commons kaynağı ("vlahovic") ya da önceden üretilen çizim ("@kafe1": düzenleme / aynı sahnenin sonraki kareleri)
            refler = [kucuk(os.path.join(klasor, r[1:] + '.jpg')) if r.startswith('@') else fotolar[r] for r in g.get('ref', [])]
            veri = {'model': g.get('model', 'flux-2-klein-4b'), 'prompt': f'{g["istem"]}, {tarif["stil"]}', 'gen': g.get('gen', 1344), 'yuk': g.get('yuk', 768),
                    'tohum': g.get('tohum', 7 + n), 'resimler': [base64.b64encode(r).decode() for r in refler]}
            j = json.loads(al(KOPRU_URL + '/gorsel', json.dumps(veri).encode(),
                              {'content-type': 'application/json', 'x-gorsel-anahtar': anahtar()}))
            Image.open(io.BytesIO(base64.b64decode(j['image']))).convert('RGB').save(yol, quality=95)
            print('çizim', ad, flush=True)
        d = os.path.join(klasor, ad + '-d.png')
        if not os.path.isfile(d):
            derinlik(yol, d)


def ses(tarif, meta_yol):
    if tarif.get('ses'):   # tarifte hazır ses planı varsa olduğu gibi kullan
        s = tarif['ses']
        json.dump({'DUR': tarif['sure'], 'EV': s.get('ev', []), 'MUSIC': s.get('muzik', []), 'VO': s.get('vo', []),
                   'MIX': s.get('mix', {})}, open(meta_yol, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        return
    r = random.Random(5)
    sure = tarif['sure']
    ev = [{'t': 0, 'type': 'amb:kalabalik', 'd': sure, 'fade': 1.0, 'gain': 1.3},
          {'t': 0.5, 'type': 'duduk', 'd': 0.6, 'gain': 0.5}]
    muzik = []
    for c in tarif['cekimler']:
        t0, t1 = c['t']
        if t0 > 0:
            ev.append({'t': round(t0 - 0.18, 2), 'type': 'whoosh', 'd': 0.45, 'gain': 0.45})
        if c.get('gol'):
            g = c['gol']
            ev += [{'t': g - 0.55, 'type': 'thump', 'f': 90, 'gain': 1.0}, {'t': g - 0.08, 'type': 'kagit', 'd': 0.35, 'gain': 0.7},
                   {'t': g, 'type': 'sevinc', 'd': 4.2, 'gain': 1.2}]
    # tribün davulu ve beste (özgün ezgi)
    vurus = 60 / 118
    ilk = next((c['t'][0] for c in tarif['cekimler'] if c.get('beste')), sure - 8) + 0.1
    i, t = 0, ilk
    while t < sure - 0.6:
        muzik.append({'t': round(t, 3), 'inst': 'synth:kick', 'pitch': None, 'dur': 0.3, 'vel': 1.0 if i % 2 == 0 else 0.7})
        if i % 4 == 3:
            muzik.append({'t': round(t + vurus / 2, 3), 'inst': 'synth:kick', 'pitch': None, 'dur': 0.2, 'vel': 0.8})
        ev.append({'t': round(t, 3), 'type': 'clack', 'pitch': round(0.7 + 0.1 * r.random(), 2), 'gain': 0.3})
        i, t = i + 1, t + vurus
    ezgi = [('D4', 1), ('D4', 1), ('F4', 1), ('A4', 1), ('G4', 1.5), ('F4', .5), ('G4', 2),
            ('A4', 1), ('A4', 1), ('C5', 1), ('A4', 1), ('G4', 1), ('F4', 1), ('D4', 2)]
    t = ilk
    for nota, boy in ezgi:
        if t + boy * vurus > sure:
            break
        muzik.append({'t': round(t, 3), 'inst': 'synth:koro', 'pitch': nota, 'dur': round(boy * vurus * 0.92, 3), 'vel': 0.95})
        t += boy * vurus
    json.dump({'DUR': sure, 'EV': ev, 'MUSIC': muzik, 'MIX': {'muzik': 1.5, 'efekt': 1.0, 'ambiyans': 1.4, 'oda': 0.5}},
              open(meta_yol, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    komut, tarif_yol, hedef = sys.argv[1:4]
    tarif = json.load(open(tarif_yol, encoding='utf-8'))
    if komut == 'gorsel':
        gorsel(tarif, hedef)
    else:
        ses(tarif, hedef)
