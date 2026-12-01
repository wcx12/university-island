import { MathUtils } from 'three';

const {clamp, damp, lerp, smoothstep} = MathUtils;
const restX = [-.008,.008], restZ = [-.094,.094];
const toeOut = [.075,-.075];
const angle = value => Math.atan2(Math.sin(value),Math.cos(value));

function restFoot(i) {
  return {x:restX[i], z:restZ[i], y:0, yaw:toeOut[i], pitch:0};
}

// Express the last planted location in the new body frame. Its footprint and
// its compass bearing stay fixed in the world while the walker turns above it.
function carry(p, c, s, dx, dz, yaw) {
  const {x,z}=p;
  p.x=c*x-s*z-dx;
  p.z=s*x+c*z-dz;
  p.yaw=angle(p.yaw-yaw);
}

export function createHeroGait() {
  const feet=[restFoot(0),restFoot(1)];
  const takeoff=restFoot(0), landing=restFoot(0);
  const gait={feet, load:0, activity:0, forward:0, lateral:0, turn:0, advance, reset};
  let swing=-1, next=1, phase=0, duration=0, doubleSupport=0, lift=0;
  let vx=0, vz=0, turnRate=0, settled=true, roll=0;
  function reset() {
    for (let i=0;i<2;i++) Object.assign(feet[i],restFoot(i));
    swing=-1; next=1; phase=doubleSupport=0; settled=true;
    gait.load=gait.activity=gait.forward=gait.lateral=gait.turn=vx=vz=turnRate=0;
  }
  function ankleError(i) {
    const f=feet[i];
    return Math.hypot(f.x-restX[i],f.z-restZ[i])+.12*Math.abs(angle(f.yaw-toeOut[i]));
  }
  function step(dt, dx, dz, yaw) {
    const c=Math.cos(yaw), s=Math.sin(yaw);
    for (const foot of feet) carry(foot,c,s,dx,dz,yaw);
    if (swing!==-1) {
      carry(takeoff,c,s,dx,dz,yaw); carry(landing,c,s,dx,dz,yaw);
    }
    vx=damp(vx,dx/dt,20,dt); vz=damp(vz,dz/dt,20,dt);
    turnRate=damp(turnRate,clamp(yaw/dt,-7,7),15,dt);
    const speed=Math.hypot(vx,vz);
    const actualSpeed=Math.hypot(dx,dz)/dt, actualTurn=Math.abs(yaw)/dt;
    const stopped=actualSpeed<.035 && actualTurn<.075;
    const brisk=clamp(speed/1.65,0,1), sideTravel=Math.abs(vz)/Math.max(.24,speed);
    const moving=speed>.065 || Math.abs(turnRate)>.14;
    gait.activity=damp(gait.activity,clamp(speed/1.15+Math.abs(turnRate)*.17,0,1),9,dt);
    gait.forward=vx/Math.max(.5,speed); gait.lateral=vz/Math.max(.5,speed);
    gait.turn=clamp(turnRate/3,-1,1);
    // A sideways step closes the feet and opens them again. A shorter period
    // leaves enough room for each sneaker, including at full keyboard speed.
    const stridePeriod=lerp(.88-.44*Math.sqrt(brisk),.66-.32*brisk,sideTravel);
    const pivotPeriod=lerp(.61,.34,clamp(Math.abs(turnRate)/4,0,1));
    const period=Math.min(lerp(stridePeriod,Math.min(stridePeriod,pivotPeriod),clamp(Math.abs(turnRate)/2,0,1)),
      1.32/Math.max(1,Math.abs(turnRate)));
    const contactTime=period*.13;
    if (swing===-1) {
      const left=ankleError(0), right=ankleError(1);
      doubleSupport-=dt*(1+Math.max(0,Math.max(left,right)-.30)*10);
      // A planted shoe can finish ahead of the other at a halt. Starting a
      // fresh step solely to arrange a symmetrical idle pose reads as marching
      // after the player has released the controls.
      if (!stopped && doubleSupport<=0 && Math.max(left,right)>(moving?.021:.045)) {
        if (settled && sideTravel>.55) swing=Number(vz>0);
        else if (!moving) swing=Number(right>left);
        else swing=next;
        next=1-swing; phase=0;
        duration=moving ? (settled ? Math.min(.31,period-contactTime) : period-contactTime) : .26;
        settled=false;
        Object.assign(takeoff,feet[swing]);
        lift=moving ? (.018+.062*brisk)*(1-.26*sideTravel)+.016*(1-brisk)*Math.abs(gait.turn) : .023;
      } else {
        for (const foot of feet) foot.pitch=damp(foot.pitch,0,15,dt);
        gait.load=damp(gait.load,0,18,dt);
        if (stopped) settled=true;
        return;
      }
    }
    const side=swing===1 ? 1 : -1, foot=feet[swing], support=feet[1-swing];
    const oldPhase=phase;
    // If the old supporting leg is approaching extension, transfer weight
    // sooner. This is especially important during a sudden change of direction.
    const transfer=1+Math.max(0,ankleError(1-swing)-.37)*7;
    phase=Math.min(1,phase+dt*transfer/(stopped ? Math.min(.22,duration) : duration));
    if (oldPhase<.80) {
      // Predict a foothold near mid-stance in the world. Keep a lateral margin
      // from the planted shoe instead of crossing it on a closing side step.
      const lead=duration*(1-phase)+period*.50;
      const steer=clamp(turnRate*lead,-1.02,1.02);
      const cx=Math.cos(steer), sz=Math.sin(steer);
      const width=restZ[swing]+side*Math.min(.069,Math.abs(vz)*period*.15+Math.abs(turnRate)*.022);
      const half=steer*.5;
      // Account for the arc that a walker will trace as the pelvis turns.
      // Straight-line extrapolation places the following heel across the knee
      // on the inside of a turn.
      const x=clamp((Math.cos(half)*vx+Math.sin(half)*vz)*lead,-.78,.83)+cx*restX[swing]+sz*width;
      let z=(-Math.sin(half)*vx+Math.cos(half)*vz)*lead-sz*restX[swing]+cx*width;
      if (sideTravel>.36) z=side*Math.max(side*z,side*support.z+.163);
      const blend=oldPhase===0 ? 1 : 1-Math.exp(-24*dt);
      landing.x=lerp(landing.x,x,blend);
      landing.z=lerp(landing.z,z,blend);
      landing.yaw=angle(landing.yaw+blend*angle(toeOut[swing]+steer-landing.yaw));
      roll=gait.forward*gait.activity;
    }
    const travel=smoothstep(phase,.065,.93), arch=Math.sin(Math.PI*phase);
    foot.x=lerp(takeoff.x,landing.x,travel);
    foot.z=lerp(takeoff.z,landing.z,travel)+side*.017*arch*arch;
    // Steer the airborne shoe around the planted one as the two pass.
    // This clearance is in the moving pelvis frame, including during pivots.
    foot.z=side*Math.max(side*foot.z,side*support.z+.137);
    foot.yaw=angle(takeoff.yaw+angle(landing.yaw-takeoff.yaw)*travel);
    const height=lift*arch*arch*(1.20-.38*phase);
    foot.y=stopped ? Math.min(foot.y,height) : height;
    foot.pitch=lerp(takeoff.pitch,.17*roll,travel)-.22*arch*roll;
    support.pitch=damp(support.pitch,-.30*roll*smoothstep(phase,.51,1),19,dt);
    gait.load=damp(gait.load,-side*arch,31,dt);
    if (phase===1) {swing=-1; doubleSupport=contactTime;}
  }
  function advance(dt, dx, dz, yaw) {
    if (dt<=0) return;
    // Simulate the transfer several times in a long render frame. Each
    // substep receives its own heading and its share of the world displacement.
    const count=Math.ceil(dt*100), t=dt/count;
    for (let i=1;i<=count;i++) {
      const remaining=yaw*(1-i/count), c=Math.cos(remaining), s=Math.sin(remaining);
      step(t,(c*dx+s*dz)/count,(-s*dx+c*dz)/count,yaw/count);
    }
  }
  return gait;
}
