import * as THREE from 'three';

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// One cutout is a whole branching spray. Each leaf has its own lobes, stem
// and lighter edge, which stay visible at pavement distance.
function leafSpray(maple) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rand = randomSequence(maple ? 194 : 39);
  const leaves = maple
    ? ['#dc4f2a','#ba4724','#ee7337','#ed8a3d','#cb5332','#df6739']
    : ['#f5bd39','#e6a72c','#ffda57','#f9cc49','#f4b740','#efd563'];
  function sprig(x,y,length,angle,depth) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const ex = x + length*dx, ey = y + length*dy;
    ctx.strokeStyle = depth > 1 ? '#7a5a31' : '#957137';
    ctx.lineWidth = depth+.65;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(ex,ey); ctx.stroke();
    if (depth) {
      sprig(ex,ey,length*.67,angle+.18*(rand()-.5),depth-1);
      for (const side of [-1,1])
        sprig(x+length*.68*dx,y+length*.68*dy,length*(.56+rand()*.15),angle+side*(.50+rand()*.39),depth-1);
    }
    if (depth > 1) return;
    for (let i=0;i<9;i++) {
      const t=rand(), side=i%2?1:-1, reach=5+rand()*9;
      ctx.save();
      ctx.translate(x+length*t*dx-side*dy*reach,y+length*t*dy+side*dx*reach);
      ctx.rotate(angle+Math.PI/2+side*(.34+rand()*.7));
      const size=.75+rand()*.52;
      ctx.scale(size,size);
      ctx.fillStyle=leaves[Math.floor(rand()*leaves.length)];
      ctx.beginPath(); ctx.moveTo(0,1);
      if (maple) {
        for(const [px,py] of [[-7,-3],[-4,-4],[-9,-9],[-4,-8],[-5,-14],[-1,-10],[0,-18],[3,-10],[7,-14],[5,-7],[10,-8],[6,-4],[8,-3]]) ctx.lineTo(px,py);
      } else {
        ctx.lineTo(-8,-9);
        ctx.bezierCurveTo(-12,-17,-3,-18,-1,-14);
        ctx.bezierCurveTo(2,-19,11,-17,10,-12);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(255,230,148,.48)'; ctx.lineWidth=.75;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-11); ctx.stroke();
      ctx.restore();
    }
  }
  for (const angle of [-2.0,-1.58,-1.13]) sprig(126,229,61,angle,3);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

const settings = [
  // Roadside trees frame the frontages. Trunks stay outside the paths to doors.
  [-2,-46,6.5],[20,-47,7.5],[1,-57.5,7.1],[8,-58.5,8.7],[16.5,-56.1,6.7],[-8,-34,7.5],[25.6,-32.4,6],
  [7.3,-31.4,6.3],[22.95,-30.3,7.2,1],[36.4,-39.2,6.3],[32.1,-51.6,7.2],
  [46,-36.3,7.3],[54.5,-38.1,6.7,1],[49.8,-54,6.6],[33,-54,6.4],
  [6.45,8.68,5.9],[20.55,6.3,6.1],[4.4,-2.1,6.2,1],[-12.5,3.5,5.8],
  [-12.6,-11.3,5.4],[-3.8,-26.3,6.5],[-17.1,-37.4,5.7],[-41.2,-38.7,6.2,1],
  [-48,-61,7.7],[-48,-70,6.8],[-40,-75,8.4],[-27,-71,7.5],[-25,-58,6.4],[-56,-47,6.8],
  [-44,-4,6.4],[-43,-8.8,7.9],[-24.2,-8.8,7],[-18,-8,6.1],[-62,42,7.8],[-81,44,7.3],
  [103,-46,7],[108,-53,8.1],[124,-52,7.2],[127,-40,6.3],
  [-130,77,6.4],[-126,72,7],[-110,72,6.9],[-105,80,6.5],[-5,77,7.4],[1,69,6.7],[16,72,7.1],
  [21.5,-66.1,6.6,1],[44.95,-72.2,4.85,1],[53.2,-69.4,6.1,1],[18,-76,6.5,1],[22,-85,7.8,1],[26,-92,8,1],[42,-92,7.6,1],[53,-91,8.3,1],[60,-85,6.5,1],
  [-94,42,7.3,1],[-100,29,6.7,1],[-83,24,6.5],[-58,18,6.3],[-48,-14,6.5],[0,-64,7.1],
];

