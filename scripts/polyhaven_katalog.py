"""Poly Haven (CC0) kataloğunu ortak/varlik/polyhaven.json olarak yazar (yönetmen ve kılavuz için; elle çalıştırılır).

  python scripts/polyhaven_katalog.py

Alanlar (kısa tutulur, LLM bağlamına girer):
  modeller: id → [ad, kategoriler, [en, derinlik, yükseklik] m, üçgen sayısı]
  hdri:     id → [ad, gün zamanı, hava, ortam, etiketler]
  doku:     id → [ad, kategoriler]
"""
import json
import os
import urllib.request

API = 'https://api.polyhaven.com/assets?t='
UA = {'User-Agent': 'animasyon-fabrikasi/1.0'}


def al(t):
    with urllib.request.urlopen(urllib.request.Request(API + t, headers=UA), timeout=60) as y:
        return json.load(y)


def main():
    m, h, d = al('models'), al('hdris'), al('textures')
    kat = {'kaynak': 'Poly Haven (CC0 1.0) https://polyhaven.com · motor: tur:"model", kaynak:"polyhaven:<id>"; gok:{hdri:"<id>"}; oda:{zeminDoku/duvarDoku:"<id>"}',
           'modeller': {}, 'hdri': {}, 'doku': {}}
    for k, v in sorted(m.items()):
        dm = v.get('dimensions') or [0, 0, 0]
        kat['modeller'][k] = [v['name'], '/'.join(v.get('categories', [])[:3]), [round(x / 1000, 2) for x in dm[:3]], v.get('polycount', 0)]
    for k, v in sorted(h.items()):
        a = v.get('attributes', {})
        kat['hdri'][k] = [v['name'], a.get('time_of_day', ''), a.get('weather', ''), a.get('environment', ''), ' '.join(v.get('tags', [])[:5])]
    for k, v in sorted(d.items()):
        kat['doku'][k] = [v['name'], '/'.join(v.get('categories', [])[:3])]
    yol = os.path.join(os.path.dirname(__file__), '..', 'ortak', 'varlik', 'polyhaven.json')
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, 'w', encoding='utf-8') as f:
        json.dump(kat, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(len(kat['modeller']), 'model,', len(kat['hdri']), 'hdri,', len(kat['doku']), 'doku →', os.path.getsize(yol), 'bayt')


if __name__ == '__main__':
    main()
