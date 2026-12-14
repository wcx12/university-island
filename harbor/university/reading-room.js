import * as THREE from 'three';

// A single small sheet bakes light into the room and the door glass. Each
// recess needs only two triangles, no transparent sorting or scene lights.
let lit;
function readingLight() {
  if(lit) return lit;
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=128;
  const c=sheet.getContext('2d');
  const pool=c.createRadialGradient(40,83,1,40,83,32);
  pool.addColorStop(0,'#f9b860'); pool.addColorStop(.48,'#987c51');
  pool.addColorStop(1,'#344846');
  c.fillStyle=pool; c.fillRect(0,0,64,128);
  const sky=c.createLinearGradient(94,0,120,118);
  sky.addColorStop(0,'#849e8e'); sky.addColorStop(.35,'#628578');
  sky.addColorStop(.36,'#6d8d7f'); sky.addColorStop(1,'#325152');
  c.fillStyle=sky; c.fillRect(64,0,64,128);
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;
  lit=new THREE.MeshBasicMaterial({map});
  return lit;
}
function placeLight(group,x,y,z,doorPane) {
  const geometry=doorPane ? new THREE.PlaneGeometry(.45,1.07) : new THREE.PlaneGeometry(1.24,2.24);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setX(i,(doorPane ? .51 : .01)+.48*uv.getX(i));
  const plane=new THREE.Mesh(geometry,readingLight());
  plane.position.set(x,y,z);
  group.add(plane);
}

const brass='#dfad59', walnut='#aa7953', pine='#2e5d55';
const milkGlass=new THREE.MeshBasicMaterial({color:'#ffe5a3'});

export function libraryBay(kit,g,x,i) {
  const {box,cyl}=kit;
  if(i%2===0) {
    const covers=['#c16745','#77a7a1','#bd8e56','#ac614c','#ddc591','#5a7d7b'];
    box(g,x,2.19,-.67,1.24,2.24,.07,'#495853');
    for(let row=0;row<2;row++) {
      const shelf=1.42+row*.66;
      box(g,x,shelf,-.44,.98,.07,.30,walnut);
      for(let j=0;j<6;j++) {
        const h=.30+((row+j+i)%3)*.069;
        const bx=x-.38+j*.15, by=shelf+.035;
        box(g,bx,by+h/2,-.45,.124,h,.20,covers[(j+i+row)%6]);
        box(g,bx,by+(j%2?h-.08:.075),-.345,.122,.031,.015,'#ecc587');
      }
    }
    return;
  }

  placeLight(g,x,2.19,-.636,false);
  box(g,x,1.59,-.39,.97,.09,.43,walnut);
  // A brass banker's lamp, an open book and a cloth bookmark. The light
  // and the two halves of the book sit either side of the central sash.
  const lx=x+.17, bx=x-.215, z=-.43;
  cyl(g,lx,1.66,z,.086,.115,.048,brass,8);
  cyl(g,lx,1.85,z,.018,.026,.36,'#775c35',8);
  const glow=cyl(g,lx,1.985,z,.155,.163,.052,'#fff0b8',8);
  glow.material=milkGlass;
  glow.castShadow=glow.receiveShadow=false;
  cyl(g,lx,2.02,z,.188,.19,.027,brass,8);
  cyl(g,lx,2.087,z,.088,.184,.116,'#44977a',8);
  cyl(g,lx,2.159,z,.023,.042,.039,brass,8);
  for(const side of [-1,1]) {
    box(g,bx+side*.086,1.661,-.354,.186,.025,.286,i===3?'#b95235':pine).rotation.z=side*.22;
    box(g,bx+side*.082,1.693,-.354,.168,.047,.256,'#fff1cb').rotation.z=side*.22;
  }
  box(g,bx,1.69,-.294,.029,.012,.245,'#be4939');
}

export function libraryDoor(kit,g,x) {
  const {box,beam}=kit;
  // Keep the fanlight below the portico soffit. A semicircular window
  // shares the brass radial pattern of the larger reading-room arches.
  const y=2.27, r=.61, z=.733;
  const fan=new THREE.Mesh(new THREE.CircleGeometry(r,20,0,Math.PI),milkGlass);
  fan.position.set(x,y,z); g.add(fan);
  box(g,x,y,z+.022,1.31,.063,.054,pine);
  for(let i=1;i<=5;i++) {
    const a=i*Math.PI/6;
    beam(g,[x,y,z+.012],[x+r*Math.cos(a),y+r*Math.sin(a),z+.012],.021,pine);
  }
  for(const side of [-1,1]) {
    const cx=x+side*.35;
    box(g,cx,.89,.744,.46,.40,.043,'#52776c');
    box(g,cx,1.695,.739,.51,1.13,.048,'#a88c5f');
    placeLight(g,cx,1.695,.766,true);
    box(g,cx,1.87,.78,.47,.036,.035,pine);
    const grip=x+side*.146;
    box(g,grip,1.405,.766,.071,.47,.06,'#93693c');
    box(g,grip,1.405,.835,.046,.32,.048,brass);
    for(const cy of [1.266,1.544]) box(g,grip,cy,.799,.047,.04,.083,brass);
  }
  box(g,x,1.37,.74,.04,1.78,.035,'#b7955d');
}
