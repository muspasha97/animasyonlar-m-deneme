#!/usr/bin/env python3
"""Yapay zekâ yönetmeni (Actions içinde): kullanıcının fikrinden motorla film yazar, dener, düzeltir.

Akış:
  1. LLM'e talimat + MOTOR-KILAVUZU + KOD §15 (ses) + örnek filmler + istek (+ referans görsel) verilir.
  2. Cevaptaki senaryo.md ve index.html filmler/<id>/'ye yazılır.
  3. Hızlı deneme: SADECE_KONTROL=1 uret.sh (kontrol + doğrulama + kareler, render yok).
  4. Hata varsa HATA RAPORU, yoksa kontak sayfası (görsel) LLM'e gider; LLM düzeltir ya da TAMAM der. En fazla TUR tur.
  5. Dosyalar commit'lenir; film.yml prova olarak başlatılır (video Telegram'a oradan gelir).

Ortam: ISTEK (metin), MOD (boş|sinematik|cizgi-film|basit|ornek), FOTO (Telegram file_id, virgüllü),
       DUZELT (film kimliği: mevcut filmi kullanıcının notuyla düzelt), TUR (varsayılan 3),
       GEMINI_API_KEY, OPENROUTER_API_KEY, GROQ_API_KEY (en az biri), YONETMEN_MODELLER (isteğe bağlı sıra),
       TELEGRAM_TOKEN, TELEGRAM_CHAT_ID (isteğe bağlı), GITHUB_TOKEN, GITHUB_REPOSITORY.
Anahtarlar hiçbir yere yazılmaz.
"""
import base64
import glob
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

KOK = os.getcwd()
OUT = os.path.join(KOK, 'cikti')
ISTEK = os.environ.get('ISTEK', '').strip()
MOD = os.environ.get('MOD', '').strip()
FOTO = [f for f in os.environ.get('FOTO', '').split(',') if f.strip()]
DUZELT = os.environ.get('DUZELT', '').strip()
KONSEPT = os.environ.get('KONSEPT_SEC', '').strip().lower()   # katalog slug'ı, 'referans' ya da boş (3B motor)
TUR = int(os.environ.get('TUR', '3') or 3)
ID_RE = re.compile(r'^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$')

VARSAYILAN_MODELLER = [
    # (sağlayıcı, model) — sırayla denenir; kota/hata olursa sıradakine geçilir
    # 2026-12-10 modeller.yml ölçümü: ücretsiz anahtarla pro/carbon/neon kota 0; aşağıdakiler ücretsiz (yoğunlukta 503)
    ('gemini', 'gemini-4-hydrogen'),
    ('gemini', 'gemini-3.8-flash'),
    ('gemini', 'gemini-3.7-flash'),
    ('gemini', 'gemini-3.6-flash'),
    ('gemini', 'gemini-3-flash-preview'),
    ('gemini', 'gemini-3.5-flash-lite'),
    ('openrouter', 'qwen/qwen3-coder:free'),
    ('openrouter', 'deepseek/deepseek-chat-v3.1:free'),
]


def gunluk(*a):
    print('[yönetmen]', *a, flush=True)


def oku(yol):
    return open(yol, encoding='utf-8').read() if os.path.isfile(yol) else ''


def sir_temizle(metin):
    for ad in ('GEMINI_API_KEY', 'OPENROUTER_API_KEY', 'GROQ_API_KEY', 'TELEGRAM_TOKEN', 'GITHUB_TOKEN'):
        v = os.environ.get(ad, '')
        if len(v) > 6:
            metin = metin.replace(v, '***')
    return metin


