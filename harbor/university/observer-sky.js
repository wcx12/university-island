import * as THREE from 'three';
import {sunOffset,eveningSunOffset,nightMoonOffset,dawnSunOffset,hillsideLightMode} from './daylight.js';

// Each cloud is painted once onto a wraparound sky. Its lower shelf stays
// nearly flat and the lit lobes grow taller toward the centre of the bank.
function cloudBank(ctx,x,y,width,height,seed,evening,blueHour) {
  const light=ctx.createLinearGradient(0,y-height,0,y+height*.18);
  const colors=blueHour ? ['rgba(177,171,192,.55)','rgba(110,119,150,.48)','rgba(93,105,135,.38)'] :
    evening ? ['#ffe3c5','rgba(240,207,191,.78)','rgba(193,169,174,.62)'] :
      ['rgba(255,249,231,.85)','rgba(247,244,228,.78)','rgba(197,215,214,.60)'];
  light.addColorStop(0,colors[0]);light.addColorStop(.45,colors[1]);light.addColorStop(1,colors[2]);
  ctx.fillStyle=light;
  const left=x-width*.5, count=7;
  const widths=Array.from({length:count},(_,i)=>.55+Math.sin(seed+i*1.93)**2);
  const sum=widths.reduce((a,b)=>a+b,0);
  const crest=t=>Math.sin(t*Math.PI)**.74*(.43+.22*Math.sin(t*9+seed)+.12*Math.cos(t*17-seed));
  let a=0;
  ctx.beginPath();
  ctx.moveTo(left,y);
  for (let i=0;i<count;i++) {
    const b=Math.min(1,a+widths[i]/sum);
    const rise=height*(Math.sin((a+b)*Math.PI/2)**.67)*(.17+.64*Math.sin(i*2.1+seed)**2);
    const start=y-height*crest(a),end=y-height*crest(b),w=width*(b-a);
    ctx.bezierCurveTo(left+width*a+w*.22,start-rise,left+width*b-w*.25,end-rise*.85,left+width*b,end);
    a=b;
  }
  ctx.bezierCurveTo(x+width*.27,y+height*.16,x-width*.30,y+height*.08,left,y);
  ctx.fill();
}

