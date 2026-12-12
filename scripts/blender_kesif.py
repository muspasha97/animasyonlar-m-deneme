# Blender Studio karakter keşfi: dosyayı açar, karakterin iskelet / yüz kontrolü / şekil
# anahtarı / eylem bilgisini JSON'a döker, yakın plan ve boy portresi çizer (Cycles).
# Kullanım: blender -b --enable-autoexec <dosya.blend> -P scripts/blender_kesif.py -- <cikti_klasoru> <ad> [ornek]
import bpy, sys, json, math, os, re, time
from mathutils import Vector

arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
CIKTI = os.path.abspath(arg[0] if arg else 'kesif')
AD = arg[1] if len(arg) > 1 else 'karakter'
ORNEK = int(arg[2]) if len(arg) > 2 else 48
os.makedirs(CIKTI, exist_ok=True)
sahne = bpy.context.scene
YUZ = re.compile(r'eye|brow|lid|blink|mouth|lip|jaw|cheek|smile|teeth|tongue|nose|pupil|squint|face', re.I)


def bilgi():
    rigler = sorted([o for o in sahne.objects if o.type == 'ARMATURE'], key=lambda o: -len(o.data.bones))
    d = {
        'dosya': bpy.data.filepath, 'blender': bpy.app.version_string,
        'koleksiyonlar': [c.name for c in bpy.data.collections][:60],
        'nesne_sayisi': len(sahne.objects),
        'eylemler': [a.name for a in bpy.data.actions][:200],
        'eylem_sayisi': len(bpy.data.actions),
        'metinler': [t.name for t in bpy.data.texts],
        'rigler': [],
    }
    for r in rigler[:4]:
        kem = [b.name for b in r.data.bones]
        yuz = [k for k in kem if YUZ.search(k)]
        ozel = {}
        for pb in r.pose.bones:
            for k in pb.keys():
                if k.startswith('_') or k in ('rigify_parameters', 'rigify_type'):
                    continue
                try:
                    v = pb[k]
                    if isinstance(v, (int, float)):
                        ozel[f'{pb.name}["{k}"]'] = v
                except Exception:
                    pass
        d['rigler'].append({
            'ad': r.name, 'kemik': len(kem),
            'yuz_kemik_sayisi': len(yuz), 'yuz_kemikleri': yuz[:150],
            'deform': len([b for b in r.data.bones if b.use_deform]),
            'ozellikler': dict(list(ozel.items())[:120]),
            'ilk_kemikler': kem[:80],
        })
    meshler = []
    for o in sahne.objects:
        if o.type == 'MESH':
            sk = o.data.shape_keys
            meshler.append({
                'ad': o.name, 'gorunur': o.visible_get(), 'render': not o.hide_render,
                'kose': len(o.data.vertices),
                'sekil': [k.name for k in sk.key_blocks][:60] if sk else [],
                'rig': next((m.object.name for m in o.modifiers if m.type == 'ARMATURE' and m.object), None),
                'malzeme': [m.name for m in o.data.materials if m][:8],
            })
    d['meshler'] = sorted(meshler, key=lambda m: -m['kose'])[:80]
    return d, (rigler[0] if rigler else None)


def karakter_kutusu(rig):
    dg = bpy.context.evaluated_depsgraph_get()
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for o in sahne.objects:
        if o.type != 'MESH' or not o.visible_get() or o.hide_render:
            continue
        bagli = rig is None or any(m.type == 'ARMATURE' and m.object == rig for m in o.modifiers)
        p = o.parent
        while p and not bagli:
            bagli = p == rig
            p = p.parent
        if not bagli:
            continue
        oe = o.evaluated_get(dg)
        for c in oe.bound_box:
            w = oe.matrix_world @ Vector(c)
            mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    return mn, mx


