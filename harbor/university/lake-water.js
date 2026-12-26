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
  const shallow=[188,194,136], middle=[66,155,140], deep=[27,92,98];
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
    // The fourth channel holds metres to the bank (0–4) for the shallow bed.
    data[index+3]=Math.round(255*Math.min(1,depth/4));
  }
  const texture=new THREE.DataTexture(data,width,height);
  texture.colorSpace=THREE.SRGBColorSpace; texture.generateMipmaps=true;
  texture.magFilter=THREE.LinearFilter; texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// A repeatable tile supplies the pebble bed (red) and refracted light
// (green). Baking the cell search keeps it out of the per-pixel shader.
function lakebedTile() {
  const size=128, cells=7, pixels=new Uint8Array(size*size*4);
  let seed=5429;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const sites=Array.from({length:cells*cells},()=>({
    x:.17+.66*random(), y:.17+.66*random(), tone:random(), width:.75+.43*random(),
  }));
  const wrap=i=>(i+cells)%cells;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const u=x/size, v=y/size, turn=2*Math.PI;
    const px=u*cells+.19*Math.sin(v*2*turn)+.10*Math.cos((v+u)*turn);
    const py=v*cells+.21*Math.sin(u*2*turn)+.09*Math.cos((v-u)*turn);
    const col=Math.floor(px), row=Math.floor(py);
    let nearest=Infinity, second=Infinity, lit=0;
    for (let j=row-1;j<=row+1;j++) for (let i=col-1;i<=col+1;i++) {
      const site=sites[wrap(j)*cells+wrap(i)];
      const dx=px-i-site.x, dy=py-j-site.y;
      const d=dx*dx*site.width+dy*dy/site.width;
      if (d<nearest) {
        second=nearest; nearest=d; lit=.25+.49*site.tone+.23*dy-.16*dx;
      } else second=Math.min(second,d);
    }
    const margin=second-nearest;
    const stone=THREE.MathUtils.smoothstep(margin,.035,.28);
    const index=(y*size+x)*4;
    pixels[index]=255*THREE.MathUtils.clamp(.25+stone*(lit-.17),0,1);
    pixels[index+1]=255*(1-THREE.MathUtils.smoothstep(margin,.025,.16));
    // A soft, tileable envelope breaks the wave train into uneven clusters.
    pixels[index+2]=255*THREE.MathUtils.smoothstep(
      .56*Math.sin(turn*(u*2+v)+1.1*Math.cos(turn*3*v))
      +.37*Math.sin(turn*(v*5-u*2)+.83*Math.sin(turn*4*u))
      +.19*Math.cos(turn*(u*8+v*3)), -.7,.8);
    pixels[index+3]=255;
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.name='North Lake · filtered shoal detail';
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true; map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter; map.anisotropy=4; map.needsUpdate=true;
  return map;
}

