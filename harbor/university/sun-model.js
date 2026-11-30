import * as THREE from 'three';
import {batchStatic} from '../batch.js';

// The body faces local +Z; the origin is on the ground beneath the stool.
export function createSunModel(scene, {x, z, y=.12, yaw=0}) {
  const root=new THREE.Group(), still=new THREE.Group(), head=new THREE.Group(), tileHand=new THREE.Group();
  const body=new THREE.Group(), stool=new THREE.Group();
  const cube=new THREE.BoxGeometry(1,1,1);
  const soft=new THREE.IcosahedronGeometry(1,1);
  const rod=new THREE.CylinderGeometry(1,1,1,9);
  const geometries=new Set([cube,soft,rod]), materials=new Map();
  const green='#244d42', midGreen='#3e6757', seam='#78917a', shirt='#f1e6c8';
  const ink='#252f31', trouser='#41494a', hair='#292b2b', streak='#413f38';
  const skin='#e5b590', blush='#c88c6c', rust='#ad5639', brass='#bd7847';
  const up=new THREE.Vector3(0,1,0);
  function add(parent,geometry,color,px,py,pz) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.84,flatShading:true}));
    const mesh=new THREE.Mesh(geometry,materials.get(color));
    mesh.position.set(px,py,pz);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  function block(parent,c,px,py,pz,w,h,d) {
    const mesh=add(parent,cube,c,px,py,pz); mesh.scale.set(w,h,d); return mesh;
  }
  function oval(parent,c,px,py,pz,w,h,d) {
    const mesh=add(parent,soft,c,px,py,pz); mesh.scale.set(w,h,d); return mesh;
  }
  function stroke(parent,c,a,b,r) {
    const direction=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    const mesh=add(parent,rod,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    mesh.quaternion.setFromUnitVectors(up,direction.clone().normalize());
    mesh.scale.set(r,direction.length(),r); return mesh;
  }
  // Elliptical cut sections make the cheek, jacket and shirt taper independently.
  function shell(parent,c,rings,segments=12) {
    const positions=[], indices=[];
    for (const [cy,w,d,cz=0,cx=0] of rings) {
      for (let i=0;i<segments;i++) {
        const theta=2*Math.PI*i/segments;
        positions.push(cx+Math.sin(theta)*w,cy,cz+Math.cos(theta)*d);
      }
    }
    for(let j=1;j<rings.length;j++) for(let i=0;i<segments;i++) {
      const a=(j-1)*segments+i, b=(j-1)*segments+(i+1)%segments;
      indices.push(a,b,a+segments,b,b+segments,a+segments);
    }
    for(let i=1;i<segments-1;i++) {
      const top=(rings.length-1)*segments;
      indices.push(0,i+1,i,top,top+i,top+i+1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setIndex(indices); geo.computeVertexNormals(); geometries.add(geo);
    return add(parent,geo,c,0,0,0);
  }
  function relief(parent,c,outline,depth) {
    const shape=new THREE.Shape(outline.map(([u,v])=>new THREE.Vector2(u,v)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
    geometries.add(geo); return add(parent,geo,c,0,0,0);
  }

  // Bentwood stool, sneakers and relaxed, staggered knees visible around the table.
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    stroke(stool,'#6b4e37',[sx*.26,.025,sz*.22],[sx*.19,.63,sz*.16],.038);
  }
  for(const sx of [-1,1]) stroke(stool,'#906746',[sx*.24,.23,-.19],[sx*.24,.23,.19],.023);
  const seat=add(stool,rod,'#a27d56',0,.616,0); seat.scale.set(.36,.085,.30);
  oval(still,trouser,0,.785,.02,.337,.18,.225);
  const legs=[];
  for (const side of [-1,1]) {
    const kx=side*.225, kz=side<0?.48:.43, footZ=kz+(side<0?-.07:.025);
    const thigh=new THREE.Group(), shin=new THREE.Group();
    const hip=new THREE.Group(), knee=new THREE.Group();
    hip.position.set(side*.17,.79,-.04);
    knee.position.set(kx,.67,kz);
    stroke(thigh,trouser,hip.position.toArray(),knee.position.toArray(),.148);
    oval(thigh,trouser,kx,.665,kz,.154,.151,.141);
    stroke(shin,ink,[kx,.67,kz],[kx+side*.02,.18,footZ],.117);
    const cuff=block(shin,'#535950',kx+side*.02,.222,footZ,.224,.074,.19);
    cuff.rotation.x=-.05;
    const shoe=block(shin,'#d9cfb8',kx+side*.02,.103,footZ+.066,.241,.132,.326);
    shoe.rotation.y=side*.09;
    block(shin,'#f5edd6',shoe.position.x,.049,shoe.position.z+.013,.247,.058,.34).rotation.y=side*.09;
    for(const dz of [.028,.061]) block(shin,'#f8edcf',shoe.position.x,.173,shoe.position.z+dz,.114,.012,.018);
    batchStatic(thigh); batchStatic(shin);
    thigh.position.copy(hip.position).multiplyScalar(-1);
    shin.position.copy(knee.position).multiplyScalar(-1);
    knee.position.sub(hip.position);
    knee.add(shin); hip.add(thigh,knee); body.add(hip);
    legs.push({hip,knee,side});
  }

  shell(still,green,[[.735,.333,.198],[.819,.35,.215],[1.075,.298,.195],[1.32,.36,.209],[1.426,.315,.169],[1.47,.16,.101]]);
  shell(still,blush,[[1.398,.096,.088,.026],[1.585,.11,.1,.025]],10);
  const tee=relief(still,shirt,[[-.135,.755],[.14,.755],[.137,1.33],[.095,1.429],[0,1.408],[-.106,1.429],[-.155,1.307]],.018);
  tee.position.z=.201;
  for(const side of [-1,1]) {
    const panel=relief(still,green,[[side*.303,.753],[side*.113,.748],[side*.082,1.24],[side*.145,1.432],[side*.32,1.364]],.037);
    panel.position.z=.202;
    const collar=relief(still,midGreen,[[side*.095,1.455],[side*.22,1.417],[side*.196,1.288],[side*.07,1.373]],.021);
    collar.position.z=.243;
  }
  block(still,midGreen,.237,1.153,.238,.156,.16,.024);
  block(still,seam,.237,1.229,.252,.151,.013,.01);
  stroke(still,brass,[.264,1.216,.252],[.257,1.283,.248],.009);
  for (const py of [.889,1.039,1.193]) oval(still,'#afaa84',-.127,py,.244,.016,.014,.009);

  // A cloth-bound research notebook rests on his left palm; pencil and bookmarks
  // are modelled above the paper, so they read from the island's elevated camera.
  stroke(still,green,[.303,1.345,.005],[.435,.992,.128],.139);
  oval(still,green,.428,1.012,.131,.129,.113,.136);
  stroke(still,midGreen,[.432,1.004,.141],[.324,1.058,.33],.105);
  stroke(still,blush,[.326,1.057,.309],[.274,1.086,.411],.064);
  oval(still,skin,.256,1.09,.409,.093,.062,.086);
  const note=new THREE.Group();
  block(note,rust,0,0,0,.35,.055,.285);
  block(note,'#e9d8ae',0,.035,0,.329,.028,.265);
  block(note,'#b65d3e',-.003,.056,-.006,.351,.018,.283);
  block(note,'#773f31',-.152,.069,-.006,.022,.01,.278);
  block(note,'#ead9aa',.034,.068,-.017,.13,.010,.092);
  for(const dz of [-.039,-.014,.013]) block(note,'#a88966',.035,.074,dz,.078,.006,.007);
  block(note,'#597e74',.078,.04,.154,.035,.01,.07);
  note.position.set(.18,1.146,.41); note.rotation.set(-.12,-.19,.01); still.add(note);

  // The right upper arm stays planted. Its forearm pivots at the elbow to
  // lift a single marked tile towards the glasses without sliding either foot.
  stroke(still,green,[-.295,1.34,.008],[-.448,1.035,.146],.133);
  oval(still,midGreen,-.448,1.034,.149,.131,.123,.116);
  stroke(tileHand,midGreen,[0,0,0],[.077,.095,.179],.104);
  stroke(tileHand,seam,[.065,.078,.147],[.081,.097,.175],.098);
  stroke(tileHand,skin,[.072,.087,.163],[.124,.146,.259],.061);
  oval(tileHand,skin,.144,.156,.272,.091,.074,.073);
  const face=block(tileHand,'#ede0b8',.174,.214,.30,.129,.169,.08);
  block(tileHand,'#3e725b',.174,.214,.254,.128,.167,.024);
  // Three of characters, from the same suit that is laid out on the table.
  const tileFront=face.position.z+.0415;
  for (const [py,width] of [[.268,.056],[.249,.042],[.229,.067]]) {
    block(tileHand,ink,.174,py,tileFront,width,.007,.003);
  }
  block(tileHand,rust,.174,.209,tileFront,.061,.006,.003);
  stroke(tileHand,rust,[.175,.209,tileFront],[.153,.168,tileFront],.0038);
  stroke(tileHand,rust,[.17,.193,tileFront],[.193,.193,tileFront],.0038);
  stroke(tileHand,rust,[.193,.193,tileFront],[.186,.166,tileFront],.0038);
  oval(tileHand,skin,.124,.168,.335,.028,.044,.025);

  // Slightly swept temples, visible pupils through the open round frames, and
  // a curved forelock give this resident a distinct face at map scale.
  shell(head,skin,[[.013,.121,.134,.085],[.062,.20,.18,.073],[.181,.272,.226,.049],
    [.327,.294,.231,.026],[.515,.303,.228],[.62,.254,.179]],14);
  for (const side of [-1,1]) {
    oval(head,blush,side*.288,.253,.002,.062,.096,.061);
    oval(head,skin,side*.30,.266,.019,.056,.087,.057);
  }
  oval(head,'#cd926e',.003,.202,.268,.039,.05,.04);
  stroke(head,'#925e4d',[-.056,.12,.239],[.01,.117,.253],.009);
  stroke(head,'#925e4d',[.01,.117,.253],[.058,.127,.241],.008);
  const hoop=new THREE.TorusGeometry(.112,.0125,7,28); geometries.add(hoop);
  for (const side of [-1,1]) {
    const rim=add(head,hoop,'#9c5835',side*.126,.313,.273);
    rim.scale.y=.91; rim.rotation.y=side*.11;
    oval(head,'#f4dfc3',side*.126,.307,.237,.059,.031,.014);
    oval(head,'#382f29',side*.12,.302,.249,.022,.028,.014);
    oval(head,'#f9e7c3',side*.12-.006,.312,.263,.006,.007,.003);
    stroke(head,hair,[side*.072,.375,.244],[side*.172,.382,.211],.014);
    stroke(head,brass,[side*.23,.328,.256],[side*.301,.326,.02],.010);
  }
  stroke(head,brass,[-.022,.333,.28],[.022,.333,.28],.012);
  oval(head,hair,.005,.561,-.036,.332,.218,.268);
  oval(head,hair,.008,.42,-.114,.305,.222,.169);
  for(const side of [-1,1]) {
    const temple=oval(head,hair,side*.284,.392,-.018,.052,.13,.133);
    temple.rotation.z=side*.16;
  }
  const fringe=relief(head,hair,[[-.306,.467],[-.288,.589],[-.203,.682],[-.078,.699],[.08,.668],[.21,.58],
    [.277,.461],[.19,.486],[.097,.532],[.013,.524],[-.096,.474],[-.201,.436],[-.158,.49],[-.241,.472],[-.296,.424]],.069);
  fringe.position.z=.152;
  const curl=relief(head,streak,[[-.218,.614],[-.135,.701],[-.035,.725],[.075,.704],[.157,.647],
    [.092,.668],[.006,.677],[-.093,.661],[-.168,.62],[-.223,.579]],.039);
  curl.position.z=.166;
  for(const [cx,cy,cz,rx,ry,rz,tilt] of [[-.19,.637,-.016,.165,.081,.17,.55],
    [.083,.659,-.092,.177,.092,.154,-.3],[.209,.587,-.01,.117,.115,.164,.31]]) {
    const wave=oval(head,streak,cx,cy,cz,rx,ry,rz); wave.rotation.z=tilt;
  }

  // Batch in local coordinates before attaching the animated joints.
  for(const group of [still,head,tileHand,stool]) batchStatic(group);
  for(const geo of geometries) geo.dispose();
  for(const material of materials.values()) material.dispose();
  body.add(still,head,tileHand); root.add(body);
  root.name='sun123zxy';
  root.position.set(x,y,z); root.rotation.y=yaw;
  stool.name='sun123zxy · stool';
  stool.position.copy(root.position); stool.rotation.y=yaw;
  head.position.set(0,1.422,.035);
  tileHand.position.set(-.448,1.035,.146);
  scene.add(root,stool);

  let reaction=null, bumpFrame=null, reduced=false;
  function poseBump(frame) {
    bumpFrame=frame;
    if (!frame) {
      body.position.y=0;
      for(const {hip,knee} of legs) {hip.rotation.x=0; knee.rotation.x=0;}
      head.rotation.set(.12,-.09,0); tileHand.rotation.set(0,0,0);
      return;
    }
    const t=frame.progress, air=frame.phase==='air', returning=frame.phase==='return';
    const stand=air ? THREE.MathUtils.smoothstep(t,.16,.84)
      : returning ? 1-THREE.MathUtils.smoothstep(t,.57,1) : 1;
    const kick=air&&!reduced ? Math.sin(t*Math.PI)*.24 : 0;
    const stride=returning&&!reduced ? Math.sin(t*Math.PI*6)*Math.sin(t*Math.PI)*stand*.23 : 0;
    body.position.y=.37*stand;
    for(const {hip,knee,side} of legs) {
      hip.rotation.x=.98*stand+side*(kick+stride);
      knee.rotation.x=-hip.rotation.x+kick*.65;
    }
    head.rotation.set(.12*(1-stand)-kick*.8,-.09,0);
    tileHand.rotation.set(-stand*.51-kick*.7,0,0);
  }
  function react(kind,rank) {
    if (kind==='check') reaction={kind,age:0,turn:0};
    if (kind==='draw' && Number.isInteger(rank) && rank>=1 && rank<=9) {
      // He sits left of the center: even the middle tile is a little to his right.
      reaction={kind,age:0,turn:.29+.14*(rank-5)};
    }
  }
  function update(elapsed,dt,player={}) {
    reduced=Boolean(player.reduced);
    if (bumpFrame) return;
    const phase=player.reduced ? 0 : Math.max(0,Math.sin(elapsed*.64))**2;
    tileHand.rotation.x=-.69*phase;
    tileHand.rotation.z=-.1*phase;
    tileHand.rotation.y=0;
    head.rotation.x=.12+.14*phase;
    head.rotation.y=-.09-.20*phase;
    if (!reaction) return;
    if (player.reduced) { reaction=null; return; }
    if (!player.paused) reaction.age+=Math.max(0,dt);
    const drawing=reaction.kind==='draw';
    const duration=drawing ? 1.6 : 1.05;
    const progress=reaction.age/duration;
    if (progress>=1) { reaction=null; return; }
    const weight=THREE.MathUtils.smoothstep(progress,0,.24)*(1-THREE.MathUtils.smoothstep(progress,.62,1));
    const nod=drawing ? .48 : .16+.32*Math.sin(Math.PI*progress);
    head.rotation.x=THREE.MathUtils.lerp(head.rotation.x,nod,weight);
    head.rotation.y=THREE.MathUtils.lerp(head.rotation.y, drawing ? reaction.turn : .18, weight);
    // Show his sample at the edge of the table on a draw; lift it towards his
    // glasses to inspect it while checking the player's prediction.
    tileHand.rotation.x=THREE.MathUtils.lerp(tileHand.rotation.x, drawing ? .14 : -.65, weight);
    tileHand.rotation.y=(drawing ? .07+.28*reaction.turn : -.05)*weight;
  }
  update(0,0);
  return {root,update,react,poseBump,dispose() {
    for (const part of [root,stool]) {
      part.removeFromParent();
      part.traverse(obj=>{ if(obj.isMesh){obj.geometry.dispose(); obj.material.dispose();} });
    }
  }};
}
