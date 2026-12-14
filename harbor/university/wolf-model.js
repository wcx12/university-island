import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { makeWolfHead } from './wolf-head.js';
import { createResidentGlance } from './resident-glance.js';

const cube = new THREE.BoxGeometry(1, 1, 1);
const pebble = new THREE.IcosahedronGeometry(1, 1);
const palette = new Map();

function part(parent, geometry, color, x, y, z) {
  if (!palette.has(color)) {
    palette.set(color, new THREE.MeshStandardMaterial({color, roughness: color===skin?.70:.92, flatShading: false}));
  }
  const mesh = new THREE.Mesh(geometry, palette.get(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, x, y, z, width, height, depth, color) {
  const piece = part(parent, cube, color, x, y, z);
  piece.scale.set(width, height, depth);
  return piece;
}

// Small appliqués and flaps stand proud of the woven fabric.
function relief(parent, outline, depth, color, x = 0, y = 0, z = 0) {
  const shape = new THREE.Shape(outline.map(([px, py]) => new THREE.Vector2(px, py)));
  return part(parent, new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false}), color, x, y, z);
}

// Join successive contours of a garment or the sole of a shoe.
function loft(parent, rings, color) {
  const count = rings[0].length;
  const vertices = rings.flat();
  const indices = [];
  for (let row = 1; row < rings.length; row++) {
    const top = row*count;
    for (let i = 0; i < count; i++) {
      const j = (i+1)%count;
      indices.push(top-count+i,top+i,top+j, top-count+i,top+j,top-count+j);
    }
  }
  const top = vertices.length-count;
  for (let i=1;i<count-1;i++) indices.push(0,i,i+1,top,top+i+1,top+i);
  const geo = new THREE.BufferGeometry().setFromPoints(vertices);
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return part(parent, geo, color, 0,0,0);
}

const bevel = [[1,-.54],[1,.51],[.76,1],[-.76,1],[-1,.51],[-1,-.54],[-.72,-1],[.72,-1]];
function tailored(parent, sections, color) {
  return loft(parent, sections.map(([x,y,z,width,depth]) =>
    bevel.map(([u,v]) => new THREE.Vector3(x+width*u, y, z+depth*v))), color);
}

const navy = '#2c2c40';
const skin = '#efbda4', charcoal = '#252633';

