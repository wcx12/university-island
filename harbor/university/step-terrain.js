import { MathUtils } from 'three';

const { lerp, smoothstep } = MathUtils;
// Sample the underside of the actual shoes. The narrow rounded toe can be
// supported by a higher tread even while the heel is still over the lower one.
const profileCache=new WeakMap();
function soleProfile(shoe) {
  if(profileCache.has(shoe.geometry)) return profileCache.get(shoe.geometry);
  const vertices=shoe.geometry.attributes.position, cells=new Map();
  for(let i=0;i<vertices.count;i++) {
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    if(y>.030) continue;
    const key=Math.round(x/.022)*100+Math.round(z/.020);
    const point=[x,y,z],group=cells.get(key);
    if(!group) cells.set(key,[point,point,point,point,point]);
    else {
      if(y<group[0][1]) group[0]=point;
      if(x<group[1][0]) group[1]=point;
      if(x>group[2][0]) group[2]=point;
      if(z<group[3][2]) group[3]=point;
      if(z>group[4][2]) group[4]=point;
    }
  }
  const points=[...new Set([...cells.values()].flat())];
  const byPitch=Array.from({length:26},(_,i)=>{
    const angle=-.5+i*.03, sine=Math.sin(angle),cosine=Math.cos(angle);
    return points.slice().sort((a,b)=>(a[0]-b[0])*sine+(a[1]-b[1])*cosine);
  });
  const profile={byPitch,lowPoints:[...new Set(byPitch.map(list=>list[0]))]};
  profileCache.set(shoe.geometry,profile);
  return profile;
}

