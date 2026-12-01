#!/usr/bin/env python3
"""Konsept kataloğunu üretir (LLM yok).

Girdi : lemo-opuscar'ın sabit sürümü (konseptler/lemo-surumu.txt) + konseptler/ceviri.json
Çıktı : konseptler/katalog.json, README.md katalog bölümü, Issue formu ve film.yml konsept seçenekleri,
        KURALLAR/KONSEPTLER.md (GPT'ye verilen kısa liste)

Kullanım:
  python scripts/katalog.py                 # stilleri GitHub'dan okur (raw)
  python scripts/katalog.py --lib lib       # klonlanmış lemo klasöründen okur
"""
import argparse
import concurrent.futures as cf
import json
import os
import re
import sys
import urllib.request

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHA = open(os.path.join(KOK, 'konseptler', 'lemo-surumu.txt'), encoding='utf-8').read().split()[0]
RAW = f'https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/{SHA}'
GALERI = 'https://lemomo-ai.github.io/lemo-opuscar/styles'
VARSAYILAN_GREN = {  # STYLE.md bir değer vermiyorsa kategoriye göre
    'Graphic & Type': 0, 'Line Diagrams': 0, 'Screens & Interfaces': 0, 'Games': 0, 'Data & Maps': 0,
    'Light & Lines': 0, 'Sketch & Board': 1, 'Cartoons': 1, '3D & Miniature': 1, 'Instruments & Evidence': 1,
}


def oku(rel, lib):
    if lib:
        with open(os.path.join(lib, rel), encoding='utf-8') as f:
            return f.read()
    with urllib.request.urlopen(f'{RAW}/{rel}', timeout=60) as r:
        return r.read().decode('utf-8')


def slug_listesi(lib, ceviri):
    if lib:
        return sorted(s for s in os.listdir(os.path.join(lib, 'styles'))
                      if os.path.isfile(os.path.join(lib, 'styles', s, 'style.json')) and not s.startswith('_'))
    return sorted(k for k in ceviri if not k.startswith('_'))


def fps_ve_gren(style_md, kategori):
    fps = 24
    for m in re.finditer(r'[^\n]{0,80}\b(24|25|30|60)\s?fps\b[^\n]{0,60}', style_md):
        satir = m.group(0)
        if re.search(r'(frame rate|--fps|render|output|every frame|on ones|continuous|^\s*-\s*\d+ fps)', satir, re.I) \
                and not re.search(r'(tape rate|noise|prefer|numbers at|1 beat)', satir, re.I):
            fps = int(m.group(1))
            break
    if re.search(r'no grain|grain 0\b|without grain|grain: none', style_md, re.I):
        gren = 0
    else:
        g = re.search(r'mux(?:\.sh)?[^\n]{0,40}grain\s*(\d)', style_md, re.I)
        gren = int(g.group(1)) if g else VARSAYILAN_GREN.get(kategori, 2)
    return fps, gren


def topla(lib):
    ceviri = json.load(open(os.path.join(KOK, 'konseptler', 'ceviri.json'), encoding='utf-8'))
    slugs = slug_listesi(lib, ceviri)

    def bir(slug):
        sj = json.loads(oku(f'styles/{slug}/style.json', lib))
        md = oku(f'styles/{slug}/STYLE.md', lib)
        return slug, sj, md

    with cf.ThreadPoolExecutor(12) as ex:
        ham = list(ex.map(bir, slugs))
    kat = ceviri['_kategoriler']
    liste = []
    for slug, sj, md in ham:
        c = ceviri.get(slug)
        if not c:
            print(f'UYARI: {slug} için çeviri yok, atlandı', file=sys.stderr)
            continue
        fps, gren = fps_ve_gren(md, sj.get('category_en', ''))
        liste.append({
            'slug': slug,
            'no': sj.get('num'),
            'ad': c['ad'],
            'ad_en': sj.get('en'),
            'kategori': kat.get(sj.get('category_en'), sj.get('category_en')),
            'kategori_en': sj.get('category_en'),
            'ne_icin': c['ne'],
            'uygunluk': c['u'],
            'not': c.get('not', ''),
            'fps': fps,
            'gren': gren,
            'goruntu_uretici': 'image-generation' in sj.get('needs', []),
            'demo': f'{GALERI}/{slug}/',
            'style_md': f'{RAW}/styles/{slug}/STYLE.md',
            'kart': f'{RAW}/docs/readme/cards/{slug}-poster.webp',
        })
    sira = list(kat.keys())
    liste.sort(key=lambda x: (sira.index(x['kategori_en']) if x['kategori_en'] in sira else 99, int(x['no'] or 0)))
    return liste, ceviri