def isik_kur(mn, mx):
    for o in list(sahne.objects):
        if o.type in ('LIGHT', 'CAMERA'):
            o.hide_render = True
    H = max(mx.z - mn.z, 0.3)
    mer = (mn + mx) / 2

    def isik(ad, tip, enerji, renk, yer, boyut=1.0):
        l = bpy.data.lights.new(ad, tip)
        l.energy = enerji; l.color = renk
        if tip == 'AREA':
            l.size = boyut
        o = bpy.data.objects.new(ad, l)
        sahne.collection.objects.link(o)
        o.location = yer
        yon = (Vector((mer.x, mer.y, mn.z + H * 0.75)) - o.location).normalized()
        o.rotation_euler = yon.to_track_quat('-Z', 'Y').to_euler()

    s = H / 1.7
    isik('anahtar', 'AREA', 900 * s * s, (1.0, 0.86, 0.72), (mer.x - 2.2 * s, mer.y - 2.6 * s, mn.z + H * 1.25), 1.6 * s)
    isik('kenar', 'AREA', 1100 * s * s, (0.55, 0.75, 1.0), (mer.x + 1.8 * s, mer.y + 2.4 * s, mn.z + H * 1.2), 1.2 * s)
    isik('dolgu', 'AREA', 220 * s * s, (0.75, 0.85, 1.0), (mer.x + 2.6 * s, mer.y - 2.2 * s, mn.z + H * 0.6), 2.5 * s)
    # zemin
    bpy.ops.mesh.primitive_plane_add(size=40 * s, location=(mer.x, mer.y, mn.z))
    z = bpy.context.active_object
    m = bpy.data.materials.new('kesif_zemin'); m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.32, 0.26, 0.22, 1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.7
    z.data.materials.append(m)
    w = bpy.data.worlds.new('kesif_dunya'); w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.09, 0.12, 0.2, 1); bg.inputs['Strength'].default_value = 1.0
    sahne.world = w


def kamera(ad, mn, mx, cerceve, odak_z, yan=0.35):
    c = bpy.data.cameras.new(ad); c.lens = 50
    o = bpy.data.objects.new(ad, c); sahne.collection.objects.link(o)
    mer = (mn + mx) / 2
    vfov = 2 * math.atan(10.125 / 50)
    d = (cerceve / 2) / math.tan(vfov / 2)
    hedef = Vector((mer.x, mer.y, odak_z))
    o.location = hedef + Vector((math.sin(yan) * d, -math.cos(yan) * d, cerceve * 0.06))
    o.rotation_euler = (hedef - o.location).to_track_quat('-Z', 'Y').to_euler()
    c.dof.use_dof = True; c.dof.focus_distance = d; c.dof.aperture_fstop = 2.8
    return o


def ciz(kam, dosya):
    sahne.camera = kam
    sahne.render.filepath = os.path.join(CIKTI, dosya)
    t = time.time()
    bpy.ops.render.render(write_still=True)
    return round(time.time() - t, 1)


d, rig = bilgi()
with open(os.path.join(CIKTI, f'{AD}.json'), 'w', encoding='utf-8') as f:
    json.dump(d, f, ensure_ascii=False, indent=1)
print('BILGI', AD, 'rig', rig and rig.name, 'kemik', rig and len(rig.data.bones), 'eylem', d['eylem_sayisi'])

r = sahne.render
r.engine = 'CYCLES'
sahne.cycles.device = 'CPU'
sahne.cycles.samples = ORNEK
sahne.cycles.use_denoising = True
try:
    sahne.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception:
    pass
r.resolution_x, r.resolution_y, r.resolution_percentage = 1280, 720, 100
r.image_settings.file_format = 'PNG'
r.use_simplify = False
sahne.frame_set(sahne.frame_start)
try:
    sahne.view_settings.view_transform = 'AgX'
    for bak in ('AgX - Punchy', 'Punchy'):
        try:
            sahne.view_settings.look = bak; break
        except Exception:
            pass
except Exception:
    pass

mn, mx = karakter_kutusu(rig)
if mn.x > mx.x:
    print('UYARI karakter kutusu bulunamadi'); mn, mx = Vector((-0.5, -0.5, 0)), Vector((0.5, 0.5, 1.7))
H = mx.z - mn.z
print('KUTU', [round(v, 2) for v in mn], [round(v, 2) for v in mx])
isik_kur(mn, mx)
sure = {
    'boy': ciz(kamera('kam_boy', mn, mx, H * 1.15, mn.z + H * 0.5), f'{AD}_boy.png'),
    'yakin': ciz(kamera('kam_yakin', mn, mx, H * 0.3, mx.z - H * 0.12), f'{AD}_yakin.png'),
}
with open(os.path.join(CIKTI, f'{AD}_sure.json'), 'w') as f:
    json.dump({'sure_sn': sure, 'kutu': [list(mn), list(mx)]}, f)
print('SURE', AD, sure)