# ---------------- Telegram ----------------
def tg(metot, veri=None, dosya=None):
    tok, chat = os.environ.get('TELEGRAM_TOKEN', ''), os.environ.get('TELEGRAM_CHAT_ID', '')
    if not tok or not chat:
        return {}
    url = f'https://api.telegram.org/bot{tok}/{metot}'
    try:
        if dosya:
            sinir = '----yonetmen' + str(int(time.time()))
            govde = b''
            for k, v in {**(veri or {}), 'chat_id': chat}.items():
                govde += f'--{sinir}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
            ad, alan = os.path.basename(dosya[1]), dosya[0]
            govde += f'--{sinir}\r\nContent-Disposition: form-data; name="{alan}"; filename="{ad}"\r\n\r\n'.encode()
            govde += open(dosya[1], 'rb').read() + f'\r\n--{sinir}--\r\n'.encode()
            r = urllib.request.Request(url, data=govde, headers={'Content-Type': f'multipart/form-data; boundary={sinir}'})
        else:
            r = urllib.request.Request(url, data=json.dumps({**(veri or {}), 'chat_id': chat}).encode(),
                                       headers={'Content-Type': 'application/json'})
        with urllib.request.urlopen(r, timeout=60) as y:
            return json.loads(y.read().decode())
    except Exception as e:  # bildirim hatası işi durdurmaz
        gunluk('telegram hatası', type(e).__name__)
        return {}


def tg_yaz(metin):
    return tg('sendMessage', {'text': metin[:4000], 'disable_web_page_preview': True})


def tg_foto_indir(file_id, hedef):
    tok = os.environ.get('TELEGRAM_TOKEN', '')
    j = tg('getFile', {'file_id': file_id})
    yol = (j.get('result') or {}).get('file_path')
    if not yol:
        return None
    with urllib.request.urlopen(f'https://api.telegram.org/file/bot{tok}/{yol}', timeout=60) as y:
        open(hedef, 'wb').write(y.read())
    return hedef


# ---------------- LLM ----------------
def istek(url, veri, basliklar, zaman=300):
    r = urllib.request.Request(url, data=json.dumps(veri).encode(), headers={'Content-Type': 'application/json', **basliklar})
    try:
        with urllib.request.urlopen(r, timeout=zaman) as y:
            return y.status, json.loads(y.read().decode())
    except urllib.error.HTTPError as h:
        try:
            return h.code, json.loads(h.read().decode())
        except Exception:
            return h.code, {}
    except Exception as e:
        return 0, {'error': {'message': type(e).__name__}}


def gemini(model, sistem, gecmis):
    anahtar = os.environ.get('GEMINI_API_KEY', '')
    if not anahtar:
        return None, 'anahtar yok'
    icerik = []
    for m in gecmis:
        parcalar = []
        for p in m['parcalar']:
            if 'metin' in p:
                parcalar.append({'text': p['metin']})
            else:
                parcalar.append({'inline_data': {'mime_type': p['mime'], 'data': p['b64']}})
        icerik.append({'role': 'user' if m['rol'] == 'kullanici' else 'model', 'parts': parcalar})
    veri = {'system_instruction': {'parts': [{'text': sistem}]}, 'contents': icerik,
            'generationConfig': {'temperature': 0.6, 'maxOutputTokens': 32000}}
    kod, j = istek(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', veri,
                   {'x-goog-api-key': anahtar})
    if kod != 200:
        return None, f'{kod} {str((j.get("error") or {}).get("message", ""))[:200]}'
    try:
        aday = j['candidates'][0]
        metin = ''.join(p.get('text', '') for p in aday['content']['parts'] if not p.get('thought'))
        return metin, None
    except (KeyError, IndexError):
        return None, f'boş cevap {str(j)[:200]}'


