import * as THREE from 'three';

const leavesMaterial=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.77});
const treeTones=['#43573b','#62734c','#667d56','#71815b','#849564','#94a476'];
const vineTones=['#34452b','#435731','#50683a','#5c703c','#778749','#879850'];

function randomAt(x,z) {
  let seed=Math.imul(Math.round(x*893),1580030173)^Math.imul(Math.round(z*997),1073676287)^3439973;
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

// A folded midrib catches sidelight even in the fine hanging sprigs.  All
// the blades in one planting bed share a geometry and a single material.
function leafSpray(palette) {
  const positions=[], colors=[], indices=[];
  const tones=palette.map(hex=>new THREE.Color(hex));
  function leaf(x,y,z,yaw,pitch,length,width,roll,tone) {
    const dx=Math.cos(yaw),dz=Math.sin(yaw),reach=Math.cos(pitch)*length,rise=Math.sin(pitch)*length;
    const cx=x+dx*reach*.48,cy=y+rise*.48,cz=z+dz*reach*.48;
    const sx=-dz*width*Math.cos(roll),sz=dx*width*Math.cos(roll),sy=width*Math.sin(roll);
    const at=positions.length/3,color=tones[tone];
    positions.push(x,y,z, cx+sx,cy+sy,cz+sz, cx,cy+width*.29,cz,
      cx-sx,cy-sy,cz-sz, x+dx*reach,y+rise-length*.09,z+dz*reach);
    for(const light of [.80,.96,1.11,.88,.95]) colors.push(color.r*light,color.g*light,color.b*light);
    indices.push(at,at+1,at+2,at,at+2,at+3,at+1,at+4,at+2,at+2,at+4,at+3);
  }
  function attach(parent) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,leavesMaterial);
    mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  }
  return {leaf,attach};
}

function branch(kit,parent,from,to,lower,upper,color) {
  const direction=new THREE.Vector3(to[0]-from[0],to[1]-from[1],to[2]-from[2]);
  const stem=kit.cyl(parent,(from[0]+to[0])/2,(from[1]+to[1])/2,(from[2]+to[2])/2,
    upper,lower,direction.length(),color,7);
  stem.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
}

export function addCourtyardTree(kit,parent,x,z,floorY) {
  const rand=randomAt(x,z),spray=leafSpray(treeTones);
  const tree=new THREE.Group();
  tree.position.set(x,floorY,z);tree.name='Atrium specimen tree';parent.add(tree);
  kit.cyl(tree,0,.008,0,.63,.63,.016,'#736b55',30);
  kit.cyl(tree,0,.016,0,.60,.60,.012,'#433e32',30);
  // Each leader rises independently from the root flare. Short crossing
  // laterals and the clear zone below the crown preserve the atrium view.
  for(let i=0;i<5;i++){
    const angle=i*2.39996+.24,ax=Math.cos(angle),az=Math.sin(angle);
    const mature=i===0;
    const peak=mature?5.28:4.25+rand()*.75;
    const radius=mature?.33:.80+rand()*.22;
    const path=[[.09*ax,.015,.09*az],[.20*ax,.66,.20*az],
      [.31*ax-.12*az,1.57,.31*az+.12*ax],[.58*ax,2.58,.58*az],
      [radius*ax,peak-.74,radius*az],[radius*ax-.14*az,peak,radius*az+.14*ax]];
    const girth=mature?.108:.080;
    const widths=[girth,girth*.79,girth*.64,girth*.43,.028,.009];
    const bark=i%2?'#776951':'#82725a';
    for(let j=1;j<path.length;j++) branch(kit,tree,path[j-1],path[j],widths[j-1],widths[j],bark);
    for(let j=0;j<7;j++){
      const high=j/7;
      const origin=[ax*(.52+high*(radius-.52)),2.42+high*(peak-2.65),az*(.52+high*(radius-.52))];
      const yaw=angle+(j%2?1:-1)*(.44+rand()*1.00);
      const spread=(.54+rand()*.43)*(1-high*.43);
      const fork=[origin[0]+Math.cos(yaw)*spread*.66,origin[1]+.37+rand()*.23,origin[2]+Math.sin(yaw)*spread*.66];
      branch(kit,tree,origin,fork,.031-high*.013,.016,'#796b51');
      for(let k=0;k<3;k++){
        const tipYaw=yaw+(k-1)*.71;
        const tip=[fork[0]+Math.cos(tipYaw)*(.24+rand()*.20),fork[1]+.24+rand()*.28,fork[2]+Math.sin(tipYaw)*(.24+rand()*.20)];
        branch(kit,tree,fork,tip,.013,.004,'#797151');
        for(let n=0;n<15;n++){
          const t=n/14, side=n%2?1:-1;
          const leafYaw=tipYaw+side*(.52+rand()*.82);
          const startX=fork[0]+(tip[0]-fork[0])*t, startY=fork[1]+(tip[1]-fork[1])*t;
          const startZ=fork[2]+(tip[2]-fork[2])*t;
          spray.leaf(startX,startY,startZ,leafYaw,-.26+rand()*.78,.13+rand()*.10,
            .037+rand()*.034,side*(.16+rand()*.82),Math.floor(rand()*treeTones.length));
        }
      }
    }
  }
  spray.attach(tree);
}

export function addBalconyPlanting(kit,parent,x1,z1,x2,z2,y) {
  const length=Math.hypot(x2-x1,z2-z1);
  if(length<.08) return;
  const bed=new THREE.Group();
  bed.name='Trailing balcony planting';bed.position.set(x1,y,z1);
  bed.rotation.y=-Math.atan2(z2-z1,x2-x1);parent.add(bed);
  const rand=randomAt(x1+length,z1),spray=leafSpray(vineTones);
  const shoots=Math.max(2,Math.ceil(length/.23));
  // The line is the outside arris. Leaves spill down its right-hand side (−Z
  // in the bed's coordinates); an inset strip supplies soil visible from above.
  kit.box(bed,length/2,.019,.085,length,.044,.205,'#514d36');
  for(let i=0;i<shoots;i++){
    const center=(i+.12+.76*rand())*length/shoots;
    const growth=.5+.5*Math.sin(center*1.8+.67*Math.sin(center*2.73));
    const drop=.16+growth*growth*(.44+rand()*.65);
    const wave=.6+1.9*rand(),tilt=(rand()-.5)*.29;
    const point=t=>[center+t*tilt+Math.sin(t*wave*3.7)*.047, .083-drop*t,
      -.053-.084*Math.sin(t*2.22)-t*(.037+.025*growth)];
    const mid=point(.48);
    branch(kit,bed,point(0),mid,.009,.006,'#58613c');
    branch(kit,bed,mid,point(1),.006,.003,'#58613c');
    const count=Math.ceil(drop/.08);
    for(let j=0;j<count;j++){
      const [px,py,pz]=point((j+.45)/count);
      const side=j%2?1:-1;
      spray.leaf(px,py,pz,side>0?-.32-rand()*.76:Math.PI+.32+rand()*.76,
        -.94+rand()*.64,.102+rand()*.08,.034+rand()*.028,side*(.48+rand()*.87),
        Math.floor(rand()*vineTones.length));
    }
    for(let j=0;j<8;j++){
      const yaw=rand()*2*Math.PI;
      spray.leaf(center+(rand()-.5)*.17,.083+rand()*.075,-.03+rand()*.18,
        yaw,.12+rand()*.48,.12+rand()*.10,.045+rand()*.025,(rand()-.5)*1.6,
        Math.floor(rand()*vineTones.length));
    }
  }
  spray.attach(bed);
}
