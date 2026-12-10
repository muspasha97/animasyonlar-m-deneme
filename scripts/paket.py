#!/usr/bin/env python3
"""paket işlemi: LLM'e verilecek tek dosyayı (filmler/<id>/LLM-PAKETI.md) hazırlar. Yapay zekâ kullanmaz.

Aşama otomatik seçilir:
  - senaryo.md yok ya da durumu 'Üretime hazır' değil → SENARYO aşaması (SENARYO-KURALLARI + STYLE.md + fikir/senaryo)
  - senaryo.md 'Üretime hazır'                         → KOD aşaması (KOD-KURALLARI + STYLE.md + senaryo.md)
Ortam: FILM, KONSEPT, GITHUB_REPOSITORY
"""
import json
import os
import re
import sys
import urllib.request

KOK = os.getcwd()
FILM = os.environ['FILM']
KONSEPT = os.environ.get('KONSEPT', '').strip()
REPO = os.environ.get('GITHUB_REPOSITORY', 'muspasha97/animasyonlar-m-deneme')
klasor = os.path.join(KOK, 'filmler', FILM)
os.makedirs(klasor, exist_ok=True)


def oku(yol):
    return open(yol, encoding='utf-8').read() if os.path.isfile(yol) else ''


def on_bilgi(metin):
    d = {}
    m = re.match(r'^---\s*\n(.*?)\n---', metin, flags=re.S)
    if m:
        for s in m.group(1).splitlines():
            if ':' in s and not s.strip().startswith('#'):
                k, v = s.split(':', 1)
                d[k.strip()] = re.sub(r'\s+#.*$', '', v).strip().strip('"').strip("'")
    return d


katalog = json.load(open(os.path.join(KOK, 'konseptler', 'katalog.json'), encoding='utf-8'))
sha = katalog['lemo_surumu']
konseptler = {k['slug']: k for k in katalog['konseptler']}
senaryo = oku(os.path.join(klasor, 'senaryo.md'))
fm = on_bilgi(senaryo)
konsept = KONSEPT if KONSEPT and KONSEPT != 'senaryodaki' else fm.get('konsept', '')
MOTOR_MODLARI = ('sinematik', 'cizgi-film', 'basit', 'ornek')
if not konsept:
    konsept = 'sinematik'   # varsayılan yol film motoru (KOD §22, SENARYO §19)
motor = konsept in MOTOR_MODLARI
k = konseptler.get(konsept)
if not k and not motor:
    with open('cikti_paket.md', 'w', encoding='utf-8') as f:
        f.write(f'### ⚠️ Paket hazırlanamadı\n\nKonsept bulunamadı: `{konsept or "(boş)"}`. '
                'Issue formunda bir konsept seç ya da yoruma `konsept: <slug>` yaz (slug README kataloğunda).\n')
    sys.exit(0)

style_md = ''
if not motor:
    with urllib.request.urlopen(f'https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/{sha}/styles/{konsept}/STYLE.md', timeout=60) as r:
        style_md = r.read().decode('utf-8')
kilavuz = oku(os.path.join(KOK, 'KURALLAR', 'MOTOR-KILAVUZU.md')) if motor else ''

kod_asamasi = bool(senaryo) and fm.get('durum', '').strip().lower().startswith('üretime')
kural_adi = 'KOD-KURALLARI.md' if kod_asamasi else 'SENARYO-KURALLARI.md'
kural = oku(os.path.join(KOK, 'KURALLAR', kural_adi))
fikir = oku(os.path.join(KOK, 'fikir.txt')).strip()

p = []
p.append(f'# LLM PAKETİ — `{FILM}` · konsept `{konsept}` · {"KOD" if kod_asamasi else "SENARYO"} aşaması\n')
p.append('> Bu dosyanın **tamamını** sohbetteki yapay zekâya yapıştır. Dosyanın içindeki kurallar bağlayıcıdır.\n')
p.append('## Talimat\n')
if motor and kod_asamasi:
    p.append(f'Aşağıdaki **KOD-KURALLARI.md** (özellikle §22) ve **MOTOR-KILAVUZU.md** kurallarına harfiyen uyarak, aşağıdaki onaylı '
             f'**senaryo.md** için film kodunu film motoruyla yaz. Görsel mod `{konsept}`. Teslim biçimi KOD-KURALLARI §20.\n')
