import { CatmullRomCurve3, Vector3 } from 'three';

// Coast surveys are clockwise in the X/Z driving plane. Inner banks and tidal
// inlets have their own vertices, which are shared by the mesh and the car.
const shorelines = [
  [[-110,-17],[-105,-25],[-101,-37],[-104,-46],[-99,-52],[-88,-54],[-83,-59],[-74,-57],[-66,-62],[-56,-61],[-45,-58],[-41,-52],[-32,-50],[-24,-54],[-16,-53],[-12,-47],[-15,-35],[-12,-31],[-16,-25],[-13,-20],[-18,-15],[-23,-14],[-25,-8],[-19,-3],[-16,4],[-19,10],[-15,16],[-12,21],[-16,28],[-21,30],[-20,35],[-23,42],[-20,49],[-23,54],[-31,56],[-37,61],[-46,59],[-51,53],[-55,52],[-60,57],[-70,58],[-76,52],[-74,46],[-79,40],[-86,38],[-95,43],[-103,39],[-105,33],[-101,26],[-103,21],[-114,19],[-116,12],[-113,6],[-105,3],[-102,-2],[-108,-8]],
  [[-10,-44],[-6,-48],[3,-46],[9,-51],[21,-54],[33,-52],[43,-45],[42,-36],[39,-30],[44,-22],[42,-16],[47,-9],[44,-4],[38,-2],[37,5],[41,10],[39,17],[44,22],[43,29],[48,34],[46,41],[39,45],[37,54],[30,59],[20,61],[13,58],[10,51],[5,48],[-3,48],[-8,42],[-7,34],[-10,29],[-7,24],[-7,19],[-4,13],[-9,10],[-10,4],[-6,-3],[-11,-9],[-6,-16],[-9,-24],[-5,-30],[-8,-36]],
  [[49,-31],[52,-40],[48,-48],[52,-54],[61,-55],[66,-60],[72,-64],[83,-63],[87,-59],[97,-60],[105,-54],[106,-46],[112,-40],[111,-33],[103,-30],[100,-25],[106,-19],[111,-15],[110,-7],[104,-4],[97,-7],[93,-4],[91,0],[82,-2],[78,-5],[70,-4],[64,-6],[58,-4],[53,-10],[57,-17],[52,-21]],
  [[51,16],[58,12],[62,6],[69,9],[76,12],[83,8],[87,6],[93,11],[91,17],[101,20],[106,17],[113,20],[116,27],[112,34],[105,37],[101,44],[103,51],[100,57],[94,59],[84,55],[78,57],[69,62],[58,63],[52,58],[53,50],[49,46],[50,38],[54,31],[52,25],[47,21]],
];

function erodeCorners(points) {
  return points.flatMap(([x,z], i) => {
    const [nx,nz] = points[(i+1)%points.length];
    return [[x*.81+nx*.19,z*.81+nz*.19],[x*.19+nx*.81,z*.19+nz*.81]];
  });
}
export const landContours = shorelines.map(erodeCorners);
const shoreBounds=landContours.map(points => ({
  left:Math.min(...points.map(p=>p[0])), right:Math.max(...points.map(p=>p[0])),
  back:Math.min(...points.map(p=>p[1])), front:Math.max(...points.map(p=>p[1])),
}));

function inside(points,x,z) {
  let result=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [a,b]=points[i], [c,d]=points[j];
    if((b>z)!==(d>z) && x < (c-a)*(z-b)/(d-b)+a) result=!result;
  }
  return result;
}
export function isLand(x,z) {
  return landContours.some((contour,i)=>{
    const b=shoreBounds[i];
    return x>=b.left && x<=b.right && z>=b.back && z<=b.front && inside(contour,x,z);
  });
}

export const lookouts = [
  { x:-106,z:12,kind:'lighthouse' },
  { x:74,z:-54,kind:'windmill' },
  { x:21,z:53,kind:'camp' },
];
export const scenicStops=lookouts.map((p,i)=>({...p,en:['West Cape light','North Head mill','Tide Cove camp'][i],zh:['西岬灯塔','北岬风车','潮湾营地'][i]}));
export const hills=[
  {x:-76,z:3,rx:10,rz:8,h:8.4},{x:-72,z:-32.5,rx:7.9,rz:5.6,h:6.9},
  {x:-43,z:-4,rx:10.4,rz:10,h:11.3},{x:-35,z:17,rx:7.6,rz:6.2,h:5.6},
  {x:-57,z:-50,rx:11,rz:6.4,h:8.6},{x:-59,z:44,rx:5.7,rz:4.1,h:4.3},
  {x:17,z:-35,rx:10,rz:8,h:8.7},{x:19,z:5,rx:8,rz:7.4,h:6.9},
  {x:68,z:-37,rx:4.2,rz:4.4,h:4.8},{x:100,z:-49,rx:4.6,rz:6,h:6.2},
  {x:67,z:26,rx:8.0,rz:6.0,h:6.5},{x:95,z:44,rx:5.2,rz:6.1,h:5.1},
];

