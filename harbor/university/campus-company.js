const scenes={
  tiles:{
    zh:'狼二夏在 sun123zxy 的桌边看他摆牌。sun123zxy 指着二、三、四万，狼二夏在想把牌序翻转后中间那张会变成几万。',
    en:'Lang Erxia is watching sun123zxy lay out 2–3–4 at the table. They are discussing the middle tile when the ranks are reflected.',
  },
  lunch:{zh:'十一号这会儿在食堂端着餐盘，稍后有一场半场球。',en:'Eleven is carrying his lunch tray in the canteen and has a half-court game later.'},
  court:{zh:'十一号现在在半场，手边是篮球。',en:'Eleven is at the half court with his basketball.'},
  center:{zh:'十一号来学创中心看单摆。',en:'Eleven is at the Innovation Center by the pendulum.'},
  gym:{zh:'十一号在健身房门口练哑铃。',en:'Eleven is lifting weights by the gym.'},
};
const live=new Map();
export function setCampusScene(person,key){if(key)live.set(person,key);else live.delete(person);}
export function attachCampusScene(payload){
  const key=live.get(payload.resident||'wolf'),note=scenes[key]?.[payload.lang];
  const locationMatches=key==='tiles'?payload.stopId==='center':payload.stopId===(key==='lunch'?'canteen':key);
  if(!note || !locationMatches) return payload;
  // Existing chat servers also receive the visible scene with the conversation.
  // Keep the user's own turn intact and preserve alternating speaker roles.
  const turns=payload.turns.map(turn=>({...turn})),last=turns.length-2;
  const marker=payload.lang==='zh'?'【岛上现场】':'[On the island] ';
  if(last>=0 && turns[last].role==='assistant' && turns[last].content.length+note.length+marker.length+1<=400)
    turns[last].content+='\n'+marker+note;
  else if(last<0) turns.unshift({role:'assistant',content:marker+note});
  return {...payload,turns,sceneEvent:key};
}