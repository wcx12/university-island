import {campusWalks} from './campus-plots.js';
import { CatmullRomCurve3, Vector3 } from 'three';
import { withinResidencePlatform } from './hillside-terrace-plan.js';
import { residenceSite, northLakeStop } from './sites.js';
export { residenceSite };

// A single shoreline in X/Z. The long eastern inlet, southern creek and
// western narrows all open to the sea; the inland ends can be driven around.
const shoreline = [
  [-181,-54],[-171,-60],[-167,-73],[-156,-81],[-152,-92],[-135,-100],
  [-124,-96],[-118,-84],[-104,-83],[-98,-92],[-85,-98],[-76,-110],
  [-63,-115],[-48,-111],[-36,-119],[-22,-116],[-15,-108],[-2,-106],
  [13,-113],[21,-125],[37,-128],[44,-119],[55,-116],[61,-120],
  [73,-117],[87,-124],[100,-119],[112,-123],[124,-116],[126,-107],
  [136,-107],[146,-99],[148,-89],[160,-81],[154,-70],[160,-61],
  [172,-62],[184,-69],[194,-64],[196,-55],[188,-42],[192,-32],
  [178,-21],[166,-23],[159,-28],[146,-26],[138,-19],[125,-18],
  [117,-13],[104,-15],[93,-19],[83,-17],[74,-11],[64,-12],[57,-8],
  [48,-9],[38,-6],[29,-8],[23,-3],[26,2],[38,3],[45,1],[55,4],
  [67,1],[77,6],[90,5],[99,0],[111,1],[119,-2],[131,2],
  [141,1],[149,6],[158,8],[169,5],[181,10],[187,20],
  [177,30],[180,40],[170,50],[162,51],[159,62],[149,68],
  [142,65],[133,72],[124,73],[116,85],[102,89],[92,102],
  [80,99],[73,111],[59,114],[51,122],[37,120],[31,112],
  [20,114],[9,111],[-1,119],[-12,116],[-21,122],[-32,115],
  [-39,120],[-44,114],[-44,102],[-50,96],[-50,84],[-45,74],
  [-46,63],[-52,57],[-57,63],[-56,72],[-63,82],[-62,92],
  [-70,102],[-69,113],[-78,121],[-92,118],[-103,128],[-119,125],
  [-121,117],[-139,112],[-146,103],[-160,98],[-158,87],[-169,79],
  [-177,82],[-188,71],[-185,60],[-192,54],[-188,42],[-177,35],
  [-169,31],[-154,32],[-143,27],[-130,26],[-118,22],[-109,23],
  [-99,17],[-84,16],[-82,12],[-92,9],[-106,12],[-117,10],
  [-129,14],[-143,13],[-155,17],[-164,13],[-180,18],[-188,13],
  [-184,1],[-191,-8],[-186,-20],[-193,-31],[-192,-43],
];

function softenCorners(points) {
  return points.flatMap(([x,z],i) => {
    const [nx,nz] = points[(i + 1) % points.length];
    return [[x*.8 + nx*.2, z*.8 + nz*.2], [x*.2 + nx*.8, z*.2 + nz*.8]];
  });
}
export const landContours = [softenCorners(shoreline)];

// The lakeside stop opens onto the north side of an existing campus lane.
// The same two rings define the scenery, the minimap and the water boundary.
export const northLake = {
  stop: northLakeStop,
  shoreline: softenCorners([
    [20.5,-75.3],[20.9,-70.8],[23.3,-68.2],[25.8,-67.2],
    [26.6,-70.3],[28,-73.1],[29.9,-71.7],[30.5,-68.7],
    [32.6,-66.9],[36.8,-66.8],[41.4,-67.7],[46.2,-68.1],
    [50.8,-70.8],[53.1,-74.2],[57.1,-76],[59.3,-78.8],
    [58.6,-82.4],[54.8,-85.3],[49.4,-86.2],[46.1,-88.2],
    [39.7,-89.4],[34.6,-88.5],[29.2,-89.3],[23.7,-87.3],
    [20.5,-83.5],[20.4,-79.8],
  ]),
  island: softenCorners([
    [38.0,-72.1],[39.2,-69.9],[42.3,-69.7],[45.2,-70.1],[46.2,-71.8],
    [45.4,-73.7],[43.8,-74.8],[40.6,-74.7],[38.8,-73.8],
  ]),
};

