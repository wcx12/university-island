import * as THREE from 'three';

// The same simple surfaces can join the street's static batches. Wheel treads,
// spokes and guards are shared by all three parking bays.
const rubber='#273836', rim='#d3d6c6', alloy='#91a49c', ink='#305650';
const amber='#eca52c', blue='#3a91bc', mint='#57afa0', cream='#eee5cc';
const tyre=new THREE.TorusGeometry(.367,.033,5,24);
const sidewall=new THREE.RingGeometry(.321,.342,24);
const fender=new THREE.TorusGeometry(.424,.019,4,12,2.15);
const paintDisc=new THREE.RingGeometry(.088,.110,16);
const cushion=new THREE.SphereGeometry(1,10,5);
const mudFlap=new THREE.CircleGeometry(.305,14,0,Math.PI);
const cable=new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
  new THREE.Vector3(.286,1.24,.204),new THREE.Vector3(.51,1.21,.278),
  new THREE.Vector3(.48,1.07,.185),new THREE.Vector3(.38,1.014,.03)),7,.007,4);
const metal=new THREE.MeshStandardMaterial({color:rim,roughness:1,flatShading:true});
const dark=new THREE.MeshStandardMaterial({color:rubber,roughness:1,flatShading:true});
const chalk=new THREE.MeshStandardMaterial({color:cream,roughness:1,flatShading:true});
const leather=new THREE.MeshStandardMaterial({color:'#764733',roughness:1,flatShading:true});
const ochre=new THREE.MeshStandardMaterial({color:amber,roughness:1,flatShading:true});

function part(g,geometry,material,x,y,z) {
  const m=new THREE.Mesh(geometry,material);
  m.position.set(x,y,z);m.receiveShadow=m.castShadow=true;g.add(m);
  return m;
}

function basket({box},bike,frame,books) {
  const x=.688;
  box(bike,x,.93,0,.36,.027,.39,ink);
  // Tapered wire sides and an open top, mounted to the steering column.
  box(bike,.45,.96,0,.16,.07,.105,alloy);
  box(bike,x+.184,1.035,0,.023,.067,.134,frame);
  box(bike,x+.200,1.035,0,.012,.046,.103,cream);
  for (const s of [-1,1]) {
    box(bike,x+s*.194,1.18,0,.022,.027,.45,frame);
    box(bike,x,1.18,s*.215,.40,.027,.022,frame);
    for (let k=-2;k<=2;k++) {
      box(bike,x+k*.09,1.054,s*.202,.014,.244,.014,ink).rotation.x=s*.11;
      box(bike,x+s*.182,1.054,k*.092,.014,.244,.014,ink).rotation.z=-s*.10;
    }
    box(bike,x+s*.181,1.043,0,.014,.014,.412,ink);
    box(bike,x,1.043,s*.201,.375,.014,.014,ink);
  }
  if (books) {
    // A pair of lecture notebooks lean against the back of the basket.
    for (const [dx,h,c] of [[-.068,.34,'#c46540'],[.006,.295,'#edcd75']]) {
      for (const side of [-1,1]) box(bike,x+dx+.025*side,.942+h/2,0,.01,h,.30,c).rotation.z=.16;
      box(bike,x+dx,.942+h/2,0,.044,h-.012,.285,cream).rotation.z=.16;
    }
  }
}

