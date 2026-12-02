import * as THREE from 'three';

// Loose verge leaves respond to actual wheel/foot travel, including right-click
// navigation. Settled leaves cost one draw and stay put when the traveller stops.
export function createRoadsideLeaves(scene,groundAt) {
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,-1,-.54,.06,.13,-.73,.12,.57,-.31,.10,.78,0,.09,.48,.38,.10,.78,.68,.05,.54,.5,.025,.12],3));
  geometry.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7]);geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.96});
  const beds=[[10,-40.35],[-38,-53.60],[-31,5.5],[27,-59.05],[-75,40.3]];
  const count=23,layer=new THREE.InstancedMesh(geometry,material,beds.length*count);
  layer.name='Loose leaves · wheel and foot wakes';layer.frustumCulled=false;
  layer.instanceMatrix.setUsage(THREE.DynamicDrawUsage);layer.receiveShadow=true;scene.add(layer);
  const pose=new THREE.Object3D(),tint=new THREE.Color(),leaves=[];let last=null,reduced=false;
  function draw(i,s){
    pose.position.set(s.x,s.floor+s.h,s.z);pose.rotation.set(s.h*1.9,s.angle,s.h*.52);
    pose.scale.setScalar(s.size);pose.updateMatrix();layer.setMatrixAt(i,pose.matrix);
  }
  for(const [x,z] of beds) for(let j=0;j<count;j++){
    const a=j*2.39996, r=.96*Math.sqrt((j+.4)/count);
    const lx=x+Math.cos(a)*r,lz=z+Math.sin(a)*r*.65;
    const leaf={x:lx,z:lz,baseX:lx,baseZ:lz,floor:groundAt(lx,lz)+.027,h:0,dx:0,dz:0,dy:0,last:-50,angle:a,
      size:.094+.034*Math.sin(j*7.2)};
    draw(leaves.length,leaf);
    layer.setColorAt(leaves.length,tint.set(['#c28b39','#dfab46','#aa7136','#ebc361'][j%4]));leaves.push(leaf);
  }
  return {update(elapsed,dt,p){
    if(p.reduced && !reduced){
      for(const [i,s] of leaves.entries()) if(s.h>0){s.h=0;s.floor=groundAt(s.x,s.z)+.027;draw(i,s);}
      layer.instanceMatrix.needsUpdate=true;
    }
    reduced=p.reduced;
    if(!p.active || p.paused || reduced){last=null;return;}
    const vx=last?p.x-last[0]:0,vz=last?p.z-last[1]:0,travel=Math.hypot(vx,vz);last=[p.x,p.z];
    const moving=dt>.0001 && travel>.002 && travel<1.8,reach=p.mode==='car'?1.48:1.10;
    let changed=false;
    leaves.forEach((s,i)=>{
      if(moving && elapsed-s.last>1.15){
        const ox=s.x-p.x,oz=s.z-p.z,d=Math.hypot(ox,oz);
        if(d<reach){
          const energy=Math.min(3.7,travel/dt*.46+.64)*(1-.38*d/reach);
          s.dx=(.55*vx/travel+.62*ox/(d+.14))*energy;
          s.dz=(.55*vz/travel+.62*oz/(d+.14))*energy;
          s.dy=(.78+.30*(i%4))*energy;s.h=Math.max(.016,s.h);s.last=elapsed;
        }
      }
      if(s.h>0){
        const step=Math.min(.055,dt);s.dy-=6.7*step;
        s.h=Math.max(0,s.h+s.dy*step);s.x+=s.dx*step;s.z+=s.dz*step;
        s.angle+=step*(s.dx+s.dz+1.7);s.dx*=Math.exp(-2.1*step);s.dz*=Math.exp(-2.1*step);
        if(!s.h)s.floor=groundAt(s.x,s.z)+.027;
        draw(i,s);changed=true;
      }else if(elapsed-s.last>21 && Math.hypot(p.x-s.baseX,p.z-s.baseZ)>16 && (s.x!==s.baseX || s.z!==s.baseZ)){
        s.x=s.baseX;s.z=s.baseZ;s.floor=groundAt(s.x,s.z)+.027;draw(i,s);changed=true;
      }
    });
    if(changed)layer.instanceMatrix.needsUpdate=true;
  },dispose(){layer.removeFromParent();layer.dispose();geometry.dispose();material.dispose();}};
}