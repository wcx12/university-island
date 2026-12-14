import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createHeroGait} from './hero-gait.js';
import {createHeroRig} from './hero-rig.js';
import {createStepTerrain} from './step-terrain.js';
import {runningSpeed,walkingSpeed} from './walking-pace.js';

const scale=1.14;

test('a run alternates loaded feet with a flight interval and keeps a planted tread still through turns',()=>{
  for(const fps of [20,30,60,120]) for(const rate of [0,1.2,-1.2]){
    const gait=createHeroGait(),dt=1/fps,yaw=rate*dt,c=Math.cos(yaw),s=Math.sin(yaw);
    const dx=runningSpeed*dt/scale, strikes=[];
    let air=0,peak=0;
    for(let frame=0;frame<5*fps;frame++){
      const previous=gait.feet.map(f=>({...f}));
      gait.advance(dt,dx,0,yaw);
      if(frame<fps) continue;
      assert.ok(gait.run>.98);
      assert.ok(gait.flight>=0 && gait.flight<=1);
      assert.ok(gait.feet[1].z-gait.feet[0].z>.10);
      if(gait.feet.every(f=>f.y>.0001)) air++;
      for(const [i,f] of gait.feet.entries()){
        peak=Math.max(peak,f.y);
        const last=previous[i];
        if(f.y>1e-8) continue;
        if(last.y>1e-8) {strikes.push({i,frame});continue;}
        assert.ok(Math.hypot(f.x-(c*last.x-s*last.z-dx),f.z-(s*last.x+c*last.z))<1e-6);
        assert.ok(Math.abs(Math.sin(f.yaw-last.yaw+yaw))<1e-6);
      }
    }
    const cadence=60*fps*(strikes.length-1)/(strikes.at(-1).frame-strikes[0].frame);
    assert.ok(cadence>165 && cadence<202);
    assert.ok(strikes.every(({i},j)=>!j||i!==strikes[j-1].i));
    assert.ok(air/(4*fps)>.20 && air/(4*fps)<.42 && peak>.21 && peak<.33);
  }
});

test('a blocked sprint lowers both shoes without another step and can start walking again',()=>{
  const dt=1/60;
  for(let stop=120;stop<161;stop++){
    const gait=createHeroGait();
    for(let i=0;i<stop;i++) gait.advance(dt,runningSpeed*dt/scale,0,0);
    for(let i=0;i<60;i++){
      const heights=gait.feet.map(f=>f.y);
      gait.advance(dt,0,0,0);
      assert.ok(gait.feet.every((f,j)=>f.y<=heights[j]+1e-8));
    }
    assert.ok(gait.feet.every(f=>f.y===0 && Math.abs(f.x)<.43));
    assert.ok(gait.run<.001 && gait.flight<.001);
    let lift=0;
    for(let i=0;i<12;i++) {
      gait.advance(dt,walkingSpeed*dt/scale,0,0);
      lift=Math.max(lift,gait.feet[0].y,gait.feet[1].y);
    }
    assert.ok(lift>.02 && gait.run<.001);
    gait.reset();
    assert.equal(gait.flight,0);
    assert.equal(gait.run,0);
  }
});

test('foot recovery clears the classroom step without yanking the head down at a run',()=>{
  const rig=createHeroRig(),dt=1/60,point=new Vector3();
  const floor=x=>x<0 || x>2.7 ? .002 : x>.43 && x<2.43 ? .35 : .24;
  for(const start of [-1.92,-1.32]){
    let x=start,prevHeight=null;
    const gait=createHeroGait(),terrain=createStepTerrain(rig.legs);
    const motion={floorOffset:dx=>floor(x+dx)};
    for(let n=0;n<145;n++){
      const dx=Math.min(runningSpeed,5.5*dt*(n+1))*dt/scale;
      x+=dx*scale;
      gait.advance(dt,dx,0,0);
      const step=terrain.pose(gait,motion,1,0,scale,dt,0,dx,0,0);
      rig.poseWalk(step,0,0,n*dt,terrain.floor);
      rig.root.updateMatrixWorld(true);
      const height=rig.head.getWorldPosition(point).y*scale;
      if(prevHeight!==null) assert.ok(Math.abs(height-prevHeight)<dt*3.0);
      prevHeight=height;
      for(const {shoe} of rig.legs){
        const positions=shoe.geometry.attributes.position;
        for(let i=0;i<positions.count;i++){
          point.fromBufferAttribute(positions,i).applyMatrix4(shoe.matrixWorld).multiplyScalar(scale);
          assert.ok(point.y-floor(x+point.x)>-.006);
        }
      }
    }
  }
});
