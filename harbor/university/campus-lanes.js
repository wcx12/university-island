import * as THREE from 'three';
import {walkingStreets} from './campus-footways.js';

// Crossing centres are on the pedestrian path axes. Existing off-campus
// crossings and the one beside the reading room already have their own paint.
const existing=[[-44,-55],[-81,47],[-126,88],[18,86]];
const samePoint=(a,b)=>Math.abs(a[0]-b[0])<.1 && Math.abs(a[1]-b[1])<.1;

const lineWhite=0xeee8d5, warning=0xf2c56c;
const cycleWidth=.83, gutter=.115;

// Work in metres along each centreline, not in spline indices. In particular
// the small diagonal walk from the library has to land on a bend.
function stations(route,joins) {
  let distance=0;
  return route.points.map(([x,z],i,points)=>{
    const [ax,az]=points[Math.max(0,i-1)], [bx,bz]=points[Math.min(points.length-1,i+1)];
    distance+=Math.hypot(x-ax,z-az);
    const length=Math.hypot(bx-ax,bz-az);
    const [tx,tz]=joins.get(points)?.get(i) ?? [(bx-ax)/length,(bz-az)/length];
    return {x,z,tx,tz,distance};
  });
}

function offset(s,d) {
  return [s.x-s.tz*d,s.z+s.tx*d];
}

function locate(stations,x,z) {
  let best=Infinity,position;
  for (let i=1;i<stations.length;i++) {
    const a=stations[i-1],b=stations[i],dx=b.x-a.x,dz=b.z-a.z;
    const f=THREE.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    const cx=a.x+f*dx,cz=a.z+f*dz,d=(x-cx)**2+(z-cz)**2;
    if(d>=best) continue;
    best=d;
    const tx=a.tx+f*(b.tx-a.tx),tz=a.tz+f*(b.tz-a.tz),len=Math.hypot(tx,tz);
    position={x:cx,z:cz,tx:tx/len,tz:tz/len,distance:a.distance+f*(b.distance-a.distance)};
  }
  return best<1.5**2 ? position:null;
}

// Don't carry a cycle stripe, granite channel or gully straight across a
// joining road. The spatial index only lives while the static meshes bake.
function otherStreets(routes) {
  const cells=new Map();
  const cell=x=>Math.floor(x/5);
  for(const route of routes) for(const [x,z] of route.points) {
    const key=cell(x)*256+cell(z);
    if(!cells.has(key)) cells.set(key,[]);
    cells.get(key).push({x,z,route});
  }
  return (route,[x,z])=>{
    for(let a=cell(x)-1;a<=cell(x)+1;a++) for(let b=cell(z)-1;b<=cell(z)+1;b++){
      const nearby=cells.get(a*256+b);
      if (nearby) for(const p of nearby) if(p.route!==route &&
          (p.x-x)**2+(p.z-z)**2<(p.route.width/2+.56)**2) return true;
    }
    return false;
  };
}

function makeLayer(root,name,material) {
  const position=[],color=[],uv=[],index=[],tint=new THREE.Color();
  return {
    strip(a,b,c,d,y,tone,u0=0,u1=1,v0=0,v1=1) {
      const k=position.length/3;
      if(material.vertexColors) tint.setHex(tone);
      for(const [x,z] of [a,b,c,d]) {
        position.push(x,y,z);
        if(material.vertexColors) color.push(tint.r,tint.g,tint.b);
      }
      if(material.map) uv.push(u0,v0,u1,v0,u0,v1,u1,v1);
      if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))
        index.push(k,k+1,k+2,k+1,k+3,k+2);
      else index.push(k,k+2,k+1,k+1,k+2,k+3);
    },
    flush(ground) {
      if(!index.length) return;
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
      if(material.vertexColors) geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
      if(material.map) geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(index);
      geo.computeVertexNormals();
      const mesh=new THREE.Mesh(geo,material);
      mesh.name=name; mesh.receiveShadow=true;
      root.add(mesh);
      ground?.add(mesh);
    },
  };
}

// X runs along the direction of travel, Z to the rider's right. Mirroring
// both axes puts the stencil the right way around on the opposite side.
function brush(layer,s,side=1,across=0) {
  const p=(x,z)=>[s.x+side*(s.tx*x-s.tz*(z+across)),s.z+side*(s.tz*x+s.tx*(z+across))];
  return (a,b,c,d,width,tint=lineWhite)=>{
    const f=.5*width/Math.hypot(c-a,d-b);
    const x=(d-b)*f,z=(a-c)*f;
    layer.strip(p(a+x,b+z),p(a-x,b-z),p(c+x,d+z),p(c-x,d-z),.068,tint);
  };
}
function bicycle(line) {
  for(const z of [-.199,.199]) {
    let a=-.24,b=z+.112;
    for(let i=1;i<=16;i++) {
      const angle=i*Math.PI/8,x=-.24+.166*Math.sin(angle),y=z+.112*Math.cos(angle);
      line(a,b,x,y,.029);
      a=x;b=y;
    }
  }
  line(-.24,-.20,-.23,-.004,.03);
  line(-.24,-.20,.064,-.112,.03);
  line(.11,-.125,-.23,-.004,.03);
  line(.11,-.185,.11,-.067,.042);
  line(-.23,-.004,.042,.136,.034);
  line(.032,-.104,.042,.136,.03);
  line(-.24,.20,.15,.11,.035);
  line(.15,.11,.16,.223,.034);
  line(.28,0,.61,0,.05);
  for(const side of [-1,1]) line(.46,.13*side,.62,0,.05);
}