// Connected trail segments meet at shared named points. Every station's
// forecourt lies on a centerline; secondary and scenic paths can be skipped.
const campus=[-74,28], fusion=[-78,-16], vpr=[-40,42], medical=[-28,-27];
const major=[15,-15], geometry=[17,33], classroom=[68,47], tiger=[78,-29];
const westFork=[-57,28], westCape=[-96,11], ridgeGate=[-88,-12], pineFork=[-65,-15], pass=[-54,-30];
const confluence=[-1,17], eastFork=[28,-12], millGate=[62,-21], towerTurn=[88,-27], southFork=[30,40];
const millFork=[74,-49];
const network=[
  ['paved',[campus,[-84,29],[-92,24],westCape,[-93,1],ridgeGate,[-84,-15.4],fusion,[-71,-15.8],pineFork]],
  ['paved',[pineFork,[-57,-22],pass,[-47,-35],[-42,-33],[-39,-29],[-35,-26.3],medical,[-21,-26.4],[-20,-25],[-13,-25],[-5,-25],[2,-22],[5,-17],[8.5,-14.5],major,[21,-14.5],eastFork]],
  ['paved',[campus,[-65,28],westFork,[-51,33],[-49,39],[-46,42.2],vpr,[-33,42.4],[-30,40],[-25,31],[-19,25],[-14,22],[-7,19],confluence,[3,18],[5,23],[5,29],[9,32.6],geometry]],
  ['trail',[westFork,[-52,20],[-51,13],[-55,7],[-62,2],[-65,-5],pineFork]],
  ['trail',[ridgeGate,[-90,-25],[-94,-33],[-90,-42],[-82,-50],[-74,-48],[-69,-41],[-60,-39],pass]],
  ['trail',[westCape,[-101,10],[-106,12]]],
  ['paved',[confluence,[3,10],[2,3],[0,-2],[3,-8],[9,-11],major]],
  ['paved',[eastFork,[32,-7],[34,0],[32,9],[29,15],[27,21],[27,28],[24,32.5],geometry]],
  ['paved',[eastFork,[36,-19],[42,-23],[50,-24],[57,-22],millGate,[71,-25],tiger,towerTurn]],
  ['paved',[towerTurn,[94,-23],[96,-17],[90,-9],[84,-3],[83,3],[82,10],[84,17],[89,24],[90,32],[83,39],[79,44],[75,47],classroom]],
  ['paved',[classroom,[60,46],[55,42],[51,36],[47,33],[42,32],[36,34],southFork,[23,40],geometry]],
  ['trail',[millGate,[60,-29],[60,-38],[64,-44],millFork,[82,-52],[90,-46],[94,-37],towerTurn]],
  ['trail',[millFork,[72,-51],[74,-54]]],
  ['trail',[southFork,[34,45],[33,50],[29,53],[21,53]]],
];
function sampleLine(points) {
  const curve=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),false,'centripetal');
  return curve.getSpacedPoints(Math.ceil(curve.getLength()/.95)).map(p=>[p.x,p.z]);
}
export const routes=network.map(([kind,controls])=>({kind,points:sampleLine(controls),width:kind==='paved'?4.8:3.55}));
export const roads=routes.map(r=>r.points);

export function squaredDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
  return (x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2;
}
// Rail/deck geometry and collision use the very same spans, including a
// short abutment on each bank so the centerline never has a collidable seam.
export const bridges=[];
for(const route of routes) {
  let first=-1;
  for(let i=0;i<route.points.length;i++) {
    const [x,z]=route.points[i];
    if(!isLand(x,z) && first<0) first=i;
    if(first>=0 && (isLand(x,z) || i===route.points.length-1)) {
      const start=Math.max(0,first-4), end=Math.min(route.points.length-1,i+3);
      bridges.push({points:route.points.slice(start,end+1),width:route.width+.6});
      first=-1;
    }
  }
}
export function roadDistance(x,z) {
  let best=Infinity;
  for(const road of roads) for(let i=1;i<road.length;i++)
    best=Math.min(best,squaredDistance(x,z,road[i-1],road[i]));
  return Math.sqrt(best);
}
export function canDriveOnLand(x,z) {
  if(isLand(x,z))
    return !hills.some(h=>((x-h.x)/h.rx)**2+((z-h.z)/h.rz)**2 < 1);
  return bridges.some(bridge=>bridge.points.some((p,i,pts)=>i && squaredDistance(x,z,pts[i-1],p)<(bridge.width/2-.13)**2));
}
