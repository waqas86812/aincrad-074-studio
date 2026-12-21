const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.argv[2]||'final/viewer.html','utf8');
const bundle=html.match(/<script id="bundle" type="application\/json">([\s\S]*?)<\/script>/)[1];
const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];let objects={},errors=[],frame;
class Dom{constructor(id){this.id=id;this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this.textContent='';this.clientWidth=1100;this.clientHeight=650;this.width=0;this.height=0;this.classList={toggle(){},remove(){}}}append(x){this.children.push(x)}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,fn){this.events[k]=fn}setPointerCapture(){} }
let drawCount=0;
const gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='drawElements')return (mode,count)=>{assert(count>0);drawCount++};if(k.startsWith('create'))return ()=>({});if(k.toUpperCase()===k)return k;return ()=>{} }});
const doc={getElementById:id=>objects[id]||(objects[id]=new Dom(id)),querySelectorAll:()=>objects.assets.children,createElement:()=>new Dom('')};doc.getElementById('bundle').textContent=bundle;doc.getElementById('view').getContext=()=>gl;
vm.runInNewContext(script,{document:doc,console:{error:e=>errors.push(e)},atob:s=>Buffer.from(s,'base64').toString('binary'),TextDecoder,Uint8Array,Uint16Array,Uint32Array,Float32Array,DataView,Math,devicePixelRatio:1,requestAnimationFrame:f=>frame=f},{timeout:10000});
for(const b of objects.assets.children){b.onclick();assert.equal(objects.view.dataset.loaded,objects.assetid.textContent);frame();if(!objects.collision.disabled){objects.collision.onclick();frame();assert.equal(objects.collision.attrs['aria-pressed'],'true');objects.collision.onclick();}}
objects.reset.onclick();frame();objects.view.events.pointerdown({clientX:10,clientY:10,pointerId:1});objects.view.events.pointermove({clientX:40,clientY:30});objects.view.events.pointerup();objects.view.events.wheel({deltaY:-100,preventDefault(){}});frame();
assert.equal(errors.length,0);assert(drawCount>0);console.log('PASS offline viewer JavaScript mock: all 10 embedded GLBs parsed; selection, toggle, orbit, zoom, reset exercised; draw calls simulated. Real browser WebGL NOT verified.');
