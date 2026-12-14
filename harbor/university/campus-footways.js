import * as THREE from 'three';
import {walkwayStone} from './walkway-stone.js';

// Surveyed from each centre line. The transverse cuts coincide with the paint
// and depressed kerb on the opposite side. No collision bodies are needed.
export const walkingStreets=[
  {from:[-64,27],start:[-49,9],cuts:[[-28,7]]},
  {from:[-50,9],start:[-58,-52],cuts:[[-44,-55]]},
  {from:[-21,-55],cuts:[[-10,-43.6],[16,-39]],arcade:true},
  {from:[-15,10]},
  {from:[23,-39],to:[130,-35],cuts:[[108,-34]]},
  {from:[23,-39],to:[48,-60],cuts:[[36,-60]],behindHall:true},
];

// The quad crosses the road diagonally. Stop the bricks at each sidewalk so
// the crossing is visible and there is no raised strip under a vehicle.
export const quadPaths=[
  [[2.24,-44.15],[-1.5,-45.6],[-4.3,-47.3],[-5.5,-47.6],[-6.9,-46.72]],
  [[-13.63,-40.69],[-16.5,-40.94],[-22.9,-43.62],[-28,-47.1],[-31,-49],[-33,-50.57]],
];
const socialPaths=[
  [[-27.88,11.44],[-28.1,15.4],[-28.57,21.7],[-28.55,25.5]],
  [[-32.1,24.1],[-28.74,24.18],[-26.82,24.5],[-25.52,24.86]],
];
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function closest(points,place) {
  let best=0;
  for(let i=1;i<points.length;i++) if(length(place,points[i])<length(place,points[best])) best=i;
  return best;
}

