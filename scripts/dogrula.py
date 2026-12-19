#!/usr/bin/env python3
"""Doğrulama (yapay zekâ yok): kontrol.json + senaryo.md + kod + kareler → dogrulama.json, ayar.json, meta.json.

  python dogrula.py --film filmler/<id> --cikti cikti --islem prova|final --konsept <slug|senaryodaki> --lib lib
Çıkış kodu 1 = render'ı durduran hata var.
"""
import argparse
import json
import os
import re
import sys

ap = argparse.ArgumentParser()
ap.add_argument('--film', required=True)
ap.add_argument('--cikti', required=True)
ap.add_argument('--islem', default='prova')
ap.add_argument('--konsept', default='senaryodaki')
ap.add_argument('--lib', default='lib')
a = ap.parse_args()
KOK = os.getcwd()

hatalar, uyarilar = [], []
H = lambda kod, kural, mesaj: hatalar.append({'kod': kod, 'kural': kural, 'mesaj': mesaj})
W = lambda kod, kural, mesaj: uyarilar.append({'kod': kod, 'kural': kural, 'mesaj': mesaj})


def oku(yol):
    return open(yol, encoding='utf-8').read() if os.path.isfile(yol) else ''


def sayi(s):
    try:
        return float(str(s).replace(',', '.'))
    except ValueError:
        return None


# ---------- kontrol.json ve günlük ----------
kontrol = {}
if os.path.isfile(os.path.join(a.cikti, 'kontrol.json')):
    kontrol = json.load(open(os.path.join(a.cikti, 'kontrol.json'), encoding='utf-8'))
gunluk = oku(os.path.join(a.cikti, 'kontrol.log'))
for e in kontrol.get('errors', []):
    hatalar.append(e)
for e in kontrol.get('warnings', []):
    uyarilar.append(e)
if not kontrol.get('bitti'):
    m = re.search(r'\[pageerror\]\s*(.+)', gunluk)
    if m:
        H('E02', 'C0.3', 'Sayfada JavaScript hatası: ' + m.group(1).strip()[:400])
    m = re.search(r'the page needs (\S+) \(a (\w+)\) but the server answered (\d+)', gunluk)
    if m:
        H('E03', 'C14.3 / §1', f'Dosya bulunamadı ({m.group(3)}): {m.group(1)} ({m.group(2)}). Kütüphane yolları mutlak, film dosyaları göreli olmalı.')
    if re.search(r'window\.READY never became true|the page didn\'t load|still waiting for window\.READY', gunluk):
        H('E01', 'C4.1', 'window.READY = true olmadı ya da sayfa yüklenmedi (sözdizimi hatası, takılan font/resim yüklemesi, READY satırına ulaşılamıyor).')
    if re.search(r'WebGL context .* was lost', gunluk):
        H('E13', 'C9.1', 'WebGL bağlamı kayboldu.')
    if re.search(r'font file missing', gunluk):
        W('E18', '§12', 'Font dosyası bulunamadı: ' + '; '.join(re.findall(r'font file missing: (\S+)', gunluk))[:300])
    if not hatalar:
        son = '\n'.join(gunluk.strip().splitlines()[-6:])
        H('E01', '§1', 'Sayfa kontrolü tamamlanamadı. Günlüğün sonu:\n' + son[:600])

meta = kontrol.get('meta') or {}
F = meta.get('FILM') or {}
DUR = sayi(meta.get('DUR')) or 0

# ---------- senaryo.md ----------
senaryo = oku(os.path.join(a.film, 'senaryo.md'))
fm = {}
m = re.match(r'^---\s*\n(.*?)\n---', senaryo, flags=re.S)
if m:
    for s in m.group(1).splitlines():
        if ':' in s and not s.strip().startswith('#'):
            k, v = s.split(':', 1)
            fm[k.strip()] = re.sub(r'\s+#.*$', '', v).strip().strip('"').strip("'")
film_id = os.path.basename(os.path.normpath(a.film))

katalog = json.load(open(os.path.join(KOK, 'konseptler', 'katalog.json'), encoding='utf-8'))
KON = {k['slug']: k for k in katalog['konseptler']}
# Film motoru (/ortak/motor) görsel modları: katalog dışı, konsept yerine geçer (KOD §22, SENARYO §19)
MOTOR_MODLARI = ('sinematik', 'cizgi-film', 'basit', 'ornek')
for _m in MOTOR_MODLARI:
    KON.setdefault(_m, {'slug': _m, 'fps': 24, 'gren': 0, 'uygunluk': '🟢', 'not': 'film motoru'})

