import * as T from './vendor/three.js'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {check,inspect,step} from './format.mjs'
const $=id=>document.getElementById(id),canvas=$('view'),params=new URLSearchParams(location.search)
const show=s=>{$('message').textContent=s;$('message').hidden=!s}
const on=(id,b)=>$(id).classList.toggle('on',!!b)
const fail=e=>show('無法開啟 · '+e.message)
const read=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);return r}
const json=async url=>(await read(url)).json()
let scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.04,2000),render
let item,info,model,bounds,overlay,sun,span,serial=0,dirty=true,walking=false
let target=new T.Vector3(),yaw,pitch,distance,keys=new Set(),touches=new Map()
function init(){
 render=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap;render.shadowMap.autoUpdate=false
 sun=new T.DirectionalLight(0xffedd2,2.25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 sun.shadow.bias=-.00025
 scene.add(sun,sun.target,new T.HemisphereLight(0xfff8e9,0xc8d5e3,1.64))
 new ResizeObserver(()=>{dirty=true;resize()}).observe(canvas)
 resize();requestAnimationFrame(frame)
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 render.setPixelRatio(Math.min(1.75,devicePixelRatio));render.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 if(model&&!walking)overview()
}
function dispose(o){
 if(!o)return
 o.removeFromParent()
 const used=new Set()
 o.traverse(n=>{
  if(n.isInstancedMesh)n.dispose()
  if(n.geometry)used.add(n.geometry)
  for(const m of [].concat(n.material||[])){
   used.add(m)
   for(const t of Object.values(m))if(t?.isTexture)used.add(t)
  }
 })
 for(const u of used){if(u.isTexture)u.image?.close?.();u.dispose()}
}
const loader=new GLTFLoader(new T.LoadingManager().setURLModifier(url=>{
 if(!url.startsWith('blob:'))throw Error('禁止外部資源')
 return url
}))
async function load(a,m=null,buf=null){
 const seq=++serial
 show('讀取幾何與材質…')
 try{
  const data=buf||await (await read(a.file)).arrayBuffer()
  inspect(data)
  let rootMesh=(await loader.parseAsync(data,'')).scene
  if(seq!==serial){dispose(rootMesh);return}
  const box=new T.Box3().setFromObject(rootMesh),size=box.getSize(new T.Vector3())
  if(box.isEmpty()||!Number.isFinite(size.length())||size.length()<=0)throw Error('空白或異常的模型')
  let triangles=0
  rootMesh.traverse(n=>{
   if(!n.isMesh)return
   n.castShadow=n.receiveShadow=true
   triangles+=(n.geometry.index||n.geometry.attributes.position).count/3*(n.isInstancedMesh?n.count:1)
  })
  dispose(model);dispose(overlay)
  model=rootMesh;item=a;info=m;bounds=box;span=size.length()
  scene.add(model);overlay=new T.Group();scene.add(overlay)
  const shapes=m?m.solids.map(([x,z,w,d])=>[x,.58,z,w,1.16,d]):a.boxes||[]
  for(const b of shapes){
   const box=new T.Box3().setFromCenterAndSize(new T.Vector3(...b),new T.Vector3(...b.slice(3)))
   const edge=new T.Box3Helper(box,0xe74d23)
   edge.material.depthTest=false;edge.material.transparent=true;edge.renderOrder=5;overlay.add(edge)
  }
  overlay.visible=false;$('hit').hidden=!shapes.length
  $('walk').hidden=!m;$('roof').hidden=!model.getObjectByName('upper')
  for(const k of ['hit','roof','wire'])on(k,false)
  const center=box.getCenter(new T.Vector3())
  sun.target.position.copy(center);sun.position.copy(center).addScaledVector(new T.Vector3(.6,1,.43),span)
  const h=span*.54
  Object.assign(sun.shadow.camera,{left:-h,right:h,top:h,bottom:-h,near:.01,far:3*span})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=span*.00065
  render.shadowMap.needsUpdate=true
  $('name').textContent=a.name;$('sub').textContent=m?'WORLD　 /　 '+m.format.toUpperCase():'ASSET　 /　 '+a.id.toUpperCase()
  $('size').textContent=size.toArray().map(v=>v.toFixed(2)).join(' × ')
  $('tris').textContent=Math.round(triangles).toLocaleString('en-US')
  $('links').replaceChildren()
  function link(label,url,style=''){
   let l=document.createElement('a');l.textContent=label;l.href=url;l.download='';l.className='button '+style;$('links').append(l)
  }
  if(!buf){
   if(a.proxy)link(a.proxy.endsWith('.json')?'碰撞 JSON':'代理 GLB',a.proxy)
   if(m)link('JSON',a.meta)
   link('↓ GLB · '+(data.byteLength/1048576).toFixed(2)+' MB',a.file,'primary')
  }
  if(buf){
   const displayMap=!!m||mapsMode
   $('maps').hidden=!displayMap;$('models').hidden=displayMap
   mapsMode=displayMap;on('mapTab',displayMap);on('modelTab',!displayMap)
  }
  if(mapsMode||m){
   $('places').replaceChildren()
   $('details').textContent=m?('步行範圍 '+(m.bounds[2]-m.bounds[0])+' × '+(m.bounds[3]-m.bounds[1])+' m　·　'+m.solids.length+' 個碰撞區。靜態場景，不含居民及任務。'):'單一 GLB 可旋轉檢視。多選配套 JSON 即可啟用平地步行。'
   if(m)for(const [title,...p] of m.views){
    const b=document.createElement('button');b.textContent=title;b.onclick=()=>walk(p);$('places').append(b)
   }
   $('choose').value=a.id
  }
  document.querySelectorAll('.item').forEach(b=>b.classList.toggle('on',b.dataset.id===a.id))
  if(!buf)history.replaceState(null,'','?'+(m?'map':'asset')+'='+encodeURIComponent(a.id))
  overview();show('')
 }catch(e){if(seq===serial){fail(e);if(item&&mapsMode)$('choose').value=item.id}}
}
function mode(b){
 walking=b;keys.clear();touches.clear();on('walk',b)
 $('move').hidden=!b||!matchMedia('(pointer:coarse)').matches
 $('help').textContent=b?'拖曳轉向 · WASD 移動 · Shift 加速 · Esc 全景':'拖曳旋轉　/　右鍵或雙指平移　/　滾輪或捏合縮放'
 camera.fov=b?66:40;camera.near=b?.04:Math.max(.0001,span/10000);camera.far=Math.max(span*25,500)
 camera.updateProjectionMatrix();dirty=true
}
function overview(top=false){
 if(!model)return
 mode(false);bounds.getCenter(target);yaw=top?0:.53;pitch=top?Math.PI/2-.0001:info?.78:.38
 const v=bounds.getSize(new T.Vector3())
 const w=Math.cos(yaw)*v.x+Math.sin(yaw)*v.z,d=Math.cos(yaw)*v.z+Math.sin(yaw)*v.x
 distance=.54*Math.max(w/camera.aspect,v.y*Math.cos(pitch)+d*Math.sin(pitch))/Math.tan(Math.PI/9)+.34*(d*Math.cos(pitch)+v.y*Math.sin(pitch))
}
function walk(p){
 if(!info)return
 mode(true);target.set(p[0],1.64,p[1]);yaw=p[2]*Math.PI/180;pitch=.04;canvas.focus({preventScroll:true})
}
let last=0
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.05,(now-last)/1000);last=now
 if(!model)return
 if(walking&&keys.size){
  const f=keys.has('KeyW')-keys.has('KeyS'),s=keys.has('KeyD')-keys.has('KeyA')
  const speed=dt*(keys.has('ShiftLeft')?5.6:3.2)/Math.max(1,Math.hypot(f,s))
  step(info,target,(s*Math.cos(yaw)-f*Math.sin(yaw))*speed,(-f*Math.cos(yaw)-s*Math.sin(yaw))*speed);dirty=true
 }
 if(!dirty)return
 dirty=false
 const near=walking?.055:Math.max(span*.0003,distance-span*.58,Math.min(distance*.01,span*.004))
 if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
 camera.position.copy(target)
 if(!walking)camera.position.add(new T.Vector3().setFromSphericalCoords(distance,Math.PI/2-pitch,yaw))
 camera.rotation.set(-pitch,yaw,0,'YXZ')
 render.render(scene,camera)
}
$('home').onclick=()=>overview();$('up').onclick=()=>overview(true)
$('walk').onclick=()=>walking?overview():walk(info?.spawn)
$('hit').onclick=()=>{if(overlay){on('hit',overlay.visible=!overlay.visible);dirty=true}}
$('roof').onclick=()=>{const upper=model?.getObjectByName('upper');if(upper){upper.visible=!upper.visible;on('roof',!upper.visible);render.shadowMap.needsUpdate=dirty=true}}
$('wire').onclick=()=>{
 if(!model)return
 const b=$('wire').classList.toggle('on')
 model.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){m.wireframe=b;m.needsUpdate=true}});dirty=true
}
$('photo').onclick=()=>{
 if(!model)return
 const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height
 const g=c.getContext('2d');g.fillStyle='#d6e3df';g.fillRect(0,0,c.width,c.height);g.drawImage(canvas,0,0)
 const a=document.createElement('a');a.download=item.id+'.png';a.href=c.toDataURL();a.click()
}
window.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||!walking)return
 if(e.code==='Escape')overview();else keys.add(e.code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{keys.clear();touches.clear()})