def openai_uyumlu(taban, anahtar_adi, model, sistem, gecmis):
    anahtar = os.environ.get(anahtar_adi, '')
    if not anahtar:
        return None, 'anahtar yok'
    mesajlar = [{'role': 'system', 'content': sistem}]
    for m in gecmis:
        icerik = []
        for p in m['parcalar']:
            if 'metin' in p:
                icerik.append({'type': 'text', 'text': p['metin']})
            else:
                icerik.append({'type': 'image_url', 'image_url': {'url': f'data:{p["mime"]};base64,{p["b64"]}'}})
        if m['rol'] != 'kullanici':
            icerik = '\n'.join(x['text'] for x in icerik if x['type'] == 'text')
        mesajlar.append({'role': 'user' if m['rol'] == 'kullanici' else 'assistant', 'content': icerik})
    kod, j = istek(f'{taban}/chat/completions', {'model': model, 'messages': mesajlar, 'temperature': 0.6, 'max_tokens': 32000},
                   {'Authorization': f'Bearer {anahtar}'})
    if kod != 200:
        return None, f'{kod} {str((j.get("error") or {}).get("message", ""))[:200]}'
    try:
        return j['choices'][0]['message']['content'], None
    except (KeyError, IndexError, TypeError):
        return None, f'boş cevap {str(j)[:200]}'


def modeller():
    ozel = os.environ.get('YONETMEN_MODELLER', '').strip()
    if ozel:
        return [tuple(x.strip().split(':', 1)) for x in ozel.split(',') if ':' in x]
    return VARSAYILAN_MODELLER


SON_MODEL = {'ad': ''}


def sor(sistem, gecmis):
    """Sıradaki modelden cevap al; kota/hata olursa sonrakine geç. Aynı turda başarılı model önce denenir."""
    sira = modeller()
    if SON_MODEL['ad']:
        sira = sorted(sira, key=lambda m: 0 if f'{m[0]}:{m[1]}' == SON_MODEL['ad'] else 1)
    for saglayici, model in sira:
        for deneme in range(2):
            gunluk(f'LLM: {saglayici}/{model} (deneme {deneme + 1})')
            if saglayici == 'gemini':
                metin, hata = gemini(model, sistem, gecmis)
            elif saglayici == 'openrouter':
                metin, hata = openai_uyumlu('https://openrouter.ai/api/v1', 'OPENROUTER_API_KEY', model, sistem, gecmis)
            elif saglayici == 'groq':
                metin, hata = openai_uyumlu('https://api.groq.com/openai/v1', 'GROQ_API_KEY', model, sistem, gecmis)
            else:
                metin, hata = None, 'bilinmeyen sağlayıcı'
            if metin:
                SON_MODEL['ad'] = f'{saglayici}:{model}'
                return metin, f'{saglayici}/{model}'
            gunluk('  hata:', sir_temizle(hata or ''))
            if hata == 'anahtar yok' or (hata or '').startswith(('400', '404')):
                break
            time.sleep(20 if (hata or '').startswith('429') else 5)
    return None, None


# ---------------- Bağlam ----------------
def bolum(metin, baslik_re, son_re=r'^## '):
    """Markdown'dan bir bölümü (başlığından bir sonraki aynı düzey başlığa kadar) keser."""
    satirlar, al, cik = metin.splitlines(), False, []
    for s in satirlar:
        if re.match(baslik_re, s):
            al = True
        elif al and re.match(son_re, s):
            break
        if al:
            cik.append(s)
    return '\n'.join(cik)


def katalog():
    return {k['slug']: k for k in json.loads(oku(os.path.join(KOK, 'konseptler', 'katalog.json')))['konseptler']}


def konsept_coz(metin):
    """İstek metnindeki 'konsept: slug' ya da '#slug' ifadesini ayırır."""
    k = katalog()
    for m in re.finditer(r'(?:konsept\s*[:=]\s*|#)([a-z0-9][a-z0-9-]{1,40})', metin, flags=re.I):
        slug = m.group(1).lower()
        if slug in k or slug == 'referans':
            return slug, (metin[:m.start()] + metin[m.end():]).strip(' .,;\n')
    return '', metin