function driftingLeaves(scene,trees) {
  const media=typeof window!=='undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const geometry=new THREE.BufferGeometry();
  const points=[0,-.12,0,-.082,.018,0,-.078,.078,.008,-.034,.093,.011,0,.067,.018,.049,.098,.009,.088,.063,0,.073,.012,0];
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7]);geometry.computeVertexNormals();
  const leaves=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1}),trees.length*2);
  leaves.name='Campus · drifting autumn leaves';leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // The sites span the island, so one cluster's moved bounds must not hide another.
  leaves.visible=false;leaves.frustumCulled=false;scene.add(leaves);
  // Reduced motion pauses the world clock. Hide the moving layer even when
  // a visitor switches the system preference while already on the island.
  const onMotionChange=()=>{if(media.matches) leaves.visible=false;};
  media?.addEventListener('change',onMotionChange);
  leaves.addEventListener('removed',()=>media?.removeEventListener('change',onMotionChange));
  const rand=randomSequence(1807),pose=new THREE.Object3D(),color=new THREE.Color();
  const specs=Array.from({length:leaves.count},(_,i)=>{
    const [x,z,h,maple]=trees[i>>1],a=rand()*Math.PI*2;
    leaves.setColorAt(i,color.set(maple?'#da6641':i%3?'#e6b546':'#ffcf63'));
    return {x:x+Math.cos(a)*h*.37,z:z+Math.sin(a)*h*.37,height:h*.72,
      duration:6+rand()*5,offset:rand(),size:.82+rand()*.44,a};
  });
  return elapsed=>{
    leaves.visible=!media?.matches;
    if(!leaves.visible) return;
    for(let i=0;i<specs.length;i++) {
      const s=specs[i],t=(s.offset+elapsed/s.duration)%1;
      pose.position.set(s.x+t*1.5+.28*Math.sin(t*12+s.a),.12+s.height*(1-t),s.z+.39*Math.cos(s.a+t*7));
      pose.rotation.set(.5*Math.sin(t*17+s.a),s.a+4*t,t*9);
      pose.scale.setScalar(s.size*Math.min(1,t*14,(1-t)*20));pose.updateMatrix();leaves.setMatrixAt(i,pose.matrix);
    }
    leaves.instanceMatrix.needsUpdate=true;
  };
}

