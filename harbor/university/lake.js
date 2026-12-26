import {athleticSurface} from './building-finishes.js';
import { plantBorder } from './perennial-borders.js';
import { northLake } from './geography.js';
import { addLakeBridge } from './lake-bridge.js';
import { addLakeLife } from './lake-life.js';
import { addLakeWater } from './lake-water.js';
import { plantLakeBank } from './lake-bank.js';
import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial} from 'three';

// Offset along the bank normal so that the track and its margins keep a
// consistent width, from the wide north shore to the narrow bridge approach.
function bankOffset(ring, distance) {
  const winding = Math.sign(ring.reduce((area,[x,z],i) => {
    const [nx,nz] = ring[(i+1)%ring.length];
    return area + x*nz - nx*z;
  },0));
  return ring.map(([x,z],i) => {
    const a = ring[(i+ring.length-1)%ring.length], b = ring[(i+1)%ring.length];
    const l1 = Math.hypot(x-a[0],z-a[1]), l2 = Math.hypot(b[0]-x,b[1]-z);
    const ax = winding*(z-a[1])/l1, az = -winding*(x-a[0])/l1;
    const bx = winding*(b[1]-z)/l2, bz = -winding*(b[0]-x)/l2;
    const miter = distance/Math.max(.75,1+ax*bx+az*bz);
    return [x+(ax+bx)*miter,z+(az+bz)*miter];
  });
}

// Thin damp soil at the waterline. Use the same survey as the loop track
// and water, taper each bank into its neighbour, and leave the path level.
function waterMargin(kit,ring,waterSide) {
  const dry=bankOffset(ring,-waterSide*.61);
  const p=[],col=[],idx=[],shade=new Color();
  let seed=1563;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rowCount=4;
  const tufts=[];
  const base=waterSide<0?.067:.127;
  function vertex(x,y,z,tone,value){
    p.push(x,y,z);shade.set(tone);
    col.push(shade.r*value,shade.g*value,shade.b*value);
  }
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length,dx=ring[j][0]-ring[i][0],dz=ring[j][1]-ring[i][1];
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.27));
    for(let k=0;k<steps;k++){
      const t=k/steps,x=ring[i][0]+dx*t,z=ring[i][1]+dz*t;
      const nx=dry[i][0]*(1-t)+dry[j][0]*t-x,nz=dry[i][1]*(1-t)+dry[j][1]*t-z;
      const exposure=.47+.25*Math.sin(z*1.46+x*.85)+.14*Math.cos(x*2.73-z*.56);
      const drift=.18+exposure*.76+rand()*.17, sun=.78+rand()*.35;
      const bank=(u,y,tone,gain)=>vertex(x+nx*u,y,z+nz*u,tone,sun*gain);
      bank(-.09-rand()*.085,.069,'#625a44',.58);
      bank(.017+rand()*.086,base+.032+rand()*.012,'#776e57',.95);
      bank(.09+drift*.38,base+.019+rand()*.017,exposure>.43?'#a49772':'#b0aa89',1.04);
      bank(drift,base-.019,exposure>.45?'#81965b':'#a69d6e',.96);
      if(rand()<exposure*.54)tufts.push([x+nx*drift*.48,z+nz*drift*.48,exposure]);
    }
  }
  const count=p.length/3;
  for(let i=0;i<count;i+=rowCount){
    const next=(i+rowCount)%count;
    for(let j=0;j<rowCount-1;j++)idx.push(i+j,next+j,i+j+1,next+j,next+j+1,i+j+1);
  }
  for(const [x,z,thick] of tufts){
    for(let i=0;i<9;i++){
      const a=i*2.39996+rand(),dx=Math.cos(a),dz=Math.sin(a),spread=rand()*.16;
      const u=x+dx*spread,v=z+dz*spread,h=.052+rand()*(.13+.16*thick);
      const half=.013+rand()*.016, first=p.length/3;
      vertex(u-half*dz,base+.012,v+half*dx,'#4e623d',.83);
      vertex(u+half*dz,base+.012,v-half*dx,'#6b7747',.86);
      vertex(u+h*dx*.68,base+h,v+h*dz*.68,rand()<.27?'#d4b569':'#b7c37b',.9);
      idx.push(first,first+1,first+2);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('color',new Float32BufferAttribute(col,3));
  g.setIndex(idx);g.computeVertexNormals();
  const bank=new Mesh(g,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:1}));
  bank.name='North Lake · waterline and sedges';bank.receiveShadow=true;
  kit.root.add(bank);
}

