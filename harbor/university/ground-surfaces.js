import * as THREE from 'three';

// Periodic value noise keeps the edges of each painted ground tile continuous.
function noiseGrid(count, random) {
  const values=Float32Array.from({length:count*count},random);
  return (u,v)=>{
    const x=u*count, y=v*count;
    const ix=(Math.floor(x)+count)%count, iy=(Math.floor(y)+count)%count;
    const nx=(ix+1)%count, ny=(iy+1)%count;
    const dx=x-Math.floor(x), dy=y-Math.floor(y);
    const a=dx*dx*(3-2*dx), b=dy*dy*(3-2*dy);
    const top=values[iy*count+ix]*(1-a)+values[iy*count+nx]*a;
    const bottom=values[ny*count+ix]*(1-a)+values[ny*count+nx]*a;
    return top+(bottom-top)*b;
  };
}

function tile(size,paint) {
  const pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    paint(x/size,y/size,4*(y*size+x),pixels);
  }
  const texture=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

// Project the existing walk and road edges onto one island-wide pigment
// sheet. Painting only their narrow bounding boxes avoids a nearest-road
// query for every pixel. Coordinates follow ShapeGeometry's (x,-z) UVs.
const sheetWidth=416;
function vergeWear(routes,size){
  const scale=size/sheetWidth, wear=new Float32Array(size*size);
  for(const {points,width,kind} of routes){
    const reach=(width*.5+(kind==='paved'?1.39:1.96))*scale;
    const power=kind==='paved'?.64:1;
    for(let k=1;k<points.length;k++){
      const ax=points[k-1][0]*scale+size*.5,ay=-points[k-1][1]*scale+size*.5;
      const bx=points[k][0]*scale+size*.5,by=-points[k][1]*scale+size*.5;
      const dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy;
      if(!den)continue;
      const left=Math.max(0,Math.floor(Math.min(ax,bx)-reach)), right=Math.min(size-1,Math.ceil(Math.max(ax,bx)+reach));
      const top=Math.max(0,Math.floor(Math.min(ay,by)-reach)),bottom=Math.min(size-1,Math.ceil(Math.max(ay,by)+reach));
      for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
        const x=i+.5-ax,y=j+.5-ay, f=Math.max(0,Math.min(1,(dx*x+dy*y)/den));
        const gap=Math.sqrt((x-dx*f)**2+(y-dy*f)**2);
        const rub=power*(1-THREE.MathUtils.smoothstep(gap,width*.42*scale,reach));
        wear[j*size+i]=Math.max(wear[j*size+i],rub);
      }
    }
  }
  return wear;
}

function meadowWash(routes,random){
  const size=512,wear=vergeWear(routes,size);
  const sun=noiseGrid(13,random),wet=noiseGrid(39,random);
  const marks=noiseGrid(118,random),dapple=noiseGrid(207,random);
  return tile(size,(u,v,i,p)=>{
    const a=sun(u,v)-.5, b=wet(u,v)-.5;
    // Bent contours give warm dry banks, cool hollows and worn ochre edges.
    const x=u+.034*a+.013*b, y=v+.021*b-.027*a;
    const c=marks(x,y)-.5,d=dapple(x,y)-.5;
    const dry=THREE.MathUtils.clamp((sun(x,y)-.5)*1.32+.77*(wet(x,y)-.5)+.36*c,-1,1);
    const light=22*c+14*d+16*b;
    const edge=wear[i>>2]*(.84+.42*c+.37*d);
    p[i]=Math.min(255,210+light+37*dry+39*edge);
    p[i+1]=Math.min(255,221+light+14*dry-29*edge);
    p[i+2]=Math.min(255,215+light-24*dry-49*edge);
    p[i+3]=255;
  });
}

