import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { createHeroGait } from './hero-gait.js';
import { createHeroRig } from './hero-rig.js';
import { createHeroBicycle } from './hero-bike.js';
import { createTravelModels } from './travel-models.js';
import { walkingSpeed, walkingAcceleration, walkingDeceleration } from './walking-pace.js';

function trace(fps, velocity) {
  const gait=createHeroGait();
  const dt=1/fps, previous=[], strikes=[];
  let x=0, z=0, heading=0, minWidth=Infinity, maxSlide=0, maxTwist=0;
  for (let n=0;n<4*fps;n++) {
    const [forward,side,turn]=velocity(n*dt);
    heading+=turn*dt;
    const c=Math.cos(heading), s=Math.sin(heading);
    x+=(c*forward+s*side)*dt;
    z+=(-s*forward+c*side)*dt;
    gait.advance(dt,forward*dt,side*dt,turn*dt);
    minWidth=Math.min(minWidth,gait.feet[1].z-gait.feet[0].z);
    assert.ok(gait.feet.some(foot=>foot.y<1e-10),'one shoe bears weight');
    for (const [i,foot] of gait.feet.entries()) {
      const sample={x:x+c*foot.x+s*foot.z,z:z-s*foot.x+c*foot.z,
        yaw:heading+foot.yaw,planted:foot.y<1e-10};
      const last=previous[i];
      if (last?.planted && sample.planted) {
        maxSlide=Math.max(maxSlide,Math.hypot(sample.x-last.x,sample.z-last.z));
        const angle=sample.yaw-last.yaw;
        maxTwist=Math.max(maxTwist,Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle))));
      }
      if (last && !last.planted && sample.planted) strikes.push(i);
      previous[i]=sample;
    }
  }
  return {gait,minWidth,maxSlide,maxTwist,strikes};
}

test('the planted footprint and heading stay fixed through a curve and a pivot', () => {
  for (const fps of [24,60]) {
    for (const [forward,turn] of [[1.7,1.2],[0,1.95],[0,8.5]]) {
      const result=trace(fps,()=>[forward,0,turn]);
      assert.ok(result.maxSlide<1e-6);
      assert.ok(result.maxTwist<1e-6);
      assert.ok(result.minWidth>.10);
      assert.ok(result.strikes.length>=6);
      assert.ok(result.strikes.every((foot,i,all)=>!i || all[i-1]!==foot));
    }
  }
});

test('side steps keep their order through reversals, and cadence follows speed', () => {
  for (const fps of [24,60]) {
    const sides=trace(fps,t=>[0,t<2 ? 1.5 : -1.5,0]);
    assert.ok(sides.minWidth>.12);
    assert.ok(sides.maxSlide<1e-6);
    const slow=trace(fps,()=>[.25,0,0]), fast=trace(fps,()=>[2.05,0,0]);
    assert.ok(fast.strikes.length>=slow.strikes.length+3);
    const {gait}=fast;
    for (let i=0;i<2*fps;i++) {
      const heights=gait.feet.map(foot=>foot.y);
      gait.advance(1/fps,0,0,0);
      assert.ok(gait.feet.every((foot,j)=>foot.y<=heights[j]+1e-7),'stopping must not start a new swing');
      if(i/fps>.24) assert.ok(gait.feet.every(foot=>foot.y<1e-8));
    }
    assert.ok(gait.activity<.0001);
    assert.ok(gait.feet.every(foot=>Math.abs(foot.x)<.45),'both feet remain within a comfortable staggered stance');
    gait.reset();
    assert.ok(gait.feet.every(foot=>foot.y===0 && foot.pitch===0));
  }
});

test('normal walking keeps a longer, lower step than a quick march; shuffling barely lifts the shoe',()=>{
  const dt=1/120;
  for(const [speed,minCadence,maxCadence,maxLift] of [[.30,65,96,.047],[1.55,104,139,.095]]) {
    const gait=createHeroGait(),strikes=[];
    let highest=0;
    for(let frame=0;frame<7/dt;frame++) {
      const last=gait.feet.map(f=>f.y);
      gait.advance(dt,speed*dt/1.14,0,0);
      if(frame*dt<1) continue;
      for(const [i,f] of gait.feet.entries()) {
        highest=Math.max(highest,f.y*1.14);
        if(f.y<1e-8 && last[i]>1e-8) strikes.push(frame*dt);
      }
    }
    const cadence=60*(strikes.length-1)/(strikes.at(-1)-strikes[0]);
    assert.ok(cadence>=minCadence && cadence<=maxCadence);
    assert.ok(highest<maxLift && highest>.015);
  }
});

function treadHeight(shoe) {
  shoe.updateWorldMatrix(true,false);
  const position=shoe.geometry.getAttribute('position'), pt=new Vector3();
  let low=Infinity;
  for (let i=0;i<position.count;i++) {
    pt.fromBufferAttribute(position,i).applyMatrix4(shoe.matrixWorld);
    low=Math.min(low,pt.y);
  }
  return low;
}

