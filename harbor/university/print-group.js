import {letters,findPrint,textFor} from './campus-post-data.js';

// One frame for each correspondent, in board order. The larger backdrop
// is one of these three. A portrait records choices, never more pixels.
export const poses=[
  {id:'together',label:['靠近些','Stand close'],title:['第四个人','All four of us'],
    line:['快门响前，右边又往左挪了半步。','Half a step to the left, just before the shutter clicked.'],
    description:['四个人挤在一起，十一号抱着篮球，钟星宇把一张三万举到了胸前。','Four friends stand shoulder to shoulder. Eleven holds a basketball. Sun holds up a mahjong tile.']},
  {id:'wave',label:['打个招呼','Wave'],title:['挥手那张','The one with the wave'],
    line:['说好数到三，刚数到二就有人挥手。','We were counting to three. Someone waved on two.'],
    description:['晨旭先举起手。狼二夏和十一号跟着抬手，钟星宇还拿着那张牌。','Chenxu waves. Lang Erxia and Eleven lift their hands. Sun is still holding his tile.']},
  {id:'late',label:['偷看时间','Check the time'],title:['慢了一秒','One second late'],
    line:['看表的人没看镜头，旁边的人都在看他。','One of us checked the time. Everyone else looked his way.'],
    description:['晨旭低头看表，狼二夏扶眼镜，另外两个人都转了过来。','Chenxu looks down at his watch. Lang Erxia adjusts his shades. The others turn towards him.']},
];
export const findPose=id=>poses.find(pose=>pose.id===id);

export function validGroup(record){
  if(!record||typeof record!=='object'||Array.isArray(record)||record.v!==1)return false;
  const {front,strip,pose,pinned}=record;
  return Object.keys(record).length===5&&['v','front','strip','pose','pinned'].every(k=>Object.hasOwn(record,k))
    &&typeof pinned==='boolean'&&!!findPose(pose)&&Array.isArray(strip)&&strip.length===letters.length
    &&letters.every((letter,i)=>findPrint(strip[i])?.letter===letter)&&strip.includes(front);
}

export function availableGroup(record,entries){
  return validGroup(record)&&record.strip.every(id=>entries[id]?.step==='printed');
}
export function freezeGroup(group){
  return Object.freeze({...group,strip:Object.freeze([...group.strip])});
}
export function beginPortrait({entries,pin,group}){
  if(availableGroup(group,entries))return group;
  const strip=letters.map(({subjects})=>subjects.find(({id})=>pin===id&&entries[id]?.step==='printed')?.id||
    subjects.find(({id})=>entries[id]?.step==='printed')?.id);
  if(strip.some(id=>!id))return null;
  const front=strip.includes(pin)?pin:strip[0];
  return freezeGroup({v:1,front,strip,pose:'together',pinned:false});
}
export function setBackdrop(group,id,entries){
  const item=findPrint(id);
  if(!item||entries[id]?.step!=='printed'||!availableGroup(group,entries))return group;
  const strip=group.strip.map((old,i)=>letters[i]===item.letter?id:old);
  return freezeGroup({...group,strip,front:id});
}

const inscriptions={
  lamp:['那盏灯留给了最后跑进画面的人。','We left the lamp on for whoever ran into the picture last.'],
  books:['这张要夹进哪一本书里，四个人给了四个答案。','We picked four different books to keep it in.'],
  flame:['门里有人叫号，我们四个都忘了答应。','They called our table. All four of us forgot to answer.'],
  vents:['后排那两顶小帽子也算同学吗？','Do the two little hats in the back count as classmates?'],
  board:['数了数黑板上的点，这回我们也连成了一条线。','We counted the dots on the board. This time we made a line too.'],
  table:['桌边那把多出来的椅子，原来是给拿相机的人的。','That spare chair was for the one behind the camera.'],
};
const asides={
  lesson:['背面写了那次推荐的书单。','We wrote that reading list on the back.'],
  return:['狼二夏说，下回还是老地方见。','“Same place next time,” said Lang Erxia.'],
  supper:['十一号说，欠的那顿饭可不许忘。','Eleven remembers we still owe each other a meal.'],
  court:['十一号提议下次在球场再拍一张。','Eleven wants the next picture courtside.'],
  path:['钟星宇把走过的路线画在了背面。','Sun traced our route on the back.'],
  table:['钟星宇还在琢磨上次那道题。','Sun was still thinking about our last problem.'],
};
export function groupWords(group,entries,lang){
  const t=textFor(lang),pose=findPose(group.pose);
  const echo=entries[group.front].echo;
  return {title:t(pose.title),line:t(pose.line),description:t(pose.description),
    note:t(inscriptions[group.front])+(Object.hasOwn(asides,echo)?(lang==='zh'?'':' ')+t(asides[echo]):'')};
}