const thighLength = .445, shinLength = .302;
function makeLeg(side) {
  const hip = new THREE.Group(), knee = new THREE.Group(), shoe = new THREE.Group();
  const trousers = '#c8c6ce';
  // Overlapping trouser cuffs keep the knee covered as the shin swings back.
  tailored(hip,[[side*.012,-.482,.009,.166,.155],[side*.012,-.447,.009,.172,.163],
    [side*.014,-.312,.002,.182,.16],[0,-.117,-.003,.179,.172],[0,.058,-.007,.151,.158]],trousers);
  tailored(knee,[[0,-.314,0,.142,.139],[side*.017,-.232,.004,.168,.157],
    [side*.016,-.102,-.012,.154,.153],[side*.012,-.002,.009,.171,.162],[side*.012,.064,.009,.153,.145]],trousers);
  const fold=relief(knee,[[-.115,.040],[.107,.012],[.142,-.022],[.007,-.010]],
    .011,'#a5a2b1',0,-.230,.156);
  fold.rotation.z=side*.15;
  const pocket = new THREE.Group();
  pocket.position.set(side*.13,-.307,.095);
  pocket.rotation.y=side*.72;
  hip.add(pocket);
  tailored(pocket,[[0,-.119,0,.088,.056],[0,-.080,.013,.108,.064],
    [0,.104,.012,.107,.064],[0,.136,.007,.107,.061]],'#b5b2c1');
  relief(pocket,[[-.109,.125],[.111,.125],[.103,.058],[.006,.040],[-.100,.056]],
    .024,'#d6d4db',0,0,.071);
  box(pocket,.048,.087,.098,.022,.019,.008,'#9391a0');
  // The midsole has an upturned toe and raised heel cup. Keep the bottom
  // at the same ankle offset used by the walk and seated contact solvers.
  const shoeRing=(y,w,front,rear,rise)=>{
    const ring=[];
    for(let i=0;i<24;i++){
      const a=i*2*Math.PI/24, x=Math.cos(a), z=Math.sin(a);
      const toe=Math.max(z,0), end=z>=0?front:rear;
      ring.push(new THREE.Vector3(w*Math.sign(x)*Math.abs(x)**.70*(1+.08*toe),
        y+rise*toe**3, (z>=0?1:-1)*Math.abs(z)**.78*end+.033));
    }
    return ring;
  };
  loft(shoe,[shoeRing(-.121,.143,.241,.171,.027),shoeRing(-.110,.166,.247,.175,.029),
    shoeRing(-.075,.170,.249,.172,.033)],'#c4c3ca');
  loft(shoe,[shoeRing(-.079,.168,.249,.173,.031),shoeRing(-.065,.166,.250,.171,.027)],
    '#e3dfe0');
  loft(shoe,[shoeRing(-.063,.164,.245,.169,.026),shoeRing(-.025,.157,.226,.164,.014),
    shoeRing(.004,.147,.175,.156,0),shoeRing(.050,.132,.068,.143,0)],charcoal);
  for (let i=0;i<3;i++) for(const side of [-1,1]) {
    const lace=box(shoe,side*.038,.019+i*.011,.163-i*.035,.091,.009,.014,'#797a8b');
    lace.rotation.y=side*(.24+i*.045);
  }
  const heel=box(shoe,0,.024,-.126,.054,.056,.009,'#626375');
  heel.rotation.x=.12;
  for (const joint of [hip,knee,shoe]) batchStatic(joint);
  hip.position.set(side*.19,.887,side*.037);
  knee.position.y = -thighLength;
  shoe.position.y = -shinLength;
  hip.add(knee); knee.add(shoe);
  return {hip,knee,shoe};
}

function placeFoot({hip,knee,shoe}, forward, lift, pelvisDrop) {
  // Two-link inverse kinematics keeps the sole on the pavement during stance.
  const down = thighLength + shinLength - lift - pelvisDrop;
  const reach = Math.min(thighLength + shinLength, Math.hypot(forward, down));
  const thighAngle = Math.atan2(forward,down) + Math.acos(THREE.MathUtils.clamp(
    (thighLength**2 + reach**2 - shinLength**2) / (2*thighLength*reach), -1, 1));
  const bend = Math.PI - Math.acos(THREE.MathUtils.clamp(
    (thighLength**2 + shinLength**2 - reach**2) / (2*thighLength*shinLength), -1, 1));
  hip.rotation.x = -thighAngle;
  knee.rotation.x = bend;
  shoe.rotation.x = thighAngle - bend - lift*.65;
}

// The knit falls from the shoulder and bunches at the hip. Model the folds
// in the garment surface itself so an overhead or side camera sees the drape.
function shirtShell(parent) {
  const rows=[[.854,.348,.211],[.872,.373,.227],[.907,.370,.226],
    [.963,.364,.223],[1.045,.355,.212],[1.167,.332,.2],[1.289,.337,.198],
    [1.422,.355,.209],[1.497,.365,.190],[1.552,.345,.159],[1.605,.211,.137]];
  const loops=rows.map(([y,w,d])=>Array.from({length:40},(_,i)=>{
    const a=i*2*Math.PI/40, x=Math.cos(a), z=Math.sin(a);
    const front=Math.max(0,z), hem=THREE.MathUtils.clamp((1.30-y)/.42,0,1);
    const ripple=Math.sin(7*a+(y-.9)*6)+.5*Math.sin(11*a-(y-.9)*9);
    const ease=n=>Math.sign(n)*Math.pow(Math.abs(n),.77);
    return new THREE.Vector3(-.010*hem+w*ease(x)*(1+.051*hem*ripple),
      y+hem*(.011*ripple-.012*Math.max(0,-z))+.024*Math.abs(x)*Math.max(0,(y-1.42)*5),
      .008+ease(z)*d+.021*hem*ripple+.009*front*front);
  }));
  loft(parent,loops,navy);
}