export function addAutumnCampus(kit, occupy) {
  const sites=[];
  const materials=[false,true].map(maple=>new THREE.MeshStandardMaterial({
    map:leafSpray(maple),side:THREE.DoubleSide,alphaTest:.42,roughness:1,vertexColors:true,
    emissive:maple?'#ae5039':'#bb984e',emissiveIntensity:.38,
  }));
  const litterMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide});
  const up=new THREE.Vector3(0,1,0);
  for (const [index,[x,z,h,maple=0]] of settings.entries()) {
    if(!kit.isLand(x,z) || kit.roadDistance(x,z)<2.9) continue;
    sites.push([x,z,h,maple]);
    const rand=randomSequence(index*713+71);
    const tree=kit.group(kit.root);
    tree.position.set(x,0,z);
    occupy(x,z,h*.35);
    kit.obstacles.push({x,z,halfX:.24,halfZ:.24});
    const bark=maple?'#664e42':'#665641';
    const lean=(rand()-.5)*.4;
    kit.cylinder(tree,lean*.3,h*.20,0,h*.027,h*.043,h*.40,bark,9);
    kit.beam(tree,[lean*.3,h*.38,0],[lean,h*.65,h*.035],h*.024,bark);
    kit.beam(tree,[lean,h*.63,h*.035],[-lean,h*.88,h*.08],h*.014,bark);
    for(let j=0;j<3;j++) {
      const a=2.09*j+index, dx=Math.cos(a), dz=Math.sin(a);
      kit.beam(tree,[dx*.04,.35,dz*.04],[dx*h*.085,.048,dz*h*.085],.065,bark);
    }
    const pos=[],uv=[],tints=[],norm=[],indices=[];
    const range=maple ? .48 : .45;
    function spray(cx,cy,cz,yaw,width,height,tilt,tint) {
      const forward=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
      const side=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
      const length=new THREE.Vector3().addScaledVector(forward,Math.sin(tilt)).addScaledVector(up,Math.cos(tilt));
      const center=new THREE.Vector3(cx,cy,cz), first=pos.length/3;
      const normal=forward.clone().multiplyScalar(.36).add(up).normalize();
      // Bend the stem and fold each side of the spray. The crown remains
      // rounded even when a visitor looks straight across it at eye level.
      for(const v of [0,.5,1]) for(const u of [0,.5,1]) {
        const fold=Math.abs(u-.5);
        const point=center.clone().addScaledVector(side,(u-.5)*width).addScaledVector(length,(v-.42)*height);
        point.addScaledVector(forward,height*(v*v*.23-fold*.12));point.y-=height*(v*v*.18+fold*.17);
        const n=normal.clone().addScaledVector(side,(u-.5)*.54).normalize();
        pos.push(point.x,point.y,point.z);uv.push(u,v);norm.push(n.x,n.y,n.z);
        const light=tint*(.82+.18*v+.035*fold);tints.push(light,light,light);
      }
      for(const j of [0,1,3,4]) indices.push(first+j,first+j+1,first+j+4,first+j,first+j+4,first+j+3);
    }
    for(let k=0;k<19;k++) {
      const t=k/19, yaw=k*2.39996+rand()*.44, spread=h*range*(.42+.58*Math.sin(Math.PI*(.25+.73*t)))*(.82+rand()*.29);
      const origin=[lean,h*(.36+.44*t),0], bend=[Math.sin(yaw)*spread*.46,h*(.51+.33*t),Math.cos(yaw)*spread*.46];
      const crown=new THREE.Vector3(Math.sin(yaw)*spread,h*(.58+.37*t),Math.cos(yaw)*spread);
      kit.beam(tree,origin,bend,h*(.013-.006*t),bark);
      kit.beam(tree,bend,crown.toArray(),h*.008,bark);
      for(let j=0;j<6;j++) {
        const sway=(rand()-.5)*h*.18;
        spray(crown.x+sway*Math.cos(yaw),crown.y+(rand()-.5)*h*.13,crown.z-sway*Math.sin(yaw),
          yaw+(j%3-1)*.91+rand()*.55,h*(.35+rand()*.19),h*(.33+rand()*.21),.32+rand()*.89,.78+.20*t+rand()*.12);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3)); geo.setIndex(indices);
    const crown=new THREE.Mesh(geo,materials[maple]); crown.castShadow=crown.receiveShadow=true;tree.add(crown);
    // Leaves on the verge stop before the raised asphalt and paved forecourt.
    const litter=[],colors=[],color=new THREE.Color();
    for(let n=0;n<135;n++) {
      const a=rand()*Math.PI*2, r=Math.sqrt(rand())*h*.70;
      const lx=Math.cos(a)*r,lz=Math.sin(a)*r;
      if(!kit.isLand(x+lx,z+lz)||kit.roadDistance(x+lx,z+lz)<3.0) continue;
      const radius=.06+rand()*.105, angle=rand()*6.28;
      color.set(maple?(n%2?'#bd582d':'#e38a46'):(n%2?'#c89140':'#f2c957'));
      const y=.029+rand()*.009;
      const vertex=(dx,dz,dy=0)=>{litter.push(lx+dx*Math.cos(angle)-dz*Math.sin(angle),y+dy,lz+dx*Math.sin(angle)+dz*Math.cos(angle)); colors.push(color.r,color.g,color.b);};
      vertex(0,radius);vertex(-radius*.66,-radius*.56);vertex(0,-radius,.024);
      vertex(0,radius);vertex(0,-radius,.024);vertex(radius*.66,-radius*.56);
    }
    const ground=new THREE.BufferGeometry(); ground.setAttribute('position',new THREE.Float32BufferAttribute(litter,3));
    ground.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
    const cover=new THREE.Mesh(ground,litterMaterial);cover.receiveShadow=true;tree.add(cover);
  }
  return driftingLeaves(kit.root.parent,sites);
}