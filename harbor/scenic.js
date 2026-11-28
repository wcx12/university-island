import * as THREE from 'three';
import { batchStatic } from './batch.js';

// The turnouts at the ends of these paths are scenery. Only the eight portfolio
// stations participate in the work directory and exhibit interactions.
export function addScenicSites(scene) {
  const still = new THREE.Group();
  still.name = 'Cape, headland and tidal cove';
  scene.add(still);
  const obstacles = [];
  const colors = new Map();
  const cube = new THREE.BoxGeometry();
  const wood = '#84573f', cream = '#f7deab', coral = '#ce6046', ink = '#294e4c';
  const ochre = '#deb472', stone = '#a7a68c', salt = '#fff1cd';

  function mesh(parent, geometry, color, x, y, z) {
    if (!colors.has(color)) colors.set(color, new THREE.MeshStandardMaterial({
      color, roughness: .92, flatShading: true,
    }));
    const item = new THREE.Mesh(geometry, colors.get(color));
    item.position.set(x, y, z);
    item.castShadow = item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  function box(parent, x,y,z, w,h,d, color) {
    const part = mesh(parent, cube, color, x,y,z);
    part.scale.set(w,h,d);
    return part;
  }
  function cyl(parent, x,y,z, top,bottom,height, color, sides=12) {
    return mesh(parent, new THREE.CylinderGeometry(top,bottom,height,sides), color, x,y,z);
  }
  function rod(parent, a, b, radius, color) {
    const end = new THREE.Vector3(...b);
    const start = new THREE.Vector3(...a);
    const v = end.sub(start);
    const item = cyl(parent, a[0]+v.x/2,a[1]+v.y/2,a[2]+v.z/2,radius,radius,v.length(),color,6);
    item.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
    return item;
  }
  function pitched(parent,x,y,z,w,rise,depth,color) {
    const face = new THREE.Shape();
    face.moveTo(-w/2,0); face.lineTo(w/2,0); face.lineTo(0,rise); face.closePath();
    const geo = new THREE.ExtrudeGeometry(face,{depth,bevelEnabled:false});
    return mesh(parent,geo,color,x,y,z-depth/2);
  }
  function plot(x,z) {
    const part = new THREE.Group();
    part.position.set(x,0,z);
    still.add(part);
    return part;
  }
  function block(x,z,halfX,halfZ) { obstacles.push({x,z,halfX,halfZ}); }

  // Lantern gallery, narrow window slits and the brick-red keeper's store.
  const cape = plot(-106,7);
  const tx=-.9, tz=-.6;
  cyl(cape,tx,.20,tz,1.37,1.53,.40,stone);
  for (const [y,rt,rb,h,color] of [
    [.69,1.13,1.22,.60,cream],
    [1.49,1.03,1.13,1.0,coral],
    [2.49,.93,1.03,1.0,cream],
    [3.49,.83,.93,1.0,coral],
    [4.14,.80,.83,.30,cream],
  ]) cyl(cape,tx,y,tz,rt,rb,h,color);
  cyl(cape,tx,4.40,tz,1.16,1.03,.25,ink);
  cyl(cape,tx,4.57,tz,1.14,1.17,.12,cream);
  box(cape,tx,.76,tz+1.13,.48,.79,.10,ink);
  box(cape,tx+.11,.73,tz+1.20,.06,.07,.03,ochre);
  box(cape,tx,2.62,tz+.96,.17,.35,.08,ink);
  box(cape,tx,3.13,tz+.91,.17,.30,.08,salt);
  cyl(cape,tx,5.08,tz,.46,.49,.95,'#eabc68',8);
  for (let i=0;i<3;i++) cyl(cape,tx,4.79+i*.22,tz,.52,.55,.08,'#fff0a9',12);
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
    const point=(angle,r,h)=>[tx+Math.cos(angle)*r,h,tz+Math.sin(angle)*r];
    rod(cape,point(a,.73,4.57),point(a,.73,5.59),.047,ink);
    rod(cape,point(a,1.06,4.56),point(a,1.06,4.94),.035,ink);
    rod(cape,point(a,1.06,4.94),point(b,1.06,4.94),.033,ink);
  }
  cyl(cape,tx,5.62,tz,.91,.98,.17,ink,8);
  cyl(cape,tx,5.97,tz,.07,.98,.55,coral,8);
  cyl(cape,tx,6.43,tz,.035,.055,.44,ink,8);
  box(cape,2.38,.63,-.66,2.38,1.21,1.75,cream);
  pitched(cape,2.38,1.22,-.66,2.7,.72,2.03,coral);
  box(cape,2.13,.48,.235,.52,.90,.05,ink);
  box(cape,2.99,.78,.237,.50,.39,.06,'#78a8a0');
  box(cape,2.99,.78,.278,.04,.39,.04,salt);
  block(-106+tx,7+tz,1.23,1.23); block(-103.62,6.34,1.19,.88);

  const lamp = new THREE.Group();
  lamp.position.set(-106+tx,5.12,7+tz);
  const lightFan = new THREE.Mesh(
    new THREE.ConeGeometry(.41,3.5,12,1,true),
    new THREE.MeshBasicMaterial({color:'#fff5a9',transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false})
  );
  lightFan.rotation.z = Math.PI/2;
  lightFan.position.x=2.27;
  lamp.add(lightFan); scene.add(lamp);

  // Timber smock mill. Each sail includes its own spar, lattice and partly
  // furled canvas. Bake the four sails in their local coordinate frame.
  const head = plot(74,-59);
  cyl(head,0,.28,-.35,1.68,1.88,.52,stone,8);
  cyl(head,0,1.55,-.35,1.17,1.57,2.22,cream,8);
  cyl(head,0,2.94,-.35,1.03,1.22,.65,wood,8);
  cyl(head,0,3.58,-.35,.45,1.35,.69,'#517a73',8);
  for(let i=0;i<8;i++) {
    const a=(i+.5)*Math.PI/4;
    rod(head,[Math.cos(a)*1.51,.58,-.35+Math.sin(a)*1.51],
      [Math.cos(a)*1.11,2.66,-.35+Math.sin(a)*1.11],.067,wood);
  }
  box(head,0,.89,1.06,.60,.96,.16,'#4e5146');
  box(head,0,2.01,.98,.49,.40,.12,'#679ca0');
  for (const x of [-2.35,-2.97]) {
    box(head,x,.45,-.95,.58,.90,.60,ochre);
    box(head,x,.38,-.95,.62,.068,.64,wood);
  }
  const sails = new THREE.Group();
  for (let i=0; i<4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z=i*Math.PI/2;
    sails.add(arm);
    box(arm,0,1.37,0,.12,2.74,.12,wood);
    box(arm,.69,1.92,0,.085,1.52,.08,wood);
    for(let j=0;j<5;j++) box(arm,.34,1.17+j*.365,0,.77,.085,.09,wood);
    box(arm,.34,2.16,.045,.55,.91,.055,salt);
    box(arm,.34,1.70,.064,.65,.09,.09,'#c8a474');
  }
  cyl(sails,0,0,.08,.27,.27,.30,coral,10).rotation.x=Math.PI/2;
  batchStatic(sails);
  sails.position.set(74,3.49,-57.95); scene.add(sails);
  block(74,-59.35,1.50,1.52); block(71.34,-59.95,.66,.35);

  // A canvas camp and a beached dinghy. Tents are pitched wedges with a dark
  // split entrance and visible guy ropes; they read clearly even on the atlas.
  const camp = plot(21,48);
  function tent(x,z,s,c) {
    pitched(camp,x,.10,z,2.42*s,1.56*s,2.38*s,c);
    pitched(camp,x,.10,z+1.19*s+.012,1.05*s,1.00*s,.035,'#494a40');
    for (const side of [-1,1]) {
      rod(camp,[x+side*.94*s,.44*s,z+1.08*s],[x+side*1.60*s,.10,z+1.44*s],.024,cream);
      cyl(camp,x+side*1.60*s,.11,z+1.44*s,.07,.09,.2,wood,5);
    }
    rod(camp,[x,1.69*s,z-1.23*s],[x,1.69*s,z+1.23*s],.055,wood);
  }
  tent(-2.5,-.28,1.02,'#ce764b');
  tent(.16,-1.37,.83,'#618f7e');
  const dinghy = new THREE.Group(); camp.add(dinghy);
  dinghy.position.set(2.81,.10,1.21); dinghy.rotation.y=-.42;
  const hull = new THREE.Shape();
  hull.moveTo(0,-1.5); hull.lineTo(.46,-.95); hull.lineTo(.52,.84);
  hull.lineTo(.34,1.33); hull.lineTo(-.34,1.33); hull.lineTo(-.52,.84);
  hull.lineTo(-.46,-.95); hull.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hull,{depth:.24,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:1});
  hullGeo.rotateX(-Math.PI/2);
  mesh(dinghy,hullGeo,'#506d69',0,.08,0);
  const inside=mesh(dinghy,hullGeo,'#d1b280',0,.16,0);
  inside.scale.set(.80,.81,.88);
  for(const z of [-.63,.48]) box(dinghy,0,.40,z,.92,.105,.23,wood);
  rod(dinghy,[-.65,.49,-.98],[.47,.55,1.05],.042,cream);
  for(let i=0;i<7;i++){
    const a=2*Math.PI*i/7;
    const pebble=mesh(camp,new THREE.IcosahedronGeometry(.15,0),stone,-.29+Math.cos(a)*.45,.14,1.64+Math.sin(a)*.42);
    pebble.scale.set(1.2,.77,1.15);
  }
  box(camp,-.3,.14,1.63,.52,.13,.13,wood).rotation.y=.42;
  box(camp,-.3,.23,1.63,.51,.12,.13,wood).rotation.y=-.5;
  cyl(camp,2.66,1.50,-1.62,.044,.075,3.0,wood,8);
  const sock=new THREE.Group();
  for (let i=0;i<4;i++) {
    const part=cyl(sock,.18+i*.35,0,0,.23-i*.031,.23-(i+1)*.031,.36,i%2 ? cream : coral,8);
    part.rotation.z=Math.PI/2;
  }
  batchStatic(sock);
  sock.position.set(23.66,2.98,46.38);
  scene.add(sock);
  block(18.50,47.72,1.27,1.22); block(21.16,46.63,1.02,1.01);
  block(23.81,49.21,.82,1.24);

  batchStatic(still);
  return {
    obstacles,
    animate(time) {
      sails.rotation.z = .33 + time*.24;
      lamp.rotation.y = time*.46;
      sock.rotation.y = -.26 + .17*Math.sin(time*2.4);
      sock.rotation.z = -.17 + .065*Math.sin(time*3.2);
    },
  };
}
