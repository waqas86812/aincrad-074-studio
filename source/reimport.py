import bpy,sys,pathlib,json
out=pathlib.Path(sys.argv[sys.argv.index('--')+1]).resolve()
manifest=json.loads((out/'manifest.json').read_text())
def load_file(p,expected):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(p))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    assert meshes,'No geometry imported'
    # triangles from imported polygons, verify material surfaces imported too
    tri=sum(len(f.vertices)-2 for o in meshes for f in o.data.polygons)
    assert tri==expected,(p.name,tri,expected)
    assert all(o.data.materials for o in meshes)
    print(f'REIMPORT PASS {p.name} | {tri} triangles',flush=True)
for m in manifest['models']:
    load_file(out/m['file'],m['triangles'])
    if m.get('collision_file'):load_file(out/m['collision_file'],m['collider_count']*12)
print('REIMPORT ALL PASS')
