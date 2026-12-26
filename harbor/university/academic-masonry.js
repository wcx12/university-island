import * as THREE from 'three';

const bricks = new Map();

// A repeating running bond, measured in island units. All elevations of a
// building share the texture and its mipmaps, including the reveals of arches.
function brickMaterial(red) {
  if (bricks.has(red)) return bricks.get(red);
  const width=512, height=256, pixels=new Uint8Array(width*height*4);
  const brick=red ? [166,85,60] : [189,119,90];
  const joint=red ? [161,126,99] : [182,147,117];
  let seed=711;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const burns=Array.from({length:128},()=>[rand()*21-10,rand()*12-6,rand()*.33]);
  for (let y=0;y<height;y++) {
    const row=y>>4, v=y%16;
    for (let x=0;x<width;x++) {
      const stagger=x+32*(row%2), col=(stagger>>6)%8, u=stagger%64;
      const edge=Math.min(u,63-u,v,15-v);
      const [tint,heat,grit]=burns[row*8+col];
      const fleck=(rand()-.5)*15;
      const firing=3.9*Math.sin(u*.12+row*1.7)+2.9*Math.sin(u*.26+v*.43+col*3);
      const nick=edge===1 && rand()<grit;
      const light=(v===1?-18:v===14?9:0)+fleck+firing;
      const i=(y*width+x)*4;
      for (let k=0;k<3;k++) {
        const clay=brick[k]+tint+light+(1-k)*heat;
        const mix=edge===0?.72:nick?.49:0;
        pixels[i+k]=Math.round((joint[k]+fleck)*mix+clay*(1-mix));
      }
      pixels[i+3]=255;
    }
  }
  const map=new THREE.DataTexture(pixels,width,height);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true; map.anisotropy=4; map.needsUpdate=true;
  const mat=new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.98});
  bricks.set(red,mat);
  return mat;
}

export function masonry(group,geometry,x,y,z,red=false) {
  const {position,normal}=geometry.attributes, uv=[],color=[];
  for (let i=0;i<position.count;i++) {
    const dx=position.getX(i)+x, dy=position.getY(i)+y, dz=position.getZ(i)+z;
    const nx=Math.abs(normal.getX(i)), nz=Math.abs(normal.getZ(i));
    const top=Math.abs(normal.getY(i))>Math.max(nx,nz);
    uv.push((nx>nz && !top ? dz : dx)/4.32,(top ? dz : dy)/2.72);
    const rise=THREE.MathUtils.smoothstep(dy,0,4.6);
    const dry=.86+.14*rise+.029*Math.sin(.49*dx-.32*dz);
    color.push(dry,dry+.021*(1-rise),dry+.019*(1-rise));
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const surface=new THREE.Mesh(geometry,brickMaterial(red));
  surface.position.set(x,y,z);
  surface.castShadow=surface.receiveShadow=true;
  group.add(surface);
  return surface;
}

export function brickBox(group,x,y,z,w,h,d,red=false) {
  return masonry(group,new THREE.BoxGeometry(w,h,d),x,y,z,red);
}
