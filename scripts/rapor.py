#!/usr/bin/env python3
"""Üretim raporunu yazar: Issue yorumu (varsa) + Actions özeti. Yapay zekâ yok.
Ortam: FILM, ISLEM, ISSUE, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SERVER_URL
"""
import json
import os
import re
import subprocess

KOK = os.getcwd()
OUT = os.path.join(KOK, 'cikti')
os.makedirs(OUT, exist_ok=True)
FILM, ISLEM, ISSUE = os.environ.get('FILM', '?'), os.environ.get('ISLEM', '?'), os.environ.get('ISSUE', '')
REPO, RUN = os.environ.get('GITHUB_REPOSITORY', ''), os.environ.get('GITHUB_RUN_ID', '')
RUN_URL = f'{os.environ.get("GITHUB_SERVER_URL", "https://github.com")}/{REPO}/actions/runs/{RUN}'


def oku(ad, varsayilan=''):
    yol = os.path.join(OUT, ad)
    return open(yol, encoding='utf-8', errors='replace').read() if os.path.isfile(yol) else varsayilan


def js(ad, varsayilan):
    try:
        return json.loads(oku(ad)) if oku(ad) else varsayilan
    except json.JSONDecodeError:
        return varsayilan


dog = js('dogrulama.json', {})
yayin = dict(s.split('=', 1) for s in oku('yayin.env').splitlines() if '=' in s)
durum = oku('durum.txt', 'baslamadi').strip()
hatalar = list(dog.get('hatalar', []))
uyarilar = list(dog.get('uyarilar', []))
for u in js('ses_uyari.json', []):
    uyarilar.append({'kod': u.get('kod', '—'), 'kural': '§15', 'mesaj': u.get('mesaj', '')})
for u in js('hareket_uyari.json', []):
    uyarilar.append({'kod': u.get('kod', '—'), 'kural': u.get('kural', '—'), 'mesaj': u.get('mesaj', '')})

# aşama hataları (doğrulamadan sonra)
ASAMA = {
    'kopyala': ('E03', '§1', 'Film klasörü kopyalanamadı (filmler/<id>/ yok mu?).'),
    'varlik': ('—', 'M19', 'Poly Haven varlığı indirilemedi (kimlik ortak/varlik/POLYHAVEN-SECKI.md listesinde mi?). Günlüğün sonu:\n' + '\n'.join(oku('varlik.log').strip().splitlines()[-6:])),
    'render': ('E02', '§1', 'Render durdu. Günlüğün sonu:\n' + '\n'.join(oku('render.log').strip().splitlines()[-8:])),
    'ses': ('E11', '§15', 'Ses üretilemedi. Günlüğün sonu:\n' + '\n'.join(oku('ses.log').strip().splitlines()[-8:])),
    'birlestir': ('—', '§1', 'Video ve ses birleştirilemedi. Günlüğün sonu:\n' + '\n'.join(oku('mux.log').strip().splitlines()[-6:])),
}
if durum in ASAMA:
    k, kural, m = ASAMA[durum]
    hatalar.append({'kod': k, 'kural': kural, 'mesaj': m})
if durum == 'baslamadi' or (durum not in ('tamam', 'dogrulama') and durum not in ASAMA and not hatalar):
    hatalar.append({'kod': '—', 'kural': '—', 'mesaj': f'Üretim "{durum}" aşamasında beklenmedik biçimde durdu. Ayrıntı: {RUN_URL}'})
okuma = oku('okuma.log')
if oku('okuma.exit').strip() == '1':
    sat = [s for s in okuma.splitlines() if re.search(r'(fail|FAIL|✗|too short|never fully)', s)][:8]
    hatalar.append({'kod': 'E15', 'kural': 'C12.4', 'mesaj': 'Okuma süresi yetersiz:\n' + '\n'.join(sat)})

basarili = durum == 'tamam' and not any(h['kod'] == 'E15' for h in hatalar)
ayar = dog.get('ayar', {})
F = dog.get('film', {}) or {}
tm = dog.get('timing', {}) or {}
olcum = oku('olcum.txt')
lufs = re.search(r'I:\s*(-?[\d.]+) LUFS', olcum)
tp = re.search(r'Peak:\s*(-?[\d.]+) dBFS', olcum)

s = []
bas = '✅ tamamlandı' if basarili else (f'❌ durdu ({durum})' if hatalar else f'⚠️ {durum}')
s.append(f'## 🎬 `{FILM}` · {ISLEM.upper()} · {bas}\n')
s.append('| | |\n|---|---|')
s.append(f'| Konsept · revizyon | `{F.get("konsept", "?")}` · `{F.get("revizyon", "?")}` |')
if yayin.get('VIDEO_URL'):
    s.append(f'| 🎞️ Video | **[{FILM}-{ISLEM}.mp4]({yayin["VIDEO_URL"]})** ({ayar.get("w")}×{ayar.get("h")}, {ayar.get("fps")} fps) |')
if ayar.get('dur'):
    s.append(f'| Süre | {ayar.get("dur")} sn |')
if tm.get('ort_ms'):
    s.append(f'| Kare başına | {tm["ort_ms"]} ms ({tm.get("w")}×{tm.get("h")}) · final tahmini ~{tm.get("final_tahmin_dk", "?")} dk |')
if lufs:
    s.append(f'| Ses | {lufs.group(1)} LUFS · tepe {tp.group(1) if tp else "?"} dBFS |')
