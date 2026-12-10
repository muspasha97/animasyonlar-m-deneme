#!/usr/bin/env python3
"""Ücretsiz LLM sağlayıcılarındaki modelleri listeler ve kısa bir deneme çağrısı yapar.

Anahtarlar ortam değişkenlerinden okunur (GEMINI_API_KEY, GROQ_API_KEY,
OPENROUTER_API_KEY); hiçbiri basılmaz. Sonuç: cikti/modeller.json + özet.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

SORU = 'Sadece "tamam" yaz.'


def istek(url, veri=None, basliklar=None, zaman=60):
    b = {'Content-Type': 'application/json', 'User-Agent': 'animasyon-fabrikasi'}
    b.update(basliklar or {})
    govde = json.dumps(veri).encode() if veri is not None else None
    r = urllib.request.Request(url, data=govde, headers=b)
    try:
        with urllib.request.urlopen(r, timeout=zaman) as y:
            return y.status, json.loads(y.read().decode())
    except urllib.error.HTTPError as h:
        try:
            return h.code, json.loads(h.read().decode())
        except Exception:
            return h.code, {}
    except Exception as e:
        return 0, {'hata': type(e).__name__}


def kisa_hata(kod, j):
    if kod == 200:
        return 'ok'
    e = j.get('error') if isinstance(j, dict) else None
    if isinstance(e, dict):
        return f"{kod} {str(e.get('message', ''))[:140]}"
    return f'{kod} {str(j)[:140]}'


def gemini(anahtar):
    sonuc = {'modeller': [], 'deneme': {}}
    url = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200'
    kod, j = istek(url, basliklar={'x-goog-api-key': anahtar})
    if kod != 200:
        sonuc['hata'] = kisa_hata(kod, j)
        return sonuc
    for m in j.get('models', []):
        if 'generateContent' not in m.get('supportedGenerationMethods', []):
            continue
        sonuc['modeller'].append({
            'ad': m['name'].split('/', 1)[1],
            'giris': m.get('inputTokenLimit'),
            'cikis': m.get('outputTokenLimit'),
            'dusunme': m.get('thinking'),
        })
    # Yalnızca metin üreten, önizleme olmayan ana adayları dene
    adaylar = [m['ad'] for m in sonuc['modeller']
               if ('gemini' in m['ad'] or 'gemma' in m['ad'])
               and not any(k in m['ad'] for k in ('image', 'tts', 'audio', 'embed', 'live', 'robotics', 'computer'))]
    for ad in adaylar[:30]:
        kod, j = istek(
            f'https://generativelanguage.googleapis.com/v1beta/models/{ad}:generateContent',
            {'contents': [{'parts': [{'text': SORU}]}], 'generationConfig': {'maxOutputTokens': 2000}},
            {'x-goog-api-key': anahtar})
        sonuc['deneme'][ad] = kisa_hata(kod, j)
        time.sleep(1.5)
    return sonuc


def openai_uyumlu(taban, anahtar, filtre=None, deneme_sayisi=25):
    sonuc = {'modeller': [], 'deneme': {}}
    bas = {'Authorization': f'Bearer {anahtar}'}
    kod, j = istek(f'{taban}/models', basliklar=bas)
    if kod != 200:
        sonuc['hata'] = kisa_hata(kod, j)
        return sonuc
    for m in j.get('data', []):
        if filtre and not filtre(m):
            continue
        sonuc['modeller'].append({
            'ad': m['id'],
            'baglam': m.get('context_window') or m.get('context_length'),
        })
    for m in sonuc['modeller'][:deneme_sayisi]:
        kod, j = istek(f'{taban}/chat/completions',
                       {'model': m['ad'], 'messages': [{'role': 'user', 'content': SORU}],
                        'max_tokens': 400}, bas)
        sonuc['deneme'][m['ad']] = kisa_hata(kod, j)
        time.sleep(2)
    return sonuc


def main():
    os.makedirs('cikti', exist_ok=True)
    tum = {}
    a = os.environ.get('GEMINI_API_KEY', '').strip()
    if a:
        tum['gemini'] = gemini(a)
    a = os.environ.get('GROQ_API_KEY', '').strip()
    if a:
        tum['groq'] = openai_uyumlu(
            'https://api.groq.com/openai/v1', a,
            lambda m: not any(k in m['id'] for k in ('whisper', 'tts', 'guard', 'playai')))
    a = os.environ.get('OPENROUTER_API_KEY', '').strip()
    if a:
        tum['openrouter'] = openai_uyumlu(
            'https://openrouter.ai/api/v1', a,
            lambda m: m['id'].endswith(':free'), deneme_sayisi=40)
    # Cloudflare Workers AI: ücretsiz görsel üretimi (FLUX schnell) denemesi
    hesap, cf = os.environ.get('CLOUDFLARE_ACCOUNT_ID', '').strip(), os.environ.get('CLOUDFLARE_API_TOKEN', '').strip()
    if hesap and cf:
        kod, j = istek(f'https://api.cloudflare.com/client/v4/accounts/{hesap}/ai/run/@cf/black-forest-labs/flux-1-schnell',
                       {'prompt': 'a paper boat floating in a stone canal at night, rain, warm street lamp, cinematic', 'steps': 4},
                       {'Authorization': f'Bearer {cf}'}, zaman=120)
        sonuc = {'modeller': [{'ad': 'flux-1-schnell'}], 'deneme': {}}
        if kod == 200 and isinstance(j, dict) and (j.get('result') or {}).get('image'):
            import base64
            open('cikti/flux.jpg', 'wb').write(base64.b64decode(j['result']['image']))
            sonuc['deneme']['flux-1-schnell'] = 'ok'
        else:
            hata = (j.get('errors') or [{}])[0].get('message', '') if isinstance(j, dict) else ''
            sonuc['deneme']['flux-1-schnell'] = f'{kod} {str(hata)[:160]}'
        tum['cloudflare'] = sonuc
    with open('cikti/modeller.json', 'w', encoding='utf-8') as f:
        json.dump(tum, f, ensure_ascii=False, indent=1)
    satirlar = ['# Ücretsiz modeller', '']
    for saglayici, s in tum.items():
        satirlar.append(f'## {saglayici}')
        if 'hata' in s:
            satirlar.append(f"- liste hatası: {s['hata']}")
        for m in s['modeller']:
            d = s['deneme'].get(m['ad'], '—')
            ek = m.get('giris') or m.get('baglam') or ''
            satirlar.append(f"- `{m['ad']}` {ek} → {d}")
        satirlar.append('')
    metin = '\n'.join(satirlar)
    print(metin)
    oz = os.environ.get('GITHUB_STEP_SUMMARY')
    if oz:
        with open(oz, 'a', encoding='utf-8') as f:
            f.write(metin + '\n')
    if not tum:
        print('Hiç anahtar yok.', file=sys.stderr)


if __name__ == '__main__':
    main()
