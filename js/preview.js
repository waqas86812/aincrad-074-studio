/* WebGL 2 orbit preview, adapted from the existing asset viewer. */
(function(g){'use strict';
g.StudioPreview=function(canvas){
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
if(!gl)throw Error('WebGL 2 不可用。可仍然匯出 GLB 並在 Blender 查看。');
const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]);
function lookAt(eye,target){let z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function perspective(fov,aspect,near,far){let f=1/Math.tan(fov/2),nf=1/(near-far);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]}
function multiply(a,b){let m=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)m[c*4+r]+=a[k*4+r]*b[c*4+k];return m}
let program, loc={},draws=[],proxy=[],grid=null,active=0,yaw=.78,pitch=.45,dist=12,origin=[0,1,0],radius=5,showProxy=false,dirty=true;
function shader(type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
function setup(){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec3 pos; layout(location=1) in vec3 normal;
uniform mat4 mvp; out vec3 n; out vec3 p;
void main(){p=pos;n=normal;gl_Position=mvp*vec4(pos,1.0);}`));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float; in vec3 n; in vec3 p; uniform vec4 color; uniform bool overlay; uniform bool line; out vec4 frag;
void main(){if(line){frag=color;return;} vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
float key=max(dot(N,normalize(vec3(-.5,.85,.6))),0.);float fill=max(dot(N,normalize(vec3(.7,.3,-.8))),0.);
vec3 rgb=pow(max(color.rgb*(.48+.59*key+.16*fill),vec3(0.)),vec3(1./2.2));
frag=overlay?vec4(1.,.47,.11,.29):vec4(rgb,color.a);}`));
gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
for(let k of ['mvp','color','overlay','line'])loc[k]=gl.getUniformLocation(program,k);
gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
}
function makeDraw(pos,nor,ind,color){const vao=gl.createVertexArray(),buffers=[];gl.bindVertexArray(vao);
for(let [i,data] of [[0,pos],[1,nor]]){const buf=gl.createBuffer();buffers.push(buf);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0)}
const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ind,gl.STATIC_DRAW);
gl.bindVertexArray(null);return {vao,buffers,count:ind.length,type:ind instanceof Uint32Array?gl.UNSIGNED_INT:ind instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE,color};
}
function deleteDraws(a){for(let d of a){gl.deleteVertexArray(d.vao);d.buffers.forEach(b=>gl.deleteBuffer(b))}}
function buildGrid(){if(grid)deleteDraws([grid]);const extent=Math.max(4,Math.ceil(radius*1.3)),positions=[],indices=[];for(let i=-extent;i<=extent;i++){let b=positions.length/3;positions.push(-extent,-.025,i,extent,-.025,i,i,-.025,-extent,i,-.025,extent);indices.push(b,b+1,b+2,b+3)}grid=makeDraw(new Float32Array(positions),new Float32Array(positions.length),new Uint16Array(indices),[.31,.38,.34,1]);}
function reset(){yaw=.72;pitch=.40;dist=radius*2.75;dirty=true}
function render(){if(!gl)return;const r=Math.min(2,devicePixelRatio||1),w=Math.round(canvas.clientWidth*r),h=Math.round(canvas.clientHeight*r);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true}if(dirty&&draws.length&&w&&h){dirty=false;gl.viewport(0,0,w,h);gl.clearColor(.68,.73,.69,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
const e=[origin[0]+Math.cos(pitch)*Math.sin(yaw)*dist,origin[1]+Math.sin(pitch)*dist,origin[2]+Math.cos(pitch)*Math.cos(yaw)*dist];
gl.uniformMatrix4fv(loc.mvp,false,multiply(perspective(Math.PI/4,w/h,.03,Math.max(200,radius*20)),lookAt(e,origin)));gl.uniform1i(loc.overlay,0);
gl.uniform1i(loc.line,1);gl.uniform4fv(loc.color,grid.color);gl.bindVertexArray(grid.vao);gl.drawElements(gl.LINES,grid.count,grid.type,0);gl.uniform1i(loc.line,0);
for(let d of draws){gl.uniform4fv(loc.color,d.color);gl.bindVertexArray(d.vao);gl.drawElements(gl.TRIANGLES,d.count,d.type,0)}
if(showProxy){gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(loc.overlay,1);for(let d of proxy){gl.bindVertexArray(d.vao);gl.drawElements(gl.TRIANGLES,d.count,d.type,0)}gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)}gl.bindVertexArray(null);}
requestAnimationFrame(render)}
let drag=null;canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'});canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-drag.x)*.009;pitch=Math.max(-1.35,Math.min(1.35,pitch+(e.clientY-drag.y)*.009));drag={x:e.clientX,y:e.clientY};dirty=true});for(let k of ['pointerup','pointercancel'])canvas.addEventListener(k,()=>{drag=null;canvas.style.cursor='grab'});
canvas.addEventListener('wheel',e=>{e.preventDefault();dist=Math.max(radius*.65,Math.min(radius*10,dist*Math.exp(e.deltaY*.0011)));dirty=true},{passive:false});
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw+=.12;if(e.key==='ArrowRight')yaw-=.12;if(e.key==='ArrowUp')pitch=Math.min(1.35,pitch+.12);if(e.key==='ArrowDown')pitch=Math.max(-1.35,pitch-.12);dirty=true}});

function load(asset,fit=true){deleteDraws(draws);deleteDraws(proxy);
draws=asset.meshes.map(m=>makeDraw(m.pos,m.nor,m.ind,m.color));
proxy=asset.proxy.map(m=>makeDraw(m.pos,m.nor,m.ind,m.color));
origin=asset.center;radius=Math.max(1,Math.hypot(...asset.dimensions)/2);buildGrid();if(fit)reset();else{dist=Math.max(radius*.65,Math.min(radius*10,dist));dirty=true}canvas.dataset.loaded=asset.config.type;
}
setup();requestAnimationFrame(render);
return {load,reset,zoom(factor){dist=Math.max(radius*.65,Math.min(radius*10,dist*factor));dirty=true},proxy(value){showProxy=value;dirty=true}};
};
})(globalThis);
