// Four tree crowns share a small painted atlas and one material. Group
// the indexed geometry by map cell so the street camera can cull distant groves.
import * as THREE from 'three';

const TAU=2*Math.PI;
const styles={
  pine:     {low:0x214d45, mid:0x43765b, tip:0x99af7c},
  willow:   {low:0x446c5b, mid:0x80a16c, tip:0xb9c680},
  poplar:   {low:0x45694a, mid:0x82a25e, tip:0xc3ca7c},
  sycamore: {low:0x796541, mid:0xbda25d, tip:0xe3c77d},
};

function grain(seed) {
  return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function paintNeedles(g,tile){
  const rnd=grain(5417);
  g.save();g.translate(tile,0);
  g.beginPath();g.rect(0,0,tile,tile);g.clip();g.clearRect(0,0,tile,tile);
  g.translate(18,18);g.scale(.716,.716);
  const pen=(x,y,u,v,width,value)=>{
    const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)||1;
    const a=dy/d*width,b=-dx/d*width;
    g.fillStyle='rgb('+value+','+value+','+value+')';
    g.beginPath();g.moveTo(x-a,y-b);
    g.quadraticCurveTo(x+.61*dx-a*1.4,y+.49*dy-b*1.4,u,v);
    g.quadraticCurveTo(x+.54*dx+a,y+.56*dy+b,x+a,y+b);g.fill();
  };
  // A young shoot rises from each fork, with shorter pairs below it.
  for(let branch=0;branch<11;branch++){
    const f=branch/5-1;
    const ex=63+f*49,ey=14+31*f*f+13*rnd();
    const ox=64+f*11,oy=123-10*rnd();
    pen(ox,oy,ex,ey,4,141);
    for(let j=0;j<16;j++){
      const t=j/16;
      const x=ox+(ex-ox)*t,y=oy+(ey-oy)*t;
      for(const side of [-1,1]){
        const reach=(.7+rnd()*.43)*(1.23-.52*t);
        const fan=(9+rnd()*9)*reach;
        const p=Math.round(157+62*t+rnd()*36);
        pen(x,y,x+(side*fan+5*f)*.74,y-5-rnd()*12,2.7*reach,p);
        pen(x,y,x+(side*fan+3*f)*.84,y-7-rnd()*13,1.1*reach,Math.min(255,p+20));
      }
    }
  }
  g.restore();
}

function treeAtlas() {
  const tile=128, size=256;
  // A small, unlit greyscale pattern modulates the vertex-painted canopy.
  // Wrap marks around each tile and leave a gutter for mip filtering.
  const ctx=document.createElement('canvas');
  ctx.width=ctx.height=size;
  const g=ctx.getContext('2d'), rnd=grain(7021);
  g.fillStyle='#eeeeee'; g.fillRect(0,0,size,size);
  for (let tileNo=0;tileNo<4;tileNo++) {
    const ox=(tileNo%2)*tile, oy=(tileNo>>1)*tile;
    g.save();g.beginPath();g.rect(ox,oy,tile,tile);g.clip();
    for(let j=0;j<340;j++) {
      const x=rnd()*tile, y=rnd()*tile, dark=rnd()<.39;
      const width=tileNo===3?1+rnd()*2:3+rnd()*6.5;
      const length=tileNo===3?7+rnd()*22:tileNo===2?5+rnd()*9:3+rnd()*5;
      const dx=tileNo===0?width*.75:tileNo===1?-width*.5:width*.36;
      if(tileNo===1)continue; // preserve the painting sequence on the other tiles
      g.fillStyle=dark?'rgba(102,102,102,.26)':'rgba(255,255,255,.58)';
      const across=x+width*2>tile?[x,x-tile]:[x];
      const down=y+length>tile?[y,y-tile]:[y];
      for (const u of across) for(const v of down) {
        g.beginPath();g.moveTo(ox+u,oy+v);
        g.quadraticCurveTo(ox+u+width+dx,oy+v+length*.28,ox+u+dx,oy+v+length);
        g.quadraticCurveTo(ox+u-width*.35+dx,oy+v+length*.5,ox+u,oy+v);g.fill();
      }
    }
    g.restore();
  }
  paintNeedles(g,tile);
  const map=new THREE.CanvasTexture(ctx);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  return map;
}

