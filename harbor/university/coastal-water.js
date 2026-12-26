import * as THREE from 'three';
import {dawnSunOffset,eveningSunOffset,hillsideLightMode} from './daylight.js';

const shelfWidth = 18;

// Only a narrow band around the shore needs a distance field. Each segment
// writes its own neighbourhood, so an inlet naturally takes the nearer bank.
function makeShelf(contours) {
  const bounds = new THREE.Box2();
  for (const ring of contours) for (const [x,z] of ring) {
    bounds.expandByPoint(new THREE.Vector2(x,z));
  }
  bounds.expandByScalar(shelfWidth+2);
  const cell = .68, x0=bounds.min.x, z0=bounds.min.y;
  const width=Math.ceil((bounds.max.x-x0)/cell), height=Math.ceil((bounds.max.y-z0)/cell);
  const squared=new Float32Array(width*height).fill(shelfWidth*shelfWidth);
  for (const ring of contours) {
    for (let i=0;i<ring.length;i++) {
      const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
      const dx=bx-ax, dz=bz-az, lengthSq=dx*dx+dz*dz;
      if (!lengthSq) continue;
      const left=Math.max(0,Math.floor((Math.min(ax,bx)-shelfWidth-x0)/cell));
      const right=Math.min(width-1,Math.ceil((Math.max(ax,bx)+shelfWidth-x0)/cell));
      const top=Math.max(0,Math.floor((Math.min(az,bz)-shelfWidth-z0)/cell));
      const bottom=Math.min(height-1,Math.ceil((Math.max(az,bz)+shelfWidth-z0)/cell));
      for (let row=top;row<=bottom;row++) {
        const vz=z0+(row+.5)*cell-az;
        for (let col=left;col<=right;col++) {
          const vx=x0+(col+.5)*cell-ax;
          const t=Math.max(0,Math.min(1,(vx*dx+vz*dz)/lengthSq));
          const ex=vx-t*dx, ez=vz-t*dz, d=ex*ex+ez*ez, index=row*width+col;
          if (d<squared[index]) squared[index]=d;
        }
      }
    }
  }
  const pixels=Uint8Array.from(squared,d=>Math.round(255*Math.sqrt(d)/shelfWidth));
  const texture=new THREE.DataTexture(pixels,width,height,THREE.RedFormat);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return {texture, transform:new THREE.Vector4(x0,z0,1/(width*cell),1/(height*cell))};
}