function bicycle(kit,group,frame,id) {
  const {box,beam,cylinder}=kit;
  const city=id%3!==1, saddle=city?dark:leather;
  const crank=[-.045,.395,0], seat=[-.202,.91,0], stem=[.396,.905,0];
  for (const s of [-1,1]) {
    const x=s*.62;
    part(group,tyre,dark,x,.40,0);
    for (const side of [-1,1]) {
      part(group,sidewall,metal,x,.40,side*.01).rotation.y=side<0?Math.PI:0;
    }
    // Five diameters read as ten thin spokes even obliquely.
    for (let j=0;j<5;j++) {
      const spoke=box(group,x,.4,0,.658,.010,.010,alloy);
      spoke.rotation.z=j*Math.PI/5+id*.64;
    }
    beam(group,[x,.4,-.082],[x,.4,.082],.039,alloy);
    const a=id*.64+s*2*Math.PI/5;
    box(group,x+.263*Math.cos(a),.4+.263*Math.sin(a),0,.069,.023,.023,amber).rotation.z=a;
    if (city) part(group,fender,metal,x,.4,0).rotation.z=s>0?.71:.31;
    if(frame===amber && s<0) for(const side of [-1,1]) {
      part(group,mudFlap,ochre,x,.4,side*.02).rotation.y=side<0?Math.PI:0;
    }
    // Fork and rear stays clear both sides of the rim.
    for(const side of [-1,1]) {
      const hub=[x,.40,side*.056];
      const top=s>0?stem:seat;
      beam(group,hub,[top[0],top[1],side*.037],s>0?.026:.018,frame);
      if(s<0) beam(group,hub,[crank[0],crank[1],side*.045],.016,frame);
    }
  }
  beam(group,crank,seat,.038,frame);
  beam(group,seat,[-.24,1.047,0],.026,alloy);
  part(group,cushion,saddle,-.265,1.075,0).scale.set(.127,.049,.112);
  part(group,cushion,saddle,-.141,1.072,0).scale.set(.105,.035,.048);
  beam(group,crank,stem,city?.055:.039,frame);
  if (!city) beam(group,seat,[.37,.989,0],.034,frame);
  else beam(group,[-.12,.59,0],[.195,.66,0],.026,frame);
  beam(group,stem,[.35,1.051,0],.044,frame);
  beam(group,[.35,1.051,0],[.33,1.223,0],.025,alloy);
  beam(group,[.33,1.223,-.14],[.33,1.223,.14],.019,alloy);
  for(const s of [-1,1]) {
    beam(group,[.33,1.223,s*.14],[.25,1.26,s*.235],.019,alloy);
    beam(group,[.25,1.26,s*.235],[.21,1.26,s*.35],.026,city?rubber:'#815644');
    beam(group,[.27,1.24,s*.206],[.305,1.21,s*.317],.010,alloy);
    part(group,cable,dark,0,0,0).scale.z=s;
  }
  cylinder(group,.25,1.293,.224,.027,.041,.043,alloy,8);
  box(group,-.325,.436,.084,.63,.061,.041,city?frame:alloy);
  beam(group,[-.045,.395,-.084],[-.045,.395,.084],.093,ink);
  for (const s of [-1,1]) {
    const a=.47+id*1.1, kx=-.045+s*.16*Math.cos(a),ky=.395+s*.16*Math.sin(a);
    beam(group,[-.045,.395,s*.098],[kx,ky,s*.098],.016,alloy);
    box(group,kx,ky,s*.157,.103,.031,.132,rubber);
  }
  // A stand touches the pavement even on a partly backed-out bicycle.
  beam(group,[-.16,.38,-.041],[-.273,.014,-.218],.015,ink);
  if(city) {
    basket(kit,group,frame,id===0);
    box(group,-.53,.786,0,.11,.105,.156,ink);
    box(group,-.958,.67,0,.036,.083,.084,ink).rotation.z=-.51;
    box(group,-.977,.681,0,.024,.061,.063,'#dd5033').rotation.z=-.51;
  } else {
    box(group,-.649,.84,0,.52,.046,.176,alloy);
    for (const s of [-1,1]) beam(group,[-.62,.4,s*.067],[-.826,.84,s*.067],.014,alloy);
    for (const u of [-.71,-.622]) box(group,u,.84,0,.027,.06,.186,rubber);
    box(group,-.909,.834,0,.034,.045,.143,'#c23c26');
    beam(group,[.36,1.145,0],[.46,1.145,0],.05,ink);
    beam(group,[.46,1.145,0],[.48,1.145,0],.044,cream);
  }
}