if ayar.get('paketler'):
    s.append(f'| Enstrüman paketleri | {", ".join(ayar["paketler"])} |')
s.append(f'| Ayrıntı | [Actions çalışması]({RUN_URL}) |\n')

if hatalar:
    s.append(f'### ❌ Hatalar ({len(hatalar)})\n')
    for h in hatalar:
        s.append(f'- **{h["kod"]}** ({h.get("kural", "—")}): ' + h['mesaj'].replace('\n', '<br>'))
    s.append('')
if uyarilar:
    s.append(f'<details><summary>⚠️ Uyarılar ({len(uyarilar)})</summary>\n')
    for h in uyarilar:
        s.append(f'- **{h["kod"]}** ({h.get("kural", "—")}): ' + h['mesaj'].replace('\n', '<br>'))
    s.append('\n</details>\n')
if hatalar:
    blok = [f'HATA RAPORU — {FILM} {F.get("revizyon", "")} ({ISLEM}) — GitHub Actions']
    for h in hatalar:
        blok.append(f'{h["kod"]} [{h.get("kural", "—")}] {h["mesaj"]}')
    if uyarilar:
        blok.append('Uyarılar: ' + ' | '.join(f'{u["kod"]} {u["mesaj"]}' for u in uyarilar[:6]))
    blok.append('KOD-KURALLARI §18 ve §19\'a göre kök nedeni düzelt. §20 biçiminde cevap ver: film_id başlığı + değişen dosyaların '
                'TAMAMI dosya adlı kod bloklarında + öz-kontrol listesi (§17). Senaryoyu değiştirme.')
    s.append('<details open><summary>📋 <b>LLM\'e yapıştır</b> (sohbete aynen ver)</summary>\n')
    s.append('```text\n' + '\n'.join(blok) + '\n```\n</details>\n')

img = yayin.get('IMG_BASE', '')
olcutler = [x for x in dog.get('stills', []) if x.get('tur') == 'olcut']
if olcutler and img:
    ck = {str(c.get('id')): c.get('olcut', '') for c in ((js('meta.json', {}) or {}).get('CHECKS') or [])}
    s.append('### 🔍 Kabul ölçütleri\n')
    s.append('| Ölçüt | An | Kare | Koşul |\n|---|---|---|---|')
    for x in olcutler:
        s.append(f'| `{x["id"]}` | {x["t"]} sn | <img src="{img}/{x["dosya"]}" width="320"> | {ck.get(x["id"], "")} |')
    s.append('')
if img and os.path.isfile(os.path.join(OUT, 'kontak.jpg')):
    s.append('<details><summary>🎞️ Kontak sayfası (her 1–2 sn bir kare)</summary>\n')
    s.append(f'<img src="{img}/kontak.jpg" width="100%">\n\n</details>\n')

if basarili and ISLEM == 'prova':
    s.append('**Sıradaki adım:** Kareler ve video uygunsa bu konuya `/final` yaz. Bir ölçüt tutmuyorsa ölçüt kimliğini ve sorunu sohbetteki yapay zekâya söyle; '
             'düzeltilmiş kodu buraya yorum olarak yapıştır (otomatik prova).')
elif basarili and ISLEM == 'final':
    s.append('**Film hazır.** Video Releases bölümünde. Değişiklik için yeni kodu yorum olarak yapıştır.')
elif hatalar:
    s.append('**Sıradaki adım:** Yukarıdaki "LLM\'e yapıştır" bloğunu sohbete ver, düzeltilmiş kod bloklarını buraya yorum olarak yapıştır.')

# Telegram için düz özet (scripts/telegram.py okur)
tg_satir = [f'Konsept {F.get("konsept", "?")} · {F.get("revizyon", "?")}']
if ayar.get('dur'):
    tg_satir.append(f'{ayar.get("w")}×{ayar.get("h")} · {ayar.get("fps")} fps · {ayar.get("dur")} sn')
if lufs:
    tg_satir.append(f'Ses {lufs.group(1)} LUFS')
if tm.get('final_tahmin_dk') and ISLEM == 'prova':
    tg_satir.append(f'Final tahmini ~{tm["final_tahmin_dk"]} dk')
if uyarilar:
    tg_satir.append(f'{len(uyarilar)} uyarı (ayrıntı Actions özetinde)')
with open(os.path.join(OUT, 'telegram.json'), 'w', encoding='utf-8') as f:
    json.dump({'basarili': basarili, 'durum': durum, 'satirlar': tg_satir, 'video_url': yayin.get('VIDEO_URL', ''),
               'hatalar': [f'{h["kod"]} ({h.get("kural", "—")}): {h["mesaj"]}' for h in hatalar],
               'llm': '\n'.join(blok) if hatalar else '',
               'ayar': {'width': ayar.get('w'), 'height': ayar.get('h'), 'duration': ayar.get('dur')}},
              f, ensure_ascii=False)

metin = '\n'.join(s) + '\n'
with open(os.path.join(OUT, 'rapor.md'), 'w', encoding='utf-8') as f:
    f.write(metin)
if os.environ.get('GITHUB_STEP_SUMMARY'):
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as f:
        f.write(metin)
if ISSUE:
    subprocess.run(['gh', 'issue', 'comment', ISSUE, '-R', REPO, '--body-file', os.path.join(OUT, 'rapor.md')], check=False)
print(metin)