if meta:
    if not F:
        H('E06', 'C2.1', 'window.FILM tanımlı değil.')
    else:
        if F.get('id') != film_id:
            H('E06', 'C2.1', f'FILM.id = "{F.get("id")}", klasör/film kimliği "{film_id}" olmalı.')
        if F.get('konsept') not in KON:
            H('E06', 'C2.1', f'FILM.konsept = "{F.get("konsept")}" katalogda yok.')
        elif KON[F['konsept']]['uygunluk'] == '🔴':
            W('E06', 'S2.6', f'{F["konsept"]} 🔴: {KON[F["konsept"]]["not"]}.')
        if F.get('konsept') in KON and F.get('konsept') not in MOTOR_MODLARI and int(F.get('fps') or 0) != KON[F['konsept']]['fps']:
            W('E06', 'C2.1', f'FILM.fps = {F.get("fps")}, konseptin fps\'i {KON[F["konsept"]]["fps"]}.')
        if int(F.get('fps') or 0) not in (12, 24, 25, 30, 60):
            H('E06', 'C2.1', f'FILM.fps geçersiz: {F.get("fps")}.')
    if a.konsept not in ('', 'senaryodaki') and F.get('konsept') and a.konsept != F.get('konsept'):
        W('E06', '§paket', f'Seçilen konsept "{a.konsept}", kod "{F.get("konsept")}" için yazılmış. Konsept değiştirmek için /paket ile yeni paket üretip kodu yeniden yazdır.')

if senaryo and fm:
    eslesme = [('id', 'film_id'), ('revizyon', 'revizyon'), ('konsept', 'konsept')]
    for kf, ks in eslesme:
        if F and str(F.get(kf, '')) != fm.get(ks, ''):
            H('E06', 'C2.1', f'FILM.{kf} = "{F.get(kf)}", senaryo.md {ks} = "{fm.get(ks)}".')
    if F and fm.get('fps') and int(F.get('fps') or 0) != int(sayi(fm['fps']) or 0):
        H('E06', 'C2.1', f'FILM.fps = {F.get("fps")}, senaryo.md fps = {fm["fps"]}.')
    kadraj = fm.get('kadraj', '16:9')
    beklenen = (1080, 1920) if kadraj.replace(' ', '') == '9:16' else (1920, 1080)
    if F and (int(F.get('w') or 0), int(F.get('h') or 0)) != beklenen:
        H('E06', 'C2.1', f'FILM.w×h = {F.get("w")}×{F.get("h")}, senaryo kadrajı {kadraj} → {beklenen[0]}×{beklenen[1]}.')
    sure = sayi(fm.get('sure'))
    if sure and DUR and abs(sure - DUR) > 0.5:
        H('E05', 'C2', f'DUR = {DUR}, senaryo süresi {sure} sn.')
    if fm.get('durum', '').lower().startswith('taslak'):
        W('—', 'S14', 'senaryo.md durumu "Taslak"; üretime hazır onayı olmadan kod yazılmış.')
elif not senaryo:
    W('—', 'S0.3', 'filmler/<id>/senaryo.md yok; senaryo uyumu kontrol edilemedi.')

# ---------- SCENES ----------
SC = meta.get('SCENES')
if meta:
    if not isinstance(SC, list) or not SC:
        H('E07', 'C2.2', 'window.SCENES yok ya da boş.')
    else:
        try:
            sc = sorted(SC, key=lambda s: float(s['t0']))
            if abs(float(sc[0]['t0'])) > 1e-6:
                H('E07', 'C2.2', f'İlk sahne 0\'da başlamıyor ({sc[0]["t0"]}).')
            for x, y in zip(sc, sc[1:]):
                if abs(float(x['t1']) - float(y['t0'])) > 1e-3:
                    H('E07', 'C2.2', f'{x["id"]} ({x["t1"]}) ile {y["id"]} ({y["t0"]}) arasında boşluk ya da örtüşme.')
            if DUR and abs(float(sc[-1]['t1']) - DUR) > 1e-3:
                H('E07', 'C2.2', f'Son sahne DUR\'da bitmiyor ({sc[-1]["t1"]} ≠ {DUR}).')
            # senaryodaki zaman çizelgesi
            sat = re.findall(r'^\|\s*\d+\s*\|\s*(S\d{2,3})\s*\|[^|\n]*\|\s*([\d.,]+)\s*[–-]\s*([\d.,]+)\s*\|', senaryo, flags=re.M)
            if sat:
                sen = {i: (sayi(x), sayi(y)) for i, x, y in sat}
                kod = {s['id']: (float(s['t0']), float(s['t1'])) for s in SC}
                if set(sen) != set(kod):
                    H('E07', 'C2.2', f'Sahne kimlikleri farklı. Senaryo: {sorted(sen)}, kod: {sorted(kod)}.')
                for i in set(sen) & set(kod):
                    if abs(sen[i][0] - kod[i][0]) > 0.05 or abs(sen[i][1] - kod[i][1]) > 0.05:
                        H('E07', 'C2.2', f'{i}: senaryo {sen[i][0]}–{sen[i][1]}, kod {kod[i][0]}–{kod[i][1]}.')
        except (KeyError, TypeError, ValueError) as e:
            H('E07', 'C2.2', f'SCENES biçimi hatalı ({e}). Her öğe {{id, t0, t1}} olmalı.')