def readme_bolumu(liste, ceviri):
    by = {k['slug']: k for k in liste}
    s = []
    s.append(f'> Stiller [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) kütüphanesinden (sürüm `{SHA[:8]}`). '
             'Kart görselleri © LemoLab, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). '
             'STYLE.md metinleri CC BY-NC 4.0 (ticari olmayan kullanım).\n')
    s.append('**Uygunluk:** 🟢 bulutta rahat (2B, hızlı) · 🟡 orta (3B ya da 60 fps; yavaş, ≤ 30 sn önerilir) · '
             '🔴 zor (görüntü üreticisi ✦ ya da gerçek video/veri ister; önerilmez)\n')
    s.append('### Senaryona göre hızlı seçim\n')
    s.append('| Senaryo türü | Önerilen konseptler |')
    s.append('|---|---|')
    for baslik, slugs in ceviri['_hizli_secim']:
        hucre = ' · '.join(f'[{by[x]["ad"]}](#k-{x}) {by[x]["uygunluk"]}' for x in slugs if x in by)
        s.append(f'| {baslik} | {hucre} |')
    s.append('')
    sayac = {}
    for k in liste:
        sayac[k['uygunluk']] = sayac.get(k['uygunluk'], 0) + 1
    s.append(f'**Toplam {len(liste)} konsept:** ' + ' · '.join(f'{u} {n}' for u, n in sorted(sayac.items())) + '\n')
    kat = None
    for k in liste:
        if k['kategori'] != kat:
            kat = k['kategori']
            adet = sum(1 for x in liste if x['kategori'] == kat)
            s.append(f'\n### {kat} ({adet})\n')
            s.append('| Görsel | Konsept | Ne için uygun | Bulut | Bağlantılar |')
            s.append('|---|---|---|---|---|')
        notu = f'<br><sub>{k["not"]}</sub>' if k['not'] else ''
        s.append(
            f'| <img src="{k["kart"]}" width="150" alt="{k["ad"]}"> '
            f'| <a id="k-{k["slug"]}"></a>**{k["ad"]}**<br><sub>{k["ad_en"]} · `{k["slug"]}` · {k["fps"]} fps</sub> '
            f'| {" · ".join(k["ne_icin"])} '
            f'| {k["uygunluk"]}{notu} '
            f'| [Demoyu izle]({k["demo"]})<br>[STYLE.md]({k["style_md"]}) |'
        )
    return '\n'.join(s) + '\n'


def kisa_katalog(liste, ceviri):
    """GPT projesine eklenen kısa konsept listesi (SENARYO-KURALLARI §2, §17)."""
    by = {k['slug']: k for k in liste}
    s = ['# KONSEPTLER — kısa katalog', '',
         '> Bu dosya `scripts/katalog.py` tarafından üretilir; elle düzenleme. Asistan konsepti buradan önerir '
         '(SENARYO-KURALLARI §2), seçilen konseptin STYLE.md metnini tabloda verilen adresten okur.', '',
         f'Kütüphane: lemo-opuscar `{SHA[:8]}`. STYLE.md adresi: '
         f'`https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/{SHA}/styles/<slug>/STYLE.md` · '
         'Demo: `https://lemomo-ai.github.io/lemo-opuscar/styles/<slug>/`', '',
         '**Uygunluk:** 🟢 bulutta rahat (2B) · 🟡 orta (3B ya da 60 fps; ≤ 30 sn) · 🔴 önerilmez', '',
         '## Senaryo türüne göre hızlı seçim', '']
    for baslik, slugs in ceviri['_hizli_secim']:
        s.append(f'- **{baslik}:** ' + ', '.join(f'`{x}` {by[x]["uygunluk"]}' for x in slugs if x in by))
    kat = None
    for k in liste:
        if k['kategori'] != kat:
            kat = k['kategori']
            s += ['', f'## {kat}', '', '| slug | ad | ne için | uyg. | fps |', '|---|---|---|---|---|']
        s.append(f'| `{k["slug"]}` | {k["ad"]} | {", ".join(k["ne_icin"])} | {k["uygunluk"]} | {k["fps"]} |')
    return '\n'.join(s) + '\n'


def degistir(yol, bas, son, yeni):
    metin = open(yol, encoding='utf-8').read()
    i, j = metin.find(bas), metin.find(son)
    if i < 0 or j < 0:
        print(f'UYARI: {yol} içinde işaretler yok ({bas})', file=sys.stderr)
        return
    metin = metin[:i + len(bas)] + '\n' + yeni + metin[j:]
    with open(yol, 'w', encoding='utf-8', newline='\n') as f:
        f.write(metin)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lib', help='klonlanmış lemo-opuscar klasörü')
    a = ap.parse_args()
    liste, ceviri = topla(a.lib)
    with open(os.path.join(KOK, 'konseptler', 'katalog.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'lemo_surumu': SHA, 'konseptler': liste}, f, ensure_ascii=False, indent=1)
    degistir(os.path.join(KOK, 'README.md'), '<!-- KATALOG:BASLA -->', '<!-- KATALOG:BITIS -->', readme_bolumu(liste, ceviri))
    with open(os.path.join(KOK, 'KURALLAR', 'KONSEPTLER.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(kisa_katalog(liste, ceviri))
    secenek = '\n'.join(f'        - "{k["slug"]} —{k["ad"].replace(chr(34), "")} {k["uygunluk"]}"' for k in liste)
    degistir(os.path.join(KOK, '.github', 'ISSUE_TEMPLATE', 'film.yml'), '# KONSEPTLER:BASLA', '        # KONSEPTLER:BITIS',
             '        - "senaryodaki (senaryo.md içindeki konsept)"\n' + secenek + '\n')
    secenek2 = '\n'.join(f'          - "{k["slug"]}"' for k in liste)
    degistir(os.path.join(KOK, '.github', 'workflows', 'film.yml'), '# KONSEPTLER:BASLA', '          # KONSEPTLER:BITIS',
             '          - "senaryodaki"\n' + secenek2 + '\n')
    print(f'{len(liste)} konsept yazıldı (lemo {SHA[:8]})')


if __name__ == '__main__':
    main()