// A double-sided enamel bicycle marker, with no font or texture dependency.
function marker({box,beam},g,x) {
  box(g,x,.89,.974,.073,1.78,.078,ink);
  box(g,x,1.82,.974,.92,.555,.077,cream);
  box(g,x,1.82,.974,.877,.508,.087,ink);
  for(const s of [-1,1]) {
    const z=.974+s*.048;
    for (const u of [-.212,.212]) part(g,paintDisc,chalk,x+u,1.75,z).rotation.y=s>0?0:Math.PI;
    const path=[[-.212,0],[-.003,0],[.13,.163],[-.068,.148],[-.212,0]];
    for (const [a,b] of [[path[1],[-.085,.20]],[[-.14,.20],[-.044,.20]],[[.21,0],[.11,.24]],[[.11,.24],[.183,.24]],
      ...path.slice(1).map((p,i)=>[path[i],p])]) {
      beam(g,[x+a[0],1.75+a[1],z],[x+b[0],1.75+b[1],z],.012,cream);
    }
  }
}

export function addCampusBikes(kit) {
  const {group,box,groundBox,obstacles}=kit;
  function bay(x,z,width,reverse,slots,sign=false) {
    const g=group();
    g.name='Campus bicycle parking';
    const direction=reverse?-1:1, step=width/slots.length, top=.094;
    g.position.set(x,top,z);g.rotation.y=reverse?Math.PI:0;
    const pad=groundBox(g,0,-top/2,0,width,top,2.56,'#9a9f93');
    pad.castShadow=false;
    const line=(x,z,w,d,color)=>{ box(g,x,.003,z,w,.006,d,color).castShadow=false; };
    line(0,-1.17,width-.184,.042,cream);
    line(0,1.17,width-.184,.042,cream);
    line(0,1.231,width,.08,'#dac8a8');
    for (const s of [-1,1]) line(s*(width/2-.092),0,.04,2.31,cream);
    for (let i=0;i<slots.length;i++) {
      const offset=(i+.5)*step-width/2;
      if (i) line(offset-step/2,-.21,.032,1.86,'#dcd6b9');
      // Wheel slots, one of them unoccupied. The rider can walk between
      // the two bays along the full width of the pedestrian crossing.
      box(g,offset,.032,1.112,step-.004,.06,.098,ink);
      for (const s of [-1,1]) {
        box(g,offset+s*.12,.238,1.112,.035,.428,.043,alloy);
        box(g,offset+s*.12,.222,.493,.035,.489,.043,alloy).rotation.x=-.43;
        box(g,offset+s*.12,.446,.753,.035,.038,.759,alloy);
      }
      box(g,offset,.45,1.112,.274,.044,.047,ink);
      const slot=slots[i];
      if (slot) {
        const [frame,id,angle,shift]=slot;
        const bike=group(g);
        bike.rotation.y=Math.PI/2+angle;
        bike.position.set(offset+.62*Math.sin(angle),0,.631+shift-.62*Math.cos(angle));
        bicycle(kit,bike,frame,id);
      }
      // Two short colliders follow the wheel line and leave the empty bay
      // accessible. The low bikes do not force the follow camera overhead.
      for (const end of slot ? [-1,1] : [1]) {
        const dx=slot ? (end<0?1.03:.16)*Math.sin(slot[2]) : 0;
        const centre=slot ? (end<0?-.535:.56) : .752;
        obstacles.push({x:x+direction*(offset+dx),z:z+direction*centre,
          halfX:slot ? (end<0?.35:.23) : .14,halfZ:slot ? .498 : .381});
      }
    }
    if (sign) {
      marker(kit,g,-width/2+step);
      obstacles.push({x:x+direction*(-width/2+step),z:z+direction*.974,halfX:.1,halfZ:.106});
    }
  }
  bay(12.38,-32.125,4.28,false,[[amber,0,.14,-.022],[blue,1,.13,.012],null,[mint,2,-.17,-.085]],true);
  bay(19.23,-32.125,3.46,false,[[blue,3,.14,-.1],['#b25c45',4,-.085,.04],[amber,5,-.19,.012]]);
  bay(-19.425,.39,2.55,true,[[mint,6,-.05,.018],[blue,7,-.29,-.018]]);
  // Short stone apron connects to the oblique path by the student centre.
  // Its far end slips just under the higher walking surface.
  const apron=groundBox(kit.root,-19.425,.043,3.01,2.55,.086,2.71,'#c8bca5');
  apron.castShadow=false;
}
