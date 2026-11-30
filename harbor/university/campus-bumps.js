const vehicles = {
  car:  {length:1.22, width:.59, minSpeed:2.1, maxSpeed:9},
  bike: {length: .95, width:.27, minSpeed:2.0, maxSpeed:5.6},
};
const clamp01 = n => Math.max(0,Math.min(1,n));
const ease = t => t*t*(3-2*t);

function localPoint(x,z,vehicle) {
  const dx=x-vehicle.x, dz=z-vehicle.z;
  return {x:dx*vehicle.cos-dz*vehicle.sin, z:dx*vehicle.sin+dz*vehicle.cos};
}

function distanceToHull(x,z,shape) {
  return Math.hypot(Math.max(0,Math.abs(x)-shape.length),Math.max(0,Math.abs(z)-shape.width));
}

// Intersect the relative motion of the pedestrian against the vehicle's
// rectangle expanded by the pedestrian's radius. The strips cover the sides;
// the four circular corners keep an actual near miss from becoming a hit.
function crossesBox(a,b,halfX,halfZ) {
  let enter=0, exit=1;
  for (const [start,end,half] of [[a.x,b.x,halfX],[a.z,b.z,halfZ]]) {
    const d=end-start;
    if (Math.abs(d)<1e-9) { if (Math.abs(start)>half) return false; continue; }
    const u=(-half-start)/d, v=(half-start)/d;
    enter=Math.max(enter,Math.min(u,v)); exit=Math.min(exit,Math.max(u,v));
    if (enter>exit) return false;
  }
  return true;
}

function sweptHit(a,b,shape,radius) {
  const halfX = shape.length + radius, halfZ = shape.width + radius;
  if (Math.min(a.x,b.x) > halfX || Math.max(a.x,b.x) < -halfX ||
      Math.min(a.z,b.z) > halfZ || Math.max(a.z,b.z) < -halfZ) return false;
  if (distanceToHull(a.x,a.z,shape)<=radius) return false;
  if (crossesBox(a,b,shape.length+radius,shape.width) || crossesBox(a,b,shape.length,shape.width+radius)) return true;
  const dx=b.x-a.x, dz=b.z-a.z, lengthSq=dx*dx+dz*dz;
  if (!lengthSq) return false;
  for (const cx of [-shape.length,shape.length]) {
    for (const cz of [-shape.width,shape.width]) {
      const t=clamp01(((cx-a.x)*dx+(cz-a.z)*dz)/lengthSq);
      if (Math.hypot(a.x+t*dx-cx,a.z+t*dz-cz)<=radius) return true;
    }
  }
  return false;
}

function clearLanding(origin,dx,dz,range,side,canLand) {
  let best={x:origin.x,z:origin.z}, bestDistance=0;
  const steps=Math.ceil(range/.15);
  const startsClear=canLand(origin.x,origin.z);
  for (const angle of [.32*side,0,-.32*side,.84*side,-.84*side]) {
    const c=Math.cos(angle), s=Math.sin(angle), ux=dx*c-dz*s, uz=dz*c+dx*s;
    let entered=startsClear;
    for (let i=1;i<=steps;i++) {
      const distance=range*i/steps, x=origin.x+ux*distance, z=origin.z+uz*distance;
      if (!canLand(x,z)) {
        // A seated character can start inside the stool's footprint.
        if (!entered && distance<.95) continue;
        break;
      }
      entered=true;
      if (distance>bestDistance) { bestDistance=distance; best={x,z}; }
      if (i===steps) return best;
    }
  }
  return best;
}

function flightFor(target,position,motion,side,quiet,canLand) {
  const {speed,mode,dx,dz}=motion, bike=mode==='bike';
  const intensity=clamp01((speed-2)/(vehicles[mode].maxSpeed-2));
  const range=(bike ? .95+1.38*intensity : 1.75+3.7*intensity) * (quiet ? .48 : 1);
  const origin={x:position.x,z:position.z};
  const land=clearLanding(origin,dx,dz,range,side,target.canLand ?? canLand);
  const distance=Math.hypot(land.x-origin.x,land.z-origin.z);
  const arc = bike
    ? {height:.48+.65*intensity, air:.60+.25*intensity, tilt:.40+.25*intensity}
    : {height:1+2.35*intensity, air:.80+.39*intensity, tilt:.74+.78*intensity};
  return {target,origin,land,age:0,quiet,side,
    dirX:distance>.01 ? (land.x-origin.x)/distance : dx,
    dirZ:distance>.01 ? (land.z-origin.z)/distance : dz,
    height:quiet ? .11 : arc.height, air:quiet ? .36 : arc.air, tilt:quiet ? 0 : arc.tilt,
    spin:!quiet && !bike && intensity>.63,
    recover:quiet ? .24 : .52,
    walkBack:target.returnToSpot && distance>.04 ? Math.max(.34,distance/2.7) : 0};
}

