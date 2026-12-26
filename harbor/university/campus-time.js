export const periods=[
  ['dawn',5,'晨光','Dawn'],['day',8,'薄荷晴天','Mint daylight'],
  ['sunset',16,'杏色夕阳','Apricot sunset'],['blue',18,'莓紫暮色','Berry dusk'],
  ['night',20,'夜晚','Night'],
];
export function localPeriod(hour){
  return periods.filter(([,start])=>hour>=start).at(-1)?.[0]??'night';
}
const key='university-island.campus-time';
// Reading mode never initialises a WebGL scene. A manual choice on the map
// still applies, and a blocked storage area simply falls back to local time.
export function readingPeriod(host=window,hour=new Date().getHours()){
  try{
    const value=host.localStorage.getItem(key);
    if(periods.some(([id])=>id===value))return value;
  }catch{}
  return localPeriod(hour);
}
export function bindCampusTime(scene,select,lang){
  const label=lang==='zh'?2:3;
  for(const row of periods) select.add(new Option(row[label],row[0]));
  try{
    const saved=localStorage.getItem(key);
    if(periods.some(([id])=>id===saved)) select.value=saved;
  }catch{}
  select.hidden=false;
  let checkAt=0;
  function refresh(time){
    if(time<checkAt)return;
    checkAt=time+1000;
    const current=localPeriod(new Date().getHours());
    const mode=select.value==='auto'?current:select.value;
    if(select.dataset.clock!==current){
      select.options[0].textContent=(lang==='zh'?'自动 · ':'Auto · ')+periods.find(([id])=>id===current)[label];
      select.dataset.clock=current;
    }
    if(scene.userData.campusPeriod!==mode) select.dataset.period=scene.userData.campusPeriod=mode;
  }
  select.onchange=()=>{
    checkAt=0;refresh(performance.now());
    try{localStorage.setItem(key,select.value);}catch{}
  };
  refresh(0);
  return refresh;
}
