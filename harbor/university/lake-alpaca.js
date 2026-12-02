import * as THREE from 'three';
import { batchStatic } from '../batch.js';

function shelter({group,box,beam,obstacles}, x, z) {
  const house=group();
  house.position.set(x,0,z);
  const frame='#b79067', dark='#685043', tile='#a9634e';
  const planks=['#b48b65','#bd9471','#a88060','#b18a68'];
  box(house,0,.09,0,2.97,.18,2.32,'#aa9d87');
  box(house,0,.95,-1.02,2.64,1.55,.13,'#927153');
  for (const side of [-1,1]) {
    // Boards fill a dark carcase; the narrow gaps give each wall real relief.
    box(house,side*1.28,.95,0,.13,1.56,2.04,dark);
    for (let k=0;k<8;k++) {
      box(house,side*1.35,.95,-.89+k*.255,.044,1.53,.24,planks[(k+2)%4]);
    }
    for (let k=0;k<3;k++) {
      box(house,side*(.77+.21*k),.96,.998,.20,1.52,.105,planks[k]);
    }
    for (const zz of [-1.01,1.035]) box(house,side*1.32,.95,zz,.17,1.65,.17,frame);
    box(house,side*.64,.95,1.035,.14,1.64,.15,frame);
    beam(house,[side*1.33,1.09,1.12],[side*.83,1.68,1.12],.044,frame);
  }
  box(house,0,1.715,1.035,2.82,.14,.18,frame);
  // Split stable door, hung at the left. The top stays open in the hot season.
  for (let k=0;k<6;k++) box(house,-.48+k*.191,.47,1.03,.18,.57,.10,planks[(k+1)%4]);
  beam(house,[-.51,.23,1.105],[.51,.71,1.105],.052,frame);
  box(house,0,.765,1.04,1.18,.078,.16,frame);
  for (const y of [.31,.64]) {
    box(house,-.495,y,1.098,.27,.05,.026,'#51564c');
    box(house,-.60,y,1.105,.048,.10,.042,'#51564c');
  }
  box(house,.51,.680,1.106,.26,.038,.028,'#636454');
  for (const end of [-1,1]) {
    const zz=end*1.04;
    for (const side of [-1,1]) beam(house,[side*1.37,1.75,zz],[0,2.54,zz],.080,frame);
    box(house,0,2.11,zz,.10,.72,.13,frame);
  }
  const rise=.86, run=1.53, pitch=Math.atan2(rise,run);
  for (const side of [-1,1]) {
    const panel=box(house,side*.77,2.145,0,1.83,.13,2.68,'#8a594d');
    panel.rotation.z=-side*pitch;
    // The courses have staggered tile seams and a separate raised ridge.
    for (let k=0;k<4;k++) {
      const mid=(k+.50)/4;
      const course=box(house,side*run*mid,2.66-mid*rise,0,.49,.077,2.70,k%2?tile:'#ae705a');
      course.rotation.z=-side*pitch;
      for(let j=0;j<6;j++) {
        const seam=box(house,side*run*mid,2.700-mid*rise,-1.16+j*.42+(k%2)*.16,.445,.014,.022,'#935d49');
        seam.rotation.z=-side*pitch;
      }
    }
    box(house,side*1.50,1.76,0,.11,.13,2.66,dark);
  }
  box(house,0,2.68,0,.18,.11,2.75,'#a96e5c');
  // The sloping rack makes the hay visible from the observation path.
  box(house,-.79,.39,.32,.90,.46,.70,'#ccae69');
  for (const dx of [-.30,0,.30]) beam(house,[-.79+dx,.21,.75],[-.79+dx,.70,.60],.030,frame);
  box(house,-.79,.70,.60,.94,.055,.055,frame);
  obstacles.push({x,z,halfX:1.49,halfZ:1.16});
}

