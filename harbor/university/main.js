import { startAtlas } from '../atlas.js';
import { buildTerrain } from '../world.js';
import { buildLandmarks } from '../landmarks.js';
import { createDriveActivities } from './drive-activities.js';
import { stops } from './content.js';
import { createExhibit } from './exhibits.js';
import { createRoom } from './rooms.js';
import * as geography from './geography.js';
import { addScenery } from './scenery.js';
import { addNeighborhood } from './neighborhood.js';
import { addAcademics } from './academics.js';
import { createWolfModel } from './wolf-model.js';
import { createCampusTraveler } from './mobility.js';
import { createWolfEncounter, locateWolf } from './wolf-encounter.js';

const appearance = locateWolf(stops);

function buildWorld(scene) {
  const world = buildTerrain(scene, { geography, stops, addScenery, campus: true,
    addLandmarks: scene => buildLandmarks(scene, stops, [addNeighborhood, addAcademics], 48) });
  const wolf = createWolfModel(scene, appearance);
  world.obstacles.push({ x: appearance.x, z: appearance.z, halfX: .38, halfZ: .32 });
  return { obstacles: world.obstacles, animate(elapsed, dt) { world.animate(elapsed, dt); wolf.animate(elapsed, dt); } };
}

startAtlas({ buildWorld, geography, stops, createExhibit, createRoom, createDriveActivities, createTraveler:createCampusTraveler, campus: true,
  createEncounter: options => createWolfEncounter(appearance, options),
  landing: { x: -100, z: 47, portrait: 43, width: 63, height: 29 } });
