import * as THREE from 'three';
import { northLake } from './geography.js';
import { addLakeBridge } from './lake-bridge.js';
import { addLakeLife } from './lake-life.js';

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

function addWillow(kit,x,z,height,turn) {
  const {root,beam,stone,obstacles} = kit;
  const h = height;
  const crotch = [x-.06*h,.54*h,z];
  beam(root,[x,0,z],crotch,.057*h,'#786747');
  for (let k=0;k<5;k++) {
    const a=turn+k*Math.PI*2/5;
    const dx=Math.cos(a), dz=Math.sin(a);
    const bough=[x+dx*.25*h,h*(.77+.06*(k%2)),z+dz*.24*h];
    beam(root,crotch,bough,.033*h,'#847849');
    stone(...bough,.22*h,.14*h,.20*h,k%2?'#85a15f':'#739660',a);
    for (let n=-1;n<=1;n++) {
      const theta=a+n*.47, u=Math.cos(theta),v=Math.sin(theta);
      const start=[bough[0]+u*.09*h,bough[1],bough[2]+v*.075*h];
      const bend=[start[0]+u*.085*h,start[1]-.14*h,start[2]+v*.085*h];
      const tip=[bend[0]+u*.015*h,h*(.26+.045*((n+k+1)%3)),bend[2]+v*.015*h];
      const leaf=k%2?'#9eb76c':'#829d5b';
      beam(root,start,bend,h*.023,leaf);
      beam(root,bend,tip,h*.016,leaf);
    }
  }
  obstacles.push({x,z,halfX:.28,halfZ:.28});
}

export function addNorthLake(kit, inscription) {
  const {root,group,box,cylinder,polygon,stone,beam,obstacles} = kit;
  const {shoreline,island} = northLake;
  const flat=(points,y,color)=>kit.groundPolygon(root,points,y,color);
  const water=(points,y,color)=>polygon(root,points,y,new THREE.MeshBasicMaterial({color}));
  // From the outer edge of the running path down to the blue-green shallows.
  flat(bankOffset(shoreline,2.05),.018,'#d4bf9c');
  flat(bankOffset(shoreline,1.87),.031,'#b37358');
  flat(bankOffset(shoreline,.73),.044,'#d7c6a5');
  flat(bankOffset(shoreline,.49),.057,'#a5b17d');
  flat(bankOffset(shoreline,.18),.068,'#c1bda0');

  water(shoreline,.079,'#78b4a6');
  water(bankOffset(shoreline,-.48),.090,'#5c9f97');
  // The deeper water opens beyond the footbridge and its small pavilion.
  water([[21.9,-77.0],[22.7,-74.6],[25.3,-73.9],[29.4,-74.7],[32.3,-73.4],
    [35.5,-72.8],[39.5,-75.8],[44.3,-75.6],[48,-73.3],[50.6,-73.9],
    [54.2,-76.9],[57.8,-79.1],[56.7,-82.0],[53.2,-83.6],[48.0,-84.9],
    [44.4,-86.8],[39.9,-87.6],[33.9,-86.8],[29.6,-87.8],[24.6,-85.7],
    [21.9,-82.3]],.101,'#4d938e');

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

  addWillow(kit,23.3,-68.0,4.95,.36);
  addWillow(kit,48.5,-67.8,5.38,1.7);
  addWillow(kit,55.5,-84.8,5.12,2.46);
  addWillow(kit,32.8,-89.1,5.62,.80);
  for (const [x,z,a] of [[21.4,-77.4,.2],[24.7,-85.9,.5],[37.3,-87.7,-.6],[51.1,-84.5,.5],[51.9,-74.9,.9]]) {
    for (let k=0;k<9;k++) {
      const dx=Math.cos(a+k*2.4)*(.15+k*.075), dz=Math.sin(a+k*2.4)*(.15+k*.065);
      const h=.52+.15*(k%4);
      const tip=[x+dx*1.3,h,z+dz*1.3];
      beam(root,[x+dx,.11,z+dz],tip,.039,k%2?'#88945c':'#637f57');
      if(k%3===1) cylinder(root,tip[0],h+.08,tip[2],.042,.051,.21,'#916947',6);
    }
  }
  for(const [x,z,s] of [[22.2,-71.9,.54],[26.0,-71.7,.44],[50,-72.3,.62],[56.8,-81.3,.53],[24.8,-85.3,.41]]) {
    stone(x,.13,z,s,.36*s,s*.74,'#acb2a1',.4);
  }
  // Broken horizontal reflections preserve open water at driving distance.
  const glint=new THREE.MeshBasicMaterial({color:'#8bb8ab'});
  for(const [x,z,length] of [[22.7,-76,1.8],[26.1,-77.8,2.5],[28,-78.1,.7],[32.3,-70.2,1.7],
    [35.1,-76,2.7],[41.2,-82.7,3.2],[42.9,-83.0,.80],[47.3,-78.9,2.1],[53.3,-80.4,2.2]]) {
    const ripple=box(root,x,.119,z,length,.012,.065,glint,.035);
    ripple.castShadow=false;
  }
  return addLakeLife(kit);
}