function insideRing(x,z,ring) {
  let inside = false;
  for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
    const [ax,az] = ring[i], [bx,bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ax + (bx-ax)*(z-az)/(bz-az)) inside = !inside;
  }
  return inside;
}

const lakeXs = northLake.shoreline.map(([x]) => x);
const lakeZs = northLake.shoreline.map(([,z]) => z);
const lakeBounds = [Math.min(...lakeXs), Math.max(...lakeXs), Math.min(...lakeZs), Math.max(...lakeZs)];
export function nearNorthLake(x,z,margin=0) {
  return x >= lakeBounds[0]-margin && x <= lakeBounds[1]+margin &&
    z >= lakeBounds[2]-margin && z <= lakeBounds[3]+margin;
}

export function isLand(x,z) {
  if (nearNorthLake(x,z) && insideRing(x,z,northLake.shoreline)) return insideRing(x,z,northLake.island);
  return insideRing(x,z,landContours[0]);
}

// Keep the approach on the residential street. The rear terrace extends out
// over the western inlet; the coastline and water underneath it stay intact.
export function nearResidenceSite(x,z,margin=0) {
  const dx=x-residenceSite.x,dz=z-residenceSite.z;
  return dx>=-24-margin && dx<=27.3+margin && dz>=-35.6-margin && dz<=1.85+margin;
}

// Named junctions are shared between routes. Forecourts have short straight
// approaches on both sides so a car can pull up or carry on around the loop.
const home = [residenceSite.x,residenceSite.z+6], gate = [-73,40], gateFork = [-64,27], westLane = [-125,50];
const center = [-34,7], quadWest = [-50,9], quadEast = [-15,10], readingFork = [-68,-33];
const library = [-37,-55], libraryWest = [-57,-53], libraryEast = [-21,-55];
const comb = [9,-39], mathWest = [-4,-39], mathEast = [23,-39], quadNorth = [3,-23];
const spectral = [33,-60], studioEast = [48,-60], studioWest = [19,-60];
const medical = [85,-82], northFork = [67,-77], headlandFork = [134,-56];
const fusion = [115,-34], labWest = [98,-34], labEast = [130,-35];
const vpr = [111,21], photoWest = [96,21], photoEast = [126,21];
const grill = [-118,88], cookoutFork = [-84,94], fish = [6,85], fishWest = [-12,85];
const cherryFork = [13,51], eastBluff = [108,66], southRidge = [66,90];
const westBluff = [-152,-21], orchard = [-96,-69];

