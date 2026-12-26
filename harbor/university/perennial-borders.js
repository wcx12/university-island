import * as THREE from 'three';

// Low planting stays below the ground-floor sills. Warm rudbeckia, purple
// salvia and straw-coloured seed heads distinguish the walks through campus.
const foliage = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide});
const pigments = new Map();
function paint(hex) {
  if (!pigments.has(hex)) pigments.set(hex,new THREE.Color(hex));
  return pigments.get(hex);
}

export function plantBorder(parent,x,z,length,width,angle,species,seed,base=.035,planter=false) {
  const p=[],c=[],indices=[];
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const ca=Math.cos(angle),sa=Math.sin(angle);
  function vertex(u,h,v,hex) {
    p.push(x+u*ca-v*sa,base+h,z+u*sa+v*ca);
    const tone=paint(hex);c.push(tone.r,tone.g,tone.b);
    return p.length/3-1;
  }
  const garden=planter==='garden';
  const mulch=garden?0x64523b:species==='reed' ? 0x738965 : 0x887858;
  // One low feathered skirt anchors the clumps into the soil.
  const center=vertex(0,.014,0,mulch),n=28;
  for(let i=0;i<n;i++) {
    const a=2*Math.PI*i/n,edge=.91+.09*random();
    vertex(Math.cos(a)*length*.5*edge,.004,Math.sin(a)*width*.5*edge,mulch);
  }
  for(let i=0;i<n;i++) indices.push(center,1+(i+1)%n,1+i);
  const count=Math.min(95,Math.max(8,Math.ceil(length*width*(planter?16:3.3))));
  const starts=[];
  for(let i=0;i<count;i++) {
    starts.push(indices.length);
    const a=random()*Math.PI*2,r=Math.sqrt(random())*.46;
    const u=planter?(random()-.5)*(length-.21):r*Math.cos(a)*length;
    const v=planter?(random()-.5)*width*.78:r*Math.sin(a)*width;
    const scale=(species==='reed'?.9:planter?.58:.75)*(.55+random()*.75);
    const golden=species==='gold', wild=species==='reed' || species==='grass';
    const shade=wild?0x475f43:0x395e4b, green=wild?0x8c9b61:0x698557;
    for(let j=0;j<6;j++) {
      const d=j*2.399+random(),dx=Math.cos(d),dz=Math.sin(d);
      const h=scale*(.27+random()*.39),span=scale*(.12+random()*.28),w=scale*(wild?.031:.052);
      const b=vertex(u,.008,v,shade);
      const m=vertex(u+dx*span*.42,h*.73,v+dz*span*.42,green);
      const l=vertex(u+dx*span*.44-dz*w,h*.63,v+dz*span*.44+dx*w,shade);
      const s=vertex(u+dx*span*.44+dz*w,h*.67,v+dz*span*.44-dx*w,green);
      const t=vertex(u+dx*span,h*.85,v+dz*span,wild?0xb7b57c:0x94a16b);
      indices.push(b,l,m,b,m,s,l,t,m,m,t,s);
    }
    if(i%3===0) continue;
    const head=scale*(wild?.89:.72), tip=u+.073*Math.cos(i);
    const foot=garden?.007:.04;
    const b=vertex(u-.013,foot,v,shade);
    vertex(u+.015,foot,v,green);vertex(tip,head,v,green);indices.push(b,b+1,b+2);
    if(golden) {
      const mid=vertex(tip,head+.026,v,0x78552e);
      if(garden){
        // A dark raised cone and gently swept petals read from the bench.
        const cone=vertex(tip,head+.038,v,0x764024);
        for(let k=0;k<8;k++){
          const t=k*Math.PI*.25;
          vertex(tip+.016*Math.cos(t),head+.017,v+.016*Math.sin(t),0x6c4128);
        }
        for(let k=0;k<8;k++)indices.push(cone,cone+1+(k+1)%8,cone+1+k);
      }
      for(let k=0;k<8;k++) {
        const t=k*Math.PI*.25,arm=scale*(garden?.129+.012*Math.sin(t*3+i):.092);
        const edge=garden?.31:.24, reach=garden?.81:.45, back=garden?.84:.52;
        const petal=vertex(tip+Math.cos(t-edge)*arm*reach,head+.012,v+Math.sin(t-edge)*arm*reach,0xc99543);
        vertex(tip+Math.cos(t)*arm,head-(garden?.003:.02),v+Math.sin(t)*arm,garden?0xf2c057:0xe2b45e);
        vertex(tip+Math.cos(t+.29)*arm*back,head+.01,v+Math.sin(t+.29)*arm*back,0xe2b45e);
        indices.push(mid,petal,petal+1,mid,petal+1,petal+2);
      }
    } else if(planter) {
      const shift=.04*Math.sin(i*1.32);
      for(let k=0;k<9;k++){
        const d=2.4*k+random(),dx=Math.cos(d),dz=Math.sin(d);
        const lift=.021*scale*k, size=scale*(.065-k*.0035);
        const u0=tip+shift*k/8, v0=v+shift*.5;
        const tone=k<4?0x896c95:k<7?0xa68ab6:0xd1b2d0;
        const petal=vertex(u0,head+lift-.036,v0,0x614970);
        vertex(u0+size*(dx-dz*.57),head+lift+.012,v0+size*(dz+dx*.57),tone);
        vertex(u0+size*(dx+dz*.57),head+lift+.024,v0+size*(dz-dx*.57),tone);
        indices.push(petal,petal+1,petal+2);
      }
    } else {
      const top=vertex(tip+.013,head+.14*scale,v,wild?0xd0b481:0xbeb1ce);
      const bottom=vertex(tip,head-.12*scale,v,wild?0x967d54:0x75657e);
      for(let k=0;k<5;k++) {
        const d=k*2*Math.PI/5,w=scale*(wild?.029:.047);
        vertex(tip+w*Math.cos(d),head-.018,v+w*Math.sin(d),wild?0xb6a16d:0x9f8eaf);
      }
      for(let k=0;k<5;k++) indices.push(top,bottom+1+k,bottom+1+(k+1)%5,bottom,bottom+1+(k+1)%5,bottom+1+k);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  // Keep the mulch and a mix of seed heads and blades at every distance.
  // An entire plant travels together, including its stem and all petals.
  const bands=geometry.userData.detailBands=[[0,starts[0],0]];
  for(const [i,start] of starts.entries()){
    bands.push([start,(starts[i+1]??indices.length)-start,(i+Math.floor(i/3))%3]);
  }
  const bed=new THREE.Mesh(geometry,foliage);
  bed.name='Campus perennial border';bed.receiveShadow=true;
  parent.add(bed);
}

export function campusBorders(kit,vacant) {
  const plots=[
    [-45.1,-62.4,5.5,1.55,1.53,'salvia'],[-28.8,-62.5,6,1.8,1.5,'salvia'],
    [.95,-47,7.1,1.4,1.54,'gold'],[17.3,-47,6,1.5,1.55,'gold'],
    [-40.9,-2.5,3.6,1.18,1.50,'salvia'],[-26.4,-.5,5.3,1.2,1.58,'salvia'],
    [123.8,-41.4,6,1.6,1.5,'grass'],[106.6,-43.4,4.9,1.4,1.41,'grass'],
    [-125.3,80.4,5.4,1.35,1.5,'gold'],[13.7,77.8,4.3,1.5,1.62,'salvia'],
    [-40.7,26.6,6,1.4,.06,'grass']
  ];
  plots.forEach(([x,z,l,w,a,s],i)=>plantBorder(kit.root,x,z,l,w,a,s,912+i));
  // Position meadow drifts in unoccupied roadside ground, outside junctions
  // and the reserved playing areas. Avoid advancing the world layout RNG.
  let seed=4609;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let planted=0;
  for(let i=0;i<700 && planted<28;i++) {
    const x=rand()*290-145,z=rand()*214-105,l=2.1+rand()*2.7;
    if(!vacant(x,z,l*.54) || kit.roadDistance(x,z)>8.3) continue;
    plantBorder(kit.root,x,z,l,1.4+.8*rand(),rand()*Math.PI,planted%4?'grass':'gold',6001+i);
    planted++;
  }
}
