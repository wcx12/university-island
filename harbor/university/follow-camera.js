import { MathUtils, PerspectiveCamera, Vector3, Vector4 } from 'three';

const framing = {
  walk: { radius:5.25, height:1.68, slope:.20, width:1.1 },
  bike: { radius:5.95, height:1.56, slope:.24, width:2.55 },
  car:  { radius:6.20, height:1.32, slope:.31, width:2.85 },
};

// Limit the horizontal arm of the camera, not the player's movement. The
// street furniture has no height field. Ignore low, narrow props and use
// their exact footprints for collision with the traveller as before.
function clearArm(blocks, p, dx, dz, length) {
  for (const b of blocks) {
    const x=b.x-p.x,z=b.z-p.z;
    if (Math.abs(x)>length+b.halfX+.2 || Math.abs(z)>length+b.halfZ+.2) continue;
    const nearX=(x-Math.sign(dx)*(b.halfX+.16))/dx, farX=(x+Math.sign(dx)*(b.halfX+.16))/dx;
    const nearZ=(z-Math.sign(dz)*(b.halfZ+.16))/dz, farZ=(z+Math.sign(dz)*(b.halfZ+.16))/dz;
    const entry=Math.max(nearX,nearZ);
    if (entry<=0 || entry>length || entry>Math.min(farX,farZ)) continue;
    if (b.blocksCircle) {
      // A few façades and verandas have walk-through sections.
      let t=entry;
      while (t<=length && !b.blocksCircle(p.x+t*dx,p.z+t*dz,.16)) t+=.12;
      length=Math.min(length,t);
    } else length=entry;
  }
  return length;
}

export function createFollowCamera(obstacles) {
  const walls=obstacles.filter(b=>Math.max(b.halfX,b.halfZ)>.88 || Math.min(b.halfX,b.halfZ)>.5);
  const camera=new PerspectiveCamera(49,1,.055,360);
  camera.name='Campus chase view';
  const target=new Vector3();
  const focus=camera.userData.followFocus=new Vector4();
  let lastMode, baseYaw=0, arm=0;
  function update(player,aspect,dt,reduced,look,height=900) {
    const {position:p,rotation}=player.root;
    const mode=player.mode, frame=framing[mode];
    const snap=lastMode!==mode || reduced || target.distanceToSquared(p)>81;
    const angle=rotation.y-baseYaw;
    // Ground motion is already filtered. Following the feet or smoothing
    // world position a second time produces a visible fore/aft wobble.
    baseYaw=mode==='walk' || snap ? rotation.y :
      baseYaw+Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*10));
    const yaw=baseYaw+look.yaw;
    const dx=-Math.cos(yaw)||1e-9, dz=Math.sin(yaw)||1e-9;
    const slope=MathUtils.clamp(frame.slope-look.pitch,.035,1.13);
    // A portrait screen stacks the on-site actions and movement controls
    // below the subject. Reserve that strip even as the card opens/closes.
    const portrait=1-MathUtils.smoothstep(aspect,.54,.93);
    const compact=portrait*(1-MathUtils.smoothstep(height,555,815));
    const radius=Math.max(frame.radius+.62*portrait+.87*compact,frame.width*1.65/aspect);
    const desired=radius*Math.cos(slope);
    const safe=clearArm(walls,p,dx,dz,desired);
    // Lift the eye at walls instead of pushing the lens into the avatar.
    // Reopen the boom progressively when a corner clears.
    arm=snap || safe<arm ? safe : MathUtils.damp(arm,safe,6,dt);
    const aim=(frame.height-.49*portrait-.60*compact)*(.72+.28*arm/desired);
    // Tilt up from the pavement to read upper-storey signs. Do not
    // lower the camera through a wall when its horizontal arm retracts.
    const lift=MathUtils.smoothstep(look.pitch,.18,.74);
    const elevation=Math.max(.54-aim,Math.sqrt(Math.max(0,radius*radius-arm*arm))-lift*1.23*arm/desired);
    const fov=49+lift*18;
    target.set(p.x,p.y+aim,p.z);
    camera.position.set(p.x+arm*dx,p.y+aim+elevation,p.z+arm*dz);
    focus.set(p.x,p.y+(mode==='car' ? .85:1.19),p.z,mode==='walk' ? .72:1.58);
    camera.lookAt(target);
    if (camera.aspect!==aspect || Math.abs(camera.fov-fov)>.0001) {
      camera.aspect=aspect;
      camera.fov=fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    lastMode=mode;
    return camera;
  }
  return {camera,update,reset(){lastMode=null;}};
}
