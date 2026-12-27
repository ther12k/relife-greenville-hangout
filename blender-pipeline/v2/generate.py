"""Build Lane G's six standalone architectural assets with the shared Blender kit."""
import argparse
import sys
from math import cos, pi, radians, sin, tau
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

import generate as kit
import previews

ASSETS = ('monument', 'gate_lakesville', 'masjid', 'house_old', 'house_laguna', 'cafe')
ANGLES = {
    'monument': (-12, 14), 'gate_lakesville': (26, 16), 'masjid': (27, 17),
    'house_old': (-22, 19), 'house_laguna': (-23, 17), 'cafe': (21, 17),
}

PALETTE = {
    'white': ('FFFFFF', .76), 'cream': ('FFF0D2', .8), 'letter_green': ('176340', .53),
    'pier': ('FFD1A4', .77), 'screen': ('B99179', .82), 'screen_depth': ('4D3228', .9),
    'yellow': ('E5C54D', .76), 'neutral': ('A7A8A3', .72), 'roof_edge': ('AD4C31', .72),
    'slate': ('FFFFFF', .77), 'paving': ('FFFFFF', .81), 'road_joint': ('ACAB9D', .82),
    'window_blue': ('708889', .19, .22), 'warm_wall': ('E5C6A0', .81),
    'clear_pane': ('B6CAD0', .17),
    'parasol': ('B13235', .61), 'parasol_edge': ('88282B', .64),
}
SURFACES = {
    'white': ('plaster', 1.0, .22), 'cream': ('plaster', 1.0, .31),
    'yellow': ('plaster', 1.0, .24), 'pier': ('brick', 1.7, .6),
    'screen': ('brick', 1.7, .45),
}


def hedge(m, x, y, count, spacing=.47, height=.29):
    for i in range(count):
        m.oval(('shrub', 'shrub_tip', 'shrub')[i % 3],
               (x+i*spacing, y+.04*sin(i*2.1), .157+.45*height+.026*cos(i*3.9)),
               (.34, .30, .15+.025*sin(i)), faceted=True)


def glazing(m, x, y, bottom, width, height, bays, backing='window_blue'):
    if backing:
        m.box(backing, (x,y+.03,bottom+height/2), (width,.035,height), .006)
    for i in range(bays+1):
        m.box('iron', (x-width/2+i*width/bays,y,bottom+height/2), (.047,.09,height))
    for level in (bottom, bottom+height*.72, bottom+height):
        m.box('iron', (x,y,level), (width+.047,.09,.047))


def monument(m):
    # The approach monument is a verge installation, with the angular pavilion behind it.
    m.box('road_joint', (0,0,.055), (12.1,4.6,.11), .055)
    m.box('grass', (0,.11,.106), (11.98,4.32,.025), .012)
    front = [(-5.65,-1.28,.14), (2.52,-1.28,.14), (2.13,-1.28,1.66), (-5.36,-1.28,1.05)]
    pts = front + [(x,y+.34,z) for x,y,z in front]
    m.add('white', pts, [(0,1,2,3),(7,6,5,4),(1,5,6,2),(0,4,5,1),(3,2,6,7),(0,3,7,4)])
    m.label('letter_green', 'RELIFE GREENVILLE', (-1.03,-1.30,.91), 4.54,.44,.041)
    m.label('letter_green', 'C I L E U N G S I', (-1.03,-1.30,.53), 2.83,.19,.041)

    # Two white raked planes frame the small dark glazing strip.
    m.box('white', (3.77,.68,1.138), (3.09,2.42,2.04), .018)
    glazing(m, 3.96,-.557,.37,2.37,1.49,3)
    m.box('white', (4.24,-.74,1.25), (1.99,.18,2.25), .022, (0,radians(-5),0))
    m.box('white', (3.56,.53,2.38), (3.75,2.73,.22), .017, (0,radians(-7),0))
    m.beam('white', (5.44,-.92,.13), (4.89,-.81,2.48), .19, .24)
    for i in range(3):
        x = 1.17+i*.58
        m.beam('white', (x+.37,.03,.12), (x,.03,2.24), .10, .15)
    hedge(m,-5.33,-1.78,17,.48,.22)
    hedge(m,3.21,-1.46,5,.47,.22)


