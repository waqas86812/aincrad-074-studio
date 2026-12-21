(function(){'use strict';
const G=globalThis.StudioGeometry,$=id=>document.getElementById(id);
let current=null,model=null,visual=null,proxy=null,preview=null,timer=null,showProxy=false;
function message(s){$('status').textContent=s}
function renderFields(c){$('fields').replaceChildren();for(let [id,label,min,max,step] of G.specs[c.type].fields){let block=document.createElement('div'),head=document.createElement('div'),lab=document.createElement('label'),out=document.createElement('output'),input=document.createElement('input');head.className='rangehead';lab.htmlFor='p-'+id;lab.textContent=label;out.textContent=c[id];out.htmlFor='p-'+id;head.append(lab,out);input.type='range';input.id='p-'+id;input.min=min;input.max=max;input.step=step;input.value=c[id];input.addEventListener('input',()=>{out.textContent=input.value;queue()});block.append(head,input);$('fields').append(block)}}
function collect(){let o={type:$('type').value,palette:$('palette').value,seed:$('seed').value};for(let [id] of G.specs[o.type].fields)o[id]=$('p-'+id).value;return G.config(o)}
function apply(c,fit=true){current=G.config(c);$('type').value=current.type;$('palette').value=current.palette;$('seed').value=current.seed;renderFields(current);update(fit)}
function queue(){clearTimeout(timer);for(let id of ['download','downloadCollision','downloadMeta','saveConfig'])$(id).disabled=true;$('budget').textContent='正在更新模型…';timer=setTimeout(()=>update(false),90)}
function update(fit){clearTimeout(timer);try{current=collect();model=G.generate(current);visual=G.glb(model.meshes,'studio-'+current.type);proxy=G.glb(model.proxy,'studio-'+current.type+'-collision');$('modelTitle').textContent=G.specs[current.type].title;$('dimensions').textContent=model.dimensions.map(v=>v.toFixed(2)).join(' × ');$('triangles').textContent=model.triangles.toLocaleString();$('bytes').textContent=(visual.length/1024).toFixed(0)+' KB';$('colliders').textContent=model.colliders.length;const pass=visual.length<3000000;$('budget').textContent=pass?'體積檢查：小於 3 MB 參考預算（尚未經正式壓縮與遊戲驗收）。':'體積超過 3 MB 參考預算；建議減少尺寸、屋瓦細節或進行壓縮。';$('budget').style.borderColor=pass?'#a6c993':'#efad98';
if(preview)try{preview.load(model,fit)}catch(e){$('previewError').style.display='flex';$('previewError').textContent='預覽錯誤：'+e.message;preview=null}
for(let id of ['download','downloadCollision','downloadMeta','saveConfig'])$(id).disabled=false;message('種子 '+current.seed+' · '+model.meshes.length+' 材質批次 · 已更新');
}catch(e){model=null;visual=null;proxy=null;$('budget').textContent='生成失敗：'+e.message;for(let id of ['download','downloadCollision','downloadMeta','saveConfig'])$(id).disabled=true;console.error(e)}}
function download(data,name,type){const blob=new Blob([data],{type});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);message('已觸發下載：'+name)}
const basename=()=>`studio-${current.type}-${current.seed}`;
$('download').onclick=()=>{if(visual)download(visual,basename()+'.glb','model/gltf-binary')};
$('downloadCollision').onclick=()=>{if(proxy)download(proxy,basename()+'-collision.glb','model/gltf-binary')};
$('downloadMeta').onclick=()=>{if(model)download(JSON.stringify({schema:'aincrad-studio.asset.v1',generator:'Aincrad 074 Studio v0.1.0',coordinate_system:'glTF Y-up; meters',visual:basename()+'.glb',collision:basename()+'-collision.glb',dimensions_gltf_xyz_m:model.dimensions,triangles:model.triangles,bytes:visual.length,parameters:current,colliders:model.colliders,ai_assisted:true,human_reviewed:false,runtime_validated:false},null,2),basename()+'-asset.json','application/json')};
$('saveConfig').onclick=()=>download(JSON.stringify({schema:'aincrad-studio.config.v1',parameters:current},null,2),basename()+'-config.json','application/json');
$('openConfig').onclick=()=>$('configFile').click();
$('configFile').onchange=async()=>{let f=$('configFile').files[0];if(!f)return;try{if(f.size>1000000)throw Error('設定檔過大');let x=JSON.parse(await f.text()),c=x.parameters||x;if(!c||!Object.hasOwn(G.specs,c.type))throw Error('未知構件類型');apply(c,true);message('設定載入成功：'+f.name)}catch(e){message('設定載入失敗：'+e.message)}finally{$('configFile').value=''}};
$('type').onchange=()=>apply({type:$('type').value,palette:$('palette').value,seed:$('seed').value},true);
$('palette').onchange=queue;$('seed').onchange=()=>{$('seed').value=G.config({seed:$('seed').value}).seed;queue()};
$('random').onclick=()=>{$('seed').value=Math.floor(Math.random()*1000000);queue()};
$('resetParams').onclick=()=>apply({type:$('type').value},true);
$('showProxy').onclick=()=>{showProxy=!showProxy;$('showProxy').textContent='碰撞代理：'+(showProxy?'開':'關');$('showProxy').setAttribute('aria-pressed',String(showProxy));if(preview)preview.proxy(showProxy)};
$('resetView').onclick=()=>preview?.reset();$('zoomIn').onclick=()=>preview?.zoom(.82);$('zoomOut').onclick=()=>preview?.zoom(1.22);
try{preview=StudioPreview($('view'))}catch(e){$('previewError').style.display='flex';$('previewError').textContent=e.message;for(let id of ['showProxy','resetView','zoomIn','zoomOut'])$(id).disabled=true}
apply({type:'cottage',palette:'frontier',seed:74});
})();
