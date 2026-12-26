import * as THREE from 'three';

// Letterpress bands and paper labels live on one clothbound-spine atlas.
// Shelf positions and the opening to the shop stay in the surveyed facade.
const bindings=new WeakMap();
function makeBindings(){
  const atlas=document.createElement('canvas');
  atlas.width=512;atlas.height=256;
  const g=atlas.getContext('2d');
  const palette=['#a8563f','#d8b469','#6e9185','#c9beb0','#48636a','#ad7853',
    '#748451','#d8c9a7','#5f7188','#8d5342','#537172','#ae8a42'];
  let seed=7742;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<24;i++){
    const x=i%12*42,y=i<12?0:128;
    g.fillStyle=palette[(i*7+Math.floor(i/12))%12];
    g.fillRect(x,y,42,128);
    const edge=g.createLinearGradient(x,y,x+42,y);
    for(const [f,tint] of [[0,'#231e2380'],[.19,'#f3e4cc26'],[.49,'#fff0d825'],[.83,'#211c1511'],[1,'#211f1bd0']]){
      edge.addColorStop(f,tint);
    }
    g.fillStyle=edge;g.fillRect(x,y,42,128);
    g.fillStyle=i%2?'#f2e8cb':'#3c4948';
    for(const t of [9,14,103])g.fillRect(x+5,y+t,32,2);
    for(let j=0;j<3+i%4;j++)g.fillRect(x+12+rand()*2,y+31+j*8,7+Math.floor(rand()*13),3);
    g.fillStyle='#ecdfc0';g.fillRect(x+9,y+108,24,13);
    g.fillStyle='#473725';g.fillRect(x+13,y+111,16,3);
    g.fillRect(x+13,y+116,11,2);
    const shadow=g.createLinearGradient(x,y,x,y+128);
    shadow.addColorStop(0,'#1c22277d');shadow.addColorStop(.27,'#1c222700');
    shadow.addColorStop(.76,'#1c222700');shadow.addColorStop(1,'#16171970');
    g.fillStyle=shadow;g.fillRect(x,y,42,128);
  }
  // Eight spare pixels run down the atlas edge. Read this strip across the
  // book on the two cut faces, so the spine label ends at the binding.
  g.fillStyle='#ead8b4';g.fillRect(504,0,8,256);
  for(let j=0;j<8;j++){
    const y=j*32;
    g.fillStyle=j%2?'#ded0af':'#e5d7ba';g.fillRect(504,y,8,32);
    g.fillStyle='#b9a882';g.fillRect(504,y+4,8,1);
    g.fillStyle='#fff0cf';g.fillRect(504,y+15,8,2);
  }
  const map=new THREE.CanvasTexture(atlas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const mat=new THREE.MeshStandardMaterial({map,roughness:1});
  const covers=Array.from({length:24},(_,i)=>{
    const geo=new THREE.BoxGeometry();
    const {uv}=geo.attributes;
    for(let j=0;j<uv.count;j++){
      const x=uv.getX(j),y=uv.getY(j),face=Math.floor(j/4);
      if(face===2||face===3)uv.setXY(j,(506+4*y)/512,.06+.88*x);
      else{
        const across=face<2 ? 4+4*x : 2+38*x;
        uv.setXY(j,(i%12*42+across)/512,(i<12 ? .5 : 0)+.01+.48*y);
      }
    }
    return geo;
  });
  return {covers,mat,firstSeed:seed};
}

// Scenery and landmarks are built by different kits on the same page.
// Share the 24 covers but keep the two shelf layouts independent.
export function shopShelves(){
  if(!bindings.has(document))bindings.set(document,makeBindings());
  const {covers,mat,firstSeed}=bindings.get(document);
  let seed=firstSeed;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  return (parent,x,y)=>{
    let cursor=x-.87;
    while(cursor<x+.78){
      const w=.063+rand()*.104,h=.24+rand()*.17;
      const book=new THREE.Mesh(covers[Math.floor(rand()*covers.length)],mat);
      book.position.set(cursor+w/2,y+h/2,.34+.023*rand());
      book.scale.set(w,h,.263);
      book.rotation.z=(rand()-.5)*.07;
      book.castShadow=book.receiveShadow=true;
      parent.add(book);
      cursor+=w+.006+rand()*.013;
    }
  };
}

// One folded sheet across the opening. Stitched stripes bend over the front
// and end in a scalloped hem, with a deeper colour in the returning fold.
export function bookshopAwning(parent){
  const p=[],colors=[],uv=[],indices=[];
  const green=new THREE.Color('#537d67'),cream=new THREE.Color('#e7dbb7');
  for(let stripe=-17;stripe<=17;stripe++){
    const tint=Math.abs(stripe)%2?cream:green;
    for(let j=0;j<=6;j++){
      const s=j/6,x=(stripe+s-.5)*.434,fold=Math.sin(s*Math.PI);
      const bottom=2.525-.071*fold+.009*Math.cos(stripe*7);
      const formed=[[.05,3.056,1],[1.36,2.825+.021*fold,.99],[2.206,2.698,.95],
        [2.239,2.656,.78],[2.245+.018*fold,bottom+.038,1],[2.238+.018*fold,bottom,.84]];
      for(const [k,[z,y,shade]] of formed.entries()){
        const i=p.length/3,value=shade*(.87+.18*fold);
        p.push(x,y,z);colors.push(tint.r*value,tint.g*value,tint.b*value);
        uv.push(x,y+z);
        if(j && k){
          const a=i-formed.length;
          indices.push(a-1,i,a,a-1,i-1,i);
        }
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const sheet=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));
  sheet.name='Campus bookshop · canvas awning';sheet.castShadow=sheet.receiveShadow=true;
  parent.add(sheet);
}