# ---------- CHECKS ----------
CK = meta.get('CHECKS')
if meta:
    if not isinstance(CK, list) or not CK:
        H('E17', 'C2.4', 'window.CHECKS yok ya da boş (senaryodaki K08 ölçütleri).')
    else:
        sat = re.findall(r'^\|\s*(S\d{2,3}-K08-\d+)\s*\|\s*([\d.,]+)\s*\|', senaryo, flags=re.M)
        if sat:
            sen = {i: sayi(t) for i, t in sat}
            kod = {str(c.get('id')): sayi(c.get('t')) for c in CK}
            eksik = sorted(set(sen) - set(kod))
            fazla = sorted(set(kod) - set(sen))
            if eksik:
                H('E17', 'C2.4', f'Senaryodaki ölçütler kodda yok: {", ".join(eksik)}.')
            if fazla:
                W('E17', 'C2.4', f'Kodda senaryoda olmayan ölçütler: {", ".join(fazla)}.')
            for i in set(sen) & set(kod):
                if sen[i] is not None and kod[i] is not None and abs(sen[i] - kod[i]) > 0.05:
                    H('E17', 'C2.4', f'{i}: senaryo {sen[i]} sn, kod {kod[i]} sn.')
        for c in CK:
            t = sayi(c.get('t'))
            if t is None or (DUR and not 0 <= t <= DUR):
                H('E17', 'C2.4', f'Ölçüt {c.get("id")} zamanı geçersiz: {c.get("t")}.')

# ---------- EV / MUSIC / VO ----------
EV_KISA = {'click', 'clack', 'crash', 'whoosh', 'creak', 'thump', 'step', 'ding', 'pop', 'quindar', 'rumble', 'ignite', 'roar',
           'heartbeat', 'kagit', 'damla', 'sicrama', 'cam', 'parilti', 'nefes', 'ayak', 'korna', 'fren', 'kapi', 'gecis', 'sevinc', 'duduk'}
EV_YATAK = {'amb:motor', 'amb:yol', 'amb:tren', 'amb:kalabalik', 'amb:oda', 'amb:ruzgar', 'amb:yagmur', 'amb:akinti', 'amb:kus', 'amb:gece', 'amb:sehir', 'amb:deniz', 'amb:ates',
            'drone'}
EV_YAPAY = {'ding', 'pop', 'quindar', 'parilti', 'drone'}  # sentetik tonlar (C15.11)
EV = meta.get('EV') or []
if not isinstance(EV, list):
    H('E11', 'C15.4', 'window.EV bir dizi değil.')
    EV = []
for i, e in enumerate(EV):
    tp, t = e.get('type'), sayi(e.get('t'))
    if tp not in EV_KISA | EV_YATAK:
        H('E11', 'C15.4', f'EV[{i}] bilinmeyen tür "{tp}" (t={e.get("t")}).')
    if t is None or (DUR and not 0 <= t <= DUR + 0.01):
        H('E11', 'C15.1', f'EV[{i}] zaman geçersiz: {e.get("t")}.')
    if tp in EV_YATAK and not (sayi(e.get('d')) or 0) > 0:
        H('E11', 'C15.4', f'EV[{i}] {tp} için süre (d) gerekli.')
SESSIZ = str((fm.get('ses_stili') or '')).lower().startswith('sessiz')
if meta.get('MUSIC'):
    W('E12', 'Y11', 'Müzik yasak (kullanıcı kararı): `window.MUSIC` boş dizi olmalı. Notaları kaldır.')
