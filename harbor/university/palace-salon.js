import * as THREE from 'three';
import {batchStatic} from '../batch.js';

const vermilion='#8f352e', rosewood='#572d2d', gilt='#dfb36a', bronze='#886340', jade='#296662';

function paintedSurface(width,height,paint) {
  const sheet=document.createElement('canvas');
  sheet.width=width;sheet.height=height;
  paint(sheet.getContext('2d'),width,height);
  const texture=new THREE.CanvasTexture(sheet);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// The pattern is painted in one plane. The avatar and every piece of furniture
// share the same level stone floor, including at the doorway.
function jadePaving(ctx,w,h) {
  ctx.fillStyle='#859c91';ctx.fillRect(0,0,w,h);
  const slabs=['#dbe0cc','#e0e3d0','#cddbcf','#d1dfce','#e4e2cf'];
  const cols=8,rows=8,cw=w/cols,ch=h/rows;
  for(let row=0;row<rows;row++) for(let col=-1;col<cols;col++) {
    const x=(col+(row%2)*.5)*cw,y=row*ch;
    ctx.fillStyle=slabs[((col+2)*3+row*7)%slabs.length];
    ctx.fillRect(x+1,y+1,cw-2,ch-2);
    ctx.save();ctx.beginPath();ctx.rect(x+1,y+1,cw-2,ch-2);ctx.clip();
    ctx.strokeStyle='rgba(118,154,142,.21)';ctx.lineWidth=1.3;
    for(let n=0;n<3;n++){
      const k=(col+row+n+9)%6,sy=y+(n-k*.3)*ch*.53;
      ctx.beginPath();ctx.moveTo(x-3,sy);
      ctx.bezierCurveTo(x+cw*.34,sy+ch*.35,x+cw*.63,sy-ch*.08,x+cw+4,sy+ch*(.33+k*.08));ctx.stroke();
    }
    ctx.restore();
  }
  const inset=28;
  ctx.strokeStyle='#b08e58';ctx.lineWidth=6;ctx.strokeRect(inset,inset,w-2*inset,h-2*inset);
  ctx.strokeStyle='#517870';ctx.lineWidth=2;ctx.strokeRect(inset+6,inset+6,w-2*inset-12,h-2*inset-12);
}

function silkRug(ctx,w,h) {
  const gradient=ctx.createLinearGradient(0,0,w,h);
  gradient.addColorStop(0,'#782e35');gradient.addColorStop(.6,'#963f42');gradient.addColorStop(1,'#722f3a');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#d0a86b';
  for(const [inset,pen] of [[8,3],[18,1],[32,4],[41,1]]){
    ctx.lineWidth=pen;ctx.strokeRect(inset,inset,w-2*inset,h-2*inset);
  }
  // The corners turn back on themselves like the key fret on a lacquer tray.
  for(const [x,y,flipX,flipY] of [[0,0,1,1],[w,0,-1,1],[0,h,1,-1],[w,h,-1,-1]]){
    ctx.save();ctx.translate(x,y);ctx.scale(flipX,flipY);ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(32,92);ctx.lineTo(66,92);ctx.lineTo(66,65);ctx.lineTo(92,65);ctx.lineTo(92,32);ctx.stroke();
    ctx.restore();
  }
  ctx.translate(w*.5,h*.5);ctx.strokeStyle='#c9a06c';ctx.lineWidth=2;
  for(let i=0;i<8;i++){
    ctx.rotate(Math.PI/4);ctx.beginPath();ctx.moveTo(0,-13);
    ctx.bezierCurveTo(-23,-39,-14,-59,0,-74);
    ctx.bezierCurveTo(14,-59,23,-39,0,-13);ctx.stroke();
  }
  ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.stroke();
}

function silkWindow(ctx,w,h,westBay) {
  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#859c90');sky.addColorStop(.62,'#ead9af');sky.addColorStop(1,'#c9b68f');
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  for(const [base,depth,color] of [[.72,.18,'#a7c0ac'],[.82,.20,'#81a598'],[.94,.17,'#678d80']]){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,h);
    for(let i=0;i<=64;i++){
      const u=i/64,v=(westBay+u)*.5;
      const crest=(Math.sin(v*12+base*28)+.56*Math.sin(v*23+depth*40)+.24*Math.cos(v*49))/2;
      ctx.lineTo(w*u,h*(base-depth*crest));
    }
    ctx.lineTo(w,h);ctx.fill();
  }
  ctx.strokeStyle='#743e32';ctx.lineWidth=7;
  const head=h*.17,foot=h*.83;
  for(const y of [head,foot]) {ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  for(const x of [w*.25,w*.75]){
    ctx.beginPath();ctx.moveTo(x,head);ctx.lineTo(x,foot);ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle='#b58c62';
    ctx.beginPath();ctx.moveTo(x+3,head);ctx.lineTo(x+3,foot);ctx.stroke();
    ctx.lineWidth=7;ctx.strokeStyle='#743e32';
  }
  for(let i=0;i<=8;i++){
    const x=i*w/8;
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,head);
    ctx.moveTo(x,foot);ctx.lineTo(x,h);ctx.stroke();
    if(i<8) for(const [y,sign] of [[0,1],[h,-1]]){
      ctx.beginPath();ctx.moveTo(x,y+sign*head*.5);ctx.lineTo(x+w/16,y+sign*head);
      ctx.lineTo(x+w/8,y+sign*head*.5);ctx.stroke();
    }
  }
  ctx.lineWidth=10;ctx.strokeRect(5,5,w-10,h-10);
  ctx.strokeStyle='#deb775';ctx.lineWidth=3;ctx.strokeRect(12,12,w-24,h-24);
}

