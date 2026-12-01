import {mainEnvelopeWalls,upperEnvelopeWalls} from './hillside-envelope.js';
import {upperPartitions} from './hillside-private.js';
import {lowerPartitions} from './hillside-entertainment.js';

const envelope=walls=>walls.map(w=>[...w.a,...w.b]);
const middle=([x1,x2,z1,z2])=>x2-x1>z2-z1?
  [x1,(z1+z2)/2,x2,(z1+z2)/2]:[(x1+x2)/2,z1,(x1+x2)/2,z2];
const walls={
  main:envelope(mainEnvelopeWalls),
  upper:[...envelope(upperEnvelopeWalls),...upperPartitions.map(middle)],
  lower:lowerPartitions,
};

// Test the sight line against the architectural wall centre lines. Open door
// gaps admit a marker down the hall. Low sofas and counters don't hide labels.
export function visibleHousePin(level,x,z,endX,endZ) {
  const dx=endX-x,dz=endZ-z;
  for(const [ax,az,bx,bz] of walls[level]) {
    const vx=bx-ax,vz=bz-az, cross=dx*vz-dz*vx;
    if(Math.abs(cross)<1e-7) continue;
    const ox=ax-x,oz=az-z;
    const t=(ox*vz-oz*vx)/cross, u=(ox*dz-oz*dx)/cross;
    if(t>.001 && t<.999 && u>=0 && u<=1) return false;
  }
  return true;
}
