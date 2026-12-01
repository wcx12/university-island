import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {createVenueKit} from './eleven-places.js';

export const supperWindow={x:-20.55,z:22.20};
export const supperTable={x:-18.85,z:25.36};
export const supperMenu=[
  {id:'rice',zh:'番茄炒蛋饭',en:'Tomato and egg rice'},
  {id:'noodles',zh:'香菇汤面',en:'Mushroom noodle soup'},
  {id:'dumplings',zh:'韭菜饺子',en:'Chive dumplings'},
];

// Kitchen samples and the supper served on the table share the same pieces.
// The food is separate from the crockery so that eating reveals the glaze.
function makeServing(kit,id) {
  const plate=new THREE.Group(), food=new THREE.Group();
  const {box,cyl,mesh}=kit;
  const round=new THREE.IcosahedronGeometry(1,1);
  function morsel(x,y,z,sx,sy,sz,color,yaw=0) {
    const part=mesh(food,round,color,x,y,z); part.scale.set(sx,sy,sz);part.rotation.y=yaw;
    return part;
  }
  const glaze=id==='noodles'?'#527c76':'#e4dabe', porcelain='#f8edd2';
  const depth=id==='noodles'?.17:.064;
  cyl(plate,0,.027,0,.17,.14,.054,glaze,24);
  cyl(plate,0,.051+depth*.5,0,.306,.181,depth,glaze,28);
  cyl(plate,0,.051+depth,0,.299,.30,.012,porcelain,28);
  const top=.058+depth;
  if (id==='rice') {
    morsel(-.034,top+.008,.05,.216,.082,.162,'#f5e4b7');
    for(let i=0;i<7;i++) {
      const a=i*2.4;
      morsel(-.04+.123*Math.cos(a),top+.073,.052+.07*Math.sin(a),.026,.014,.014,'#ffefd1',a);
    }
    for(let i=0;i<5;i++) {
      const x=-.138+i*.065,z=-.093+.032*(i%2);
      const tomato=morsel(x,top+.064,z,.076,.041,.064,i%2?'#c65436':'#b74430',i*.7);
      tomato.rotation.z=-.25+i*.11;
      morsel(x+.010,top+.090,z+.017,.043,.014,.030,'#e58249');
      morsel(x-.037,top+.048,z+.074,.042,.032,.051,'#e6b74d',i);
    }
  } else if (id==='noodles') {
    cyl(food,0,top+.008,0,.268,.255,.021,'#aa7548',24);
    for(let j=0;j<4;j++) {
      const points=[];
      for(let k=0;k<17;k++) {
        const x=-.163+k*.019;
        points.push(new THREE.Vector3(x,top+.035+.005*Math.cos(k*.65),-.090+j*.042+Math.sin(k*.71+j*.92)*.031));
      }
      mesh(food,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),20,.009,5,false),'#f0cf8e');
    }
    for(const [x,z,a] of [[.073,-.142,-.52],[.138,-.087,.45]]) {
      morsel(x,top+.060,z,.075,.027,.046,'#835431',a);
      morsel(x-.004,top+.082,z+.001,.043,.009,.016,'#d0a372',a);
    }
    for(let i=0;i<4;i++) morsel(-.115+i*.039,top+.048,.101+(i%2)*.016,.019,.012,.049,'#739653',i*.78);
  } else {
    for(const [x,z,a] of [[-.107,-.078,-.47],[.102,-.064,.36],[-.079,.092,.30],[.110,.083,-.58]]) {
      const dumpling=morsel(x,top+.034,z,.104,.055,.058,'#eadabb',a);
      dumpling.rotation.z=.09;
      for(let j=-2;j<=2;j++) {
        const fold=j*.026, arch=1-Math.abs(j)*.16;
        const pleat=box(food,x+fold*Math.cos(a),top+.057+.025*arch,z-fold*Math.sin(a),.012,.038*arch,.032,'#f6e8c7');
        pleat.rotation.y=a+.26*j;pleat.rotation.z=.11*j;
      }
    }
  }
  batchStatic(plate);batchStatic(food);
  return {plate,food};
}

