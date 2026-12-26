import {periods} from './campus-time.js';
import {replyText,stamps,textFor} from './campus-post-data.js';

export const postAsset=name=>document.body.dataset.base+'assets/harbor/'+name+'.webp'+(document.body.dataset.assetRevision||'');
const full=[0,0,1,1];
export function postSource(item,record){
  return record?.source==='camera'
    ?{src:record.shot,frame:full,ratio:1.5}
    :{src:postAsset('photo-hunt/'+item.letter.place),frame:item.frame,ratio:1.6};
}
export function sourceCaption(record,lang){
  const t=textFor(lang);
  if(record?.source!=='camera')return t(['题图底片','Archive negative']);
  const light=periods.find(([id])=>id===record.period);
  return t(['现场拍摄','Island camera'])+(light?' · '+t(light.slice(2)):'');
}

// Crop the real island reference without covering the text alternative.
// Camera prints always use the whole captured frame, even on narrow phones.
export function picture({src,frame=full,ratio=1.6},alt=''){
  const [x,y,w,h]=frame,clip=document.createElement('span'),img=document.createElement('img');
  clip.className='post-image';clip.style.aspectRatio=String(ratio*w/h);
  img.src=src;img.alt=alt;img.draggable=false;img.decoding='async';
  Object.assign(img.style,{width:100/w+'%',height:100/h+'%',top:-y/h*100+'%',left:-x/w*100+'%'});
  clip.append(img);
  return clip;
}
export function loadPrint(item,record){
  const image=new Image(),{src,frame}=postSource(item,record);
  return new Promise((resolve,reject)=>{
    image.onload=()=>resolve({image,frame});
    image.onerror=()=>reject(new Error('Image unavailable'));
    image.src=src;
  });
}

function line(g,...points){
  g.beginPath();g.moveTo(...points[0]);
  for(const point of points.slice(1))g.lineTo(...point);
  g.stroke();
}
function circle(g,x,y,r,fill=false){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(fill)g.fill();else g.stroke();
}

// Reuse the same little rubber cuts on the contact sheet, the kiosk slip
// and the optional print. Coordinates are in a 100 × 100 stamp block.
export function drawStamp(g,id,x,y,size,ink='#a4422c'){
  g.save();g.translate(x,y);g.scale(size/100,size/100);
  g.lineWidth=3;g.strokeStyle=ink;g.fillStyle=ink;g.lineCap='round';g.lineJoin='round';
  circle(g,50,50,46);g.lineWidth=1.2;circle(g,50,50,41);g.lineWidth=3;
  switch(id){
    case 'books':case 'library':
      for(const [x,b,h] of [[25,55,31],[36,64,42],[48,62,27],[63,65,34]]){
        g.save();g.translate(x,70);
        if(x===63)g.rotate(-.18);
        g.strokeRect(0,-h,9,h);line(g,[2,-h+5],[7,-h+5]);
        line(g,[2,b-74],[7,b-74]);g.restore();
      }
      line(g,[20,72],[80,72]);break;
    case 'lamp':
      line(g,[25,46],[37,25],[63,25],[75,46],[25,46]);
      line(g,[50,46],[50,69]);line(g,[37,72],[63,72]);line(g,[68,46],[68,58]);circle(g,68,60,2,true);
      break;
    case 'flame':
      g.beginPath();g.moveTo(50,78);g.bezierCurveTo(10,71,39,41,33,36);
      g.quadraticCurveTo(39,37,41,46);g.quadraticCurveTo(56,33,48,18);
      g.quadraticCurveTo(68,31,61,47);g.lineTo(70,40);g.quadraticCurveTo(85,70,50,78);g.stroke();
      line(g,[43,76],[44,62],[53,50],[53,64],[61,59],[58,76]);break;
    case 'vents':
      for(const x of [35,65]){
        line(g,[x-9,62],[x-9,42],[x+9,42],[x+9,62]);line(g,[x-13,37],[x-4,26],[x+4,26],[x+13,37],[x-13,37]);
      }
      line(g,[17,63],[83,63]);line(g,[24,70],[76,70]);break;
    case 'board':{
      const nodes=[[34,31],[64,29],[78,49],[66,68],[35,71],[21,51]];
      for(const [a,b] of [[0,1],[0,3],[1,3],[2,4],[2,5],[0,4],[1,5]])line(g,nodes[a],nodes[b]);
      for(const node of nodes)circle(g,...node,4,true);
      break;
    }
    case 'table':
      for(const [x,y] of [[25,44],[51,29],[76,44]]){
        circle(g,x,y,6);
        g.beginPath();g.arc(x,y+17,10,Math.PI,Math.PI*2);g.stroke();
      }
      g.beginPath();g.ellipse(50,62,24,10,0,0,Math.PI*2);g.stroke();line(g,[50,73],[50,80]);break;
    case 'gate':
      line(g,[21,71],[79,71]);line(g,[25,68],[25,35],[75,35],[75,68]);line(g,[20,31],[80,31]);
      line(g,[32,69],[32,42],[68,42],[68,69]);break;
    case 'tree':
      g.beginPath();g.moveTo(50,59);g.bezierCurveTo(12,68,19,37,33,35);
      g.bezierCurveTo(33,15,64,14,66,33);g.bezierCurveTo(88,37,81,66,50,59);g.stroke();
      line(g,[50,34],[50,77]);line(g,[38,42],[50,52],[64,40]);line(g,[36,77],[64,77]);break;
  }
  g.restore();
}

