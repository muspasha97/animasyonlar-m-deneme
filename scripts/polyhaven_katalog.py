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
    secki(kat, os.path.join(os.path.dirname(yol), 'POLYHAVEN-SECKI.md'))


GRUPLAR = [  # (başlık, kategori sözcükleri) — model ilk eşleşen gruba girer
    ('Oturma, yatak', ['seating', 'bed']), ('Masa', ['table']), ('Raf, dolap', ['shelves', 'cabinet']),
    ('Aydınlatma', ['lighting']), ('Bitki, saksı', ['plants', 'potted plants', 'flowers']),
    ('Süs, duvar, vazo, kitap', ['decorative', 'wall decoration', 'vases', 'books']),
    ('Mutfak, yemek', ['dishes', 'food', 'appliances']), ('Elektronik, ofis', ['electronics', 'office']),
    ('Ağaç, kaya, doğa', ['trees', 'rocks', 'nature', 'ground cover', 'grass']),
    ('Yapı, sokak', ['structures', 'buildings']), ('Alet, endüstri', ['tools', 'industrial']),
    ('Kap, eşya', ['containers', 'props']), ('Diğer', []),
]


def secki(kat, yol):
    """Yönetmen (LLM) bağlamı için kısa liste: model kimliği (yükseklik m), HDRI'lar gün zamanına göre, dokular."""
    gr = {b: [] for b, _ in GRUPLAR}
    for k, (ad, kt, bo, ucgen) in kat['modeller'].items():
        if ucgen > 300000:
            continue
        ks = kt.split('/')
        for b, s in GRUPLAR:
            if not s or any(x in ks for x in s):
                gr[b].append(f'{k} ({bo[2]:.2f})' + (' ⚠ağır' if ucgen > 150000 else ''))
                break
    st = ['# Poly Haven seçkisi (CC0) — üretildi: scripts/polyhaven_katalog.py', '',
          'Kullanım: KURALLAR/MOTOR-KILAVUZU.md §19. Model: `kaynak: "polyhaven:<id>"` (parantezde yükseklik, m).',
          'HDRI: `gok: { hdri: "<id>" }` (köşeli parantez: hava ve etiket; `_puresky` = yalnız gökyüzü, yer ve manzara yok). Doku: `oda` → `zeminDoku` / `duvarDoku` / `tavanDoku`. Listede olmayan kimlik kullanma.', '',
          '## Modeller', '']
    for b, l in gr.items():
        if l:
            st.append(f'**{b}:** ' + ', '.join(sorted(l)))
            st.append('')
    st += ['## HDRI (dış mekân; gün zamanına göre)', '']
    zaman = {}
    for k, (ad, gz, hv, ort, et) in kat['hdri'].items():
        if ort == 'outdoor':
            ek = [hv] if hv and hv != 'clear' else []
            ek += [x for x in et.split() if x not in k][:2]
            zaman.setdefault(gz or 'diğer', []).append(k + (f" [{' '.join(ek)}]" if ek else ''))
    for z in ['sunrise', 'morning', 'midday', 'afternoon', 'sunset', 'dusk', 'night', 'diğer']:
        if z in zaman:
            st.append(f'**{z}:** ' + ', '.join(sorted(zaman[z])))
            st.append('')
    ic = sorted(k for k, v in kat['hdri'].items() if v[3] == 'indoor')
    st += ['**iç mekân (pencere dışı için uygun değil; yalnız ışık):** ' + ', '.join(ic[:80]), '', '## Dokular (zemin, duvar, arazi)', '']
    for b, s in [('Zemin', ['floor']), ('Duvar', ['wall']), ('Arazi', ['terrain', 'ground', 'sand', 'grass', 'soil', 'rock'])]:
        l = sorted(k for k, (ad, kt) in kat['doku'].items() if any(x in kt.split('/') for x in s))
        st.append(f'**{b}:** ' + ', '.join(l))
        st.append('')
    with open(yol, 'w', encoding='utf-8') as f:
        f.write('\n'.join(st))
    print('seçki →', yol, os.path.getsize(yol), 'bayt')


if __name__ == '__main__':
    main()
