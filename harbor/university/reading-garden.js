import * as THREE from 'three';
import {plantBorder} from './perennial-borders.js';

// These are the four small reading gardens already on the terrain survey.
// Preserve their decagonal outline, positions, bench bearings and spacing.
const tau=2*Math.PI;
const stone=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true});
const pigment=new THREE.Color();
function writer(){
  const positions=[],colors=[],indices=[];
  function vertex(x,y,z,tone,shade=1){
    pigment.setHex(tone).multiplyScalar(shade);
    colors.push(pigment.r,pigment.g,pigment.b);positions.push(x,y,z);
    return positions.length/3-1;
  }
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d);}
  function tri(a,b,c){indices.push(a,b,c);}
  function finish(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  return {vertex,quad,tri,finish};
}
function corner(r,y,a){
  return [r*Math.sin(a),y,r*Math.cos(a)];
}

export function gardenStone(scale,seed){
  const {vertex,quad,tri,finish}=writer();
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Use the chord of each original side, including for the narrow joints.
  function ring(n,r,y,a,tone,gain){
    const step=tau/n,local=a-step*Math.floor(a/step);
    const radial=r*scale*Math.cos(step*.5)/Math.cos(local-step*.5);
    const [x,py,z]=corner(radial,y,a);
    if(y<=.165){
      const d=Math.hypot(x-3*scale,Math.abs(z-.42)-.63);
      gain*=.57+.43*THREE.MathUtils.smoothstep(d,.015,.66);
    }
    return vertex(x,py,z,tone,gain);
  }
  function blocks(n,count,sections,tones,seam){
    for(let i=0;i<n*count;i++){
      const a=tau*i/(n*count),b=tau*(i+1)/(n*count);
      const tint=tones[Math.floor(rng()*tones.length)],light=.91+rng()*.16;
      const first=ring(n,sections[0][0],sections[0][1],a,tint,sections[0][2]*light);
      for(const [r,y,gain] of sections.slice(1))ring(n,r,y,a,tint,gain*light);
      const len=sections.length;
      // Parallel mortar lines interrupt the rim, without leaving holes in it.
      for(const [r,y,gain] of sections)ring(n,r,y,b-seam,tint,gain*light);
      for(let k=1;k<len;k++){
        const v=first+k-1;quad(v,v+len,v+len+1,v+1);
      }
      const joint=first+2*len;
      for(const t of [b-seam,b])for(const [r,y,gain] of sections)
        ring(n,r,y,t,0x817970,gain*.83);
      for(let k=1;k<len;k++){
        const v=joint+k-1;quad(v,v+len,v+len+1,v+1);
      }
    }
  }
  blocks(10,3,[
    [3.8,-.024,.51],[3.8,.132,.83],[3.775,.16,1.05],[3.15,.16,.97],[2.76,.16,.57],[2.52,.16,.38],
  ],[0xb6b3a0,0xc3bba9,0xc3beaa,0xb9b59f],.0048);
  blocks(8,2,[
    [2.8,.085,.43],[2.735,.283,.80],[2.73,.33,.57],[2.78,.34,.64],[2.78,.414,.92],
    [2.75,.442,1.12],[2.48,.442,1.0],[2.45,.419,.78],[2.45,.315,.48],
  ],[0xcac2ac,0xc4bfac,0xc5bfaa,0xc2bca4],.006);
  // Share pigment at the corners of neighbouring patches. The subtle
  // mottling should follow the soil instead of radiating from the trunk.
  const center=vertex(0,.399,0,0x534938,.57),soil=[0x7a704b,0x7a6746,0x6f6542,0x706047];
  let prior;
  for(const [r,y,gain] of [[.39,.398,.72],[.93,.397,1],[1.41,.405,.97],[1.96,.398,.87],[2.455,.376,.66]]){
    const rim=r>2;
    const row=Array.from({length:32},(_,i)=>{
      const a=tau*(i+(rim?0:(rng()-.5)*.46))/32;
      const radius=r+(rim?0:(rng()-.5)*.27),height=y+(rim?0:(rng()-.5)*.012);
      return ring(8,radius,height,a,soil[Math.floor(rng()*soil.length)],gain*(.89+rng()*.22));
    });
    for(const [i,k] of row.entries()){
      const j=(i+1)%32;
      if(prior)quad(k,row[j],prior[j],prior[i]);
      else tri(k,row[j],center);
    }
    prior=row;
  }
  return finish();
}