for(const b of $('move').children){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys.delete(b.dataset.key)
}
const zoom=k=>{distance=T.MathUtils.clamp(distance*k,span*.008,span*9);dirty=true}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{if(!walking){e.preventDefault();zoom(Math.exp(e.deltaY*.001))}}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
canvas.onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p||!model)return
 const q=[...touches.values()].find(o=>o!==p)
 touches.set(e.pointerId,e)
 const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY
 if(!walking&&(q||e.buttons===2||e.shiftKey)){
  if(q){
   const dist=t=>Math.max(1,Math.hypot(q.clientX-t.clientX,q.clientY-t.clientY))
   zoom(dist(p)/dist(e))
  }
  const v=distance*.73/canvas.clientHeight/(q?2:1)
  target.add(new T.Vector3(-dx*v,dy*v,0).applyQuaternion(camera.quaternion))
 }else{
  yaw-=dx*.006;pitch=T.MathUtils.clamp(pitch+dy*.006,-1.53,1.57)
 }
 dirty=true
}
let mapsMode=!params.has('asset')
async function start(){
 init()
 on('mapTab',mapsMode);on('modelTab',!mapsMode)
 $('maps').hidden=!mapsMode;$('models').hidden=mapsMode
 const worlds=await json('maps/index.json')
 for(const a of worlds)$('choose').add(new Option(a.name,a.id))
 async function map(id){
  try{
   if(!/^[-a-zA-Z0-9_]+$/.test(id))throw Error('地圖 ID 無效')
   mapsMode=true;const meta='maps/'+id+'.json',m=check(await json(meta),id+'.glb')
   await load({id,name:m.title,file:'maps/'+m.file,meta},m)
  }catch(e){fail(e)}
 }
 $('choose').onchange=e=>map(e.target.value)
 if(mapsMode)await map(params.get('map')||worlds[0].id)
 else{
  const catalog=await json('catalog.json')
  let group='全部'
  function list(){
   $('list').replaceChildren()
   for(const a of catalog){
    if((group!=='全部'&&a.group!==group)||!(a.name+a.id).includes($('search').value.trim().toLowerCase()))continue
    const b=document.createElement('button'),img=new Image(),t=document.createElement('span'),id=document.createElement('small')
    img.src='thumbs/'+a.id+'.png';img.alt='';t.textContent=a.name;id.textContent=a.id;t.append(id)
    b.className='item'+(item?.id===a.id?' on':'');b.dataset.id=a.id;b.append(img,t);b.onclick=()=>load(a)
    $('list').append(b)
   }
   $('total').textContent=$('list').childElementCount+' / '+catalog.length
   if(!$('list').childElementCount)$('list').textContent='沒有符合的模型'
  }
  for(const g of ['全部',...new Set(catalog.map(a=>a.group))]){
   const b=document.createElement('button');b.textContent=g;b.classList.toggle('on',g===group)
   b.onclick=()=>{group=g;for(const btn of $('filter').children)btn.classList.toggle('on',btn===b);list()}
   $('filter').append(b)
  }
  $('search').oninput=list;list();await load(catalog.find(a=>a.id===params.get('asset'))||catalog[0])
 }
}
$('file').onchange=async e=>{
 const files=Array.from(e.target.files);e.target.value=''
 if(!files.length)return
 try{
  const g=files.filter(f=>/\.glb$/i.test(f.name)),j=files.filter(f=>/\.json$/i.test(f.name))
  if(g.length!==1||j.length>1||g.length+j.length!==files.length||g[0].size>64*1024**2||j[0]?.size>1024**2)throw Error('選一個 GLB（≤64 MiB），可同時選一個 JSON（≤1 MiB）')
  const m=j.length?check(JSON.parse(await j[0].text()),g[0].name):null
  const a={id:'local',name:m?.title||g[0].name}
  if(!$('choose').querySelector('[value="local"]'))$('choose').add(new Option('本機檔案','local',false,false))
  $('choose').querySelector('[value="local"]').disabled=true
  await load(a,m,await g[0].arrayBuffer())
 }catch(ex){fail(ex)}
}
start().catch(fail)