const waterFunctions = /* glsl */`
  varying vec2 seaXZ;
  uniform sampler2D shelfMap;
  uniform vec4 shelfTransform;
  uniform vec3 deepWater, middleWater, sunlitSand, whitewater;
  uniform float clockTime;
  uniform vec3 waterLight;
  uniform float lowSun;
  uniform vec2 sunBearing;

  float hash21(vec2 cell) {
    vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.1137,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float drift(vec2 p) {
    vec2 cell=floor(p), blend=fract(p);
    blend=blend*blend*(3.-2.*blend);
    return mix(mix(hash21(cell),hash21(cell+vec2(1.,0.)),blend.x),
      mix(hash21(cell+vec2(0.,1.)),hash21(cell+1.),blend.x),blend.y);
  }
  // A tapered stroke follows a short wave crest. The footprint avoids
  // flickering highlights when an eye-level camera looks along the surface.
  float glint(vec2 p, vec2 footprint) {
    vec2 cell=floor(p);
    vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    vec2 seed=fract((h.xx+h.yz)*h.zy);
    vec2 q=fract(p)-(.5+.49*(seed-.5));
    q.y+=q.x*(seed.y-.5)*.42;
    float along=q.x/(.09+.15*seed.x);
    float crest=q.y-.055*along*along-.038*sin(clockTime*.43+seed.y*6.28);
    float width=.025*(1.-smoothstep(.45,1.,abs(along)));
    float aa=max(.003,footprint.y*.65);
    float line=1.-smoothstep(max(0.,width-aa),width+aa,abs(crest));
    return line*(1.-smoothstep(.72,1.,abs(along)))*smoothstep(.54,.81,seed.y)
      *(1.-smoothstep(.15,.38,footprint.y))*min(1.,width/aa);
  }

  vec3 seaColour(vec2 p) {
    vec2 footprint=fwidth(p);
    float shore=texture2D(shelfMap,(p-shelfTransform.xy)*shelfTransform.zw).r*${shelfWidth.toFixed(1)};
    float swell=drift(p*.042), lee=drift(p*.016+vec2(6.1,-4.7));
    float shoalDepth=shore*(.68+.77*swell);
    float shallows=1.-smoothstep(3.,17.,shoalDepth);
    vec3 water=mix(deepWater,middleWater,.66*shallows+.035+.095*lee);
    water=mix(water,sunlitSand,(1.-smoothstep(1.,6.7,shoalDepth))*(.31+.34*lee));

    float breaker=sin(p.x*.43+p.y*.29+clockTime*.33);
    float edge=1.91+.24*breaker+.12*sin(p.y*1.12-p.x*.18);
    float aa=clamp(.45*max(footprint.x,footprint.y),.06,.68);
    float wash=1.-smoothstep(.06,.18+aa,abs(shore-edge));
    float ripple=1.-smoothstep(.03,.13+aa,abs(shore-edge-1.14-.24*swell));
    float foam=(wash*(.16+.32*smoothstep(-.45,.41,breaker))
      +ripple*.15*smoothstep(.42,.78,swell))*smoothstep(.16,.77,lee);

    vec2 wind=vec2(p.x+.26*p.y,p.y-.23*p.x)+vec2(swell*8.,lee*16.);
    vec2 waveCell=vec2(9.1,3.9);
    float shine=glint(wind/waveCell,fwidth(wind)/waveCell);
    float fine=glint((wind+vec2(.25*p.y,-.15*p.x)+vec2(8.3,-4.2))/vec2(4.2,1.8),fwidth(wind)/vec2(4.2,1.8));
    float closeDetail=1.-smoothstep(.07,.48,max(footprint.x,footprint.y));
    // Submerged sand ribs catch the sky only inside the tidal shelf. Fade by
    // pixel footprint so wide map views keep a quiet, continuous coastline.
    float sandRib=sin(shoalDepth*4.7+.67*sin(p.x*.49-p.y*.22)+1.3*(swell-.5));
    float crest=smoothstep(.42,.99,sandRib)*smoothstep(.45,1.9,shore)*(1.-smoothstep(5.,12.,shore));
    water=mix(water,sunlitSand,crest*closeDetail*.12);
    vec3 colour=mix(water,whitewater,clamp(foam+(shine*.22+fine*.10)*closeDetail,0.,.72))*waterLight;
    if(lowSun>.5) {
      vec2 delta=p-cameraPosition.xz;
      float bearing=dot(delta/max(.1,length(delta)),sunBearing);
      float path=smoothstep(.83,.997,bearing);
      colour+=vec3(.14,.059,.019)*path*(.13+.50*shine+.28*fine);
    }
    return colour;
  }
`;

export function createCoastalWater(scene,landContours) {
  const shelf=makeShelf(landContours);
  const clock={value:0};
  const waterLight={value:new THREE.Vector3(1,1,1)},lowSun={value:0};
  const sunBearing={value:new THREE.Vector2(dawnSunOffset.x,dawnSunOffset.z).normalize()};
  const tints={day:[1,1,1],sunset:[1.03,.70,.63],blue:[.19,.26,.46],night:[.057,.078,.14],dawn:[.84,.72,.73]};
  let lastMode;
  const material=new THREE.MeshBasicMaterial({toneMapped:false});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      shelfMap:{value:shelf.texture}, shelfTransform:{value:shelf.transform}, clockTime:clock, waterLight, lowSun, sunBearing,
      deepWater:{value:new THREE.Color('#529d9d')}, middleWater:{value:new THREE.Color('#83c4b5')},
      sunlitSand:{value:new THREE.Color('#a8cbb2')}, whitewater:{value:new THREE.Color('#e2e9d1')},
    });
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 seaXZ;')
      .replace('#include <project_vertex>','#include <project_vertex>\nseaXZ=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+waterFunctions)
      .replace('#include <color_fragment>','diffuseColor.rgb=seaColour(seaXZ);');
  };
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),material);
  sea.name='Coastal water and tidal shelf';
  sea.position.y=-2.64;
  sea.rotation.x=-Math.PI/2;
  sea.renderOrder=1;
  scene.add(sea);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  sea.onBeforeRender=syncLight;
  return elapsed=>{
    if (!reduced?.matches) clock.value=elapsed;
  };
  // Motion can be disabled for the whole visit. The sky still changes.
  function syncLight(){
    const mode=hillsideLightMode(scene);
    if(mode!==lastMode) {
      waterLight.value.fromArray(tints[mode]);
      lowSun.value=mode==='dawn'||mode==='sunset'?1:0;
      const light=mode==='sunset'?eveningSunOffset:dawnSunOffset;
      sunBearing.value.set(light.x,light.z).normalize();
      lastMode=mode;
    }
  }
}
