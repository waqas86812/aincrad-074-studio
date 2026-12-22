/* Local exploratory slice; meters, glTF Y-up, north is -Z. */
(function(){
const instances={},colliders=[], landmarks=[
 {id:'gate',name:'南城門',x:0,z:48,r:7,hint:'沿石板大道走向中央廣場。'},
 {id:'plaza',name:'旅人補給廣場',x:0,z:18,r:10,hint:'往西側探索旅舍，或向北步行。'},
 {id:'inn',name:'紅瓦旅舍',x:-9,z:19,r:5,hint:'旅舍正門可以走入；內部尚未布置。'},
 {id:'bridge',name:'木橋與溪流',x:0,z:-12,r:7,hint:'沿中央木橋穿過溪流。'},
 {id:'meadow',name:'藍色花海',x:0,z:-37,r:10,hint:'穿過林間道路，朝古石拱門前進。'},
 {id:'labyrinth',name:'幽暗迷宮入口',x:0,z:-62,r:7,hint:'到達本次 Demo 的探索終點。'}
];
const roads=[{x:0,z:34,w:7,d:38},{x:0,z:18,w:33,d:23},{x:0,z:0,w:6,d:23},{x:0,z:-25,w:5,d:22},{x:0,z:-49,w:4,d:28},{x:-17,z:18,w:4,d:22},{x:17,z:18,w:4,d:22}];
let seed=7401;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function add(id,x,z,a=0,s=1,y=0){(instances[id]??=[]).push([x,y,z,Math.cos(a),Math.sin(a),s]);for(const c of KAMDET_ASSETS[id].colliders){const [cx,cy,cz]=c.center_gltf_m,[w,h,d]=c.size_gltf_m;colliders.push({x:x+s*(Math.cos(a)*cx+Math.sin(a)*cz),z:z+s*(-Math.sin(a)*cx+Math.cos(a)*cz),y:y+s*cy,w:w*s,h:h*s,d:d*s,a,kind:c.kind,id});}}
add('courtyard-gate',0,48);add('courtyard-gate',0,-57,0,0.85);
for(let x of [-8,-12,-16,-20,-24,8,12,16,20,24])add('dry-stone-wall',x,48);
for(let z of [4,17,30,41]){add('stone-cottage',-13,z,Math.PI/2,1);add('stone-cottage',13,z,-Math.PI/2,1);}
for(let z of [5,33]){add('stone-cottage',-25,z,0,0.95);add('stone-cottage',25,z,Math.PI,0.95);}
add('wayfinder-monument',-6,13);add('wayfinder-monument',7,23,0,.75);
for(let x of [-25,-21,-17,17,21,25])add('dry-stone-wall',x,-2);
add('timber-bridge',0,-12);add('stone-stair',24,-2,0,1);add('wayfinder-monument',24,-7,0,.65,1.7);
for(let z of [-63.7,-70.4])add('labyrinth-corridor',0,z,0,1);
for(let x of [-10,-6,6,10])add('dry-stone-wall',x,-58);
for(let i=0;i<85;i++){let x=(rnd()-.5)*110,z=60-rnd()*145;if(Math.abs(x)<(z>0?32:7))continue;if(z>-17&&z<-7)continue;if(z<-30&&z>-44&&Math.abs(x)<21)continue;add('old-wood-tree',x,z,rnd()*6.28,.75+rnd()*.55)}
for(let x of [-32,32])for(let z of [10,26,43])add('old-wood-tree',x,z,rnd()*6.28,1.1);
for(let i=0;i<115;i++){let x=(rnd()-.5)*39,z=-29-rnd()*20;if(Math.abs(x)<3.2)continue;add('blueflower-clump',x,z,rnd()*6.28,.9+rnd()*.5)}
for(let i=0;i<36;i++){let x=(rnd()-.5)*90,z=-20-rnd()*56;if(Math.abs(x)<8)continue;add('mossy-boulders',x,z,rnd()*6.28,.65+rnd()*.5)}
for(let z of [8,22,35,44])for(let x of [-5,5])add('blueflower-clump',x,z,rnd()*6.28,.8);
for(let x of [-9,9]){add('old-wood-tree',x,-22,0,1);add('mossy-boulders',x,-17,.4,.8)}
// Creek separated from road; hard banks keep player on walkable surface.
function boundary(x,z,w,d){colliders.push({x,z,y:.6,w,d,h:2,a:0,kind:'solid',id:'boundary'})}
boundary(-32,-12,59,5.1);boundary(32,-12,59,5.1);
boundary(-57,0,1,172);boundary(57,0,1,172);boundary(0,64,115,1);boundary(0,-80,115,1);
window.WORLD={instances,colliders,landmarks,roads,bounds:{minX:-56,maxX:56,minZ:-79,maxZ:63},spawn:{x:0,z:57,y:0,yaw:0}};
})();
