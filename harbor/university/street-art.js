import * as THREE from 'three';

// Small repeating finishes use the same world scale on a wide chimney and a
// narrow pier. Mipmaps let the courses resolve to a continuous tone from above.
function tile(paint) {
  const size=128, bytes=new Uint8Array(size*size*4);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    bytes.set(paint(x,y),4*(y*size+x));
  }
  const texture=new THREE.DataTexture(bytes,size,size);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

function brick(x,y) {
  const row=y>>4, course=(x+(row%2)*16)%128, joint=course%32;
  const fleck=(((x*17+y*71)^(x*y))%19)-9;
  if (y%16<1 || joint<1) return [155+fleck,128+fleck,107+fleck,255];
  const shade=((row*17+(course>>5)*11)%17)-8+fleck*.67+3*Math.sin(x*.25+y*.19)
    +(y%16===14?8:y%16===1?-12:0);
  return [163+shade,96+shade*.88,76+shade*.73,255];
}

function slate(x,y) {
  const row=y>>4, u=(x+16*(row%2))%32;
  const shade=(row*7+Math.floor((x+(row%2)*16)%128/32)*9)%11;
  let light=230+shade+(y%16)*.55;
  if (y%16===0) light=166;
  else if (y%16===1 || u===0) light=204;
  return [light,light,light,255];
}

// The glass contains both the reflected sky and the dark room behind it. A
// diagonal reflection and curtains distinguish neighbouring windows at eye level.
function glazing(x,y) {
  // Reserve the top strip for the louvred attic vents.
  if(y>=112) {
    const rim=x<4 || x>123 || y<114 || y>125;
    const light=rim?132:(y%4<2?78:108);
    return [light+2,light+10,light,255];
  }
  const u=x%64, pane=x>>6, v=y/110;
  let r=83+58*v, g=110+55*v, b=113+56*v;
  const reflection=(u+28*v)%64;
  if (reflection>25 && reflection<38) { r+=13; g+=13; b+=11; }
  const edge=pane ? 63-u : u;
  if (edge<8+9*v+2*Math.sin(v*5)) {
    const fold=6*Math.cos(edge*1.6);
    r=188+fold; g=164+fold; b=130+fold;
  }
  if (y<6 || y>104 || x<4 || x>123) {r=58;g=69;b=64;}
  if (Math.abs(x-64)<3 || Math.abs(y-75)<2) {r=190;g=181;b=153;}
  return [r,g,b,255];
}

function mesh(group,geometry,material,x,y,z) {
  const part=new THREE.Mesh(geometry,material);
  part.position.set(x,y,z); part.castShadow=part.receiveShadow=true; group.add(part);
  return part;
}

export function streetFinishes() {
  const masonry=new THREE.MeshStandardMaterial({map:tile(brick),roughness:.96});
  const glazingMaterial=new THREE.MeshStandardMaterial({map:tile(glazing),roughness:.41,metalness:.06});
  const roofTexture=tile(slate), roofColors=new Map();
  function panel(low,high) {
    const geometry=new THREE.PlaneGeometry(1,1), uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setY(i,(low+uv.getY(i)*(high-low))/128);
    return geometry;
  }
  const lit=glazingMaterial.clone();
  lit.emissive.setHex(0xffaf62);lit.emissiveIntensity=0;lit.userData.lamplight=.53;
  let windowIndex=0;
  const pane=panel(1,109), louvres=panel(112.5,127.5);
  return {
    bricks(group,x,y,z,w,h,d) {
      const geo=new THREE.BoxGeometry(w,h,d);
      const {position,normal,uv}=geo.attributes;
      for (let i=0;i<uv.count;i++) {
        const side=Math.abs(normal.getX(i))>.5, cap=Math.abs(normal.getY(i))>.5;
        uv.setXY(i,(side?position.getZ(i)+d*.5:position.getX(i)+w*.5)/1.44,
          (cap?position.getZ(i)+d*.5:position.getY(i)+h*.5)/1.04);
      }
      return mesh(group,geo,masonry,x,y,z);
    },
    window(group,x,y,z,w,h,rotation=0) {
      const part=mesh(group,pane,(++windowIndex%5<2)?lit:glazingMaterial,x,y,z);
      part.rotation.y=rotation; part.scale.set(w,h,1); part.castShadow=false;
    },
    vent(group,y,z) {
      const part=mesh(group,louvres,glazingMaterial,0,y,z);
      part.scale.set(.46,.26,1); part.castShadow=false;
    },
    roof(group,y,width,depth,rise,color) {
      if (!roofColors.has(color)) roofColors.set(color,new THREE.MeshStandardMaterial({
        map:roofTexture,color,roughness:.91,
      }));
      const eave=width/2, end=depth/2, run=Math.hypot(eave,rise);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute([
        -eave,0,end, 0,rise,end, -eave,0,-end, 0,rise,-end,
        0,rise,end, eave,0,end, 0,rise,-end, eave,0,-end,
      ],3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute([
        0,0, 0,run/1.24, depth/1.23,0, depth/1.23,run/1.24,
        0,run/1.24, 0,0, depth/1.23,run/1.24, depth/1.23,0,
      ],2));
      geo.setIndex([0,1,2,2,1,3,4,5,6,6,5,7]);
      geo.computeVertexNormals();
      mesh(group,geo,roofColors.get(color),0,y,0);
    },
  };
}