// Tint the surveyed turf itself. A second opaque polygon would erase its
// brush marks, and one plane per grove would add a draw for every patch.
function underTrees(sheet,x,z,a,b,kind){
  const {width:n,data}=sheet.image,scale=n/sheetWidth;
  const ox=(sheetWidth*.5+x)*scale,oy=(sheetWidth*.5-z)*scale;
  const rx=a*scale,ry=b*scale;
  const lo=(v,r)=>Math.max(0,Math.floor(v-r*1.2));
  const hi=(v,r)=>Math.min(n-1,Math.ceil(v+r*1.2));
  const tint=kind==='pine'?[-26,-16,-5]:kind==='sycamore'?[21,4,-31]:[-10,2,16];
  for(let j=lo(oy,ry);j<=hi(oy,ry);j++)for(let i=lo(ox,rx);i<=hi(ox,rx);i++){
    const u=(i+.5-ox)/rx,v=(j+.5-oy)/ry;
    const k=(j*n+i)*4;
    const slope=.088*Math.cos(9*u+v*3)+.058*Math.sin(8*v-u*5);
    const stain=1-THREE.MathUtils.smoothstep(Math.hypot(u,v)+slope,.32,1.04);
    if(!stain)continue;
    const flicker=1+.12*Math.cos(18*u-13*v)+.13*Math.sin(17*v+7*u);
    for(let c=0;c<3;c++)data[k+c]=THREE.MathUtils.clamp(Math.round(data[k+c]+tint[c]*stain*flicker),0,255);
  }
  sheet.needsUpdate=true;
}

// A few strokes in each clump, darker at the base. Mip filtering lets the
// close detail disappear naturally at a distance, without more grass meshes.
function grassStrokes(map,random) {
  const {width:w,data:p}=map.image;
  for(let patch=0;patch<2800;patch++){
    const x=random()*w,y=random()*w,dir=(random()-.5)*1.6;
    for(let stroke=0;stroke<3;stroke++){
      const len=2+Math.floor(random()*5);
      const angle=dir+stroke*.42-.42;
      const dx=Math.sin(angle),dy=Math.cos(angle);
      const warm=random()*9-3;
      for(let step=0;step<len;step++){
        const i=Math.floor(w+x+dx*step+stroke)%w, j=Math.floor(w+y+dy*step)%w;
        const k=(j*w+i)*4;
        const value=Math.round(-10+step*24/(len-1));
        p[k]=THREE.MathUtils.clamp(p[k]+value+warm,0,255);
        p[k+1]=THREE.MathUtils.clamp(p[k+1]+value,0,255);
        p[k+2]=THREE.MathUtils.clamp(p[k+2]+value-warm,0,255);
      }
    }
  }
}

