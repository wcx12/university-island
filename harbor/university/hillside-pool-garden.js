import * as THREE from 'three';
import {wetEdge, residencePlatformOutline} from './hillside-terrace-plan.js';

// Two sprigs share a cutout atlas. Drawing the individual leaves here keeps
// the irregular silhouette in close views without a mesh for every leaf.
function foliageAtlas() {
  const tile=128,width=tile*2,rgba=new Uint8Array(width*tile*4);
  for(let k=0;k<rgba.length;k+=4) rgba.set([91,119,69,0],k);
  for(let variety=0;variety<2;variety++) {
    const paint=(x,y,r,g,b)=>{
      const k=(y*width+x+variety*tile)*4;
      rgba[k]=r;rgba[k+1]=g;rgba[k+2]=b;rgba[k+3]=255;
    };
    const stroke=(ax,ay,bx,by,radius,leaf,tone)=>{
      const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
      const x0=Math.max(1,Math.floor(Math.min(ax,bx)-radius)),x1=Math.min(tile-2,Math.ceil(Math.max(ax,bx)+radius));
      const y0=Math.max(1,Math.floor(Math.min(ay,by)-radius)),y1=Math.min(tile-2,Math.ceil(Math.max(ay,by)+radius));
      for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
        const t=((x-ax)*ux+(y-ay)*uy)/len;
        if(t<0 || t>1) continue;
        const side=(y-ay)*ux-(x-ax)*uy;
        const breadth=leaf?radius*Math.pow(Math.sin(Math.PI*t),.81):radius;
        if(Math.abs(side)>breadth) continue;
        if(!leaf) { paint(x,y,99,106,69);continue; }
        const midrib=Math.abs(side)<.56 && t<.85 ? 7 : 0;
        const lit=tone+(side>0?5:-4)+5*t+midrib;
        paint(x,y,79+lit+variety*6,109+lit,66+lit*.72-variety*3);
      }
    };
    const spine=y=>63+5*Math.sin(y*.025+variety*.9)+y*.035;
    for(let y=2;y<110;y+=6) stroke(spine(y),y,spine(y+6),y+6,1.05,false,0);
    for(let side of [-1,1]) for(let j=0;j<5;j++) {
      const y=11+j*17+(side>0?4:0),x=spine(y);
      const reach=(31+14*Math.sin((j+1)*.72))*(.92+.10*Math.sin(j*3+side));
      const ex=x+side*reach,ey=y+21+4*Math.sin(j*1.7);
      stroke(x,y,ex,ey,.86,false,0);
      for(let k=1;k<=4;k++) {
        const t=k/4.6,bx=x+(ex-x)*t,by=y+(ey-y)*t;
        const n=j*7+k*3+side*3+variety;
        const length=11+2.7*Math.sin(n*1.3)+2*variety;
        for(const face of [-1,1]) {
          const lx=bx+side*(face>0?length:.31*length),ly=by+(face>0?-length*.19:length);
          stroke(bx,by,lx,ly,3.6+.7*Math.sin(n)-variety*.42,true,9*Math.sin(n*1.9+face)+j*1.3);
        }
      }
      stroke(ex-3*side,ey-2,ex+8*side,ey+5,3.8,true,10);
    }
    stroke(spine(102),102,spine(117)-2,124,4.5,true,15);
  }
  const atlas=new THREE.DataTexture(rgba,width,tile);
  atlas.name='Pool garden · hand-drawn leaf sprays';atlas.colorSpace=THREE.SRGBColorSpace;
  atlas.magFilter=THREE.LinearFilter;atlas.minFilter=THREE.LinearMipmapLinearFilter;
  atlas.generateMipmaps=true;atlas.needsUpdate=true;
  return atlas;
}

// Use the actual parapet intersection so vines turn down its face even as
// this planting strip narrows from 1.8 m to 0.5 m at the fire-lounge end.
function parapetWidth(x,z,nx,nz) {
  let nearest=Infinity;
  for(let i=0;i<residencePlatformOutline.length;i++) {
    const a=residencePlatformOutline[i],b=residencePlatformOutline[(i+1)%residencePlatformOutline.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],det=nx*dz-nz*dx;
    if(Math.abs(det)<.00001) continue;
    const rx=a[0]-x,rz=a[1]-z,t=(rx*nz-rz*nx)/det,d=(rx*dz-rz*dx)/det;
    if(t>=0 && t<=1 && d>0) nearest=Math.min(nearest,d);
  }
  return nearest;
}

