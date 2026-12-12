"""Quaternius CC0 insan varlıkları: indir → seç → GLB (doku 1024, WebP) → ortak/varlik/insan/.

Actions'ta çalışır (varlik.yml). Yerelde çalıştırma: npx ve büyük indirme gerektirir.
  python scripts/varlik_quaternius.py <geçici klasör> <çıktı klasörü>

Kaynaklar (hepsi CC0 1.0, Quaternius):
  universal-base-characters, universal-animation-library, universal-animation-library-2,
  modular-character-outfits-fantasy
"""
import http.cookiejar
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile

GECICI, CIKTI = (os.path.abspath(a) for a in sys.argv[1:3])
os.makedirs(GECICI, exist_ok=True)
os.makedirs(CIKTI, exist_ok=True)

PAKETLER = [
    'universal-base-characters',
    'universal-animation-library',
    'universal-animation-library-2',
    'modular-character-outfits-fantasy',
]


def indir(oyun):
    """itch.io ücretsiz paket: oyun sayfasındaki csrf ile /file/<id>?source=view_game."""
    cj = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    op.addheaders = [('User-Agent', 'Mozilla/5.0'), ('X-Requested-With', 'XMLHttpRequest')]
    def ac(istek):
        for bekle in (0, 20, 45, 90, 150):
            time.sleep(bekle)
            try:
                return op.open(istek)
            except urllib.error.HTTPError as e:
                if e.code != 429:
                    raise
                print('  429, bekleniyor', bekle)
        raise SystemExit('itch.io sürekli 429 döndürüyor')

    time.sleep(3)
    taban = f'https://quaternius.itch.io/{oyun}'
    sayfa = ac(taban).read().decode()
    csrf = re.search(r'name="csrf_token" value="([^"]+)"', sayfa).group(1)
    veri = urllib.parse.urlencode({'csrf_token': csrf}).encode()
    url = json.loads(ac(urllib.request.Request(taban + '/download_url', data=veri, method='POST')).read())['url']
    d = ac(url).read().decode()
    yollar = []
    for uid, ad in re.findall(r'data-upload_id="(\d+)".*?title="([^"]+)"', d, re.S):
        if not ad.endswith('.zip'):
            continue
        yol = os.path.join(GECICI, ad.replace('/', '_'))
        if not os.path.exists(yol):
            q = urllib.parse.urlencode({'source': 'view_game', 'as_props': 1, 'after_download_lightbox': 1})
            r = json.loads(ac(urllib.request.Request(f'{taban}/file/{uid}?{q}', data=veri, method='POST')).read())
            with ac(r['url']) as y, open(yol + '.part', 'wb') as f:
                shutil.copyfileobj(y, f, 1 << 20)
            os.replace(yol + '.part', yol)
        print('paket', oyun, ad, os.path.getsize(yol))
        yollar.append(yol)
    return yollar


def cikar(zipyol, onek, hedef):
    """zip içinde `onek` ile başlayan klasördeki dosyaları (alt klasör yok) hedefe çıkarır."""
    with zipfile.ZipFile(zipyol) as z:
        for ad in z.namelist():
            if ad.startswith(onek) and '/' not in ad[len(onek):] and not ad.endswith('/'):
                with open(os.path.join(hedef, os.path.basename(ad)), 'wb') as f:
                    f.write(z.read(ad))


def gt(*arg):
    subprocess.run(['npx', '--yes', '@gltf-transform/cli@4', *arg], check=True)


def uri_onar(kaynak):
    """Pakette bazı glTF'ler var olmayan doku adı gösteriyor (T_X_png.png ↔ T_X.png): bulunanla değiştir."""
    j = json.load(open(kaynak, encoding='utf-8'))
    kok = os.path.dirname(kaynak)
    degisti = False
    for im in j.get('images', []):
        u = urllib.parse.unquote(im.get('uri', ''))
        if not u or os.path.exists(os.path.join(kok, u)):
            continue
        for aday in (u.replace('_png.png', '.png'), u.replace('.png', '_png.png')):
            if os.path.exists(os.path.join(kok, aday)):
                im['uri'] = aday
                degisti = True
                print('  doku onarıldı', u, '→', aday)
                break
        else:
            raise SystemExit(f'eksik doku: {kaynak} → {u}')
    if degisti:
        json.dump(j, open(kaynak, 'w', encoding='utf-8'))


