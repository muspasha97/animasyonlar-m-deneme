# Blender pilotu: Blender Studio "Snow" karakteri (CC-BY) + Quaternius UAL animasyonları (CC0)
# + Poly Haven oda (CC0). Sahneyi kurar, animasyonu pişirir, sahne.blend olarak kaydeder.
# Kullanım: blender -b --enable-autoexec snow.blend -P scripts/blender_pilot.py -- <cikti_klasoru> <repo_koku>
import bpy, sys, os, json, math, re, time, urllib.request
from mathutils import Vector, Quaternion, Matrix, Euler

arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
CIKTI = os.path.abspath(arg[0] if arg else 'pilot')
REPO = os.path.abspath(arg[1] if len(arg) > 1 else '.')
ONBELLEK = os.path.expanduser('~/.cache/polyhaven-blend')
os.makedirs(CIKTI, exist_ok=True); os.makedirs(ONBELLEK, exist_ok=True)
FPS = 24
SURE = 15.0
KARE = int(SURE * FPS)
sahne = bpy.context.scene
LOG = {}
T0 = time.time()


def log(*a):
    print('PILOT', f'{time.time() - T0:6.1f}s', *a, flush=True)


# ---------------------------------------------------------------- yardımcılar
def ss(x):
    x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)


def rampa(t, a, b):
    return ss((t - a) / (b - a)) if b > a else float(t >= a)


def nabiz(t, a, b, c, d):
    """a-b arasında 0→1, c-d arasında 1→0."""
    return rampa(t, a, b) * (1 - rampa(t, c, d))


def malzeme(ad, renk=(0.8, 0.8, 0.8), puruz=0.5, **k):
    m = bpy.data.materials.new(ad)
    try:
        m.use_nodes = True
    except Exception:
        pass
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*renk, 1)
    p.inputs['Roughness'].default_value = puruz
    for ad2, v in k.items():
        if ad2 in p.inputs:
            p.inputs[ad2].default_value = v
    return m


def indir(url, yol):
    if os.path.exists(yol) and os.path.getsize(yol) > 0:
        return yol
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    for dene in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'animasyon-fabrikasi/1.0'})
            with urllib.request.urlopen(req, timeout=120) as r, open(yol + '.tmp', 'wb') as f:
                f.write(r.read())
            os.replace(yol + '.tmp', yol)
            return yol
        except Exception as e:
            log('indirme hatası', url, e); time.sleep(5 * (dene + 1))
    raise RuntimeError('indirilemedi ' + url)


def ph_dosyalar(kimlik):
    yol = os.path.join(ONBELLEK, kimlik, 'files.json')
    indir(f'https://api.polyhaven.com/files/{kimlik}', yol)
    return json.load(open(yol, encoding='utf-8'))


def ph_model(kimlik, cozunurluk='2k'):
    d = ph_dosyalar(kimlik)['gltf']
    c = d.get(cozunurluk) or d.get('1k')
    g = c['gltf']
    kok = os.path.join(ONBELLEK, kimlik, cozunurluk)
    ana = indir(g['url'], os.path.join(kok, os.path.basename(g['url'].split('?')[0])))
    for yol, v in (g.get('include') or {}).items():
        indir(v['url'], os.path.join(kok, yol))
    return ana


def ph_doku(kimlik, cozunurluk='2k'):
    d = ph_dosyalar(kimlik)
    sonuc = {}
    for anahtar, ad in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough'), ('arm', 'arm')):
        if anahtar in d:
            c = d[anahtar].get(cozunurluk) or d[anahtar].get('1k')
            u = c['jpg']['url'] if 'jpg' in c else c['png']['url']
            sonuc[ad] = indir(u, os.path.join(ONBELLEK, kimlik, cozunurluk, ad + os.path.splitext(u)[1]))
    return sonuc


def ph_hdri(kimlik, cozunurluk='4k'):
    d = ph_dosyalar(kimlik)['hdri']
    u = (d.get(cozunurluk) or d['2k'])['hdr']['url']
    return indir(u, os.path.join(ONBELLEK, 'hdri', os.path.basename(u)))


def dokulu_malzeme(ad, kimlik, olcek=(1, 1), renk_carp=None, puruz_ek=0.0):
    t = ph_doku(kimlik)
    m = bpy.data.materials.new(ad)
    try:
        m.use_nodes = True
    except Exception:
        pass
    n = m.node_tree.nodes; l = m.node_tree.links
    p = n.get('Principled BSDF')
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (olcek[0], olcek[1], 1)
    l.new(tc.outputs['UV'], mp.inputs['Vector'])

    def resim(yol, renkli):
        i = n.new('ShaderNodeTexImage')
        i.image = bpy.data.images.load(yol, check_existing=True)
        if not renkli:
            i.image.colorspace_settings.name = 'Non-Color'
        l.new(mp.outputs['Vector'], i.inputs['Vector'])
        return i
    if 'diff' in t:
        i = resim(t['diff'], True)
        if renk_carp:
            mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
            mx.inputs['Factor'].default_value = 1.0
            l.new(i.outputs['Color'], mx.inputs['A'])
            mx.inputs['B'].default_value = (*renk_carp, 1)
            l.new(mx.outputs['Result'], p.inputs['Base Color'])
        else:
            l.new(i.outputs['Color'], p.inputs['Base Color'])
    if 'arm' in t:
        i = resim(t['arm'], False)
        sp = n.new('ShaderNodeSeparateColor')
        l.new(i.outputs['Color'], sp.inputs['Color'])
        l.new(sp.outputs['Green'], p.inputs['Roughness'])
    elif 'rough' in t:
        i = resim(t['rough'], False)
        l.new(i.outputs['Color'], p.inputs['Roughness'])
    if 'nor' in t:
        i = resim(t['nor'], False)
        nm = n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.8
        l.new(i.outputs['Color'], nm.inputs['Color'])
        l.new(nm.outputs['Normal'], p.inputs['Normal'])
    return m


