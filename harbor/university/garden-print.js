import {downloadPrint} from './campus-post-art.js';
import {gardenWarning,poemLines,written} from './garden-page.js';

function illustration(g,lines){
  // Each choice leaves a small difference on the printed page.
  const ink='#24473e',brick='#b25031',green='#667d50';
  const path=(data,color,width=0)=>{
    const shape=new Path2D(data);
    if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke(shape);}
    else {g.fillStyle=color;g.fill(shape);}
  };
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,rot,color)=>{
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,rot,0,Math.PI*2);g.fill();
  };
  g.save();
  g.beginPath();g.rect(92,180,1016,510);g.clip();
  rect(92,180,1016,510,'#efdfb9');
  oval(848,326,76,76,0,'#d89359');
  path('M90 526Q218 370 374 441Q470 380 621 461Q879 306 1110 443V680H90Z','#b2b08a');
  path('M89 504Q390 438 760 510T1113 460V690H89Z','#c5c38b');
  path('M90 556Q876 486 1110 549V693H90Z','#e2c58a');
  path('M372 668Q695 588 1114 599V646L603 674Z','#b09460');
  if(lines[1]==='0'){
    for(const [x,y,s] of [[735,282,.7],[795,336,1.1],[934,297,.83],[962,369,.60]]){
      g.save();g.translate(x,y);g.scale(s,s);path('M-26 -8Q-12 -10 0 3Q9 -11 23 -10Q6 -4 2 8H-2Q-9 -2 -26 -8',ink);g.restore();
    }
  }else{
    for(let i=0;i<2;i++)path('M90 '+(533+i*10)+'Q618 '+(469+i*8)+' 1110 '+(514+i*11),brick,5);
  }
  path('M220 666Q313 510 231 362Q170 283 159 176H264Q261 234 300 353L404 174H448Q355 342 349 466Q333 608 394 691L201 704Z',ink);
  path('M283 431Q269 327 226 179M287 453Q322 393 387 203M285 471Q331 519 294 665','#6b7952',13);
  path('M312 368Q421 207 747 197L713 175L490 170Q344 191 278 337Z',ink);
  for(let i=0;i<46;i++){
    const left=90+15*i;
    const drop=60+92*(.5+.5*Math.cos(i*.46))+102*Math.abs(Math.cos(i*1.4));
    const sway=24+Math.sin(i*4)*22;
    const stem=j=>[left+sway*Math.sin(j*3+i*.1)-j*22,163+drop*j];
    for(let k=1;k<=16;k++){
      const u=k/16,[x,y]=stem(u),[a,b]=stem((k-1)/16);
      path('M'+a+' '+b+' L'+x+' '+y,green,1.3);
      const dir=k%2?1:-1;
      oval(x+dir*5,y,2.7,13*(1.21-.46*u),dir*.54,
        [ink,green,'#466449','#849350'][(k+3*i)%4]);
    }
  }
  for(const x of [470,855]){
    rect(x,425,15,226,ink);rect(x-26,579,17,84,ink);rect(x-30,639,42,8,ink);
  }
  for(const y of [432,477]){
    rect(418,y,505,32,brick);rect(418,y+26,505,8,'#823c29');
    for(const x of [476,861])oval(x,y+14,4,4,0,ink);
  }
  path('M418 536L924 536L891 589H378Z','#c36a3e');
  for(const y of [551,570])path('M'+(418-(y-536)*.73)+' '+y+'h505','#8e462a',5);
  rect(378,588,513,17,'#743c29');
  if(lines[2]==='0')path('M518 445h52 M518 453h52','#fff1c9',3);
  else for(let i=0;i<3;i++)oval(730+i*63,450,7,7,0,'#fff1c9');
  g.translate(lines[3]==='0'?741:561,566);
  g.rotate(.09);
  rect(-65,-32,132,36,ink);
  path('M-60 -33Q-22 -40 0 -30Q32 -38 61 -35L61 -3Q32 -8 0 0Q-24 -11 -60 -4Z','#fff5d6');
  path('M0 -29V-1','#caa369',3);
  if(lines[0]==='1')oval(23,-22,19,6,-.34,green);
  else rect(-31,-18,15,34,'#cf8756');
  g.restore();
}