def gate_lakesville(m):
    # Ground footprint is split into verge islands so the 7 m carriageway stays open.
    for x in (-4.83,5.03):
        m.box('paving', (x,0,.075), (2.59,2.75,.15), .045)
    m.box('pier', (-4.40,-.12,1.99), (1.35,1.12,3.78), .024)
    m.box('white', (.13,.19,4.20), (10.64,1.14,.48), .025)
    for y in (-.44,.81):
        m.beam('white', (-5.81,y,.16), (-4.24,y,4.41), .245,.29,.014)
    for i in range(9):
        x = 3.70+i*.28
        m.box('white', (x,.19,2.12), (.105,.44,3.94), .012)
    m.beam('white', (6.12,-.10,.16), (5.86,-.10,4.30), .19,.27,.012)
    m.box('pine', (4.55,-.23,2.09), (1.93,.135,.59), .025)
    m.label('porcelain', 'Lakesville', (4.55,-.308,2.09), 1.60,.29,.026)
    hedge(m,3.99,-.91,5,.41,.27)


def masjid(m):
    m.box('paving', (0,0,.17), (11.04,9.83,.34), .065)
    m.box('white', (-1.60,.45,2.91), (7.28,7.72,5.14), .04)
    m.box('white', (-1.60,.45,5.405), (7.45,7.86,.17), .03)
    # Inset concrete fins and high openings on the plain white hall.
    for x in (-4.94,-4.27,-3.60,-2.93,1.34,1.94):
        m.box('white', (x,-3.54,2.95), (.245,.57,5.10), .022)
    for x in (-4.62,-3.94,-3.27):
        m.box('neutral', (x,-3.41,3.48), (.18,.037,2.71), .007)
    for y in (-2.75,-1.78,-.81,.16,1.13,2.1,3.07):
        m.box('white', (-5.28,y,2.95), (.36,.23,5.10), .02)

    center = (1.73,.03)
    radius = 3.41
    m.lathe('screen_depth', (*center,.34), [(0,radius-.17),(4.94,radius-.17)], 64)
    # A staggered masonry brise-soleil in front of a recessed dark wall.
    for row in range(29):
        z = .51+row*.163
        for bay in range(54):
            angle = tau*(bay+.5*(row % 2))/54
            x = center[0]+radius*cos(angle)
            y = center[1]+radius*sin(angle)
            if z < 2.85 and y < -2 and abs(x-2.55) < 1.20:
                continue
            if x > -1.15:
                m.box('screen', (x,y,z), (.22,.347,.118), rot=(0,0,angle))
    m.lathe('white', (*center,5.24), [(0,3.55),(.21,3.55),(.33,3.28)], 64)
    m.lathe('white', (1.55,.22,5.54), [(0,2.28),(.22,2.28)], 64)
    dome = [(2.29*sin(pi*i/46), max(.035,2.30*cos(pi*i/46))) for i in range(24)]
    m.lathe('porcelain', (1.55,.22,5.76), dome, 64)
    m.rod('neutral', (1.55,.22,8.035), (1.55,.22,8.43), .066,.017)
    m.box('iron', (2.55,-3.48,1.59), (1.83,.11,2.02), .016)
    for x in (1.53,3.57):
        m.box('white', (x,-3.49,1.61), (.19,.36,2.70), .019)
    m.box('white', (2.55,-3.49,2.88), (2.23,.36,.24), .018)
    m.label('screen_depth', 'MASJID AL-BARAKAH', (2.55,-3.69,2.89), 1.78,.115,.016)
    for i in range(3):
        m.box('road_joint', (2.55,-4.30+i*.24,.105+i*.095), (2.82,1.16,.21+i*.06), .019)


def yard(m, width):
    m.box('road_joint', (0,-.91,.06), (width,9.22,.12), .032)
    m.box('grass', (0,-.92,.119), (width-.12,9.05,.027), .01)
    m.box('paving', (0,1.08,.175), (width-.48,5.26,.12), .022)
    m.box('paving', (2.17,-3.83,.136), (1.14,3.15,.035), .009)


def carport(m, x, y, width, depth, height):
    m.box('neutral', (x,y,height), (width+.15,depth+.16,.11), .019, (.042,0,0))
    for u in (x-width/2+.1,x+width/2-.1):
        for v in (y-depth/2+.13,y+depth/2-.13):
            m.box('white', (u,v,(height+.12)/2), (.105,.105,height-.12), .008)
        m.box('white', (u,y,height-.093), (.10,depth+.14,.091), .008, (.042,0,0))
    for i in range(5):
        v = y-depth/2+i*depth/4
        m.box('white', (x,v,height-.088+.042*(v-y)), (width,.08,.099), .007)


