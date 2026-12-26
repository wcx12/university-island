import * as THREE from 'three';

// Existing planters, in the same order as the walkable courtyards. Keep
// the paint, shadow, flower bed and standing room on a single survey.
export const beds=[
  [10.35,-28.65,3.32],[21.66,-28.65,3.54],
  [32.92,-43.45,2.94,Math.PI/2],[32.92,-49.28,3.03,Math.PI/2],
  [30.5,-23.08,3.55],[39.5,-23.08,3.55],
  [17.94,7.99,3.73],[9.97,7.99,2.15],
];

// The three turns meet the back of the raised footway. Each limit is a
// surveyed line in world metres, entirely behind the cycling lane and its
// gutter. The two science slabs share the same mitre at the curve.
const science=x=>-39.43+.456*(x-31.2);
const lab=x=>-32.84-.306*(x-52);
const east=x=>-26.25+.30*(x-40.8);
export const courts=[
  {rect:[16,-30.28,15.6,6.75,.085],front:'south',planters:[0,1]},
  {rect:[35,-23.94,14.8,4.7],front:'south',planters:[4,5],min:east},
  {rect:[15,-18.95,19.5,1.65]},
  {rect:[26,-24.48,2.02,12.81]},
  {rect:[30.1,-24.4,6.2,2.01,.075]},
  {rect:[24.55,-29.74,1.49,2.34,.074]},
  {rect:[35.24,-46.2,8.05,16.43],front:'east',planters:[2,3],max:science},
  {rect:[30.02,-46.4,2.43,2.55]},
  {rect:[33.01,-40.04,1.98,5.0,.071],max:science},
  {rect:[34.19,-54.7,2.31,2.1,.074]},
  {rect:[50.4,-39.15,18.93,3.97]},
  {rect:[53.2,-34.62,2.23,5.13],max:lab},
  {rect:[14,6.25,16.3,4.6],front:'north',planters:[6,7]},
  {rect:[12.52,9.88,2.9,2.74,.074]},
];

function contacts(indices){
  return indices.map(i=>{
    const [x,z,w,turned]=beds[i];
    return {x,z,dx:turned ? .43 : w/2,dz:turned ? w/2 : .43};
  });
}

// Only add samples near the base of a wall or planter. The broad, open
// centre is still two triangles. Existing pavement UVs stay in world space.
function axis(bounds,centres){
  const [lo,hi]=bounds;
  const cuts=[lo,hi];
  const add=n=>{if(n>lo+.012&&n<hi-.012)cuts.push(n);};
  if(centres.length){
    add(lo+.14);add(hi-.14);
    for(const [mid,half] of centres)for(const s of [-1,1])
      for(const v of [0,.135,.54])add(mid+s*(half+v));
  }
  cuts.sort((a,b)=>a-b);
  return cuts.filter((n,i)=>!i||n-cuts[i-1]>.01);
}

function shadeAt(x,z,footprints,wall){
  let shade=1;
  for(const p of footprints){
    const d=Math.hypot(Math.max(0,Math.abs(x-p.x)-p.dx),Math.max(0,Math.abs(z-p.z)-p.dz));
    shade=Math.min(shade,1-.38*Math.exp(-d*8)-.10*Math.exp(-d*3));
  }
  if(wall!==undefined)shade=Math.min(shade,.68+.32*THREE.MathUtils.smoothstep(wall,.25,1.45));
  return shade;
}

export function courtGeometry({rect,planters=[],front,min,max}){
  const [x,z,w,d,y=.079]=rect, left=x-w/2,right=x+w/2,top=z-d/2,bottom=z+d/2;
  const footprints=contacts(planters);
  const xs=axis([left,right],footprints.map(p=>[p.x,p.dx]));
  const zs=axis([top,bottom],footprints.map(p=>[p.z,p.dz]));
  const positions=[],colors=[],uv=[],faces=[],n=xs.length;
  const point=(x,y,z,u,v,light)=>{
    positions.push(x,y,z);uv.push(u,v);
    colors.push(light,light*(1-.028*(1-light)),light*(1-.09*(1-light)));
  };
  for(const [j,b] of zs.entries()){
    for(const [i,u] of xs.entries()){
      // Compress the outer row rather than clipping it to a point. No
      // collapsed triangles, even where the contact samples meet the bend.
      const lo=min?Math.max(top,min(u)):top,hi=max?Math.min(bottom,max(u)):bottom;
      const v=lo+(hi-lo)*(b-top)/d;
      const wall=front==='north'?v-top:front==='east'?right-u:front==='south'?bottom-v:undefined;
      const light=shadeAt(u,v,footprints,wall);
      const edge=i===0||i===n-1||j===0||j===zs.length-1;
      point(u,y,v,u,-v,edge&&front?light*.84:light);
      if(!i||!j)continue;
      const a=(j-1)*n+i-1;
      faces.push(a,a+n,a+1,a+1,a+n,a+n+1);
    }
  }
  // Close the formerly paper-thin perimeter below the grass. Vertical
  // courses use separate normals and never contribute a walking surface.
  const rim=[];
  for(let i=0;i<n;i++)rim.push(i);
  for(let i=1;i<zs.length;i++)rim.push(i*n+n-1);
  for(let i=n-2;i>=0;i--)rim.push((zs.length-1)*n+i);
  for(let i=zs.length-2;i>0;i--)rim.push(i*n);
  let distance=0;
  for(let j=0;j<rim.length;j++){
    const a=rim[j]*3,b=rim[(j+1)%rim.length]*3;
    const ax=positions[a],az=positions[a+2],bx=positions[b],bz=positions[b+2];
    const length=Math.hypot(bx-ax,bz-az),k=positions.length/3;
    point(ax,y,az,distance,.18,.77);
    point(bx,y,bz,distance+length,.18,.77);
    point(ax,-.024,az,distance,.06,.47);
    point(bx,-.024,bz,distance+length,.06,.47);
    faces.push(k,k+1,k+2,k+1,k+3,k+2);
    distance+=length;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  return geometry;
}

export function paveCourts(kit){
  const paving=kit.surfaces.pavers('#d5ccbc');
  paving.vertexColors=true;
  for(const court of courts){
    const mesh=new THREE.Mesh(courtGeometry(court),paving);
    mesh.name='Campus court · dressed edge';
    mesh.receiveShadow=true;
    kit.root.add(mesh);
    kit.ground?.add(mesh);
  }
}
