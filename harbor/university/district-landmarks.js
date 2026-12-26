import * as THREE from 'three';

function canvasMap(width,height,paint) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  paint(canvas.getContext('2d'),width,height);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

function dialTexture() {
  return canvasMap(256,256,ctx=>{
    ctx.translate(128,128);ctx.fillStyle='#363d38';ctx.fillRect(-128,-128,256,256);
    ctx.fillStyle='#f7e8c4';ctx.beginPath();ctx.arc(0,0,115,0,2*Math.PI);ctx.fill();
    ctx.strokeStyle='#9c814c';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,85,0,2*Math.PI);ctx.stroke();
    for(let i=0;i<60;i++) {
      ctx.save();ctx.rotate(i*Math.PI/30);ctx.fillStyle='#293f40';
      ctx.fillRect(i%5?-1.5:-4,-108,i%5?3:8,i%5?6:18);ctx.restore();
    }
    function hand(angle,length,width) {
      ctx.save();ctx.rotate(angle);ctx.fillStyle='#233a3c';ctx.beginPath();ctx.moveTo(-width*.6,11);
      ctx.lineTo(-width*.53,-length*.67);ctx.lineTo(0,-length);ctx.lineTo(width*.53,-length*.67);ctx.lineTo(width*.6,11);ctx.fill();ctx.restore();
    }
    hand(-.91,65,11);hand(1.02,87,7);
    ctx.fillStyle='#ae8648';ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();
  });
}

// An architectural clock has four independently readable faces. Its open bell
// frame and weather vane leave daylight visible through the top of the roof.
export function addClockLantern(kit,hall) {
  const clock=new THREE.Group(); clock.position.set(0,5.75,-1.72);hall.add(clock);
  const {box,cyl}=kit;
  const copper='#3f7368', edge='#83a593', brass='#b39353', stone='#ddcba8', shadow='#354a46';
  box(clock,0,.34,0,3.06,.72,2.91,stone);
  box(clock,0,.80,0,3.25,.23,3.14,copper);
  box(clock,0,1.87,0,2.62,2.06,2.62,stone);
  const face=new THREE.MeshStandardMaterial({map:dialTexture(),roughness:.72,emissive:'#3a3020',emissiveIntensity:.23});
  const disc=new THREE.CircleGeometry(.87,40);
  for(let i=0;i<4;i++) {
    const wall=new THREE.Group();wall.rotation.y=i*Math.PI/2;clock.add(wall);
    for(const x of [-1.20,1.20]) box(wall,x,1.9,1.34,.13,2.0,.11,'#b49670');
    const bezel=cyl(wall,0,1.88,1.36,.97,.97,.13,brass,40);bezel.rotation.x=Math.PI/2;
    const m=new THREE.Mesh(disc,face);m.position.set(0,1.88,1.44);wall.add(m);
  }
  box(clock,0,2.96,0,3.02,.23,3.02,copper);
  box(clock,0,3.10,0,2.71,.09,2.71,brass);
  for(const x of [-1.06,1.06]) for(const z of [-1.06,1.06]) {
    box(clock,x,3.61,z,.18,.97,.18,shadow);
    box(clock,x,3.21,z,.29,.10,.29,edge);
  }
  cyl(clock,0,3.55,0,.23,.43,.41,'#a68d55',16);
  cyl(clock,0,3.33,0,.44,.47,.075,brass,16);
  box(clock,0,4.12,0,2.77,.18,2.77,copper);
  const slope=cyl(clock,0,4.60,0,.46,2.05,.98,edge,4);slope.rotation.y=Math.PI/4;
  const spike=cyl(clock,0,5.46,0,.03,.46,.78,copper,4);spike.rotation.y=Math.PI/4;
  cyl(clock,0,6.02,0,.036,.036,.46,brass,8);
  box(clock,0,6.1,0,.81,.07,.055,brass);
  const vane=box(clock,.30,6.16,0,.22,.16,.046,brass);vane.rotation.z=-.28;
}