if meta and not EV and not SESSIZ:
    W('E11', 'S9.1', 'EV boş: filmde efekt ve ambiyans sesi olmayacak.')
if EV and senaryo and re.search(r'\b(araba|otomobil|kamyon|otobüs|taksi|minibüs|motosiklet)', senaryo, flags=re.I) \
        and not any(e.get('type') in ('amb:motor', 'gecis') for e in EV):
    W('E11', 'C15.15', 'Filmde araç var ama motor sesi yok: araç hareket ederken `amb:motor` + `amb:yol` ekle.')

# ---------- fizik denetimi ve doğal ses (E21, E22: uyarı) ----------
if senaryo and not re.search(r'^\|\s*FZ-\d+\s*\|', senaryo, flags=re.M):
    W('E21', 'S18.1', 'senaryo.md\'de "Fizik ve mantık denetimi" tablosu (FZ-01, FZ-02…) yok: ışık-kaynak, yansıma, '
      'yüzme, düşme, akıntı gibi olgular sayıyla bağlanmamış.')
ses_stili = (fm.get('ses_stili') or 'dogal').lower()
if not ses_stili.startswith('stilize'):
    yapay = sorted({str(e.get('type')) for e in EV if e.get('type') in EV_YAPAY})
    if yapay:
        W('E22', 'S9.11 / C15.11', f'Yapay ses türleri var ({", ".join(yapay)}) ama ses_stili doğal. Kaynak gerçekten zil, '
          'elektronik ya da sihirli değilse doğal türle değiştir.')

# ---------- film motoru uyarıları (E26: uyarı) ----------
MOT = meta.get('MOTOR') or {}
for u in (MOT.get('uyarilar') or [])[:10] if isinstance(MOT, dict) else []:
    W('E26', 'KOD §22', str(u))

SYNTH = {'synth:pad', 'synth:bell', 'synth:pluck', 'synth:bass', 'synth:lead', 'synth:kick', 'synth:tick', 'synth:koro'}
gercek, paketler = set(), set()
try:
    sys.path.insert(0, os.path.join(a.lib, 'core', 'audio'))
    import sampler  # noqa: E402
    REG, ALIAS = sampler.REG, getattr(sampler, 'ALIASES', {})
    gercek = set(REG) | set(ALIAS)
except Exception as e:  # kütüphane yoksa enstrüman denetimi atlanır
    sampler = None
    W('—', '§15.4', f'Enstrüman listesi okunamadı ({e}); MUSIC denetimi sınırlı.')
NOTA = re.compile(r'^[A-Ga-g](#|b)?-?\d$')
MU = meta.get('MUSIC') or []
if not isinstance(MU, list):
    H('E12', 'C15.4', 'window.MUSIC bir dizi değil.')
    MU = []
if len(MU) > 2000:
    H('E12', 'C15.9', f'MUSIC {len(MU)} nota; en fazla 2000.')
for i, n in enumerate(MU[:2000]):
    inst, p = n.get('inst'), n.get('pitch')
    if inst not in SYNTH and (gercek and inst not in gercek):
        H('E12', 'C15.4', f'MUSIC[{i}] bilinmeyen enstrüman "{inst}".')
    elif sampler and inst in gercek:
        try:
            paketler.add(sampler.lib_of(inst))
        except Exception:
            pass
    if inst in SYNTH and inst not in ('synth:kick', 'synth:tick') and not (isinstance(p, (int, float)) or NOTA.match(str(p))):
        H('E12', 'C15.4', f'MUSIC[{i}] nota biçimi geçersiz: "{p}" (ör. "C4", "F#3", 60).')
    if sayi(n.get('t')) is None or (sayi(n.get('dur')) or 0) <= 0:
        H('E12', 'C15.4', f'MUSIC[{i}] t ya da dur geçersiz.')
if len(paketler) > 2:
    W('E12', 'C15.7', f'{len(paketler)} örnek paketi kullanılıyor ({", ".join(sorted(paketler))}); en fazla 2 önerilir (indirme süresi).')
VO = meta.get('VO') or []
for i, v in enumerate(VO if isinstance(VO, list) else []):
    if not str(v.get('text', '')).strip() or sayi(v.get('t')) is None:
        H('E19', 'C15.10', f'VO[{i}] t ya da text eksik.')

# ---------- boyut ----------
boyut = sum(os.path.getsize(os.path.join(a.film, f)) for f in ('index.html', 'film.js', 'film2.js') if os.path.isfile(os.path.join(a.film, f)))
if boyut > 120_000:
    H('E14', 'C3.2', f'Kod {boyut // 1024} KB; en fazla 55 KB.')