export function createSupperArt(scene,t) {
  const kit=createVenueKit(),{box,cyl,beam,sign}=kit;
  const root=new THREE.Group(),furniture=new THREE.Group();
  root.name='Canteen · supper window and window table';
  // The shelf is fixed to the front of the existing service window. Its three
  // samples leave the original food pans visible behind them.
  const shelf=supperWindow,table=supperTable;
  box(furniture,shelf.x,1.055,shelf.z,2.72,.095,.62,'#aac4b8');
  box(furniture,shelf.x,1.024,shelf.z+.294,2.76,.074,.051,'#4a746a');
  for(const dx of [-1.07,1.07]) beam(furniture,[shelf.x+dx,.68,21.93],[shelf.x+dx,1.01,22.40],.024,'#647f73');
  const edge='#86a894';
  box(furniture,table.x,.934,table.z,.81,.11,1.70,'#b17a54');
  for(let i=0;i<4;i++) box(furniture,table.x-.3+i*.20,.994,table.z,.185,.028,1.72,'#d2a579');
  for(const dz of [-.60,.60]) {
    cyl(furniture,table.x,.455,table.z+dz,.053,.065,.91,edge,12);
    box(furniture,table.x,.045,table.z+dz,.54,.08,.13,edge);
  }
  beam(furniture,[table.x,.24,table.z-.61],[table.x,.24,table.z+.61],.033,edge);
  cyl(furniture,table.x+.15,1.101,table.z-.58,.084,.063,.18,'#d5e0cc',12);
  cyl(furniture,table.x+.15,1.194,table.z-.58,.067,.067,.006,'#94633f',12);
  const chopsticks=new THREE.Group(),bite=new THREE.Group();
  for(const side of [-1,1]) beam(chopsticks,[side*.019,0,-.22],[side*.026,.003,.23],.011,'#75503c');
  batchStatic(chopsticks);
  const flake=kit.mesh(bite,new THREE.IcosahedronGeometry(1,0),'#e6c58b');
  flake.scale.set(.039,.029,.045);batchStatic(bite);
  bite.position.set(0,-.008,-.20);chopsticks.add(bite);root.add(chopsticks);

  const samples=supperMenu.map((recipe,i)=>{
    const x=shelf.x+(i-1)*.84;
    sign(furniture,t(recipe.en,recipe.zh),x,1.035,shelf.z+.327,.73,.125,'#355c52','#fff2d0');
    const {plate,food}=makeServing(kit,recipe.id), sample=new THREE.Group();
    sample.name='Serving sample · '+recipe.id;
    sample.add(plate,food); sample.position.set(x,1.103,shelf.z);
    root.add(sample);
    return {sample,plate,food};
  });
  batchStatic(furniture);root.add(furniture);
  kit.release();
  const servings=samples.map(({plate,food},i)=>{
    const atTable=new THREE.Group(), filling=food.clone();atTable.name='Supper · '+supperMenu[i].id;
    atTable.add(plate.clone(),filling);atTable.position.set(table.x-.075,1.010,table.z);
    atTable.visible=false;root.add(atTable);
    return {atTable,filling};
  });
  scene.add(root);
  return {samples:samples.map(o=>o.sample),servings:servings.map(o=>o.atTable),
    show(chosen,served,finished,fraction) {
      samples.forEach(({sample},i)=>{
        sample.position.z=shelf.z+(supperMenu[i].id===chosen ? .082 : 0);
      });
      servings.forEach(({atTable,filling},i)=>{
        atTable.visible=supperMenu[i].id===served;
        const scale=finished?1-THREE.MathUtils.smoothstep(fraction,.25,.78):1;
        filling.visible=scale>.008;
        filling.scale.setScalar(scale);
        // Keep the last mouthful just above the plate as the rest disappears.
        filling.position.y=(1-scale)*(served==='noodles'?.25:.14);
      });
      // Move from the table edge into the bowl, lift one bite towards the
      // visitor on the west side, then lay the sticks back beside the bowl.
      const progress=finished?fraction:0;
      const reach=THREE.MathUtils.smoothstep(progress,0,.27),
        lift=THREE.MathUtils.smoothstep(progress,.27,.72),
        rest=1-THREE.MathUtils.smoothstep(progress,.74,1);
      const lip=served==='noodles'?.26:.15;
      chopsticks.position.set(table.x+.26-(reach*.28+lift*.57)*rest,
        1.025+(lip*reach+lift*.39)*rest,table.z-.035+.22*reach*rest);
      chopsticks.rotation.set(-.24*reach*rest,(-.11-reach*.48)*rest-.11*(1-rest),0);
      bite.visible=progress>.28&&progress<.71;
    },
    dispose() {
      const geometries=new Set(), materials=new Set();
      root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});
      root.removeFromParent();
      for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
      for(const map of kit.textures) map.dispose();
    },
  };
}
