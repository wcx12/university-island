import { northLake } from './geography.js';
import { addLakeBridge } from './lake-bridge.js';
import { addLakeLife } from './lake-life.js';
import { addLakeWater } from './lake-water.js';
import { plantLakeBank } from './lake-bank.js';

// Offset along the bank normal so that the track and its margins keep a
// consistent width, from the wide north shore to the narrow bridge approach.
function bankOffset(ring, distance) {
  const winding = Math.sign(ring.reduce((area,[x,z],i) => {
    const [nx,nz] = ring[(i+1)%ring.length];
    return area + x*nz - nx*z;
  },0));
  return ring.map(([x,z],i) => {
    const a = ring[(i+ring.length-1)%ring.length], b = ring[(i+1)%ring.length];
    const l1 = Math.hypot(x-a[0],z-a[1]), l2 = Math.hypot(b[0]-x,b[1]-z);
    const ax = winding*(z-a[1])/l1, az = -winding*(x-a[0])/l1;
    const bx = winding*(b[1]-z)/l2, bz = -winding*(b[0]-x)/l2;
    const miter = distance/Math.max(.75,1+ax*bx+az*bz);
    return [x+(ax+bx)*miter,z+(az+bz)*miter];
  });
}

export function addNorthLake(kit, inscription) {
  const {root,group,box,stone,obstacles} = kit;
  const {shoreline,island} = northLake;
  const flat=(points,y,color)=>kit.groundPolygon(root,points,y,color);
  // From the outer edge of the running path down to the blue-green shallows.
  flat(bankOffset(shoreline,2.05),.018,'#d4bf9c');
  flat(bankOffset(shoreline,1.87),.031,'#b37358');
  flat(bankOffset(shoreline,.73),.044,'#d7c6a5');
  flat(bankOffset(shoreline,.49),.057,'#a5b17d');
  flat(bankOffset(shoreline,.18),.068,'#c1bda0');

  const animateWater=addLakeWater(kit,northLake);

  flat(island,.116,'#c2b694');
  flat(bankOffset(island,-.28),.13,'#a1b27a');
  addLakeBridge(kit);

  // A paved threshold connects the jogging path and boardwalk to the lane.
  flat([[29.6,-62.63],[35.7,-62.63],[35.25,-65.67],[31.7,-66.03]],.115,'#d8c6a2');
  for (const [x,z,len] of [[31.4,-63.12,2.5],[33.8,-63.74,2.1],[32.65,-64.52,3.1]]) {
    box(root,x,.13,z,len,.012,.035,'#ac9a7d');
  }
  const marker=group();
  marker.position.set(29.8,0,-64.4);
  marker.rotation.y=.12;
  box(marker,0,.15,0,2.22,.30,.78,'#afa78b');
  box(marker,0,.81,0,2.05,1.12,.58,'#d8c9a4');
  inscription(marker,'北 湖','NORTH LAKE',1.66,.80,0,.82,.305,'#d8c9a4','#344d49');
  obstacles.push({x:29.8,z:-64.4,halfX:1.08,halfZ:.32});

  plantLakeBank(kit);
  for(const [x,z,s] of [[22.2,-71.9,.54],[26.0,-71.7,.44],[50,-72.3,.62],[56.8,-81.3,.53],[24.8,-85.3,.41]]) {
    stone(x,.13,z,s,.36*s,s*.74,'#acb2a1',.4);
  }
  const animateWildlife=addLakeLife(kit);
  return elapsed=>{ animateWater(elapsed); animateWildlife(elapsed); };
}
