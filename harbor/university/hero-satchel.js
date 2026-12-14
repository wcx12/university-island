import * as THREE from 'three';
import {batchStatic} from '../batch.js';

// Pattern coordinates are measured on the outer face of the bag, in the
// wearer's +Z (right) and +Y directions. The embossed face points down -X.
function rounded(w,h,r) {
  const a=w/2,b=h/2;
  const s=new THREE.Shape();
  s.moveTo(-a+r,b); s.lineTo(a-r,b); s.quadraticCurveTo(a,b,a,b-r);
  s.lineTo(a,-b+r); s.quadraticCurveTo(a,-b,a-r,-b);
  s.lineTo(-a+r,-b); s.quadraticCurveTo(-a,-b,-a,-b+r);
  s.lineTo(-a,b-r); s.quadraticCurveTo(-a,b,-a+r,b);
  return s;
}

// Cut a pair of lobes into the edge of the fan and crimp each vein.
function ginkgoFan() {
  const vertices=[], colors=[], indices=[];
  for(let i=0;i<=28;i++) {
    const u=(i-14)/14,a=u*.95;
    const length=.033-.006*Math.exp(-u*u*120)-.003*u*u+(i%2)*.0006;
    const shade=new THREE.Color(i%2?0xffdd67:0xed9c20);
    for(const t of [0,.57,1]) {
      vertices.push(-.0014*(i%2)*t,-.094-t*length*Math.cos(a),t*length*Math.sin(a));
      colors.push(shade.r*(.75+t*.25),shade.g*(.65+t*.35),shade.b);
    }
    if(i) {
      const j=i*3;
      indices.push(j-3,j-2,j+1,j-2,j-1,j+1,j+1,j-1,j+2);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createSatchel() {
  const bag=new THREE.Group(), charm=new THREE.Group();
  bag.name='Campus book satchel';
  charm.name='Ginkgo';
  const hide=0x98532a, cut=0x532912, flap=0xad6336, brass=0xe8ab57;
  const materials=new Map();
  function add(group,g,shade,x,y,z,metal=false) {
    const key=shade+(metal?0x1000000:0);
    if(!materials.has(key)) materials.set(key,new THREE.MeshStandardMaterial({
      color:shade,roughness:metal?.33:.75,metalness:metal?.34:0,side:THREE.DoubleSide,
    }));
    const mesh=new THREE.Mesh(g,materials.get(key));
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  function panel(shape,x,y,z,depth,bevel,tone) {
    const g=new THREE.ExtrudeGeometry(shape,{depth,curveSegments:4,
      bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});
    g.rotateY(-Math.PI/2);
    add(bag,g,tone,x+depth+bevel,y,z);
  }
  function stitch(path,x,y,z) {
    const p=path.getSpacedPoints(Math.round(path.getLength()/.0048)), vertices=[];
    for(let i=1;i<p.length;i++) {
      const a=p[i-1],b=a.clone().lerp(p[i],.64);
      const n=b.clone().sub(a).normalize().multiplyScalar(.00042);
      for(const [v,s] of [[a,1],[a,-1],[b,1],[b,1],[a,-1],[b,-1]])
        vertices.push(x,y+v.y+s*n.x,z+v.x-s*n.y);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();
    add(bag,g,0xe5ac75,0,0,0);
  }
  function ring(group,x,y,z,r,wire,tall=1) {
    const g=new THREE.TorusGeometry(r,wire,5,16);
    g.scale(1,tall,1); g.rotateY(-Math.PI/2);
    add(group,g,brass,x,y,z,true);
  }
  function pin(x,y,z,r,shade=brass) {
    const g=new THREE.SphereGeometry(r,10,6);
    g.scale(.52,1,1);
    add(bag,g,shade,x,y,z,true);
  }

  // Rolled gussets, the stitched pocket and the leather wrap over the top.
  panel(rounded(.192,.187,.024),-.018,-.002,0,.039,.006,0x723915);
  panel(rounded(.197,.191,.023),-.022,-.003,0,.003,.002,cut);
  panel(rounded(.19,.185,.020),-.024,-.003,0,.002,.002,hide);
  stitch(rounded(.181,.175,.016),-.0243,-.003,0);
  panel(rounded(.191,.023,.009),-.028,.089,0,.052,.002,flap);
  for(const s of [-1,1]) {
    panel(rounded(.024,.063,.008),-.016,.042,.093*s,.032,.002,hide);
    ring(bag,0,.083,.108*s,.009,.0022,1.18);
    pin(-.017,.058,.102*s,.0036);
  }
  const lid=new THREE.Shape();
  lid.moveTo(-.098,.086);
  lid.quadraticCurveTo(-.098,.098,-.086,.098);
  lid.lineTo(.086,.098); lid.quadraticCurveTo(.098,.098,.098,.086);
  lid.lineTo(.098,.024); lid.quadraticCurveTo(.098,.002,.077,-.002);
  lid.quadraticCurveTo(0,-.021,-.077,-.002);
  lid.quadraticCurveTo(-.098,.002,-.098,.024); lid.closePath();
  panel(lid,-.032,-.002,0,.007,.002,cut);
  panel(lid,-.035,0,0,.006,.0018,flap);
  const seam=new THREE.Path();
  seam.moveTo(-.092,.088); seam.lineTo(-.092,.024);
  seam.quadraticCurveTo(-.092,.008,-.076,.004);
  seam.quadraticCurveTo(0,-.015,.076,.004);
  seam.quadraticCurveTo(.092,.008,.092,.024); seam.lineTo(.092,.088);
  stitch(seam,-.0353,0,0);

  panel(rounded(.029,.093,.008),-.038,-.011,0,.011,.001,cut);
  panel(rounded(.023,.093,.007),-.040,-.011,0,.002,.001,0x88421d);
  stitch(rounded(.018,.087,.005),-.0403,-.011,0);
  pin(-.041,.022,0,.0037);
  pin(-.041,-.046,0,.002,cut);
  const rim=rounded(.031,.025,.006).getSpacedPoints(27);
  const path=new THREE.CatmullRomCurve3(rim.slice(0,-1).map(p=>new THREE.Vector3(-.043,p.y-.009,p.x)),true);
  add(bag,new THREE.TubeGeometry(path,28,.0026,6,true),brass,0,0,0,true);
  add(bag,new THREE.CylinderGeometry(.0015,.0015,.015,6),brass,-.045,-.004,0,true);
  pin(-.045,-.012,0,.0021);

  // Retain one hinge below the left stud after batching the rigid case.
  charm.position.set(-.045,.068,-.080);
  pin(-.036,.068,-.080,.006);
  ring(charm,0,0,0,.009,.0017,1.2);
  ring(charm,0,-.020,0,.004,.0012,2.4);
  add(charm,new THREE.CylinderGeometry(.0014,.001,.067,6),brass,0,-.062,0,true);
  ring(charm,0,-.076,0,.003,.0012);
  add(charm,ginkgoFan(),0xffffff,0,0,0,true);
  for(const part of [bag,charm]) {
    const parts=part.children.map(m=>m.geometry);
    batchStatic(part);
    for(const g of parts) g.dispose();
  }
  for(const m of materials.values()) m.dispose();
  bag.add(charm);
  return bag;
}
