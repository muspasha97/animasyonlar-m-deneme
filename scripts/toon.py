"""Cycles katman EXR'ından çizgi film (cel) karesi.

Kullanım: python3 toon.py <exr_klasoru> <cikti_klasoru>
Katmanlar: Combined (ışıklı görüntü), DiffCol (yüzey rengi), Normal, Depth, IndexOB (nesne no).
Işık = görüntü / yüzey rengi; üç banda bölünür. Çizgiler nesne, derinlik ve yüzey yönü kırığından.
"""
import glob
import os
import sys

import cv2
import numpy as np
import OpenEXR

GEN, YUK = 1920, 1080
# ışık bantları (doğrusal ışık / yüzey rengi): gölge < T1 < orta < T2 < aydınlık
T1 = float(os.environ.get('TOON_T1', '0.2'))
T2 = float(os.environ.get('TOON_T2', '0.62'))


def katmanlar(yol):
    with OpenEXR.File(yol, separate_channels=True) as f:
        k = {}
        for parca in f.parts:
            for ad, kanal in parca.channels.items():
                k[ad] = np.asarray(kanal.pixels, dtype=np.float32)
    return k


def al(k, adlar, harfler):
    for a in adlar:
        anahtar = [n for n in k if a.lower() in n.lower()]
        if not anahtar:
            continue
        yig = []
        for h in harfler:
            es = [n for n in anahtar if n.split('.')[-1].upper() == h]
            if es:
                yig.append(k[es[0]])
        if len(yig) == len(harfler):
            return np.stack(yig, -1) if len(yig) > 1 else yig[0]
    raise KeyError(f'katman yok: {adlar} / {sorted(k)}')


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def yumusak(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def parlaklik(x):
    return x[..., 0] * 0.2126 + x[..., 1] * 0.7152 + x[..., 2] * 0.0722


def doygunluk(x, k):
    l = parlaklik(x)[..., None]
    return np.clip(l + (x - l) * k, 0, None)


def kare(yol, cikti):
    k = katmanlar(yol)
    c = al(k, ['Combined'], 'RGB')
    a = al(k, ['DiffCol', 'Diffuse Color', 'DiffuseColor'], 'RGB')
    n = al(k, ['Normal'], 'XYZ')
    z = al(k, ['Depth'], 'Z') if any(s.split('.')[-1] == 'Z' and 'depth' in s.lower() for s in k) else al(k, ['Depth'], 'V')
    try:
        idx = al(k, ['IndexOB', 'Object Index'], 'X')
    except KeyError:
        idx = al(k, ['IndexOB', 'Object Index'], 'V')
    yuzey = z < 1e8                                  # gökyüzü değil
    al_l = parlaklik(a)

    # ışık: gürültüyü kenar koruyarak yumuşat, sonra banda böl
    isik = parlaklik(c) / np.maximum(al_l, 0.03)
    lg = np.log2(np.clip(isik, 1e-3, 64)).astype(np.float32)
    lg = cv2.medianBlur(cv2.medianBlur(lg, 5), 5)
    lg = cv2.bilateralFilter(cv2.bilateralFilter(lg, 15, 0.9, 13), 15, 0.6, 13)
    b1 = yumusak(np.log2(T1) - 0.09, np.log2(T1) + 0.09, lg)
    b2 = yumusak(np.log2(T2) - 0.09, np.log2(T2) + 0.09, lg)

    # ışığın rengi (sıcak güneş / soğuk dolgu): geniş bulanık renk oranı
    oran = c / (a + 0.03)
    kucuk = cv2.resize(oran, (240, 135), interpolation=cv2.INTER_AREA)
    kucuk = cv2.GaussianBlur(kucuk, (0, 0), 6)
    ton = cv2.resize(kucuk, (c.shape[1], c.shape[0]), interpolation=cv2.INTER_LINEAR)
    ton = ton / np.maximum(parlaklik(ton)[..., None], 1e-4)
    ton = np.clip(1 + (ton - 1) * 0.5, 0.6, 1.45)

    taban = doygunluk(a, 1.32)
    golge = taban * np.array([0.52, 0.47, 0.68], np.float32)        # gölge serin ve doygun
    orta = taban * 0.95
    aydinlik = taban * 1.35 + 0.02
    renk = golge + (orta - golge) * b1[..., None]
    renk = renk + (aydinlik - renk) * b2[..., None]
    renk = renk * (ton * (0.35 + 0.65 * b1[..., None]) + (1 - (0.35 + 0.65 * b1[..., None])))

    # yansıma / parlama (lamba, göz ışığı): yüzey rengiyle açıklanamayan fazlalık
    fazla = np.clip(parlaklik(c) - np.maximum(al_l, 0.03) * 6.0, 0, None)
    renk = renk + yumusak(0.4, 1.6, fazla)[..., None] * 0.35

    # gökyüzü ve pencere dışı: boyanmış resim gibi yumuşatılmış, banda yakın
    g = c / (1 + c * 0.55)
    g = cv2.bilateralFilter(g.astype(np.float32), 9, 0.08, 7)
    g = doygunluk(g, 1.25)
    # ayna, metal, sır: yüzey rengi neredeyse sıfır; boyama yerine yumuşatılmış gerçek görüntü
    boyali = yumusak(0.003, 0.014, al_l)[..., None]
    renk = g + (renk - g) * boyali
    renk = np.where(yuzey[..., None], renk, g)
    renk = srgb(renk).astype(np.float32)

    # çizgiler
    def fark(x, dx, dy):
        return np.roll(np.roll(x, dy, 0), dx, 1) - x

    cizgi = np.zeros(z.shape, np.float32)
    zz = np.where(yuzey, z, 100.0)
    nn = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-5)
    for dx, dy in ((1, 0), (0, 1)):
        nesne = (np.abs(fark(idx, dx, dy)) > 0.5).astype(np.float32)
        # derinlik kırığı: ikinci fark, eğik düzlemlerde yanlış çizgi vermez
        ikinci = np.abs(np.roll(np.roll(zz, dy, 0), dx, 1) + np.roll(np.roll(zz, -dy, 0), -dx, 1) - 2 * zz)
        derin = (ikinci > 0.022 * zz + 0.006).astype(np.float32)
        aci = np.sum(np.roll(np.roll(nn, dy, 0), dx, 1) * nn, axis=-1)
        yon = ((aci < 0.55) & yuzey).astype(np.float32)
        cizgi = np.maximum(cizgi, np.maximum(nesne, np.maximum(derin, yon)))
    cizgi[:2], cizgi[-2:], cizgi[:, :2], cizgi[:, -2:] = 0, 0, 0, 0
    kalin = cv2.dilate(cizgi, np.ones((2, 2), np.uint8))
    uzak = yumusak(3.0, 9.0, cv2.erode(zz.astype(np.float32), np.ones((5, 5), np.uint8)))
    guc = cv2.GaussianBlur(kalin * (1 - uzak) + cizgi * uzak, (0, 0), 0.6)
    guc = np.clip(guc * 1.5, 0, 1) * (1 - 0.35 * uzak)
    murekkep = renk * np.array([0.22, 0.17, 0.24], np.float32)
    renk = renk + (murekkep - renk) * guc[..., None]

    son = cv2.resize(np.clip(renk, 0, 1), (GEN, YUK), interpolation=cv2.INTER_AREA)
    ad = os.path.splitext(os.path.basename(yol))[0] + '.jpg'
    cv2.imwrite(os.path.join(cikti, ad), cv2.cvtColor((son * 255 + 0.5).astype(np.uint8), cv2.COLOR_RGB2BGR),
                [cv2.IMWRITE_JPEG_QUALITY, 96])
    yz = isik[yuzey]
    print(ad, 'ışık yüzdelikleri', np.percentile(yz, [10, 30, 50, 70, 90]).round(2).tolist(), flush=True)


def main():
    kaynak, cikti = sys.argv[1], sys.argv[2]
    os.makedirs(cikti, exist_ok=True)
    yollar = sorted(glob.glob(os.path.join(kaynak, '*.exr')))
    if not yollar:
        sys.exit('EXR yok: ' + kaynak)
    for i, y in enumerate(yollar):
        if i == 0:
            print('kanallar', sorted(katmanlar(y)))
        kare(y, cikti)


if __name__ == '__main__':
    main()
