import * as THREE from 'three';

// This is a compact practice ground on the open quad. Keep the two bends and
// both straights tangent at the same station on every lane, including the kerb.
const site={x:-28.5,z:-24.5};
const tangent=9.15, apron=10.81, inner=6.68, lane=.92, turfY=.058, trackY=.047;
const pitchX=11.65, pitchZ=4.91;
const steel='#35575b', frame='#ced3c9', chalk='#fffae8', enamel='#376e6c';

function outline(r) {
  const points=[];
  for (const side of [1,-1]) {
    for(let j=0;j<=72;j++){
      const a=Math.PI*(j/72-.5);
      points.push([side*(tangent+r*Math.cos(a)),side*r*Math.sin(a)]);
    }
  }
  return points;
}

function finish(grass) {
  const size=192, bytes=new Uint8Array(size*size*4);
  let seed=grass?117:362;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const idx=(x+y*size)*4;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=seed/4294967296;
    const blade=Math.sin(2*Math.PI*(x*17+y*3)/size)*Math.cos(2*Math.PI*x*19/size);
    const shade=grass ? (x<size/2?6:-6)+22*(grain-.5)+5*blade
      : 24*(grain-.5)+(grain>.97?16:grain<.08?-8:0);
    bytes[idx]=(grass?95:179)+shade;
    bytes[idx+1]=(grass?145:74)+shade;
    bytes[idx+2]=(grass?79:58)+shade;
    bytes[idx+3]=255;
  }
  const map=new THREE.DataTexture(bytes,size,size);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.setScalar(grass?3/pitchX:1/2.35);
  map.anisotropy=4; map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter; map.minFilter=THREE.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map,roughness:.95});
}

// One indexed mesh for the paint. The higher-contrast markings remain sharp
// when the camera is almost level with the runner. They never act as steps.
function paint(group) {
  const positions=[],colors=[],indices=[],tint=new THREE.Color();
  const y=trackY+.004;
  function panel(a,b,c,d,h,color=chalk) {
    const start=positions.length/3;
    tint.set(color);
    for (const [x,z] of [a,b,c,d]) {
      positions.push(x,h,z);colors.push(tint.r,tint.g,tint.b);
    }
    indices.push(start,start+2,start+1,start,start+3,start+2);
  }
  function bar(x,z,w,d,h=y,color) {
    panel([x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],h,color);
  }
  function band(r,width,color) {
    const a=outline(r-width/2), b=outline(r+width/2);
    for(let j=0;j<a.length;j++) {
      const k=(j+1)%a.length;
      panel(b[j],b[k],a[k],a[j],y,color);
    }
  }
  for(let i=0;i<=4;i++) band(inner+i*lane,.049);
  band(inner+lane*4+.125,.027,'#8a483e');
  band(inner-.100,.076,'#653e36');
  // Staggered starts and an exchange mark on each lane. Numerals use an
  // open stencil cut into the same geometry as the paint, without a font.
  const glyphs=['bc','abdeg','abcdg','bcfg'];
  const strokes={a:[0,-.254,.31,.074],b:[.128,-.126,.074,.265],c:[.128,.126,.074,.265],
    d:[0,.254,.31,.074],e:[-.128,.126,.074,.265],f:[-.128,-.126,.074,.265],g:[0,0,.31,.074]};
  bar(5.78,inner+2*lane,.088,4*lane);
  for(let i=0;i<4;i++) {
    const z=inner+lane*(i+.5);
    for(const key of glyphs[i]) {
      const [x0,z0,w,d]=strokes[key];
      bar(5.29+x0-(i?0:.125),z+z0,w,d);
    }
    bar(5.78-i*3.28,-z,.065,lane);
    for (const side of [1,-1]) {
      const x=side*(-6.3+i*.32);
      const v=side*z;
      bar(x,v,.10,.27,y,'#eac24a');
      bar(x+.12*side,v,.25,.065,y,'#eac24a');
    }
  }
  const h=turfY+.004;
  const line=(x,z,w,d)=>bar(x,z,w,d,h);
  function circle(cx,cz,r,width,from=0,to=2*Math.PI) {
    const p=(a,s)=>[cx+(r+s)*Math.cos(a),cz+(r+s)*Math.sin(a)];
    const n=Math.ceil((to-from)*Math.max(5,r*7));
    for(let i=0;i<n;i++) {
      const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;
      panel(p(a,width/2),p(b,width/2),p(b,-width/2),p(a,-width/2),h);
    }
  }
  circle(0,0,1.68,.064);circle(0,0,.068,.136);
  line(0,0,.066,2*pitchZ);
  for(const side of [-1,1]) {
    const x=side*pitchX;
    line(0,pitchZ*side,pitchX*2+.07,.07);
    line(x,0,.07,pitchZ*2);
    for (const [depth,width] of [[3.12,6.54],[1.23,4.32]]) {
      line(x-side*depth,0,.06,width);
      for (const d of [-1,1]) line(x-side*depth/2,d*width/2,depth,.06);
    }
    circle(x-side*2.40,0,.061,.122);
    const mid=side===1?Math.PI:0;
    circle(x-side*2.40,0,1.25,.057,mid-.951,mid+.951);
    for(const d of [-1,1]) {
      const a=Math.atan2(-d,-side);
      circle(x,d*pitchZ,.425,.056,a-Math.PI/4,a+Math.PI/4);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const marks=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }));
  marks.receiveShadow=true;
  marks.name='Track paint and five-a-side lines';group.add(marks);
}

