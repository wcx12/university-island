import {graphRoutes} from './graph-walk.js';
import {drawPrintSlip} from './campus-post-art.js';
import * as THREE from 'three';

const enamel='#345e59', frame='#334943', ivory='#f4e7cb', brass='#e9b765';
const font='"Microsoft YaHei","PingFang SC",Arial,sans-serif';

function cabinet(scene,plot,heightAt,name) {
  const group=new THREE.Group(), blocks=[];
  group.name=name;
  group.position.set(plot.x,heightAt(plot.x,plot.z),plot.z);
  group.rotation.y=plot.yaw;
  scene.add(group);
  function box(x,y,z,w,h,d,color,pitch=0) { blocks.push({x,y,z,w,h,d,color,pitch}); }
  function assemble() {
    const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial({roughness:.83}),blocks.length);
    const pose=new THREE.Object3D(), color=new THREE.Color();
    blocks.forEach((b,i)=>{
      pose.position.set(b.x,b.y,b.z); pose.scale.set(b.w,b.h,b.d);
      pose.rotation.x=b.pitch; pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix); mesh.setColorAt(i,color.set(b.color));
    });
    mesh.castShadow=mesh.receiveShadow=true; group.add(mesh);
  }
  return {group,box,assemble};
}

function lettering(g,text,x,y,size,col,maxWidth,weight=650) {
  g.fillStyle=col; g.font=weight+' '+size+'px '+font;
  g.fillText(text,x,y,maxWidth);
}

function printedSurface(width,height,geometry) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  const material=new THREE.MeshStandardMaterial({map,roughness:.86,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);
  return {mesh,paint(draw) {
    const g=canvas.getContext('2d');
    g.save(); draw(g); g.restore(); map.needsUpdate=true;
  }};
}

const rows=[
  ['home','小窝','Home','#e2ad68'],
  ['lake','北湖','North Lake','#8fc5bd'],
  ['food','去吃饭','Dinner','#e39876'],
  ['center','学创中心','Innovation Center','#bbcb8b'],
];

function fork(scene,plot,heightAt,zh) {
  const {group,box,assemble}=cabinet(scene,plot,heightAt,'Campus gate · enamel route selector');
  box(0,.075,0,.54,.15,.54,'#b3a58b');
  box(0,.22,0,.31,.18,.31,'#7e8272');
  box(0,.65,0,.14,.96,.14,frame);
  box(0,1.74,0,1.48,1.25,.125,enamel);
  box(0,2.39,0,1.57,.085,.21,ivory);
  box(0,1.11,0,1.52,.075,.20,ivory);
  for (const x of [-.742,.742]) box(x,1.75,0,.048,1.23,.17,'#98a395');
  for (const y of [1.35,2.15]) box(0,y,-.091,.62,.06,.06,frame);
  assemble();
  const panel=printedSurface(384,320,new THREE.PlaneGeometry(1.44,1.185));
  panel.mesh.position.set(0,1.75,.065); group.add(panel.mesh);
  // A matching face on the far side reads correctly on the way home as well.
  const reverse=panel.mesh.clone();
  reverse.position.z=-.066; reverse.rotation.y=Math.PI; group.add(reverse);
  let current=null;
  function select(key) {
    if (key===current) return;
    current=key;
    panel.paint(g=>{
      g.fillStyle=enamel; g.fillRect(0,0,384,320);
      lettering(g,zh?'校门岔路':'GATE JUNCTION',18,40,27,ivory,349,700);
      g.fillStyle='#8ca89b'; g.fillRect(17,54,350,2);
      rows.forEach(([id,cn,en,color],i)=>{
        const y=67+i*60;
        if (id===key) {
          g.fillStyle='#f3d495'; g.fillRect(12,y,360,56);
          g.fillStyle=frame; g.beginPath();g.moveTo(333,y+17);g.lineTo(349,y+28);g.lineTo(333,y+39);g.fill();
        }
        g.fillStyle=color;g.beginPath();g.arc(34,y+28,9,0,Math.PI*2);g.fill();
        lettering(g,zh?cn:en,57,y+38,zh?30:26,id===key?frame:ivory,265);
      });
    });
  }
  select('');
  return {group,select};
}

