import {DirectionalLight, HemisphereLight, MathUtils, Vector3} from 'three';

import {campusReflection} from './campus-reflection.js';

// Direction from the campus to the sun. Also sets the bearing of the sun in the sky.
export const sunOffset=new Vector3(-131,112,76);
export const eveningSunOffset=new Vector3(-158,66,54);
export const nightMoonOffset=new Vector3(-128,97,-69);
export const dawnSunOffset=new Vector3(135,40,-118);
const blueHourOffset=new Vector3(-165,36,58);
const daylight={direction:sunOffset,sun:0xffe1b7,power:2.46,sky:0xcaddf5,ground:0xb2a995,fill:1.18};
const sunset={direction:eveningSunOffset,sun:0xffcf9b,power:2.37,sky:0xd1dbf1,ground:0xd2b098,fill:1.47};
const blueHour={direction:blueHourOffset,sun:0xaab9dc,power:.48,sky:0x9db4dc,ground:0x9d8795,fill:1.02};
const night={direction:nightMoonOffset,sun:0xadc8ee,power:.23,sky:0x899ec3,ground:0x535b71,fill:.36};
const dawn={direction:dawnSunOffset,sun:0xffd3a0,power:2.10,sky:0xd1dfed,ground:0xd1b9a7,fill:1.34};
const lights={day:daylight,sunset,blue:blueHour,night,dawn};

export function hillsideLightMode(scene,evening=false) {
  const phase=scene.userData.hillsideMorningPhase;
  if(phase==='night' || phase==='dawn') return phase;
  if(scene.userData.hillsideBlueHour) return 'blue';
  return evening?'sunset':'day';
}

export function createCampusDaylight(scene) {
  scene.environment=campusReflection();
  const fill=new HemisphereLight(0xe5f1fa,0xdbc5ab,1.60);
  const sun=new DirectionalLight(0xffead1,2.28);
  sun.position.copy(sunOffset);
  sun.castShadow=true;
  const shadow=sun.shadow;
  shadow.mapSize.set(2048,2048);
  Object.assign(shadow.camera,{near:1,far:560});
  shadow.bias=-.00007;
  shadow.autoUpdate=false;
  scene.add(fill,sun,sun.target);

  const horizontal=new Vector3(), right=new Vector3();
  let direction, sinElevation;
  const focus=new Vector3(), forward=new Vector3();
  let previousSpan=0, lastShadow=-Infinity, previousCamera;

  return function update(center,viewWidth,aspect,camera,driving,time,evening=false) {
    const light=lights[hillsideLightMode(scene,evening)];
    const changed=direction!==light.direction;
    if (changed) {
      direction=light.direction;
      horizontal.set(direction.x,0,direction.z).normalize();
      right.set(horizontal.z,0,-horizontal.x);
      sinElevation=direction.y/direction.length();
      // Amber west light on brick and leaves, with enough blue skylight for
      // the shaded doorways, blackboard and the road east of the campus gate.
      scene.environmentIntensity=light===daylight ? .30 : light===sunset ? .21 : light===dawn ? .15 : light===blueHour ? .075 : .018;
      sun.color.setHex(light.sun);
      sun.intensity=light.power;
      fill.color.setHex(light.sky);
      fill.groundColor.setHex(light.ground);
      fill.intensity=light.fill;
    }
    focus.copy(center);
    let radius;
    if (camera.isPerspectiveCamera) {
      // Keep the paths and the facades ahead of the player inside the lit region.
      camera.getWorldDirection(forward);
      focus.copy(camera.position).addScaledVector(forward,10);
      radius=36;
    } else {
      radius=MathUtils.clamp(Math.max(viewWidth,viewWidth/aspect*1.35)*.76,11,280);
    }
    // A fixed extent and a texel-aligned origin prevent the shadow grid from
    // crawling over window frames or shoes as the follow camera eases to a stop.
    const span=Math.ceil(radius);
    const texel=span*2/shadow.mapSize.x;
    const a=Math.round(focus.dot(right)/texel)*texel;
    const b=Math.round(focus.dot(horizontal)*sinElevation/texel)*texel/sinElevation;
    const x=a*right.x+b*horizontal.x, z=a*right.z+b*horizontal.z;
    const moved=changed || span!==previousSpan || x!==sun.target.position.x || z!==sun.target.position.z;
    if (moved) {
      sun.target.position.set(x,0,z);
      sun.position.copy(direction).add(sun.target.position);
      if (span!==previousSpan) {
        Object.assign(shadow.camera,{left:-span,right:span,top:span,bottom:-span});
        shadow.camera.updateProjectionMatrix();
        shadow.normalBias=Math.min(.046,.004+span*.00038);
        previousSpan=span;
      }
    }
    // Once the atlas settles, only the miniature residents move. Keep their
    // shadows alive without redrawing the entire island on every map frame.
    const interval=driving ? 32 : viewWidth<70 ? 65 : 200;
    if (moved || previousCamera!==camera || time-lastShadow>=interval) {
      shadow.needsUpdate=true;
      lastShadow=time;
      previousCamera=camera;
    }
  };
}
