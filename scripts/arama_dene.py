"""Deney: ücretsiz anahtarla Google araması (Gemini grounding), DuckDuckGo ve Commons araması çalışıyor mu?
Anahtar hiçbir yere yazılmaz; yalnız durum kodları ve kısa özetler basılır."""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

ANAHTAR = os.environ.get('GEMINI_API_KEY', '')
SORU = 'Beşiktaş bu hafta hangi maçı oynadı ve skor neydi? Kısa cevap ver, kaynak göster.'


def post(url, veri, bas):
    r = urllib.request.Request(url, data=json.dumps(veri).encode(), headers={'content-type': 'application/json', **bas})
    try:
        with urllib.request.urlopen(r, timeout=120) as y:
            return y.status, json.loads(y.read().decode())
    except urllib.error.HTTPError as h:
        try:
            return h.code, json.loads(h.read().decode())
        except Exception:
            return h.code, {}


def liste():
    r = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', headers={'x-goog-api-key': ANAHTAR})
    with urllib.request.urlopen(r, timeout=60) as y:
        return [m['name'].split('/')[-1] for m in json.loads(y.read().decode()).get('models', []) if 'generateContent' in m.get('supportedGenerationMethods', [])]


def duz(model):
    kod, j = post(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
                  {'contents': [{'role': 'user', 'parts': [{'text': 'Merhaba de.'}]}]}, {'x-goog-api-key': ANAHTAR})
    print(f'  {model} (aramasız): HTTP {kod} {str((j.get("error") or {}).get("message", ""))[:120]}')


def ara(model):
    kod, j = post(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
                  {'contents': [{'role': 'user', 'parts': [{'text': SORU}]}], 'tools': [{'google_search': {}}]},
                  {'x-goog-api-key': ANAHTAR})
    if kod != 200:
        print(f'  {model}: HTTP {kod} {str((j.get("error") or {}).get("message", ""))[:160]}')
        return
    aday = j['candidates'][0]
    meta = aday.get('groundingMetadata') or {}
    metin = ''.join(p.get('text', '') for p in aday['content']['parts'])
    print(f'  {model}: 200 · arama sorgusu {meta.get("webSearchQueries", [])} · kaynak {len(meta.get("groundingChunks", []))} · cevap: {metin[:200]!r}')


print('modeller:', [m for m in liste() if m.startswith('gemini')][:30])
for m in ['gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']:
    duz(m)
    ara(m)
try:
    import subprocess
    r = subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'ddgs'], capture_output=True, text=True)
    print('pip:', r.returncode, r.stderr[-200:])
    from ddgs import DDGS
    s = DDGS().text('Beşiktaş Leverkusen', max_results=3)
    print('DuckDuckGo:', [x.get('title', '')[:60] for x in s])
    g = DDGS().images('Vodafone Park Beşiktaş stadyum', max_results=3)
    print('DuckDuckGo görsel:', [x.get('image', '')[:70] for x in g])
except Exception as e:
    print('DuckDuckGo hata:', type(e).__name__, str(e)[:200])

# --- anahtarsız ücretsiz kaynaklar ---
import re
import xml.etree.ElementTree as ET
UA = {'User-Agent': 'film-fabrikasi/1.0'}
try:
    q = urllib.parse.quote('Beşiktaş Leverkusen')
    x = urllib.request.urlopen(urllib.request.Request(f'https://news.google.com/rss/search?q={q}&hl=tr&gl=TR&ceid=TR:tr', headers=UA), timeout=60).read()
    ogeler = ET.fromstring(x).findall('.//item')
    print('Google Haberler RSS:', len(ogeler), 'haber;', [o.findtext('title')[:70] for o in ogeler[:3]], [o.findtext('pubDate') for o in ogeler[:2]])
except Exception as e:
    print('Google Haberler RSS hata:', type(e).__name__, str(e)[:150])
try:
    q = urllib.parse.quote('Beşiktaş')
    j = json.loads(urllib.request.urlopen(urllib.request.Request(f'https://tr.wikipedia.org/w/api.php?action=query&list=search&srsearch={q}&format=json&srlimit=3', headers=UA), timeout=60).read())
    print('Wikipedia araması:', [r['title'] for r in j['query']['search']])
except Exception as e:
    print('Wikipedia hata:', type(e).__name__, str(e)[:150])
