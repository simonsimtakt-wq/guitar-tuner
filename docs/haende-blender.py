# Eigene Hände für Klavier und Cajon (Musikwerkzeug), in Blender gebaut und gerendert.
# Aufruf (pip install bpy): python3 haende-blender.py splay:BBBBB | down:BEUGUNG | fist
#   splay:10100 = Klavier-Hand, Finger 1..5 gedrückt (1) oder oben (0); 32 Bilder ergeben HAND_ATLAS (8 x 4 Kacheln, Bild i = Bits).
#   down:0 / 1.6 / 0.8 / -0.5 / -1 = Cajon-Hand (CJ_IMG_SRC hand, hl2, hl1, hc1, hc2), fist = Faust.
# Ergebnis 512 px, auf 256 px verkleinert als WebP in index.html. Ausgabe TIP = Fingerspitzen in 256 px (HAND_TIP, HAND_TIP_DN).
import bpy, math, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
arg = sys.argv[-1]
pose, _, opt = arg.partition(':')
press = [c == '1' for c in opt] if pose == 'splay' and opt else [False] * 5   # fingers 1..5 pressed
bend = float(opt) if pose == 'down' and opt else 0.0                          # cajon hand: + lifted back, - curled
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
parts = []
def ball(p, r):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=p, segments=20, ring_count=10); parts.append(bpy.context.object)
def sweep(pts, r0, r1, n=14):
    # tapered tube along a polyline, made of overlapping spheres (smooth after remesh)
    pts = [Vector(p) for p in pts]; L = [0]
    for a, b in zip(pts, pts[1:]): L.append(L[-1] + (b - a).length)
    tot = L[-1]; steps = max(n, int(tot / 0.05))
    for i in range(steps + 1):
        t = tot * i / steps
        j = max(k for k in range(len(L)) if L[k] <= t) if t < tot else len(L) - 2
        j = min(j, len(pts) - 2); u = (t - L[j]) / max(1e-6, L[j+1] - L[j])
        ball(pts[j].lerp(pts[j+1], u), r0 + (r1 - r0) * i / steps)
    return pts[-1]
def rbox(loc, sc_, bev):
    bpy.ops.mesh.primitive_cube_add(location=loc); o = bpy.context.object; o.scale = sc_
    m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = 12; m.limit_method = 'NONE'
    bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(scale=True); bpy.ops.object.modifier_apply(modifier='b'); parts.append(o)
def finger(base, ang, lens, r, bends=(4, 6, 4)):
    # bends: flexion per joint in degrees (positive = fingertip goes down, away from the camera)
    a = math.radians(ang); d = Vector((math.sin(a), math.cos(a), 0)); dn = Vector((0, 0, -1))
    p = Vector(base); pts = [p.copy()]; phi = 0
    for l, b in zip(lens, bends):
        phi += math.radians(b); p = p + (d * math.cos(phi) + dn * math.sin(phi)) * l; pts.append(p.copy())
    return sweep(pts, r, r * 0.82)
tips = {}
if pose in ('splay', 'down'):
    rbox((0, -0.12, 0), (0.92, 0.97, 0.30), 0.44)
    pm = parts[-1].data
    for v in pm.vertices:
        if v.co.y < -0.2:
            t = (-0.2 - v.co.y) / 0.9; v.co.x *= 1 - (0.42 if pose == 'down' else 0.22) * t * t
    spread = 1.0 if pose == 'splay' else 0.3
    xs = [-0.66, -0.22, 0.22, 0.64]          # pinky .. index (thumb on +x)
    L = [(0.42, 0.30, 0.25), (0.52, 0.36, 0.28), (0.55, 0.38, 0.29), (0.50, 0.35, 0.27)]
    R = [0.235, 0.26, 0.27, 0.26]
    ang = [-27, -10, 6, 22]
    for i in range(4):
        y0 = 0.72 - (0.12 if i == 0 else 0.03 if i in (1, 3) else 0)
        f = 5 - i
        if pose == 'splay': bd = (22, 48, 26) if press[f - 1] else (4, 6, 4)
        else: bd = tuple(v * bend for v in ((-0.35, -0.25, -0.15) if bend > 0 else (0.45, 0.8, 0.5))) if bend else (4, 6, 4)
        if pose == 'down' and bend > 0: bd = (-28 * bend, -12 * bend, -6 * bend)
        if pose == 'down' and bend < 0: bd = (-70 * bend, -80 * bend, -45 * bend)
        tips[f] = finger((xs[i] * 0.97, y0, 0.02), ang[i] * spread, L[i], R[i], bd)
    ta = 64 if pose == 'splay' else 38
    tb = (0.8, 0.02, -0.02) if pose == 'splay' else (0.78, -0.45, -0.02)
    tbd = ((14, 30, 20) if press[0] else (2, 3, 2)) if pose == 'splay' else ((-10 * bend, -6 * bend, 0) if bend > 0 else (-30 * bend, -40 * bend, -20 * bend))
    tips[1] = finger(tb, ta, (0.40, 0.32, 0.25) if pose == 'splay' else (0.42, 0.34, 0.27), 0.29, tbd)
    rot = 0 if pose == 'splay' else math.pi
