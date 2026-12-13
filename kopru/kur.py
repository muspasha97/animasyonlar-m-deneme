#!/usr/bin/env python3
"""Köprü kurulum yardımcısı (kopru.yml çalıştırır). Sırlar yalnızca ortamdan okunur, asla yazdırılmaz.

  python kopru/kur.py altalan   # Cloudflare workers.dev alt alanını bul (yoksa oluştur) → GITHUB_ENV: KOPRU_URL
  python kopru/kur.py sirlar    # wrangler secret bulk için geçici JSON (kopru/.sirlar.json)
  python kopru/kur.py telegram  # webhook, menü düğmesi, komut listesi; sahip varsa "hazır" mesajı
"""
import hashlib
import json
import os
import secrets
import sys
import urllib.request

ORT = os.environ
AD = 'film-kopru'


def istek(url, veri=None, metot=None, basliklar=None):
    b = {'content-type': 'application/json', **(basliklar or {})}
    r = urllib.request.Request(url, data=json.dumps(veri).encode() if veri is not None else None,
                               headers=b, method=metot or ('POST' if veri is not None else 'GET'))
    try:
        with urllib.request.urlopen(r, timeout=60) as y:
            return json.loads(y.read().decode())
    except urllib.error.HTTPError as e:
        try:
            return json.loads(e.read().decode())
        except Exception:
            return {'success': False, 'ok': False, 'errors': [{'message': f'HTTP {e.code}'}]}


def cf(yol, veri=None, metot=None):
    return istek(f'https://api.cloudflare.com/client/v4/accounts/{ORT["CLOUDFLARE_ACCOUNT_ID"]}{yol}', veri, metot,
                 {'authorization': f'Bearer {ORT["CLOUDFLARE_API_TOKEN"]}'})


def tg(metot, veri):
    return istek(f'https://api.telegram.org/bot{ORT["TELEGRAM_TOKEN"]}/{metot}', veri)


def webhook_sirri():
    return hashlib.sha256(('film-kopru:' + ORT['TELEGRAM_TOKEN']).encode()).hexdigest()[:48]


def sahip():
    c = ORT.get('TELEGRAM_CHAT_ID', '').strip()
    return c if c.lstrip('-').isdigit() else ''


def altalan():
    r = cf('/workers/subdomain')
    alt = (r.get('result') or {}).get('subdomain') if r.get('success') else None
    if not alt:
        aday = 'film-' + secrets.token_hex(3)
        r = cf('/workers/subdomain', {'subdomain': aday}, 'PUT')
        alt = (r.get('result') or {}).get('subdomain') if r.get('success') else None
        if not alt:
            print('::error::workers.dev alt alanı bulunamadı/oluşturulamadı. Cloudflare panelinde bir kez '
                  'Workers & Pages sayfasını açıp alt alan seç, sonra bu işi tekrar çalıştır. '
                  f'Ayrıntı: {r.get("errors")}')
            sys.exit(1)
    url = f'https://{AD}.{alt}.workers.dev'
    print(f'Köprü adresi: {url}')
    with open(ORT['GITHUB_ENV'], 'a') as f:
        f.write(f'KOPRU_URL={url}\n')


def sirlar():
    veri = {'TELEGRAM_TOKEN': ORT['TELEGRAM_TOKEN'], 'TELEGRAM_CHAT_ID': sahip() or 'yok',
            'GH_TOKEN': ORT['GH_TOKEN'], 'WEBHOOK_SECRET': webhook_sirri()}
    with open(os.path.join(os.path.dirname(__file__), '.sirlar.json'), 'w') as f:
        json.dump(veri, f)


def telegram():
    url = ORT['KOPRU_URL']
    r = tg('setWebhook', {'url': f'{url}/telegram', 'secret_token': webhook_sirri(), 'max_connections': 5,
                          'allowed_updates': ['message', 'callback_query'], 'drop_pending_updates': True})
    print('setWebhook:', r.get('ok'), r.get('description', ''))
    if not r.get('ok'):
        print('::error::Telegram webhook kurulamadı (TELEGRAM_TOKEN doğru mu?).')
        sys.exit(1)
    tg('setChatMenuButton', {'menu_button': {'type': 'web_app', 'text': '🎨 Konseptler',
                                             'web_app': {'url': f'{url}/galeri?v={ORT.get("GITHUB_SHA", "0")[:7]}'}}})
    tg('setMyCommands', {'commands': [
        {'command': 'yardim', 'description': 'Nasıl kullanılır'},
        {'command': 'liste', 'description': 'Stillerin kısa listesi'},
        {'command': 'konsept', 'description': 'Resimli konsept galerisi (tümü)'},
        {'command': 'prova', 'description': 'Prova üret: /prova film-kimligi'},
        {'command': 'final', 'description': 'Final üret: /final film-kimligi'},
        {'command': 'paket', 'description': 'GPT paketi: /paket film-kimligi [konsept]'},
        {'command': 'durum', 'description': 'Son çalışmalar'},
    ]})
    ben = tg('getMe', {}).get('result', {})
    if sahip():
        tg('sendMessage', {'chat_id': sahip(), 'text': '✅ Köprü hazır. GPT\'nin cevabını 📋 Yapıştır ile gönderebilirsin. /yardim'})
        print(f'Hazır. Bot: @{ben.get("username", "?")}')
    else:
        print(f'::notice::Bot hazır: @{ben.get("username", "?")}. Telegram\'da bota /start yaz; bot sohbet kimliğini söyleyecek. '
              'Onu TELEGRAM_CHAT_ID sırrı olarak ekle ve bu işi bir kez daha çalıştır.')


if __name__ == '__main__':
    {'altalan': altalan, 'sirlar': sirlar, 'telegram': telegram}[sys.argv[1]]()
