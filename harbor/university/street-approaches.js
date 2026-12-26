import * as THREE from 'three';

export const approaches=[
  [0,[-124,49],[-65,29],1.5],[1,[-61,24],[-49,9],1.25],
  [13,[-136,73],[-100,89],1.52],[14,[-17,84],[24,88],1.68],
];
export const stripes=[[0,[-81,47]],[2,[-44,-55]],[13,[-126,88]],[14,[18,86]]];

export function nearest(points, [x,z]) {
  let best=0;
  for(let i=1;i<points.length;i++) {
    if((points[i][0]-x)**2+(points[i][1]-z)**2 < (points[best][0]-x)**2+(points[best][1]-z)**2) best=i;
  }
  return best;
}
export function roadside([x,z], index, points, side) {
  const a=points[Math.max(0,index-1)], b=points[Math.min(points.length-1,index+1)];
  const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
  return { x,z,tx:dx/len,tz:dz/len,nx:-dz*side/len,nz:dx*side/len };
}

// Slabs follow the tangent of the outer streets. The kerb and the body
// step down together at a zebra crossing. Colour changes are baked into
// an existing rough granite surface, with no extra material per stone.
export function approachGeometry(samples,side,inner,outer){
  const positions=[],uv=[],colors=[],indices=[];
  const face=(a,b,c)=>side>0?indices.push(a,b,c):indices.push(a,c,b);
  let s=0;
  const courses=8;
  for(const [i,p] of samples.entries()){
    if(i)s+=Math.hypot(samples[i-1].x-p.x,samples[i-1].z-p.z);
    const up=THREE.MathUtils.smoothstep(p.gap,1.04,2.21);
    const lip=.062+.066*up, start=.062+.045*up;
    const offset=2*outer;
    const row=[
      [inner-.11,-.017,.40,.25],
      [inner-.11,lip-.008,.8,.125],
      [inner-.096,lip,1.06,.11],
      [inner+.073,lip,1.02,.01],
      [inner+.09,start,.82,0],
      // Two rows of staggered flags meet the grass, irrespective of the
      // local path width. Run the outer course down into the verge.
      [outer-.006,.107,1.0,-1.35],
      [outer+.09,.091,.73,-1.45],
      [outer+.09,-.017,.46,-1.56],
    ];
    for(const [j,[d,y,light,v]] of row.entries()){
      const x=p.x+p.nx*d,z=p.z+p.nz*d;
      positions.push(x,y,z);
      const wear=.977+.023*Math.sin(x*.58-z*.34)+.017*Math.sin(x*.82+z*.46);
      colors.push(light*wear,light*wear,light*wear*(j<4?.95:1.02));
      uv.push(s+offset,v);
      if(i&&j){
        const a=(i-1)*courses+j-1;
        face(a,a+1,a+courses);face(a+1,a+1+courses,a+courses);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

export function paveApproaches(kit){
  const stone=kit.surfaces.pavers('#cebea5');
  stone.vertexColors=true;
  for(const [routeIndex,from,to,width] of approaches)for(const side of [-1,1]){
    const {points,width:roadWidth}=kit.routes[routeIndex];
    const start=nearest(points,from),end=nearest(points,to);
    const cuts=stripes.filter(([id])=>id===routeIndex).map(([,at])=>points[nearest(points,at)]);
    const inner=roadWidth/2+.18,outer=inner+width;
    let samples=[];
    const finish=()=>{
      if(samples.length>1){
        const mesh=new THREE.Mesh(approachGeometry(samples,side,inner,outer),stone);
        mesh.receiveShadow=true;
        mesh.name='Street approach · '+routeIndex+' / '+side;
        kit.root.add(mesh);kit.ground?.add(mesh);
      }
      samples=[];
    };
    for(let i=Math.min(start,end);i<=Math.max(start,end);i++){
      const p=roadside(points[i],i,points,side);
      const x=p.x+p.nx*outer,z=p.z+p.nz*outer;
      if(!kit.isLand(x,z)||kit.roadDistance(x,z)<inner+.06){finish();continue;}
      p.gap=Math.min(...cuts.map(([a,b])=>Math.hypot(a-p.x,b-p.z)));
      samples.push(p);
    }
    finish();
  }
  // Use the same paint height as the cycle stencils. Individual stripes
  // are paint and must not create 28 raised steps under the traveller.
  const paint=kit.surfaces.asphalt.clone();
  // Retain the asphalt grain under the ivory paint. The albedo map uses
  // roughly 20% linear grey at its midpoint.
  paint.color.setRGB(4.05,3.36,2.25);
  for(const [routeIndex,at] of stripes){
    const {points,width}=kit.routes[routeIndex],i=nearest(points,at);
    const p=roadside(points[i],i,points,1);
    const line=(u,v)=>[p.x+p.tx*u+p.nx*v,p.z+p.tz*u+p.nz*v];
    for(let stripe=-3;stripe<=3;stripe++){
      const r=stripe*width/8;
      kit.polygon(kit.root,[line(-.825,r-.165),line(.825,r-.165),line(.825,r+.165),line(-.825,r+.165)],.068,paint);
    }
  }
}
