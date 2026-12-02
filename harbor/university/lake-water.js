import * as THREE from 'three';

// The shoreline and the pavilion island both have a shelf. Bake distance to
// the two banks once; swimming fish and the three photo cameras share it.
function waterColour(shore, island, bounds) {
  const width=160, height=104, data=new Uint8Array(width*height*4);
  const segments=[];
  for (const ring of [shore,island]) ring.forEach(([x,z],i)=>{
    const [nx,nz]=ring[(i+1)%ring.length], dx=nx-x, dz=nz-z;
    segments.push({x,z,dx,dz,reciprocal:1/(dx*dx+dz*dz)});
  });
  const shallow=[183,193,148], middle=[90,157,143], deep=[45,113,111];
  for(let j=0;j<height;j++) for(let i=0;i<width;i++) {
    const x=bounds.x+(i+.5)*bounds.w/width, z=bounds.z+(j+.5)*bounds.h/height;
    let d2=Infinity;
    for(const edge of segments) {
      const px=x-edge.x, pz=z-edge.z;
      const t=THREE.MathUtils.clamp((px*edge.dx+pz*edge.dz)*edge.reciprocal,0,1);
      d2=Math.min(d2,(px-edge.dx*t)**2+(pz-edge.dz*t)**2);
    }
    const depth=Math.sqrt(d2), s=THREE.MathUtils.smoothstep(depth,0,1.3);
    const bed=THREE.MathUtils.smoothstep(depth+.25*Math.sin(.78*x+.42*z),.9,5.9);
    const mottling=(Math.sin(x*.72+z*.44)+Math.sin(z*1.36-x*.49))*(2.8-bed);
    const index=(j*width+i)*4;
    for(let k=0;k<3;k++) data[index+k]=THREE.MathUtils.lerp(THREE.MathUtils.lerp(shallow[k],middle[k],s),deep[k],bed)+mottling;
    data[index+3]=255;
  }
  const texture=new THREE.DataTexture(data,width,height);
  texture.colorSpace=THREE.SRGBColorSpace; texture.generateMipmaps=true;
  texture.magFilter=THREE.LinearFilter; texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export function addLakeWater(kit,{shoreline,island}) {
  const xs=shoreline.map(p=>p[0]), zs=shoreline.map(p=>p[1]);
  const bounds={x:Math.min(...xs),z:Math.min(...zs),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...zs)-Math.min(...zs)};
  const time={value:0};
  const material=new THREE.MeshStandardMaterial({map:waterColour(shoreline,island,bounds),roughness:.76});
  material.onBeforeCompile=shader=>{
    shader.uniforms.lakeTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 lakeXZ;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nlakeXZ=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform float lakeTime;
      varying vec2 lakeXZ;
      // A softened footprint at eye-ray height gives the two roofs and the
      // reed-dark willows a reflection without rendering the scene twice.
      float footprint(vec2 p,vec2 center,vec2 radii) {
        vec2 d=abs(p-center)-radii;
        return 1.-smoothstep(-.12,.18,max(d.x,d.y));
      }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=lakeXZ;
        vec3 eye=isOrthographic ? vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]) : normalize(cameraPosition-vec3(p.x,.083,p.y));
        vec2 slope=eye.xz/max(.15,eye.y);
        float phase=p.y*9.4+p.x*1.28+sin(p.x*1.31+p.y*.52+lakeTime*.46)*1.1+sin(p.y*.81-p.x*.34)*1.6-lakeTime*1.1;
        float swell=sin(phase);
        float crossWave=sin(p.x*3.59-p.y*4.65+lakeTime*.82);
        float fade=1.-smoothstep(.22,1.25,fwidth(phase));
        vec2 broken=vec2(.085*crossWave+.12*swell,.043*cos(phase*1.67))*fade;
        vec2 roofSample=p-2.9*slope+broken;
        float roof=footprint(roofSample,vec2(41.8,-72.2),vec2(1.65))
                  +footprint(p-1.93*slope+broken,vec2(39.1,-80.6),vec2(1.49,.99));
        vec2 under=p-.68*slope+broken;
        float dock=footprint(under,vec2(39.1,-80.6),vec2(2.03,1.32));
        vec2 crowns=p-3.9*slope+broken*2.;
        float canopy=1.-smoothstep(.82,1.36,min(min(length(crowns-vec2(23.3,-68.0)),length(crowns-vec2(48.5,-67.8))),min(length(crowns-vec2(55.5,-84.8)),length(crowns-vec2(32.8,-89.1)))));
        float sheen=pow(1.-clamp(eye.y,0.,1.),2.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.64,.70),.07+.31*sheen);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.22,.19),clamp(roof*.31+dock*.20+canopy*.34,0.,.52));
        float breeze=smoothstep(.09,.90,sin(p.x*1.27+p.y*.29+sin(p.y*.64))*.55+crossWave*.32+cos(p.x*.37-p.y*.57)*.26);
        float glint=smoothstep(.79,1.,swell)*breeze*fade;
        float crossing=sin(p.x*5.4+p.y*3.3+lakeTime*.67+swell*.7);
        float caustic=pow(max(0.,1.-abs(crossing+crossWave)*.92),8.)*fade;
        float shelf=clamp((diffuseColor.g-diffuseColor.b)*8.,0.,1.);
        diffuseColor.rgb+=vec3(.043,.043,.021)*caustic*shelf+vec3(.085,.11,.097)*glint+vec3(.004,.007,.006)*swell*fade;
      `);
  };
  // Keep the one animated surface outside the static merger. Merging would
  // discard the material's shader hook. The opaque face leaves fish visible.
  const surface=kit.polygon(kit.root.parent,shoreline,.083,material);
  surface.name='North Lake · water and reflections'; surface.receiveShadow=true;
  const uv=surface.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,(uv.getX(i)-bounds.x)/bounds.w,(-uv.getY(i)-bounds.z)/bounds.h);
  uv.needsUpdate=true;
  return elapsed=>{time.value=elapsed;};
}