function printerBooth(scene,plot,heightAt,zh) {
  const {group,box,assemble}=cabinet(scene,plot,heightAt,'Gate lane · sheltered printing counter');
  box(0,.07,-.04,2.17,.14,1.17,'#aeaa98');
  box(0,.56,-.12,1.91,.90,.82,enamel);
  box(0,.57,.303,1.78,.67,.035,'#517567');
  for (const x of [-.43,.43]) {
    box(x,.56,.327,.77,.55,.024,'#6a8776');
    box(x*.34,.75,.35,.14,.034,.055,brass);
  }
  box(0,1.04,-.04,2.17,.095,1.12,'#c49b71');
  for (const x of [-.96,.96]) box(x,1.68,-.46,.073,1.30,.08,frame);
  box(0,1.67,-.48,1.93,1.12,.065,'#bdc3a8');
  // The broad folded canopy and its hanging striped hem make the kiosk legible from the road.
  box(0,2.33,0,2.32,.12,1.55,'#d4a15e',.065);
  for (let i=0;i<9;i++) box((i-4)*.254,2.21,.735,.254,.19,.058,i%2?'#f1dab0':'#b56c49');
  box(0,2.49,.57,1.75,.36,.067,enamel);
  box(-.08,1.285,.018,1.24,.38,.78,'#e5d7b8');
  box(-.08,1.497,-.048,1.30,.065,.75,frame);
  box(-.08,1.547,-.062,1.14,.036,.58,'#80918b');
  box(-.08,1.583,-.077,1.19,.047,.61,'#e5ddc8');
  box(-.23,1.276,.42,.81,.098,.043,frame);
  box(-.23,1.219,.475,.86,.025,.23,'#8e978a');
  box(.441,1.397,.379,.126,.071,.048,'#598a76');
  for (let j=0;j<3;j++) box(.46,1.21+j*.047,.415,.12,.012,.02,'#a7a58e');
  // A stack on the side shows the difference between the paper tray and the output slot.
  box(.78,1.108,.038,.32,.04,.47,'#766656');
  for (let i=0;i<3;i++) box(.78+i*.008,1.143+i*.031,.027,.306,.025,.423,i===2?ivory:'#d5c9ae');
  assemble();
  const banner=printedSurface(512,100,new THREE.PlaneGeometry(1.68,.312));
  banner.mesh.position.set(0,2.49,.609); group.add(banner.mesh);
  banner.paint(g=>{
    g.fillStyle=enamel;g.fillRect(0,0,512,100);
    g.strokeStyle=brass;g.lineWidth=5;
    g.strokeRect(34,21,40,43);g.strokeRect(45,32,40,43);
    lettering(g,zh?'路边打印亭':'PRINT KIOSK',107,69,52,ivory,371,710);
  });
  return group;
}

