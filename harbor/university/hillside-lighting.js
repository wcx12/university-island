import {
  DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType,
  LinearFilter, LinearSRGBColorSpace, RGBAFormat
} from 'three';
import {createHillsideGlazing} from './hillside-glazing.js';

// Sample a small light probe between the timber ceiling, limestone floor and
// two glazed elevations. The renderer prefilters this map once, so brushed
// bronze, polished stone and glass each pick up a different width of highlight.
function terraceReflection() {
  const width=512, height=256, pixels=new Uint16Array(width*height*4);
  const directions=Array.from({length:width},(_,column)=>{
    const longitude=2*Math.PI*((column+.5)/width-.5);
    return [Math.cos(longitude),Math.sin(longitude)];
  });
  for(let row=0;row<height;row++) {
    const latitude=Math.PI*((row+.5)/height-.5);
    const y=Math.sin(latitude), horizontal=Math.cos(latitude);
    for(let col=0;col<width;col++) {
      const [east,north]=directions[col];
      const x=east*horizontal, z=north*horizontal;
      const wallX=6/Math.abs(x), wallZ=4.7/Math.abs(z);
      const ceilingOrFloor=(y>0?2.25:1.55)/Math.abs(y);
      const distance=Math.min(wallX,wallZ,ceilingOrFloor);
      const px=x*distance, py=y*distance, pz=z*distance;
      let red,green,blue;
      if (distance===ceilingOrFloor && y<0) {
        // The limestone is brighter beside the terrace glazing.
        const daylight=.48-.022*px-.027*pz;
        red=daylight*1.05;green=daylight*.90;blue=daylight*.73;
      } else if (distance===ceilingOrFloor) {
        const rib=.5+.5*Math.cos(px*15);
        const cove=Math.max(0,1-Math.abs(Math.abs(pz)-3.73)/.105);
        red=.21+.065*rib+cove*3.1;
        green=.13+.046*rib+cove*1.95;
        blue=.084+.031*rib+cove*.93;
      } else if ((distance===wallX && x<0) || (distance===wallZ && z<0)) {
        // Slim bronze mullions interrupt the long skyline reflection. Low
        // ridges give a legible horizon even on a slightly rough metal edge.
        const along=distance===wallX?pz:px;
        const frame=Math.abs(Math.sin(Math.PI*along/2.9))<.033 || py>2.08;
        const ridge=.034*Math.sin(east*8+north*3)+.022*Math.sin(north*15);
        if (frame) {
          red=.24;green=.19;blue=.14;
        } else if (y<ridge) {
          const haze=Math.max(0,1-(ridge-y)*3.2);
          red=.26+.22*haze;green=.29+.21*haze;blue=.25+.24*haze;
        } else {
          const elevation=Math.min(1,Math.max(0,(y-ridge)*1.75));
          red=1.80-.69*elevation;green=1.84-.46*elevation;blue=1.88-.12*elevation;
        }
      } else {
        const strip=Math.max(0,1-Math.abs(py-1.59)/.07);
        red=.34+strip*2.45;green=.24+strip*1.61;blue=.16+strip*.88;
      }
      const index=4*(row*width+col);
      pixels[index]=DataUtils.toHalfFloat(red);
      pixels[index+1]=DataUtils.toHalfFloat(green);
      pixels[index+2]=DataUtils.toHalfFloat(blue);
      pixels[index+3]=0x3c00;
    }
  }
  const map=new DataTexture(pixels,width,height,RGBAFormat,HalfFloatType);
  map.name='Hillside · terrace glazing and warm ceiling';
  map.colorSpace=LinearSRGBColorSpace;
  map.mapping=EquirectangularReflectionMapping;
  map.magFilter=map.minFilter=LinearFilter;
  map.needsUpdate=true;
  return map;
}

function reflectance(material) {
  if (!material?.isMeshStandardMaterial || material.envMap) return 0;
  const {roughness,metalness,transparent}=material;
  if (transparent) return .49;
  if (metalness>.12) return .36+.50*metalness;
  return roughness<.58 ? .42-.30*roughness : 0;
}

export function createHillsideLighting() {
  let probe;
  const glazing=createHillsideGlazing();
  const changed=new Map(), clones=new Set(), replacements=[];
  return {
    update:glazing.update,
    apply(...roots) {
      const objects=new Set(), worlds=new Set(), finishes=new Map();
      function visit(node,level) {
        if (objects.has(node)) return;
        objects.add(node);
        level=node.userData.hillsideLightLevel??level;
        if (node.isMesh) {
          const source=Array.isArray(node.material)?node.material:[node.material];
          source.forEach((mat,slot)=>{
            if(mat.name==='Hillside · reflective water') {
              glazing.registerWater(mat);
              return;
            }
            if(mat.name==='Hillside · pool glazing') {
              glazing.register(node,slot,mat,roots[0].position);
              return;
            }
            const intensity=reflectance(mat)*level;
            if (!intensity) return;
            if (!finishes.has(mat)) finishes.set(mat,[]);
            finishes.get(mat).push({node,slot,intensity});
          });
        }
        for(const child of node.children) visit(child,level);
      }
      for(const root of roots) {
        if (!root?.isObject3D || root.isScene) continue;
        visit(root,1);
        let world=root;
        while(world.parent) world=world.parent;
        worlds.add(world);
      }
      if (!finishes.size) return;
      const shared=new Set();
      for(const world of worlds) world.traverse(node=>{
        if (objects.has(node) || !node.isMesh) return;
        const materials=Array.isArray(node.material)?node.material:[node.material];
        for(const mat of materials) if (finishes.has(mat)) shared.add(mat);
      });
      probe??=terraceReflection();
      for(const [source,entries] of finishes) {
        const variants=new Map();
        for(const {node,slot,intensity} of entries) {
          let mat=variants.get(intensity);
          if (!mat) {
            mat=shared.has(source) || variants.size ? source.clone() : source;
            if (mat!==source) clones.add(mat);
            else changed.set(mat,mat.envMapIntensity);
            mat.envMap=probe;mat.envMapIntensity=intensity;mat.needsUpdate=true;
            variants.set(intensity,mat);
          }
          if (mat!==source) {
            if (Array.isArray(node.material)) {
              node.material=node.material.slice();
              node.material[slot]=mat;
            } else node.material=mat;
            replacements.push({node,slot,source,mat});
          }
        }
      }
    },
    dispose() {
      glazing.dispose();
      for(const {node,slot,source,mat} of replacements) {
        if (Array.isArray(node.material) && node.material[slot]===mat) node.material[slot]=source;
        else if (node.material===mat) node.material=source;
      }
      for(const [mat,previous] of changed) {
        if (mat.envMap!==probe) continue;
        mat.envMap=null;mat.envMapIntensity=previous;mat.needsUpdate=true;
      }
      for(const mat of clones) mat.dispose();
      probe?.dispose();probe=null;
      changed.clear();clones.clear();replacements.length=0;
    },
  };
}
