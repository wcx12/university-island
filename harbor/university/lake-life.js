import * as THREE from 'three';
import { createDuck, createKoi, createWake } from './lake-swimmers.js';
import { addAlpacaHome } from './lake-alpaca.js';

function addDuckHouse({ group, box, beam, cylinder, polygon }) {
  const house = group();
  house.position.set(39.1, 0, -80.6);
  house.rotation.y = -.24;
  const timber='#a77345', trim='#e6c58b', framing='#936b43', roof='#547c80';
  // Twin olive floats emerge below the joists. The ramp breaks the surface on its lower end.
  for (const x of [-1.47,1.47]) {
    cylinder(house,x,.164,0,.151,.151,2.88,'#58675d',12).rotation.x=Math.PI/2;
    for (const z of [-.94,.94]) cylinder(house,x,.164,z,.159,.159,.085,'#404f4b',12).rotation.x=Math.PI/2;
  }
  for (const z of [-1.18,0,1.18]) box(house,0,.273,z,4.31,.16,.20,framing);
  for (let i=0;i<12;i++) {
    box(house,-1.94+.35*i,.379,0,.337,.132,2.84,['#cb9e6b','#d9ac76','#c39461'][i%3]);
  }
  const siding=['#bd8653','#cea16c','#c6955e','#c38a55'];
  box(house,0,1.00,-.91,2.69,1.16,.14,timber);
  for (let i=0;i<5;i++) {
    for (const side of [-1,1]) {
      // Overlapping weatherboards cast narrow horizontal shadows along the sides.
      const plank=box(house,side*1.29,.56+i*.225,-.115,.104,.247,1.72,siding[i%4]);
      plank.rotation.z=-side*.09;
      box(house,side*.975,.56+i*.225,.686,.71,.235,.115,siding[(i+2)%4]);
    }
  }
  for(const x of [-1.31,1.31]) for(const z of [-.91,.70]) {
    box(house,x,1.03,z,.105,1.20,.13,framing);
  }
  box(house,0,1.465,.704,2.62,.295,.153,'#c69660');
  for(const x of [-.61,.61]) box(house,x,.925,.766,.105,.942,.086,trim);
  box(house,0,1.403,.755,1.31,.094,.116,trim);
  box(house,0,.467,-.063,2.51,.055,1.62,'#836345');

  for(const z of [-.95,.74]) {
    const gable=polygon(house,[[-1.38,0],[1.38,0],[0,-.83]],0,'#d6aa73');
    gable.rotation.x=0; gable.position.set(0,1.57,z);
    // The dark gable vent keeps the low shelter dry; it is clear of the water entry.
    box(house,0,1.855,z+.017,.68,.315,.042,'#6d5941');
    for(const dy of [-.095,0,.095]) box(house,0,1.855+dy,z+.048,.66,.045,.035,timber);
  }
  for(const side of [-1,1]) {
    const run=1.61,rise=.905,slope=Math.atan2(rise,run), length=Math.hypot(run,rise);
    const panel=box(house,side*.805,2.023,-.08,length,.105,2.23,roof);
    panel.rotation.z=-side*slope;
    for(const z of [-1.17,-.73,-.29,.15,.59,1.03]){
      const seam=box(house,side*.823,2.079,z,length,.046,.030,'#6e9996');
      seam.rotation.z=-side*slope;
    }
    for(const z of [-1.20,1.045]) beam(house,[0,2.465,z],[side*1.61,1.56,z],.063,trim);
    box(house,side*1.61,1.56,-.078,.08,.098,2.29,'#486c70');
  }
  box(house,0,2.524,-.08,.155,.087,2.31,'#739a95');
  const ramp=group(house);
  ramp.position.set(0,.309,2.10); ramp.rotation.x=.225;
  box(ramp,0,0,0,1.06,.078,1.99,'#99744f');
  for(let i=0;i<10;i++) {
    const z=-.91+.20*i;
    box(ramp,0,.047,z,1.075,.03,.189,i<7?'#be945f':'#95875f');
    if(i%2===0) box(ramp,0,.076,z,1.076,.038,.039,'#d6b281');
  }
  for(const x of [-1.99,1.99]) for(const z of [-1.17,1.17]) {
    cylinder(house,x,.382,z,.060,.072,.476,'#7c6248',9);
    cylinder(house,x,.537,z,.074,.073,.105,'#baa07b',9);
  }
}