def kutu(ad, merkez, boyut, mat, uv_olcek=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=merkez)
    o = bpy.context.active_object
    o.name = ad
    o.scale = boyut
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if uv_olcek:
        # kutu UV'sini dünya ölçüsüne yakın tut (doku tekrarı için)
        try:
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.uv.cube_project(cube_size=uv_olcek)
        except Exception as e:
            log('uv hatası', ad, e)
        bpy.ops.object.mode_set(mode='OBJECT')
    o.data.materials.append(mat)
    return o


def model_yukle(kimlik, yer, donus=0.0, olcek=1.0):
    once = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=ph_model(kimlik))
    yeni = [o for o in bpy.data.objects if o not in once]
    kokler = [o for o in yeni if o.parent is None or o.parent not in yeni]
    bos = bpy.data.objects.new('PH-' + kimlik, None)
    sahne.collection.objects.link(bos)
    for o in kokler:
        o.parent = bos
    bos.scale = (olcek,) * 3
    bos.rotation_euler = (0, 0, math.radians(donus))
    bpy.context.view_layer.update()
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for o in yeni:
        if o.type == 'MESH':
            for c in o.bound_box:
                w = o.matrix_world @ Vector(c)
                mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    bos.location = (yer[0] - (mn.x + mx.x) / 2, yer[1] - (mn.y + mx.y) / 2, (yer[2] if len(yer) > 2 else 0) - mn.z)
    log('model', kimlik, 'boyut', [round(v, 2) for v in (mx - mn)])
    return bos, (mx - mn)


# ---------------------------------------------------------------- 1. karakter
for o in sahne.objects:
    if o.type == 'LIGHT' or o.type == 'CAMERA':
        o.hide_render = True; o.hide_viewport = True
rig = max((o for o in sahne.objects if o.type == 'ARMATURE'), key=lambda o: len(o.data.bones))
if rig.animation_data:
    rig.animation_data.action = None
rig.rotation_mode = 'XYZ'
kemikler = rig.data.bones
pb = rig.pose.bones
log('rig', rig.name, len(kemikler))

# IK → FK
prp = pb.get('Properties')
if prp:
    for k in list(prp.keys()):
        if k.startswith('ik_') and not k.startswith(('ik_stretch', 'ik_pole', 'ik_parents')):
            try:
                prp[k] = 0.0
            except Exception:
                pass
    LOG['properties'] = {k: prp[k] for k in prp.keys() if isinstance(prp[k], (int, float))}

ADAY = {
    'pelvis': ['TORSO-Spine', 'MSTR-Torso', 'Torso', 'FK-Hips', 'Hips'],
    'spine_01': ['FK-Spine'], 'spine_02': ['FK-RibCage'], 'spine_03': ['FK-Chest'],
    'neck_01': ['Neck', 'FK-Neck'], 'Head': ['Head', 'FK-Head'],
}
for yan, ay in (('l', 'L'), ('r', 'R')):
    ADAY.update({
        f'clavicle_{yan}': [f'FK-Clavicle.{ay}', f'Clavicle.{ay}', f'FK-Shoulder.{ay}', f'Shoulder.{ay}'],
        f'upperarm_{yan}': [f'FK-UpperArm.{ay}', f'FK-Upper_Arm.{ay}', f'FK-Arm.{ay}'],
        f'lowerarm_{yan}': [f'FK-Forearm.{ay}', f'FK-ForeArm.{ay}', f'FK-LowerArm.{ay}', f'FK-Elbow.{ay}'],
        f'hand_{yan}': [f'FK-Hand.{ay}', f'FK-Wrist.{ay}'],
        f'thigh_{yan}': [f'FK-Thigh.{ay}', f'FK-UpperLeg.{ay}', f'FK-Leg.{ay}'],
        f'calf_{yan}': [f'FK-Shin.{ay}', f'FK-Knee.{ay}', f'FK-Calf.{ay}', f'FK-LowerLeg.{ay}'],
        f'foot_{yan}': [f'FK-Foot.{ay}', f'FK-Ankle.{ay}'],
        # ayak parmakları aktarılmaz: FK-Toes ebeveynsiz, Armature kısıtıyla ayağı izliyor
    })
COCUK = {'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01', 'neck_01': 'Head'}
for yan in 'lr':
    COCUK.update({f'clavicle_{yan}': f'upperarm_{yan}', f'upperarm_{yan}': f'lowerarm_{yan}',
                  f'lowerarm_{yan}': f'hand_{yan}', f'thigh_{yan}': f'calf_{yan}',
                  f'calf_{yan}': f'foot_{yan}', f'foot_{yan}': f'ball_{yan}'})
ESLE = {}
for s, adaylar in ADAY.items():
    for a in adaylar:
        if a in kemikler:
            ESLE[s] = a; break