function makeTorso() {
  const body = new THREE.Group();
  shirtShell(body);
  const neckSections=[[1.589,.119,.097,.003],[1.648,.113,.102,.007],
    [1.708,.109,.098,.010],[1.755,.136,.114,.018]];
  loft(body,neckSections.map(([y,w,d,z])=>Array.from({length:24},(_,i)=>{
    const a=i*Math.PI/12;return new THREE.Vector3(w*Math.cos(a),y,z+d*Math.sin(a));
  })),skin);
  const ring=(w,d,h)=>Array.from({length:32},(_,i)=>{
    const a=i*2*Math.PI/32, front=Math.max(0,Math.sin(a));
    return new THREE.Vector3(w*Math.cos(a),h-.055*front**2,.004+d*Math.sin(a));
  });
  loft(body,[ring(.184,.156,1.622),ring(.181,.155,1.634),ring(.135,.117,1.639),
    ring(.13,.112,1.620)],'#393949');
  const logo=relief(body,[[-.067,-.025],[-.041,-.025],[-.041,.003],[.063,.003],
    [.063,.039],[-.042,.039],[-.042,.018],[-.067,.018]],.006,'#ffc34e',.142,1.405,.212);
  logo.rotation.y=.16;
  const dash=box(body,.167,1.376,.207,.029,.026,.008,'#f8b947');
  dash.rotation.y=.16;
  return body;
}

function makeArm(side) {
  const upper = new THREE.Group(), lower = new THREE.Group();
  tailored(upper,[[side*.019,-.297,.003,.132,.149],[side*.019,-.251,.002,.143,.158],
    [side*.007,-.042,0,.127,.148],[-side*.016,.045,0,.119,.12],[-side*.052,.067,0,.082,.091]],navy);
  tailored(upper,[[side*.019,-.300,.003,.132,.149],[side*.019,-.271,.002,.136,.155]],'#3b3b4e');
  tailored(lower,[[0,-.296,.006,.060,.076],[0,-.155,.006,.066,.082],[0,.013,-.005,.071,.079]],skin);
  if (side===1) {
    tailored(lower,[[0,-.255,.004,.067,.083],[0,-.196,.004,.071,.085]],'#282936');
    part(lower,pebble,'#767a88',.043,-.22,.085).scale.set(.067,.066,.023);
    part(lower,pebble,'#303647',.045,-.220,.103).scale.set(.054,.053,.015);
    box(lower,.045,-.213,.120,.010,.027,.004,'#b5bdd0');
    const cord=box(lower,0,-.287,.006,.144,.028,.172,'#b34e52');
    cord.rotation.z=.075;
    part(lower,pebble,'#943e45',.068,-.286,.047).scale.set(.025,.027,.024);
  } else {
    box(lower,0,-.277,.006,.146,.026,.176,'#7e9597');
  }
  // Four slightly curled fingers, a thenar pad and a separate thumb meet
  // the wrist just under the bracelet. The hand still reaches the same IK tip.
  tailored(lower,[[0,-.367,.016,.058,.053],[0,-.344,.014,.067,.058],
    [0,-.309,.008,.067,.060],[0,-.284,.007,.052,.050]],skin);
  for (let i=0;i<4;i++) {
    const z=.057-i*.026, len=[.064,.069,.063,.048][i];
    const dx=side*(-.012+.005*i);
    tailored(lower,[[dx,-.347-len,z+.003,.021,.011],[dx+side*.007,-.346-len*.76,z,.024,.014],
      [dx+side*.022,-.356,z,.026,.016],[dx+side*.018,-.341,z,.022,.014]],skin);
  }
  const thumb=part(lower,pebble,skin,-side*.046,-.335,.061);
  thumb.scale.set(.029,.051,.027); thumb.rotation.z=-side*.49;
  batchStatic(upper);
  batchStatic(lower);
  upper.position.set(side*.349,1.520,.010);
  lower.position.set(0,-.308,0);
  upper.add(lower);
  return {upper,lower};
}