export function addLakeWater(kit,{shoreline,island}) {
  const xs=shoreline.map(p=>p[0]), zs=shoreline.map(p=>p[1]);
  const bounds={x:Math.min(...xs),z:Math.min(...zs),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...zs)-Math.min(...zs)};
  const time={value:0};
  const detail=lakebedTile();
  const lanterns=kit.root.parent.userData.lakeLights={value:0};
  const sky=kit.root.parent.userData.lakeSky=new THREE.Color(0xc2f3ff);
  const sun=kit.root.parent.userData.lakeSun=new THREE.Color(0xfff8db);
  const material=new THREE.MeshStandardMaterial({map:waterColour(shoreline,island,bounds),roughness:.39});
  material.onBeforeCompile=shader=>{
    shader.uniforms.lakeTime=time;
    shader.uniforms.lakeLights=lanterns;
    shader.uniforms.lakeSky={value:sky};
    shader.uniforms.lakeSun={value:sun};
    shader.uniforms.lakeDetail={value:detail};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 lakeXZ;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nlakeXZ=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform float lakeTime,lakeLights;
      uniform sampler2D lakeDetail;
      uniform vec3 lakeSun,lakeSky;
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
        float bankDistance=diffuseColor.a*4.;
        diffuseColor.a=1.;
        float shoal=1.-smoothstep(.25,3.25,bankDistance);
        // Refraction moves the view of the bed beneath a ripple. Light
        // bands travel across it at a separate scale and speed.
        vec2 bedUv=p*vec2(.47,.57)+broken*.07;
        float gravel=texture2D(lakeDetail,bedUv).r-.5;
        float bedLight=texture2D(lakeDetail,p*.274+broken*.32+vec2(lakeTime*.018,-lakeTime*.013)).g;
        float visibility=shoal*(.32+.68*max(eye.y,0.));
        diffuseColor.rgb*=1.+gravel*.87*visibility;
        diffuseColor.rgb+=vec3(.12,.16,.10)*bedLight*visibility;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.68,.51),.23*shoal);
        float lace=1.-smoothstep(.02,.095,abs(bankDistance-.32-.067*swell));
        diffuseColor.rgb+=.09*lakeSky*lace*fade;
        vec2 roofSample=p-2.9*slope+broken;
        float roof=footprint(roofSample,vec2(41.8,-72.2),vec2(1.65))
                  +footprint(p-1.93*slope+broken,vec2(39.1,-80.6),vec2(1.49,.99));
        vec2 under=p-.68*slope+broken;
        float dock=footprint(under,vec2(39.1,-80.6),vec2(2.03,1.32));
        vec2 crowns=p-3.9*slope+broken*2.;
        float canopy=1.-smoothstep(.82,1.36,min(min(length(crowns-vec2(23.3,-68.0)),length(crowns-vec2(48.5,-67.8))),min(length(crowns-vec2(55.5,-84.8)),length(crowns-vec2(32.8,-89.1)))));
        float sheen=pow(1.-clamp(eye.y,0.,1.),2.);
        diffuseColor.rgb=mix(diffuseColor.rgb,lakeSky*vec3(.68,.8,.86),.11+.42*sheen);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.22,.19),clamp(roof*.31+dock*.20+canopy*.34,0.,.52));
        float breeze=smoothstep(.09,.90,sin(p.x*1.27+p.y*.29+sin(p.y*.64))*.55+crossWave*.32+cos(p.x*.37-p.y*.57)*.26);
        // Cross ripples interrupt the long parallel bands on the duck camera.
        float patchLight=texture2D(lakeDetail,p*.115+broken*.013+vec2(.009,-.004)*lakeTime).b;
        float sparkle=.7*swell+.18*crossWave+.18*sin(phase*.56-p.x*6.5+bedLight);
        float glint=smoothstep(.69,1.01,sparkle)*(.12+.88*breeze)*patchLight*fade;
        float crossing=sin(p.x*5.4+p.y*3.3+lakeTime*.67+swell*.7);
        float caustic=pow(max(0.,1.-abs(crossing+crossWave)*.92),8.)*fade;
        float shelf=clamp((diffuseColor.g-diffuseColor.b)*8.,0.,1.)*(1.-.75*shoal);
        diffuseColor.rgb+=vec3(.043,.043,.021)*caustic*shelf+lakeSun*.26*glint+vec3(.004,.007,.006)*swell*fade;
      `)
      .replace('#include <opaque_fragment>',`
        // Reflect the four pavilion lights and the near bridge rail at the
        // water plane. Short broken strokes follow the same waves as the sky.
        vec2 lamp=abs(p-2.24*slope-vec2(41.8,-72.2)+broken*1.6)-1.27;
        vec2 bridge=p-vec2(33.9,-70.)+broken*1.2;
        float post=clamp(floor(bridge.x/2.75+.5),-2.,2.);
        bridge-=vec2(post*2.75,0.)+slope*(2.96-.485*post*post);
        float streak=exp(-5.*length(lamp*vec2(1.05,.45)))+exp(-6.*length(bridge*vec2(1.25,.58)));
        outgoingLight+=vec3(1.,.52,.21)*lakeLights*streak*(.36+.72*glint+.23*fade*swell);
        #include <opaque_fragment>`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        // Shade the crests with the same daylight that falls on the bridge.
        // Fade sub-pixel crests in the overhead map to avoid specular crawl.
        vec2 tilt=vec2(.035*cos(phase)+.040*crossWave,.105*cos(phase)-.025*crossWave)*fade;
        normal=normalize(mat3(viewMatrix)*vec3(tilt.x,1.,tilt.y));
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
