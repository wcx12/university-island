import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {sculptSunHead} from './sun-head.js';
import {createResidentGlance} from './resident-glance.js';

// The body faces local +Z; the origin is on the ground beneath the stool.
export function createSunModel(scene, {x, z, y=.12, yaw=0}) {
  const root=new THREE.Group(), still=new THREE.Group(), head=new THREE.Group(), tileHand=new THREE.Group();
  const body=new THREE.Group(), stool=new THREE.Group();
  const cube=new THREE.BoxGeometry(1,1,1);
  const soft=new THREE.IcosahedronGeometry(1,1);
  const rod=new THREE.CylinderGeometry(1,1,1,9);
  const geometries=new Set([cube,soft,rod]), materials=new Map();
  const green='#465535', midGreen='#5c6b46', seam='#929475', shirt='#f0e4cc';
  const ink='#333d40', trouser='#454c4c';
  const skin='#e5b590', blush='#c88c6c', rust='#ad5639';
  const up=new THREE.Vector3(0,1,0);
  function add(parent,geometry,color,px,py,pz) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:color===skin?.69:color===rust?.60:.93}));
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
  function shell(parent,c,rings,segments=12,power=1) {
    const positions=[], indices=[];
    for (const [cy,w,d,cz=0,cx=0] of rings) {
      for (let i=0;i<segments;i++) {
        const theta=2*Math.PI*i/segments;
        const sx=Math.sin(theta), sz=Math.cos(theta);
        positions.push(cx+Math.sign(sx)*Math.abs(sx)**power*w,cy,cz+Math.sign(sz)*Math.abs(sz)**power*d);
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
  function cloth(parent,color,a,b,profile) {
    const axis=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    const length=axis.length();
    const piece=shell(parent,color,profile.map(([t,w,d])=>[length*t,w,d]),12);
    piece.position.fromArray(a);
    piece.quaternion.setFromUnitVectors(up,axis.normalize());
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
    cloth(thigh,trouser,hip.position.toArray(),knee.position.toArray(),
      [[0,.142,.116],[.17,.153,.135],[.64,.139,.119],[.89,.145,.120],[1,.130,.126]]);
    oval(thigh,trouser,kx,.672,kz,.142,.123,.132);
    const ankleX=kx+side*.026;
    cloth(shin,trouser,[kx,.636,kz-.014],[ankleX,.166,footZ],
      [[0,.117,.111],[.19,.123,.112],[.50,.115,.106],[.83,.109,.091],[.91,.116,.10],[1,.108,.093]]);
    cloth(shin,'#62665e',[ankleX,.222,footZ],[ankleX,.175,footZ+.003],
      [[0,.115,.103],[.2,.118,.106],[1,.111,.102]]);
    const foot=new THREE.Group(), sole='#d7cebd', upper='#eae2d1';
    shell(foot,sole,[[.020,.117,.170,.060],[.030,.125,.178,.063],[.059,.123,.175,.063]],16,.70);
    shell(foot,upper,[[.057,.121,.171,.064],[.090,.122,.170,.065],[.127,.115,.144,.052],
      [.156,.107,.116,.033],[.169,.097,.098,.021]],16,.73);
    for(const dz of [.029,.063,.093]) {
      stroke(foot,'#fff1d7',[-.062,.169-dz*.17,dz+.030],[.062,.171-dz*.17,dz+.019],.006);
    }
    foot.position.set(ankleX,0,footZ);foot.rotation.y=side*.13;shin.add(foot);
    batchStatic(thigh); batchStatic(shin);
    thigh.position.copy(hip.position).multiplyScalar(-1);
    shin.position.copy(knee.position).multiplyScalar(-1);
    knee.position.sub(hip.position);
    knee.add(shin); hip.add(thigh,knee); body.add(hip);
    legs.push({hip,knee,side});
  }

  // The overshirt wraps around the shoulders and stops at the open plackets.
  // The ivory shirt is independently shaped and visible inside that opening.
  shell(still,shirt,[[.739,.279,.174,.024],[.885,.292,.199,.020],[1.123,.282,.181,.014],
    [1.324,.309,.184,.012],[1.430,.199,.118,.018]],20);
  shell(still,blush,[[1.389,.097,.088,.026],[1.578,.109,.098,.025]],16);
  const jacket=[
    [.750,.333,.213,.025,.38],[.785,.347,.224,.020,.37],[.850,.341,.224,.019,.36],
    [1.015,.304,.209,.013,.34],[1.188,.313,.212,.005,.31],[1.333,.360,.218,0,.34],
    [1.410,.327,.190,0,.46],[1.458,.218,.136,.002,.64],[1.475,.146,.108,.002,.86]
  ];
  const pos=[],ix=[];
  function front(row,side) {
    const [y,w,d,z,a]=row;
    return [side*w*Math.sin(a),y,z+d*Math.cos(a)];
  }
  for (const [y,w,d,z,opening] of jacket) {
    for (let i=0;i<=24;i++) {
      const a=opening+i*(Math.PI*2-2*opening)/24;
      pos.push(w*Math.sin(a),y,z+d*Math.cos(a));
    }
  }
  for(let j=0;j<jacket.length-1;j++)for(let i=0;i<24;i++){
    const a=j*25+i;ix.push(a,a+1,a+25,a+1,a+26,a+25);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();
  geometries.add(geo);add(still,geo,green,0,0,0);
  for(const side of [-1,1]) {
    for(let j=0;j<jacket.length-1;j++) stroke(still,midGreen,front(jacket[j],side),front(jacket[j+1],side),.006);
    // Slightly raised fold at the throat; the two points angle towards the chest.
    const collar=relief(still,midGreen,[[side*.111,1.466],[side*.229,1.432],[side*.226,1.368],
      [side*.176,1.294],[side*.083,1.376]],.016);
    collar.position.set(0,0,.217);collar.rotation.y=side*.28;
  }
  const pocket=relief(still,'#52623e',[[.144,1.236],[.282,1.222],[.274,1.088],[.213,1.068],[.150,1.097]],.012);
  pocket.rotation.y=.61;pocket.position.set(.016,0,.281);
  stroke(still,'#7b8154',[.135,1.222,.206],[.247,1.210,.139],.006);
  stroke(still,'#c77c48',[.221,1.228,.152],[.231,1.300,.147],.009);
  stroke(still,'#cfb389',[.229,1.278,.148],[.231,1.296,.146],.011);
  for (const [py,px,pz] of [[.806,-.150,.216],[.934,-.134,.209],[1.076,-.126,.202],[1.216,-.127,.198]]) {
    oval(still,'#c2b28b',px,py,pz,.009,.013,.005);
  }

  // A cloth-bound research notebook rests on his left palm; pencil and bookmarks
  // are modelled above the paper, so they read from the island's elevated camera.
  cloth(still,green,[.291,1.359,-.005],[.429,1.017,.134],
    [[0,.116,.126],[.24,.146,.136],[.68,.137,.123],[.88,.144,.130],[1,.124,.115]]);
  oval(still,green,.428,1.015,.136,.128,.108,.119);
  cloth(still,'#869071',[.433,1.011,.139],[.408,1.023,.211],
    [[0,.121,.117],[.27,.133,.125],[.70,.132,.12],[1,.116,.110]]);
  cloth(still,skin,[.409,1.021,.185],[.272,1.079,.397],
    [[0,.090,.084],[.3,.091,.077],[.85,.063,.055],[1,.060,.048]]);
  oval(still,skin,.258,1.095,.409,.087,.060,.082);
  const note=new THREE.Group();
  block(note,'#344839',0,0,0,.35,.046,.285);
  block(note,'#e9d8ae',0,.035,0,.329,.028,.265);
  block(note,'#3e5141',-.003,.056,-.006,.351,.018,.283);
  block(note,'#52634c',-.153,.068,-.006,.012,.006,.278);
  block(note,'#bd7145',.107,.068,-.006,.026,.008,.285);
  block(note,'#b6b391',-.054,.068,.063,.088,.006,.018);
  block(note,'#597e74',.078,.04,.154,.035,.01,.07);
  note.position.set(.18,1.146,.41); note.rotation.set(-.12,-.19,.01); still.add(note);

  // The right upper arm stays planted. Its forearm pivots at the elbow to
  // lift a single marked tile towards the glasses without sliding either foot.
  cloth(still,green,[-.295,1.345,.008],[-.448,1.035,.146],
    [[0,.113,.125],[.26,.146,.137],[.73,.131,.120],[.86,.137,.124],[1,.118,.112]]);
  oval(still,green,-.446,1.045,.144,.122,.107,.116);
  cloth(tileHand,'#879073',[0,0,0],[.029,.038,.073],
    [[0,.114,.111],[.3,.127,.117],[.7,.121,.115],[1,.106,.104]]);
  cloth(tileHand,skin,[.027,.029,.061],[.119,.143,.254],
    [[0,.088,.084],[.28,.087,.077],[.81,.061,.056],[1,.055,.053]]);
  oval(tileHand,skin,.140,.153,.27,.078,.064,.069);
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

  sculptSunHead(head,{add,shell,oval,stroke,geometries});

  // Batch in local coordinates before attaching the animated joints.
  for(const group of [still,head,tileHand,stool]) batchStatic(group);
  for(const geo of geometries) geo.dispose();
  for(const material of materials.values()) material.dispose();
  body.add(still,head,tileHand); root.add(body);
  root.name='sun123zxy';
  head.name='sun123zxy · head';
  tileHand.name='sun123zxy · tile hand';
  root.position.set(x,y,z); root.rotation.y=yaw;
  stool.name='sun123zxy · stool';
  stool.position.copy(root.position); stool.rotation.y=yaw;
  head.position.set(0,1.422,.035);
  tileHand.position.set(-.448,1.035,.146);
  scene.add(root,stool);

  const glance=createResidentGlance(root);
  let reaction=null, bumpFrame=null, reduced=false;
  function poseBump(frame) {
    bumpFrame=frame;
    if (!frame) {
      body.position.y=0;
      for(const {hip,knee} of legs) {hip.rotation.x=0; knee.rotation.x=0;}
      head.rotation.set(.12,-.09,0); tileHand.rotation.set(0,0,0);
      return;
    }
    glance(null);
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
  function update(elapsed,dt,player={},available=true) {
    reduced=Boolean(player.reduced);
    if (bumpFrame || player.paused) return;
    const phase=player.reduced ? 0 : Math.max(0,Math.sin(elapsed*.64))**2;
    tileHand.rotation.x=-.69*phase;
    tileHand.rotation.z=-.1*phase;
    tileHand.rotation.y=0;
    head.rotation.x=.12+.14*phase;
    head.rotation.y=-.09-.20*phase;
    const visitor=player.active && player.mode==='walk' && !reduced ? player : null;
    const look=glance(visitor,dt,available && !reaction);
    if (look.weight>0) {
      head.rotation.x=THREE.MathUtils.lerp(head.rotation.x,-.06,look.weight);
      head.rotation.y=THREE.MathUtils.lerp(head.rotation.y,look.yaw,look.weight);
      // Look up first, then turn the sample tile toward the visitor. Rotate
      // the whole forearm from its planted elbow, keeping thumb and tile together.
      const offer=look.weight*THREE.MathUtils.smoothstep(look.age,.26,.78)*
        (1-THREE.MathUtils.smoothstep(look.age,1.80,2.54));
      tileHand.rotation.x=THREE.MathUtils.lerp(tileHand.rotation.x,-.24,offer);
      tileHand.rotation.y=Math.min(.18,look.yaw*.66)*offer;
      tileHand.rotation.z=THREE.MathUtils.lerp(tileHand.rotation.z,.24,offer);
    }
    if (!reaction) return;
    if (player.reduced) { reaction=null; return; }
    reaction.age+=Math.max(0,dt);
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
    tileHand.rotation.y=THREE.MathUtils.lerp(tileHand.rotation.y,drawing ? .07+.28*reaction.turn : -.05,weight);
  }
  update(0,0);
  return {root,update,react,poseBump,dispose() {
    for (const part of [root,stool]) {
      part.removeFromParent();
      part.traverse(obj=>{ if(obj.isMesh){obj.geometry.dispose(); obj.material.dispose();} });
    }
  }};
}
