// South-facing landmarks used by the existing visual-place challenge.
// The camera is borrowed only on an explicit request. No extra target is
// passed to the visibility test, and no shot is automatically accepted.
const subjects={
  library:{x:-4.5,y:2.9,z:.15,range:7.35},
  grill:{x:-5.75,y:3.36,z:.12,range:7.65},
  center:{x:-2.12,y:2.45,z:-3.226,range:8.65},
};

export function aimAtPrint(stop,x,z){
  const target=subjects[stop.id];
  if(!target)return null;
  const dx=stop.x+target.x-x,dz=z-stop.z-target.z;
  const yaw=Math.atan2(dz,dx);
  const pitch=Math.atan2(target.y-1.72,Math.hypot(dx,dz))+.014;
  return {yaw,pitch};
}

export function printViewpoint(stop,canWalkAt){
  const target=subjects[stop.id];
  if(!target)return null;
  for(const back of [0,1.1,-.8,2.2])for(const offset of [0,-.5,.5,-1.25,1.25,-2,2,3,-3]){
    const x=stop.x+target.x+offset,z=stop.z+target.z+target.range+back;
    if(Math.hypot(x-stop.parkX,z-stop.parkZ)>9.3 || !canWalkAt(x,z))continue;
    return {x,z,...aimAtPrint(stop,x,z)};
  }
  return null;
}
