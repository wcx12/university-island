import * as THREE from 'three';
import { batchStatic } from './batch.js';
import { addLandmarks } from './landmarks.js';
import { addScenicSites } from './scenic.js';
import { addScenery } from './scenery.js';
import { stops } from './content.js';
import * as coastGeography from './geography.js';
import { createGroundSurfaces } from './university/ground-surfaces.js';
import { addCampusLanes } from './university/campus-lanes.js';
import { createShingle, dressRock } from './university/rock-strata.js';
import { createCoastalWater } from './university/coastal-water.js';
export { roads, landContours, canDriveOnLand, isLand, scenicStops } from './geography.js';

export function buildWorld(scene) {
  return buildTerrain(scene, { geography: coastGeography, stops, addLandmarks, addScenery, addScenicSites });
}

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Two splines can meet at a bend. Give both road ends the same cross section,
// or their separately squared-off corners leave a triangular hole in the bend.
function roadJoins(routes) {
  const ends=new Map(), tangents=new Map();
  for (const {points,kind} of routes) {
    for (const i of [0,points.length-1]) {
      const p=points[i], inner=points[i===0?1:i-1];
      const dx=inner[0]-p[0], dz=inner[1]-p[1], length=Math.hypot(dx,dz);
      if (!length) continue;
      const key=p[0].toFixed(3)+'/'+p[1].toFixed(3);
      if (!ends.has(key)) ends.set(key,[]);
      ends.get(key).push({points,kind,i,dx:dx/length,dz:dz/length});
    }
  }
  for (const meeting of ends.values()) {
    // At three-way junctions join the two through arms. An unpaved branch
    // should not leave a triangular tongue of gravel in the asphalt.
    let a,b,dot=-.35;
    for(const [i,left] of meeting.entries()) for(const right of meeting.slice(i+1)) {
      if(left.kind!==right.kind || (meeting.length>2 && left.kind!=='paved')) continue;
      const cosine=left.dx*right.dx+left.dz*right.dz;
      if(cosine<dot) { a=left;b=right;dot=cosine; }
    }
    if (!a) continue;
    // Dividing by 1-dot is the miter correction for the road's outer edge.
    const x=(a.dx-b.dx)/(1-dot), z=(a.dz-b.dz)/(1-dot);
    for (const end of meeting) {
      const sign=(end===a?1:-1)*(end.i===0?1:-1);
      if (!tangents.has(end.points)) tangents.set(end.points,new Map());
      tangents.get(end.points).set(end.i,[x*sign,z*sign]);
    }
  }
  return tangents;
}