// The wrist and the tips have separate targets. The same tips carry the actual
// piece from the guest's dish, so it stays between the chopsticks as he eats.
// Keep navigation and vehicle reactions in world units. The illustrated NPC
// has a wider head than the traveller, but shares his pavement and furniture.
const bodyScale = new THREE.Vector3(.81,1.04,.86);
const headScale = .46;
const soleHeight = .019;
const soleOffset = soleHeight * (1-bodyScale.y);
const diningBaseY = .112;
const seatedDrop = .887 - (.615-soleOffset)/bodyScale.y;

function makeHandReach(right) {
  const shoulder=right.upper.position;
  const down=new THREE.Vector3(0,-1,0);
  const direction=new THREE.Vector3(), pole=new THREE.Vector3(), elbow=new THREE.Vector3(), segment=new THREE.Vector3();
  const armRotation=new THREE.Quaternion(), forearmRotation=new THREE.Quaternion();
  return (target,weight,poleY) => {
    direction.subVectors(target,shoulder);
    const upperLength=.308, lowerLength=.332;
    const d=THREE.MathUtils.clamp(direction.length(),.025,upperLength+lowerLength-.0001);
    direction.normalize();
    pole.set(1,poleY,-.40).addScaledVector(direction,-pole.dot(direction)).normalize();
    const along=(upperLength**2+d*d-lowerLength**2)/(2*d);
    elbow.copy(direction).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upperLength**2-along**2))).add(shoulder);
    armRotation.setFromUnitVectors(down,segment.subVectors(elbow,shoulder).normalize());
    forearmRotation.setFromUnitVectors(down,segment.subVectors(target,elbow).normalize());
    right.upper.quaternion.slerp(armRotation,weight);
    forearmRotation.premultiply(armRotation.invert());
    right.lower.quaternion.slerp(forearmRotation,weight);
  };
}

function makeDiningPose(shoulders, reachHand, head) {
  const sticks = new THREE.Group();
  for (const side of [-1,1]) {
    const shaft=part(sticks,new THREE.CylinderGeometry(.018,.008,1,8),'#b78450',side*.023,.5,0);
    shaft.rotation.z=-side*.029;
    box(sticks,side*.035,.88,0,.037,.06,.038,'#713c2e');
  }
  batchStatic(sticks);
  sticks.name='Lang Erxia chopstick tips';
  sticks.visible=false; shoulders.add(sticks);
  const wrist=new THREE.Vector3(), tip=new THREE.Vector3(), direction=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0), mouth=new THREE.Vector3();
  // The dish stands at a fixed point on the world table, whereas the mouth
  // moves with the actor. Express each in the shoulder rig before blending.
  const plate=new THREE.Vector3(-.134,1.122-diningBaseY-soleOffset,.710).divide(bodyScale);
  plate.y+=seatedDrop;
  const smooth=THREE.MathUtils.smoothstep, lerp=THREE.MathUtils.lerp;
  return (seated,time,reducedMotion) => {
    sticks.visible=seated>.5;
    if (seated<.005) return;
    const reach=reducedMotion?0:smooth(time,.24,.94)*(1-smooth(time,2.03,2.72));
    const bite=reducedMotion?0:smooth(time,1.16,1.77)*(1-smooth(time,1.99,2.50));
    wrist.set(lerp(.24,.20,reach),lerp(1.24,1.29,reach)+.39*bite,lerp(.15,.38,reach)+.07*bite);
    mouth.set(-.011,.146,.29).multiply(head.scale).applyQuaternion(head.quaternion).add(head.position);
    tip.set(.02,1.10,.45).lerp(plate,reach).lerp(mouth,bite);
    reachHand(wrist,seated,-.72);
    sticks.position.copy(tip);
    direction.subVectors(wrist,tip);
    sticks.scale.y=direction.length()*1.29;
    sticks.quaternion.setFromUnitVectors(up,direction.normalize());
  };
}

