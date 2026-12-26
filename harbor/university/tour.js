import { stops } from './content.js';
import { createExhibit } from './exhibits.js';
import { createRoom } from './rooms.js';
import { createWolfEncounter, locateWolf } from './wolf-encounter.js';
import { createSunResident } from './sun-resident.js';
import { createElevenResident } from './eleven-resident.js';
import { createEveningState } from './evening-state.js';
import { createEveningJournal } from './evening-journal.js';
import { createCampusPost } from './campus-post.js';

export const wolfAppearance = locateWolf(stops);

export function campusTour(getCompanion = () => null) {
  return {
    campus:true, stops, createExhibit, createRoom, createSunResident, createElevenResident,
    createEveningState, createEveningJournal, createCampusPost,
    createEncounter: options => createWolfEncounter(wolfAppearance, {
      ...options, getBehavior:() => options.canDrive() ? getCompanion() : null,
    }),
  };
}
