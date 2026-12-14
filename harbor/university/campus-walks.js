import * as THREE from 'three';
import {batchStatic} from '../batch.js';

// The skeleton of a pergola is too narrow to pull the entire camera up over
// it. Dither only its foreground pixels around the traveller's silhouette.
// Depth passes are deliberately untouched, keeping the shade on the path.
function fadeNearPosts(frames) {
  batchStatic(frames);
  const focus=new THREE.Vector4(0,0,0,0);
  frames.traverse(mesh=>{
    if (!mesh.isMesh) return;
    const material=mesh.material;
    material.onBeforeCompile=shader=>{
      shader.uniforms.followFocus={value:focus};
      shader.fragmentShader='uniform vec4 followFocus;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (followFocus.w>0.) {
          vec3 centre=(viewMatrix*vec4(followFocus.xyz,1.)).xyz;
          float t=vViewPosition.z/max(.01,-centre.z);
          if (t>0. && t<1.) {
            vec2 offset=vViewPosition.xy/t+centre.xy;
            float edge=length(offset/vec2(followFocus.w,1.55));
            float visibility=smoothstep(.78,1.12,edge);
            float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if (visibility<=noise) discard;
          }
        }`);
    };
    mesh.onBeforeRender=(_renderer,_scene,camera)=>{
      if (camera.userData.followFocus) focus.copy(camera.userData.followFocus);
      else focus.w=0;
    };
  });
}

// A pedestrian cut through the quad, connecting the two existing forecourts.
// Reserving the verge prevents the seeded buildings from closing the shortcut.
const quadWalk=[[2,-42.7],[-4,-43],[-10,-44.1],[-17,-44.5],[-23,-46.6],[-29,-50.2],[-35.5,-52.4],[-42,-53.5],[-45,-55.1]];
export function nearQuadWalk(x,z,margin=0){
  return quadWalk.slice(1).some(([bx,bz],i)=>{
    const [ax,az]=quadWalk[i],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-ax-t*dx,z-az-t*dz)<1.7+margin;
  });
}
function buildQuadWalk(kit){
  const {root,groundPolygon,box}=kit;
  const curve=new THREE.CatmullRomCurve3(quadWalk.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
  const path=curve.getSpacedPoints(54),left=[],right=[];
  path.forEach((p,i)=>{
    const v=curve.getTangentAt(i/54),half=1.32+.42*Math.sin(i/54*Math.PI)**4;
    left.push([p.x-v.z*half,p.z+v.x*half]);right.push([p.x+v.z*half,p.z-v.x*half]);
    if(i%3===0 && kit.roadDistance(p.x,p.z)>3.05){
      const yaw=-Math.atan2(v.z,v.x);
      box(root,p.x,.061,p.z,.042,.011,2*half-.05,'#ae9980',yaw).castShadow=false;
      for(const side of [-1,1]){
        const s=side*(half-.13);
        box(root,p.x-v.z*s,.065,p.z+v.x*s,.67,.009,.052,'#9b774e',yaw).castShadow=false;
      }
    }
  });
  groundPolygon(root,[...left,...right.reverse()],.051,'#e0cda8');
}
// The sidewalks follow the island's existing road curves. The residential
// awnings, academic colonnade and open lakeside verge have different profiles.
export function buildCampusWalks(kit,occupy) {
  buildQuadWalk(kit);
  const {root,box,beam,group,routes}=kit;
  const framesRoot=group(root);
  function sidewalk(route,side,width,scheme,frames) {
    const a=[],b=[],p=route.points;
    for(let i=0;i<p.length;i++) {
      const start=p[Math.max(0,i-1)],end=p[Math.min(p.length-1,i+1)];
      const dx=end[0]-start[0],dz=end[1]-start[1],l=Math.hypot(dx,dz)||1;
      const nx=-dz/l*side,nz=dx/l*side;
      a.push([p[i][0]+nx*3.05,p[i][1]+nz*3.05]);
      b.push([p[i][0]+nx*(3.05+width),p[i][1]+nz*(3.05+width)]);
      if(i%3===0 && i>3 && i<p.length-3) {
        const dist=3.05+width*.52,x=p[i][0]+nx*dist,z=p[i][1]+nz*dist;
        if(kit.isLand(x,z) && kit.roadDistance(x,z)>2.9) {
          const tile=box(root,x,.039,z,.052,.016,width*.88,scheme==='lake'?'#aa9674':'#a79b81',-Math.atan2(dz,dx));
          tile.castShadow=false;
        }
      }
    }
    kit.groundPolygon(root,[...a,...b.reverse()],.026,scheme==='lake'?'#dbca9e':scheme==='street'?'#b5a499':'#d5c5a6');
    for(const f of frames) {
      const i=Math.round(f*(p.length-1)),j=Math.min(p.length-1,i+1);
      const dx=p[j][0]-p[i][0],dz=p[j][1]-p[i][1],l=Math.hypot(dx,dz)||1;
      const nx=-dz/l*side,nz=dx/l*side,dist=3.05+width*.5;
      const x=p[i][0]+nx*dist,z=p[i][1]+nz*dist;
      if(!kit.isClear(x,z,.15) || kit.roadDistance(x,z)<3.4) continue;
      const g=group(framesRoot);g.position.set(x,0,z);g.rotation.y=-Math.atan2(dz,dx);
      const half=width*.49;
      function post(u,v,h,color) {
        const sw=scheme==='campus'?.14:.09;
        box(g,u,h*.5,v,sw,h,sw,color);
        const wx=x+u*dx/l-v*dz/l,wz=z+u*dz/l+v*dx/l;
        kit.obstacles.push({x:wx,z:wz,halfX:sw,halfZ:sw});occupy(wx,wz,.35);
      }
      if(scheme==='campus'){
        for(const v of [-half,half]) {
          post(0,v,3.05,'#567265');box(g,0,.17,v,.32,.30,.32,'#bfa982');
          beam(g,[0,2.47,v],[0,2.94,v*.55],.055,'#947349');
        }
        box(g,0,3.11,0,.32,.19,width+.42,'#956c49');
        for(const u of [-.76,0,.76]) box(g,u,3.27,0,.095,.12,width+.58,'#b48352');
        for(const v of [-half*.72,half*.72])box(g,0,3.18,v,1.75,.14,.11,'#875d3f');
        // Each canopy casts a striped shadow across the walk.
        for(let n=0;n<8;n++) box(g,(n-3.5)*.23,3.39,0,.12,.048,width+.42,'#bf9562');
      }else if(scheme==='street'){
        post(0,-side*half,3.35,'#49534a');
        beam(g,[0,3.16,-side*half],[0,3.54,side*.31],.067,'#946b45');
        box(g,0,3.38,side*.31,.33,.37,.35,'#d9a662');box(g,0,3.58,side*.31,.43,.08,.46,'#465149');
        for(const u of [-.16,.16])box(g,u,3.38,side*.31,.024,.39,.37,'#795d42');
        box(g,0,1.93,-side*half,.07,.74,.36,'#854834');
      }else{
        // Knee-high trail stones leave the sightline toward the lake open.
        box(g,0,.28,side*half,.24,.50,.24,'#afa78b');box(g,0,.50,side*half,.25,.065,.25,'#4b8a81');
      }
    }
  }
  // Use the documented intersections as anchors rather than array order.
  const byEnds=(ax,az,bx,bz)=>routes.find(r=>Math.hypot(r.points[0][0]-ax,r.points[0][1]-az)<.1 &&
    Math.hypot(r.points.at(-1)[0]-bx,r.points.at(-1)[1]-bz)<.1);
  const walks=[
    [byEnds(-125,50,-64,27),-1,1.85,'street',[.11,.28,.50,.65,.83,.94]],
    [byEnds(-21,-55,23,-39),1,2.48,'campus',[.09,.16,.23,.30,.40,.46,.76,.88]],
    [byEnds(23,-39,48,-60),-1,1.86,'lake',[.13,.28,.44,.62,.73,.85,.95]],
  ];
  for(const [road,...design] of walks) if(road) sidewalk(road,...design);
  fadeNearPosts(framesRoot);
}

// A rotating enamel fingerpost is navigable from its three detents. Bronze
// chimes at the lake respond to a hand or to a moving visitor passing the rail.
export const walkProps={gate:{x:-68.5,z:28.2},lake:{x:32.0,z:-63.5}};

export function buildWalkProps(scene,t,groundAt) {
  const items=[],materials=new Map(),geo=new Map(),owned=[];
  function mesh(parent,shape,material,x,y,z) {
    const m=new THREE.Mesh(shape,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  function mat(c,metal=false){
    const id=c+metal;if(!materials.has(id))materials.set(id,new THREE.MeshStandardMaterial({color:c,roughness:metal?.40:.81,metalness:metal?.55:0}));return materials.get(id);
  }
  function cube(p,x,y,z,w,h,d,c,metal=false){
    if(!geo.has('box'))geo.set('box',new THREE.BoxGeometry());
    const m=mesh(p,geo.get('box'),mat(c,metal),x,y,z);m.scale.set(w,h,d);return m;
  }
  function tube(p,x,y,z,r,h,c){
    if(!geo.has('tube'))geo.set('tube',new THREE.CylinderGeometry(1,1,1,18));
    const m=mesh(p,geo.get('tube'),mat(c,true),x,y,z);m.scale.set(r,h,r);return m;
  }
  function root(key,name){const g=new THREE.Group(),{x,z}=walkProps[key];g.name=name;g.position.set(x,groundAt(x,z),z);scene.add(g);items.push(g);return g;}
  const gate=root('gate','Campus fork · enamel route wheel'), lake=root('lake','North Lake · listening rail');
  cube(gate,0,.11,0,.74,.22,.69,'#b7a78c');tube(gate,0,1.20,0,.12,2.15,'#46615b');
  const wheel=new THREE.Group();wheel.position.y=1.83;gate.add(wheel);
  tube(wheel,0,.03,0,.235,.27,'#c3a361');
  cube(wheel,.68,.17,0,1.36,.12,.34,'#467167');
  const tri=new THREE.Shape();tri.moveTo(1.29,-.37);tri.lineTo(1.86,0);tri.lineTo(1.29,.37);tri.closePath();
  const head=new THREE.ExtrudeGeometry(tri,{depth:.12,bevelEnabled:false});owned.push(head);const tip=mesh(wheel,head,mat('#d5aa59',true),0,.23,0);tip.rotation.x=Math.PI/2;
  const dial=docDial(t);
  const dialMat=new THREE.MeshBasicMaterial({map:dial});const dialGeo=new THREE.CircleGeometry(.62,42);owned.push(dial,dialMat,dialGeo);
  const sign=mesh(gate,dialGeo,dialMat,-.22,1.36,.17);sign.rotation.order='YXZ';sign.rotation.y=-1.04;sign.rotation.x=-.29;
  cube(lake,0,.23,0,1.45,.46,.45,'#ab9c7c');
  for(const x of [-.61,.61]) cube(lake,x,1.40,0,.09,1.90,.09,'#705337');
  cube(lake,0,2.37,0,1.49,.13,.16,'#906f49');
  const swings=[];
  for(const [i,len] of [.64,.49,.56].entries()) {
    const g=new THREE.Group();g.position.set((i-1)*.34,2.28,0);lake.add(g);
    tube(g,0,-.12,0,.012,.24,'#524f42');tube(g,0,-.24-len/2,0,.062,len,['#a98d56','#bc985e','#8d8864'][i]);
    tube(g,0,-.25-len,0,.055,.016,'#45493e');swings.push(g);
  }
  return {gate,lake,wheel,swings,dispose(){items.forEach(g=>g.removeFromParent());for(const a of [...geo.values(),...materials.values(),...owned])a.dispose();}};
}
function docDial(t){
  const c=document.createElement('canvas');c.width=c.height=256;const p=c.getContext('2d');
  p.fillStyle='#305449';p.fillRect(0,0,256,256);p.translate(128,128);p.strokeStyle='#e4ca87';p.lineWidth=7;
  p.beginPath();p.arc(0,0,119,0,2*Math.PI);p.stroke();
  for(let n=0;n<24;n++){p.save();p.rotate(n*Math.PI/12);p.fillStyle='#e1c887';p.fillRect(-1,-108,2,n%3?6:12);p.restore();}
  p.fillStyle='#fff0ce';p.textAlign='center';p.font='bold 31px "Microsoft YaHei",sans-serif';p.fillText(t('CAMPUS','校园岔路'),0,-4);
  p.font='21px sans-serif';p.fillText(t('N  ·  E  ·  S','转动路标'),0,33);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}