test('the weight-bearing knee straightens in midstance and the swinging knee can flex', () => {
  const rig=createHeroRig(), gait=createHeroGait(), dt=1/60;
  const hip=new Vector3(), knee=new Vector3(), ankle=new Vector3();
  function flex({thigh,shin,shoe}) {
    thigh.getWorldPosition(hip); shin.getWorldPosition(knee); shoe.getWorldPosition(ankle);
    return hip.sub(knee).angleTo(knee.sub(ankle))*180/Math.PI;
  }
  rig.poseWalk(gait,0,0,0);
  assert.ok(rig.legs.every(leg=>flex(leg)>4 && flex(leg)<13));
  const supporting=[], swinging=[];
  for(let i=0;i<240;i++) {
    gait.advance(dt,walkingSpeed*dt/1.14,0,0);
    rig.poseWalk(gait,0,0,i*dt);
    if(i>=60) rig.legs.forEach((leg,j)=>{
      (gait.feet[j].y<.001 ? supporting : swinging).push(flex(leg));
    });
  }
  supporting.sort((a,b)=>a-b);
  assert.ok(supporting[Math.floor(supporting.length/2)]<22);
  assert.ok(Math.min(...supporting)>4);
  assert.ok(Math.max(...swinging)>48 && Math.max(...swinging)<69);
});

test('the pelvis and head keep advancing through double support at normal walking speed',()=>{
  const point=new Vector3();
  for(const fps of [20,30,60,120]) {
    const dt=1/fps, scale=1.14, rig=createHeroRig(), gait=createHeroGait();
    let previous;
    for(let frame=0;frame<4*fps;frame++) {
      gait.advance(dt,walkingSpeed*dt/scale,0,0);
      rig.poseWalk(gait,0,0,frame*dt);
      const x=(frame+1)*walkingSpeed*dt;
      rig.head.getWorldPosition(point);
      const pose={hip:x+scale*rig.root.position.x, head:x+scale*point.x, height:scale*point.y};
      if(previous && frame>fps) {
        for(const key of ['hip','head']) {
          const velocity=(pose[key]-previous[key])/dt;
          assert.ok(velocity>walkingSpeed*.82 && velocity<walkingSpeed*1.18, key+' surges at '+fps+' fps');
        }
        assert.ok(Math.abs(pose.height-previous.height)<dt*.55, 'head drops abruptly on heel strike');
      }
      previous=pose;
    }
  }
});

test('starting again from a split stance releases the trailing foot first',()=>{
  const dt=1/60;
  for(const direction of [-1,1]) {
    const gait=createHeroGait();
    for(let i=0;i<103;i++) gait.advance(dt,walkingSpeed*dt/1.14,0,0);
    for(let i=0;i<60;i++) gait.advance(dt,0,0,0);
    const [left,right]=gait.feet;
    assert.ok(Math.abs(left.x-right.x)>.10);
    const trailing=(right.x-left.x)*direction<0 ? right : left;
    for(let i=1;i<=25 && gait.feet.every(f=>f.y<.00012);i++) {
      gait.advance(dt,direction*Math.min(i*walkingAcceleration*dt,walkingSpeed)*dt/1.14,0,0);
    }
    assert.ok(trailing.y>.00012);
  }
});

test('releasing the controls at toe-off never drags a nearly grounded sneaker through a stride',()=>{
  for(const fps of [20,30,60,120]) {
    const dt=1/fps;
    for(let offset=0;offset<fps;offset++) {
      const gait=createHeroGait();
      for(let frame=0;frame<2*fps+offset;frame++) {
        const speed=Math.max(0,walkingSpeed-walkingDeceleration*Math.max(0,frame-fps-offset)*dt);
        const [a,b]=gait.feet, ax=a.x, ay=a.y, bx=b.x, by=b.y;
        gait.advance(dt,speed*dt/1.14,0,0);
        if (speed>0) continue;
        if (ay<.001 && a.y<.001) assert.ok(Math.abs(a.x-ax)*1.14<.006);
        if (by<.001 && b.y<.001) assert.ok(Math.abs(b.x-bx)*1.14<.006);
      }
    }
  }
});

test('walking retains a soft elbow, wrist follow-through and a smooth return to a relaxed stance',()=>{
  const rig=createHeroRig(), gait=createHeroGait(), dt=1/60;
  const {forearm,hand}=rig.arms[1];
  rig.poseWalk(gait,0,0,0);
  let previous=hand.rotation.z, lag=0;
  for (let frame=0;frame<240;frame++) {
    gait.advance(dt,walkingSpeed*dt/1.14,0,0);
    rig.poseWalk(gait,0,0,frame*dt);
    assert.ok(forearm.rotation.z>.12 && forearm.rotation.z<.5);
    assert.ok(Math.abs(hand.rotation.z-previous)<.015,'wrist moves continuously');
    lag=Math.max(lag,Math.abs(gait.armSwing-gait.wristSwing));
    previous=hand.rotation.z;
  }
  assert.ok(lag>.30 && gait.pocket<.01);
  for(let frame=0;frame<120;frame++) {
    gait.advance(dt,0,0,0);
    if(frame<24) assert.ok(gait.pocket<.01,'do not rush to the pocket while braking');
  }
  assert.ok(gait.pocket>.99 && Math.abs(gait.wristSwing)<.001);
});