def konsept_sec(fikir):
    """'Sen seç': fikre en uygun konsepti yapay zekâ katalogdan seçer."""
    k = katalog()
    liste = '\n'.join(f'{x["slug"]} | {x["ad"]} | {", ".join(x["ne_icin"][:3])}' for x in k.values() if x['uygunluk'] == '🟢')
    cevap, _ = sor('Film fikrine görsel dili en uygun tek konsepti seç. Yalnız slug yaz, başka hiçbir şey yazma.',
                   [{'rol': 'kullanici', 'parcalar': [{'metin': f'Fikir: {fikir}\n\nKonseptler:\n{liste}'}]}])
    for aday in re.findall(r'[a-z0-9-]{2,40}', (cevap or '').lower()):
        if aday in k:
            return aday
    return 'crayon-book'


def konsept_metni(slug):
    """Konsept yolu sistem metni: KOD-KURALLARI + STYLE.md (çalışırken indirilir; CC BY-NC, repoya yazılmaz) + örnek film."""
    k = katalog()
    parca = [oku(os.path.join(KOK, 'KURALLAR', 'KONSEPT-YONETMENI.md')),
             '\n\n---\n\n# KOD-KURALLARI.md (tam metin)\n\n', oku(os.path.join(KOK, 'KURALLAR', 'KOD-KURALLARI.md')),
             '\n\n---\n\n# KAMERA-VE-DUNYA-REHBERI.md\n\n', oku(os.path.join(KOK, 'KURALLAR', 'KAMERA-VE-DUNYA-REHBERI.md'))]
    if slug == 'referans':
        liste = '\n'.join(f'{x["slug"]} | {x["ad"]} | fps {x["fps"]}' for x in k.values() if x['uygunluk'] != '🔴')
        parca.append(f'\n\n---\n\n# Referansa göre yeni stil (K2)\nKonsept listesi (slug | ad | fps):\n{liste}\n')
    else:
        x = k[slug]
        try:
            stil = urllib.request.urlopen(x['style_md'], timeout=60).read().decode('utf-8')
        except Exception as e:  # ağ hatası: STYLE.md'siz devam etme
            raise RuntimeError(f'STYLE.md indirilemedi ({slug}): {type(e).__name__}')
        parca.append(f'\n\n---\n\n# Seçilen konsept: {slug} ({x["ad"]}) · fps {x["fps"]}' + (f' · not: {x["not"]}' if x['not'] else '')
                     + f'\n\n# STYLE.md (tam metin)\n\n{stil.strip()}\n')
    s_, h_ = oku(os.path.join(KOK, 'filmler', 'ilk-deneme', 'senaryo.md')), oku(os.path.join(KOK, 'filmler', 'ilk-deneme', 'index.html'))
    parca.append(f'\n\n---\n\n# ÖRNEK FİLM (yalnız biçim için; görünümünü taklit etme)\n\n````senaryo.md\n{s_.strip()}\n````\n\n````index.html\n{h_.strip()}\n````\n')
    return ''.join(parca)


