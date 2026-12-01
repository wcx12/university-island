// The greeting moves with Lang Erxia. Stopping and resuming his current
// walk keeps the same encounter possible on a side street or at the library.
export function createEveningFriends({world, traveler, evening, lang}) {
  const wolf=world?.companion;
  const t=(en,zh)=>lang==='zh'?zh:en;
  let saidGoodbye=false;

  function wave() {
    if (!wolf.beginGreeting()) return;
    if (evening?.get().active) evening.set({friend:'wolf'});
  }
  function leave() {
    saidGoodbye=true;
    wolf.endGreeting();
    return t('He sets off along the path again.','他放下手，继续沿着小路走。');
  }
  function together() {
    wolf.setFollowing(true);
    return t('Lang Erxia falls into step beside you.','狼二夏跟了上来。');
  }
  return {
    interactions() {
      if (!wolf || !wolf.canGreet() || traveler.mode!=='walk') return [];
      const {x,y,z}=wolf.position, player=traveler.root.position;
      if (Math.hypot(x-player.x,z-player.z)>5) { saidGoodbye=false; return []; }
      if (saidGoodbye) return [];
      const greeting=wolf.greeting;
      return [{
        id:'wolf-evening-hello', site:wolf.stopId, x,z,radius:2.85,pinRange:5,
        pinX:x,pinY:y+2.33,pinZ:z,mesh:wolf.observerRoot,
        view:greeting?{x:(x+player.x)/2,y:y+1.06,z:(z+player.z)/2,width:7,height:5.3}:undefined,
        title:t('A wave to Lang Erxia','和狼二夏打个招呼'),
        label:greeting?t('Walk together','并肩走一段'):t('Raise a hand','抬手打招呼'),
        hint:greeting?t('He touches his sunglasses and nods back. Walk together or wave him on.',
          '他扶了扶墨镜，朝你点了点头。要结伴走一段，还是在这里道别？'):
          t('You spot the dark glasses. Get close enough for him to see you.','路上瞥见一副熟悉的墨镜。走近一点，让他看见你。'),
        act:greeting?together:wave,
        choices:greeting?[{id:'wolf-evening-goodbye',label:t('Wave goodbye','挥手道别'),act:leave}]:[],
      }];
    },
    dispose() { wolf?.endGreeting(); },
  };
}