export function addLakeLife(kit) {
  addDuckHouse(kit);
  const animals = new THREE.Group();
  animals.name = 'North Lake animals';
  // The terrain gets merged once. Swimming birds and fish must keep their transforms.
  kit.root.parent.add(animals);
  let wakes = 0;
  const wake = createWake();
  const trails = new THREE.InstancedMesh(wake.geometry,wake.material,4);
  trails.name = 'Duck wakes';
  trails.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  animals.add(trails);
  const trailPose = new THREE.Object3D();
  const swimmers = [];
  function swim(model, x,z,rx,rz,height,scale,speed,phase,bob,withWake=false) {
    const animal=model.clone();
    animal.scale.setScalar(scale);
    animals.add(animal);
    const wakeIndex=withWake ? wakes++ : -1;
    swimmers.push({animal,wakeIndex,x,z,rx,rz,height,speed,phase,bob});
  }
  const cream=createDuck('hen'), mallard=createDuck('drake'), young=createDuck('duckling');
  swim(cream,29.7,-79.7,3.8,2.05,.13,1.10,.135,2.45,.027,true);
  swim(young,29.7,-79.7,3.70,2.05,.13,.61,.135,1.62,.021,true);
  swim(young,29.7,-79.7,3.77,1.98,.13,.56,.135,.79,.018,true);
  swim(mallard,44.8,-79.3,2.45,1.16,.13,1.02,-.155,1.45,.029,true);
  const orange=createKoi(false), white=createKoi(true);
  swim(orange,33.15,-68.30,1.15,.37,.16,1.04,.26,1.2,.008);
  swim(white,35.30,-68.85,1.22,.42,.16,.88,.21,1.7,.009);
  swim(orange,37.40,-68.09,.72,.22,.16,.78,.30,2.9,.008);
  swim(white,48.10,-76.2,1.60,.69,.16,1.07,.27,2.45,.008);
  swim(orange,50.10,-77.15,1.26,.62,.16,.93,.22,.65,.008);

  const animateAlpaca=addAlpacaHome(kit,47.3,-64.6,animals);
  trails.boundingSphere=new THREE.Sphere(new THREE.Vector3(37.2,.14,-79.5),14.9);
  function animate(time) {
    for(const s of swimmers) {
      const a=s.phase+time*s.speed, c=Math.cos(a), n=Math.sin(a);
      s.animal.position.set(s.x+s.rx*c,s.height+s.bob*Math.sin(time*2.2+s.phase),s.z+s.rz*n);
      s.animal.rotation.y=Math.atan2(-s.rz*c*s.speed,-s.rx*n*s.speed);
      const pose=s.animal.children[0].morphTargetInfluences;
      if(s.wakeIndex>=0) {
        trailPose.position.set(s.animal.position.x,.137,s.animal.position.z);
        trailPose.rotation.y=s.animal.rotation.y;
        trailPose.scale.copy(s.animal.scale); trailPose.updateMatrix();
        trails.setMatrixAt(s.wakeIndex,trailPose.matrix);
        pose[0]=Math.max(0,Math.sin(time*.70+s.phase*2.7))**6;
        s.animal.rotation.x=.031*Math.sin(time*2.9+s.phase);
      } else {
        pose[0]=Math.sin(time*3.1+s.phase*2);
      }
    }
    trails.instanceMatrix.needsUpdate=true;
    animateAlpaca(time);
  }
  animate(0);
  return animate;
}