function paintBedroomSky(ctx,w,h,mode) {
  const night=mode==='night';
  const stops=night
    ? [[0,'#091022'],[.24,'#152339'],[.38,'#24344c'],[.50,'#34435a'],[.68,'#1c293c'],[1,'#131c2b']]
    : [[0,'#647ea6'],[.20,'#8799bc'],[.36,'#abb4ca'],[.445,'#c8bdc4'],[.50,'#dbcec5'],[.65,'#b4b6b9'],[1,'#8c9ea7']];
  const sky=ctx.createLinearGradient(0,0,0,h);
  for(const [at,color] of stops) sky.addColorStop(at,color);
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);

  const body=night?nightMoonOffset:dawnSunOffset;
  const u=((Math.atan2(body.z,-body.x)/(2*Math.PI))%1+1)%1;
  const altitude=Math.atan2(body.y,Math.hypot(body.x,body.z));
  const cx=u*w,cy=h*(.5-altitude/Math.PI);
  if(night) {
    // Sample in solid angle so the equirectangular poles don't crowd with stars.
    let state=18207;
    const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    for(let i=0;i<650;i++) {
      const x=random()*w,angle=Math.asin(.028+.965*random()),y=h*(.5-angle/Math.PI);
      const radius=.28+.83*random()**3;
      const opacity=(.31+.51*random())*Math.min(1,angle/.31);
      ctx.fillStyle=`rgba(220,228,246,${opacity})`;
      ctx.beginPath();ctx.ellipse(x,y,radius*w/(2*h*Math.cos(angle)),radius,0,0,Math.PI*2);ctx.fill();
    }
  }

  // Place the daylight on its actual bearing. Seen from the other side of the
  // bedroom, the predawn horizon keeps its cooler mauve instead of turning orange.
  for(const shift of [-w,0,w]) {
    if(!night) {
      ctx.save();ctx.translate(cx+shift,.483*h);ctx.scale(w*.25,h*.135);
      const horizon=ctx.createRadialGradient(0,0,0,0,0,1);
      horizon.addColorStop(0,'rgba(255,190,134,.95)');horizon.addColorStop(.37,'rgba(255,193,159,.76)');
      horizon.addColorStop(.73,'rgba(246,183,173,.35)');horizon.addColorStop(1,'rgba(241,178,178,0)');
      ctx.fillStyle=horizon;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    ctx.save();ctx.translate(cx+shift,cy);ctx.scale(w/(2*h*Math.cos(altitude)),1);
    const rim=h*(night ? .089 : .156);
    const halo=ctx.createRadialGradient(0,0,0,0,0,rim);
    halo.addColorStop(0,night?'rgba(208,223,249,.84)':'rgba(255,238,196,.97)');
    halo.addColorStop(.16,night?'rgba(176,202,239,.29)':'rgba(255,216,166,.64)');
    halo.addColorStop(.51,night?'rgba(156,185,230,.09)':'rgba(255,196,153,.25)');
    halo.addColorStop(1,night?'rgba(150,187,242,0)':'rgba(255,190,152,0)');
    ctx.fillStyle=halo;ctx.fillRect(-rim,-rim,rim*2,rim*2);
    const radius=h*(night ? .0051 : .0058);
    ctx.fillStyle=night?'#dce5ee':'#fff2cf';ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);ctx.fill();
    if(night) {
      ctx.fillStyle='rgba(104,129,156,.35)';
      for(const [x,y,r] of [[-.28,-.26,.29],[.15,.32,.23],[-.33,.34,.13]]) {
        ctx.beginPath();ctx.arc(x*radius,y*radius,r*radius,0,2*Math.PI);ctx.fill();
      }
    } else {
      // Narrow, wind-stretched cloud filaments cross the bright part of the
      // horizon. Their tapered ends stay soft at the resolution of the sky map.
      for(const [x,y,length,rise] of [[-.12,.02,.13,.005],[-.04,.008,.08,.003],
        [.03,-.036,.09,.005],[.10,.054,.11,.003],[-.035,.061,.12,.004]]) {
        const start=x*w,end=(x+length)*w,base=y*h;
        const cirrus=ctx.createLinearGradient(start,0,end,0);
        cirrus.addColorStop(0,'rgba(255,227,211,0)');cirrus.addColorStop(.38,'rgba(255,227,211,.33)');
        cirrus.addColorStop(.72,'rgba(248,214,203,.21)');cirrus.addColorStop(1,'rgba(240,207,205,0)');
        ctx.fillStyle=cirrus;ctx.beginPath();ctx.moveTo(start,base);
        ctx.bezierCurveTo(start+.32*length*w,base-rise*h,end-.23*length*w,base-.68*rise*h,end,base-2*rise*h);
        ctx.bezierCurveTo(end-.24*length*w,base+.22*rise*h,start+.30*length*w,base+.28*rise*h,start,base);ctx.fill();
      }
    }
    ctx.restore();
  }
}