function moonWindowWall(root,silk,cube,piece,sources) {
  const wall=new THREE.Group();
  wall.name='Moon window · east wall';wall.position.set(.535,0,-1.695);
  wall.rotation.y=-Math.PI/2;root.add(wall);
  const carving=new THREE.Group();wall.add(carving);
  function plank(x,y,depth,width,height,thickness,color) {
    const part=piece(cube,color,x,y,depth,carving);
    part.scale.set(width,height,thickness);
    return part;
  }
  const span=5.47,cy=1.84;
  // The fixed wall is at x=.55, and the walkable face of its collider is x=.41.
  // Keep even the tips of the projecting window cornice behind that face.
  plank(0,1.83,0,span,3.28,.034,'#be9667');
  for(const [height,thickness,color] of [[.34,.24,'#375a53'],[.49,.055,gilt],[.62,.20,jade],
    [.746,.04,bronze],[.817,.088,rosewood],[.89,.042,gilt],
    [2.89,.085,rosewood],[2.98,.08,gilt],[3.09,.14,vermilion],[3.215,.084,jade],[3.32,.094,rosewood]]){
    plank(0,height,.048,span,thickness,.075,color);
  }
  for(const x of [-2.58,-1.28,1.28,2.58]){
    plank(x,1.90,.059,.088,2.04,.083,rosewood);
    plank(x,1.90,.106,.018,1.94,.011,gilt);
    plank(x,.69,.073,.16,.13,.069,bronze);
    plank(x,2.786,.066,.21,.082,.08,bronze);
    plank(x,2.86,.062,.34,.08,.077,rosewood);
  }
  for(const x of [-1.93,0,1.93]){
    const center=x===0,width=center?2.48:1.14;
    plank(x,.59,.076,width,.19,.025,'#60938a');
    plank(x,cy,.031,width,1.86,.026,center?'#46716c':'#d1b183');
  }
  // Each side light carries a dimensional lattice. As the viewpoint moves,
  // the amber panel remains behind the small shadows and gilded mortises.
  for(const cx of [-1.93,1.93]){
    for(const dx of [-.44,.44]){
      plank(cx+dx,cy,.075,.033,1.76,.043,rosewood);
      for(const dy of [-.77,.77]) plank(cx+dx,cy+dy,.101,.06,.06,.02,gilt);
    }
    for(const dy of [-.80,-.49,.49,.80]) plank(cx,cy+dy,.075,.89,.032,.043,rosewood);
    for(const y of [cy-.48,cy,cy+.48]){
      for(const side of [-1,1]) for(const top of [-1,1]){
        const bar=plank(cx+side*.107,y+top*.12,.076,.031,.32,.043,rosewood);
        bar.rotation.z=side*top*.72;
      }
      plank(cx,y,.074,.037,.042,.045,gilt);
    }
  }
  for(const side of [-1,1]) for(const up of [-1,1]){
    const x=side*1.065,y=cy+up*.76;
    plank(x,y,.073,.21,.024,.023,gilt);
    plank(x+side*.09,y-up*.09,.073,.024,.20,.023,gilt);
  }
  // Reuse the artwork's texture with a local circular UV crop. The cut fabric
  // and its inset gilt frame keep their separate depth in an oblique view.
  for(const [radius,tube,depth,color] of [[.923,.062,.047,rosewood],[.898,.033,.090,gilt],
    [.866,.021,.085,bronze],[.846,.010,.078,'#e3c58b']]){
    const torus=new THREE.TorusGeometry(radius,tube,8,80);
    sources.add(torus);
    piece(torus,color,0,cy,depth,carving);
  }
  batchStatic(carving);
  const disc=new THREE.CircleGeometry(.873,80),uv=disc.getAttribute('uv');
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,.658+(uv.getX(i)-.5)*.355,.51+(uv.getY(i)-.5)*.96);
  }
  const landscape=new THREE.Mesh(disc,new THREE.MeshBasicMaterial({map:silk,toneMapped:false}));
  landscape.name='Moon window · gilded river and distant hills';landscape.position.set(0,cy,.057);
  wall.add(landscape);
  return wall;
}

