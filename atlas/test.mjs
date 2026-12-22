import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {check,inspect,clear,step} from './format.mjs'
const read=p=>fs.readFileSync(new URL(p,import.meta.url))
const json=p=>JSON.parse(read(p))
const m=json('maps/kamdet.json')
for(const a of json('maps/index.json')){
 test(a.id+' 地圖合約',()=>{
  const d=check(json('maps/'+a.id+'.json'),a.id+'.glb')
  assert.ok(inspect(new Uint8Array(read('maps/'+d.file)).buffer).meshes.length)
 })
}
test('模型庫 GLB、縮圖、代理',()=>{
 const entries=json('catalog.json')
 assert.equal(new Set(entries.map(a=>a.id)).size,entries.length)
 for(const a of entries){
  assert.ok(read('thumbs/'+a.id+'.png').length)
  for(const p of [a.file,a.proxy].filter(Boolean)){
   if(p.endsWith('.json'))assert.deepEqual(json(p).boxes,a.boxes)
   else inspect(new Uint8Array(read(p)).buffer)
  }
 }
})
test('穿越城門、門柱阻擋、外圍邊界',()=>{
 const p={x:0,z:10};step(m,p,0,-18);assert.ok(p.z< -7)
 p.x=2.65;step(m,p,0,20);assert.ok(p.z<0)
 const b={x:0,z:10};step(m,b,0,14);assert.ok(b.z<16)
})
test('旅舍與客房門可通行，前牆不可穿越',()=>{
 const p={x:6,z:-34};step(m,p,0,-10.5);assert.ok(p.z< -44)
 step(m,p,5,0);assert.ok(p.x>10.8)
 assert.ok(!clear(m,4,-37))
})
test('拒絕不合約資料',()=>{
 for(const bad of [{file:'other.glb'},{bounds:[0,1]},{spawn:[0,-28,0]},{solids:[[0,0,0,1]]},{views:[['X',100,0,0]]}])assert.throws(()=>check({...m,...bad},m.file))
 assert.throws(()=>inspect(new ArrayBuffer(50)))
})
