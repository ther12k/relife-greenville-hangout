"""Verify Lane G GLB streams and studio PNGs, and write their delivery manifest."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageStat

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from qa import check, inspect, sha256

ASSETS = ('monument', 'gate_lakesville', 'masjid', 'house_old', 'house_laguna', 'cafe')


def audit(folder):
    results = {}
    for name in ASSETS:
        glb, nodes = inspect(folder/f'{name}.glb')
        check(list(nodes) == [name], f'{name}: expected a single named mesh')
        check(glb['textured_materials'] >= 2, f'{name}: missing embedded PBR sets')
        png = folder/f'{name}.png'
        with Image.open(png) as img:
            check(img.format == 'PNG', f'{name}: incorrect image format')
            img.verify()
        with Image.open(png) as img:
            img.load()
            width, height = img.size
            check(img.mode == 'RGB' and width >= 800 and height == round(width*2/3),
                  f'{name}: incorrect studio image dimensions or channels')
            check(min(ImageStat.Stat(img).stddev) > 10, f'{name}: blank or flat render')
            glb['png'] = {'size_px': [width,height], 'bytes': png.stat().st_size,
                          'sha256': sha256(png)}
        results[name] = glb
        print(f"{name:16} {glb['triangles']:6,} tris  {glb['textured_materials']} PBR sets  {width}×{height} PNG")
    (folder/'qa.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf-8')


if __name__ == '__main__':
    audit(Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE)