function makeTree(kind,seed,distant) {
  const sprays=grain(seed+501), plumeNormals=[];
  const rnd=grain(seed), pos=[], uv=[], cols=[], idx=[], seams=[];
  const style=styles[kind], low=new THREE.Color(style.low), mid=new THREE.Color(style.mid), tip=new THREE.Color(style.tip);
  const bark=new THREE.Color(kind==='sycamore'?0x937b64:0x765e4c), woodLight=new THREE.Color(0xc3af86);
  const color=new THREE.Color();
  function vertex(x,y,z,c,u,v,tile) {
    pos.push(x,y,z); cols.push(c.r,c.g,c.b);
    const margin=tile===1?.114:.022,span=1-2*margin;
    uv.push(((tile%2)+margin+span*u)*.5,1-((tile>>1)+margin+span*v)*.5);
  }
  function connect(start,sides,levels) {
    for(let i=0;i<levels;i++) {
      const first=start+i*(sides+1);
      seams.push([first,first+sides]);
    }
    for(let l=1;l<levels;l++) for(let j=0;j<sides;j++) {
      const k=start+(l-1)*(sides+1)+j, n=k+sides+1;
      idx.push(k,n,k+1,k+1,n,n+1);
    }
  }
  function branch(points) {
    const n=distant?3:5,start=pos.length/3, yaw=rnd()*TAU;
    if(distant && points[0][1]>.38) return;
    const up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3(),rim=new THREE.Vector3();
    const rotation=new THREE.Quaternion();
    for(const [k,[x,y,z,r]] of points.entries()){
      // Cut each ring perpendicular to the branch. A horizontal ring
      // becomes a hairline on the low, almost horizontal lower whorls.
      const prev=points[Math.max(0,k-1)],next=points[Math.min(k+1,points.length-1)];
      axis.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize();
      rotation.setFromUnitVectors(up,axis);
      for(let j=0;j<=n;j++){
        const a=yaw+j/n*TAU;
        const radius=r*(1+.08*Math.sin(3*a+k*.4));
        rim.set(Math.cos(a)*radius,0,Math.sin(a)*radius);
        if(points[0][1]>0 || k)rim.applyQuaternion(rotation);
        color.copy(bark).lerp(woodLight,.17+.12*Math.sin(a)+.13*k/(points.length-1));
        if(y===0)color.multiplyScalar(.69);
        vertex(x+rim.x,y+rim.y,z+rim.z,color,j/n,1-k/(points.length-1),3);
      }
    }
    connect(start,n,points.length);
  }
  // Ring radius and height define the outer volume. A common lobe profile
  // around the skirt gives hanging willows, needle fans and broad leaves
  // different outlines even at the scale of the full island.
  function crown(x,y,z,rx,h,rz,shape,levels,sides=7) {
    const start=pos.length/3, phase=rnd()*TAU;
    const radii=Array.from({length:sides},()=>.75+.45*rnd());
    const lobes=Array.from({length:sides},()=>rnd());
    const shade=.91+.13*rnd(), tile=shape==='willow'?2:0;
    const variationCount=sides;
    if(distant) {
      if(rx<.09) return;
      sides=5;
      levels=[levels[0],levels[2],levels.at(-1)];
    }else if(shape==='needles'){
      sides=5;
      levels=[[.055,.13],[.54,.42],[.05,.74]];
    }
    for(let k=0;k<levels.length;k++) for(let j=0;j<=sides;j++) {
      const i=Math.floor((j%sides)*variationCount/sides), [r,t]=levels[k], a=phase+TAU*(j%sides)/sides+.09*k;
      const pine=shape==='needles';
      const fringe=pine && k===1 ? -.16*lobes[i] : shape==='willow'&&k<=1 ? -.22*lobes[i] : 0;
      const f=t+fringe+(k&&k<levels.length-1 ? (lobes[i]-.5)*.23 : 0);
      const radius=r*radii[i]*(1+.12*Math.cos(i*4.3+k*2.1));
      const light=Math.min(1,Math.max(0,t*.95+.16*(lobes[i]-.3)));
      color.copy(low).lerp(mid,Math.min(1,.07+light*1.7)).lerp(tip,Math.max(0,(light-.5)*1.13));
      color.multiplyScalar(shade*(t<.33?.81:t>.78?1.12:1));
      const drift=(pine?.34:.19)*(t-.4);
      vertex(x+rx*(Math.cos(a)*radius+drift*Math.sin(phase)),y+h*f,
        z+rz*(Math.sin(a)*radius+drift*Math.cos(phase)),color,j/sides,1-t,tile);
    }
    connect(start,sides,levels.length);
    if(shape!=='needles'||distant)return;
    // A solid, shaded centre protects the silhouette from a bird's-eye view.
    // Nine overlapping sprays use the same triangle count as the old rings.
    // Each has an explicit canopy normal so the reverse face stays lit too.
    for(let j=0;j<9;j++){
      const a=phase+2.4*j,dx=Math.cos(a),dz=Math.sin(a);
      const reach=j<5?.93+.26*sprays():.44+.37*sprays();
      const rim=j<5?.41+.29*sprays():.88+.28*sprays();
      const span=.76+sprays()*.34,bend=(sprays()-.5)*.47;
      const base=pos.length/3;
      for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
        const across=span*(2*u-1)*(.52+.48*v),out=.02+v*reach;
        const yv=(j<5?.08:.19)+v*(rim+across*bend);
        const light=shade*(.86+v*(.20+sprays()*.18));
        color.copy(low).lerp(mid,.22+v*.65).lerp(tip,v*(j<5?.15:.39)).multiplyScalar(light);
        vertex(x+rx*(out*dx-across*dz),y+h*yv,z+rz*(out*dz+across*dx),color,u,1-v,1);
        plumeNormals.push([base+2*v+u,dx*(.64+.33*v)-dz*across*.67,.38+v*.61,dz*(.64+.33*v)+dx*across*.67]);
      }
      idx.push(base,base+2,base+1,base+1,base+2,base+3,base,base+1,base+2,base+1,base+3,base+2);
    }
  }
  const lean=(rnd()-.5)*.075, drift=(rnd()-.5)*.06;
  branch([[0,0,0,.058],[lean*.3,.16,0,.036],[lean,.44,drift,.030],[lean*1.4,.75,drift*.8,.009]]);
  const lobed=[[.03,0],[.85,.17],[1,.52],[.62,.84],[.035,1]];
  const tapered=[[.04,0],[.82,.24],[1,.56],[.52,.84],[.025,1]];
  const hanging=[[.035,0],[.63,.22],[1,.64],[.73,.88],[.035,1]];
  // Flattened, rising boughs with light on the tips. Use almost the same
  // number of faces as the former cones, but one more ring around the crown.
  const needles=[[.04,.16],[.75,.22],[1,.53],[.51,.77],[.03,.94]];
  const yaw=rnd()*TAU;
  if(kind==='pine') {
    // The whorls extend in different directions. Dark gaps expose the leader.
    for(let j=0;j<5;j++) {
      const a=yaw+j*2.4, y=.32+j*.094, reach=.177-j*.014;
      const dx=Math.cos(a)*reach, dz=Math.sin(a)*reach;
      branch([[lean*.8,y,drift*.8,.016],[dx*.65,y+.034,dz*.65,.012],[dx,y+.088,dz,.006]]);
      const w=.219-j*.013;
      crown(dx,y+.011,dz,w*1.24,.236-j*.012,w,'needles',needles,7);
    }
    crown(lean*1.3,.67,drift,.182,.353,.186,'needles',needles,7);
  } else if(kind==='poplar') {
    for(let j=0;j<3;j++) {
      const a=yaw+j*2.3, dx=.108*Math.cos(a), dz=.108*Math.sin(a), y=.33+j*.095;
      branch([[lean*.7,y-.11,drift*.55,.018],[dx,y+.09,dz,.009]]);
      crown(dx,y,dz,.124,.46,.111,'broad',tapered);
    }
    crown(lean*1.4,.55,drift,.145,.51,.13,'broad',tapered);
  } else {
    const willow=kind==='willow', count=4;
    for(let j=0;j<count;j++) {
      const a=yaw+j*TAU/count+.45*(rnd()-.5), reach=.15+.06*rnd();
      const dx=Math.cos(a)*reach, dz=Math.sin(a)*reach, top=.62+.13*rnd();
      branch([[lean*.7,.26,drift*.6,.023],[dx*.64,.44,dz*.68,.016],[dx,top,dz,.009]]);
      const width=willow?.173:.212;
      crown(dx,willow?.37+.06*rnd():top-.16,dz,width,willow?.48: .40,width*(.82+.21*rnd()),
        willow?'willow':'broad',willow?hanging:lobed);
      if(willow) {
        // Willow curtains overhang the branching crown in uneven strands.
        crown(dx*1.53,.285+.093*rnd(),dz*1.53,.077,.40,.073,'willow',hanging,5);
        for(const side of [-1,1]) {
          const ex=dx*1.63-side*dz*.28, ez=dz*1.63+side*dx*.28;
          crown(ex,.245+.12*rnd(),ez,.034,.28,.028,'willow',hanging,4);
        }
      } else if(j%2===0) {
        crown(dx*1.56,top-.18,dz*1.56,.132,.22,.12,'broad',lobed,5);
      }
    }
    crown(lean*1.4,.62,drift,willow?.232:.224,.39,.213,'broad',lobed);
  }
  const geo=new THREE.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  // UV seams duplicate the first vertex of each ring. Weld their normals,
  // retaining separate UVs for a clean silhouette under grazing light.
  const ns=geo.attributes.normal, n=new THREE.Vector3();
  for(const [i,x,y,z] of plumeNormals){
    n.set(x,y,z).normalize();
    ns.setXYZ(i,n.x,n.y,n.z);
  }
  for(const [first,last] of seams) {
    n.set(ns.getX(first)+ns.getX(last),ns.getY(first)+ns.getY(last),ns.getZ(first)+ns.getZ(last)).normalize();
    ns.setXYZ(first,n.x,n.y,n.z); ns.setXYZ(last,n.x,n.y,n.z);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  return geo;
}

