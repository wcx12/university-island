import {DirectionalLight, HemisphereLight, MathUtils, Vector3} from 'three';

// Direction from the campus to the sun. Also sets the bearing of the sun in the sky.
export const sunOffset=new Vector3(-108,140,78);

export function createCampusDaylight(scene) {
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

  const horizontal=new Vector3(sunOffset.x,0,sunOffset.z).normalize();
  const right=new Vector3(horizontal.z,0,-horizontal.x);
  const sinElevation=sunOffset.y/sunOffset.length();
  const focus=new Vector3(), forward=new Vector3();
  let previousSpan=0, lastShadow=-Infinity, previousCamera;

  return function update(center,viewWidth,aspect,camera,driving,time) {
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
    const moved=span!==previousSpan || x!==sun.target.position.x || z!==sun.target.position.z;
    if (moved) {
      sun.target.position.set(x,0,z);
      sun.position.copy(sunOffset).add(sun.target.position);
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
