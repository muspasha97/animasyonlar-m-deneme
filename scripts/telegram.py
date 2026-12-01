#!/usr/bin/env python3
"""Actions → Telegram bildirimi. Yapay zekâ yok, yalnızca standart kütüphane.

Kullanım:
  python scripts/telegram.py basladi               # ⏳ üretim başladı
  python scripts/telegram.py sonuc                 # rapor + kontak sayfası + video (+ düğmeler)
  python scripts/telegram.py hata <dosya.md>       # istek hatası (hazırla işi)
  python scripts/telegram.py belge <dosya> [not]   # dosya gönder (ör. LLM-PAKETI.md)

Ortam: TELEGRAM_TOKEN, TELEGRAM_CHAT_ID (GitHub Secrets). Biri yoksa sessizce çıkar.
Her durumda 0 döner: bildirim hatası filmi kırmızıya çevirmez.
"""
import html
import json
import mimetypes
import os
import re
import sys
import urllib.request
import uuid

TOKEN = os.environ.get('TELEGRAM_TOKEN', '').strip()
CHAT = os.environ.get('TELEGRAM_CHAT_ID', '').strip()
KOK = os.getcwd()
OUT = os.path.join(KOK, 'cikti')
FILM, ISLEM = os.environ.get('FILM', '?'), os.environ.get('ISLEM', '?')
REPO, RUN = os.environ.get('GITHUB_REPOSITORY', ''), os.environ.get('GITHUB_RUN_ID', '')
RUN_URL = f'{os.environ.get("GITHUB_SERVER_URL", "https://github.com")}/{REPO}/actions/runs/{RUN}'
VIDEO_SINIR = 49 * 1024 * 1024  # Bot API sendVideo üst sınırı 50 MB


