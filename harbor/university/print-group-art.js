import {drawStamp,loadPrint,postAsset} from './campus-post-art.js';
import {findPrint,textFor} from './campus-post-data.js';
import {groupWords} from './print-group.js';

const serif='Georgia,"Songti SC","SimSun",serif';
const plain='"Microsoft YaHei",Arial,sans-serif';
const mono='Jet,"Courier New",monospace';
const ink='#1e4038',brick='#9e4027',paper='#fbf4e3';
function type(g,words,x,y,max,font,color=ink,align='left'){
  g.fillStyle=color;g.font=font;g.textAlign=align;
  g.fillText(words,x,y,max);
}
function rect(g,x,y,w,h,fill){g.fillStyle=fill;g.fillRect(x,y,w,h);}
function frame(g,{image,frame:[u,v,w,h]},x,y,width,height,large){
  const iw=image.naturalWidth,ih=image.naturalHeight;
  // The backdrop is an enlargement; each little contact print keeps its
  // original proportions, including a tall vertical lamp negative.
  const scale=(large?Math.max:Math.min)(width/(w*iw),height/(h*ih));
  const dw=w*iw*scale,dh=h*ih*scale;
  g.save();g.beginPath();g.rect(x,y,width,height);g.clip();
  g.drawImage(image,u*iw,v*ih,w*iw,h*ih,x+(width-dw)/2,y+(height-dh)*(large ? .33 : .5),dw,dh);
  g.restore();
}
function layer(src){
  const img=new Image();
  return new Promise((resolve,reject)=>{
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error('Pose unavailable'));
    img.src=src;
  });
}
async function negative(id,entries){
  const item=findPrint(id),record=entries[id];
  try{return {...await loadPrint(item,record),item};}
  catch(error){
    if(record.source!=='camera')throw error;
    return {...await loadPrint(item,{source:'sheet'}),item,archive:true};
  }
}
function groupImage(g,front,pose,period){
  const x=40,y=40,w=1068,h=712;
  frame(g,front,x,y,w,h,true);
  // The figures are cut from a second print. A paper edge and a small
  // shadow separate their silhouettes from the background photograph.
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  const fade=g.createLinearGradient(0,95,0,704);
  fade.addColorStop(0,'#271f1500');fade.addColorStop(1,'#1c202a77');
  rect(g,x,y,w,h,fade);
  const px=x+7,pw=w-14,ph=pw*3/5,py=y+h-ph;
  g.shadowColor='#170c0970';g.shadowBlur=12;g.shadowOffsetY=10;
  g.drawImage(pose,px,py,pw,ph);
  g.shadowBlur=g.shadowOffsetY=0;g.shadowColor='transparent';
  // Use the silhouette of the actual rig for the outline. It is created
  // only during composition and never stored in the player's journal.
  const mask=document.createElement('canvas');mask.width=pose.naturalWidth;mask.height=pose.naturalHeight;
  const m=mask.getContext('2d');
  m.drawImage(pose,0,0);m.globalCompositeOperation='source-in';
  rect(m,0,0,mask.width,mask.height,'#fff8e6');
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    g.drawImage(mask,px+Math.cos(a)*4.5,py+Math.sin(a)*4.5,pw,ph);
  }
  g.drawImage(pose,px,py,pw,ph);
  const tint={dawn:'#ffd19714',day:'#fff6c005',sunset:'#eb9f571c',blue:'#454e8b16',night:'#31357321'};
  rect(g,x,y,w,h,tint[period]||'#f5e9c608');
  mask.width=mask.height=1;
  g.restore();
}
function contacts(g,shots,front,t){
  const x=1136,w=264;
  rect(g,x,40,w,712,'#1f332f');
  for(let n=0;n<32;n++){
    const y=52+n*22;
    rect(g,x+7,y,8,11,'#e9dfc4');rect(g,x+w-15,y,8,11,'#e9dfc4');
  }
  shots.forEach((source,i)=>{
    const y=66+i*231;
    rect(g,x+23,y,218,165,'#0d1d1b');
    frame(g,source,x+23,y,218,165,false);
    type(g,'0'+(i+1),x+24,y+198,41,'600 23px '+mono,source===front?'#ffc778':'#d1c8ae');
    type(g,t(source.item.letter.site),x+239,y+198,169,'600 20px '+plain,'#f4e9d2','right');
  });
}
export async function groupPrint(group,entries,lang){
  const t=textFor(lang),words=groupWords(group,entries,lang);
  const [pose,shots]=await Promise.all([layer(postAsset('friends/'+group.pose)),
    Promise.all(group.strip.map(id=>negative(id,entries)))]);
  const front=shots.find(({item})=>item.id===group.front);
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=960;
  const g=canvas.getContext('2d');
  if(!g)throw new Error('Print unavailable');
  g.imageSmoothingQuality='high';
  rect(g,0,0,1440,960,paper);
  groupImage(g,front,pose,entries[group.front].period);
  contacts(g,shots,front,t);
  type(g,words.title,43,836,673,'bold 55px '+serif);
  type(g,words.line,44,907,1042,'500 33px '+plain);
  type(g,t(['大学岛   /   校园书店','University Island   /   Campus Books']),1100,832,394,'bold 26px '+serif,ink,'right');
  rect(g,1136,788,1.8,134,'#ccbaa1');drawStamp(g,group.front,1159,790,133,brick);
  type(g,'2022',1395,836,105,'bold 30px '+mono,ink,'right');
  type(g,'2026',1395,909,105,'bold 30px '+mono,ink,'right');
  rect(g,1354,850,1.8,25,'#9b987c');
  const archive=shots.some(shot=>shot.archive);
  const caption=[words.description,t(['背景','Backdrop'])+' · '+t(front.item.title),
    ...shots.map(({item})=>t(item.title))].join(' — ');
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',caption);
  return {canvas,archive};
}
