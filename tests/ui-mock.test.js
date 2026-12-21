
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const objects={},errors=[],downloads=[],frames=[];
class Dom{
 constructor(id){this.id=id;this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this.textContent='';this.value='';this.clientWidth=1100;this.clientHeight=650;this.width=0;this.height=0;this.disabled=false;this.classList={toggle(){},remove(){}}}
 append(...x){this.children.push(...x);for(let v of x)if(v.id)objects[v.id]=v}
 appendChild(x){this.append(x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,fn){this.events[k]=fn}setPointerCapture(){}remove(){}click(){if(this.tagName==='a')downloads.push(this.download);else this.onclick?.()}
}
let drawCount=0;const gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='drawElements')return (mode,count)=>{assert(count>0);drawCount++};if(k.startsWith('create'))return ()=>({});if(k.toUpperCase()===k)return k;return ()=>{}}});
const doc={getElementById:id=>objects[id]||(objects[id]=new Dom(id)),createElement:tag=>{let d=new Dom('');d.tagName=tag;return d},body:new Dom('body')};
doc.getElementById('view').getContext=()=>gl;
let timer=0,timers=new Map();
const ctx=vm.createContext({document:doc,console:{error:e=>errors.push(e)},TextEncoder,TextDecoder,Uint8Array,Uint16Array,Uint32Array,Float32Array,DataView,Math,devicePixelRatio:1,Blob,URL:{createObjectURL:()=> 'blob:mock',revokeObjectURL(){}},requestAnimationFrame:f=>frames.push(f),setTimeout:f=>{timers.set(++timer,f);return timer},clearTimeout:i=>timers.delete(i)});
for(let f of ['geometry','preview','generator'])vm.runInContext(fs.readFileSync('js/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
const tick=()=>{for(let [i,f] of [...timers]){timers.delete(i);f()}let f=frames.shift();if(f)f()};
assert.equal(objects.view.dataset.loaded,'cottage');tick();
for(let type of ['gate','bridge','stairs','wall','cottage']){objects.type.value=type;objects.type.onchange();tick();assert.equal(objects.view.dataset.loaded,type);assert.equal(objects.download.disabled,false)}
objects['p-width'].value='10';objects['p-width'].events.input();assert.equal(objects.download.disabled,true);tick();assert.match(objects.dimensions.textContent,/^10\./);
objects.showProxy.onclick();assert.equal(objects.showProxy.attrs['aria-pressed'],'true');tick();objects.resetView.onclick();objects.zoomIn.onclick();objects.zoomOut.onclick();tick();
for(let id of ['download','downloadCollision','downloadMeta','saveConfig'])objects[id].onclick();
assert(downloads.includes('studio-cottage-74.glb'));assert.equal(downloads.length,4);
(async()=>{objects.configFile.files=[{size:100,name:'sample.json',text:async()=>JSON.stringify({parameters:{type:'wall',length:8,seed:123}})}];await objects.configFile.onchange();tick();assert.equal(objects.type.value,'wall');assert.equal(objects['p-length'].value,8);assert.equal(objects.seed.value,123);assert.equal(errors.length,0);assert(drawCount>0);console.log('PASS: simulated DOM/WebGL; five model selections, live slider, proxy, orbit buttons, four downloads, JSON import. Actual browser not validated.');})().catch(e=>{console.error(e);process.exitCode=1});