// One sheet of thin dyed paper for both rows. A rib catches the light
// just above each seam. The darker side of the fold stays visible after
// dark because the emission passes through the same paper.
let paper;
function lanternPaper(){
  if(paper)return paper;
  const size=192,data=new Uint8Array(size*size*4);
  let seed=723;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size*Math.PI*2,v=(y+.5)/size;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=12*(seed/4294967296-.5);
    const fold=Math.PI*2*18*v+.27*Math.sin(3*u+v*14)+.1*Math.cos(9*u-v*7);
    const rib=Math.cos(fold);
    const seam=Math.max(0,Math.cos(8*u+.1*Math.sin(12*v)))**48;
    const light=214+18*Math.sin(Math.PI*v)-37*Math.max(0,rib)**6+10*Math.sin(fold)-26*seam+grain;
    const j=(y*size+x)*4;
    data[j]=light;data[j+1]=light-4;data[j+2]=light-8;data[j+3]=255;
  }
  paper=new THREE.DataTexture(data,size,size);
  paper.wrapS=THREE.RepeatWrapping;paper.magFilter=THREE.LinearFilter;
  paper.minFilter=THREE.LinearMipmapLinearFilter;paper.generateMipmaps=true;
  paper.needsUpdate=true;
  return paper;
}

export function addLanternStreet(kit,shop) {
  const {cyl,beam}=kit, brass='#ae8749', charcoal='#423f39';
  const map=lanternPaper();
  const red=new THREE.MeshStandardMaterial({map,emissiveMap:map,color:'#d74827',emissive:'#e7521e',emissiveIntensity:.25,roughness:1});
  const apricot=new THREE.MeshStandardMaterial({map,emissiveMap:map,color:'#ffb349',emissive:'#f89a30',emissiveIntensity:.23,roughness:1});
  const lantern=new THREE.LatheGeometry([
    [.18,-.40],[.29,-.35],[.38,-.23],[.42,-.06],[.42,.10],[.36,.25],[.28,.35],[.18,.40]
  ].map(([x,y])=>new THREE.Vector2(x,y)),16);
  for(const [x,z,top] of [[-6.6,3.5,4.8],[6.6,3.5,4.8],[-6.6,1.15,5.55],[6.6,1.15,5.55]]) {
    cyl(shop,x,top/2,z,.066,.089,top,charcoal,9);
    cyl(shop,x,top+.07,z,.13,.13,.12,brass,12);
  }
  for(let row=0;row<2;row++) {
    function point(t) {return [-6.6+13.2*t,(row?5.59:4.85)-.85*4*t*(1-t),row?1.15:3.5];}
    for(let i=0;i<12;i++)beam(shop,point(i/12),point((i+1)/12),.026,charcoal);
    for(let i=0;i<(row?6:7);i++) {
      const [x,y,z]=point((i+1)/(row?7:8)), cy=y-.55;
      cyl(shop,x,y-.08,z,.02,.02,.16,charcoal,7);
      const m=new THREE.Mesh(lantern,(i+row)%3===1?apricot:red);
      m.position.set(x,cy,z);m.castShadow=m.receiveShadow=true;shop.add(m);
      for(const [dy,r] of [[-.385,.20],[-.23,.385],[.10,.425],[.38,.20]])
        cyl(shop,x,cy+dy,z,r,r,.034,dy===.38||dy===-.385?brass:'#a3492d',16);
      cyl(shop,x,cy-.48,z,.035,.055,.15,'#c88c3c',8);
    }
  }
}

function fishPrint() {
  return canvasMap(640,256,(ctx,w,h)=>{
    ctx.fillStyle='#254e65';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#5c949c';ctx.lineWidth=3;
    for(let row=0;row<3;row++) for(let i=-1;i<13;i++) for(const r of [11,19,27]){
      ctx.beginPath();ctx.arc(i*56+(row%2)*28,238-row*15,r,Math.PI,Math.PI*2);ctx.stroke();
    }
    ctx.fillStyle='#ead4a2';ctx.fillRect(0,14,w,5);ctx.fillRect(0,h-13,w,3);
    ctx.save();ctx.translate(312,115);ctx.rotate(-.14);
    ctx.beginPath();ctx.moveTo(-167,5);ctx.bezierCurveTo(-90,-69,25,-41,115,-3);
    ctx.bezierCurveTo(140,-27,165,-42,200,-48);ctx.quadraticCurveTo(185,-18,169,-3);
    ctx.quadraticCurveTo(196,3,207,24);ctx.quadraticCurveTo(159,23,118,9);
    ctx.bezierCurveTo(39,53,-73,64,-167,5);ctx.fill();
    ctx.fillStyle='#cb7752';ctx.beginPath();ctx.moveTo(-26,-31);ctx.quadraticCurveTo(20,-74,68,-49);
    ctx.lineTo(49,-26);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#47707a';ctx.lineWidth=3;
    for(let row=0;row<3;row++)for(let i=0;i<8-row;i++){
      ctx.beginPath();ctx.arc(-57+i*17+(row%2)*8,-17+row*13,10,-1.04,1.23);ctx.stroke();
    }
    ctx.beginPath();ctx.arc(-120,-3,27,-.88,.94);ctx.stroke();
    ctx.fillStyle='#203e50';ctx.beginPath();ctx.arc(-132,-2,5,0,2*Math.PI);ctx.fill();ctx.restore();
  });
}