elif boyut > 56_320:
    W('E14', 'C3.2', f'Kod {boyut // 1024} KB; 55 KB sınırı aşıldı (GitHub yorum sınırına yakın).')

# ---------- kare parlaklığı (E10) ----------
try:
    from PIL import Image, ImageStat
    karanlik = [(float(s['t0']), float(s['t1'])) for s in (SC or []) if isinstance(s, dict) and s.get('karanlik')]
    for a_, b_ in ((meta.get('MOTOR') or {}).get('karanlik') or []):   # motorun kasıtlı kararmaları
        karanlik.append((float(a_) - 0.01, float(b_) + 0.01))
    for st in kontrol.get('stills', []):
        yol = os.path.join(a.cikti, 'kareler', st['dosya'])
        if not os.path.isfile(yol):
            continue
        g = Image.open(yol).convert('L')
        s = ImageStat.Stat(g)
        ort, sap = s.mean[0] / 255, s.stddev[0]
        st['parlaklik'] = round(ort, 3)
        kasitli = any(x <= st['t'] < y or (st['t'] == y and y == DUR) for x, y in karanlik)
        if sap < 1.5 and not kasitli:
            H('E10', 'C6.3 / C11.5', f't={st["t"]} sn: kare boş ya da tek renk.')
        elif ort < 0.04 and not kasitli:
            H('E10', 'C11.5', f't={st["t"]} sn: kare çok karanlık (ortalama %{ort * 100:.1f}). Kasıtlıysa sahneye karanlik: true.')
except ImportError:
    W('—', '—', 'Pillow yok; parlaklık denetimi atlandı.')

# ---------- süre tahmini (E16) ----------
tm = kontrol.get('timing') or {}
fps_final = int(F.get('fps') or 24)
if tm.get('ort_ms') and DUR:
    carpan = 4 if a.islem == 'prova' else 1  # prova yarı boyutta ölçüldü → finalde ~4 kat piksel
    ms_final = tm['ort_ms'] * (carpan if a.islem == 'prova' else 1)
    tahmin_dk = ms_final * DUR * fps_final / 4 / 60000  # 4 işçi
    tm['final_tahmin_dk'] = round(tahmin_dk, 1)
    if tahmin_dk > 300:
        H('E16', '§16', f'Tahmini final render süresi ~{tahmin_dk:.0f} dk (sınır 300). Kare başına {ms_final} ms.')
    elif tahmin_dk > 120:
        W('E16', '§16', f'Tahmini final render süresi ~{tahmin_dk:.0f} dk.')

# ---------- ayar ----------
k = KON.get(F.get('konsept') or '', {})
gren = F.get('gren')
gren = int(gren) if isinstance(gren, (int, float)) and 0 <= gren <= 3 else k.get('gren', 2)
fw, fh = int(F.get('w') or 1920), int(F.get('h') or 1080)
if (fw, fh) not in ((1920, 1080), (1080, 1920)):
    fw, fh = 1920, 1080
if a.islem == 'final':
    ayar = {'w': fw, 'h': fh, 'fps': fps_final, 'gren': gren}
else:
    ayar = {'w': fw // 2, 'h': fh // 2, 'fps': 12, 'gren': min(gren, 1)}
ayar.update({'texts': meta.get('textsTip') == 'function', 'dur': DUR, 'paketler': sorted(paketler), 'boyut': boyut})

sonuc = {'hatalar': hatalar, 'uyarilar': uyarilar, 'ayar': ayar, 'timing': tm, 'stills': kontrol.get('stills', []),
         'determinism': kontrol.get('determinism'), 'film': F, 'senaryo': fm}
json.dump(sonuc, open(os.path.join(a.cikti, 'dogrulama.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(ayar, open(os.path.join(a.cikti, 'ayar.json'), 'w', encoding='utf-8'), indent=1)
json.dump(meta, open(os.path.join(a.cikti, 'meta.json'), 'w', encoding='utf-8'), ensure_ascii=False)
with open(os.path.join(a.cikti, 'ayar.env'), 'w', encoding='utf-8') as f:
    f.write(f'W={ayar["w"]}\nH={ayar["h"]}\nFPS={ayar["fps"]}\nGREN={ayar["gren"]}\nTEXTS={1 if ayar["texts"] else 0}\n')
print(f'doğrulama: {len(hatalar)} hata, {len(uyarilar)} uyarı; ayar {ayar}')
sys.exit(1 if hatalar else 0)
