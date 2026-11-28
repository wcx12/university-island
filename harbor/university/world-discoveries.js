import { createFishWalk } from './world-fish.js';
import { createLakeWalk } from './world-lake-observation.js';

export function createWorldDiscoveries(context) {
  const fish = createFishWalk(context);
  const lake = createLakeWalk(context);
  return {
    interactions() { return [...fish.interactions(), ...lake.interactions()]; },
    update(elapsed,dt,player) { fish.update(elapsed,dt,player); lake.update(elapsed,dt,player); },
    dispose() { fish.dispose(); lake.dispose?.(); },
  };
}
