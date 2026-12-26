// South-facing landmarks used by the existing visual-place challenge.
// Borrow the camera only on explicit request. The shutter must still pass
// an independent visibility check against the actual scene.
const subjects={
  library:{x:-4.5,y:2.9,z:.15,range:7.35},
  grill:{x:-5.75,y:3.36,z:.12,range:7.65},
  center:{x:-2.12,y:2.45,z:-3.226,range:8.65},
};

// Width is the subject's surroundings in metres at the focal plane, not a
// digital enlargement of the small JPEG. Compose both desktop and phone in
// the same 3:2 print, leaving room to reframe or walk away.
const frames={
  lamp:{site:'library',x:-4.48,y:1.98,z:-.36,range:3.9,width:2.27},
  books:{site:'library',x:-4.5,y:2.13,z:-.345,range:6.15,width:5.12},
  flame:{site:'grill',x:-5.77,y:3.48,z:.12,range:5.45,width:4.52},
  // Step right at the grill. The direct view puts one of the lanterns
  // across the caps. The camera turns back towards the ridge.
  vents:{site:'grill',x:-2.46,y:5.42,z:-1.81,range:15.91,width:5.3,shift:6.24},
  board:{site:'center',x:-2.12,y:2.41,z:-3.226,range:8.65,width:7.96},
  table:{site:'center',x:-1.35,y:1.41,z:-.26,range:5.46,width:4.97},
};
function subject(stop,id){
  if(!id)return subjects[stop.id];
  return frames[id]?.site===stop.id?frames[id]:null;
}

export function aimAtPrint(stop,x,z,id,eyeHeight=2.12){
  const target=subject(stop,id);
  if(!target)return null;
  const dx=stop.x+target.x-x,dz=z-stop.z-target.z;
  const yaw=Math.atan2(dz,dx);
  if(id){
    const dy=target.y-eyeHeight;
    const pitch=Math.atan2(dy,Math.hypot(dx,dz))+Math.PI/60;
    const aperture=target.width/(2*Math.hypot(dx,dy,dz));
    return {yaw,pitch,aperture};
  }
  const pitch=Math.atan2(target.y-1.72,Math.hypot(dx,dz))+.014;
  return {yaw,pitch};
}

// At the library Lang Erxia often stands exactly between the narrow lamp
// and its mark. Step to the side of his silhouette, without moving him or
// allowing a ray through a person, the window frame or a tree.
export function blocksLamp(stop,x,z,person){
  if(!person)return false;
  const dx=stop.x+frames.lamp.x-x,dz=stop.z+frames.lamp.z-z;
  const t=((person.x-x)*dx+(person.z-z)*dz)/(dx*dx+dz*dz);
  if(t<0||t>1)return false;
  return Math.hypot(person.x-x-dx*t,person.z-z-dz*t)<.67;
}

export function printViewpoint(stop,canWalkAt,id,person){
  const target=subject(stop,id);
  if(!target)return null;
  let first=null;
  for(const back of [0,1.1,-.8,2.2])for(const offset of [0,-.5,.5,-1.25,1.25,-2,2,3,-3]){
    const x=stop.x+target.x+(target.shift??0)+offset,z=stop.z+target.z+target.range+back;
    if(Math.hypot(x-stop.parkX,z-stop.parkZ)>9.3 || !canWalkAt(x,z))continue;
    const candidate={x,z,...aimAtPrint(stop,x,z,id)};
    if(id!=='lamp'||!blocksLamp(stop,x,z,person))return candidate;
    first??=candidate;
  }
  return first;
}

export function printOptics(aperture,aspect){
  // photoCrop places 43% of the discarded height above the print. Account
  // for that off-centre crop even if the phone rotates after aiming.
  const vertical=Math.min(Math.tan(49*Math.PI/180),Math.max(.095,aperture/Math.min(aspect,1.5)));
  const shift=.14*Math.max(0,1-aspect/1.5);
  return {fov:2*Math.atan(vertical)*180/Math.PI,tilt:-Math.atan(vertical*shift)};
}
