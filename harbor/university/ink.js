import {Vector3} from 'three';

// The small screen only casts onto nearby faces and clothing, without another shadow pass.
export const screenSpill={position:{value:new Vector3()},strength:{value:0}};
export function bindPhoneLight(shader){
  shader.uniforms.phonePos=screenSpill.position;
  shader.uniforms.phoneGlow=screenSpill.strength;
  shader.vertexShader='varying vec3 phoneWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nphoneWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 phoneWorld;uniform vec3 phonePos;uniform float phoneGlow;\n'+shader.fragmentShader;
}
export const reflectedScreen=`
      float spill=1.-smoothstep(.04,1.16,length(phoneWorld-phonePos));
      outgoingLight+=vec3(.21,.046,.079)*phoneGlow*spill*spill;`;

// A thin ink edge and reflected light use the existing pass, even on skinned meshes.
export function inkSurface(material,cloth=false){
  material.customProgramCacheKey=()=>cloth?'campus-twill-1':'campus-ink-1';
  material.onBeforeCompile=shader=>{
    bindPhoneLight(shader);
    if(cloth){
      shader.vertexShader='varying vec3 stitch;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstitch=position;');
      shader.fragmentShader='varying vec3 stitch;\n'+shader.fragmentShader;
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float incidence=abs(dot(normal,isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition)));
      float border=1.-smoothstep(.03,.18,incidence);
      ${cloth?`
      float fold=stitch.y*72.+stitch.z*21.+2.*sin(stitch.x*23.+stitch.y*8.);
      float twill=(stitch.y+stitch.z*.58)*510.;
      outgoingLight*=1.-.085*pow(.5+.5*sin(fold),7.)*(1.-smoothstep(.35,1.7,fwidth(fold)))
        +.038*sin(twill)*(1.-smoothstep(.6,2.3,fwidth(twill)));`:''}
      #if NUM_DIR_LIGHTS > 0
        float rim=(1.-smoothstep(.08,.48,incidence))*max(0.,dot(normal,directionalLights[0].direction));
        outgoingLight+=.13*rim*directionalLights[0].color;
      #endif
      ${reflectedScreen}
      outgoingLight=mix(outgoingLight,vec3(.013,.011,.023),border*.69);
      #include <opaque_fragment>`);
  };
  return material;
}
