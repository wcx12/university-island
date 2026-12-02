import {athleticSurface} from './building-finishes.js';
import { plantBorder } from './perennial-borders.js';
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
  flat(bankOffset(shoreline,1.87),.031,athleticSurface('#b37358'));
  flat(bankOffset(shoreline,.73),.044,'#d7c6a5');
  const riparian=bankOffset(shoreline,.45).map(([x,z],i)=>{
    const [sx,sz]=shoreline[i], width=1+.65*Math.sin(x*.74+z*.41)+.35*Math.sin(z*1.79);
    return [sx+(x-sx)*width,sz+(z-sz)*width];
  });
  flat(riparian,.057,'#a5b17d');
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
  // Break the gravel shelf into short, irregular spits with wet stones
  // at the waterline and a high, dry patch of sedges at the back.
  for(const [i,t] of [.13,.46,.62,.76,.94].entries()) {
    const k=Math.floor(t*shoreline.length),[x,z]=shoreline[k];
    const [nx,nz]=shoreline[(k+1)%shoreline.length],angle=Math.atan2(nz-z,nx-x);
    plantBorder(root,x,z,2.3+i*.19,.71,angle,'reed',780+i,.075);
    for(let j=0;j<12;j++) {
      const along=Math.sin(j*12.4+i)*1.5, side=Math.cos(j*3.17+i)*.38;
      const size=.10+.19*Math.sin(j*5.4+i)**2;
      stone(x+along*Math.cos(angle)-side*Math.sin(angle),.099,z+along*Math.sin(angle)+side*Math.cos(angle),
        size,size*.41,size*.70,j%3?'#9eab93':'#c3bda2',j*1.7);
    }
  }
  for(const [x,z,s] of [[22.2,-71.9,.54],[26.0,-71.7,.44],[50,-72.3,.62],[56.8,-81.3,.53],[24.8,-85.3,.41]]) {
    stone(x,.13,z,s,.36*s,s*.74,'#acb2a1',.4);
  }
  const animateWildlife=addLakeLife(kit);
  return elapsed=>{ animateWater(elapsed); animateWildlife(elapsed); };
}
