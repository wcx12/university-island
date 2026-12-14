import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {createElevenHead} from './eleven-head.js';
import {createResidentGlance} from './resident-glance.js';

const navy='#36364d', jersey='#f6ede5', trim='#ec762c', pants='#33313c';
const skin='#eab18d', sole='#d9cdca', leather='#f0e8e4';
const down=new THREE.Vector3(0,-1,0), smooth=THREE.MathUtils.smoothstep, mix=THREE.MathUtils.lerp;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);

// All dimensions are in island units. +Z is the front and both soles touch y=0.
export function createElevenModel(scene,{x=0,y=0,z=0,yaw=0}={}) {
  const root=new THREE.Group(), body=new THREE.Group(), legs=new THREE.Group();
  const cube=new THREE.BoxGeometry(), pearl=new THREE.SphereGeometry(1,12,8);
  const mats=new Map(), originals=new Set([cube,pearl]);
  function mesh(group,g,color) {
    if (!mats.has(color)) mats.set(color,new THREE.MeshStandardMaterial({color,roughness:color===skin?.70:color===leather?.55:.92}));
    originals.add(g);
    const m=new THREE.Mesh(g,mats.get(color));
    m.castShadow=m.receiveShadow=true; group.add(m);
    return m;
  }
  function box(group,color,x,y,z,w,h,d) {
    const m=mesh(group,cube,color); m.scale.set(w,h,d); m.position.set(x,y,z); return m;
  }
  function oval(group,color,x,y,z,w,h,d) {
    const m=mesh(group,pearl,color); m.scale.set(w,h,d); m.position.set(x,y,z); return m;
  }
  function faces(group,color,points,indices) {
    const g=new THREE.BufferGeometry().setFromPoints(points); g.setIndex(indices); g.computeVertexNormals();
    return mesh(group,g,color);
  }
  function cut(group,color,rings) {
    const verts=rings.flat(), end=rings[0].length, indices=[];
    for(let j=1;j<rings.length;j++) for(let i=0;i<end;i++) {
      const a=(j-1)*end+i, b=(j-1)*end+(i+1)%end;
      indices.push(a,b,a+end,b,b+end,a+end);
    }
    for(let i=1;i<end-1;i++){
      const top=verts.length-end;
      indices.push(0,i+1,i,top,top+i,top+i+1);
    }
    return faces(group,color,verts,indices);
  }
  function ring(x,y,z,w,d,count=12,exponent=1) {
    const shape=a=>Math.sign(a)*Math.abs(a)**exponent;
    return Array.from({length:count},(_,i)=>{
      const a=i*2*Math.PI/count;
      return v(x+w*shape(Math.sin(a)),y,z+d*shape(Math.cos(a)));
    });
  }
  function shape(group,color,rows,segments,curve) {
    return cut(group,color,rows.map(row=>ring(...row,segments,curve)));
  }
  function line(group,color,pts,radius,closed=false) {
    const curve=new THREE.CatmullRomCurve3(pts,closed);
    return mesh(group,new THREE.TubeGeometry(curve,Math.max(6,pts.length*2),radius,6,closed),color);
  }

  // The shoulder straps, orange binding and underarm scoops share the same
  // garment surface. The navy undershirt shows through both real openings.
  const torso=new THREE.Group();
  shape(torso,skin,[[0,1.488,0,.091,.071],[0,1.628,.003,.087,.077]],14);
  function top(a) {
    const t=Math.abs(Math.atan2(Math.sin(a),Math.cos(a))), back=t>Math.PI/2;
    const h=back?Math.PI-t:t;
    return (back?1.483:1.429)+(.13-(back?.048:0))*smooth(h,.02,.83)-.278*smooth(h,.91,1.55);
  }
  function hem(a){return .829+.009*Math.cos(2*a)+.006*Math.sin(5*a);}
  function jerseyPoint(a,y,pad=0){
    const bulge=smooth(y,.98,1.39), h=smooth(y,1.41,1.56);
    const w=.243-.02*Math.sin(Math.PI*smooth(y,.83,1.37))+.048*bulge-.024*h;
    const d=.15-.014*Math.sin(Math.PI*smooth(y,.83,1.35))+.005*bulge-.04*h;
    const curve=q=>Math.sign(q)*Math.abs(q)**.76;
    return v((w+pad)*curve(Math.sin(a)),y,(d+pad)*curve(Math.cos(a))+.009*bulge);
  }
  const count=64, rows=[0,.045,.17,.29,.42,.56,.70,.82,.93,1];
  // Follow the jersey straps up and across the shoulders to the neck.
  // A closed raglan yoke fills the armholes even as the sleeves move.
  function shirtRim(yAt,neck=false) {
    return Array.from({length:count},(_,i)=>{
      const a=(i-.5)*2*Math.PI/count;
      return neck ? v(.088*Math.sin(a),yAt(a),.074*Math.cos(a)) : jerseyPoint(a,yAt(a),-.005);
    });
  }
  const shoulderTop=a=>Math.max(top(a)-.003,1.507+.020*Math.sin(a)**2);
  cut(torso,navy,[
    shirtRim(()=>1.231),shirtRim(()=>1.334),shirtRim(()=>1.422),shirtRim(shoulderTop),
    shirtRim(a=>1.530+.006*Math.cos(a),true)
  ]);
  const colors=new Map();
  // Construct adjacent panels in a single pass so their edges join exactly.
  for(let j=1;j<=rows.length;j++) for(let i=0;i<count;i++){
    const a=(i-.5)*2*Math.PI/count, b=(i+.5)*2*Math.PI/count;
    const edge=j===rows.length;
    const color=edge||Math.abs(Math.cos((a+b)*.5))<.21 ? trim : jersey;
    if(!colors.has(color)) colors.set(color,{pos:[],idx:[]});
    const {pos,idx}=colors.get(color), k=pos.length;
    function point(angle,level){
      const high=top(angle);
      const binding=.024+.017*(1-Math.abs(Math.sin(angle)));
      return jerseyPoint(angle,level===rows.length?high:mix(hem(angle),high-binding,rows[level]));
    }
    pos.push(point(a,j-1),point(b,j-1),point(a,j),point(b,j));
    idx.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  for(const [color,{pos,idx}] of colors) faces(torso,color,pos,idx);
  // Collegiate block numerals, applied directly onto the curved front and back.
  function number(side,offset){
    const pos=[], idx=[];
    const levels=[[-.127,-.046,.051],[-.102,-.046,.051],[-.102,-.019,.033],
      [-.059,-.019,.033],[0,-.019,.033],[.046,-.019,.033],[.093,-.019,.033],
      [.093,-.045,.033],[.123,-.045,.033],[.147,-.006,.033]];
    for(const [h,l,r] of levels) {
      for(const dx of [l,(l+r)/2,r]) {
        const a=(side===1?0:Math.PI)+(offset+dx)*3.18;
        pos.push(jerseyPoint(a,(side===1?1.15:1.18)+h,.0045));
      }
    }
    for(let i=1;i<levels.length;i++) for(let j=0;j<2;j++) {
      const k=(i-1)*3+j; idx.push(k,k+1,k+3,k+1,k+4,k+3);
    }
    faces(torso,trim,pos,idx);
  }
  for(const offset of [-.057,.057]) { number(1,offset); number(-1,offset); }
  batchStatic(torso);

  // Long, loose charcoal warm-ups break over white court shoes. Both uppers
  // sit above the same rubber tread even though one foot is set ahead.
  const walkingLegs=[];
  for(const side of [-1,1]){
    const fx=side*.132, fz=side<0?.047:-.023;
    const thigh=new THREE.Group(), shin=new THREE.Group(), foot=new THREE.Group();
    shape(foot,sole,[[0,.004,.045,.096,.158],[0,.023,.047,.102,.160],
      [0,.042,.045,.104,.158]],16,.64);
    shape(foot,leather,[[0,.036,.044,.103,.158],[0,.069,.045,.102,.151],
      [0,.089,.034,.091,.142],[0,.132,-.014,.087,.090]],16,.64);
    for(const z of [.027,.049,.071]) {
      const lace=box(foot,'#fff8ef',0,.117-z*.30,z,.084,.009,.012);
      lace.rotation.z=side*.055;
    }
    batchStatic(foot);
    shape(shin,pants,[[fx,.101,fz,.089,.079],[fx,.129,fz,.111,.091],
      [fx-side*.008,.189,fz-.005,.115,.10],[fx,.248,fz+.006,.106,.095],
      [fx+side*.009,.393,fz+.015,.11,.109],[fx+side*.013,.460,fz+.018,.113,.108],
      [fx+side*.011,.477,fz+.012,.103,.095]],12,.79);
    shape(thigh,pants,[[fx+side*.010,.421,fz+.014,.103,.097],[fx+side*.013,.458,fz+.018,.116,.110],
      [side*.119,.595,.003,.119,.109],[side*.108,.735,-.004,.128,.121],[side*.108,.875,0,.131,.119]],12,.79);
    // A back pocket seam helps the direction of the silhouette read in play.
    line(thigh,'#48444e',[v(fx-.054,.777,-.115),v(fx,.752,-.126),v(fx+.056,.779,-.111)],.003);
    batchStatic(thigh); batchStatic(shin);
    const hip=new THREE.Group(), knee=new THREE.Group(), ankle=new THREE.Group();
    hip.position.set(fx,.821,0); knee.position.set(0,-.363,fz+.017); ankle.position.set(0,-.343,-.017);
    thigh.position.set(-fx,-.821,0); shin.position.set(-fx,-.458,-fz-.017);
    foot.position.y=-.115; foot.rotation.y=side*.09;
    ankle.add(foot); knee.add(shin,ankle); hip.add(thigh,knee);
    walkingLegs.push({hip,knee,ankle,side});
  }
  shape(legs,pants,[[0,.742,.001,.223,.124],[0,.831,.001,.241,.14],[0,.882,0,.225,.131]],16,.8);
  batchStatic(legs);
  for(const leg of walkingLegs) legs.add(leg.hip);

  const upperLength=.303, foreLength=.265;
  function arm(side) {
    const upper=new THREE.Group(), lower=new THREE.Group(), hand=new THREE.Group();
    shape(upper,skin,[[0,-upperLength-.008,0,.061,.060],[0,-.184,0,.082,.077], [0,-.11,0,.084,.071]],12);
    shape(upper,navy,[[0,-.220,.001,.108,.099],[0,-.207,0,.113,.101],[0,-.071,0,.116,.108],
      [0,-.012,.002,.111,.093],[side*-.027,.035,-.002,.078,.061]],14,.83);
    oval(lower,skin,0,0,0,.063,.062,.057);
    shape(lower,skin,[[0,-foreLength,0,.037,.039],[0,-.213,0,.044,.047],
      [0,-.109,0,.059,.058],[0,-.032,0,.064,.060],[0,.011,0,.059,.051]],12);
    shape(hand,skin,[[0,-.104,.008,.027,.023],[0,-.094,.007,.042,.030],
      [0,-.049,.004,.048,.031],[0,-.010,0,.039,.036],[0,.012,0,.035,.033]],12,.72);
    oval(hand,skin,-side*.041,-.048,.018,.020,.041,.022).rotation.z=-side*.37;
    batchStatic(upper); batchStatic(lower); batchStatic(hand);
    upper.position.set(side*.242,1.490,-.003);
    lower.position.y=-upperLength; hand.position.y=-foreLength;
    upper.add(lower); lower.add(hand); body.add(upper);
    return {side,upper,lower,hand};
  }
  const arms=[arm(-1),arm(1)], head=createElevenHead();
  head.position.set(0,1.567,.006);
  const ball=new THREE.Group(), radius=.169;
  const sphere=mesh(ball,new THREE.SphereGeometry(radius,32,20),'#dd722e');
  sphere.name='Pebbled basketball';
  function seam(sample) {
    const pts=Array.from({length:56},(_,i)=>sample(i*2*Math.PI/56).multiplyScalar(radius));
    line(ball,'#753d2c',pts,.0029,true);
  }
  seam(t=>v(Math.cos(t),Math.sin(t),0));
  seam(t=>v(Math.cos(t),0,Math.sin(t)));
  // These panel seams bow around the poles, as on a regulation eight-panel ball.
  for(const side of [-1,1]) seam(t=>{
    const longitude=side*(.89+.25*Math.cos(2*t)), c=Math.cos(t);
    return v(c*Math.cos(longitude),Math.sin(t),c*Math.sin(longitude));
  });
  batchStatic(ball);
  for(const g of originals) g.dispose();
  for(const m of mats.values()) m.dispose();
  root.name='Eleven'; head.name='Eleven · glasses and parted hair'; ball.name='Eleven · basketball';
  body.add(torso,head); root.add(legs,body,ball);
  root.position.set(x,y,z); root.rotation.y=yaw; scene.add(root);
  const aim=new THREE.Vector3(), bend=new THREE.Vector3(), elbow=new THREE.Vector3(), dir=new THREE.Vector3(), rot=new THREE.Quaternion();
  const wrist=new THREE.Vector3(), palm=new THREE.Vector3(), pole=new THREE.Vector3();
  const palmPad=new THREE.Vector3(), bodyInverse=new THREE.Quaternion();
  function poseArm(arm,target,handDirection,bendHint) {
    const {upper,lower,hand}=arm;
    aim.subVectors(target,upper.position);
    const distance=THREE.MathUtils.clamp(aim.length(),.04,upperLength+foreLength-.0001);
    aim.normalize();
    bend.copy(bendHint).addScaledVector(aim,-aim.dot(bendHint)).normalize();
    const along=(upperLength**2-foreLength**2+distance**2)/(2*distance);
    elbow.copy(aim).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upperLength**2-along**2)));
    upper.quaternion.setFromUnitVectors(down,dir.copy(elbow).normalize());
    rot.setFromUnitVectors(down,aim.multiplyScalar(distance).sub(elbow).normalize());
    lower.quaternion.copy(upper.quaternion).invert().multiply(rot);
    hand.quaternion.copy(rot).invert().multiply(rot.setFromUnitVectors(down,handDirection.normalize()));
  }
  let stride=0, gait=0, wasDribbling=false, catchTime=1;
  const catchPoint=new THREE.Vector3();
  const glance=createResidentGlance(root);
  function update(elapsed,dt=0,state={}) {
    if (state.paused) return;
    const reduced=Boolean(state.reducedMotion || state.reduced), t=reduced?0:elapsed;
    const beat=t%12, gesture=state.gesture??'idle';
    const localTime=reduced?0:state.gestureTime??t;
    const speed=Math.abs(state.speed??0);
    gait=reduced?0:THREE.MathUtils.damp(gait,Math.min(1,speed/1.25),12,Math.min(.15,dt));
    stride=(stride+speed*Math.min(.15,dt)*5.7)%(2*Math.PI);
    for(const {hip,knee,ankle,side} of walkingLegs) {
      const phase=stride+(side<0?Math.PI:0), swing=Math.max(0,Math.sin(phase))*gait;
      hip.rotation.x=-.37*Math.cos(phase)*gait-.21*swing;
      knee.rotation.x=.58*swing;
      ankle.rotation.x=-hip.rotation.x-knee.rotation.x;
      // Preserve the planted shoe's height while the opposite foot swings.
      const a=hip.rotation.x,b=a+knee.rotation.x;
      const ankleY=knee.position.y*Math.cos(a)-knee.position.z*Math.sin(a)
        +ankle.position.y*Math.cos(b)-ankle.position.z*Math.sin(b);
      hip.position.y=.115-ankleY+.066*swing*swing;
    }
    const lift=gesture==='glasses'||gesture==='greet' ?
      (reduced ? 0 : smooth(localTime,0,.29)*(1-smooth(localTime,.58,.86))) : gesture==='idle' ?
      smooth(beat,3,3.5)*(1-smooth(beat,4.15,4.65)) : 0;
    const breathing=reduced?0:Math.sin(t*1.65);
    const trayLean=state.trayTarget ? (1-smooth(state.trayTarget.y,1,1.18))*(.55+.45*smooth(state.trayTarget.z,.26,.40)) : 0;
    body.rotation.x=.13*trayLean;
    // Lean over the table from the hips before setting down a low tray.
    body.position.y=.004*breathing+.01*Math.cos(2*stride)*gait+.82*(1-Math.cos(body.rotation.x))-.051*trayLean;
    body.position.z=-.82*Math.sin(body.rotation.x);
    body.rotation.y=.039*Math.cos(stride)*gait;
    const visitor=state.active && state.mode==='walk' && !reduced ? state : null;
    const look=glance(visitor,dt,state.available);
    // Both palms are occupied at lunch. A single chin dip reads as a greeting
    // without interrupting tray contact or the other hand-authored actions.
    const focus=look.weight*(state.trayTarget?1:1-lift);
    const nod=smooth(look.age,.22,.46)*(1-smooth(look.age,.46,.84));
    const pitch=state.trayTarget ? .075 : .049*lift;
    head.rotation.set(mix(pitch,.22*nod-.035,focus)+.016*breathing,
      mix(-.065+.065*Math.sin(t*.64),look.yaw,focus)-body.rotation.y,-.036*lift);
    ball.visible=state.ballVisible!==false && !state.trayTarget;
    const dribble=ball.visible && gesture==='dribble' && !reduced;
    if (dribble && !wasDribbling) {catchPoint.copy(ball.position);catchTime=0;}
    wasDribbling=dribble;
    const wave=reduced?0:Math.cos(localTime*2*Math.PI*1.28);
    const arc=1-(Math.acos(wave)/Math.PI)**2;
    const pass=gesture==='pass' ? smooth(localTime,0,.26) : 0;
    const ballY=dribble ? radius+.79*arc : 1.108+body.position.y+.08*pass;
    ball.position.set(dribble?.410:.300-.09*pass,ballY,dribble?.238:.079+.37*pass);
    const tuck=gesture==='tuck' ? reduced?1:smooth(localTime,0,.48) : 0;
    if (gesture==='tuck') {
      ball.position.set(mix(.21,-.268,tuck),mix(1.188,1.119,tuck)+body.position.y,mix(.449,.147,tuck));
    }
    if (dribble && catchTime<.28) {
      catchTime+=dt;
      ball.position.lerp(catchPoint,1-smooth(catchTime,0,.28));
    }
    ball.rotation.set(.29+(dribble?.24*wave:0),-.66,.19);
    if (state.trayTarget) {
      // The scene moves the tray in root-local coordinates. Fit the two
      // palm pads to its underside even while his shoulders are breathing.
      const tray=state.trayTarget;
      bodyInverse.copy(body.quaternion).invert();
      for(const arm of arms) {
        const side=arm.side;
        palm.set(-side*.39,.04,.92).normalize().applyQuaternion(bodyInverse);
        rot.setFromUnitVectors(down,palm);
        palmPad.set(0,-.071,.024).applyQuaternion(rot);
        wrist.set(tray.x+side*.197,tray.y-.016,tray.z-.068)
          .sub(body.position).applyQuaternion(bodyInverse).sub(palmPad);
        pole.set(side,-.2,-.25);
        poseArm(arm,wrist,palm,pole);
      }
      return;
    }
    if (gesture==='tuck') {
      wrist.set(mix(-.318,-.368,tuck),mix(.945,1.018,tuck),mix(.040,.207,tuck));
      palm.set(.72,.45,.36);
    } else {
      wrist.set(-.318+.044*lift,.945+.802*lift,.040+.194*lift+.17*Math.cos(stride)*gait*(1-lift));
      palm.set(.05+.66*lift,-1+1.86*lift,.07-.17*lift);
    }
    pole.set(-1,.11,-.24+1.22*lift); poseArm(arms[0],wrist,palm,pole);
    if (state.palmTap) {
      // Solve against the student's animated hand in world space. The visitor
      // may be anywhere along the wing while calling for the final pass.
      wrist.copy(state.palmTap); body.worldToLocal(wrist);
      palm.set(-.14,.22,.96).normalize();
      wrist.addScaledVector(palm,-.074);
    } else if(dribble){
      const reach=1-smooth(arc,.11,.94);
      wrist.set(.406,1.167-.225*reach,.204+.039*reach);
      palm.set(-.12,-.66,.80);
    } else if(gesture==='pass'){
      wrist.set(.417-.193*pass,1.028+.132*pass,.141+.3*pass); palm.set(-.36,.06,.97);
    } else if(gesture==='lift') {
      const curl=.5-.5*Math.cos(localTime*2*Math.PI/2.4);
      wrist.set(.322,.960+.372*curl,.121+.127*Math.sin(Math.PI*curl)+.019*curl);
      palm.set(-.16,-1+1.81*curl,.48);
    } else if(gesture==='eat') {
      const phase=(localTime%3.3)/3.3;
      const bite=smooth(phase,.22,.49)*(1-smooth(phase,.58,.86));
      wrist.set(.244-.116*bite,1.068+.571*bite,.348-.130*bite);
      palm.set(-.27,-.28+1.14*bite,.65-.62*bite);
      head.rotation.x+=.08*bite;
    } else if(ball.visible) {
      wrist.set(.417,1.028,.141); palm.set(-.59,-.48,.72);
    } else {
      wrist.set(.319,.945,.063-.17*Math.cos(stride)*gait); palm.set(-.05,-1,.07);
    }
    pole.set(1,-.05,-.29); poseArm(arms[1],wrist,palm,pole);
  }
  update(0,0);
  return {root,ball,hand:arms[1].hand,update,dispose(){
    root.removeFromParent();
    root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }};
}
