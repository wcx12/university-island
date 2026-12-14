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
  const c=pigment(0xffc9a7).clone();
  const dab=(cy,cz,ry,rz)=>Math.exp(-(((y-cy)/ry)**2+((a-cz)/rz)**2));
  const underHair=smoothstep(y,.271,.353)+.92*smoothstep(a,.14,.185)*smoothstep(y,.195,.30);
  c.lerp(pigment(0xbe7358),Math.min(.8,underHair));
  c.lerp(pigment(0xc67a60),.48*(1-smoothstep(front,-.04,.65)));
  if (front<0) return c;
  const eye=.207+.11*(a-.078);
  const orbit=dab(eye+.003,.079,.025,.066);
  c.lerp(pigment(0xae6c4f),.81*orbit);
  c.lerp(pigment(0xe98068),.46*dab(.165,.111,.028,.053));
  c.lerp(pigment(0xffd9b8),.26*dab(.177,.092,.009,.037));
  c.lerp(pigment(0xb26956),.51*dab(.187,.024,.043,.013));
  c.lerp(pigment(0xffdebb),.75*dab(.177,0,.036,.009));
  c.lerp(pigment(0xf1977a),.5*dab(.137,.009,.014,.026));
  c.lerp(pigment(0xb96b55),.62*dab(.125,.014,.007,.020));
  c.lerp(pigment(0xffe2c4),.86*dab(.145,.003,.005,.011));
  c.lerp(pigment(0xb86a54),.25*dab(.058,.01,.006,.024));
  c.lerp(pigment(0xffd4ae),.46*dab(.033,.012,.023,.03));
  c.lerp(pigment(0xb35b44),.26*dab(eye-.018,.083,.0046,.039));
  c.lerp(pigment(0xe88d70),.40*dab(.087,.052,.006,.011));
  return c;
}

// Compress the indirect daylight on curved features into broad planes of
// warm shadow, but preserve the scene's directional light and night colour.
export function portraitSurface() {
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float brightness=dot(totalDiffuse,vec3(1.0))/max(.001,dot(diffuseColor.rgb,vec3(1.0)));
      float key=smoothstep(.37,.83,brightness);
      vec3 paint=diffuseColor.rgb*mix(vec3(.71,.58,.54),vec3(1.02,1.,.98),key);
      vec3 soft=totalDiffuse*.9+.10*diffuseColor.rgb;
      outgoingLight=mix(soft,paint,.78*smoothstep(.008,.24,brightness)) + .16*totalSpecular;
      // A narrow contour on the turning edge of the jaw. Using the facing
      // angle instead of an expanded hull keeps the neck joint continuous.
      float facing=abs(dot(normal,normalize(vViewPosition)));
      float contour=1.-smoothstep(.025,.19,facing);
      outgoingLight*=mix(vec3(1.),vec3(.64,.47,.44),contour);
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
        vIris=(transformed.zy-irisOrigin.zy-heroGaze)/vec2(.0173,.0178);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\n'+varying)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float d=length(vIris);
        float margin=clamp(fwidth(d)*.56,.02,.38);
        vec3 porcelain=mix(vec3(.72,.58,.50),vec3(.39,.23,.21),smoothstep(.25,.94,vOpening.y));
        float canthus=1.-smoothstep(.0,.21,min(vOpening.x,1.-vOpening.x));
        porcelain=mix(porcelain,vec3(.53,.23,.19),canthus);
        vec3 pigment=mix(vec3(.131,.052,.022),vec3(.020,.009,.009),smoothstep(-.73,.37,vIris.y));
        float ring=1.-smoothstep(.024,.20,abs(d-.69));
        pigment+=ring*smoothstep(.15,.64,-vIris.y)*vec3(.185,.078,.018);
        pigment=mix(pigment,vec3(.014,.007,.006),smoothstep(.77,.98,d));
        pigment=mix(vec3(.008,.005,.006),pigment,smoothstep(.47-margin,.47+margin,d));
        vec3 c=mix(pigment,porcelain,smoothstep(.98-margin,.98+margin,d));
        c*=1.-.53*smoothstep(.57,.98,vOpening.y);
        float glint=1.-smoothstep(.108-margin,.13+margin,length(vIris-vec2(.39,.156)));
        float pinpoint=1.-smoothstep(.048-margin,.056+margin,length(vIris-vec2(-.45,-.34)));
        diffuseColor.rgb=mix(c,vec3(1.,.984,.923),min(1.,glint+.7*pinpoint));`)
      .replace('#include <opaque_fragment>',`
        float level=dot(totalDiffuse,vec3(1.0))/max(.001,dot(diffuseColor.rgb,vec3(1.0)));
        outgoingLight=.24*totalDiffuse+diffuseColor.rgb*(.15+.71*smoothstep(.0,.55,level));
        #include <opaque_fragment>`);
  };
  return material;
}
