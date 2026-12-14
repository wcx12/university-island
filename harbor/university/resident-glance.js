import {MathUtils} from 'three';

// Residents face local +Z. Keep one clock per encounter: passing the edge of
// the approach radius or starting a game shouldn't replay an arrival gesture.
export function createResidentGlance(root) {
  const pose={age:0,weight:0,yaw:0};
  let near=false;
  return function glance(visitor,dt,available=true) {
    if (!visitor) {
      near=false;
      pose.age=pose.yaw=pose.weight=0;
      return pose;
    }
    if (!(dt>0)) return pose;
    const seconds=Math.min(dt,.15);
    const dx=visitor.x-root.position.x, dz=visitor.z-root.position.z;
    const distance=Math.hypot(dx,dz);
    const angle=Math.atan2(dx,dz)-root.rotation.y;
    const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
    near=distance<(near?5.6:4.6);
    const visible=near && distance>.35 && Math.abs(turn)<1.53;
    // A short look, then settle back into the scene. If the visitor stays,
    // look over again occasionally without repeating the nod or invitation.
    if (!near) pose.age=0;
    else if (pose.age || visible) pose.age+=seconds;
    const looking=available && visible && pose.age%8.6<3.15;
    pose.weight=MathUtils.damp(pose.weight,Number(looking),looking?7:5,seconds);
    if (looking) pose.yaw=MathUtils.damp(pose.yaw,MathUtils.clamp(turn,-.7,.7),10,seconds);
    return pose;
  };
}