function nets() {
  // Alpha-tested knots let the opposite touchline show through the goals.
  const size=32,data=new Uint8Array(size*size*4).fill(255);
  for(let v=0;v<size;v++) for(let u=0;u<size;u++) {
    if(u>=3 && v>=3) data[(u+size*v)*4+3]=0;
  }
  const map=new THREE.DataTexture(data,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({color:'#e5dfcb',map,alphaTest:.23,side:THREE.DoubleSide,roughness:1});
}

function goal(kit,g,side,net) {
  const {beam}=kit;
  const end=side*pitchX, top=turfY+1.92, half=1.68;
  const p=(u,y,z)=>[end+u*side,y,z];
  const positions=[],uv=[],indices=[];
  function fabric(a,b,c,d,cols,rows,back=false) {
    const i=positions.length/3;
    positions.push(...a,...b,...c,...d);
    // The back strut slopes inwards. Keep the side knots vertical instead
    // of stretching a rectangular net over the trapezoid.
    if (back) uv.push(0,0,cols,0,cols*.55/1.08,rows*.9,0,rows);
    else uv.push(0,0,cols,0,cols,rows,0,rows);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const front=z=>p(0,top,z), corner=z=>p(.55,top-.18,z), foot=z=>p(1.08,turfY+.02,z);
  for(const z of [-half,half]) {
    const base=p(0,turfY,z);
    beam(g,front(z),base,.056,chalk);
    beam(g,front(z),corner(z),.026,frame);
    beam(g,corner(z),foot(z),.026,frame);
    beam(g,foot(z),base,.028,frame);
    fabric(base,foot(z),corner(z),front(z),6,11,true);
  }
  beam(g,front(-half),front(half),.056,chalk);
  beam(g,foot(-half),foot(half),.024,frame);
  fabric(foot(-half),foot(half),corner(half),corner(-half),20,11);
  fabric(corner(-half),corner(half),front(half),front(-half),20,3);
  const cloth=new THREE.BufferGeometry();
  cloth.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  cloth.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  cloth.setIndex(indices);cloth.computeVertexNormals();
  const mesh=new THREE.Mesh(cloth,net);mesh.receiveShadow=true;g.add(mesh);
  kit.obstacles.push({x:site.x+end+side*.54,z:site.z,halfX:.59,halfZ:half+.055});
}

// Truncating each edge of an icosahedron gives the ball its dark pentagons
// and leather panels. It rests inside the net, out of the running line.
function football(g) {
  const shell=new THREE.IcosahedronGeometry(.158,0);
  const pos=shell.attributes.position,points=[],color=[],tone=new THREE.Color();
  function patch(a,b,c,paint) {
    tone.set(paint);
    for (const v of [a,b,c]) {
      points.push(v.x,v.y,v.z);
      color.push(tone.r,tone.g,tone.b);
    }
  }
  const edge=(a,b)=>a.clone().lerp(b,1/3).setLength(.158);
  for(let i=0;i<pos.count;i+=3) {
    const v=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(pos,i+j));
    const center=v[0].clone().add(v[1]).add(v[2]).setLength(.159);
    for (let j=0;j<3;j++) {
      const a=v[j],b=v[(j+1)%3],c=v[(j+2)%3];
      const ab=edge(a,b),ac=edge(a,c);
      patch(a,ab,ac,'#2f4848');
      patch(center,ac,ab,chalk);
      patch(center,ab,edge(b,a),chalk);
    }
  }
  shell.dispose();
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geo.computeVertexNormals();
  const ball=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
  ball.castShadow=ball.receiveShadow=true;
  ball.position.set(pitchX+.83,turfY+.158,.74);
  g.add(ball);
}

function tribune(kit,g) {
  const {box,beam}=kit;
  // Three rows with cross-aisles and a central stair down to the straight.
  const front=-10.94;
  for(let i=0;i<3;i++) {
    const z=front-.40-i*.79, y=.26+i*.36;
    box(g,0,y/2,z,15.86,y,.79,'#b8aa95');
    box(g,0,y,z+.35,15.94,.055,.115,'#f5dfba');
    const stepBase=i===0?0:y-.36;
    box(g,0,stepBase+.087,z+.588,1.55,.174,.38,'#d9c9ae');
    for(const side of [-1,1]) for(let j=0;j<9;j++) {
      const x=side*(1.28+j*.73);
      const color=j===3||j===4 ? '#eee3be': j<3 ? '#3b7470':'#658c86';
      box(g,x,y+.151,z,.38,.27,.24,steel);
      box(g,x,y+.295,z,.60,.087,.47,color);
      box(g,x,y+.481,z-.226,.60,.402,.086,color).rotation.x=-.15;
    }
  }
  const top=3.32;
  for(const x of [-7.78,-4,0,4,7.78]) {
    box(g,x,top/2,-13.15,.137,top,.138,steel);
    beam(g,[x,top,-13.15],[x,top+.42,-10.43],.064,frame);
    beam(g,[x,top-.72,-13.15],[x,top+.268,-11.43],.046,steel);
  }
  for(const y of [1.53,1.91]) box(g,0,y,-13.15,15.68,.062,.07,frame);
  box(g,0,3.59,-11.93,16.40,.137,3.08,enamel).rotation.x=-.15;
  for(let i=-11;i<=11;i++) {
    box(g,i*.72,3.67,-11.93,.034,.038,3.09,'#638880').rotation.x=-.15;
  }
  box(g,0,3.753,-10.425,16.46,.22,.108,steel);
  box(g,0,3.844,-10.418,16.46,.053,.15,'#ead39f');
  for(const x of [-7.88,7.88]) {
    const a=[x,.94,front-.21], b=[x,1.92,-13.10];
    beam(g,a,b,.044,steel);
    beam(g,[x,.22,a[2]],a,.035,steel);
    beam(g,[x,.61,front-1.18],[x,1.43,front-1.18],.033,steel);
  }
  kit.obstacles.push({x:site.x,z:site.z+front-1.17,halfX:7.99,halfZ:1.24});
  kit.obstacles.push({x:site.x,z:site.z+front+.18,halfX:.775,halfZ:.19});
}

function floodlight(kit,g,x,z) {
  const {box,cylinder,beam}=kit;
  const fixture=kit.group(g);
  fixture.position.set(x,0,z); fixture.rotation.y=Math.atan2(-x,-z);
  cylinder(fixture,0,.15,0,.27,.33,.30,'#a69d8c',8);
  cylinder(fixture,0,3.96,0,.074,.122,7.56,'#7b8984',10);
  for (const y of [.40,.57,6.95]) cylinder(fixture,0,y,0,.14,.14,.08,steel,10);
  box(fixture,0,1.24,-.123,.28,.53,.17,steel);
  for(const x0 of [-.5,.5]) beam(fixture,[0,6.68,0],[x0,7.24,0],.034,steel);
  for(const h of [7.26,7.76]) {
    box(fixture,0,h,0,1.80,.085,.104,steel);
    for(const u of [-.655,-.22,.22,.655]) {
      box(fixture,u,h,.09,.39,.34,.24,'#5d7371').rotation.x=.38;
      box(fixture,u,h-.05,.205,.333,.266,.032,'#fff0ca').rotation.x=.38;
    }
  }
  kit.obstacles.push({x:site.x+x,z:site.z+z,halfX:.27,halfZ:.27});
}

function sideline(kit,g) {
  const {box,cylinder}=kit;
  const z=11.78;
  for(const x of [-7.65,-5.35]) {
    box(g,x,.232,z,.12,.464,.46,steel);
    box(g,x,.08,z,.237,.11,.57,steel);
  }
  for(const offset of [-.18,0,.18]) box(g,-6.5,.481,z+offset,3.16,.086,.16,'#a46c40');
  // A sports duffel and the water bottles left on the bench after practice.
  box(g,-7.38,.727,z,.74,.40,.42,steel);
  for(const x of [-7.61,-7.15]) box(g,x,.751,z,.066,.409,.435,'#ab8253');
  box(g,-7.38,.874,z-.223,.59,.047,.021,'#dfb571');
  for(let n=0;n<2;n++) {
    const x=-5.45+n*.22;
    cylinder(g,x,.69,z,.072,.083,.33,n?'#438585':'#deb14c',10);
    cylinder(g,x,.87,z,.061,.06,.04,chalk,10);
  }
  kit.obstacles.push({x:site.x-6.50,z:site.z+z,halfX:1.58,halfZ:.28});
  for(let i=0;i<3;i++) {
    const x=-4.16+i*.68;
    box(g,x,.045,z,.344,.09,.344,'#7f4d40');
    cylinder(g,x,.252,z,.034,.159,.36,'#e56d36',9);
    cylinder(g,x,.279,z,.077,.110,.085,chalk,9);
    kit.obstacles.push({x:site.x+x,z:site.z+z,halfX:.17,halfZ:.17});
  }
}

function southeastEntry(kit,g) {
  // Follow the curve of the outer kerb to the west sidewalk. The east end
  // slides just below the existing sidewalk, staying clear of the vehicle lane.
  const corner=z=>tangent+Math.sqrt(apron*apron-z*z);
  const z0=8.19,z1=10.13;
  const start=Array.from({length:13},(_,i)=>{
    const z=z0+(z1-z0)*i/12;
    return [corner(z)-.018,z];
  });
  const paving=kit.surfaces.pavers('#d3c2a9');
  kit.groundPolygon(g,[...start,[18.53,z1],[18.53,z0]],.042,paving);
  kit.groundPolygon(g,[[18.53,z0],[18.53,z1],[21.33,z1],[21.33,z0]],.078,paving);
  for (const z of [z0+.067,z1-.067]) {
    const x=corner(z);
    for (const [a,b,h] of [[x,18.53,.042],[18.53,21.33,.078]]) {
      kit.box(g,(a+b)/2,h+.005,z,b-a,.01,.124,'#a08e7b').castShadow=false;
    }
  }
}

export function addCampusTrack(kit) {
  const g=kit.group(kit.root);
  g.position.set(site.x,0,site.z);
  g.name='University athletics ground';
  kit.groundPolygon(g,outline(apron),.029,kit.surfaces.pavers('#d0c1ab'));
  kit.groundPolygon(g,outline(10.47),trackY,finish(false));
  kit.groundPolygon(g,outline(inner-.17),turfY,finish(true));
  southeastEntry(kit,g);
  paint(g);
  const net=nets();
  for(const side of [-1,1]) {
    goal(kit,g,side,net);
    for(const edge of [-1,1]) floodlight(kit,g,side*15.82,edge*11.41);
  }
  tribune(kit,g);
  football(g);
  sideline(kit,g);
}
