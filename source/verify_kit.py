"""Static GLB validation plus generation of a viewer for the actual model binaries."""
from pathlib import Path
import struct,json,sys,base64,hashlib,math
import numpy as np
out=Path(sys.argv[1] if len(sys.argv)>1 else 'final')
manifest=json.loads((out/'manifest.json').read_text())
def read_glb(p):
    b=p.read_bytes();assert len(b)<3_000_000,(p,len(b))
    magic,v,n=struct.unpack_from('<4sII',b);assert magic==b'glTF' and v==2 and n==len(b)
    js_len,js_type=struct.unpack_from('<II',b,12);assert js_type==0x4E4F534A
    j=json.loads(b[20:20+js_len]);bin_len,bin_type=struct.unpack_from('<II',b,20+js_len);assert bin_type==0x004E4942
    chunk=b[28+js_len:];assert len(chunk)==bin_len
    def acc(i):
        a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']];assert 'byteStride' not in bv
        typ={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];n=a['count']*(3 if a['type']=='VEC3' else 1)
        off=bv.get('byteOffset',0)+a.get('byteOffset',0)
        assert off+n*np.dtype(typ).itemsize<=len(chunk)
        return np.frombuffer(chunk, dtype=typ,offset=off,count=n).reshape(-1,3) if a['type']=='VEC3' else np.frombuffer(chunk,dtype=typ,offset=off,count=n)
    ps=[];tris=0
    for node in j['nodes']:
        if 'mesh' not in node:continue
        assert not any(k in node for k in ('matrix','translation','rotation','scale')),node
        for pr in j['meshes'][node['mesh']]['primitives']:
            assert pr.get('mode',4)==4
            pos=acc(pr['attributes']['POSITION']);normals=acc(pr['attributes']['NORMAL']);ids=acc(pr['indices'])
            assert len(pos)==len(normals)>0 and np.isfinite(pos).all() and np.isfinite(normals).all()
            assert len(ids)%3==0 and max(ids)<len(pos) and len(ids)>0
            assert 'baseColorFactor' in j['materials'][pr['material']]['pbrMetallicRoughness']
            ps.append(pos);tris+=len(ids)//3
    pts=np.concatenate(ps);lo=pts.min(axis=0);hi=pts.max(axis=0)
    return b,tris,lo,hi
viewer=[]
for item in manifest['models']:
    b,tri,lo,hi=read_glb(out/item['file'])
    assert np.allclose(hi-lo,item['dimensions_gltf_xyz_m'],atol=.003),(item['id'],hi-lo)
    item['triangles']=tri
    item['sha256']=hashlib.sha256(b).hexdigest()
    item['bounds_gltf_m']={'min':lo.tolist(),'max':hi.tolist()}
    proxy=None
    if item.get('collision_file'):
        pb,ptri,plo,phi=read_glb(out/item['collision_file'])
        c=np.array([x['center_gltf_m'] for x in item['colliders']]);s=np.array([x['size_gltf_m'] for x in item['colliders']])
        assert np.allclose(plo,(c-s/2).min(axis=0),atol=.003) and np.allclose(phi,(c+s/2).max(axis=0),atol=.003)
        assert ptri==12*item['collider_count']
        proxy=base64.b64encode(pb).decode()
    elif item['collider_count']!=0: raise AssertionError(item['id'])
    viewer.append({**{k:item[k] for k in ('id','title_zh','bytes','triangles','dimensions_gltf_xyz_m','collider_count','note')},'center':((lo+hi)/2).tolist(),'glb':base64.b64encode(b).decode(),'proxy':proxy})
    print(f"PASS {item['id']:<23} {tri:>6,d} tris {len(b):>9,d} bytes | {item['collider_count']:>2} box proxies")
assert len(viewer)==10
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
template=Path(__file__).with_name('viewer-template.html').read_text()
(out/'viewer.html').write_text(template.replace('__BUNDLE__',json.dumps(viewer,ensure_ascii=False,separators=(',',':'))),encoding='utf8')
print('PASS all 10 GLB geometry files and 9 proxy GLBs: headers, buffers, mesh indices, material, dimensions, collision extents and size budget.')
print('Viewer includes exact original GLB bytes; no network loading.')
