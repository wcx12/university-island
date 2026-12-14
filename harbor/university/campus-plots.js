// Campus-scale massing in metres. East and west fronts use the local +Z
// façade, so width and depth are swapped for the plot and its collider.
export const halls=[
  {name:'Science hall',x:44,z:-46.1,w:15.8,d:10,yaw:-Math.PI/2},
  {name:'North residence',x:16,z:-24.4,w:15.4,d:5.9,yaw:Math.PI},
  {name:'East residence',x:35,z:-18.9,w:13.8,d:5.6,yaw:Math.PI},
  {name:'Campus bookshop',x:14,z:1.4,w:15.4,d:5.6,yaw:0},
  {name:'Laboratory wing',x:55,z:-46.5,w:10,d:11,yaw:0},
];
export function footprint({name,x,z,w,d,yaw}) {
  const side=Math.abs(Math.sin(yaw))>.5;
  return {name,x,z,halfX:(side?d:w)/2,halfZ:(side?w:d)/2};
}
// Keep the meadows and random trees outside the paved courts and paths,
// including the spectator stands and the new bicycle racks.
const reserved=[
  ...halls.map(footprint),
  {x:-28.5,z:-24.3,halfX:21.6,halfZ:14.25},
  {x:16,z:-30,halfX:9.3,halfZ:3.9},
  {x:33.5,z:-26,halfX:9.4,halfZ:5.8},
  {x:34,z:-46,halfX:5.3,halfZ:8.5},
  {x:16,z:6.5,halfX:12.1,halfZ:2.8},
  {x:-20,z:.35,halfX:2.1,halfZ:1.65},
  {x:-34,z:-4,halfX:6.7,halfZ:4.6},
];
export function onCampusPlot(x,z,margin=0) {
  return reserved.some(p=>Math.abs(x-p.x)<p.halfX+margin && Math.abs(z-p.z)<p.halfZ+margin);
}

// Stops on the map are still the eight personal stories. These smaller
// landmarks get a route and a walk-in view without inventing new memories.
export const campusWalks=[
  {id:'track',zh:'操场',en:'Running track',x:-14.5,z:-17.4,parkX:-2,parkZ:-17,yaw:2.71,from:'center',radius:2.2},
  {id:'residence',zh:'学生公寓',en:'Residence hall',x:16,z:-30,entry:[16.73,-36.4,.165],parkX:12,parkZ:-39,yaw:-1.487,from:'teaching',radius:1.55},
  {id:'science',zh:'理学楼',en:'Science hall',x:33.4,z:-46,entry:[26.6,-45.05,.17],parkX:23.8,parkZ:-49,yaw:-.045,from:'teaching',radius:2},
  {id:'books',zh:'校园书店',en:'Campus bookshop',x:13,z:6.7,entry:[12.45,12.6,.135],parkX:9.8,parkZ:11.1,yaw:Math.PI/2,from:'center',radius:1.65},
  {id:'gate',zh:'大学岛校门',en:'Campus gate',x:-79,z:46,entry:[-82,48,.155],parkX:-89,parkZ:49,yaw:.72,from:'home',radius:2},
];