function advance(f,dt) {
  f.age+=dt;
  let phase,progress,x=f.land.x,z=f.land.z,lift=0,tilt=0,turn=0;
  if (f.age<f.air) {
    phase='air'; progress=f.age/f.air;
    const travel=progress*(1.42-.42*progress), arc=4*progress*(1-progress);
    x=f.origin.x+(x-f.origin.x)*travel; z=f.origin.z+(z-f.origin.z)*travel;
    lift=f.height*arc;
    tilt=f.tilt*(.74*Math.sin(Math.PI*progress)+.34*ease(progress));
    turn=f.spin ? f.side*2*Math.PI*ease(progress) : f.side*f.tilt*.75*Math.sin(Math.PI*progress);
  } else if (f.age<f.air+f.recover) {
    phase='recover'; progress=(f.age-f.air)/f.recover;
    lift=f.quiet?0:.14*Math.sin(Math.PI*Math.min(1,progress*2.2));
    tilt=f.tilt*.34*(1-ease(progress));
  } else if (f.age<f.air+f.recover+f.walkBack) {
    phase='return'; progress=(f.age-f.air-f.recover)/f.walkBack;
    const travel=ease(progress);
    x+=(f.origin.x-x)*travel; z+=(f.origin.z-z)*travel;
  } else return false;
  f.target.pose({phase,progress,x,z,lift,tilt,turn,dirX:f.dirX,dirZ:f.dirZ});
  return true;
}

function motionSince(before,now,shape,dt) {
  if (!before || before.mode!==now.mode || !shape || dt<=0) return null;
  const dx=now.x-before.x, dz=now.z-before.z, d=Math.hypot(dx,dz);
  // The traveler integrates at most .15 s of movement after a slow frame.
  // A jump to another stop must never sweep through everyone in between.
  if (d<1e-5 || d>shape.maxSpeed*Math.min(dt,.15)+.06) return null;
  const reported=Math.max(Math.abs(before.speed),Math.abs(now.speed));
  const speed=Math.min(reported,d/dt);
  if (speed<shape.minSpeed || Math.abs(dx*now.cos-dz*now.sin)<d*.75) return null;
  return {dx:dx/d,dz:dz/d,speed,mode:now.mode};
}

// Targets keep ownership of their ordinary walking/seating state. This
// controller temporarily takes over their displayed pose; finish restores it.
export function createCampusBumps({targets,canLand=()=>true,onBump}) {
  const flights=new Map(), cooldowns=new Map();
  let previous=null, previousTargets=new Map();
  function finish(f) {
    f.target.finish(f.target.returnToSpot ? f.origin : f.land);
    flights.delete(f.target.id);
    cooldowns.set(f.target.id,.8);
  }
  function reset() {
    for (const f of flights.values()) { f.target.finish(f.origin); }
    flights.clear(); cooldowns.clear(); previousTargets.clear(); previous=null;
  }
  function update(dt,traveler,{active=true,paused=false,reducedMotion=false}={}) {
    if (paused || !Number.isFinite(dt) || dt<=0) { previous=null; previousTargets.clear(); return; }
    const actors=typeof targets==='function' ? targets() : targets;
    const present=new Set(actors.map(actor=>actor.id));
    for (const [id,time] of cooldowns) {
      if (time<=dt || !present.has(id)) cooldowns.delete(id);
      else cooldowns.set(id,time-dt);
    }
    for (const f of flights.values()) {
      if (!present.has(f.target.id) || !advance(f,dt)) finish(f);
    }
    const shape=active && vehicles[traveler?.mode];
    if (!shape) { previous=null; previousTargets.clear(); return; }
    const {position,rotation}=traveler.root;
    const now={x:position.x,z:position.z,cos:Math.cos(rotation.y),sin:Math.sin(rotation.y),mode:traveler.mode,speed:traveler.speed};
    const motion=motionSince(previous,now,shape,dt);
    const nextTargets=new Map();
    for (const target of actors) {
      if (flights.has(target.id) || cooldowns.has(target.id) || target.available?.()===false) continue;
      const p=typeof target.position==='function' ? target.position() : target.position;
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
      nextTargets.set(target.id,{x:p.x,z:p.z});
      const old=previousTargets.get(target.id);
      if (!motion || !old || Math.hypot(old.x-p.x,old.z-p.z)>dt*4.5+.10) continue;
      if ((old.x-previous.x)*motion.dx+(old.z-previous.z)*motion.dz<-.08) continue;
      const a=localPoint(old.x,old.z,previous), b=localPoint(p.x,p.z,now);
      if (!sweptHit(a,b,shape,target.radius??.30)) continue;
      const side=motion.dx*(p.z-now.z)-motion.dz*(p.x-now.x)>=0 ? 1 : -1;
      const flight=flightFor(target,p,motion,side,reducedMotion,canLand);
      target.begin?.();
      flights.set(target.id,flight);
      advance(flight,0);
      onBump?.(target,{mode:now.mode,speed:motion.speed,x:flight.origin.x,z:flight.origin.z,
        dirX:flight.dirX,dirZ:flight.dirZ,reducedMotion,landingX:flight.land.x,landingZ:flight.land.z});
    }
    previous=now; previousTargets=nextTargets;
  }
  return {update,reset};
}