def sistem_metni():
    talimat = oku(os.path.join(KOK, 'KURALLAR', 'YONETMEN-TALIMATI.md'))
    kilavuz = oku(os.path.join(KOK, 'KURALLAR', 'MOTOR-KILAVUZU.md'))
    kod = oku(os.path.join(KOK, 'KURALLAR', 'KOD-KURALLARI.md'))
    ses = bolum(kod, r'^## 15\. ')
    senaryo = oku(os.path.join(KOK, 'KURALLAR', 'SENARYO-KURALLARI.md'))
    fizik = bolum(senaryo, r'^## 18\. ')
    gorsel = oku(os.path.join(KOK, 'KURALLAR', 'KAMERA-VE-DUNYA-REHBERI.md'))
    parca = [talimat, '\n\n---\n\n# KAMERA-VE-DUNYA-REHBERI.md (bağlayıcı: kamera, sahneleme, ışık, renk, yaşayan dünya)\n\n', gorsel,
             '\n\n---\n\n# MOTOR-KILAVUZU.md (tam metin)\n\n', kilavuz,
             '\n\n---\n\n', oku(os.path.join(KOK, 'ortak', 'varlik', 'POLYHAVEN-SECKI.md')),
             '\n\n---\n\n# KOD-KURALLARI §15 — ses sözleşmesi (EV türleri, MUSIC enstrümanları)\n\n', ses,
             '\n\n---\n\n# SENARYO-KURALLARI §18 — fizik ve mantık ilkeleri (P1–P12)\n\n', fizik,
             '\n\n---\n\n# ÖRNEK FİLMLER (hattan geçmiş, çalışan; biçimi aynen izle)\n']
    for d in sorted(glob.glob(os.path.join(KOK, 'ornekler', '*'))):
        s, h = oku(os.path.join(d, 'senaryo.md')), oku(os.path.join(d, 'index.html'))
        if s and h:
            parca.append(f'\n## Örnek: {os.path.basename(d)}\n\n````senaryo.md\n{s.strip()}\n````\n\n````index.html\n{h.strip()}\n````\n')
    return ''.join(parca)


def ayikla(metin):
    """LLM cevabından FILM_ID ve iki dosyayı çıkarır."""
    fid = re.search(r'FILM_ID:\s*`?([a-z0-9][a-z0-9-]{1,38}[a-z0-9])', metin)
    dosyalar = {}
    for m in re.finditer(r'^(`{3,})\s*(senaryo\.md|index\.html)\s*\n(.*?)\n\1\s*$', metin, flags=re.S | re.M):
        dosyalar[m.group(2)] = m.group(3).strip() + '\n'
    if not fid and 'senaryo.md' in dosyalar:
        fid = re.search(r'^film_id:\s*([a-z0-9][a-z0-9-]{1,38}[a-z0-9])', dosyalar['senaryo.md'], flags=re.M)
    return (fid.group(1) if fid else ''), dosyalar


def resim_parca(yol, mime='image/jpeg'):
    return {'mime': mime, 'b64': base64.b64encode(open(yol, 'rb').read()).decode()}


# ---------------- Deneme ----------------
def dene(film):
    env = {**os.environ, 'SADECE_KONTROL': '1', 'KAYNAK': 'filmler', 'FILM': film, 'ISLEM': 'prova', 'KONSEPT': 'senaryodaki'}
    subprocess.run(['bash', 'scripts/uret.sh'], env=env, cwd=KOK, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=1500)
    durum = oku(os.path.join(OUT, 'durum.txt')).strip() or 'baslamadi'
    try:
        dog = json.loads(oku(os.path.join(OUT, 'dogrulama.json')) or '{}')
    except json.JSONDecodeError:
        dog = {}
    hatalar = list(dog.get('hatalar', []))
    uyarilar = list(dog.get('uyarilar', []))
    if durum == 'gorsel':
        log = '\n'.join(oku(os.path.join(OUT, 'gorsel.log')).strip().splitlines()[-6:])
        hatalar.append({'kod': '—', 'kural': 'fon', 'mesaj': 'Fon görseli üretilemedi (görsel kotası dolmuş ya da servis kapalı olabilir). '
                        f'`fon` nesnesini kaldır, sahneyi motorun kendi nesneleriyle kur.\n{log}'})
    elif durum == 'varlik':
        log = '\n'.join(oku(os.path.join(OUT, 'varlik.log')).strip().splitlines()[-6:])
        hatalar.append({'kod': '—', 'kural': 'M19', 'mesaj': 'Poly Haven varlığı indirilemedi: kimlik seçkide yok ya da türü yanlış '
                        f'(model kimliği HDRI yerine vb.). Yalnız "Poly Haven seçkisi" listesindeki kimlikleri kullan.\n{log}'})
    elif durum not in ('kontrol-tamam', 'dogrulama') and not hatalar:
        log ='\n'.join((oku(os.path.join(OUT, 'kontrol.log')) or oku(os.path.join(OUT, 'dogrulama.log'))).strip().splitlines()[-12:])
        hatalar.append({'kod': '—', 'kural': '—', 'mesaj': f'Deneme "{durum}" aşamasında durdu. Günlük sonu:\n{log}'})
    return durum, hatalar, uyarilar, dog


