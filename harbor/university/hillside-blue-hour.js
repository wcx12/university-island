// Poolside time of day is local to this visit. It never changes the player's
// after-class journal or the light they return to elsewhere on the island.
export function createPoolsideSky(scene,lang) {
  const clear=()=>{delete scene.userData.hillsideBlueHour;};
  return {
    choice() {
      const on=scene.userData.hillsideBlueHour===true;
      const label=lang==='zh' ? (on?'回到原来的天色':'等到蓝调时刻') :
        (on?'Return to the earlier light':'Stay until blue hour');
      return {id:'house-blue-hour',label,act() {
        if(scene.userData.hillsideBlueHour) clear();
        else scene.userData.hillsideBlueHour=true;
      }};
    },
    update(atHome) {if(!atHome && scene.userData.hillsideBlueHour) clear();},
    dispose:clear,
  };
}