def house_old(m):
    yard(m, 7.22)
    for x in (-2.65,-1.08):
        m.box('paving', (x,-3.48,.138), (.54,3.91,.039), .01)
    m.box('cream', (0,1.07,1.61), (6.60,4.89,2.75), .037)
    m.box('pier', (1.59,-1.419,1.64), (2.78,.125,1.18), .013)
    for x in (-2.44,1.60):
        glazing(m,x,-1.51,1.04,1.49,1.11,2)
        m.box('white', (x,-1.537,1.02), (1.65,.23,.075), .009)
    m.box('teak', (-.57,-1.426,1.35), (.88,.12,2.16), .014)
    m.box('iron', (-.26,-1.502,1.18), (.05,.046,.13), .008)
    kit.hip(m,0,1.02,3.13,7.14,5.73,1.24,2.38)
    # Projecting lower tiled eave above the brick accent bay.
    kit.hip(m,1.62,-1.31,2.72,3.21,1.38,.42,2.59)
    carport(m,-1.86,-2.89,3.00,3.13,2.60)
    hedge(m,.03,-4.53,3,.37,.22)


def house_laguna(m):
    yard(m, 7.02)
    m.box('paving', (-1.66,-3.48,.136), (3.12,3.92,.041), .012)
    m.box('white', (0,1.07,1.57), (6.49,4.89,2.67), .037)
    m.box('white', (0,1.20,4.12), (6.47,4.66,2.44), .035)
    m.box('neutral', (0,1.20,5.43), (6.82,4.99,.23), .025, (.066,0,0))
    m.box('white', (0,-1.37,5.25), (6.81,.28,.21), .024)
    m.box('yellow', (1.08,-1.35,4.19), (3.36,.46,2.03), .027)
    glazing(m,1.95,-1.609,3.44,.75,1.51,1)
    m.box('white', (1.95,-1.64,3.405), (.88,.19,.074), .009)
    m.box('neutral', (-1.82,-1.16,4.07), (1.93,.16,1.80), .016)
    glazing(m,-1.82,-1.27,3.34,1.44,1.47,2)
    m.box('teak', (.74,-1.40,1.32), (.90,.13,2.18), .010)
    m.box('pier', (2.10,-1.44,1.54), (1.16,.16,2.55), .012)
    glazing(m,2.15,-1.55,.96,.67,1.38,1)
    m.box('white', (2.15,-1.57,.924), (.80,.24,.074), .009)
    m.box('neutral', (.74,-1.77,.22), (1.24,.72,.185), .023)
    carport(m,-1.66,-2.93,3.07,3.60,2.76)
    hedge(m,.06,-4.79,3,.33,.22)


def parasol(m, x, y):
    m.lathe('road_joint', (x,y,.17), [(0,.25),(.075,.25),(.13,.13)], 12)
    m.rod('iron', (x,y,.30), (x,y,2.82), .034)
    n = 8
    pts = [(0,0,2.95)]
    pts.extend((1.32*cos(tau*i/n),1.32*sin(tau*i/n),2.40) for i in range(n))
    pts.extend((1.32*cos(tau*i/n),1.32*sin(tau*i/n),2.28) for i in range(n))
    m.add('parasol', pts, [(0,i+1,(i+1)%n+1) for i in range(n)], (x,y,0))
    m.add('parasol_edge', pts,
          [(1+i,n+1+i,n+1+(i+1)%n,1+(i+1)%n) for i in range(n)], (x,y,0))
    for i in range(n):
        a = tau*i/n
        m.rod('parasol_edge',(x,y,2.915),(x+1.31*cos(a),y+1.31*sin(a),2.39),.012,n=6)


