import {inkSurface} from './ink.js';
import * as THREE from 'three';
import {roadDistance} from './geography.js';

const {damp,smoothstep,lerp}=THREE.MathUtils;
const tau=2*Math.PI;
const profiles=[
  // jacket, cuffs, trousers, bag / book, skin, hair, height scale, haircut
  [0xa54e33,0x72342c,0x354653,0x314143,0xe6aa83,0x292124,1.06,'cap'],
  [0x63847a,0x355450,0x424055,0xd7a865,0xf1bf9d,0x443133,.98,'pony'],
  [0xf1ddbb,0xc0a88b,0x576a79,0x88523d,0xf3bd94,0x30262b,1.01,'bob'],
  [0x364f70,0x223246,0xab9670,0x558492,0xe6ad89,0x282634,1.075,'side'],
  [0x747994,0x414860,0x35323e,0xb07e48,0xeeb999,0x342926,1.05,'side'],
  [0xb98455,0x804e39,0x3c5362,0x9e433c,0xf0b28f,0x382f32,.99,'bob'],
];

// Each visitor draws as one skinned mesh including their belongings.
// Sections are horizontal contours in the local space of the moving joint.
function student(index) {
  const [coat,cuff,pants,bag,skin,hair,scale,cut]=profiles[index];
  const bones=[],pos=[],indices=[],colors=[],skinIndices=[],weights=[],tint=new THREE.Color();
  function joint(parent,x,y,z) {
    const b=new THREE.Bone();
    b.position.set(x,y,z);
    parent?.add(b);bones.push(b);
    return b;
  }
  function sew(bone,color,rows,n=10,power=1) {
    const first=pos.length/3, jointIndex=bones.indexOf(bone);
    const round=v=>Math.sign(v)*Math.abs(v)**power;
    for (const [i,[y,rx,rz,x=0,z=0,shade]] of rows.entries()) {
      tint.setHex(shade??color);
      for (let j=0;j<n;j++) {
        const a=j*tau/n, u=first+i*n+j, v=first+i*n+(j+1)%n;
        pos.push(x+rx*round(Math.cos(a)),y,z+rz*round(Math.sin(a)));
        const cheek=bone===head && color===skin && i===3 && Math.cos(a)>.5 && Math.abs(Math.sin(a))>.32;
        colors.push(tint.r,tint.g*(cheek?.78:1),tint.b*(cheek?.87:1));
        skinIndices.push(jointIndex,0,0,0);weights.push(1,0,0,0);
        if (i) indices.push(u-n,u,v-n,v-n,u,v);
      }
    }
    const last=first+(rows.length-1)*n;
    for(let j=1;j<n-1;j++) indices.push(first,first+j,first+j+1,last,last+j+1,last+j);
  }
  function pebble(b,c,x,y,z,a,h,d,n=8) {
    sew(b,c,[[y-h,a*.26,d*.26,x,z],[y-h*.55,a*.85,d*.84,x,z],
      [y,a,d,x,z],[y+h*.55,a*.85,d*.84,x,z],[y+h,a*.26,d*.26,x,z]],n);
  }
  function band(b,c,x,y,z,a,h,d) {
    sew(b,c,[[y-h/2,a/2,d/2,x,z],[y+h/2,a/2,d/2,x,z]],8,.21);
  }
  const hips=joint(null,0,.87,0),body=joint(hips,0,0,0),head=joint(body,.02,.687,0);
  const book=index%2;
  const ink=0x332a2c, canvas=0xf2e6d4, sole=0xc7baa4;
  sew(body,skin,[[.515,.092,.082,0,0,0xbf8569],[.726,.071,.081]]);
  sew(head,skin,[
    [.003,.055,.053,.054],[.022,.086,.092,.03],[.074,.139,.125,.005],
    [.143,.16,.157,-.009,0,0xe6a787],[.20,.164,.16,-.01],[.262,.16,.159,-.012],
    [.317,.155,.141,-.017],[.368,.102,.121,-.022],[.405,.052,.052,-.026],
  ],18,.84);
  sew(head,skin,[[.11,.004,.014,.15],[.123,.017,.019,.156],[.17,.009,.008,.152]],8);
  pebble(head,0x994f43,.144,.074,0,.005,.005,.032);
  for (const s of [-1,1]) {
    pebble(head,skin,-.014,.137,s*.154,.034,.054,.026);
    pebble(head,0xfff2dd,.14,.168,s*.066,.012,.016,.034);
    pebble(head,ink,.152,.169,s*.064,.007,.017,.015);
    pebble(head,0xfff7df,.159,.175,s*.063,.002,.004,.004,5);
    pebble(head,ink,.142,.187,s*.066,.009,.007,.038);
    pebble(head,hair,.14,.219,s*.067,.009,.008,.039);
    if (cut==='side') {
      for (const y of [.134,.204]) band(head,ink,.165,y,s*.067,.009,.008,.104);
      for (const z of [.018,.117]) band(head,ink,.165,.169,s*z,.009,.068,.008);
      band(head,ink,.16,.194,0,.014,.009,.036);
      band(head,ink,.115,.193,s*.118,.099,.009,.008);
      band(head,ink,.067,.193,s*.137,.01,.009,.045);
      band(head,ink,.031,.193,s*.158,.077,.009,.008);
    }
  }
  const fringe=cut==='bob' ? .06 : cut==='pony' ? .1 : .12;
  sew(head,hair,[[fringe,.083,.16,-.097],[.192,.139,.175,-.051],
    [.274,.18,.184,-.015],[.35,.169,.171,-.014],[.404,.117,.109,-.032],[.425,.045,.042,-.037]],16);
  if (cut==='cap') {
    sew(head,0xa4362d,[[.243,.196,.195,-.009,0,0x722b26],[.285,.204,.2,-.01],[.36,.188,.186,-.017],[.409,.158,.153,-.024],[.44,.111,.097,-.02],[.46,.023,.021,-.02]],14);
    pebble(head,cuff,.164,.261,0,.125,.017,.153,12);
    band(head,canvas,.18,.316,0,.011,.045,.057);
  } else {
    for(const s of [-1,1]) {
      sew(head,hair,[[fringe-.018,.037,.026,.042,s*.146],[.193,.077,.039,.042,s*.139],
        [.319,.089,.05,.067,s*.121],[.391,.079,.073,.04,s*.089]],10);
    }
    for(let i=-2;i<=2;i++) {
      const z=i*.052,x=.166-i*i*.009;
      sew(head,hair,[[.236+.054*(i%2===0),.004,.006,x,z-.033],[.317,.025,.045,x-.002,z],
        [.363,.047,.051,x-.027,z+.016],[.415-.01*Math.abs(i),.037,.038,.055,z+.024]],8);
    }
    if(cut==='pony') {
      pebble(head,cuff,-.187,.308,0,.059,.057,.06);
      sew(head,hair,[[-.116,.026,.038,-.235],[-.043,.052,.092,-.264],[.165,.067,.083,-.245],
        [.292,.056,.079,-.238],[.358,.032,.057,-.217]]);
    }
  }
  // Knit hem, raglan sleeves and a loose hood that rests against the bag.
  sew(hips,pants,[[-.055,.09,.132],[-.009,.133,.173],[.087,.128,.174]]);
  sew(body,coat,[[.01,.138,.181,0,0,cuff],[.064,.148,.197,0,0,cuff],[.08,.159,.209],
    [.235,.143,.191],[.412,.16,.207],[.517,.146,.214],[.568,.127,.168],[.59,.076,.092]],12,.83);
  sew(body,cuff,[[.565,.115,.14],[.615,.101,.115]],12);
  if(!book) {
    pebble(body,coat,-.115,.546,0,.113,.081,.164);
    sew(body,bag,[[.051,.065,.132,-.18],[.094,.094,.159,-.207],[.395,.092,.146,-.21],
      [.49,.066,.109,-.179]],12,.6);
    band(body,bag,-.297,.179,0,.06,.174,.239);
    band(body,ink,-.328,.239,0,.012,.012,.207);
    band(body,canvas,-.327,.157,0,.013,.046,.077);
    for(const s of [-1,1]) {
      band(body,bag,-.06,.122,.168*s,.22,.051,.037);
      sew(body,bag,[[.108,.024,.027,.053,s*.178],[.312,.021,.024,.134,s*.119],
        [.473,.024,.027,.136,s*.119],[.56,.026,.027,.098,s*.138],[.577,.047,.029,.043,s*.139]],8,.6);
      band(body,ink,.153,.384,s*.117,.023,.045,.046);
      band(body,canvas,.159,.386,s*.117,.02,.009,.043);
    }
    band(body,cuff,.156,.437,0,.012,.115,.012);
  } else {
    // A closed notebook, page block and the elastic strap on the front.
    band(body,bag,.178,.32,.025,.078,.31,.231);
    band(body,canvas,.187,.32,.032,.037,.296,.226);
    band(body,cuff,.216,.32,-.059,.006,.306,.012);
    band(body,canvas,.217,.406,.058,.007,.041,.102);
  }
  const limbs=[];
  for(const s of [-1,1]) {
    const shoulder=joint(body,0,.476,s*.213),elbow=joint(shoulder,0,-.26,0);
    const thigh=joint(hips,0,0,s*.093),knee=joint(thigh,0,-.414,0),ankle=joint(knee,0,-.406,0);
    const carry=book&&s===1;
    sew(shoulder,coat,[[-.285,.063,.062],[-.21,.083,.08],[-.078,.084,.086],[.017,.081,.078],[.063,.052,.056],[.075,.019,.02]]);
    sew(elbow,coat,[[-.229,.049,.047,0,0,cuff],[-.184,.054,.051,0,0,cuff],[-.167,.069,.064],
      [-.075,.079,.071],[.018,.076,.07],[.043,.045,.048]]);
    pebble(elbow,skin,0,-.278,0,.042,.07,.033);
    pebble(elbow,skin,.03,-.271,-s*.018,.026,.04,.018);
    sew(thigh,pants,[[-.45,.067,.066],[-.397,.081,.084],[-.356,.083,.084],[-.188,.09,.097],[-.065,.102,.105],[.035,.107,.106]]);
    sew(knee,pants,[[-.37,.073,.071],[-.322,.087,.083],[-.292,.08,.075],[-.18,.084,.079,-.008],
      [-.062,.077,.074],[-.01,.082,.079],[.037,.071,.068]]);
    sew(ankle,canvas,[[-.081,.138,.065,.048,0,sole],[-.069,.143,.067,.048,0,sole],[-.045,.142,.067,.047],
      [-.022,.134,.065,.043],[.012,.094,.058,.011],[.042,.074,.057,-.003]],12,.72);
    band(ankle,cuff,-.078,-.012,0,.026,.051,.098);
    band(ankle,sole,.092,.008,0,.049,.009,.061);
    limbs.push({s,shoulder,elbow,thigh,knee,ankle,carry});
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndices,4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const mesh=new THREE.SkinnedMesh(geometry,inkSurface(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,alphaHash:true}),true));
  mesh.name='Passing student '+(index+1);
  mesh.add(hips);
  mesh.bind(new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4())),new THREE.Matrix4());
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.18);
  mesh.scale.setScalar(scale);
  mesh.castShadow=mesh.receiveShadow=true;
  let phase=.27*index;
  function pose(t,travel,activity,gaze,reply,offer=0) {
    // Solve both knees onto a moving contact patch. The planted portion
    // advances by distance on the path, not by duration of the render frame.
    phase=(phase+travel/(1.12*scale))%1;
    const wave=Math.cos(tau*phase)*activity;
    hips.position.y=.875-.028*Math.cos(2*tau*phase)*activity;
    hips.position.z=.021*Math.sin(tau*phase)*activity;
    body.rotation.set(-.025*wave,.073*wave,-.035*activity+.015*Math.sin(t*2+index));
    head.rotation.y=gaze-.04*wave;
    head.rotation.z=.024*Math.sin(t*3.4+index)-.017;
    for(const {s,shoulder,elbow,thigh,knee,ankle,carry} of limbs) {
      const u=(phase+(s<0 ? .5 : 0))%1, v=Math.max(0,(u-.56)/.44);
      const x=(.28-(u<.56?u:.56*(1-smoothstep(v,0,1))))*activity;
      const y=hips.position.y-.081-.108*Math.sin(v*Math.PI)*activity;
      const halfBend=Math.acos(Math.min(1,Math.hypot(x,y)/.82));
      thigh.rotation.z=Math.atan2(x,y)+halfBend;
      knee.rotation.z=-2*halfBend;
      ankle.rotation.z=-thigh.rotation.z-knee.rotation.z-.22*Math.sin(tau*v)*activity;
      shoulder.rotation.z=carry ? .52 : -.14-s*wave*.31;
      shoulder.rotation.x=-s*(carry ? .12 : .071);
      elbow.rotation.set(0,carry?1.14:0,carry?1.25:.26+s*wave*.082,'YZX');
      // The left hand stays free even for students carrying lecture notes.
      if (offer && s<0) {
        shoulder.rotation.x=lerp(shoulder.rotation.x,.17,offer);
        shoulder.rotation.z=lerp(shoulder.rotation.z,.70,offer);
        elbow.rotation.z=lerp(elbow.rotation.z,1.13,offer);
      }
      if (reply && s<0) {
        shoulder.rotation.x=lerp(shoulder.rotation.x,1.02,reply);
        shoulder.rotation.z=lerp(shoulder.rotation.z,.74,reply);
        elbow.rotation.set(reply*(1.61+.34*Math.sin(13*t+index)),.08*reply,
          lerp(elbow.rotation.z,.68,reply),'XYZ');
      }
    }
  }
  return {mesh,pose,freeElbow:limbs.find(limb=>limb.s<0).elbow,ankles:limbs.map(l=>l.ankle)};
}

