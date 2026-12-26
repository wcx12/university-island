import {DirectionalLight, HemisphereLight, MathUtils, Vector3} from 'three';

import {campusReflection} from './campus-reflection.js';

// Direction from the campus to the sun. Also sets the bearing of the sun in the sky.
export const sunOffset=new Vector3(-63,158,95);
export const eveningSunOffset=new Vector3(-135,73,105);
export const nightMoonOffset=new Vector3(-128,97,-69);
export const dawnSunOffset=new Vector3(135,40,-118);
export const blueHourOffset=new Vector3(-156,53,42);
const daylight={direction:sunOffset,sun:0xfff8db,power:1.58,sky:0xc2f3ff,ground:0xd5dbe8,fill:1.56};
const sunset={direction:eveningSunOffset,sun:0xffc18b,power:3.0,sky:0xb1ccff,ground:0xffbfaf,fill:1.25};
const blueHour={direction:blueHourOffset,sun:0xff966f,power:2.42,sky:0x9aabff,ground:0xd589bc,fill:1.06};
const night={direction:nightMoonOffset,sun:0xadc8ff,power:.66,sky:0x9aaddb,ground:0x807a99,fill:.81};
const dawn={direction:dawnSunOffset,sun:0xffd3a0,power:2.10,sky:0xd1dfed,ground:0xd1b9a7,fill:1.34};
const poolBlue={direction:new Vector3(-165,36,58),sun:0xaab9dc,power:.48,sky:0x9db4dc,ground:0x9d8795,fill:1.02};
const lights={day:daylight,sunset,blue:blueHour,night,dawn};

export function hillsideLightMode(scene,evening=false) {
  const phase=scene.userData.hillsideMorningPhase;
  if(phase==='night' || phase==='dawn') return phase;
  if(scene.userData.hillsideBlueHour) return 'blue';
  return scene.userData.campusPeriod ?? (evening?'sunset':'day');
}