def cafe(m):
    m.box('paving', (0,-1.44,.085), (10.05,9.43,.17), .038)
    m.box('teak', (0,1.04,.211), (8.94,4.52,.085), .023)
    m.box('warm_wall', (0,3.25,1.91), (8.85,.23,3.33), .024)
    m.box('warm_wall', (-4.35,1.04,1.91), (.23,4.50,3.33), .023)
    for y in (-1.14,3.20):
        m.box('warm_wall', (4.35,y,1.91), (.23,.29,3.33), .022)
    m.box('warm_wall', (-1.98,-1.22,.48), (4.76,.18,.47), .017)
    m.box('warm_wall', (2.90,-1.22,.48), (2.89,.18,.47), .017)
    m.box('white', (0,-1.22,3.16), (8.90,.19,.51), .024)
    glazing(m, -1.98,-1.33,.715,4.76,2.19,4,'clear_pane')
    glazing(m, 2.90,-1.33,.715,2.89,2.19,3,'clear_pane')
    glazing(m, .925,-1.33,.255,1.05,2.65,1,'clear_pane')
    m.box('iron', (1.34,-1.393,1.30), (.045,.05,.24), .011)
    m.box('clear_pane', (4.38,1.05,1.815), (.033,4.15,2.19))
    for i in range(5):
        m.box('iron', (4.38,-1.03+i*1.04,1.80), (.085,.055,2.16))
    for z in (.72,2.30,2.91):
        m.box('iron', (4.38,1.05,z), (.085,4.26,.047))
    m.box('warm_wall', (4.35,1.05,.485), (.22,4.3,.47), .017)
    m.box('seam', (0,1.04,3.56), (9.25,4.94,.19), .026)
    m.box('honey', (0,1.04,3.40), (8.84,4.55,.15), .023)
    m.label('screen_depth', 'CAFÉ KOPI ALAM AL-BARAKAH', (0,-1.329,3.19), 5.41,.21,.035)

    m.box('teak', (-1.0,2.39,.67), (5.17,.86,.89), .025)
    m.box('cocoa', (-1.0,2.39,1.14), (5.28,.94,.10), .022)
    for z in (1.70,2.03,2.36):
        m.box('honey', (-1.06,3.03,z), (4.26,.37,.083), .021)
        for i in range(8):
            x = -2.94+i*.52
            m.lathe(('sand','porcelain','cocoa')[i%3], (x,2.96,z+.0415),
                    [(0,.042),(.14+.028*(i%2),.055)], 9)
    for x,y in [(-3.1,.02),(-1.18,.29),(.75,.02),(2.72,.34),(2.8,2.18)]:
        m.rod('iron', (x,y,2.20), (x,y,3.40), .012,n=8)
        m.lathe('cocoa', (x,y,2.12), [(0,.20),(.044,.197),(.14,.061)], 20)
        m.oval('light', (x,y,2.09), (.076,.076,.088))
    for x,y in [(-3.16,-3.88),(0,-4.46),(3.15,-3.80)]:
        parasol(m,x,y)
        m.lathe('teak', (x,y,.92), [(0,.48),(.09,.48)], 24)
        for dx in (-.57,.57):
            m.box('teak', (x+dx,y,.63), (.23,.77,.075), .019)
            for dy in (-.31,.31):
                m.box('iron', (x+dx,y+dy,.388), (.043,.042,.445), .006)


def graded_maps(folder):
    """Keep texture detail and existing PBR normal/MR maps, regrade two albedos."""
    original = kit.surface_image
    grades = {'paving': ((.64,.63,.605),.55), 'roof': ((.64,.29,.173),.78)}
    images = {}
    for stem, (target, contrast) in grades.items():
        source = original(stem, 'base', 'sRGB')
        pixels = np.empty(len(source.pixels), dtype=np.float32)
        source.pixels.foreach_get(pixels)
        rgba = pixels.reshape(-1,4)
        luma = rgba[:,:3] @ np.array([.2126,.7152,.0722], dtype=np.float32)
        rgba[:,:3] = np.clip(np.array(target)+(luma-luma.mean())[:,None]*contrast, 0, 1)
        path = folder/f'{stem}-v2-base.png'
        dest = bpy.data.images.new(path.stem, *source.size, alpha=False)
        dest.pixels.foreach_set(pixels)
        dest.filepath_raw = str(path)
        dest.file_format = 'PNG'
        dest.save()
        bpy.data.images.remove(dest)
        images[stem] = bpy.data.images.load(str(path))

    def surface_image(stem, channel, space):
        if stem in images and channel == 'base':
            return images[stem]
        return original(stem, channel, space)
    kit.surface_image = surface_image


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--out', type=Path, default=HERE)
    p.add_argument('--width', type=int, default=1020)
    p.add_argument('--samples', type=int, default=16)
    p.add_argument('--asset', choices=ASSETS, action='append')
    args = p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    kit.PALETTE.update(PALETTE)
    kit.SURFACES.update(SURFACES)
    with TemporaryDirectory(prefix='relife-v2-maps-') as temporary:
        graded_maps(Path(temporary))
        mats = {key:kit.material(key) for key in kit.PALETTE}
        pane = mats['clear_pane']
        pane.surface_render_method = 'BLENDED'
        pane.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .055
        mats['light'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 4.5
        wall = mats['warm_wall'].node_tree.nodes['Principled BSDF'].inputs
        wall['Emission Color'].default_value = (.82,.45,.23,1)
        wall['Emission Strength'].default_value = .20
        objects = []
        assets = args.asset or ASSETS
        for name in assets:
            model = kit.Model(name)
            globals()[name](model)
            obj = model.finish(mats)
            kit.export(out/f'{name}.glb', [obj])
            objects.append(obj)
        previews.ANGLES = {name:ANGLES[name] for name in assets}
        previews.render(scene, objects, 'all', out, args.width, args.samples)


if __name__ == '__main__':
    main()