const network = [
  // From the apartment the first straight gives the driver time before the gate.
  ['paved',[westLane,[-114,49],home,[-87,49],[-81,47],gate,[-69,34],gateFork]],
  ['paved',[gateFork,[-58,19],quadWest,[-43,7],center,[-25,7],quadEast]],
  ['paved',[quadWest,[-56,2],[-57,-8],[-62,-17],readingFork,[-65,-45],libraryWest,
    [-47,-55],library,[-28,-55],libraryEast]],
  ['paved',[libraryEast,[-15,-53],[-12,-46],mathWest,comb,[18,-39],mathEast]],
  ['paved',[quadEast,[-6,7],[-2,1],[-4,-8],[-2,-17],quadNorth,[1,-31],mathWest]],
  ['paved',[mathEast,[31,-36],[43,-29],[54,-30],[65,-35],[79,-32],[88,-32],
    labWest,[106,-34],fusion,[124,-34],labEast]],
  ['paved',[mathEast,[25,-44],[22,-49],[19,-54],studioWest,[25,-60],spectral,[42,-60],studioEast]],
  ['trail',[libraryEast,[-16,-60],[-13,-73],[-4,-83],[7,-85],[15,-79],[15,-69],studioWest]],
  ['paved',[studioEast,[55,-62],[59,-71],northFork,[76,-82],medical,[95,-82],
    [108,-80],[114,-74],[126,-69],headlandFork,[136,-46],labEast]],
  ['trail',[northFork,[65,-88],[69,-98],[83,-106],[99,-102],[114,-105],
    [126,-96],[127,-83],[133,-73],headlandFork]],
  // Two bridges cross the research inlet; the inland trail rounds its tip.
  ['paved',[labWest,[91,-30],[86,-22],[84,-15],[84,-8],[85,0],[86,10],
    [90,17],photoWest,[102,21],vpr,[119,21],photoEast]],
  ['trail',[labEast,[139,-38],[151,-35],[157,-28],[157,-19],[156,-9],[155,1],
    [154,11],[149,18],[137,22],photoEast]],
  ['trail',[quadEast,[-6,14],[5,10],[14,13],[22,21],[38,22],[49,16],[63,13],[77,17],photoWest]],
  // South coast food circuit. Both creeks can also be bypassed inland.
  ['paved',[westLane,[-132,54],[-136,62],[-137,72],[-134,83],[-128,88],grill,
    [-109,88],[-99,89],cookoutFork]],
  ['paved',[cookoutFork,[-75,96],[-67,93],[-58,89],[-51,87],[-43,85],[-33,83],
    [-23,83],fishWest,[-3,85],fish,[15,85],[24,88],[31,93],[45,97],[56,96],southRidge]],
  ['paved',[southRidge,[77,84],[86,77],[99,75],eastBluff,[115,54],[111,44],
    [107,36],[101,30],photoWest]],
  ['paved',[gateFork,[-59,33],[-47,38],[-36,39],[-24,45],[-17,54],[-19,65],[-16,77],fishWest]],
  ['trail',[quadEast,[-10,22],[2,32],[7,41],cherryFork,[17,61],[21,70],[23,77],[22,83],[24,88]]],
  ['trail',[cherryFork,[24,47],[31,40],[45,42],[55,48],[72,47],[82,40],[93,34],[101,30]]],
  ['trail',[photoEast,[139,28],[148,37],[145,49],[135,57],[124,57],[115,62],eastBluff]],
  // A longer west bluff drive turns the route home into a circuit.
  ['paved',[westLane,[-136,49],[-147,45],[-152,39],[-153,31],[-153,21],[-153,12],
    [-154,1],[-158,-8],westBluff,[-141,-29],[-137,-40],[-128,-49],[-114,-53],[-107,-62],orchard]],
  ['paved',[orchard,[-85,-71],[-78,-65],[-76,-56],[-68,-51],libraryWest]],
  ['trail',[westBluff,[-167,-28],[-174,-37],[-166,-47],[-154,-52],[-150,-66],[-144,-78],
    [-130,-82],[-119,-77],[-112,-70],orchard]],
  ['trail',[readingFork,[-79,-30],[-87,-22],[-89,-9],[-85,2],[-77,9],[-76,20],[-71,25],gateFork]],
];

export const routes = network.map(([kind,controls]) => {
  const spline = new CatmullRomCurve3(controls.map(([x,z]) => new Vector3(x,0,z)),false,'centripetal');
  const points = spline.getSpacedPoints(Math.ceil(spline.getLength() / .95)).map(p => [p.x,p.z]);
  return {kind, points, width: kind === 'paved' ? 5.25 : 3.9};
});
export const roads = routes.map(route => route.points);

