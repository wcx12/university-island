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
import { renderCampusFrame } from './contact-light.js';
import { architecturalOcclusion } from './architectural-occlusion.js';
import { addAcademics } from './academics.js';
import { createWolfModel } from './wolf-model.js';
import { createWolfBehavior } from './wolf-behavior.js';
import { createCampusTraveler } from './mobility.js';
import { createCampusGround } from './ground.js';
import { createBumperRide } from './bumper-ride.js';
import { createSecondPersonCamera } from './second-person-camera.js';
import { createFirstPersonCamera } from './first-person-camera.js';
import { createFirstPersonLook } from './first-person-look.js';
import { createObserverSky } from './observer-sky.js';
import { createCampusDaylight } from './daylight.js';
import { createCampusRenderScale } from './render-scale.js';
import { createWolfEncounter, locateWolf } from './wolf-encounter.js';
import { createSunResident } from './sun-resident.js';
import { createElevenResident } from './eleven-resident.js';
import { elevenPlaceObstacles } from './eleven-places.js';
import { createHeroView } from './hero-view.js';
import { sunTableObstacles } from './sun-table.js';
import {walkProps} from './campus-walks.js';
import {createEveningState} from './evening-state.js';
import {createEveningJournal} from './evening-journal.js';
import {eveningStudyObstacles} from './evening-studies.js';
import {recommendationObstacle} from './evening-library.js';
import {laneObstacles} from './evening-lane.js';
import {eveningOutingObstacles} from './evening-outings.js';

const appearance = locateWolf(stops);
let companion, ground;

function buildWorld(scene) {
  ground = createCampusGround();
  const world = buildTerrain(scene, { geography, stops, addScenery, campus: true, ground,
    addLandmarks: scene => buildLandmarks(scene, stops, [addNeighborhood, addAcademics], 48, ground, architecturalOcclusion) });
  world.obstacles.push(...keepsakeObstacles(stops), ...sunTableObstacles(), ...elevenPlaceObstacles(),
    ...eveningStudyObstacles(stops), recommendationObstacle(stops), ...laneObstacles(), ...eveningOutingObstacles());
  for(const [key,p] of Object.entries(walkProps)) world.obstacles.push({...p,halfX:key==='lake'?.73:.38,halfZ:.25});
  const model = createWolfModel(scene, appearance);
  companion = createWolfBehavior({model, appearance, stops, geography, obstacles:world.obstacles, heightAt:ground.heightAt});
  return {...world, companion, heightAt:ground.heightAt, setEyeLevelSky:createObserverSky(scene)};
}

startAtlas({ buildWorld, geography, stops, createExhibit, createRoom, createDriveActivities, createFieldActivities, createSunResident, createElevenResident, createHeroView, createBumperRide, createFirstPersonCamera, createFirstPersonLook, createSecondPersonCamera, createCampusDaylight, createCampusRenderScale, renderCampusFrame, createEveningState, createEveningJournal,
  createTraveler: (scene, obstacles, onLand, start) => createCampusTraveler(scene, obstacles, onLand, start, ground.heightAt), campus: true,
  createEncounter: options => createWolfEncounter(appearance, {...options, getBehavior:() => options.canDrive() ? companion : null}),
  landing: { x: -100, z: 47, portrait: 43, width: 63, height: 29 } });
