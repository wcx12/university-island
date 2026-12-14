import * as THREE from 'three';
import {coatedSurface} from './building-finishes.js';
import {brickBox} from './academic-masonry.js';

// The three exhibition panels share one printed sheet and one material.
// The artwork depicts the methods; it does not plot experimental results.
function exhibitPrints(shop) {
  const sheet=document.createElement('canvas');
  sheet.width=1024; sheet.height=256;
  const c=sheet.getContext('2d');
  function text(label,x,y,size,color) {
    c.fillStyle=color;
    c.font='600 '+size+'px Arial, sans-serif';
    c.fillText(label,x,y);
  }
  function line(points,color,width=2) {
    c.beginPath();
    points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  c.save(); c.scale(1,200/256);
  c.fillStyle='#1b3840'; c.fillRect(0,0,512,256);
  text('FusionTrack',24,49,36,'#fff0ce');
  for(let x=24;x<500;x+=29) line([[x,72],[x,231]],'#315057',1);
  for(let y=72;y<234;y+=26) line([[24,y],[488,y]],'#315057',1);
  const track=[[33,204],[81,191],[122,162],[158,130],[205,141],[248,179],
    [291,177],[333,137],[373,122],[419,130],[483,90]];
  // Gaps in the two sources, with a continuous fused trajectory in between.
  for (const [row,color,missing] of [[-1,'#ffae6c',4],[1,'#79c9ba',8],[0,'#f6e8c7',-1]]) {
    const path=track.map(([x,y],i)=>[x,y+row*(12+4*Math.sin(i))]);
    for(let i=1;i<path.length;i++) if(i!==missing) line([path[i-1],path[i]],color,row ? 2 : 3);
    if(row) path.forEach(([x,y],i)=>{
      if(i%2===0) {c.fillStyle=color; c.fillRect(x-2,y-2,5,5);}
    });
  }
  c.restore();
  c.fillStyle='#294c50'; c.fillRect(0,202,512,54);
  c.fillStyle='#f5dfb3'; c.textAlign='center';
  c.font='600 38px "Microsoft YaHei", "PingFang SC", sans-serif';
  c.fillText('研 究 工 作 室',256,243); c.textAlign='start';

  c.fillStyle='#e4dcc7'; c.fillRect(512,0,256,256);
  text('TF-VPR',525,39,30,'#213e43');
  c.fillStyle='#293c3e'; c.fillRect(523,59,232,165);
  // Two offset views of the island library and its octagonal lantern.
  for(let j=0;j<2;j++) {
    const left=529+j*113, tx=left+(j?62:37);
    c.save(); c.beginPath(); c.rect(left,69,104,144); c.clip();
    c.fillStyle=j?'#d5b88f':'#aac3bf'; c.fillRect(left,69,104,144);
    c.fillStyle='#738a79'; c.fillRect(left,178,104,41);
    c.fillStyle='#b27459'; c.fillRect(left-3,131,124,58);
    c.fillStyle='#8b574d'; c.fillRect(left+73,128,32,63);
    c.fillStyle='#4c7167'; c.beginPath(); c.moveTo(left-9,136); c.lineTo(left+15,116);
    c.lineTo(left+85,113); c.lineTo(left+119,134); c.fill();
    c.fillStyle='#bb926f'; c.fillRect(tx-11,112,22,70);
    c.fillStyle='#f1d8a5'; c.fillRect(tx-9,92,18,21);
    c.fillStyle='#527467'; c.beginPath(); c.moveTo(tx-13,94); c.lineTo(tx,81);
    c.lineTo(tx+13,94); c.closePath(); c.fill();
    for(const wx of [13,26,51,69,84]) {
      c.fillStyle='#3e6262'; c.fillRect(left+wx,149,6,22);
    }
    c.restore();
    c.strokeStyle='#f8c277'; c.lineWidth=2; c.strokeRect(tx-13,83,27,34);
  }
  c.fillStyle='#f5ddae';
  for(let x=528;x<749;x+=13) c.fillRect(x,62,6,3);

  c.fillStyle='#e7dfd7'; c.fillRect(768,0,256,256);
  text('Synergistic',780,32,24,'#513e52');
  text('Learning',780,59,24,'#513e52');
  for(let j=0;j<2;j++) {
    const x=781+j*117;
    c.fillStyle='#ffefe2'; c.fillRect(x,80,108,143);
    c.save(); c.beginPath(); c.rect(x+4,84,100,135); c.clip();
    c.fillStyle='#d4a9b6'; c.fillRect(x+4,84,100,135);
    c.translate(x+54,151); c.rotate(j*.44);
    for(let k=0;k<105;k++) {
      const a=k*2.399, r=Math.sqrt(k)*8.0;
      const cx=r*Math.cos(a), cy=r*Math.sin(a);
      c.beginPath(); c.ellipse(cx,cy,6+k%4,4+k%3,.35*Math.sin(k),0,2*Math.PI);
      c.fillStyle=k%4?'#b7809c':'#ce92a7'; c.fill();
      c.beginPath(); c.ellipse(cx-1,cy,2.2,1.7,0,0,2*Math.PI);
      c.fillStyle='#795e83'; c.fill();
    }
    c.restore();
  }
  const texture=new THREE.CanvasTexture(sheet);
  texture.colorSpace=THREE.SRGBColorSpace; texture.anisotropy=4;
  const material=new THREE.MeshBasicMaterial({map:texture});
  function mount(x,y,z,width,height,column,span,top=0,rows=256) {
    const g=new THREE.PlaneGeometry(width,height), uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++) {
      uv.setXY(i,(column+.5+uv.getX(i)*(span-1))/sheet.width,1-(top+.5+(1-uv.getY(i))*(rows-1))/sheet.height);
    }
    const mesh=new THREE.Mesh(g,material);
    mesh.position.set(x,y,z); shop.add(mesh);
  }
  mount(0,2.78,-1.00,5.18,2.40,0,512,0,200);
  mount(0,4.73,-.024,4.44,.54,0,512,202,54);
  mount(-4.80,2.38,-.63,2.45,1.81,512,256);
  mount(4.80,2.38,-.63,2.45,1.81,768,256);
}

