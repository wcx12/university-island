import * as THREE from 'three';

const bricks = new Map();

// A repeating running bond, measured in island units. All elevations of a
// building share the texture and its mipmaps, including the reveals of arches.
function brickMaterial(red) {
  if (bricks.has(red)) return bricks.get(red);
  const width=256, height=128, pixels=new Uint8Array(width*height*4);
  const brick=red ? [166,85,60] : [189,119,90];
  const joint=red ? [182,145,117] : [197,160,130];
  for (let y=0;y<height;y++) {
    const row=y>>4, v=y%16;
    for (let x=0;x<width;x++) {
      const stagger=x+32*(row%2), col=(stagger>>6)%4, u=stagger%64;
      const edge=Math.min(u,63-u,v,15-v);
      const tint=((col*19+row*37+col*row*5)%23-11)*.65;
      const fleck=(((x*17+y*71)^(x*y))%13-6)*.40;
      const firing=2.8*Math.sin(u*.12+row*1.7)+2.1*Math.sin(u*.26+v*.43+col*3);
      const light=(v===1 ? -14 : v===14 ? 7 : 0)+fleck+firing;
      const i=(y*width+x)*4;
      for (let k=0;k<3;k++) {
        const clay=brick[k]+tint+light;
        pixels[i+k]=Math.round(edge===0 ? joint[k]*.77+clay*.23 : clay);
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
  const mat=new THREE.MeshStandardMaterial({map,roughness:.96});
  bricks.set(red,mat);
  return mat;
}

export function masonry(group,geometry,x,y,z,red=false) {
  const {position,normal}=geometry.attributes, uv=[];
  for (let i=0;i<position.count;i++) {
    const dx=position.getX(i)+x, dy=position.getY(i)+y, dz=position.getZ(i)+z;
    const nx=Math.abs(normal.getX(i)), nz=Math.abs(normal.getZ(i));
    const top=Math.abs(normal.getY(i))>Math.max(nx,nz);
    uv.push((nx>nz && !top ? dz : dx)/2.16,(top ? dz : dy)/1.36);
  }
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
