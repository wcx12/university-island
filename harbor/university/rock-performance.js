import { Vector3 } from 'three';
import { clipSeconds, eighth } from './rock-music.js';

const clamp = n => Math.max(0,Math.min(1,n));
const ease = n => { const k=clamp(n); return k*k*(3-2*k); };
export function friendReaction(time) {
  return ease((time-16*eighth)/.18)*ease((20*eighth-time)/.22);
}

// Each plate has its own focal point so eyes and instruments survive a portrait crop.
const plates = {
  strings:['live',0,.37,.52,'The pick catches the string','拨片勾起第一根弦'],
  face:['live',1,.54,.37,'Bocchi looks up','波奇抬眼'],
  pedal:['rhythm',0,.45,.62,'A boot hovers over the fuzz pedal','鞋尖悬在失真踏板上'],
  drums:['rhythm',1,.50,.50,'Two drumsticks land on the snare','鼓槌同时落在小军鼓上'],
  bass:['rhythm',2,.60,.55,'The bass answers from stage left','舞台左侧，贝斯应了一句'],
  eye:['rhythm',3,.65,.53,'Stage lights reflected in one eye','眼睛里映着即将亮起的灯'],
  wide:['encore',0,.52,.53,'The crowd opens onto the whole stage','从人群肩头望见整个舞台'],
  rafters:['encore',1,.51,.49,'Looking straight down through the lighting rig','从灯架俯视吉他与盘绕的电缆'],
  strike:['encore',2,.48,.50,'One power chord bursts into halftone print','强力和弦落下，画面变成网点漫画'],
  encore:['encore',3,.52,.50,'From behind the guitar, the room glows','从吉他手背后看观众席的点点灯光'],
};
// Start positions in eighth notes. Hold through the last chord's release.
export const concertCuts=[
  [0,'strings'],[3,'pedal'],[6,'eye'],[8,'wide'],[11,'drums'],[14,'bass'],
  [16,'friend'],[20,'face'],[22,'rafters'],[24,'rhythm-split'],[28,'eye'],
  [30,'drums'],[32,'strike'],[35,'band-split'],[38,'encore'],
];
const extraLabels={
  friend:['Back on the steps, he turns to catch your eye','回到台阶上，他跟着重拍转头看你'],
  'rhythm-split':['Drums, bass and guitar in three angled panels','鼓、贝斯、吉他分成三格同时演奏'],
  'band-split':['Stage and audience answer in split screen','台上台下在斜切的两格里呼应'],
};
export function concertCut(time) {
  const beat=time/eighth;
  let index=0;
  while(index+1<concertCuts.length && concertCuts[index+1][0]<=beat) index++;
  return concertCuts[index];
}