export function addReadingGarden(kit,x,z,scale){
  const seed=Math.round((x+211)*119+(z+133)*307);
  const seat=new THREE.Mesh(gardenStone(scale,seed),stone);
  seat.name='Reading garden · limestone and leaf mould';
  seat.position.set(x,0,z);seat.castShadow=seat.receiveShadow=true;
  kit.root.add(seat);kit.ground?.add(seat);
  // Longer sweeps of one species break up the old evenly-spaced blocks.
  // Keep the nearest bed low enough to see the book and the seat across it.
  for(let i=0;i<7;i++){
    const angle=i*tau/7+.16*Math.sin(i*5.73+seed);
    const distance=scale*(1.59+.23*Math.sin(3*angle+seed));
    const type=[0,1,4,5].includes(i)?'gold':'salvia';
    const px=x+Math.cos(angle)*distance, pz=z+Math.sin(angle)*distance;
    plantBorder(kit.root,px,pz,(1.22+.23*Math.sin(i*6.99+seed))*scale,
      (.63+.13*Math.cos(3.72*i))*scale,angle+Math.PI*.5,type,seed+137*i,.362,'garden');
  }
}

// A bevel catches the last grazing light. Slightly darker fibres return at
// the ends of the boards and where the iron supports join the timber.
export function seatSlats(){
  const {vertex,quad,tri,finish}=writer();
  function slat(y,z,h,d,tilt,col,shift){
    const c=Math.cos(tilt),s=Math.sin(tilt),lip=.014;
    const contour=[[h,d-lip],[h-lip,d],[-h+lip,d],[-h,d-lip],[-h,-d+lip],
      [-h+lip,-d],[h-lip,-d],[h,-d+lip]];
    const at=(x,v,w,tone,light)=>vertex(x,y+c*v-s*w,z+s*v+c*w,tone,light);
    const xs=[-.875,-.853,-.625,-.17,.41,.625,.853,.875];
    const count=contour.length;
    const start=xs.map((x,i)=>{
      const end=i===0||i===xs.length-1, gain=end?.83:i===2||i===5?.86:1;
      return contour.map(([v,w],j)=>{
        const grain=.94+.07*Math.sin(shift+j*8.71+i*.91);
        const bevel=end?.88:1;
        return at(x,v*bevel,w*bevel,col,grain*gain*(v<0?.76:1));
      })[0];
    });
    for(let i=1;i<xs.length;i++)for(let k=0;k<count;k++){
      const m=(k+1)%count;
      quad(start[i-1]+k,start[i-1]+m,start[i]+m,start[i]+k);
    }
    for(let i=1;i<count-1;i++){
      const lo=start[0],hi=start.at(-1);
      tri(lo,lo+i+1,lo+i);tri(hi,hi+i,hi+i+1);
    }
    for(const x of [-.63,.63]){
      const pin=(a,r)=>tilt?at(x+Math.cos(a)*r,Math.sin(a)*r,d+.0015,0x423c32,.86):
        at(x+Math.cos(a)*r,h+.0015,-Math.sin(a)*r,0x423c32,.86);
      const mid=pin(0,0);
      for(let j=0;j<6;j++)tri(mid,pin(j*tau/6,.014),pin((j+1)*tau/6,.014));
    }
  }
  for(let i=0;i<3;i++)slat(.53,(i-1)*.19,.049,.077,0,[0x936546,0x88593c,0x976745][i],i);
  for(const y of [.81,1.03])slat(y,-.25-(y-.81)*.18,.082,.045,-.18,y===.81?0x976745:0xa17253,y*3);
  return finish();
}

export function addSeatSlats(parent){
  const timber=new THREE.Mesh(seatSlats(),stone);
  timber.name='Reading garden · planed cedar';timber.castShadow=timber.receiveShadow=true;
  parent.add(timber);
}