// Straight sections of the paved walks. Trim each end to the widest
// unobstructed stretch after the trees, furniture and arcade are in place.
function corridor(obstacles,segments) {
  for (const [x,z,ex,ez] of segments) {
    const length=Math.hypot(ex-x,ez-z), dx=(ex-x)/length, dz=(ez-z)/length;
    const nearby=obstacles.filter(b=>Math.abs(b.x-(x+ex)/2)<Math.abs(x-ex)/2+2+b.halfX &&
      Math.abs(b.z-(z+ez)/2)<Math.abs(z-ez)/2+2+b.halfZ);
    let begin=0,left=0,right=0;
    for(let d=0;d<=length;d+=.14) {
      const cx=x+dx*d,cz=z+dz*d;
      if (roadDistance(cx,cz)<3.76 || nearby.some(b=> {
        const u=Math.max(0,Math.abs(b.x-cx)-b.halfX), v=Math.max(0,Math.abs(b.z-cz)-b.halfZ);
        return u*u+v*v<.89*.89;
      })) begin=d+.14;
      else if(d-begin>right-left) {left=begin;right=d;}
    }
    if(right-left>4) return {x,z,dx,dz,left:left+.35,right:right-.35};
  }
}

function pair(scene,world,path,index) {
  const {x,z,dx,dz,left,right}=path;
  const friends=[student(index*2),student(index*2+1)];
  const direction=-Math.atan2(dz,dx), heightAt=world.heightAt;
  let sawWave=false, greeting=-1;
  function clearPath(player,px,pz) {
    for (let i=1;i<9;i++) {
      const x=lerp(px,player.x,i/9),z=lerp(pz,player.z,i/9);
      if (world.obstacles.some(o=>Math.abs(o.x-x)<o.halfX && Math.abs(o.z-z)<o.halfZ)) return false;
    }
    return true;
  }
  let distance=lerp(left,right,[.84,.53,.22][index]),sign=index===0?-1:1,wait=0,speed=0,space=.41;
  for(const {mesh} of friends) {
    scene.add(mesh);
    mesh.rotation.y=direction+(sign<0?Math.PI:0);
    // A brief fade when the orbiting lens goes through a student lets the
    // player see the path, without making the background crowd solid walls.
    mesh.onBeforeRender=(_renderer,_scene,camera)=>{
      const clearance=mesh.userData.clearance;
      if (!camera.isPerspectiveCamera) {mesh.material.opacity=clearance;return;}
      const p=mesh.position,c=camera.position,focus=camera.userData.followFocus;
      let visibility=smoothstep(Math.hypot(p.x-c.x,p.z-c.z),.32,1.15);
      if(focus) {
        const vx=focus.x-c.x,vz=focus.z-c.z;
        const t=((p.x-c.x)*vx+(p.z-c.z)*vz)/Math.max(.001,vx*vx+vz*vz);
        if(t>0 && t<1) visibility*=smoothstep(Math.hypot(p.x-c.x-t*vx,p.z-c.z-t*vz),.37,.85);
      }
      mesh.material.opacity=Math.min(visibility,clearance);
    };
  }
  let visit=null,offering=0;
  // Hold an encounter at the classmates' actual position. Use the longer
  // clear side of their pavement for the player's mark, never the road.
  function meet(walker){
    if(visit)return visit;
    const cx=x+dx*distance,cz=z+dz*distance;
    const step=right-distance>distance-left?Math.min(right-distance,1.66):-Math.min(distance-left,1.66);
    const d=walker?Math.hypot(walker.x-cx,walker.z-cz):Infinity;
    if(walker&&(d>4.8||Math.abs(walker.y-heightAt(cx,cz))>1.1||!clearPath(walker,cx,cz)))return null;
    const stay=d>=1.25&&d<2.35;
    const px=stay?walker.x:cx+step*dx,pz=stay?walker.z:cz+step*dz;
    speed=0;greeting=-1;
    visit={x:px,z:pz,cx,cz,y:heightAt(cx,cz),yaw:Math.atan2(pz-cz,cx-px),
      hand:out=>friends[0].freeElbow.localToWorld(out.set(.035,-.336,.007)),
      release(){if(visit===this){visit=null;offering=0;for(const f of friends)f.mesh.userData.settled=false;}}};
    return visit;
  }
  function update(time,dt,traveler,reduced) {
    const p=traveler?.root?.position;
    const cx=x+dx*distance,cz=z+dz*distance;
    const gap=p ? Math.hypot(p.x-cx,p.z-cz) : Infinity;
    const waved=traveler?.activeGesture==='wave' && traveler.mode==='walk';
    if(waved && !sawWave && gap<5.6 && Math.abs(p.y-heightAt(cx,cz))<1.1 && clearPath(p,cx,cz)) greeting=0;
    sawWave=waved;
    if(greeting>=0) {
      greeting+=dt;
      if(!p || reduced || greeting>2.13 || gap>7.5) greeting=-1;
    }
    const talking=!!visit&&gap<4.8&&traveler?.mode==='walk';
    if(visit||offering)offering=reduced?Number(talking):damp(offering,Number(talking),7,dt);
    if(!reduced && !visit) {
      const remaining=sign>0?right-distance:distance-left;
      const pace=1.06+.08*Math.sin(time*.77+index);
      if (wait>0) {
        wait-=dt;
        if(wait<=0) sign=-sign;
      } else if(remaining<.01) wait=1.12+index*.45;
      const target=wait>0 || greeting>=0?0:Math.min(pace,Math.sqrt(remaining*3.4))*smoothstep(gap,1.32,2.56);
      speed=damp(speed,target,6,dt);
      space=damp(space,lerp(.58,.41,smoothstep(gap,.82,2.3)),4,dt);
    }
    const before=distance;
    if(!reduced&&!visit) distance=THREE.MathUtils.clamp(distance+speed*sign*dt,left,right);
    const travel=Math.abs(distance-before);
    for (const [i,{mesh,pose}] of friends.entries()) {
      const side=i===0?-1:1,along=distance+.135*side;
      const px=x+dx*along-dz*side*space,pz=z+dz*along+dx*side*space;
      mesh.position.set(px,heightAt(px,pz),pz);
      const separation=p ? Math.hypot(px-p.x,pz-p.z) : Infinity;
      const clearance=traveler?.mode==='car' ? 1.52 : traveler?.mode==='bike' ? .99 : .54;
      mesh.userData.clearance=smoothstep(separation,clearance,clearance+.39);
      mesh.visible=mesh.userData.clearance>0;
      if (reduced && mesh.userData.settled && !visit) continue;
      mesh.userData.settled=reduced;
      const gaze=side*sign*(.083+.47*smoothstep(Math.sin(time*.98+i+index),.42,.86));
      // Stagger the pair by a quarter second. They hold their places,
      // turn toward the visitor and ease back into the same path afterwards.
      const since=greeting-i*.24;
      const response=smoothstep(since,.20,.61)*(1-smoothstep(since,1.28,1.86));
      const aim=greeting>=0||talking ? Math.atan2(pz-p.z,p.x-px) :
        direction+(sign<0?Math.PI:0)+(wait>0?side*sign*.79:0);
      const turn=aim-mesh.rotation.y;
      mesh.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(reduced&&visit?1:1-Math.exp(-dt*5));
      pose(reduced?0:time,travel,reduced?0:Math.min(1,speed),talking?0:gaze*(1-response),response,i?0:offering);
    }
  }
  update.meet=meet;
  update.walkers=friends;
  return update;
}

export function createClassChange(scene,world) {
  const paths=[
    [[4.8,-34.67,20.4,-34.91]],
    [[-51,-50.94,-31.1,-51.12],[-29.2,-51.08,-22.6,-51.08]],
    [[-28,12.4,-28.6,22.85],[-41.5,10.84,-29.5,10.82]],
  ];
  const groups=[],byStop={};
  paths.forEach((segments,i)=>{
    const path=corridor(world.obstacles,segments);
    if(path){
      const group=pair(scene,world,path,i);
      groups.push(group);
      byStop[['residence','library','court'][i]]=group;
    }
  });
  function update(elapsed,dt,traveler,reduced) {
    for (const visit of groups) visit(elapsed,Math.min(dt,.12),traveler,reduced);
  }
  update(0,0,null,false);
  update.meet=(stop,walker)=>byStop[stop]?.meet(walker);
  update.walkers=groups.flatMap(group=>group.walkers);
  return update;
}
