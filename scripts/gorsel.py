#!/usr/bin/env python3
"""Yapay zekâ görseli → 2.5B arka plan (Actions içinde, ücretsiz).

  python scripts/gorsel.py uret --istem "..." --cikti filmler/<id>/fon-arka.jpg [--tohum 7]
      Köprü Worker'ının /gorsel uç noktası (Cloudflare Workers AI, FLUX schnell, günlük ücretsiz kota).
      Anahtar TELEGRAM_TOKEN'dan türetilir (worker.js ile aynı); yeni sır gerekmez. KOPRU_URL ortamdan.
  python scripts/gorsel.py derinlik --resim fon-arka.jpg --cikti fon-arka-d.png
      Depth Anything V2 Small (Apache-2.0, ONNX, CPU). Çıktı: 8 bit gri, beyaz = yakın.
  python scripts/gorsel.py film --film filmler/<id>
      index.html'deki her `tur: 'fon'` nesnesinde `istem` varsa ve `resim` dosyası yoksa üretir, derinliğini çıkarır.

Gereken paketler: numpy, pillow, onnxruntime (derinlik için; yoksa kurulur).
"""
import argparse
import base64
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request

KOPRU_URL = os.environ.get('KOPRU_URL', 'https://film-kopru.muspasha97.workers.dev').rstrip('/')
MODEL_URL = 'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx'
MODEL_YOL = os.path.expanduser('~/.cache/derinlik/depth-anything-v2-small.onnx')


def anahtar():
    tok = os.environ.get('TELEGRAM_TOKEN', '')
    if not tok:
        sys.exit('TELEGRAM_TOKEN yok: görsel anahtarı türetilemiyor')
    return hashlib.sha256(('film-gorsel:' + tok).encode()).hexdigest()[:48]


def uret(istem, cikti, tohum=None, en_boy=16 / 9):
    from PIL import Image
    veri = {'prompt': istem, 'adim': 6}
    if tohum is not None:
        veri['tohum'] = int(tohum)
    r = urllib.request.Request(f'{KOPRU_URL}/gorsel', data=json.dumps(veri).encode(),
                               headers={'Content-Type': 'application/json', 'x-gorsel-anahtar': anahtar(), 'User-Agent': 'film-gorsel'})
    try:
        with urllib.request.urlopen(r, timeout=180) as y:
            j = json.loads(y.read().decode())
    except urllib.error.HTTPError as h:
        sys.exit(f'görsel üretilemedi: HTTP {h.code} {h.read()[:300]!r}')
    if not j.get('image'):
        sys.exit(f'görsel üretilemedi: {str(j)[:300]}')
    im = Image.open(io.BytesIO(base64.b64decode(j['image']))).convert('RGB')
    # 16:9'a kırp (FLUX kare verir): ortadan, ufuk genelde ortada
    w, h = im.size
    if w / h > en_boy:
        nw = int(h * en_boy); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = int(w / en_boy); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    os.makedirs(os.path.dirname(os.path.abspath(cikti)), exist_ok=True)
    im.save(cikti, quality=92)
    print('görsel:', cikti, im.size)


def model():
    if not os.path.isfile(MODEL_YOL):
        os.makedirs(os.path.dirname(MODEL_YOL), exist_ok=True)
        print('derinlik modeli indiriliyor…')
        urllib.request.urlretrieve(MODEL_URL, MODEL_YOL)
    try:
        import onnxruntime  # noqa: F401
    except ImportError:
        subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'onnxruntime'], check=True)
    import onnxruntime as ort
    return ort.InferenceSession(MODEL_YOL, providers=['CPUExecutionProvider'])


def derinlik(resim, cikti):
    import numpy as np
    from PIL import Image, ImageFilter
    s = model()
    im = Image.open(resim).convert('RGB')
    W, H = im.size
    boy = 518
    x = np.asarray(im.resize((boy, boy), Image.BICUBIC), dtype=np.float32) / 255.0
    x = (x - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)
    x = x.transpose(2, 0, 1)[None]
    d = s.run(None, {s.get_inputs()[0].name: x})[0].squeeze().astype(np.float32)   # ters derinlik: büyük = yakın
    lo, hi = np.percentile(d, 1), np.percentile(d, 99)
    d = np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1)
    dm = Image.fromarray((d * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(2))
    dm.save(cikti)
    print('derinlik:', cikti, dm.size)


def film(klasor):
    """index.html'deki fon nesnelerini bulur; istem varsa ve dosya yoksa üretir."""
    html = open(os.path.join(klasor, 'index.html'), encoding='utf-8').read()
    for m in re.finditer(r"\{[^{}]*tur:\s*['\"]fon['\"][^{}]*\}", html):
        blok = m.group(0)
        al = lambda ad: (re.search(ad + r":\s*(['\"])(.*?)\1", blok) or [None, None, None])[2]
        istem, resim, der = al('istem'), al('resim'), al('derinlik')
        tohum = re.search(r'tohum:\s*(\d+)', blok)
        if not resim:
            continue
        yr = os.path.join(klasor, resim)
        if not os.path.isfile(yr):
            if not istem:
                print(f'uyarı: {resim} yok ve istem verilmemiş'); continue
            uret(istem, yr, int(tohum.group(1)) if tohum else None)
        if der and not os.path.isfile(os.path.join(klasor, der)):
            derinlik(yr, os.path.join(klasor, der))


def main():
    a = argparse.ArgumentParser()
    a.add_argument('islem', choices=['uret', 'derinlik', 'film'])
    a.add_argument('--istem'); a.add_argument('--cikti'); a.add_argument('--resim'); a.add_argument('--film'); a.add_argument('--tohum', type=int)
    g = a.parse_args()
    if g.islem == 'uret':
        uret(g.istem, g.cikti, g.tohum)
    elif g.islem == 'derinlik':
        derinlik(g.resim, g.cikti)
    else:
        film(g.film)


if __name__ == '__main__':
    main()