export function createWolfModel(scene, { x, z, angle = 0, stopId }) {
  const wolf = new THREE.Group();
  wolf.name = 'Lang Erxia';
  const head = makeWolfHead(), body = makeTorso();
  head.name='Lang Erxia · head';
  const glance=createResidentGlance(wolf);
  head.position.set(0,1.733,.013);
  head.scale.setScalar(headScale).divide(bodyScale);
  head.rotation.y=-.06;
  const left = makeArm(-1), right = makeArm(1);
  const pelvis = new THREE.Group(), shoulders = new THREE.Group();
  const legs = [makeLeg(-1),makeLeg(1)];
  left.upper.rotation.set(-.12,0,-.11);
  left.lower.rotation.x=-.10;
  batchStatic(body);
  shoulders.add(body,head,right.upper,left.upper);
  const reachHand=makeHandReach(right);
  const dine=makeDiningPose(shoulders,reachHand,head);
  pelvis.add(shoulders,...legs.map(leg => leg.hip));
  const figure=new THREE.Group();
  figure.scale.copy(bodyScale);
  figure.position.y=soleOffset;
  figure.add(pelvis);
  wolf.add(figure);
  // Each encounter stands on its landmark's existing porch or paved terrace.
  const terrace = {home:.18,library:.37,center:.325,grill:.22}[stopId] ?? .019;
  wolf.position.set(x,terrace-.019,z);
  wolf.rotation.y=angle;
  scene.add(wolf);
  // The elbow travels outwards while the wrist turns back towards the temple.
  // Keep both bone directions in model space, then convert the forearm to its
  // parent's frame. The fingers clear the loose sleeve and the cheek mid-lift.
  const down = new THREE.Vector3(0,-1,0);
  const aim = (x,y,z) => new THREE.Quaternion().setFromUnitVectors(down,new THREE.Vector3(x,y,z).normalize());
  const elbowLow=aim(.064,-.295,.037);
  const handLow=aim(-.017,-.33,.023);
  const handTarget = new THREE.Vector3();
  right.upper.quaternion.copy(elbowLow);
  right.lower.quaternion.copy(elbowLow).invert().multiply(handLow);
  let stride = 0, gait = 0, seated = 0;
  return {
    root:wolf, soleHeight,
    // The bridge between the lenses follows the head, pelvis, and whole-body
    // reaction, including when he is seated at the grill or airborne.
    getEyePosition(out) { return head.localToWorld(out.set(0,.357,.354)); },
    animate(elapsed, dt=0, motion) {
      const {speed=0, gesture='idle', gestureTime=0, reducedMotion=false, diningPose=null,diningTime=0,bump=null} = motion || {};
      const seconds = Math.min(.12,Math.max(0,dt));
      const velocity = Math.abs(speed);
      gait = reducedMotion ? 0 : THREE.MathUtils.damp(gait, Math.min(1,velocity/1.45), 12, seconds);
      if (!reducedMotion) stride = (stride + velocity*seconds*2*Math.PI/1.48) % (2*Math.PI);
      const wave = Math.sin(stride) * gait;
      const brace = bump && !reducedMotion ? Math.min(1,bump.tilt+.20*bump.lift) : 0;
      const drop = gait*(.073-.012*Math.cos(2*stride)) + (bump?.phase==='recover' ? .19*brace : 0);
      const dining=diningPose==='seated' || diningPose==='eating';
      seated=reducedMotion?Number(dining):THREE.MathUtils.damp(seated,Number(dining),10,seconds);
      // The stool and the guest dish have fixed world heights. Bring the
      // pelvis to the seat even when walking up from a raised patio.
      const seatDrop = seatedDrop + (wolf.position.y-diningBaseY)/bodyScale.y;
      pelvis.position.set(.018*wave,-THREE.MathUtils.lerp(drop,seatDrop,seated),0);
      shoulders.rotation.y=.082*wave;
      for (let i=0;i<legs.length;i++) {
        const angle = stride + i*Math.PI;
        const lift = Math.max(0,Math.cos(angle))**1.6 * .157 * gait;
        const leg=legs[i];
        placeFoot(leg,.25*Math.sin(angle)*gait/bodyScale.z,lift,drop);
        leg.hip.rotation.x=THREE.MathUtils.lerp(leg.hip.rotation.x,-1.37,seated);
        leg.knee.rotation.x=THREE.MathUtils.lerp(leg.knee.rotation.x,1.46,seated);
        leg.shoe.rotation.x=THREE.MathUtils.lerp(leg.shoe.rotation.x,-.09,seated);
      }
      // The inspection render calls animate(elapsed) without a world controller.
      const auto = motion == null;
      const phase = auto ? ((elapsed+2.4)%10.8)-5.43 : gestureTime;
      const envelope = THREE.MathUtils.smoothstep(phase,0,.64)*(1-THREE.MathUtils.smoothstep(phase,1.9,2.66));
      const greeting=gesture==='greet';
      const weight = reducedMotion ? Number(greeting) : envelope*(1-gait)*(1-seated);
      const think = gesture === 'think';
      const armPose = auto || gesture === 'glasses' || greeting || think ? weight : 0;
      right.upper.quaternion.copy(elbowLow);
      right.lower.quaternion.copy(elbowLow).invert().multiply(handLow);
      right.upper.rotateX(-.38*wave);
      left.upper.rotation.x = -.12+.38*wave;
      left.upper.rotation.z = -.11;
      left.lower.rotation.x = -.10-.87*seated;
      const biteTime=diningPose==='eating'?diningTime:0;
      const scan = gesture === 'look' ? weight*Math.sin(gestureTime*2.18) : 0;
      const breath = reducedMotion ? 0 : 1-gait;
      head.rotation.x=(think ? .17 : .047)*armPose + .014*breath*Math.sin(elapsed*1.20);
      if (greeting && !reducedMotion) head.rotation.x+=.18*THREE.MathUtils.smoothstep(phase,.70,1.03)*(1-THREE.MathUtils.smoothstep(phase,1.06,1.41));
      if (!reducedMotion && biteTime>0) head.rotation.x+=.12*THREE.MathUtils.smoothstep(biteTime,1.15,1.73)*(1-THREE.MathUtils.smoothstep(biteTime,2.05,2.71));
      head.rotation.z=(think ? -.10*weight : 0) + .036*breath*Math.sin(elapsed*.54);
      head.rotation.y=-.06 + .063*breath*Math.sin(elapsed*.43) + .53*scan - .047*wave;
      const look=glance(reducedMotion?null:motion?.visitor,seconds);
      head.rotation.y=THREE.MathUtils.lerp(head.rotation.y,look.yaw,look.weight*(1-armPose));
      if (armPose>0) {
        if (think) handTarget.set(.105,.045,.29);
        else handTarget.set(.40,.36,.35);
        handTarget.multiply(head.scale).applyQuaternion(head.quaternion).add(head.position);
        reachHand(handTarget,armPose,.15);
      }
      dine(seated,biteTime,reducedMotion);
      if (brace>0) {
        left.upper.rotation.z-=1.14*brace;
        left.lower.rotation.x-=.49*brace;
        right.upper.rotateZ(.93*brace);
        right.lower.rotateX(-.58*brace);
        if (bump.phase==='air') {
          const tuck=Math.min(1,bump.lift);
          legs[0].hip.rotation.x-=.62*tuck;
          legs[0].knee.rotation.x+=.94*tuck;
          legs[1].hip.rotation.x-=.23*tuck;
          legs[1].knee.rotation.x+=.51*tuck;
        }
      }
    },
  };
}
