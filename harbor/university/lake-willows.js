import * as THREE from 'three';
import {growingWood,treeFoot} from './tree-bark.js';

const bankTrees=[
  [23.3,-68.0,4.95,.36],[48.5,-67.8,5.38,1.7],
  [55.5,-84.8,5.12,2.46],[32.8,-89.1,5.62,.80],
];
function willowLeaves(random){
  const sheet=document.createElement('canvas');
  sheet.width=256;sheet.height=512;
  const g=sheet.getContext('2d');
  // Each fine hanging shoot has its own length, gaps and sunlit tips.
  const tones=['#c3ca70','#97ae5c','#75985b','#acbb68','#bed580','#9cbd7d'];
  for(let k=0;k<15;k++){
    const a=k*2.4, x=128+Math.cos(a)*(42+46*random());
    const len=264+random()*191;
    const stem=t=>[128+(x-128)*(1-(1-t)**4)+Math.sin(t*7+a)*10,13+len*t];
    g.beginPath();
    for(let j=0;j<=20;j++)g.lineTo(...stem(j/20));
    g.strokeStyle='#6a7847';g.lineWidth=1.8;g.stroke();
    for(let j=0;j<32;j++){
      const t=(j+random())/32;
      if(t<.22 && random()<.4)continue;
      const [cx,cy]=stem(t);
      const dx=(j%2?-1:1)*(10+random()*20);
      const dy=23+random()*28, s=5+random()*6;
      g.fillStyle=tones[Math.floor(random()*tones.length)];
      g.beginPath();g.moveTo(cx,cy);
      g.quadraticCurveTo(cx+.75*dx-s,cy+.43*dy,cx+dx,cy+dy);
      g.quadraticCurveTo(cx+.78*dx+s,cy+.33*dy,cx,cy);
      g.fill();
    }
  }
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// The fork rises out over the water before the new growth bends down. Several
// thin curtains overlap, leaving gaps to see the bridge through the branches.
export function addLakeWillows(kit){
  const {root,ground,obstacles}=kit;
  let seed=2843;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const material=new THREE.MeshStandardMaterial({
    map:willowLeaves(random),vertexColors:true,roughness:1,alphaTest:.31,side:THREE.DoubleSide,
  });
  // Bake the four established lakeside specimens first so their seeded
  // shapes are unchanged. The smaller reading gardens share this leaf atlas.
  for(const [i,[x,z,h,turn]] of [...bankTrees,...(kit.readingWillows||[])].entries()){
    const garden=i>=bankTrees.length;
    const tree=new THREE.Group();
    tree.position.set(x,0,z);root.add(tree);
    const wood=growingWood('#837155',turn);
    const trunk=[-.073*h,.41*h,.036*h],fork=[-.035*h,.55*h,.018*h];
    wood.limb([[0,-.02,0,.079*h,.58],[-.02*h,.08*h,0,.05*h,.86],[-.04*h,.22*h,.024*h,.044*h],
      [...trunk,.04*h],[...fork,.032*h],[-.012*h,.73*h,.007*h,.016*h]],10);
    const floor=ground?.heightAt(x,z)??.05;
    treeFoot(tree,0,0,floor,h*.5,turn);
    if(garden){
      for(let j=0;j<5;j++){
        const a=turn+2.4*j,dx=Math.cos(a),dz=Math.sin(a);
        const r=h*(.123+.045*Math.sin(a*3));
        wood.limb([[-.026*h,floor+.14,.01*h,.095,.70],
          [dx*r*.42-.049,floor+.046,dz*r*.42,.067,.72],
          [dx*r,floor-.024,dz*r,.017,.61]],5);
      }
    }
    const pos=[],norm=[],uv=[],rgb=[],indices=[];
    for(let k=0;k<9;k++){
      const yaw=turn+k*2.39996;
      const dx=Math.cos(yaw),dz=Math.sin(yaw);
      const start=k%2?fork:trunk;
      const reach=.18+.11*random(), rise=.64+.17*random();
      const tip=[dx*reach*h,h*rise,dz*reach*h];
      const bend=[-.062*h+dx*reach*h*.56,(rise-.073)*h, .03*h+dz*reach*h*.47];
      wood.limb([[...start,.025*h,.74],[...bend,.016*h,.94],[...tip,.003*h]],6);
      for(let j=0;j<(garden?6:8);j++){
        const a=yaw+j*2.39996+random()*.71;
        const u=Math.cos(a),v=Math.sin(a);
        const size=h*(.155+.118*random()),width=h*(.20+.139*random());
        const drop=h*(.24+random()*.33), lean=(random()-.5)*.064*h;
        const roll=(random()-.5)*.95, tint=.77+random()*.36;
        const shade=.97+.13*Math.cos(a-turn);
        const length=.09+.91*random();
        const origin=tip.map((p,i)=>length*p+(1-length)*bend[i]);
        const n=new THREE.Vector3();
        let row=0;
        // Fraction of reach, vertical rise, droop, width and thread brightness.
        for(const [along,y,sag,span,light] of [[0,0,0,.37,.62],[.51,.107,0,1.02,1.39],
          [.85,.080,.05,1,1.15],[1.04,.038,.45,.81,.95],[1.14,0,1,.57,.88]]){
          for(const edge of [-.5,0,.5]){
            const across=edge*width*span, r=along*size+lean*sag-.012*h*Math.abs(edge);
            pos.push(origin[0]+u*r-v*across,origin[1]+h*y-drop*sag+across*roll,origin[2]+v*r+u*across);
            n.set(u-v*edge,.96-sag*.8,v+u*edge).normalize();
            norm.push(n.x,n.y,n.z);
            uv.push(edge+.5,1-row*.25);
            const value=tint*light*(.94+.08*edge);
            rgb.push(value*shade,value,value*(1.26-.4*shade));
            if(row && edge>-.5){
              const i=pos.length/3-1;
              indices.push(i-4,i,i-1,i-4,i-3,i);
            }
          }
          row++;
        }
      }
    }
    wood.mount(tree);
    const g=new THREE.BufferGeometry();
    for(const [name,array,count] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',rgb,3]]){
      g.setAttribute(name,new THREE.Float32BufferAttribute(array,count));
    }
    g.setIndex(indices);
    const leaves=new THREE.Mesh(g,material);
    leaves.name=garden?'Reading garden · willow curtains':'North Lake · willow curtains';
    leaves.castShadow=leaves.receiveShadow=true;
    tree.add(leaves);
    if(!garden)obstacles.push({x,z,halfX:.28,halfZ:.28});
  }
}