LOG['esleme'] = ESLE
LOG['fk_kemikler'] = [b.name for b in kemikler if b.name.startswith(('FK-', 'TORSO', 'MSTR', 'IK-'))][:300]
log('esleme', ESLE)
log('eksik', [s for s in ADAY if s not in ESLE])

# kaynak animasyonlar (Quaternius UAL)
once = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(REPO, 'ortak/varlik/insan/anim_1.glb'))
yeni = [o for o in bpy.data.objects if o not in once]
kaynak = next(o for o in yeni if o.type == 'ARMATURE')
for o in yeni:
    if o.type == 'MESH':
        o.hide_render = True; o.hide_viewport = True
kaynak.hide_render = True
if kaynak.animation_data:
    for tr in kaynak.animation_data.nla_tracks:
        tr.mute = True
LOG['kaynak_eylemler'] = [a.name for a in bpy.data.actions if a.name.split('|')[-1].split('_Armature')[0] in ('Idle_Loop', 'Walk_Loop')]


def eylem_bul(ad):
    for a in bpy.data.actions:
        if a.name == ad or a.name.startswith(ad + '_') or a.name.endswith('|' + ad) or a.name.split('|')[-1] == ad:
            return a
    raise KeyError(ad)


def eylem_ata(obj, act):
    ad = obj.animation_data or obj.animation_data_create()
    ad.action = act
    try:
        if getattr(ad, 'action_slot', None) is None and len(act.slots):
            ad.action_slot = act.slots[0]
    except Exception:
        pass


ORNEK = {}
kw = kaynak.matrix_world
for ad in ('Idle_Loop', 'Walk_Loop'):
    act = eylem_bul(ad)
    eylem_ata(kaynak, act)
    f0, f1 = act.frame_range
    kareler = []
    for f in range(int(f0), int(math.ceil(f1)) + 1):
        sahne.frame_set(f)
        kare = {}
        for s in ESLE:
            b = kaynak.pose.bones.get(s)
            if b:
                m = kw @ b.matrix
                kare[s] = (m.to_quaternion(), m.translation.copy())
        kareler.append(kare)
    ORNEK[ad] = {'kareler': kareler, 'sure': (f1 - f0) / FPS}
    log('klip', ad, act.name, len(kareler), 'kare')
kaynak.animation_data.action = None
dinlenme = {}
for s in ESLE:
    b = kaynak.data.bones.get(s)
    m = kw @ b.matrix_local
    dinlenme[s] = (m.to_quaternion(), m.translation.copy())


def kaynak_yon(s):
    c = COCUK.get(s)
    if c and c in dinlenme:
        return (dinlenme[c][1] - dinlenme[s][1]).normalized()
    return None


def hedef_yon(s):
    c = COCUK.get(s)
    if c and c in ESLE:
        return (kemikler[ESLE[c]].head_local - kemikler[ESLE[s]].head_local).normalized()
    return None


GOVDE = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head')
DUZELT = {k: Quaternion() for k in GOVDE}
for s in [k for k in ESLE if k not in GOVDE]:
    a, b = hedef_yon(s), kaynak_yon(s)
    DUZELT[s] = a.rotation_difference(b) if (a is not None and b is not None and a.length > 0 and b.length > 0) else Quaternion()
k_bacak = kemikler[ESLE['thigh_l']].head_local.z / max(dinlenme['thigh_l'][1].z, 1e-3) if 'thigh_l' in ESLE else 1.0
LOG['olcek'] = k_bacak
log('olcek', round(k_bacak, 3))


def klip_ornek(ad, t):
    d = ORNEK[ad]; n = len(d['kareler'])
    x = (t % d['sure']) * FPS
    i = int(x); u = x - i
    a = d['kareler'][min(i, n - 1)]; b = d['kareler'][min(i + 1, n - 1)]
    return {s: (a[s][0].slerp(b[s][0], u), a[s][1].lerp(b[s][1], u)) for s in a}


# ---------------------------------------------------------------- 2. senaryo
BASLA = Vector((-1.3, -1.4)); VAR = Vector((0.4, 1.75))
Y0, Y1 = 1.0, 5.2                       # yürüyüş zamanı
yol_uz = (VAR - BASLA).length
YON = math.atan2((VAR - BASLA).x, -(VAR - BASLA).y)
PENCERE_YON = math.pi
K04 = Vector((1.32, 2.28, 1.6))         # yakın plan kamerası
PENCERE_HEDEF = Vector((0.2, 6.0, 2.4))


def konum(t):
    # yamuk hız profili: uçlarda kısa hızlanma / yavaşlama
    x = max(0.0, min(1.0, (t - Y0) / (Y1 - Y0)))
    hiz_rampa = 0.12
    if x < hiz_rampa:
        s = x * x / (2 * hiz_rampa)
    elif x > 1 - hiz_rampa:
        s = (1 - hiz_rampa) - (1 - x) ** 2 / (2 * hiz_rampa)
    else:
        s = x - hiz_rampa / 2
    s /= (1 - hiz_rampa)
    return BASLA.lerp(VAR, max(0.0, min(1.0, s))), s


def yon(t):
    return YON + (PENCERE_YON - YON) * rampa(t, Y1 - 0.2, Y1 + 0.7)


def yuruyus_agirlik(t):
    return nabiz(t, Y0 - 0.15, Y0 + 0.3, Y1 - 0.35, Y1 + 0.1)


