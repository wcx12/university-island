import {chalkPages} from './chalk-rubbings.js';
import {seats} from './six-puzzle.js';

export function chalkWords(page,lang){
  const zh=lang==='zh',solid=page.style==='friends';
  const name=kind=>kind?(zh?'实线':'Solid'):(zh?'虚线':'Dashed');
  const heading=solid?(zh?'老朋友先坐':'Friends sat down first'):(zh?'和陌生人拼桌':'Strangers shared a table');
  const note=solid?
    (zh?'三个老朋友拼了一桌。散场前，我们又给三个素不相识的人搬了椅子。':
      'First we drew three friends. Before we left, we pulled up chairs for three strangers.'):
    (zh?'刚坐下时谁也不认识谁。传了一圈粉笔，再抬头时，老朋友也到了。':
      'We were strangers when we sat down. By the time the chalk came back round, our friends were here too.');
  const a=name(solid)+'  '+[...page.a].join(' · '), b=name(!solid)+'  '+[...page.b].join(' · ');
  return {heading,note,a,b,description:heading+' · '+a+' / '+b};
}

// Use the actual chalkboard coordinates, even after a shuffle. Only the two
// chosen triangles are transferred to the rubbing. No text from the journal.
export function chalkPrint(page,lang,width=1320){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=Math.round(width*2/3);
  const g=canvas.getContext('2d');
  g.scale(width/1320,width/1320);
  const text=chalkWords(page,lang),zh=lang==='zh';
  const cream='#fff4cc',amber='#ffc378',board='#284b42',paper='#f0e2bd';
  const serif='Georgia,"Songti SC",SimSun,serif',sans='system-ui,"Microsoft YaHei",sans-serif';
  const label=(value,x,y,font,ink,align='left',space=1160)=>{
    g.fillStyle=ink;g.font=font;g.textAlign=align;g.textBaseline='middle';g.fillText(value,x,y,space);
  };
  const stroke=(points,ink,thickness,dash=[])=>{
    g.beginPath();g.moveTo(...points[0]);
    for(const p of points.slice(1))g.lineTo(...p);
    g.lineWidth=thickness;g.strokeStyle=ink;g.setLineDash(dash);g.stroke();g.setLineDash([]);
  };
  const circle=(x,y,r,color)=>{
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();
  };
  g.fillStyle=paper;g.fillRect(0,0,1320,880);
  for(let i=0;i<27;i++)stroke([[0,i*34+19],[1320,i*34+19]],'#647c782e',1.3);
  stroke([[56,0],[56,880]],'#af574333',2);
  const slate=g.createLinearGradient(0,90,1300,790);
  slate.addColorStop(0,'#335a50');slate.addColorStop(.74,board);slate.addColorStop(1,'#1a3a35');
  g.fillStyle='#83633e47';g.fillRect(86,166,1178,632);
  g.fillStyle=slate;g.fillRect(78,156,1178,632);
  let seed=109;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<9600;i++){
    const x=81+1170*random(),y=159+622*random();
    g.fillStyle=i%2?'#f8edc615':'#09272115';g.fillRect(x,y,random()*4+1,1.6);
  }
  label(text.heading,87,91,'bold 61px '+serif,board,'left',822);
  label(zh?'大学岛':'UNIVERSITY ISLAND',1242,70,'650 22px '+sans,'#995238','right',290);
  label(zh?'学创中心':'INNOVATION CENTER',1242,104,'650 22px '+sans,'#995238','right',290);
  g.lineCap='round';g.lineJoin='round';
  const sites=new Map(seats.map(([id,x,y])=>[id,[458+(x-200)*1.98,467+(y-102)*2.97]]));
  for(const [letters,solid] of [[page.a,page.style==='friends'],[page.b,page.style!=='friends']]){
    const path=[...letters,letters[0]].map(letter=>sites.get(letter));
    stroke(path,solid?cream:amber,7,solid?[]:[13,16]);
    stroke(path,solid?'#ffefad68':'#eeb1736e',11,solid?[]:[13,16]);
  }
  for(const [id,[x,y]] of sites){
    const used=(page.a+page.b).includes(id);
    circle(x,y,37,used?cream:'#859e8d');
    circle(x,y,33,board);
    label(id,x,y+2,'bold 40px '+serif,used?cream:'#c0ceba','center');
  }
  stroke([[844,233],[844,702]],'#f8eabe55',2);
  label(zh?'轮到你了':'Your turn',897,283,'bold 40px '+serif,cream);
  for(const [i,line] of [text.a,text.b].entries()){
    const y=392+i*140,solid=page.style==='friends'?i===0:i===1;
    const color=solid?cream:amber;
    label('0'+(i+1),898,y-25,'500 22px '+sans,color);
    stroke([[947,y-25],[1190,y-25]],color,3,solid?[]:[9,10]);
    label(line,898,y+30,'bold 33px '+serif,color,'left',316);
  }
  g.save();g.translate(946,691);g.rotate(-.098);
  for(const [y,ink,w] of [[0,'#ffdb95',154],[36,'#f7efd2',114]]){
    g.beginPath();g.roundRect(0,y,w,21,6);g.fillStyle=ink;g.fill();
    for(let i=0;i<28;i++)circle(w+random()*55,y+random()*21,random()*2,ink);
  }
  g.restore();
  label(zh?'黑板拓片　/　第一次同桌':'A CHALK RUBBING   /   OUR FIRST STUDY TABLE',87,836,'600 21px '+sans,board);
  label('2022 — 2026',1247,836,'bold 26px '+serif,board,'right');
  return canvas;
}

function download(page,lang,status){
  const error=()=>{status.textContent=lang==='zh'?'未能生成拓片，请重试。':'Could not prepare the rubbing. Try again.';};
  try{
    chalkPrint(page,lang).toBlob(blob=>{
      if(!blob){error();return;}
      const link=document.createElement('a');
      link.download='university-chalk-'+page.style+'.png';
      link.href=URL.createObjectURL(blob);
      try{document.body.append(link);link.click();}
      finally{link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);}
    },'image/png');
  }catch{error();}
}

export function renderChalkShelf(host,lang){
  const pages=chalkPages(),signature=JSON.stringify(pages);
  if(host.dataset.chalkContents===signature)return;
  host.dataset.chalkContents=signature;
  host.hidden=!pages.length;
  host.replaceChildren();
  const t=(en,zh)=>lang==='zh'?zh:en;
  for(const page of pages){
    const text=chalkWords(page,lang);
    const item=document.createElement('figure');
    const image=chalkPrint(page,lang,660);
    image.setAttribute('role','img');
    image.setAttribute('aria-label',text.description);
    const caption=document.createElement('figcaption');
    caption.textContent=text.note;
    const save=document.createElement('button');
    save.type='button';save.className='evening-ink';
    save.dataset.chalkDownload=page.style;
    save.textContent=t('Download rubbing','下载黑板拓片')+' · '+text.heading;
    const status=document.createElement('p');status.setAttribute('role','status');
    if(page.temporary)status.textContent=t('Only on this page. Download before you leave.','仅本页可见，离开前请先下载。');
    save.addEventListener('click',()=>download(page,lang,status));
    item.append(image,caption,save,status);host.append(item);
  }
}
