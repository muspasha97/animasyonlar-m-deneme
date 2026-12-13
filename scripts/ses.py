#!/usr/bin/env python3
"""Filmin sesini koddaki olaylardan sentezler (yapay zekâ yok): EV (efekt + ambiyans), MUSIC (notalar), VO (anlatıcı).

  lib/.venv/bin/python scripts/ses.py --meta cikti/meta.json --lib lib --out cikti/mix.wav
Kütüphaneler: lemo core/audio/sfx.py (efektler, filtreler) ve sampler.py (gerçek enstrüman örnekleri).
Uyarılar cikti/ses_uyari.json'a, atıflar cikti/CREDITS.txt'e yazılır. Ses seviyesi sonra mux.sh ile -14 LUFS yapılır.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('--meta', required=True)
ap.add_argument('--lib', default='lib')
ap.add_argument('--out', required=True)
a = ap.parse_args()
sys.path.insert(0, os.path.join(os.path.abspath(a.lib), 'core', 'audio'))
import sfx  # noqa: E402
from sfx import SR, add, bp, lp, hp, norm, t_, env_exp  # noqa: E402

meta = json.load(open(a.meta, encoding='utf-8'))
DUR = float(meta.get('DUR') or 10)
N = int((DUR + 1.0) * SR)
cikti_klasor = os.path.dirname(os.path.abspath(a.out))
uyarilar, krediler = [], ['Ses sentezi: lemo-opuscar core/audio (MIT) ve bu reponun scripts/ses.py dosyası.']
MIX = {'muzik': 1.0, 'efekt': 1.0, 'ambiyans': 1.0, 'anlatici': 1.0, 'oda': 0.25}
MIX.update({k: float(v) for k, v in (meta.get('MIX') or {}).items() if k in MIX and isinstance(v, (int, float))})


def rng(i):
    return np.random.default_rng(1000 + i)


def sur(d, r):
    return r.standard_normal(max(1, int(round(d * SR))))


# ---------------- ek kısa efektler ----------------
def kagit(d=0.4, r=None):
    n = sur(d, r); tt = t_(d)[:len(n)]
    kirisim = np.abs(lp(r.standard_normal(len(n)), 40)) ** 1.5
    x = bp(n, 1500, 7000) * (0.4 + 2.5 * kirisim) * np.sin(np.pi * tt / d) ** 0.6
    return norm(x)


def ayak(pitch=1.0, r=None):
    d = 0.18; tt = t_(d)
    x = np.sin(2 * np.pi * 85 * pitch * tt) * env_exp(d, 0.03) + lp(sur(d, r), 900)[:len(tt)] * env_exp(d, 0.02) * 0.8
    return norm(x)


def damla(pitch=1.0, r=None, buyuk=False):
    """Suya düşen damla (fiziğe dayalı): çarpma tıkırtısı + kısa sıçrama + hapsolan kabarcığın rezonansı.
    Kabarcık perdesi sönerken hafifçe yükselir (doğada da böyle); her damla biraz farklıdır (r tohumlu)."""
    d = 0.2; tt = t_(d); n = len(tt)
    oyna = 1 + 0.24 * (r.random() - 0.5)
    f0 = (1050 if buyuk else 1650) * pitch * oyna
    tau = (0.032 if buyuk else 0.016) * (0.8 + 0.4 * r.random())
    f = f0 * (1 + 0.4 * (1 - np.exp(-tt / (tau * 1.6))))
    kabarcik = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / tau) * (1 - np.exp(-tt / 0.0008))
    darbe = hp(r.standard_normal(n), 2500) * np.exp(-tt / 0.0025)
    sicra = bp(r.standard_normal(n), 1500, 9000) * np.exp(-tt / (0.03 if buyuk else 0.012)) * 0.35
    return norm(0.55 * kabarcik + 0.5 * darbe + sicra)


def sicrama(d=0.5, r=None):
    """Suya düşen/çarpan daha büyük cisim: boğuk gövde + geniş bantlı sıçrama + geri düşen damlacıklar."""
    tt = t_(d); n = len(tt)
    zarf = (1 - np.exp(-tt / 0.004)) * np.exp(-tt / (d * 0.3))
    x = bp(r.standard_normal(n), 500, 7000) * zarf
    x += lp(r.standard_normal(n), 400) * np.exp(-tt / 0.05) * 0.8
    for _ in range(int(6 + 10 * d)):
        s = int((0.05 + r.random() * 0.8) * n)
        y = damla(0.9 + 0.8 * r.random(), r) * (0.15 + 0.25 * r.random())
        e = min(n - s, len(y))
        if e > 0:
            x[s:s + e] += y[:e]
    return norm(x)


def cam(pitch=1.0, r=None):
    d = 1.2; tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * pitch * tt + i) * env_exp(d, tau)
            for i, (f, a, tau) in enumerate([(2630, 1, .35), (4150, .6, .22), (6720, .35, .12), (1890, .3, .4)]))
    return norm(x + hp(sur(d, r), 4000)[:len(tt)] * env_exp(d, .004) * .5)


def parilti(d=1.2, r=None):
    tt = t_(d); x = np.zeros(len(tt))
    for k in range(int(14 * d)):
        s = int(r.random() * 0.85 * len(tt)); f = 2000 + 4500 * (s / len(tt)) + 600 * r.random()
        dd = 0.35; e = min(len(tt) - s, int(dd * SR))
        if e > 0:
            q = np.arange(e) / SR
            x[s:s + e] += np.sin(2 * np.pi * f * q) * np.exp(-q / 0.12) * (0.4 + 0.6 * r.random())
    x += hp(sur(d, r), 5000)[:len(tt)] * 0.15 * (tt / d)
    return norm(x * np.minimum(1, (d - tt) / 0.3))


def nefes(d=1.2, r=None):
    tt = t_(d)
    x = bp(sur(d, r), 350, 2600)[:len(tt)] * np.sin(np.pi * tt / d) ** 2
    return norm(x)


def motor_ses(d, r, f0=55.0, f1=None):
    """İçten yanmalı motor: ateşleme frekansı ve harmonikleri + egzoz gürültüsü. f0 → f1: hızlanma / yavaşlama."""
    n = max(2, int(d * SR)); tt = np.arange(n) / SR
    f = np.linspace(f0, f1 if f1 else f0, n) * (1 + 0.012 * np.sin(2 * np.pi * 3.1 * tt) + 0.02 * (yavas(d, r, 2.0)[:n] - 0.5))
    faz = 2 * np.pi * np.cumsum(f) / SR
    x = sum(a * np.sin(k * faz + k) for k, a in ((0.5, 0.45), (1, 1.0), (2, 0.7), (3, 0.35), (4, 0.22), (6, 0.1)))
    vurus = 0.65 + 0.35 * np.clip(np.sin(faz), 0, 1) ** 2
    x = lp(x * vurus, 900)[:n] + lp(sur(d, r), 500)[:n] * 0.5 * vurus + bp(sur(d, r), 1200, 3000)[:n] * 0.04
    return x


def korna(d=0.45, r=None):
    tt = t_(d)
    x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + np.sin(2 * np.pi * f * tt) for f in (415.0, 523.0))
    zarf = np.minimum(1, tt / 0.012) * np.minimum(1, (d - tt) / 0.04).clip(0)
    return norm(lp(x, 3500) * zarf)


def fren(d=0.9, r=None):
    tt = t_(d); n = len(tt)
    f = 2300 - 500 * tt / d + 60 * np.sin(2 * np.pi * 23 * tt)
    ciyak = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35
    surtme = bp(sur(d, r), 600, 4000)[:n]
    return norm((ciyak + surtme) * np.sin(np.pi * tt / d) ** 0.5 * (1 - 0.4 * tt / d))


def kapi(d=0.35, r=None):
    tt = t_(d); n = len(tt)
    govde = np.sin(2 * np.pi * 92 * tt) * np.exp(-tt / 0.06) + lp(sur(d, r), 700)[:n] * np.exp(-tt / 0.04)
    kilit = bp(sur(d, r), 2000, 6000)[:n] * np.exp(-((tt - 0.025) / 0.008) ** 2)
    return norm(govde + 0.6 * kilit)


def gecis(d=2.2, r=None):
    """Aracın yanından geçmesi: yaklaşırken tiz ve güçlenen, uzaklaşırken pes ve sönen (Doppler)."""
    n = int(d * SR); tt = np.arange(n) / SR; u = tt / d
    f = 72 - 22 * np.tanh((u - 0.5) * 9)
    faz = 2 * np.pi * np.cumsum(f) / SR
    x = lp(sum(a * np.sin(k * faz) for k, a in ((1, 1.0), (2, 0.6), (3, 0.3))), 800)[:n]
    x = x + bp(sur(d, r), 300, 2500)[:n] * 0.6
    return norm(x * np.exp(-((u - 0.5) / 0.22) ** 2))


def insan_sesi(f, d, r, vib=5.0):
    """Tek bir insan sesi (sözsüz "o"): harmonikler + biçimlendirici süzgeç."""
    n = max(2, int(d * SR)); tt = np.arange(n) / SR
    faz = 2 * np.pi * np.cumsum(f * (1 + 0.012 * np.sin(2 * np.pi * vib * tt + r.random() * 6))) / SR
    x = sum(np.sin(k * faz + r.random() * 6) / k for k in range(1, 12))
    return bp(x, 350, 1100)[:n] + 0.35 * bp(x, 1800, 2900)[:n]


def sevinc(d=2.5, r=None):
    """Gol sevinci: binlerce kişilik uğultu patlaması."""
    n = int(d * SR); tt = np.arange(n) / SR
    x = bp(sur(d, r), 300, 3200)[:n] * 0.6 + lp(sur(d, r), 500)[:n] * 0.5
    for _ in range(36):
        dd = 0.5 + 1.2 * r.random(); i0 = int(r.random() ** 2 * max(1, n - int(dd * SR)))
        y = insan_sesi(180 + 260 * r.random(), dd, r) * np.sin(np.pi * np.arange(int(dd * SR)) / int(dd * SR)) ** 0.5
        e = min(len(y), n - i0)
        x[i0:i0 + e] += y[:e] * 0.09
    zarf = (1 - np.exp(-tt / 0.12)) * np.exp(-np.clip(tt - d * 0.45, 0, None) / (d * 0.28))
    return norm(x * zarf)


def duduk(d=0.5, r=None):
    tt = t_(d)
    f = 2900 + 120 * np.sign(np.sin(2 * np.pi * 38 * tt))
    zarf = np.minimum(1, tt / 0.01) * np.minimum(1, (d - tt) / 0.05).clip(0)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * zarf)


KISA = {
    'sevinc': lambda e, r: sevinc(float(e.get('d', 2.5)), r),
    'duduk': lambda e, r: duduk(float(e.get('d', .5)), r),
    'korna': lambda e, r: korna(float(e.get('d', .45)), r),
    'fren': lambda e, r: fren(float(e.get('d', .9)), r),
    'kapi': lambda e, r: kapi(r=r),
    'gecis': lambda e, r: gecis(float(e.get('d', 2.2)), r),
    'click': lambda e, r: sfx.click(float(e.get('pitch', 1))),
    'clack': lambda e, r: sfx.clack(float(e.get('pitch', 1))),
    'crash': lambda e, r: sfx.crash(),
    'whoosh': lambda e, r: sfx.whoosh(float(e.get('d', .35))),
    'creak': lambda e, r: sfx.creak(),
    'thump': lambda e, r: sfx.thump(1.0, float(e.get('f', 70))),
    'step': lambda e, r: sfx.step(),
    'ding': lambda e, r: sfx.ding(),
    'pop': lambda e, r: sfx.pop(),
    'quindar': lambda e, r: sfx.quindar(1.0, float(e.get('f', 2525))),
    'rumble': lambda e, r: sfx.rumble(float(e.get('d', 1.5))),
    'ignite': lambda e, r: sfx.ignite(),
    'roar': lambda e, r: sfx.roar(float(e.get('d', 2.0))),
    'heartbeat': lambda e, r: sfx.heartbeat(),
    'kagit': lambda e, r: kagit(float(e.get('d', .4)), r),
    'ayak': lambda e, r: ayak(float(e.get('pitch', 1)), r),
    'damla': lambda e, r: damla(float(e.get('pitch', 1)), r, bool(e.get('buyuk'))),
    'sicrama': lambda e, r: sicrama(float(e.get('d', .5)), r),
    'cam': lambda e, r: cam(float(e.get('pitch', 1)), r),
    'parilti': lambda e, r: parilti(float(e.get('d', 1.2)), r),
    'nefes': lambda e, r: nefes(float(e.get('d', 1.2)), r),
}


# ---------------- ambiyans yatakları (stereo) ----------------
def yavas(d, r, hz=0.2):
    """0..1 arası yavaş dalgalanan zarf."""
    k = max(2, int(d * hz * 4) + 2)
    nok = r.random(k)
    return np.interp(np.linspace(0, k - 1, int(d * SR)), np.arange(k), nok)


def yatak_kanal(tur, d, r, e):
    n = int(d * SR); tt = np.arange(n) / SR
    if tur == 'amb:motor':
        return motor_ses(d, r, float(e.get('f', 55)), float(e['f2']) if e.get('f2') else None)[:n]
    if tur == 'amb:yol':  # lastik ve rüzgâr uğultusu
        g = 0.7 + 0.3 * yavas(d, r, 0.8)[:n]
        return (bp(sur(d, r), 180, 1400)[:n] * 0.45 + lp(sfx.brown(d), 300)[:n] * 0.5) * g
    if tur == 'amb:tren':
        x = lp(sfx.brown(d), 300)[:n] * 0.6 + bp(sur(d, r), 400, 1500)[:n] * 0.12
        for bas in np.arange(0.1, d - 0.3, 0.72):
            for ek in (0.0, 0.16):
                i0 = int((bas + ek) * SR); q = np.arange(int(0.07 * SR)) / SR
                tik = (np.sin(2 * np.pi * 180 * q) + 0.6 * np.sin(2 * np.pi * 950 * q)) * np.exp(-q / 0.018)
                e1 = min(len(tik), n - i0)
                if e1 > 0:
                    x[i0:i0 + e1] += tik[:e1] * 0.5
        return x
    if tur == 'amb:kalabalik':  # uzak insan uğultusu (sözsüz)
        x = bp(sur(d, r), 250, 900)[:n] * 0.12
        for _ in range(int(d * 14)):
            dd = 0.09 + 0.22 * r.random(); q = np.arange(int(dd * SR)) / SR
            f = 120 + 160 * r.random()
            hece = sum(np.sin(2 * np.pi * f * k * q) / k for k in range(1, 9))
            hece = bp(hece, 350, 1800)[:len(q)] * np.sin(np.pi * q / dd) ** 2
            i0 = int(r.random() * max(1, n - len(q)))
            x[i0:i0 + len(hece)] += hece[:n - i0] * (0.04 + 0.08 * r.random())
        return x
    if tur == 'amb:oda':
        return lp(sfx.brown(d), 250)[:n] * 0.6
    if tur == 'amb:ruzgar':
        g = 0.35 + 0.65 * yavas(d, r, 0.25)
        x = lp(sfx.brown(d), 900)[:n] * g + bp(sur(d, r), 500, 1100)[:n] * 0.08 * g ** 2
        return x
    if tur == 'amb:yagmur':
        x = hp(sur(d, r), 1200)[:n] * 0.25 + lp(sfx.brown(d), 400)[:n] * 0.3
        damlalar = np.zeros(n); idx = r.integers(0, n, int(d * 180)); damlalar[idx] = r.random(len(idx)) * 2
        x = x + bp(damlalar, 2000, 7000) * 0.6
        if e.get('yuzey') == 'su':  # su birikintisine/kanala düşen yağmur: seyrek kabarcık sesleri
            for _ in range(int(d * 22)):
                s = int(r.random() * max(1, n - SR // 4))
                y = damla(0.8 + 0.9 * r.random(), r) * (0.08 + 0.18 * r.random())
                x[s:s + len(y)] += y[:n - s]
        return x
    if tur == 'amb:akinti':  # akan su: dere, oluk, kanal (gövde + kabarcıklı gurultu)
        g = 0.6 + 0.4 * yavas(d, r, 0.5)
        x = bp(sur(d, r), 200, 2500)[:n] * 0.35 * g + lp(sfx.brown(d), 500)[:n] * 0.4
        for _ in range(int(d * 35)):
            s = int(r.random() * max(1, n - SR // 5)); dd = 0.02 + 0.05 * r.random()
            q = np.arange(int(dd * SR)) / SR; f = (300 + 900 * r.random()) * (1 + 0.6 * q / dd)
            tane = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * q / dd) ** 2
            x[s:s + len(tane)] += tane[:n - s] * (0.08 + 0.12 * r.random())
        return x
    if tur == 'amb:kus':
        x = lp(sfx.brown(d), 300)[:n] * 0.15
        for _ in range(int(d * 0.9)):
            s = int(r.random() * max(1, n - SR)); m = 2 + int(r.random() * 4)
            for j in range(m):
                dd = 0.06 + r.random() * 0.08; q = np.arange(int(dd * SR)) / SR
                f0 = 2500 + r.random() * 2500
                f = f0 * (1 + 0.35 * np.sin(np.pi * q / dd))
                ch = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * q / dd) ** 2
                st = s + int(j * (dd + 0.04) * SR)
                if st + len(ch) < n:
                    x[st:st + len(ch)] += ch * 0.25
        return x
    if tur == 'amb:gece':
        x = lp(sfx.brown(d), 250)[:n] * 0.12
        f = 4400 + r.random() * 600
        darbe = (np.sin(2 * np.pi * 28 * tt) > 0.2).astype(float)
        grup = (np.mod(tt + r.random(), 0.9) < 0.38).astype(float)
        return x + np.sin(2 * np.pi * f * tt) * darbe * grup * 0.08
    if tur == 'amb:sehir':
        return lp(sfx.brown(d), 500)[:n] * 0.7 + bp(sur(d, r), 200, 900)[:n] * 0.1 * (0.5 + yavas(d, r, 0.1))
    if tur == 'amb:deniz':
        p = 6 + r.random() * 3
        dalga = 0.25 + 0.75 * np.sin(np.pi * np.mod(tt + r.random() * p, p) / p) ** 3
        return lp(sur(d, r), 900)[:n] * dalga * 0.5 + hp(sur(d, r), 3000)[:n] * dalga ** 4 * 0.12
    if tur == 'amb:ates':
        x = lp(sfx.brown(d), 350)[:n] * 0.5
        cit = np.zeros(n); idx = r.integers(0, n, int(d * 25)); cit[idx] = r.random(len(idx)) * 3
        return x + hp(cit, 1800) * 0.5
    if tur == 'drone':
        f = float(e.get('f', 55))
        x = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * 1.002 * tt) + 0.15 * np.sin(2 * np.pi * 3 * f * 0.998 * tt))
        return lp(x * (0.8 + 0.2 * yavas(d, r, 0.15)), 1200)
    return np.zeros(n)


def yatak(e, i):
    d = float(e.get('d', 0))
    if d <= 0:
        return None
    sol = yatak_kanal(e['type'], d, rng(i * 2), e)
    sag = yatak_kanal(e['type'], d, rng(i * 2 + 1), e) if e['type'] != 'drone' else sol
    x = np.stack([norm(sol), norm(sag)], 1) * {'amb:motor': 2.2, 'amb:yol': 1.2}.get(e['type'], 1.0)   # özne sesi önde
    fade = max(0.01, float(e.get('fade', 1.0)))
    n = len(x); f = int(min(fade, d / 2) * SR)
    if f > 0:
        x[:f] *= np.linspace(0, 1, f)[:, None]
        x[-f:] *= np.linspace(1, 0, f)[:, None]
    return x


# ---------------- sentez enstrümanları ----------------
def hz(p):
    import sampler
    return sampler.hz(p)


def synth(inst, p, dur, vel, r):
    amp = 0.3 + 0.7 * float(vel)
    if inst == 'synth:kick':
        d = 0.35; tt = t_(d)
        f = 45 + 80 * np.exp(-tt / 0.05)
        return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, 0.16)) * amp
    if inst == 'synth:tick':
        d = 0.06; tt = t_(d)
        return norm(hp(sur(d, r), 2500)[:len(tt)] * env_exp(d, .006) + np.sin(2 * np.pi * 1800 * tt) * env_exp(d, .01)) * amp
    f = hz(p)
    if inst == 'synth:koro':   # tribün korosu: farklı perdeden onlarca ses aynı notayı söyler
        d = dur + 0.12; tt = t_(d); n = len(tt)
        x = np.zeros(n)
        for _ in range(22):
            gec = int(r.random() * 0.05 * SR)
            y = insan_sesi(f * (1 + 0.02 * (r.random() - 0.5)) * (0.5 if r.random() < 0.35 else 1), d, r, 4 + 2 * r.random())[:n]
            x[gec:] += y[:n - gec]
        e = np.minimum(1, tt / 0.06) * np.minimum(1, (d - tt) / 0.12).clip(0)
        return norm(x * e + bp(sur(d, r), 400, 2000)[:n] * 0.8 * e) * amp
    if inst == 'synth:bell':
        d = max(dur, 1.8); tt = t_(d)
        mod = np.sin(2 * np.pi * f * 3.5 * tt) * 2.2 * np.exp(-tt / 0.25)
        x = np.sin(2 * np.pi * f * tt + mod) * np.exp(-tt / 0.9) + 0.25 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt / 0.35)
        return norm(x) * amp
    if inst == 'synth:pluck':
        d = max(dur, 1.2); tt = t_(d)
        x = sum((1 / k ** 1.3) * np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (1.5 + 0.9 * k)) for k in range(1, 11))
        x *= np.minimum(1, tt / 0.003)
        return norm(x) * amp
    d = dur + 0.4; tt = t_(d)
    sustain = (tt < dur).astype(float)
    if inst == 'synth:pad':
        att = min(0.6, dur * 0.4)
        e = np.minimum(1, tt / max(att, 0.01)) * (sustain + (1 - sustain) * np.exp(-(tt - dur).clip(0) / 0.35))
        x = sum(sum((1 / k) * np.sin(2 * np.pi * f * dt * k * tt + k * dt) for k in range(1, 7)) for dt in (0.996, 1.0, 1.004))
        return norm(lp(x, min(2400, f * 6)) * e) * amp * 0.8
    if inst == 'synth:bass':
        e = np.minimum(1, tt / 0.01) * (sustain + (1 - sustain) * np.exp(-(tt - dur).clip(0) / 0.08))
        x = np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt) + 0.12 * np.sin(6 * np.pi * f * tt)
        return norm(lp(x, 1000) * e) * amp
    if inst == 'synth:lead':
        vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * tt) * np.minimum(1, (tt / 0.3))
        faz = 2 * np.pi * np.cumsum(f * vib) / SR
        e = np.minimum(1, tt / 0.06) * (sustain + (1 - sustain) * np.exp(-(tt - dur).clip(0) / 0.18))
        x = np.sin(faz) + 0.18 * np.sin(3 * faz) + 0.08 * np.sin(5 * faz)
        return norm(x * e) * amp * 0.9
    return np.zeros(int(SR * 0.1))


# ---------------- miks ----------------
fol = np.zeros((N, 2), np.float32)
amb = np.zeros((N, 2), np.float32)
mus = np.zeros((N, 2), np.float32)
vo = np.zeros((N, 2), np.float32)

def uzaklastir(x, u):
    """Mesafe (0 yakın … 1 uzak): hava yüksek frekansları yutar, ses kısılır."""
    if u <= 0:
        return x
    return lp(x, 12000 * (1 - u) + 1200 * u) * (1 - 0.6 * u)


# motorlu araç varken su sesi geride kalır (özne önce duyulur, C15.15)
MOTOR_VAR = any(e.get('type') in ('amb:motor', 'gecis') for e in (meta.get('EV') or []))
for i, e in enumerate(meta.get('EV') or []):
    try:
        tp = e.get('type'); t = float(e.get('t', 0)); g = float(e.get('gain', 1)); pan = max(-1, min(1, float(e.get('pan', 0))))
        u = max(0.0, min(1.0, float(e.get('uzak', 0) or 0)))
        if MOTOR_VAR and tp in ('amb:akinti', 'amb:deniz'):
            g *= 0.45; u = max(u, 0.5)
        if tp in KISA:
            add(fol, uzaklastir(KISA[tp](e, rng(500 + i)).astype(np.float64), u), t, g, pan)
        elif tp and (tp.startswith('amb:') or tp == 'drone'):
            x = yatak(e, i)
            if x is not None and u > 0:
                x = np.stack([uzaklastir(x[:, 0], u), uzaklastir(x[:, 1], u)], 1)
            if x is not None:
                s = int(t * SR); en = min(N, s + len(x))
                if en > s:
                    l, rr = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
                    amb[s:en, 0] += x[:en - s, 0] * g * l
                    amb[s:en, 1] += x[:en - s, 1] * g * rr
        else:
            uyarilar.append({'kod': 'E11', 'mesaj': f'EV[{i}] bilinmeyen tür {tp}, atlandı'})
    except Exception as ex:
        uyarilar.append({'kod': 'E11', 'mesaj': f'EV[{i}] üretilemedi: {ex}'})

notalar = [n for n in (meta.get('MUSIC') or []) if isinstance(n, dict)]
synth_n = [n for n in notalar if str(n.get('inst', '')).startswith('synth:')]
gercek_n = [n for n in notalar if not str(n.get('inst', '')).startswith('synth:')]
for i, n in enumerate(synth_n):
    try:
        x = synth(n['inst'], n.get('pitch'), float(n.get('dur', .5)), float(n.get('vel', .8)), rng(9000 + i))
        add(mus, x.astype(np.float64), float(n['t']), float(n.get('gain', 1)) * 0.6, float(n.get('pan', 0)))
    except Exception as ex:
        uyarilar.append({'kod': 'E12', 'mesaj': f'MUSIC synth notası {i}: {ex}'})
if gercek_n:
    try:
        import sampler
        sampler.seed(7)
        olay = [dict(t=float(n['t']), inst=n['inst'], pitch=n.get('pitch'), dur=float(n.get('dur', .5)),
                     vel=float(n.get('vel', .8)), pan=float(n.get('pan', 0)), gain=float(n.get('gain', 1))) for n in gercek_n]
        y = sampler.render(olay, dur=DUR + 1.0, master=False)
        m = min(N, len(y)); mus[:m] += y[:m] * 0.8
        isimler = sorted({n['inst'] for n in gercek_n})
        kr = sampler.credits(isimler)
        krediler += ([kr] if isinstance(kr, str) else list(kr or []))
    except Exception as ex:
        uyarilar.append({'kod': 'E12', 'mesaj': f'Gerçek enstrümanlar üretilemedi: {ex}'})
if np.abs(mus).max() > 0 and MIX['oda'] > 0:
    try:
        import sampler
        mus = sampler.room(mus, size=min(1, MIX['oda']), mix=0.18 + 0.2 * min(1, MIX['oda']))[:N].astype(np.float32)
    except Exception as ex:
        uyarilar.append({'kod': '—', 'mesaj': f'Yankı uygulanamadı: {ex}'})

VO = [v for v in (meta.get('VO') or []) if isinstance(v, dict) and str(v.get('text', '')).strip()]
if VO:
    tmp = tempfile.mkdtemp()
    try:
        import soundfile as sf
        for i, v in enumerate(VO):
            ses = 'tr-TR-AhmetNeural' if str(v.get('ses', '')).lower().startswith('erk') else 'tr-TR-EmelNeural'
            mp3, wav = os.path.join(tmp, f'v{i}.mp3'), os.path.join(tmp, f'v{i}.wav')
            hiz = str(v.get('hiz', '+0%'))
            if not (hiz.startswith(('+', '-')) and hiz.endswith('%')):
                hiz = '+0%'
            subprocess.run([sys.executable, '-m', 'edge_tts', '--voice', ses, '--rate', hiz, '--text', str(v['text']),
                            '--write-media', mp3], check=True, capture_output=True, timeout=120)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True, timeout=120)
            x, _ = sf.read(wav, dtype='float32')
            x = sfx.compress(x.astype(np.float64), thr=.2, ratio=3)
            add(vo, norm(x), float(v['t']), 0.9, 0.0)
        krediler.append('Anlatıcı: Microsoft Edge sinir sesleri (edge-tts, ücretsiz, resmî olmayan servis).')
    except Exception as ex:
        vo[:] = 0
        uyarilar.append({'kod': 'E19', 'mesaj': f'Anlatıcı üretilemedi, film anlatıcısız: {ex}'})

# anlatıcı konuşurken müziği alçalt
if np.abs(vo).max() > 0:
    z = np.abs(vo).max(1)
    from scipy.ndimage import uniform_filter1d, maximum_filter1d
    z = uniform_filter1d(maximum_filter1d(z, int(0.25 * SR)), int(0.2 * SR))
    mus *= (1 - 0.5 * np.clip(z / 0.05, 0, 1))[:, None]

mix = fol * 0.55 * MIX['efekt'] + amb * 0.16 * MIX['ambiyans'] + mus * 0.5 * MIX['muzik'] + vo * 1.0 * MIX['anlatici']
mix = mix[:int((DUR + 0.25) * SR)]
tepe = float(np.abs(mix).max())
if tepe > 0.95:
    mix = np.stack([sfx.limit(mix[:, 0], .95), sfx.limit(mix[:, 1], .95)], 1)
elif tepe == 0:
    uyarilar.append({'kod': '—', 'mesaj': 'Ses tamamen sessiz (EV/MUSIC/VO yok).'})
    mix[:] = 0

import soundfile as sf  # noqa: E402
sf.write(a.out, mix.astype(np.float32), SR, subtype='PCM_24')
json.dump(uyarilar, open(os.path.join(cikti_klasor, 'ses_uyari.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(os.path.join(cikti_klasor, 'CREDITS.txt'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(krediler) + '\n')
print(f'ses: {a.out} ({len(mix) / SR:.1f} sn, tepe {tepe:.2f}), {len(uyarilar)} uyarı')