def bakis(t):
    """(dünya noktası, ağırlık)"""
    if t < 5.6:
        return None, 0.0
    if t < 9.6:
        return PENCERE_HEDEF, rampa(t, 5.6, 6.6)
    return K04 + Vector((-0.3, 0.12, -0.08)), rampa(t, 9.9, 10.8)   # objektifin hemen yanı


def yuz_agirliklari(t):
    w = {'Hand Relaxed': 1.0}
    goz = 0.0
    for an in (2.3, 7.4, 10.05, 13.9):
        goz = max(goz, nabiz(t, an - 0.06, an, an + 0.06, an + 0.16))
    w['Eyemask Closed'] = goz
    gulum = rampa(t, 10.6, 11.6)
    w['Mouth Teethsmile'] = 0.55 * gulum
    w['Eyemask Relaxed'] = 0.35 + 0.4 * gulum
    w['Mouth Opensmile'] = 0.15 * nabiz(t, 6.0, 6.6, 8.4, 9.2)   # dışarıya hayranlık
    return w


# yüz eylemlerinin eğrileri
def egriler(act):
    try:
        return list(act.fcurves)
    except Exception:
        pass
    sonuc = []
    for katman in getattr(act, 'layers', []):
        for serit in katman.strips:
            for cb in getattr(serit, 'channelbags', []):
                sonuc += list(cb.fcurves)
    return sonuc


YOL_RE = re.compile(r'pose\.bones\["(.+?)"\]\.(location|rotation_quaternion|rotation_euler|scale)$')
ALTIN = set(ESLE.values())
YUZ_EYLEM = {}
for ad in ('Hand Relaxed', 'Eyemask Closed', 'Mouth Teethsmile', 'Eyemask Relaxed', 'Mouth Opensmile', 'Eyemask Default', 'Mouth Default'):
    act = bpy.data.actions.get(ad)
    if not act:
        log('yüz eylemi yok', ad); continue
    f0 = act.frame_range[0]
    d = {}
    for fc in egriler(act):
        m = YOL_RE.match(fc.data_path)
        if m and m.group(1) in pb and m.group(1) not in ALTIN:
            d[(m.group(1), m.group(2), fc.array_index)] = fc.evaluate(f0)
    YUZ_EYLEM[ad] = d
    log('yüz eylemi', ad, len(d), 'kanal')
VARSAYILAN = {}
for ad in ('Eyemask Default', 'Mouth Default'):
    VARSAYILAN.update(YUZ_EYLEM.get(ad, {}))
YUZ_KANAL = set()
for ad, d in YUZ_EYLEM.items():
    YUZ_KANAL |= set(d)


def dinlenme_degeri(kanal):
    if kanal in VARSAYILAN:
        return VARSAYILAN[kanal]
    _, ozellik, i = kanal
    if ozellik == 'scale':
        return 1.0
    if ozellik == 'rotation_quaternion':
        return 1.0 if i == 0 else 0.0
    return 0.0


# ---------------------------------------------------------------- 3. pişirme
sira = sorted(ESLE.items(), key=lambda kv: len(kemikler[kv[1]].parent_recursive))
derinlik = [len(kemikler[h].parent_recursive) for _, h in sira]
sahne.render.fps = FPS
sahne.frame_start, sahne.frame_end = 1, KARE


def anahtar(pbone, f, konum_da=False):
    yol = f'pose.bones["{pbone.name}"]'
    if pbone.rotation_mode == 'QUATERNION':
        rig.keyframe_insert(yol + '.rotation_quaternion', frame=f)
    elif pbone.rotation_mode == 'AXIS_ANGLE':
        rig.keyframe_insert(yol + '.rotation_axis_angle', frame=f)
    else:
        rig.keyframe_insert(yol + '.rotation_euler', frame=f)
    if konum_da:
        rig.keyframe_insert(yol + '.location', frame=f)


goz_adaylari = [b.name for b in kemikler if re.search('eye', b.name, re.I)
                and re.search('target|aim|look|mstr|master', b.name, re.I)
                and not b.name.startswith(('DEF', 'ORG', 'MCH', 'STR', 'P-', 'TGT-', 'SKP', 'SKH'))]
LOG['goz_adaylari'] = goz_adaylari
log('göz adayları', goz_adaylari)
# AIM-Eye taşınınca Snow'un göz gölgelendiricisi bebekleri kaybediyor: göz hedefi kullanılmaz
GOZLER = []
GOZ_ORTA = None
if GOZLER:
    _g = [kemikler[n].head_local for n in GOZLER]
    GOZ_ORTA = sum(_g, Vector()) / len(_g)
