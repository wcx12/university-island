import {drawStamp,loadPrint,postAsset,wrapPrintText} from './campus-post-art.js';
import {groupPrint} from './print-group-art.js';
import {chalkPrint} from './chalk-print.js';
import {textFor} from './campus-post-data.js';
import {rollCoda} from './last-roll-deck.js';
import {orangePrint} from './orange-print.js';

const serif='Georgia,"Songti SC",SimSun,serif';
const sans='"Microsoft YaHei",Arial,sans-serif';
const mono='"Courier New",monospace';
const ink='#243e37',rust='#9e422d',cream='#fff7e4';

function type(g,words,x,y,width,font,color=ink,align='left'){
  g.font=font;g.fillStyle=color;g.textAlign=align;
  g.fillText(words,x,y,width);
}
function polygon(g,points,color){
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  g.closePath();g.fillStyle=color;g.fill();
}
function line(g,x,y,x2,y2,color,width=1){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
}
function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}

// The sender's choice of leaf is the only input to this illustration.
// A card without a pressed leaf gets a circular school gate postmark.
function envelope(g,leaf){
  g.save();g.scale(g.canvas.width/756,g.canvas.height/504);
  rect(g,0,0,756,504,'#687f79');
  for(let i=-9;i<19;i++)line(g,0,40*i,756,40*i+160,'#d1dfca22',1.5);
  g.translate(378,252);g.rotate(-.064);
  g.shadowBlur=18;g.shadowOffsetY=10;g.shadowColor='#14281e70';
  rect(g,-276,-160,552,320,'#e6d3af');
  g.shadowColor='transparent';
  polygon(g,[[-276,-160],[0,10],[-276,160]],'#eddfc4');
  polygon(g,[[276,-160],[0,10],[276,160]],'#f1e2c7');
  polygon(g,[[-276,160],[0,-35],[276,160]],'#d9c09f');
  polygon(g,[[-276,160],[0,-32],[276,160]],'#fcf0d3');
  polygon(g,[[-276,-160],[0,60],[276,-160]],'#95735140');
  polygon(g,[[-276,-160],[0,53],[276,-160]],'#f7e8cb');
  for(let k=0;k<11;k++){
    const x=-267+k*49;
    polygon(g,[[x,-153],[x+27,-153],[x+18,-145],[x-9,-145]],k%2?'#47716b':'#b3563b');
  }
  type(g,'HUANGHUAYUAN',-246,137,187,'bold 20px '+mono,'#794433');
  if(leaf){
    g.save();g.translate(42,72);g.rotate(.32);
    const [base,light,edge]={
      green:['#516743','#90a365','#344f39'],gold:['#bd7221','#dfad39','#8f4c23'],
      umber:['#934432','#bd6737','#773a2b'],
    }[leaf];
    const tips=[[0,0],[-44,5],[-79,-13],[-134,-12],[-112,-42],[-164,-103],[-90,-92],
      [-94,-116],[-51,-96],[-56,-157],[-35,-146],[1,-217],[29,-148],[53,-168],[49,-96],
      [92,-129],[88,-89],[149,-109],[112,-49],[134,-22],[81,-21],[44,4]];
    g.shadowBlur=5;g.shadowOffsetY=4;g.shadowColor='#531c0c45';
    polygon(g,tips,base);g.shadowColor='transparent';
    polygon(g,tips.slice(0,12),light);
    for(const id of [3,5,9,11,13,17,19]){
      const [x,y]=tips[id];
      line(g,0,0,x*.92,y*.92,edge,id===11?3:1.9);
    }
    for(let i=0;i<4;i++){
      line(g,0,-64-i*26,28,-89-i*22,edge,1.3);
      line(g,0,-64-i*26,-28,-89-i*22,edge,1.3);
    }
    g.strokeStyle=edge;g.lineWidth=5;
    g.beginPath();g.moveTo(0,-2);g.quadraticCurveTo(-6,48,13,94);g.stroke();
    g.restore();
    drawStamp(g,'tree',162,-121,89,'#93452b');
  }else drawStamp(g,'gate',-66,-38,132);
  g.restore();
}

function readImage(src){
  const image=new Image();
  return new Promise((resolve,reject)=>{
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(Error('Missing frame'));
    image.src=src;
  });
}