function addShingle(kit,ring,waterSide,pockets) {
  waterMargin(kit,ring,waterSide);
  const wet=bankOffset(ring,.48*waterSide), dry=bankOffset(ring,-.19*waterSide);
  const slate=['#687b72','#788b7e','#8a9484'], limestone=['#b5b19a','#c9bd9d','#a7ab94'];
  let seed=7147;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let i=0;i<ring.length;i++) {
    const next=(i+1)%ring.length;
    const length=Math.hypot(ring[next][0]-ring[i][0],ring[next][1]-ring[i][1]);
    const steps=Math.ceil(length/.42);
    for(let j=0;j<steps;j++) {
      const t=(j+.18+.64*random())/steps;
      const x=ring[i][0]+t*(ring[next][0]-ring[i][0]);
      const z=ring[i][1]+t*(ring[next][1]-ring[i][1]);
      // Deposits gather in bays rather than forming a stone border all around the lake.
      if (!pockets.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<r)) continue;
      const exposed=random();
      const at=axis=>{
        const a=wet[i][axis]+t*(wet[next][axis]-wet[i][axis]);
        const b=dry[i][axis]+t*(dry[next][axis]-dry[i][axis]);
        return a+exposed*(b-a);
      };
      const size=.115+.25*random()**2;
      const palette=exposed>.57 ? limestone : slate;
      kit.stone(at(0),.062+exposed*.031,at(1),size,size*(.28+.18*random()),size*(.62+.36*random()),
        palette[Math.floor(random()*palette.length)],random()*Math.PI).castShadow=false;
    }
  }
}

export function addNorthLake(kit, inscription) {
  const {root,group,box,stone,obstacles,surfaces} = kit;
  const {shoreline,island} = northLake;
  const flat=(points,y,color)=>kit.groundPolygon(root,points,y,color);
  // From the outer edge of the running path down to the blue-green shallows.
  flat(bankOffset(shoreline,2.05),.018,'#d4bf9c');
  flat(bankOffset(shoreline,1.87),.031,athleticSurface('#b37358'));
  flat(bankOffset(shoreline,.73),.044,'#d7c6a5');
  const riparian=bankOffset(shoreline,.45).map(([x,z],i)=>{
    const [sx,sz]=shoreline[i], width=1+.65*Math.sin(x*.74+z*.41)+.35*Math.sin(z*1.79);
    return [sx+(x-sx)*width,sz+(z-sz)*width];
  });
  flat(riparian,.057,surfaces.lawn);
  flat(bankOffset(shoreline,.18),.068,surfaces.sand);

  const animateWater=addLakeWater(kit,northLake);

  flat(island,.116,surfaces.sand);
  flat(bankOffset(island,-.28),.13,surfaces.lawn);
  addShingle(kit,island,1,[[38.4,-72.9,2],[43.1,-74.6,2.4]]);
  addLakeBridge(kit);

  // A paved threshold connects the jogging path and boardwalk to the lane.
  flat([[29.6,-62.63],[35.7,-62.63],[35.25,-65.67],[31.7,-66.03]],.115,surfaces.pavers('#d8c6a2'));
  for (const [x,z,len] of [[31.4,-63.12,2.5],[33.8,-63.74,2.1],[32.65,-64.52,3.1]]) {
    box(root,x,.13,z,len,.012,.035,'#ac9a7d');
  }
  const marker=group();
  marker.position.set(29.8,0,-64.4);
  marker.rotation.y=.12;
  box(marker,0,.15,0,2.22,.30,.78,'#afa78b');
  box(marker,0,.81,0,2.05,1.12,.58,'#d8c9a4');
  inscription(marker,'北 湖','NORTH LAKE',1.66,.80,0,.82,.305,'#d8c9a4','#344d49');
  obstacles.push({x:29.8,z:-64.4,halfX:1.08,halfZ:.32});

  plantLakeBank(kit);
  // Break the gravel shelf into short, irregular spits with wet stones
  // at the waterline and a high, dry patch of sedges at the back.
  const gravelSpits=[[35.1,-66.8,3.6],[23.8,-87,2.3]];
  for(const [i,t] of [.13,.46,.62,.76,.94].entries()) {
    const k=Math.floor(t*shoreline.length),[x,z]=shoreline[k];
    const [nx,nz]=shoreline[(k+1)%shoreline.length],angle=Math.atan2(nz-z,nx-x);
    plantBorder(root,x,z,2.3+i*.19,.71,angle,'reed',780+i,.075);
    gravelSpits.push([x,z,1.75+i*.16]);
  }
  addShingle(kit,shoreline,-1,gravelSpits);
  for(const [x,z,s] of [[22.2,-71.9,.54],[26.0,-71.7,.44],[50,-72.3,.62],[56.8,-81.3,.53],[24.8,-85.3,.41]]) {
    stone(x,.13,z,s,.36*s,s*.74,'#acb2a1',.4);
  }
  const animateWildlife=addLakeLife(kit);
  return elapsed=>{ animateWater(elapsed); animateWildlife(elapsed); };
}
