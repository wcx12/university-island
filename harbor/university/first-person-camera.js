import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

// The seated rigs look slightly down so the top of the wheel or handlebars
// shares the view with the road. Players can lift or lower their gaze from here.
const lens = {
  walk: { fov:68, pitch:-3 },
  recline: { fov:68, pitch:4 },
  lying: { fov:70, pitch:10 },
  bike: { fov:92, pitch:-24 },
  car:  { fov:82, pitch:-15 },
};

export function createFirstPersonCamera(traveler) {
  const camera = new PerspectiveCamera(68, 1, .018, 360);
  camera.name = 'Protagonist eye view';
  const eye = new Vector3(), target = new Vector3();
  let previousMode = null;
  function update(player, aspect, dt, reducedMotion, look) {
    const pose = player.isLyingDown ? 'lying' : player.isReclining ? 'recline' : player.mode;
    const optics = lens[pose];
    player.getEyePosition(eye);
    // Keep the horizontal position at the eyes. Filter the vertical stride and
    // never copy the lean of the bicycle or the roll of the car to the horizon.
    const height = previousMode === pose && dt > 0 && camera.position.distanceToSquared(eye)<4
      ? MathUtils.damp(camera.position.y, eye.y, reducedMotion ? 2.5 : 16, dt)
      : eye.y;
    previousMode = pose;
    camera.position.set(eye.x, height, eye.z);
    const yaw = player.root.rotation.y + look.yaw;
    const pitch = MathUtils.clamp(look.pitch + MathUtils.degToRad(optics.pitch), -1.42, 1.42);
    target.set(Math.cos(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw)*Math.cos(pitch));
    camera.lookAt(target.add(camera.position));
    // Reserve enough horizontal field on a narrow phone to read a corner.
    const portraitFov = 2*MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(23))/aspect));
    const fov = Math.min(98, Math.max(optics.fov, portraitFov));
    if (camera.aspect!==aspect || camera.fov!==fov) {
      camera.aspect=aspect; camera.fov=fov; camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    return camera;
  }
  function render(draw) {
    const head = traveler.firstPersonHead;
    const visible = head.visible;
    head.visible = false;
    try { return draw(); }
    finally { head.visible = visible; }
  }
  return { camera, update, render, reset() { previousMode = null; } };
}
