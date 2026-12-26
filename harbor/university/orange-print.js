import {drawStamp,wrapPrintText} from './campus-post-art.js';
import {orangeBookmark} from './orange-story.js';

const type='Georgia,"Songti SC",SimSun,serif',small='"Microsoft YaHei",Arial,sans-serif';
const dark='#193d39',red='#a03e25';
function orange(g,x,y,r,turn){
  g.save();g.translate(x,y);g.rotate(turn);g.scale(r/100,r/100);
  const fill=g.createRadialGradient(-28,-37,9,8,18,115);
  fill.addColorStop(0,'#f6af43');fill.addColorStop(.73,'#dc7322');fill.addColorStop(1,'#ad441b');
  g.beginPath();g.ellipse(0,0,102,92,0,0,Math.PI*2);g.fillStyle=fill;g.fill();
  for(let i=0;i<108;i++){
    const d=Math.sqrt(i/110),a=i*2.3999;
    g.fillStyle=i%3?'#96391445':'#ffde993e';
    g.beginPath();g.arc(98*d*Math.cos(a),87*d*Math.sin(a),1+i%6*.17,0,Math.PI*2);g.fill();
  }
  g.lineWidth=5;g.strokeStyle='#4f4c2b';
  g.beginPath();g.moveTo(-9,-73);g.quadraticCurveTo(-4,-93,18,-114);g.stroke();
  g.beginPath();g.moveTo(3,-95);g.quadraticCurveTo(48,-152,113,-93);
  g.quadraticCurveTo(56,-69,3,-95);g.fillStyle='#376550';g.fill();
  g.strokeStyle='#bdba79';g.lineWidth=1.7;g.beginPath();g.moveTo(4,-96);
  g.quadraticCurveTo(47,-106,93,-97);g.stroke();
  g.restore();
}

export function orangePrint(stop,record,lang,width=1200){
  const card=orangeBookmark(stop,record,lang),zh=lang==='zh';
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=width*2/3;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',card.title+' · '+card.source+' · '+card.reply);
  const g=canvas.getContext('2d');g.scale(width/1200,width/1200);
  const label=(s,x,y,size,w,color=dark,font=type)=>{
    g.font='600 '+size+'px '+font;g.fillStyle=color;g.fillText(s,x,y,w);
  };
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,1200,800,dark);
  for(let n=0;n<20;n++)rect(0,40*n,1200,2,'#f9ebc311');
  g.translate(600,400);g.rotate(-.027);g.translate(-600,-400);
  rect(53,56,1106,706,'#100f0755');rect(47,45,1106,706,'#f9eed2');
  rect(68,65,250,666,stop==='library'?'#dccaa1':'#efcca5');
  g.beginPath();g.arc(193,124,20,0,Math.PI*2);g.fillStyle=dark;g.fill();
  g.strokeStyle='#ad472b';g.lineWidth=8;g.beginPath();g.moveTo(192,116);
  g.quadraticCurveTo(135,64,152,-21);g.moveTo(192,116);g.quadraticCurveTo(228,52,304,-23);g.stroke();
  for(let i=0;i<35;i++)rect(340,56+20*i,2,10,'#906d46');
  label('2022 — 2026',90,697,30,200,red);
  orange(g,186,308,94,-.40);orange(g,195,467,87,.44);
  label(zh?'大学岛  /  橘子皮书签':'UNIVERSITY ISLAND  /  PEEL BOOKMARK',389,133,29,688,red,small);
  label(card.title,388,253,76,715);
  label(card.source,391,315,32,695,dark,small);
  for(let n=0;n<4;n++)rect(388,424+n*57,695,2,'#a9b09d');
  g.fillStyle=dark;g.font='38px '+type;
  const lines=wrapPrintText(g,card.reply,685);
  lines.forEach((line,i)=>g.fillText(line,390,411+i*57,685));
  label(zh?'从一舍到':'FROM RESIDENCE ONE TO',390,652,24,425,red,small);
  label(stop==='library'?(zh?'图书馆':'THE LIBRARY'):(zh?'篮球半场':'THE HALF COURT'),390,695,36,425);
  drawStamp(g,stop==='library'?'books':'tree',905,548,180,red);
  return canvas;
}
