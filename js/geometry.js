/* Aincrad Studio: deterministic meter-scale Y-up geometry and GLB writer.
   No external libraries. Meshes grouped by material; box proxies separate. */
(function(g){
'use strict';
const specs={
 cottage:{title:'陶瓦石砌民居',fields:[['width','屋身寬度',5,12,.5,8],['depth','屋身深度',4,10,.5,6],['height','檐口高度',2.8,5,.1,3.5],['pitch','屋頂坡度（°）',20,50,1,36],['door','門洞寬度',1,2,.1,1.4],['windows','正面窗數',0,4,1,2],['detail','屋瓦細節',1,3,1,2]]},
 gate:{title:'石造拱門',fields:[['width','通道淨寬',2,7,.25,4],['height','拱起點高度',2.2,5,.1,3],['depth','牆體深度',.6,2,.1,1],['thick','拱石厚度',.4,1.2,.1,.65],['segments','拱石數',9,25,2,15],['wing','側牆延伸',0,4,.25,2]]},
 bridge:{title:'木橋與石橋台',fields:[['width','橋面寬度',2,5,.25,3],['length','橋面長度',4,18,.5,9],['height','橋面高度',.3,1.5,.1,.7],['rail','護欄高度',.6,1.4,.1,1],['plank','木板寬度',.2,.6,.05,.35]]},
 stairs:{title:'石階與平台',fields:[['width','階梯寬度',1.5,6,.25,3],['steps','階數',3,16,1,9],['rise','每階高度',.12,.23,.01,.18],['run','每階深度',.25,.5,.025,.35],['landing','平台深度',.6,2,.1,1.2]]},
 wall:{title:'乾砌石牆',fields:[['length','牆長',2,15,.5,5],['height','牆高',.6,3,.1,1.3],['depth','牆厚',.35,1,.05,.5],['courses','石磚層數',2,9,1,4]]}
};
const palettes={frontier:{stone:'#8f8170',wood:'#62442e',roof:'#a45f46',trim:'#bfab87'},ivory:{stone:'#c2bda9',wood:'#6a5240',roof:'#6c797c',trim:'#e0d3b4'},obsidian:{stone:'#55545b',wood:'#40383b',roof:'#4f576a',trim:'#89888e'}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function config(input={}){let type=Object.hasOwn(specs,input.type)?input.type:'cottage';let o={type,palette:Object.hasOwn(palettes,input.palette)?input.palette:'frontier',seed:clamp(Math.round(Number.isFinite(+input.seed)&&input.seed!==''?+input.seed:74),0,999999)};for(let [id,_,lo,hi,step,def] of specs[type].fields){let v=input[id]===undefined?def:Number(input[id]);v=Number.isFinite(v)?v:def;o[id]=+clamp(lo+Math.round((v-lo)/step)*step,lo,hi).toFixed(4)}return o}
function rgb(hex){return [1,3,5].map(i=>{let v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})}
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
class Builder{
 constructor(p){this.groups=new Map();this.colliders=[];this.palette=p;this.colors={};for(let [k,v] of Object.entries(p))for(let i=0;i<4;i++)this.colors[k+i]=[...rgb(v).map(x=>clamp(x*[.76,.91,1.05,1.19][i],0,1)),1];this.colors.glass=[.085,.16,.18,1];this.colors.dark=[.045,.035,.027,1];this.colors.metal=[.22,.22,.19,1];this.colors.proxy=[1,.31,.06,1]}
 mesh(k){if(!this.groups.has(k))this.groups.set(k,{name:k,color:this.colors[k],pos:[],nor:[],ind:[]});return this.groups.get(k)}
 tri(k,a,b,c){let n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n);if(l<1e-9)return;n=n.map(x=>x/l);let m=this.mesh(k),i=m.pos.length/3;m.pos.push(...a,...b,...c);m.nor.push(...n,...n,...n);m.ind.push(i,i+1,i+2)}
 quad(k,a,b,c,d){let n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n);if(l<1e-9)return;n=n.map(x=>x/l);let m=this.mesh(k),i=m.pos.length/3;m.pos.push(...a,...b,...c,...d);m.nor.push(...n,...n,...n,...n);m.ind.push(i,i+1,i+2,i,i+2,i+3)}
 poly8(k,v){for(let f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]])this.quad(k,...f.map(i=>v[i]))}
 box(k,x,y,z,w,h,d,rx=0){if(Math.min(w,h,d)<=.0001)return;let c=Math.cos(rx),s=Math.sin(rx);let v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,e])=>[x+a*w/2,y+b*h/2*c-e*d/2*s,z+b*h/2*s+e*d/2*c]);this.poly8(k,v)}
 collider(name,x,y,z,w,h,d){if(Math.min(w,h,d)>.0001)this.colliders.push({name,center_gltf_m:[x,y,z].map(round),size_gltf_m:[w,h,d].map(round)})}
 block(k,name,x,y,z,w,h,d){this.box(k,x,y,z,w,h,d);this.collider(name,x,y,z,w,h,d)}
 finish(){return [...this.groups.values()].map(m=>({name:m.name,color:m.color,pos:Float32Array.from(m.pos),nor:Float32Array.from(m.nor),ind:Uint32Array.from(m.ind)}))}
}
const round=x=>+x.toFixed(5);
function generate(input){
 const c=config(input),b=new Builder(palettes[c.palette]),rand=rng(c.seed),shade=k=>k+Math.floor(rand()*4),stone=()=>shade('stone'),wood=()=>shade('wood'),roof=()=>shade('roof');
 if(c.type==='cottage'){
 let {width:w,depth:d,height:h,pitch,door:dw,windows:n,detail}=c,t=.30,f=.16,dh=2.12,front=d/2-t/2,back=-front,side=w/2-t/2;
 b.block('stone0','foundation',0,f/2,0,w,f,d);
 function section(name,x0,x1,y0,y1,z,depth=t){
  if(x1-x0<.001||y1-y0<.001)return;let x=(x0+x1)/2,y=(y0+y1)/2,W=x1-x0,H=y1-y0;
  b.block('stone1',name,x,y,z,W,H,depth);
  // Thin individual facade blocks on outer side of the wall; solid substrate remains.
  let rows=Math.max(1,Math.ceil(H/.34)),cols=Math.max(1,Math.ceil(W/.56));
  for(let r=0;r<rows;r++)for(let j=0;j<cols;j++){let sw=W/cols,sh=H/rows; b.box(stone(),x0+(j+.5)*sw,y0+(r+.5)*sh,z+Math.sign(z)*(depth/2+.012),Math.max(.01,sw-.028),Math.max(.01,sh-.026),.036)}
 }
 section('rear wall',-w/2,w/2,f,h,back);
 for(let s of [-1,1]){b.block('stone1','side wall',s*side,(f+h)/2,0,t,h-f,d-2*t);
  for(let row=0;row<Math.ceil((h-f)/.35);row++){let rows=Math.ceil((h-f)/.35),sh=(h-f)/rows,cols=Math.ceil((d-2*t)/.6),sw=(d-2*t)/cols;for(let j=0;j<cols;j++)b.box(stone(),s*(w/2+.012),f+(row+.5)*sh,-d/2+t+(j+.5)*sw,.036,sh-.024,sw-.028)}
 }
 let openings=[{l:-dw/2,r:dw/2,bot:f,top:f+dh,door:true}];
 let countLeft=Math.floor(n/2),countRight=n-countLeft;
 for(let sign of [-1,1]){let ct=sign<0?countLeft:countRight;let start=dw/2+.26,end=w/2-.30,space=end-start;for(let i=0;i<ct;i++){let cx=sign*(start+(i+.5)*space/ct),ww=Math.min(.94,space/ct*.68);openings.push({l:cx-ww/2,r:cx+ww/2,bot:1.02,top:Math.min(2.05,h-.4)})}}
 openings.sort((a,b)=>a.l-b.l);let cursor=-w/2;
 for(let o of openings){section('front pier',cursor,o.l,f,h,front);section('front lintel',o.l,o.r,o.top,h,front);if(!o.door){section('window sill wall',o.l,o.r,f,o.bot,front);b.block('glass','window glazing',(o.l+o.r)/2,(o.bot+o.top)/2,front,o.r-o.l,o.top-o.bot,.055)}
 let cx=(o.l+o.r)/2,cy=(o.bot+o.top)/2,ww=o.r-o.l,hh=o.top-o.bot,zz=d/2+.045;
 for(let s of [-1,1])b.box('wood0',cx+s*(ww/2+.04),cy,zz,.10,hh+.14,.13);
 b.box('wood0',cx,o.top+.04,zz,ww+.19,.10,.14);if(!o.door){b.box('trim2',cx,o.bot-.035,zz,ww+.26,.10,.25);b.box('wood0',cx,cy,zz,.055,hh,.08);b.box('wood0',cx,cy,zz,ww,.06,.08)}
 cursor=o.r;
 }
 section('front pier',cursor,w/2,f,h,front);
 let ang=pitch*Math.PI/180,slope=Math.tan(ang),over=.40,half=d/2+over,ridge=h+d/2*slope,edge=ridge-half*slope;
 for(let side of [-1,1]){
  let z0=side*half/2,y0=ridge-half/2*slope,rx=side*ang; // positive Z roof falls with +Z
  b.box('wood0',0,y0-.07,z0,w+2*over,.16,half/Math.cos(ang)+.04,rx);
  let nc=Math.ceil((w+2*over)/(.84/detail)),nr=Math.ceil((half/Math.cos(ang))/(1.1/detail)),tw=(w+2*over)/nc,tl=half/Math.cos(ang)/nr;
  for(let r=0;r<nr;r++)for(let j=0;j<nc;j++){let u=(r+.5)*tl;let x=-w/2-over+(j+.5)*tw,z=side*u*Math.cos(ang),y=ridge-u*Math.sin(ang)+.045;b.box(roof(),x,y,z,tw-.018,.09,tl+.025,rx)}
 }
 // triangular gables (both end faces) and corner timbers
 for(let s of [-1,1]){let x=s*w/2;let a=[x,h,-d/2],bb=[x,h,d/2],cc=[x,ridge,0];if(s>0)b.tri('stone2',a,cc,bb);else b.tri('stone2',a,bb,cc);b.box('wood0',x,(h+f)/2,-d/2,.13,h-f,.15);b.box('wood0',x,(h+f)/2,d/2,.13,h-f,.15)}
 b.box('roof0',0,ridge+.045,0,w+2*over,.15,.19);
 let chX=w*.28,chZ=-d*.22,chBase=h, chTop=ridge+.6;b.box('stone0',chX,(chBase+chTop)/2,chZ,.65,chTop-chBase,.65);b.box('trim1',chX,chTop,chZ,.82,.14,.82);
 // Threshold is low and spans door bottom, not the door opening.
 b.block('trim1','threshold',0,f/2,d/2+.19,dw+.22,f,.43);
 }
 if(c.type==='gate'){
 let {width:w,height:h,depth:d,thick:t,segments:n,wing}=c,r=w/2,outer=r+t;
 for(let s of [-1,1]){
  let x=s*(r+t/2);b.block('stone1','pier',x,h/2,0,t,h,d);
  let rows=Math.ceil(h/.35);for(let i=0;i<rows;i++)b.box(stone(),x,(i+.5)*h/rows,0,t+.04,h/rows-.024,d+.04);
  b.box('trim1',x,h-.11,0,t+.14,.18,d+.18);
  if(wing>0){let X=s*(outer+wing/2),H=h*.65;b.block('stone0','wing wall',X,H/2,0,wing,H,d*.85);for(let row=0;row<Math.ceil(H/.3);row++){let nr=Math.ceil(H/.3),nc=Math.ceil(wing/.65);for(let j=0;j<nc;j++)b.box(stone(),X-wing/2+(j+.5)*wing/nc,(row+.5)*H/nr,0,wing/nc-.02,H/nr-.02,d*.86)}b.box('trim2',X,H+.07,0,wing,.14,d)}
 }
 for(let i=0;i<n;i++){let a=i*Math.PI/n+.008,e=(i+1)*Math.PI/n-.008;
  let v=[ [r*Math.cos(a),h+r*Math.sin(a)],[outer*Math.cos(a),h+outer*Math.sin(a)],[outer*Math.cos(e),h+outer*Math.sin(e)],[r*Math.cos(e),h+r*Math.sin(e)] ];
  // ordering CCW in XY plane; extrude along Z
  b.poly8(stone(),[...v.map(([x,y])=>[x,y,-d/2]),...v.map(([x,y])=>[x,y,d/2])]);
  // conservative boxes outside the inner arch, approximate underside
  let xs=v.map(v=>v[0]),ys=v.map(v=>v[1]);let loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys);
  b.collider('arch wedge AABB', (loX+hiX)/2,(loY+hiY)/2,0,hiX-loX,hiY-loY,d);
 }
 }
 if(c.type==='bridge'){
 let {width:w,length:l,height:h,rail,plank}=c,t=.18,deckY=h-t/2,N=Math.ceil(l/plank),step=l/N;
 for(let i=0;i<N;i++)b.box(wood(),0,deckY,-l/2+(i+.5)*step,w,t,step-.012);
 b.collider('deck',0,deckY,0,w,t,l);
 for(let s of [-1,1]){
 let x=s*(w/2-.10);b.box('wood0',x,h-.27,0,.22,.26,l);
 let num=Math.ceil(l/1.65);for(let i=0;i<=num;i++)b.block('wood1','rail post',x,h+rail/2,-l/2+.10+(l-.20)*i/num,.16,rail,.16);
 b.block('wood0','top rail',x,h+rail-.075,0,.14,.15,l);b.block('wood1','middle rail',x,h+rail*.48,0,.10,.12,l);
 }
 for(let s of [-1,1]){let z=s*(l/2-.35);b.block('stone1','abutment',0,(h-t)/2,z,w+.3,h-t,.70);
  let ns=Math.ceil(h/.2),dz=.30;for(let i=0;i<ns-1;i++){let H=h*(ns-1-i)/ns;b.block(stone(),'approach step',0,H/2,s*(l/2+(i+.5)*dz),w,H,dz)}
 }
 }
 if(c.type==='stairs'){
 let {width:w,steps:n,rise,run,landing}=c,L=n*run+landing;
 for(let i=0;i<n;i++){let H=(i+1)*rise,Z=-L/2+(i+.5)*run;b.block(stone(),'step '+(i+1),0,H/2,Z,w,H,run);b.box('trim1',0,H-.028,Z-run/2+.045,w+.035,.056,.09)}
 b.block('stone1','landing',0,n*rise/2,L/2-landing/2,w,n*rise,landing);
 }
 if(c.type==='wall'){
 let {length:l,height:h,depth:d,courses:n}=c;let sh=h/n;
 b.collider('wall',0,h/2,0,l,h,d);
 for(let r=0;r<n;r++){let nc=Math.ceil(l/.65),step=l/nc,edges=[-l/2];for(let j=1;j<nc;j++)edges.push(-l/2+j*step+(r%2?.28:0)*step+(rand()-.5)*step*.24);edges.push(l/2);
 for(let j=0;j<edges.length-1;j++){let lo=edges[j],hi=edges[j+1];b.box(stone(),(lo+hi)/2,(r+.5)*sh,0,hi-lo-.018,sh-.018,d*(.94+rand()*.06))}}
 b.box('trim1',0,h-.035,0,l,.07,d+.06);
 }
 const meshes=b.finish(),proxyB=new Builder(palettes[c.palette]);for(let x of b.colliders)proxyB.box('proxy',...x.center_gltf_m,...x.size_gltf_m);
 let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],triangles=0;
 for(let m of meshes){triangles+=m.ind.length/3;for(let i=0;i<m.pos.length;i++){let k=i%3;min[k]=Math.min(min[k],m.pos[i]);max[k]=Math.max(max[k],m.pos[i])}}
 return {config:c,meshes,proxy:proxyB.finish(),colliders:b.colliders,triangles,min,max,dimensions:max.map((x,i)=>x-min[i]),center:max.map((x,i)=>(x+min[i])/2)};
}
function glb(meshes,name='studio-asset'){
 const j={asset:{version:'2.0',generator:'Aincrad 074 Studio v0.1.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],meshes:[{name,primitives:[]}],materials:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
 let chunks=[],offset=0;
 function accessor(arr,type,comp,target,withBounds=false){let bytes=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength),i=j.bufferViews.length;let pad=(4-offset%4)%4;if(pad){chunks.push(new Uint8Array(pad));offset+=pad}j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});chunks.push(bytes);offset+=bytes.length;
 let a={bufferView:i,componentType:comp,count:arr.length/(type==='VEC3'?3:1),type};if(withBounds){a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];for(let k=0;k<arr.length;k++){let m=k%3;a.min[m]=Math.min(a.min[m],arr[k]);a.max[m]=Math.max(a.max[m],arr[k])}}j.accessors.push(a);return j.accessors.length-1}
 for(let m of meshes){let material=j.materials.length;j.materials.push({name:m.name,pbrMetallicRoughness:{baseColorFactor:m.color,metallicFactor:m.name==='metal'?.65:0,roughnessFactor:m.name==='glass'?.22:.85},doubleSided:true});j.meshes[0].primitives.push({attributes:{POSITION:accessor(m.pos,'VEC3',5126,34962,true),NORMAL:accessor(m.nor,'VEC3',5126,34962)},indices:accessor(m.ind,'SCALAR',5125,34963),material,mode:4})}
 let binLen=(offset+3)&~3;j.buffers[0].byteLength=binLen;
 let js=new TextEncoder().encode(JSON.stringify(j)),jl=(js.length+3)&~3,total=12+8+jl+8+binLen,out=new Uint8Array(total),dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jl);out.set(js,20);dv.setUint32(20+jl,binLen,true);dv.setUint32(24+jl,0x004e4942,true);let pos=28+jl;for(let chunk of chunks){out.set(chunk,pos);pos+=chunk.length}return out;
}
g.StudioGeometry={specs,palettes,config,generate,glb};
})(typeof globalThis!=='undefined'?globalThis:this);