export function createCampusTrees(scene) {
  const material=new THREE.MeshStandardMaterial({map:treeAtlas(),vertexColors:true,roughness:.98,alphaTest:.5});
  const samples=new Map(), cells=new Map();
  function add(x,y,z,h,kind,angle=0) {
    const species=kind==='maple'?'sycamore':kind;
    const noise=Math.abs(Math.sin(x*7.23+z*.51)*971.814)%1;
    const variant=Math.floor(noise*7), key=species+variant;
    if(!samples.has(key)) samples.set(key,[false,true].map(distant=>makeTree(species,2197+variant*713,distant)));
    const geometry=samples.get(key), id=Math.floor(x/52)+','+Math.floor(z/52);
    if(!cells.has(id)) cells.set(id,[]);
    cells.get(id).push({geometry,x,y,z,h,angle:angle+noise*TAU,tint:.85+.24*noise});
  }
  function geometryFor(trees,level) {
    const total=trees.reduce((n,t)=>n+t.geometry[level].attributes.position.count,0);
    const count=trees.reduce((n,t)=>n+t.geometry[level].index.count,0);
    const positions=new Float32Array(total*3), normals=new Int8Array(total*3);
    const colors=new Uint8Array(total*3), uv=new Uint16Array(total*2);
    const indices=total>65535?new Uint32Array(count):new Uint16Array(count);
    let base=0, offset=0;
    for(const {geometry:levels,x,y,z,h,angle,tint} of trees) {
      const g=levels[level];
      const c=Math.cos(angle),s=Math.sin(angle),attrs=g.attributes;
      const p=attrs.position.array,n=attrs.normal.array,col=attrs.color.array,texture=attrs.uv.array;
      for(let i=0;i<p.length;i+=3) {
        const k=base*3+i;
        positions[k]=x+h*(p[i]*c+p[i+2]*s);positions[k+1]=y+h*p[i+1];positions[k+2]=z+h*(p[i+2]*c-p[i]*s);
        normals[k]=Math.round(127*(n[i]*c+n[i+2]*s)); normals[k+1]=Math.round(127*n[i+1]); normals[k+2]=Math.round(127*(n[i+2]*c-n[i]*s));
        for(let m=0;m<3;m++) colors[k+m]=Math.min(255,Math.round(255*col[i+m]*tint));
      }
      for(let i=0;i<texture.length;i++) uv[base*2+i]=Math.round(65535*texture[i]);
      for(const i of g.index.array) indices[offset++]=base+i;
      base+=attrs.position.count;
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3,true));
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2,true));
    geometry.computeBoundingSphere();
    return geometry;
  }
  const breeze={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=breeze;
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float sway=sin(breeze*1.34+position.z*.63+position.x*.32);
      transformed.x+=smoothstep(1.6,5.,position.y)*.046*sway;`);
  };
  function finish() {
    for(const trees of cells.values()) {
      const close=geometryFor(trees,0), far=geometryFor(trees,1);
      const mesh=new THREE.Mesh(far,material);
      mesh.name='Campus trees'; mesh.castShadow=mesh.receiveShadow=true;
      const grove=new THREE.LOD();
      grove.name='Campus grove';
      // Orthographic exploration zooms by changing the frustum, independently
      // of the camera's altitude. In the resident's eyes, use distance instead.
      const bounds=close.boundingSphere;
      grove.update=camera=>{
        const reach=mesh.geometry===close?72:64;
        const near=camera.isOrthographicCamera ? (camera.top-camera.bottom)/camera.zoom<reach :
          Math.hypot(camera.matrixWorld.elements[12]-bounds.center.x,camera.matrixWorld.elements[13]-bounds.center.y,
            camera.matrixWorld.elements[14]-bounds.center.z)-bounds.radius<reach;
        mesh.geometry=near?close:far;
      };
      grove.add(mesh);scene.add(grove);
    }
    for(const levels of samples.values()) for(const g of levels) g.dispose();
    samples.clear(); cells.clear();
  }
  return {add,finish,wind:t=>{breeze.value=t;}};
}
