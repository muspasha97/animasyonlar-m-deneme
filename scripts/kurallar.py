#!/usr/bin/env python3
"""Kural dosyalarının üretilen bölümlerini günceller (LLM yok, ağ yok).

- SENARYO-KURALLARI.md  Ek C: altın örnek senaryo  (filmler/<ORNEK>/senaryo.md)
- SENARYO-KURALLARI.md  Ek D: konsept kataloğu    (konseptler/katalog.json + ceviri.json)
- KOD-KURALLARI.md      Ek A: altın örnek kod      (filmler/<ORNEK>/index.html)

Kullanım: python scripts/kurallar.py      (katalog.py de sonunda bunu çağırır)
"""
import json
import os
import re
import sys

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORNEK = 'ilk-deneme'
SENARYO = os.path.join(KOK, 'KURALLAR', 'SENARYO-KURALLARI.md')
KOD = os.path.join(KOK, 'KURALLAR', 'KOD-KURALLARI.md')


def oku(yol):
    with open(yol, encoding='utf-8') as f:
        return f.read()


def cit(icerik, dil):
    """İçerikteki en uzun ters tırnak dizisinden uzun bir çit seç."""
    n = max([3] + [len(m) for m in re.findall(r'`{3,}', icerik)]) + 1
    return f'{"`" * n}{dil}\n{icerik.rstrip()}\n{"`" * n}'


def degistir(metin, ad, yeni):
    bas, son = f'<!-- {ad}:BASLA -->', f'<!-- {ad}:BITIS -->'
    i, j = metin.find(bas), metin.find(son)
    if i < 0 or j < i:
        sys.exit(f'HATA: işaret bulunamadı: {ad}')
    return metin[:i + len(bas)] + '\n' + yeni.rstrip() + '\n' + metin[j:]


def katalog_bolumu():
    sys.path.insert(0, os.path.join(KOK, 'scripts'))
    from katalog import kisa_katalog  # noqa: E402
    liste = json.load(open(os.path.join(KOK, 'konseptler', 'katalog.json'), encoding='utf-8'))['konseptler']
    ceviri = json.load(open(os.path.join(KOK, 'konseptler', 'ceviri.json'), encoding='utf-8'))
    return kisa_katalog(liste, ceviri)


def guncelle(katalog_metni=None):
    film = os.path.join(KOK, 'filmler', ORNEK)
    s = oku(SENARYO)
    s = degistir(s, 'ORNEK-SENARYO', cit(oku(os.path.join(film, 'senaryo.md')), 'markdown senaryo.md'))
    s = degistir(s, 'KONSEPTLER', katalog_metni or katalog_bolumu())
    with open(SENARYO, 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)
    k = degistir(oku(KOD), 'ORNEK-KOD', cit(oku(os.path.join(film, 'index.html')), 'html index.html'))
    with open(KOD, 'w', encoding='utf-8', newline='\n') as f:
        f.write(k)
    for yol in (SENARYO, KOD):
        print(f'{os.path.relpath(yol, KOK)}: {len(oku(yol).encode()) // 1024} KB')


if __name__ == '__main__':
    guncelle()