function fit(g,{image,frame},x,y,width,height){
  const [u,v,w,h]=frame,iw=image.naturalWidth,ih=image.naturalHeight;
  const scale=Math.min(width/(w*iw),height/(h*ih)),dw=iw*w*scale,dh=ih*h*scale;
  g.drawImage(image,u*iw,v*ih,w*iw,h*ih,x+(width-dw)*.5,y+(height-dh)*.5,dw,dh);
}
const serif='Georgia, "Songti SC", SimSun, serif';
const sans='Space, "Microsoft YaHei", sans-serif';
function lettering(g,line,x,y,size,width,ink='#243d35',family=serif,weight=600){
  g.fillStyle=ink;g.font=weight+' '+size+'px '+family;g.fillText(line,x,y,width);
}

// The long side has room for bilingual names. Preserve the short side of
// the negative and letterbox a tall crop rather than cutting the subject.
export function drawPrintSlip(g,item,record,photo,lang){
  const t=textFor(lang);
  g.save();
  g.fillStyle='#faf1da';g.fillRect(0,0,224,288);
  lettering(g,t(['校园书店','CAMPUS BOOKS']),14,29,17,144,'#356254',sans);
  g.fillStyle='#263e36';g.fillRect(12,43,200,139);
  if(photo)fit(g,photo,14,45,196,135);
  else drawStamp(g,item.id,74,74,76,'#f3dec0');
  lettering(g,t(item.title),13,210,20,193);
  lettering(g,t(item.letter.name),13,237,16,190,'#91412e',sans);
  g.setLineDash([4,4]);g.strokeStyle='#975535';line(g,[13,248],[211,248]);g.setLineDash([]);
  lettering(g,sourceCaption(record,lang),13,272,13,198,'#385e52',sans);
  drawStamp(g,item.id,169,1,48);g.restore();
}

export function wrapPrintText(g,text,width){
  const pieces=text.match(/[A-Za-z0-9’'-]+[.,?!…]?\s*|.[，。？！、”’）]?\s*/gu)||[];
  const lines=[];let line='';
  for(const word of pieces){
    if(line && g.measureText(line+word).width>width){
      lines.push(line.trimEnd());line='';
    }
    line+=word;
  }
  if(line)lines.push(line.trimEnd());
  return lines;
}

// The file contains the chosen photo, fixed story reply and optional stamp.
// Never include local note text, navigation state, URLs or a player name.
export async function printPostcard(item,record,lang,stamp=''){
  const photo=await loadPrint(item,record);
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=960;
  const g=canvas.getContext('2d'),t=textFor(lang),ink='#24473d',red='#a03c27';
  g.fillStyle='#f6edd8';g.fillRect(0,0,1440,960);
  g.fillStyle=ink;g.fillRect(0,0,1440,20);
  g.strokeStyle='#a18a69';g.lineWidth=2;
  line(g,[62,133],[1378,133]);line(g,[62,827],[1378,827]);
  lettering(g,t(['大学岛   /   校园书店','University Island   /   Campus Books']),62,96,39,810,ink);
  g.textAlign='right';
  lettering(g,'2022   —   2026',1378,96,27,295,ink,'Jet, monospace',500);g.textAlign='left';
  g.fillStyle='#fffdf5';g.fillRect(62,180,742,600);
  g.strokeStyle='#d4c5a8';g.strokeRect(62,180,742,600);
  g.fillStyle='#efe7d6';g.fillRect(86,204,694,488);
  fit(g,photo,86,204,694,488);
  lettering(g,t(item.letter.site),87,745,26,265,ink,sans);
  g.textAlign='right';lettering(g,sourceCaption(record,lang),778,745,23,390,'#665844',sans,500);g.textAlign='left';
  drawStamp(g,item.id,861,167,113,red);
  lettering(g,t(['留一张给我','Save me a print']),1003,237,27,360,red,sans);
  lettering(g,t(item.title),862,355,47,515,ink);
  let size=lang==='zh'?32:31,lines;
  const reply=replyText(item,record.echo,lang);
  do{
    g.font='500 '+size+'px '+sans;
    lines=wrapPrintText(g,reply,509);
    if(lines.length*size*1.47<=287)break;
    size--;
  }while(size>=19);
  lines.forEach((part,i)=>lettering(g,part,862,423+1.47*size*i,size,512,ink,sans,500));
  g.textAlign='right';lettering(g,'—  '+t(item.letter.name),1375,765,30,495,red);g.textAlign='left';
  lettering(g,t(['一张相片，一封回信','One photograph, one reply']),62,905,29,655,ink);
  if(Object.hasOwn(stamps,stamp)){
    g.textAlign='right';
    lettering(g,t(['高中岛 · ','High School Island · '])+t(stamps[stamp]),1255,903,25,492,'#83502d',sans);
    drawStamp(g,stamp,1284,842,94,'#83502d');
  }
  return canvas;
}

export async function downloadPrint(canvas,name){
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('PNG not available');
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.hidden=true;document.body.append(a);
  a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
