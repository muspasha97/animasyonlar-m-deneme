#!/usr/bin/env python3
"""Actions isteğini okur: Issue formu, Issue yorumu, elle çalıştırma (workflow_dispatch) ya da push.

- Push'ta gelen/ altına bırakılmış teslim dosyası (Telegram köprüsü) önceliklidir: içindeki kod blokları
  filmler/<film_id>/'ye dağıtılır, gelen/ dosyası silinir (silme işi film.yml'deki kaydetme adımında).
- Kod bloklarını ve senaryoyu yalnızca filmler/<film_id>/ altına, izinli dosya adlarıyla yazar.
- Issue ve teslim metni ASLA kabuğa verilmez; yalnızca bu betik dosya olarak okur.
- Çıktılar GITHUB_OUTPUT'a yazılır: film_id, islem, konsept, issue, devam, degisti, gelen.
"""
import json
import os
import re
import subprocess
import sys

KOK = os.getcwd()
IZINLI = {'index.html', 'film.js', 'film2.js', 'senaryo.md'}
ID_RE = re.compile(r'^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$')
ISLEMLER = ('prova', 'final', 'paket')
GELEN = []  # işlenen gelen/ dosyaları (başarıda da hatada da silinir)


def cikti(**kv):
    yol = os.environ.get('GITHUB_OUTPUT')
    satirlar = [f'{k}={v}' for k, v in kv.items()]
    if yol:
        with open(yol, 'a', encoding='utf-8') as f:
            f.write('\n'.join(satirlar) + '\n')
    print('\n'.join(satirlar))


def hata(mesaj, issue=''):
    with open('istek_hatasi.md', 'w', encoding='utf-8') as f:
        f.write('### ⚠️ İstek işlenemedi\n\n' + mesaj + '\n\n'
                'Ayrıntılar: README › "Telefondan 4 adımda film".\n')
    cikti(film_id='', islem='', konsept='', issue=issue, devam='false', degisti='false', gelen=' '.join(GELEN))
    sys.exit(0)


def form_alanlari(govde):
    """Issue formu gövdesi: '### Etiket\\n\\ndeğer' bölümleri."""
    alan = {}
    parcalar = re.split(r'^### +(.+?)\s*$', govde or '', flags=re.M)
    for i in range(1, len(parcalar) - 1, 2):
        deger = parcalar[i + 1].strip()
        if deger == '_No response_':
            deger = ''
        alan[parcalar[i].strip()] = deger
    return alan


def kod_bloklari(metin):
    """```dil dosya\\n...``` blokları → {dosya: içerik}. Senaryo bloğu senaryo.md olur."""
    dosyalar = {}
    for m in re.finditer(r'^(`{3,})[ \t]*([A-Za-z0-9+-]*)[ \t]*([A-Za-z0-9_.\-/]*)[ \t]*\r?\n(.*?)\r?\n\1[ \t]*$',
                         metin or '', flags=re.M | re.S):
        dil, ad, icerik = m.group(2).lower(), os.path.basename(m.group(3)), m.group(4)
        if not ad:
            if icerik.lstrip().startswith('---') and 'film_id' in icerik[:400]:
                ad = 'senaryo.md'
            elif dil in ('html', 'htm') or '<html' in icerik[:500].lower() or '<!doctype' in icerik[:200].lower():
                ad = 'index.html'
            elif dil in ('js', 'javascript'):
                ad = 'film.js' if 'film.js' not in dosyalar else 'film2.js'
            elif dil in ('md', 'markdown') and 'film_id' in icerik[:600]:
                ad = 'senaryo.md'
        if ad in IZINLI:
            dosyalar[ad] = icerik.rstrip() + '\n'
    if not dosyalar and metin:
        t = metin.strip()
        if t.lower().startswith('<!doctype') or t.lower().startswith('<html'):
            dosyalar['index.html'] = t + '\n'
        elif t.startswith('---') and 'film_id' in t[:400]:
            dosyalar['senaryo.md'] = t + '\n'
    return dosyalar


def ilk_kelime(s):
    return (s or '').strip().split(' ')[0].split('—')[0].strip()


def on_bilgi(yol):
    """senaryo.md YAML ön bilgisi (basit anahtar: değer)."""
    if not os.path.isfile(yol):
        return {}
    return on_bilgi_metin(open(yol, encoding='utf-8').read())


def on_bilgi_metin(metin):
    d = {}
    m = re.match(r'^\s*---\s*\n(.*?)\n---', (metin or '').replace('\r\n', '\n'), flags=re.S)
    if not m:
        return d
    for satir in m.group(1).splitlines():
        if ':' in satir and not satir.strip().startswith('#'):
            k, v = satir.split(':', 1)
            v = re.sub(r'\s+#.*$', '', v).strip().strip('"').strip("'")
            d[k.strip()] = v
    return d