export function createRockPerformance(stage,getCamera,screen,lang) {
  const layer=document.createElement('div'), frame=document.createElement('canvas');
  layer.className='rock-performance'; layer.hidden=true;
  frame.className='rock-performance-frame'; frame.setAttribute('role','img');
  const ctx=frame.getContext('2d',{alpha:false});
  layer.append(frame); stage.append(layer);
  const anchor=new Vector3(), sheets={live:new Image(),rhythm:new Image(),encore:new Image()};
  let shot='',lastPaint=-100,lastTap=-100,taps=0;
  function preload() {
    for(const [key,img] of Object.entries(sheets)) {
      if (!img.src) img.src=document.body.dataset.base+'assets/harbor/rock-'+key+'.webp'+(document.body.dataset.assetRevision||'');
    }
  }
  function hide() {
    layer.hidden=true; stage.classList.remove('rock-performing');
    shot=''; lastPaint=-100; lastTap=-100; taps=0;
    delete layer.dataset.encoreCamera;
  }
  function picture(name,x,y,w,h,zoom=1,drift=0) {
    let [sheet,cell,fx,fy]=plates[name];
    let img=sheets[sheet];
    if(!img.naturalWidth) {
      if(!sheets.live.naturalWidth) {ctx.drawImage(screen.material.map.image,x,y,w,h);return;}
      sheet='live'; cell=name==='strings'?0:1; img=sheets.live;
    }
    const cols=sheet==='live'?1:2, cw=img.naturalWidth/cols, ch=img.naturalHeight/2;
    const sw=Math.min(cw-4,(ch-4)*w/h)/zoom, sh=sw*h/w;
    const sx=(cell%cols)*cw+2+(cw-4-sw)*clamp(fx+drift);
    const sy=Math.floor(cell/cols)*ch+2+(ch-4-sh)*fy;
    ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
  }
  function polygon(points) {
    ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath();
  }
  function panel(name,topLeft,topRight,bottomRight,bottomLeft,H,zoom) {
    const pts=[[topLeft,0],[topRight,0],[bottomRight,H],[bottomLeft,H]];
    const x=Math.min(topLeft,bottomLeft),right=Math.max(topRight,bottomRight);
    ctx.save(); polygon(pts); ctx.clip();
    picture(name,x,0,right-x,H,zoom); ctx.restore();
    ctx.strokeStyle='#fff0cc'; ctx.lineWidth=Math.max(2,H*.008);
    ctx.beginPath(); ctx.moveTo(topLeft,0); ctx.lineTo(bottomLeft,H); ctx.stroke();
  }
  function compose(id,W,H,motion,reduced) {
    const zoom=reduced?1:1.025+motion*.095;
    if(id==='rhythm-split') {
      picture('drums',0,0,W*.43,H,zoom);
      panel('bass',W*.43,W*.77,W*.61,W*.27,H,zoom);
      panel('strings',W*.77,W,W,W*.61,H,zoom);
    } else if(id==='band-split') {
      picture('wide',0,0,W*.54,H,zoom);
      panel('strike',W*.54,W,W,W*.40,H,zoom);
    } else if(!reduced && (id==='rafters'||id==='pedal')) {
      const angle=id==='rafters'?(.5-motion)*.115:(motion-.5)*.046;
      ctx.save();ctx.translate(W/2,H/2);ctx.rotate(angle);
      const margin=Math.abs(Math.sin(angle))*Math.max(W,H)*.55;
      picture(id,-W/2-margin,-H/2-margin,W+2*margin,H+2*margin,1.06+.03*motion);
      ctx.restore();
    } else {
      picture(id==='friend'?'face':id,0,0,W,H,id==='wide' && !reduced?1.15-.13*motion:zoom,
        reduced?0:(motion-.5)*.22);
    }
  }
  // Wedges originate beyond the frame. Faces and hands stay clear in the centre.
  function ink(W,H,strength) {
    ctx.save();
    for(let i=0;i<24;i++) {
      const a=i/24*Math.PI*2+.14, reach=.80+.12*Math.sin(i*13.8);
      const dx=Math.cos(a)*W*.86,dy=Math.sin(a)*H*.89;
      const ox=W*.5+dx,oy=H*.48+dy;
      ctx.globalAlpha=strength*(i%3===0?.76:.38);
      ctx.fillStyle=i%3===0?'#ffe7ac':'#693147';
      polygon([[ox-dy*.017,oy+dx*.011],[ox+dy*.017,oy-dx*.011],
        [W*.5+dx*reach*.71,H*.48+dy*reach*.71]]);ctx.fill();
    }
    ctx.restore();
  }
  function foil(W,H,t) {
    ctx.save();
    for(let i=0;i<26;i++) {
      const x=W*((i*.381966+t*(.026+.006*(i%4)))%1);
      const y=H*((i*.618034+t*(.10+.021*(i%3)))%1);
      ctx.save(); ctx.translate(x,y);ctx.rotate(i+t*(1+i%3));
      ctx.globalAlpha=.42; ctx.fillStyle=['#ffe5a1','#ff81a7','#98d8dc'][i%3];
      ctx.fillRect(-H*.007,-H*.002,H*.014,H*.004);ctx.restore();
    }
    ctx.restore();
  }
  function stageLights(W,H,t) {
    ctx.save();ctx.globalCompositeOperation='screen';
    for(const side of [-1,1]){
      const x=W*(.5+side*.36),sweep=W*(.5+side*(.17+.16*Math.sin(t*2.3)));
      const wash=ctx.createLinearGradient(x,0,sweep,H*.94);
      wash.addColorStop(0,side<0?'rgba(255,160,89,.25)':'rgba(255,133,184,.21)');
      wash.addColorStop(1,'rgba(255,206,132,0)');
      ctx.fillStyle=wash;polygon([[x-W*.005,0],[x+W*.005,0],[sweep+W*.09,H],[sweep-W*.09,H]]);ctx.fill();
    }
    ctx.restore();
  }
  function update(time,reduced) {
    if(lastPaint>=0 && time>=lastPaint && time-lastPaint<1/30) return;
    lastPaint=time;
    if(layer.hidden){layer.hidden=false;stage.classList.add('rock-performing');}
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h) return;
    const dock=stage.querySelector('.field-dock');
    const room=Math.max(h*.34,h-Math.min(h*.46,dock?.offsetHeight||84)-22);
    const ratio=Math.max(1.1,Math.min(2.55,w/room));
    const width=Math.min(w,room*ratio),height=width/ratio;
    const resolution=Math.min(1.65,window.devicePixelRatio||1,1536/width);
    const W=Math.max(1,Math.round(width*resolution)),H=Math.max(1,Math.round(height*resolution));
    if(frame.width!==W||frame.height!==H){frame.width=W;frame.height=H;}
    screen.getWorldPosition(anchor).project(getCamera());
    const ox=(anchor.x+1)*w/2,oy=(1-anchor.y)*h/2;
    const reveal=ease(time/.61)*ease((clipSeconds-time)/.86);
    const scale=reduced?1:.055+.945*reveal;
    const x=reduced?w/2:ox+(w/2-ox)*reveal,y=reduced?room/2:oy+(room/2+5-oy)*reveal;
    frame.style.width=width+'px';frame.style.height=height+'px';
    frame.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+scale+')';
    const cover=reveal*(1-friendReaction(time));
    frame.style.opacity=String(cover);layer.style.backgroundColor='rgba(17,15,27,'+.89*cover+')';
    const [beat,id]=concertCut(time);
    if(shot!==id){
      shot=id;layer.dataset.shot=id;
      const label=extraLabels[id]||plates[id].slice(-2);
      frame.setAttribute('aria-label',label[lang==='zh'?1:0]);
    }
    const age=Math.max(0,time-beat*eighth), motion=ease(age/(eighth*3));
    compose(id,W,H,motion,reduced);
    if(!reduced) {
      if(id==='strike') ink(W,H,.95-.30*motion);
      if(id==='wide'||id==='band-split') {stageLights(W,H,time);foil(W,H,time);}
      // A brief diagonal wipe retains a slice of the previous camera at major downbeats.
      if((beat===8||beat===24||beat===32)&&age<.27){
        const edge=W*(1-ease(age/.27)), slant=W*.13;
        ctx.save();polygon([[0,0],[edge,0],[edge-slant,H],[0,H]]);ctx.clip();
        picture(beat===8?'eye':beat===24?'rafters':'drums',0,0,W,H,1.09);ctx.restore();
        ctx.strokeStyle='#ffd68f';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(edge,0);ctx.lineTo(edge-slant,H);ctx.stroke();
      }
    }
    const echo=clamp(1-(performance.now()/1000-lastTap)/.78);
    if(echo>0 && id!=='friend'){
      const angle=['drums','bass','rafters'][(taps-1)%3];
      layer.dataset.encoreCamera=angle;
      const span=reduced?.35:.43*ease(Math.min(echo*5,(1-echo)*12));
      if(span>.015) {
        const at=W*(1-span);panel(angle,at,W,W,at-W*.072,H,1.03);
        ctx.fillStyle='#ffbf6b';ctx.fillRect(W*.70,H-4,W*.30,4);
      }
    } else delete layer.dataset.encoreCamera;
  }
  return {preload,update,hide,illustration:sheets.live,
    tap(){lastTap=performance.now()/1000;taps++;},dispose(){hide();layer.remove();}};
}