// The low sawtooth hall keeps the street-facing exhibits at eye level. A
// three-storey lab behind it sits between the roof lights and the two ginkgos.
function laboratoryWing(kit,plot) {
  const {box,beam,cyl,block}=kit;
  // Preserve a planted strip behind the west stair. The forward edge meets
  // the exhibition hall at z=-4.20 and fixes both the mesh and the footprint.
  const shop=new THREE.Group(), depthScale=.8;
  shop.name='Studio · instrumentation labs';
  shop.scale.z=depthScale;
  shop.position.z=-4.2*(1-depthScale);
  plot.add(shop);
  const pine='#2b504e', sage='#57766e', stone='#d6c9b1', chalk='#ede4cc';
  const shade='#385457', copper='#c68a51', wood='#bd946d';
  const b=(...args)=>box(shop,...args);
  function glass(x,y,z,w,h,d,c) {
    b(x,y,z,w,h,d,c).material=coatedSurface(c,'glass');
  }
  b(.18,.17,-5.93,12.68,.34,3.46,'#ad9f89');
  block(plot,.18,-4.20-1.73*depthScale,6.34,1.73*depthScale);
  const levels=[.34,3.55,6.76];
  // Recess the rear ribbons and their projecting precast concrete lintels.
  // The east wall wraps the same window line around the lab corner.
  for(const [floor,y] of levels.entries()) {
    brickBox(shop,1.8,y+.38,-5.94,9.22,.76,3.14,true);
    b(1.8,y+2.97,-5.94,9.27,.48,3.18,stone);
    b(1.8,y+2.77,-7.61,9.47,.105,.54,chalk);
    b(6.47,y+2.77,-5.91,.49,.105,3.4,chalk);
    glass(1.87,y+1.74,-7.27,8.56,2.0,.11,floor===1?'#749693':'#668887');
    b(1.78,y+2.23,-7.37,8.71,.075,.09,pine);
    for(let j=0;j<9;j++) {
      const x=-2.47+j*1.065;
      if(j%4===0) brickBox(shop,x,y+1.73,-7.32,.38,2.05,.40,true);
      else b(x,y+1.74,-7.39,.068,2.02,.14,pine);
      if(j<8 && (j+floor)%3===0) b(x+.53,y+2.42,-7.35,1.01,.40,.038,'#b0ada0');
    }
    glass(6.21,y+1.73,-5.86,.085,2.02,2.86,'#6e9593');
    for(let j=0;j<7;j++) {
      b(6.40,y+1.74,-7.12+j*.42,.38,2.01,.075,j%3?sage:pine).rotation.y=-.36;
    }
    b(6.34,y+2.19,-5.92,.16,.067,2.95,pine);
    brickBox(shop,6.19,y+1.73,-4.54,.48,2.04,.38,true);
  }
  // A cutaway at the upper window shows a row of monitors and a camera
  // calibration target. It shares the exhibit hall's opaque static batches.
  b(1.72,3.60,-4.4,8.94,6.60,.19,shade);
  b(1.82,8.42,-6.62,8.66,1.99,.14,'#7f9288');
  b(1.75,7.65,-4.97,8.65,.12,.76,wood);
  for(let i=0;i<4;i++) {
    const x=-1.46+i*2.14;
    b(x,8.16,-5.00,.12,.98,.11,pine);
    b(x,8.29,-4.94,1.21,.79,.11,pine);
    if(i===3) {
      for(let u=0;u<6;u++) for(let v=0;v<4;v++) {
        if ((u+v)%2===0) b(x+(u-2.5)*.18,8.29+(v-1.5)*.18,-4.87,.18,.18,.03,chalk);
      }
    } else {
      b(x,8.29,-4.87,1.09,.66,.03,i===1?'#d0ac72':'#76b0a5');
      for(let line=0;line<3;line++) b(x-.10,8.44-line*.124,-4.848,.76-line*.16,.048,.022,chalk);
    }
    b(x,9.32,-5.18,1.68,.12,.23,sage);
    b(x,9.25,-5.18,1.58,.035,.18,'#ffe1a3');
    for(const side of [-1,1]) b(x+side*.56,9.45,-5.18,.037,.16,.033,pine);
  }
  for(let i=0;i<=8;i++) {
    const x=-2.53+i*1.07;
    b(x,8.5,-4.35,.08,2.02,.14,pine);
    if(i%2===0) b(x,8.52,-4.08,.10,2.05,.45,stone);
  }
  for(const y of [7.54,8.95]) b(1.76,y,-4.32,8.66,.08,.17,pine);
  glass(1.76,9.24,-4.42,8.63,.50,.07,'#719795');
  for(const y of [9.47,9.25,9.03]) b(1.8,y,-4.00,9.40,.061,.40,wood).rotation.x=.24;

  // The folded flights sit behind the frame of the taller western bay.
  // The two landings resolve to the floor levels, including on the roof.
  brickBox(shop,-2.8,5.40,-5.95,.24,10.12,3.14,true);
  brickBox(shop,-4.43,5.4,-7.35,3.14,10.12,.21,true);
  for(const [floor,y] of levels.entries()) {
    for(let flight=0;flight<2;flight++) {
      const direction=flight?-1:1, z=flight?-6.36:-5.20;
      const y0=y+flight*1.605, start=-4.43-direction*1.04;
      for(let n=0;n<8;n++) {
        const x=start+direction*(n+.5)*.26, top=y0+(n+1)*1.605/8;
        b(x,top-.051,z,.266,.102,.96,stone);
        if(n%3===1) b(x,top+.31,z+.43,.05,.62,.05,pine);
      }
      const edge=z+.43;
      beam(shop,[start,y0+.72,edge],[start+2.08*direction,y0+2.325,edge],.042,copper);
      beam(shop,[start,y0-.026,edge],[start+2.08*direction,y0+1.579,edge],.074,sage);
      b(start+direction*2.35,y0+1.54,-5.78,.54,.13,2.18,stone);
    }
    b(-4.45,y+3.14,-4.42,3.20,.17,.22,sage);
    b(-6.02,y+3.14,-5.91,.20,.17,3.20,sage);
    glass(-4.44,y+2.80,-4.49,3.08,.51,.09,floor===1?'#779e9a':'#698f8b');
  }
  for(let i=0;i<=4;i++) {
    b(-6.03+i*.79,5.36,-4.40,.084,10.08,.17,pine);
    if(i) b(-6.00,5.36,-4.40-i*.77,.17,10.08,.084,pine);
  }
  b(-4.43,10.52,-5.95,3.78,.20,3.80,chalk);
  b(-4.43,10.67,-5.95,3.60,.11,3.63,pine);
  b(1.83,10.01,-5.95,9.61,.16,3.59,chalk);
  b(1.83,10.12,-5.95,9.37,.065,3.40,sage);
  // Twin cooling units and a pipe spine, clearly legible in the map camera.
  for(const x of [3.29,4.92]) {
    b(x,10.44,-5.99,1.45,.58,1.43,'#aec0af');
    cyl(shop,x,10.75,-5.99,.56,.56,.075,pine,12);
    cyl(shop,x,10.81,-5.99,.13,.13,.07,stone,8);
    for(let i=0;i<3;i++) b(x,10.80,-5.99,1.06,.045,.071,sage).rotation.y=i*Math.PI/3;
    for(let i=0;i<3;i++) b(x,10.32+i*.13,-5.26,1.18,.056,.04,sage);
  }
  for(const z of [-5.78,-6.19]) {
    b(-.08,10.24,z,5.32,.13,.15,'#a9b5ae');
    b(-2.66,10.45,z,.15,.53,.15,'#a9b5ae');
  }
}

