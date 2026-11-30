import { startAtlas } from '../atlas.js';
import { buildTerrain } from '../world.js';
import { buildLandmarks } from '../landmarks.js';
import { createDriveActivities } from './drive-activities.js';
import { createFieldActivities } from './field-activities.js';
import { keepsakeObstacles } from './world-keepsakes.js';
import { stops } from './content.js';
import { createExhibit } from './exhibits.js';
import { createRoom } from './rooms.js';
import * as geography from './geography.js';
import { addScenery } from './scenery.js';
import { addNeighborhood } from './neighborhood.js';
import { addAcademics } from './academics.js';
import { createWolfModel } from './wolf-model.js';
import { createWolfBehavior } from './wolf-behavior.js';
import { createCampusTraveler } from './mobility.js';
import { createBumperRide } from './bumper-ride.js';
import { createSecondPersonCamera } from './second-person-camera.js';
import { createFirstPersonCamera } from './first-person-camera.js';
import { createFirstPersonLook } from './first-person-look.js';
import { createObserverSky } from './observer-sky.js';
import { createWolfEncounter, locateWolf } from './wolf-encounter.js';
import { createSunResident } from './sun-resident.js';
import { createHeroView } from './hero-view.js';
import { sunTableObstacles } from './sun-table.js';

const appearance = locateWolf(stops);
let companion;

function buildWorld(scene) {
  const world = buildTerrain(scene, { geography, stops, addScenery, campus: true,
    addLandmarks: scene => buildLandmarks(scene, stops, [addNeighborhood, addAcademics], 48) });
  world.obstacles.push(...keepsakeObstacles(stops), ...sunTableObstacles());
  const model = createWolfModel(scene, appearance);
  companion = createWolfBehavior({model, appearance, stops, geography, obstacles:world.obstacles});
  return {...world, companion, setEyeLevelSky:createObserverSky(scene)};
}

startAtlas({ buildWorld, geography, stops, createExhibit, createRoom, createDriveActivities, createFieldActivities, createSunResident, createHeroView, createBumperRide, createFirstPersonCamera, createFirstPersonLook, createSecondPersonCamera, createTraveler:createCampusTraveler, campus: true,
  createEncounter: options => createWolfEncounter(appearance, {...options, getBehavior:() => options.canDrive() ? companion : null}),
  landing: { x: -100, z: 47, portrait: 43, width: 63, height: 29 } });