// Reveal the sheet a strip at a time. It leaves the roller flat and curls down under its own weight.
const segments=10;
function stock() {
  const positions=new THREE.Float32BufferAttribute(new Float32Array(6*(segments+1)),3);
  const uvs=new THREE.Float32BufferAttribute(new Float32Array(4*(segments+1)),2);
  const indices=[];
  for(let i=0;i<segments;i++) {
    const n=i*2; indices.push(n,n+2,n+1,n+1,n+2,n+3);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',positions);geo.setAttribute('uv',uvs);geo.setIndex(indices);
  function feed(amount) {
    for(let row=0;row<=segments;row++) {
      const distance=amount*row/segments;
      const angle=Math.max(0,(distance-.22)/.78)*1.32;
      const depth=distance<.22 ? .70*distance : .154+.415*Math.sin(angle);
      const y=-.415*(1-Math.cos(angle));
      for (let side=0;side<2;side++) {
        const index=row*2+side;
        positions.setXYZ(index,side ? .270 : -.270,y,depth);
        uvs.setXY(index,side,amount-distance);
      }
    }
    positions.needsUpdate=uvs.needsUpdate=true;
    geo.computeVertexNormals(); geo.computeBoundingSphere();
  }
  feed(1);
  return {geo,feed};
}

function drawSlip(g,kind,zh,turn,path) {
  g.fillStyle='#fff0d0';g.fillRect(0,0,224,288);
  g.fillStyle=enamel;g.fillRect(12,15,200,5);
  lettering(g,kind==='graph'?(zh?'图论草稿':'Graph sketch'):(zh?'路口票根':'Route slip'),17,53,26,frame,189);
  const pts=kind==='graph'?[[39,181],[43,98],[121,147],[188,147]]:
    [[25,190],[75,183],[104,133],[158,126],[191,91]];
  const lines=kind==='graph'?[[0,1],[1,2],[0,2],[2,3]]:[[0,1],[1,2],[2,3],[3,4]];
  g.strokeStyle=enamel;g.lineWidth=4;g.lineCap='round';
  for(const [a,b] of lines) {
    g.beginPath();g.moveTo(...pts[a]);g.lineTo(...pts[b]);g.stroke();
  }
  const annotated=kind==='graph' && graphRoutes.includes(path);
  if (annotated) {
    g.lineWidth=6;g.strokeStyle='#b6653e';
    g.beginPath();
    Array.from(path).forEach((letter,i)=>{
      const [x,y]=pts['ABCD'.indexOf(letter)];
      if(i===0) g.moveTo(x,y); else g.lineTo(x,y);
    });
    g.stroke();g.lineWidth=4;g.strokeStyle=enamel;
  }
  for (const [index,[x,y]] of pts.entries()) {
    g.fillStyle='#fff0d0';g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.fill();g.stroke();
    if(kind==='graph') lettering(g,'ABCD'[index],x-7,y+(index===1?-12:27),18,frame,24);
  }
  g.setLineDash([5,5]);g.lineWidth=2;g.beginPath();g.moveTo(14,229);g.lineTo(210,229);g.stroke();
  const dest=rows.find(([id])=>id===turn);
  const footer=annotated ? Array.from(path).join(' → ') :
    kind==='route' && dest ? dest[zh?1:2] : zh?'路边打印亭':'Gate print kiosk';
  lettering(g,footer,17,261,20,'#946846',188);
}

export function createLaneArt(scene,lang,plots,heightAt=()=>0) {
  const zh=lang==='zh', sign=fork(scene,plots.gate,heightAt,zh);
  const printer=printerBooth(scene,plots.kiosk,heightAt,zh);
  const {geo,feed}=stock(), slip=printedSurface(224,288,geo);
  const paper=slip.mesh;
  paper.position.set(-.23,1.269,.45); paper.visible=false; printer.add(paper);
  let turn='', printed='', progress=0,negative=null;
  function select(key) {
    if (turn===key) return;
    turn=key;sign.select(key);
  }
  return {sign:sign.group,printer,paper,select,
    showPrint(kind,amount,path='',photo=null) {
      paper.visible=amount>0;
      if (!paper.visible) {progress=0;printed='';negative=null;return;}
      // Ink is fixed once the roller starts. Future changes at the sign or chalkboard
      // only affect the next copy that the player orders.
      if (kind!==printed || amount<progress || (photo && negative!==photo.picture)) {
        printed=kind;negative=photo?.picture;
        if(photo)slip.paint(g=>drawPrintSlip(g,photo.item,photo.record,negative,lang));
        else slip.paint(g=>drawSlip(g,kind,zh,turn,path));
      }
      if (amount!==progress) {progress=amount;feed(amount);}
    },
    dispose() {
      const mats=new Set(), geos=new Set(), maps=new Set();
      for (const object of [sign.group,printer]) {
        object.removeFromParent();
        object.traverse(node=>{
          if(!node.isMesh) return;
          geos.add(node.geometry); mats.add(node.material);
          if(node.material.map) maps.add(node.material.map);
          if(node.isInstancedMesh) node.dispose();
        });
      }
      for(const item of [...maps,...geos,...mats]) item.dispose();
    },
  };
}
