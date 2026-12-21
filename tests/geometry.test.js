// Run: node tests/geometry.test.js
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('../js/geometry.js');
const G=globalThis.StudioGeometry;
function checkGLB(bytes,expectedTriangles){
 const b=Buffer.from(bytes),u=o=>b.readUInt32LE(o);
 assert.equal(u(0),0x46546c67);assert.equal(u(4),2);assert.equal(u(8),b.length);
 const jl=u(12);assert.equal(u(16),0x4e4f534a);
 const j=JSON.parse(b.toString('utf8',20,20+jl));assert.equal(u(24+jl),0x004e4942);
 const bin=28+jl;assert.equal(u(20+jl),b.length-bin);assert.equal(j.buffers[0].byteLength,b.length-bin);
 let total=0;
 for(const p of j.meshes[0].primitives){const a=j.accessors[p.attributes.POSITION],n=j.accessors[p.attributes.NORMAL],i=j.accessors[p.indices];
 assert.equal(a.count,n.count);assert.equal(i.count%3,0);total+=i.count/3;
 let get=(a,k)=>{let off=bin+(j.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0)+k*4;return a.componentType===5126?b.readFloatLE(off):b.readUInt32LE(off)};
 for(let k=0;k<i.count;k++)assert(get(i,k)<a.count);
 for(let k=0;k<a.count*3;k++)assert(Number.isFinite(get(a,k)));
 for(let k=0;k<n.count;k++){let l=Math.hypot(get(n,k*3),get(n,k*3+1),get(n,k*3+2));assert(Math.abs(l-1)<1e-5)}
 for(let k=0;k<3;k++){assert(Number.isFinite(a.min[k])&&Number.isFinite(a.max[k]));assert(a.min[k]<=a.max[k]);}
 }
 assert.equal(total,expectedTriangles);
}
for(let type of Object.keys(G.specs)){
 for(let mode of ['default','min','max','mixed']){
  let c={type,palette:'obsidian',seed:412};for(let [id,_,min,max] of G.specs[type].fields)if(mode!=='default')c[id]=mode==='min'?min:mode==='max'?max:(min+max)/2;
  let m=G.generate(c),v=G.glb(m.meshes),p=G.glb(m.proxy);
  assert(m.triangles>0);assert(m.colliders.length>0);
  assert(m.dimensions.every(x=>x>0&&Number.isFinite(x)));assert(m.colliders.every(x=>x.size_gltf_m.every(y=>y>0&&Number.isFinite(y))));
  assert(v.length<3000000,`${type} ${mode} ${v.length}`);
  checkGLB(v,m.triangles);checkGLB(p,m.proxy.reduce((s,x)=>s+x.ind.length/3,0));
  assert.deepEqual(v,G.glb(G.generate(c).meshes));
  // central walk-through: no box occupies the center 1m above floor in front door or gate.
  if(type==='cottage'||type==='gate'){
   let z=type==='gate'?0:m.config.depth/2-.15;
   assert(!m.colliders.some(x=>[0,1,z].every((q,k)=>Math.abs(q-x.center_gltf_m[k])<x.size_gltf_m[k]/2-1e-5)));
  }
  console.log(`${type.padEnd(8)} ${mode.padEnd(7)} ${m.triangles.toString().padStart(6)} tris ${v.length.toString().padStart(8)} bytes ${m.colliders.length} boxes PASS`);
 }
}
assert.equal(G.config({type:'__proto__',seed:Infinity}).type,'cottage');
assert.equal(G.config({type:'cottage',width:999}).width,12);
console.log('All 20 geometry/GLB scenarios passed.');
