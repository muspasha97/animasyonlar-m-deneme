#!/usr/bin/env python3
"""Hareket analizi (yapay zekâ yok): render edilmiş videoda süreklilik ve ritim denetimi.

  python hareket.py --video cikti/video.mp4 --meta cikti/meta.json --out cikti

Video 96×54 gri olarak okunur; kare farklarından üç uyarı çıkar:
  E23  beklenmeyen ani değişim: sahne ya da çekim sınırı olmayan yerde kesme ya da kamera sıçraması
  E24  ani beliren ya da kaybolan nesne: kadrajın bir bölgesi tek karede değişir, geri kalanı sakindir
  E25  durağan bölüm: 2,5 sn ya da daha uzun süre hemen hiçbir şey kıpırdamaz (açılışın ilk 1 sn'si de)
Sonuç: <out>/hareket.json (ölçümler), <out>/hareket_uyari.json (rapor.py okur).
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('--video', required=True)
ap.add_argument('--meta', required=True)
ap.add_argument('--out', required=True)
a = ap.parse_args()

GW, GH = 96, 54
SATIR, SUTUN = 3, 4
BOLGE_SATIR = ['üst', 'orta', 'alt']
BOLGE_SUTUN = ['sol', 'sol-orta', 'sağ-orta', 'sağ']

uyarilar = []
U = lambda kod, kural, mesaj: uyarilar.append({'kod': kod, 'kural': kural, 'mesaj': mesaj})


def yaz(olcum):
    json.dump(olcum, open(os.path.join(a.out, 'hareket.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(uyarilar, open(os.path.join(a.out, 'hareket_uyari.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if not os.path.isfile(a.video):
    print('video yok, analiz atlandı')
    yaz({})
    sys.exit(0)

meta = json.load(open(a.meta, encoding='utf-8')) if os.path.isfile(a.meta) else {}
ayar_yol = os.path.join(a.out, 'ayar.json')
ayar = json.load(open(ayar_yol, encoding='utf-8')) if os.path.isfile(ayar_yol) else {}
fps = float(ayar.get('fps') or 12)

ham = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.video, '-vf', f'scale={GW}:{GH}:flags=area,format=gray',
                      '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
n = len(ham) // (GW * GH)
if n < 3:
    print('kare sayısı yetersiz')
    yaz({})
    sys.exit(0)
K = np.frombuffer(ham[:n * GW * GH], dtype=np.uint8).reshape(n, GH, GW).astype(np.float32) / 255.0
fark = np.abs(np.diff(K, axis=0))                       # [n-1, GH, GW]; fark[i] = kare i+1 ile i arası
d = fark.mean(axis=(1, 2))
hucre = fark.reshape(n - 1, SATIR, GH // SATIR, SUTUN, GW // SUTUN).mean(axis=(2, 4)).reshape(n - 1, SATIR * SUTUN)
zaman = (np.arange(n - 1) + 1) / fps                    # değişimin göründüğü karenin zamanı


def yerel_medyan(x, i, r=5):
    p = np.concatenate([x[max(0, i - r):i], x[i + 1:i + 1 + r]])
    return float(np.median(p)) if len(p) else 0.0


# beklenen kesmeler: sahne ve çekim sınırları
beklenen = set()
for liste in (meta.get('SCENES') or [], meta.get('CEKIMLER') or []):
    for s in liste if isinstance(liste, list) else []:
        try:
            t0 = float(s.get('t0'))
        except (TypeError, ValueError, AttributeError):
            continue
        if t0 > 1e-6:
            beklenen.add(round(t0, 3))
tolerans = 1.6 / fps + 0.05
# motor filmlerinde ışık açma/kapama anları da beklenen ani değişimdir
for t in ((meta.get('MOTOR') or {}).get('isikDegisim') or []):
    try:
        beklenen.add(round(float(t), 3))
    except (TypeError, ValueError):
        pass
karanlik_ar = []
for x in ((meta.get('MOTOR') or {}).get('karanlik') or []):
    try:
        karanlik_ar.append((float(x[0]), float(x[1])))
    except (TypeError, ValueError, IndexError):
        pass
# açılış/kapanış kararması ve karart geçişleri: parlaklık bilerek değişir
beklenen_mi = lambda t: any(abs(t - b) <= tolerans for b in beklenen) or any(x - tolerans <= t <= y + tolerans for x, y in karanlik_ar)
durak = []
for s in meta.get('SCENES') or []:
    if isinstance(s, dict) and (s.get('durak') or s.get('karanlik')):
        try:
            durak.append((float(s['t0']), float(s['t1'])))
        except (KeyError, TypeError, ValueError):
            pass
for c in meta.get('CEKIMLER') or []:
    if isinstance(c, dict) and c.get('durak'):
        try:
            durak.append((float(c['t0']), float(c['t1'])))
        except (KeyError, TypeError, ValueError):
            pass

# 1) kesmeler ve sıçramalar
kesmeler = []
for i in range(len(d)):
    m = yerel_medyan(d, i)
    if d[i] > 0.045 and d[i] > 5 * max(m, 0.002):
        kesmeler.append({'t': round(float(zaman[i]), 3), 'fark': round(float(d[i]), 4), 'beklenen': beklenen_mi(float(zaman[i]))})
os.makedirs(os.path.join(a.out, 'kareler'), exist_ok=True)
for k in [k for k in kesmeler if not k['beklenen']][:4]:   # tanı: beklenmeyen kesmenin öncesi/sonrası (kareler/e23_<t>_N.jpg)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{max(0, k["t"] - 1.5 / fps):.3f}', '-i', a.video, '-frames:v', '3',
                    '-vf', 'scale=480:-2', os.path.join(a.out, 'kareler', f'e23_{k["t"]:06.2f}_%d.jpg')], capture_output=True)
for k in kesmeler:
    if not k['beklenen']:
        U('E23', 'S7.7 / C10', f't={k["t"]:.2f} sn: görüntü tek karede büyük ölçüde değişiyor ama burada sahne ya da çekim sınırı yok '
          '(istenmeyen kesme, kamera sıçraması ya da sahnenin bir anda değişmesi). Hareketi yumuşat ya da burayı çekim sınırı yap.')

# 2) ani beliren / kaybolan nesne
kesme_t = [k['t'] for k in kesmeler]
belirme = []
for i in range(len(d)):
    if any(abs(zaman[i] - t) <= tolerans for t in kesme_t) or d[i] > 0.04 or beklenen_mi(float(zaman[i])):
        continue
    for j in range(SATIR * SUTUN):
        c = hucre[i, j]
        m = yerel_medyan(hucre[:, j], i, 4)
        if c > 0.09 and c > 6 * max(m, 0.003):
            belirme.append({'t': round(float(zaman[i]), 3), 'bolge': f'{BOLGE_SATIR[j // SUTUN]} {BOLGE_SUTUN[j % SUTUN]}',
                            'fark': round(float(c), 4)})
son = -9
for b in belirme:
    if b['t'] - son < 0.5:
        continue
    son = b['t']
    U('E24', 'S18 / C21', f't={b["t"]:.2f} sn: kadrajın {b["bolge"]} bölgesinde bir şey tek karede belirdi ya da kayboldu. '
      'Nesneler sahneye girerek, yaklaşarak ya da yumuşak geçişle gelmeli; ışık yanıyorsa kaynağı da görünür olmalı.')

# 3) durağan bölümler
ESIK = 0.0022
sakin = d < ESIK
durak_mi = lambda t: any(x - 0.01 <= t <= y + 0.01 for x, y in durak)
bolumler, bas = [], None
for i, s in enumerate(list(sakin) + [False]):
    t = float(zaman[i]) if i < len(zaman) else float(zaman[-1]) + 1 / fps
    if s and not durak_mi(t):
        bas = t if bas is None else bas
    elif bas is not None:
        if t - bas >= 2.5:
            bolumler.append((round(bas, 2), round(t, 2)))
        bas = None
for x, y in bolumler:
    U('E25', 'S7.5 / S10', f'{x:.1f}–{y:.1f} sn arası durağan: kamera da, nesneler de hemen hiç kıpırdamıyor. '
      'Yavaş bir kamera hareketi, nefes, rüzgâr, ışık değişimi ya da hikâyeyi ilerleten bir eylem ekle; '
      'bilinçli bir duraksa sahneye durak: true yaz.')
ilk = d[zaman <= 1.0]
if len(ilk) and float(ilk.mean()) < ESIK and not durak_mi(0.5) and not any(x <= 0.05 for x, _ in bolumler):
    U('E25', 'S7.5', 'İlk 1 sn durağan: film hareketle açılmalı (kamera kayışı, yağmur, ışık, karakterin bir eylemi).')

olcum = {
    'fps': fps, 'kare': int(n), 'esik_duragan': ESIK,
    'fark_yuzdelik': {str(p): round(float(np.percentile(d, p)), 5) for p in (5, 25, 50, 75, 95, 99)},
    'saniyelik_hareket': [round(float(d[(zaman > s) & (zaman <= s + 1)].mean()), 5) for s in range(int(zaman[-1]) + 1)
                          if ((zaman > s) & (zaman <= s + 1)).any()],
    'kesmeler': kesmeler, 'beklenen_kesmeler': sorted(beklenen), 'belirme': belirme[:40], 'duragan': bolumler,
}
yaz(olcum)
print(f'hareket: {n} kare, {len(kesmeler)} kesme ({sum(not k["beklenen"] for k in kesmeler)} beklenmeyen), '
      f'{len(belirme)} ani belirme, {len(bolumler)} durağan bölüm; medyan fark {olcum["fark_yuzdelik"]["50"]}')