def teslim_oku(yol):
    """gelen/<...> teslim dosyası → (film_id, islem, dosyalar). Biçim: KOD-KURALLARI §20."""
    metin = open(yol, encoding='utf-8', errors='replace').read().replace('\r\n', '\n').lstrip('\ufeff')
    if len(metin.encode()) > 400_000:
        hata(f'Teslim dosyası çok büyük ({len(metin.encode()) // 1024} KB). Sınır: 400 KB.')
    bas = on_bilgi_metin(metin)
    dosyalar = kod_bloklari(metin)
    sen = on_bilgi_metin(dosyalar.get('senaryo.md', ''))
    film_id = bas.get('film_id') or sen.get('film_id', '')
    if not film_id:
        for ad in ('index.html', 'film.js'):
            m = re.search(r'FILM\s*=\s*\{[^}]*?\bid\s*:\s*[\'"]([a-z0-9-]+)[\'"]', dosyalar.get(ad, ''))
            if m:
                film_id = m.group(1)
                break
    islem = bas.get('islem') or bas.get('istek') or sen.get('istek') or 'prova'
    return film_id, islem, dosyalar


def yaz(film_id, dosyalar):
    klasor = os.path.join(KOK, 'filmler', film_id)
    os.makedirs(klasor, exist_ok=True)
    degisti = False
    for ad, icerik in dosyalar.items():
        yol = os.path.join(klasor, ad)
        eski = open(yol, encoding='utf-8').read() if os.path.isfile(yol) else None
        if eski != icerik:
            with open(yol, 'w', encoding='utf-8', newline='\n') as f:
                f.write(icerik)
            degisti = True
            print(f'yazıldı: filmler/{film_id}/{ad} ({len(icerik.encode())} bayt)')
    return degisti


