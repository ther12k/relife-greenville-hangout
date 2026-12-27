"""Dependency-free QA of the actual uncompressed GLBs produced by generate.py."""
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

ASSETS = ('gate','house','masjid','warung','motorbike','tree')


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def inspect(path):
    raw = path.read_bytes()
    magic,version,length,size,kind = struct.unpack_from('<4sIIII',raw)
    check((magic,version,length,kind) == (b'glTF',2,len(raw),0x4E4F534A),'Invalid GLB header')
    doc = json.loads(raw[20:20+size])
    size_bin,tag = struct.unpack_from('<II',raw,20+size)
    buf = memoryview(raw)[28+size:]
    check(tag == 0x004E4942 and len(buf)==size_bin,'Invalid BIN chunk')
    check(len(doc['buffers']) == 1 and 'uri' not in doc['buffers'][0], 'External GLB buffer')
    check(not doc.get('cameras') and not doc.get('animations'),'Unexpected scene data')
    images = doc.get('images', [])
    signatures = {'image/jpeg': b'\xff\xd8', 'image/png': b'\x89PNG\r\n\x1a\n'}
    image_bytes = 0
    for image in images:
        check('uri' not in image and 'bufferView' in image, 'External GLB image')
        view = doc['bufferViews'][image['bufferView']]
        start, length = view.get('byteOffset', 0), view['byteLength']
        signature = signatures.get(image['mimeType'])
        check(signature and 0 <= start < start+length <= len(buf)
              and length > len(signature) and bytes(buf[start:start+len(signature)]) == signature,
              'Invalid embedded image')
        image_bytes += length

    textured_materials = 0
    for mat in doc['materials']:
        pbr = mat.get('pbrMetallicRoughness', {})
        for texture in (pbr.get('baseColorTexture'), pbr.get('metallicRoughnessTexture'),
                        mat.get('normalTexture')):
            if texture is not None:
                source = doc['textures'][texture['index']]['source']
                check(0 <= source < len(images), 'Invalid texture source')
        if all((pbr.get('baseColorTexture'), pbr.get('metallicRoughnessTexture'),
                mat.get('normalTexture'))):
            textured_materials += 1

    def values(index,kind):
        acc = doc['accessors'][index]
        check(acc['type']==kind,'Accessor type mismatch')
        view = doc['bufferViews'][acc['bufferView']]
        start = view.get('byteOffset',0)+acc.get('byteOffset',0)
        n = {'SCALAR':1,'VEC3':3,'VEC2':2}[kind]
        code = {5121:'B',5123:'H',5125:'I',5126:'f'}[acc['componentType']]
        reader = struct.Struct('<'+code*n)
        step = view.get('byteStride',reader.size)
        return [reader.unpack_from(buf,start+i*step) for i in range(acc['count'])]

    vertices = triangles = 0
    lo,hi = [math.inf]*3,[-math.inf]*3
    counts = {}
    tree_source = None
    for node in doc['nodes']:
        name = node['name']
        if name == 'tree':
            tree_source = node.get('extras', {}).get('source_glb_sha256')
        check(name not in counts and 'mesh' in node and 'children' not in node,'Unexpected node hierarchy')
        check(not any(k in node for k in ('matrix','scale','rotation')), 'Expected only translations')
        shift = node.get('translation',[0,0,0])
        check(abs(shift[1])<1e-5 and (path.stem=='combined' or not any(shift)), 'Wrong pivot')
        before = vertices,triangles
        for prim in doc['meshes'][node['mesh']]['primitives']:
            check(prim.get('mode',4)==4,'Non-triangle primitive')
            mat = doc['materials'][prim['material']]
            check('pbrMetallicRoughness' in mat,'No PBR material')
            attrs = prim['attributes']
            xyz = values(attrs['POSITION'],'VEC3')
            normals = values(attrs['NORMAL'],'VEC3')
            uv = values(attrs['TEXCOORD_0'],'VEC2')
            ids = [v[0] for v in values(prim['indices'],'SCALAR')]
            check(len(xyz)==len(normals)==len(uv)>0 and len(ids)%3==0 and max(ids)<len(xyz),'Invalid mesh stream')
            for p,n,t in zip(xyz,normals,uv):
                check(all(map(math.isfinite,p+n+t)) and .99<sum(a*a for a in n)<1.01, 'Invalid vertex or normal')
                for j in range(3):
                    lo[j]=min(lo[j],p[j]+shift[j]); hi[j]=max(hi[j],p[j]+shift[j])
            for i in range(0,len(ids),3):
                a,b,c = (uv[idx] for idx in ids[i:i+3])
                area = (b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
                check(abs(area)>1e-12, f'{name} collapsed UV: {mat["name"]} {i//3}')
                a,b,c = (xyz[idx] for idx in ids[i:i+3])
                u,v,w = (b[k]-a[k] for k in range(3))
                x,y,z = (c[k]-a[k] for k in range(3))
                check(max(abs(v*z-w*y),abs(w*x-u*z),abs(u*y-v*x))>1e-12,'Collapsed triangle')
            vertices += len(xyz)
            triangles += len(ids)//3
        counts[name] = (vertices-before[0],triangles-before[1])
    check(abs(lo[1])<.001 and hi[1]>.5,'Expected Y-up and ground at Y=0')
    result = {'vertices':vertices,'triangles':triangles,'materials':len(doc['materials']),
            'images':len(images),'image_bytes':image_bytes,'textured_materials':textured_materials,
            'size_xyz_m':[round(b-a,4) for a,b in zip(lo,hi)],'bytes':len(raw),
            'sha256':hashlib.sha256(raw).hexdigest()}
    if tree_source is not None:
        result['tree_source_sha256'] = tree_source
    return result, counts


def audit(folder):
    results = {}
    reference = {}
    for key in (*ASSETS,'combined'):
        result,counts = inspect(folder/(key+'.glb'))
        if key=='combined':
            if 'tree_source_sha256' in result:
                check(result['tree_source_sha256'] == results['tree']['sha256'],
                      'Combined tree source differs from the standalone tree')
                # Import/export can split vertices at attribute seams.
                check(counts['tree'][1] == reference['tree'][1], 'Combined tree triangle count changed')
                reference['tree'] = counts['tree']
            check(counts==reference,'Combined nodes or mesh counts differ from standalone files')
        else:
            check(list(counts)==[key],f'Expected a single mesh named {key}')
            reference.update(counts)
        results[key]=result
        print(f"{key:12s} {result['vertices']:7d} vertices  {result['triangles']:7d} tris  {result['size_xyz_m']} m")
    (folder/'qa.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf-8')


if __name__=='__main__':
    audit(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent)