export function addStudio(kit) {
  const {plot,box,beam,cyl,block}=kit;
  const shop=plot('studio');
  const steel='#294c50', shadow='#374e50', zinc='#587d7b', pale='#e7dabe';
  const timber='#b88a5e', endGrain='#9d7154', brick='#aa745e', floor='#c8ac8e';
  kit.groundBox(shop,0,.12,-1.0,14.92,.24,7.06,'#b99f80');
  kit.groundBox(shop,0,.31,-1.03,14.51,.15,6.73,pale);
  kit.groundBox(shop,0,.48,-1.24,14.01,.22,5.93,floor);
  // The rear wall has a real bank of clerestory lights above its brick sill.
  box(shop,0,1.48,-4.01,14.04,1.81,.37,brick);
  box(shop,0,3.68,-4.08,13.84,2.53,.13,'#719698').material=coatedSurface('#719698','glass');
  box(shop,0,3.09,-4.00,13.82,.077,.12,steel);
  box(shop,0,2.40,-3.99,14.04,.14,.35,timber);
  for(let x=-6.84;x<6.86;x+=1.14) box(shop,x,3.68,-3.99,.072,2.53,.17,steel);
  box(shop,-5.5,1.93,-3.77,1.54,2.67,.16,shadow);
  box(shop,-5.52,1.89,-3.65,1.32,2.46,.12,'#688777');
  box(shop,-5.52,2.28,-3.57,1.01,.89,.055,'#355459');
  box(shop,-5.07,1.64,-3.52,.046,.24,.075,pale);
  for(const side of [-1,1]) {
    const x=side*6.79;
    box(shop,x,1.17,-2.67,.30,1.18,3.03,brick);
    box(shop,x,3.1,-2.89,.12,2.60,2.41,'#789e99');
    for(const z of [-3.94,-3.17,-2.38,-1.66]) box(shop,x,3.09,z,.21,2.62,.068,steel);
    box(shop,x,3.48,-2.87,.23,.078,2.57,steel);
    for(const z of [-3.96,-.23]) {
      box(shop,x,.72,z,.48,.26,.47,'#a19e89');
      box(shop,x,2.79,z,.222,3.96,.30,steel);
    }
    beam(shop,[x,3.82,-.23],[x-side*.90,4.68,-.23],.089,timber);
  }
  // Shorten the roof towards the street, revealing the exhibits from the
  // overhead camera. The exposed front truss carries the three north lights.
  box(shop,0,4.68,-.34,14.09,.21,.29,timber);
  box(shop,0,4.73,-4.02,14.19,.33,.35,timber);
  for(const x of [-4.65,0,4.65]) {
    const span=4.65,rise=1.72,west=x-span/2,east=x+span/2, grade=rise/span;
    const slope=Math.atan(grade), sheet=Math.hypot(span,rise);
    const roof=box(shop,x,5.66,-2.60,sheet+.08,.16,3.26,zinc);
    roof.rotation.z=slope;
    for(let n=0;n<7;n++) {
      const dx=(n+.42)*span/7;
      box(shop,west+dx,4.89+grade*dx,-2.60,.049,.066,3.27,'#78928c').rotation.z=slope;
    }
    box(shop,east,5.63,-2.61,.094,1.58,3.17,'#9fbdb4').material=coatedSurface('#9fbdb4','glass');
    for(const z of [-4.14,-3.38,-2.61,-1.83,-1.03]) box(shop,east+.053,5.62,z,.07,1.62,.064,steel);
    box(shop,east,6.50,-2.60,.22,.11,3.33,'#375956');
    box(shop,east,5.91,-2.61,.17,.061,3.16,zinc);
    for(const z of [-4.07,-.99,-.34]) {
      box(shop,x,5.57,z,sheet,.16,.14,z>-.40?timber:endGrain).rotation.z=slope;
      box(shop,east,5.57,z,.14,rise,.14,timber);
    }
    box(shop,x,4.77,-.97,span,.16,.13,timber);
    beam(shop,[east-.08,4.77,-.34],[x+.38,5.73,-.34],.054,steel);
    beam(shop,[x+.38,4.78,-.34],[x+.38,5.74,-.34],.040,steel);
    // A linear pendant hangs below the visible truss, not in the player's aisle.
    for(const dx of [-.72,.72]) box(shop,x+dx,4.37,-.75,.027,.56,.027,steel);
    box(shop,x,4.06,-.75,1.70,.085,.17,steel);
    box(shop,x,4.005,-.75,1.60,.035,.14,'#f2d7a4');
  }
  box(shop,0,4.73,-.12,4.67,.73,.16,steel);

  // Raised plinths and separate worktops keep the TF-VPR camera at its
  // existing height and leave the entire front edge clear for the visitor.
  for(const x of [-4.8,0,4.8]) {
    const center=x===0, w=center?6.06:2.97, top=center?1.50:1.30;
    box(shop,x,.69,-.24,w-.22,.22,1.45,steel);
    box(shop,x,(top+.78)/2,-.24,w-.12,top-.78,1.57,x===0?'#547573':timber);
    box(shop,x,top,-.22,w,.16,1.87,pale);
    for(const dx of [-w*.31,0,w*.31]) box(shop,x+dx,top-.20,.556,.34,.035,.035,steel);
    const boardHeight=center?2.57:2.00, boardWidth=center?5.36:2.64;
    const y=center?2.78:2.38,z=center?-1.12:-.75;
    box(shop,x,y,z,boardWidth,boardHeight,.215,steel);
    box(shop,x,y-boardHeight/2+.01,z+.03,boardWidth+.09,.11,.29,endGrain);
  }
  exhibitPrints(shop);

  // A slide resting on the microscope stage belongs to the medical image bay.
  const mx=5.32,mz=.16;
  box(shop,mx,1.43,mz,.66,.086,.46,steel);
  beam(shop,[mx+.22,1.47,mz-.07],[mx+.22,1.99,mz-.17],.072,'#c4b18c');
  beam(shop,[mx+.22,1.99,mz-.17],[mx-.04,2.16,mz-.09],.075,pale);
  box(shop,mx+.02,1.68,mz+.02,.42,.044,.32,steel);
  box(shop,mx,1.708,mz+.02,.215,.014,.090,'#b2c5be');
  cyl(shop,mx-.04,1.98,mz-.04,.052,.045,.22,steel,8);
  beam(shop,[mx-.04,2.11,mz-.09],[mx-.13,2.28,mz-.22],.050,shadow);
  block(shop,0,-1.83,7.02,2.42);
  block(shop,0,.63,3.05,.27);
  laboratoryWing(kit,shop);
}
