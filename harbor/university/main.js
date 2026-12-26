import * as THREE from 'three';
import { createExplorer } from '../explorer.js';
import { startAtlas } from '../atlas.js';
import { buildTerrain } from '../world.js';
import { buildLandmarks } from '../landmarks.js';
import { createDriveActivities } from './drive-activities.js';
import { createFieldActivities } from './field-activities.js';
import { keepsakeObstacles } from './world-keepsakes.js';
import { stops } from './content.js';
import * as geography from './geography.js';
import { addScenery } from './scenery.js';
import {gradeAutumnCrowns} from './crown-detail.js';
import {gradePlanting} from './planting-detail.js';
import { addNeighborhood } from './neighborhood.js';
import { renderCampusFrame } from './contact-light.js';
import { architecturalOcclusion } from './architectural-occlusion.js';
import { addAcademics } from './academics.js';
import {clearCampusSightline} from './campus-sightline.js';
import {createSoleShade} from './sole-shade.js';
import {createClassChange} from './class-change.js';
import { createWolfModel } from './wolf-model.js';
import { createWolfBehavior } from './wolf-behavior.js';
import { createCampusTraveler } from './mobility.js';
import { createCampusGround } from './ground.js';
import { createBumperRide } from './bumper-ride.js';
import { createSecondPersonCamera } from './second-person-camera.js';
import { createFirstPersonCamera } from './first-person-camera.js';
import { createCampusSound } from './campus-sound.js';
import { createFollowCamera } from './follow-camera.js';
import { createFirstPersonLook } from './first-person-look.js';
import { createObserverSky } from './observer-sky.js';
import {bindCampusTime} from './campus-time.js';
import { createCampusDaylight } from './daylight.js';
import { createCampusRenderScale } from './render-scale.js';
import { campusTour, wolfAppearance } from './tour.js';
import { elevenPlaceObstacles } from './eleven-places.js';
import { createHeroView } from './hero-view.js';
import { sunTableObstacles } from './sun-table.js';
import {walkProps} from './campus-walks.js';
import {eveningStudyObstacles} from './evening-studies.js';
import {recommendationObstacle} from './evening-library.js';
import {laneObstacles} from './evening-lane.js';
import {eveningOutingObstacles} from './evening-outings.js';
import {rockVisitorObstacle} from './rock-visitor.js';

let companion, ground;

function buildWorld(scene) {
  ground = createCampusGround();
  const world = buildTerrain(scene, { geography, stops, addScenery, campus: true, ground,
    addLandmarks: scene => buildLandmarks(scene, stops, [addNeighborhood, addAcademics], 48, ground, architecturalOcclusion) });
  world.obstacles.push(...keepsakeObstacles(stops), ...sunTableObstacles(), ...elevenPlaceObstacles(),
    ...eveningStudyObstacles(stops), recommendationObstacle(stops), ...laneObstacles(), ...eveningOutingObstacles(), rockVisitorObstacle);
  for(const [key,p] of Object.entries(walkProps)) world.obstacles.push({...p,halfX:key==='lake'?.73:.38,halfZ:.25});
  gradeAutumnCrowns(scene);
  gradePlanting(scene);
  const setSightline = clearCampusSightline(scene);
  const model = createWolfModel(scene, wolfAppearance);
  companion = createWolfBehavior({model, appearance:wolfAppearance, stops, geography, obstacles:world.obstacles, heightAt:ground.heightAt});
  const updateClassChange=createClassChange(scene,{obstacles:world.obstacles,heightAt:ground.heightAt});
  const updateSoleShade=createSoleShade(scene,ground.heightAt,updateClassChange.walkers);
  return {...world, companion, setSightline, updateClassChange,updateSoleShade,
    heightAt:ground.heightAt, setEyeLevelSky:createObserverSky(scene)};
}

export function start(canvas) {
  startAtlas({
    ...campusTour(() => companion), THREE, canvas, createExplorer, buildWorld, geography,
    createDriveActivities, createFieldActivities, createHeroView, createBumperRide, createCampusSound, createFollowCamera, createFirstPersonCamera, createFirstPersonLook, createSecondPersonCamera, bindCampusTime, createCampusDaylight, createCampusRenderScale, renderCampusFrame,
    createTraveler: (scene, obstacles, onLand, start) => createCampusTraveler(scene, obstacles, onLand, start, ground.heightAt),
    landing: { x: -100, z: 47, portrait: 43, width: 63, height: 29 },
  });
}
