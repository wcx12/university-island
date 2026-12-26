import {bindPhoneLight,reflectedScreen} from './ink.js';
import * as THREE from 'three';

// The portrait uses the same local coordinates as the sculpt. There is no
// front-facing decal: cheek colour, eye shadow and blush follow the profile
// as the student turns, and are computed just once per shared vertex.
const {smoothstep}=THREE.MathUtils;
const colors=new Map();
export function pigment(value) {
  if(!colors.has(value)) colors.set(value,new THREE.Color(value));
  return colors.get(value);
}
export function complexion(y,z,front) {
  const a=Math.abs(z);
  const c=pigment(0xf9c29f).clone();
  const dab=(cy,cz,ry,rz)=>Math.exp(-(((y-cy)/ry)**2+((a-cz)/rz)**2));
  const underHair=smoothstep(y,.278,.334)+.92*smoothstep(a,.14,.185)*smoothstep(y,.195,.30);
  c.lerp(pigment(0xb46c4b),Math.min(.8,underHair));
  c.lerp(pigment(0xc67a60),.48*(1-smoothstep(front,-.04,.65)));
  if (front<0) return c;
  const eye=.208+.080*(a-.073);
  const orbit=dab(eye+.004,.074,.026,.061);
  c.lerp(pigment(0x965439),.84*orbit);
  c.lerp(pigment(0xe98068),.34*dab(.158,.109,.031,.055));
  c.lerp(pigment(0xffd9b8),.26*dab(.177,.092,.009,.037));
  c.lerp(pigment(0xb26956),.32*dab(.187,.024,.043,.013));
  c.lerp(pigment(0xffdebb),.42*dab(.177,0,.036,.009));
  c.lerp(pigment(0xf1977a),.29*dab(.137,.009,.014,.026));
  c.lerp(pigment(0xb96b55),.62*dab(.125,.014,.007,.020));
  c.lerp(pigment(0xffe2c4),.86*dab(.145,.003,.005,.011));
  c.lerp(pigment(0xb86a54),.43*dab(.058,.01,.006,.024));
  c.lerp(pigment(0xffd4ae),.46*dab(.033,.012,.023,.03));
  c.lerp(pigment(0xb35b44),.44*dab(eye-.018,.077,.005,.042));
  c.lerp(pigment(0xe88d70),.40*dab(.087,.052,.006,.011));
  return c;
}

// Compress the indirect daylight on curved features into broad planes of
// warm shadow, but preserve the scene's directional light and night colour.
export function portraitSurface() {
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0});
  material.onBeforeCompile=shader=>{
    bindPhoneLight(shader);
    // The drawing's hatching and cast planes live in bind space. They move
    // with the face even when only a blink or a half smile is animated.
    const varying='varying vec3 vSculpt;';
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+varying)
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSculpt=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+varying)
      .replace('#include <opaque_fragment>',`
      float brightness=dot(totalDiffuse,vec3(1.0))/max(.001,dot(diffuseColor.rgb,vec3(1.0)));
      float key=.64*smoothstep(.36,.69,brightness)+.36*smoothstep(.23,.89,brightness);
      vec3 paint=diffuseColor.rgb*mix(vec3(.71,.57,.58),vec3(1.02,1.,1.),key);
      vec3 soft=totalDiffuse*.9+.10*diffuseColor.rgb;
      outgoingLight=mix(soft,paint,.84*smoothstep(.008,.24,brightness)) + .034*totalSpecular;
      ${reflectedScreen}
      float y=vSculpt.y, z=vSculpt.z, a=abs(z);
      float skin=smoothstep(.06,.11,vSculpt.x)*smoothstep(.16,.51,diffuseColor.r);
      // Taper the cast shadow from the brow down to the wing of the
      // nose. The sharp edge and softer return are separate brush strokes.
      float edge=.013+.37*(.21-y);
      float bridge=(1.-smoothstep(edge-.002,edge+.002,z))*smoothstep(.002,.012,z);
      bridge*=smoothstep(.099+.66*z,.102+.66*z,y)*(1.-smoothstep(.204,.244,y));
      float wing=smoothstep(.112,.124,y)*(1.-smoothstep(.128,.136,y))*(1.-smoothstep(.017,.031,a));
      float socket=.209+.064*(a-.070)-.024*(1.-pow(min(1.,abs(a-.075)/.047),2.));
      float lid=smoothstep(socket-.0025,socket+.0025,y)*(1.-smoothstep(.204,.23,y));
      float inner=smoothstep(.021,.045,a)*(1.-smoothstep(.103,.124,a));
      float chin=smoothstep(.046+.15*a,.050+.15*a,y)*(1.-smoothstep(.059,.063,y))*(1.-smoothstep(.017,.039,a));
      float shade=skin*min(.92,.78*bridge+.26*wing+.28*lid*inner+.35*chin);
      outgoingLight*=mix(vec3(1.),vec3(.56,.42,.37),shade);
      // A fixed, faint tooth like coloured pencil on textured stock.
      float grain=fract(52.982*fract(dot(floor(vSculpt*1560.),vec3(.06711,.00584,.0455))))-.5;
      outgoingLight*=1.+.048*grain*(1.-smoothstep(.0007,.0025,length(fwidth(vSculpt))));
      // A narrow contour on the turning edge of the jaw. Using the facing
      // angle instead of an expanded hull keeps the neck joint continuous.
      float facing=abs(dot(normal,isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition)));
      float contour=1.-smoothstep(.06,.24,facing);
      outgoingLight*=mix(vec3(1.),vec3(.24,.14,.11),contour);
      #include <opaque_fragment>`);
  };
  return material;
}

