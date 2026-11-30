import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

// Approximate the full silhouette of each playable rig in world units. A car
// seen broadside on a portrait screen needs more horizontal room than a walker.
const frames = {
  walk: {height:2.38, width:.95, depth:.36},
  bike: {height:2.34, width:2.35, depth:.55},
  car:  {height:1.58, width:2.66, depth:.65},
};

export function createSecondPersonCamera(observer) {
  const camera = new PerspectiveCamera(48,1,.075,360);
  camera.name = 'Lang Erxia eye view';
  const eye = new Vector3(), target = new Vector3(), direction = new Vector3();
  let ready = false, heading = 0;

  function update(traveler, aspect, dt, reducedMotion=false) {
    observer.getEyePosition(eye);
    // Position follows his actual glasses (also while seated or in the air).
    // Keeping world-up uncouples the horizon from his head tilt and tumbles.
    const snap = !ready || camera.position.distanceToSquared(eye)>4 || reducedMotion;
    camera.position.copy(eye);
    const frame = frames[traveler.mode] || frames.car;
    target.copy(traveler.root.position);
    target.y += frame.height*.52;
    direction.subVectors(target,eye);
    const distance = direction.length();
    const horizontal = Math.hypot(direction.x,direction.z);
    // Keep the last bearing while crossing directly under his eyes; lookAt
    // would otherwise be free to flip the horizon on a near-vertical view.
    if (horizontal>.24 || !ready) heading = horizontal>.001 ? Math.atan2(-direction.z,direction.x) : traveler.root.rotation.y;
    const radius = Math.max(.24,horizontal);
    target.x=eye.x+radius*Math.cos(heading);
    target.z=eye.z-radius*Math.sin(heading);
    camera.lookAt(target);

    // Push the zoom a little wider when approaching and hold it steady at a
    // normal conversational distance. The camera itself stays at the eyes.
    const verticalSpan = Math.max(frame.height/.55,frame.width/(.70*aspect));
    const desired = MathUtils.clamp(MathUtils.radToDeg(2*Math.atan2(verticalSpan/2,Math.max(.15,distance-frame.depth))),29,86);
    camera.fov = snap ? desired : MathUtils.damp(camera.fov,desired,9,dt);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    ready=true;
    return camera;
  }
  return {
    camera, update,
    reset() { ready=false; },
    get screenForward() { return heading; },
  };
}
