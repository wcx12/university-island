import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import {printOptics} from './print-view.js';

// The seated rigs look slightly down so the top of the wheel or handlebars
// shares the view with the road. Players can lift or lower their gaze from here.
const lens = {
  walk: { fov:68, pitch:-3 },
  recline: { fov:68, pitch:4 },
  lying: { fov:70, pitch:10 },
  bike: { fov:87, pitch:-23, horizontal:76 },
  car:  { fov:84, pitch:-21, horizontal:64 },
};

export function createFirstPersonCamera(traveler) {
  const camera = new PerspectiveCamera(68, 1, .018, 360);
  camera.name = 'Protagonist eye view';
  const eye = new Vector3(), target = new Vector3();
  const offset = new Vector3(), filtered = new Vector3();
  let previousMode=null, previousYaw=0, corner=0;
  const face=new Vector3();
  let tracked=null, watch=null, startYaw=0, startPitch=0, interrupted=false, attention=0;
  // Only explicit gestures can borrow the camera. Give it back on the first
  // drag; never move or restore the user's underlying free-look angles.
  function observe(clip,look,dt) {
    if (!clip) { tracked=null; attention=0; return 0; }
    if (clip!==tracked) {
      tracked=clip;
      startYaw=look.yaw; startPitch=look.pitch;
      interrupted=false; attention=1;
      if (clip.id==='watch') watch=traveler.root.getObjectByName('Hero · left wristwatch');
    }
    if (Math.abs(look.yaw-startYaw)+Math.abs(look.pitch-startPitch)>.003) interrupted=true;
    if (interrupted) attention=MathUtils.damp(attention,0,23,dt);
    return attention*clip.glance;
  }
  function update(player, aspect, dt, reducedMotion, look, aperture=0) {
    const pose = player.isLyingDown ? 'lying' : player.isReclining ? 'recline' : player.mode;
    const optics = lens[pose];
    player.getEyePosition(eye);
    const heading=player.root.rotation.y;
    const riding=pose==='bike' || pose==='car';
    const reset=previousMode!==pose || dt<=0 || dt>.25 || camera.position.distanceToSquared(eye)>=4;
    // Stabilise just the head's displacement in the traveller's frame.
    // Filtering world position also delays the camera at every stop and
    // makes the next acceleration feel like a jump. Keep the horizon level.
    offset.copy(eye).sub(player.root.position);
    const c=Math.cos(heading), s=Math.sin(heading), {x,z}=offset;
    offset.x=x*c-z*s; offset.z=x*s+z*c;
    if (reset) filtered.copy(offset);
    else {
      const response=reducedMotion ? 4 : riding ? 16 : 9;
      filtered.lerp(offset,1-Math.exp(-response*dt));
    }
    camera.position.set(filtered.x*c+filtered.z*s,filtered.y,-filtered.x*s+filtered.z*c)
      .add(player.root.position);
    // At speed the gaze leads a bend by at most four degrees. Looking
    // around, stopping, or requesting reduced motion gives full control back.
    const delta=heading-previousYaw;
    const rate=reset ? 0 : Math.atan2(Math.sin(delta),Math.cos(delta))/dt;
    const rollIn=riding && !reset && !reducedMotion && player.speed>0
      ? MathUtils.smoothstep(player.speed,.3,2.6)*MathUtils.clamp(rate*.029,-.070,.070) : 0;
    corner=reset || reducedMotion ? 0 : MathUtils.damp(corner,rollIn,9,dt);
    previousMode=pose;previousYaw=heading;
    let yaw=heading+look.yaw+corner*(1-MathUtils.smoothstep(Math.abs(look.yaw),0,.3));
    let pitch=MathUtils.clamp(look.pitch+MathUtils.degToRad(pose==="car" && look.road ? -9 : optics.pitch),-1.42,1.42);
    const print=pose==='walk' && aperture>0 ? printOptics(aperture,aspect) : null;
    const clip=pose==='walk' && !print && !reducedMotion ? traveler.firstPersonHead?.userData.manualGesture : null;
    const gaze=observe(clip,look,dt);
    let framing=optics.fov;
    if (gaze>0 && clip.id==='watch' && watch) {
      // Aim at the centre of the crystal while the wrist is raised. Limit
      // yaw on the way up/down to avoid panning after the resting hand.
      watch.localToWorld(face.set(0,0,.043)).sub(camera.position);
      const bearing=Math.atan2(-face.z,face.x)-heading;
      const pan=MathUtils.clamp(Math.atan2(Math.sin(bearing),Math.cos(bearing)),-.34,.34);
      const tilt=Math.atan2(face.y,Math.hypot(face.x,face.z));
      yaw+=Math.atan2(Math.sin(pan-look.yaw),Math.cos(pan-look.yaw))*gaze;
      pitch=MathUtils.lerp(pitch,Math.max(tilt,-1.42),gaze);
      framing=MathUtils.lerp(framing,41,gaze*gaze);
    } else if (gaze>0 && clip.id==='wave') {
      // Keep the greeting hand in the periphery even in portrait.
      yaw-=gaze*MathUtils.lerp(.91,.44,MathUtils.smoothstep(aspect,.54,1.6));
      framing+=gaze*10;
    } else if (gaze>0 && clip.id==='stretch') pitch+=.30*gaze;
    pitch=MathUtils.clamp(pitch+(print?.tilt??0),-1.42,1.42);
    target.set(Math.cos(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw)*Math.cos(pitch));
    camera.lookAt(target.add(camera.position));
    // The driver's two hands subtend a wider angle than the road itself.
    const horizontal=clip?.id==='watch' ? 46-19*gaze*gaze : optics.horizontal ?? 46;
    const halfWidth=MathUtils.degToRad(horizontal/2);
    const portraitFov=2*MathUtils.radToDeg(Math.atan(Math.tan(halfWidth)/aspect));
    const fov = print?.fov ?? Math.min(riding ? 119 : 98, Math.max(framing, portraitFov));
    // At a stop the rider leans over the supporting foot. Shift the
    // narrow portrait crop towards the stem instead of rotating the camera
    // away from the road or pushing the viewpoint outside the head.
    const portrait=1-MathUtils.smoothstep(aspect,.54,.92);
    const centreBar=pose==='bike' && portrait>0
      ? portrait*(1-MathUtils.smoothstep(Math.abs(player.speed ?? 0),.25,1.75))*
        (1-MathUtils.smoothstep(Math.abs(look.yaw),0,.45)) : 0;
    const filmOffset=-camera.filmGauge*aspect*centreBar*MathUtils.clamp(filtered.z*1.08,-.14,.14);
    if (camera.aspect!==aspect || camera.fov!==fov || camera.filmOffset!==filmOffset) {
      camera.filmOffset=filmOffset;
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
  return { camera, update, render, reset() { previousMode=null; tracked=null; } };
}