export function addPalaceSalon(root) {
  const timber=new THREE.Group();timber.name='Cloud study · joinery and lanterns';root.add(timber);
  const cube=new THREE.BoxGeometry(), materials=new Map(), sources=new Set([cube]);
  function piece(geo,color,x,y,z,parent=timber) {
    if(!materials.has(color)) {
      const metal=color===gilt || color===bronze;
      materials.set(color,new THREE.MeshStandardMaterial({
        color,roughness:metal ? .38 : .64,metalness:metal ? .18 : 0,
        ...(color==='#ffe3a2'?{emissive:'#dca550',emissiveIntensity:.48}:{}),
      }));
    }
    const mesh=new THREE.Mesh(geo,materials.get(color));
    mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function box(x,y,z,w,h,d,color) {
    const mesh=piece(cube,color,x,y,z);mesh.scale.set(w,h,d);return mesh;
  }
  function panel(name,texture,x,y,z,w,h,rotation,unlit=false) {
    const material=unlit?new THREE.MeshBasicMaterial({map:texture,toneMapped:false}):
      new THREE.MeshStandardMaterial({map:texture,roughness:.72});
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
    plane.name=name;plane.position.set(x,y,z);plane.rotation.y=rotation;plane.receiveShadow=!unlit;
    root.add(plane);return plane;
  }
  const floor=panel('Celadon paving',paintedSurface(768,768,jadePaving),-2.43,.185,-1.69,5.80,5.53,0);
  floor.rotation.x=-Math.PI/2;
  const rug=panel('Claret and gold silk rug',paintedSurface(512,640,silkRug),-2.39,.190,-1.06,2.13,2.75,0);
  rug.rotation.x=-Math.PI/2;

  // Leave the occupied aisle open. The raised gold and lacquer work is on the
  // rear and west walls, which stay in view when the camera lifts the roof.
  for(const [y,height,depth,color] of [[.38,.37,.045,jade],[.58,.045,.06,gilt],[.64,.07,.065,rosewood],
    [2.96,.14,.075,vermilion],[3.055,.035,.09,gilt],[3.14,.12,.09,jade]]){
    box(-2.42,y,-4.43+depth/2,5.78,height,depth,color);
    box(-5.31+depth/2,y,-1.69,depth,height,5.47,color);
  }
  for(const x of [-5.15,-4.73,.04,.34]){
    box(x,1.77,-4.385,.088,2.29,.062,vermilion);
    box(x,1.77,-4.346,.024,2.29,.016,gilt);
  }
  const muralWidth=4.48,muralHeight=muralWidth/2.70;
  const mx=-2.39,my=1.79;
  box(mx,my,-4.369,muralWidth+.19,muralHeight+.20,.11,rosewood);
  box(mx,my,-4.307,muralWidth+.145,muralHeight+.148,.032,gilt);
  box(mx,my,-4.284,muralWidth+.097,muralHeight+.101,.018,'#d2c09b');
  // Apply a single sRGB silk panel so the grain, highlights and embroidery
  // survive at close range. The frame and lamp polyhedra take the room light.
  const path=(document.body.dataset.base || './')+'assets/harbor/palace-cloud-silk.webp'+(document.body.dataset.assetRevision || '');
  const silk=new THREE.TextureLoader().load(path);silk.colorSpace=THREE.SRGBColorSpace;silk.anisotropy=4;
  panel('Gold-embroidered mountains and moon',silk,mx,my,-4.271,muralWidth,muralHeight,0,true);

  for(const [bay,z] of [-3.12,-.64].entries()){
    box(-5.278,1.88,z,.07,1.85,2.15,rosewood);
    box(-5.232,1.88,z,.025,1.77,2.08,gilt);
    const lattice=paintedSurface(512,400,(ctx,w,h)=>silkWindow(ctx,w,h,1-bay));
    panel('West silk lattice',lattice,-5.215,1.88,z,2.00,1.68,Math.PI/2,true);
  }
  const eastWall=moonWindowWall(root,silk,cube,piece,sources);

  function turned(x,y,z,rTop,rBottom,height,color) {
    const geo=new THREE.CylinderGeometry(rTop,rBottom,height,8);
    sources.add(geo);return piece(geo,color,x,y,z);
  }
  for(const x of [-4.96,.19]){
    const z=-4.12;
    box(x,2.79,-4.265,.055,.053,.34,bronze);
    turned(x,2.68,z,.020,.019,.22,gilt);
    turned(x,2.53,z,.068,.175,.13,bronze);
    turned(x,2.31,z,.148,.148,.32,'#ffe3a2');
    turned(x,2.10,z,.172,.078,.11,gilt);
    turned(x,1.99,z,.030,.022,.11,vermilion);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(x+Math.sin(a)*.146,2.31,z+Math.cos(a)*.146,.013,.33,.013,bronze);
    }
  }
  batchStatic(timber);
  for(const geometry of sources) geometry.dispose();
  for(const material of materials.values()) material.dispose();
  return eastWall;
}
