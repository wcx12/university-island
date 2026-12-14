import * as THREE from 'three';

const pine='#375b54', brass='#d2a461', trim='#7b9b8d';
const milkGlass=new THREE.MeshBasicMaterial({color:'#ffe4a1'});
// The left notice and the freestanding model depict the very same graph.
export const graphEdges=[[0,1],[0,4],[0,5],[1,2],[1,5],[2,3],[2,4],[3,4],[3,5],[4,5]];

function noticePrints() {
  const sheet=document.createElement('canvas');
  sheet.width=384; sheet.height=288;
  const c=sheet.getContext('2d');
  c.fillStyle='#fff0c5'; c.fillRect(0,0,192,288);
  c.fillStyle='#a6d1bc'; c.fillRect(192,0,192,288);
  c.fillStyle=c.strokeStyle='#21443e';
  c.textAlign='center';
  c.font='bold 50px "Microsoft YaHei", sans-serif';
  c.fillText('图 论',96,83); c.fillText('自 习',288,83);
  c.font='bold 29px "Microsoft YaHei", sans-serif';
  c.fillText('Σ d(v) = 2|E|',96,262,159); c.fillText('请轻声',288,262);
  const points=[[29,199],[54,141],[99,108],[160,171],[110,150],[101,211]];
  c.lineWidth=5;
  for(const [a,b] of graphEdges) {
    c.beginPath(); c.moveTo(...points[a]); c.lineTo(...points[b]); c.stroke();
  }
  points.forEach(([x,y],i)=>{
    c.fillStyle=i%2?'#b64f2c':'#22564b';
    c.beginPath(); c.arc(x,y,10,0,2*Math.PI); c.fill();
  });
  for(const side of [-1,1]) {
    c.beginPath(); c.moveTo(288,128);
    c.quadraticCurveTo(288+side*26,107,288+side*62,114);
    c.lineTo(288+side*62,190);
    c.quadraticCurveTo(288+side*26,183,288,204);
    c.closePath(); c.fillStyle='#fff3cc'; c.fill(); c.stroke();
  }
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  return new THREE.MeshBasicMaterial({map});
}

// A real pair of stile-and-rail leaves, with a clear view through the upper
// panes to the stair. The rails line up with the two fixed side lights.
function teachingDoors({box},hall) {
  box(hall,0,2.82,.81,3.2,.14,.22,'#edd5a9');
  box(hall,0,2.35,.83,3.18,.08,.15,pine);
  box(hall,0,1.095,.83,3.18,.092,.15,pine);
  for(const side of [-1,1]) {
    box(hall,side*.86,1.58,.82,.12,2.43,.16,'#efd9ae');
    box(hall,side*1.22,.71,.83,.60,.68,.10,pine);
    box(hall,side*1.50,1.57,.81,.084,2.42,.13,pine);
    box(hall,side*.43,.71,.84,.78,.68,.10,pine);
    box(hall,side*.43,.78,.902,.62,.37,.043,'#51746a');
    box(hall,side*.082,1.57,.84,.143,2.42,.14,pine);
    box(hall,side*.765,1.70,.84,.064,1.22,.14,pine);
    box(hall,side*.43,2.55,.83,.044,.37,.09,trim);
    box(hall,side*.445,2.083,.85,.63,.042,.08,trim);
    // Both ends of the handle connect to the same central stile.
    box(hall,side*.103,1.48,1.002,.044,.40,.052,brass);
    for(const y of [1.30,1.66]) box(hall,side*.103,y,.949,.048,.046,.112,brass);
  }

  // Notices pinned just inside the side windows, clear of the two exhibits.
  const prints=noticePrints();
  for(const side of [-1,1]) {
    const x=side*1.21;
    box(hall,x,1.61,.784,.60,.94,.055,'#b58355');
    box(hall,x,1.61,.821,.527,.865,.032,pine);
    const page=new THREE.PlaneGeometry(.446,.677), uv=page.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setX(i,.01+(side===1?.5:0)+.48*uv.getX(i));
    const notice=new THREE.Mesh(page,prints);
    notice.position.set(x,1.61,.851);
    notice.rotation.z=side*.048;
    hall.add(notice);
    box(hall,x,1.899,.855,.045,.039,.029,'#cb5437');
  }
}

function lantern({box,cyl,beam},hall,side,z) {
  const x=side*2.10, iron='#36584f';
  beam(hall,[side*1.84,2.30,z],[x,2.60,z+.32],.034,iron);
  cyl(hall,x,2.56,z+.32,.037,.037,.14,iron,8);
  cyl(hall,x,2.48,z+.32,.06,.20,.13,iron,8);
  cyl(hall,x,2.25,z+.32,.14,.123,.32,'#edc888',8).material=milkGlass;
  for(const a of [-1,1]) for(const b of [-1,1]) {
    box(hall,x+a*.095,2.25,z+.32+b*.095,.026,.34,.026,iron);
  }
  cyl(hall,x,2.087,z+.32,.163,.11,.07,iron,8);
  cyl(hall,x,2.023,z+.32,.048,.027,.07,brass,8);
}

// The porch faces the graph and the chalkboard. Heritage-style carved bays
// share an open pavement with those existing teaching exhibits.
export function teachingPortico(kit,hall) {
  const buff='#e5c79a', light='#f5deaf', brick='#955744';
  teachingDoors(kit,hall);
  for(const [i,cx] of [-4.51,0,4.51].entries()) {
    const half=i===1?1.70:1.90, y=i===1?2.55:2.36, height=i===1?1.77:1.50;
    const depth=.26,z=1.88;
    for(const side of [-1,1]) {
      const x=cx+side*(half+.13);
      kit.block(hall,x,z,.18,.18);
      kit.box(hall,x,1.34,z,.27,2.04,depth,brick);
      kit.box(hall,x,.52,z,.44,.32,.42,buff);
      kit.box(hall,x,y-.09,z,.42,.18,.42,light);
      kit.box(hall,x,y*.52+.13,z+.16,.102,y-.65,.07,buff);
    }
    const count=13;
    for(let n=0;n<count;n++) {
      const f=n*Math.PI/count+.007,t=(n+1)*Math.PI/count-.007;
      const key=n===6, band=key?.39:.26;
      const shape=new THREE.Shape();
      for(const [a,b,p,first] of [[half,height,f,true],[half,height,t,false],[half+band,height+band,t,false],[half+band,height+band,f,false]]) {
        const x=cx+a*Math.cos(p),v=y+b*Math.sin(p);
        if(first) shape.moveTo(x,v);else shape.lineTo(x,v);
      }
      shape.closePath();
      const voussoir=new THREE.ExtrudeGeometry(shape,{depth:depth+(key?.09:0),bevelEnabled:false,curveSegments:1});
      kit.solid(hall,voussoir,n%3===1?light:buff,0,0,z-depth/2);
    }
    if(i===1) for(const side of [-1,1]) lantern(kit,hall,side,z);
  }
}
