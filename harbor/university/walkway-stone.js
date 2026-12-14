import * as THREE from 'three';

// The kerb, running bond, ribbed guide tiles and warning studs occupy separate
// columns of one atlas. Only the longitudinal direction wraps around a bend.
export function walkwayStone() {
  const w=512,h=1024;
  const pixels=new Uint8Array(w*h*4);
  let seed=1093;
  function noise() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const shades=Array.from({length:128},()=>18*noise()-9);
  const joint=t=>Math.abs(t-Math.round(t));
  for(let j=0;j<h;j++) {
    const along=(j+.5)/h*24;
    for(let i=0;i<w;i++) {
      const border=i<256, studs=i>=480;
      const across=border?(i+.5)/256:(i-255.5)/224;
      const edge=Math.min(across,1-across);
      let color, col, row;
      let light=(noise()-.5)*18+(noise()>.955?-20:0);
      if(studs) {
        color=[213,166,96];
        col=(i-479.5)/32; row=along;
        const u=(col*5)%1-.5,v=(row*5)%1-.5;
        if(u*u+v*v<.119) light+=(v-u)*60+6;
      } else if(edge<.09) {
        color=border ? [207,200,183] : [164,124,95];
        col=edge/.09; row=along/3;
        light-=11*(1-col);
      } else if(border && across>=.50 && across<.64) {
        color=[213,172,102];
        col=(across-.50)/.14; row=along;
        const groove=(col*4)%1;
        light+=groove<.25?-18:groove<.43?19:groove<.61?10:-6;
      } else {
        color=border?[189,181,166]:[213,195,166];
        col=border ? (across<.5?(across-.09)*3/.41:(across-.64)*2/.27) : (across-.09)*6/.82;
        row=along/2+(Math.floor(col)%2)*.5;
        if(!border && (across<.125 || across>.875)) color=[231,213,174];
      }
      light+=shades[(Math.floor(col)*19+Math.floor(row)%12*5)%128];
      const d=Math.min(joint(col),joint(row)*(studs?1:1.6));
      light+=d<.018?-44:d<.043?((col%1<.5 && row%1<.5)?12:-9):0;
      const offset=(j*w+i)*4;
      for(let c=0;c<3;c++) pixels[offset+c]=Math.min(255,color[c]+light);
      pixels[offset+3]=255;
    }
  }
  const map=new THREE.DataTexture(pixels,w,h);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.anisotropy=4; map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({name:'Campus dressed stone and tactile paving',map,roughness:.95,flatShading:true});
}