function paintSky(canvas,mode) {
  const blueHour=mode==='blue', evening=mode==='sunset';
  const w=canvas.width,h=canvas.height;
  const ctx=canvas.getContext('2d');
  if(mode==='night'||mode==='dawn') {paintBedroomSky(ctx,w,h,mode);return;}
  const gradient=ctx.createLinearGradient(0,0,0,h);
  const skyStops=blueHour
    ? [[0,'#192744'],[.23,'#344868'],[.38,'#68738d'],[.47,'#a096a8'],[.50,'#bba3a6'],[.61,'#807f91'],[1,'#626b83']]
    : evening
    ? [[0,'#657eaa'],[.22,'#91a7c6'],[.355,'#c1bbc7'],[.435,'#e1c5bf'],[.50,'#efcfb2'],[.63,'#bfada7'],[1,'#989ea8']]
    : [[0,'#719fbe'],[.26,'#94bdd3'],[.42,'#c4dce2'],[.50,'#e2e7dc'],[.62,'#b8d1c9'],[1,'#a3c8bf']];
  for (const [level,color] of skyStops) {
    gradient.addColorStop(level,color);
  }
  ctx.fillStyle=gradient; ctx.fillRect(0,0,w,h);
  // SphereGeometry progresses from -X toward +Z. Place the glow in the
  // same direction as the shadow-casting sun, even when the camera turns.
  const direction=evening || blueHour ? eveningSunOffset : sunOffset;
  const azimuth=Math.atan2(direction.z,-direction.x);
  const elevation=Math.atan2(direction.y,Math.hypot(direction.x,direction.z));
  const sunX=w*azimuth/(Math.PI*2), sunY=blueHour?h*.52:h*(.5-elevation/Math.PI);
  for (const shift of [-w,0,w]) {
    ctx.save();
    ctx.translate(sunX+shift,sunY);
    ctx.scale(w/(2*h*Math.cos(elevation)),1);
    const radius=h*(blueHour ? .19 : evening ? .29 : .18);
    const glow=ctx.createRadialGradient(0,0,0,0,0,radius);
    glow.addColorStop(0,blueHour?'rgba(234,172,167,.40)':'rgba(255,241,206,.87)');
    glow.addColorStop(.13,blueHour?'rgba(216,159,170,.30)':evening?'rgba(255,222,171,.70)':'rgba(255,238,204,.41)');
    glow.addColorStop(.48,blueHour?'rgba(196,153,176,.15)':evening?'rgba(255,208,153,.32)':'rgba(255,238,209,.16)');
    glow.addColorStop(1,'rgba(255,238,209,0)');
    ctx.fillStyle=glow; ctx.fillRect(-radius,-radius,radius*2,radius*2);
    if(!blueHour) {
      ctx.fillStyle='#fff5d9'; ctx.beginPath(); ctx.arc(0,0,h*(evening ? .006 : .004),0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }
  // Different heights and gaps leave open sky between groups when seen
  // through a street, instead of encircling the island with a cloud ring.
  const banks=[[.04,.416,.091,.023],[.112,.422,.038,.009],[.236,.373,.117,.037],
    [.318,.377,.043,.010],[.474,.447,.108,.020],[.578,.445,.062,.013],
    [.698,.398,.081,.026],[.770,.405,.034,.011],[.915,.354,.104,.031]];
  banks.forEach(([x,y,width,height],i)=>cloudBank(ctx,x*w,y*h,width*w,height*h,i*1.7,evening,blueHour));
}

export function createObserverSky(scene) {
  let dome, paintedMode;
  const haze=new THREE.Fog(0xe2e7dc,51,174);
  const eveningHaze=new THREE.Fog(0xefcfb2,43,165);
  const blueHaze=new THREE.Fog(0x9992a3,43,165);
  const nightHaze=new THREE.Fog(0x34435a,34,147),dawnHaze=new THREE.Fog(0xdbcec5,36,156);
  // The orthographic atlas sits 235 metres above its focus. Fade the far shore
  // gently while retaining the bedroom and nearby paths in the overview.
  const nightAtlas=new THREE.Fog(0x34435a,255,450),dawnAtlas=new THREE.Fog(0xdbcec5,258,470);
  const atlasBackground=scene.background;
  const atlasFog=scene.fog;
  return (eye,evening=false)=>{
    const mode=hillsideLightMode(scene,evening);
    const bedroomHaze=mode==='night'?nightHaze:mode==='dawn'?dawnHaze:null;
    scene.background=bedroomHaze?.color ?? (mode==='blue'?blueHaze.color:atlasBackground);
    if (!eye) {
      if (dome) dome.visible=false;
      scene.fog=mode==='night'?nightAtlas:mode==='dawn'?dawnAtlas:atlasFog;
      return;
    }
    if (!dome) {
      const canvas=document.createElement('canvas');
      canvas.width=2048; canvas.height=768;
      const texture=new THREE.CanvasTexture(canvas);
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.wrapS=THREE.RepeatWrapping;
      const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.BackSide,
        depthWrite:false,fog:false,toneMapped:false});
      dome=new THREE.Mesh(new THREE.SphereGeometry(305,48,24),material);
      dome.name='Campus sky at eye level';
      dome.raycast=()=>{};
      dome.renderOrder=100;
      scene.add(dome);
    }
    if (paintedMode!==mode) {
      const texture=dome.material.map;
      paintSky(texture.image,mode);
      texture.needsUpdate=true;
      paintedMode=mode;
    }
    dome.position.copy(eye);
    dome.visible=true;
    scene.fog=bedroomHaze ?? (mode==='blue'?blueHaze:mode==='sunset'?eveningHaze:haze);
  };
}