def kontak(dog, hedef):
    """Aralık kareleri ve ölçüt karelerinden zaman etiketli kontak sayfası (LLM'in bakması için)."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return None
    kareler = sorted(dog.get('stills', []), key=lambda x: (0 if x.get('tur') == 'aralik' else 1, x.get('t', 0)))
    kareler = [k for k in kareler if os.path.isfile(os.path.join(OUT, 'kareler', k.get('dosya', '')))][:24]
    if not kareler:
        return None
    w, h, sut = 400, 225, 4
    sat = (len(kareler) + sut - 1) // sut
    tuval = Image.new('RGB', (sut * w, sat * (h + 22)), (20, 20, 24))
    c = ImageDraw.Draw(tuval)
    for i, k in enumerate(kareler):
        im = Image.open(os.path.join(OUT, 'kareler', k['dosya'])).convert('RGB').resize((w, h))
        x, y = (i % sut) * w, (i // sut) * (h + 22)
        tuval.paste(im, (x, y + 22))
        etiket = f't={k.get("t")} sn' + (f'  {k.get("id")}' if k.get('tur') == 'olcut' else '')
        c.text((x + 6, y + 5), etiket, fill=(240, 240, 240))
    tuval.save(hedef, quality=82)
    return hedef


def rapor_metni(film, rev, hatalar, uyarilar):
    s = [f'HATA RAPORU — {film} {rev} — hızlı deneme']
    for h in hatalar:
        s.append(f'{h.get("kod")} [{h.get("kural", "—")}] {h.get("mesaj")}')
    if uyarilar:
        s.append('Uyarılar: ' + ' | '.join(f'{u.get("kod")} {u.get("mesaj")}' for u in uyarilar[:8]))
    if any(str(h.get('kod')) in ('E08', 'E09', 'E13') for h in hatalar):
        s.append('Not: E08/E09/E13 motor kaynaklı olabilir; tanımında rastgelelik ya da kendi kodun (kur/her kancası) yoksa başka alanlara dokunma, yalnız diğer hataları düzelt.')
    s.append('Kök nedeni bul ve düzelt. İki dosyayı TAM olarak yeniden yaz (Y3 biçimi, aynı FILM_ID, revizyon +1).')
    return '\n'.join(s)


def yaz_dosyalar(film, dosyalar):
    d = os.path.join(KOK, 'filmler', film)
    os.makedirs(d, exist_ok=True)
    for ad, icerik in dosyalar.items():
        open(os.path.join(d, ad), 'w', encoding='utf-8', newline='\n').write(icerik)


def git(*a):
    return subprocess.run(['git', *a], cwd=KOK, capture_output=True, text=True)


def main():
    global ISTEK, KONSEPT
    if not ISTEK and not DUZELT and not KONSEPT:
        gunluk('İstek boş.')
        return 1
    if not KONSEPT:
        KONSEPT, ISTEK = konsept_coz(ISTEK)
    if DUZELT and not KONSEPT:       # konsept filmi düzeltiliyorsa aynı yoldan
        m = re.search(r'^konsept:\s*([a-z0-9-]+)', oku(os.path.join(KOK, 'filmler', DUZELT, 'senaryo.md')), flags=re.M)
        if m and m.group(1) in katalog() and not MOD:
            KONSEPT = m.group(1)
    if KONSEPT == 'oto':
        KONSEPT = konsept_sec(ISTEK)
        tg_yaz(f'🎨 Seçilen stil: {katalog()[KONSEPT]["ad"]}')
    if KONSEPT and KONSEPT != 'referans' and KONSEPT not in katalog():
        tg_yaz(f'⚠️ Bilinmeyen konsept: {KONSEPT}')
        return 1
    try:
        sistem = konsept_metni(KONSEPT) if KONSEPT else sistem_metni()
    except RuntimeError as e:
        tg_yaz(f'⚠️ {e}')
        return 1
    gunluk('konsept:', KONSEPT or '(3B motor)')
    gunluk(f'sistem metni {len(sistem) // 1024} KB')
    ilk = []
    if DUZELT:
        if not ID_RE.match(DUZELT) or not os.path.isdir(os.path.join(KOK, 'filmler', DUZELT)):
            tg_yaz(f'⚠️ Düzeltilecek film bulunamadı: {DUZELT}')
            return 1
        s, h = oku(os.path.join(KOK, 'filmler', DUZELT, 'senaryo.md')), oku(os.path.join(KOK, 'filmler', DUZELT, 'index.html'))
        ilk.append({'metin': f'Mevcut film ({DUZELT}):\n\n````senaryo.md\n{s.strip()}\n````\n\n````index.html\n{h.strip()}\n````\n\n'
                             f'Kullanıcının düzeltme notu (Y5): {ISTEK or "(not yok: kendi gözünle iyileştir)"}'})
    else:
        ek = f'\nİstenen görünüm (mod): {MOD}' if MOD else ''
        if KONSEPT:
            fikir = ISTEK or 'Bu konsepti en iyi gösterecek, küçük bir hikâyesi olan özgün bir kısa film.'
            ad = 'referansa göre yeni stil (K2)' if KONSEPT == 'referans' else KONSEPT
            ilk.append({'metin': f'Kullanıcının film isteği:\n\n{fikir}\n\nKonsept: {ad}. K4 biçiminde filmi yaz.'})
        else:
            ilk.append({'metin': f'Kullanıcının film isteği:\n\n{ISTEK}{ek}\n\nY3 biçiminde filmi yaz.'})
    os.makedirs(OUT, exist_ok=True)
    for i, fid in enumerate(FOTO[:3]):
        yol = tg_foto_indir(fid.strip(), os.path.join(OUT, f'referans{i}.jpg'))
        if yol:
            ilk.append(resim_parca(yol))
            ilk[0]['metin'] += f'\n\nReferans görsel {i + 1} ekte ({"K2" if KONSEPT else "Y6: mod ornek"}).'

    gecmis = [{'rol': 'kullanici', 'parcalar': ilk}]
    tg_yaz('🎬 Yönetmen çalışıyor: senaryo ve çekim planı yazılıyor…')
    cevap, model = sor(sistem, gecmis)
    if not cevap:
        tg_yaz('⚠️ Yapay zekâ cevap vermedi (kota ya da bağlantı). Biraz sonra tekrar dene.')
        return 1
    film, dosyalar = ayikla(cevap)
    if DUZELT:
        film = DUZELT
    if not film or set(dosyalar) != {'senaryo.md', 'index.html'}:
        gecmis += [{'rol': 'model', 'parcalar': [{'metin': cevap}]},
                   {'rol': 'kullanici', 'parcalar': [{'metin': 'Cevap Y3 biçiminde değil. FILM_ID satırı ve iki dosya (````senaryo.md ve ````index.html) tam olarak gerekli. Yeniden yaz.'}]}]
        cevap, model = sor(sistem, gecmis)
        film2, dosyalar = ayikla(cevap or '')
        film = DUZELT or film2
        if not film or set(dosyalar) != {'senaryo.md', 'index.html'}:
            tg_yaz('⚠️ Yapay zekâ geçerli bir film dosyası üretemedi.')
            return 1
    if not DUZELT and os.path.isdir(os.path.join(KOK, 'filmler', film)):
        eski = film
        film = f'{film[:30]}-{time.strftime("%m%d%H%M")}'
        dosyalar = {k: v.replace(eski, film) for k, v in dosyalar.items()}
    yaz_dosyalar(film, dosyalar)
    gunluk('film:', film, 'model:', model)

    son_temiz = False
    for tur in range(1, TUR + 1):
        durum, hatalar, uyarilar, dog = dene(film)
        rev = (dog.get('film') or {}).get('revizyon', '')
        gunluk(f'tur {tur}: durum={durum} hata={len(hatalar)} uyarı={len(uyarilar)}')
        gecmis.append({'rol': 'model', 'parcalar': [{'metin': cevap}]})
        if hatalar:
            tg_yaz(f'🔧 {film}: {tur}. deneme — {len(hatalar)} hata düzeltiliyor ({", ".join(sorted({str(h.get("kod")) for h in hatalar}))})')
            gecmis.append({'rol': 'kullanici', 'parcalar': [{'metin': rapor_metni(film, rev, hatalar, uyarilar)}]})
        else:
            sayfa = kontak(dog, os.path.join(OUT, 'yonetmen_kontak.jpg'))
            ck = '\n'.join(f'- {c.get("id")} ({c.get("t")} sn): {c.get("olcut", "")}' for c in ((json.loads(oku(os.path.join(OUT, 'meta.json')) or '{}').get('CHECKS')) or []))
            uy = ('\nUyarılar: ' + ' | '.join(f'{u.get("kod")} {u.get("mesaj")}' for u in uyarilar[:8])) if uyarilar else ''
            parca = [{'metin': f'Deneme hatasız geçti ({film} {rev}). Ekte filmden kareler var (üstlerinde saniye). '
                               f'Kabul ölçütleri:\n{ck}{uy}\n\nKarelere bak ve Y4\'e göre karar ver: sorun varsa iki dosyayı tam yeniden yaz, yoksa yalnız TAMAM yaz.'}]
            if sayfa:
                parca.append(resim_parca(sayfa))
            gecmis.append({'rol': 'kullanici', 'parcalar': parca})
        if tur == TUR and not hatalar:
            son_temiz = True
            break
        cevap, model = sor(sistem, gecmis)
        if not cevap:
            break
        if re.match(r'^\s*`*\s*TAMAM\b', cevap) and not hatalar:
            son_temiz = True
            gunluk('LLM: TAMAM')
            break
        f2, yeni = ayikla(cevap)
        if set(yeni) != {'senaryo.md', 'index.html'}:
            gunluk('düzeltme cevabı biçimsiz; önceki hal korunuyor')
            if not hatalar:
                son_temiz = True
                break
            continue
        if f2 and f2 != film:
            yeni = {k: v.replace(f2, film) for k, v in yeni.items()}
        yaz_dosyalar(film, yeni)
        if tur == TUR:
            durum, hatalar, uyarilar, dog = dene(film)
            son_temiz = not hatalar

    # commit ve prova
    git('config', 'user.name', 'film-yonetmeni[bot]')
    git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com')
    git('add', f'filmler/{film}')
    r = git('commit', '-m', f'yönetmen: {film} [bot]')
    if r.returncode == 0:
        for _ in range(3):
            if git('push', 'origin', 'HEAD:main').returncode == 0:
                break
            git('pull', '--rebase', 'origin', 'main')
    with open(os.environ.get('GITHUB_OUTPUT', os.devnull), 'a') as f:
        f.write(f'film={film}\ntemiz={"true" if son_temiz else "false"}\n')
    if son_temiz:
        tg_yaz(f'✅ {film}: denemeler geçti ({model}). Prova videosu çiziliyor; birkaç dakika içinde burada.')
    else:
        tg_yaz(f'⚠️ {film}: {TUR} turda tüm hatalar giderilemedi; yine de prova deneniyor, rapor gelecek.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