// Kerb face, bevel, stone edge, footway, grass edge and outer face are all
// part of one mesh. Ground queries read the same triangulation as the GPU.
function pave(kit,material,rows,side,road) {
  if(rows.length<2) return;
  const positions=[],uv=[],indices=[];
  const span=road ? .50:.4375, u0=road?0:.50;
  const face=(a,b,c)=>side===1 ? indices.push(a,b,c) : indices.push(a,c,b);
  function addRow(row,profile) {
    for(const [fraction,y,u] of profile) {
      const d=row.offset+fraction*row.width;
      positions.push(row.x+d*row.nx,y,row.z+d*row.nz);
      uv.push(u,row.s/7.2);
    }
  }
  function join(n) {
    const base=positions.length/3-2*n;
    for(let k=base;k<base+n-1;k++) {
      face(k,k+1,k+n); face(k+1,k+n+1,k+n);
    }
  }
  for(const [i,r] of rows.entries()) {
    // A 3 m clear landing gives room for two people. The back of the ramp
    // stays level with the rest of the path so through trips don't bob.
    const step=THREE.MathUtils.smoothstep(r.gap,1.46,2.29);
    const lip=road ? .058+.072*step:r.top;
    const inner=road ? .058+.056*step:r.top;
    addRow(r,[[0,-.016,u0+.008],[0,lip-.007,u0+.012],[.009,lip,u0+.014],
      [.083,lip,u0+span*.083],[.091,inner,u0+span*.091],[1,r.top,u0+span-.004],[1,-.016,u0+span-.018]]);
    if(i) join(7);
  }
  if(road) {
    // Studded warning strip on the ramp before stepping into a crossing.
    let adjacent=false;
    for(const r of rows) {
      if (r.gap>1.46) {adjacent=false;continue;}
      const level=u=>.063+(r.top-.058)*(u-.091)/.909;
      addRow(r,[[.15,level(.15),.94],[.295,level(.295),.998]]);
      if(adjacent) join(2);
      adjacent=true;
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const path=new THREE.Mesh(geometry,material);
  path.name=road?'Campus sidewalk':'Pedestrian link';
  path.receiveShadow=true;
  kit.root.add(path);
  kit.ground?.add(path);
}

function frame(points,i,side) {
  const [x,z]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
  const scale=side/(length(a,b)||1);
  return {x,z,nx:(a[1]-b[1])*scale,nz:(b[0]-a[0])*scale};
}


// Junctions are shared by several different splines. At a corner intersect
// the two *pavement* edges, then trim both runs to that same mitre. This keeps
// the walking surface continuous without overlaying two sets of paving stones.
function joinCorners(runs) {
  const ends=runs.flatMap(run=>[0,-1].map(index=>({run,index,row:run.rows.at(index)})));
  const edge=(r,u)=>[r.x+r.nx*(r.offset+r.width*u),r.z+r.nz*(r.offset+r.width*u)];
  for(let i=0;i<ends.length;i++) {
    const a=ends[i];
    if(a.used) continue;
    const b=ends.find((e,j)=>j>i && !e.used && e.run!==a.run && length(edge(a.row,0),edge(e.row,0))<2);
    if(!b) continue;
    const r=a.row,t=b.row;
    const p=edge(r,0),q=edge(t,0);
    const det=t.nx*r.nz-t.nz*r.nx;
    let x=(p[0]+q[0])*.5,z=(p[1]+q[1])*.5;
    if(Math.abs(det)>.12) {
      const s=((q[0]-p[0])*t.nx+(q[1]-p[1])*t.nz)/det;
      if(Math.abs(s)<2.6) {x=p[0]+s*r.nz;z=p[1]-s*r.nx;}
    }
    const nx=(r.nx+t.nx)*.5,nz=(r.nz+t.nz)*.5,scale=Math.max(.45,Math.hypot(nx,nz));
    const corner={x,z,nx:nx/scale,nz:nz/scale,width:(r.width+t.width)*.5/scale,offset:0,gap:Infinity,top:.114};
    for(const end of [a,b]) {
      end.used=true;
      const rows=end.run.rows;
      const sign=end.index===0?-1:1;
      const beforeJoint=point=>end.run.side*sign*((x-point[0])*corner.nz-(z-point[1])*corner.nx)>.03;
      while(rows.length>1) {
        const last=rows.at(end.index);
        if(beforeJoint(edge(last,0)) && beforeJoint(edge(last,1))) break;
        if(sign>0) rows.pop(); else rows.shift();
      }
      const last=rows.at(end.index);
      const s=last.s+sign*length(edge(last,.5),edge(corner,.5));
      if(sign>0) rows.push({...corner,s}); else rows.unshift({...corner,s});
    }
  }
}

export function buildFootways(kit,occupy) {
  const material=walkwayStone(),runs=[];
  for(const walk of walkingStreets) {
    const route=kit.routes.find(r=>r.kind==='paved' && length(r.points[0],walk.from)<.1 &&
      (!walk.to || length(r.points.at(-1),walk.to)<.1));
    if(!route) continue;
    const points=route.points, offset=route.width/2+.28;
    const cuts=(walk.cuts??[]).map(p=>points[closest(points,p)]);
    const start=walk.start ? closest(points,walk.start) : 0;
    for(const side of [-1,1]) {
      const width=walk.arcade && side===1 ? 2.48 : 2.04;
      let rows=[],s=0;
      const flush=()=>{if(rows.length>1) runs.push({rows,side});rows=[];};
      for(let i=start;i<points.length;i++) {
        const p=frame(points,i,side);
        if(i>start) s+=length(points[i],points[i-1]);
        const gap=Math.min(...cuts.map(c=>length(points[i],c)));
        const clear=d=>{
          const x=p.x+p.nx*d,z=p.z+p.nz*d;
          return kit.isLand(x,z) && kit.roadDistance(x,z)>2.82 &&
            !(kit.hills??[]).some(h=>((x-h.x)/h.rx)**2+((z-h.z)/h.rz)**2<1);
        };
        // An opposing lane or the lakeshore can cut across a sidewalk at a
        // junction. Never connect two valid sections through that gap.
        if(!clear(offset) || !clear(offset+width/2) || !clear(offset+width)) {flush();continue;}
        // Taper the back lane into the narrow section behind the teaching
        // wing. Keep the granite edge and tactile line clear of the wall.
        const recess=walk.behindHall && side<0 ?
          1-THREE.MathUtils.smoothstep(length(points[i],[18.9,-53.4]),1.35,3.48) : 0;
        rows.push({...p,offset,width:width-.73*recess,s,gap,top:.114});
        if(i%2===0) occupy(p.x+p.nx*(offset+width/2),p.z+p.nz*(offset+width/2),width*.51);
      }
      flush();
    }
  }

  joinCorners(runs);
  for(const {rows,side} of runs) {
    // At a bend tighter than the combined road and pavement widths, the
    // outside rail can turn back on itself. Collapse these folds to chords.
    for(let i=1;i<rows.length && rows.length>2;) {
      const a=rows[i-1],b=rows[i];
      const dx=b.x+b.nx*(b.offset+b.width)-a.x-a.nx*(a.offset+a.width);
      const dz=b.z+b.nz*(b.offset+b.width)-a.z-a.nz*(a.offset+a.width);
      if(Math.min(side*(dx*a.nz-dz*a.nx),side*(dx*b.nz-dz*b.nx))>.005) i++;
      else { rows.splice(i===rows.length-1?i-1:i,1); i=Math.max(1,i-1); }
    }
    pave(kit,material,rows,side,true);
  }
  for(const [i,path] of [...quadPaths,...socialPaths].entries()) {
    const curve=new THREE.CatmullRomCurve3(path.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
    const total=curve.getLength(), points=curve.getSpacedPoints(Math.ceil(total/.74)).map(v=>[v.x,v.z]);
    const rows=points.map(([x,z],k)=>{
      const t=k/(points.length-1);
      const width=i===1 ? 2.46+.41*Math.sin(t*Math.PI)**4 : i===3 ? 1.98 : 2.38;
      const top=i===3 ? .066:i===2 ? .08:.097;
      if(k%2===0) occupy(x,z,width*.52);
      return {...frame(points,k,1),width,offset:-width/2,s:t*total,top};
    });
    pave(kit,material,rows,1,false);
  }
}
