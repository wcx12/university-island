import { startAtlas } from './atlas.js';
import { buildWorld } from './world.js';
import * as geography from './geography.js';
import { stops } from './content.js';
import { createExhibit } from './exhibits.js';

startAtlas({ buildWorld, geography, stops, createExhibit,
  landing: { x: -60, z: 13, portrait: 76, width: 103, height: 46 } });
