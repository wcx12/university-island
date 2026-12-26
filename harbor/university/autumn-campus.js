import * as THREE from 'three';
import {growingWood,treeFoot} from './tree-bark.js';
import {wellRadius,appendWell} from './tree-well.js';
import {fansPerFork} from './crown-detail.js';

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
  canvas.width=512; canvas.height=256;
  const ctx = canvas.getContext('2d');
  const rand = randomSequence(maple ? 194 : 39);
  const leaves = maple
    ? ['#cd512b','#a5452f','#db6e38','#e08f4c','#b74f32','#db7745']
    : ['#e2af3d','#cf9031','#f3cc65','#ebc150','#e6ad48','#c4b455'];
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
    for (let i=0;i<6;i++) {
      const t=rand(), side=i%2?1:-1, reach=5+rand()*17;
      ctx.save();
      ctx.translate(x+length*t*dx-side*dy*reach,y+length*t*dy+side*dx*reach);
      ctx.rotate(angle+Math.PI/2+side*(.34+rand()*.7));
      const size=.41+rand()*.52;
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
      ctx.strokeStyle='rgba(255,230,148,.45)'; ctx.lineWidth=.81;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-11); ctx.stroke();
      ctx.restore();
    }
  }
  for(const [index,angles] of [[0,[-2.12,-1.57,-1.22]],[1,[-1.83,-1.32,-.96]]]){
    ctx.save();
    ctx.translate(256*index,0);
    ctx.beginPath();ctx.rect(2,2,252,252);ctx.clip();
    for(const [i,angle] of angles.entries())sprig(123,237,59+5*(i===1)-4*index,angle,3);
    ctx.restore();
  }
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
    userData:{autumnSprays:true},
    map:leafSpray(maple),side:THREE.DoubleSide,alphaTest:.36,roughness:1,vertexColors:true,
    emissive:maple?'#ae5039':'#bb984e',emissiveIntensity:.078,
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
    const timber=growingWood(maple?'#866550':'#807052',index);
    const lean=(rand()-.5)*.63, drift=.18*Math.sin(index*1.733);
    const base=kit.ground?.heightAt(x,z)??0;
    const well=wellRadius(kit.ground,x,z,base,h*.055);
    treeFoot(tree,0,0,base+(well?.012:0),well?well*2.25:h*.44,index);
    const axis=t=>[lean*(1.45*t+.25*Math.sin(10*t)),t*h,drift*(t+.62*Math.sin(8*t))];
    timber.limb([[0,-.02,0,h*.055,.5],[.02,.21,0,h*.043,.77],
      [...axis(.12),h*.034,.96],[...axis(.24),h*.030,1],[...axis(.38),h*.028,.94],
      [...axis(.55),h*.022,.83],[...axis(.69),h*.015,.87],[...axis(.91),h*.003,1]],11);
    for(let j=0;j<5;j++){
      const a=1.257*j+index, dx=Math.cos(a), dz=Math.sin(a);
      const r=Math.min(well?well*.74:Infinity,h*(.07+.026*Math.sin(a*2.5)));
      timber.limb([[dx*.06,.54,dz*.06,.11,.87],[dx*.24,base+.12,dz*.24,.086,.81],
        [dx*r,base-.035,dz*r,.032,.55]],5);
    }
    const pos=[],uv=[],tints=[],norm=[],indices=[];
    const range=maple ? .47 : .43;
    const wind=1.96*index;
    const brush=randomSequence(41+index*329);
    // Small irregular fans grow from the last fork. Their outer edges curl
    // around the tuft so a grazing view never sees a full flat sheet.
    function spray(anchor,yaw,width,height,tilt,tint) {
      const forward=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
      const side=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
      const length=new THREE.Vector3().addScaledVector(forward,Math.sin(tilt)).addScaledVector(up,Math.cos(tilt));
      const arch=up.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(forward,-Math.cos(tilt));
      const first=pos.length/3, normal=forward.clone().multiplyScalar(.58).add(up).normalize();
      const sheet=brush()<.5?0:1, mirror=brush()<.5, ochre=brush()-.5;
      const sag=.036+.122*brush(), twist=.52*(brush()-.5);
      for(const [u,v] of [[.5,.54],[0,0],[1,0],[1,1],[0,1]]) {
        const offset=u-.5, fold=Math.abs(offset);
        const point=anchor.clone().addScaledVector(side,offset*width*(.80+.25*v)).addScaledVector(length,(v-.08)*height);
        // Arch across each spray locally, even when the branch is seen
        // edge on. Outer leaves dip on one side and lift on the other.
        point.addScaledVector(arch,height*(.182-.60*fold+twist*offset));
        point.y-=height*(v*v*sag+fold*.125);
        const n=normal.clone().addScaledVector(side,offset*1.32).addScaledVector(forward,v*.41).normalize();
        pos.push(point.x,point.y,point.z);uv.push(((mirror?1-u:u)+sheet)*.5,v);norm.push(n.x,n.y,n.z);
        const light=tint*(.66+.42*v+.10*fold);
        tints.push(light*(1+.13*ochre),light*(1-.12*ochre),light*(1-.25*ochre));
      }
      for(let j=1;j<=4;j++)indices.push(first,first+j,first+1+j%4);
    }
    for(let k=0;k<19;k++) {
      const t=k/19, yaw=k*2.39996+rand()*.46+wind;
      const spread=h*range*(.21+.79*Math.sin(Math.PI*(.28+.73*t)))*(.75+rand()*.39);
      const origin=axis(.345+.44*t), dx=Math.sin(yaw), dz=Math.cos(yaw);
      const bend=[origin[0]*.7+dx*spread*.44,h*(.48+.35*t),origin[2]*.7+dz*spread*.44];
      const lift=(maple?.485:.497)+.363*t+.038*Math.cos(3*yaw+.5*index)+.027*Math.sin(5*yaw);
      const crown=new THREE.Vector3(dx*spread+.14*Math.sin(wind),h*lift,dz*spread+.21*Math.cos(wind));
      timber.limb([[...origin,h*(.016-.009*t),.84],[...bend,h*(.010-.005*t),.92],
        [crown.x,crown.y,crown.z,h*.003,1]],6);
      const elbow=new THREE.Vector3(...bend),fork=elbow.clone().lerp(crown,.36);
      const twig=(k%2?1:-1)*h*(.071+.031*Math.cos(yaw));
      const bud=elbow.clone().lerp(crown,.78).add(new THREE.Vector3(dz*twig,h*(.06-.043*t),-dx*twig));
      timber.limb([[...fork.toArray(),h*.007,.79],[...bud.toArray(),h*.0019,1]],4);
      for(let j=0;j<fansPerFork;j++){
        // Dense cores grow last. Keep outer tips and both sides of the
        // fork when the whole campus is seen at thumbnail scale.
        const f=.66*brush()**.74+.34*(1-j/fansPerFork),a=yaw+j*2.39996+brush()*.69;
        const anchor=j%3===1?fork.clone().lerp(bud,f):elbow.clone().lerp(crown,f);
        const shade=.62+.30*t+.21*f+brush()*.23;
        spray(anchor,a,h*(.173+brush()*.147),h*(.14+brush()*.10),.29+brush()*1.24,shade);
      }
    }
    timber.mount(tree);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3)); geo.setIndex(indices);
    const crown=new THREE.Mesh(geo,materials[maple]); crown.castShadow=crown.receiveShadow=true;tree.add(crown);
    // Keep the roadway clear and leave just a few leaves on the paving.
    const litter=[],colors=[],color=new THREE.Color();
    if(well)appendWell(litter,colors,well,base);
    for(let n=0;n<54;n++) {
      const a=rand()*Math.PI*2, r=Math.sqrt(rand())*h*.70;
      const lx=Math.cos(a)*r,lz=Math.sin(a)*r;
      if(!kit.isLand(x+lx,z+lz)||kit.roadDistance(x+lx,z+lz)<3.0) continue;
      const radius=.045+rand()*.079, angle=rand()*6.28;
      color.set(maple?(n%2?'#b6582b':'#d98042'):(n%2?'#ba8436':'#d9ad51'));
      const rise=rand()*.008, dx=radius*Math.cos(angle), dz=radius*Math.sin(angle);
      const surface=kit.ground?.heightAt(x+lx,z+lz)??0;
      if(surface>.055 && (n%5 || surface>.11))continue;
      const y=Math.max(.019,surface+.006)+(r<well?.013:0)+rise;
      const vertex=(u,v,rise,shade)=>{
        litter.push(lx+u*dx-v*dz,y+rise*radius,lz+u*dz+v*dx);
        colors.push(color.r*shade,color.g*shade,color.b*shade);
      };
      const rim=[[-.83,-.32,.02,.73],[-.52,-.94,.11,.89],[0,maple?-1.17:-.76,.18,1],
        [.58,-.86,.14,1.09],[.77,-.26,.09,.91]];
      for(let j=0;j<4;j++){
        vertex(0,1,.08,.68);vertex(...rim[j]);vertex(...rim[j+1]);
      }
    }
    const ground=new THREE.BufferGeometry(); ground.setAttribute('position',new THREE.Float32BufferAttribute(litter,3));
    ground.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
    const cover=new THREE.Mesh(ground,litterMaterial);cover.receiveShadow=true;tree.add(cover);
  }
  return driftingLeaves(kit.root.parent,sites);
}