function alpaca(kit, animatedRoot, x, z) {
  const body=new THREE.Group(), neck=new THREE.Group();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
  const brushes=new Map(), baseColor=new THREE.Color();
  const unit=new THREE.SphereGeometry(1,9,6);
  const fleece={base:'#e7dfce',shadow:'#c7b79f'};
  const cheek={base:'#f0e7d6',shadow:'#d3c7ae'};
  const skin={base:'#c6b198',shadow:'#b09c86'};
  function oval(parent,color,x,y,z,rx,ry,rz) {
    if (!brushes.has(color)) brushes.set(color,new THREE.MeshStandardMaterial({color,roughness:.92}));
    const part=new THREE.Mesh(unit,brushes.get(color));
    part.position.set(x,y,z);part.scale.set(rx,ry,rz);
    part.castShadow=part.receiveShadow=true;parent.add(part);
    return part;
  }
  // Successive sections trace the animal's anatomy. Light ripples in the
  // outline and wool colour change together along the length of the staple.
  function sculpt(parent,axis,rows,paint,n=14,wool=0) {
    const positions=[],indices=[],colors=[],sections=[rows[0]];
    // Give large woollen areas enough samples for shallow overlapping locks.
    // A lock stays part of the same skin all the way around the animal.
    for(let i=1;i<rows.length;i++) {
      const a=rows[i-1],b=rows[i], length=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      const pieces=wool>=.7 ? Math.max(1,Math.ceil(length/.057)) : 1;
      for (let j=1;j<=pieces;j++) sections.push(b.map((v,k)=>THREE.MathUtils.lerp(a[k],v,j/pieces)));
    }
    const base=new THREE.Color(paint.base),shadow=new THREE.Color(paint.shadow);
    sections.forEach(([x,y,z,ra,rb],i)=>{
      const v=i/(sections.length-1);
      for (let k=0;k<n;k++) {
        const angle=k*2*Math.PI/n, u=Math.cos(angle), w=Math.sin(angle);
        const coord=axis==='x'?x:y;
        const waviness=.9*Math.sin(angle*3+coord*4)+.65*Math.cos(angle*2-coord*8);
        const locks=.5+.5*Math.cos(coord*29+Math.cos(angle*7+waviness)*1.7+angle*.6);
        const fibre=(.77*Math.cos(7*angle+coord*5.4)+.23*Math.cos(11*angle-coord*6))*Math.sin(v*Math.PI);
        const crease=locks*locks*locks;
        const r=1+wool*(.051*fibre-.055*crease);
        if(axis==='x') positions.push(x,y+ra*u*r,z+rb*w*r);
        else positions.push(x+ra*u*r,y,z+rb*w*r);
        const underside=axis==='x'?(1-u)*.5:.48*(1-v);
        baseColor.copy(base).lerp(shadow,THREE.MathUtils.clamp(.055+.42*underside+wool*(.57*crease-.19*fibre),0,1));
        colors.push(baseColor.r,baseColor.g,baseColor.b);
        if(i===0) continue;
        const a=(i-1)*n+k,b=(i-1)*n+(k+1)%n,c=a+n,d=b+n;
        if (axis==='x') indices.push(a,b,c,b,d,c);
        else indices.push(a,c,b,b,c,d);
      }
    });
    const last=(sections.length-1)*n;
    for (let k=1;k<n-1;k++) {
      if(axis==='x') indices.push(0,k+1,k,last,last+k,last+k+1);
      else indices.push(0,k,k+1,last,last+k+1,last+k);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  }
  sculpt(body,'x',[
    [-.79,1.04,0,.19,.16],[-.67,1.08,0,.39,.34],[-.46,1.06,0,.47,.394],
    [-.23,1.04,0,.49,.422],[.02,1.025,0,.486,.435],[.28,1.03,0,.462,.41],
    [.51,1.055,0,.434,.377],[.70,1.075,0,.336,.319],[.81,1.08,0,.164,.191],
  ],fleece,40,1);
  for (const front of [-1,1]) for (const side of [-1,1]) {
    const px=front*.49+side*.065,pz=side*.238;
    const hock=front>0?.116:-.028,ankle=front>0?.036:.009;
    sculpt(body,'y',[
      [px+ankle,.064,pz,.064,.051],[px+ankle+.012,.144,pz,.074,.060],
      [px+hock,.354,pz,.063,.062],[px+hock+.006,.418,pz,.078,.07],
      [px+.021,.553,pz,.068,.070],[px-.018,.70,pz,.101,.086],
    ],skin,10);
    sculpt(body,'y',[
      [px-.012,.570,pz,.085,.087],[px-.018,.639,pz,.128,.112],
      [px-.015,.755,pz,.155,.145],[px+.012,.90,pz,.163,.147],[px+.018,1.03,pz,.103,.101],
    ],fleece,14,.8);
    // The soft heel tapers into two separate, forward-pointing toenails.
    for(const toe of [-1,1]) {
      const foot=oval(body,'#766758',px+ankle-.041,.072,pz+toe*.032,.105,.064,.044);
      foot.rotation.y=-toe*.09;
    }
  }
  sculpt(body,'y',[[.765,.90,0,.045,.044],[.85,1.02,0,.100,.077],
    [.848,1.16,0,.145,.119],[.75,1.27,0,.099,.084]],fleece,12,.8);
  sculpt(neck,'y',[
    [-.004,-.16,0,.23,.221],[-.031,.013,0,.286,.264],[-.065,.221,0,.268,.248],
    [-.098,.407,0,.24,.215],[-.133,.591,0,.219,.197],[-.17,.768,0,.203,.182],
    [-.196,.939,0,.175,.163],[-.221,1.02,0,.132,.144],
  ],fleece,28,.78);
  // The skull broadens at the jaw but tapers into a short, pale muzzle.
  sculpt(neck,'x',[
    [-.666,.953,0,.062,.115],[-.625,.958,0,.103,.150],[-.538,.991,0,.143,.183],
    [-.456,1.025,0,.183,.217],[-.366,1.045,0,.232,.242],[-.261,1.07,0,.230,.231],
    [-.158,1.086,0,.19,.181],[-.111,1.086,0,.080,.104],
  ],cheek,18,.14);
  for(const side of [-1,1]) {
    const eye=oval(neck,'#443d37',-.449,1.095,side*.198,.057,.042,.027);
    eye.rotation.y=-side*.48;
    oval(neck,'#fff9e8',-.467,1.111,side*.218,.010,.010,.008);
    oval(neck,'#6e6159',-.668,.983,side*.063,.014,.013,.025).rotation.x=side*.38;
    const ear=[
      [-.213,1.222,side*.128,.067,.058],[-.204,1.298,side*.152,.085,.066],
      [-.176,1.39,side*.175,.075,.060],[-.160,1.49,side*.180,.049,.044],
      [-.153,1.572,side*.170,.009,.009],
    ];
    sculpt(neck,'y',ear,cheek,12,.25);
    sculpt(neck,'y',[
      [-.273,1.288,side*.155,.008,.012],[-.270,1.329,side*.163,.020,.037],
      [-.241,1.415,side*.179,.017,.031],[-.212,1.479,side*.180,.012,.021],
      [-.177,1.539,side*.177,.004,.004],
    ],{base:'#bb9385',shadow:'#a48275'},10);
  }
  oval(neck,'#d4beaa',-.629,.946,0,.045,.044,.118);
  oval(neck,'#b59d8a',-.641,.911,0,.027,.014,.084);
  oval(neck,'#af9786',-.673,.946,0,.008,.022,.005);
  // A short fringe sits over the bridge of the nose, clear of both eyes.
  sculpt(neck,'x',[
    [-.544,1.173,0,.014,.054],[-.497,1.205,0,.053,.148],[-.430,1.237,0,.069,.190],
    [-.337,1.260,0,.082,.204],[-.243,1.256,0,.078,.171],[-.165,1.238,0,.052,.116],
  ],fleece,22,1);

  // Bake in local coordinates so all the added shape detail shares two draws.
  batchStatic(body); batchStatic(neck);
  unit.dispose();material.dispose();
  for(const mat of brushes.values()) mat.dispose();
  neck.position.set(-.54,1.10,0); body.add(neck);
  body.position.set(x,0,z);body.rotation.y=.28;body.scale.setScalar(1.09);
  body.name='North Lake alpaca';animatedRoot.add(body);
  kit.obstacles.push({x,z,halfX:1.10,halfZ:.49});
  function lookAround(elapsed) {
    const dip=Math.max(0,Math.sin(elapsed*.47-.8));
    neck.rotation.z=.035+.65*dip**3;
    neck.rotation.y=.075+.24*Math.sin(elapsed*.63);
  }
  lookAround(0);return lookAround;
}

export function addAlpacaHome(kit, x, z, animatedRoot) {
  shelter(kit,x,z);
  return alpaca(kit,animatedRoot,x-2.9,z+.30);
}