export function createGroundSurfaces(routes=[]) {
  let seed=0x812ba1;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const broad=noiseGrid(5,random), clumps=noiseGrid(17,random), grain=noiseGrid(45,random);
  const meadow=meadowWash(routes,random);

  function surface(name,base,meters,coarse,medium,fine) {
    const map=tile(256,(u,v,i,p)=>{
      const grainValue=random();
      let value=(broad(u,v)-.5)*coarse+(clumps(u,v)-.5)*medium+(grain(u,v)-.5)*fine;
      value+=(grainValue-.5)*fine;
      if(name==='lawn') {
        // Soft clusters of blades, with a brighter tip on their sunlit side.
        value+=(grain(u,(v+.009)%1)-grain(u,v))*9;
      } else if(name==='asphalt' || name==='gravel' || name==='cycle') {
        if(grainValue>(name==='asphalt'?.992:.963)) value+=name==='gravel'?19:14;
        if(grainValue<.032) value-=11;
        if(name==='cycle') {
          // The white separator is part of the resin surface, so both
          // edges have the same filtering through bends and at map scale.
          const paint=THREE.MathUtils.smoothstep(u+.009*(grain(u,v)-.5),.927,.948);
          const wear=27*(1-THREE.MathUtils.smoothstep(u,0,.09));
          const pigment=1-THREE.MathUtils.smoothstep(Math.abs(u-.5),.08,.35);
          const fleck=grainValue<.012?55:0;
          value+=5*pigment-wear;
          for(let c=0;c<3;c++) p[i+c]=THREE.MathUtils.clamp(THREE.MathUtils.lerp(base[c],231-c*8-fleck,paint)+value,0,255);
          p[i+3]=255;
          return;
        }
      } else if(name==='curb') {
        const along=v*4, joint=Math.min(along%1,1-along%1);
        value-=35*(1-THREE.MathUtils.smoothstep(joint,.002,.032));
        value+=4*(1-THREE.MathUtils.smoothstep(joint,.031,.073));
      } else if(name==='pavers') {
        const row=v*4, col=u*2+(Math.floor(row)%2)*.5;
        const near=Math.min((row%1)*.5,(1-row%1)*.5,col%1,1-col%1);
        value+=((Math.floor(row)*5+Math.floor(col)%2*3)%7-3)*2.5;
        value-=39*(1-THREE.MathUtils.smoothstep(near,.003,.018+grain(u,v)*.006));
        if((row%1)<.053 || (col%1)<.029) value+=6;
      }
      p[i]=Math.min(255,base[0]+value);
      p[i+1]=Math.min(255,base[1]+value);
      p[i+2]=Math.min(255,base[2]+value);
      p[i+3]=255;
    });
    map.name='Campus '+name;
    map.colorSpace=THREE.SRGBColorSpace;
    map.repeat.setScalar(1/meters);
    const material=new THREE.MeshStandardMaterial({map,roughness:1});
    material.name='Campus '+name;
    return material;
  }
  const lawn=surface('lawn',[144,163,114],4.8,3,9,10);
  grassStrokes(lawn.map,random);
  const sand=surface('sand',[218,196,157],3.5,8,8,11);
  const asphalt=surface('asphalt',[124,126,127],6.8,10,8,10);
  asphalt.map.anisotropy=8;
  const gravel=surface('gravel',[198,161,117],3.4,12,15,18);
  const curb=surface('curb',[192,184,167],4.8,7,6,6);
  const dirtEdge=surface('trail shoulder',[169,149,116],3.4,12,9,12);
  const pavers=surface('pavers',[242,241,237],2.7,9,7,11);
  const cycle=surface('cycle',[74,130,117],3.6,7,11,13);
  cycle.map.repeat.x=1;
  cycle.map.anisotropy=8;
  const drainTile=tile(64,(u,v,i,p)=>{
    const edge=Math.min(u,1-u,v*2,(1-v)*2);
    const slot=(v*9)%1, lip=THREE.MathUtils.smoothstep(edge,.075,.12);
    const iron=83+5*(grain(u,v)-.5)+(edge<.035?17:0);
    const shade=slot<.47?26*lip:slot<.59?-11*lip:0;
    p[i]=iron-shade; p[i+1]=iron+2-shade; p[i+2]=iron-shade; p[i+3]=255;
  });
  drainTile.colorSpace=THREE.SRGBColorSpace;
  const drain=new THREE.MeshStandardMaterial({map:drainTile,roughness:.82});
  // The wash is sampled only once, even where several paths cross.
  // The lawn's ShapeGeometry UVs are surveyed world metres, even after batching.
  lawn.onBeforeCompile=shader=>{
    shader.uniforms.meadowMap={value:meadow};
    shader.uniforms.meadowScale={value:1/(sheetWidth*lawn.map.repeat.x)};
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>',
      '#include <map_pars_fragment>\nuniform sampler2D meadowMap;\nuniform float meadowScale;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb *= texture2D(meadowMap,vMapUv*meadowScale+vec2(.5)).rgb*1.15;');
  };
  lawn.customProgramCacheKey=()=>'campus-meadow-wash';
  return {lawn,sand,asphalt,cycle,gravel,curb,dirtEdge,drain,
    grove(x,z,a,b,kind){underTrees(meadow,x,z,a,b,kind);},
    pavers(tint) {
      const stone=pavers.clone();
      stone.color.set(tint);
      return stone;
    }};
}