def api(metot, alanlar=None, dosya=None):
    url = f'https://api.telegram.org/bot{TOKEN}/{metot}'
    alanlar = {k: (json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else str(v))
               for k, v in (alanlar or {}).items()}
    if dosya:
        alan_adi, yol, ad = dosya
        sinir = uuid.uuid4().hex
        govde = bytearray()
        for k, v in alanlar.items():
            govde += f'--{sinir}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n'.encode() + v.encode() + b'\r\n'
        tur = mimetypes.guess_type(ad)[0] or 'application/octet-stream'
        govde += (f'--{sinir}\r\nContent-Disposition: form-data; name="{alan_adi}"; filename="{ad}"\r\n'
                  f'Content-Type: {tur}\r\n\r\n').encode()
        with open(yol, 'rb') as f:
            govde += f.read()
        govde += f'\r\n--{sinir}--\r\n'.encode()
        istek = urllib.request.Request(url, data=bytes(govde), headers={'Content-Type': f'multipart/form-data; boundary={sinir}'})
    else:
        istek = urllib.request.Request(url, data=json.dumps(alanlar, ensure_ascii=False).encode(),
                                       headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(istek, timeout=300) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        # token asla yazdırılmaz; yalnızca Telegram'ın açıklaması
        print(f'telegram {metot}: HTTP {e.code} {e.read().decode(errors="replace")[:300]}')
    except Exception as e:  # ağ hatası
        print(f'telegram {metot}: {type(e).__name__}')
    return {}


def mesaj(metin, dugmeler=None):
    a = {'chat_id': CHAT, 'text': metin[:4096], 'parse_mode': 'HTML', 'disable_web_page_preview': 'true'}
    if dugmeler:
        a['reply_markup'] = {'inline_keyboard': dugmeler}
    return api('sendMessage', a)


def belge(yol, not_=''):
    return api('sendDocument', {'chat_id': CHAT, 'caption': not_[:1000], 'parse_mode': 'HTML'},
               ('document', yol, os.path.basename(yol)))


def oku(ad, varsayilan=''):
    yol = os.path.join(OUT, ad)
    return open(yol, encoding='utf-8', errors='replace').read() if os.path.isfile(yol) else varsayilan


def e(s):
    return html.escape(str(s), quote=False)


def dugmeler_icin(basarili):
    if not re.fullmatch(r'[a-z0-9-]{3,40}', FILM):
        return None
    if basarili and ISLEM == 'prova':
        return [[{'text': '🎬 Finali üret', 'callback_data': f'final:{FILM}'},
                 {'text': '🔁 Tekrar prova', 'callback_data': f'prova:{FILM}'}]]
    if basarili and ISLEM == 'final':
        return [[{'text': '🔁 Finali tekrar üret', 'callback_data': f'final:{FILM}'}]]
    return [[{'text': '🔁 Tekrar dene (prova)', 'callback_data': f'prova:{FILM}'}]]


def sonuc():
    t = {}
    try:
        t = json.loads(oku('telegram.json', '{}'))
    except json.JSONDecodeError:
        pass
    basarili = bool(t.get('basarili'))
    satirlar = [f'{"✅" if basarili else "❌"} <b>{e(FILM)}</b> · {e(ISLEM.upper())} · '
                f'{"tamamlandı" if basarili else "durdu (" + e(t.get("durum", "?")) + ")"}']
    for s in t.get('satirlar', []):
        satirlar.append(e(s))
    if t.get('video_url'):
        satirlar.append(f'🎞️ <a href="{e(t["video_url"])}">Videoyu indir (tam kalite)</a>')
    satirlar.append(f'🔧 <a href="{e(RUN_URL)}">Actions çalışması</a>')
    hatalar = t.get('hatalar', [])
    if hatalar:
        satirlar.append('')
        satirlar.append(f'<b>Hatalar ({len(hatalar)}):</b>')
        for h in hatalar[:8]:
            satirlar.append('• ' + e(h)[:300])
    if basarili and ISLEM == 'prova':
        satirlar.append('\nBeğendiysen <b>🎬 Finali üret</b>. Bir şey tutmuyorsa GPT\'ye söyle; yeni cevabı '
                        '<b>📋 Yapıştır</b> ile gönder.')
    elif not basarili:
        satirlar.append('\nAşağıdaki metni olduğu gibi GPT\'ye yapıştır; düzeltilmiş cevabı <b>📋 Yapıştır</b> ile gönder.')

    kontak = os.path.join(OUT, 'kontak.jpg')
    if os.path.isfile(kontak):
        api('sendPhoto', {'chat_id': CHAT, 'caption': f'{FILM} · kontak sayfası'}, ('photo', kontak, 'kontak.jpg'))

    video = os.path.join(OUT, 'film.mp4')
    dug = dugmeler_icin(basarili)
    if basarili and os.path.isfile(video) and os.path.getsize(video) <= VIDEO_SINIR:
        mesaj('\n'.join(satirlar))
        ayar = t.get('ayar', {})
        a = {'chat_id': CHAT, 'caption': f'{FILM}-{ISLEM}.mp4', 'supports_streaming': 'true',
             'reply_markup': {'inline_keyboard': dug} if dug else {}}
        for k in ('width', 'height', 'duration'):
            if ayar.get(k):
                a[k] = int(float(ayar[k]))
        if not dug:
            a.pop('reply_markup')
        r = api('sendVideo', a, ('video', video, f'{FILM}-{ISLEM}.mp4'))
        if not r.get('ok'):
            mesaj('Video Telegram\'a yüklenemedi; yukarıdaki bağlantıdan indir.', dug)
    else:
        if basarili and os.path.isfile(video):
            satirlar.append(f'\n(Video {os.path.getsize(video) // (1024 * 1024)} MB: Telegram sınırı 50 MB, bağlantıdan indir.)')
        mesaj('\n'.join(satirlar), dug)

    llm = t.get('llm', '')
    if llm:
        if len(llm) <= 3800:
            mesaj(f'<pre>{e(llm)}</pre>')
        else:
            yol = os.path.join(OUT, f'{FILM}-hata-raporu.txt')
            open(yol, 'w', encoding='utf-8').write(llm)
            belge(yol, 'Hata raporu (uzun): dosyayı GPT\'ye ver.')


def main():
    if not TOKEN or not CHAT:
        print('Telegram sırları yok (TELEGRAM_TOKEN / TELEGRAM_CHAT_ID); bildirim atlandı.')
        return
    is_ = sys.argv[1] if len(sys.argv) > 1 else 'sonuc'
    if is_ == 'basladi':
        mesaj(f'⏳ <b>{e(FILM)}</b> · {e(ISLEM)} başladı. Bitince video buraya gelecek '
              f'({"~3–6 dk" if ISLEM == "prova" else "~10–30 dk"}). <a href="{e(RUN_URL)}">İzle</a>')
    elif is_ == 'sonuc':
        sonuc()
    elif is_ == 'hata' and len(sys.argv) > 2 and os.path.isfile(sys.argv[2]):
        metin = open(sys.argv[2], encoding='utf-8', errors='replace').read()
        metin = re.sub(r'^#+\s*', '', metin, flags=re.M).replace('`', '')
        mesaj(e(metin.strip()) + f'\n\n🔧 <a href="{e(RUN_URL)}">Actions çalışması</a>')
    elif is_ == 'belge' and len(sys.argv) > 2 and os.path.isfile(sys.argv[2]):
        belge(sys.argv[2], e(sys.argv[3]) if len(sys.argv) > 3 else '')
    else:
        print('kullanım: telegram.py basladi|sonuc|hata <dosya>|belge <dosya> [not]')


if __name__ == '__main__':
    try:
        main()
    except Exception as ex:  # bildirim asla işi düşürmez
        print(f'telegram.py: {type(ex).__name__}: {ex}')
    sys.exit(0)
