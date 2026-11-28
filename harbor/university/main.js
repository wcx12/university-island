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

function buildWorld(scene) {
  return buildTerrain(scene, { geography, stops, addScenery, campus: true,
    addLandmarks: scene => buildLandmarks(scene, stops, [addNeighborhood, addAcademics], 48) });
}

startAtlas({ buildWorld, geography, stops, createExhibit, createRoom, createDriveActivities, campus: true,
  landing: { x: -100, z: 47, portrait: 43, width: 63, height: 29 } });
