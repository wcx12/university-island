import {Data3DTexture, LinearFilter, RGBAFormat, Vector3} from 'three';

// Baked indirect light in house metres. Each footprint describes the softly
// illuminated surfaces around an actual luminaire, including the worktop and
// ceiling above it. Separate channels let the dining lights and fire switch
// off without extinguishing the neighbouring salon.
const bounds={x:-22,y:0,z:-29,w:46,h:8.4,d:33};
const columns=92, rows=24, slices=66;
const fixtures=[
  // Salon brass rings, ceiling bounce, family room and show-kitchen brass tubes.
  [0,-9.2,1.72,-8.35,6.75,3.6,5.90,.79],
  [0,-10.1,3.63,-7.84,4.45,1.40,3.69,.51],
  [0,-7.65,3.63,-9.14,3.30,1.40,3.00,.29],
  [0,12.1,1.57,-8.35,5.35,3.49,4.99,.51],
  [0,16.26,1.62,-7.82,3.66,3.33,4.22,.85],
  // The long dining pendants and linear gas hearth are individually switched.
  [1,-2.32,1.15,-8.20,3.55,3.31,5.08,1.00],
  [1,-2.32,3.57,-8.20,2.15,1.14,3.45,.45],
  [2,-4.72,.77,-8.25,2.15,1.48,3.57,1.0],
  // Upper suite reading lamps, concealed headwall cove and wardrobe joinery.
  [0,-13.83,5.41,-8.43,2.65,2.03,2.45,.74],
  [0,-10.67,5.41,-8.43,2.65,2.03,2.45,.74],
  [0,-12.09,7.03,-8.16,5.40,1.61,2.24,.55],
  [0,-1.08,6.14,-10.72,4.04,2.31,4.59,.43],
  [0,-9.48,5.61,-2.56,2.45,1.60,1.63,.40],
];
for(const [x,z] of [[16.75,-4.61],[14.90,-13.96],[10.02,-18.98]]) {
  for(const side of [-1,1]) fixtures.push([0,x+side*1.14,5.38,z+.80,2.32,1.82,2.27,.55]);
}

function bakeRoomLighting() {
  const data=new Uint8Array(columns*rows*slices*4);
  for(const [channel,cx,cy,cz,rx,ry,rz,strength] of fixtures) {
    // Clamp each source at its storey slab to keep bedrooms separate from the
    // kitchen directly below. The falloff reaches zero at the ellipsoid edge.
    const startY=cy<4.20?0:4.20, endY=cy<4.20?4.19:7.94;
    for(let k=0;k<slices;k++) {
      const dz=(bounds.z+(k+.5)*bounds.d/slices-cz)/rz;
      if(Math.abs(dz)>=1) continue;
      for(let j=0;j<rows;j++) {
        const y=bounds.y+(j+.5)*bounds.h/rows,dy=(y-cy)/ry;
        const remaining=1-dy*dy-dz*dz;
        if(y<startY || y>endY || remaining<=0) continue;
        for(let i=0;i<columns;i++) {
          const dx=(bounds.x+(i+.5)*bounds.w/columns-cx)/rx;
          const edge=remaining-dx*dx;
          if(edge<=0) continue;
          const index=4*(k*rows*columns+j*columns+i)+channel;
          data[index]=Math.min(255,data[index]+Math.round(255*strength*edge*edge));
        }
      }
    }
  }
  const map=new Data3DTexture(data,columns,rows,slices);
  map.name='Hillside · baked lamplight';
  map.format=RGBAFormat;map.minFilter=map.magFilter=LinearFilter;map.needsUpdate=true;
  return map;
}