// Open hoop, printed scales and forked pennants keep the outline readable
// from the road. The two eyes occupy opposite sides of the cylindrical cloth.
export function addCarpBanner(kit,shop) {
  const print=canvasMap(512,256,(ctx,w,h)=>{
    ctx.fillStyle='#cb6549';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#f5d39a';ctx.fillRect(0,0,19,h);ctx.fillRect(103,0,11,h);
    for(let j=-1;j<10;j++) for(let i=0;i<8;i++) {
      const x=135+43*i,y=29*j+(i%2)*14;
      ctx.strokeStyle=i%2?'#ffe3a5':'#804c43';ctx.lineWidth=3.3;
      ctx.beginPath();ctx.arc(x,y,21,-1.07,1.07);ctx.stroke();
    }
    for(const y of [64,192]) for(const [radius,col] of [[25,'#373d42'],[20,'#f5d79d'],[11,'#273b47'],[4,'#fff1cd']]) {
      ctx.fillStyle=col;ctx.beginPath();ctx.arc(radius===4?44:48,y,radius,0,Math.PI*2);ctx.fill();
    }
  });
  const cloth=new THREE.MeshStandardMaterial({map:print,side:THREE.DoubleSide,roughness:1});
  const p=[],uv=[],idx=[],geo=new THREE.BufferGeometry();
  const rings=14, sides=20;
  for(let i=0;i<=rings;i++) for(let j=0;j<=sides;j++) {
    const u=i/rings,v=j/sides,a=2*Math.PI*v;
    const r=.35+.19*Math.sin(Math.PI*u)-.25*u;
    p.push(.65+3.38*u,5.66+.28*Math.sin(u*4.4)+Math.cos(a)*r,-.83+.21*Math.sin(u*5.3)+Math.sin(a)*r*.85);
    uv.push(u,v);
    if(i<rings && j<sides) {const n=i*(sides+1)+j;idx.push(n,n+1,n+sides+2,n,n+sides+2,n+sides+1);}
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const fish=new THREE.Mesh(geo,cloth);fish.castShadow=fish.receiveShadow=true;shop.add(fish);
  kit.beam(shop,[.13,3.50,-.89],[.13,6.14,-.89],.064,'#475e61');
  for(const y of [5.31,6.01]) kit.beam(shop,[.13,6.03,-.89],[.65,y,-.83],.025,'#a67c55');
  for(const side of [-1,1]) {
    const fin=new THREE.BufferGeometry();
    const vertices=[4.00,5.46,-1.01,4.27,5.47+side*.17,-.97,4.92,5.53+side*.38,-.66,4.38,5.47+side*.07,-.90];
    fin.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));fin.setIndex([0,1,2,0,2,3]);fin.computeVertexNormals();
    const tail=new THREE.Mesh(fin,new THREE.MeshStandardMaterial({color:side===1?'#e8b66f':'#bf6551',side:THREE.DoubleSide}));
    tail.castShadow=true;shop.add(tail);
  }
}

export function addFishCurtain(kit,shop) {
  const z=1.94, left=-4.55, width=7.24, top=2.50;
  kit.beam(shop,[left-.17,top+.04,z],[left+width+.17,top+.04,z],.06,'#795d44');
  const print=fishPrint();print.wrapS=THREE.RepeatWrapping;print.repeat.x=2;
  const material=new THREE.MeshStandardMaterial({map:print,side:THREE.DoubleSide,roughness:1});
  for(let strip=0;strip<5;strip++){
    const g=new THREE.PlaneGeometry(1,1,8,5), pos=g.attributes.position, uv=g.attributes.uv;
    for(let i=0;i<pos.count;i++) {
      const u=uv.getX(i),v=uv.getY(i),globalU=(strip+u)/5;
      pos.setXYZ(i,left+width*globalU-.026*(u-.5),top-(1-v)*(.66+.065*Math.sin(Math.PI*u)),
        z+.065*Math.cos(6.283*u)+.13*(1-v)*Math.sin(globalU*9.8));
      uv.setXY(i,globalU,v);
    }
    g.computeVertexNormals();
    const panel=new THREE.Mesh(g,material);panel.castShadow=panel.receiveShadow=true;shop.add(panel);
  }
}