export function gardenPrint(page,lang){
  const zh=lang==='zh',canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=1440;
  canvas.setAttribute('aria-hidden','true');
  const g=canvas.getContext('2d'),ink='#224338',red='#9e462c';
  g.fillStyle='#faf1d7';g.fillRect(0,0,1200,1440);
  g.lineCap='round';
  function type(text,x,y,size,weight=500,color=ink,serif=false,width=1016){
    g.fillStyle=color;
    g.font=weight+' '+size+'px '+(serif?'"Songti SC","SimSun",Georgia,serif':'"Microsoft YaHei",Arial,sans-serif');
    g.fillText(text,x,y,width);
  }
  type(zh?'大学岛     /     图书馆花园':'UNIVERSITY ISLAND     /     LIBRARY GARDENS',92,117,27,650,ink);
  type('01 — 04',978,117,30,600,red,true);
  illustration(g,page.lines);
  type(zh?'长椅四行诗':'Four benches',92,822,78,700,ink,true);
  const poem=poemLines(page,lang);
  for(const [i,line] of poem.entries()){
    type('0'+(i+1),95,939+i*90,24,600,red);
    type(line,173,943+i*90,zh?51:42,500,ink,true,926);
  }
  g.fillStyle='#99946c';g.fillRect(92,1292,1016,2);
  type(zh?'借你一页。':'A page for you.',92,1361,31,550,red,true);
  for(let i=0;i<4;i++){
    g.beginPath();g.arc(960+i*42,1348,10,0,Math.PI*2);
    g.strokeStyle=ink;g.lineWidth=3;
    if(page.lines[i]==='1'){g.fillStyle=ink;g.fill();}else g.stroke();
  }
  return canvas;
}

const cache=new WeakMap();
export function gardenDesk(host,garden,lang){
  const page=garden.get(),count=written(page);
  const key=[page.lines,garden.issue,lang].join('/');
  if(cache.get(host)===key)return;
  cache.set(host,key);
  host.hidden=!count;
  host.replaceChildren();
  if(host.hidden)return;
  const t=(zh,en)=>lang==='zh'?zh:en;
  const el=(tag,value)=>{
    const node=document.createElement(tag);node.textContent=value;return node;
  };
  const button=(text,act)=>{
    const b=el('button',text);b.type='button';b.tabIndex=0;b.onclick=act;host.append(b);
  };
  host.append(el('h3',t('长椅四行诗','Four benches')+' · '+count+' / 4'));
  const status=el('p','');status.setAttribute('role','status');
  if(garden.issue)host.append(el('p',gardenWarning(garden.issue,lang)));
  if(garden.issue==='unavailable')button(t('重试保存','Retry saving'),()=>{garden.retry();host.focus();});
  if(garden.issue==='conflict')button(t('放弃本次修改，读本机诗页','Discard edits and reload'),()=>{garden.load();host.focus();});
  const words=el('blockquote',poemLines(page,lang).filter(Boolean).join('\n'));
  if(count===4){
    const print=gardenPrint(page,lang);
    words.className='garden-transcript';
    host.append(print,words);
    button(t('下载诗页','Download poem')+' · PNG',async()=>{
      try{
        await downloadPrint(print,'four-benches.png');
        status.textContent=t('已生成诗页。','Print prepared.');
      }catch{status.textContent=t('未导出，请重试。','Could not export. Try again.');}
    });
  }else host.append(words,el('p',t('回到手记的「教室和实验桌」接着写。','Continue under Classrooms & study in the journal.')));
  host.append(status);
}