def glb_yap(kaynak, hedef, boyut=1024):
    uri_onar(kaynak)
    gt('copy', kaynak, hedef)
    gt('resize', hedef, hedef, '--width', str(boyut), '--height', str(boyut))
    gt('webp', hedef, hedef, '--quality', '88')
    print('glb', os.path.basename(hedef), os.path.getsize(hedef))


def glb_json(yol):
    b = open(yol, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n])


def klipler(yol):
    """GLB animasyon adları ve süreleri (sn)."""
    j = glb_json(yol)
    out = {}
    for a in j.get('animations', []):
        sure = 0
        for s in a['samplers']:
            sure = max(sure, j['accessors'][s['input']].get('max', [0])[0])
        out[a['name']] = round(sure, 3)
    return out


def ilerlemeler(yol):
    """Kök hareketli (RM) GLB: her klipte 'root' (yoksa 'pelvis') düğümünün yatay yer değiştirmesi (m / döngü)."""
    b = open(yol, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    bin0 = 20 + n + 8

    def oku(ai):
        a = j['accessors'][ai]
        bv = j['bufferViews'][a['bufferView']]
        k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        bas = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        adim = bv.get('byteStride', 4 * k)
        return [struct.unpack_from(f'<{k}f', b, bas + i * adim) for i in range(a['count'])]

    dugum = {i: d.get('name') for i, d in enumerate(j['nodes'])}
    out = {}
    for an in j.get('animations', []):
        en = 0.0
        for hedef in ('root', 'pelvis'):
            for c in an['channels']:
                if c['target'].get('path') == 'translation' and dugum.get(c['target'].get('node')) == hedef:
                    v = oku(an['samplers'][c['sampler']]['output'])
                    en = max(en, ((v[-1][0] - v[0][0]) ** 2 + (v[-1][2] - v[0][2]) ** 2) ** 0.5)
            if en > 0.01:
                break
        out[an['name']] = round(en, 3)
    return out


zipler = {}
for p in PAKETLER:
    for z in indir(p):
        zipler[os.path.basename(z)] = z

ham = os.path.join(GECICI, 'ham')
shutil.rmtree(ham, ignore_errors=True)
os.makedirs(ham)

# 1) Gövdeler (Godot-UE klasörü: glTF + dokular; açık ten dokusu Textures'tan)
ubc = zipler['Universal Base Characters[Standard].zip']
g = os.path.join(ham, 'govde')
os.makedirs(g)
cikar(ubc, 'Universal Base Characters[Standard]/Base Characters/Godot - UE/', g)
cikar(ubc, 'Universal Base Characters[Standard]/Base Characters/Textures/', os.path.join(ham))
for cins, kaynak in (('erkek', 'Superhero_Male_FullBody.gltf'), ('kadin', 'Superhero_Female_FullBody.gltf')):
    glb_yap(os.path.join(g, kaynak), os.path.join(CIKTI, f'govde_{cins}.glb'))

# Ten dokuları (koyu glb içinde; açık olanı ayrı dosya, çalışma anında değiştirilir)
ten_acik = {
    'erkek': 'T_Superhero_Male_Ligh.png',
    'kadin': 'T_Superhero_Female_Light_BaseColor.png',
}
for cins, ad in ten_acik.items():
    subprocess.run(['python3', '-c', (
        'import sys;from PIL import Image;'
        'Image.open(sys.argv[1]).convert("RGB").resize((1024,1024),Image.LANCZOS).save(sys.argv[2],quality=90)'),
        os.path.join(ham, ad), os.path.join(CIKTI, f'ten_{cins}_acik.jpg')], check=True)

# 2) Saçlar (kafa kemiğine bağlı sürüm)
s = os.path.join(ham, 'sac')
os.makedirs(s)
cikar(ubc, 'Universal Base Characters[Standard]/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/', s)
for ad in sorted(os.listdir(s)):
    if ad.endswith('.gltf'):
        kok = ad[:-5].lower().replace('hair_', 'sac_').replace('eyebrows_', 'kas_')
        glb_yap(os.path.join(s, ad), os.path.join(CIKTI, kok + '.glb'), 512)

# 3) Kıyafetler (yeni dışa aktarım, tam takım)
mco = zipler['Modular Character Outfits - Fantasy[Standard].zip']
k = os.path.join(ham, 'kiyafet')
os.makedirs(k)
cikar(mco, 'Modular Character Outfits - Fantasy[Standard]/Exports/glTF (Godot-Unreal)/Outfits/', k)
for ad in sorted(os.listdir(k)):
    if ad.endswith('.gltf'):
        glb_yap(os.path.join(k, ad), os.path.join(CIKTI, 'kiyafet_' + ad[:-5].lower() + '.glb'))

# 4) Animasyon kütüphaneleri (kök hareketsiz sürüm) + kadın manken
katalog = {'kaynak': 'Quaternius (CC0 1.0): Universal Base Characters, Universal Animation Library 1-2, '
                     'Modular Character Outfits - Fantasy', 'klipler': {}}
for no, zad, ic in (
        (1, 'Universal Animation Library[Standard].zip', 'Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb'),
        (2, 'Universal Animation Library 2[Standard].zip', 'Universal Animation Library 2[Standard]/Unreal-Godot/UAL2_Standard.glb')):
    hedef = os.path.join(CIKTI, f'anim_{no}.glb')
    with zipfile.ZipFile(zipler[zad]) as z:
        open(hedef, 'wb').write(z.read(ic))
    rm = os.path.join(GECICI, f'rm_{no}.glb')
    with zipfile.ZipFile(zipler[zad]) as z:
        open(rm, 'wb').write(z.read(ic.replace('_Standard.glb', '_Standard_RM.glb')))
    ilr = ilerlemeler(rm)
    gt('resample', hedef, hedef)
    for ad, sure in klipler(hedef).items():
        katalog['klipler'][ad] = {'dosya': f'anim_{no}.glb', 'sure': sure, 'ilerleme': ilr.get(ad, 0)}
    print('anim', hedef, os.path.getsize(hedef))

for z in zipler.values():
    with zipfile.ZipFile(z) as zz:
        for ad in zz.namelist():
            if ad.endswith(('License.txt', 'License_Standard.txt')):
                katalog.setdefault('lisans', zz.read(ad).decode('utf-8', 'replace').strip())

katalog['dosyalar'] = sorted(f for f in os.listdir(CIKTI) if f.endswith(('.glb', '.jpg')))
with open(os.path.join(CIKTI, 'katalog.json'), 'w', encoding='utf-8') as f:
    json.dump(katalog, f, ensure_ascii=False, indent=1)
with open(os.path.join(CIKTI, 'LISANS.txt'), 'w', encoding='utf-8') as f:
    f.write('Bu klasördeki modeller, dokular ve animasyonlar Quaternius tarafından CC0 1.0 '
            '(kamu malı) olarak yayımlanmıştır: https://quaternius.com\n'
            'https://creativecommons.org/publicdomain/zero/1.0/\n'
            'Kaynak paketler: Universal Base Characters [Standard], Universal Animation Library 1-2 [Standard], '
            'Modular Character Outfits - Fantasy [Standard] (itch.io/quaternius).\n'
            'Dönüştürme: scripts/varlik_quaternius.py (glTF → GLB, dokular 1024/512 px WebP).\n')
print('tamam', len(katalog['dosyalar']), 'dosya,', len(katalog['klipler']), 'klip')