// In head space the pupil stays round during a blink: the iris is sampled
// from the displaced cornea position after the lids have moved over it.
// Both eyes reflect the same two windows, irrespective of the mirrored UVs.
export function eyeMaterial(gaze) {
  const material=new THREE.MeshStandardMaterial({roughness:.73});
  material.onBeforeCompile=shader=>{
    shader.uniforms.heroGaze={value:gaze};
    const varying='varying vec2 vIris; varying vec2 vOpening;';
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute vec3 irisOrigin; uniform vec2 heroGaze; '+varying)
      .replace('#include <project_vertex>',`#include <project_vertex>
        vOpening=uv;
        vIris=(transformed.zy-irisOrigin.zy-heroGaze)/vec2(.0152,.0153);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\n'+varying)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float d=length(vIris);
        float margin=clamp(fwidth(d)*.56,.02,.38);
        vec3 porcelain=mix(vec3(.67,.52,.41),vec3(.31,.19,.14),smoothstep(.25,.94,vOpening.y));
        float canthus=1.-smoothstep(.0,.21,min(vOpening.x,1.-vOpening.x));
        porcelain=mix(porcelain,vec3(.53,.23,.19),canthus);
        vec3 pigment=mix(vec3(.127,.053,.026),vec3(.023,.012,.010),smoothstep(-.73,.37,vIris.y));
        float ring=1.-smoothstep(.024,.20,abs(d-.69));
        pigment+=ring*smoothstep(.15,.64,-vIris.y)*vec3(.092,.034,.016);
        pigment=mix(pigment,vec3(.014,.007,.006),smoothstep(.77,.98,d));
        pigment=mix(vec3(.008,.005,.006),pigment,smoothstep(.49-margin,.49+margin,d));
        vec3 c=mix(pigment,porcelain,smoothstep(.98-margin,.98+margin,d));
        c*=1.-.53*smoothstep(.57,.98,vOpening.y);
        float glint=1.-smoothstep(.121-margin,.14+margin,length(vIris-vec2(.27,.18)));
        float pinpoint=1.-smoothstep(.055-margin,.075+margin,length(vIris-vec2(-.49,-.28)));
        diffuseColor.rgb=mix(c,vec3(1.,.984,.923),min(1.,glint+.7*pinpoint));`)
      .replace('#include <opaque_fragment>',`
        float level=dot(totalDiffuse,vec3(1.0))/max(.001,dot(diffuseColor.rgb,vec3(1.0)));
        outgoingLight=.24*totalDiffuse+diffuseColor.rgb*(.15+.71*smoothstep(.0,.55,level));
        #include <opaque_fragment>`);
  };
  return material;
}
