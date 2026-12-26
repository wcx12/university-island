import {Color} from 'three';

// A flush cast-iron grate belongs on an uninterrupted court only. In
// particular, keep the kerb ramps and tactile strip free for wheelchairs.
export function wellRadius(ground,x,z,base,trunk){
  if(!ground||base<.066||base>.11)return 0;
  for(const r of [.714,.629,.555,.495,.452]){
    if(r<trunk+.10)break;
    let clear=true;
    for(let i=0;i<24 && clear;i++){
      const a=i*Math.PI/12,dx=Math.sin(a)*r,dz=Math.cos(a)*r;
      for(const portion of [.56,1]){
        if(Math.abs(ground.heightAt(x+portion*dx,z+portion*dz)-base)>.002){
          clear=false;break;
        }
      }
    }
    if(clear)return r;
  }
  return 0;
}

// Append the small dark well and its radial grille to the existing leaf
// litter buffer. Its height stays visually flush with the walkable plane.
export function appendWell(positions,colors,radius,base){
  const tint=new Color(),step=Math.PI/16;
  const vertex=(angle,r,y,tone,shade)=>{
    positions.push(Math.cos(angle)*radius*r,base+y,Math.sin(angle)*radius*r);
    tint.set(tone).multiplyScalar(shade);
    colors.push(tint.r,tint.g,tint.b);
  };
  function band(a,b,r0,r1,y0,y1,tone,s0=1,s1=1){
    vertex(a,r0,y0,tone,s0);vertex(b,r0,y0,tone,s0);vertex(b,r1,y1,tone,s1);
    vertex(a,r0,y0,tone,s0);vertex(b,r1,y1,tone,s1);vertex(a,r1,y1,tone,s1);
  }
  for(let i=0;i<32;i++){
    const a=step*i,b=a+step;
    const soil=i%3===0?'#74533b':'#654c38';
    vertex(0,0,.005,soil,.43);
    vertex(b,.72,.006,soil,1);vertex(a,.72,.006,soil,.98);
    band(a,b,.71,.985,.006,.006,'#3f3427',.84,.52);
    band(a,b,.70,.735,.01,.014,'#596256',.62,1);
    band(a+.29*step,b-.29*step,.72,.935,.013,.012,'#494f43',.88,1.13);
    band(a,b,.927,.986,.015,.015,'#5f6659',.8,1.13);
    band(a,b,.986,1,.015,.002,'#494d40',.92,.74);
  }
}