// Preserve every part of a player exposure. Only scenery can be trimmed to
// fill the wider window. This also protects the tall lamp's whole negative.
export function fitPhoto(iw,ih,[u,v,w,h],width,height,fill){
  const scale=(fill?Math.max:Math.min)(width/(w*iw),height/(h*ih));
  const dw=w*iw*scale,dh=h*ih*scale;
  return [u*iw,v*ih,w*iw,h*ih,(width-dw)/2,(height-dh)/2,dw,dh];
}
export async function rollStill(card,lang){
  const canvas=document.createElement('canvas');
  const width=canvas.width=756,height=canvas.height=504;
  const g=canvas.getContext('2d');
  if(Object.hasOwn(card,'leaf')){
    envelope(g,card.leaf);
    return canvas;
  }
  if(card.page)return chalkPrint(card.page,lang,width);
  if(card.peel)return orangePrint(card.peel,card.record,lang,width);
  if(card.group){
    const photo=await groupPrint(card.group,card.entries,lang);
    if(photo.archive)throw Error('Missing portrait background');
    // The portrait's 3:2 window, without the surrounding contact sheet.
    g.drawImage(photo.canvas,40,40,1068,712,0,0,width,height);
    return canvas;
  }
  let image,frame=[0,0,1,1];
  if(card.item)({image,frame}=await loadPrint(card.item,card.record));
  else if(card.lake){
    image=await readImage(card.lake.shot||postAsset('north-lake'));
    if(!card.lake.shot)frame=card.lake.crop;
  }else image=await readImage(postAsset(card.file));
  rect(g,0,0,width,height,'#1c2926');
  const rects=fitPhoto(image.naturalWidth,image.naturalHeight,frame,width,height,!!card.file);
  g.drawImage(image,...rects);
  return canvas;
}

function typeset(g,text,x,y,width,lines,max,min,color=ink){
  let size=max,rows;
  do{
    g.font=size+'px '+sans;
    rows=wrapPrintText(g,text,width);
    if(rows.length<=lines||size===min)break;
    size--;
  }while(size>=min);
  // Keep a sentence ending with its neighbours, especially a lone Han
  // character before a full stop. Never add a row or shrink the lettering.
  if(rows.length>1){
    const count=rows.length;
    for(let w=width-10;w>=width*.54;w-=10){
      const candidate=wrapPrintText(g,text,w);
      if(candidate.length>count)break;
      rows=candidate;
    }
  }
  const spacing=Math.min(max+10,Math.floor(lines*(max+9)/rows.length));
  for(const [i,row] of rows.entries())type(g,row,x,y+i*spacing,width,size+'px '+sans,color);
}

export function rollPrint(cards,stills,state,lang){
  const t=textFor(lang),paper=document.createElement('canvas');
  paper.width=1800;paper.height=1110;
  const g=paper.getContext('2d');
  const wash=g.createLinearGradient(0,0,900,1110);
  wash.addColorStop(0,'#fff8e5');wash.addColorStop(.6,'#f7ecd4');wash.addColorStop(1,'#f5e5c4');
  rect(g,0,0,1800,1110,wash);
  // The red thread and faint blue ruling continue between the three scenes.
  for(let i=0;i<6;i++)line(g,56,773+i*36,1744,773+i*36,'#5779752a',1.5);
  line(g,54,45,1746,45,ink,3);
  type(g,t(['给毕业留三帧','Three frames for graduation']),56,148,1000,'bold 77px '+serif);
  type(g,t(['大学岛   /   校园书店','UNIVERSITY ISLAND   /   CAMPUS BOOKS']),1744,94,606,'bold 28px '+mono,rust,'right');
  type(g,'2022   —   2026',1744,153,540,'bold 35px '+mono,ink,'right');
  rect(g,45,200,1710,458,'#23302c');
  for(const y of [213,626])for(let i=0;i<42;i++){
    g.fillStyle=cream;g.beginPath();g.roundRect(65+40.2*i,y,19,18,3);g.fill();
  }
  const roles=t([['初到','在岛上','离开'],['ARRIVAL','CAMPUS','LEAVING']]);
  for(const [i,card] of cards.entries()){
    const x=74+i*560;
    g.drawImage(stills[i],x,247,532,355);
    type(g,'0'+(i+1)+' / '+roles[i],x,709,178,'bold 24px '+mono,rust);
    type(g,card.source,x+532,708,330,'600 22px '+sans,'#48564c','right');
    type(g,card.title,x,762,532,'bold 38px '+serif);
    typeset(g,card.line,x,803,532,5,26,19);
  }
  line(g,55,967,1744,967,rust,2);
  typeset(g,rollCoda(cards,state,lang),67,1026,1505,2,32,24);
  g.save();g.translate(1605,978);g.rotate(-.115);
  drawStamp(g,cards[1].item?.id||cards[2].group?.front||(cards[0].leaf?'tree':'gate'),0,0,123,rust);
  g.restore();
  return paper;
}
