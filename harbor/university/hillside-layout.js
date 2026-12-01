import {houseFloorOutline} from './hillside-envelope.js';
import {withinPlanPolygon} from './hillside-terrace-plan.js';
export {hillsideLot,insideHillsideLot} from './hillside-footprint.js';

export const hillsideHome = {
  hinge:-3.30, hingeZ:1.00, leafWidth:1.76, openAngle:3.10,
  chair:{x:-5.03,z:-1.80,height:.55},
  deskApproach:{x:-5.06,z:-.69},
  caseApproach:{x:-5.18,z:-4.19},
  lift:{x:5.4,z:-2.8},
  upperRise:4.20,
};

export function insideHome(x,z) {
  return withinPlanPolygon(x,z,houseFloorOutline);
}

// Scene-local state keeps independent atlases, tests and remounted scenes apart.
const levels=new WeakMap();
export const getHomeStorey=scene=>levels.get(scene) ?? 'main';
export function setHomeStorey(scene,level) {
  if(level==='main') levels.delete(scene);
  else levels.set(scene,level);
}
