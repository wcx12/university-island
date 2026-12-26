import * as THREE from 'three';

// Periodic value noise keeps the edges of each painted ground tile continuous.
function noiseGrid(count, random) {
  const values=Float32Array.from({length:count*count},random);
  return (u,v)=>{
    const x=u*count, y=v*count;
    const ix=Math.floor(x)%count, iy=Math.floor(y)%count;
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

export function createGroundSurfaces() {
  let seed=0x812ba1;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const broad=noiseGrid(5,random), clumps=noiseGrid(17,random), grain=noiseGrid(45,random);
  const meadow=tile(64,(u,v,i,p)=>{
    // Yellow-green open meadow blends into cooler patches of thicker grass.
    const dry=THREE.MathUtils.clamp((.7*broad(u,v)+.3*clumps(u,v)-.5)*2.6,-1,1);
    p[i]=218+32*dry; p[i+1]=228+13*dry; p[i+2]=225-24*dry; p[i+3]=255;
  });

  function surface(name,base,meters,coarse,medium,fine) {
    const map=tile(256,(u,v,i,p)=>{
      const grainValue=random();
      let value=(broad(u,v)-.5)*coarse+(clumps(u,v)-.5)*medium+(grain(u,v)-.5)*fine;
      value+=(grainValue-.5)*fine;
      if(name==='lawn') {
        // Soft clusters of blades, with a brighter tip on their sunlit side.
        value+=(grain(u,(v+.009)%1)-grain(u,v))*16;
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
          for(let c=0;c<3;c++) p[i+c]=THREE.MathUtils.lerp(base[c],231-c*8-fleck,paint)+value;
          p[i+3]=255;
          return;
        }
      } else if(name==='curb') {
        const along=v*4, joint=Math.min(along%1,1-along%1);
        value-=23*(1-THREE.MathUtils.smoothstep(joint,.002,.027));
      } else if(name==='pavers') {
        const row=v*4, col=u*2+(Math.floor(row)%2)*.5;
        const near=Math.min((row%1)*.5,(1-row%1)*.5,col%1,1-col%1);
        value+=((Math.floor(row)*5+Math.floor(col)*3)%7-3)*1.7;
        value-=38*(1-THREE.MathUtils.smoothstep(near,.003,.018));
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
  const lawn=surface('lawn',[137,166,113],6.3,31,19,9);
  const sand=surface('sand',[218,196,157],3.5,8,8,11);
  const asphalt=surface('asphalt',[129,132,134],6.8,10,5,6);
  asphalt.map.anisotropy=8;
  const gravel=surface('gravel',[198,161,117],3.4,12,15,18);
  const curb=surface('curb',[192,184,167],4.8,7,6,6);
  const dirtEdge=surface('trail shoulder',[169,149,116],3.4,12,9,12);
  const pavers=surface('pavers',[249,248,245],2.7,4,4,7);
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
  // A second, much larger pigment wash breaks up repetition from map height.
  // The lawn's ShapeGeometry UVs are surveyed world metres, even after batching.
  lawn.onBeforeCompile=shader=>{
    shader.uniforms.meadowMap={value:meadow};
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>',
      '#include <map_pars_fragment>\nuniform sampler2D meadowMap;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb *= texture2D(meadowMap,vMapUv*.027+vec2(.39,.68)).rgb*1.13;');
  };
  lawn.customProgramCacheKey=()=>'campus-meadow-wash';
  return {lawn,sand,asphalt,cycle,gravel,curb,dirtEdge,drain,
    pavers(tint) {
      const stone=pavers.clone();
      stone.color.set(tint);
      return stone;
    }};
}