export function createStepTerrain(legs) {
  const soles=legs.map(leg=>soleProfile(leg.shoe));
  const feet=[{},{}], posed={}, floor=[0,0], previous=[null,null];
  let activeFoot=-1,lastPhase=0,peak=-Infinity,plannedEnd=-Infinity;
  let yawCos=1,yawSin=0,scale=1,probe,pelvis=null,pelvisVelocity=0;
  function surface(x,z) {
    if(!probe) return 0;
    return probe((yawCos*x+yawSin*z)*scale,(-yawSin*x+yawCos*z)*scale)/scale;
  }
  function tread(x,z,yaw,pitch,index) {
    const center=surface(x,z), cs=Math.cos(yaw), sn=Math.sin(yaw);
    // Check a local plane once. Ordinary ramps and tiny mesh seams can use
    // this plane for the sole instead of tracing every point through scenery.
    // A pointed toe can reach farther than a flat shoe while sprinting.
    // Include its roll around the tread before accepting a flat patch.
    const front=surface(x+.265*cs,z-.265*sn),back=surface(x-.175*cs,z+.175*sn);
    const right=surface(x+.10*sn,z+.10*cs),left=surface(x-.10*sn,z-.10*cs);
    const diagonals=[surface(x+.23*cs+.092*sn,z-.23*sn+.092*cs),
      surface(x+.23*cs-.092*sn,z-.23*sn-.092*cs),
      surface(x-.148*cs+.075*sn,z+.148*sn+.075*cs),surface(x-.148*cs-.075*sn,z+.148*sn-.075*cs)];
    const highest=Math.max(center,front,back,right,left,...diagonals);
    const lowestGround=Math.min(center,front,back,right,left,...diagonals);
    if(highest-lowestGround<.0005) return center;
    const rise=(front-back)/.44, cross=(right-left)/.20;
    const planeError=Math.max(Math.abs(front-center-.265*rise),Math.abs(right-center-.10*cross),
      Math.abs(diagonals[0]-center-.23*rise-.092*cross),Math.abs(diagonals[1]-center-.23*rise+.092*cross),
      Math.abs(diagonals[2]-center+.148*rise-.075*cross),Math.abs(diagonals[3]-center+.148*rise+.075*cross));
    const planar=planeError<.0007;
    const sp=Math.sin(pitch), cp=Math.cos(pitch);
    const roll=(pitch>0?-.11:.185)*(1-cp)-.095*sp;
    const profile=soles[index];
    const band=MathUtils.clamp(Math.round((pitch+.5)/.03),0,profile.byPitch.length-1);
    let lowest=Infinity, support=-Infinity;
    for(const [px,py] of profile.lowPoints) lowest=Math.min(lowest,px*sp+py*cp);
    for(const [px,py,pz] of profile.byPitch[band]) {
      const forward=roll+px*cp-py*sp,y=px*sp+py*cp;
      const reach=forward+Math.sign(px-.045)*.005, edge=pz+Math.sign(pz)*.005;
      const ground=planar?center+rise*forward+cross*pz:surface(x+cs*reach+sn*edge,z-sn*reach+cs*edge);
      support=Math.max(support,ground-y);
      // Samples are ordered by sole height, with less than 6 mm of ordering
      // error inside a pitch band. Higher rubber cannot set the support level.
      if(!planar && support>=highest-y+.006) break;
    }
    return support+lowest;
  }
  function pose(gait,motion,cs,sn,rigScale,dt,origin,dx,dz,turn) {
    probe=motion?.floorOffset; yawCos=cs; yawSin=sn; scale=rigScale;
    let nextGround=Infinity;
    Object.assign(posed,gait,{feet});
    const newSwing=activeFoot!==gait.swingFoot || gait.swingPhase<lastPhase;
    activeFoot=gait.swingFoot; lastPhase=gait.swingPhase;
    for(let i=0;i<2;i++) {
      const f=Object.assign(feet[i],gait.feet[i]);
      floor[i]=tread(f.x,f.z,f.yaw,f.pitch,i);
      if(!probe || i!==gait.swingFoot) continue;
      const start=gait.takeoff,end=gait.landing,p=gait.swingPhase;
      const low=tread(start.x,start.z,start.yaw,start.pitch,i),landingHeight=tread(end.x,end.z,end.yaw,end.pitch,i);
      const middle=tread((start.x+end.x)*.5,(start.z+end.z)*.5,f.yaw,0,i);
      // Give a turning stride room to adjust its landing without discovering
      // a taller riser only after the shoe has already started to descend.
      const future=Math.max(surface(end.x+.23,end.z+.12),surface(end.x+.23,end.z-.12),
        surface(end.x-.15,end.z+.12),surface(end.x-.15,end.z-.12));
      const observedPeak=origin+Math.max(low,landingHeight,middle,floor[i],future);
      peak=newSwing?observedPeak:Math.max(peak,observedPeak);
      const observedEnd=origin+landingHeight;
      plannedEnd=newSwing?observedEnd:Math.max(observedEnd,plannedEnd-dt*.55);
      const high=plannedEnd-origin,top=peak-origin;
      if(top-Math.min(low,high,middle,floor[i])<.055) continue;
      // Lift before advancing across the riser, then lower onto the actual
      // landing. Leave the planted footprint and the simulated gait untouched.
      const rise=top-low>.045, drop=top-high>.045;
      // A running heel has already lifted. Holding its horizontal motion
      // for the first 40% of the stride would pull the hips back and down.
      const run=gait.run??0;
      const travel=smoothstep(p,rise ? .40 : .03,drop ? .62 : .97),offset=(travel-gait.swingTravel)*(1-run);
      f.x+=offset*(end.x-start.x); f.z+=offset*(end.z-start.z);
      nextGround=Math.min(nextGround,high);
      const ground=lerp(low,high,smoothstep(p,0,1));
      const clearance=top-(top-low)*(1-smoothstep(p,0,.46))-(top-high)*smoothstep(p,.52,1);
      const lift=Math.max(clearance,tread(f.x,f.z,f.yaw,f.pitch,i))-ground;
      f.y+=lerp(lift,Math.max(0,lift-.70*f.y),run);
      floor[i]=ground;
    }
    // If the landing moves across a sharp edge during a turn, keep the last
    // valid footprint until the shoe clears the riser. After a drop its sole
    // descends through the air instead of snapping to the lower slab.
    const tc=Math.cos(turn),ts=Math.sin(turn);
    for(let i=0;i<2;i++) {
      const foot=feet[i],last=previous[i],bottom=origin+floor[i]+foot.y;
      if(last && probe && dt>0) {
        // A runner's heel rises before the other leg lands. Clamping that
        // recovery to walking speed would delay the next strike on level land.
        const lift=gait.feet[i].y-last.lift;
        const limit=last.bottom+MathUtils.clamp(bottom-last.bottom,Math.min(-1.55*dt/scale,lift),Math.max(1.75*dt/scale,lift));
        if(limit<bottom-.0001 && tread(foot.x,foot.z,foot.yaw,foot.pitch,i)>limit-origin+.0001) {
          const fromX=tc*last.x-ts*last.z-dx,fromZ=ts*last.x+tc*last.z-dz;
          const fromYaw=last.yaw-turn;
          const rotate=Math.atan2(Math.sin(foot.yaw-fromYaw),Math.cos(foot.yaw-fromYaw));
          let lo=0,hi=1;
          for(let n=0;n<5;n++) {
            const at=(hi+lo)*.5;
            const terrain=tread(lerp(fromX,foot.x,at),lerp(fromZ,foot.z,at),fromYaw+rotate*at,lerp(last.pitch,foot.pitch,at),i);
            if(terrain>limit-origin) hi=at; else lo=at;
          }
          foot.x=lerp(fromX,foot.x,lo); foot.z=lerp(fromZ,foot.z,lo);
          foot.yaw=fromYaw+rotate*lo; foot.pitch=lerp(last.pitch,foot.pitch,lo);
        }
        foot.y+=limit-bottom;
      }
      previous[i]={x:foot.x,z:foot.z,yaw:foot.yaw,pitch:foot.pitch,lift:gait.feet[i].y,bottom:origin+floor[i]+foot.y};
    }
    // Shift weight down before the reaching leg meets a lower tread. When
    // ascending, the low leg can push until the trailing foot clears the edge.
    const goal=origin+Math.min(floor[0],floor[1],nextGround);
    if(pelvis===null) pelvis=goal;
    else {
      const delta=pelvis-goal, rate=13, decay=Math.exp(-rate*dt);
      const slope=pelvisVelocity+rate*delta;
      pelvis=goal+(delta+slope*dt)*decay;
      pelvisVelocity=(pelvisVelocity-rate*slope*dt)*decay;
    }
    posed.supportFloor=pelvis-origin;
    return posed;
  }
  return {pose,floor,reset(){pelvis=null;pelvisVelocity=0;activeFoot=-1;previous.fill(null);}};
}