export function createCampusDaylight(scene,renderer,highQuality=()=>false) {
  scene.environment=campusReflection();
  const fill=new HemisphereLight(daylight.sky,daylight.ground,daylight.fill);
  const sun=new DirectionalLight(daylight.sun,daylight.power);
  sun.position.copy(sunOffset);
  sun.castShadow=true;
  const shadow=sun.shadow;
  const maxSize=renderer?.capabilities?.maxTextureSize??2048;
  const normalSize=Math.min(2048,maxSize);
  const fineSize=globalThis.matchMedia?.('(pointer: coarse)').matches ? normalSize : Math.min(4096,maxSize);
  shadow.mapSize.set(normalSize,normalSize);
  Object.assign(shadow.camera,{near:1,far:560});
  shadow.autoUpdate=false;
  scene.add(fill,sun,sun.target);

  const horizontal=new Vector3(), right=new Vector3();
  let lamps;
  let direction, sinElevation, cosElevation;
  const focus=new Vector3(), forward=new Vector3();
  let previousSpan=0, previousHeight=0, lastShadow=-Infinity, previousCamera;

  return function update(center,viewWidth,aspect,camera,driving,time,evening=false) {
    const mode=hillsideLightMode(scene,evening);
    const light=mode==='blue' && scene.userData.hillsideBlueHour ? poolBlue : lights[mode];
    const changed=direction!==light.direction;
    if (changed) {
      direction=light.direction;
      if(!lamps){
        lamps=new Set();
        scene.traverse(o=>{
          const data=o.material?.userData;
          if(data?.lamplight||data?.litSign||data?.sunflecks)lamps.add(o.material);
        });
      }
      const warmth=light===night?1:(light===poolBlue||light===blueHour)?.68:light===sunset?.27:light===dawn?.17:0;
      for(const m of lamps){
        if(m.userData.litSign)m.color.setScalar(.79+.39*warmth);
        else if(m.userData.sunflecks)m.opacity=.16*Math.max(0,1-1.55*warmth);
        else if(m.isMeshBasicMaterial)m.opacity=warmth*m.userData.lamplight;
        else m.emissiveIntensity=warmth*m.userData.lamplight;
      }
      if(scene.userData.sunMotes)scene.userData.sunMotes.visible=light===sunset||light===dawn;
      if(scene.userData.lakeLights)scene.userData.lakeLights.value=warmth;
      scene.userData.lakeSky?.setHex(light.sky);
      scene.userData.lakeSun?.setHex(light.sun);
      horizontal.set(direction.x,0,direction.z).normalize();
      right.set(horizontal.z,0,-horizontal.x);
      sinElevation=direction.y/direction.length();
      cosElevation=Math.sqrt(1-sinElevation*sinElevation);
      // Amber west light on brick and leaves, with enough blue skylight for
      // the shaded doorways, blackboard and the road east of the campus gate.
      scene.environmentIntensity=light===daylight ? .30 : light===sunset ? .21 : light===dawn ? .15 : light===blueHour ? .075 : .018;
      sun.color.setHex(light.sun);
      sun.intensity=light.power;
      fill.color.setHex(light.sky);
      fill.groundColor.setHex(light.ground);
      fill.intensity=light.fill;
      // Open sky from the side opposite the sun shapes shaded faces and stone
      // steps. Use the existing hemisphere so the scene still has one shadow pass.
      if (light===daylight) fill.position.set(-horizontal.x*.48,1,-horizontal.z*.48).normalize();
      else fill.position.set(0,1,0);
    }
    focus.copy(center);
    let radius;
    if (camera.isPerspectiveCamera) {
      // Keep the paths and the facades ahead of the player inside the lit region.
      camera.getWorldDirection(forward);
      focus.copy(camera.position);
      focus.x+=forward.x*12; focus.z+=forward.z*12;
      radius=MathUtils.clamp(17+10*Math.tan(MathUtils.degToRad(camera.fov*.5))*Math.max(1,aspect),27,40);
    } else {
      radius=MathUtils.clamp(Math.max(viewWidth,viewWidth/aspect*1.35)*.76,11,280);
    }
    // A fixed extent and a texel-aligned origin prevent the shadow grid from
    // crawling over window frames or shoes as the follow camera eases to a stop.
    const size=highQuality()?fineSize:normalSize;
    const resized=size!==shadow.mapSize.x;
    if (resized) {
      shadow.map?.dispose();
      shadow.map=null;
      shadow.mapSize.set(size,size);
    }
    const span=Math.ceil(radius);
    // Ground is foreshortened on the vertical light-space axis. Keep extra
    // room for rooftops and treetops while concentrating samples on the street.
    const height=Math.ceil(Math.min(radius, radius*sinElevation+12*cosElevation));
    const texel=span*2/size, texelY=height*2/size;
    const a=Math.round(focus.dot(right)/texel)*texel;
    const vertical=focus.dot(horizontal)*sinElevation-focus.y*cosElevation;
    const b=Math.round(vertical/texelY)*texelY/sinElevation;
    const x=a*right.x+b*horizontal.x, z=a*right.z+b*horizontal.z;
    const refit=resized || span!==previousSpan || height!==previousHeight;
    // A move to another building or a camera cut needs a fresh map now. Small
    // movements can reuse the previous world-space shadow until the next sample.
    const leap=Math.hypot(x-sun.target.position.x,z-sun.target.position.z)>span*.20;
    const interval=driving ? 32 : viewWidth<70 ? 65 : 200;
    if (changed || refit || leap || previousCamera!==camera || time-lastShadow>=interval) {
      sun.target.position.set(x,0,z);
      sun.position.copy(direction).add(sun.target.position);
      if (refit) {
        Object.assign(shadow.camera,{left:-span,right:span,top:height,bottom:-height});
        shadow.camera.updateProjectionMatrix();
        // Bias in world metres: shoes and chair legs keep their contact shadows
        // when zooming in, even though the light's depth range covers the island.
        shadow.normalBias=MathUtils.clamp(texel*.6,.004,.046);
        shadow.bias=-MathUtils.clamp(texel*.24,.0025,.030)/(shadow.camera.far-shadow.camera.near);
        previousSpan=span;
        previousHeight=height;
      }
      shadow.needsUpdate=true;
      lastShadow=time;
      previousCamera=camera;
    }
  };
}