log('göz hedefi', GOZLER)
bas_dinlenme_z = kemikler[ESLE['Head']].head_local.z if 'Head' in ESLE else 1.6
pelvis_d = kemikler[ESLE['pelvis']].matrix_local.translation.copy() if 'pelvis' in ESLE else Vector()
yuruyus_saat = 0.0
onceki_s = 0.0
for f in range(1, KARE + 1):
    t = (f - 1) / FPS
    sahne.frame_set(f)
    p, s = konum(t)
    psi = yon(t)
    rig.location = (p.x, p.y, 0.0)
    rig.rotation_euler = (0, 0, psi)
    rig.keyframe_insert('location', frame=f)
    rig.keyframe_insert('rotation_euler', frame=f)
    # yürüyüş saati: kat edilen yol / adım boyu
    yuruyus_saat += max(0.0, (s - onceki_s)) * yol_uz / (1.3 * k_bacak) * ORNEK['Walk_Loop']['sure']
    onceki_s = s
    w = yuruyus_agirlik(t)
    A = klip_ornek('Idle_Loop', t)
    B = klip_ornek('Walk_Loop', yuruyus_saat)
    # baş bakışı (armatür uzayında)
    hedef, bw = bakis(t)
    q_bak = Quaternion()
    if hedef is not None and bw > 0:
        dw = Matrix.Translation((p.x, p.y, 0)) @ Euler((0, 0, psi)).to_matrix().to_4x4()
        v = dw.inverted() @ hedef - Vector((0, 0, bas_dinlenme_z))
        yaw = max(-1.2, min(1.2, math.atan2(v.x, -v.y)))
        pitch = max(-0.45, min(0.45, math.atan2(v.z, math.hypot(v.x, v.y))))
        q_bak = Quaternion((0, 0, 1), yaw * bw) @ Quaternion((1, 0, 0), -pitch * bw)
    son_derinlik = None
    for (s_ad, h_ad), dz in zip(sira, derinlik):
        if son_derinlik is not None and dz != son_derinlik:
            bpy.context.view_layer.update()
        son_derinlik = dz
        qa, la = A[s_ad]; qb, lb = B[s_ad]
        q = qa.slerp(qb, w)
        D = q @ dinlenme[s_ad][0].inverted()
        hq = D @ DUZELT[s_ad] @ kemikler[h_ad].matrix_local.to_quaternion()
        if s_ad == 'spine_03':
            hq = Quaternion().slerp(q_bak, 0.2) @ hq
        elif s_ad == 'neck_01':
            hq = Quaternion().slerp(q_bak, 0.5) @ hq
        elif s_ad == 'Head':
            hq = q_bak @ hq
        b = pb[h_ad]
        mevcut = b.matrix.copy()
        loc, _, olc = mevcut.decompose()
        if s_ad == 'pelvis':
            ofs = (la.lerp(lb, w) - dinlenme['pelvis'][1]) * k_bacak
            loc = pelvis_d + ofs
        b.matrix = Matrix.LocRotScale(loc, hq, olc)
        anahtar(b, f, s_ad == 'pelvis')
    # göz hedefi
    if GOZLER:
        bpy.context.view_layer.update()
        for n in GOZLER:
            pb[n].location = (0, 0, 0)
        bpy.context.view_layer.update()
        p0 = {n: pb[n].matrix.translation.copy() for n in GOZLER}
        if hedef is not None and bw > 0:
            dw = Matrix.Translation((p.x, p.y, 0)) @ Euler((0, 0, psi)).to_matrix().to_4x4()
            p1 = dw.inverted() @ hedef
            orta0 = sum(p0.values(), Vector()) / len(p0)
            istenen = {n: p0[n].lerp(p1 + (p0[n] - orta0), bw) for n in GOZLER}
            # kısıtlı kontrollerde matrix ataması çift dönüşüm yapar: yerel konumu iki adımda düzelt
            for _ in range(3):
                for n in GOZLER:
                    fark = istenen[n] - pb[n].matrix.translation
                    yerel = pb[n].matrix.to_3x3().normalized().inverted() @ fark
                    pb[n].location = pb[n].location + yerel
                bpy.context.view_layer.update()
            if f % 60 == 0:
                log('göz hata', f, [round((istenen[n] - pb[n].matrix.translation).length, 3) for n in GOZLER])
        for n in GOZLER:
            rig.keyframe_insert(f'pose.bones["{n}"].location', frame=f)
    # yüz ve eller
    agir = yuz_agirliklari(t)
    for kanal in YUZ_KANAL:
        kemik, ozellik, i = kanal
        taban = dinlenme_degeri(kanal)
        deger = taban
        for ad, wgt in agir.items():
            d = YUZ_EYLEM.get(ad)
            if d and kanal in d and wgt:
                deger += wgt * (d[kanal] - taban)
        try:
            getattr(pb[kemik], ozellik)[i] = deger
            rig.keyframe_insert(f'pose.bones["{kemik}"].{ozellik}', index=i, frame=f)
        except Exception:
            pass
    if f % 40 == 0:
        log('kare', f)
log('pişirme bitti')

# ---------------------------------------------------------------- 4. oda
EN, DER, YUK = 6.0, 5.0, 2.8
PX, PG, PY, PA = 0.4, 2.8, 1.7, 0.7     # pencere merkez x, genişlik, yükseklik, alt
duvar_m = dokulu_malzeme('duvar', 'painted_plaster_wall', (1, 1), renk_carp=(0.97, 0.95, 0.92))
zemin_m = dokulu_malzeme('zemin', 'laminate_floor_02', (1, 1))
tavan_m = malzeme('tavan', (0.85, 0.82, 0.78), 0.8)
ahsap_m = malzeme('cerceve', (0.42, 0.27, 0.16), 0.45)
cam_m = bpy.data.materials.new('cam')
try:
    cam_m.use_nodes = True
except Exception:
    pass
cp = cam_m.node_tree.nodes['Principled BSDF']
cp.inputs['Roughness'].default_value = 0.0
cp.inputs['IOR'].default_value = 1.05
for ad in ('Transmission Weight', 'Transmission'):
    if ad in cp.inputs:
        cp.inputs[ad].default_value = 1.0
