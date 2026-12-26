import * as THREE from 'three';
import {halls} from './campus-plots.js';
import {letters,findPrint,textFor} from './campus-post-data.js';
import {loadPrint,drawStamp} from './campus-post-art.js';

const shop=halls.find(h=>h.name==='Campus bookshop');
// The board hangs on the three stone piers beside the folding doors.
// It adds no ground collider and leaves the return aisle clear.
export const boardSite={
  id:'bookshop-post',site:'books',x:shop.x+2.27,z:shop.z+shop.d/2+2.38,
  pinX:shop.x+2.36,pinZ:shop.z+shop.d/2+.758,
  radius:1.41,pinRange:12,postAction:true,
};

function boardFrame(){
  const frame=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.98}),5);
  const pieces=[
    [0,0,-.036,1.11,1.5,.07,'#70523b'],
    [-.537,0,.006,.052,1.48,.08,'#93694e'],[.537,0,.006,.052,1.48,.08,'#86634b'],
    [0,-.738,.02,1.132,.061,.108,'#8b6347'],[0,.738,.02,1.132,.063,.108,'#a67954'],
  ];
  const dummy=new THREE.Object3D();
  pieces.forEach(([x,y,z,w,h,d,tint],i)=>{
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
    frame.setMatrixAt(i,dummy.matrix);frame.setColorAt(i,new THREE.Color(tint));
  });
  frame.castShadow=frame.receiveShadow=true;
  return frame;
}

function letter(g,text,x,y,size,maxWidth,ink){
  g.fillStyle=ink;g.font='700 '+size+'px Georgia, "Songti SC", SimSun, serif';
  g.fillText(text,x,y,maxWidth);
}
function ground(g,lang){
  const t=textFor(lang);
  g.fillStyle='#bd936a';g.fillRect(0,0,512,704);
  let seed=556;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<18000;i++){
    g.fillStyle=rand()<.5?'#72503649':'#f3ddab36';
    g.fillRect(512*rand(),704*rand(),3+4*rand(),.6+rand()*3);
  }
  const shadow=g.createLinearGradient(0,0,0,704);
  shadow.addColorStop(0,'#3c23197d');shadow.addColorStop(.085,'#3c231900');
  shadow.addColorStop(.95,'#3c231900');shadow.addColorStop(1,'#3c231970');
  g.fillStyle=shadow;g.fillRect(0,0,512,704);
  g.fillStyle='#254539';g.fillRect(24,19,464,89);
  letter(g,t(['留一张给我','Save me a print']),51,80,50,408,'#ffe9ba');
}
function card(g,index,data,photo,lang){
  const {item,record}=data,t=textFor(lang),x=index===1?258:249,y=210+index*176;
  g.save();g.translate(x,y);g.rotate([-.051,.055,-.026][index]);
  g.fillStyle='#48332759';g.fillRect(-191,-64,398,155);
  g.fillStyle='#fff4d7';g.fillRect(-197,-73,394,149);
  g.fillStyle='#476554';g.fillRect(-185,-61,164,123);
  if(photo){
    const {image,frame:[l,v,w,h]}=photo;
    const width=image.naturalWidth*w,height=image.naturalHeight*h;
    const scale=Math.min(164/width,123/height);
    g.drawImage(image,l*image.naturalWidth,v*image.naturalHeight,width,height,
      -103-width*scale/2,.5-height*scale/2,width*scale,height*scale);
  }else drawStamp(g,item.id,-153,-48,99,'#eeddaf');
  letter(g,lang==='zh'?['狼二夏','十一号','钟星宇'][index]:t(item.letter.name),0,-18,31,180,'#2e4237');
  for(const [j,w] of [168,130,95].entries()){
    g.fillStyle='#ad9977';g.fillRect(0,7+j*18,w,4);
  }
  if(record?.step==='printed')drawStamp(g,item.id,118,0,75);
  for(const [dx,dy,r,ink] of [[2,-53,11,'#5933228c'],[0,-58,10,'#963b28'],[-3,-61,3,'#f4b27e']]){
    g.fillStyle=ink;g.beginPath();g.arc(dx,dy,r,0,Math.PI*2);g.fill();
  }
  g.restore();
}

export function createBookshopBoard({scene,world,lang,post}){
  const t=textFor(lang);
  const group=new THREE.Group();group.name='Campus bookshop · notes by the door';
  group.visible=false;
  group.position.set(boardSite.pinX,(world.heightAt?.(boardSite.pinX,boardSite.pinZ)||0)+1.49,boardSite.pinZ);
  const trim=boardFrame();group.add(trim);scene.add(group);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=704;
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const notes=new THREE.Mesh(new THREE.PlaneGeometry(1.031,1.42),
    new THREE.MeshStandardMaterial({map,roughness:1,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.085}));
  notes.position.z=.006;notes.receiveShadow=true;
  group.add(notes);
  const g=canvas.getContext('2d');
  let dirty=true,version=0,faceCount=0;
  function repaint(){
    dirty=false;
    const state=post.save.get(),token=++version;
    const cards=letters.map(letter=>{
      const item=letter.subjects.find(s=>s.id===state.pin)||
        letter.subjects.find(s=>state.entries[s.id]?.step==='printed')||letter.subjects[0];
      return {item:findPrint(item.id),record:state.entries[item.id]};
    });
    const draw=photos=>{
      ground(g,lang);
      cards.forEach((data,i)=>card(g,i,data,photos?.[i],lang));
      map.needsUpdate=true;
    };
    draw();
    Promise.all(cards.map(({item,record})=>loadPrint(item,record?.step==='printed'?record:null).catch(()=>null)))
      .then(photos=>{if(token===version)draw(photos);});
  }
  function changed(state){
    faceCount=letters.filter(l=>l.subjects.some(s=>state.entries[s.id]?.step==='printed')).length;
    dirty=true;
  }
  changed(post.save.get());
  const stop=post.save.subscribe(changed);
  const action={...boardSite,mesh:notes,pinY:group.position.y+.83,fieldUI:'bookshop',
    title:t(['书店留言板','Bookshop board']),
    label:t(['读朋友的便条','Read the notes']),act:post.open,
    hint:t(['去拍照，或在书店翻底片。','Take a photo or find a negative.'])};
  return {
    interactions:()=>[{...action,meta:t(['收到回信 ','Replies '])+faceCount+' / 3'}],
    update(elapsed,dt,player){
      group.visible=player.active && Math.hypot(player.x-boardSite.x,player.z-boardSite.z)<36;
      if(group.visible && dirty)repaint();
    },
    dispose(){
      stop();version++;group.removeFromParent();
      for(const mesh of [trim,notes]){mesh.geometry.dispose();mesh.material.dispose();}
      trim.dispose();map.dispose();
    },
  };
}