// The field lives on these walls, textiles and timber only. It costs one
// filtered texture lookup and no point lights, extra geometry or shadow maps.
export function createHillsideEveningLight(home,...roots) {
  const strength={value:0}, dining={value:1}, fire={value:0};
  const bedsideOff={value:0}, sunThroughGlass={value:0}, curtainOpening={value:1};
  const map={value:bakeRoomLighting()};
  const origin={value:new Vector3(home.x+bounds.x,bounds.y,home.z+bounds.z)};
  const scale={value:new Vector3(1/bounds.w,1/bounds.h,1/bounds.d)};
  const copies=new Map(),replaced=new Map();
  function finish(source) {
    if(!source?.isMeshStandardMaterial || source.transparent) return source;
    if(copies.has(source)) return copies.get(source);
    const mat=source.clone(), before=source.onBeforeCompile;
    const cacheKey=source.customProgramCacheKey();
    mat.customProgramCacheKey=()=>cacheKey+'/hillside-room-light';
    mat.onBeforeCompile=(shader,renderer)=>{
      before.call(mat,shader,renderer);
      Object.assign(shader.uniforms,{houseLightField:map,houseLightOrigin:origin,houseLightScale:scale,
        houseEveningStrength:strength,houseDiningOn:dining,houseFireOn:fire,
        houseBedsideOff:bedsideOff,houseMorningSun:sunThroughGlass,houseCurtainOpening:curtainOpening});
      shader.vertexShader='varying vec3 houseLightPosition;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nhouseLightPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=`varying vec3 houseLightPosition;
        uniform highp sampler3D houseLightField;
        uniform vec3 houseLightOrigin,houseLightScale;
        uniform float houseEveningStrength,houseDiningOn,houseFireOn;
        uniform float houseBedsideOff,houseMorningSun,houseCurtainOpening;\n`+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec3 housePoint=houseLightPosition-houseLightOrigin+vec3(-22.,0.,-29.);
        bool inPrimarySuite=housePoint.y>4.28 && housePoint.y<7.86
          && housePoint.x>-15.56 && housePoint.x< -3.85 && housePoint.z>-14.02 && housePoint.z< -7.70;
        // The two actual bedside shades and headwall cove are emissive finishes.
        // Turn their emission off together with the irradiance when sleeping.
        if(inPrimarySuite) totalEmissiveRadiance*=1.-houseBedsideOff;`).replace(
        '#include <lights_fragment_end>',`#include <lights_fragment_end>
        if(houseEveningStrength>0. || houseFireOn>0.) {
          vec3 lighting=texture(houseLightField,(houseLightPosition-houseLightOrigin)*houseLightScale).rgb;
          vec3 glow=(lighting.r*vec3(1.,.58,.31)+lighting.g*houseDiningOn*vec3(1.,.65,.36))*houseEveningStrength;
          glow+=lighting.b*houseFireOn*vec3(.53,.16,.034);
          if(inPrimarySuite) glow*=1.-houseBedsideOff;
          reflectedLight.indirectDiffuse+=glow*material.diffuseColor;
        }
        if(inPrimarySuite && houseMorningSun>0.) {
          // Trace toward the low eastern sun (135,40,-118) to the real
          // south glass and curtain track, 4.38–7.70 m above island grade.
          float distanceToGlass=max(.0,housePoint.z+13.87);
          vec2 hit=housePoint.xy+distanceToGlass*vec2(135./118.,40./118.);
          float openHalf=4.83*houseCurtainOpening;
          float opening=1.-smoothstep(max(.0,openHalf-.16),openHalf+.13,abs(hit.x+10.50));
          opening*=smoothstep(.005,.09,houseCurtainOpening);
          float clearHeight=smoothstep(4.39,4.61,hit.y)*(1.-smoothstep(7.47,7.71,hit.y));
          float panes=abs(fract((hit.x+15.33)/2.42+.5)-.5)*2.42;
          float mullions=mix(.47,1.,smoothstep(.017,.14,panes));
          vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
          float facing=max(0.,dot(worldNormal,normalize(vec3(135.,40.,-118.))));
          float bounce=.092*exp(-.33*distanceToGlass)*(.18+.82*houseCurtainOpening);
          float skylight=clearHeight*opening*mullions*(.16+1.25*facing);
          reflectedLight.indirectDiffuse+=houseMorningSun*(bounce+skylight)*vec3(1.,.699,.42)*material.diffuseColor;
        }`);
    };
    copies.set(source,mat);return mat;
  }
  for(const root of roots) root?.traverse(node=>{
    if(!node.isMesh || replaced.has(node)) return;
    const old=node.material;
    const next=Array.isArray(old)?old.map(finish):finish(old);
    if(next!==old) {replaced.set(node,old);node.material=next;}
  });
  return {
    update(mode,pendants,hearth,aperture=1) {
      strength.value=mode==='blue'?1.14:mode==='sunset'?.57:mode==='night'?.68:mode==='dawn'?.16:0;
      bedsideOff.value=mode==='night' || mode==='dawn'?1:0;
      sunThroughGlass.value=mode==='dawn'?1:0;
      curtainOpening.value=aperture;
      dining.value=pendants?1:0;fire.value=hearth?1:0;
    },
    dispose() {
      for(const [node,previous] of replaced) node.material=previous;
      for(const material of copies.values()) material.dispose();
      map.value.dispose();copies.clear();replaced.clear();
    }
  };
}