elif motor:
    p.append(f'Aşağıdaki **SENARYO-KURALLARI.md** kurallarına (özellikle §19) harfiyen uyarak benimle `{FILM}` filmi için senaryo hazırla. '
             f'Film, film motoruyla çekilecek; görsel mod `{konsept}`. Mekân, ışık, eylem ve çekim adlarını **MOTOR-KILAVUZU.md**den al. '
             'İlk mesajında kural S1.1\'e göre eksikleri tek mesajda sor.\n')
    if fikir:
        p.append('**Fikrim:**\n\n' + fikir + '\n')
elif kod_asamasi:
    p.append(f'Aşağıdaki **KOD-KURALLARI.md** kurallarına harfiyen uyarak, aşağıdaki onaylı **senaryo.md** için film kodunu yaz. '
             f'Konsept `{konsept}`; tam STYLE.md metni aşağıda. Çıktı biçimi KOD-KURALLARI §0 (dosya adlı kod blokları) ve en sonda §17 öz-kontrol listesi.\n')
else:
    p.append(f'Aşağıdaki **SENARYO-KURALLARI.md** kurallarına harfiyen uyarak benimle `{FILM}` filmi için senaryo hazırla. '
             f'Konsept `{konsept}` ({k["ad"]}); tam STYLE.md metni aşağıda, başka kaynağa gerek yok. '
             'İlk mesajında kural S1.1\'e göre eksikleri tek mesajda sor.\n')
    if fikir:
        p.append('**Fikrim:**\n\n' + fikir + '\n')
if not motor:
  p.append('## Konsept bilgisi (katalog)\n')
  p.append(f'- Ad: **{k["ad"]}** ({k["ad_en"]}) · slug `{konsept}` · kategori {k["kategori"]}')
  p.append(f'- Bulut uygunluğu: {k["uygunluk"]} {k["not"]}')
  p.append(f'- Kare hızı (fps): **{k["fps"]}** · varsayılan gren: {k["gren"]}')
  p.append(f'- Ne için uygun: {", ".join(k["ne_icin"])}')
  p.append(f'- Demo film: {k["demo"]}\n')
if senaryo:
    p.append('## senaryo.md (repodaki güncel hali)\n')
    p.append('````markdown\n' + senaryo.strip() + '\n````\n')
if style_md:
    p.append(f'## STYLE.md — {konsept} (tam metin, lemo-opuscar {sha[:8]}, CC BY-NC 4.0)\n')
    p.append('````markdown\n' + style_md.strip() + '\n````\n')
if kilavuz:
    p.append('## MOTOR-KILAVUZU.md (tam metin)\n')
    p.append(kilavuz.strip() + '\n')
p.append(f'## {kural_adi} (tam metin)\n')
p.append(kural.strip() + '\n')

yol = os.path.join(klasor, 'LLM-PAKETI.md')
with open(yol, 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(p))
boyut = os.path.getsize(yol)

with open('cikti_paket.md', 'w', encoding='utf-8') as f:
    f.write(f'### 📦 LLM paketi hazır — `{FILM}` · `{konsept}` · {"KOD" if kod_asamasi else "SENARYO"} aşaması\n\n'
            f'- Dosya: [`filmler/{FILM}/LLM-PAKETI.md`](https://github.com/{REPO}/blob/main/filmler/{FILM}/LLM-PAKETI.md) ({boyut // 1024} KB)\n'
            f'- Kopyalamak için düz metin: https://raw.githubusercontent.com/{REPO}/main/filmler/{FILM}/LLM-PAKETI.md\n\n'
            'Telefonda: düz metin linkini aç → tümünü seç → kopyala → sohbetteki yapay zekâya yapıştır.\n'
            + ('\nSonra yapay zekânın verdiği kod bloklarını bu konuya **yorum** olarak yapıştır; otomatik prova başlar.\n'
               if kod_asamasi else
               '\nSenaryo onaylanınca yapay zekânın verdiği tam `senaryo.md` bloğunu bu konuya yorum olarak yapıştır, '
               'ardından `/paket` yaz: kod aşaması paketi gelir.\n'))
print(f'paket yazıldı: {yol} ({boyut} bayt)')