export function addPoolGarden(root) {
  const rows=wetEdge.map(([x,z],i)=>{
    const a=wetEdge[Math.max(0,i-1)],b=wetEdge[Math.min(i+1,wetEdge.length-1)];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/length,nz=(a[0]-b[0])/length;
    return {x,z,nx,nz,span:parapetWidth(x,z,nx,nz)};
  });
  const soilPos=[],soilColors=[],soilFaces=[];
  const mulch=new THREE.Color('#544b3a'),coping=new THREE.Color('#a4a193'),stone=new THREE.Color('#8e8d82');
  for(const row of rows) {
    const {x,z,nx,nz,span}=row,i=soilPos.length/3;
    const lip=span+.024;
    // A honed stone return below the soil hides the side of the raised bed
    // between cascading branches. Duplicate the corner for a crisp arris.
    for(const [w,y,tint] of [[.19,.174,mulch],[span-.065,.174,mulch],[lip,.18,coping],
      [lip,.18,coping],[lip,-.22,stone]]) {
      soilPos.push(x+nx*w,y,z+nz*w);soilColors.push(tint.r,tint.g,tint.b);
    }
    if(i>0) for(const j of [0,1,3]) {
      const a=i-5+j,b=i+j;soilFaces.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const soil=new THREE.BufferGeometry();
  soil.setAttribute('position',new THREE.Float32BufferAttribute(soilPos,3));
  soil.setAttribute('color',new THREE.Float32BufferAttribute(soilColors,3));
  soil.setIndex(soilFaces);soil.computeVertexNormals();
  root.add(new THREE.Mesh(soil,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.98})));

  let seed=71359;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const positions=[],uvs=[],colors=[],faces=[];
  function spray(x,y,z,dx,dy,dz,spread,bow,variety,tint) {
    const first=positions.length/3,len=Math.hypot(dx,dz),sx=-dz/len,sz=dx/len;
    const mirror=random()<.5,twist=(random()-.5)*.60;
    for(let j=0;j<=2;j++) for(let k=0;k<=2;k++) {
      const t=j/2,u=k/2,side=(u-.5)*spread;
      const bend=4*t*(1-t),ridge=(k===1?1:0)*(.04+.08*t),turn=twist*(t-.5);
      positions.push(x+dx*t+side*(sx+turn*sz)+ridge*dx/len,
        y+dy*t+bow*bend+.028*side, z+dz*t+side*(sz-turn*sx)+ridge*dz/len);
      uvs.push((variety+(mirror?1-u:u))*.5,t);
      const v=tint*(.76+t*.26+(k===1?.025:0));colors.push(v,v*(variety?1.02:.96),v*(variety?.94:1.01));
    }
    for(let j=0;j<2;j++)for(let k=0;k<2;k++){
      const a=first+j*3+k;faces.push(a,a+3,a+1,a+1,a+3,a+4);
    }
  }
  let distance=0,next=0;
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    while(next<distance+len) {
      const t=(next-distance)/len,x=a.x+t*dx,z=a.z+t*dz;
      const nx=THREE.MathUtils.lerp(a.nx,b.nx,t),nz=THREE.MathUtils.lerp(a.nz,b.nz,t);
      const span=THREE.MathUtils.lerp(a.span,b.span,t);
      const patch=Math.sin(.75*next+.33*Math.sin(1.63*next));
      const height=.43+.11*patch+.12*Math.sin(next*.34)+.08*random();
      const variety=Math.sin(next*.92+1.5*Math.sin(next*.42))+random()*.43>.25?1:0;
      for(let j=0;j<5;j++) {
        const offset=.20+(span-.32)*(j+.32+.34*random())/5;
        const azimuth=random()*Math.PI*2,reach=.20+.24*random();
        spray(x+nx*offset,.17,z+nz*offset,Math.cos(azimuth)*reach,height*(.64+.68*random()),
          Math.sin(azimuth)*reach,.48+.29*random(),.06+.09*random(),variety,.76+.38*random());
      }
      // Dense patches alternate with glimpses of the stone coping. These
      // branches grow out over the lip before descending along the concrete.
      const drape=.5+.5*Math.sin(next*1.03+.94*Math.sin(next*.62));
      if(random()<.33+drape*.64) {
        const offset=span-.21,reach=.30+random()*.17,slide=(random()-.5)*.49;
        spray(x+nx*offset,.23,z+nz*offset,nx*reach+nz*slide,-(.17+drape*.69)*(.72+.32*random()),
          nz*reach-nx*slide,.40+.26*random(),.16+.07*random(),1,.85+.32*random());
      }
      next+=.16+.125*random();
    }
    distance+=len;
  }
  const foliage=new THREE.BufferGeometry();
  foliage.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  foliage.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  foliage.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  foliage.setIndex(faces);foliage.computeVertexNormals();
  const leaves=new THREE.Mesh(foliage,new THREE.MeshStandardMaterial({map:foliageAtlas(),vertexColors:true,
    alphaTest:.24,side:THREE.DoubleSide,roughness:.88}));
  leaves.name='Cascading pool garden';leaves.receiveShadow=true;
  root.add(leaves);
}
