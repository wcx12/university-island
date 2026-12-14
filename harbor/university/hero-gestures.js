import { Euler, Matrix4, MathUtils, Quaternion, Vector3 } from 'three';
import { setHeroSmile } from './hero-head.js';

const {smoothstep,lerp} = MathUtils;
// Seconds to lift the arms, begin lowering, and arrive back at neutral.
const timings = {
  wave:[.38,1.24,1.65],
  watch:[.51,1.49,2.05],
  stretch:[.86,1.91,2.72],
};

export function createGestureTrack() {
  let current=null, queued=null, stillTime=0;
  function reset() {
    current=queued=null;
    stillTime=0;
  }
  function release() {
    if(current && current.release==null) current.release=current.time;
  }
  function play(id,automatic=false) {
    if(typeof id!=='string' || !Object.hasOwn(timings,id)) return false;
    stillTime=0;
    if(current) {
      queued=id;
      release();
    } else current={id,time:0,automatic};
    return true;
  }
  function step(dt,occupied,quiet) {
    if (occupied) {
      queued=null;
      release();
    }
    // One quiet glance at the watch after a long pause, never during a
    // journey, an interaction or a reduced-motion idle.
    if (current || occupied || quiet) stillTime=0;
    else if ((stillTime+=dt)>22) play('watch',true);
    if(!current) return null;
    const [up,down,end]=timings[current.id];
    const t=current.time+=dt;
    const fade=current.release==null ? 1 : 1-smoothstep(t-current.release,0,.20);
    if(t>=end || !fade) {
      current=null;
      if(queued) {
        const id=queued;
        queued=null;
        play(id);
      }
      return null;
    }
    current.weight=smoothstep(t,0,up)*(1-smoothstep(t,down,end))*fade;
    current.glance=smoothstep(t,.09,up+.14)*(1-smoothstep(t,down-.06,end-.09))*fade;
    return current;
  }
  return {reset,play,step,get active(){return queued ?? current?.id ?? null;}};
}

const axes=new Matrix4(), up=new Vector3(0,1,0);
const x=new Vector3(),y=new Vector3(),z=new Vector3();
const raised=new Vector3(),bent=new Vector3(),normal=new Vector3();
const arm=new Quaternion(),fore=new Quaternion(),palm=new Quaternion(),roll=new Quaternion();
const turn=new Euler();

// Direct the elbow first. Align the sleeve's bend plane with the forearm,
// then roll the forearm without changing where the wrist ends up.
function aimArm(upper,lower,facing,twist) {
  y.copy(upper).normalize().negate();
  z.crossVectors(lower,y).normalize();
  x.crossVectors(y,z);
  arm.setFromRotationMatrix(axes.makeBasis(x,y,z));
  y.copy(lower).normalize().negate();
  x.crossVectors(facing,y).normalize();
  z.crossVectors(x,y);
  fore.setFromRotationMatrix(axes.makeBasis(x,y,z)).multiply(roll.setFromAxisAngle(up,twist));
  fore.premultiply(roll.copy(arm).invert());
}

function blendLimb({shoulder,forearm,hand},weight,spread) {
  shoulder.quaternion.slerp(arm,weight);
  forearm.quaternion.slerp(fore,weight);
  hand.quaternion.slerp(palm,weight);
  const morph=hand.morphTargetInfluences;
  for(let i=0;i<morph.length;i++) morph[i]*=1-weight;
  morph[1]+=weight*spread;
}

export function gestureBody(clip,chest,head,quiet) {
  head.userData.manualGesture=clip?.automatic ? null : clip;
  const t=clip?.time, amount=clip?.weight, look=clip?.glance;
  setHeroSmile(head,clip?.id==='wave' ? amount : 0);
  if(!clip) return;
  if(clip.id==='wave') {
    chest.rotation.y+=.105*amount;
    head.rotation.y-=.109*amount;
    head.rotation.x-=.09*amount;
    head.rotation.z+=.058*amount-(quiet ? 0 : .096*Math.sin(Math.PI*t*2.15)*look);
  } else if(clip.id==='watch') {
    chest.rotation.z-=.096*amount;
    chest.rotation.y-=.13*amount;
    head.rotation.z=lerp(head.rotation.z,-.70,look);
    head.rotation.y=lerp(head.rotation.y,.32,look);
    head.rotation.x-=.048*look;
  } else {
    const tilt=quiet ? 0 : Math.sin(t*2.85-2.24)*amount;
    chest.rotation.x+=.078*tilt;
    chest.rotation.z+=.126*amount;
    head.rotation.z+=.19*look;
    head.rotation.x+=.047*tilt;
  }
}

export function gestureArms(clip,arms,quiet) {
  if(!clip) return;
  const {id,weight,time:t}=clip;
  if(id==='wave') {
    const swing=quiet ? 0 : Math.sin((t-.34)*12.1);
    raised.set(.184,.014,.274);
    bent.set(.084,.28,.024+.087*swing);
    // Local -Z is the open palm of the right hand.
    aimArm(raised,bent,normal.set(1,.03,-.10),0);
    palm.setFromEuler(turn.set(-.09*Math.sin((t-.44)*12.1),.045,-.04));
    blendLimb(arms[1],weight,1);
  } else if(id==='watch') {
    raised.set(.193,-.237,-.08);
    bent.set(.121,.100,.25);
    // The watch face sits slightly forward on the outside of the left cuff.
    aimArm(raised,bent,normal.set(-.29,.94,.08),Math.atan2(.407,.914));
    palm.setFromEuler(turn.set(.03,-.04,-.10));
    blendLimb(arms[0],weight,.03);
  } else {
    for(const side of [-1,1]) {
      arm.setFromEuler(turn.set(-side*2.85,side*.075,.17));
      fore.setFromEuler(turn.set(-side*.083,.02,.18));
      palm.setFromEuler(turn.set(side*.11,side*.19,-.07));
      blendLimb(arms[side>0?1:0],weight,.82);
    }
  }
}
