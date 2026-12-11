"""Blender deneyi: Poly Haven (CC0) varlıklarıyla pencereli oda + dağ manzarası; Cycles ve EEVEE süre/görüntü ölçümü.

  blender -b -P scripts/blender_deneme.py -- <çıktı klasörü> <motor: cycles|eevee> [örnek sayısı]

Varlıklar api.polyhaven.com'dan indirilir (önbellek ~/.cache/polyhaven). Yalnız deney içindir; motor değildir.
"""
import json
import math
import os
import sys
import time
import urllib.request

import bpy

arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(arg[0] if arg else 'cikti-blender')
MOTOR = (arg[1] if len(arg) > 1 else 'cycles').lower()
ORNEK = int(arg[2]) if len(arg) > 2 else 96
os.makedirs(OUT, exist_ok=True)
CACHE = os.path.expanduser('~/.cache/polyhaven')
UA = {'User-Agent': 'animasyon-fabrikasi-deneme/1.0'}


def al(url, yol):
    if not os.path.isfile(yol):
        os.makedirs(os.path.dirname(yol), exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
            open(yol, 'wb').write(r.read())
    return yol


def dosyalar(kimlik):
    yol = os.path.join(CACHE, kimlik, 'files.json')
    al(f'https://api.polyhaven.com/files/{kimlik}', yol)
    return json.load(open(yol, encoding='utf-8'))


def model(kimlik, konum, donus=0.0, olcek=1.0):
    g = dosyalar(kimlik)['gltf']['1k']['gltf']
    ana = al(g['url'], os.path.join(CACHE, kimlik, f'{kimlik}.gltf'))
    for rel, v in g.get('include', {}).items():
        al(v['url'], os.path.join(CACHE, kimlik, rel))
    once = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=ana)
    yeni = [o for o in bpy.data.objects if o not in once]
    kok = [o for o in yeni if o.parent is None]
    bos = bpy.data.objects.new(kimlik, None)
    bpy.context.collection.objects.link(bos)
    for o in kok:
        o.parent = bos
    bos.location = konum
    bos.rotation_euler = (0, 0, math.radians(donus))
    bos.scale = (olcek, olcek, olcek)
    return bos