cp.inputs['Base Color'].default_value = (1, 1, 1, 1)

bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
zemin = bpy.context.active_object; zemin.name = 'zemin'; zemin.scale = (EN, DER, 1)
bpy.ops.object.transform_apply(scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.cube_project(cube_size=2.0); bpy.ops.object.mode_set(mode='OBJECT')
zemin.data.materials.append(zemin_m)
tavan = kutu('tavan', (0, 0, YUK + 0.05), (EN, DER, 0.1), tavan_m)
KAL = 0.15
kutu('duvar_sol', (-EN / 2 - KAL / 2, 0, YUK / 2), (KAL, DER, YUK), duvar_m, 2.5)
kutu('duvar_sag', (EN / 2 + KAL / 2, 0, YUK / 2), (KAL, DER, YUK), duvar_m, 2.5)
kutu('duvar_on', (0, -DER / 2 - KAL / 2, YUK / 2), (EN, KAL, YUK), duvar_m, 2.5)
yb = DER / 2 + KAL / 2
sol_k = (PX - PG / 2) - (-EN / 2); sag_k = EN / 2 - (PX + PG / 2)
kutu('duvar_arka_sol', (-EN / 2 + sol_k / 2, yb, YUK / 2), (sol_k, KAL, YUK), duvar_m, 2.5)
kutu('duvar_arka_sag', (EN / 2 - sag_k / 2, yb, YUK / 2), (sag_k, KAL, YUK), duvar_m, 2.5)
kutu('duvar_arka_alt', (PX, yb, PA / 2), (PG, KAL, PA), duvar_m, 2.5)
ust = YUK - PA - PY
kutu('duvar_arka_ust', (PX, yb, YUK - ust / 2), (PG, KAL, ust), duvar_m, 2.5)
# pencere doğraması
c = 0.07
kutu('cerceve_alt', (PX, yb, PA + c / 2), (PG, KAL + 0.04, c), ahsap_m)
kutu('cerceve_ust', (PX, yb, PA + PY - c / 2), (PG, KAL + 0.04, c), ahsap_m)
kutu('cerceve_sol', (PX - PG / 2 + c / 2, yb, PA + PY / 2), (c, KAL + 0.04, PY), ahsap_m)
kutu('cerceve_sag', (PX + PG / 2 - c / 2, yb, PA + PY / 2), (c, KAL + 0.04, PY), ahsap_m)
kutu('cerceve_orta', (PX, yb, PA + PY / 2), (c * 0.8, KAL + 0.02, PY), ahsap_m)
kutu('pervaz', (PX, yb - KAL / 2 - 0.08, PA - 0.02), (PG + 0.2, 0.2, 0.04), ahsap_m)
cam = kutu('cam', (PX, yb, PA + PY / 2), (PG, 0.006, PY), cam_m)
try:
    cam.visible_shadow = False
except Exception:
    pass

# eşyalar (Poly Haven)
for kimlik, yer, donus in (
    ('sofa_02', (-2.35, -0.3), 90),
    ('modern_coffee_table_01', (-1.25, -0.3), 90),
    ('wooden_bookshelf_worn', (2.7, -1.0), -90),
    ('ArmChair_01', (1.9, 0.2), -120),
    ('ceramic_vase_01', (-1.25, -0.3, 0.42), 0),
):
    try:
        model_yukle(kimlik, yer, donus)
    except Exception as e:
        log('model yüklenemedi', kimlik, e)
# halı: düz kumaş görünümlü ince kutu
hali_m = malzeme('hali', (0.55, 0.22, 0.16), 0.9)
kutu('hali', (-0.9, -0.3, 0.006), (2.6, 1.9, 0.012), hali_m)

# ---------------------------------------------------------------- 5. ışık
hdri = ph_hdri('kiara_8_sunset', '4k')
dunya = bpy.data.worlds.new('gunbatimi')
try:
    dunya.use_nodes = True
except Exception:
    pass
n = dunya.node_tree.nodes; l = dunya.node_tree.links
bg = n['Background']
env = n.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(hdri)
tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping')
l.new(tc.outputs['Generated'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], env.inputs['Vector'])
l.new(env.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 1.0
sahne.world = dunya
# HDRI güneşini bul, istenen güneş yönüne döndür
GUNES_YON = Vector((0.28, 0.95, 0.17)).normalized()       # sahneden güneşe
try:
    import numpy as np
    im = env.image
    w_, h_ = im.size
    px = np.empty(w_ * h_ * 4, dtype=np.float32); im.pixels.foreach_get(px)
    px = px.reshape(h_, w_, 4)
    lum = px[..., 0] * 0.2126 + px[..., 1] * 0.7152 + px[..., 2] * 0.0722
    y_, x_ = np.unravel_index(np.argmax(lum), lum.shape)
    u = (x_ + 0.5) / w_; v = (y_ + 0.5) / h_
    # Cycles eşdikdörtgen: u = 0.5 - atan2(d.y, d.x)/(2π)
    gunes_hdri = (0.5 - u) * 2 * math.pi
    istenen = math.atan2(GUNES_YON.y, GUNES_YON.x)
    mp.inputs['Rotation'].default_value = (0, 0, gunes_hdri - istenen)
    LOG['hdri_gunes_uv'] = [u, v]
    log('hdri güneşi', round(u, 3), round(v, 3), 'dönüş', round(math.degrees(gunes_hdri - istenen), 1))
except Exception as e:
    log('hdri döndürülemedi', e)

gl = bpy.data.lights.new('gunes', 'SUN')
gl.energy = 4.0; gl.color = (1.0, 0.62, 0.44); gl.angle = math.radians(1.2)
go = bpy.data.objects.new('gunes', gl); sahne.collection.objects.link(go)
go.rotation_euler = (-GUNES_YON).to_track_quat('-Z', 'Y').to_euler()
# pencere portalı (iç mekân gürültüsünü azaltır)
pl = bpy.data.lights.new('portal', 'AREA')
pl.shape = 'RECTANGLE'; pl.size = PG; pl.size_y = PY
try:
    pl.cycles.is_portal = True
except Exception:
    try:
        pl.is_portal = True
    except Exception:
        pass
po = bpy.data.objects.new('portal', pl); sahne.collection.objects.link(po)
po.location = (PX, DER / 2 + 0.02, PA + PY / 2)
po.rotation_euler = (math.radians(-90), 0, 0)     # -Z ekseni odaya (-Y) baksın
# sıcak lamba (ortam dolgusu) ve tavan sekmesi
ll = bpy.data.lights.new('lamba', 'POINT'); ll.energy = 60; ll.color = (1.0, 0.62, 0.32); ll.shadow_soft_size = 0.15
lo = bpy.data.objects.new('lamba', ll); sahne.collection.objects.link(lo); lo.location = (-2.6, -2.0, 1.55)
dl = bpy.data.lights.new('dolgu', 'AREA'); dl.energy = 260; dl.color = (0.5, 0.66, 1.0); dl.size = 3.0
do = bpy.data.objects.new('dolgu', dl); sahne.collection.objects.link(do)
do.location = (0.0, -2.2, 2.6); do.rotation_euler = (math.radians(35), 0, 0)

# ---------------------------------------------------------------- 6. kameralar
def bos(ad, kemik, kuyruk=0.5, ofs=(0, 0, 0)):
    e = bpy.data.objects.new(ad, None); sahne.collection.objects.link(e)
    k = e.constraints.new('COPY_LOCATION'); k.target = rig
    if kemik in kemikler:
        k.subtarget = kemik; k.head_tail = kuyruk
    e.location = ofs
    k.use_offset = True
    return e


bas_bone = next((b for b in ('DEF-Head', 'Head') if b in kemikler), None)
bas_hedef = bos('bas_hedef', bas_bone, 0.25)
gogus_hedef = bos('gogus_hedef', ESLE.get('spine_03', bas_bone), 0.5)
sabit = bpy.data.objects.new('pencere_hedef', None); sahne.collection.objects.link(sabit)
sabit.location = (PX - 0.15, DER / 2, PA + PY * 0.55)


def kamera(ad, bas, son, f0, f1, hedef, lens, fstop, odak=None):
    c = bpy.data.cameras.new(ad); c.lens = lens
    c.sensor_width = 36
    o = bpy.data.objects.new(ad, c); sahne.collection.objects.link(o)
    for f, yer in ((f0, bas), (f1, son)):
        o.location = yer; o.keyframe_insert('location', frame=f)
    k = o.constraints.new('TRACK_TO'); k.target = hedef; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'
    c.dof.use_dof = True; c.dof.aperture_fstop = fstop
    c.dof.focus_object = odak or hedef
    m = sahne.timeline_markers.new(ad, frame=f0); m.camera = o
    return o


def fr(t):
    return int(round(t * FPS)) + 1


kamera('C01', (-2.65, -2.25, 1.45), (-2.35, -1.95, 1.38), fr(0), fr(4.2), gogus_hedef, 22, 5.6)
kamera('C02', (2.1, 0.85, 1.5), (1.75, 1.25, 1.48), fr(4.2), fr(6.9), bas_hedef, 42, 2.8)
kamera('C03', (-0.25, 0.45, 1.78), (-0.12, 0.7, 1.74), fr(6.9), fr(9.6), sabit, 30, 4.0, odak=gogus_hedef)
kamera('C04', (K04.x + 0.15, K04.y + 0.02, K04.z + 0.02), K04, fr(9.6), KARE, bas_hedef, 50, 2.4)
sahne.camera = bpy.data.objects['C01']

# ---------------------------------------------------------------- 7. çizim ayarları
r = sahne.render
r.engine = 'CYCLES'
cy = sahne.cycles
cy.device = 'CPU'
cy.samples = 32
cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02
cy.use_denoising = True
try:
    cy.denoiser = 'OPENIMAGEDENOISE'
except Exception:
    pass
cy.max_bounces = 8; cy.diffuse_bounces = 4; cy.glossy_bounces = 3; cy.transmission_bounces = 6
cy.caustics_reflective = False; cy.caustics_refractive = False
cy.sample_clamp_indirect = 8.0
r.use_motion_blur = True; r.motion_blur_shutter = 0.45
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, 100
r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 94
sahne.view_settings.view_transform = 'AgX'
for bak in ('AgX - Punchy', 'Punchy'):
    try:
        sahne.view_settings.look = bak; break
    except Exception:
        pass
sahne.view_settings.exposure = 0.3


def renk_ayari(doygunluk=1.06):
    try:
        try:
            sahne.use_nodes = True
            nt = sahne.node_tree
        except Exception:
            nt = None
        if nt is None:
            nt = bpy.data.node_groups.new('renk', 'CompositorNodeTree')
            nt.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
            cikis = nt.nodes.new('NodeGroupOutput')
            sahne.compositing_node_group = nt
        else:
            cikis = next((x for x in nt.nodes if x.bl_idname == 'CompositorNodeComposite'), None) or nt.nodes.new('CompositorNodeComposite')
        rl = next((x for x in nt.nodes if x.bl_idname == 'CompositorNodeRLayers'), None) or nt.nodes.new('CompositorNodeRLayers')
        hs = nt.nodes.new('CompositorNodeHueSat')
        if 'Saturation' in hs.inputs:
            hs.inputs['Saturation'].default_value = doygunluk
        else:
            hs.color_saturation = doygunluk
        nt.links.new(rl.outputs['Image'], hs.inputs['Image'])
        nt.links.new(hs.outputs['Image'], cikis.inputs[0])
        log('renk ayarı tamam', nt.bl_idname)
    except Exception as e:
        log('renk ayarı kurulamadı', e)
        try:
            sahne.compositing_node_group = None
        except Exception:
            pass


renk_ayari()

# hata ayıklama: 140. karede karakterin 1.5 m yakınındaki görünür nesneler
sahne.frame_set(140)
dg = bpy.context.evaluated_depsgraph_get()
merkez = rig.matrix_world.translation
for o in sahne.objects:
    if o.type in ('ARMATURE', 'LIGHT', 'CAMERA') or o.hide_render:
        continue
    oe = o.evaluated_get(dg)
    try:
        pts = [oe.matrix_world @ Vector(c) for c in oe.bound_box]
    except Exception:
        continue
    mn = Vector(map(min, *pts)); mx = Vector(map(max, *pts))
    orta = (mn + mx) / 2
    if o.type in ('CURVES', 'CURVE', 'POINTCLOUD', 'GREASEPENCIL', 'GPENCIL') and (mx - mn).length > 0.5:
        o.hide_render = True
        log('büyük eğri gizlendi', o.name, o.type, [round(v, 2) for v in (mx - mn)])
    if (orta.xy - merkez.xy).length < 1.5 and o.type != 'MESH':
        kols = [c.name for c in o.users_collection]
        log('yakın nesne', o.name, 'boyut', [round(v, 2) for v in (mx - mn)], 'orta', [round(v, 2) for v in orta], kols, 'ebeveyn', o.parent and o.parent.name)
# tanı: karakterden uzağa düşen köşeler hangi kemik gruplarına bağlı?
sahne.frame_set(50)
dg = bpy.context.evaluated_depsgraph_get()
kalca = rig.matrix_world @ pb[ESLE['pelvis']].matrix.translation
from collections import Counter
for o in sahne.objects:
    if o.type != 'MESH' or o.hide_render or not any(m.type == 'ARMATURE' and m.object == rig for m in o.modifiers):
        continue
    oe = o.evaluated_get(dg)
    me = oe.to_mesh()
    uzak = [v.index for v in me.vertices if ((oe.matrix_world @ v.co) - kalca).length > 1.3]
    if uzak and len(me.vertices) == len(o.data.vertices):
        sayac = Counter()
        for i in uzak[:4000]:
            for g in o.data.vertices[i].groups:
                if g.weight > 0.05:
                    sayac[o.vertex_groups[g.group].name] += 1
        ust = sayac.most_common(12)
        mods = [(m.type, m.name) for m in o.modifiers]
        log('UZAK', o.name, len(uzak), '/', len(me.vertices), ust, mods[:8])
    elif uzak:
        log('UZAK (topoloji farklı)', o.name, len(uzak), [(m.type, m.name) for m in o.modifiers][:8])
    oe.to_mesh_clear()
for kb in rig.pose.bones:
    if kb.name.startswith('DEF-'):
        h = rig.matrix_world @ kb.head
        if (h - kalca).length > 1.3:
            log('UZAK KEMİK', kb.name, [round(x, 2) for x in h], 'ebeveyn', kb.parent and kb.parent.name,
                [c.type + ':' + getattr(c, 'subtarget', '') for c in kb.constraints][:6])
log('PROPS', LOG.get('properties'))
for n in ('FK-Foot.L', 'FK-Toes.L', 'STR-Toes1.L', 'DEF-Foot.L', 'DEF-Toes.L', 'IK-Foot.L', 'ROLL-Foot.L', 'FK-Knee.L'):
    kb = pb.get(n)
    if kb:
        log('ZINCIR', n, 'baş', [round(x, 2) for x in (rig.matrix_world @ kb.head)], 'ebeveyn', kb.parent and kb.parent.name,
            'ölçek', [round(x, 2) for x in kb.matrix.to_scale()],
            [(c.type, getattr(c, 'subtarget', ''), round(c.influence, 2), c.mute) for c in kb.constraints][:8])
sahne.frame_set(1)

bpy.ops.file.pack_all()
yol = os.path.join(CIKTI, 'sahne.blend')
bpy.ops.wm.save_as_mainfile(filepath=yol, compress=True)
LOG['kare'] = KARE; LOG['fps'] = FPS
json.dump(LOG, open(os.path.join(CIKTI, 'kurulum.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1, default=str)
log('kaydedildi', yol, round(os.path.getsize(yol) / 1e6, 1), 'MB')