export function addCampusLanes({root,routes,surfaces,joins,ground,stops}) {
  const paint=makeLayer(root,'Campus · crossing and cycle stencils',new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.95,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }));
  const cycle=makeLayer(root,'Campus · two-way cycle network',surfaces.cycle);
  const curb=makeLayer(root,'Campus · flush granite gutters',surfaces.curb);
  const grates=makeLayer(root,'Campus · storm drains',surfaces.drain);
  const meets=otherStreets(routes);
  for(const route of routes) {
    if(route.kind!=='paved') continue;
    const path=stations(route,joins);
    const bikeRoad=walkingStreets.find(walk=>samePoint(route.points[0],walk.from) &&
      (!walk.to || samePoint(route.points.at(-1),walk.to)));
    const zones=(bikeRoad?.cuts ?? existing).flatMap(point=>{
      const type=existing.some(p=>samePoint(point,p))?'existing':samePoint(point,[-10,-43.6])?'quad':'main';
      const at=locate(path,...point);
      return at ? [{at,type}] : [];
    });
    const nearCross=(s,d)=>zones.some(({at})=>Math.abs(s.distance-at.distance)<d);
    const half=route.width/2;
    for(const {at,type} of zones) {
      if(type!=='existing') {
        const line=brush(paint,at),reach=type==='quad' ? .88 : 1.13;
        for(let i=-4;i<=4;i++) line(-reach,i*.55,reach,i*.55,.32);
      }
      if(!bikeRoad || type==='quad') continue;
      for(const side of [-1,1]) {
        const line=brush(paint,at,side);
        line(-1.73,.16,-1.73,half-.18,.095);
        // Open amber lozenge on each approach, not a motorway centre line.
        for(const sign of [-1,1]) {
          line(-4.12,.83,-3.39,.83+.32*sign,.079,warning);
          line(-3.39,.83+.32*sign,-2.66,.83,.079,warning);
        }
      }
    }
    for(const side of [-1,1]) {
      const edge=side*(half-gutter),inner=edge-side*cycleWidth;
      let lastIcon=-Infinity,lastGrate=-9;
      const free=path.map(s=>!meets(route,offset(s,side*half)) && !meets(route,offset(s,inner)));
      const riding=path.map((s,i)=>bikeRoad && free[i] && !nearCross(s,1.82));
      // A crossing very close to a fork leaves no room to rejoin a lane.
      // Do not paint a stranded sliver between its two waiting areas.
      let start=0;
      for(let i=0;i<=path.length;i++) if(!riding[i]) {
        if(i>start && path[i-1].distance-path[start].distance<3.6) riding.fill(false,start,i);
        start=i+1;
      }
      // Taper into shared junctions, but keep full cycle width up to a
      // crossing. The stone in the gutter stays continuous at the ramp.
      const widthAt=i=>!free[i-1] || !free[i+1] ? .12 : !free[i-2] || !free[i+2] ? .54 : cycleWidth;
      for(let i=1;i<path.length;i++) {
        const s=path[i],a=path[i-1];
        if(!free[i-1] || !free[i]) continue;
        curb.strip(offset(a,side*(half+.28)),offset(a,side*half),offset(s,side*(half+.28)),offset(s,side*half),
          .054,0xffffff,0,.28,a.distance,s.distance);
        if(riding[i] && riding[i-1]) {
          cycle.strip(offset(a,edge),offset(a,edge-side*widthAt(i-1)),offset(s,edge),offset(s,edge-side*widthAt(i)),
            .061,0xffffff,0,1,a.distance,s.distance);
          const approach=nearCross(s,4.97) && !nearCross(s,4);
          const midBlock=!nearCross(s,15) && s.distance-lastIcon>22;
          if((approach || midBlock) && s.distance-lastIcon>10 && widthAt(i)===cycleWidth &&
              widthAt(i-1)===cycleWidth && widthAt(i+1)===cycleWidth) {
            bicycle(brush(paint,s,side,half-gutter-cycleWidth/2));
            lastIcon=s.distance;
          }
        }
        if(!nearCross(s,2.6) && s.distance-lastGrate>22 && s.distance-lastIcon>2 &&
            stops.some(t=>Math.hypot(s.x-t.x,s.z-t.z)<23)){
          const p=(d,u)=>[s.x+s.tx*d-side*s.tz*u,s.z+s.tz*d+side*s.tx*u];
          grates.strip(p(-.34,half),p(-.34,half+.24),p(.34,half),p(.34,half+.24),.063,0xffffff);
          lastGrate=s.distance;
        }
      }
    }
    if(!bikeRoad) {
      let next=1.8;
      for(const s of path) {
        if(s.distance<next || nearCross(s,2.45) || meets(route,[s.x,s.z])) continue;
        brush(paint,s)(-.56,0,.56,0,.085,0xe1d4aa);
        next=s.distance+4.2;
      }
    }
  }
  curb.flush(ground);
  cycle.flush();
  paint.flush();
  grates.flush();
}