def doku(kimlik, olcek=1.0, renk=None):
    f = dosyalar(kimlik)
    m = bpy.data.materials.new(kimlik)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    koor = nt.nodes.new('ShaderNodeTexCoord')
    eslem = nt.nodes.new('ShaderNodeMapping')
    eslem.inputs['Scale'].default_value = (olcek, olcek, olcek)
    nt.links.new(koor.outputs['UV'], eslem.inputs['Vector'])

    def harita(anahtar, renkli):
        if anahtar not in f:
            return None
        u = f[anahtar]['1k']['jpg']['url'] if 'jpg' in f[anahtar]['1k'] else f[anahtar]['1k']['png']['url']
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(al(u, os.path.join(CACHE, kimlik, os.path.basename(u))))
        if not renkli:
            t.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(eslem.outputs['Vector'], t.inputs['Vector'])
        return t

    d = harita('Diffuse', True)
    if d:
        if renk:
            mix = nt.nodes.new('ShaderNodeMixRGB'); mix.blend_type = 'MULTIPLY'
            mix.inputs['Fac'].default_value = 1.0
            mix.inputs['Color2'].default_value = (*renk, 1)
            nt.links.new(d.outputs['Color'], mix.inputs['Color1'])
            nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])
        else:
            nt.links.new(d.outputs['Color'], bsdf.inputs['Base Color'])
    r = harita('Rough', False)
    if r:
        nt.links.new(r.outputs['Color'], bsdf.inputs['Roughness'])
    n = harita('nor_gl', False)
    if n:
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(n.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def kutu(ad, merkez, boyut, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=merkez)
    o = bpy.context.active_object
    o.name = ad
    o.scale = boyut
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.cube_project(cube_size=1.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.data.materials.append(mat)
    return o


t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
sahne = bpy.context.scene

# --- oda: 6 × 5 m, 2,8 m tavan; arka duvarda 3,2 × 1,9 m pencere (y = +2,5 duvarı) ---
zemin = doku('laminate_floor_02', 1.0)
duvar = doku('painted_plaster_wall', 1.0, renk=(0.93, 0.88, 0.80))
tavan = doku('painted_plaster_wall', 1.0, renk=(0.97, 0.95, 0.92))
cerceve = bpy.data.materials.new('cerceve'); cerceve.use_nodes = True
cerceve.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.92, 0.91, 0.88, 1)
cerceve.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.4

W, D, H = 6.0, 5.0, 2.8
pw, ph, palt = 3.2, 1.9, 0.6
kutu('zemin', (0, 0, -0.05), (W, D, 0.1), zemin)
kutu('tavan', (0, 0, H + 0.05), (W, D, 0.1), tavan)
kutu('sol', (-W / 2 - 0.05, 0, H / 2), (0.1, D, H), duvar)
kutu('sag', (W / 2 + 0.05, 0, H / 2), (0.1, D, H), duvar)
kutu('on', (0, -D / 2 - 0.05, H / 2), (W, 0.1, H), duvar)
yd = D / 2 + 0.1
kutu('arka-alt', (0, yd, palt / 2), (W, 0.2, palt), duvar)
kutu('arka-ust', (0, yd, (palt + ph + H) / 2), (W, 0.2, H - palt - ph), duvar)
kutu('arka-sol', (-(W + pw) / 4, yd, palt + ph / 2), ((W - pw) / 2, 0.2, ph), duvar)
kutu('arka-sag', ((W + pw) / 4, yd, palt + ph / 2), ((W - pw) / 2, 0.2, ph), duvar)
# pencere doğraması: çerçeve + orta kayıt + denizlik
for ad, m, b in [('c-alt', (0, yd - 0.08, palt), (pw + 0.1, 0.26, 0.06)), ('c-ust', (0, yd - 0.08, palt + ph), (pw + 0.1, 0.16, 0.06)),
                 ('c-sol', (-pw / 2, yd - 0.08, palt + ph / 2), (0.06, 0.16, ph)), ('c-sag', (pw / 2, yd - 0.08, palt + ph / 2), (0.06, 0.16, ph)),
                 ('c-orta', (0, yd - 0.08, palt + ph / 2), (0.05, 0.12, ph))]:
    kutu(ad, m, b, cerceve)
# cam: ince, neredeyse saydam
cam = bpy.data.materials.new('cam'); cam.use_nodes = True
cb = cam.node_tree.nodes['Principled BSDF']
cb.inputs['Transmission Weight'].default_value = 1.0
cb.inputs['Roughness'].default_value = 0.02
cb.inputs['IOR'].default_value = 1.05
kutu('cam', (0, yd - 0.08, palt + ph / 2), (pw, 0.01, ph), cam)

# --- mobilya (Poly Haven, gerçek ölçekli) ---
model('sofa_02', (-1.6, -0.6, 0), donus=-90)
model('modern_coffee_table_01', (-0.3, -0.5, 0), donus=0)
model('potted_plant_02', (2.2, 2.0, 0))
model('mid_century_lounge_chair', (1.4, 0.6, 0), donus=150)
model('side_table_01', (-1.9, 1.3, 0))
model('book_encyclopedia_set_01', (-1.9, 1.3, 0.55), donus=20)

# --- dış dünya: HDRI (gün batımı dağ manzarası) hem ışık hem pencereden görünen manzara ---
hd = dosyalar('kiara_8_sunset')['hdri']['2k']['hdr']['url']
dunya = bpy.data.worlds.new('dunya'); sahne.world = dunya; dunya.use_nodes = True
env = dunya.node_tree.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(al(hd, os.path.join(CACHE, 'kiara_8_sunset', 'env.hdr')))
esl = dunya.node_tree.nodes.new('ShaderNodeMapping'); kr = dunya.node_tree.nodes.new('ShaderNodeTexCoord')
esl.inputs['Rotation'].default_value = (0, 0, math.radians(200))
dunya.node_tree.links.new(kr.outputs['Generated'], esl.inputs['Vector'])
dunya.node_tree.links.new(esl.outputs['Vector'], env.inputs['Vector'])
bg = dunya.node_tree.nodes['Background']; bg.inputs['Strength'].default_value = 1.2
dunya.node_tree.links.new(env.outputs['Color'], bg.inputs['Color'])
# pencereden giren sıcak güneş (manzaradaki güneş yönüne yakın)
bpy.ops.object.light_add(type='SUN', location=(0, 5, 3))
gunes = bpy.context.active_object; gunes.data.energy = 3.0; gunes.data.angle = math.radians(1.5)
gunes.data.color = (1.0, 0.78, 0.55)
gunes.rotation_euler = (math.radians(75), 0, math.radians(195))
# içeride sıcak dolgu: tavan lambası etkisi
bpy.ops.object.light_add(type='AREA', location=(0, -0.5, H - 0.05))
ic = bpy.context.active_object; ic.data.energy = 120; ic.data.size = 1.2; ic.data.color = (1.0, 0.85, 0.7)

# --- kamera: odanın arka köşesinden pencereye ---
bpy.ops.object.camera_add(location=(1.9, -2.1, 1.45))
kam = bpy.context.active_object; sahne.camera = kam
kam.data.lens = 28
hedef = bpy.data.objects.new('hedef', None); bpy.context.collection.objects.link(hedef); hedef.location = (-0.4, 2.4, 1.3)
iz = kam.constraints.new('TRACK_TO'); iz.target = hedef; iz.track_axis = 'TRACK_NEGATIVE_Z'; iz.up_axis = 'UP_Y'

sahne.render.resolution_x, sahne.render.resolution_y = 1280, 720
sahne.view_settings.view_transform = 'AgX'
sahne.view_settings.look = 'AgX - Medium High Contrast'
hazirlik = time.time() - t0

if MOTOR == 'cycles':
    sahne.render.engine = 'CYCLES'
    sahne.cycles.device = 'CPU'
    sahne.cycles.samples = ORNEK
    sahne.cycles.use_denoising = True
    sahne.cycles.denoiser = 'OPENIMAGEDENOISE'
    sahne.cycles.max_bounces = 6
else:
    sahne.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    try:
        sahne.eevee.use_raytracing = True
        sahne.eevee.use_shadows = True
    except AttributeError:
        pass

sonuc = {'motor': sahne.render.engine, 'ornek': ORNEK, 'hazirlik_sn': round(hazirlik, 1), 'kareler': []}
for i, (kx, ky) in enumerate([(1.9, -2.1), (1.2, -2.2)]):
    kam.location = (kx, ky, 1.45)
    sahne.render.filepath = os.path.join(OUT, f'{MOTOR}_{i}.png')
    t = time.time()
    bpy.ops.render.render(write_still=True)
    sonuc['kareler'].append({'dosya': os.path.basename(sahne.render.filepath), 'sn': round(time.time() - t, 1)})
    print('kare', i, sonuc['kareler'][-1], flush=True)
json.dump(sonuc, open(os.path.join(OUT, f'{MOTOR}.json'), 'w'), indent=1)
print(json.dumps(sonuc))