export const hills = [
  {x:-165,z:-58,rx:8,rz:5,h:7}, {x:-151,z:-41,rx:8,rz:7,h:7},
  {x:-125,z:-67,rx:9,rz:7,h:9.6}, {x:-91,z:-92,rx:12,rz:6,h:7.4},
  {x:-100,z:-37,rx:14,rz:11,h:10}, {x:-62,z:-81,rx:15,rz:10,h:9.7},
  {x:-33,z:-94,rx:12,rz:8,h:6.8}, {x:18,z:-102,rx:13,rz:8,h:8.3},
  {x:43,z:-104,rx:10,rz:11,h:10.1}, {x:92,z:-95,rx:9,rz:4,h:5.1},
  {x:145,z:-72,rx:5,rz:8,h:6.1}, {x:160,z:-47,rx:7,rz:6,h:5.8},
  {x:115,z:-58,rx:8,rz:8,h:7.4}, {x:72,z:-56,rx:9,rz:8,h:7.8},
  {x:-116,z:-15,rx:9,rz:10,h:5}, {x:10,z:-12,rx:6,rz:7,h:3.8},
  {x:-141,z:36,rx:6,rz:4,h:3.4}, {x:-125,z:65,rx:6,rz:7,h:4.7},
  {x:-93,z:73,rx:10,rz:9,h:6.5}, {x:-84,z:106,rx:6,rz:5,h:4.3},
  {x:-73,z:64,rx:6.4,rz:8,h:7.6}, {x:-34,z:61,rx:6,rz:9,h:5.3},
  {x:2,z:65,rx:4.8,rz:6,h:4}, {x:37,z:61,rx:11,rz:7,h:6.7},
  {x:67,z:66,rx:13,rz:7,h:6.9}, {x:57,z:29,rx:9,rz:5,h:5.4},
  {x:128,z:42,rx:7,rz:6,h:5.2}, {x:160,z:31,rx:7,rz:4,h:5.3},
];

// Driving landmarks used for the location readout between destinations.
export const lookouts = [];
export const scenicStops = [
  ...campusWalks.filter(p=>p.id!=='gate').map(p=>({...p,radius:p.id==='track'?14:8})),
  {id:'gate',x:-73,z:40,radius:13.5,zh:'大学岛 · 校门',en:'University Island gate'},
  {x:84.5,z:-6,zh:'东湾桥',en:'East Inlet Bridge'},
  {x:-56,z:89,zh:'溪口桥',en:'Creekmouth Bridge'},
  {x:-153,z:21,zh:'西岬栈桥',en:'West Bluff Bridge'},
];

export function squaredDistance(x,z,a,b) {
  const dx = b[0]-a[0], dz = b[1]-a[1];
  const t = Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1)));
  return (x-a[0]-t*dx)**2 + (z-a[1]-t*dz)**2;
}

// Bounding boxes for short stretches of road let scenery placement skip
// distant segments without approximating the actual distance to the road.
const stretches = roads.flatMap(line => {
  const bounds = [];
  for (let i=0; i<line.length-1; i+=24) {
    const points=line.slice(i,i+25);
    const xs=points.map(p=>p[0]), zs=points.map(p=>p[1]);
    bounds.push({points,left:Math.min(...xs),right:Math.max(...xs),back:Math.min(...zs),front:Math.max(...zs)});
  }
  return bounds;
});
export function roadDistance(x,z) {
  let best = Infinity;
  for (const s of stretches) {
    const dx=Math.max(0,s.left-x,x-s.right), dz=Math.max(0,s.back-z,z-s.front);
    if (dx*dx+dz*dz >= best) continue;
    for (let i=1; i<s.points.length; i++) best=Math.min(best,squaredDistance(x,z,s.points[i-1],s.points[i]));
  }
  return Math.sqrt(best);
}

// Render and drive on the same bridge geometry. Extend the rail a few points
// inland on both sides to remove a seam at glancing approach angles.
export const bridges = [];
for (const {points,width} of routes) {
  let first = -1;
  for (let i=0; i<points.length; i++) {
    const water = !isLand(...points[i]);
    if (water && first<0) first=i;
    if (first>=0 && (!water || i===points.length-1)) {
      bridges.push({points:points.slice(Math.max(0,first-4),i+4),width:width+.6});
      first=-1;
    }
  }
}
export function canDriveOnLand(x,z) {
  if (isLand(x,z)) return !hills.some(h => ((x-h.x)/h.rx)**2 + ((z-h.z)/h.rz)**2 < 1);
  if (nearResidenceSite(x,z) && withinResidencePlatform(x-residenceSite.x,z-residenceSite.z)) return true;
  return bridges.some(({points,width}) => points.some((b,i) =>
    i>0 && squaredDistance(x,z,points[i-1],b) < (width/2-.13)**2));
}
