/* Headless logic / asset smoke test. WebGL calls are mocked, not real rendering. */
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const context2d=new Proxy({}, {get:()=>()=>{}});
let calls=0;
const gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='checkFramebufferStatus')return ()=>123;if(k==='FRAMEBUFFER_COMPLETE')return 123;if(k==='getError')return ()=>0;if(k==='drawElementsInstanced')return ()=>calls++;if(k.startsWith('create'))return ()=>({});if(k===k.toUpperCase())return 0;return ()=>{};}});
const elements={};function elem(id){return elements[id]??={id,clientWidth:1280,clientHeight:720,width:344,height:360,dataset:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},getContext:type=>type==='webgl2'?gl:context2d,focus(){},setPointerCapture(){}}}
let nextFrame; const events={};
let records=[];const capture=process.env.CAPTURE==='1';
const sandbox={recordDraw:(pos,nor,ind,color,instances,kind)=>{if(capture){let b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');records.push({pos:b64(pos),nor:b64(nor),ind:b64(ind),itype:ind.BYTES_PER_ELEMENT,color,instances,kind})}},console,window:null,document:{getElementById:elem,querySelectorAll:()=>[],addEventListener(){}},devicePixelRatio:1,requestAnimationFrame:f=>{nextFrame=f},atob:s=>Buffer.from(s,'base64').toString('binary'),TextDecoder,Uint8Array,Uint16Array,Uint32Array,Float32Array,DataView,Math,addEventListener:(k,cb)=>{events[k]=cb}};sandbox.window=sandbox;vm.createContext(sandbox);
for(const f of ['assets.js','world.js','game.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace('function mesh(pos,nor,ind,color,instances,kind=0){','function mesh(pos,nor,ind,color,instances,kind=0){recordDraw(pos,nor,ind,color,instances,kind);'),sandbox,{filename:f});
if(capture)fs.writeFileSync('/tmp/kamdet-meshes.json',JSON.stringify(records));
assert.equal(elem('view').dataset.ready,'true',elem('load').textContent);const d=sandbox.KAMDET_DEBUG;
assert.equal(Object.keys(d.world.instances).length,10);assert(calls>100);assert(d.state().drawCalls>70);
function log(s){console.log(s,JSON.stringify(d.state()))}
function move(x,z){d.testMove(x,z);log('move '+x+','+z)}
log('spawn');move(0,-39);assert(Math.abs(d.state().z-18)<.2,'gate must be traversable');
move(-9,-1);assert(d.state().x<-8.5,'inn entrance accessible');
move(-12,0);assert(d.state().x<-12&&d.state().x>-17.8,'cannot walk through cottage back wall');move(20,0);assert(d.state().x> -2,'can walk back out of inn');
d.reset();move(0,-69);assert(Math.abs(d.state().z+12)<.2,'bridge approach reachable');assert(d.state().y>.3,'bridge deck support');move(0,-30);assert(Math.abs(d.state().z+42)<.2,'bridge exit into forest');move(0,-29);assert(Math.abs(d.state().z+71)<.2,'labyrinth corridor traversable');
d.reset();move(8,0);move(0,-15);assert(d.state().z>48,'gate wall/pier collision');d.reset();move(0,-48);move(6,0);move(0,-18);assert(d.state().z>-10&&d.state().z<-7,'creek bank collision');
d.reset();elem('start').onclick();nextFrame(16);assert(d.state().seen.length===0);events.keydown({code:'KeyW',preventDefault(){}});nextFrame(32);events.keyup({code:'KeyW'});assert(d.state().z<57,'W key must move forward');d.reset();move(0,-9);nextFrame(48);assert(d.state().seen.includes('gate'));elem('mode').onclick();nextFrame(64);assert(d.state().frameCount===4);console.log('PASS: 10 GLBs, scene init, gate / inn / bridge / forest / labyrinth, boundaries, discover, mode toggle (mock).');