def main():
    olay = os.environ.get('GITHUB_EVENT_NAME', '')
    veri = json.load(open(os.environ['GITHUB_EVENT_PATH'], encoding='utf-8')) if os.environ.get('GITHUB_EVENT_PATH') else {}
    issue = ''
    dosyalar = {}
    film_id = islem = konsept = ''

    if olay == 'workflow_dispatch':
        film_id = os.environ.get('GIRDI_FILM', '').strip()
        islem = os.environ.get('GIRDI_ISLEM', 'prova').strip()
        konsept = os.environ.get('GIRDI_KONSEPT', 'senaryodaki').strip()

    elif olay == 'push':
        # Değişen dosyalar önce olayın kendi commit listesinden okunur (sığ checkout'ta 'before' commit'i yoktur).
        degisen = set()
        for c in veri.get('commits') or []:
            for k in ('added', 'modified'):
                degisen.update(c.get(k) or [])
        if not degisen:
            # yedek: checkout fetch-depth=2 olduğu için HEAD~1 mevcut; yoksa 'before' commit'i çekilir
            once = veri.get('before', '')
            for komut in (['git', 'diff', '--name-only', '--diff-filter=AM', 'HEAD~1', 'HEAD'],
                          ['git', 'diff', '--name-only', '--diff-filter=AM', once, 'HEAD']):
                try:
                    if komut[-2] == once and once:
                        subprocess.run(['git', 'fetch', '-q', '--depth=1', 'origin', once], capture_output=True, timeout=60)
                    degisen = set(subprocess.run(komut, capture_output=True, text=True, timeout=60).stdout.split())
                except Exception:
                    degisen = set()
                if degisen:
                    break
        print('Değişen dosyalar:', ', '.join(sorted(degisen)) or '(yok)')
        gelen = sorted(p for p in degisen if re.fullmatch(r'gelen/[A-Za-z0-9][A-Za-z0-9._-]{0,120}', p)
                       and not p.endswith('.gitkeep') and os.path.isfile(os.path.join(KOK, p)))
        if gelen:
            GELEN.extend(gelen)
            if len(gelen) > 1:
                print(f'::warning::{len(gelen)} teslim dosyası geldi; yalnızca sonuncusu ({gelen[-1]}) işleniyor.')
            film_id, islem, dosyalar = teslim_oku(os.path.join(KOK, gelen[-1]))
            if not dosyalar:
                hata('Teslim dosyasında kod bloğu bulunamadı. Beklenen: ```` ```markdown senaryo.md ```` ve '
                     '```` ```html index.html ```` blokları (KOD-KURALLARI §20).')
            if not film_id:
                hata('Teslim dosyasında film kimliği yok: başa `film_id: ...` satırı, ya da senaryo.md bloğu ekle.')
            konsept = 'senaryodaki'
        filmler = sorted({p.split('/')[1] for p in degisen if p.startswith('filmler/') and p.count('/') >= 2
                          and os.path.isfile(os.path.join(KOK, 'filmler', p.split('/')[1], 'index.html'))})
        if gelen:
            pass
        elif not filmler:
            # yalnızca silme ya da henüz kodu olmayan klasör: üretilecek bir şey yok, hata değil
            print('Push içinde üretilecek film yok.')
            cikti(film_id='', islem='', konsept='', issue='', devam='false', degisti='false', gelen='')
            sys.exit(0)
        else:
            if len(filmler) > 1:
                print(f'::warning::Bu push {len(filmler)} filmi değiştirdi ({", ".join(filmler)}); yalnızca '
                      f'"{filmler[0]}" üretiliyor. Diğerleri için Actions › film › Run workflow.')
            film_id = filmler[0]
            fm = on_bilgi(os.path.join(KOK, 'filmler', film_id, 'senaryo.md'))
            islem = fm.get('istek', 'prova') or 'prova'
            konsept = 'senaryodaki'

    elif olay in ('issues', 'issue_comment'):
        iss = veri.get('issue', {})
        issue = str(iss.get('number', ''))
        alan = form_alanlari((iss.get('body', '') or '').replace('\r\n', '\n'))
        film_id = alan.get('Film kimliği', '').strip()
        konsept = ilk_kelime(alan.get('Konsept', '')) or 'senaryodaki'
        if olay == 'issues':
            islem = ilk_kelime(alan.get('İşlem', '')) or 'prova'
            sen = alan.get('Senaryo (senaryo.md)', '')
            dosyalar.update(kod_bloklari(alan.get('Kod', '')))
            if sen:
                sb = kod_bloklari(sen)
                if 'senaryo.md' in sb:
                    dosyalar['senaryo.md'] = sb['senaryo.md']
                elif sen.lstrip().startswith('---'):
                    dosyalar['senaryo.md'] = sen.strip() + '\n'
                else:
                    dosyalar['_fikir.md'] = sen  # paket için ham fikir (dosyaya yazılmaz)
        else:
            yorum = (veri.get('comment', {}).get('body', '') or '').replace('\r\n', '\n')
            komut = re.search(r'^/(paket|prova|final)\b', yorum.strip(), flags=re.M)
            ks = re.search(r'^konsept:\s*([a-z0-9-]+)', yorum.strip(), flags=re.M)
            if ks:
                konsept = ks.group(1)
            dosyalar.update(kod_bloklari(yorum))
            if komut:
                islem = komut.group(1)
            elif any(a != 'senaryo.md' for a in dosyalar):
                islem = 'prova'
            elif dosyalar:
                islem = 'paket'  # yalnızca senaryo geldi → sıradaki aşamanın paketi
            elif ks:
                islem = 'paket'
            else:
                hata('Yorumda komut (`/paket`, `/prova`, `/final`) ya da kod bloğu bulunamadı.', issue)
    else:
        hata(f'Desteklenmeyen olay: {olay}')

    if not ID_RE.match(film_id or ''):
        hata(f'Geçersiz film kimliği: `{film_id}`. Küçük harf, rakam ve tire; 3–40 karakter (ör. `fenerin-isigi`).', issue)
    if islem not in ISLEMLER:
        hata(f'Geçersiz işlem: `{islem}`. Seçenekler: prova, final, paket.', issue)

    fikir = dosyalar.pop('_fikir.md', '')
    if fikir:
        with open('fikir.txt', 'w', encoding='utf-8') as f:
            f.write(fikir)
    degisti = yaz(film_id, dosyalar) if dosyalar else False

    klasor = os.path.join(KOK, 'filmler', film_id)
    if islem in ('prova', 'final') and not os.path.isfile(os.path.join(klasor, 'index.html')):
        hata(f'`filmler/{film_id}/index.html` yok. Önce kodu gönder: Issue\'ya LLM\'in verdiği '
             '```` ```html index.html ```` bloğunu yorum olarak yapıştır.', issue)
    if konsept in ('', 'senaryodaki'):
        konsept = on_bilgi(os.path.join(klasor, 'senaryo.md')).get('konsept', '') or 'senaryodaki'
    cikti(film_id=film_id, islem=islem, konsept=konsept, issue=issue, devam='true',
          degisti='true' if degisti else 'false', gelen=' '.join(GELEN))


if __name__ == '__main__':
    main()
