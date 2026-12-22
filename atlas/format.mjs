const tuple=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=100000)
export function clear(m,x,z){
 const [l,t,r,b]=m.bounds,d=.32
 return x>=l+d&&x<=r-d&&z>=t+d&&z<=b-d&&!m.solids.some(([u,v,w,h])=>
 Math.max(0,Math.abs(x-u)-w/2)**2+Math.max(0,Math.abs(z-v)-h/2)**2<d*d)
}
export function check(m,file){
 if(m?.format!=='studio-flat-1'||!m.title||typeof m.title!=='string'||m.file!==file||!/^[-a-zA-Z0-9_]+\.glb$/.test(file))throw Error('格式、標題或 GLB 檔名不符')
 if(!tuple(m.bounds,4)||!tuple(m.spawn,3))throw Error('請檢查 bounds 與 spawn')
 if(!Array.isArray(m.solids)||m.solids.length>2000||!m.solids.every(a=>tuple(a,4)&&a[2]>0&&a[3]>0))throw Error('碰撞資料錯誤')
 if(!clear(m,...m.spawn))throw Error('出生點被擋住或超出邊界')
 if(!Array.isArray(m.views)||m.views.length>32||!m.views.every(a=>Array.isArray(a)&&typeof a[0]==='string'&&tuple(a.slice(1),3)&&clear(m,...a.slice(1))))throw Error('地標被擋住或格式錯誤')
 return m
}
export function step(m,p,x,z){
 const n=Math.ceil(Math.hypot(x,z)/.06)
 for(let i=0;i<n;i++){
  if(clear(m,p.x+x/n,p.z))p.x+=x/n
  if(clear(m,p.x,p.z+z/n))p.z+=z/n
 }
}
export function inspect(buffer){
 const d=new DataView(buffer)
 if(d.byteLength<28||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==buffer.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw Error('需要 GLB 2.0')
 const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,d.getUint32(12,true))))
 if(g.asset?.version!=='2.0'||g.buffers?.length!==1||g.buffers[0].uri!=null||g.images?.some(i=>i.uri!=null||!['image/jpeg','image/png'].includes(i.mimeType)))throw Error('只接受內嵌 buffer 與 PNG / JPEG')
 if(g.extensionsUsed?.some(e=>/draco|meshopt|basisu/i.test(e)))throw Error('請先解除幾何或貼圖壓縮')
 if(!g.meshes?.length||g.meshes.some(m=>m.primitives.some(p=>p.mode!=null&&p.mode!==4)))throw Error('需要三角網格')
 return g
}