export function buildTerrain(scene, { geography, stops, addLandmarks, addScenery, addScenicSites, campus = false, ground }) {
  const { routes, bridges, landContours, canDriveOnLand, isLand, roadDistance, lookouts, hills } = geography;
  const root=new THREE.Group();
  root.name=campus ? 'University Island' : 'Research coast';
  scene.add(root);
  const obstacles=[];
  const random=seededRandom(17134);
  const materials=new Map();
  const surfaces=campus ? createGroundSurfaces(routes) : null;
  const unitCube=new THREE.BoxGeometry(1,1,1);
  const stones=campus?null:new THREE.DodecahedronGeometry(1,0);
  const shingle=campus?createShingle():null;
  const cylinders=new Map();
  function material(color) {
    if(!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));
    return materials.get(color);
  }
  function group(parent=root) {
    const g=new THREE.Group();
    parent.add(g);
    return g;
  }
  function meshPart(parent,geometry,color,x,y,z) {
    const mesh=new THREE.Mesh(geometry,typeof color==='object' ? color : material(color));
    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  function box(parent,x,y,z,w,h,d,color,ry=0) {
    const m=meshPart(parent,unitCube,color,x,y,z);
    m.scale.set(w,h,d);
    m.rotation.y=ry;
    return m;
  }
  function cylinder(parent,x,y,z,rt,rb,h,color,sides=12) {
    const ratio=rb ? rt/rb : 0;
    const key=ratio+'-'+sides;
    if (!cylinders.has(key)) cylinders.set(key,new THREE.CylinderGeometry(ratio,1,1,sides));
    const m=meshPart(parent,cylinders.get(key),color,x,y,z);
    m.scale.set(rb,h,rb);
    return m;
  }
  function beam(parent,a,b,r,color) {
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
    const delta=end.clone().sub(start);
    const mid=start.clone().addScaledVector(delta,.5);
    const m=cylinder(parent,mid.x,mid.y,mid.z,r,r,delta.length(),color,6);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    return m;
  }
  const contact=new THREE.MeshBasicMaterial({color:0x566455,transparent:true,opacity:.16,depthWrite:false});
  const disc=new THREE.CircleGeometry(1,16);
  function shadow(parent,x,z,rx,rz,y=.015) {
    const s=meshPart(parent,disc,contact,x,y,z);
    s.rotation.x=-Math.PI/2;
    s.scale.set(rx,rz,1); s.castShadow=false; s.receiveShadow=false;
    return s;
  }
  function polygon(parent,points,y,color) {
    const shape=new THREE.Shape();
    points.forEach(([x,z],i)=>i ? shape.lineTo(x,-z) : shape.moveTo(x,-z));shape.closePath();
    const m=meshPart(parent,new THREE.ShapeGeometry(shape),color,0,y,0);
    m.rotation.x=-Math.PI/2;m.castShadow=false;
    return m;
  }
  function groundPolygon(...args) {
    const mesh = polygon(...args);
    ground?.add(mesh);
    return mesh;
  }
  function groundBox(...args) {
    const mesh = box(...args);
    ground?.add(mesh);
    return mesh;
  }
  function stone(x,y,z,w,h,d,color,angle=random()*6) {
    const m=meshPart(root,shingle?.shape(color,x,z)??stones,shingle?.material??color,x,y,z);
    m.rotation.y=angle; m.scale.set(w,h,d);return m;
  }

  if (!campus) {
    const sea=meshPart(root,new THREE.PlaneGeometry(1500,1500),
      new THREE.MeshBasicMaterial({color:'#83c8bc'}),0,-2.64,0);
    sea.rotation.x=-Math.PI/2; sea.castShadow=sea.receiveShadow=false;
  }

  // Offset along the local shore normal: even deep inlets retain a narrow
  // beach, without shifting the coves as a scaled polygon would.
  function offsetCoast(points, offset) {
    return points.map(([x,z],i)=>{
      const prev=points[(i-1+points.length)%points.length], next=points[(i+1)%points.length];
      const a=Math.hypot(x-prev[0],z-prev[1]), b=Math.hypot(next[0]-x,next[1]-z);
      const nx=(z-prev[1])/a+(next[1]-z)/b, nz=-(x-prev[0])/a-(next[0]-x)/b;
      const length=Math.hypot(nx,nz)||1;
      return [x+nx/length*offset,z+nz/length*offset];
    });
  }
  function stripMesh(vertices, indices, color, shadows=false) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=meshPart(root,geometry,color,0,0,0);
    mesh.castShadow=shadows;
    return mesh;
  }
  function coast(contour,index) {
    const bands=[[1.6,-2.8],[1.13,-1.84],[.86,-1.56],[.48,-.74],[.21,-.52],[0,-.03]];
    const layers=campus ? ['#a1927b','#c3ad87','#c0a07f','#d7bd97','#d9be94']
      : ['#a99787','#ead1a9','#ceaa87','#e8c59a','#e8cb9f'];
    // Tilt the exposed beds along each headland, tapering to the surveyed
    // beach at the top. Adjacent faces use the same height at shared corners.
    const beds=contour.map(([x,z])=>.29*Math.sin(.099*x+.061*z)+.115*Math.sin(.22*z-.21*x));
    const weight=[0, .91, .98, .72, .63, 0];
    const bedY=(band,j)=>bands[band][1]+(campus?(beds[j]+.061*Math.sin(j*1.9+band*1.45))*weight[band]:0);
    for(let i=1;i<bands.length;i++) {
      const lo=offsetCoast(contour,bands[i-1][0]), hi=offsetCoast(contour,bands[i][0]);
      const vertices=[],indices=[],colours=[];
      for(let j=0;j<lo.length;j++) {
        const next=(j+1)%lo.length,k=vertices.length/3;
        vertices.push(lo[j][0],bedY(i-1,j),lo[j][1],hi[j][0],bedY(i,j),hi[j][1],
          lo[next][0],bedY(i-1,next),lo[next][1],hi[next][0],bedY(i,next),hi[next][1]);
        indices.push(k,k+1,k+2,k+2,k+1,k+3);
        if (campus) for (const corner of [j,next]) {
          const [x,z]=contour[corner];
          const warm=.97+.07*Math.sin(x*.19+z*.22+i*.3)+.05*Math.sin(z*.33-x*.052);
          const moss=.04+.04*Math.cos(.6*x-.31*z), wet=i===1?.62:.83;
          colours.push(warm*wet,warm*(wet+moss),warm*(wet+.035),warm,warm*(.97+moss),warm*.95);
        }
      }
      const face=stripMesh(vertices,indices,layers[i-1],true);
      face.material.side=THREE.DoubleSide;
      if (campus) {
        face.material=face.material.clone();
        face.material.vertexColors=true;
        dressRock(face);
        face.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
      }
    }
    groundPolygon(root,contour,-.024,surfaces?.sand ?? '#e0c79d');
    groundPolygon(root,offsetCoast(contour,-1.25),-.013,surfaces?.lawn ?? ['#adc285','#c4c797','#c0b491','#bacb8b'][index%4]);
    if (campus) return;
    const waterline=offsetCoast(contour,2.35);
    for(let i=0;i<waterline.length;i+=2) {
      const [x,z]=waterline[i], [nx,nz]=waterline[(i+1)%waterline.length];
      const line=box(root,(x+nx)/2,-2.60,(z+nz)/2,Math.hypot(nx-x,nz-z)*.74,.017,.14,
        '#c7e2cc',-Math.atan2(nz-z,nx-x));
      line.castShadow=false;
    }
  }
  landContours.forEach(coast);

  const joins=campus ? roadJoins(routes) : new Map();
  function ribbon(points,width,y,color) {
    const vertices=[],indices=[],uv=[];
    const tangent=joins.get(points);
    // At a turn tighter than the road's half width, the inside edge doubles
    // back. Skip the folded sliver already covered by the adjacent triangles.
    function face(a,b,c) {
      const i=a*3,j=b*3,k=c*3;
      if (campus && (vertices[j]-vertices[i])*(vertices[k+2]-vertices[i+2]) >=
          (vertices[k]-vertices[i])*(vertices[j+2]-vertices[i+2])) return;
      indices.push(a,b,c);
    }
    let length=0;
    points.forEach(([x,z],i)=>{
      const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
      const dx=next[0]-prev[0], dz=next[1]-prev[1], len=Math.hypot(dx,dz)||1;
      const joint=tangent?.get(i);
      const ox=-(joint ? joint[1] : dz/len)*width*.5, oz=(joint ? joint[0] : dx/len)*width*.5;
      vertices.push(x+ox,y,z+oz,x-ox,y,z-oz);
      if (color?.map) {
        length+=Math.hypot(x-prev[0],z-prev[1]);
        // Survey asphalt in world space, so merging roads have identical
        // grain even where their cross sections meet at oblique angles.
        if (color===surfaces.curb) uv.push(0,length,width,length);
        else uv.push(x+ox,-z-oz,x-ox,-z+oz);
      }
      if(i) {const k=2*i; face(k-2,k,k-1); face(k-1,k,k+1);}
    });
    const mesh=stripMesh(vertices,indices,color);
    if (uv.length) mesh.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    mesh.material.side=THREE.DoubleSide;
    ground?.add(mesh);
  }
  const paved=surfaces?.asphalt ?? '#687e78', gravel=surfaces?.gravel ?? '#cda67b', cream='#efe0b0';
  for(const [i,route] of routes.entries()) {
    const {points,width,kind}=route, isPaved=kind==='paved';
    ribbon(points,width+(isPaved?.56:.4),.020+i*.00011,isPaved?(surfaces?.curb ?? '#dbc9aa'):(surfaces?.dirtEdge ?? '#b29676'));
    ribbon(points,width,isPaved?.055+i*.00012:.041+i*.00013,isPaved?paved:gravel);
    if (campus) continue;
    let distance=0;
    for(let j=1;j<points.length;j++) {
      const [x,z]=points[j-1], [nx,nz]=points[j];
      const dx=nx-x,dz=nz-z,len=Math.hypot(dx,dz);
      distance+=len;
      if(distance<(isPaved?3.28:3.05)) continue;
      distance=0;
      if(isPaved) {
        const mark=box(root,(x+nx)/2,.081,(z+nz)/2,1.24,.013,.12,cream,-Math.atan2(dz,dx));
        mark.castShadow=false;
      } else {
        const offset=(j%2?-.92:.92);
        const mark=box(root,x-offset*dz/len,.065,z+offset*dx/len,.64,.009,.105,
          '#b79570',-Math.atan2(dz,dx)+.14); mark.castShadow=false;
      }
    }
  }
  if (campus) addCampusLanes({root,routes,surfaces,joins,ground,stops});

  // The bridge follows the same curved centerline as the road. Rail and
  // trestle geometry are spaced by arc length, not map-axis aligned.
  function bridge(site,index) {
    const {points,width}=site, deck=width+.22, span=points.length-1;
    const metal=['#a65b48','#627f75','#af7953','#5c7e81','#9b7557'][index%5];
    ribbon(points,deck,-.08,'#deca9b');
    for(const side of [-1,1]) {
      let previous=null;
      for(let j=0;j<=span;j+=1) {
        if(j%3!==0 && j!==span) continue;
        const [x,z]=points[j],before=points[Math.max(0,j-1)],after=points[Math.min(span,j+1)];
        const dx=after[0]-before[0],dz=after[1]-before[1],len=Math.hypot(dx,dz);
        const px=x-side*dz/len*deck*.50,pz=z+side*dx/len*deck*.50;
        const post=j===0||j===span;
        cylinder(root,px,post?.49:.45,pz,post?.23:.1,post?.28:.14,post?1.04:.94,post?'#e2c99c':metal,6);
        if(previous) {
          const [qx,qz]=previous;
          beam(root,[qx,.91,qz],[px,.91,pz],.088,metal);
          beam(root,[qx,.27,qz],[px,.27,pz],.063,metal);
          if(index%2===0) beam(root,[qx,.25,qz],[px,.90,pz],.05,metal);
          beam(root,[qx,-.23,qz],[px,-.23,pz],.23,'#b6a080');
        }
        if(post||j%6===0) cylinder(root,px,-1.37,pz,.25,.43,2.60,'#baa384',7);
        previous=[px,pz];
      }
    }
  }
  bridges.forEach(bridge);
  const scenicSites=lookouts.map(({x,z})=>[x,z-5]);
  const stationPlots=stops.map(s=>[s.x,s.z]);
  const apronColors=['#d8cba9','#b1bbac','#bac09e','#c7caba','#dfc2a4','#e5c799','#d8bf9c','#c1baac'];
  stationPlots.forEach(([x,z],i)=>{
    if (stops[i].apron === false) return;
    const r=campus ? 8.8 : 7.3, back=z-(campus ? 5.5 : 4.7),front=z+4.7;
    groundPolygon(root,[[x-r+1,back],[x+r-2,back-.7],[x+r,back+1],[x+r,front-1],[x+r-1,front],
      [x-r+.75,front],[x-r,front-.6],[x-r,back+1]],.002,surfaces?.pavers(apronColors[i%apronColors.length]) ?? apronColors[i%apronColors.length]);
  });

  function isClear(x,z,r=1) {
    if(!canDriveOnLand(x,z)||!isLand(x,z)||!isLand(x+r,z)||!isLand(x-r,z)||!isLand(x,z+r)||!isLand(x,z-r)) return false;
    if(stationPlots.some(([sx,sz])=>Math.abs(x-sx)<(campus ? 10 : 8)+r && Math.abs(z-sz)<(campus ? 7 : 5.5)+r)) return false;
    if(scenicSites.some(([sx,sz])=>Math.abs(x-sx)<6.2+r && Math.abs(z-sz)<4+r)) return false;
    return roadDistance(x,z)>r+2.78;
  }
  const animateScenery=addScenery({root,ground,group,box,groundBox,cylinder,beam,stone,polygon,groundPolygon,shadow,random,surfaces,
    obstacles,isLand,isClear,landContours,lookouts,hills,roadDistance,routes});
  // Low crests in the outer water avoid overloading the coast with an even grid.
  const ripple=campus ? null : new THREE.MeshBasicMaterial({color:'#a6dacf'});
  for(let j=0;!campus && j<460;j++) {
    const x=(random()-.5)*330,z=(random()-.5)*214;
    if(isLand(x,z)) continue;
    for(let k=0;k<2;k++){
      const line=box(root,x+k*.86,-2.58,z+k*.30,.76+random()*1.4,.01,.077,ripple,-.16);
      line.castShadow=line.receiveShadow=false;
    }
  }
  batchStatic(root,campus ? 64 : 0);
  const updateWater=campus ? createCoastalWater(scene,landContours) : null;
  const landmarks=addLandmarks(scene), scenic=addScenicSites?.(scene);
  return {
    obstacles:[...obstacles,...landmarks.obstacles,...(scenic?.obstacles ?? [])],
    animate(elapsed,dt) {
      updateWater?.(elapsed);
      landmarks.animate(elapsed,dt);
      scenic?.animate(elapsed,dt);
      animateScenery(elapsed);
    },
  };
}