test('idle attention follows both eye turns without shifting the planted soles',()=>{
  const rig=createHeroRig(), gait=createHeroGait(), point=new Vector3();
  rig.poseWalk(gait,0,0,0);
  const anchors=rig.legs.map(({shoe})=>shoe.getWorldPosition(new Vector3()));
  for(const [time,direction] of [[1.84,0],[2.6,1],[5.31,-1],[6.3,0]]) {
    rig.poseWalk(gait,0,0,time);
    const yaw=rig.root.rotation.y+rig.chest.rotation.y+rig.head.rotation.y;
    assert.ok(direction ? yaw*direction>.12 : Math.abs(yaw)<.001);
    rig.legs.forEach(({shoe},i)=>assert.ok(shoe.getWorldPosition(point).distanceTo(anchors[i])<1e-6));
  }
});

test('the rider keeps both grips, follows the pedals and plants either sole flat on the road',()=>{
  const rig=createHeroRig('bike'), cycle=createHeroBicycle(), p=new Vector3(), q=new Vector3();
  cycle.frame.add(rig.root);
  for(const turn of [-1,0,1]) for(let i=0;i<12;i++) for(const rest of [0,.5,1]) {
    const phase=i/6*Math.PI, side=Math.sin(phase)>=0 ? 1 : -1;
    cycle.cranks.rotation.z=phase;
    cycle.fork.rotation.y=turn*.24;
    cycle.frame.rotation.x=.045*rest*side+.052*turn*(1-rest);
    rig.poseBike(cycle,turn,1-rest,phase,rest,side);
    for(const j of [0,1]) {
      const {hand}=rig.arms[j], {shoe}=rig.legs[j];
      hand.localToWorld(p.set(0,-.052,0));
      assert.ok(p.distanceTo(cycle.grips[j].getWorldPosition(q))<1e-6);
      if (!rest || j*2-1!==side) {
        shoe.localToWorld(p.set(.072,-.1115,0));
        assert.ok(p.distanceTo(cycle.pedals[j].getWorldPosition(q))<1e-6);
      } else if (rest===1) {
        assert.ok(Math.abs(treadHeight(shoe))<.001);
        assert.ok(Math.abs(shoe.localToWorld(p.set(0,0,.1)).y-shoe.getWorldPosition(q).y)<1e-6);
      }
    }
  }
});

test('looking across a side step keeps a walking stance and releasing the key leaves planted shoes at rest', () => {
  const models=createTravelModels(), shoes=[], dt=1/60;
  models.walk.traverse(node=>{if (node.name==='海岛步行鞋') shoes.push(node);});
  for (const side of [-1,1]) {
    models.reset('walk');
    let speed=0;
    const walk=()=>models.animate('walk',dt,speed,0,0,{dx:0,dz:side*speed*dt,yaw:0});
    for(let frame=0;frame<180;frame++) {
      speed=Math.min(walkingSpeed*.72,speed+walkingAcceleration*dt);
      walk();
      const delta=shoes[1].getWorldPosition(new Vector3()).sub(shoes[0].getWorldPosition(new Vector3()));
      const yaw=models.walk.rotation.y;
      const width=Math.sin(yaw)*delta.x+Math.cos(yaw)*delta.z;
      assert.ok(width>.10 && width<(frame<60 ? .58 : .43));
    }
    while(speed>0) {
      speed=Math.max(0,speed-walkingDeceleration*dt);
      walk();
    }
    const stoppedHeading=models.walk.rotation.y, heights=shoes.map(treadHeight);
    for(let n=0;n<40;n++) {
      walk();
      assert.equal(models.walk.rotation.y,stoppedHeading);
      assert.ok(shoes.every((shoe,i)=>treadHeight(shoe)<heights[i]+.002));
    }
    models.sit(.50,dt);
    assert.equal(models.walk.rotation.y,0);
  }
});

test('each sole stands on its own world-space surface on reset and through a step', () => {
  const models=createTravelModels(), shoes=[];
  models.walk.traverse(node=>{if (node.name==='海岛步行鞋') shoes.push(node);});
  assert.equal(shoes.length,2);
  const floorOffset=(_x,z)=>z<0 ? 0 : .13;
  models.reset('walk',{floorOffset});
  for (const [i,shoe] of shoes.entries()) assert.ok(Math.abs(treadHeight(shoe)-i*.13)<.003);
  for (let i=0;i<40;i++) {
    models.animate('walk',1/60,1.5,0,0,{dx:1.5/60,dz:0,yaw:0,floorOffset});
    const heights=shoes.map((shoe,j)=>treadHeight(shoe)-j*.13);
    assert.ok(Math.min(...heights)>=-.001 && Math.min(...heights)<.003);
  }
  models.reset('walk');
  assert.ok(shoes.every(shoe=>Math.abs(treadHeight(shoe))<.003));
});