else:
    rbox((0, 0.05, -0.35), (1.02, 0.92, 0.48), 0.45)          # back of the fist
    for i, x in enumerate([-0.72, -0.24, 0.24, 0.72]):
        top = 0.78 - (0.12 if i in (0, 3) else 0.0)
        r = 0.28 if i in (1, 2) else 0.265
        sweep([(x, top, 0.05), (x, -0.25, 0.14)], r, r * 0.95)  # curled middle phalanges facing the viewer
        ball((x, -0.38, -0.02), r * 0.9)                         # fingertips tucked under
    sweep([(1.02, -0.05, -0.1), (0.75, -0.55, 0.28), (0.05, -0.62, 0.42), (-0.4, -0.55, 0.40)], 0.31, 0.27)  # thumb across
    rot = 0
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
h = bpy.context.object
r = h.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = 0.03
s = h.modifiers.new('s', 'LAPLACIANSMOOTH'); s.iterations = 5; s.lambda_factor = 0.9; s.use_volume_preserve = True
bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
bpy.ops.object.shade_smooth()
h.rotation_euler = (0, 0, rot)
if pose == 'down': h.scale.x = -1
mat = bpy.data.materials.new('skin'); mat.use_nodes = True
nt = mat.node_tree; b = nt.nodes['Principled BSDF']
b.inputs['Roughness'].default_value = 0.5
b.inputs['Subsurface Weight'].default_value = 0.12; b.inputs['Subsurface Radius'].default_value = (1, 0.35, 0.2); b.inputs['Subsurface Scale'].default_value = 0.15
# soft colour: warmer at the edges (facing ratio), like the emoji look
lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.35
ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (0.97, 0.60, 0.46, 1); ramp.color_ramp.elements[1].color = (0.80, 0.40, 0.42, 1)
nt.links.new(lw.outputs['Facing'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
h.data.materials.append(mat)
bpy.ops.object.camera_add(location=(0, 0, 10)); cam = bpy.context.object; cam.data.type = 'ORTHO'
sc.camera = cam
cfg = {'splay': (4.3, 0.3, 0.12), 'down': (3.65, -0.4, 0.1), 'fist': (2.75, 0.05, 0.12)}[pose]
cam.data.ortho_scale = cfg[0]; cam.location.y = cfg[1]; cam.location.x = cfg[2]
for loc, e in [((3.5, 3, 5), 380), ((-4, -2, 4), 80), ((0, 0, -5), 50)]:
    bpy.ops.object.light_add(type='AREA', location=loc); Lo = bpy.context.object; Lo.data.energy = e; Lo.data.size = 5
    Lo.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (1, 0.93, 0.9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.4
sc.view_settings.view_transform = 'Standard'
sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.device = 'CPU'
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 512
bpy.context.view_layer.update()
for f, p in sorted(tips.items()):
    wp = h.matrix_world @ Vector(p); c = world_to_camera_view(sc, cam, wp)
    print('TIP', f, round(c.x * 256), round((1 - c.y) * 256))
sc.render.filepath = '/tmp/bl/out/' + arg.replace(':', '-') + '.png'; bpy.ops.render.render(write_still=True)
